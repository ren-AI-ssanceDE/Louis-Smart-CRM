// Louis UI-Plugin — Vorlage (UI-Plugin-SDK nach Agent-Vorbild).
//
// Verwendung:
//   1. Kopiere diese Datei in das Plugin-Verzeichnis (Standard: ./plugins,
//      im Container /app/plugins) und benenne sie z. B. nach deiner Plugin-ID.
//   2. Optional: lege ein Manifest <id>.manifest.json daneben ab (Name, Version,
//      Beschreibung, Capabilities, Areas, i18n-Bundles).
//   3. In Louis unter „Admin → UI-Plugins“ auf „Plugins suchen“ klicken,
//      das Plugin prüfen (Fähigkeiten + Herkunft), Consent erteilen, aktivieren.
//
// Ein Plugin importiert NUR den Louis-Plugin-SDK — nie DB-/Router-Code. Daten und
// Aktionen laufen ausschließlich über die bestehende MCP-Engine (ctx.callTool); ein Aufruf
// wird abgewiesen, wenn das Werkzeug für die Oberfläche nicht freigegeben ist. Aktivierte
// Plugins laufen mit vollem Code-Vertrauen (keine Sandbox); Sicherheit über Opt-in +
// Capability-Deklaration + Consent + Herkunft.
//
// CRM-Daten: Die CRM-eigenen Werkzeuge stehen unter dem Servernamen "Louis CRM" bereit
// (z. B. ctx.callTool("Louis CRM", "crm_list_invoices", { limit: 50 })). Lesen und Schreiben
// sind zwei getrennte Freigaben in den Erweiterungs-Einstellungen (Standard: Lesen frei,
// Schreiben gesperrt); zusaetzlich Aktivierung + Zustimmung der Erweiterung.

import { register, Card, Button, Input, useState, parseToolResult } from "louis-plugin-sdk";
import type { PluginComponentProps } from "louis-plugin-sdk";

// Die Komponente steht auf MODUL-EBENE und erhält den Kontext als Prop `ctx`.
// Das ist der Vertrag: ihre Identität bleibt stabil, auch wenn der Host häufig
// neu rendert. Hooks (useState/useEffect/…) gehören direkt in diese Komponente.
function Page({ ctx }: PluginComponentProps) {
  const [value, setValue] = useState("");

  return (
    <Card title={ctx.i18n.t("title")}>
      <Input value={value} onChange={setValue} placeholder={ctx.i18n.t("hint")} />
      <Button onClick={() => ctx.storage.set("letzter-wert", value)}>
        {ctx.i18n.t("saved")}
      </Button>
      {/* Daten + Aktionen ausschließlich über MCP:
          const res = await ctx.callTool("server", "tool", { ... });
          // res ist das content-Array [{ type: "text", text }] — keine Envelope.
          const data = parseToolResult(res); // Text oder geparstes JSON */}
    </Card>
  );
}

register({
  id: "mein-plugin", // eindeutig, lowercase, Bindestriche
  area: "page", // "page" | "dashboardCard" | "adminTab"
  title: "Mein Plugin",

  // Optional: statische Werte, die dem Plugin als ctx.data zur Verfuegung stehen.
  data: { hinweis: "Beispielwert" },

  i18n: {
    de: { title: "Mein Plugin", hint: "Text eingeben", saved: "Gespeichert" },
    en: { title: "My Plugin", hint: "Type something", saved: "Saved" }
  },

  // Die Kennung, die Area-Angabe und die Sprach-Bundles beschreiben das Plugin;
  // die eigentliche Fläche liefert `component` (Modul-Ebene, siehe oben).
  component: Page
});
