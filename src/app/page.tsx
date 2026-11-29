import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Eye,
  GitBranch,
  KeyRound,
  Lock,
  Sparkles,
  Webhook,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

async function HeaderAuthButton() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
      >
        Open Dashboard
        <ArrowRight className="h-4 w-4" />
      </Link>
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

const SAMPLE_RESPONSE = `{
  "projects": [
    {
      "slug": "neural-notes",
      "name": "neural-notes",
      "aiSummary": "Local-first semantic note workspace powered by embeddings, pgvector, and instant markdown sync.",
      "detectedStack": ["Next.js", "TypeScript", "Prisma", "Neon", "Tailwind CSS"],
      "homepageUrl": "https://neuralnotes.dev",
      "repoUrl": "https://github.com/you/neural-notes",
      "stars": 142,
      "isFeatured": true
    }
  ]
}`;

async function ErrorBanner({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  if (!error) return null;

  const messages: Record<string, string> = {
    invalid_oauth_state:
      "GitHub OAuth state expired or did not match your browser cookie. Make sure you start sign-in from the same host (e.g. http://localhost:3000) and try again.",
    missing_oauth_code: "GitHub did not return an authorization code.",
    oauth_not_configured:
      "GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET is missing in .env.",
    oauth_exchange_failed:
      "Failed to exchange the GitHub OAuth code for an access token. Verify your GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.",
    github_user_fetch_failed: "Could not fetch your GitHub profile.",
  };

  return (
    <div className="mx-auto max-w-6xl px-6 pt-6">
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
        {messages[error] ?? `Authentication error: ${error}`}
      </div>
    </div>
  );
}

export default function HomePage(props: PageProps<"/">) {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <GitBranch className="h-4 w-4" />
              </span>
              <span>PortfolioSync</span>
            </Link>
            <nav className="hidden sm:flex items-center gap-4 text-sm">
              <Link href="/docs" className="text-zinc-400 hover:text-white transition">
                Docs
              </Link>
              <Link href="/dashboard" className="text-zinc-400 hover:text-white transition">
                Dashboard
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/docs"
              className="sm:hidden text-sm text-zinc-400 hover:text-white transition"
            >
              Docs
            </Link>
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
              <HeaderAuthButton />
            </Suspense>
          </div>
        </div>
      </header>

      <Suspense fallback={null}>
        <ErrorBanner searchParams={props.searchParams} />
      </Suspense>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 lg:pt-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                Powered by GitHub App Webhooks &amp; Neon Postgres
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl leading-[1.12]">
                Make a repo public.
                <br />
                <span className="text-emerald-400">
                  Your portfolio updates itself.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                Connect your GitHub account once. Whenever you create a new public
                repository or flip a private project to public, PortfolioSync extracts
                your README, tech stack, and summary—and serves it straight to your
                portfolio via a single JSON API.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="/api/auth/github"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
                >
                  Connect GitHub Account
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
                >
                  View Dashboard
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-medium text-zinc-400 transition hover:text-white"
                >
                  Read Docs
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 text-xs text-zinc-400 font-mono">
                  <span>GET /api/v1/projects</span>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                    200 OK
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-zinc-300 font-mono">
                  <code>{SAMPLE_RESPONSE}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-zinc-800/80 bg-zinc-900/30 py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Built for real GitHub workflows
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              No manual JSON editing or per-repo webhook setup.
            </p>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <Webhook className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold text-white">
                  Instant Visibility Sync
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Listens for <code className="text-zinc-200">repository.created</code>,{" "}
                  <code className="text-zinc-200">publicized</code>,{" "}
                  <code className="text-zinc-200">privatized</code>, and{" "}
                  <code className="text-zinc-200">push</code> events automatically.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <Sparkles className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold text-white">
                  README &amp; Stack Extraction
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Parses <code className="text-zinc-200">package.json</code>,{" "}
                  <code className="text-zinc-200">pyproject.toml</code>,{" "}
                  <code className="text-zinc-200">Cargo.toml</code>,{" "}
                  <code className="text-zinc-200">go.mod</code>, cover images, and
                  optional AI summaries.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <Lock className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold text-white">
                  Zero Private Repo Leaks
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Private repos are never exposed. Flip a repo back to private and it
                  immediately vanishes from your portfolio API.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <KeyRound className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold text-white">
                  Scoped Public JSON API
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Fetch your projects from Next.js, Astro, React, or static sites using
                  revocable <code className="text-zinc-200">pk_live_...</code> keys
                  with CORS control.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <Eye className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold text-white">
                  Custom Overrides &amp; Locks
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Tweak project summaries, live URLs, featured flags, or display order
                  in the dashboard—edited fields stay locked across future pushes.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <Code2 className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold text-white">
                  Outgoing Rebuild Hooks
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Optionally ping Vercel, Netlify, or your custom endpoint whenever a
                  project is published or updated.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800/80 py-6 text-center text-xs text-zinc-500">
        PortfolioSync ·{" "}
        <Link href="/docs" className="hover:text-zinc-300">
          Docs &amp; API Reference
        </Link>{" "}
        · Built with Next.js, Bun, Prisma &amp; Neon PostgreSQL
      </footer>
    </div>
  );
}
