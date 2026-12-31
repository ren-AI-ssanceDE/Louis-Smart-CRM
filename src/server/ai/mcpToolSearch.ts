// ---------------------------------------------------------------------------
// MCP-Tool-Suche + Basis-Set (Parität: MCP-Tools on-demand laden).
// Reine, leichtgewichtige Funktionen ohne schwere Importe (kein DB-/MCP-/LLM-Bezug).
//
// searchMcpTools: matcht ein Stichwort über normalized_tool_name (höchste
// Gewichtung), original_tool_name und description (niedrigste).
// - Tokenisierung: Mehrwort-Queries werden in Wörter zerlegt, JEDES Wort scored —
//   sonst matcht "open meteo weather forecast" nie (ganzer Satz als Substring).
// - Synonyme: deutsche Domain-Begriffe (wetter, termin, kalender, mail …) werden
//   auf die englischen Tool-Namen gemappt ("wetter" → "weather").
// Deterministisch sortiert (Score, dann Name) — dadurch stabil und testbar.
//
// DEFAULT_MCP_BASE_TOOL_NAMES: das „kleine Lese-Basis"-Default — Tools, die ohne
// vorherige Suche nativ deklariert werden, damit einfache Leseanfragen sofort
// klappen. Ist reiner Produktinhalt (Vorbelegung), überschreibbar über die
// Admin-Konfiguration.
// ---------------------------------------------------------------------------

export interface McpToolSummary {
  normalized_tool_name: string;
  description?: string | null;
  original_tool_name: string;
}

export const DEFAULT_MCP_BASE_TOOL_NAMES: readonly string[] = [
  "mcp_google_gmail__e_mails_gmail_list_emails",
  "mcp_google_gmail__e_mails_gmail_read_email",
  "mcp_google_kalender_list_events",
  "mcp_google_workspace__drive__docs__sheets_search"
];

// Deutsche Domain-Begriffe → englische Tool-Namen (MCP-Tools sind englisch benannt).
const SYNONYMS: Record<string, string[]> = {
  wetter: ["weather"],
  weather: ["wetter"],
  termin: ["event", "calendar"],
  termine: ["event", "calendar"],
  kalender: ["calendar", "event"],
  mail: ["email", "gmail"],
  mails: ["email", "gmail"],
  email: ["mail", "gmail"],
  postfach: ["email", "gmail"],
  datei: ["file", "vault", "drive"],
  dokument: ["file", "vault", "drive"],
  notiz: ["note", "vault"]
};

function tokenizeQuery(query: string): string[] {
  const base = (query || "")
    .toLowerCase()
    .split(/[^a-z0-9äöüß]+/)
    .filter((w) => w.length >= 3);
  const expanded = new Set<string>();
  for (const w of base) {
    expanded.add(w);
    const syns = SYNONYMS[w];
    if (syns) for (const s of syns) expanded.add(s);
  }
  return [...expanded];
}

export function searchMcpTools(
  query: string,
  tools: McpToolSummary[],
  limit = 20
): McpToolSummary[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];
  const scored = tools
    .map((t) => {
      const name = t.normalized_tool_name.toLowerCase();
      const desc = (t.description || "").toLowerCase();
      const orig = (t.original_tool_name || "").toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (name.includes(tok)) score += 3;
        if (orig.includes(tok)) score += 2;
        if (desc.includes(tok)) score += 1;
      }
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.t.normalized_tool_name.localeCompare(b.t.normalized_tool_name)
    );
  return scored.slice(0, limit).map((x) => x.t);
}
