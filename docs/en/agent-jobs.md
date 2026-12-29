# ⏰ Agent Jobs (Time-Controlled AI Automation)

> 🇩🇪 **Deutsch:** [⏰ Agent-Jobs (Zeitgesteuerte KI-Automatisierung)](../Readme%20Agent-Jobs.md)

> Agent jobs are **automatic "watchdogs" and reporters** in Louis Smart CRM: they run on a schedule, check things and only report when there is something to say. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## What are agent jobs?

Agent jobs are small **automatic helpers** that work on a schedule:

| Type | What it does | Example |
|---|---|---|
| **Script job** | Runs a script and passes the result to Louis (the AI) for evaluation | Daily invoice report: "3 invoices open, 1 overdue, total 12.400 €" |
| **Monitor job (watchdog)** | Checks something regularly and **only reports when something has changed** | Disk space warning, new files in the knowledge base |

## What are they good for?

* **Get reports automatically:** every morning at 08:30 a summary of open invoices — without you doing anything.
* **Early warning:** when disk space runs low or new documents have arrived, you know immediately.
* **AI monitoring:** when the AI configuration (e.g. the model in use) changes, you are notified.

## How do I set up a job? (simple)

1. Open **Admin → LOUIS AI → Agent Jobs**.
2. Click **"New Job"**.
3. Choose:
   * **Schedule:** hourly / daily (with time) / weekly (with weekday)
   * **Type:** Script (executes) or Monitor (reports only on change)
   * **Script:** e.g. `report_daily_invoices.cjs` (ready-made examples are available in the system)
   * **Delivery:** "to the session" (Louis processes the result and answers)
4. Save — done.

## The "silence principle"

Monitor jobs are **silent by default**: when everything is fine they **do not** report. So you only hear from them when there is really something to report — no message spam.

## How is this different from workflows?

* **Workflows** automate **business processes** (dunning runs, onboarding) with approvals.
* **Agent jobs** are **technical monitoring and reporting tasks** on a schedule.

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Concept

An agent job consists of a **schedule** and an **action**:

| Type | Behavior |
|---|---|
| `script` | Runs a script; **stdout** is taken as context into the session (→ agent run) |
| `monitor` | Runs a script; **stdout is hashed** — only on change does an agent run start, with a diff (classic watchdog pattern) |

* **Schedule**: `hourly` / `daily` (default `08:30`) / `weekly` (`schedule_weekday`, 1=Mon…7=Sun)
* **Delivery**: `deliver_to: session` (recommended for watchdogs) — the agent processes the script output and answers; empty output = no action (silent)
* **Management**: Admin → LOUIS AI → **Agent Jobs** (`src/components/admin/AgentJobsTab.tsx`, router `agentJobs.ts`: `listAgentJobs`, create/update/toggle/delete)

## 2. Script storage

Agent job scripts live in the working directory `louis-scripts/` (mounted into the container at `/app/louis-scripts` by `docker-compose.yml`, `LOUIS_AI_SCRIPTS_DIR`). The directory is created automatically on first start; the scripts are maintained individually (not part of the public repo).

### Example scripts (included in the repo)

| Script | Type | Purpose |
|---|---|---|
| `watchdog_disk_usage.sh` | `script` | Alert when disk space exceeds the threshold (silent when ok) |
| `watchdog_new_vault_files.sh` | `script` | Reports new files in the knowledge base (24 h) |
| `monitor_ai_config_change.cjs` | `monitor` | Change watchdog on the AI configuration → agent run only on change |
| `report_daily_invoices.cjs` | `script` | Daily invoice report (metrics only: open/overdue/total) |
| `report_contacts_quality.cjs` | `script` | Weekly data quality report (no email/company, duplicates — numbers only, no names) |

## 3. Rules for good scripts

* **Silent output = no action** (empty stdout → nothing is delivered)
* No timestamps/random data in the output — otherwise every `monitor` tick looks like a change
* Runtime ≤ 60 s (scheduler timeout), stdout limit 4 MB
* Interpreter: `.sh`/`.bash` → bash · `.js`/`.mjs`/`.cjs` → node · `.py` → python3
* **Important:** DB access from Node scripts → name the file **`.cjs`** (the app `package.json` has `"type": "module"`; `.js` would fail as ESM)

## 4. Boundaries to workflows

| | Agent jobs | Workflows (DAG) |
|---|---|---|
| Trigger | Timer/cron only | MANUAL, CRM_EVENT, TIMER |
| Work | Run script / monitor diff | Tool chains (emails, labels, notes, all agent tools) |
| Result | Agent processes output in session | Automated actions + human gates |
| Use | Watchdogs, reports, config monitoring | Business processes (dunning, onboarding) |

## 5. Security & Operations

* Scripts run in the container (app context) with its permissions; access only to mounted paths.
* Failed runs are logged; jobs that do not fail silently generate error alerts.
* Results and agent runs appear in the audit log.
