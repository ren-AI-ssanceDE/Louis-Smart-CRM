import { pool, isUsingFallback, fallbackStore } from "../db.js";
import { listCrmPluginTools } from "./crmToolSource.js";

// EIN Verzeichnis der fuer die Oberflaeche freigegebenen MCP-Werkzeuge.
// Builder und SDK lesen daraus, damit beide dieselbe Wahrheit sehen.
//
// Bewusst NICHT listToolsForLouis (das filtert auf is_enabled_for_louis).
// Freigabe heisst in BEIDEN Zweigen is_enabled_for_ui === true (E-5): der Ersatzspeicher
// folgt damit der Datenbanksemantik; fehlt der Wert, ist das Werkzeug nicht freigegeben.
//
// Keine Feld-Schemas: nur Servername, Werkzeugname, Beschreibung und Pflichtfelder.

export interface PluginToolInfo {
  server_name: string;
  tool_name: string;
  description: string;
  required_args: string[];
  array_args: string[];
}

// Zwei Schalter fuer die CRM-Werkzeuge im Werkzeugverzeichnis der Oberflaeche.
// Der Administrator entscheidet getrennt ueber LESEN und SCHREIBEN. NULL oder kein Eintrag
// heisst Default: Lesen an, Schreiben aus. Eine Einstellung, kein Festwert.
export interface PluginCrmToolSwitches {
  read: boolean;
  write: boolean;
}

async function readCrmToolSwitches(tenantId: string): Promise<PluginCrmToolSwitches> {
  if (isUsingFallback) {
    const list = fallbackStore.louisAiConfig || [];
    const record = list.find((c) => c.tenant_id === tenantId) ?? list.find((c) => c.tenant_id === "1");
    return {
      read: record?.ui_plugin_crm_read_tools_enabled !== false,
      write: record?.ui_plugin_crm_write_tools_enabled === true
    };
  }
  const res = await pool.query(
    `SELECT ui_plugin_crm_read_tools_enabled AS read_enabled,
            ui_plugin_crm_write_tools_enabled AS write_enabled
       FROM sys_integrations_louis_ai_config
      WHERE tenant_id = $1 OR tenant_id = '1'
      ORDER BY CASE WHEN tenant_id = $1 THEN 0 ELSE 1 END
      LIMIT 1`,
    [tenantId]
  );
  return {
    read: res.rows[0]?.read_enabled !== false,
    write: res.rows[0]?.write_enabled === true
  };
}

export async function getPluginCrmToolSwitches(tenantId: string): Promise<PluginCrmToolSwitches> {
  return await readCrmToolSwitches(tenantId);
}

function sortTools(a: PluginToolInfo, b: PluginToolInfo): number {
  return a.server_name.localeCompare(b.server_name) || a.tool_name.localeCompare(b.tool_name);
}

export async function listPluginToolsForUi(tenantId: string): Promise<PluginToolInfo[]> {
  const external = await listExternalPluginTools(tenantId);
  const switches = await readCrmToolSwitches(tenantId);
  const crm: PluginToolInfo[] = [];
  if (switches.read) crm.push(...listCrmPluginTools("read"));
  if (switches.write) crm.push(...listCrmPluginTools("write"));
  if (crm.length === 0) return external.sort(sortTools);
  return [...external, ...crm].sort(sortTools);
}

async function listExternalPluginTools(tenantId: string): Promise<PluginToolInfo[]> {
  if (isUsingFallback) {
    const servers = (fallbackStore.mcp_external_servers || []) as unknown as Array<Record<string, unknown>>;
    const tools = (fallbackStore.mcp_discovered_tools || []) as unknown as Array<Record<string, unknown>>;
    const out: PluginToolInfo[] = [];
    for (const t of tools) {
      if (t.is_enabled_for_ui !== true) continue;
      if (t.tenant_id !== undefined && t.tenant_id !== tenantId && t.tenant_id !== "1") continue;
      const srv = servers.find((s) => s.id_uuid === t.server_id_uuid);
      if (!srv) continue;
      out.push(toPluginToolInfo(t, srv));
    }
    return out;
  }

  const res = await pool.query(
    `SELECT s.server_name, t.original_tool_name, t.description, t.input_schema
     FROM sys_mcp_discovered_tools t
     JOIN sys_mcp_external_servers s ON s.id_uuid = t.server_id_uuid
     WHERE (t.tenant_id = $1 OR t.tenant_id = '1')
       AND t.is_enabled_for_ui = true
     ORDER BY s.server_name ASC, t.original_tool_name ASC`,
    [tenantId]
  );
  return res.rows.map((row) =>
    toPluginToolInfo(
      { original_tool_name: row.original_tool_name, description: row.description, input_schema: row.input_schema },
      { server_name: row.server_name }
    )
  );
}

function toPluginToolInfo(
  tool: Record<string, unknown>,
  server: Record<string, unknown>
): PluginToolInfo {
  const schema =
    tool.input_schema && typeof tool.input_schema === "object"
      ? (tool.input_schema as Record<string, unknown>)
      : {};
  const required = Array.isArray(schema.required)
    ? schema.required.filter((r): r is string => typeof r === "string")
    : [];
  // Array-Parameter aus dem echten Schema lesen, damit der Builder sie im
  // Prompt als Array vorschreiben kann (Fehlerklasse „String statt Array").
  const properties =
    schema.properties && typeof schema.properties === "object"
      ? (schema.properties as Record<string, Record<string, unknown>>)
      : {};
  const arrayArgs = Object.keys(properties).filter(
    (key) =>
      properties[key] &&
      typeof properties[key] === "object" &&
      (properties[key] as Record<string, unknown>).type === "array"
  );
  return {
    server_name: String(server.server_name ?? ""),
    tool_name: String(tool.original_tool_name ?? ""),
    description: String(tool.description ?? ""),
    required_args: required,
    array_args: arrayArgs
  };
}
