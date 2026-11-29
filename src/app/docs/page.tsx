import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  GitBranch,
  KeyRound,
  LogOut,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { IntegrationSnippets } from "@/components/IntegrationSnippets";
import { CopyPageMenu } from "@/components/CopyPageMenu";
import { DocsSidebar } from "@/components/DocsSidebar";
import { buildDocsMarkdown } from "@/lib/docs-markdown";

async function DocsHeaderAction() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <div className="flex items-center gap-2.5">
        <a
          href="/api/auth/logout"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-sm font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </a>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          Open Dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }
  return (
    <a
      href="/api/auth/github"
      className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-white"
    >
      Sign in with GitHub
      <ArrowRight className="h-4 w-4" />
    </a>
  );
}

const LIST_RESPONSE_EXAMPLE = `{
  "projects": [
    {
      "id": "cm3abc123",
      "slug": "neural-notes",
      "name": "neural-notes",
      "fullName": "username/neural-notes",
      "description": "Local-first semantic note workspace.",
      "aiSummary": "Local-first semantic note workspace powered by embeddings, pgvector, and instant markdown sync.",
      "readmeExcerpt": "Neural Notes lets you search and link markdown notes locally...",
      "homepageUrl": "https://neuralnotes.dev",
      "repoUrl": "https://github.com/username/neural-notes",
      "coverImageUrl": "https://raw.githubusercontent.com/username/neural-notes/main/docs/preview.png",
      "primaryLanguage": "TypeScript",
      "languages": { "TypeScript": 48210, "CSS": 3420 },
      "topics": ["ai", "notes", "nextjs"],
      "detectedStack": ["Next.js", "TypeScript", "Prisma", "Neon", "Tailwind CSS"],
      "stars": 142,
      "forks": 18,
      "licenseName": "MIT",
      "isFeatured": true,
      "displayOrder": 0,
      "repoCreatedAt": "2026-09-10T12:00:00.000Z",
      "repoPushedAt": "2026-11-28T18:30:00.000Z",
      "lastSyncedAt": "2026-11-28T18:30:05.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "limit": 20,
    "offset": 0
  }
}`;

export default function DocsPage() {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://your-saas-domain.com";

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 lg:px-10 py-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <GitBranch className="h-4 w-4" />
              </span>
              <span>PortfolioSync</span>
            </Link>

            <nav className="hidden sm:flex items-center gap-4 text-sm">
              <Link href="/" className="text-zinc-400 hover:text-white transition">
                Home
              </Link>
              <Link href="/docs" className="text-emerald-400 font-medium">
                Docs
              </Link>
            </nav>
          </div>

          <Suspense
            fallback={
              <a
                href="/api/auth/github"
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950"
              >
                Sign in with GitHub
              </a>
            }
          >
            <DocsHeaderAction />
          </Suspense>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1400px] flex-1 px-6 lg:px-10 py-10 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        <DocsSidebar />

        <main className="min-w-0 space-y-14 pt-6 lg:pt-0">
        {/* Intro */}
        <div className="space-y-4 border-b border-zinc-800 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <CopyPageMenu
              markdown={buildDocsMarkdown(appUrl)}
              markdownUrl="/docs.md"
            />
          </div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <BookOpen className="h-4 w-4" />
            Documentation
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            PortfolioSync Setup &amp; API Reference
          </h1>
          <p className="max-w-2xl text-zinc-400 leading-relaxed">
            Connect GitHub once via the PortfolioSync GitHub App, then fetch your
            auto-synced public repositories into any portfolio site using a scoped{" "}
            <code className="text-zinc-200">pk_live_...</code> API key.
          </p>
        </div>

        {/* Section 1: Quick Start */}
        <section id="quickstart" className="scroll-mt-24 space-y-6">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            1. How Setup Works (No Per-Repo Webhooks Needed)
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
              <div className="text-xs font-mono text-emerald-400">STEP 01</div>
              <h3 className="font-semibold text-white">Authorize with GitHub</h3>
              <p className="text-sm text-zinc-400">
                Sign in via <code className="text-zinc-200">/api/auth/github</code>{" "}
                and click <strong>Install GitHub App</strong> in your dashboard. Select{" "}
                <strong>All repositories</strong> so existing and future repos are
                covered automatically.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
              <div className="text-xs font-mono text-emerald-400">STEP 02</div>
              <h3 className="font-semibold text-white">Generate an API Key</h3>
              <p className="text-sm text-zinc-400">
                Open <strong>API &amp; Snippets</strong> in the dashboard and create a{" "}
                <code className="text-zinc-200">pk_live_...</code> key. Optionally
                restrict CORS origins to your portfolio domain.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
              <div className="text-xs font-mono text-emerald-400">STEP 03</div>
              <h3 className="font-semibold text-white">Fetch in Your Portfolio</h3>
              <p className="text-sm text-zinc-400">
                Call <code className="text-zinc-200">GET /api/v1/projects</code> from
                your portfolio frontend or server. New public repos and{" "}
                <code className="text-zinc-200">private → public</code> flips appear
                automatically.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5 text-sm text-zinc-300 space-y-2">
            <div className="font-semibold text-emerald-300">
              What happens automatically once connected?
            </div>
            <ul className="list-disc pl-5 space-y-1 text-zinc-400">
              <li>
                <strong className="text-zinc-200">Existing public repos:</strong>{" "}
                backfilled immediately after installing the GitHub App (or anytime via{" "}
                <em>Sync Public Repos</em>).
              </li>
              <li>
                <strong className="text-zinc-200">New public repo created:</strong>{" "}
                <code className="text-zinc-200">repository.created</code> adds the
                project, and the first <code className="text-zinc-200">push</code>{" "}
                populates README, cover screenshot, and tech stack.
              </li>
              <li>
                <strong className="text-zinc-200">Private repo made public:</strong>{" "}
                <code className="text-zinc-200">repository.publicized</code> extracts
                metadata &amp; publishes it to your portfolio API.
              </li>
              <li>
                <strong className="text-zinc-200">Repo made private or deleted:</strong>{" "}
                <code className="text-zinc-200">repository.privatized</code> /{" "}
                <code className="text-zinc-200">deleted</code> immediately removes it
                from the public API.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 2: GitHub App Configuration (Operator / Self-Hosters) */}
        <section id="github-app" className="scroll-mt-24 space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            2. GitHub App Settings (One-Time Operator Setup)
          </h2>
          <p className="text-sm text-zinc-400">
            End users only authorize &amp; install the app. If you are hosting this
            SaaS instance yourself, verify these fields on your GitHub App settings
            page once:
          </p>
          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">GitHub App Setting</th>
                  <th className="px-4 py-3">Required Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-zinc-300">
                <tr>
                  <td className="px-4 py-3 font-medium text-white">Callback URL</td>
                  <td className="px-4 py-3 font-mono text-xs text-emerald-300">
                    https://YOUR_DOMAIN/api/auth/callback/github
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-white">Setup URL</td>
                  <td className="px-4 py-3 font-mono text-xs text-emerald-300">
                    https://YOUR_DOMAIN/api/github/install/callback
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-white">Webhook URL</td>
                  <td className="px-4 py-3 font-mono text-xs text-emerald-300">
                    https://YOUR_DOMAIN/api/webhooks/github (or smee.io tunnel locally)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-white">
                    Repository Permissions
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <code>Contents: Read-only</code>, <code>Metadata: Read-only</code>
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-white">
                    Subscribe to Events
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <code>Repository</code>, <code>Push</code>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Public JSON API */}
        <section id="api" className="scroll-mt-24 space-y-6">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-400" />
            3. Public Portfolio JSON API
          </h2>

          <div className="space-y-3 text-sm text-zinc-300">
            <p>
              Authenticate every request with either{" "}
              <code className="rounded bg-zinc-900 px-1.5 py-0.5 text-emerald-300">
                Authorization: Bearer pk_live_...
              </code>{" "}
              or{" "}
              <code className="rounded bg-zinc-900 px-1.5 py-0.5 text-emerald-300">
                x-api-key: pk_live_...
              </code>
              .
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                  GET
                </span>
                <span className="text-white">/api/v1/projects</span>
              </div>
              <p className="text-sm text-zinc-400">
                Returns all published, public projects for the API key owner.
              </p>
              <div className="grid gap-2 text-xs font-mono text-zinc-400 sm:grid-cols-2">
                <div>
                  <span className="text-zinc-200">?featured=true</span> — only
                  featured projects
                </div>
                <div>
                  <span className="text-zinc-200">?tag=nextjs</span> — filter by
                  language, topic, or detected stack
                </div>
                <div>
                  <span className="text-zinc-200">?sort=order|updated|stars</span> —
                  sort order (default: featured + displayOrder)
                </div>
                <div>
                  <span className="text-zinc-200">?limit=20&amp;offset=0</span> —
                  pagination (max 100)
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                  GET
                </span>
                <span className="text-white">/api/v1/projects/:slug</span>
              </div>
              <p className="text-sm text-zinc-400">
                Returns full details for a single published project, including{" "}
                <code className="text-zinc-200">readmeRaw</code> and{" "}
                <code className="text-zinc-200">languages</code> breakdown.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 overflow-hidden">
            <div className="border-b border-zinc-800 px-4 py-2.5 text-xs font-mono text-zinc-400">
              Sample Response — GET /api/v1/projects
            </div>
            <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-zinc-300 font-mono">
              <code>{LIST_RESPONSE_EXAMPLE}</code>
            </pre>
          </div>

          <div id="fields" className="scroll-mt-24 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Field</th>
                  <th className="px-4 py-3">Source &amp; Portfolio Usage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs text-zinc-300">
                <tr>
                  <td className="px-4 py-2.5 font-mono text-emerald-300">
                    homepageUrl
                  </td>
                  <td className="px-4 py-2.5 text-zinc-400">
                    Synced from GitHub&apos;s{" "}
                    <strong className="text-zinc-200">About → Website</strong> field
                    (auto-normalized with <code className="text-zinc-200">https://</code>).
                    Use this to render a <strong>Live Demo</strong> button when present.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-emerald-300">
                    repoUrl
                  </td>
                  <td className="px-4 py-2.5 text-zinc-400">
                    GitHub repository URL for your <strong>Source Code</strong> button.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-emerald-300">
                    aiSummary / description
                  </td>
                  <td className="px-4 py-2.5 text-zinc-400">
                    AI-generated (or README fallback) project summary; falls back cleanly
                    with <code className="text-zinc-200">aiSummary ?? description</code>.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-emerald-300">
                    detectedStack / topics
                  </td>
                  <td className="px-4 py-2.5 text-zinc-400">
                    Frameworks &amp; tools extracted from manifests (
                    <code className="text-zinc-200">package.json</code>,{" "}
                    <code className="text-zinc-200">pyproject.toml</code>,{" "}
                    <code className="text-zinc-200">Cargo.toml</code>,{" "}
                    <code className="text-zinc-200">go.mod</code>,{" "}
                    <code className="text-zinc-200">Dockerfile</code>) plus GitHub
                    topics.
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono text-emerald-300">
                    coverImageUrl
                  </td>
                  <td className="px-4 py-2.5 text-zinc-400">
                    First non-badge screenshot detected in <code className="text-zinc-200">README.md</code>{" "}
                    (or custom override from the dashboard).
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: Code Snippets */}
        <section id="examples" className="scroll-mt-24 space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Code2 className="h-5 w-5 text-emerald-400" />
            4. Portfolio Integration Examples (All Popular Stacks)
          </h2>
          <p className="text-sm text-zinc-400">
            Copy a starter snippet for your portfolio stack—each example fetches{" "}
            <code className="text-zinc-200">/api/v1/projects</code> and renders a{" "}
            <strong className="text-zinc-200">Live Demo</strong> button from{" "}
            <code className="text-zinc-200">homepageUrl</code>.
          </p>

          <IntegrationSnippets appUrl={appUrl} />

          <div id="outgoing-webhooks" className="scroll-mt-24 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-white text-sm">
              <Webhook className="h-4 w-4 text-emerald-400" />
              Outgoing Rebuild Webhooks
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              Add a Vercel/Netlify Deploy Hook or custom URL in{" "}
              <strong>Webhooks &amp; Logs</strong> to rebuild static portfolios
              automatically on{" "}
              <code className="text-zinc-200">project.published</code>,{" "}
              <code className="text-zinc-200">project.updated</code>, and{" "}
              <code className="text-zinc-200">project.unpublished</code>. Payloads
              are signed with{" "}
              <code className="text-zinc-200">X-PortfolioSync-Signature</code>{" "}
              (HMAC-SHA256) when a secret is provided.
            </p>
          </div>
        </section>
      </main>
      </div>

      <footer className="border-t border-zinc-800/80 py-6 text-center text-xs text-zinc-500">
        PortfolioSync ·{" "}
        <Link href="/" className="hover:text-zinc-300">
          Home
        </Link>{" "}
        ·{" "}
        <Link href="/dashboard" className="hover:text-zinc-300">
          Dashboard
        </Link>
      </footer>
    </div>
  );
}
