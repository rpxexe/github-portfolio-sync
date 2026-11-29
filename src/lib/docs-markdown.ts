export function buildDocsMarkdown(appUrl: string): string {
  return `# PortfolioSync Documentation & API Reference

Base URL: ${appUrl}

## Overview
PortfolioSync connects to a GitHub account via a GitHub App and automatically syncs public repositories (and private-to-public transitions) into a structured JSON API for developer portfolios.

## Quick Start
1. Sign in with GitHub (\`/api/auth/github\`) and install the PortfolioSync GitHub App on "All repositories".
2. Existing public repositories are backfilled automatically (or via "Sync Public Repos").
3. Generate a scoped API key (\`pk_live_...\`) in Dashboard -> API & Snippets.
4. Fetch your projects from your portfolio using \`GET /api/v1/projects\`.

## Automatic GitHub Event Lifecycle
- \`repository.created\` (public): Creates project, extracts metadata, README, stack & AI summary, and publishes.
- \`repository.publicized\` (private -> public): Extracts full README, stack, \`homepageUrl\`, and publishes.
- \`repository.edited\`: Updates description, topics, and \`homepageUrl\` (About -> Website).
- \`push\` (default branch): Refreshes README excerpt, screenshot, and detected stack.
- \`repository.privatized\` / \`deleted\`: Immediately unpublishes project from the public API.

## Authentication
Send your API key in every request using either header:
- \`Authorization: Bearer pk_live_YOUR_API_KEY\`
- \`x-api-key: pk_live_YOUR_API_KEY\`

## Endpoints

### 1. List Published Projects
\`GET ${appUrl}/api/v1/projects\`

Query Parameters:
- \`featured=true\` — Return only featured projects.
- \`tag=nextjs\` — Filter by primary language, GitHub topic, or detected stack (case-insensitive).
- \`sort=order|updated|stars\` — Default \`order\` (featured first, then \`displayOrder\`, then \`repoPushedAt\`).
- \`limit=20\` — Max 100.
- \`offset=0\` — Pagination offset.

### 2. Get Single Project Details
\`GET ${appUrl}/api/v1/projects/:slug\`
Returns all project fields plus \`readmeRaw\` and \`languages\` byte breakdown.

## Project Response Fields
- \`id\`, \`slug\`, \`name\`, \`fullName\`
- \`description\`: Raw GitHub repository description
- \`aiSummary\`: Concise summary (AI-generated or deterministic README fallback)
- \`readmeExcerpt\`: Plain-text excerpt stripped of badges and HTML
- \`homepageUrl\`: Live deployed website URL synced from GitHub's **About -> Website** field (auto-normalized with \`https://\`). Render a "Live Demo" button when non-null.
- \`repoUrl\`: GitHub repository URL for "Source Code" button
- \`coverImageUrl\`: First non-badge image found in README.md (or custom override)
- \`primaryLanguage\`, \`languages\`, \`topics\`, \`detectedStack\`
- \`stars\`, \`forks\`, \`licenseName\`, \`isFeatured\`, \`displayOrder\`
- \`repoCreatedAt\`, \`repoPushedAt\`, \`lastSyncedAt\`

## Integration Example (TypeScript / Next.js)
\`\`\`tsx
const res = await fetch("${appUrl}/api/v1/projects?sort=order", {
  headers: {
    Authorization: \`Bearer \${process.env.PORTFOLIOSYNC_API_KEY}\`,
  },
  next: { revalidate: 60 },
});
const { projects } = await res.json();

// Render each project with Source + Live Demo (homepageUrl) buttons:
// {project.homepageUrl && <a href={project.homepageUrl} target="_blank" rel="noopener noreferrer">Live Demo</a>}
\`\`\`

## Outgoing Webhooks (Optional)
Register a Vercel/Netlify Deploy Hook or custom URL in Dashboard -> Webhooks & Logs.
Events: \`project.published\`, \`project.updated\`, \`project.unpublished\`.
Signed with \`X-PortfolioSync-Signature: sha256=<hmac>\` when a secret is set.
`;
}
