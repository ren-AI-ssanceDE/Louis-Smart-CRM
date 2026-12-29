# 🤖 Louis Smart CRM — Introduction

> 🇩🇪 **Deutsch:** [🤖 Louis Smart CRM — Einführung](../intro.md)

> **Status: production-ready** · Last updated: December 2026

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What is Louis Smart CRM?

Louis Smart CRM is a **complete customer and invoice management system with a built-in AI assistant** — built for B2B and public-sector business (B2G). The special thing: you can operate the system not only through clickable interfaces, but also **talk or write to the AI assistant "Louis" in plain language**.

Three things make Louis Smart CRM special:

1. **AI first, forms second** — you can simply write to Louis what needs to be done. It suggests — you approve. Nothing is saved, posted or sent without your approval.
2. **Legally sound e-invoices** — the system creates invoices that meet the statutory requirements (mandatory e-invoicing for B2B since 01.01.2025). For public authorities there is the XRechnung format with Leitweg-ID.
3. **Automation without programming skills** — recurring processes (e.g. payment reminders) can be assembled with a **visual builder**: event ("invoice overdue") → action ("create dunning draft"). The machine works, you check and approve.

## Who is Louis Smart CRM for?

* **Sole traders & small/medium-sized businesses** that manage customers and must issue legally compliant e-invoices.
* **Public-sector suppliers** that need XRechnung with Leitweg-ID.
* **Teams without developers** that want to automate processes via AI and visual workflows — in German or English.

## Good to know

* **Runs locally on your side** — your data stays in your house (GDPR compliant).
* **No risk from AI** — Louis cannot act on its own authority: every change, every email, every invoice is first approved by you (human-in-the-loop).
* **Future-proof** — the system understands open AI standards (MCP) and can later be connected to many other tools (e.g. Jira, Google Workspace, your own knowledge bases).

---

# 🔧 Part 2 — For Developers (technical introduction)

## System Overview & Core Technology Stack

Louis Smart CRM is an enterprise-capable, AI-native CRM and e-invoicing platform with an autonomous ReAct agent system (Louis AI), a multi-model consensus engine (Council), a Model Context Protocol bridge (MCP) and compliant ZUGFeRD/Factur-X e-invoice generation.

* **Client layer**: React 19 (Vite, TypeScript), Tailwind CSS v4, Lucide Icons, DnD-Kit, Motion, react-i18next (DE/EN), TanStack React Query v5, @xyflow/react (DAG editor)
* **Server layer**: Node.js + Express 4 (`server.ts`, port 3000), tRPC v11, Auth.js (`@auth/express`, `@auth/pg-adapter`), Multer, Nodemailer
* **AI & LLM stack**: `@google/genai` (Gemini), own ReAct loop (`agentRuntime.ts`), RAG engine (pgvector or in-memory cosine), local models via `localModelClient.ts`, DuckDuckGo/Google/SearXNG web search
* **E-invoicing & PDF**: pdf-lib (+fontkit), pdf-parse, mammoth, juice, custom ZUGFeRD XML builder (`src/lib/zugferd.ts`), Mustangproject CLI (Java)

## Project Principles (binding, enforced by CI)

* **Type safety**: TypeScript strict, no-`any` rule, Zod as single source of truth (`src/lib/schemas.ts`) — enforced by automated code gates
* **No ORM**: native PostgreSQL access via `pg` (parameterised queries)
* **Dual store requirement**: every feature with PostgreSQL **and** JSON fallback
* **Multi-tenancy**: `tenant_id` on all tables/stores
* **Backward compatibility**: additive, idempotent migrations; legacy data is converted, never deleted
* **Mandatory i18n**: no hardcoded UI texts (DE/EN)
* **No hardcoded settings**: behaviour parameters in DB config + admin panel (NULL = default)
* **Critical system files** (e-invoicing engine, Docker startup) are protected in production (read-only)

## Project Structure (short overview)

```
src/
├── pages/            # Dashboard, Companies, Contacts, Invoices, Offers, Kanban, LouisAi, Council, Admin
├── components/       # admin/, dashboard/, layout/, ui/
├── server/
│   ├── routers/      # tRPC routers (companies, contacts, invoices, offers, louisAi, council, kanban,
│   │                 #   mcpClient, mcpExecution, settings, mailDrafts, filesAndLogs, agentJobs, voice …)
│   ├── ai/           # agentRuntime, critic, orchestrator, workflowEngine, workflowGraphExecutor,
│   │                 #   workflowEventBus, tools/, ragSearch, vaultStore, governance …
│   ├── mcp/          # mcpServer, mcpClientEngine, sdkTransport, serverLifecycle
│   └── council/      # councilEngine, multiModelClient
├── lib/              # schemas.ts (Zod), zugferd.ts, math.ts, dagToolOptions …
├── i18n/locales/     # de.json, en.json
└── types/            # global interfaces (incl. workflows.ts)
services/telegram-bot-gate/   # Telegram gateway (MCP client)
scripts/                      # build assets (setup-assets, PDFA_def.ps)
docs/                         # module documentation (users & developers)
```

## Further Documentation

See [README.md](README.md) for the full wiki overview — from installation through architecture to security and QA.
