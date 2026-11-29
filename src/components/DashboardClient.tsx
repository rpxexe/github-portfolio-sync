"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  GitBranch,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Webhook,
  X,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";

export interface DashboardProject {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  description: string | null;
  aiSummary: string | null;
  readmeExcerpt: string | null;
  homepageUrl: string | null;
  repoUrl: string;
  coverImageUrl: string | null;
  primaryLanguage: string | null;
  topics: string[];
  detectedStack: string[];
  stars: number;
  forks: number;
  isPrivate: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  displayOrder: number;
  lockedFields: string[];
  lastSyncedAt: string;
  repoPushedAt: string | null;
}

export interface DashboardInstallation {
  id: string;
  installationId: number;
  accountLogin: string;
  accountType: string;
  suspendedAt: string | null;
}

export interface DashboardApiKey {
  id: string;
  name: string;
  prefix: string;
  allowedOrigins: string[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface DashboardDelivery {
  id: string;
  deliveryId: string;
  event: string;
  action: string | null;
  repoFullName: string | null;
  status: string;
  error: string | null;
  createdAt: string;
}

export interface DashboardOutgoingWebhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  isActive: boolean;
  lastTriggeredAt: string | null;
  lastStatus: number | null;
  lastError: string | null;
}

interface DashboardClientProps {
  initialUser: AuthUser;
  initialProjects: DashboardProject[];
  initialInstallations: DashboardInstallation[];
  initialApiKeys: DashboardApiKey[];
  initialDeliveries: DashboardDelivery[];
  initialOutgoingWebhooks: DashboardOutgoingWebhook[];
  appUrl: string;
  githubAppConfigured: boolean;
  installedBanner: boolean;
  errorBanner: string | null;
}

type TabKey = "projects" | "api" | "webhooks" | "settings";

export function DashboardClient({
  initialUser,
  initialProjects,
  initialInstallations,
  initialApiKeys,
  initialDeliveries,
  initialOutgoingWebhooks,
  appUrl,
  githubAppConfigured,
  installedBanner,
  errorBanner,
}: DashboardClientProps) {
  const [tab, setTab] = useState<TabKey>("projects");
  const [user, setUser] = useState(initialUser);
  const [projects, setProjects] = useState(initialProjects);
  const [installations] = useState(initialInstallations);
  const [apiKeys, setApiKeys] = useState(initialApiKeys);
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [outgoingHooks, setOutgoingHooks] = useState(initialOutgoingWebhooks);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "hidden" | "featured">("all");
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingProjectId, setSyncingProjectId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(
    installedBanner
      ? "GitHub App connected! Syncing your public repositories..."
      : errorBanner
        ? `Notice: ${errorBanner}`
        : null
  );

  // Edit drawer state
  const [editing, setEditing] = useState<DashboardProject | null>(null);
  const [editName, setEditName] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editHomepage, setEditHomepage] = useState("");
  const [editCover, setEditCover] = useState("");
  const [editTopics, setEditTopics] = useState("");
  const [editOrder, setEditOrder] = useState(0);
  const [savingEdit, setSavingEdit] = useState(false);

  // API key creation state
  const [newKeyName, setNewKeyName] = useState("My Portfolio Site");
  const [newKeyOrigins, setNewKeyOrigins] = useState("*");
  const [createdPlaintextKey, setCreatedPlaintextKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snippetTab, setSnippetTab] = useState<"nextjs" | "react" | "curl">("nextjs");

  // Outgoing webhook state
  const [hookName, setHookName] = useState("Vercel Deploy Hook");
  const [hookUrl, setHookUrl] = useState("");
  const [hookSecret, setHookSecret] = useState("");

  const activeKeys = useMemo(
    () => apiKeys.filter((k) => !k.revokedAt),
    [apiKeys]
  );

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (filter === "published" && (!p.isPublished || p.isPrivate)) return false;
      if (filter === "hidden" && p.isPublished && !p.isPrivate) return false;
      if (filter === "featured" && !p.isFeatured) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        (p.aiSummary ?? "").toLowerCase().includes(q) ||
        p.detectedStack.some((t) => t.toLowerCase().includes(q)) ||
        p.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, filter, search]);

  const publishedCount = projects.filter((p) => p.isPublished && !p.isPrivate).length;

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4500);
  }

  async function copyText(text: string, id: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function parseJsonSafe(res: Response) {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { error: text };
    }
  }

  async function refreshWorkspace() {
    const res = await fetch("/api/projects");
    if (!res.ok) return;
    const data = await parseJsonSafe(res);
    setProjects(data.projects ?? []);
    setDeliveries(data.deliveries ?? []);
    setOutgoingHooks(data.outgoingWebhooks ?? []);
  }

  async function handleSyncAll() {
    setSyncingAll(true);
    try {
      const res = await fetch("/api/github/sync", { method: "POST" });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        showToast(data.error || `Sync failed (HTTP ${res.status})`);
        return;
      }
      await refreshWorkspace();
      showToast(
        `Synced ${data.synced} public repos (${data.skippedPrivate} private skipped).`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Network error while syncing.");
    } finally {
      setSyncingAll(false);
    }
  }

  async function handleResyncProject(projectId: string, forceAi = false) {
    setSyncingProjectId(projectId);
    try {
      const res = await fetch("/api/github/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, forceAi }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        showToast(data.error || `Re-sync failed (HTTP ${res.status})`);
        return;
      }
      await refreshWorkspace();
      showToast(forceAi ? "Re-synced & regenerated summary." : "Project re-synced.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Network error while re-syncing.");
    } finally {
      setSyncingProjectId(null);
    }
  }

  async function handleToggleProject(
    project: DashboardProject,
    patch: { isPublished?: boolean; isFeatured?: boolean }
  ) {
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      showToast(data.error || "Could not update project");
      return;
    }
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, ...data.project } : p))
    );
  }

  function openEditModal(project: DashboardProject) {
    setEditing(project);
    setEditName(project.name);
    setEditSummary(project.aiSummary ?? project.description ?? "");
    setEditHomepage(project.homepageUrl ?? "");
    setEditCover(project.coverImageUrl ?? "");
    setEditTopics(project.topics.join(", "));
    setEditOrder(project.displayOrder);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const parsedTopics = editTopics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/projects/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          aiSummary: editSummary.trim() || null,
          homepageUrl: editHomepage.trim() || null,
          coverImageUrl: editCover.trim() || null,
          topics: parsedTopics,
          displayOrder: Number(editOrder) || 0,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        showToast(data.error || "Failed to save edits");
        return;
      }
      setProjects((prev) =>
        prev.map((p) => (p.id === editing.id ? { ...p, ...data.project } : p))
      );
      setEditing(null);
      showToast("Saved & locked edited fields against future push overwrites.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCreateApiKey(e: React.FormEvent) {
    e.preventDefault();
    const origins = newKeyOrigins
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newKeyName.trim() || "Portfolio Key",
        allowedOrigins: origins.length > 0 ? origins : ["*"],
      }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      showToast(data.error || "Failed to create API key");
      return;
    }

    setCreatedPlaintextKey(data.plaintext);
    setApiKeys((prev) => [
      {
        ...data.key,
        lastUsedAt: null,
        revokedAt: null,
      },
      ...prev,
    ]);
    showToast("API key generated! Copy it now—it will not be shown again.");
  }

  async function handleRevokeKey(id: string) {
    const res = await fetch(`/api/keys/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setApiKeys((prev) =>
      prev.map((k) =>
        k.id === id ? { ...k, revokedAt: new Date().toISOString() } : k
      )
    );
    showToast("API key revoked.");
  }

  async function handleAddOutgoingHook(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/webhooks/outgoing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: hookName.trim() || "Portfolio Rebuild Hook",
        url: hookUrl.trim(),
        secret: hookSecret.trim() || undefined,
      }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      showToast(data.error || "Invalid webhook URL");
      return;
    }
    setOutgoingHooks((prev) => [
      { ...data.hook, lastTriggeredAt: null, lastStatus: null, lastError: null },
      ...prev,
    ]);
    setHookUrl("");
    setHookSecret("");
    showToast("Outgoing portfolio webhook added.");
  }

  async function handleDeleteOutgoingHook(id: string) {
    const res = await fetch(`/api/webhooks/outgoing?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    setOutgoingHooks((prev) => prev.filter((h) => h.id !== id));
  }

  async function handleUpdateSettings(patch: {
    autoPublishPublicRepos?: boolean;
    aiEnrichmentEnabled?: boolean;
  }) {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return;
    const data = await res.json();
    setUser((prev) => ({ ...prev, ...data.settings }));
    showToast("Settings updated.");
  }

  const snippetKey = createdPlaintextKey ?? "pk_live_YOUR_API_KEY";
  const snippets = {
    nextjs: `// app/projects/page.tsx (Next.js Server Component)
export const revalidate = 60;

export default async function ProjectsPage() {
  const res = await fetch("${appUrl}/api/v1/projects?sort=order", {
    headers: {
      Authorization: \`Bearer \${process.env.PORTFOLIOSYNC_API_KEY}\`,
    },
    next: { revalidate: 60 },
  });
  const { projects } = await res.json();

  return (
    <section className="grid gap-6 md:grid-cols-2">
      {projects.map((project: any) => (
        <article key={project.id} className="rounded-xl border p-5">
          <h3>{project.name}</h3>
          <p>{project.aiSummary ?? project.description}</p>
          <div className="flex flex-wrap gap-2 mt-3">
            {project.detectedStack.map((tech: string) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>
          <a href={project.repoUrl}>Source</a>
        </article>
      ))}
    </section>
  );
}`,
    react: `// Fetch directly from React / Astro / Vite
const response = await fetch("${appUrl}/api/v1/projects?featured=true", {
  headers: {
    "x-api-key": "${snippetKey}",
  },
});
const { projects, meta } = await response.json();
console.log(projects, meta.total);`,
    curl: `curl -s "${appUrl}/api/v1/projects" \\
  -H "Authorization: Bearer ${snippetKey}" | jq .`,
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top Navbar */}
      <header className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 font-semibold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <GitBranch className="h-4 w-4" />
              </span>
              <span>PortfolioSync</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {(
                [
                  ["projects", "Projects", FolderGit2],
                  ["api", "API & Snippets", KeyRound],
                  ["webhooks", "Webhooks & Logs", Activity],
                  ["settings", "Settings", Settings],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                    tab === key
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-2 text-xs text-zinc-400">
              {user.avatarUrl && (
                <Image
                  src={user.avatarUrl}
                  alt={user.githubUsername}
                  width={24}
                  height={24}
                  unoptimized
                  className="h-6 w-6 rounded-full ring-1 ring-zinc-700"
                />
              )}
              @{user.githubUsername}
            </span>
            <a
              href="/api/auth/logout"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </a>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden border-t border-zinc-800 px-4 py-2 gap-2 overflow-x-auto">
          {(
            [
              ["projects", "Projects"],
              ["api", "API & Keys"],
              ["webhooks", "Logs"],
              ["settings", "Settings"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                tab === key
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        {toast && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <span>{toast}</span>
            <button onClick={() => setToast(null)} className="text-emerald-300 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Onboarding Checklist */}
        {(installations.length === 0 || activeKeys.length === 0) && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-6">
            <h2 className="text-base font-semibold text-white">
              Complete your automated portfolio setup
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Once connected, every new public repository or private-to-public switch
              syncs automatically.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
                <div className="text-xs font-medium text-emerald-400">Step 1 · Done</div>
                <div className="mt-1 text-sm font-medium text-white">
                  Signed in as @{user.githubUsername}
                </div>
              </div>

              <div
                className={`rounded-lg border p-4 ${
                  installations.length > 0
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-zinc-700 bg-zinc-950/60"
                }`}
              >
                <div className="text-xs font-medium text-zinc-400">
                  Step 2 · {installations.length > 0 ? "Connected" : "Required"}
                </div>
                <div className="mt-1 text-sm font-medium text-white">
                  Install GitHub App
                </div>
                {installations.length === 0 && (
                  <a
                    href={githubAppConfigured ? "/api/github/install" : "#"}
                    onClick={(e) => {
                      if (!githubAppConfigured) {
                        e.preventDefault();
                        showToast(
                          "Set GITHUB_APP_ID, GITHUB_APP_SLUG, and GITHUB_APP_PRIVATE_KEY in .env first."
                        );
                      }
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    Install GitHub App
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div
                className={`rounded-lg border p-4 ${
                  activeKeys.length > 0
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-zinc-700 bg-zinc-950/60"
                }`}
              >
                <div className="text-xs font-medium text-zinc-400">
                  Step 3 · {activeKeys.length > 0 ? "Ready" : "Next"}
                </div>
                <div className="mt-1 text-sm font-medium text-white">
                  Create Portfolio API Key
                </div>
                {activeKeys.length === 0 && (
                  <button
                    onClick={() => setTab("api")}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700 cursor-pointer"
                  >
                    Go to API Keys
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="text-xs text-zinc-400">Published on Portfolio API</div>
            <div className="mt-1 text-2xl font-bold text-white">{publishedCount}</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="text-xs text-zinc-400">GitHub Installations</div>
            <div className="mt-1 text-2xl font-bold text-white">
              {installations.length}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="text-xs text-zinc-400">Active API Keys</div>
            <div className="mt-1 text-2xl font-bold text-white">
              {activeKeys.length}
            </div>
          </div>
        </div>

        {/* TAB 1: PROJECTS */}
        {tab === "projects" && (
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {(["all", "published", "hidden", "featured"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer ${
                      filter === f
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                        : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter projects or stack..."
                    className="rounded-lg border border-zinc-800 bg-zinc-900 pl-9 pr-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  onClick={handleSyncAll}
                  disabled={syncingAll}
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncingAll ? "animate-spin" : ""}`}
                  />
                  {syncingAll ? "Syncing..." : "Sync Public Repos"}
                </button>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
                <FolderGit2 className="mx-auto h-10 w-10 text-zinc-600" />
                <h3 className="mt-3 text-base font-medium text-white">
                  No synced projects yet
                </h3>
                <p className="mt-1 text-sm text-zinc-400 max-w-md mx-auto">
                  Install the GitHub App and click &ldquo;Sync Public Repos&rdquo;, or
                  create a new public repo / switch a private repo to public on GitHub.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredProjects.map((project) => (
                  <div
                    key={project.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-white">
                              {project.name}
                            </h3>
                            {project.isPrivate ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">
                                <Lock className="h-3 w-3" /> Private
                              </span>
                            ) : project.isPublished ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                                <Eye className="h-3 w-3" /> Live on API
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                                <EyeOff className="h-3 w-3" /> Hidden
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 font-mono mt-0.5">
                            {project.fullName} · ★ {project.stars}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            title={
                              project.isFeatured
                                ? "Remove from featured"
                                : "Feature project"
                            }
                            onClick={() =>
                              handleToggleProject(project, {
                                isFeatured: !project.isFeatured,
                              })
                            }
                            className={`rounded-md p-1.5 transition cursor-pointer ${
                              project.isFeatured
                                ? "text-amber-400 bg-amber-500/10"
                                : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                            }`}
                          >
                            <Star
                              className="h-4 w-4"
                              fill={project.isFeatured ? "currentColor" : "none"}
                            />
                          </button>
                          <button
                            title="Edit project details"
                            onClick={() => openEditModal(project)}
                            className="rounded-md p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm leading-relaxed text-zinc-300 line-clamp-3">
                        {project.aiSummary ||
                          project.description ||
                          project.readmeExcerpt ||
                          "No description yet. Push a README.md to enrich this project."}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {project.primaryLanguage && (
                          <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-200">
                            {project.primaryLanguage}
                          </span>
                        )}
                        {project.detectedStack.slice(0, 6).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-xs text-zinc-400"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                      <div className="flex items-center gap-3">
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-zinc-400 hover:text-white inline-flex items-center gap-1"
                        >
                          GitHub <ExternalLink className="h-3 w-3" />
                        </a>
                        {project.homepageUrl && (
                          <a
                            href={project.homepageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
                          >
                            Demo <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleResyncProject(project.id, true)}
                          disabled={syncingProjectId === project.id}
                          title="Re-sync from GitHub & regenerate summary"
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2.5 py-1 text-zinc-300 hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3 text-emerald-400" />
                          Re-sync
                        </button>
                        {!project.isPrivate && (
                          <button
                            onClick={() =>
                              handleToggleProject(project, {
                                isPublished: !project.isPublished,
                              })
                            }
                            className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                              project.isPublished
                                ? "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                                : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                            }`}
                          >
                            {project.isPublished ? "Hide" : "Publish"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: API & SNIPPETS */}
        {tab === "api" && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleCreateApiKey}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4"
              >
                <h2 className="font-semibold text-white flex items-center gap-2">
                  <Plus className="h-4 w-4 text-emerald-400" />
                  Generate Portfolio API Key
                </h2>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Key Name
                  </label>
                  <input
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    required
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Allowed CORS Origins (comma-separated, or * for any)
                  </label>
                  <input
                    value={newKeyOrigins}
                    onChange={(e) => setNewKeyOrigins(e.target.value)}
                    placeholder="*, https://myportfolio.com"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Create API Key
                </button>
              </form>

              {createdPlaintextKey && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2">
                  <div className="text-xs font-semibold text-emerald-300">
                    Copy your new API key (shown once):
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 overflow-x-auto rounded bg-zinc-950 px-3 py-2 text-xs font-mono text-emerald-200">
                      {createdPlaintextKey}
                    </code>
                    <button
                      onClick={() => copyText(createdPlaintextKey, "new-key")}
                      className="rounded-lg bg-emerald-500 p-2 text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      {copiedId === "new-key" ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">Your API Keys</h3>
                {apiKeys.length === 0 ? (
                  <p className="text-xs text-zinc-500">No API keys created yet.</p>
                ) : (
                  <div className="space-y-2">
                    {apiKeys.map((k) => (
                      <div
                        key={k.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2.5"
                      >
                        <div>
                          <div className="text-sm font-medium text-white flex items-center gap-2">
                            {k.name}
                            {k.revokedAt && (
                              <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-300">
                                Revoked
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-500 font-mono">
                            {k.prefix}… · Origins: {k.allowedOrigins.join(", ")}
                          </div>
                        </div>
                        {!k.revokedAt && (
                          <button
                            onClick={() => handleRevokeKey(k.id)}
                            className="rounded p-1.5 text-zinc-400 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                            title="Revoke key"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Code2 className="h-4 w-4 text-emerald-400" />
                    Fetch in Your Portfolio
                  </div>
                  <div className="flex items-center gap-1">
                    {(["nextjs", "react", "curl"] as const).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setSnippetTab(lang)}
                        className={`rounded px-2.5 py-1 text-xs font-medium uppercase cursor-pointer ${
                          snippetTab === lang
                            ? "bg-zinc-800 text-white"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                    <button
                      onClick={() => copyText(snippets[snippetTab], "snippet")}
                      className="ml-2 inline-flex items-center gap-1 rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      {copiedId === "snippet" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-zinc-300 font-mono bg-zinc-950">
                  <code>{snippets[snippetTab]}</code>
                </pre>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 text-xs text-zinc-400 space-y-2">
                <div className="font-semibold text-zinc-200">
                  Available Query Parameters
                </div>
                <ul className="space-y-1 font-mono">
                  <li>
                    <span className="text-emerald-400">GET /api/v1/projects</span>
                    ?featured=true&amp;tag=nextjs&amp;sort=order|updated|stars&amp;limit=20
                  </li>
                  <li>
                    <span className="text-emerald-400">
                      GET /api/v1/projects/:slug
                    </span>{" "}
                    — includes full <code className="text-zinc-200">readmeRaw</code> &amp;{" "}
                    <code className="text-zinc-200">languages</code>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: WEBHOOKS & LOGS */}
        {tab === "webhooks" && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <form
                onSubmit={handleAddOutgoingHook}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4"
              >
                <h2 className="font-semibold text-white flex items-center gap-2">
                  <Webhook className="h-4 w-4 text-emerald-400" />
                  Outgoing Portfolio Webhook / Deploy Hook
                </h2>
                <p className="text-xs text-zinc-400">
                  Trigger your portfolio&apos;s Vercel/Netlify deploy hook or custom
                  revalidation endpoint whenever a project is published, updated, or
                  hidden.
                </p>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Label</label>
                  <input
                    value={hookName}
                    onChange={(e) => setHookName(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Webhook POST URL
                  </label>
                  <input
                    type="url"
                    required
                    value={hookUrl}
                    onChange={(e) => setHookUrl(e.target.value)}
                    placeholder="https://api.vercel.com/v1/integrations/deploy/..."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Signing Secret (optional HMAC-SHA256)
                  </label>
                  <input
                    value={hookSecret}
                    onChange={(e) => setHookSecret(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Add Outgoing Webhook
                </button>
              </form>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  Registered Endpoints
                </h3>
                {outgoingHooks.length === 0 ? (
                  <p className="text-xs text-zinc-500">No outgoing webhooks yet.</p>
                ) : (
                  outgoingHooks.map((hook) => (
                    <div
                      key={hook.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-white">{hook.name}</div>
                        <div className="truncate font-mono text-zinc-500">
                          {hook.url}
                        </div>
                        {hook.lastStatus !== null && (
                          <div className="mt-1 text-zinc-400">
                            Last status: {hook.lastStatus}{" "}
                            {hook.lastError ? `(${hook.lastError})` : ""}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteOutgoingHook(hook.id)}
                        className="text-zinc-500 hover:text-red-400 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h2 className="font-semibold text-white mb-4">
                  Recent GitHub Webhook Deliveries
                </h2>
                {deliveries.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No GitHub webhook events received yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-zinc-800 text-zinc-400">
                        <tr>
                          <th className="pb-2 font-medium">Event</th>
                          <th className="pb-2 font-medium">Repository</th>
                          <th className="pb-2 font-medium">Status</th>
                          <th className="pb-2 font-medium">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {deliveries.map((d) => (
                          <tr key={d.id}>
                            <td className="py-2.5 font-mono text-zinc-200">
                              {d.event}
                              {d.action ? `.${d.action}` : ""}
                            </td>
                            <td className="py-2.5 text-zinc-400">
                              {d.repoFullName ?? "—"}
                            </td>
                            <td className="py-2.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  d.status === "processed"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : d.status === "failed"
                                      ? "bg-red-500/15 text-red-300"
                                      : "bg-zinc-800 text-zinc-300"
                                }`}
                              >
                                {d.status}
                              </span>
                            </td>
                            <td className="py-2.5 text-zinc-500">
                              {new Date(d.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: SETTINGS */}
        {tab === "settings" && (
          <section className="max-w-2xl space-y-6">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-5">
              <h2 className="font-semibold text-white">Automation Preferences</h2>

              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-white">
                    Auto-publish new public repositories
                  </div>
                  <div className="text-xs text-zinc-400">
                    Automatically expose newly created public repos and repos flipped
                    from private to public on your Portfolio JSON API.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={user.autoPublishPublicRepos}
                  onChange={(e) =>
                    handleUpdateSettings({
                      autoPublishPublicRepos: e.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 accent-emerald-500"
                />
              </label>

              <label className="flex items-start justify-between gap-4 border-t border-zinc-800 pt-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-white">
                    Enable AI summary &amp; stack enrichment
                  </div>
                  <div className="text-xs text-zinc-400">
                    Uses your configured AI provider (with deterministic README
                    fallback) to write crisp portfolio project descriptions.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={user.aiEnrichmentEnabled}
                  onChange={(e) =>
                    handleUpdateSettings({
                      aiEnrichmentEnabled: e.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 accent-emerald-500"
                />
              </label>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-3">
              <h2 className="font-semibold text-white">GitHub App Installations</h2>
              {installations.length === 0 ? (
                <p className="text-sm text-zinc-400">
                  No GitHub App installation connected yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {installations.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm"
                    >
                      <div>
                        <span className="font-medium text-white">
                          @{inst.accountLogin}
                        </span>{" "}
                        <span className="text-xs text-zinc-500">
                          ({inst.accountType} · ID {inst.installationId})
                        </span>
                      </div>
                      <span className="text-xs text-emerald-400">Active</span>
                    </div>
                  ))}
                </div>
              )}
              <a
                href="/api/github/install"
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-700"
              >
                Add / Configure GitHub App Installation
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>
        )}
      </main>

      {/* Edit Project Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Customize {editing.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Fields edited here are automatically locked so future GitHub pushes
              won&apos;t overwrite your portfolio copy.
            </p>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Display Title
              </label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Portfolio Summary
              </label>
              <textarea
                rows={3}
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Live Demo URL
                </label>
                <input
                  value={editHomepage}
                  onChange={(e) => setEditHomepage(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={editOrder}
                  onChange={(e) => setEditOrder(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Cover Image URL
              </label>
              <input
                value={editCover}
                onChange={(e) => setEditCover(e.target.value)}
                placeholder="https://raw.githubusercontent.com/..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Topics / Tags (comma-separated)
              </label>
              <input
                value={editTopics}
                onChange={(e) => setEditTopics(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
