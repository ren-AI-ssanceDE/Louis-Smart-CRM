# 🏢 Company Management & Tenant Structure

> 🇩🇪 **Deutsch:** [🏢 Firmenverwaltung & Mandantenstruktur](../Readme%20Unternehmen.md)

> In Louis Smart CRM you manage **companies** — both your customers and your own company. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## What is a "company" in the system?

A company is a **company profile** with all the master data you need for running business:

* **Official company name** (as per the commercial register)
* **Address** (street, postal code, city, country)
* **Tax data** — VAT ID (USt-IdNr) and tax number
* **Bank details** (IBAN, BIC) for transfers
* **Business terms** — payment term (e.g. "14 days"), VAT rate, price list
* **For public authorities:** the **Leitweg-ID** for e-invoices (B2G)
* **Labels/Tags** — e.g. "A-customer", "Premium", "B2B" — for filters and campaigns

## Two kinds of companies — important to understand

### 1. Your own company ("My Company")
This is **your** business — the sender on invoices and offers. Here you maintain:
* Company name, logo, address, bank details
* **Invoice number logic:** prefix (e.g. `INV-`), whether the year is included (e.g. `INV-2026-0001`) — the system assigns the next number automatically

> 👉 **Set up once:** Admin → "My Company" — after that your data appears automatically on every document.

### 2. Customer companies
These are your business partners. Per company you can store **contact persons (contacts)** — one of them can be marked as the main contact (`responsible_person`). Louis then addresses letters to this person automatically.

## What can Louis do for you?

* **Analyses:** *"Which company generated the most revenue last quarter?"*
* **Create & change:** *"Create the company Ren-AI-ssance GmbH in Munich, IBAN DE12…"* or *"Change the phone number at Acme AG"* — always as a **draft** that you approve.
* **Campaigns:** labels are interpreted by Louis (e.g. "find all A-customers with payment default").

## Privacy Note

* Companies and contacts can be deleted as long as there are no invoice liabilities.
* Historical invoices are retained in an audit-proof manner as required by law.

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Company Characteristics & Legal Obligations

The `CompanySchema` (`src/lib/schemas.ts`) covers master data maintenance according to HGB/GoBD:

* **Identifiers**: `full_legal_name` (official company name per commercial register, mandatory), `short_code` (internal short key, e.g. for invoice number prefixes)
* **Tax data**: `tax_vat_id` (VAT ID, e.g. `DE123456789` — essential for B2B & intra-Community supplies), `tax_number` (tax office number)
* **Address**: `street`, `house_number`, `postal_code`, `city`, `country_code` (ISO-2)
* **Financial data**: `iban`, `bic_swift`, `bank_name` (SEPA/transfer)
* **Authority interface**: `leitweg_id` (B2G e-invoices)
* **Business terms**: `payment_term` (payment term), `vat_rate` (standard tax rate, default 19 %), `currency_code`, `price_list`
* **Organization**: `responsible_person` (main contact), `labels` (tags such as `Premium`, `A-Kunde`, `B2B`)

## 2. "My Company" vs. Customer Companies

### A. Own company (tenant / invoicing party)
Represented via `MyCompanySchema` + table `core_registry_my_company_table`:
* `invoice_number_prefix` (e.g. `INV-`) and `offer_number_prefix`
* `invoice_number_next_seq` / `offer_number_next_seq` (automatic continuation on finalization)
* `invoice_number_year_fixed` (e.g. `INV-2026-0001`)
* `logo_url` (inserted dynamically into the PDF), bank details, sender data
* Configurable in the admin panel (`MyCompanyForm`)

### B. Customer companies (buyers / debtors)
Properties such as `payment_term`, `vat_rate`, `price_list` — inherited by linked contacts if not set there.

## 3. N:1 Relation to CRM Contacts

* **Associated contacts**: the company profile (`src/pages/Companies.tsx`) lists all contacts with a matching `associated_company_id`.
* **Main contact**: if `responsible_person` is set, Louis AI addresses letters to this person automatically.
* **Documents**: companies can store their own vault files (custom documents).

## 4. AI Features for Company Accounts

* **Analytics**: "Which company generated the most revenue last quarter?" → `crm_data_analyst` joins company and invoice data.
* **Creation/update**: `create_company_draft` / `update_company_draft` — always as an **approval draft** (human-in-the-loop, uniform draft flow).
* **Labels**: Louis AI interprets tags for mailing lists or discount campaigns; workflows maintain labels automatically (`AddLabel`).

## 5. Workflow Integration

* **Events**: `company.created`, `company.updated`, `company.deleted` → workflow triggers (e.g. consistency check, onboarding).
* **Reports**: agent jobs (e.g. `report_contacts_quality.cjs`) deliver weekly data quality metrics (no names, GDPR-compliant).
