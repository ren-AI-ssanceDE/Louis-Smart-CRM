# 🤖 Louis AI Assistant — The CRM Copilot

> 🇩🇪 **Deutsch:** [🤖 Louis AI Assistent — Der CRM Copilot](../Readme%20Louis%20AI%20Assistent.md)

> **Louis** is the built-in AI assistant of Louis Smart CRM: you write or speak to him in plain language — he handles tasks in the CRM and presents everything to you for approval. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What can Louis do for you?

Louis is like a very well-informed **employee who never sleeps** — but acts only with your permission:

| You say … | Louis does … |
|---|---|
| "Create a new contact Julia Sommer, email julia@sommer.de" | Creates a contact **draft** → you approve |
| "Write an invoice to Acme AG for 5 hours of consulting at 150 €" | Creates an invoice **draft** (incl. VAT calculation) → you approve |
| "Which invoices are overdue?" | Searches and summarises (information only, immediate) |
| "Remind me: Julia Sommer is on holiday in August" | Saves a note on the contact |
| "Create a friendly payment reminder to Müller GmbH" | Formulates the text, creates an email **draft** → you approve |
| "Create a Kanban board 'ToDo'" | Creates a board with columns → you approve |

## The most important principle: Human-in-the-loop

> **Louis CANNOT save, post or send anything on his own.**

Every change appears as an **approval card** ("proposedChanges") — you see exactly what Louis intends to do (e.g. "New contact: Julia Sommer, julia@sommer.de") and click **Approve** or **Reject**. Only what you approve becomes reality.

## What you see in the chat

* **Real-time status:** Louis shows what he is doing right now ("Louis is searching documents…") — no black box.
* **Thought log:** you can view Louis's reasoning steps ("Louis found the company Acme AG, payment term 14 days").
* **Approval panel:** on the right in the chat are all proposals waiting for your decision.

## Additional capabilities

* **Upload files:** you can send Louis documents (invoices, contracts, PDFs) — he reads them and remembers the content for later questions (knowledge base).
* **Voice commands:** talk to Louis — he understands you (speech recognition, see [voice control](voice-and-stt.md)).
* **Memory:** Louis remembers permanent preferences ("I prefer a 14-day payment term") — configurable and deletable.
* **Follow-up questions:** if Louis does not know something, **he asks you** instead of guessing.

## Setup

Louis is available immediately after installation (Google Gemini key required in the configuration). In the **Admin area → Louis AI** you can adjust model, temperature and behaviour.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. User interface (`src/pages/LouisAi.tsx`)

* **Real-time chat**: voice input with staggered responses; status indicators ("Louis is thinking…", "Louis is searching documents…") make the process transparent (no black box).
* **Thought log inspector**: the user sees the agent's reasoning steps.
* **proposedChanges panel**: all data manipulations (contacts, companies, invoices, offers, notes, emails) appear as approval cards — **Approve / Reject** in one click.
* **File upload & RAG**: upload files directly in the chat (`/api/chat`, Multer) — they are automatically indexed in the knowledge store.
* **Voice control**: audio recording in the chat (Whisper STT, see [voice control](voice-and-stt.md)).
* **i18n**: fully bilingual (DE/EN).

## 2. How the ReAct agent loop works

```
                  ┌──────────────────────────────┐
                  │   User: "Create an invoice   │
                  │    for company X"            │
                  └──────────────┬───────────────┘
                                 ▼
                  ┌──────────────────────────────┐
                  │ 1. CONTEXT SETUP             │
                  │  History, tenant, date,      │
                  │  tool budget                 │
                  └──────────────┬───────────────┘
                                 ▼
                  ┌──────────────────────────────┐
                  │ 2. REASONING (Decider)       │
                  │  Fast path: activate only    │
                  │  the tool domains needed     │
                  └──────────────┬───────────────┘
                                 ▼
                  ┌──────────────────────────────┐
                  │ 3. ACTING (Tool-Call)        │
                  │  e.g. list_companies →       │
                  │  create_invoice_draft        │
                  └──────────────┬───────────────┘
                                 ▼
                  ┌──────────────────────────────┐
                  │ 4. OBSERVATION + CRITIC      │
                  │  (Math, compliance,          │
                  │   IBAN consistency)          │
                  └──────────────┬───────────────┘
                                 ▼
                  ┌──────────────────────────────┐
                  │ 5. HUMAN APPROVAL            │
                  │  proposedChanges → approval  │
                  └──────────────────────────────┘
```

* The loop repeats autonomously (max. **5 iterations**) until the instruction is processed.
* **Malformed tool calls** are caught by `toolCallSanitizer.ts` (XML cleanup, robust parsing).

## 3. Tool catalog (overview)

| Domain | Tools |
|---|---|
| `CORE` | `crm_data_analyst`, `text_generator`, `update_memory`, `verify_subtask`, `ask_user_question` |
| `CRM_READ` | `list_companies`, `list_contacts`, `list_invoices`, `list_notes`, `list_mail_drafts` |
| `CRM_WRITE` | `create_company_draft`, `create_contact_draft`, `create_invoice_draft`, `create_offer_draft`, `create_note_draft`, `update_company_draft`, `update_contact_draft`, `update_invoice_draft`, `update_offer_draft`, `update_note`, `delete_note`, `finalize_and_send_offer`, `send_smtp_email` |
| `KNOWLEDGE` | `web_search`, `knowledge_write`, `knowledge_update`, `knowledge_delete`, `list_knowledge_files`, `knowledge_search`, `recall_sessions`, `vault_read`, `vault_search` |
| `KANBAN` | `list_kanban_boards`, `get_kanban_board_details`, `create_kanban_board`, `create_kanban_card`, `update_kanban_card`, `move_kanban_card`, `delete_kanban_card` |
| `TEMPLATES` | `get_templates`, `get_template_details`, `apply_template` |
| `WORKFLOWS` | `learn_workflow`, `get_workflows`, `save_skill`, `delegate_subtask` (sub-agents, max. 3 in parallel) |
| **MCP (dynamic)** | external tools via `mcp_<server>_<tool>` (namespace mapping) |

## 4. QA critic (`critic.ts`)

Every generated document passes through the **Louis QA Critic** before saving:
1. **Arithmetic review**: line item errors, subtotals, gross amounts.
2. **Compliance check**: mandatory details (tax numbers, IBAN) for the legally valid e-invoice.
3. **Hallucination guard**: IBAN deviations from the system settings are corrected or returned to the user.
4. **Compliance LLM pass**: tone, completeness, GDPR/legal compliance of the draft answer.

## 5. Human-in-the-loop approval process (unified draft flow)

* **All** write-capable AI actions (contact, company, invoice, offer, note, email, update) create **only** an approval draft — no direct DB write.
* Approval (`approveProposal`) transfers the **complete fields** from the proposal into the database (incl. opt-ins, addresses, payment terms).
* Only after approval is anything posted, a PDF generated or an email sent.
* Workflow instances pause if needed in the state `WAITING_FOR_DRAFT_APPROVAL` until a human decides.

## 6. Advanced capabilities

* **Long-term memory**: `update_memory` / `getUserMemory` (user preferences, notes).
* **Session recall**: `recall_sessions` searches past AI sessions by full-text search (weighted `ts_rank` + recency bonus via the generated column `history_searchable_text`).
* **Skills**: `save_skill` creates knowledge skills in the vault (approval required).
* **Sub-agents**: `delegate_subtask` parallelises subtasks in isolated agents (read-only).
* **Follow-up questions**: `ask_user_question` persists questions to the user (governance).
* **Council**: for complex decisions Louis can convene a multi-model council (see [council engine](council-engine.md)).
* **MCP**: external MCP server tools are seamlessly merged into the catalog (see [MCP](mcp.md)).
* **Chat profiles** (since 2.1.0): profile selection in the chat header (e.g. Main/Schalter) with its own tool selection and its own history; warm resume loads the last session of the default profile on opening. Approvals + tool configuration in the admin (tab "Chat profiles").
* **Context compression & session rotation** (since 2.1.0): long conversations are summarised automatically — the previous session becomes a completed parent session, a child session takes over the trimmed history. During compression the chat shows the notice "🗜️ Louis is compressing the history…".

## 7. Configuration (Admin)

* **Provider/model**: Gemini API key + model selection; alternative local models (Ollama/OpenAI-compatible) via `localModelClient`.
* **Inference settings**: temperature, token budget, tool selection — in the admin panel (`LouisAiSettingsForm`, `GovernanceRulesTab`).
* **Token monitoring**: `getTokenUsageStats` (admin tab "Token usage", paginated).
* **Agent jobs**: scheduled script/monitor jobs (see [agent jobs](agent-jobs.md)).
