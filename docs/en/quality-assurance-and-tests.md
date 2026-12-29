# Quality Assurance & Tests

> 🇩🇪 **Deutsch:** [Qualitätssicherung & Tests](../Readme%20Qualit%C3%A4tssicherung%20%26%20Tests.md)

> Public short version — the full internal QA processes and test scripts are **not** part of the public repository.

## Quality approach

Louis Smart CRM is safeguarded at several levels throughout the development process:

| Level | What is checked |
|---|---|
| **TypeScript lint** | `tsc --noEmit` (strict typing, no `any`) |
| **Project rules** | Automated rules in the development process: no hard-coded UI texts (mandatory i18n DE/EN), protection of critical system files, additive migrations — as a pre-commit hook |
| **Unit/integration tests** | Vitest, Node environment, without a real DB (fallback store) — routers, schemas, auth, workflows, MCP tools |
| **Mutation testing** | Stryker measures whether the tests really catch injected faults (mutation score; continuously rising gate) |
| **End-to-end tests** | Playwright — hermetic (fallback server), against the disposable test stack (own test DB, QA fixtures) and live against the Docker stack |
| **AI scenario tests** | Scenarios with real model responses run in the nightly regression against the live stack; daily CI checks the deterministic E2E levels (hermetic + disposable test stack) |
| **Full MCP test** | All catalog tools + prompts against the running stack; external MCP servers (e.g. Google Workspace, Obsidian) only against self-created QA data |
| **ZUGFeRD validation** | Generated e-invoices are checked against EN 16931 (Mustang) and PDF/A-3b |
| **Continuous integration** | GitHub Actions (cloud) on every push: project rules + lint + unit + mutation score + E2E (hermetic + test stack) |
| **Nightly regression** | Full suite against the live stack, automatic notification only on errors |
| **Fresh start test** | Complete Docker rebuild without cache → health → smoke test |

## Data protection in tests

QA scenarios run exclusively with **synthetic test data** (generic test company, "Test Testkunde") — never with real contacts or companies. All test data, keys and artifacts are completely removed after verification.

## Release gates

Before every release: lint + project rules + build + full test suite + live verification + backup before DB migrations. The results are documented per release (see `CHANGELOG.md`).
