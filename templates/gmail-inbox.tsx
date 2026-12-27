// Beispiel-Plugin „Gmail-Posteingang“ (UI-Plugin-SDK nach Vorbild).
//
// Zeigt die letzten E-Mails über die bestehende Gmail-MCP-Anbindung — ohne direkten
// Gmail-/DB-Zugriff: alles läuft über ctx.callTool (MCP-Engine); ein Aufruf wird abgewiesen,
// wenn das Werkzeug für die Oberfläche nicht freigegeben ist.
//
// Installation:
//   1. Gmail-MCP-Server in Louis verbinden („Verbindungen“) und für die UI freigeben.
//   2. Diese Datei als `plugins/gmail-inbox.tsx` ablegen, daneben
//      `plugins/gmail-inbox.manifest.json` (siehe gmail-inbox.manifest.json).
//   3. Admin → UI-Plugins → „Plugins suchen“ → Fähigkeiten + Herkunft prüfen
//      → Consent erteilen → aktivieren.

import { register, Card, Button, useState, useEffect } from "louis-plugin-sdk";
import type { PluginComponentProps } from "louis-plugin-sdk";

// Komponente auf MODUL-EBENE: erhält den Kontext als Prop `ctx`, behält damit ihre
// Identität über Host-Renders hinweg. Hooks stehen direkt in dieser Komponente.
// Ein Eintrag der Werkzeug-Antwort, wie ihn die Oberfläche braucht.
type MailRecord = { text?: string };

function Inbox({ ctx }: PluginComponentProps) {
  const [messages, setMessages] = useState<MailRecord[]>([]);
  const [error, setError] = useState(false);

  const load = async () => {
    setError(false);
    try {
      // Server- und Tool-Namen müssen zu den verbundenen MCP-Tools passen.
      // gmail_list_emails verlangt ein Pflicht-Argument "query" (Gmail-Suchbegriff).
      const res = await ctx.callTool("Google Gmail (E-Mails)", "gmail_list_emails", { query: "is:unread", maxResults: 10 });
      // ctx.callTool liefert das content-Array [{ type: "text", text }] — keine Envelope.
      // Strukturierte Antworten mit parseToolResult(res) zu Text/JSON normalisieren.
      const list: unknown[] = Array.isArray(res) ? res : [];
      setMessages(list.filter((item): item is MailRecord => typeof item === "object" && item !== null));
    } catch {
      setError(true);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <Card title={ctx.i18n.t("title")}>
      <Button onClick={load}>{ctx.i18n.t("refresh")}</Button>
      {error ? (
        <div>{ctx.i18n.t("error")}</div>
      ) : messages.length === 0 ? (
        <div>{ctx.i18n.t("empty")}</div>
      ) : (
        messages.map((m, i) => <div key={i}>{typeof m?.text === "string" ? m.text : ""}</div>)
      )}
    </Card>
  );
}

register({
  id: "gmail-inbox",
  area: "page",
  title: "Gmail Posteingang",

  i18n: {
    de: { title: "Gmail Posteingang", refresh: "Aktualisieren", empty: "Keine E-Mails gefunden.", error: "Abfrage fehlgeschlagen." },
    en: { title: "Gmail Inbox", refresh: "Refresh", empty: "No emails found.", error: "Fetch failed." }
  },

  component: Inbox
});
