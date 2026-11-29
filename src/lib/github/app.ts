import "server-only";
import { App, Octokit } from "octokit";

type AppInstance = InstanceType<typeof App>;
export type InstallationOctokit = Octokit;

let cachedApp: AppInstance | null = null;

function normalizePrivateKey(rawKey: string | undefined): string {
  if (!rawKey) return "";
  const normalized = rawKey
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();

  if (!normalized) return "";
  if (normalized.includes("-----BEGIN ")) {
    return normalized;
  }

  // Handle cases where the PEM header/footer were accidentally omitted
  const cleanBody = normalized.replace(/^\n+|\n+$/g, "");
  return `-----BEGIN RSA PRIVATE KEY-----\n${cleanBody}\n-----END RSA PRIVATE KEY-----`;
}

export function isGitHubAppConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_APP_ID?.trim() &&
      normalizePrivateKey(process.env.GITHUB_APP_PRIVATE_KEY)
  );
}

export function getGitHubApp(): AppInstance {
  if (cachedApp) return cachedApp;

  const appId = process.env.GITHUB_APP_ID?.trim();
  const privateKey = normalizePrivateKey(process.env.GITHUB_APP_PRIVATE_KEY);
  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET?.trim();

  if (!appId || !privateKey) {
    throw new Error(
      "Missing GITHUB_APP_ID or GITHUB_APP_PRIVATE_KEY environment variables."
    );
  }

  cachedApp = new App({
    appId,
    privateKey,
    ...(webhookSecret ? { webhooks: { secret: webhookSecret } } : {}),
  });

  return cachedApp;
}

export async function getInstallationClient(
  installationId: number
): Promise<InstallationOctokit> {
  const app = getGitHubApp();
  return (await app.getInstallationOctokit(
    installationId
  )) as unknown as InstallationOctokit;
}

export async function fetchRepoFileText(
  octokit: InstallationOctokit,
  owner: string,
  repo: string,
  path: string,
  ref?: string
): Promise<string | null> {
  try {
    const res = await octokit.rest.repos.getContent({
      owner,
      repo,
      path,
      ...(ref ? { ref } : {}),
    });

    if (Array.isArray(res.data) || res.data.type !== "file" || !res.data.content) {
      return null;
    }
    return Buffer.from(res.data.content, "base64").toString("utf8");
  } catch {
    return null;
  }
}

export async function fetchRepoRootFileSet(
  octokit: InstallationOctokit,
  owner: string,
  repo: string,
  ref?: string
): Promise<Set<string> | null> {
  try {
    const res = await octokit.rest.repos.getContent({
      owner,
      repo,
      path: "",
      ...(ref ? { ref } : {}),
    });
    if (!Array.isArray(res.data)) return null;
    return new Set(res.data.map((entry) => entry.name));
  } catch {
    return null;
  }
}

export async function fetchRepoReadmeRaw(
  octokit: InstallationOctokit,
  owner: string,
  repo: string
): Promise<string | null> {
  try {
    const res = await octokit.rest.repos.getReadme({
      owner,
      repo,
    });
    if (!("content" in res.data) || !res.data.content) {
      return null;
    }
    return Buffer.from(res.data.content, "base64").toString("utf8");
  } catch {
    return null;
  }
}
