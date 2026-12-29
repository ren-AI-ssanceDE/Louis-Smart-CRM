# ⚙️ Workflows & Tool Integration

> 🇩🇪 **Deutsch:** [⚙️ Workflows & Tool-Integration](../Readme%20Workflows%20%26%20Tools.md)

> With workflows you automate **recurring processes** — without programming. You assemble processes from building blocks, and Louis Smart CRM executes them. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain English)

## What is a workflow?

A workflow is an **automated sequence of steps** — like a recipe: "When X happens, do Y and then Z." You build the recipe once in the **visual editor** (boxes and arrows, with the mouse), and the system executes it automatically from then on — always with your approval at critical points.

## Example: the automatic dunning run

```
Invoice becomes overdue  →  Note in the timeline  →  Customer gets label
"Overdue"  →  Create email draft  →  🛑 YOU review and approve  →  Send
```

As you can see: the workflow does the preparatory work, but the **email is only sent after your approval**.

## What can workflows do?

| Building block | Example |
|---|---|
| **Action** | Prepare/send email, write note, set label, create kanban card, update contact … (all Louis tools) |
| **Condition** | "If amount > 1,000 €, then X — otherwise Y" |
| **Wait** | "Wait 3 days, then continue" |
| **Human approval** | "Stop and wait until an employee approves" |
| **Knowledge query (RAG)** | "Search our documents for the payment terms" |
| **Follow-up question** | "Ask the user: payment terms 14 or 30 days?" |

## How does a workflow start? (Triggers)

1. **Manual** — You click "Start" or tell Louis.
2. **Automatically on event** — e.g. when an invoice becomes overdue, a contact is created or a kanban card is moved. Event triggers can be **narrowed with conditions** (e.g. only files of a specific company or only PDF files) — details: [Readme Workflow Triggers](workflow-triggers.md).
3. **On a schedule** — e.g. every working day at 08:30 (or by cron rule, e.g. "monthly on the 1st at 9 o'clock").

## Using ready-made templates

Under **Admin → Louis AI Workflows** you will find 1-click starters: **Payment reminder**, **Follow up on offer**, **Onboarding**, **Overdue report**. One click — and the ready-made workflow is there; you adapt it as needed.

## Testing without risk: "dry run"

Before activating a workflow, you can test it in a **dry run (simulation)** — it runs through completely without changing anything. This shows you whether everything is wired up correctly.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. The DAG workflow engine

Since August 2026 the **DAG graph is the only workflow path** (linear sequences are migrated to graphs automatically at start — backwards compatibility).

### Node types

| Type | Meaning |
|---|---|
| `ACTION` | Executes a tool (e.g. `SendEmail`, `CreateNote`, `create_kanban_card`, all agent tools) |
| `CONDITIONAL` | Conditional branching (if/else via fallback edge) |
| `WAIT` | Delay (`delay_seconds`) or waiting for a point in time (`execute_at_utc`) |
| `HUMAN_GATE` | Pauses until a human approves (`approveWorkflowHumanGate`) |
| `RAG` | Knowledge query (RAG) as a dedicated step (`rag_enabled`, `rag_query`) |
| `ASK_USER` | Persisted follow-up question to the user (`ask_user_question`) |

### Properties of a node (`IWorkflowNode`)
* `tool_identifier` — tool to execute (incl. all agent tools)
* `instructions_template` — instruction with variables `{{customer.name}}`
* `next_node_ids` — multiple IDs allow **parallel branches (fork)**
* `fallback_node_id` — error/else path
* `model_selection` — dedicated model for the node
* `rag_enabled` / `rag_query` — RAG search for the step

### Engine components
* **`workflowEngine.ts`** — scheduler & lifecycle (10-second heartbeat, delayed queue, idempotency guard)
* **`workflowGraphExecutor.ts`** — DAG execution (topology, variable interpolation, fallback handling)
* **`workflowEventBus.ts`** — event bus (`entity.action`)
* **`workflowExecutor.ts`** — step processing (email drafts, labels, notes)

## 2. The registered system tools (core)

1. **`crm_data_analyst`** — structured DB queries & aggregations (fuzzy search, stop-word filter, Levenshtein in the fallback)
2. **`list_companies` / `list_contacts` / `list_invoices`** — search with pagination & fuzzy matching
3. **`create_company_draft` / `create_contact_draft` / `create_invoice_draft` / `create_offer_draft` / `create_note_draft`** — draft creation (draft flow)
4. **`update_company_draft` / `update_contact_draft` / `update_invoice_draft` / `update_offer_draft`** — partial updates as an approval
5. **`finalize_and_send_offer`** — finalise the offer + generate the PDF
6. **`send_smtp_email`** — email draft for approval (GoBD-compliant, never direct sending)
7. **`list_mail_drafts`** — list email drafts (status filter)
8. **`web_search`** — 4 search methods (Gemini Grounding, Google CSE, SearXNG, DuckDuckGo scraper with backoff)
9. **`knowledge_search` / `list_knowledge_files` / `vault_write` / `vault_update` / `vault_delete`** — knowledge vault (RAG, path traversal protection)
10. **`vault_search` / `vault_read`** — Obsidian vault access (via the Obsidian MCP, Local REST API plugin)
11. **`recall_sessions`** — full-text search across past AI sessions
12. **`update_memory`** — long-term memory (preferences/notes)
13. **`save_skill`** — create a knowledge skill in the vault (approval)
14. **Kanban tools** — `list_kanban_boards`, `get_kanban_board_details`, `create_kanban_board`, `create/update/move/delete_kanban_card`
15. **Template tools** — `get_templates`, `get_template_details`, `apply_template`
16. **Workflow tools** — `learn_workflow`, `get_workflows`, `delegate_subtask` (sub-agents), `verify_subtask`, `ask_user_question`

> **Governance:** Writing tools (CREATE/UPDATE/DELETE) are registered in the `WRITE_ACTION_MAP`; actions run via `proposedChanges` or human gates. Read tools (READ) execute immediately.

## 3. Workflow management (admin)

* **Editor**: `src/components/admin/DagWorkflowEditor.tsx` — React Flow canvas with palette, edges, cycle validation, auto layout, "Linear → DAG" conversion.
* **Tool picker**: All agent tools as workflow steps (i18n labels DE/EN).
* **Versioning**: `skill_version` + `version_history` (changelog per workflow).
* **Template library**: 1-click starters — `Zahlungserinnerung`, `Angebot nachfassen`, `Onboarding`, `Overdue-Report`.
* **Dry run/simulation**: `dryRunWorkflow` runs a workflow without side effects — ideal for testing.
* **Triggers**: See [Readme Workflow Triggers](workflow-triggers.md).

## 4. Workflow executor & step processing

### Supported step actions
* **Mailing (`SendEmail` / `send_smtp_email`)**:
  * `direct_send_email: true` → immediate SMTP sending + file system archiving
  * `direct_send_email: false` → draft (`PENDING`) + state `WAITING_FOR_DRAFT_APPROVAL`; continues after approval in the `EmailDraftsApprovalPanel`
  * RAG integration: sent emails are indexed as an interaction history
* **Labeling (`AddLabel` / `UpdateContactLabels`)**: tags with automatic de-duplication
* **Timeline notes (`CreateEntityNote`)**: structured notes + auditable events
* **All agent tools**: DAG nodes can call any system tool (incl. kanban, vault, templates)

### Error handling & resilience
* Single-step error → state `FAILED` + exact cause with timestamp in the `execution_log`
* **Idempotency guard**: in-memory sliding window (15 s) + DB pipeline lock against double execution
* **Sub-agent support**: `delegate_subtask` with `verify_subtask` verification (self-reports)

## 5. Agent jobs (time-controlled automation)

In addition to the workflow engine, the system supports **agent jobs**: cron-like jobs that run scripts or trigger monitor runs (see [Readme Agent Jobs](agent-jobs.md)).
