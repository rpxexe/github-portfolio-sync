export function slugifyRepoName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
}

export function normalizeHomepageUrl(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

const BADGE_URL_PATTERNS = [
  "shields.io",
  "badgen.net",
  "badge.fury.io",
  "travis-ci.",
  "circleci.com",
  "codecov.io",
  "coveralls.io",
  "github.com/",
  "/workflows/",
  "vercel.com/button",
  "netlify.com/img/deploy",
];

function isLikelyBadgeUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (lower.endsWith(".svg") && (lower.includes("badge") || lower.includes("shield"))) {
    return true;
  }
  return BADGE_URL_PATTERNS.some((pattern) => {
    if (pattern === "github.com/") {
      return lower.includes("github.com/") && lower.includes("/badge.svg");
    }
    return lower.includes(pattern);
  });
}

function resolveRepoAssetUrl(
  rawUrl: string,
  owner: string,
  repo: string,
  branch: string
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("data:")) {
    return null;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\.?\//, "");
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${cleanPath}`;
}

export function extractCoverImageUrl(
  markdown: string,
  owner: string,
  repo: string,
  branch = "main"
): string | null {
  if (!markdown) return null;

  const candidates: string[] = [];

  // Match Markdown images: ![alt](url)
  const mdImageRegex = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const match of markdown.matchAll(mdImageRegex)) {
    if (match[1]) candidates.push(match[1]);
  }

  // Match HTML <img src="...">
  const htmlImgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  for (const match of markdown.matchAll(htmlImgRegex)) {
    if (match[1]) candidates.push(match[1]);
  }

  for (const candidate of candidates) {
    if (isLikelyBadgeUrl(candidate)) continue;
    const resolved = resolveRepoAssetUrl(candidate, owner, repo, branch);
    if (resolved) return resolved;
  }

  return null;
}

export function cleanReadmeExcerpt(markdown: string, maxLength = 420): string {
  if (!markdown) return "";

  const text = markdown
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, " ")
    // Remove HTML comments and tags
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    // Remove Markdown images (and linked badges [![alt](img)](link))
    .replace(/\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    // Replace Markdown links [label](url) with label
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Strip heading hashes, blockquotes, list markers, inline code, emphasis
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+>]+\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*_~]+/g, "")
    // Collapse whitespace
    .replace(/\s+/g, " ")
    .trim();

  if (text.length <= maxLength) {
    return text;
  }
  const sliced = text.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

const NPM_PACKAGE_MAP: Record<string, string> = {
  next: "Next.js",
  react: "React",
  vue: "Vue.js",
  nuxt: "Nuxt",
  svelte: "Svelte",
  astro: "Astro",
  typescript: "TypeScript",
  tailwindcss: "Tailwind CSS",
  "@tailwindcss/turbopack": "Tailwind CSS",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  "drizzle-orm": "Drizzle ORM",
  "@neondatabase/serverless": "Neon",
  "@supabase/supabase-js": "Supabase",
  express: "Express",
  fastify: "Fastify",
  hono: "Hono",
  "@trpc/server": "tRPC",
  zod: "Zod",
  stripe: "Stripe",
  octokit: "Octokit",
  "next-auth": "Auth.js",
  jose: "Jose",
  mongoose: "MongoDB",
  pg: "PostgreSQL",
  redis: "Redis",
  ioredis: "Redis",
  vitest: "Vitest",
  playwright: "Playwright",
  "@playwright/test": "Playwright",
  "framer-motion": "Framer Motion",
  "socket.io": "Socket.IO",
  "@google/genai": "Gemini AI",
  openai: "OpenAI",
};

const PYTHON_PACKAGE_MAP: Array<[RegExp, string]> = [
  [/\bfastapi\b/i, "FastAPI"],
  [/\bdjango\b/i, "Django"],
  [/\bflask\b/i, "Flask"],
  [/\bsqlalchemy\b/i, "SQLAlchemy"],
  [/\bpydantic\b/i, "Pydantic"],
  [/\bpytorch\b|\btorch\b/i, "PyTorch"],
  [/\btensorflow\b/i, "TensorFlow"],
  [/\blangchain\b/i, "LangChain"],
  [/\bpandas\b/i, "Pandas"],
  [/\bnumpy\b/i, "NumPy"],
  [/\bstreamlit\b/i, "Streamlit"],
  [/\bpytest\b/i, "pytest"],
  [/\bcelery\b/i, "Celery"],
];

const RUST_CRATE_MAP: Array<[RegExp, string]> = [
  [/\bactix-web\b/i, "Actix Web"],
  [/\baxum\b/i, "Axum"],
  [/\btokio\b/i, "Tokio"],
  [/\bserde\b/i, "Serde"],
  [/\bsqlx\b/i, "SQLx"],
  [/\btiny_http\b|\breqwest\b/i, "Reqwest"],
];

const GO_MODULE_MAP: Array<[RegExp, string]> = [
  [/github\.com\/gin-gonic\/gin/i, "Gin"],
  [/github\.com\/gofiber\/fiber/i, "Fiber"],
  [/github\.com\/labstack\/echo/i, "Echo"],
  [/gorm\.io\/gorm/i, "GORM"],
  [/github\.com\/jackc\/pgx/i, "PostgreSQL"],
];

export interface ManifestFilesInput {
  packageJson?: string | null;
  pyprojectToml?: string | null;
  requirementsTxt?: string | null;
  cargoToml?: string | null;
  goMod?: string | null;
  hasDockerfile?: boolean;
}

export function detectStackFromManifests(files: ManifestFilesInput): string[] {
  const detected = new Set<string>();

  if (files.packageJson) {
    try {
      const parsed = JSON.parse(files.packageJson) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const allDeps = {
        ...parsed.dependencies,
        ...parsed.devDependencies,
      };
      for (const pkg of Object.keys(allDeps)) {
        const label = NPM_PACKAGE_MAP[pkg];
        if (label) detected.add(label);
      }
    } catch {
      // Ignore malformed package.json
    }
  }

  const pyText = [files.pyprojectToml, files.requirementsTxt].filter(Boolean).join("\n");
  if (pyText) {
    detected.add("Python");
    for (const [regex, label] of PYTHON_PACKAGE_MAP) {
      if (regex.test(pyText)) detected.add(label);
    }
  }

  if (files.cargoToml) {
    detected.add("Rust");
    for (const [regex, label] of RUST_CRATE_MAP) {
      if (regex.test(files.cargoToml)) detected.add(label);
    }
  }

  if (files.goMod) {
    detected.add("Go");
    for (const [regex, label] of GO_MODULE_MAP) {
      if (regex.test(files.goMod)) detected.add(label);
    }
  }

  if (files.hasDockerfile) {
    detected.add("Docker");
  }

  return Array.from(detected);
}
