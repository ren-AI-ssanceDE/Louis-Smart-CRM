# 📋 Template Management

> 🇩🇪 **Deutsch:** [📋 Vorlagen- & Template-Management](../Readme%20Vorlagen.md)

> Templates are **reusable text blocks** — create once, use everywhere, automatically filled with customer data. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain English)

## What are templates?

Templates are ready-made text blocks for recurring letters — e.g.:

* **Email templates:** Payment reminder, invoice cover note, onboarding greeting, dunning level texts
* **Signatures:** Your email signature (name, company, contact)
* **Invoice text templates:** Footers, payment terms on invoices
* **Item/line templates:** Frequently sold items ("Software consulting, 10 hrs") — one click, done
* **Workflow templates:** Ready-made automations to get started (payment reminder, follow up on offer, onboarding, overdue report)

## How do placeholders work? (The heart of it)

In templates you write placeholders in curly braces that the system **automatically replaces with real data**:

| Placeholder | Becomes |
|---|---|
| `{first_name}` | Max |
| `{company_name}` | Bosch GmbH |
| `{invoice_number}` | RE-2026-0034 |
| `{due_date}` | 16 June 2026 |
| `{total_amount}` | 1,190.00 € |

**Example:** You write a template "Dear {first_name} {last_name}, your invoice {invoice_number} for {total_amount} is due on {due_date}…" — and every customer automatically receives their individual text.

## How to use templates

1. Open **Admin → Templates**.
2. Create a new template (choose a category, write the text with placeholders) — or rephrase an existing one with Louis' help.
3. When writing an email or creating a workflow, select the template — done.

## Benefits

* **Consistency:** Every letter looks the same and contains the required legal clauses.
* **Less typing:** No more copying/pasting.
* **AI respect for your templates:** If you ask Louis to write a dunning letter, he uses your template first and only improves the wording — your bank details and clauses remain intact.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Template types & management

In the admin area under **"Templates"** (`src/components/admin/TemplatesTab.tsx`) four template categories are managed:

| Category | Table / router | Purpose |
|---|---|---|
| **Email templates** | `sys_comms_email_templates` (settingsRouter) | Letters, dunning level texts, cover notes, onboarding |
| **Signatures** | settingsRouter (`getSignatures`/`createSignature`/…) | Email signatures for senders |
| **Invoice text templates** | `sys_comms_invoice_text_templates` | Text blocks on invoices (e.g. footers, payment terms) |
| **Item/line templates** | `sys_comms_invoice_item_templates` | Reusable line items for offers/invoices |
| **Workflow templates** | workflow library | 1-click starters: payment reminder, follow up on offer, onboarding, overdue report |

In addition, offers support their own PDF/text templates (`offersRouter`: `getTemplates`, `createTemplate`, `updateTemplate`, `deleteTemplate`, `importOfferTemplates`).

## 2. Placeholder replacement

When a template is used, the system replaces placeholders `{...}` with real attributes of the loaded record:

| Placeholder | Database field | Example |
|---|---|---|
| `{first_name}` / `{last_name}` | `contact.first_name/last_name` | Max / Mustermann |
| `{company_name}` | `company.full_legal_name` | Bosch GmbH |
| `{invoice_number}` | `invoice.invoice_number` | RE-2026-0034 |
| `{due_date}` | `invoice.due_date` | 16 June 2026 |
| `{total_amount}` | `invoice.total_gross_amount` | 1,190.00 € |
| `{my_company_name}` / `{my_contact_person}` | MyCompany | own company |

### Implementation (regex interpolation)
```typescript
export function renderTemplate(templateText: string, context: Record<string, any>): string {
  return templateText.replace(/{([^{}]+)}/g, (match, key) => {
    return context[key.trim()] !== undefined ? String(context[key.trim()]) : match;
  });
}
```

> **Note:** In workflow DAG nodes the double-brace syntax `{{customer.name}}` is used for variable interpolation from the workflow context (`IWorkflowNode.instructions_template`).

## 3. Template categories (functional)

* `invoice_delivery` — text block for the initial sending of invoices
* `invoice_remind_1` — friendly payment reminder
* `invoice_remind_2` — formal dunning letter incl. late payment interest note
* `customer_onboarding` — welcome letter for new customers

## 4. Integration in Louis AI & mailing

1. When the user asks Louis AI for a dunning letter, the agent searches for the matching template via `get_templates` / `get_template_details`.
2. `apply_template` fills the placeholders with context (invoice number, amount, due date, own company).
3. Only then does the AI writing assistant start — company-internal guidelines (legal clauses, bank details) remain intact, the AI only optimises the wording.

## 5. AI tools for templates

In the SYSTEM_TOOL_CATALOG (domain `TEMPLATES`):
* `get_templates` — search for templates (category/text)
* `get_template_details` — details of a template
* `apply_template` — application with placeholder context
