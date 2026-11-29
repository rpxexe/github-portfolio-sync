import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileCode2,
  GitBranch,
  Globe,
  Lock,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Webhook,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LiveSyncShowcase } from "@/components/LiveSyncShowcase";
import { ScrollReveal } from "@/components/ScrollReveal";

async function HeaderAuthButton() {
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
    <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10 pt-6">
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
        {messages[error] ?? `Authentication error: ${error}`}
      </div>
    </div>
  );
}

const FEATURES = [
  {
    icon: Webhook,
    title: "Instant Visibility Sync",
    description:
      "Automatically reacts to repository.created, publicized, privatized, edited, and push events across your account—no per-repo webhook setup.",
  },
  {
    icon: Globe,
    title: "About Website → Live Demo",
    description:
      "Reads GitHub's About → Website field (repo.homepage), normalizes https://, and exposes homepageUrl so your portfolio renders a Live Demo button automatically.",
  },
  {
    icon: FileCode2,
    title: "Deep Stack Detection",
    description:
      "Inspects package.json, pyproject.toml, requirements.txt, Cargo.toml, go.mod, and Dockerfile to tag frameworks like Next.js, FastAPI, Prisma, or Docker.",
  },
  {
    icon: Sparkles,
    title: "AI Project Summarizer",
    description:
      "Generates crisp 2-sentence portfolio summaries via OpenRouter, Gemini, or OpenAI, with a deterministic README parser fallback when AI is disabled.",
  },
  {
    icon: Eye,
    title: "README & Screenshot Extraction",
    description:
      "Strips badges and HTML clutter into clean excerpts and detects your first non-badge hero screenshot, resolving relative GitHub paths automatically.",
  },
  {
    icon: Lock,
    title: "Zero Private Repo Leaks",
    description:
      "Private repositories are strictly excluded from the Public API. Switch a repo back to private or delete it, and it disappears immediately.",
  },
  {
    icon: SlidersHorizontal,
    title: "Field Locks & Overrides",
    description:
      "Customize titles, summaries, demo links, cover images, featured flags, or display order in the dashboard—edited fields stay locked across pushes.",
  },
  {
    icon: Zap,
    title: "Outgoing Rebuild Hooks",
    description:
      "Trigger Vercel/Netlify deploy hooks or HMAC-SHA256 signed custom webhooks whenever a project is published, updated, or hidden.",
  },
];

const WORKFLOW_EVENTS = [
  {
    event: "repository.created (public)",
    result: "Creates project, extracts metadata & publishes to your API",
  },
  {
    event: "repository.publicized",
    result: "Private → Public transition triggers full README, stack & AI sync",
  },
  {
    event: "repository.edited",
    result: "Updates description, topics & About Website (homepageUrl)",
  },
  {
    event: "push (default branch)",
    result: "Refreshes README excerpt, screenshot & dependencies automatically",
  },
  {
    event: "repository.privatized",
    result: "Immediately unpublishes project from Public API & fires hook",
  },
];

export default function HomePage(props: PageProps<"/">) {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100 relative overflow-x-hidden">
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(16,185,129,0.16),transparent)] animate-glow-breathe"
      />

      <header className="border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 lg:px-10 py-4">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <GitBranch className="h-4 w-4" />
              </span>
              <span>PortfolioSync</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm">
              <a href="#features" className="text-zinc-400 hover:text-white transition">
                Features
              </a>
              <a
                href="#how-it-works"
                className="text-zinc-400 hover:text-white transition"
              >
                How It Works
              </a>
              <Link href="/docs" className="text-zinc-400 hover:text-white transition">
                Docs
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/docs"
              className="md:hidden text-sm text-zinc-400 hover:text-white transition"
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

      <main className="flex-1 relative">
        {/* Hero */}
        <section className="mx-auto max-w-[1400px] px-6 lg:px-10 pt-10 pb-16 lg:pt-14 lg:pb-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6 min-w-0 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300 animate-fade-up">
                <Zap className="h-3.5 w-3.5" />
                GitHub App Webhooks · Neon PostgreSQL · Public JSON API
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl xl:text-6xl leading-[1.08] animate-fade-up-delay-1">
                Make a repo public.
                <br />
                <span className="text-emerald-400">
                  Your portfolio updates itself.
                </span>
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg animate-fade-up-delay-2">
                Authorize your GitHub account once. Whenever you create a new public
                repository, push code, or flip a private project to public,
                PortfolioSync extracts your README, tech stack, AI summary, and{" "}
                <strong className="text-zinc-200">About Website</strong> live demo
                link—and delivers it to any portfolio via one JSON API.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2 animate-fade-up-delay-3">
                <a
                  href="/api/auth/github"
                  className="group inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 hover:bg-emerald-400"
                >
                  Connect GitHub Account
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 transition hover:-translate-y-0.5 hover:border-zinc-700 hover:bg-zinc-800"
                >
                  Open Dashboard
                </Link>
                <Link
                  href="/docs"
                  className="group inline-flex items-center gap-1.5 rounded-lg px-3 py-3 text-sm font-medium text-zinc-400 transition hover:text-white"
                >
                  Read Docs
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>

              <div className="grid gap-3 pt-4 sm:grid-cols-3 text-xs text-zinc-400 border-t border-zinc-800/80 animate-fade-up-delay-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Backfills existing public repos</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Syncs live demo URLs automatically</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Works with any frontend stack</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <LiveSyncShowcase />
            </div>
          </div>
        </section>

        {/* How it works + Event Matrix */}
        <section
          id="how-it-works"
          className="border-t border-zinc-800/80 bg-zinc-900/25 py-20"
        >
          <div className="mx-auto max-w-[1400px] px-6 lg:px-10 space-y-12">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  How It Works
                </div>
                <h2 className="mt-1 text-3xl font-bold tracking-tight text-white">
                  Zero manual JSON updates after setup
                </h2>
              </div>
              <p className="max-w-xl text-sm text-zinc-400">
                Built on a multi-tenant GitHub App rather than fragile per-repo
                webhooks—so even brand-new repositories are captured the instant you
                create them.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <ScrollReveal delayMs={0}>
                <div className="h-full rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-3 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/30">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-bold font-mono text-emerald-300 ring-1 ring-emerald-500/30">
                    01
                  </div>
                  <h3 className="text-lg font-semibold text-white">
                    Sign in &amp; Install GitHub App
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-400">
                    Authenticate with GitHub and install the PortfolioSync App on{" "}
                    <strong className="text-zinc-200">All repositories</strong>. Your
                    existing public repos are backfilled immediately while private ones
                    stay untouched.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={90}>
                <div className="h-full rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-3 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/30">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-bold font-mono text-emerald-300 ring-1 ring-emerald-500/30">
                    02
                  </div>
                  <h3 className="text-lg font-semibold text-white">
                    Push, Edit, or Flip Visibility
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-400">
                    Every signed webhook updates Neon PostgreSQL in the background:
                    README parsing, dependency stack detection,{" "}
                    <code className="text-zinc-200">homepageUrl</code> live link, cover
                    image, and optional AI summary.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={180}>
                <div className="h-full rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-3 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/30">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-bold font-mono text-emerald-300 ring-1 ring-emerald-500/30">
                    03
                  </div>
                  <h3 className="text-lg font-semibold text-white">
                    Fetch via Scoped API Key
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-400">
                    Create a revocable <code className="text-zinc-200">pk_live_...</code>{" "}
                    key with optional CORS restrictions and query{" "}
                    <code className="text-zinc-200">GET /api/v1/projects</code> from
                    your portfolio—plus optional Vercel/Netlify rebuild hooks.
                  </p>
                </div>
              </ScrollReveal>
            </div>

            {/* Event Matrix */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
              <div className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Automated GitHub Event Lifecycle
                </div>
                <span className="text-xs text-zinc-500 font-mono">
                  HMAC-SHA256 verified · Idempotent
                </span>
              </div>
              <div className="divide-y divide-zinc-800/70">
                {WORKFLOW_EVENTS.map((row) => (
                  <div
                    key={row.event}
                    className="grid gap-2 px-6 py-3.5 sm:grid-cols-12 sm:items-center text-sm"
                  >
                    <div className="sm:col-span-4 font-mono text-xs text-emerald-300">
                      {row.event}
                    </div>
                    <div className="sm:col-span-8 text-zinc-400">{row.result}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Features */}
        <section
          id="features"
          className="border-t border-zinc-800/80 py-20"
        >
          <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Capabilities
              </div>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-white">
                Everything a developer portfolio backend needs
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Designed to turn raw GitHub repositories into clean, structured
                portfolio cards without maintaining a CMS.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <ScrollReveal key={feat.title} delayMs={(idx % 4) * 70}>
                    <div className="group h-full rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/35 hover:bg-zinc-900/85">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20 transition group-hover:scale-105 group-hover:bg-emerald-500/20">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-4 font-semibold text-white">{feat.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                        {feat.description}
                      </p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-zinc-800/80 py-16">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
            <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-zinc-900 to-zinc-900 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-2xl font-bold text-white sm:text-3xl">
                  Ready to automate your portfolio showcase?
                </h2>
                <p className="text-sm sm:text-base text-zinc-400">
                  Connect your GitHub account, install the app once, and let every
                  new public project ship straight to your website.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="/api/auth/github"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition"
                >
                  Get Started with GitHub
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition"
                >
                  View Documentation
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800/80 py-6">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>PortfolioSync</span>
          <div className="flex items-center gap-5">
            <Link href="/docs" className="hover:text-zinc-300">
              Docs &amp; API Reference
            </Link>
            <Link href="/dashboard" className="hover:text-zinc-300">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
