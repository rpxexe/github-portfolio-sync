"use client";

import { useEffect, useState } from "react";
import { Check, Code2, Copy } from "lucide-react";

type SnippetKey =
  | "nextjs"
  | "react"
  | "astro"
  | "vue"
  | "svelte"
  | "html"
  | "python"
  | "curl"
  | "powershell";

const FRAMEWORKS: Array<{ id: SnippetKey; label: string }> = [
  { id: "nextjs", label: "Next.js" },
  { id: "react", label: "React" },
  { id: "astro", label: "Astro" },
  { id: "vue", label: "Vue / Nuxt" },
  { id: "svelte", label: "SvelteKit" },
  { id: "html", label: "HTML / JS" },
  { id: "python", label: "Python" },
  { id: "curl", label: "cURL" },
  { id: "powershell", label: "PowerShell" },
];

interface IntegrationSnippetsProps {
  appUrl: string;
  apiKey?: string;
  sampleSlug?: string;
}

export function IntegrationSnippets({
  appUrl,
  apiKey = "pk_live_YOUR_API_KEY",
  sampleSlug = "your-repo-slug",
}: IntegrationSnippetsProps) {
  const [activeTab, setActiveTab] = useState<SnippetKey>("nextjs");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState(appUrl);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      const id = requestAnimationFrame(() =>
        setOrigin(window.location.origin)
      );
      return () => cancelAnimationFrame(id);
    }
  }, []);

  const snippets: Record<SnippetKey, string> = {
    nextjs: `// app/projects/page.tsx (Next.js App Router — Server Component)
export const revalidate = 60;

export default async function ProjectsPage() {
  const res = await fetch("${origin}/api/v1/projects?sort=order", {
    headers: {
      Authorization: \`Bearer \${process.env.PORTFOLIOSYNC_API_KEY}\`,
    },
    next: { revalidate: 60 },
  });

  if (!res.ok) throw new Error("Failed to load portfolio projects");
  const { projects } = await res.json();

  return (
    <section className="grid gap-6 md:grid-cols-2">
      {projects.map((project: any) => (
        <article key={project.id} className="rounded-xl border p-6">
          {project.coverImageUrl && (
            <img src={project.coverImageUrl} alt={project.name} className="mb-4 rounded-lg" />
          )}
          <h3 className="text-lg font-semibold">{project.name}</h3>
          <p className="mt-2 text-sm opacity-80">
            {project.aiSummary ?? project.description}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {project.detectedStack.map((tech: string) => (
              <span key={tech} className="rounded border px-2 py-0.5 text-xs">
                {tech}
              </span>
            ))}
          </div>

          <div className="mt-4 flex gap-3">
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            {/* homepageUrl is synced from GitHub's About -> Website field */}
            {project.homepageUrl && (
              <a href={project.homepageUrl} target="_blank" rel="noopener noreferrer">
                Live Demo ↗
              </a>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}`,

    react: `// src/components/PortfolioProjects.tsx (React + Vite)
import { useEffect, useState } from "react";

interface Project {
  id: string;
  slug: string;
  name: string;
  aiSummary: string | null;
  description: string | null;
  homepageUrl: string | null;
  repoUrl: string;
  detectedStack: string[];
}

export function PortfolioProjects() {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    fetch("${origin}/api/v1/projects?sort=order", {
      headers: { "x-api-key": "${apiKey}" },
    })
      .then((res) => res.json())
      .then((data) => setProjects(data.projects ?? []));
  }, []);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {projects.map((project) => (
        <article key={project.id} className="rounded-xl border p-6">
          <h3>{project.name}</h3>
          <p>{project.aiSummary ?? project.description}</p>
          <div className="mt-4 flex gap-3">
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
              Source Code
            </a>
            {project.homepageUrl && (
              <a href={project.homepageUrl} target="_blank" rel="noopener noreferrer">
                Live Demo ↗
              </a>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}`,

    astro: `---
// src/pages/projects.astro (Astro)
const res = await fetch("${origin}/api/v1/projects?sort=order", {
  headers: {
    Authorization: \`Bearer \${import.meta.env.PORTFOLIOSYNC_API_KEY}\`,
  },
});
const { projects } = await res.json();
---

<section class="grid gap-6 md:grid-cols-2">
  {projects.map((project: any) => (
    <article class="rounded-xl border p-6">
      <h3>{project.name}</h3>
      <p>{project.aiSummary ?? project.description}</p>
      <div class="mt-4 flex gap-3">
        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
        {project.homepageUrl && (
          <a href={project.homepageUrl} target="_blank" rel="noopener noreferrer">
            Live Demo ↗
          </a>
        )}
      </div>
    </article>
  ))}
</section>`,

    vue: `<!-- components/ProjectsGrid.vue (Vue 3 / Nuxt) -->
<script setup lang="ts">
import { onMounted, ref } from "vue";

const projects = ref<any[]>([]);

onMounted(async () => {
  const res = await fetch("${origin}/api/v1/projects?sort=order", {
    headers: { "x-api-key": "${apiKey}" },
  });
  const data = await res.json();
  projects.value = data.projects ?? [];
});
</script>

<template>
  <section class="grid gap-6 md:grid-cols-2">
    <article v-for="p in projects" :key="p.id" class="rounded-xl border p-6">
      <h3>{{ p.name }}</h3>
      <p>{{ p.aiSummary ?? p.description }}</p>
      <div class="mt-4 flex gap-3">
        <a :href="p.repoUrl" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a
          v-if="p.homepageUrl"
          :href="p.homepageUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          Live Demo ↗
        </a>
      </div>
    </article>
  </section>
</template>`,

    svelte: `<!-- src/routes/projects/+page.svelte (SvelteKit) -->
<script lang="ts">
  import { onMount } from "svelte";
  let projects: any[] = [];

  onMount(async () => {
    const res = await fetch("${origin}/api/v1/projects?sort=order", {
      headers: { "x-api-key": "${apiKey}" },
    });
    const data = await res.json();
    projects = data.projects ?? [];
  });
</script>

<div class="grid gap-6 md:grid-cols-2">
  {#each projects as project (project.id)}
    <article class="rounded-xl border p-6">
      <h3>{project.name}</h3>
      <p>{project.aiSummary ?? project.description}</p>
      <div class="mt-4 flex gap-3">
        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
        {#if project.homepageUrl}
          <a href={project.homepageUrl} target="_blank" rel="noopener noreferrer">
            Live Demo ↗
          </a>
        {/if}
      </div>
    </article>
  {/each}
</div>`,

    html: `<!-- Vanilla HTML + JavaScript (Static Portfolio) -->
<div id="projects-grid"></div>
<script>
  async function loadPortfolioProjects() {
    const res = await fetch("${origin}/api/v1/projects?sort=order", {
      headers: { "x-api-key": "${apiKey}" },
    });
    const { projects } = await res.json();

    const container = document.getElementById("projects-grid");
    container.innerHTML = projects.map((p) => \`
      <article class="project-card">
        <h3>\${p.name}</h3>
        <p>\${p.aiSummary || p.description || ""}</p>
        <div class="actions">
          <a href="\${p.repoUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
          \${p.homepageUrl
            ? \`<a href="\${p.homepageUrl}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>\`
            : ""}
        </div>
      </article>
    \`).join("");
  }
  loadPortfolioProjects();
</script>`,

    python: `# Python (FastAPI / Flask / Django backend)
import os
import requests

resp = requests.get(
    "${origin}/api/v1/projects",
    params={"sort": "order"},
    headers={"Authorization": f"Bearer {os.environ['PORTFOLIOSYNC_API_KEY']}"},
    timeout=10,
)
resp.raise_for_status()
projects = resp.json()["projects"]

for p in projects:
    print(p["slug"], "-> live:", p.get("homepageUrl"), "| repo:", p["repoUrl"])`,

    curl: `# Fetch all published public projects (single-line; use the PowerShell tab on Windows PowerShell)
curl -s "${origin}/api/v1/projects?sort=order" -H "Authorization: Bearer ${apiKey}"

# Format fields with jq (double-quoted filter works across Bash, CMD, and PowerShell)
curl -s "${origin}/api/v1/projects?sort=order" -H "Authorization: Bearer ${apiKey}" | jq ".projects[] | {name, slug, homepageUrl, repoUrl, detectedStack}"

# Fetch a single project by slug or repo name (includes full readmeRaw)
curl -s "${origin}/api/v1/projects/${sampleSlug}" -H "x-api-key: ${apiKey}"`,

    powershell: `# Windows PowerShell: Fetch all published public projects
Invoke-RestMethod -Uri "${origin}/api/v1/projects?sort=order" -Headers @{ Authorization = "Bearer ${apiKey}" } | ConvertTo-Json -Depth 6

# Windows PowerShell: Fetch a single project by slug or repo name
Invoke-RestMethod -Uri "${origin}/api/v1/projects/${sampleSlug}" -Headers @{ "x-api-key" = "${apiKey}" } | ConvertTo-Json -Depth 6`,
  };

  async function handleCopy() {
    await navigator.clipboard.writeText(snippets[activeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Code2 className="h-4 w-4 text-emerald-400" />
          Fetch &amp; Render Live Button in Any Stack
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {FRAMEWORKS.map((fw) => (
            <button
              key={fw.id}
              type="button"
              onClick={() => setActiveTab(fw.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                activeTab === fw.id
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {fw.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleCopy}
            className="ml-1 inline-flex items-center gap-1 rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
          >
            {copied ? (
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
        <code>{snippets[activeTab]}</code>
      </pre>
    </div>
  );
}
