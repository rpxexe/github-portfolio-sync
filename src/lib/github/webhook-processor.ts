import "server-only";
import { db } from "@/lib/db";
import { getInstallationClient } from "@/lib/github/app";
import {
  syncRepositoryToPortfolio,
  unpublishRepository,
  type GitHubRepoShape,
} from "@/lib/github/sync";

interface WebhookInstallation {
  id: number;
  account?: {
    login?: string;
    type?: string;
    id?: number;
  };
}

interface GitHubWebhookPayload {
  action?: string;
  installation?: WebhookInstallation;
  sender?: {
    id?: number;
    login?: string;
  };
  repository?: GitHubRepoShape;
  repositories_added?: Array<{ id: number; name: string; full_name: string; private: boolean }>;
  ref?: string;
  commits?: Array<{
    added?: string[];
    modified?: string[];
    removed?: string[];
  }>;
}

const RELEVANT_FILE_PATTERNS = [
  /^readme/i,
  /^package\.json$/i,
  /^pyproject\.toml$/i,
  /^requirements\.txt$/i,
  /^cargo\.toml$/i,
  /^go\.mod$/i,
  /^dockerfile$/i,
];

function pushTouchedRelevantFiles(
  commits: GitHubWebhookPayload["commits"]
): boolean {
  if (!commits || commits.length === 0) return true;
  for (const commit of commits) {
    const files = [
      ...(commit.added ?? []),
      ...(commit.modified ?? []),
      ...(commit.removed ?? []),
    ];
    for (const file of files) {
      const base = file.split("/").pop() ?? file;
      if (RELEVANT_FILE_PATTERNS.some((re) => re.test(base))) {
        return true;
      }
    }
  }
  return false;
}

async function resolveUserForInstallation(
  installationId: number,
  senderGithubId?: number,
  accountLogin?: string,
  accountType?: string
): Promise<string | null> {
  const existing = await db.gitHubInstallation.findUnique({
    where: { installationId },
    select: { userId: true, suspendedAt: true },
  });

  if (existing) {
    return existing.suspendedAt ? null : existing.userId;
  }

  if (senderGithubId) {
    const user = await db.user.findUnique({
      where: { githubId: senderGithubId },
      select: { id: true },
    });
    if (user) {
      await db.gitHubInstallation.upsert({
        where: { installationId },
        update: {
          userId: user.id,
          accountLogin: accountLogin ?? "unknown",
          accountType: accountType ?? "User",
        },
        create: {
          installationId,
          userId: user.id,
          accountLogin: accountLogin ?? "unknown",
          accountType: accountType ?? "User",
        },
      });
      return user.id;
    }
  }

  return null;
}

export async function processGitHubWebhookEvent(params: {
  deliveryId: string;
  event: string;
  rawPayload: unknown;
}): Promise<{ status: "processed" | "ignored"; reason?: string }> {
  const payload = params.rawPayload as GitHubWebhookPayload;
  const installationId = payload.installation?.id ?? null;

  if (params.event === "ping") {
    return { status: "processed", reason: "ping" };
  }

  if (params.event === "installation") {
    if (!installationId) return { status: "ignored", reason: "no_installation_id" };

    if (payload.action === "deleted") {
      await db.gitHubInstallation.deleteMany({ where: { installationId } });
      return { status: "processed", reason: "installation_deleted" };
    }
    if (payload.action === "suspend") {
      await db.gitHubInstallation.updateMany({
        where: { installationId },
        data: { suspendedAt: new Date() },
      });
      return { status: "processed", reason: "installation_suspended" };
    }
    if (payload.action === "unsuspend") {
      await db.gitHubInstallation.updateMany({
        where: { installationId },
        data: { suspendedAt: null },
      });
      return { status: "processed", reason: "installation_unsuspended" };
    }
    if (payload.action === "created") {
      await resolveUserForInstallation(
        installationId,
        payload.sender?.id,
        payload.installation?.account?.login,
        payload.installation?.account?.type
      );
      return { status: "processed", reason: "installation_created" };
    }
    return { status: "ignored", reason: `unhandled_installation_action_${payload.action}` };
  }

  if (!installationId) {
    return { status: "ignored", reason: "no_installation_id" };
  }

  const userId = await resolveUserForInstallation(
    installationId,
    payload.sender?.id,
    payload.installation?.account?.login,
    payload.installation?.account?.type
  );

  if (!userId) {
    return { status: "ignored", reason: "unlinked_installation" };
  }

  if (params.event === "installation_repositories" && payload.repositories_added?.length) {
    const octokit = await getInstallationClient(installationId);
    for (const added of payload.repositories_added) {
      if (added.private) continue;
      const [owner, repoName] = added.full_name.split("/");
      if (!owner || !repoName) continue;
      const { data: fullRepo } = await octokit.rest.repos.get({
        owner,
        repo: repoName,
      });
      await syncRepositoryToPortfolio({
        userId,
        installationId,
        repo: fullRepo,
        octokit,
      });
    }
    return { status: "processed", reason: "installation_repositories_added" };
  }

  if (params.event === "repository" && payload.repository) {
    const action = payload.action ?? "";
    const repo = payload.repository;

    if (action === "deleted" || action === "privatized") {
      await unpublishRepository({
        userId,
        githubRepoId: repo.id,
        markPrivate: action === "privatized",
      });
      return { status: "processed", reason: `repository_${action}` };
    }

    if (
      action === "created" ||
      action === "publicized" ||
      action === "edited" ||
      action === "renamed" ||
      action === "unarchived"
    ) {
      if (repo.private) {
        await unpublishRepository({
          userId,
          githubRepoId: repo.id,
          markPrivate: true,
        });
        return { status: "processed", reason: `repository_${action}_private` };
      }

      await syncRepositoryToPortfolio({
        userId,
        installationId,
        repo,
      });
      return { status: "processed", reason: `repository_${action}_public` };
    }

    if (action === "archived") {
      await unpublishRepository({
        userId,
        githubRepoId: repo.id,
        markPrivate: false,
      });
      return { status: "processed", reason: "repository_archived" };
    }

    return { status: "ignored", reason: `unhandled_repository_${action}` };
  }

  if (params.event === "push" && payload.repository) {
    const repo = payload.repository;
    if (repo.private) {
      return { status: "ignored", reason: "private_repo_push" };
    }

    const defaultRef = `refs/heads/${repo.default_branch ?? "main"}`;
    if (payload.ref && payload.ref !== defaultRef) {
      return { status: "ignored", reason: "non_default_branch_push" };
    }

    const existing = await db.project.findUnique({
      where: {
        userId_githubRepoId: {
          userId,
          githubRepoId: BigInt(repo.id),
        },
      },
      select: { id: true, readmeRaw: true },
    });

    if (
      !existing ||
      !existing.readmeRaw ||
      pushTouchedRelevantFiles(payload.commits)
    ) {
      await syncRepositoryToPortfolio({
        userId,
        installationId,
        repo,
      });
      return { status: "processed", reason: "push_synced" };
    }

    return { status: "ignored", reason: "push_no_relevant_changes" };
  }

  return { status: "ignored", reason: `unhandled_event_${params.event}` };
}
