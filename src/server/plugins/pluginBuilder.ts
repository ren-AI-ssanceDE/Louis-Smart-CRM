// src/server/plugins/pluginBuilder.ts
// UI-Plugin-Builder-Agent — Generierungsfunktion.
// Erzeugt aus einer natürlichen Beschreibung Plugin-Code (TSX) + Manifest.
// REINE Generierungsfunktion: KEIN Dateisystem-Write, KEIN DB-Write — der Router
// (uiPlugins.ts) übernimmt FS-Write + Registry-Upsert (Re-Verifikation B1).

import { localModelClient } from "../ai/localModelClient.js";
import { compilePluginSource } from "./pluginCompiler.js";
import { validateManifest, PluginManifest, UiPluginArea } from "./pluginRegistry.js";
// Werkzeugverzeichnis kommt aus EINER gemeinsamen Quelle.
import { listPluginToolsForUi, type PluginToolInfo } from "./pluginToolCatalog.js";

export type BuilderToolInfo = PluginToolInfo;

export interface PluginBuildResult {
  manifest: PluginManifest;
  source: string;
}

export interface BuilderCoverage {
  ok: boolean;
  missing: string[];
}

// Die Beschreibung laesst sich mit keiner verfuegbaren Datenquelle erfuellen.
// Der Router bricht damit ab, ohne etwas zu speichern; die Flaeche zeigt eine Warnung.
export class PluginNotFeasibleError extends Error {
  readonly missing: string[];
  constructor(missing: string[]) {
    super("Die Beschreibung ist mit den verfuegbaren Datenquellen nicht erfuellbar.");
    this.name = "PluginNotFeasibleError";
    this.missing = missing;
  }
}

const COVERAGE_RULE = `## Datenquelle pruefen (Pflicht)
- Pruefe ZUERST, ob eine der aufgefuehrten Datenquellen (Server/Werkzeug) die Beschreibung fachlich erfuellt.
- Erfuellt KEINE Quelle die Beschreibung, setze im JSON "coverage": { "ok": false, "missing": ["Stichwort", "..."] } und baue KEINE Ersatzloesung mit einer anderen Quelle.
- Sonst "coverage": { "ok": true, "missing": [] }.
- Verwende NIEMALS eine Quelle mit anderem Zweck als Ersatz (z. B. eine E-Mail-Suche fuer Rechnungen, wenn eine Rechnungsquelle aufgefuehrt ist).`;

const BUILDER_AREAS: UiPluginArea[] = ["page", "dashboardCard", "adminTab"];
const MAX_ATTEMPTS = 3; // 1 Hauptlauf + 2 Auto-Fix-Retries

// P3: extrahiert deterministisch die MCP-Tools aus ctx.callTool("server", "tool", …)-Aufrufen
// und bildet sie auf das Capability-Format "mcp:<server>:<tool>" ab.
export function extractCapabilities(source: string): string[] {
  const found = new Set<string>();
  const regex = /callTool\(\s*["'`]([^"'`]+)["'`]\s*,\s*["'`]([^"'`]+)["'`]/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(source)) !== null) {
    found.add(`mcp:${m[1]}:${m[2]}`);
  }
  return Array.from(found).sort();
}

function mergeCapabilities(declared: string[], extracted: string[]): string[] {
  return Array.from(new Set([...declared, ...extracted])).sort();
}

export function buildSystemInstruction(area: UiPluginArea): string {
  return `
Du bist der Louis-UI-Plugin-Builder. Du erzeugst ein sofort lauffähiges Louis-CRM-UI-Plugin als
EIN valides JSON-Objekt (keine Markdown-Backticks, keine Erklärung außerhalb des JSON).

## Harte Regeln für den generierten Code
- Der Code importiert AUSSCHLIESSLICH aus "louis-plugin-sdk" — nie DB-, Router- oder React-Importe.
- Verfuegbare SDK-Exporte:
  - register(def) — das Plugin registrieren.
  - Komponenten: Button, Card, Input, Select, Badge, TextArea, Stack, Grid, Table, Tabs, Modal.
  - Hooks: useState, useEffect, useCallback, useMemo, useRef sowie Fragment.
  - parseToolResult(content) — normalisiert das MCP-Ergebnis (content-Array) zu Text bzw. geparstem JSON.
  - parseTextRecords(text) — zerlegt eine Klartext-Antwort (Blöcke aus "Key: Wert", durch Leerzeile
    getrennt) in Datensätze: { records: Record<string,string>[], remainder: string }.
- register(def) Struktur: { id, area, title, i18n: { de: {...}, en: {...} }, data: {...}, component }.
  Das Feld data ist optional und steht dem Plugin als ctx.data zur Verfuegung (statische Werte, keine Funktionen).
- component MUSS eine auf MODUL-EBENE definierte Komponente sein, die { ctx } als Prop erhaelt:
  function Page({ ctx }) { ... } — die Hooks (useState, useEffect, ...) stehen direkt in dieser
  Komponente. Eine innerhalb von register oder einer anderen Funktion definierte Komponente ist
  NICHT zulaessig, weil ihre Identitaet bei jedem Host-Render neu entsteht und der Zustand der
  Flaeche dabei verloren geht; sie gehoert deshalb auf Modulebene.
- ctx-Oberflaeche: ctx.callTool(server, tool, args) -> Promise<content-Array> — liefert bei Erfolg NUR das
  MCP-content-Array [{ type: "text", text }] (KEINE Envelope mit success/result/error!); bei Fehlern WIRFT
  es (immer try/catch + generische Fehlermeldung anzeigen). ctx.tools.list() liefert die
  freigegebenen Werkzeuge (Servername, Werkzeugname, Beschreibung, Pflichtfelder) — keine festen
  Namen raten. ctx.storage.get(key)/set(key,value)/remove(key)/list() (persistent, pro Plugin,
  optional mit Groessengrenze), ctx.i18n.t(key, params), ctx.host.notify(message).
- Vernetzung: ctx.host.navigate(ziel, params) oeffnet einen Datensatz, ohne die Flaeche neu aufzubauen.
  Ziele: dashboard, companies, contacts, invoices, offers, kanban, council und vorhandene Plugin-Seiten
  ("plugin:<id>"). Parameter sind Text: { id } fuer Rechnung/Angebot/Firma/Kontakt/Ratssitzung,
  { board } oder { card } fuer Kanban. Der Admin-Bereich ist NICHT erreichbar. Auf einer eigenen Seite
  stehen die Parameter als ctx.host.params (z. B. ctx.host.params.id).
- Ergebnis-Interpretation: const data = parseToolResult(await ctx.callTool(...)); — liefert den
  konkatenierten Text; ist der Text valides JSON, das geparste Objekt/Array. Fuer strukturierte
  (JSON-)Antworten IMMER parseToolResult verwenden, nie selbst JSON.parse auf einer Envelope.
- i18n: alle sichtbaren Texte ueber ctx.i18n.t mit de/en-Bundles in register({ i18n }).
  Platzhalter stehen in DOPPELTEN Klammern, z. B. "Aktualisiert: {{time}}" mit t("updatedAt", { time }) —
  einfache Klammern werden nicht ersetzt und erscheinen woertlich in der Oberflaeche.
- Kein window.confirm/alert; Fehler als generische UI-Meldung anzeigen.
- Alle sichtbaren Texte auf Deutsch (de) UND Englisch (en).
- Array-Parameter: Parameter, die im Werkzeugverzeichnis als „Array-Parameter" markiert sind,
  IMMER als Array uebergeben (z. B. current: ["temperature_2m", "weather_code"]). Ein
  kommagetrennter String (current: "temperature_2m,weather_code") ist FALSCH und wird vom
  Server abgelehnt.

## Antwortformat der MCP-Tools (Pflicht)

MCP-Tools antworten entweder mit JSON ODER mit reinem Klartext. Beide Antwortklassen muessen
beherrscht werden; ein Parser darf nie von einem geratenen Format ausgehen.

- Auswerte-Kette, immer in dieser Reihenfolge:
  const data = parseToolResult(await ctx.callTool("Server", "tool", { ... }));
  if (typeof data === "string") { const { records } = parseTextRecords(data); }
  Ist der Text valides JSON, liefert parseToolResult bereits Objekt/Array — dann NICHT zusaetzlich
  parseTextRecords aufrufen.
- Felder ausschliesslich aus den Feldern lesen, die in den records tatsaechlich vorkommen (Feldname
  plus Liste moeglicher Alternativen). Erwarte NIE ein festes Vokabular und keinen festen Container-Key.
- Verboten: geratene JSON-Container-Keys (messages/emails/items/data/...) als Primaerformat annehmen;
  mehrere Blind-Aufrufe mit geratenen Query-Varianten; Fehler stillschweigend verschlucken.
- "Leer" ist NICHT "Fehler": records.length === 0 ist eine gueltige Antwort und wird als leerer
  Zustand mit Hinweis dargestellt — kein Fehlertext, kein erneuter Aufruf mit anderen Argumenten.
- Fehlerfall ist ausschliesslich der geworfene Aufruf (try/catch) → generische UI-Meldung.

## Vorlage (kanonisches Muster)
import { register, Card, Button, Input, useState } from "louis-plugin-sdk";

function Page({ ctx }) {
  const [value, setValue] = useState("");
  return (
    <Card title={ctx.i18n.t("title")}>
      <Input value={value} onChange={setValue} placeholder="..." />
      <Button onClick={() => { /* ctx.callTool("Server", "tool", { ... }) */ }}>OK</Button>
    </Card>
  );
}

register({
  id: "mein-plugin",
  area: "${area}",
  title: "Mein Plugin",
  i18n: {
    de: { title: "Mein Plugin" },
    en: { title: "My Plugin" }
  },
  component: Page
});

${COVERAGE_RULE}

## MCP-Tools (fuer ctx.callTool)
Nutze AUSSCHLIESSLICH diese realen Server-/Tool-Namen und beachte Pflicht-Argumente.
`.trim();
}

export function buildToolsSection(tools: BuilderToolInfo[]): string {
  if (tools.length === 0) {
    return "Keine MCP-Tools verfügbar. Nutze ausschließlich ctx.storage/ctx.host für UI-Logik ohne Datenabruf.";
  }
  return tools
    .map((t) => {
      const req = t.required_args.length > 0 ? ` [Pflicht: ${t.required_args.join(", ")}]` : "";
      const arr = t.array_args.length > 0 ? ` [Array-Parameter: ${t.array_args.join(", ")}]` : "";
      const desc = t.description ? ` — ${t.description}` : "";
      return `- Server "${t.server_name}" · Tool "${t.tool_name}"${req}${arr}${desc}`;
    })
    .join("\n");
}

function buildUserPrompt(prompt: string, area: UiPluginArea, tools: BuilderToolInfo[]): string {
  return `
Erstelle ein UI-Plugin (Area "${area}") fuer diese Beschreibung:

"${prompt}"

${buildToolsSection(tools)}

Antworte mit exakt diesem JSON-Objekt (source = der komplette Plugin-Code als String):
{
  "id": "kebab-case-id (lowercase, Bindestriche, max 80 Zeichen)",
  "name": "Anzeigename",
  "version": "1.0.0",
  "description": "Kurzbeschreibung",
  "capabilities": ["mcp:Server-Name:tool-name", "..."],
  "coverage": { "ok": true, "missing": [] },
  "area": "${area}",
  "source": "import { ... } from \\"louis-plugin-sdk\\"; ..."
}
`.trim();
}

// Extrahiert robust ein JSON-Objekt aus dem LLM-Text (Markdown-Block, Direkt-Parse,
// dann führendes Objekt per Klammer-Scanner mit String-Escape-Respekt).
function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch && fenceMatch[1] ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed: unknown = JSON.parse(candidate);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // weiter mit Scanner
  }

  const start = candidate.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(candidate.slice(start, i + 1));
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return parsed as Record<string, unknown>;
          }
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export interface ParsedGeneratedResult {
  manifest: PluginManifest;
  source: string;
  coverage: BuilderCoverage;
}

export function parseGeneratedResult(text: string): ParsedGeneratedResult | null {
  const obj = extractJsonObject(text);
  if (!obj) return null;

  const source = typeof obj.source === "string" ? obj.source.trim() : "";
  if (!source) return null;

  // coverage ist Pflicht — fehlt es oder ist es falsch geformt, ist der Versuch
  // ungueltig (der Retry-Hinweis fordert das Feld an).
  const rawCoverage = obj.coverage;
  if (!rawCoverage || typeof rawCoverage !== "object" || Array.isArray(rawCoverage)) return null;
  const cov = rawCoverage as Record<string, unknown>;
  if (typeof cov.ok !== "boolean") return null;
  const missing = Array.isArray(cov.missing)
    ? cov.missing.filter((m): m is string => typeof m === "string")
    : [];

  const rawManifest = {
    id: obj.id,
    name: obj.name,
    version: obj.version,
    description: obj.description,
    capabilities: obj.capabilities,
    area: obj.area,
    areas: obj.areas
  };
  const validation = validateManifest(rawManifest);
  if (!validation.ok) return null;

  return { manifest: validation.manifest, source, coverage: { ok: cov.ok, missing } };
}

// Jede deklarierte oder aus dem Code extrahierte Capability muss auf eine
// tatsaechlich aufgeführte Datenquelle zeigen. Grenze: erkennt nur String-Literale in
// callTool("...","..."); dynamisch gebaute Namen faengt der Aufrufpfad zur Laufzeit ab.
function unknownCapabilities(capabilities: string[], tools: BuilderToolInfo[]): string[] {
  const known = new Set(tools.map((t) => `mcp:${t.server_name}:${t.tool_name}`));
  return capabilities.filter((c) => !known.has(c));
}

// Generiert Plugin-Code + Manifest aus einer Beschreibung. Wirft bei endgültigem
// Fehlschlag (nach Auto-Fix-Retries) einen Error mit klarer Meldung.
export async function generatePluginSource(
  tenantId: string,
  prompt: string,
  area: UiPluginArea
): Promise<PluginBuildResult> {
  const tools = await listPluginToolsForUi(tenantId);
  const systemInstruction = buildSystemInstruction(area);
  const basePrompt = buildUserPrompt(prompt, area, tools);

  let lastError = "Keine Antwort";
  let lastPayload: { manifest: PluginManifest; source: string } | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let userPrompt = basePrompt;
    if (attempt > 1 && lastPayload) {
      userPrompt = `${basePrompt}\n\nVorheriger Versuch war fehlerhaft. Korrigiere NUR den Fehler, behalte die Struktur bei.\nFehler: ${lastError}\nVorheriger Code (falls vorhanden):\n\`\`\`\n${lastPayload.source}\n\`\`\``;
    } else if (attempt > 1) {
      userPrompt = `${basePrompt}\n\nVorheriger Versuch lieferte kein gültiges JSON. Antworte ausschließlich mit dem geforderten JSON-Objekt.\nFehler: ${lastError}`;
    }

    let text: string;
    try {
      const res = await localModelClient.executeInference(tenantId, userPrompt, {
        jsonFormat: true,
        systemInstruction,
        temperature: 0.2
      });
      text = res.text || "";
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      continue;
    }

    const parsed = parseGeneratedResult(text);
    if (!parsed) {
      lastError = "Antwort war kein gültiges JSON mit den Feldern id/name/source/coverage.";
      continue;
    }
    // Keine passende Datenquelle — sofort abbrechen, keine Ersatzquelle, kein Retry.
    if (!parsed.coverage.ok) {
      throw new PluginNotFeasibleError(parsed.coverage.missing);
    }

    const compiled = await compilePluginSource(parsed.source, `${parsed.manifest.id}.tsx`);
    if (compiled.error) {
      lastError = `Compile-Fehler: ${compiled.error}`;
      lastPayload = parsed;
      continue;
    }

    // P3: Capabilities deterministisch aus den ctx.callTool-Aufrufen ableiten (Merge mit LLM-Deklaration).
    const capabilities = mergeCapabilities(parsed.manifest.capabilities, extractCapabilities(parsed.source));
    // Jede Capability muss auf eine aufgeführte Datenquelle zeigen.
    const unknown = unknownCapabilities(capabilities, tools);
    if (unknown.length > 0) {
      lastError = `Unbekannte Datenquelle(n): ${unknown.join(", ")}. Erlaubt sind nur die aufgeführten Server/Tools.`;
      lastPayload = parsed;
      continue;
    }
    return { manifest: { ...parsed.manifest, capabilities }, source: parsed.source };
  }

  throw new Error(`Plugin-Generierung fehlgeschlagen: ${lastError}`);
}

// Agent-Edit bestehender Plugins — überarbeitet eine bestehende Plugin-Quelle
// anhand einer natürlichen Änderungsanweisung (voller Rewrite, id/area fixiert).
export function buildEditSystemInstruction(current: PluginManifest): string {
  const area = current.area ?? current.areas[0] ?? "keine";
  return `
Du bist der Louis-UI-Plugin-Builder. Du überarbeitest ein BESTEHENDES, lauffähiges Louis-CRM-UI-Plugin
nach einer Änderungsanweisung und gibst das Ergebnis (vollständiger, überarbeiteter Code) als EIN
valides JSON-Objekt zurück (keine Markdown-Backticks, keine Erklärung außerhalb des JSON).

## Harte Regeln
- Behalte die id "${current.id}" UNVERÄNDERT bei (eine andere id wird abgelehnt).
- Behalte den Bereich "${area}" bei, sofern die Anweisung nichts anderes verlangt.
- Der Code importiert AUSSCHLIESSLICH aus "louis-plugin-sdk" — nie DB-, Router- oder React-Importe.
- Verfügbare SDK-Exporte: register, Komponenten (Button, Card, Input, Select, Badge, TextArea,
  Stack, Grid, Table, Tabs, Modal), Hooks (useState, useEffect, useCallback, useMemo, useRef,
  Fragment), parseToolResult(content), parseTextRecords(text).
- component MUSS eine auf MODUL-EBENE definierte Komponente sein, die { ctx } als Prop erhält
  (Hooks stehen direkt in dieser Komponente); eine innerhalb von register definierte Komponente
  ist NICHT zulässig, weil ihre Identität bei jedem Host-Render neu entsteht und der Zustand
  verloren geht.
- ctx.callTool(server, tool, args) liefert bei Erfolg NUR das MCP-content-Array; bei Fehlern WIRFT es.
  Ergebnis mit parseToolResult(content) normalisieren. ctx.storage.get/set, ctx.i18n.t, ctx.host.
- Antwortformat (Pflicht): const data = parseToolResult(await ctx.callTool(…)); ist data ein String,
  mit parseTextRecords(data) in Datensaetze zerlegen und Felder nur aus den tatsaechlich vorhandenen
  Record-Feldern lesen — NIE geratene JSON-Container-Keys (messages/emails/items/data/…) als
  Primaerformat, NIE mehrere Blind-Aufrufe mit geratenen Query-Varianten, Fehler nie verschlucken.
  records.length === 0 ist eine gueltige leere Antwort (leerer Zustand mit Hinweis), KEIN Fehler.
- i18n: alle sichtbaren Texte über ctx.i18n.t mit de/en-Bundles in register({ i18n }).
- Kein window.confirm/alert; Fehler als generische UI-Meldung anzeigen.
- Alle sichtbaren Texte auf Deutsch (de) UND Englisch (en).
- Array-Parameter: Parameter, die im Werkzeugverzeichnis als „Array-Parameter" markiert sind,
  IMMER als Array uebergeben (z. B. current: ["temperature_2m", "weather_code"]). Ein
  kommagetrennter String (current: "temperature_2m,weather_code") ist FALSCH und wird vom
  Server abgelehnt.
${COVERAGE_RULE}
`.trim();
}

function buildEditUserPrompt(
  current: PluginManifest,
  currentSource: string,
  prompt: string,
  tools: BuilderToolInfo[]
): string {
  const areaLabel = current.area ?? current.areas[0] ?? "keine";
  return `
Überarbeite das folgende BESTEHENDE UI-Plugin gemäß dieser Anweisung:

"${prompt}"

## Aktuelles Manifest
- id: ${current.id}
- name: ${current.name}
- version: ${current.version}
- description: ${current.description ?? ""}
- capabilities: ${current.capabilities.join(", ") || "keine"}
- area: ${areaLabel}

## Aktueller Code
\`\`\`tsx
${currentSource}
\`\`\`

${buildToolsSection(tools)}

Antworte mit exakt diesem JSON-Objekt:
- "id": der unveränderte Wert "${current.id}"
- "name": Anzeigename (string)
- "version": semver (string)
- "description": Kurzbeschreibung (string oder null)
- "capabilities": Array von "mcp:<Server>:<Tool>"-Strings
- "coverage": { "ok": true, "missing": [] } (Pflicht; ok=false mit Stichworten, wenn keine aufgeführte Datenquelle die Anweisung erfüllen kann — dann keine Ersatzquelle bauen)
- "area": der Bereich als String ("page", "dashboardCard" oder "adminTab")
- "source": der komplette, überarbeitete Plugin-Code als EIN String
`.trim();
}

// Überarbeitet eine bestehende Plugin-Quelle. Wirft bei endgültigem Fehlschlag (nach
// Auto-Fix-Retries) einen Error. Die id darf sich nicht ändern.
export async function editPluginSource(
  tenantId: string,
  currentManifest: PluginManifest,
  currentSource: string,
  prompt: string
): Promise<PluginBuildResult> {
  const tools = await listPluginToolsForUi(tenantId);
  const systemInstruction = buildEditSystemInstruction(currentManifest);
  const basePrompt = buildEditUserPrompt(currentManifest, currentSource, prompt, tools);

  let lastError = "Keine Antwort";
  let lastPayload: { manifest: PluginManifest; source: string } | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let userPrompt = basePrompt;
    if (attempt > 1 && lastPayload) {
      userPrompt = `${basePrompt}\n\nVorheriger Versuch war fehlerhaft. Korrigiere NUR den Fehler, behalte die Struktur bei.\nFehler: ${lastError}\nVorheriger Code (falls vorhanden):\n\`\`\`\n${lastPayload.source}\n\`\`\``;
    } else if (attempt > 1) {
      userPrompt = `${basePrompt}\n\nVorheriger Versuch lieferte kein gültiges JSON. Antworte ausschließlich mit dem geforderten JSON-Objekt.\nFehler: ${lastError}`;
    }

    let text: string;
    try {
      const res = await localModelClient.executeInference(tenantId, userPrompt, {
        jsonFormat: true,
        systemInstruction,
        temperature: 0.2
      });
      text = res.text || "";
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      continue;
    }

    const parsed = parseGeneratedResult(text);
    if (!parsed) {
      lastError = "Antwort war kein gültiges JSON mit den Feldern id/name/source/coverage.";
      continue;
    }
    // Keine passende Datenquelle — sofort abbrechen, keine Ersatzquelle, kein Retry.
    if (!parsed.coverage.ok) {
      throw new PluginNotFeasibleError(parsed.coverage.missing);
    }

    if (parsed.manifest.id !== currentManifest.id) {
      lastError = `Das Plugin darf seine id nicht ändern (erwartet "${currentManifest.id}", geliefert "${parsed.manifest.id}").`;
      lastPayload = parsed;
      continue;
    }

    const compiled = await compilePluginSource(parsed.source, `${parsed.manifest.id}.tsx`);
    if (compiled.error) {
      lastError = `Compile-Fehler: ${compiled.error}`;
      lastPayload = parsed;
      continue;
    }

    const capabilities = mergeCapabilities(parsed.manifest.capabilities, extractCapabilities(parsed.source));
    // Jede Capability muss auf eine aufgeführte Datenquelle zeigen.
    const unknown = unknownCapabilities(capabilities, tools);
    if (unknown.length > 0) {
      lastError = `Unbekannte Datenquelle(n): ${unknown.join(", ")}. Erlaubt sind nur die aufgeführten Server/Tools.`;
      lastPayload = parsed;
      continue;
    }
    return { manifest: { ...parsed.manifest, capabilities }, source: parsed.source };
  }

  throw new Error(`Plugin-Bearbeitung fehlgeschlagen: ${lastError}`);
}
