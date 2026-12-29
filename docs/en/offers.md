# 📄 Offer Management (Offers)

> 🇩🇪 **Deutsch:** [📄 Angebotsverwaltung (Offers)](../Readme%20Angebote.md)

> With the offers module you create **offers for your customers** — professional as PDF, with AI support and a seamless transition to the invoice. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What is an offer in the system?

An offer is an **official, formatted document** in which you present your services and prices to a customer — with a validity date, payment terms and your company identity (logo, bank details).

## What can you do?

* **Create offers** — with line items (e.g. "10 hours of consulting at 150 €"), quantity, prices. The system calculates net, VAT and gross automatically.
* **Generate PDF** — one click produces a professional offer as a PDF file ready to send.
* **Use templates** — standard offer templates can be imported and customised so that all offers look consistent.
* **Turn into an invoice** — finalised offers can be converted directly into an invoice (no double data entry).

## How Louis works for you

* *"Create an offer for Acme AG for 10 hours of consulting at 150 €, valid until the end of the month."* → Louis creates the **draft**, you review and approve.
* *"Extend the validity of offer ANG-2026-0012 by two weeks."* → update as a draft.
* *"Finalise the offer for Müller GmbH and generate the PDF."* → with your approval.

## Automation

The system can automatically remind you of **expiring offers**: with the "Follow up on offer" workflow, for example, a reminder draft is created when an offer is about to expire — you only have to approve it.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Functions at a glance

| Function | tRPC procedure (`offersRouter`) |
|---|---|
| List offers / detail | `getOffers` / `getOfferById` |
| Create / change / delete offer | `createOffer` / `updateOffer` / `deleteOffer` |
| Generate PDF | `generateOfferPdf` |
| Offer templates | `getTemplates`, `createTemplate`, `updateTemplate`, `deleteTemplate`, `importOfferTemplates` |
| AI integration | tool `create_offer_draft`, `update_offer_draft`, `finalize_and_send_offer` |

### Core fields
* **Identification**: `offer_number` (number range with its own prefix, e.g. `ANG-2026-…`, incremented automatically), `title`, `description`
* **Validity**: `valid_until` (validity date), `payment_term`
* **Line items**: `line_items_json` (like invoices) with automatic net/gross calculation
* **Status**: draft → finalised; optionally sent (`offer.sent`)
* **Conversion**: finalised offers can be converted into invoices

## 2. Offer PDF & templates

* `generateOfferPdf` generates a professional offer PDF (pdf-lib) with the logo and company data of your own company.
* **Template import**: standard offer templates can be imported (`importOfferTemplates`) and customised.
* **Text & item templates** are also used in the offer context (see [templates](templates.md)).

## 3. AI support

* **Creation**: "Create an offer for Acme AG for 10 hours of consulting at 150 €" → `create_offer_draft` (approval draft, no direct write).
* **Update**: `update_offer_draft` (partial update, e.g. `valid_until`, `payment_term`, title).
* **Finalisation & sending**: `finalize_and_send_offer` finalises the offer and generates the PDF — as an approval action.
* **Analysis**: `crm_data_analyst` can aggregate offer data (e.g. "Which offers expire this week?").

## 4. Workflow integration

* **Events**: `offer.created`, `offer.finalized`, `offer.sent`, `offer.status_updated` → workflow triggers (e.g. "Follow up on offer" template: automatic reminder when an offer is about to expire).
* **Template library**: the 1-click starters include `Follow up on offer` as a standard workflow.
