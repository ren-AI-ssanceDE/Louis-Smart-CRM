# ✉️ Mailing & SMTP Integration

> 🇩🇪 **Deutsch:** [✉️ Mailing- & SMTP-Integration](../Readme%20Mailing.md)

> With Louis Smart CRM you send **invoices, payment reminders and customer letters** directly from the application — securely, traceably and always with your approval. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain English)

## What can you do?

* **Send emails from the CRM** — invoices, dunning letters, offer cover notes, personal letters — with your own email server (e.g. `mail.yourcompany.de`, Gmail, etc.).
* **Attachments included automatically** — when sending an invoice, the finished PDF invoice is attached automatically.
* **Use templates** — standard texts (e.g. payment reminder) are automatically filled with customer data (`{first_name}`, `{invoice_number}`, `{total_amount}` …).
* **AI text drafts** — Louis writes the text for you (friendly, professional, dunning …), you adjust it and send.

## The most important security principle: approval by you

> **Louis can never send emails to customers on his own.**

The flow is always the same:
1. You (or an automated workflow) request an email.
2. The system creates a **draft** — nothing is sent.
3. In the **email approval center** (and in the chat) you see the draft: subject, text, attachments.
4. You click **Approve** — only then does the email go out.

This way neither the AI nor any automation can accidentally send wrong or unsuitable emails.

## Setup (one-time, ~5 minutes)

1. Open **Admin → Email Settings**.
2. Enter your server data: address (host), port (usually 465 or 587), username, password, sender address.
3. Click **"Test Connection"** — the system checks whether everything fits.
4. Save. Done.

## What happens to sent emails?

* Every send is documented in the **security log (audit log)**.
* Sent emails are stored as an **interaction history** — Louis can access them later ("What did we last write to company X?").

---

# 🔧 Part 2 — For Developers (technical details)

## 1. SMTP configuration (DB-backed)

The settings are stored in `sys_integrations_smtp_nodes` (validated by `SmtpSettingsSchema` in `src/lib/schemas.ts`) and configured in the admin area:

| Field | Meaning |
|---|---|
| `smtp_host_name` | SMTP server (e.g. `smtp.gmail.com`) |
| `smtp_port_number` | Port (465 SSL/TLS or 587 STARTTLS) |
| `is_secure_connection` | Force native TLS connection |
| `smtp_user_name` | Login username |
| `smtp_password_secret` | Password (secret — never exposed to the client, masked in logs) |
| `sender_email_address` | Actual sender address |
| `sender_display_name` | Optional sender name |

* **Test**: the `testSmtp` procedure checks the connection before saving.
* **Error handling**: SMTP errors (wrong password, timeout) are caught and surfaced as a clear message — no crash.

## 2. Security guardrail: human-in-the-loop

> ### Louis AI NEVER sends emails to real customers on its own authority.
> This is a fixed system barrier against automated spam and AI hallucinations.

### Flow
1. Instruction to Louis AI (e.g. "Write a friendly payment reminder to company X").
2. `send_smtp_email` creates an **email draft** (status `PENDING`) — no sending.
3. The draft appears in the **email approval center** (`EmailDraftsApprovalPanel`) and in the `proposedChanges` panel.
4. The user checks subject, content and attachments (e.g. the PDF invoice) and clicks **Approve**.
5. Only now does SMTP sending take place via `nodemailer` (TLS). Status: `APPROVED` → `SENT`.

## 3. Technical sending process

```typescript
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: smtp.smtp_host_name,
  port: smtp.smtp_port_number,
  secure: smtp.is_secure_connection,
  auth: { user: smtp.smtp_user_name, pass: smtp.smtp_password_secret }
});
```

## 4. Attachments & invoice reference

* When sending an invoice, the system loads the generated **PDF/A-3b file** and attaches it with the correct MIME type (`application/pdf`).
* Additional attachments: Base64 files via `customAttachments`.
* **RAG integration**: sent emails are indexed as an interaction history via `ingestEmailToRag` and are available to later AI questions.

## 5. Mail drafts API & workflow integration

* **Router** (`mailDrafts.ts`): `getPending`, `updateDraft`, `approve`, `reject` — status lifecycle `PENDING → APPROVED/REJECTED → SENT/FAILED`.
* **Workflows**: `SendEmail` node with `direct_send_email: true` (immediate sending with archiving) or `false` (draft → `WAITING_FOR_DRAFT_APPROVAL` → workflow pauses until approval).
* **Templates**: email texts come from the template library (`sys_comms_email_templates`, signatures, invoice text and item templates) — with placeholder replacement `{first_name}`, `{invoice_number}`, `{total_amount}` etc.

## 6. AI text generation

The `AiTextGeneratorDialog` creates personalised texts (friendly / professional / dunning / creative) with context injection (recipient, amount, invoice number, due date). See [Readme Text Generation](text-generation.md).
