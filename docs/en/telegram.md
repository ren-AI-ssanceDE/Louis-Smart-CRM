# ✈️ Telegram Bot Gateway (Conversational Co-Pilot)

> 🇩🇪 **Deutsch:** [✈️ Telegram Bot Gateway (Conversational Co-Pilot)](../Readme%20Telegram.md)

> With the Telegram bot you control **Louis Smart CRM from your smartphone** — simply by chat, as if you were writing to a colleague. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (Plain English)

## What is this?

A **personal chatbot in your Telegram app** that is connected to your CRM. You write Louis a message — and he searches, creates or analyzes for you, always with your approval. Everything runs through your own installation; your data stays with you.

## Everyday examples

* 🔍 **Search:** *"Are there contacts in the city of Berlin?"* · *"Show me information about the company Acme Corp."*
* 🏢 **Create (as a draft):** *"Create a new company called Ren-AI-ssance GmbH in Munich with IBAN DE12…"* · *"Create a contact for Julia Sommer (julia@sommer.de)."*
* 🧾 **Invoices & revenue:** *"Who is currently in payment default?"* · *"How much net revenue did we have last month?"* · *"Write an invoice draft for Acme AG for 5 hours of consulting."*
* 🎤 **Voice messages:** you can also send Louis **voice messages** — he understands them (speech recognition) and works through them.
* ✅ **Approvals:** suggestions from Louis appear as cards — **accept or reject directly in the chat**.

## Setup in 4 steps (about 3 minutes)

1. **Create bot:** in Telegram go to **@BotFather** → `/newbot` → give a name (must end in `bot`, e.g. `LouisSmartCrm_bot`) → **copy the token** (a long password).
2. **Find your ID:** in Telegram go to **@userinfobot** → your numeric ID is shown → copy it.
3. **Enter in the CRM:** Admin → **"Telegram Settings"** → status **Active** → paste the bot token → enter your ID under "Allowed Telegram IDs" (separate multiple IDs with commas).
4. **Test:** **"Test Connection"** → you receive a test message → **Save**.

## Security — important to know

* **Only you can get access:** Telegram accounts that are not approved are blocked immediately ("Access denied"). The system is locked by default.
* **Everything is logged:** every action via Telegram ends up in the security log (audit log).
* **No unilateral action:** Louis only creates **drafts** — the final approval is always up to you.

---

# 🔧 Part 2 — For Developers (Technical Details)

## 1. Step-by-Step Setup (technical)

### Step 1: Create the bot in Telegram
1. Search Telegram for **`@BotFather`** (blue verification checkmark).
2. Send `/newbot`, assign a **display name** and a **username** (must end in `bot`, e.g. `LouisSmartCrm_bot`).
3. **IMPORTANT:** copy the issued **HTTP API Token** (e.g. `123456789:ABCdefGh...`).

### Step 2: Determine your own Telegram ID
1. Search for **`@userinfobot`** and start the chat.
2. The bot replies with your numeric **ID** (e.g. `987654321`).

### Step 3: Registration in the CRM (Admin → "Telegram Settings")
1. Set the gateway status to **Active**.
2. Paste the **Telegram Bot Token**.
3. Enter **Allowed Telegram IDs** — separate multiple IDs with commas (e.g. `987654321, 112233445`).

### Step 4: Test the connection and save
1. Click **"Test Connection"** → the CRM sends an encrypted test message to your smartphone.
2. After receiving it, click **"Save"** — the gateway is active.

## 2. Interaction & Conversational UI

Send `/start` or `hilfe` for a clickable overview. Thanks to the ReAct agent loop, no cryptic commands are needed:

* 🔍 **Search & find**: "Are there contacts in the city of Berlin?", "Show me information about the company Acme Corp."
* 🏢 **Companies & contacts (draft mode)**: "Create a new company called Ren-AI-ssance GmbH in Munich with IBAN DE12…", "Create a contact for Julia Sommer (julia@sommer.de)"
* 🧾 **Revenue & invoices**: "Who is currently in payment default?", "How much net revenue did we have last month?", "Write an invoice draft for Acme AG for 5 hours of software consulting"
* 🎤 **Voice messages**: audio messages (.ogg/Opus) are transcribed via Whisper STT and processed
* ✅ **Approvals**: proposed changes appear as approval cards — confirm or reject directly in the chat

## 3. Under the Hood: the Gateway as an MCP Client

The gateway is the reference client of the integrated MCP server:

1. **SSE connection**: on start it connects to `http://app:3000/api/mcp/sse`.
2. **Dynamic tool mapping**: it queries the available CRM tools via `tools/list`.
3. **Routing**: simple questions → directly to `search_contacts` etc.; complex instructions → `chat_with_louis` (ReAct loop in the backend).
4. **Result preparation**: responses are formatted for the Telegram surface.

## 4. Security Concept & GDPR

### Zero-Trust Access Control
Messages from Telegram accounts whose ID is not stored exactly in the allowlist are **blocked immediately** — the sender only gets "Access denied" and no CRM data leaks.

### Local-Only Transport
Transmission runs directly between your host/Docker container and the official Telegram API. No intermediaries, no cloud relays by the developers.

### Transparent Auditing
Every access initiated via Telegram, every query and every draft is recorded without gaps in the **audit log** of the CRM instance.

### Human-in-the-Loop
Entities created via Telegram remain **drafts** — final approval always lies with the signed-in user (in the chat or in the CRM approval center).
