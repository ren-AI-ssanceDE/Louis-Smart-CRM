# 🧩 UI-Plugin-SDK — Developer Reference

> 🇩🇪 **Deutsch:** [🧩 UI-Plugin-SDK — Referenz für Entwickler](../Readme%20UI-Plugin-SDK.md)

> The **UI-Plugin-SDK** lets you extend Louis Smart CRM with your own views written in TypeScript/React. Plugin code imports only the curated SDK (`louis-plugin-sdk`); data and action access run centrally through the existing connection engine. Last updated: November 2026.

---

## 1. Overview & Architecture

A UI plugin is a single file (`.tsx` / `.ts` / `.jsx` / `.js`) in the plugin directory, optionally accompanied by a metadata file. The loading chain:

```
Plugin file (code)  +  <id>.manifest.json (metadata)
        │
        ▼
Server compiler  (esbuild · transform · jsx: automatic · jsxImportSource: "louis-plugin-sdk")
        │
        ▼
Code delivery  (only when the plugin is enabled)
        │
        ▼
Client SDK  (import map → Blob URL → registry → rendering)
```

* **Plugin code is compiled, not interpreted:** the server compiles the file with `esbuild` when serving it. JSX is automatically redirected to the SDK's own JSX runtime (`jsxImportSource: "louis-plugin-sdk"`).
* **Import lock:** plugin code imports **only** `louis-plugin-sdk` (or its JSX runtime). This restriction applies to the SDK and is **not a sandbox:** plugin JavaScript runs with the session of the signed-in user, in the same origin as the application. Security comes from opt-in, declared capabilities, explicit approval and the origin of the file (section 7).
* **Data/actions centralized:** display and write access run through `ctx.callTool` and thus through the existing connection engine. There, a tool must be enabled for the interface, otherwise the call is rejected.

### Plugin directory

Plugins live in their own directory (configurable via the environment variable `LOUIS_PLUGIN_DIR`; the default is a `plugins` folder in the working directory). A file without a metadata file automatically receives a default manifest (`id`/`name` = file name, version `0.0.0`).

## 2. Plugin File & Manifest

### 2.1 The metadata file (optional)

Next to `<id>.tsx` there can be a file `<id>.manifest.json`:

```json
{
  "id": "google-kalender",
  "name": "Google Kalender",
  "version": "1.0.0",
  "description": "Kalender mit Tages-, Wochen- und Monatsansicht …",
  "capabilities": [
    "mcp:Google Kalender:create-event",
    "mcp:Google Kalender:list-events",
    "mcp:Google Kalender:update-event"
  ],
  "area": "page"
}
```

| Field | Type | Required | Note |
|---|---|---|---|
| `id` | `string` | ✅ | `^[a-z0-9][a-z0-9-]{0,79}$` — lowercase letters, digits, hyphen, max. 80 characters. Also determines the file name `<id>.tsx`. |
| `name` | `string` | ✅ | Display name, must not be empty. |
| `version` | `string` | – | Default `1.0.0`. |
| `description` | `string` | – | Short description. |
| `capabilities` | `string[]` | – | Declared accesses in the format `mcp:<Server>:<Tool>`; shown before approval. |
| `area` | `string` | – | Exactly one location: `page`, `dashboardCard` or `adminTab`. The earlier form `areas` is still supported as long as it names exactly one entry; if both are missing, the area comes from `register({ area })` in the code (the descriptor file is optional). |

### 2.2 The plugin file

```tsx
import { register, Card, Button, Input, useState, parseToolResult } from "louis-plugin-sdk";

// The component is defined at MODULE LEVEL and receives the context as the `ctx` prop.
function Page({ ctx }) {
  const [value, setValue] = useState("");

  return (
    <Card title={ctx.i18n.t("title")}>
      <Input value={value} onChange={setValue} placeholder={ctx.i18n.t("hint")} />
      <Button onClick={() => ctx.storage.set("letzter-wert", value)}>
        {ctx.i18n.t("saved")}
      </Button>
    </Card>
  );
}

register({
  id: "mein-plugin",
  area: "page",
  title: "Mein Plugin",

  i18n: {
    de: { title: "Mein Plugin", hint: "Text eingeben", saved: "Gespeichert" },
    en: { title: "My Plugin", hint: "Type something", saved: "Saved" }
  },

  component: Page
});
```

> **Rule:** The plugin registers a **component defined at module level** (`component`) and receives the context as the `ctx` prop. Hooks (`useState`, `useEffect`, …) live directly in this component. A component defined inside `register` is therefore not allowed. Reason: only with a stable component identity does the plugin surface keep its state when the host re-renders; a component created during the call would be a new type on every render and would be rebuilt along with its state.

## 3. SDK Surface

### 3.1 `register(definition)`

Registers a plugin (deduplicated by `id`). The definition:

| Field | Type | Required | Note |
|---|---|---|---|
| `id` | `string` | ✅ | Unique, lowercase, hyphens. |
| `area` | `"page" \| "dashboardCard" \| "adminTab"` | ✅ | Where the plugin appears — exactly one location per plugin. |
| `title` | `string` | – | Optional title. |
| `component` | `React.ComponentType<{ ctx: PluginContext }>` | ✅ | Component defined at module level; the host renders it with the context as a prop. |
| `data` | `Record<string, unknown>` | – | Static values delivered to the plugin as `ctx.data` (not from the descriptor file). |
| `i18n` | `Record<string, Record<string, string>>` | – | Plugin's own language bundles, e.g. `{ de: {…}, en: {…} }`. |
| `apiVersion` | `number` | – | Contract version; if the field is missing, `1` applies. An unknown version is rejected and the surface shows the generic error message. |

### 3.2 The `ctx` object

The plugin component receives the context as the `ctx` prop with the entire available surface:

```ts
{
  pluginId: string;
  data: Record<string, unknown>;      // static values from register({ data })

  host: {
    // navigate(target, params?) — target + parameters; see 3.4
    navigate: (target: string, params?: Record<string, string>) => void;
    params:   Record<string, string>;   // parameters of the surface the plugin sits on
    notify:   (message: string) => void; // show a notification
  };

  callTool: (server: string, tool: string, args?: Record<string, unknown>) => Promise<unknown>;

  tools: {
    list: () => Promise<Array<{ server_name: string; tool_name: string; description: string; required_args: string[] }>>;
  };

  storage: {
    get: (key: string) => Promise<unknown>;
    set: (key: string, value: unknown) => Promise<void>;
    remove: (key: string) => Promise<void>;
    list: () => Promise<string[]>;
  };

  i18n: {
    t: (key: string, params?: Record<string, string>) => string;
    locale: string;
  };
}
```

### 3.3 Available React hooks

Exported are: `useState`, `useEffect`, `useLayoutEffect`, `useCallback`, `useMemo`, `useRef`, `useId`, `useReducer`, `useContext`, `createContext`, `Fragment`. Other React APIs cannot be imported — the SDK surface is deliberately curated. If a plugin needs a further API, the SDK surface has to be extended for it.

### 3.4 Areas

| Area | Where it appears |
|---|---|
| `page` | New menu item in the main navigation (`plugin:<id>`) |
| `dashboardCard` | Tile in the dashboard grid |
| `adminTab` | Additional tab in the admin area |

There is exactly one mount point per plugin. Two views are two plugins.

**Linking (everything except admin).** From any plugin, every record is reachable without rebuilding
the surface — the plugin stays in place and the CRM opens the target view:

```ts
ctx.host.navigate("invoices",  { id: "…" });          // open invoice
ctx.host.navigate("offers",    { id: "…" });          // open offer
ctx.host.navigate("companies", { id: "…" });          // open company
ctx.host.navigate("contacts",  { id: "…" });          // open contact
ctx.host.navigate("kanban",    { board: "…" });       // open board
ctx.host.navigate("kanban",    { card: "…" });        // open card
ctx.host.navigate("council",   { id: "…" });          // open council session
ctx.host.navigate("plugin:<id>", { … });              // plugin page with parameters
```

Allowed are `dashboard`, `companies`, `contacts`, `invoices`, `offers`, `kanban`, `council` and
existing plugin pages. **The admin area is excluded**, as are unknown targets: the
request has no effect and a generic message appears. Values in `params` must be text.
The same identifier can be opened again — the request is counted each time.

If a plugin sits on its own page, it receives that page's parameters as
`ctx.host.params` (e.g. `ctx.host.params.id`).

## 4. Component Catalog

The SDK exports 17 accent-styled base components. Raw HTML with global Tailwind classes does work, but the curated components are the consistent way.

| Component | Props |
|---|---|
| `Button` | `children`, `onClick?`, `variant?: "primary" \| "secondary" \| "danger"` (default `primary`), `disabled?` |
| `Card` | `title?`, `children` |
| `Input` | `value?`, `onChange?: (value: string) => void`, `placeholder?` |
| `Select` | `value?`, `onChange?: (value: string) => void`, `options: Array<{ value: string; label: string }>` |
| `Badge` | `children`, `tone?: "blue" \| "orange" \| "green" \| "slate"` (default `blue`) |
| `TextArea` | `value?`, `onChange?: (value: string) => void`, `placeholder?`, `rows?` (default `4`) |
| `Stack` | `children`, `direction?: "col" \| "row"` (default `col`), `gap?: number` (default `12`) |
| `Grid` | `children`, `columns?: number` (default `2`), `gap?: number` (default `12`) |
| `Table` | `columns: Array<{ key: string; label: string; render?: (row) => ReactNode }>`, `rows: Array<Record<string, unknown>>`, `emptyText?` |
| `Tabs` | `tabs: Array<{ value: string; label: string }>`, `value?`, `onChange?: (value: string) => void` |
| `Modal` | `open?`, `title?`, `onClose?`, `children` |
| `Checkbox` | `checked?`, `onChange?: (checked: boolean) => void`, `disabled?`, `children` |
| `Label` | `children`, `htmlFor?` |
| `Spinner` | `label?`, `size?` (default `16`) |
| `EmptyState` | `text?`, `children` — `Table` uses it for 0 rows |
| `Pagination` | `page`, `totalPages`, `onChange?: (page: number) => void` |
| `Portal` | `children` — renders to `document.body` (full-screen overlays) |

> **Layout note:** set dynamic values (gaps, columns) via inline `style` rather than via composed Tailwind class names (e.g. `gap-${n}`) — dynamically composed classes are not reliably generated by the styling.

## 5. Data Access: `ctx.callTool` + `parseToolResult`

All data and action access of a plugin runs through `ctx.callTool(server, tool, args)` — there is no direct DB/router access. The call resolves `server` + `tool` against the registered connections and executes the action through the connection engine.

### 5.1 Return contract

* **Success:** `ctx.callTool` returns the **`content` array** of the connection — e.g. `[{ type: "text", text: "…" }]`. **No** wrapper structure (`{ success, result, … }`) is returned; the SDK surface normalizes the result.
* **Error:** On a failed call, `ctx.callTool` **throws** an error. Catch it with `try/catch`; the exact reason is in the system log (not in the browser).

### 5.2 `parseToolResult(content)`

Almost all connections return their data as a **JSON string in `content[0].text`**. The helper `parseToolResult(content)` converts the `content` array into the concatenated text — or, with valid JSON, into the parsed object/array:

```tsx
import { register, Card, Table, useState, parseToolResult } from "louis-plugin-sdk";

function Page({ ctx }) {
  const [rows, setRows] = useState([]);

  const load = async () => {
    try {
      const content = await ctx.callTool("Google Gmail (E-Mails)", "gmail_list_emails", { query: "" });
      const data = parseToolResult(content);      // object/array or text
      setRows(Array.isArray(data) ? data : []);
    } catch {
      // generic error — reason in the system log
    }
  };

  // … rendering of `rows`
  return <Card title={ctx.i18n.t("title")}>{null}</Card>;
}

register({
  id: "gmail-inbox",
  area: "page",
  title: "Gmail Posteingang",
  component: Page
});
```

> **Always use `parseToolResult`** instead of your own wrapper/JSON logic — otherwise it is easy to parse the wrong level.

**`parseTextRecords`** is the second helper: `parseTextRecords(value)` takes a text (or the result of
`parseToolResult`) and returns the row objects it contains as a list — intended for connections
that return multiple hits as text blocks. Both helpers are pure functions without network access.

### 5.3 Wiring connections correctly

The decisive values for `ctx.callTool(server, tool, args)` are the **real, registered names** — not display/short names:

* **Server name** = the registered name of the connection (e.g. `"Google Gmail (E-Mails)"`, not `"gmail"`).
* **Tool name** = the registered tool name (e.g. `gmail_list_emails`, not a guessed `list_messages`).
* **Required arguments** = the `required` fields of the tool schema (e.g. `gmail_list_emails` requires a `query` — a call with only `{ maxResults }` fails).

The actual names and required arguments are in the connection management (admin) and in the database table of detected tools. Wrong names or missing required arguments only produce the generic plugin message "Query failed" — the real reason is in the system log.

## 6. Storage & i18n

* **Storage:** `await ctx.storage.get("schlüssel")`, `await ctx.storage.set("schlüssel", wert)`,
  `await ctx.storage.remove("schlüssel")` and `await ctx.storage.list()` (list of keys).
  The store is merged **atomically** on the server — two concurrent writes
  do not overwrite each other. If a limit is set in the admin interface (bytes of the
  serialized data), a write above the limit is rejected; the message is generic.
* **i18n:** Plugin's own language bundles via `register({ …, i18n: { de: {…}, en: {…} } })`; resolution via `ctx.i18n.t(key, params)`. Placeholders are replaced as `{{name}}`.
  The order is: bundle of the active language → German bundle → the key itself
  (one-time hint in the console). `ctx.i18n.locale` names the active language, e.g. `"de"`.
  A global lookup into the CRM language files does **not** take place — foreign keys would otherwise
  show the wrong text. **Placeholders need double braces:** `{{name}}` is replaced, `{name}`
  is not — a single placeholder appears literally in the interface, and the SDK reports this once
  per text in the browser console.

### 6.1 Error channel

If a plugin aborts while loading or rendering, the surface shows only a generic message. The
reason lands **server-side** in the plugin entry (`Last error`, with timestamp) so the administrator can read
it there. What is transmitted is the message, not the call stack; very long messages are truncated,
and per plugin at most one message per minute is accepted. The plugin itself cannot crash the channel — if the
report fails, it stays silent.

### 6.2 Contract version

`register({ apiVersion })` is optional. If the value is missing, version 1 applies. An **unknown** version is
visibly rejected when the file is read; the plugin then does not appear as a surface. This allows a
surface to be extended later without silently breaking old plugins.

## 7. Security Model

* **Opt-in:** Plugins are disabled by default and are loaded only after explicit activation.
* **Consent:** Activation requires explicit agreement to full code access (no sandbox). The consent applies to the **specific code state**: if the source code is saved via the editor, the plugin is deactivated and must be approved again. If a file is changed directly in the plugin directory, on the other hand, the application reloads it via its modification time — the consent is not reset in that case.
* **Enforcement:** Approval is checked on the server. Without active approval, the server serves no plugin code, executes no tools on behalf of a plugin, and neither releases its storage nor accepts changes to it.
* **Limit at runtime:** If approval is revoked, the surface disappears on the next sync (a few seconds, without reloading the page). A tool call that is already running cannot be recalled.
* **Capabilities:** Declared accesses (`mcp:<Server>:<Tool>`) are shown before approval; they are a declaration, not technical enforcement.
* **Origin:** Only files in the plugin directory are detected; the code is never executed in the CRM's file system.
* **Data access centralized:** Write accesses run through the connection engine; without the tool being enabled for the interface, the call is rejected. The separation comes from opt-in, approvals and capabilities, not from a sandbox — plugin code runs with the rights of the session.

## 8. Examples

* **Template (minimal):** `templates/plugin.tsx` — registers a page with an input and storage persistence.
* **Connection (email):** `templates/gmail-inbox.tsx` + `gmail-inbox.manifest.json` — loads emails via `ctx.callTool` + `parseToolResult`.
* **Complex page (installed example):** "Google Kalender" — calendar with day/week/month view via the calendar connection.
* **File overview (installed example):** "Obsidian Dateien" — grid view with search, preview and editing.

## 9. Troubleshooting

| Symptom | Cause | Solution |
|---|---|---|
| Plugin does not appear in the list | No valid file in the plugin directory, or the metadata file is faulty | "Search plugins"; check the file and `id`/manifest |
| "Activate" is greyed out | Consent checkbox is missing | Grant approval |
| "Query failed" | Wrong server name/tool name or missing required argument | Check the real names + `required` fields, read the system log |
| Plugin loads but shows nothing | Error in the plugin component at runtime | Open the browser console; the surface itself shows only a generic message |
| Import error while writing | A non-SDK import was used | Import only `louis-plugin-sdk` |

## 10. Honest Limits

* **No sandbox.** After approval, plugin code runs with the rights of the session. Protection comes
  from opt-in, approval, capabilities and origin — not from isolation.
* **The storage limit is a per-tenant setting** (bytes of the serialized data). It protects against
  mistakes, not against a malicious plugin.
* **Approval at runtime:** A revocation removes the surface on the next sync (a few
  seconds). A tool call that is already running finishes.
* **Linking reaches the records**, but not the admin area: a plugin surface cannot
  open administration settings.
* **Parameters are text.** Numbers and objects are not passed through.
* **No icon, chart or Markdown catalog** — deliberately; building blocks grow only with real need.

