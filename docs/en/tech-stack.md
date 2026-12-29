# 🛠️ Tech Stack & Development Guidelines

> 🇩🇪 **Deutsch:** [🛠️ Tech-Stack & Entwicklungs-Richtlinien](../Readme%20Tech-Stack.md)

> This document describes the technologies **Louis Smart CRM** is built on — simplified for users, in detail for developers including coding rules. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What "ingredients" is the system made of?

Think of the system as a well-equipped office:

| Building block | In simple terms | Concrete product |
|---|---|---|
| **The shop windows** (interface) | What you see in the browser — modern, fast, in German/English | React 19, Vite, Tailwind CSS |
| **The desk** (server) | The "control centre" that processes all tasks and manages your data | Node.js, Express, tRPC |
| **The filing cabinet** (database) | Where your customers, invoices and documents are stored safely | PostgreSQL (with vector search for the AI) |
| **The assistant** (AI) | Louis — the language model that understands instructions and creates texts/drafts | Google Gemini (+ optional local models) |
| **The print shop** (invoices) | Produces the legally compliant PDF invoices | pdf-lib + Mustangproject (Java) |
| **The postman** (email) | Sends emails via your mail server | Nodemailer (SMTP) |
| **The security staff** (access) | Ensures that only authorised people have access | Auth.js |

## Why is that good for you?

* **Fast & modern:** the interface responds smoothly and works on PC, tablet and phone.
* **Secure:** your credentials and AI keys stay on the server — the browser never sees them.
* **Flexible:** the system runs with or without a database; with Google AI or optionally with locally running AI models.
* **Bilingual:** German and English, switchable.

## What do "the rules" mean for you?

Strict quality rules apply to developers (no unsafe types, no forgotten translations, no unchecked changes to the invoicing engine). **Your benefit:** the system is stable, secure and legally sound — and stays that way with every update.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Frontend Stack (client)

* **Framework**: **React 19** (functional components & hooks)
* **Build system**: **Vite 6** (HMR, fast dev iteration)
* **Typing**: **TypeScript 5.8** in strict mode (`strict: true`)
* **Styling**: **Tailwind CSS v4** (utility-first, dark-mode capable) with the fonts **Inter** (UI) and **JetBrains Mono** (data/code)
* **Animations**: **Motion** (`motion/react`, formerly Framer Motion)
* **Charts**: **Recharts** & **D3.js** for dashboard visualisations
* **Data queries (client)**: **TanStack React Query** v5 (server state, caching, optimistic updates)
* **i18n**: **react-i18next** / **i18next** v26 with locale files `de.json` & `en.json`
* **Drag & Drop**: **@dnd-kit** (core/sortable/utilities)
* **Workflow editor**: **@xyflow/react** (React Flow) for the visual DAG editor
* **Icons**: **lucide-react**

## 2. Backend Stack (server)

* **HTTP server**: **Express 4**
* **API standard**: **tRPC v11** — routers in `src/server/routers/*`, merged in `src/server/router.ts`; input/output via **Zod** contract
* **Authentication**: **Auth.js** (`@auth/express`, `@auth/pg-adapter`, `@auth/core`) with session cookies
* **Database access**: **pg** (node-postgres) — **no ORM**; exclusively parameterised queries
* **AI interface**: **@google/genai** (Gemini API) + own local model client (`localModelClient.ts`, e.g. Ollama/OpenAI-compatible endpoints)
* **E-invoicing/PDF**: **pdf-lib** (+ fontkit) for PDF rendering, **Mustangproject CLI** (Java) for ZUGFeRD/Factur-X XML merging, **pdf-parse**, **mammoth** (DOCX), **juice** (HTML inlining)
* **File upload**: **multer** (incl. background RAG ingestion)
* **Mailing**: **nodemailer** v7 (TLS/SMTP)
* **Archive/ZIP**: **jszip** (GDPR exports)

## 3. Database & Persistence

* **Production database**: **PostgreSQL 14+** with the **pgvector** extension (1536-dimensional embeddings, `<=>` similarity search)
* **Fallback**: local **JSON store** — complete feature set without a DB (hybrid storage pattern)
* **File vaults**: `companies_data_vault/`, `contacts_data_vault/`, `knowledge_data_vault/` (persistent mounts, RAG-indexed)
* **Multi-tenancy**: `tenant_id` on all tables/stores (default tenant `'1'`)

## 4. AI Stack & Agent Architecture

* **ReAct runtime** (`src/server/ai/agentRuntime.ts`): 5-phase pipeline, dynamic tool-set activation, max. 5 loop iterations
* **Tool catalog**: 40+ system tools in domains (`CORE`, `CRM_READ`, `CRM_WRITE`, `KNOWLEDGE`, `KANBAN`, `TEMPLATES`, `WORKFLOWS`) + dynamic MCP tools
* **QA critic** (`critic.ts`): deterministic math/schema validation + secondary LLM compliance pass
* **Council Engine** (`src/server/council/`): multi-model/multi-role debates (Gemini, GPT, Claude, Llama …)
* **RAG**: pgvector or in-memory cosine similarity; knowledge chunks (`sys_louis_ai_knowledge_*`), vault search
* **Workflow engine**: scheduler + DAG executor (`workflowGraphExecutor.ts`) with nodes ACTION/CONDITIONAL/WAIT/HUMAN_GATE/RAG/ASK_USER
* **MCP**: server (`mcpServer.ts`) + client engine (`mcpClientEngine.ts`), OAuth, tool discovery
* **STT**: Whisper via `/api/voice/transcribe` (provider `disabled | local-whisper | openai-whisper`)

## 5. Quality Assurance & CI

| Gate | Tool | Scope |
|---|---|---|
| Project rules | Automated code gates | no-`any` rule, mandatory i18n, protection of critical system files, additive migrations |
| Lint/types | `tsc --noEmit` (`npm run lint`) | Full type check |
| Automated tests | Internal test suites (unit, E2E, ZUGFeRD) — not part of the public repo | Schemas, routers, workflows, AI tools, invoice validation (single-line, multi-line, mixed VAT, XRechnung B2G) |

## 6. Coding Guidelines (binding)

### A. No `any`
`any` is forbidden apart from a few system hydration layers. Use `unknown` + type guards, Zod inferences (`z.infer<typeof Schema>`) or derived types instead. Enforced by automated project rules.

### B. No hardcoded UI texts
Every user-visible string MUST go through i18n (`de.json`/`en.json`). Violations block the commit (automated check).

### C. No hardcoded settings
Behaviour and runtime parameters (AI provider, MCPs, embeddings, voice, STT, web search) live in the DB config (`sys_integrations_louis_ai_config` etc.) and can be set in the admin panel — `NULL` = system default. New features must work with **all** backend settings.

### D. Additive Migrations & Backward Compatibility
Only `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`. New versions must never destroy old DBs/templates — legacy data is converted automatically on update (e.g. linear workflows → DAG), never deleted.

### E. Critical System Files (Read-Only)
`src/lib/zugferd.ts`, `src/server/pdfHelper.ts`, `scripts/PDFA_def.ps`, `Dockerfile`, `docker-entrypoint.sh` — certified e-invoicing components, do not modify.

### F. Dual Store Requirement
New backend features must support both storage paths (database + JSON fallback).

### G. Write Access via Approvals
AI tools that change CRM data deliver `proposedChanges` (draft flow) instead of direct DB writes — human-in-the-loop remains mandatory.

### H. Event-Driven
Mutations end their cycle with `workflowEventBus.emitEvent(tenantId, 'entity.action', payload)`.
