<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png" />
    <img src="assets/logo.png" alt="Louis Smart CRM" width="420" />
  </picture>
</p>

<p align="center">
  <strong>Das selbst gehostete, KI-native CRM mit No-Code-UI-Plugin-Builder, nativem MCP-Support und deutscher E-Rechnung (ZUGFeRD / XRechnung).</strong>
</p>

<p align="center">
  <a href="https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM/releases/tag/2.2.2">v2.2.2</a> ·
  <a href="https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM/wiki">Dokumentation</a> ·
  <a href="docs/Readme%20UI-Plugin-SDK.md">Plugin-SDK</a> ·
  <a href="docs/hermes-integration.md">MCP-Leitfaden</a> ·
  <a href="README.md">English</a>
</p>

<br />

<p align="center">
  <img src="assets/hero-preview.png" alt="Louis Smart CRM — Vertriebspipeline" width="100%" />
</p>

<br />

Louis Smart CRM ist ein webbasiertes CRM für kleine Unternehmen, Freiberufler und
Solo-Selbstständige. Sie arbeiten über einen Chat statt über Formulare: Louis
versteht normale Sprache und führt die Aufgabe direkt im CRM aus — vom Anlegen
eines Kontakts bis zum Versand einer Rechnung. Es läuft auf Ihrem eigenen Rechner
oder Server: kein SaaS-Konto, keine Daten verlassen Ihre Infrastruktur.

## Funktionen

### Eigene Ansichten per Beschreibung bauen

Beschreiben Sie eine neue Seite, Dashboard-Kachel oder einen Admin-Tab in
natürlicher Sprache. Louis erzeugt das Plugin, zeigt die angeforderten
Fähigkeiten an und lässt es deaktiviert, bis Sie es ausdrücklich freigeben.

<img src="assets/feature-ui-plugins.png" alt="UI-Plugin-Builder und Plugin-Verwaltung" width="100%" />

### Chat-first, Human-in-the-Loop

Legen Sie Kontakte, Angebote, Rechnungen oder E-Mails per natürlicher Sprache an.
Jede schreibende Aktion beginnt als Entwurf — nichts wird gespeichert oder
versendet, bevor Sie freigeben.

<img src="assets/feature-chat-drafts.png" alt="Louis-AI-Chat mit Entwurfsfreigaben" width="100%" />

### Offen by Design — MCP-Server und -Client

42 CRM-Werkzeuge für Claude Desktop, Cursor oder jeden MCP-Client — und externe
MCP-Server wie Google Workspace oder Obsidian mit AES-256-GCM-verschlüsselten
OAuth-Tokens.

<img src="assets/feature-mcp.png" alt="MCP-Integrationen" width="100%" />

### Automatisierte Workflows und Council

Ereignisgesteuerte DAG-Workflows mit menschlichen Freigabe-Gates, Cron-Triggern
und Dry-Run-Simulation. Bei komplexen Entscheidungen diskutieren mehrere
KI-Modelle im Council.

<img src="assets/feature-workflows.png" alt="DAG-Workflow-Editor" width="100%" />

### Eingebaute deutsche E-Rechnung

Erzeugt konforme **ZUGFeRD 2.2+ / Factur-X (PDF/A-3b)**- und
**XRechnung 3.0**-Rechnungen out of the box — validiert nach EN 16931 /
Mustangproject.

<img src="assets/feature-invoicing.png" alt="Rechnungsliste mit ZUGFeRD-Compliance" width="100%" />

## Schnellstart

```bash
git clone https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM.git
cd Louis-Smart-CRM
cp .env.example .env   # starkes POSTGRES_PASSWORD setzen
docker compose up --build -d
```

<http://localhost:3000> öffnen und mit `admin@louis-crm.de` / `admin` anmelden
(Passwort nach dem ersten Login ändern).

> **Ohne Postgres testen:** `npm install && npm run dev` startet im lokalen
> JSON-Fallback-Modus.

## Tech-Stack

- **Frontend:** React 19, Vite, TypeScript (strict), Tailwind CSS v4, React Flow, i18n (DE / EN)
- **Backend:** Express, tRPC v11, Zod, PostgreSQL + `pgvector` (kein ORM)
- **KI & Sprache:** Gemini, OpenAI, Anthropic, Ollama, lokales Whisper STT

## Dokumentation

Die vollständigen Leitfäden liegen in [`docs/`](docs/README.md) (Deutsch) und in
[`docs/en/`](docs/en/README.md) (Englisch):

- [Installation & Deployment](docs/Readme%20Installation.md)
- [UI-Plugin-SDK](docs/Readme%20UI-Plugin-SDK.md)
- [MCP-Server & -Client](<docs/Readme%20Model%20Context%20Protocol%20(MCP).md>)
- [Anbindung eines KI-Agenten per MCP](docs/hermes-integration.md)
- [Sicherheit, GoBD & DSGVO](docs/Readme%20Sicherheit%2C%20Transparenz%20%26%20DSGVO-Compliance.md)
- [Release-Hinweise](docs/Releases.md)

## Lizenz

GPL-3.0 — siehe [LICENSE.md](LICENSE.md).
