# 📊 Controlling Dashboard & Widget Architecture

> 🇩🇪 **Deutsch:** [📊 Controlling Dashboard & Widget-Architektur](../Readme%20Dashboard.md)

> The dashboard is the **start page** of Louis Smart CRM — here you see at a glance how your company is doing. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## What is the dashboard?

The dashboard is your **digital command center**. As soon as you sign in, you see the most important metrics of your company on one clearly laid out page — without having to search anywhere.

## What do you see on the dashboard?

```
┌────────────────────────────────────────────────────────────────┐
│  Good morning, [Name] — here is your overview                  │
├──────────────────────────────────┬─────────────────────────────┤
│  💰 OPEN INVOICES                │  ✅ APPROVALS               │
│  ─ Revenue chart (recent months) │  ─ Louis suggestions that   │
│  ─ Due date radar                │    await your confirmation  │
│  ─ Total of open amounts         │    (e.g. new contact,       │
│                                  │    invoice                  │
│                                  │    draft)                   │
├──────────────────────────────────┴─────────────────────────────┤
│  🖥️ SYSTEM STATUS                                               │
│  ─ Is the database running? Is the email server running?       │
│  ─ The latest security events (audit log)                      │
└────────────────────────────────────────────────────────────────┘
```

### The three cards in detail

1. **💰 Open Invoices** — shows the revenue of recent months as a chart, an overview of your invoices by status (paid / open / overdue) and the total of all open amounts. Ideal for liquidity planning.

2. **✅ Approvals** — every suggestion the AI assistant Louis has prepared lands here (e.g. a new customer contact or an invoice draft). You can **accept or reject** each suggestion with one click — Louis cannot save anything without you.

3. **🖥️ System Status** — shows you whether everything is technically in order: database connected? Email server reachable? Plus the latest entries in the security log.

## Everyday tips

* **Take a look every day:** the "Open Invoices" card shows at once where money is outstanding.
* **Do not let approvals pile up:** everything Louis suggests waits for your decision — the faster you approve or reject, the more smoothly your work runs.
* **Keep an eye on the status card:** if something is wrong (e.g. email server not reachable), you see it here first.

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Structure (Bento Grid Layout)

The dashboard (`src/pages/Dashboard.tsx`) uses a responsive grid layout with specialized widgets:

```
┌────────────────────────────────────────────────────────────────────────┐
│  A. HEADER: greeting, tenant status, quick selection                   │
├──────────────────────────────────────┬─────────────────────────────────┤
│  B. OPEN INVOICES CARD               │  C. APPROVALS CARD              │
│  (revenue charts, due date radar)    │  (pending AI drafts)            │
├──────────────────────────────────────┴─────────────────────────────────┤
│  D. SYSTEM STATUS CARD (DB mode, SMTP status, audit preview)           │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Widgets & Metrics

### A. OpenInvoicesCard (`src/components/dashboard/OpenInvoicesCard.tsx`)
* **Revenue clock**: interactive line chart (Recharts/D3) of the booked revenue of recent months.
* **Due date radar**: pie chart of invoices by status — *Paid*, *Open (within payment term)*, *Dunning level/overdue*.
* **Revenue total**: total of all unpaid invoices (liquidity controlling).

### B. PendingApprovalsCard (`src/components/dashboard/PendingApprovalsCard.tsx`)
* **Real-time list**: all changes proposed by Louis AI (`proposedChanges`) that have not been approved yet.
* **Quick actions**: view drafts directly in the card and approve or discard them with a click (human-in-the-loop).

### C. Dashboard Metrics & Action Cards (`src/pages/Dashboard.tsx`)
* **Metric tiles**: open invoices, pending approvals and more — directly from the tRPC routers (Invoices, Settings), cached via TanStack React Query.
* **Open Invoices** (`src/components/dashboard/OpenInvoicesCard.tsx`): due invoices with status 🟢/🟡/🔴.
* **Pending Approvals** (`src/components/dashboard/PendingApprovalsCard.tsx`): view drafts directly in the card and approve or discard them with a click (human-in-the-loop).

## 3. Design & Responsive Behavior

* **Color coding** (status): 🟢 `emerald` = active/successful · 🟡 `amber` = pending/within payment term · 🔴 `rose` = error/critical/dunning level
* **Fluid layout**: widgets expand on wide screens; on tablets/mobile they stack via Tailwind responsive classes (`grid-cols-1 lg:grid-cols-3`).
* **Interaction**: clickable tiles react with a subtle hover scale (`hover:scale-[1.01] transition-all`).
* **i18n**: all UI texts bilingual (DE/EN).

## 4. Data Flow

* Metrics come from the tRPC routers (Invoices, Settings, Audit-Logs) and are cached via TanStack React Query.
* Changes to the approval status of `proposedChanges` are reflected immediately after the action (query invalidation).
* The system status (`getSystemStatus`: DB mode, SMTP test) can be viewed in the admin area.
