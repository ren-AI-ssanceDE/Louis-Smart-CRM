# 📋 Kanban Boards

> 🇩🇪 **Deutsch:** [📋 Kanban-Boards](../Readme%20Kanban.md)

> Kanban boards are **digital task walls** — you move cards by drag & drop from "Open" to "Done". Ideal for sales pipelines, project work and to-do lists. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## What is a Kanban board?

Picture a **pinboard with columns**: "Open" on the left, "In Progress" in the middle, "Done" on the right. Each task is a **card** that you push from column to column with the mouse (or on a touchscreen).

Louis Smart CRM automatically creates four standard columns when a board is created:
**Backlog → To do → In progress → Done**

But you can also define your own columns (e.g. "Offer sent", "Contract signed").

## What can you do?

* **Create boards** — e.g. "Sales 2026", "Daily todos", "Project website relaunch"
* **Create & describe cards** — title, description, due date, ownership
* **Move cards** — by drag & drop; the status is derived automatically from the column
* **Edit & delete cards**
* **Approvals** — cards can go through an approval step (e.g. "Offer must be approved by the boss")

## How Louis works for you

* *"Create a Kanban board 'ToDo List' with the columns Open / In Progress / Done."*
* *"Create a card 'Follow-up Acme AG' on the board 'Sales'."*
* *"Move the card 'Review invoice 1042' to 'Done'."*

Everything Louis changes is presented to you beforehand as a **draft for approval** — you stay in control.

## Automation

Kanban activities can **trigger workflows** — e.g.: as soon as a card is moved to "Done", a note is created in the CRM automatically. See [Workflow Triggers](workflow-triggers.md).

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Data Model

| Table | Contents |
|---|---|
| `kanban_boards` | Boards (title, description, standard columns) |
| `kanban_columns` | Columns with `position` and `color_accent` |
| `kanban_cards` | Cards with title, description, due date, assignment |
| `kanban_approvals` | Approval workflows on cards — **obsolete**: no active data path (0 rows, no INSERTs; Kanban approval runs via the chat draft flow) |

**Standard columns** (when creating without your own definition): `Backlog` → `To do` → `In progress` → `Done`.

**Status derivation** (`deriveKanbanStatus`): the card status is derived from the column title/position (`backlog`, `todo`, `in_progress`, `done`, `blocked`, `archived`) — including German/English column names.

## 2. User Interface (`src/pages/Kanban.tsx`)

* **Drag & drop**: move cards between columns via @dnd-kit (`move_kanban_card` / `kanban.card_moved` event).
* **Board management**: create boards, define columns, create/edit/delete cards.
* **Approvals in chat**: when the assistant wants to create/change/delete a card in the chat, it proposes an approval draft (`proposedChanges`) that the user confirms — for MCP clients and workflows, the granted permission applies directly instead (see the governance note).
* **i18n**: fully bilingual (DE/EN).

## 3. AI Integration

The tool catalog (domain `KANBAN`) includes:

| Tool | Function |
|---|---|
| `list_kanban_boards` | List boards |
| `get_kanban_board_details` | Board details (columns, cards) |
| `create_kanban_board` | Create board (columns + optional sample cards) |
| `create_kanban_card` | Create card |
| `update_kanban_card` | Update card |
| `move_kanban_card` | Move card |
| `delete_kanban_card` | Delete card |

**Examples**:
* "Create a Kanban board 'ToDo List' with the columns Open / In Progress / Done"
* "Create a card 'Follow-up Acme AG' on the board 'Sales'"
* "Move the card 'Review invoice 1042' to 'Done'"

> **Governance:** In the **chat**, writing Kanban actions run as approval drafts (`proposedChanges`) with user confirmation. **MCP clients** and **workflows** write directly: the permission granted on the API key (scopes + `tool_permissions` per tool/action) is the authorization — if it is missing, a clear error message appears without any data change. On creation and move, the target column is validated against the board of the card; the database enforces this consistency additionally (composite foreign key).

## 4. Workflow Integration

* **Events**: `kanban.board_created`, `kanban.card_created`, `kanban.card_updated`, `kanban.card_moved`, `kanban.card_deleted`, `kanban.column_created` → usable as workflow triggers (e.g. write a note when a card moves to "Done"). The earlier approval events (`kanban.approval_approved`/`…_rejected`) no longer have an active data path (obsolete subsystem).
* **DAG nodes**: `create_kanban_card`, `move_kanban_card`, `update_kanban_card`, `delete_kanban_card` are available as workflow steps in the DAG picker.
