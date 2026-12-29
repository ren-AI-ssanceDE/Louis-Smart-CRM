## 🚀 Release v2.2.2: Hardened State

With **2.2.2**, the last fixable security advisories have been resolved. The product's security backlog is therefore fully up to date.

**What improved:** The remaining security advisories have been resolved — fixable ones fixed, non-applicable ones documented.

## 🚀 Release v2.2.1: Maintenance and Stability

With **2.2.1**, the foundation is renewed: central components such as email delivery, the MCP connection and login run on maintained, hardened versions, and a number of security advisories are fixed. In addition, the MCP connection reliably follows redirects again when a service forwards to another address.

**What improved:** Connections to services that work via redirect run stably again, and the underlying components are at the current, hardened state.

## 🚀 Release v2.2.0: Custom Surfaces and Generic Connections

With **2.2.0**, Louis becomes a platform: you extend the CRM with your own views and functions — UI plugins are created without programming knowledge from a description or as a TypeScript file and appear as a page of their own, a tile or an admin tab. At the same time, connecting services is now generic: any service can be connected via the MCP access, with or without OAuth, and the credentials are stored encrypted.

**What improved:** Instead of hard-wired connections and manually maintained surfaces, everything is configurable and extensible — from your own plugin to the OAuth connection with automatic token renewal. The Telegram service asks for proof before configuration, and startup is clearly guided by the environment template. Tool calls strictly follow the schema of the target service, list parameters arrive as real lists, and the Plugin Builder writes lists correctly from the outset.

## 🚀 Release v2.1.17: More Robust in Self-Hosting

With **2.1.17**, Louis becomes noticeably more robust when you run the software on your own server — and more reliable in everyday use for emails, lists and data origin.

**What improved:** Oversized email attachments are now caught with a clear message instead of failing silently, and certificate verification during sending is enabled by default (with a targeted exception for your own server certificates). Overly long contact data no longer empties the lists, the origin of a contact is preserved when editing, and very large embedding models fall back cleanly to a fallback search instead of aborting. In self-hosting, the database password now comes from the environment, and the internal services are only reachable locally.

## 🚀 Release v2.1.16: Open Invoices Visible Again

With **2.1.16**, the invoice list reliably shows open documents again: the "Open" tab lists all invoices that are not yet paid — including overdue ones — and the number on the tab matches the list shown.

**What improved:** Previously, the "Open" tab stayed empty even though open invoices existed; after creating or posting an invoice, the path even led straight into this empty view. In addition, rejected offers are now clearly marked and read-only.

## 🚀 Release v2.1.15: Reliable MCP Access to Kanban Cards

With **2.1.15**, automated access to your Kanban pipeline reliably carries out granted permissions, and cards always remain cleanly assigned to their board.

**What improved:** When an API key permits deleting or changing cards, the action is now executed immediately and permanently — instead of a draft message with no effect. When creating and moving cards, Louis also ensures that the target column really belongs to the selected board; the database additionally enforces this consistency at the technical level, so cards can never again be invisible yet still counted.

## 🚀 Release v2.1.14: Notes from Automated Flows

With **2.1.14**, notes from automated flows are saved reliably again — even when a step accesses the results of previous steps.

**What improved:** The actual instruction of a step is cleanly separated from the context of previous steps, so the note is reliably created with the desired text.

## 🚀 Release v2.1.13: The Council Deliberates Reliably

With **2.1.13**, the LLM Council finally runs reliably — debates no longer end silently in a timeout, but reach a real result: the timeout can be configured in the admin area, and an advisor that fails on the first attempt automatically gets a second chance before a failure is honestly reported.

**What improved:** During a debate, the five advisors now visibly sit at a table and turn green individually as soon as their answer arrives — with response times and runtime instead of an empty loading bar. A new auto mode runs complete debates fully automatically from the manual start to the final synthesis, without every round having to be triggered separately. And file attachments via drag & drop reliably land in the mail draft instead of being downloaded by accident.

## 🚀 Release v2.1.12: Precise Workflow Automation & Honest Error Messages

With **2.1.12**, learned workflows become even more precise and automated connections more flexible: company conditions such as "belongs to the company Muster GmbH" now hit exactly the company named, and external systems can learn flows with the tool names that the interface itself offers. In addition, Louis reports failed tasks honestly as errors instead of issuing a made-up success confirmation.

**What improved:** Previously, a company condition in a learned flow could point at the wrong company with similar names, and automated connections failed when they wanted to learn workflows with the tool names offered by the interface. In addition, Louis occasionally issued a success message with a non-existent confirmation number for failed steps. That is fixed — conditions hit exactly the company named, connections learn reliably, and errors are clearly flagged.

## 🚀 Release v2.1.11: Reliable AI Search & Precise Workflow Targets

With **2.1.11**, the AI assistant reliably finds contacts, companies and invoices via name search, and learned workflows hit exactly the right entries: from "Show me the contact Max Mustermann" to "add a note to the contact" — answers and actions now match the actual data.

**What improved:** Previously, name search in the chat could miss entries, learned workflows occasionally adopted content from earlier conversations, and steps without a target could end up empty. That is fixed — learned flows match the instruction, conditions such as "belongs to company X" are adopted as a trigger condition, and workflow steps hit the triggering entry.

## 🚀 Release v2.1.10: Reliable Company Resolution in Automated Flows

With **2.1.10**, searching for a company in automated flows works reliably again: workflows that determine a company by its name now find it correctly — the resolution uses the correct name field.

**What improved:** Previously, the company search failed in certain automated flows, which could make steps end up without a target. That is fixed.

## 🚀 Release v2.1.9: Display Name Reliably Follows Name Changes

With **2.1.9**, a contact's display name always stays consistent: **if their first or last name changes — in the interface, via an interface or in an automated flow — the display name is automatically composed again.** Name corrections are therefore visible everywhere, not only in the individual fields.

**What improved:** Previously, the display name remained unchanged after a name change via interfaces. In addition, it is now ensured that a passed display name cannot unintentionally overwrite the name fields.

## 🚀 Release v2.1.8: Contacts with All Details — Also via MCP

With **2.1.8**, external connections — such as AI assistants or other systems via MCP — can now **create and edit contacts in full**: salutation, date of birth, address, secondary email, phone, fax and mobile number, language, labels, opt-ins for the various communication channels, VAT ID, IBAN and BIC, payment terms, price list and further details — exactly the fields that can also be maintained in the interface.

**What improved:** Previously, more detailed information was lost during automated creation — that is now fixed. All fields are saved reliably, existing contacts can be updated with the same details, and labels can be set via the connection and, if needed, also cleared again.

## 🚀 Release v2.1.7: Reliable Workflow Emails & Clean Conditions

With **2.1.7**, your automated flows finally get the right content: **emails that Louis creates after an event (e.g. a file upload) now contain the filled-in text of your template** — instead of an empty or faulty message. The draft appears for approval as usual, unless immediate sending is configured.

In addition, **workflow execution becomes more reliable**: results from previous steps flow automatically into the following steps, while wait and condition steps run exactly as configured. Contact references such as "add a note to contact …" now reliably find the right contact as well.

And a small annoyance is fixed: the **condition editors** in the workflow form use the full width again — selection fields show their label, input fields no longer run over the edge.

## 🚀 Release v2.1.6: Stable Workflows & Full Control

With **2.1.6**, you get full control over your automated flows. The **workflow list is now paginated** (5/10/20 per page) — even those who have created many flows keep an overview, without workflows disappearing from view.

When **learning workflows via chat**, Louis now stores only a **clean, understandable description** instead of technical prompt parts — and creates the flow **exactly once**, without accidental duplicates. Condition entries (trigger filters) that came from earlier versions or were created automatically are **cleaned up** when displayed: workflows with such conditions no longer disappear from the list and can be edited normally again.

Louis Smart CRM is and remains a project for everyone: open, customizable and with growing quality — every version is thoroughly tested so that Louis works reliably for you in everyday use. Enjoy!

---

## 🚀 Release v2.1.5: Reliable Workflow Triggers & Stable Workflow Learning

With **2.1.5**, automated flows finally become **triggerable without gaps**: if files are uploaded directly via the **contact or company page**, the stored workflow triggers now fire reliably — for example "when a file named *Businessplan* is uploaded, fill the mail template and create a draft mail". Previously, exactly this direct upload stayed silent, while other paths worked.

In addition, **Louis now learns workflows reliably via chat**: the instruction "Learn a workflow: when … is uploaded, paid or becomes due → …" reliably results in the workflow being created. Previously, Louis could occasionally store the instruction only as a note without creating the actual workflow — the trigger was then missing.

Louis Smart CRM is and remains a project for everyone: open, customizable and with growing quality — every version is thoroughly tested so that Louis works reliably for you in everyday use. Enjoy!

---

## 🚀 Release v2.1.4: Precise Automation with Trigger Conditions

With **2.1.4**, your automated workflows become noticeably **more precise**: event triggers can now be **narrowed with conditions**. Instead of starting on every file upload, you can define: "only when the file goes to a specific company **and** the file name ends in `.pdf`". Multiple conditions can be combined with **AND** (all must match) or **OR** (at least one is enough).

Also new is the trigger **"File uploaded to internal knowledge"** — so workflows can react specifically to new knowledge documents. And **Louis can learn such trigger workflows directly from the chat**: just tell him "when a file is uploaded to company X, add a note" — he takes over the event, conditions and combination automatically.

In addition, the **test depth** was increased further: coverage of the login and session logic now reaches the target threshold of 60 % in mutation testing — Louis is tested more thoroughly with every version.

Louis Smart CRM is and remains a project for everyone: open, customizable and with growing quality — every version is thoroughly tested so that Louis works reliably for you in everyday use. Enjoy!

---

## 🚀 Release v2.1.3: Smoother, More Consistent, Faster to Use

With **2.1.3**, Louis Smart CRM becomes even smoother and more consistent to use. The centerpiece of this version: the **LLM Council** — your own multi-AI discussion forum for strategic decisions — now appears in the familiar look of the entire CRM. Same page structure, same cards, same buttons: anyone who knows Louis finds their way immediately. Your past debates naturally remain visible in the sidebar.

**Email sending** is faster too: attachments are found via **search** instead of scrolling through long lists, and you can simply drag files into the dialog via **drag & drop**. An annoying edge case is also fixed — the attachment selection is never cut off at the dialog edge again.

And Louis is a bit more attentive in everyday use: if he answers an open **follow-up question** in the chat (e.g. from a workflow), he now closes it cleanly and automatically — no more getting stuck in the follow-up pool.

Louis Smart CRM is and remains a project for everyone: open, customizable and with growing quality — every version is thoroughly tested so that Louis works reliably for you in everyday use. Enjoy!

---

## 🚀 Release v2.1.2: The Reliability Round

**Louis 2.1.2 — the reliability round.** Google Calendar now works reliably (switch to an actively maintained server, creating/editing/deleting appointments verified live), Obsidian search finally always finds the right thing (double-nested queries fixed), and Louis consumes noticeably fewer tokens (−61 % for complex queries). Brand new: Louis shows you **live while answering** which tool he is currently using — above the input field and as a thinking history in the message.

## 🚀 Release v2.1.0: MCP Client Engine, Chat Profiles & Quality Expansion

Louis Smart CRM keeps growing thanks to you: version **2.1.0** adds the new **MCP client engine** (49 external tools via Google Workspace and Obsidian), **chat profiles** with separate histories and tool selection, plus a massive **quality and test expansion** (cloud CI, deterministic AI tests).

For you, that means: even more possibilities, a TRULY personal agent for your company, and further time savings. Next up: real PDF recognition (local!), an improved RAG system and many more new presets for MCP connections.

For developers: don't hesitate to keep developing the Louis CRM — and to share your work with us. Louis CRM is and remains a project for everyone, open and customizable!

---

### 🤖 Louis as a Business Agent — More Than a Chat Bot

Louis is no longer a simple chat bot, but an **agent of its own with business competence**:

* **Delegates like a team lead**: Louis farms out subtasks to isolated **sub-agents** (up to 3 in parallel) and bundles the results — complex analyses get done on the side while the conversation continues.
* **Learns from your flows**: Louis can store work procedures as **skills** and recall them on request — explained once, never again.
* **Remembers preferences**: long-term memory for the way you work (e.g. "offers always with 14 days payment terms") — across sessions and chats.
* **Finds earlier conversations again**: full-text session recall across titles, summaries and content — "What did we discuss last week?" gets a concrete answer.
* **Always with governance**: everything in the CRM context, with approval requirements and audit log — autonomy, but never uncontrolled.

---

### ✨ 1. New Features & Highlights

#### 🔌 MCP Client Engine (SDK Rework)
* **56 external tools** tested via the client engine: Google Gmail (26), Google Calendar (13), Google Drive (1), Obsidian (16).
* **Modern SDK base**: switch to `@modelcontextprotocol/sdk` v1.30 — Streamable HTTP, SSE and HTTPS with self-signed certificates.
* **Secure token management**: access tokens are stored AES-256-GCM-encrypted (secret from the container environment).
* **Stable connections**: fail-safe restarts, heartbeat monitoring and hard timeouts prevent hanging server processes.

#### 🧑‍💼 Chat Profiles (Separate AI Contexts)
* **Profile selection directly in the chat header** — e.g. a main profile and a switch profile with its own tool selection.
* **Profile-bound history**: warm resume loads the last session of the active profile when opening.
* **Admin approvals**: tool configuration and profile management in the admin area.

#### ⚡ AI Assistant Refined
* **Session rotation instead of history overwrite**: long conversations are compressed, the previous session is preserved as a completed parent session.
* **Better session recall**: full-text search with weighted relevance (title > summary > history) + recency bonus.
* **More robust tool selection**: exact name resolution prevents collisions between multiple MCP servers.
* **XML sanitizer**: AI answers are free of raw tool-call formats.

#### 🧾 E-Invoicing (continued)
* **ZUGFeRD/XRechnung as PDF/A-3**: reference validation 5/5 scenarios (EN 16931, Mustang) — solid as before.

---

### 🐛 2. Important Fixes

* **MCP SDK compatibility**: Google packages with `$schema` input schemas are processed correctly via a raw compatibility fallback.
* **Engine fix in the ReAct loop**: improved error handling and deterministic tool resolution.
* **Browser dialogs**: new dialogs are blocked server-side — inline confirmation (2 stages) instead of `window.confirm`.
* **Test infrastructure**: DB and container names are parameterizable — tests run cleanly against the disposable test stack.

---

### ⚠️ 3. Known Residual Risks

* **Gmail hard delete**: Google does not allow hard `messages.delete` via the API scopes — trash/restore is functional (deliberate decision).
* **Tenant list vector** and **local LLM subtask path under load**: documented residual gaps.

---

📖 **Documentation**: detailed changelog in `CHANGELOG.md`, user and developer docs under `docs/`.

Thank you for your trust in Louis Smart CRM! 💙

---

## 🚀 Release v2.0.0: Production-Ready — E-Invoices, AI Agent & Workflow Automation

We are pleased to present the **major 2.0.0 release** of **Louis Smart CRM**! The system is now production-ready: legally compliant e-invoices, a full-featured AI assistant, extensive automation and a complete security and compliance upgrade.

---

### ✨ 1. New Features & Highlights

#### 🧾 Legally Compliant E-Invoices (ZUGFeRD 2.2+ / Factur-X 1.0)
* **Automatic PDF/A-3b generation**: every invoice is created as a PDF with embedded, schema-compliant XML and validated against **EN 16931** (Mustangproject).
* **XRechnung B2G**: public-sector clients are supported via XRechnung export (single-line, multi-line, mixed tax rates).
* **GoBD-compliant calculation**: rounding and tax logic according to financial-law standards (incl. 0% VAT support).

#### 🤖 AI Assistant "Louis AI"
* **ReAct agent loop**: Louis understands free speech and handles CRM tasks in the chat — contacts, companies, offers, invoices, notes, knowledge base.
* **Multi-provider**: selectable LLM connection (OpenAI, DeepSeek, Anthropic, Gemini — or local models via Ollama), configurable in the admin panel.
* **RAG knowledge base**: company and contact vaults are indexed automatically (pgvector) and used for well-founded answers.
* **Council engine**: multiple AI models deliberate on complex decisions.

#### ⚡ Workflow Automation & DAG Editor
* **Visual DAG editor**: create complex flows with branches, wait steps and parallel nodes in the admin area.
* **Intelligent triggers**: manual, event-driven (invoice paid/overdue, contact/company changed) or time-driven (cron).
* **Governance rules**: approval requirements (draft/approval) for AI-generated changes — human-in-the-loop remains the default.
* **Human gate instances**: workflows can wait for manual approval at defined points.

#### 🔌 MCP Server & AI Ecosystem Connection
* **42 catalog tools + 3 prompts**: complete MCP server (JSON-RPC 2.0 / SSE) — external AI clients (Claude Desktop, Cursor, WindSurf, your own agents) control the CRM directly.
* **Presets catalog**: integrate known servers (Google Workspace et al.) with a click.
* **Obsidian MCP**: vault access (read/write) via the Local REST API plugin.

#### 🔑 Security & Compliance
* **Bcrypt password hashing**: per-user salt (cost factor 10), automatic migration of existing accounts at login.
* **Session security**: auth secret is generated on first start and stored securely in the database.
* **Audit log**: all write actions (CREATE/UPDATE/DELETE) revision-proof, filterable and exportable.
* **GDPR tools**: data portability, transparency views, test data protection.

---

### 🛠️ 2. Optimizations & Bugfixes

#### 🌐 Internationalization
* **100 % DE/EN**: all surfaces, error messages and notifications bilingual — no more hard-coded UI text.

#### 📞 Communication
* **Telegram Bot Gateway**: full-featured conversational co-pilot with zero-trust access control and auditing.
* **Voice control**: Whisper-based speech-to-text (local, GDPR-compliant).

#### ⚙️ Stability
* **Council sessions**: creating and resuming AI deliberations via the MCP channel fixed.
* **Offer finalization**: error in document creation with pg date fields fixed (ISO-compliant output).
* **Workflow notes**: `create_note_draft` steps persist notes reliably in all workflow paths.
* **Docker fresh start**: complete stack (DB, app, Telegram, Whisper, Ollama) starts with one command — without external prerequisites.

---

### 📦 Installation

```bash
git clone https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM.git
cd Louis-Smart-CRM
cp .env.example .env   # in it, set POSTGRES_PASSWORD to your own secure password
docker compose up --build -d
```

→ App at `http://localhost:3000` (login `admin@louis-crm.de` / `admin` — change on first login!). AI provider & API key are configured in the admin panel — **no file editing needed**.

**Detailed documentation:** see [`docs/`](https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM/tree/main/docs) in the repository.

---

## 🚀 Release v1.0.1: MCP Integration, Telegram Bot Gateway & Intelligent Workflow Triggers

We are pleased to present the first official update of **Louis Smart CRM** today! Alongside important stability optimizations and bugfixes in the areas of workflows, session management and e-invoices, we have implemented powerful new core functions that make the CRM even more intelligent, more flexible and more mobile.

---

### 🛠️ 1. Optimizations & Bugfixes

#### 🌐 Internationalization (i18n)
* **100% translation status**: localization for the languages **German** and **English** has been fully finalized.
* **Terminology consistency**: internal designations and names in the UI have been standardized across the system.

#### 🧾 Invoices & Documents
* **0% VAT support**: a bug was fixed that previously triggered an error message when creating tax-exempt invoices (0% VAT). These can now be generated smoothly and in a GoBD-compliant way.
* **Extended invoice layout**: the invoice layout was extended by the dynamic field **"Customer name"**.
* **UI polishing**: minor visual defects in the invoice module have been removed.

#### 🔑 Login & Session Management
* **Secure logout**: an edge case was fixed in which the logout process in rare cases led to database conflicts with the `USER ID`. Sessions are now terminated cleanly.

---

### ✨ 2. New Features & Highlights

#### 🔌 1. Model Context Protocol (MCP) Integration
With the implementation of the modern **Model Context Protocol (MCP)**, Louis Smart CRM opens up to external AI ecosystems.
* **Asynchronous SSE architecture**: a tailor-made MCP server is integrated directly into the Express backend and communicates in a resource-saving way via Server-Sent Events (SSE).
* **Standardized JSON-RPC 2.0**: commands, initializations and tool calls (`tools/list`, `tools/call`) run via a standardized protocol.
* **Compatibility with external clients**: enables editors and clients such as *Claude Desktop*, *Cursor* or *Windsurf* to access CRM tools directly via natural language.
* **Security concept (human-in-the-loop)**: entities generated via MCP (contacts, companies, documents) always remain in status `draft` and require manual approval in the CRM admin area.

#### ✈️ 2. Local Telegram Bot Connection (Conversational Co-Pilot)
Control your CRM from the road directly via smartphone from now on – with no mobile web interface at all!
* **Real conversation instead of commands**: thanks to the integrated **ReAct agent loop (Reasoning + Acting)**, Louis understands free German text instructions. You can search data, request revenue analyses or create invoice drafts.
* **Zero-trust access control**: only numeric Telegram IDs explicitly enabled in the administration panel get access, while unauthorized requests are blocked immediately.
* **Local transport & GDPR compliance**: transmission runs fully encrypted between your local host/Docker container and the official Telegram API, without external proxy servers of the developers.
* **Transparent auditing**: every access and every action via Telegram is logged by name and in a revision-proof way in the CRM audit log.

#### ⚡ 3. Extended Automated Workflows & Intelligent Triggers
The workflow engine (`src/server/ai/workflowEngine.ts`) has been massively upgraded to process repetitive business processes fully automatically in the background.
* **Three workflow types**: support for manual (`MANUAL`), event-driven (`CRM_EVENT`) and time-driven (`TIMER` / cron system) triggers.
* **Four new, intelligent system triggers**:
  * 🟢 `invoice.paid`: fires immediately when the payment receipt is registered and the invoice is booked as "paid" (e.g. for automatic mail sending).
  * 🔴 `invoice.overdue`: a background scheduler continuously checks due dates and automatically triggers the dunning draft when `due_date` is exceeded.
  * 👥 `contact.updated` & 🏢 `company.updated`: reacts in real time to master data changes to safeguard consistency checks and audit logs.
* **Idempotency Guard**: a two-stage protection system (in-memory sliding window for 15 seconds + database audit before start) reliably prevents race conditions and multiple executions (e.g. duplicate dunning mails).
* **Resilient error handling**: if a single step fails (e.g. due to an SMTP timeout), the instance moves in a controlled way to state `FAILED` and documents the exact cause in the `execution_log`.

---

---

<img width="2064" height="1110" alt="louis_smart_crm_release" src="https://github.com/user-attachments/assets/8033d26b-97c3-4587-868e-033392c28694" />

We are pleased to publish the very first stable version of **Louis Smart CRM**! This release delivers an intelligent, type-safe and fully legally compliant CRM system for modern B2B and B2G business. Louis SMART CRM was developed specifically for solo self-employed people, founders, small businesses and mini teams. 

Secure and legally compliant invoices according to the European standard **EN 16931**, the **ZUGFeRD standard (2.2+) / Factur-X 1.0** and the German **XRechnung 3.0** (including Leitweg-ID validation for authorities).

### 🌟 The Highlights of This Release

#### 1. 📊 Real-Time Controlling Dashboard (Bento Grid)
* **Revenue clock & due date radar:** interactive financial charts (Recharts/D3) for instantly visualizing booked revenue and for classifying invoices by due date (payment terms vs. dunning levels).
* **System status monitor:** direct live feedback on the technical state of the infrastructure (database mode, SMTP interface and audit logs).

#### 2. 🤖 Louis AI Copilot (Human-in-the-Loop)
* **Autonomous ReAct agent loop:** control of the entire CRM via natural language, based on Google's Gemini models.
* **Security guardrail:** the AI acts purely draft-based. All proposed changes are listed in the `proposedChanges` panel and are only booked or sent after explicit human approval.
* **QA critic layer:** automatic, programmatic plausibility check to avoid calculation errors and hallucinations before data export.

#### 3. 🧾 Legally Secure E-Invoice Engine
* **Full compliance:** complete fulfillment of all legal requirements of the European standard **EN 16931**, the **ZUGFeRD standard (2.2+) / Factur-X 1.0** and the German **XRechnung 3.0** (including Leitweg-ID validation for authorities).
* **Hybrid merging:** combination of the visual PDF layout (`pdf-lib`) with the machine-readable XML data stream into a tamper-proof PDF/A-3b hybrid file via Mustangproject CLI.
* **Tax-office-compliant rounding:** implementation of a GoBD-compliant `roundFiscal` logic at line-item level to avoid floating-point differences.

#### 4. 💾 Dual Storage Concept (Maximum Resilience)
* **Production operation:** high-performance access to a PostgreSQL database with the `pgvector` extension enabled for semantic AI similarity searches.
* **Offline fallback:** automatic and silent fallback to a local in-memory file system (`.local_fallback_db.json`) when there is no DB connection.

#### 🔒 5. Security, Transparency & GDPR
* **Immutable audit log:** gap-free, revision-proof append-only recording of all sensitive user actions and autonomous AI steps.
* **GDPR data portability:** automated 1-click export of all personal data as a structured JSON/ZIP archive (Art. 20 GDPR).
* **Intelligent deletion concept:** physical deletion of contacts (Art. 17 GDPR) while strictly observing the statutory 10-year GoBD retention period for invoice data already written.

---

### 🛠️ Technical Requirements
* **Node.js:** version `18.x` or higher (recommended `v20.x LTS`).
* **Java Runtime Environment (JRE):** JRE 17 or higher (global `java` CLI path for the Mustangproject module).
* **Database:** a running PostgreSQL instance (v14+ with `pgvector`) or a direct start via the integrated local JSON fallback system.

### 📦 Installation Quickstart
```bash
# 1. Install dependencies

> 🇩🇪 **Deutsch:** [# 🚀 Release v2.2.2: Abgesicherter Stand](../Releases.md)
npm install

# 2. Start the development environment (uses port 3000 by default)
npm run dev

# 3. Docker Compose (preconfigured incl. PostgreSQL + pgvector)
docker-compose up --build -d

## 🚀 Release v1.0.0: The First Stable Version

We are pleased to publish the very first stable version of **Louis Smart CRM**! This release delivers an intelligent, type-safe and fully legally compliant CRM system for modern B2B and B2G business. Louis SMART CRM was developed specifically for solo self-employed people, founders, small businesses and mini teams.

Secure and legally compliant invoices according to the European standard **EN 16931**, the **ZUGFeRD standard (2.2+) / Factur-X 1.0** and the German **XRechnung 3.0** (including Leitweg-ID validation for authorities).
