# 🔌 Model Context Protocol (MCP) — CRM Integration

> 🇩🇪 **Deutsch:** [🔌 Model Context Protocol (MCP) — CRM-Integration](../Readme%20Model%20Context%20Protocol%20%28MCP%29.md)

> MCP ("Model Context Protocol") is an open standard that lets AI programs be **securely connected with other programs and data sources**. Louis Smart CRM can be both: provider **and** user. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Simply Explained)

## What is MCP — and what does it mean for you?

MCP is like a **standardized socket for AI tools**: every program that speaks MCP can talk to any other — without custom adaptations. Louis Smart CRM uses this in two ways:

### 1. Louis can offer its capabilities (CRM as a "server")
Other AI programs — e.g. **Claude Desktop**, **Cursor** (code editor) or the **Telegram bot** — can connect to your CRM and search in it or create drafts. Example: you ask your AI editor "Find the contact Julia Sommer in the CRM" — and it finds them.

### 2. Louis can connect to other tools (CRM as a "client")
Louis can connect **external MCP servers** — e.g. Google Workspace, Jira, your own knowledge bases or your Obsidian notes. Then Louis can, for example, create a Jira ticket (with your approval!) or search in your notes.

## How secure is this?

* **Only with your approval:** Write actions by Louis (e.g. "create Jira ticket") are stopped and appear as an **approval question in the chat** — "Louis would like to create the following Jira ticket … Allow / Reject".
* **Reading is allowed, writing is checked:** Pure read queries run immediately; anything that changes something needs your OK.
* **Access protected:** External programs need an **API key** (issued in the admin area).
* **Your data stays with you:** The connections run locally in your network.

## The built-in Vault server (Obsidian)

A ready-made MCP server is included that connects your **Obsidian notes folder**: Louis can read and search in it and (only in a dedicated area `_louis/`) store notes. Private folders (`Privat/`, `RO/`) are technically locked.

## How do I set up external connections?

1. Open **Admin → MCP connections**.
2. Add a server (address/token) — or install it from the **presets catalog** with one click (e.g. Google Workspace).
3. Connect; tools are detected automatically and appear for Louis.
4. Done — Louis can use the new tools (with approval).

> 💡 **Tip for Docker operation:** If Louis runs in the Docker container and the external MCP server is **on the host machine** (e.g. `localhost:9000`), then `localhost` in the Louis container is **not** the host — the container only reaches the host via `http://host.docker.internal:PORT`. Addresses starting with `localhost:` are otherwise not found (tool detection finds 0 tools).

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Roles at a glance

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│ EXTERNAL MCP CLIENTS         │        │ EXTERNAL MCP SERVERS         │
│ Claude Desktop, Cursor,      │        │ Google Workspace, Jira,      │
│ Windsurf, Telegram Gateway   │        │ Filesystem, own services,    │
│ (Local REST API MCP)         │        │ Obsidian MCP (Tier 1)        │
└──────────────┬───────────────┘        └──────────────┬───────────────┘
               │ SSE / JSON-RPC 2.0                    │ STDIO / HTTP / SSE
               ▼                                       ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     LOUIS CRM EXPRESS SERVER                         │
│  MCP SERVER: /api/mcp/sse + /api/mcp/message (API key auth)          │
│  MCP CLIENT: McpClientEngine (Discovery, OAuth, Presets, Execution)  │
│  → Tools are available to Louis AI as mcp_<server>_<tool>            │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Louis CRM as MCP server

External clients can address CRM functions via natural language.

### Endpoints (`server.ts`)
| Endpoint | Purpose |
|---|---|
| `GET /api/mcp` / `POST /api/mcp` | JSON-RPC 2.0 (with API key via `mcpAuthMiddleware`) |
| `GET /api/mcp/sse` | SSE stream: `event: endpoint` + `sessionId`, keep-alive every 20 s |
| `POST /api/mcp/message?sessionId=…` | JSON-RPC methods: `initialize` (protocol 2024-11-05, `louis-crm-server`), `tools/list`, `tools/call` |
| `GET /api/mcp/oauth/callback` | OAuth callback for external server connection |

### Declared tools (selection)
| Tool | Function |
|---|---|
| `search_contacts` | Contact search (name, email, phone, city) |
| `crm_data_analyst` | Complex search & reporting queries (vector + SQL) |
| `create_invoice_draft` | Invoice draft (always `draft`) |
| `create_company_draft` / `create_contact_draft` | Drafts (approval required) |
| `chat_with_louis` | Contextual conversation with the ReAct agent |
| `clear_louis_chat` | Reset session context (data protection) |

> **Security:** External clients only ever create **drafts**; the final approval always lies with the user in the CRM.

## 3. Louis CRM as MCP client (McpClientEngine)

The client engine (`src/server/mcp/mcpClientEngine.ts`) connects Louis AI with external MCP servers:

### Data storage & connection management

Every server configuration is stored in `sys_mcp_external_servers` (managed via `mcpClientRouter` in `src/server/routers/mcpClient.ts`):

* `id_uuid` / `server_name` — identification
* `type` — `stdio` (command + args + env) or `sse`/`http` (url + headers)
* `transportConfig` — e.g. `npx -y @modelcontextprotocol/server-postgres …` or an HTTPS/SSE URL
* `enabled` — active/inactive
* `auth_token_encrypted` — access token, **AES-256-GCM encrypted** (secret from container env `LOUIS_SECRET_KEY`, magic `lv1:` — see `src/server/mcp/secretCrypto.ts`)

The Connection Manager (`src/server/mcp/`) controls the lifecycle (since the SDK rework 2026-08 via `src/server/mcp/sdkTransport.ts`/`src/server/mcp/serverLifecycle.ts` based on `@modelcontextprotocol/sdk` v1.30):
* **STDIO**: `child_process.spawn`, JSON-RPC 2.0 via STDIN/STDOUT, fail-safe restarts (`stderr: inherit`, hard timeouts via `Promise.race`)
* **HTTP/SSE**: streamable HTTP handshake + SSE parsing, HTTPS with self-signed certificates
* **Heartbeat**: periodic connectivity check; failure → "Offline" in the UI, without blocking the AI engine

### Server management, discovery & tool mapping

* **Server management** (`mcpClientRouter`): `listServers`, `createServer`, `updateServer`, `deleteServer`, `pingServer`
* **Tool discovery**: `discoverTools` → `tools/list` → cache; hot reload on changes (TTL cache with admin base set, chat profile filter runs on every call)
* **Namespace mapping**: normalized tool names `mcp_<server>_<tool>` (e.g. `mcp_google_gmail__e_mails_gmail_list_email_labels`) — `getToolByNormalizedName` matches **exactly first**, suffix fallback only if nothing matches exactly (prevents collisions for identical tool names across multiple servers)
* **Universal translator**: JSON schema → Gemini `FunctionDeclaration` or OpenAI-compatible tool formats
* **Compatibility fallback**: some Google packages (e.g. older mcp-gmail/server-gdrive versions) delivered `$schema` input schemas without `type`/`properties` — a raw compatibility fallback (raw JSON-RPC client) catches these cases. The calendar server `@cocal/google-calendar-mcp` (since 2.1.2) delivers complete schemas with `properties`.
* **OAuth**: `initiateOAuth` for protected servers (tokens in `sys_mcp_oauth_tokens`, refreshed by the server process itself)
* **Presets**: `getPresetsCatalog` + `installPreset` — 1-click integration of known servers (exactly the 8 approved presets; secured during development by a catalog guard)
* **Tool mappings** (`mcpExecutionRouter`): `executeDomainAction`, `listToolMappings`, `saveToolMapping`, `deleteToolMapping` — domain-based assignment of external tools
* **Execution**: `executeTool` → `tools/call` → result to the orchestrator (`result = { content }`, full MCP result)

### Security gateway
* **Orchestrator integration**: at chat start the orchestrator queries all active MCP clients and appends their functions to the system tools — external tools behave like native ones.
* **Read tools** (read-only): executable immediately.
* **Write/critical tools** (send_email, create_ticket, delete_file …): dispatch stops → approval request in the chat ("Louis would like to create the following Jira ticket … Allow / Reject").
* **Governance rules**: delete/write accesses follow the admin governance rules (e.g. block deletion); the audit log records all write accesses.
* **Admin management UI**: **"MCP connections"** tab in the admin panel — create/enable/disable/delete servers, connection status + error log, tool inspector with test button, presets, OAuth.

### Practical example

*"Create a Jira ticket for the faulty PDF layout."*

1. Louis AI recognizes the intent and selects `mcp_jira_create_issue`.
2. The security gateway stops the dispatch → approval card in the chat.
3. After consent the dispatcher executes `tools/call` against the Jira server.
4. The result is formatted and presented in the chat; the action lands in the audit log.

### MCP architecture files

| File | Function |
|---|---|
| `src/server/mcp/mcpServer.ts` | CRM as MCP server (SSE/JSON-RPC, API key auth) |
| `src/server/mcp/mcpClientEngine.ts` | Client engine (discovery, mapping, execution) |
| `src/server/mcp/sdkTransport.ts` | SDK transport (streamable HTTP/SSE/STDIO, `@modelcontextprotocol/sdk` v1.30) |
| `src/server/mcp/serverLifecycle.ts` | Server process lifecycle (spawn, health, restarts) |
| `src/server/mcp/secretCrypto.ts` | AES-256-GCM encryption of the access tokens (`lv1:`) |
| `src/server/mcp/chatProfiles.ts` | Chat profile tool filter (effective tool set per profile) |
| `src/server/mcp/presets.ts` | Preset catalog (8 approved templates) |
| `src/server/mcp/oauthHandler.ts` | OAuth flow for protected providers |
| `src/server/routers/mcpClient.ts` | tRPC: server management, presets, OAuth |
| `src/server/routers/mcpExecution.ts` | tRPC: domain actions, tool mappings |

## 4. Obsidian connection: Local REST API MCP plugin

Since 2026-08-16 the **Local REST API plugin** (coddingtonbear) is the Obsidian knowledge connection — the plugin is **itself an MCP server** (streamable HTTP). It works on the **vault currently open in Obsidian** (for the CRM: its own CRM vault with `Willkommen.md` + `_louis/`). No filesystem access, no path configuration in the code.

**Setup in Obsidian (one-time):**
1. Settings → Community plugins → install + enable **Local REST API**
2. Settings → Local REST API → set **"Binding host" to `0.0.0.0`** (otherwise unreachable for Docker containers — loopback)
3. Copy the **API key** (only the hex key, **without** the "Bearer " prefix)
4. Briefly disable/enable the plugin so that the server listens again (port **27124**, HTTPS with a self-signed certificate)

**Setup in Louis (Admin → Connections → Marketplace → "Obsidian Vault (Tier 1)")**:

| Field | Value |
|---|---|
| Obsidian MCP URL | `https://host.docker.internal:27124/mcp/` |
| Obsidian Local REST API Key | the hex key from step 3 |

**Tools (16):** `vault_list`, `vault_read`, `vault_write`, `vault_append`, `vault_patch`, `vault_delete`, `vault_move`, `vault_copy`, `vault_get_document_map`, `active_file_get_path`, `search_simple`, `search_query`, `tag_list`, `command_list`, `command_execute`, `open_file`.

### Examples (verified live 2026-08-16)

**Full-text search (`search_simple`)** — simple string:
```json
{ "query": "Projektnotizen" }
```

**Structured search (`search_query`)** — expects a **JsonLogic object** (not a string!):
```json
{ "query": { "in": ["tags", ["Projektnotizen"]] } }
```
⚠️ A simple string leads to `MCP error -32602: Expected object, received string at query`.

**Patch a section (`vault_patch`)** — `target` must be an **array** of heading texts (not a string!):
```json
{
  "path": "_louis/meine-notiz.md",
  "targetType": "heading",
  "target": ["Meine Überschrift"],
  "operation": "replace",
  "content": "Neuer Inhalt des Abschnitts"
}
```
⚠️ `target: "Meine Überschrift"` (string) is rejected: *"a heading target must be an array of heading texts, or null for the document root"*.

**Read file (`vault_read`)** — optionally with `scope`/`target`/`targetType` (e.g. reading only one section).

## 5. The Telegram Bot Gateway as MCP client

The daemon `services/telegram-bot-gate` connects to the MCP server via SSE at startup (`http://app:3000/api/mcp/sse`), queries the tools and brokers chat requests — simple searches directly, complex instructions via `chat_with_louis`. Details: [Telegram](telegram.md).

## 6. Security aspects & data sovereignty

* **Human-in-the-loop standard**: Entities created via MCP remain in status `draft`. No client can book finished invoices or send emails.
* **API key auth**: The server endpoint is protected by API key (`sys_mcp_api_keys`).
* **GDPR-compliant**: MCP traffic runs in the local Docker network or via trusted connections; no passing on to unauthorized clouds.
* **Vault governance**: Path sanitization (no path traversal, NUL bytes, absolute paths) at app and server level.

## 7. Connecting external MCP clients (e.g. Claude Desktop)

Claude Desktop configuration (`%APPDATA%\Claude\claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "louis-crm": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/client-sse", "http://localhost:3000/api/mcp/sse"]
    }
  }
}
```

After a restart, all registered Louis CRM tools are available to the AI.
