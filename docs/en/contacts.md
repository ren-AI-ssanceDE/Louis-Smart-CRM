# 👥 CRM Contact Management

> 🇩🇪 **Deutsch:** [👥 CRM-Kontaktmanagement](../Readme%20Kontakte.md)

> In Louis Smart CRM you manage all the **people** you deal with in business — contacts, customer contacts, suppliers. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What is a "contact"?

A contact is a **person** you store in your CRM — e.g. "Julia Sommer, Head of Purchasing at Acme AG". Contacts usually belong to a **company** (see [companies](companies.md)), but they can also stand alone.

## What can you do with contacts?

* **Create & maintain:** name, email, phone, address, language — all in one place.
* **Assign to a company:** a contact belongs to exactly one company. This way it automatically inherits the company's terms (e.g. payment term) — you do not have to enter anything twice.
* **Manage data protection consents:** for each channel (email, SMS, phone, messenger, social media) you can store separately whether the contact has agreed to being contacted (GDPR requirement!).
* **Bulk import:** you can import many contacts from a **CSV file** (e.g. from Excel). The system detects duplicates (same email) and cleans up formats automatically.
* **AI-supported management:** you can simply write to Louis: *"Create a new contact Julia Sommer, email julia@sommer.de"* — Louis creates a **draft** that you approve.

## What happens on deletion?

* If you delete a **company**, its contacts are kept (only the assignment is removed) — so you do not lose important data.
* You can delete contacts completely as long as no invoice liabilities exist. Historical invoices are retained in an audit-proof way (legal requirement).

## Everyday tip

Use the **notes feature**: you can add notes to every contact (also via Louis: *"Note that Julia Sommer is on holiday in August"*). Notes can be searched and edited later.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Data structure & Zod validation

Every contact is based on `ContactSchema` (`src/lib/schemas.ts`) — the single source of truth for AI-generated and manual records.

### Key fields
* **Identification**: `id_uuid` (UUID, PK), `first_name` & `last_name` (last name required), `full_legal_name`
* **Affiliation**: `associated_company_id` (UUID, foreign key to company)
* **Communication**: `email_address` (RFC-5322 validated), `email_2`, `phone_number`, `mobile_number`, `fax_number`, `website` (URL validated)
* **Address**: `street`, `house_number`, `postal_code`, `city`, `country_code` (ISO-2), `language`
* **Data protection & consents (opt-ins)**: `opt_in_marketing`, `opt_in_social_media`, `opt_in_direct_message`, `opt_in_sms`, `opt_in_phone` — `false` by default, settable via AI tool
* **Business terms (inherited)**: `payment_term`, `price_list`, `vat_rate` (empty → inherited from the parent company)
* **AI metadata**: `created_by_identity` (`human | ai_assistant | system`), `ai_confidence_score`, `is_verified_by_human`

## 2. Company link (N:1)

* When a contact is opened, the company profile is loaded inline (`src/pages/Contacts.tsx`).
* **Inherited attributes**: if invoicing data is missing (payment term, price list), the invoicing run uses the parent company's terms.
* **Deletion handling**: if a company is deleted, the contact is kept; `associated_company_id` is set to `null` (no hard cascade → data protection).

## 3. Bulk import & CSV integrity

1. **Required fields**: rows without a name or with an invalid format are isolated in the error log.
2. **Duplicate detection**: identical `email_address` → optionally skip or update (upsert).
3. **Format cleanup**: postal codes, phone numbers, country codes (ISO-2, e.g. `DE`) are normalised.

## 4. Autonomous maintenance by Louis AI

* **Creation**: "Create a new contact …" → tool `create_contact_draft` (incl. optional opt-in fields). The result is an **approval draft** (`proposedChanges`) — the DB insert only happens after human confirmation.
* **Update**: "Change the phone number of …" → `update_contact_draft` (partial update, also as an approval).
* **Notes**: `create_note_draft`, `list_notes`, `update_note`, `delete_note` for contacts and companies.
* **Search & analysis tools**: `list_contacts` (fuzzy search), `crm_data_analyst` (aggregations, e.g. contacts without a company, data quality).
* **Verification**: after approval `is_verified_by_human: true` is set; AI-created records carry `created_by_identity: 'ai_assistant'`.

## 5. Workflow integration

* **Events**: `contact.created`, `contact.updated`, `contact.deleted` → triggers for workflows (e.g. onboarding letters, data quality checks).
* **Labels**: contacts can be tagged (`labels`); workflow actions (`AddLabel`) maintain them automatically.
* **Data protection rule**: QA tests run exclusively with test data (e.g. "Test Testkunde" / Musterfirma GmbH), never with real contacts.
