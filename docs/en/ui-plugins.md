# 🧩 UI Plugins

> 🇩🇪 **Deutsch:** [🧩 UI-Plugins](../Readme%20UI-Plugins.md)

> UI plugins are **your own, tailor-made views and functions** for Louis Smart CRM — from a dashboard widget to a complete additional page. They can be created **without programming knowledge** from a description in natural language and activated or removed with a single click. Last updated: November 2026.

---

## What are UI plugins?

Think of Louis Smart CRM as a **toolbox**: invoices, offers, Kanban boards, the AI assistant — all of that is already built in. A **UI plugin** is an **additional tool that you add yourself** — either supplied ready-made, created by hand, or generated automatically from a description.

A plugin can, for example:

* add a **page of its own** to the navigation (e.g. a calendar view, a file overview),
* show a **tile on the dashboard** (e.g. "Open tasks", "Appointments today"),
* provide an **additional tab in the admin area**.

What makes it special: a plugin accesses data **exclusively through the data sources that are already connected** (e.g. Google Calendar, Obsidian, email). It cannot read or write data bypassing the CRM — everything runs in a controlled way through the existing connection.

## What can you build with it?

Examples of plugins that are already included:

| Plugin | What it does |
|---|---|
| **Google Kalender** | Day, week and month view, displaying, creating, editing and deleting appointments |
| **Obsidian Dateien** | All files of the knowledge vault in a grid — with search, preview and direct editing |
| **Gmail Posteingang** (template) | Shows the latest emails of the connected email connection |

Further ideas: an overview "My open offers", a "Birthdays this month" widget, quick access to frequently used transactions — the limit is the limit of the connected data sources.

## Where do I find plugin management?

Open the **ADMIN** area in the navigation on the left and select the **UI Plugins** tab.

![The UI plugins management](../assets/ui-plugins/admin-plugins-overview.png)

There you see:

* the **"Search plugins"** button at the top right — it finds all plugin files in the plugin directory,
* the **"Plugin Builder"** card — here you create plugins without programming knowledge,
* below that, the **list of detected plugins** with activation switch, approval and management.

## Activating a plugin — step by step

1. Open **ADMIN → UI Plugins**.
2. Click **"Search plugins"** so that Louis detects all existing plugin files.
3. In the plugin card you see the **name**, the **description** and the **capabilities** (badges, e.g. `mcp:Google Kalender:list-events`) — they show which data sources and actions the plugin wants to access.
4. Tick the box for **"I agree that this plugin runs with full code access (without sandbox)."** — this is your explicit approval for this plugin.
5. Click **"Activate"**.

The plugin appears immediately — depending on its type, as a new menu item in the navigation, as a dashboard tile or as an admin tab.

> **Important — only activate what you know.** An activated plugin runs with full access inside the CRM. So check the origin and the capabilities before granting approval.

## Creating your own plugin without code

You need **no programming knowledge** for this — the **Plugin Builder** does the work:

1. Open **ADMIN → UI Plugins** and go to the **"Plugin Builder"** card.
2. Describe in **natural language** what the plugin should do, e.g.:
   * "Create a new page for me that shows my connected data."
   * "Show a tile with the open offers on the dashboard."
3. Select the **area**:
   * **Own page** — a new menu item in the navigation,
   * **Dashboard tile** — a widget on the dashboard,
   * **Admin tab** — an additional tab in the admin area.
4. Click **"Generate plugin"**.

Louis then creates the plugin files automatically. The new plugin appears **deactivated and without approval** in the list — you check it, tick the approval box and click **"Activate"**, exactly as described above.

## Editing or deleting a plugin

* **Edit:** Click the pencil icon in the plugin card. An editor opens with the source code, the metadata (name, version, description, area) and a second field **"Edit with agent"**, in which you can describe a change again in natural language (e.g. "Add a second column that shows the status.").

  ![The plugin editor](../assets/ui-plugins/admin-plugins-editor.png)

  > **Note:** After saving, the plugin is **deactivated** and has to be approved and activated again. This is intentional: your approval always applies to the specific, current code state.

* **Delete:** Click the trash icon and confirm the warning with **"Delete permanently"**. The file and the entry are removed completely — this cannot be undone.

## Security & trust — simply explained

* **Capabilities:** Every plugin declares which data sources and actions it uses (e.g. `mcp:Google Kalender:list-events`). You see these as badges in the plugin card **before** you grant approval.
* **Consent:** The "I agree …" checkbox is your explicit permission. Without this tick, a plugin cannot be activated.
* **Origin:** Plugins are files in a dedicated plugin directory. Only what is in there and detected via "Search plugins" appears in the list — Louis does not load anything unknown automatically.
* **No sandbox promise, but clear rules:** An activated plugin runs with full trust. That is why: only activate what you know and have checked. Data access happens exclusively through the connected data sources — the plugin cannot access the CRM's database or files directly.

## Glossary

| Term | Meaning |
|---|---|
| **UI plugin** | A view/function of its own that extends Louis Smart CRM |
| **Area** | Where the plugin appears: own page, dashboard tile or admin tab |
| **Capabilities** | Declared accesses to data sources/actions, e.g. `mcp:<Source>:<Action>` |
| **Consent** | The explicit permission for a plugin to run with full access |
| **Plugin Builder** | Builds a plugin automatically from a description in natural language |
| **"Search plugins"** | Detects all plugin files in the plugin directory again |

## Frequently asked questions

**I don't see a plugin in the list.**
Click "Search plugins". If it still does not appear, there is no valid plugin file in the plugin directory (or the associated metadata file is faulty).

**The "Activate" button is greyed out.**
You must first tick the approval checkbox. Without approval, no plugin can be activated.

**My plugin only shows "Query failed".**
The plugin is addressing a connected data source that could not deliver the requested access. The exact reason is in the system log; contact the person who created the plugin.

**Can a plugin change my CRM data directly?**
No — not directly. A plugin accesses data exclusively through the connected data sources. What is permitted there is determined by the respective connection and by your approval.
