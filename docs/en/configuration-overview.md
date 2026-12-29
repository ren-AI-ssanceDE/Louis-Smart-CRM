# Admin Panel — All Settings at a Glance

> 🇩🇪 **Deutsch:** [Admin-Panel — Alle Einstellungen im Überblick](../Readme%20Configurations%20Overview.md)

> **Purpose:** All settings of the admin panel (including all subpages) in tabular form: Setting · Recommended value · Easy-to-understand explanation (effect).
> Every row is backed by code and database (current state). Recommendation = project default or "leave empty (backend default)" when no value is needed.
> **Legend:** ⚙️ = system parameter (DB config) · 🧩 = management/content · 👁️ = display only

---

## 1. Admin Profile (`profile`, ProfileTab.tsx)

### 1a. Profile Data (stored in `core_registry_my_company` — admin/company contact)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Salutation | Mr / Ms / none | Used as the salutation in letters, emails and documents. |
| Gender | m / f / d / none | Enables correct forms of address in documents (e.g. "Dear Mr"). |
| First name | Enter your own first name | Appears in the profile header and in documents as the contact person's name. |
| Last name | Enter your own last name | Appears in the profile header and in documents; the default "User" is displayed as "Admin". |
| E-Mail | Business email address | Contact address of the company/contact person for correspondence. |
| Time zone | Europe/Berlin | Controls the time display in the system (dashboard, timestamps, appointments). |
| Date of birth | Optional | Personal detail of the contact person; only fill in if needed. |
| Region | Optional (e.g. federal state) | Regional assignment of the contact person. |
| Phone | Business landline number | Contact option (included in documents). |
| Mobile | Mobile number | Contact option while on the move. |

### 1b. Security & Login Credentials (updateCredentials → `auth_access_identities`)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Login email address | admin@louis-crm.de (or your own address) | Sign-in address of the administrator account; a change takes effect at the next login. |
| New password (optional) | Leave empty = unchanged; otherwise a strong password (min. 8 characters, upper/lower case + digits) | Sets a new sign-in password. Stored only hashed (PBKDF2) — never in plain text. |
| Confirm password | Must match the new password exactly | Prevents typos when changing the password. |

---

## 2. My Company (`my_company`, MyCompanyForm.tsx — stores in `core_registry_my_company`)

This data appears as the **sender on invoices, offers and PDF documents** and controls the document numbers.

### 2a. Company Master Data

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Company name (full_legal_name) | Exact official company name | Sender on all invoices/offers; mandatory for correct documents. |
| Short name (short_code) | Optional abbreviation | Short form of the company name for internal use. |
| VAT ID (tax_vat_id) | Valid VAT ID (e.g. DE123456789) | Shown on invoices (mandatory for B2B in the EU). |
| Tax number (tax_number) | Number issued by the tax office | Stated on invoices (especially B2C). |
| Responsible person | Name of the contact person | Appears in documents as the responsible person. |
| Street + house number | Full address | Sender address on invoices/offers. |
| Postal code + city | Full address | Sender address on invoices/offers. |
| Country (country_code) | DE (default) | Country code of the sender address; default "DE". |
| E-Mail / 2nd email | Business addresses | Contact details of the sender. |
| Website | Your own domain | Contact information on documents. |
| Phone / Mobile / Fax | Business numbers | Contact details of the sender. |
| Logo (logo_url) | Upload image (max. 2 MB, PNG/JPG) | Company logo appears on invoices/offers/PDFs; no logo = initials block. |

### 2b. Bank Details (Payment Recipient)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| IBAN | Valid IBAN (validated live) | Bank details on invoices; BIC/bank name are determined automatically. |
| BIC/SWIFT | Filled in automatically | Bank identifier code for the IBAN; filled in as soon as the IBAN is entered. |
| Bank name | Filled in automatically | Display name of the bank. |
| Routing ID (leitweg_id) | For public-sector orders (B2G): routing ID | Required for e-invoices to public clients (XRechnung). |

### 2c. Defaults for Documents

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Default VAT rate (vat_rate) | 19 (DE default) | Pre-filled as the VAT rate for new invoices/offers. |
| Default currency (currency_code) | EUR | Currency used when creating new documents. |
| Language (language) | de | Default company language for documents. |

### 2d. Invoice Numbers (format: `Prefix[-Year]SequenceNumber`)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Invoice prefix (invoice_number_prefix) | RE- | Leading characters of every invoice number (e.g. RE-2026-0001). |
| Fixed year component (invoice_number_year_fixed) | On (true) | Year in the number: on = RE-2026-0001, off = RE-0001. |
| Next sequence number (invoice_number_next_seq) | Continued automatically | Next free number; only change manually if a gap is intentionally wanted. |
| Minimum number of digits (invoice_number_min_digits) | 4 | Pads the sequence number with zeros: 0001 instead of 1. |

### 2e. Offer Numbers (analogous, format: `Prefix[-Year]SequenceNumber`)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Offer prefix (offer_number_prefix) | AN- | Leading characters of every offer number (e.g. AN-2026-0001). |
| Fixed year component (offer_number_year_fixed) | On (true) | Year in the number: on = AN-2026-0001, off = AN-0001. |
| Next sequence number (offer_number_next_seq) | Continued automatically | Next free offer number. |
| Minimum number of digits (offer_number_min_digits) | 4 | Pads the sequence number with zeros: 0001 instead of 1. |

---

## 3. User Management (`users`, UsersTab.tsx — manages `auth_access_identities`)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Full name (required) | Real name of the user | Display name of the account (login, logs). |
| Email address (required) | Valid email | Sign-in address of the user. |
| Role | staff (default), admin, system | Defines the permissions: **staff** = normal user (access to the application/chat), **admin** = administrator (access to the admin panel), **system** = system role (special case, assign with care). |
| Password | Required for a new user: strong password; leave empty when editing = unchanged | Sign-in password of the user (stored hashed only). |

---

## 4. System Settings (`settings`, SystemSettingsTab.tsx)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| System language | German (de) — or English (en) | Language of the entire user interface. |
| Contact columns (table view) | Default (all core elements) | Determines which columns are shown in the contact list: responsible person, communication, company, address, date of birth. |
| Company columns (table view) | Default (all core elements) | Determines which columns are shown in the company list: responsible person, communication, company, address, invoice, offer. |
| Update bank directory | Load current data (button) | Updates the built-in bank directory (DE/AT/CH) for IBAN/BIC detection. |
| Reset to defaults | Only if needed | Resets the column configuration to factory settings. |

## 5. LOUIS AI Config — Subpages (`louis_config`, LouisAiSettingsForm.tsx / `sys_integrations_louis_ai_config`)

### 5a. 🎙️ Speech-to-Text (STT) — Subpage "Provider & RAG" (STT section)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| STT Provider | Local Whisper (faster-whisper) — or OpenAI Whisper Cloud or Disabled | Selects the speech recognition engine for voice messages (local = privacy-friendly, cloud = more compute power). |
| Model name | e.g. faster-whisper-large-v3 (local) / whisper-1 (cloud) | The speech recognition model; larger models are more accurate but slower. |
| Endpoint URL | Local: http://localhost:8000/v1/audio/transcriptions | Address of the speech recognition service. |
| API Key / Token (Optional) | Empty for local Whisper | Key for cloud services; not needed locally. |
| Recognition language | de (or the matching language) | Language the speech recognition works in. |
| Recognition hints (prompt/keywords) | Domain terms, e.g. "Louis, CRM, contact, company, workflow, e-invoice" | Terms Whisper should prefer to recognize — improves domain terminology. |
| Compute unit (device) | Automatic (GPU if available) | Uses GPU or CPU for local transcription. |
| Quantization | Automatic | Compresses the model for less VRAM (quality/trade-off). |
| Unload LLM on Demand | On | Frees GPU memory before transcription (with limited VRAM). |
| Failsafe CPU Fallback | On | Falls back to CPU automatically on GPU memory errors — transcription does not fail. |

### 5b. 🧠 AI Provider & Model

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Provider | Google Gemini AI (default) — or Ollama Local, OpenAI, Anthropic | Which AI service produces the answers. Local (Ollama) = offline/privacy-friendly, cloud = more powerful. |
| Model name | Model recommended by the provider | The AI model used (e.g. Gemini-Pro, llama3, GPT, Claude). |
| API key / token | Enter your own key (stored encrypted) | Access key to the AI provider; not needed for local Ollama. |
| Base URL | Ollama: http://localhost:11434 | Server address of the AI service (leave the default URL for cloud services). |
| Temperature | 0.2 (default) | Creativity of the answers: low = precise/factual, high = creative/varied. |
| Top P (causality) | 0.9 | Controls the diversity of word selection; lower = more focused. |
| Top K (token ranking) | 40 | Limits the candidate selection per step. |
| Context session window (num_ctx) | 8192 (or more for large context) | How much context the model can process per request (larger = more expensive/slower). |

### 5c. 📚 RAG & Embeddings (knowledge base)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Vector embedder provider | Gemini (default) — or Ollama Local, OpenAI | Creates vector representations for the knowledge base (similarity search). |
| Vector model name | e.g. text-embedding-004 / nomic-embed-text | The embedding model; must match the provider. |
| Embedding server base URL | e.g. http://localhost:11434 | Address of the embedding service. |
| Embedding API Key (Optional) | Empty for a local service | Key for cloud embedding services. |
| Document chunk size (words) | 500 | How large the pieces are that documents are split into for search. |
| Overlap amount (words) | 50 | Overlap between chunks — keeps context together. |
| Ollama VRAM Keep-Alive (minutes) | 5 | How long the embedding model stays in memory (faster, but uses VRAM). |
| Hardware parallelization (slots) | 1 (with limited VRAM) | Number of parallel embedding requests. |
| Vector dimensions | 1536 (matching the model) | Dimension of the vectors; must match the embedding model dimension. |

### 5d. ⚙️ Agent Runtime (ReAct Parameters) — empty fields = backend default

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Max. ReAct iterations | Empty (automatic, 4–6) | Maximum number of tool execution rounds before the agent answers — prevents infinite loops. |
| Chat history token budget | Empty (backend default) | How many tokens of the chat history are available per request; older messages are compressed. |
| Memory budget (tokens) | Empty (backend default) | Token size of the memory in the prompt. |
| Tool result limit (characters) | Empty (default 2000) | Maximum number of characters with which tool results are embedded in the prompt. |
| Fully embedded latest results | Empty (default 2) | Number of the newest tool results that are shown in full; older ones are summarized. |
| Summarize from iteration | Empty (default 3) | From this iteration on, older tool results are summarized compactly. |
| Early exit after N tools | Empty (default 4) | After this number of executed tools the agent forces an answer — prevents infinite loops. |
| Prompt directives mode | Always include (previous behavior) — or "Only with email reference" (saves tokens) | Controls when the email/dunning directives are in the prompt. |
| Tool call mode | Automatic (native tool calls, JSON fallback) | How the agent executes tool calls: automatic (recommended), native only, or JSON free text. |
| Text fallback channel | ON (compatible) | Allows XML/JSON text fallback for models without native function calling; OFF = strictly structured calls only. |

### 5e. 🗜️ Cache Tier & Context Compression (endless chats)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Parallel tool guidance | On | Adds instructions to the prompt for bundling independent read tools (more efficient answers). |
| Tool guidance trim | On | Inserts email directives only when email tools are active — saves tokens, stable prompt start. |
| Frozen memory snapshot | On | Freezes memory once per request (stable cache); OFF = live update mid-turn. |
| Context compression | On | Summarizes old chat content so that endless chats stay within the context window. |
| Compression threshold (% of window) | Empty (backend default) | At which fill level of the context window compression starts. |
| Protected tail (tokens) | Empty (backend default) | The last N tokens are always kept in full (current conversation). |
| Aux model for summaries | Empty = main model | Cheaper model for summary calls (saves costs). |
| Persist summary | On | Stores summaries in the session DB — review remains possible. |
| Model → context window map (JSON) | Empty (default) | Assigns models their context window size (for the compression calculation). |

### 5f. 💾 Memory (Recall & Storage)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Query prefetch | On | Loads relevant memory entries first per request (better answers). |
| Recall status in chat | On | Shows in the chat whether memory content was included. |
| Auto memory scan | On | Checks stored content for credentials/PII and blocks it when saving. |
| Prefetch timeout (seconds) | Empty (backend default, ~8) | Hanging memory retrievals never block the answer (non-fatal). |
| Consolidation budget (tokens) | Empty (backend default) | On overflow, the oldest notes are summarized by AI instead of deleted. |

### 5g. 🛡️ Fault Tolerance (Guards)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Thinking scrubber | On | Removes internal reasoning from visible answers. |
| Tool call retry max | Empty (backend default) | Correction rounds on broken tool calls. |
| Empty response budget | Empty (backend default) | Empty answers: retries up to the budget, then a clean abort. |
| Empty streak cost limit (USD) | Empty (backend default) | Costly streaks of empty answers are aborted earlier. |
| Guardrail: identical failed call | Empty (backend default) | Same failed tool call > N× → hint to the model. |
| Guardrail: no progress | Empty (backend default) | Several failures without progress → strategy hint to the model. |
| Loop deadline (seconds) | Empty (backend default) | Hard time limit: hanging runs are guaranteed to terminate. |

### 5h. 📜 Sessions & Recall

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| FTS ranking (PG tsvector) | On | Weighted search in old chats (title > summary > content + newer first); OFF = always the newest sessions. |
| Recall hit limit | Empty (backend default) | Default number of hits of the chat review search. |

### 5i. 📖 Skills & Curator

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Skill curator | On | Maintains the knowledge skills automatically (mark as inactive, archive — never delete). |
| Skill injection budget (tokens) | Empty (backend default) | Maximum token amount for skill details in the prompt. |
| Skill top-k | Empty (backend default) | Number of relevant skills embedded per request. |
| Inactive after days | Empty (backend default) | Unused skills are marked as "inactive" (reactivated on use). |
| Curator interval (hours) | Empty (default 24h) | How often the curator runs. |
| Archive after days | Empty (backend default) | Inactive skills move to the archive after N days — never deleted. |

### 5j. 🔌 MCP & Sub-Agents

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| MCP refresh interval (seconds) | Empty (backend default) | How often the tool list of external integrations is refreshed (cache saves database accesses). |
| Sub-agent deadline (seconds) | Empty (backend default) | Time limit for delegated partial tasks — hanging sub-agents are terminated. |
| Sub-agents in parallel (max.) | Empty (backend default) | Maximum number of partial tasks running at the same time. |
| Sub-agent depth (max.) | Empty (default 3) | Maximum nesting depth for delegations. |
| *(Backend parameter: MCP approval timeout, MCP stack max sessions)* | Empty (backend default) | Time limit for approvals of external tools or maximum parallel server sessions. |

### 5k. 🗄️ Retention

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Audit log retention (days) | Empty = no automatic deletion | After how many days old audit entries are removed automatically (data protection/GDPR). |
| Chat history retention (days) | Empty = no automatic deletion | After how many days old chat sessions are removed automatically. |

## 6. Memory & Knowledge (`louis_memory`, LouisAiMemoryForm.tsx)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Response preferences (response_preferences_text) | Free text, e.g. "Always answer in German, concise and with evidence" | Permanent guidelines that Louis takes into account in every answer (style, language, format). |
| Notes (user / contact / company) | Content for the respective context | Personal notes that Louis keeps in memory and includes in relevant conversations. |
| Note "RAG-indexed" | On | Note is added to the knowledge base (vector search) — Louis finds it via similarity search. |
| Knowledge files (upload) | Upload documents (PDF, TXT, Markdown …) | Files that Louis can search as knowledge (knowledge base/RAG). |
| Save/delete per entry | — | Management: create, edit, delete entries (deletion takes effect immediately). |

## 7. LLM Council Config (`council_settings`, CouncilSettingsTab.tsx / `council_settings`)

The Council is an additional AI instance for particularly complex decisions (e.g. several roles or models conferring together).

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Council enabled | On | Switches Council operation on/off. |
| Default mode | multi-role | **multi-role** = several AI roles confer; **multi-model** = several models confer. |
| Default max rounds | 2 (schema default, 1–5 possible; UI tip: Karpathy recommends 3) | Maximum number of deliberation rounds in the Council. |
| Council timeout (seconds) | Empty = default 120 (range 15–600) | Hard time limit for a Council answer: hanging/debating rounds are terminated after expiry instead of letting the chat wait endlessly. Plus 1 automatic retry in multi-role mode on abort. |
| Providers (max. 5) | Enter your own AI provider (name, type, API key, base URL, active) | Which AI services the Council can use. |
| Roles (debaters) | Predefined roles (name/persona, system prompt, temperature 0.7) | Roles with their own instructions for the deliberation. |
| Peer review prompt | Default (predefined), reset button | Instruction for the mutual evaluation of the answers (phase 2). |
| Chair prompt (chairman) | Default (predefined), reset button | Instruction for the summary/decision-making (phase 3). |
| *(Member assignment & fallback provider/model)* | Automatic — no separate input field in the admin tab | Who speaks in the deliberation and the fallback AI on errors are assembled by the system from roles/providers. The fields exist in the background schema but are not directly configurable in the admin panel. |

## 8. Agent Jobs (`louis_jobs`, AgentJobsTab.tsx)

Automatic, scheduled tasks of the AI agent (e.g. daily reports).

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Job name | Unique name, e.g. "Daily overview" | Name of the automated task. |
| Job type | agent (default) — or script / monitor | **agent** = AI executes a task; **script** = runs a script; **monitor** = observes and reports. |
| Job prompt (for type agent) | Clear instruction, e.g. "Summarize open invoices" | What the agent should do on each run. |
| Script path (for type script) | Path to the script | Which script is executed. |
| Schedule type | daily (recommended) — or hourly / weekly | How often the job runs. |
| Time | e.g. 07:30 | Time of day of the run. |
| Weekday (for weekly) | e.g. Monday | Weekday of the run. |
| Deliver to | session (default) — or mail_draft / telegram | Where the result goes: chat session, email draft or Telegram. |
| Delivery target | Depending on the target (e.g. email address, Telegram channel) | Recipient of the result. |
| Allowed domains (allowedDomains) | Empty = all tools | Restriction of which tool domains the job may use (e.g. CRM only). |

## 9. Governance Rules (`louis_governance`, GovernanceRulesTab.tsx)

Rules that define what the AI agent may do — default without a rule: ALLOW.

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Rule name | Clear name, e.g. "Offers only with approval" | Name of the rule. |
| Entity type | Affected area (e.g. offers, invoices, contacts) | Which type of data the rule applies to. |
| Action | CREATE / UPDATE / DELETE / SEND / MOVE / EXPORT / EXECUTE | Which action the rule applies to. |
| Effect | BLOCK (default) — or ASK / REQUIRE_APPROVAL / ALLOW | **BLOCK** = prevent; **ASK** = ask first; **REQUIRE_APPROVAL** = draft + approval required; **ALLOW** = allow. |
| Note/reason | Short hint for the agent | Explanation shown to the agent on ASK. |
| Active/inactive (toggle) | Active for effective rules | Switches the rule on/off. |

## 10. Follow-up Questions (`louis_questions`, AiQuestionsTab.tsx) — 👁️ Management

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Answer follow-up questions | Answer in the free text field | Answer the agent's open questions directly; the decision flows into the next answer. |
| Delete follow-up question | Only if needed | Removes a follow-up question (2-step confirmation). |
| Search | Enter a search term | Filters the list of follow-up questions. |

## 11. Token Usage (`louis_token_usage`, TokenUsageTab.tsx) — 👁️ Display

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| (no settings — pure statistics) | — | Shows AI token usage (per session/period) as an evaluation. |

## 12. Knowledge Skills (`louis_skills`, SkillsTab.tsx) — 🧩 Management

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Pin skill (📌) | For permanently important skills | Pins keep a skill permanently in the prompt (independent of top-k). |
| Refresh (button) | If needed | Reloads the skill list from the knowledge store. |
| Status (active/inactive/archived) | Managed by the curator | Shows whether a skill is actively included; inactive/archived skills are not injected. |

## 13. LOUIS AI Workflows (`louis_workflows`, LouisAiWorkflowsTab.tsx + DagWorkflowEditor)

Automated flows that Louis executes on request, on a schedule or on events.

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Workflow name | Unique, descriptive name | Name of the flow (e.g. "Check overdue invoices"). |
| Workflow ID | Lowercase with underscores, e.g. check_overdue_invoices | Unique identifier — Louis starts the flow via this name. |
| Purpose/description | Clear description | Explains to Louis when/how the flow should be used. |
| Trigger type | MANUAL (default) — or CRM_EVENT / TIMER | **MANUAL** = on request; **CRM_EVENT** = on event (e.g. contact created, file uploaded); **TIMER** = on schedule. |
| Trigger event (for CRM_EVENT) | Choose the matching event | Which event starts the flow. |
| Schedule (for TIMER) | Choose the time interval | When the flow runs automatically. |
| Steps (tool chain) | Sensible order of actions | The individual actions (e.g. "list invoices" → "send email"). |
| Conditions per step | Only if needed | Branches: a step is only executed under certain conditions (e.g. if open invoices exist). |
| Wait steps (WAIT) | Only when necessary | Pauses the flow until an event/approval. |
| DAG editor (graphical view) | For complex flows | Visual representation and editing of branches. |
| Dry run | Try before activating | Executes the flow as a test without writing real changes. |

## 14. Templates (`notifications` → 5 subpages, TemplatesTab.tsx)

### 14a. Email Templates

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Template name | Unique name | Name of the template. |
| Subject | With placeholders, e.g. "Invoice {{invoice_number}}" | Subject line of the email (placeholders are filled automatically). |
| Content (body) | Text with placeholders | Email text; placeholders such as {{recipient_name}}, {{invoice_number}} are filled in. |
| AI context / AI value | Optional | Additional AI instruction or context for automatically generated emails. |

### 14b. Signatures

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Signature name | Unique name | Name of the signature. |
| Content | Name, role, contact details, optionally logo | Text block at the end of emails. |
| Set as default | One signature as default | Pre-filled automatically in new emails. |

### 14c. Invoice Texts

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Name | Unique name | Name of the text block. |
| Content | Text block (e.g. payment terms) | Reusable text inserted into invoices. |

### 14d. Offer & Invoice Items (templates for line items)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Name | Unique name | Name of the item (e.g. "Software maintenance"). |
| Description | Service description, optionally with price/item | Predefined item that is copied into offers/invoices. |

### 14e. Offer Texts

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Name | Unique name | Name of the text block. |
| Content | Text block (e.g. validity, scope of services) | Reusable text for offers. |

## 15. Bulk Import / Export (`data_portability`, DataPortabilityTab.tsx)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Master data import (companies/contacts) | Upload a CSV file in the matching format | Creates companies/contacts in large numbers or updates existing ones (matched by ID/email/name). |
| Conflict resolution (resolve) | Review and confirm matches | Shows found matches for confirmation before overwriting. |
| Template/text import | Upload file | Imports email templates, signatures, invoice texts, items, offer texts. |
| Export | Export (per area) | Downloads the data as a file (e.g. for backup or migration). |

## 16. Connections (`connections`, ConnectionsTab.tsx + Forms)

### 16a. MCP Servers (external integrations)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Server name | Unique name, e.g. "Obsidian Vault" | Name of the integration. |
| Type/transport | Matching the service (HTTP, STDIO …) | How the integration is addressed. |
| URL / command | Address or start command of the service | Where the service is reachable. |
| API key / token | Key of the service (stored encrypted) | Credentials of the external integration. |
| Active | On | Switches the integration on/off (inactive = no context/prompt consumption). |
| Discover/allow tools | Enable discovered tools | Which tools of the service Louis may use. |

### 16b. MCP API Keys (access to Louis' interface)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Key name | Unique name, e.g. "Cursor Agent" | Name of the access key. |
| Key (generated) | Store securely | Lets external programs (e.g. AI coding agents) access the Louis interface. |
| Permissions/scopes | Only the necessary rights (e.g. read) | Restricts what the key may do. |

### 16c. Chat Profiles (MCP)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Name | Unique (fixed after creation) | Name of the chat profile (context for external clients). |
| Description | Understandable description (editable) | Explains the purpose of the profile. |
| Team-wide | If needed | Profile for the whole team or only for individual users. |
| Allowed tools | Profile tools_json (admin-editable) | Determines which tools the profile may use. |

### 16d. Tool Mappings & Approvals (MCP)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Tool mapping | Map external tools to Louis tools | Assigns tools of external services to internal functions. |
| Approval requests | Review/approve open requests | Confirms uses of external tools that require approval. |

### 16e. SMTP (email sending)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Host | e.g. smtp.example.com (your mail server) | Server used to send emails. |
| Port | 587 (STARTTLS) | Port of the mail server. |
| Username | Email account of the sender | Sign-in name at the mail server. |
| Password | App password of the account (stored encrypted) | Credentials of the mail server. |
| Sender email | e.g. noreply@example.com | Address that appears as the sender. |
| Sender name | e.g. Louis CRM | Display name of the sender. |

### 16f. Telegram

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Bot token | Token generated by BotFather | Connects the Telegram bot (notifications/requests via Telegram). |
| Allowed user IDs | Your own Telegram IDs (comma-separated) | Only these users may use the bot (security). |
| Active | On | Switches the Telegram integration on. |

### 16g. Web Search (WebSearchSettingsForm)

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| DuckDuckGo URL | https://html.duckduckgo.com/html/ | Search service 1 for the agent's web search. |
| SearXNG URL | Your own SearXNG instance | Search service 2 (private, e.g. for better results). |
| SearXNG categories | Optional, e.g. general,news | Categories of the SearXNG search. |
| Google API key | Optional | Key for the Google search (if used). |
| Google CX (search engine ID) | Optional | Search engine ID of the programmatic Google search. |

## 17. Audit Logs (`logs`, AuditLogTable.tsx) — 👁️ Display & Filter

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| Event type filter | None (all) | Filters by event type (e.g. CREATE, UPDATE, DELETE). |
| Actor filter | None (all) | Filters by the triggering user/system. |
| Entity filter | None (all) | Filters by type of data (contact, company, invoice …). |
| Period (from/to) | Any | Limits the display to a period. |
| Full-text search | Search term | Searches the log texts. |
| CSV export | If needed | Downloads the filtered logs as CSV. |
| *(Retention: see 5k — audit log retention)* | Empty = no auto-deletion | Automatic cleanup after days (if set). |

## 18. Licenses & Credits (`licenses`, LicensesTab.tsx) — 👁️ Display

| Setting | Recommended Value | Effect (easy to understand) |
|---|---|---|
| (no settings — information page only) | — | Shows the licenses of the system (GPL, third-party licenses, licensor information). |

