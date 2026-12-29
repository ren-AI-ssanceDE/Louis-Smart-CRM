# 🧾 E-Invoice Engine (ZUGFeRD & Factur-X)

> 🇩🇪 **Deutsch:** [🧾 E-Rechnungs-Engine (ZUGFeRD & Factur-X)](../Readme%20E-Rechnung.md)

> The invoicing engine of Louis Smart CRM creates **legally compliant electronic invoices** — for companies and public authorities. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain English)

## What is an "e-invoice" and why does it matter?

Since **01.01.2025** companies in Germany are obliged to receive invoices from other companies (B2B) electronically — and from 2027/2028 to send them electronically as well. An e-invoice is not a simple PDF, but a file with **machine-readable data** (like a structured Excel file for invoice contents) so that it can be processed automatically.

**Louis Smart CRM does this for you automatically** — you enter your invoice as usual, and the system generates the right format:

* **ZUGFeRD / Factur-X** — the standard format for invoices to companies: a PDF file that people can read AND that contains the embedded machine-readable data (a "hybrid").
* **XRechnung** — the format for invoices to **public authorities** (B2G), e.g. federal, state and municipal authorities.

## What happens automatically?

1. You create the invoice in the system (or let Louis make a draft).
2. The system checks whether all **mandatory details** are present (tax number, bank details, complete addresses, and for public authorities the Leitweg-ID).
3. It calculates all amounts **tax-correctly** (incl. mixed VAT rates such as 19 % and 7 %) and rounds according to tax office rules.
4. It generates the finished hybrid PDF — **verifiable, audit-proof, legally sound**.

## What do you need to do?

**Nothing special.** Just make sure your company data (name, tax number, IBAN, logo) is fully maintained in the admin area under **"My Company"**. For invoices to public authorities, also enter the recipient's **Leitweg-ID** — the system validates it automatically.

## Good to know

* **Invoices are immutable:** Once an invoice is finalised, it can no longer be deleted or overwritten (statutory retention period: 10 years). This is intentional and legally required.
* **The invoice engine is certified** and must not be modified by anyone — not even by the AI assistant. This guarantees that your invoices are always legally compliant.
* **Approval by you:** Invoice drafts from Louis are only finalised and sent after your confirmation.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Critical security rule (read-only protection)

> ### 🛑 THIS CODE MUST NOT BE MODIFIED
> The XML generation, the PDF/A conversion and the Mustangproject fusion are certified according to **EN 16931** and **PDF/A-3b** (verified with veraPDF). Any modification destroys legal validity and leads to the **loss of the conformity seal** under GoBD.

Strictly read-only for manual and autonomous changes (CI-guard-protected):
- **`src/lib/zugferd.ts`** — CII XML serialisation, GoBD-compliant rounding, Leitweg-ID validation
- **`src/server/pdfHelper.ts`** — PDF rendering (pdf-lib) + Mustangproject CLI coupling
- **`Dockerfile` / `docker-compose.yml`** — Java JRE 17 headless environment
- **`scripts/PDFA_def.ps`** — PostScript def template (sRGB colour space, ISO standard)

## 2. Technical workflow of invoice creation

```
┌────────────────────────────────┐
│      Invoice data (CRM)        │
└───────────────┬────────────────┘
                ├──────────────────────────────────────┐
                ▼ (zugferd.ts)                         ▼ (pdf-lib)
  ┌───────────────────────────┐          ┌───────────────────────────┐
  │ Generation of CII XML     │          │ Visual PDF (A4)           │
  │ (Comfort / XRechnung 3.0) │          │ (Layout & positioning)    │
  └─────────────┬─────────────┘          └─────────────┬─────────────┘
                └───────────────────┬──────────────────┘
                                    ▼
                    ┌───────────────────────────────┐
                    │     Mustangproject CLI        │
                    │   (Fuses PDF & XML)           │
                    └───────────────┬───────────────┘
                                    ▼
                    ┌───────────────────────────────┐
                    │  Valid PDF/A-3b hybrid file   │
                    │   (Ready for email sending)   │
                    └───────────────────────────────┘
```

### Process in detail
1. **XML creation** (`src/lib/zugferd.ts`): conversion of the invoice data into CII syntax — profile `comfort` (ZUGFeRD EN 16931) or `xrechnung-3.0` (B2G). Upfront **pre-flight validation** (VAT ID/tax number, complete addresses, bank details, Leitweg-ID).
2. **PDF creation** (`src/server/pdfHelper.ts`): dynamic drawing via pdf-lib (line breaks, table heights, page count, logo of your own company).
3. **Fusion** (Mustangproject CLI): embedding of the XML as a `factur-x.xml` attachment + XMP metadata/output intent → **PDF/A-3b (ISO 19005-3)**.
4. **Access**: `GET /api/invoices/:invoiceId/download-pdf` or `download-xml`.

## 3. Mathematical rounding & GoBD guidelines

`src/lib/math.ts` implements the tax office-compliant rounding function `roundFiscal`:

```typescript
export function roundFiscal(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}
```

* **Line net**: unit price × quantity, rounded commercially to 2 decimal places.
* **Mixed VAT rates**: net amounts per tax rate (19 %/7 %) accumulated separately, tax on the sums, then rounding.
* **Tax tolerance check**: Before export the QA critic checks `net + VAT = gross`; deviations > 1.5 cents automatically block saving.

## 4. XRechnung v3.0 (B2G interface)

* **Leitweg-ID (buyer reference)**: validation in `zugferd.ts` via regex:
  ```typescript
  const LEITWEG_ID_REGEX = /^\d{2,12}(-[A-Z0-9]{1,30})?(-\d{2})?$/i;
  ```
* **Seller contact** (EN 16931 BT-41/42/43): personalised contact with name, phone and email — otherwise a validated error before XML transmission.

## 5. E2E validation check

During the development process, e-invoice generation is checked with an automated E2E validation against the Mustang reference validation:
1. Invoicing with single line items (`01-zugferd-single-line`)
2. Multi-line invoice (`02-zugferd-multi-line`)
3. Mixed VAT rates (`03-zugferd-mixed-vat`)
4. XRechnung B2G with valid Leitweg-IDs (`04-xrechnung-b2g`)

The checks run automatically in the development process — every version is secured against the reference validation.

## 6. Integration into the draft flow & workflows

* Invoice drafts (including AI-generated ones) go through the **unified approval flow**: Louis AI creates `proposedChanges` → approval in the chat/approvals panel → DB write with complete fields.
* Workflow actions can prepare invoice emails (`SendEmail` with `direct_send_email: false` → `WAITING_FOR_DRAFT_APPROVAL`).
* Status events (`invoice.created`, `invoice.finalized`, `invoice.paid`, `invoice.overdue`) trigger workflows (e.g. automatic dunning run).
