# PortfolioSync

Automatically sync newly created public GitHub repositories and private-to-public repository transitions to your personal portfolio via a **GitHub App**, **Neon PostgreSQL**, **Prisma**, and a **Public JSON API** — built with **Next.js (App Router)** and **Bun**.

## How It Works

1. Connect your GitHub account and install the **PortfolioSync GitHub App** on your account.
2. When you:
   - Create a **new public** repository (`repository.created`)
   - Change a **private** repository to **public** (`repository.publicized`)
   - Push updates to your default branch (`push`)
   - Flip a repository back to **private** (`repository.privatized`)
   PortfolioSync processes the signed webhook, extracts metadata, README, cover screenshot, dependency stack (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Dockerfile`), and optional AI summary, then publishes or unpublishes it in Neon PostgreSQL.
3. Your portfolio website fetches `GET /api/v1/projects` using a scoped `pk_live_...` API key (and optionally receives signed outgoing webhooks / Vercel rebuild triggers).

## Setup

### 1. Install dependencies & generate Prisma Client

```bash
bun install
bun run db:generate
```

### 2. Configure Neon PostgreSQL & GitHub App in `.env`

Copy `.env.example` to `.env` and fill in:
- `DATABASE_URL` (Neon pooled connection string) and `DIRECT_URL` (Neon direct connection string for migrations)
- `AUTH_SECRET` (`openssl rand -base64 32`)
- GitHub App credentials (`GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`)
  - **Callback URL**: `http://localhost:3000/api/auth/callback/github`
  - **Setup URL**: `http://localhost:3000/api/github/install/callback`
  - **Webhook URL**: Your tunnel URL (e.g. via `smee.io` or `cloudflared`) `/api/webhooks/github`
  - **Repository permissions**: `Metadata (Read)`, `Contents (Read)`
  - **Subscribe to events**: `Repository`, `Push`
- Optional `AI_PROVIDER` (`gemini` or `openai`) and `AI_API_KEY`

### 3. Push schema to Neon & run

```bash
bun run db:push
bun dev
```

### 4. Verify tests & build

```bash
bun test
bun run build
```
