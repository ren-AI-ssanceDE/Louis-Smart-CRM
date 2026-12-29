# 💻 Installation, System Start & Deployment

> 🇩🇪 **Deutsch:** [💻 Installation, Systemstart & Deployment](../Readme%20Installation.md)

> This document explains how to get **Louis Smart CRM** running on your machine or server — from prerequisites to production operation. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What do I need?

For the **simplest path** (Docker) you only need:

* **Docker** (free) — it sets up the complete software including the database automatically.
* A **Google Gemini API key** (optional, but recommended) — for Louis' AI features. You can get it free of charge from Google's AI developer page.

**No database knowledge required:** without your own database the system starts automatically in "offline mode" (local storage). That is entirely sufficient for a test run.

## How to start (in 4 steps)

1. **Create the environment:** copy the file `.env.example` to `.env` and set `POSTGRES_PASSWORD` in it to your own, secure password. Without this value the start aborts with "POSTGRES_PASSWORD is required".

2. **Open the project folder** and run the command once:
   ```bash
   docker compose up --build -d
   ```
   Your computer now downloads and starts all required building blocks automatically (database, app, AI speech recognition …). This takes a few minutes the first time.

3. **Open in the browser:** `http://localhost:3000`

4. **Sign in** — done! 🎉

## What you should know for everyday use

* **Where is my data?** By default on your machine/server — in folders next to the program ("data vaults") and in the database. Nothing goes to the cloud automatically.
* **What is the "AI key"?** Without a Gemini key the AI features (chat with Louis, text drafts) do not work; the rest of the software (customers, invoices, dashboard) works normally.
* **Where do I configure the system?** After signing in, in the **"Admin"** area — there you find settings for email, Telegram, AI, speech recognition and more.

> 💡 **Tip:** there is no separate demo access for a pure test without installation — you simply start the system locally as described above.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. System Requirements

| Component | Version | Purpose |
|---|---|---|
| **Node.js** | ≥ 18, **20.x LTS** recommended | Runtime for the server (tsx) and the build (Vite) |
| **Java Runtime (JRE)** | 17+ (global `java` CLI path) | Mustangproject CLI for PDF/A-3b XML merging (e-invoicing operation only) |
| **PostgreSQL** | 14+, extension `pgvector` | Production database with vector embeddings (1536-dim) |
| **Docker** | current (with Compose v2) | Recommended production operation of the full stack |

**No database needed for development:** if there is no PostgreSQL connection, Louis Smart CRM switches automatically to the local JSON fallback mode — including in-memory vector search.

## 2. Environment Variables (`.env`)

Copy `.env.example` to `.env` and adjust the values:

```env
# AI connection (required for AI features)
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# Public URL (for OAuth callbacks, MCP, links)
APP_URL="http://localhost:3000"

# PostgreSQL (production / Docker)
DATABASE_URL=postgres://user:***@localhost:5432/louis_crm
PGHOST=localhost
PGPORT=5432
PGUSER=user
PGPASSWORD=password
# Required for docker compose (DB container password) — set your own secure password
POSTGRES_PASSWORD=change_me_strong_password
PGDATABASE=louis_crm

# Auth.js
AUTH_SECRET=your_auth_secret_here
AUTH_URL=http://localhost:3000
```

> **Important:** client libraries in the frontend use the `VITE_` prefix (e.g. `VITE_PUBLIC_API_URL`). Security-relevant values such as `GEMINI_API_KEY` or `DATABASE_URL` must **never** be declared with `VITE_` — they would otherwise end up in the browser bundle.

## 3. Start the Development Server

```bash
npm install        # incl. postinstall: asset setup (scripts/setup-assets.mjs)
npm run dev        # tsx server.ts → port 3000
```

The server runs on **port 3000** by default (0.0.0.0). The terminal shows whether PostgreSQL or the JSON fallback is active.

## 4. Production Build and Start

```json
{
  "scripts": {
    "dev": "tsx server.ts",
    "start": "cross-env NODE_ENV=production tsx server.ts",
    "build": "vite build"
  }
}
```

1. **Build the frontend:** `npm run build` → static client under `/dist`.
2. **Start the fullstack server:** `npm run start` → Express + tRPC in production mode on port 3000, serving static files from `dist`.

## 5. Operation in the Docker Compose Network

```bash
docker compose up --build -d
```

### Services

| Service | Container | Port | Description |
|---|---|---|---|
| `db` | `louis-crm-db` | 5432 | PostgreSQL 16 + pgvector (image `ankane/pgvector`) |
| `app` | `louis-crm-app` | 3000 | Fullstack server (Node + JRE), mounts for data vaults & agent job scripts |
| `telegram-bot-gate` | `louis-telegram-bot-gate` | — | Telegram gateway as a decentralised MCP client |
| `whisper` | `louis-whisper-server` | 8000 | Speech-to-text (speaches-ai, OpenAI-compatible API) |

### Persistent Volumes (GoBD compliant)

* `./companies_data_vault`, `./contacts_data_vault`, `./knowledge_data_vault` — tenant file repositories (indexed into the RAG vector store)
* `./louis-scripts` — agent job scripts (created automatically on first start; individual scripts, not part of the public repo)
* `louis-crm_postgres_data` (external volume) and `whisper_models`

## 6. Rules & Quality Gates

Binding project rules apply to development: type checking (`tsc --noEmit`), mandatory i18n (DE/EN), protection of critical system files and additive migrations — enforced by automated code gates in the development process.

## 7. Common Errors & Solutions

| Problem | Solution |
|---|---|
| `java: command not found` when sending PDFs | Install JRE 17+ and add `java` to the PATH |
| App starts in fallback mode | Check the PostgreSQL connection (`docker compose ps`, `pg_isready`) |
| `AUTH_SECRET` too short | Use at least 32 characters |

