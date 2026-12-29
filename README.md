<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png" />
    <img src="assets/logo.png" alt="Louis Smart CRM" width="420" />
  </picture>
</p>

<p align="center">
  <strong>The self-hosted, AI-native CRM with a no-code UI plugin builder, native MCP support, and German e-invoicing (ZUGFeRD / XRechnung).</strong>
</p>

<p align="center">
  <a href="https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM/releases/tag/2.2.2">v2.2.2</a> ·
  <a href="https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM/wiki">Documentation</a> ·
  <a href="docs/en/ui-plugin-sdk.md">Plugin SDK</a> ·
  <a href="docs/hermes-integration.md">MCP Guide</a> ·
  <a href="README.de.md">Deutsch</a>
</p>

<br />

<p align="center">
  <img src="assets/hero-preview.png" alt="Louis Smart CRM — sales pipeline board" width="100%" />
</p>

<br />

Louis Smart CRM is a web-based CRM for small businesses, freelancers and solo
operators. You work through a chat instead of forms: Louis understands plain
language and carries out the task in the CRM — from creating a contact to
issuing an invoice. It runs on your own machine or server: no SaaS account, no
data leaving your infrastructure.

## Features

### Build custom views with a prompt

Describe a new page, dashboard card or admin tab in plain language. Louis
generates the plugin, shows the capabilities it requests, and leaves it
disabled until you explicitly approve it.

<img src="assets/feature-ui-plugins.png" alt="UI plugin builder and plugin management" width="100%" />

### Chat-first, human-in-the-loop

Create contacts, offers, invoices or emails through natural language. Every
write action starts as a draft — nothing is saved or sent until you approve it.

<img src="assets/feature-chat-drafts.png" alt="Louis AI chat with draft approvals" width="100%" />

### Open by default — MCP server and client

Expose 42 CRM tools to Claude Desktop, Cursor, or any MCP client — and connect
external MCP servers such as Google Workspace or Obsidian, with AES-256-GCM
encrypted OAuth tokens.

<img src="assets/feature-mcp.png" alt="MCP integrations" width="100%" />

### Automated workflows and Council

Build event-driven DAG workflows with human gates, cron triggers and dry-run
simulation. For complex decisions, let multiple AI models debate in the Council.

<img src="assets/feature-workflows.png" alt="DAG workflow editor" width="100%" />

### Built-in German e-invoicing

Generate compliant **ZUGFeRD 2.2+ / Factur-X (PDF/A-3b)** and **XRechnung 3.0**
invoices out of the box — validated against EN 16931 / Mustangproject.

<img src="assets/feature-invoicing.png" alt="Invoice list with ZUGFeRD compliance" width="100%" />

## Quick Start

```bash
git clone https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM.git
cd Louis-Smart-CRM
cp .env.example .env   # set a strong POSTGRES_PASSWORD
docker compose up --build -d
```

Open <http://localhost:3000> and log in with `admin@louis-crm.de` / `admin`
(change the password after the first login).

> **Try without Postgres:** run `npm install && npm run dev` to start in local
> JSON fallback mode.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript (strict), Tailwind CSS v4, React Flow, i18n (EN / DE)
- **Backend:** Express, tRPC v11, Zod, PostgreSQL + `pgvector` (no ORM)
- **AI & Voice:** Gemini, OpenAI, Anthropic, Ollama, local Whisper STT

## Documentation

Full guides live in [`docs/en/`](docs/en/README.md) (English) and in
[`docs/`](docs/README.md) / the [Wiki](https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM/wiki) (German):

- [Installation & Deployment](docs/en/installation.md)
- [UI Plugin SDK](docs/en/ui-plugin-sdk.md)
- [MCP Server & Client](docs/en/mcp.md)
- [Connecting an AI agent over MCP](docs/hermes-integration.md)
- [Security, GoBD & GDPR](docs/en/security-transparency-gdpr.md)
- [Release notes](docs/en/releases.md)

## License

GPL-3.0 — see [LICENSE.md](LICENSE.md).
