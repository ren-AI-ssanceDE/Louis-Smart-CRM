# 🔒 Security, Transparency & GDPR Compliance

> 🇩🇪 **Deutsch:** [🔒 Sicherheit, Transparenz & DSGVO-Compliance](../Readme%20Sicherheit%2C%20Transparenz%20%26%20DSGVO-Compliance.md)

> Louis Smart CRM is built so that your **data is processed securely, traceably and in compliance with the law** — including GDPR and GoBD. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## Your data — secure and in your hands

* **Local or in your cloud:** the system runs on your side (your own machine/server) — your customer data and invoices do not leave your premises unless you configure it differently.
* **Access only with sign-in:** every user has their own account; only authorised people see the data.
* **Credentials stay secret:** passwords and AI keys are never shown in the browser or output in reports.
* **Tenant separation:** if several companies use the same system, each one only sees its own data.

## Transparency: the security log (audit log)

The system keeps a **complete, immutable record** of all important events:

* Who created, changed or deleted a customer, and when?
* Who created, approved or exported an invoice?
* What did the AI assistant suggest — and who approved it?
* When was an email sent?

**Nobody can modify or delete the record afterwards** — not even the administrator. That way it is always provable what happened in the system (audit security, GoBD).

## Your rights under GDPR — implemented in the system

| Your right | How the system fulfils it |
|---|---|
| **Data portability (Art. 20)** | One-click export of all data of a person/company as ZIP/JSON — machine-readable |
| **Erasure (Art. 17)** | Contacts/companies can be deleted — with a statutory exception: invoices must be retained for 10 years (GoBD) and are therefore only anonymised in a privacy-compliant way, never deleted without a trace |
| **Information** | The audit log and the export provide you with all information |

## AI security: Louis cannot act on its own

* **Every change needs your approval** (approval cards, draft flow) — Louis cannot save, post or send anything without you.
* **Asking instead of guessing:** if Louis is unsure, it asks.
* **Quality control:** before every adoption a built-in checking instance (QA critic) verifies math, mandatory fields and bank data consistency.
* **AI governance:** write actions are technically marked as "writing" and are intercepted.

## Data protection during tests

The development and test teams work exclusively with **test data** (e.g. "Test Testkunde") — real contacts and companies are never used for tests.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Immutable Audit Log (system transparency)

Every sensitive user action, every API call and every autonomous step of Louis AI is recorded in `sys_audit_log`:

* Creation, editing or deletion of companies, contacts, offers
* Generation, verification or export of e-invoices
* AI tool calls (incl. confidence value, initiator: agent vs. human)
* SMTP connection tests and mail sending metadata
* Telegram accesses, MCP calls, workflow executions

The log is visualised in the admin area (`src/components/admin/AuditLogTable.tsx`). It is **append-only** — even administrators cannot modify or delete entries during regular operation (audit security).

## 2. GDPR Data Portability (Art. 20)

* **One-click export**: the GDPR tab (`src/components/admin/DataPortabilityTab.tsx`) creates a machine-readable **ZIP archive** (jszip) or a structured JSON file.
* **Scope**: personal master data, histories, linked emails, invoice histories, metadata.
* **Benefit**: fulfilment of the right to data portability fully automatically in seconds.

## 3. Deletion Concept & "Right to Be Forgotten" (Art. 17)

1. **CRM contacts/companies**: fully deletable, provided there are no outstanding invoice obligations; when a company is deleted, contacts are retained (`associated_company_id` → `null`).
2. **Invoices & accounting data**: **not** deletable under GoBD (10-year retention obligation).
3. **Cascading behaviour**: when a contact is deleted, the historical invoice keeps its integrity — address data remains archived in the XML/PDF metadata stream, while the CRM activity area is anonymised.
4. **GDPR export before deletion**: export (Art. 20) is possible at any time before deletion.

## 4. Protection of Secrets & Third-Party Keys

* **No client access**: the browser never loads passwords or API keys — all external calls (Gemini, SMTP, MCP, STT) run server-side via tRPC/REST.
* **`.env` file**: environment variables stay in the Docker container/runtime environment; Git is excluded (`.gitignore`).
* **Masking**: SMTP passwords etc. are masked in error messages/logs (`***`).
* **MCP API keys**: the MCP server endpoint is secured by `mcpAuthMiddleware` (API key); OAuth tokens for external MCP servers are stored encrypted in `sys_mcp_*`.

## 5. Zero Trust & Tenant Isolation

* **Multi-tenancy**: all data is strictly isolated via `tenant_id` (tenant filter on every query).
* **Telegram gateway**: zero-trust allowlist (only enabled chat IDs).
* **Vault governance** (`vaultStore.ts` / obsidian-mcp@2): reading blocks `Privat/`; writing blocks `Privat/` and `RO/`, allows only `_louis/`, mandatory `.md`, path traversal protection (`..`, absolute paths, NUL).

## 6. AI Governance (Human-in-the-Loop)

* **Draft flow**: all writing AI actions produce approval drafts (`proposedChanges`) — no direct DB write.
* **WRITE_ACTION_MAP**: write tools (CREATE/UPDATE/DELETE) are registered with governance.
* **`ask_user_question`**: questions to the user are persisted and block execution until answered.
* **QA critic**: before every adoption the deterministic critic checks math, mandatory fields and IBAN consistency; a compliance LLM pass evaluates tone, completeness and GDPR conformity.
* **Privacy rule for tests**: QA scenarios run exclusively with test data (Musterfirma GmbH, "Test Testkunde") — never with real contacts/companies.

## 7. Compliance Standards

| Standard | Implementation |
|---|---|
| **GDPR** | Art. 17 (erasure), Art. 20 (portability), Art. 5/32 (security by design) |
| **GoBD** | append-only audit log, 10-year retention, audit-proof documents |
| **EN 16931** | ZUGFeRD 2.2+ / Factur-X 1.0, XRechnung 3.0 (B2G) |
| **PDF/A-3b** | ISO 19005-3, veraPDF-verified, certified core components (read-only) |
