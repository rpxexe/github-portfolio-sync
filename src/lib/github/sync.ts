import "server-only";
import { db } from "@/lib/db";
import {
  fetchRepoFileText,
  fetchRepoReadmeRaw,
  getInstallationClient,
  type InstallationOctokit,
} from "@/lib/github/app";
import {
  cleanReadmeExcerpt,
  detectStackFromManifests,
  extractCoverImageUrl,
  normalizeHomepageUrl,
  slugifyRepoName,
} from "@/lib/github/extractor";
import { enrichProjectWithAI } from "@/lib/github/ai-enricher";
import {
  dispatchOutgoingWebhooks,
  type OutgoingProjectPayload,
} from "@/lib/outgoing-webhook";

export interface GitHubRepoShape {
  id: number | bigint;
  name: string;
  full_name: string;
  private: boolean;
  description?: string | null;
  homepage?: string | null;
  html_url: string;
  language?: string | null;
  topics?: string[];
  stargazers_count?: number;
  forks_count?: number;
  default_branch?: string;
  license?: { spdx_id?: string | null; name?: string | null } | null;
  created_at?: string | null;
  pushed_at?: string | null;
}

function toOutgoingPayload(p: {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  description: string | null;
  aiSummary: string | null;
  homepageUrl: string | null;
  repoUrl: string;
  coverImageUrl: string | null;
  primaryLanguage: string | null;
  topics: string[];
  detectedStack: string[];
  stars: number;
  forks: number;
  isPublished: boolean;
  isFeatured: boolean;
}): OutgoingProjectPayload {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    fullName: p.fullName,
    description: p.description,
    aiSummary: p.aiSummary,
    homepageUrl: p.homepageUrl,
    repoUrl: p.repoUrl,
    coverImageUrl: p.coverImageUrl,
    primaryLanguage: p.primaryLanguage,
    topics: p.topics,
    detectedStack: p.detectedStack,
    stars: p.stars,
    forks: p.forks,
    isPublished: p.isPublished,
    isFeatured: p.isFeatured,
  };
}

async function resolveUniqueSlug(
  userId: string,
  desiredName: string,
  githubRepoId: bigint
): Promise<string> {
  const base = slugifyRepoName(desiredName);
  const conflict = await db.project.findFirst({
    where: {
      userId,
      slug: base,
      NOT: { githubRepoId },
    },
    select: { id: true },
  });
  if (!conflict) return base;
  return `${base}-${githubRepoId.toString().slice(-4)}`;
}

export async function unpublishRepository(params: {
  userId: string;
  githubRepoId: number | bigint;
  markPrivate?: boolean;
}): Promise<void> {
  const repoId = BigInt(params.githubRepoId);
  const existing = await db.project.findUnique({
    where: {
      userId_githubRepoId: {
        userId: params.userId,
        githubRepoId: repoId,
      },
    },
  });

  if (!existing) return;

  const wasPublished = existing.isPublished && !existing.isPrivate;

  const updated = await db.project.update({
    where: { id: existing.id },
    data: {
      isPublished: false,
      ...(params.markPrivate ? { isPrivate: true } : {}),
      lastSyncedAt: new Date(),
    },
  });

  if (wasPublished) {
    await dispatchOutgoingWebhooks(
      params.userId,
      "project.unpublished",
      toOutgoingPayload(updated)
    );
  }
}

export async function syncRepositoryToPortfolio(params: {
  userId: string;
  installationId: number | null;
  repo: GitHubRepoShape;
  octokit?: InstallationOctokit;
  forceAi?: boolean;
}) {
  const { userId, installationId, repo, forceAi = false } = params;
  const githubRepoId = BigInt(repo.id);

  if (repo.private) {
    await unpublishRepository({
      userId,
      githubRepoId,
      markPrivate: true,
    });
    return null;
  }

  const [user, existing] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        autoPublishPublicRepos: true,
        aiEnrichmentEnabled: true,
      },
    }),
    db.project.findUnique({
      where: {
        userId_githubRepoId: {
          userId,
          githubRepoId,
        },
      },
    }),
  ]);

  if (!user) return null;

  const [owner, repoName] = repo.full_name.split("/");
  const branch = repo.default_branch || "main";

  const client =
    params.octokit ??
    (installationId ? await getInstallationClient(installationId) : null);

  let languagesMap: Record<string, number> = {};
  let readmeRaw: string | null = null;
  let packageJson: string | null = null;
  let pyprojectToml: string | null = null;
  let requirementsTxt: string | null = null;
  let cargoToml: string | null = null;
  let goMod: string | null = null;
  let dockerfile: string | null = null;

  if (client && owner && repoName) {
    const [
      langRes,
      readmeRes,
      pkgRes,
      pyRes,
      reqRes,
      cargoRes,
      goRes,
      dockerRes,
    ] = await Promise.allSettled([
      client.rest.repos.listLanguages({ owner, repo: repoName }),
      fetchRepoReadmeRaw(client, owner, repoName),
      fetchRepoFileText(client, owner, repoName, "package.json", branch),
      fetchRepoFileText(client, owner, repoName, "pyproject.toml", branch),
      fetchRepoFileText(client, owner, repoName, "requirements.txt", branch),
      fetchRepoFileText(client, owner, repoName, "Cargo.toml", branch),
      fetchRepoFileText(client, owner, repoName, "go.mod", branch),
      fetchRepoFileText(client, owner, repoName, "Dockerfile", branch),
    ]);

    if (langRes.status === "fulfilled") {
      languagesMap = langRes.value.data;
    }
    if (readmeRes.status === "fulfilled") readmeRaw = readmeRes.value;
    if (pkgRes.status === "fulfilled") packageJson = pkgRes.value;
    if (pyRes.status === "fulfilled") pyprojectToml = pyRes.value;
    if (reqRes.status === "fulfilled") requirementsTxt = reqRes.value;
    if (cargoRes.status === "fulfilled") cargoToml = cargoRes.value;
    if (goRes.status === "fulfilled") goMod = goRes.value;
    if (dockerRes.status === "fulfilled") dockerfile = dockerRes.value;
  }

  const readmeExcerpt = readmeRaw ? cleanReadmeExcerpt(readmeRaw) : "";
  const detectedCover =
    readmeRaw && owner && repoName
      ? extractCoverImageUrl(readmeRaw, owner, repoName, branch)
      : null;

  const detectedStack = detectStackFromManifests({
    packageJson,
    pyprojectToml,
    requirementsTxt,
    cargoToml,
    goMod,
    hasDockerfile: Boolean(dockerfile),
  });

  const topLanguages = Object.keys(languagesMap);
  if (repo.language && !topLanguages.includes(repo.language)) {
    topLanguages.unshift(repo.language);
  }

  const locked = new Set(existing?.lockedFields ?? []);
  const shouldRunAi = !locked.has("aiSummary") || forceAi;

  let nextAiSummary = existing?.aiSummary ?? null;
  let suggestedTags: string[] = [];

  if (shouldRunAi) {
    const enrichment = await enrichProjectWithAI(
      {
        name: repo.name,
        description: repo.description ?? null,
        readmeExcerpt,
        topics: repo.topics ?? [],
        languages: topLanguages,
        detectedStack,
      },
      user.aiEnrichmentEnabled
    );
    nextAiSummary = enrichment.aiSummary;
    suggestedTags = enrichment.suggestedTags;
  }

  const mergedStack = Array.from(
    new Set([...detectedStack, ...suggestedTags])
  ).slice(0, 12);

  const slug = existing?.slug
    ? existing.slug
    : await resolveUniqueSlug(userId, repo.name, githubRepoId);

  const wasPublished = Boolean(existing && !existing.isPrivate && existing.isPublished);
  const nextIsPublished = existing
    ? existing.isPrivate
      ? user.autoPublishPublicRepos
      : existing.isPublished
    : user.autoPublishPublicRepos;

  const saved = await db.project.upsert({
    where: {
      userId_githubRepoId: {
        userId,
        githubRepoId,
      },
    },
    update: {
      installationId: installationId ?? existing?.installationId ?? null,
      fullName: repo.full_name,
      name: locked.has("name") && existing ? existing.name : repo.name,
      description:
        locked.has("description") && existing
          ? existing.description
          : repo.description ?? null,
      aiSummary:
        locked.has("aiSummary") && !forceAi && existing
          ? existing.aiSummary
          : nextAiSummary,
      readmeExcerpt: readmeExcerpt || existing?.readmeExcerpt || null,
      readmeRaw: readmeRaw ?? existing?.readmeRaw ?? null,
      homepageUrl:
        locked.has("homepageUrl") && existing
          ? existing.homepageUrl
          : normalizeHomepageUrl(repo.homepage),
      repoUrl: repo.html_url,
      coverImageUrl:
        locked.has("coverImageUrl") && existing
          ? existing.coverImageUrl
          : detectedCover ?? existing?.coverImageUrl ?? null,
      primaryLanguage: repo.language ?? topLanguages[0] ?? null,
      languages: languagesMap,
      topics:
        locked.has("topics") && existing
          ? existing.topics
          : repo.topics ?? [],
      detectedStack:
        mergedStack.length > 0 ? mergedStack : existing?.detectedStack ?? [],
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      defaultBranch: branch,
      licenseName: repo.license?.spdx_id ?? repo.license?.name ?? null,
      isPrivate: false,
      isPublished: nextIsPublished,
      repoCreatedAt: repo.created_at ? new Date(repo.created_at) : existing?.repoCreatedAt ?? null,
      repoPushedAt: repo.pushed_at ? new Date(repo.pushed_at) : existing?.repoPushedAt ?? null,
      lastSyncedAt: new Date(),
    },
    create: {
      userId,
      installationId,
      githubRepoId,
      fullName: repo.full_name,
      slug,
      name: repo.name,
      description: repo.description ?? null,
      aiSummary: nextAiSummary,
      readmeExcerpt: readmeExcerpt || null,
      readmeRaw,
      homepageUrl: normalizeHomepageUrl(repo.homepage),
      repoUrl: repo.html_url,
      coverImageUrl: detectedCover,
      primaryLanguage: repo.language ?? topLanguages[0] ?? null,
      languages: languagesMap,
      topics: repo.topics ?? [],
      detectedStack: mergedStack,
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      defaultBranch: branch,
      licenseName: repo.license?.spdx_id ?? repo.license?.name ?? null,
      isPrivate: false,
      isPublished: nextIsPublished,
      repoCreatedAt: repo.created_at ? new Date(repo.created_at) : null,
      repoPushedAt: repo.pushed_at ? new Date(repo.pushed_at) : null,
      lastSyncedAt: new Date(),
    },
  });

  if (saved.isPublished) {
    await dispatchOutgoingWebhooks(
      userId,
      wasPublished ? "project.updated" : "project.published",
      toOutgoingPayload(saved)
    );
  }

  return saved;
}

export async function backfillInstallationRepos(params: {
  userId: string;
  installationId: number;
}): Promise<{ synced: number; skippedPrivate: number }> {
  const octokit = await getInstallationClient(params.installationId);
  const repos = await octokit.paginate(
    octokit.rest.apps.listReposAccessibleToInstallation,
    { per_page: 100 }
  );

  let synced = 0;
  let skippedPrivate = 0;

  for (const repo of repos) {
    if (repo.private) {
      skippedPrivate += 1;
      continue;
    }
    await syncRepositoryToPortfolio({
      userId: params.userId,
      installationId: params.installationId,
      repo: {
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        private: repo.private,
        description: repo.description,
        homepage: repo.homepage,
        html_url: repo.html_url,
        language: repo.language,
        topics: repo.topics ?? [],
        stargazers_count: repo.stargazers_count,
        forks_count: repo.forks_count,
        default_branch: repo.default_branch,
        license: repo.license,
        created_at: repo.created_at,
        pushed_at: repo.pushed_at,
      },
      octokit,
    });
    synced += 1;
  }

  return { synced, skippedPrivate };
}
