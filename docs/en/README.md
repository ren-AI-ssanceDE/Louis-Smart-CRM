# 🤖 Louis Smart CRM

> 🇩🇪 **Deutsch:** [🤖 Louis Smart CRM](../README.md)

> **Louis Smart CRM** is a CRM and invoicing application with a built-in AI assistant — for small and medium-sized businesses that want to manage customer relationships, issue legally compliant e-invoices and automate workflows.
>
> Last updated: December 2026 · [To the Wiki overview](#-wiki-overview)

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What is Louis Smart CRM?

Louis Smart CRM is your **digital customer and invoice management** — extended with an **AI assistant ("Louis")** you can work with in plain language. Instead of filling in many forms, you can simply write to Louis:

> *"Create a new contact for Julia Sommer, email julia@sommer.de."*
> *"Create an invoice for Acme AG for 5 hours of consulting at €150 each."*
> *"Which invoices are currently overdue?"*

Louis understands the instruction, prepares everything — and **asks for your permission before anything is saved or sent**. You stay in control at all times.

## What can you do with Louis Smart CRM?

| Area | What you can do with it |
|---|---|
| **Customers & Contacts** | Create, maintain, search and import companies and contacts |
| **Invoices & Offers** | Create documents, send them as **legally compliant e-invoices** (ZUGFeRD/XRechnung), record incoming payments |
| **Dashboard** | At a glance: revenue, open invoices, overdue items, system status |
| **AI Assistant Louis** | Operate the CRM via chat or voice — Louis suggests, you approve |
| **Automations** | Recurring processes (e.g. dunning reminders) run automatically — with your approval |
| **Kanban Boards** | Move tasks and the sales pipeline as cards |
| **Telegram Access** | Use your CRM from your smartphone via Telegram |
| **Reports & Analytics** | Revenue, data quality, open items — as a report or asked in chat |

## How do I start?

The simplest way is to start the complete system with one command (Docker must be installed). First create the environment: copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` in it to your own, secure password (the start aborts without this value).

```bash
docker compose up --build -d
```

Then open **http://localhost:3000** in your browser and sign in. Detailed step-by-step instructions: [Readme Installation](installation.md).

## Good to know

* **Your data stays with you.** The system can run entirely locally on your machine/server — GDPR compliant.
* **Louis cannot act on its own.** Every change to data or every email is only sent after your approval.
* **E-invoices are legally sound.** The invoicing engine meets the statutory standards (EN 16931, ZUGFeRD, XRechnung) — the core components are certified and must not be modified.
* **Bilingual:** The interface is available in German and English.

---

# 🔧 Part 2 — For Developers (technical details)

[![Tech Stack: TypeScript](https://img.shields.io/badge/Stack-TypeScript%20%2F%20React%20%2F%20Express-blue?style=flat-square)](https://www.typescriptlang.org/)
[![API Protocol: tRPC](https://img.shields.io/badge/API-tRPC%20%2B%20Zod-9b4dca?style=flat-square)](https://trpc.io/)
[![Compliance: EN 16931 & GoBD](https://img.shields.io/badge/Compliance-EN%2016931%20%7C%20GoBD%20%7C%20DSGVO-emerald?style=flat-square)](https://eur-lex.europa.eu/ELI/reg/2016/679/oj)
[![UI: React 19](https://img.shields.io/badge/UI-React%2019%20%2F%20Tailwind%20v4-61dafb?style=flat-square)](https://react.dev/)
[![i18n: DE / EN](https://img.shields.io/badge/i18n-DE%20%2F%20EN-009688?style=flat-square)](https://www.i18next.com/)

**Louis Smart CRM** is a high-performance, type-safe, AI-centric fullstack application: React 19 + Vite + Tailwind v4 (client), Express 4 + tRPC v11 + Zod (server), PostgreSQL + pgvector with JSON fallback (dual store), an autonomous ReAct agent (Louis AI), a certified ZUGFeRD/Factur-X engine, DAG workflow automation, a multi-model council, and an MCP server & client.

## Core Features (technical)

* **Louis AI Copilot**: ReAct decision loop, 40+ system tools (CRM, RAG/knowledge, Kanban, templates, workflows, MCP), QA critic, human-in-the-loop via `proposedChanges` / unified draft flow.
* **E-Invoicing**: ZUGFeRD 2.2+ / Factur-X 1.0 hybrid PDFs (PDF/A-3b), XRechnung 3.0 (B2G) with Leitweg-ID validation; certified, read-only core components.
* **Dual Storage Layer**: PostgreSQL + `pgvector` (1536-dim embeddings) or local JSON fallback — both paths served by the same code.
* **Workflow Automation**: DAG editor (React Flow), node types ACTION/CONDITIONAL/WAIT/HUMAN_GATE/RAG/ASK_USER, triggers MANUAL/CRM_EVENT/TIMER (incl. 5-field cron), dry run, versioning, templates.
* **Council Engine**: Multi-model/multi-role debates (Gemini, GPT, Claude, Llama …).
* **MCP**: CRM as an MCP server (SSE/JSON-RPC, API key auth) **and** MCP client (tool discovery, OAuth, presets, namespace `mcp_<server>_<tool>`).
* **Additional Modules**: Offers, Kanban, agent jobs (cron scripts/watchdogs), Whisper STT (voice), Telegram gateway, GDPR tooling (audit log, export, deletion concept), i18n DE/EN.

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│  PRESENTATION (React 19, Vite, Tailwind v4, i18n DE/EN)              │
│  Dashboard · Companies · Contacts · Invoices · Offers ·              │
│  Kanban · Louis AI Studio · Council · Admin Panel                    │
└───────────────────────────────┬──────────────────────────────────────┘
                                ▼ (tRPC v11, fully type-safe via Zod)
┌──────────────────────────────────────────────────────────────────────┐
│  LOGIC (Express 4 + tRPC Router)                                     │
│  Louis AI ReAct Loop · QA Critic · Council Engine · Workflow Engine  │
│  (DAG executor + scheduler) · MCP Server & Client · STT (Voice)      │
└───────────────┬──────────────────────────────────┬───────────────────┘
                ▼                                  ▼
┌────────────────────────────────┐   ┌────────────────────────────────┐
│ PostgreSQL + pgvector          │   │ JSON fallback (.local_          │
│ (embeddings 1536-dim,          │   │ fallback_db.json) — offline/    │
│  tenant isolation)             │   │ development mode               │
└────────────────────────────────┘   └────────────────────────────────┘
```

## Installation & Quick Start (short version)

**Prerequisites:** Node.js ≥ 18 (20 LTS recommended), JRE 17+ (e-invoicing only), PostgreSQL 14+ with pgvector — or the JSON fallback without a database.

```bash
npm install          # dependencies + assets
npm run dev          # development server on port 3000
```

**Docker Compose** (full stack: db, app, telegram-bot-gate, whisper, ollama):

```bash
cp .env.example .env   # set POSTGRES_PASSWORD in it to your own secure password
docker compose up --build -d
```

Details: [Readme Installation](installation.md).

## Quality Assurance (Gates)

| Gate | Command |
|---|---|
| Project rules (no-`any`, i18n, protection of critical system files) | Automated code gates |
| Lint / types | `npm run lint` |
| Quality assurance | Internal test suites (unit, E2E, ZUGFeRD) — not part of the public repo |


Details: [Readme Quality Assurance & Tests](quality-assurance-and-tests.md).

---

## 📚 Wiki Overview

| Area | Document |
|---|---|
| **Basics** | [Installation & Deployment](installation.md) · [System Architecture](system-architecture.md) · [Tech Stack & Rules](tech-stack.md) · [Data Model](database-and-data-model.md) · [i18n & Language Support](i18n.md) |
| **CRM Core** | [Dashboard](dashboard.md) · [Companies](companies.md) · [Contacts](contacts.md) · [E-Invoicing](e-invoicing.md) · [Offers](offers.md) · [Kanban](kanban.md) |
| **AI & Automation** | [Louis AI Assistant](louis-ai-assistant.md) · [Workflows & Tools](workflows-and-tools.md) · [Workflow Triggers](workflow-triggers.md) · [Council Engine](council-engine.md) · [Agent Jobs](agent-jobs.md) |
| **Integrations** | [MCP (Server & Client)](mcp.md) · [Telegram](telegram.md) · [Mailing](mailing.md) · [Voice Control](voice-and-stt.md) |
| **Operations** | [Security & GDPR](security-transparency-gdpr.md) · [Templates](templates.md) · [Text Generation](text-generation.md) · [QA & Tests](quality-assurance-and-tests.md) |
