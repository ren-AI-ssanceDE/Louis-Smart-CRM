# 🗄️ Database & Data Model

> 🇩🇪 **Deutsch:** [🗄️ Datenbank & Datenmodell](../Readme%20Datenbank%20%26%20Datenmodell.md)

> This document explains **how and where Louis Smart CRM stores your data** — simplified for users, in detail for developers. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## Where is my data stored?

Louis Smart CRM has a **double safety net** for storage:

1. **Normal case: a database (PostgreSQL)** — structured, fast, with built-in AI search (vector search for semantic similarity).
2. **Emergency case: a local file** — if the database is not reachable (e.g. when testing without a server), the system switches to a local file **automatically and unnoticed**. You do not notice anything, and nothing is lost.

In addition there are **data folders ("vaults")** for documents: company files, contact files and knowledge documents are stored as real files on disk — Louis searches them and uses them for AI answers.

## What is stored?

* **Master data:** user accounts, companies, contacts (with data protection consents)
* **Documents:** invoices, offers (including all line items and amounts)
* **AI data:** conversation histories, knowledge chunks (for the search function), workflows, agent jobs, Louis' notes
* **Connections:** email server settings, Telegram, MCP servers, speech recognition
* **Security log:** the immutable audit log

## Who sees which data?

The system is **multi-tenant**: each company/user sees only its own data — like separate filing cabinets. Technically this is enforced via a `tenant_id` (tenant identifier) on all records.

## Is my data safe?

* **Regular backups:** before important changes (e.g. updates) it is recommended to create a backup — the procedure is documented.
* **No data loss on updates:** the system performs **only additive changes** to the database; old data is retained and automatically adapted to new formats (never deleted).
* **Audit security:** invoices and logs cannot be changed or deleted (legal requirement).

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Dual-Storage Architecture (`src/server/db.ts`)

* **PostgreSQL path**: `pg.Pool` with parameterized queries; `vector` extension for **1536-dimensional embeddings**; tenant isolation via `tenant_id`.
* **JSON fallback path**: the fallback writes atomically to a local JSON file; in-memory vector search (cosine similarity); self-healing migrations on load.
* **Switch**: routers call generic helpers; the path selection (database or fallback) happens transparently.

**Rule:** every new feature must support both paths (dual-store requirement).

## 2. Core Tables

| Table | Contents |
|---|---|
| `auth_access_identities` | User accounts, roles (admin, user), access rights |
| `core_registry_companies` | Companies: address, tax numbers, IBAN/BIC, Leitweg-ID, vector embeddings |
| `core_registry_contacts` | Contacts: communication, GDPR opt-ins, embeddings, `associated_company_id` |
| `fiscal_billing_invoices` | Invoices: line items (`invoice_line_items_json`), net/gross, ZUGFeRD metadata, status (`draft/issued/paid/overdue/cancelled`) |
| `offers` | Offers: validity, line items, status, conversion |
| `core_registry_my_company_table` | Own company: number ranges (invoice/offer), bank details, logo |
| `kanban_boards` / `kanban_columns` / `kanban_cards` / `kanban_approvals` | Kanban pipeline (`kanban_approvals`: obsolete, no active data path) |
| `council_sessions` / `council_messages` | Council debates |
| `sys_louis_ai_sessions` / `sys_louis_ai_chat_history` | Agent sessions & conversation histories |
| `sys_louis_ai_knowledge_metadata` / `sys_louis_ai_knowledge_chunks` | RAG knowledge base (chunks + embeddings) |
| `sys_louis_ai_custom_workflows` | Workflows (incl. `dag_structure`, `skill_version`, `version_history`) |
| `sys_louis_ai_agent_jobs` | Agent jobs (script/monitor) |
| `sys_louis_ai_user_memory` | Long-term memory of the assistant |
| `sys_louis_mail_drafts` | Email drafts (`PENDING/APPROVED/REJECTED/SENT/FAILED`) |
| `sys_comms_email_templates` / `sys_comms_invoice_text_templates` / `sys_comms_invoice_item_templates` / `sys_comms_signatures` | Templates & signatures |
| `sys_integrations_smtp_nodes` | SMTP server configuration |
| `sys_integrations_telegram_settings` | Telegram gateway |
| `sys_integrations_stt_config` | Speech-to-text configuration |
| `sys_integrations_louis_ai_config` | AI configuration (provider, model, temp …) |
| `sys_mcp_api_keys` / `sys_mcp_external_servers` / `sys_mcp_discovered_tools` / `sys_mcp_oauth_tokens` | MCP server & client (API keys, servers, tools, OAuth) |
| `sys_audit_log` | Append-only audit log |
| `sys_louis_ai_questions` | Persisted follow-up questions (ask_user_question) |

## 3. Migrations & Backward Compatibility

* **Additive migrations only**: `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` — idempotent.
* **No destruction**: no unrequested `DROP TABLE`/`TRUNCATE`/hard `DELETE` for core entities.
* **Auto-migration of legacy data**: e.g. linear workflows without `dag_structure` are automatically converted to DAGs on app start (not deleted); legacy status fields are normalized.
* **Migration**: TIMER last-run markers are migrated idempotently.

## 4. Data Governance & Events

* **Tenant isolation**: `tenant_id` on all tables/stores; default tenant `'1'`.
* **Event-driven**: mutations emit `workflowEventBus.emitEvent(tenantId, 'entity.action', payload)` → workflow triggers.
* **Audit security**: invoice data is retained for 10 years in accordance with GoBD; deletions are cascading and privacy-compliant (see [Security, Transparency & GDPR Compliance](security-transparency-gdpr.md)).

## 5. QA Notes


* **Test data requirement**: QA only with Musterfirma GmbH data and "Test Testkunde" — never real contacts/companies.
* **Backups**: always create a backup before DB migrations (stored in a separate backup directory outside the repo).
