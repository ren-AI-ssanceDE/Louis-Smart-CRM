// Ziele, die eine Plugin-Flaeche anspringen darf.
//
// Sieben Bereiche plus Plugin-Seiten. Der Admin-Bereich ist bewusst NICHT dabei: eine
// Plugin-Flaeche darf keine Administrationseinstellungen oeffnen. Unbekanntes bleibt folgenlos.

export const NAV_TARGETS = [
  "dashboard",
  "companies",
  "contacts",
  "invoices",
  "offers",
  "kanban",
  "council"
] as const;

export type NavTarget = (typeof NAV_TARGETS)[number];

export interface NavRequest {
  tab: string;
  params: Record<string, string>;
  seq: number;
}

// Nur Textwerte werden uebernommen: Parameter gehen an Plugin-Flaechen und in Ansichten,
// alles andere (Zahlen, Objekte, Funktionen) hat dort keine Bedeutung.
export function sanitizeNavParams(params: unknown): Record<string, string> {
  if (!params || typeof params !== "object") return {};
  const out: Record<string, string> = {};
  for (const [schluessel, wert] of Object.entries(params as Record<string, unknown>)) {
    if (typeof wert === "string") out[schluessel] = wert;
  }
  return out;
}

// Gibt das gepruefte Ziel zurueck oder null. `pluginIds` sind die aktuell vorhandenen
// Plugin-Seiten — eine Seite, die es nicht gibt, ist kein Ziel.
export function parseNavTarget(target: unknown, pluginIds: ReadonlySet<string>): string | null {
  if (typeof target !== "string" || target.length === 0) return null;
  if ((NAV_TARGETS as readonly string[]).includes(target)) return target;
  const praefix = "plugin:";
  if (target.startsWith(praefix)) {
    const id = target.slice(praefix.length);
    return id.length > 0 && pluginIds.has(id) ? target : null;
  }
  return null;
}

// `seq` zaehlt bei jeder Anfrage hoch, damit derselbe Datensatz erneut geoeffnet werden kann.
export function nextNavRequest(previous: NavRequest, target: string, params: unknown): NavRequest {
  return { tab: target, params: sanitizeNavParams(params), seq: previous.seq + 1 };
}
