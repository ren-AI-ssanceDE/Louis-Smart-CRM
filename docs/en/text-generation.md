# 📝 AI Text Generation & Dialog Control

> 🇩🇪 **Deutsch:** [📝 KI-Textgenerierung & Dialogsteuerung](../Readme%20Textgenerierung.md)

> Louis can **write letters, emails and reminders for you** — in the tone you want, with the right customer data, and you keep the final check. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## What is AI text generation?

A practical "writing assistant": you tell Louis **what to write about and in which tone** — Louis drafts the text. You can then edit it directly, refine it or adopt it.

## How it works

1. **Choose a topic** — e.g. "Payment reminder", "Thank-you letter", "Offer follow-up".
2. **Choose a tone** — with one click:
   * 🍃 **Friendly** — for partnership-style relationships, first reminders
   * 🏢 **Professional** — the factual standard for business correspondence
   * ⚠️ **Dunning** — polite but firm for overdue amounts
   * 💡 **Creative / Casual** — for marketing campaigns or informal arrangements
3. **Context comes along automatically** — Louis knows the customer, the open amount, the invoice number and the due date and builds them into the text. You do not have to type anything.
4. **Edit the draft** — you can change the text or have Louis refine it:
   * *"Make the text a little shorter."*
   * *"Add that we are on company vacation until 15.06."*
5. **Adopt** — with one click the text lands in the email form (or the template).

## Good to know

* **You always decide:** the generated text is a draft — nothing is sent automatically.
* **Templates first:** if you have a company template (with bank details, legal clauses), Louis uses it as the basis and only improves the wording. Your important building blocks are preserved.
* **Data protection:** the context (customer, amounts) is used only for creating the text and is not passed on elsewhere.

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. The Generation Interface (`AiTextGeneratorDialog`)

The dialog can be opened from various areas of the application (email sending, template management, offers):

* **Define topic**: selection of the letter (e.g. "Payment reminder", "Thank-you letter").
* **Tone (Tones)**:
  * 🍃 **Friendly** — partnership-style relationships, first reminders
  * 🏢 **Professional** — factual B2B standard tone
  * ⚠️ **Dunning** — polite but firm for overdue amounts
  * 💡 **Creative / Casual** — marketing campaigns, informal arrangements
* **Context injection**: the dialog extracts customer and invoice context in the background (name, open amount, invoice number, due date) and feeds it into the model.

## 2. Technical Generation Process (Backend)

Generation runs via the tRPC endpoint `generateCrmText` or `getTextGeneratorConfig` (`src/server/routers/louisAi.ts` / `settings.ts`).

### Prompt Structure (Example)
```typescript
const systemPrompt = `
Du bist Louis, der intelligente Schreibassistent für Louis Smart CRM.
Generiere einen überzeugenden CRM-Text basierend auf den Vorgaben des Benutzers.
Berücksichtige folgende Parameter:
- Tonalität: ${tone}
- Empfänger: ${recipientName}
- Zusatzkontext: ${context}

Regeln:
1. Schreibe direkt im finalen Wortlaut, ohne Vorbemerkungen wie "Hier ist Ihr Text...".
2. Verwende korrekte Grammatik und fehlerfreie Rechtschreibung (Deutsch).
3. Halte dich an bewährte geschäftliche Kommunikationsstandards.
`;
```

## 3. Dynamic Placeholder Replacement

Before rendering in the mail form, the system replaces variables automatically:

* `{first_name}` / `{last_name}` — contact person
* `{company_name}` — customer company
* `{invoice_number}` — document number
* `{due_date}` — due date
* `{total_amount}` — gross amount payable

More details: [Templates](templates.md).

## 4. Quality Assurance & Editing

After AI generation the user can, in the editor:
1. Edit the text manually.
2. Enter a **refinement prompt** (e.g. "Make the text a little shorter", "Mention our company vacation until 15.06.").
3. Apply the changes with a click into the parent mail/offer form.

## 5. AI Tool `text_generator`

The agent can generate texts directly via the system tool `text_generator` (domain `CORE`) — a highly configurable text & branding engine that uses the same tone and context parameters. Generated content lands as a suggestion/draft (draft flow), never directly in the outbox.
