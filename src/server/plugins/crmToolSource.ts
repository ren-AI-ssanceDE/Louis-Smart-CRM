// src/server/plugins/crmToolSource.ts
// CRM-eigene Werkzeuge als Datenquelle für UI-Plugins.
//
// Ein Plugin kennt nur Server- und Werkzeugnamen. Die CRM-eigenen Werkzeuge liegen im
// MCP-Anbieter-Katalog des CRM (MCP_TOOLS_CATALOG / MCP_TOOL_ACTIONS in mcpServer.ts) und
// erscheinen im Werkzeugverzeichnis der Oberfläche unter EINEM reservierten Servernamen.
//
// Zwei Gruppen, zwei Schalter: Der Administrator entscheidet getrennt, ob Erweiterungen
// CRM-Daten LESEN und ob sie sie SCHREIBEN dürfen. Gleiche Regel wie bei verbundenen
// MCP-Anbindungen: autorisiert wird über die Plugin-Freigabe (Aktivierung + Zustimmung)
// und den jeweiligen Schalter.
//
// EINE Quelle für Katalog, Ausführung und Namenssperre: isCrmPluginTool / die Gruppen-
// Prüfungen entscheiden über Sichtbarkeit im Verzeichnis UND Zulässigkeit beim Aufruf.

import { MCP_TOOLS_CATALOG, MCP_TOOL_ACTIONS } from "../mcp/mcpServer.js";
import type { PluginToolInfo } from "./pluginToolCatalog.js";

export const CRM_PLUGIN_SERVER_NAME = "Louis CRM";

export type CrmPluginToolMode = "read" | "write";

/** Ein externer MCP-Server darf den reservierten Namen nicht tragen (Kollisionsschutz). */
export function isReservedCrmServerName(name: string): boolean {
  return name.trim().toLowerCase() === CRM_PLUGIN_SERVER_NAME.toLowerCase();
}

function catalogEntry(name: string): { inputSchema?: unknown } | undefined {
  return (MCP_TOOLS_CATALOG as ReadonlyArray<{ name: string; inputSchema?: unknown }>).find(
    (entry) => entry.name === name
  );
}

function isActionTool(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(MCP_TOOL_ACTIONS, name);
}

/** Wahr nur für ein Werkzeug aus dem CRM-Katalog (fail-closed für alles andere). */
export function isCrmPluginTool(name: string): boolean {
  return catalogEntry(name) !== undefined;
}

/** Lesend = Katalog-Eintrag ohne Eintrag in MCP_TOOL_ACTIONS. */
export function isCrmPluginReadTool(name: string): boolean {
  return isCrmPluginTool(name) && !isActionTool(name);
}

/** Schreibend = Katalog-Eintrag mit Eintrag in MCP_TOOL_ACTIONS (create/update/delete/approve/send/run). */
export function isCrmPluginWriteTool(name: string): boolean {
  return isCrmPluginTool(name) && isActionTool(name);
}

export function crmPluginToolMode(name: string): CrmPluginToolMode | null {
  if (!isCrmPluginTool(name)) return null;
  return isActionTool(name) ? "write" : "read";
}

function toToolInfo(entry: unknown): PluginToolInfo {
  const raw = (entry ?? {}) as { name?: unknown; description?: unknown; inputSchema?: unknown };
  const schema =
    raw.inputSchema && typeof raw.inputSchema === "object"
      ? (raw.inputSchema as Record<string, unknown>)
      : {};
  const required = Array.isArray(schema.required)
    ? schema.required.filter((r): r is string => typeof r === "string")
    : [];
  const properties =
    schema.properties && typeof schema.properties === "object"
      ? (schema.properties as Record<string, unknown>)
      : {};
  const arrayArgs = Object.keys(properties).filter((key) => {
    const prop = properties[key];
    return (
      prop !== null &&
      typeof prop === "object" &&
      (prop as Record<string, unknown>).type === "array"
    );
  });
  return {
    server_name: CRM_PLUGIN_SERVER_NAME,
    tool_name: String(raw.name ?? ""),
    description: String(raw.description ?? ""),
    required_args: required,
    array_args: arrayArgs
  };
}

/** CRM-Werkzeuge im Format des Werkzeugverzeichnisses der Oberfläche (eine Gruppe). */
export function listCrmPluginTools(mode: CrmPluginToolMode): PluginToolInfo[] {
  const match = mode === "read" ? isCrmPluginReadTool : isCrmPluginWriteTool;
  return (MCP_TOOLS_CATALOG as ReadonlyArray<{ name: string }>)
    .filter((entry) => match(entry.name))
    .map(toToolInfo)
    .sort((a, b) => a.tool_name.localeCompare(b.tool_name));
}
