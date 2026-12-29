# ⚡ Automated Workflow Triggers

> 🇩🇪 **Deutsch:** [⚡ Automatisierte Workflow-Trigger](../Readme%20Workflow-Triggers.md)

> Workflow triggers are the **triggers** for your automated flows: an event, a time or a click. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Simply Explained)

## What is a trigger?

A trigger is the **start button** of a workflow. There are three types:

| Trigger | Simple explanation | Example |
|---|---|---|
| **Manual** | You start the flow yourself | "Start the weekly report" |
| **Event (CRM_EVENT)** | The system starts automatically when something specific happens | Invoice becomes overdue → dunning run |
| **Schedule (TIMER)** | The system starts at fixed times | Every morning at 08:30 → daily report |

## Which events are there?

The system "watches" your data continuously. Workflows can start automatically on these events:

* **Invoices:** created, updated, finalized, **paid**, **overdue**, status changed
* **Contacts:** created, updated, deleted
* **Companies:** created, updated, deleted
* **Offers:** created, finalized, sent, status changed
* **Kanban:** board/card/column created, card moved/deleted, approval granted/rejected
* **Files:** file uploaded to contact/company, file uploaded to internal knowledge
* **Other:** council fallback

## Narrowing down triggers: conditions (filters)

You can **narrow down** an event trigger so that it only starts on matching
events — instead of on every event of this type:

* **Add condition:** Choose a field (e.g. company, file name,
  entity type), an operator (equals, not equals, contains, starts with, ends with)
  and a value.
* **Linking:** Multiple conditions are combined with **AND** (all must match)
  or **OR** (at least one must match).
* **Without conditions** the workflow starts on **every** event of this type.

**Example:** "When a file is uploaded to the company *Musterfirma*
**and** the file name ends with `.pdf`" → only matching uploads start the
workflow. If the field is missing in the event (e.g. no company assigned), the
condition is treated as not fulfilled — the workflow does not start.

## Letting Louis learn workflows

You can ask Louis in the chat to save a workflow **with a trigger**,
e.g.: *"Remember: when a file is uploaded to company X, create a
note."* Louis saves the workflow with the matching event trigger
and optional conditions — you will then see it in the admin area and can
adjust or deactivate it there.

## Typical examples

* **Invoice paid** → automatic payment confirmation to the customer (as a draft), timeline note "Payment received", remove label "Payment pending"
* **Invoice overdue** → prepare a dunning draft, mark the customer with the label "Payment overdue", inform accounting
* **Contact updated** → document the change, trigger follow-up workflows

## Setting up schedules (simple)

In the admin area you simply choose:
* **Hourly** — every full hour
* **Daily** — e.g. 08:30
* **Weekly** — e.g. Mondays 08:00
* **Cron expression** — for professionals (e.g. "monthly on the 1st at 9 o'clock")

## Safety: no duplicate sending, no unchecked emails

* **Protection against duplicate execution:** If an event arrives twice (e.g. through a double click), the workflow starts only once.
* **Emails only with approval:** Automated emails always land first as a **draft** — you approve it, then it goes out. Never automatically and unchecked.
* **Errors are caught:** If a step fails (e.g. email server unreachable), the workflow aborts cleanly and logs the cause — you can continue it later.

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. The three trigger types

| Trigger | Trigger source | Usage example |
|---|---|---|
| **`MANUAL`** | User starts the workflow via a button in the UI or via a chat instruction to Louis | "Start the weekly report" |
| **`CRM_EVENT`** | System event on the event bus (`workflowEventBus`) | Invoice overdue → dunning run |
| **`TIMER`** | Time-controlled scheduler (hourly / daily / weekly / 5-field cron) | Daily 08:30 → daily report |

## 2. CRM events (event triggers)

The system emits events on data changes; workflows with a matching `event_name` start within seconds:

### Core entities
* **Invoices**: `invoice.created`, `invoice.updated`, `invoice.finalized`, `invoice.paid`, `invoice.overdue`, `invoice.status_changed`, `invoice.status_updated`
* **Contacts**: `contact.created`, `contact.updated`, `contact.deleted`
* **Companies**: `company.created`, `company.updated`, `company.deleted`
* **Offers**: `offer.created`, `offer.finalized`, `offer.sent`, `offer.status_updated`
* **Kanban**: `kanban.board_created`, `kanban.card_created`, `kanban.card_updated`, `kanban.card_moved`, `kanban.card_deleted`, `kanban.column_created` (the earlier approval triggers have no active data path — obsolete subsystem)
* **Files**: `file.uploaded` (file to contact/company), `knowledge.file_uploaded` (file to internal knowledge)
* **Others**: `council.session_degraded_fallback`

### Trigger conditions (filters) & linking

Event triggers can be narrowed down via `trigger_config`:

```json
{
  "event_name": "file.uploaded",
  "logic": "AND",
  "conditions": [
    { "field": "company_id", "operator": "equals", "value": "<id>" },
    { "field": "file_name", "operator": "ends_with", "value": ".pdf" }
  ]
}
```

* **`logic`**: `AND` (all conditions must be fulfilled, default) or
  `OR` (at least one). Without the `conditions` field the legacy behavior applies:
  every event of the type starts.
* **`field`** (whitelist): `entity_type`, `entity_id`, `entity_name`,
  `file_name`, `company_id`, `company_name`, `invoice_status`,
  `kanban_column_id`.
* **`operator`**: `equals`, `not_equals`, `contains`, `starts_with`,
  `ends_with`.
* **Missing field in the payload** → the condition is considered not fulfilled (no
  silent start). For uploads, the enriched payload additionally contains
  `company_id`/`company_name` (directly for companies, for contacts via the
  assigned company).
* **Louis learning**: `learn_workflow` optionally accepts `trigger_type` and
  `trigger_config` (see above) — Louis can save trigger workflows via chat;
  unstructured learning inputs with trigger hints (e.g.
  "when a file is uploaded") are detected deterministically.

### Classic trigger events
* 🟢 **`invoice.paid`** — payment received booked → send payment confirmation, timeline note, remove label "Payment pending"
* 🔴 **`invoice.overdue`** — due date exceeded (scheduler checks continuously) → dunning draft, label "Payment overdue", notify accounting
* 👥 **`contact.updated`** — contact data changed → matching, audit, follow-up workflows
* 🏢 **`company.updated`** — master data changed → consistency check, update responsibilities

## 3. Timer triggers & cron

The background scheduler (`workflowEngine.ts`) checks for due tasks every **10 seconds**:

| Frequency | Configuration |
|---|---|
| `hourly` | Every full hour |
| `daily` | Daily at `schedule_time` (default **08:30**) |
| `weekly` | Weekly on `schedule_weekday` (1=Mon … 7=Sun) + time |
| `cron` | **5-field cron expression** (minute hour day month weekday) — e.g. `0 8 * * 1` = Mondays 08:00 |

* **Delayed Queue**: steps with `delay_seconds` → state `PENDING_DELAY` → reactivation at `execute_at_utc`.
* **Migration**: TIMER last-run markers are migrated automatically from legacy storage locations (idempotent).

## 4. Administration (Admin)

Admin → **"Louis AI Workflows"** (`src/components/admin/LouisAiWorkflowsTab.tsx`):

```
+-------------------------------------------------------------------------+
|  1. CHOOSE TRIGGER TYPE         2. DEFINE ACTIONS (DAG)                 |
|  [ CRM_EVENT               ▼ ]  [ Action: prepare email     ]           |
|  Event: [ invoice.paid     ▼ ]  [ Action: add label         ]           |
|  OR TIMER: [ daily 08:30 ]      [ Action: write note        ]           |
+-------------------------------------------------------------------------+
```

* **Active/inactive**: `toggleWorkflowStatus`
* **Change trigger**: `updateWorkflowTrigger`
* **Manual start**: `triggerWorkflowManually`
* **Human gate**: `approveWorkflowHumanGate`
* **Dry run**: `dryRunWorkflow` (simulation without side effects)
* **Versioning**: `skill_version` + `version_history` (changelog)
* **1-click templates**: payment reminder, offer follow-up, onboarding, overdue report

## 5. Practical example: automated dunning run

```
┌─────────────────────────────────┐  ➔ Calculates due date
│      Background scheduler       │
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐  ➔ Fires when overdue
│   Trigger: `invoice.overdue`    │
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐  ➔ "Invoice no. 1042 overdue"
│    Step 1: note in timeline     │
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐  ➔ Customer profile is tagged
│     Step 2: label "Overdue"     │
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐  ➔ Email draft (status PENDING)
│       Step 3: mail draft        │
└────────────────┬────────────────┘
                 ▼
 🛑 [ HUMAN-IN-THE-LOOP ]         ➔ Employee reviews & approves
                 ▼
┌─────────────────────────────────┐  ➔ Legally compliant to customer
│          Send via SMTP          │
└─────────────────────────────────┘
```

## 6. Safety, integrity & protective mechanisms

1. **Duplicate execution protection (idempotency guard)**:
   * Duplicate filter: identical events within 15 seconds are blocked
   * Pipeline lock: no second run of the same recipe + entity in `PENDING_DELAY`/`RUNNING`
2. **Human-in-the-loop active by default**: emails are never sent unchecked (draft `PENDING` → approval center).
3. **Asynchronous error handling**: errors → `FAILED` + precise cause in the `execution_log`; manual continuation possible after the fix.
4. **Backward compatibility**: legacy workflows without `dag_structure` are converted automatically into DAGs at start (no data loss).
