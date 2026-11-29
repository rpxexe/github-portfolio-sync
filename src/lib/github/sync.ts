import "server-only";
import type { Project } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import {
  fetchRepoFileText,
  fetchRepoReadmeRaw,
  fetchRepoRootFileSet,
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

function isSamePushTimestamp(
  existingPushedAt: Date | null | undefined,
  incomingPushedAt: string | null | undefined
): boolean {
  if (!existingPushedAt || !incomingPushedAt) return false;
  const incomingMs = new Date(incomingPushedAt).getTime();
  if (Number.isNaN(incomingMs)) return false;
  return Math.abs(existingPushedAt.getTime() - incomingMs) < 1000;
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
  preloadedUser?: {
    autoPublishPublicRepos: boolean;
    aiEnrichmentEnabled: boolean;
  };
  preloadedProject?: Project | null;
  skipOutgoingWebhooks?: boolean;
}) {
  const {
    userId,
    installationId,
    repo,
    forceAi = false,
    skipOutgoingWebhooks = false,
  } = params;
  const githubRepoId = BigInt(repo.id);

  if (repo.private) {
    await unpublishRepository({
      userId,
      githubRepoId,
      markPrivate: true,
    });
    return null;
  }

  const user =
    params.preloadedUser ??
    (await db.user.findUnique({
      where: { id: userId },
      select: {
        autoPublishPublicRepos: true,
        aiEnrichmentEnabled: true,
      },
    }));

  if (!user) return null;

  const existing =
    params.preloadedProject !== undefined
      ? params.preloadedProject
      : await db.project.findUnique({
          where: {
            userId_githubRepoId: {
              userId,
              githubRepoId,
            },
          },
        });

  const locked = new Set(existing?.lockedFields ?? []);
  const unchangedPush =
    Boolean(existing) &&
    !existing!.isPrivate &&
    Boolean(existing!.aiSummary) &&
    !forceAi &&
    isSamePushTimestamp(existing!.repoPushedAt, repo.pushed_at);

  const [owner, repoName] = repo.full_name.split("/");
  const branch = repo.default_branch || "main";

  // Fast path: repo code hasn't changed since last sync -> update lightweight metadata only
  if (unchangedPush && existing) {
    const nextHomepage =
      locked.has("homepageUrl")
        ? existing.homepageUrl
        : normalizeHomepageUrl(repo.homepage);
    const nextDescription =
      locked.has("description") ? existing.description : repo.description ?? null;
    const nextName = locked.has("name") ? existing.name : repo.name;
    const nextTopics = locked.has("topics") ? existing.topics : repo.topics ?? [];
    const nextStars = repo.stargazers_count ?? 0;
    const nextForks = repo.forks_count ?? 0;

    const metadataChanged =
      existing.name !== nextName ||
      existing.description !== nextDescription ||
      existing.homepageUrl !== nextHomepage ||
      existing.stars !== nextStars ||
      existing.forks !== nextForks ||
      JSON.stringify(existing.topics) !== JSON.stringify(nextTopics);

    if (!metadataChanged) {
      return existing;
    }

    const updated = await db.project.update({
      where: { id: existing.id },
      data: {
        installationId: installationId ?? existing.installationId,
        fullName: repo.full_name,
        name: nextName,
        description: nextDescription,
        homepageUrl: nextHomepage,
        repoUrl: repo.html_url,
        topics: nextTopics,
        stars: nextStars,
        forks: nextForks,
        lastSyncedAt: new Date(),
      },
    });

    if (updated.isPublished && !skipOutgoingWebhooks) {
      await dispatchOutgoingWebhooks(
        userId,
        "project.updated",
        toOutgoingPayload(updated)
      );
    }

    return updated;
  }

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
  let hasDockerfile = false;

  if (client && owner && repoName) {
    const [langRes, rootFilesRes, readmeRes] = await Promise.allSettled([
      client.rest.repos.listLanguages({ owner, repo: repoName }),
      fetchRepoRootFileSet(client, owner, repoName, branch),
      fetchRepoReadmeRaw(client, owner, repoName),
    ]);

    if (langRes.status === "fulfilled") {
      languagesMap = langRes.value.data;
    }
    if (readmeRes.status === "fulfilled") {
      readmeRaw = readmeRes.value;
    }

    const rootFiles =
      rootFilesRes.status === "fulfilled" ? rootFilesRes.value : null;

    if (rootFiles) {
      hasDockerfile = rootFiles.has("Dockerfile");
      const [pkg, py, req, cargo, go] = await Promise.all([
        rootFiles.has("package.json")
          ? fetchRepoFileText(client, owner, repoName, "package.json", branch)
          : Promise.resolve(null),
        rootFiles.has("pyproject.toml")
          ? fetchRepoFileText(client, owner, repoName, "pyproject.toml", branch)
          : Promise.resolve(null),
        rootFiles.has("requirements.txt")
          ? fetchRepoFileText(
              client,
              owner,
              repoName,
              "requirements.txt",
              branch
            )
          : Promise.resolve(null),
        rootFiles.has("Cargo.toml")
          ? fetchRepoFileText(client, owner, repoName, "Cargo.toml", branch)
          : Promise.resolve(null),
        rootFiles.has("go.mod")
          ? fetchRepoFileText(client, owner, repoName, "go.mod", branch)
          : Promise.resolve(null),
      ]);
      packageJson = pkg;
      pyprojectToml = py;
      requirementsTxt = req;
      cargoToml = cargo;
      goMod = go;
    }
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
    hasDockerfile,
  });

  const topLanguages = Object.keys(languagesMap);
  if (repo.language && !topLanguages.includes(repo.language)) {
    topLanguages.unshift(repo.language);
  }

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

  const wasPublished = Boolean(
    existing && !existing.isPrivate && existing.isPublished
  );
  const nextIsPublished = existing
    ? existing.isPrivate
      ? user.autoPublishPublicRepos
      : existing.isPublished
    : user.autoPublishPublicRepos;

  const normalizedHomepage = normalizeHomepageUrl(repo.homepage);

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
          : normalizedHomepage,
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
      repoCreatedAt: repo.created_at
        ? new Date(repo.created_at)
        : existing?.repoCreatedAt ?? null,
      repoPushedAt: repo.pushed_at
        ? new Date(repo.pushed_at)
        : existing?.repoPushedAt ?? null,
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
      homepageUrl: normalizedHomepage,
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

  if (saved.isPublished && !skipOutgoingWebhooks) {
    await dispatchOutgoingWebhooks(
      userId,
      wasPublished ? "project.updated" : "project.published",
      toOutgoingPayload(saved)
    );
  }

  return saved;
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  });
  await Promise.all(workers);
}

export async function backfillInstallationRepos(params: {
  userId: string;
  installationId: number;
}): Promise<{ synced: number; skippedPrivate: number }> {
  const octokit = await getInstallationClient(params.installationId);

  const [repos, user, existingProjects] = await Promise.all([
    octokit.paginate(octokit.rest.apps.listReposAccessibleToInstallation, {
      per_page: 100,
    }),
    db.user.findUnique({
      where: { id: params.userId },
      select: {
        autoPublishPublicRepos: true,
        aiEnrichmentEnabled: true,
      },
    }),
    db.project.findMany({
      where: { userId: params.userId },
    }),
  ]);

  if (!user) {
    return { synced: 0, skippedPrivate: 0 };
  }

  const existingByRepoId = new Map<bigint, Project>(
    existingProjects.map((p) => [p.githubRepoId, p])
  );

  const publicRepos = repos.filter((r) => !r.private);
  const skippedPrivate = repos.length - publicRepos.length;

  await runWithConcurrency(publicRepos, 5, async (repo) => {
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
      preloadedUser: user,
      preloadedProject: existingByRepoId.get(BigInt(repo.id)) ?? null,
      skipOutgoingWebhooks: true,
    });
  });

  return { synced: publicRepos.length, skippedPrivate };
}
