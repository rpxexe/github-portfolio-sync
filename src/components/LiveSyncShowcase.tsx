"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Sparkles } from "lucide-react";

interface DemoScenario {
  id: string;
  eventLabel: string;
  badge: string;
  slug: string;
  name: string;
  aiSummary: string;
  detectedStack: string[];
  homepageUrl: string;
  repoUrl: string;
  stars: number;
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "publicized",
    eventLabel: "repository.publicized",
    badge: "Private → Public",
    slug: "neural-notes",
    name: "neural-notes",
    aiSummary:
      "Local-first semantic note workspace powered by embeddings, pgvector, and instant markdown sync.",
    detectedStack: ["Next.js", "TypeScript", "Prisma", "Neon", "Tailwind CSS"],
    homepageUrl: "https://neuralnotes.dev",
    repoUrl: "https://github.com/you/neural-notes",
    stars: 142,
  },
  {
    id: "created",
    eventLabel: "repository.created",
    badge: "New Public Repo",
    slug: "ai-code-reviewer",
    name: "ai-code-reviewer",
    aiSummary:
      "Automated pull request review bot that analyzes diffs, security patterns, and test coverage in real time.",
    detectedStack: ["TypeScript", "Octokit", "OpenRouter", "Bun", "PostgreSQL"],
    homepageUrl: "https://codereviewer.app",
    repoUrl: "https://github.com/you/ai-code-reviewer",
    stars: 89,
  },
  {
    id: "edited",
    eventLabel: "repository.edited",
    badge: "About Website Synced",
    slug: "vector-search-api",
    name: "vector-search-api",
    aiSummary:
      "High-throughput semantic search service with hybrid BM25 + vector ranking and Docker deployment.",
    detectedStack: ["Python", "FastAPI", "Pydantic", "PostgreSQL", "Docker"],
    homepageUrl: "https://vector-api.dev",
    repoUrl: "https://github.com/you/vector-search-api",
    stars: 214,
  },
];

export function LiveSyncShowcase() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SCENARIOS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const current = SCENARIOS[index];

  const jsonText = `{
  "projects": [
    {
      "slug": "${current.slug}",
      "name": "${current.name}",
      "aiSummary": "${current.aiSummary}",
      "detectedStack": ${JSON.stringify(current.detectedStack)},
      "homepageUrl": "${current.homepageUrl}",
      "repoUrl": "${current.repoUrl}",
      "stars": ${current.stars},
      "isFeatured": true
    }
  ]
}`;

  return (
    <div
      className="space-y-4 animate-fade-up-delay-2"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Interactive Event Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {SCENARIOS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setIndex(i)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-mono transition cursor-pointer ${
              i === index
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 shadow-sm shadow-emerald-500/10"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                i === index ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"
              }`}
            />
            {item.badge}
          </button>
        ))}
      </div>

      {/* Animated Pipeline Status Pill Bar */}
      <div className="relative overflow-hidden flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/75 px-4 py-3 text-xs">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-500/10 to-transparent animate-flow-shimmer"
        />
        <div className="relative flex items-center gap-2 font-mono text-zinc-200">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          {current.eventLabel}
        </div>
        <span className="relative text-zinc-500">→</span>
        <span className="relative font-mono text-zinc-300 inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-emerald-400" />
          README + AI + Stack
        </span>
        <span className="relative text-zinc-500">→</span>
        <span className="relative rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-emerald-300">
          GET /api/v1/projects
        </span>
      </div>

      {/* JSON Output Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 shadow-2xl overflow-hidden transition-all duration-300">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 text-xs text-zinc-400 font-mono">
          <span>GET /api/v1/projects?sort=order</span>
          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
            200 OK
          </span>
        </div>
        <pre
          key={current.id}
          className="whitespace-pre-wrap break-words p-4 text-xs leading-relaxed text-zinc-300 font-mono animate-fade-up"
        >
          <code>{jsonText}</code>
        </pre>
      </div>

      {/* Resulting Rendered Portfolio Card Preview */}
      <div
        key={`card-${current.id}`}
        className="rounded-xl border border-zinc-800/90 bg-zinc-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:border-emerald-500/30 animate-fade-up"
      >
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
            Rendered in Your Portfolio
          </div>
          <div className="mt-0.5 font-semibold text-white truncate">
            {current.name}
          </div>
          <div className="text-xs text-zinc-400 truncate">
            {current.detectedStack.join(" · ")}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 transition hover:border-zinc-500">
            GitHub <ExternalLink className="h-3 w-3" />
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 shadow-sm shadow-emerald-500/25 transition hover:bg-emerald-400">
            Live Demo <ExternalLink className="h-3 w-3" />
          </span>
        </div>
      </div>
    </div>
  );
}
