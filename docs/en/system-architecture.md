# 🏗️ System Architecture & Data Flow

> 🇩🇪 **Deutsch:** [🏗️ Systemarchitektur & Datenfluss](../Readme%20Systemarchitektur.md)

> This document explains how **Louis Smart CRM** is built technically — simplified for users, in detail for developers. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## How is the system structured? (in a picture)

Think of the system as a restaurant:

```
┌───────────────────────────────────────────────────────┐
│  🍽️ SERVICE (what you see)                             │
│  Dashboard, customer lists, invoices, chat with Louis │
└──────────────────────┬────────────────────────────────┘
                       │  The waiter (tRPC) brings orders
                       │  safely to the kitchen — always via
                       │  the same, checked process
                       ▼
┌───────────────────────────────────────────────────────┐
│  👨‍🍳 KITCHEN (the logic)                               │
│  Louis (AI), invoice engine, workflow automation,     │
│  MCP connections, speech recognition                  │
└──────────────────────┬────────────────────────────────┘
                       │
                       ▼
┌───────────────────────────────────────────────────────┐
│  🗄️ STORAGE (the data)                                 │
│  Database OR local file (automatic switch)            │
└───────────────────────────────────────────────────────┘
```

**The essentials in plain words:**

* **You only see the service area.** The interface ("frontend") is deliberately separated from the logic ("backend") — so no security gaps can arise, e.g. AI keys becoming visible in the browser.
* **Your data is stored with double protection.** Normally in a database. If it is not reachable, the system switches **automatically and unnoticed** to a local file — you do not notice, and nothing is lost.
* **Everything is multi-tenant.** If several companies use the system, each one only sees its own data — like separate storerooms.

## What does "event-driven" mean?

The system has an invisible "notice board" service: as soon as something happens (e.g. an invoice becomes overdue), the system pins a message to the board. Automated processes (workflows) waiting for that message then start their work — e.g. preparing a dunning draft. You always keep approval control.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Architecture Overview (layer model)

```
┌───────────────────────────────────────────────────────────────────────┐
│ 1. PRESENTATION LAYER — React 19 (Vite, Tailwind v4, i18n DE/EN)      │
│    Dashboard · Companies · Contacts · Invoices · Offers ·              │
│    Kanban · Louis AI Studio · Council · Admin Panel                    │
└─────────────────────────────────┬─────────────────────────────────────┘
                                  │ tRPC v11 (type-safe procedures)
                                  ▼
┌───────────────────────────────────────────────────────────────────────┐
│ 2. LOGIC LAYER — Express 4 + tRPC Router (src/server/routers/*)       │
│                                                                       │
│   ┌───────────────────────────┐   ┌────────────────────────────────┐  │
│   │ 2a. LOUIS AI ENGINE       │   │ 2b. CORE LOGIC / DOMAINS       │  │
│   │  ReAct loop (agentRuntime)│   │  ZUGFeRD (zugferd.ts), PDF,    │  │
│   │  QA critic (critic.ts)    │   │  Council, workflow DAG, Kanban │  │
│   │  MCP bridge, tools        │   │  MCP server/client, STT        │  │
│   └────────────┬──────────────┘   └───────────────┬────────────────┘  │
│                └────────────────┬─────────────────┘                    │
│                                 ▼ (transactions & events)             │
│            workflowEventBus: 'entity.action' → Workflow Engine         │
└─────────────────────────────────┬─────────────────────────────────────┘
                                  ▼
┌───────────────────────────────────────────────────────────────────────┐
│ 3. DATA LAYER — Dual Storage (src/server/db.ts)                       │
│    PostgreSQL + pgvector  OR  JSON fallback (local file)             │
│    + data vaults (companies/contacts/knowledge_data_vault)            │
└───────────────────────────────────────────────────────────────────────┘
```

## 2. Type-Safe Communication Protocol (tRPC)

* **Zod as the contract**: every query/mutation defines `.input(Schema)` and `.output(Schema)` — changes to a backend type immediately break frontend compilation.
* **No API key leakage**: the frontend never calls external APIs (Gemini, SMTP, MCP servers) directly — all traffic runs through tRPC in the backend.
* **Multi-tenancy**: every query filters strictly by tenant ID (`ctx.tenantId`).
* **REST additions** (in `server.ts`): `/api/mcp` (SSE + JSON-RPC), `/api/upload`, `/api/voice/transcribe`, `/api/chat`, `/api/invoices/:id/download-pdf|-xml`, `/api/notes/download/:id`, `/api/telegram/config`, `/api/health`, `/api/auth/*`.

## 3. Louis AI: ReAct Loop & QA Critic

1. **Context setup**: history, tenant context, current date, tool budget.
2. **Dynamic ReAct Decider Loop** (max. 5 iterations): fast-path intent classification activates only the required tool domains (`CRM_READ`, `CRM_WRITE`, `KNOWLEDGE`, `KANBAN`, `TEMPLATES`, `WORKFLOWS`, `CORE`).
3. **Tool execution**: over 40 registered tools + dynamically discovered MCP tools. Write actions produce `proposedChanges` instead of direct DB writes (human-in-the-loop, draft flow).
4. **Math & schema gate** (`critic.ts`): net total + VAT = gross total, mandatory fields, IBAN consistency.
5. **Compliance & critique loop**: a secondary LLM pass checks tone, completeness and GDPR conformity.
6. **Audit & events**: logging in `sys_audit_log`, emission via `workflowEventBus`.

## 4. Dual Storage Concept (resilience)

* **PostgreSQL path**: `pg.Pool` with parameterised queries; `pgvector` for 1536-dimensional embeddings (`CREATE EXTENSION IF NOT EXISTS vector;`).
* **JSON fallback path**: the fallback writes atomically to a local JSON file — including in-memory vector search (cosine similarity) and self-healing migrations (legacy fields, tenant normalisation).
* **Transparent API**: routers call generic helpers; the selection of the path (database or fallback) happens automatically.

## 5. Event System & Workflow Engine

Mutations emit events via `workflowEventBus.emitEvent(tenantId, 'entity.action', payload)`:

* **Core entities**: `company.*`, `contact.*`, `invoice.*` (created, updated, finalized, paid, overdue, status_changed), `offer.*`, `kanban.*` (board/card/column/approval), `file.uploaded`, `council.session_degraded_fallback`.
* **Workflow engine** (`workflowEngine.ts`): the scheduler checks TIMER/cron jobs (10-second heartbeat), delayed steps (`PENDING_DELAY`), idempotency guard (15-second sliding window + DB pipeline lock).
* **DAG executor** (`workflowGraphExecutor.ts`): executes directed graphs with nodes ACTION/CONDITIONAL/WAIT/HUMAN_GATE/RAG/ASK_USER; supports parallel branches (`next_node_ids`), fallback edges and variable interpolation (`{{customer.name}}`).

## 6. Key Database Tables

| Table | Content |
|---|---|
| `auth_access_identities` | User accounts & roles (admin, user) |
| `core_registry_companies` / `core_registry_contacts` | Companies & contacts (incl. embeddings, opt-ins) |
| `fiscal_billing_invoices` | Invoices with line items, payment status, ZUGFeRD metadata |
| `offers` | Offers incl. validity & conversion |
| `core_registry_my_company_table` | Own company (number ranges, bank details, logo) |
| `kanban_boards/columns/cards/approvals` | Kanban pipeline |
| `sys_louis_ai_*` | Sessions, histories, knowledge chunks, workflows, agent jobs, memory |
| `sys_mcp_*` | MCP API keys, external servers, discovered tools, OAuth tokens |
| `sys_comms_*` | SMTP nodes, email/invoice text/item templates, mail drafts |
| `sys_audit_log` | Append-only audit log |

## 7. Integration Architecture (MCP, Telegram, STT)

* **MCP server**: SSE endpoint `GET /api/mcp/sse` + JSON-RPC `POST /api/mcp/message` (API key auth) — external clients use CRM tools.
* **MCP client engine** (`mcpClientEngine.ts`): connects to external servers (STDIO/HTTP), discovers tools (`mcp_<server>_<tool>` namespace), supports OAuth for each server (provider-agnostic, automatic token refresh) and PRE configs for one-click installation.
* **Telegram gateway** (`services/telegram-bot-gate`): decentralised MCP client via SSE; zero-trust allowlist.
* **STT** (`/api/voice/transcribe`): Whisper (local via Docker `speaches` or OpenAI), configurable in admin (provider, model, language, device, quantisation).
