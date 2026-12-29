# 🧠 Council Engine — Multi-Model Consensus

> 🇩🇪 **Deutsch:** [🧠 Council Engine — Multi-Model-Konsens](../Readme%20Council%20Engine.md)

> The Council Engine is an **"AI panel of experts"**: several AI models (or roles) discuss an important question and give you a balanced recommendation. Last updated: December 2026.

---

# 🧑‍💼 Part 1 — For Users (plain language)

## What is the Council?

Imagine gathering a **panel of experts** for a difficult decision — a finance expert, a data protection auditor, a strategist. Each of them looks at the topic from their own perspective, they exchange arguments, and at the end there is a shared recommendation.

That is exactly what the Council Engine does — just with AI models as participants.

## When is the Council useful?

For **important, multi-layered decisions** where a single AI answer would not be enough, e.g.:

* "Should we extend the payment terms for A-customers to 30 days?"
* "Is our dunning process GDPR-compliant?"
* "Which pricing strategy fits our customer portfolio?"

## How does it work?

1. **Define the topic** — you formulate the question.
2. **Choose the mode**:
   * **Role mode:** one model takes on several roles (finance, GDPR, strategy) and answers from each perspective.
   * **Multi-model mode:** different AI models (e.g. Gemini + GPT + Claude) discuss with each other.
3. **The debate runs automatically:** in each round all participants have their say, then a vote is taken.
4. **Consensus report:** at the end a "chairman" condenses everything into a **clear recommendation**.

## Good to know

* **No decision is applied automatically.** The Council only provides a recommendation — you decide.
* **Your data stays in the system** — sessions are stored in an audit-proof way (audit).
* Which models can be selected (which providers are allowed at all) is set in your admin configuration.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Concept

* **Multi-role mode**: one model takes on several roles (e.g. finance expert, GDPR auditor, strategy analyst) and analyses a question from different angles.
* **Multi-model mode**: different providers/models (Gemini, GPT-4, Claude, Llama — depending on configuration) debate each other.
* **Flow**: each round → all participants have their say → vote → synthesis of a **consensus report** (chairman system prompt).
* **Fallback**: `council.session_degraded_fallback` event if a model fails (can be used as a workflow trigger).

## 2. Data model & configuration

* **Roles**: `CANONICAL_COUNCIL_ROLES` (finance expert, GDPR auditor, strategy analyst …) with their own system prompts
* **Sessions** (`CouncilSessionSchema`): `topic`, `mode` (`multi-role | multi-model`), `status` (`draft | active | completed`), `maxRounds`, `currentRound`, `participants`, `finalConclusion`
* **Participants** (`CouncilParticipantSchema`): `providerId`, `modelId`, `systemPrompt`, `temperature`, `roleId`
* **Settings**: `CouncilSettingsSchema` — configurable in the admin area (`CouncilSettingsTab`)
* **Storage**: `council_sessions` / `council_messages` (PostgreSQL + fallback store)

## 3. API & flow

* **Router**: `src/server/routers/council.ts` (session CRUD, `executeCouncilStep`, configuration)
* **Engine**: `src/server/council/councilEngine.ts` (round control, voting, synthesis)
* **Multi-model client**: `src/server/council/multiModelClient.ts` (provider abstraction: Gemini, OpenAI-compatible, local)
* **Frontend**: `src/pages/Council.tsx` — overview, session control, result display

### Typical flow
1. Define the question/topic + choose the mode (e.g. "Should we extend the payment terms for A-customers to 30 days?")
2. Configure the participants (roles or models)
3. Rounds run automatically: statement → rebuttal → vote
4. The chairman synthesises the **final consensus report** with a recommendation

## 4. Integration

* **Workflows**: `council.session_degraded_fallback` can be used as a trigger event.
* **Audit**: council sessions are logged in an audit-proof way.
* **GDPR**: all data stays in your own instance; no disclosure to third parties (provider selection is an admin matter).
