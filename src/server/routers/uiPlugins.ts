import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, adminProcedure } from "../trpc.js";
import {
  pool,
  isUsingFallback,
  fallbackStore,
  saveFallbackStore,
  cleanDbRow,
  cleanLigatureHacksFromValue
} from "../db.js";
import {
  UiPluginSchema,
  UiPluginListItemSchema,
  McpToolExecutionResultSchema,
  PluginErrorReportSchema
} from "../../lib/schemas.js";
import { UiPlugin, McpToolExecutionResult } from "../../types.js";
import { listPluginManifests, getPluginDirectory, validateManifest, PluginManifest } from "../plugins/pluginRegistry.js";
import { compilePluginSource } from "../plugins/pluginCompiler.js";
import { generatePluginSource, editPluginSource, extractCapabilities, PluginBuildResult, PluginNotFeasibleError } from "../plugins/pluginBuilder.js";
import { McpClientEngine } from "../mcp/mcpClientEngine.js";
import { listPluginToolsForUi, getPluginCrmToolSwitches } from "../plugins/pluginToolCatalog.js";
import { CRM_PLUGIN_SERVER_NAME, isCrmPluginTool, crmPluginToolMode } from "../plugins/crmToolSource.js";
import { executeCrmToolForPlugin } from "../mcp/mcpServer.js";
import fs from "fs";
import path from "path";

// pg liefert TIMESTAMP-Spalten als Date-Objekte. cleanLigatureHacksFromValue
// iteriert Objekte über Object.keys() — Object.keys(new Date()) ist leer → Date wird zu {}.
// Deshalb Date-Felder VOR der Ligatur-Bereinigung zu ISO-Strings normalisieren ({} Altlast → Feld entfällt).
function mapUiPluginDates<T>(row: T): T {
  const out: Record<string, unknown> = { ...(row as unknown as Record<string, unknown>) };
  for (const key of ["installed_at_utc", "updated_at_utc", "last_error_at_utc"] as const) {
    const v = out[key];
    if (v instanceof Date) {
      out[key] = v.toISOString();
    } else if (typeof v !== "string") {
      delete out[key];
    }
  }
  return out as unknown as T;
}

function listPluginsFromStore(tenantId: string): UiPlugin[] {
  const list = fallbackStore.uiPlugins || [];
  return list
    .filter((p) => p.tenant_id === tenantId || p.tenant_id === "1")
    .map((p) => mapUiPluginDates(p));
}

async function listPluginsFromDb(tenantId: string): Promise<UiPlugin[]> {
  const res = await pool.query(
    `SELECT * FROM sys_ui_plugins WHERE (tenant_id = $1 OR tenant_id = '1') ORDER BY name ASC`,
    [tenantId]
  );
  return res.rows.map((row) => cleanLigatureHacksFromValue(mapUiPluginDates(cleanDbRow(row)))) as UiPlugin[];
}

async function findPluginByTenant(tenantId: string, pluginId: string): Promise<UiPlugin | null> {
  if (isUsingFallback) {
    const list = fallbackStore.uiPlugins || [];
    const found = list.find((p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === pluginId) ?? null;
    return found ? mapUiPluginDates(found) : null;
  }
  const res = await pool.query(
    `SELECT * FROM sys_ui_plugins WHERE plugin_id = $1 AND (tenant_id = $2 OR tenant_id = '1') LIMIT 1`,
    [pluginId, tenantId]
  );
  if (res.rows.length === 0) return null;
  return cleanLigatureHacksFromValue(mapUiPluginDates(cleanDbRow(res.rows[0]))) as UiPlugin;
}

// Ein Plugin ist nur benutzbar, wenn es aktiviert ist UND der
// Administrator den vollen Code-Zugriff freigegeben hat. Die Meldung bleibt generisch;
// der Grund gehoert nicht in den Browser.
async function assertPluginUsable(tenantId: string, pluginId: string): Promise<UiPlugin> {
  const plugin = await findPluginByTenant(tenantId, pluginId);
  // Zwei verschiedene Faelle, zwei Meldungen: unbekannt ist NICHT "nicht freigegeben".
  if (!plugin) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
  }
  if (plugin.is_enabled !== true || plugin.consent_granted !== true) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Plugin ist nicht freigegeben" });
  }
  return plugin;
}

function resolvePluginToolFromStore(tenantId: string, server: string, tool: string): string | null {
  const servers = fallbackStore.mcp_external_servers || [];
  const tools = fallbackStore.mcp_discovered_tools || [];
  const srv = servers.find((s) => s.server_name === server || s.id_uuid === server);
  if (!srv) return null;
  const t = tools.find(
    (x) =>
      x.server_id_uuid === srv.id_uuid &&
      (x.original_tool_name === tool || x.normalized_tool_name === tool) &&
      // Design 7: Plugin (UI-Konsument) respektiert is_enabled_for_ui als Sichtbarkeits-Schalter.
      x.is_enabled_for_ui !== false
  );
  return t?.id_uuid ?? null;
}

async function resolvePluginToolFromDb(tenantId: string, server: string, tool: string): Promise<string | null> {
  const res = await pool.query(
    `SELECT t.id_uuid
     FROM sys_mcp_discovered_tools t
     JOIN sys_mcp_external_servers s ON s.id_uuid = t.server_id_uuid
     WHERE (s.server_name = $1 OR s.id_uuid::text = $1)
       AND (t.original_tool_name = $2 OR t.normalized_tool_name = $2)
       AND (t.tenant_id = $3 OR t.tenant_id = '1')
       AND t.is_enabled_for_ui = true
     LIMIT 1`,
    [server, tool, tenantId]
  );
  return res.rows.length > 0 ? res.rows[0].id_uuid : null;
}

// Ausfuehrung eines CRM-Werkzeugs fuer ein freigegebenes Plugin.
// Die Freigabe des Plugins (Aktivierung + Zustimmung) hat der Aufrufer bereits geprueft;
// hier entscheidet der jeweilige Schalter (Lesen / Schreiben) und die Werkzeugliste.
// Antwort in derselben Huelle wie bei verbundenen Anbindungen (result.content), Fehler
// generisch — der Grund bleibt im Serverprotokoll.
async function callCrmPluginTool(
  tenantId: string,
  userId: string,
  tool: string,
  args: Record<string, unknown>
): Promise<McpToolExecutionResult> {
  const started = Date.now();
  const envelope = (success: boolean, result: unknown, error: string | null): McpToolExecutionResult => ({
    success,
    result,
    error,
    execution_time_ms: Date.now() - started,
    server_name: CRM_PLUGIN_SERVER_NAME
  });

  try {
    if (!isCrmPluginTool(tool)) {
      throw new Error(`Unknown CRM Tool: ${tool}`);
    }
    const mode = crmPluginToolMode(tool);
    const switches = await getPluginCrmToolSwitches(tenantId);
    if (mode === "read" && !switches.read) {
      throw new Error(`CRM read tools are disabled for plugins: ${tool}`);
    }
    if (mode === "write" && !switches.write) {
      throw new Error(`CRM write tools are disabled for plugins: ${tool}`);
    }
    const data = await executeCrmToolForPlugin(tenantId, userId, tool, args);
    const text = typeof data === "string" ? data : JSON.stringify(data);
    return envelope(true, { content: [{ type: "text", text }] }, null);
  } catch (err) {
    console.error(`[callPluginTool] CRM-Werkzeug ${tool} fehlgeschlagen:`, err);
    return envelope(false, null, "Der Aufruf ist fehlgeschlagen.");
  }
}

async function upsertPlugin(
  tenantId: string,
  manifest: PluginManifest,
  file_name: string,
  source_path: string,
  installedBy: string | null
): Promise<UiPlugin> {
  const now = new Date().toISOString();
  if (isUsingFallback) {
    if (!fallbackStore.uiPlugins) fallbackStore.uiPlugins = [];
    const existing = fallbackStore.uiPlugins.find(
      (p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === manifest.id
    );
    if (existing) {
      existing.name = manifest.name;
      existing.version = manifest.version;
      existing.description = manifest.description;
      existing.capabilities = manifest.capabilities;
      existing.areas = manifest.areas;
      existing.file_name = file_name;
      existing.source_path = source_path;
      existing.updated_at_utc = now;
      saveFallbackStore();
      return existing;
    }
    const created: UiPlugin = {
      tenant_id: tenantId,
      plugin_id: manifest.id,
      name: manifest.name,
      version: manifest.version,
      description: manifest.description,
      capabilities: manifest.capabilities,
      areas: manifest.areas,
      file_name,
      source_path,
      is_enabled: false,
      consent_granted: false,
      storage: {},
      installed_by_identity: installedBy,
      installed_at_utc: now,
      updated_at_utc: now
    };
    fallbackStore.uiPlugins.push(created);
    saveFallbackStore();
    return created;
  }

  const res = await pool.query(
    `INSERT INTO sys_ui_plugins (
       tenant_id, plugin_id, name, version, description, capabilities, areas, file_name, source_path, is_enabled, consent_granted, installed_by_identity, installed_at_utc, updated_at_utc
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE, FALSE, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT (tenant_id, plugin_id) DO UPDATE SET
       name = EXCLUDED.name,
       version = EXCLUDED.version,
       description = EXCLUDED.description,
       capabilities = EXCLUDED.capabilities,
       areas = EXCLUDED.areas,
       file_name = EXCLUDED.file_name,
       source_path = EXCLUDED.source_path,
       updated_at_utc = CURRENT_TIMESTAMP
     RETURNING *`,
    [
      tenantId,
      manifest.id,
      manifest.name,
      manifest.version,
      manifest.description,
      JSON.stringify(manifest.capabilities),
      JSON.stringify(manifest.areas),
      file_name,
      source_path,
      installedBy
    ]
  );
  return cleanLigatureHacksFromValue(mapUiPluginDates(cleanDbRow(res.rows[0]))) as UiPlugin;
}

// Entfernt Eintraege, deren Datei im Verzeichnis nicht mehr existiert. Massstab ist ausschliesslich
// "Datei fehlt" — ein Lesefehler oder eine gerade nicht lesbare Datei zaehlt NICHT, damit ein
// kurzfristiges Problem keine Oberflaeche aus dem Bestand wirft.
async function removeMissingPluginRows(tenantId: string): Promise<number> {
  const dir = getPluginDirectory();
  const fileExists = (file: string | null | undefined): boolean => {
    if (!file) return false;
    try {
      return fs.existsSync(path.join(dir, file));
    } catch {
      return true; // im Zweifel stehen lassen
    }
  };

  if (isUsingFallback) {
    const list = fallbackStore.uiPlugins || [];
    const keep = list.filter((p) => {
      const sameTenant = p.tenant_id === tenantId || p.tenant_id === "1";
      return !(sameTenant && !fileExists(p.file_name));
    });
    const removed = list.length - keep.length;
    if (removed > 0) {
      fallbackStore.uiPlugins = keep;
      saveFallbackStore();
    }
    return removed;
  }

  const res = await pool.query(
    `SELECT plugin_id, file_name FROM sys_ui_plugins WHERE (tenant_id = $1 OR tenant_id = '1')`,
    [tenantId]
  );
  let removed = 0;
  for (const row of res.rows as Array<{ plugin_id: string; file_name: string | null }>) {
    if (fileExists(row.file_name)) continue;
    await pool.query(
      `DELETE FROM sys_ui_plugins WHERE plugin_id = $1 AND (tenant_id = $2 OR tenant_id = '1')`,
      [row.plugin_id, tenantId]
    );
    removed++;
  }
  return removed;
}

// Liest die rohe Quelle + Registry-Eintrag eines Bestands-Plugins (nicht an is_enabled gebunden).
async function readPluginSource(
  tenantId: string,
  pluginId: string
): Promise<{ plugin: UiPlugin; source: string }> {
  const plugin = await findPluginByTenant(tenantId, pluginId);
  if (!plugin) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
  }
  const filePath = path.join(getPluginDirectory(), plugin.file_name);
  let source: string;
  try {
    source = fs.readFileSync(filePath, "utf8");
  } catch (err) {
    console.error("[readPluginSource] Datei konnte nicht gelesen werden:", err);
    throw new TRPCError({ code: "NOT_FOUND", message: "Plugin-Datei nicht gefunden" });
  }
  return { plugin, source };
}

// Gemeinsamer Schreibweg für savePluginSource und editPlugin: FS-Write (Code + Manifest),
// Registry-Upsert (id fix) und Consent-Reset (Quell-Änderung invalidiert den Consent, W1).
async function persistPluginEdit(
  tenantId: string,
  manifest: PluginManifest,
  source: string,
  fileName: string,
  installedBy: string | null
): Promise<UiPlugin> {
  const dir = getPluginDirectory();
  fs.mkdirSync(dir, { recursive: true });
  const sourcePath = path.join(dir, fileName);
  fs.writeFileSync(sourcePath, source, "utf8");
  fs.writeFileSync(
    path.join(dir, `${manifest.id}.manifest.json`),
    JSON.stringify(
      {
        id: manifest.id,
        name: manifest.name,
        version: manifest.version,
        description: manifest.description,
        capabilities: manifest.capabilities,
        area: manifest.area
      },
      null,
      2
    ),
    "utf8"
  );

  const upserted = await upsertPlugin(tenantId, manifest, fileName, sourcePath, installedBy);

  // Consent-Reset: upsertPlugin lässt is_enabled/consent_granted beim Update unangetastet —
  // der Reset ist ein expliziter Schritt in beiden Store-Zweigen (nicht in upsertPlugin).
  if (isUsingFallback) {
    const entry = (fallbackStore.uiPlugins || []).find(
      (p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === manifest.id
    );
    if (entry) {
      entry.is_enabled = false;
      entry.consent_granted = false;
      entry.updated_at_utc = new Date().toISOString();
      saveFallbackStore();
      return mapUiPluginDates(entry);
    }
    return upserted;
  }

  await pool.query(
    `UPDATE sys_ui_plugins
     SET is_enabled = FALSE, consent_granted = FALSE, updated_at_utc = CURRENT_TIMESTAMP
     WHERE plugin_id = $1 AND (tenant_id = $2 OR tenant_id = '1')`,
    [manifest.id, tenantId]
  );
  return (await findPluginByTenant(tenantId, manifest.id)) ?? upserted;
}

// Fehler der Plugin-Runtime sammeln. Der Stack bleibt beim Client, die
// Meldung wird auf 500 Zeichen gekuerzt und geht ins Serverprotokoll. Drosselung: eine
// gespeicherte Meldung je Plugin und Minute — Schutz vor Schleifen, gilt je Instanz.
const REPORT_THROTTLE_MS = 60_000;
const lastErrorReportAt = new Map<string, number>();

async function storePluginError(
  tenantId: string,
  pluginId: string,
  message: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  if (isUsingFallback) {
    const row = (fallbackStore.uiPlugins || []).find(
      (p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === pluginId
    );
    if (row) {
      row.last_error_at_utc = nowIso;
      row.last_error_message = message;
      saveFallbackStore();
    }
    return;
  }
  await pool.query(
    `UPDATE sys_ui_plugins
        SET last_error_at_utc = NOW(), last_error_message = $1
      WHERE plugin_id = $2 AND (tenant_id = $3 OR tenant_id = '1')`,
    [message, pluginId, tenantId]
  );
}

// Grenze fuer den Speicher eines Plugins in Bytes der serialisierten
// JSON-Spalte. NULL = unbegrenzt. Der Wert liegt in der KI-Konfiguration (E-6) und wird hier
// ueber genau diese eine Spalte gelesen — die KI-Konfiguration selbst bleibt unberuehrt.
async function getPluginStorageLimitBytes(tenantId: string): Promise<number | null> {
  if (isUsingFallback) {
    const list = fallbackStore.louisAiConfig || [];
    const record = list.find((c) => c.tenant_id === tenantId) ?? list.find((c) => c.tenant_id === "1");
    const limit = record?.ui_plugin_storage_limit_bytes;
    return typeof limit === "number" && limit > 0 ? limit : null;
  }
  const res = await pool.query(
    `SELECT ui_plugin_storage_limit_bytes AS limit
       FROM sys_integrations_louis_ai_config
      WHERE tenant_id = $1 OR tenant_id = '1'
      ORDER BY CASE WHEN tenant_id = $1 THEN 0 ELSE 1 END
      LIMIT 1`,
    [tenantId]
  );
  const limit = res.rows[0]?.limit;
  return typeof limit === "number" && limit > 0 ? limit : null;
}

function storageByteSize(value: Record<string, unknown>): number {
  return Buffer.byteLength(JSON.stringify(value), "utf8");
}

const STORAGE_LIMIT_MESSAGE = "Speichergrenze des Plugins erreicht";

export const uiPluginsRouter = router({
  // Meldung aus der Plugin-Runtime. Antwortet immer mit ok, damit der
  // Fehlerkanal nie selbst zum Fehler wird und nichts ueber den Bestand verraet.
  reportPluginError: protectedProcedure
    .input(PluginErrorReportSchema)
    .output(z.object({ ok: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
    const tenantId = ctx.tenantId || "1";
    const key = `${tenantId}:${input.plugin_id}`;
    const now = Date.now();
    if (now - (lastErrorReportAt.get(key) ?? 0) < REPORT_THROTTLE_MS) {
      return { ok: true };
    }
    lastErrorReportAt.set(key, now);

    const message = input.message.slice(0, 500);
    console.warn(`[Plugin-Fehler] ${input.plugin_id} (${input.phase}): ${message}`);
    await storePluginError(tenantId, input.plugin_id, message);
    return { ok: true };
  }),

  // Werkzeugverzeichnis fuer die Oberflaeche. Nur Metadaten —
  // Servername, Werkzeugname, Beschreibung, Pflichtfelder. Keine Feld-Schemas.
  listPluginTools: protectedProcedure
    .output(
      z.array(
        z.object({
          server_name: z.string(),
          tool_name: z.string(),
          description: z.string(),
          required_args: z.array(z.string())
        })
      )
    )
    .query(async ({ ctx }) => {
    const tenantId = ctx.tenantId || "1";
    return await listPluginToolsForUi(tenantId);
  }),

  listUiPlugins: protectedProcedure
    .output(z.array(UiPluginListItemSchema))
    .query(async ({ ctx }) => {
    const tenantId = ctx.tenantId || "1";
    if (isUsingFallback) {
      return listPluginsFromStore(tenantId);
    }
    return listPluginsFromDb(tenantId);
  }),

  discoverPlugins: adminProcedure
    .output(
      z.object({
        discovered: z.number().int(),
        plugins: z.array(UiPluginSchema),
        // abgelehnte Beschreibungsdateien mit Grund, damit eine Ablehnung
        // sichtbar ist statt still zu geschehen.
        warnings: z.array(
          z.object({ file_name: z.string(), plugin_id: z.string().nullable(), message: z.string() })
        )
      })
    )
    .mutation(async ({ ctx }) => {
    const tenantId = ctx.tenantId || "1";
    const installedBy = ctx.session?.user?.id ?? null;
    const { entries, warnings } = await listPluginManifests();
    for (const item of entries) {
      await upsertPlugin(tenantId, item.manifest, item.file_name, item.source_path, installedBy);
    }
    const removed = await removeMissingPluginRows(tenantId);
    if (removed > 0) {
      console.log(`[Plugin-Erkennung] ${removed} Eintrag/Einträge ohne Datei entfernt.`);
    }
    const plugins = isUsingFallback ? listPluginsFromStore(tenantId) : await listPluginsFromDb(tenantId);
    return { discovered: entries.length, plugins, warnings };
  }),

  setPluginEnabled: adminProcedure
    .input(
      z.object({
        plugin_id: z.string().min(1),
        is_enabled: z.boolean(),
        consent_granted: z.boolean()
      })
    )
    .output(UiPluginSchema)
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      // Aktivierung ohne ausdrueckliche Freigabe wird VOR jedem
      // Schreibvorgang abgelehnt — in beiden Speicherzweigen.
      if (input.is_enabled && !input.consent_granted) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Aktivierung erfordert die ausdrueckliche Freigabe"
        });
      }
      if (isUsingFallback) {
        const list = fallbackStore.uiPlugins || [];
        const target = list.find(
          (p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === input.plugin_id
        );
        if (!target) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
        }
        target.is_enabled = input.is_enabled;
        target.consent_granted = input.consent_granted;
        target.updated_at_utc = new Date().toISOString();
        saveFallbackStore();
        return mapUiPluginDates(target);
      }

      const res = await pool.query(
        `UPDATE sys_ui_plugins
         SET is_enabled = $1, consent_granted = $2, updated_at_utc = CURRENT_TIMESTAMP
         WHERE plugin_id = $3 AND (tenant_id = $4 OR tenant_id = '1')
         RETURNING *`,
        [input.is_enabled, input.consent_granted, input.plugin_id, tenantId]
      );
      if (res.rows.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
      }
      return cleanLigatureHacksFromValue(mapUiPluginDates(cleanDbRow(res.rows[0]))) as UiPlugin;
    }),

  getPluginMtimes: protectedProcedure
    .output(z.record(z.string(), z.number()))
    .query(async () => {
    const dir = getPluginDirectory();
    const result: Record<string, number> = {};
    let entries: string[];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      return result;
    }
    const codeExts = [".tsx", ".ts", ".jsx", ".js"];
    for (const entry of entries) {
      if (!codeExts.includes(path.extname(entry))) continue;
      try {
        const stat = fs.statSync(path.join(dir, entry));
        result[entry] = stat.mtimeMs;
      } catch {
        // Datei ggf. gerade entfernt — überspringen
      }
    }
    return result;
  }),

  getPluginCode: protectedProcedure
    .input(z.object({ plugin_id: z.string().min(1) }))
    .output(z.object({ code: z.string(), file_name: z.string() }))
    .query(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const plugin = await findPluginByTenant(tenantId, input.plugin_id);
      if (!plugin) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
      }
      if (!plugin.is_enabled) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Plugin ist nicht aktiviert" });
      }
      if (plugin.consent_granted !== true) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Plugin ist nicht freigegeben" });
      }
      const filePath = path.join(getPluginDirectory(), plugin.file_name);
      let source: string;
      try {
        source = fs.readFileSync(filePath, "utf8");
      } catch {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plugin-Datei nicht gefunden" });
      }
      const compiled = await compilePluginSource(source, plugin.file_name);
      if (compiled.error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Compile-Fehler: " + compiled.error });
      }
      return { code: compiled.code, file_name: plugin.file_name };
    }),

  getPluginSource: adminProcedure
    .input(z.object({ plugin_id: z.string().min(1) }))
    .output(
      z.object({
        source: z.string(),
        manifest: z.object({
          id: z.string(),
          name: z.string(),
          version: z.string(),
          description: z.string().nullable(),
          capabilities: z.array(z.string()),
          areas: z.array(z.enum(["page", "dashboardCard", "adminTab"]))
        })
      })
    )
    .query(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const { plugin, source } = await readPluginSource(tenantId, input.plugin_id);
      return {
        source,
        manifest: {
          id: plugin.plugin_id,
          name: plugin.name,
          version: plugin.version,
          description: plugin.description ?? null,
          capabilities: plugin.capabilities ?? [],
          areas: plugin.areas ?? []
        }
      };
    }),

  savePluginSource: adminProcedure
    .input(
      z.object({
        plugin_id: z.string().min(1),
        source: z.string().min(1),
        name: z.string().min(1).max(120).optional(),
        version: z.string().min(1).max(30).optional(),
        description: z.string().max(1000).optional(),
        // genau eine Stelle je Plugin — die Entscheidung lebt nicht nur
        // in der Oberflaeche, sondern am Endpunkt.
        area: z.enum(["page", "dashboardCard", "adminTab"]).optional()
      })
    )
    .output(UiPluginSchema)
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const installedBy = ctx.session?.user?.id ?? null;
      const existing = await findPluginByTenant(tenantId, input.plugin_id);
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
      }

      // id unveränderlich; Metadaten aus Bestand + gesendeten Feldern zusammenführen.
      const validation = validateManifest({
        id: input.plugin_id,
        name: input.name ?? existing.name,
        version: input.version ?? existing.version,
        description: input.description !== undefined ? input.description : existing.description,
        capabilities: extractCapabilities(input.source),
        area: input.area ?? existing.areas?.[0]
      });
      if (!validation.ok) {
        throw new TRPCError({ code: "BAD_REQUEST", message: validation.error });
      }
      const manifest = validation.manifest;

      // Compile-Check VOR dem Write (schützt ein aktives Plugin vor kaputtem Code).
      const compiled = await compilePluginSource(input.source, existing.file_name);
      if (compiled.error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Compile-Fehler: " + compiled.error });
      }

      try {
        return await persistPluginEdit(tenantId, manifest, input.source, existing.file_name, installedBy);
      } catch (err) {
        console.error("[savePluginSource] Write/Upsert fehlgeschlagen:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Plugin-Datei konnte nicht gespeichert werden." });
      }
    }),

  getPluginStorage: protectedProcedure
    .input(z.object({ plugin_id: z.string().min(1) }))
    .output(z.object({ plugin_id: z.string(), storage: z.record(z.string(), z.unknown()) }))
    .query(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const plugin = await assertPluginUsable(tenantId, input.plugin_id);
      return { plugin_id: input.plugin_id, storage: plugin.storage ?? {} };
    }),

  // Zusammenfuehren und Grenzpruefung in EINER Anweisung. Eine vorgelagerte
  // Abfrage liesse einen zweiten Schreiber zwischen Pruefen und Schreiben ueber die Grenze.
  setPluginStorage: protectedProcedure
    .input(z.object({ plugin_id: z.string().min(1), key: z.string().min(1), value: z.unknown() }))
    .output(z.object({ plugin_id: z.string(), storage: z.record(z.string(), z.unknown()) }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      await assertPluginUsable(tenantId, input.plugin_id);
      const patchValue = { [input.key]: input.value };

      if (isUsingFallback) {
        const list = fallbackStore.uiPlugins || [];
        const target = list.find(
          (p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === input.plugin_id
        );
        if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
        const next = { ...(target.storage ?? {}), ...patchValue };
        const limit = await getPluginStorageLimitBytes(tenantId);
        if (limit !== null && storageByteSize(next) > limit) {
          throw new TRPCError({ code: "BAD_REQUEST", message: STORAGE_LIMIT_MESSAGE });
        }
        target.storage = next;
        saveFallbackStore();
        return { plugin_id: input.plugin_id, storage: next };
      }

      const limit = await getPluginStorageLimitBytes(tenantId);
      const res = await pool.query(
        `UPDATE sys_ui_plugins
            SET storage = COALESCE(storage, '{}'::jsonb) || $1::jsonb,
                updated_at_utc = CURRENT_TIMESTAMP
          WHERE plugin_id = $2
            AND (tenant_id = $3 OR tenant_id = '1')
            AND ($4::int IS NULL
                 OR octet_length((COALESCE(storage, '{}'::jsonb) || $1::jsonb)::text) <= $4::int)
          RETURNING storage`,
        [JSON.stringify(patchValue), input.plugin_id, tenantId, limit]
      );
      if (res.rows.length === 0) {
        const exists = await pool.query(
          `SELECT 1 FROM sys_ui_plugins WHERE plugin_id = $1 AND (tenant_id = $2 OR tenant_id = '1') LIMIT 1`,
          [input.plugin_id, tenantId]
        );
        if (exists.rows.length === 0) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
        }
        throw new TRPCError({ code: "BAD_REQUEST", message: STORAGE_LIMIT_MESSAGE });
      }
      const stored = res.rows[0].storage;
      return {
        plugin_id: input.plugin_id,
        storage: stored && typeof stored === "object" ? (stored as Record<string, unknown>) : {}
      };
    }),

  // Ein Schluessel verschwindet (beide Zweige).
  removePluginStorage: protectedProcedure
    .input(z.object({ plugin_id: z.string().min(1), key: z.string().min(1) }))
    .output(z.object({ plugin_id: z.string(), storage: z.record(z.string(), z.unknown()) }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      await assertPluginUsable(tenantId, input.plugin_id);

      if (isUsingFallback) {
        const list = fallbackStore.uiPlugins || [];
        const target = list.find(
          (p) => (p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === input.plugin_id
        );
        if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
        const next: Record<string, unknown> = { ...(target.storage ?? {}) };
        delete next[input.key];
        target.storage = next;
        saveFallbackStore();
        return { plugin_id: input.plugin_id, storage: next };
      }

      const res = await pool.query(
        `UPDATE sys_ui_plugins
            SET storage = COALESCE(storage, '{}'::jsonb) - $1,
                updated_at_utc = CURRENT_TIMESTAMP
          WHERE plugin_id = $2 AND (tenant_id = $3 OR tenant_id = '1')
          RETURNING storage`,
        [input.key, input.plugin_id, tenantId]
      );
      if (res.rows.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Plugin nicht gefunden" });
      }
      const stored = res.rows[0].storage;
      return {
        plugin_id: input.plugin_id,
        storage: stored && typeof stored === "object" ? (stored as Record<string, unknown>) : {}
      };
    }),

  // Leseweg der Grenze fuer das Eingabefeld — derselbe Wert, den die
  // Schreibpruefung benutzt.
  getPluginStorageLimit: adminProcedure
    .output(z.object({ limit_bytes: z.number().int().positive().nullable() }))
    .query(async ({ ctx }) => {
    const tenantId = ctx.tenantId || "1";
    return { limit_bytes: await getPluginStorageLimitBytes(tenantId) };
  }),

  // eigene Prozedur fuer die Grenze — sie schreibt NUR diese Spalte.
  // Die vollstaendige KI-Konfiguration laeuft ueber saveConfig mit fester Spaltenliste.
  setPluginStorageLimit: adminProcedure
    .input(z.object({ limit_bytes: z.number().int().positive().nullable() }))
    .output(z.object({ ok: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      if (isUsingFallback) {
        const list = fallbackStore.louisAiConfig || [];
        const record = list.find((c) => c.tenant_id === tenantId) ?? list.find((c) => c.tenant_id === "1");
        if (!record) return { ok: false };
        record.ui_plugin_storage_limit_bytes = input.limit_bytes;
        saveFallbackStore();
        return { ok: true };
      }
      const res = await pool.query(
        `UPDATE sys_integrations_louis_ai_config
            SET ui_plugin_storage_limit_bytes = $1
          WHERE id_uuid = (
            SELECT id_uuid FROM sys_integrations_louis_ai_config
             WHERE tenant_id = $2 OR tenant_id = '1'
             ORDER BY CASE WHEN tenant_id = $2 THEN 0 ELSE 1 END
             LIMIT 1
          )`,
        [input.limit_bytes, tenantId]
      );
      return { ok: (res.rowCount ?? 0) > 0 };
    }),

  // Zwei Schalter fuer die CRM-Werkzeuge im Werkzeugverzeichnis der
  // Oberflaeche — der Administrator entscheidet getrennt ueber Lesen und Schreiben.
  // Eigener Lese-/Schreibweg (Muster Speichergrenze): er schreibt NUR diese Spalten.
  getPluginCrmTools: adminProcedure
    .output(z.object({ read: z.boolean(), write: z.boolean() }))
    .query(async ({ ctx }) => {
      const tenantId = ctx.tenantId || "1";
      return await getPluginCrmToolSwitches(tenantId);
    }),

  setPluginCrmTools: adminProcedure
    .input(z.object({ read: z.boolean().optional(), write: z.boolean().optional() }))
    .output(z.object({ ok: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      if (input.read === undefined && input.write === undefined) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Keine Einstellung uebergeben." });
      }
      if (isUsingFallback) {
        const list = fallbackStore.louisAiConfig || [];
        const record = list.find((c) => c.tenant_id === tenantId) ?? list.find((c) => c.tenant_id === "1");
        if (!record) return { ok: false };
        if (input.read !== undefined) record.ui_plugin_crm_read_tools_enabled = input.read;
        if (input.write !== undefined) record.ui_plugin_crm_write_tools_enabled = input.write;
        saveFallbackStore();
        return { ok: true };
      }
      const sets: string[] = [];
      const values: unknown[] = [];
      let idx = 1;
      if (input.read !== undefined) {
        sets.push(`ui_plugin_crm_read_tools_enabled = $${idx++}`);
        values.push(input.read);
      }
      if (input.write !== undefined) {
        sets.push(`ui_plugin_crm_write_tools_enabled = $${idx++}`);
        values.push(input.write);
      }
      values.push(tenantId);
      const res = await pool.query(
        `UPDATE sys_integrations_louis_ai_config
            SET ${sets.join(", ")}
          WHERE id_uuid = (
            SELECT id_uuid FROM sys_integrations_louis_ai_config
             WHERE tenant_id = $${idx} OR tenant_id = '1'
             ORDER BY CASE WHEN tenant_id = $${idx} THEN 0 ELSE 1 END
             LIMIT 1
          )`,
        values
      );
      return { ok: (res.rowCount ?? 0) > 0 };
    }),

  callPluginTool: protectedProcedure
    .input(
      z.object({
        plugin_id: z.string().min(1),
        server: z.string().min(1),
        tool: z.string().min(1),
        args: z.record(z.string(), z.unknown()).default({})
      })
    )
    .output(McpToolExecutionResultSchema)
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      // Der Werkzeugpfad ist kein offener Proxy — ohne aktive
      // Freigabe des aufrufenden Plugins wird nichts ausgefuehrt.
      await assertPluginUsable(tenantId, input.plugin_id);
      // CRM-Werkzeuge unter dem reservierten Servernamen — Ausfuehrung ueber
      // den CRM-Werkzeug-Switch (kein Umweg ueber die externe Anbindung). Kein Fallback.
      if (input.server === CRM_PLUGIN_SERVER_NAME) {
        return await callCrmPluginTool(tenantId, ctx.session?.user?.id ?? "", input.tool, input.args);
      }
      const toolId = isUsingFallback
        ? resolvePluginToolFromStore(tenantId, input.server, input.tool)
        : await resolvePluginToolFromDb(tenantId, input.server, input.tool);
      if (!toolId) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `MCP-Tool '${input.tool}' auf Server '${input.server}' nicht gefunden`
        });
      }
      return await McpClientEngine.executeTool({ tool_id_uuid: toolId, arguments: input.args }, tenantId);
    }),

  generatePlugin: adminProcedure
    .input(
      z.object({
        prompt: z.string().min(1).max(4000),
        area: z.enum(["page", "dashboardCard", "adminTab"]).optional()
      })
    )
    .output(z.object({ plugin: UiPluginSchema, source: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const area = input.area ?? "page";
      const installedBy = ctx.session?.user?.id ?? null;

      let result: PluginBuildResult;
      try {
        result = await generatePluginSource(tenantId, input.prompt, area);
      } catch (err) {
        // Keine passende Datenquelle — nichts wird gespeichert; die Flaeche
        // zeigt ihre eigene Warnung (Kennwert not_feasible). Fehlende Themen nur ins Log.
        if (err instanceof PluginNotFeasibleError) {
          console.warn("[generatePlugin] Beschreibung nicht erfuellbar; fehlende Daten:", err.missing.join(", "));
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "not_feasible" });
        }
        console.error("[generatePlugin] Generierung fehlgeschlagen:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Plugin konnte nicht generiert werden." });
      }
      const { manifest, source } = result;

      // Server-seitiger Write (Regel: keine destruktiven Aktionen über den Browser).
      try {
        const dir = getPluginDirectory();
        fs.mkdirSync(dir, { recursive: true });
        const fileName = `${manifest.id}.tsx`;
        const sourcePath = path.join(dir, fileName);
        fs.writeFileSync(sourcePath, source, "utf8");
        fs.writeFileSync(
          path.join(dir, `${manifest.id}.manifest.json`),
          JSON.stringify(
            {
              id: manifest.id,
              name: manifest.name,
              version: manifest.version,
              description: manifest.description,
              capabilities: manifest.capabilities,
              area: manifest.area
            },
            null,
            2
          ),
          "utf8"
        );

        // Deaktiviert + ohne Consent anlegen (Opt-in bleibt die Freigabe).
        const plugin = await upsertPlugin(tenantId, manifest, fileName, sourcePath, installedBy);
        return { plugin, source };
      } catch (err) {
        console.error("[generatePlugin] Write/Upsert fehlgeschlagen:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Plugin-Datei konnte nicht gespeichert werden." });
      }
    }),

  editPlugin: adminProcedure
    .input(
      z.object({
        plugin_id: z.string().min(1),
        prompt: z.string().min(1).max(4000)
      })
    )
    .output(z.object({ plugin: UiPluginSchema, source: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const installedBy = ctx.session?.user?.id ?? null;
      const { plugin, source } = await readPluginSource(tenantId, input.plugin_id);

      const currentManifest: PluginManifest = {
        id: plugin.plugin_id,
        name: plugin.name,
        version: plugin.version,
        description: plugin.description ?? null,
        capabilities: plugin.capabilities ?? [],
        area: plugin.areas?.[0] ?? null,
        areas: plugin.areas ?? []
      };

      let result: PluginBuildResult;
      try {
        result = await editPluginSource(tenantId, currentManifest, source, input.prompt);
      } catch (err) {
        if (err instanceof PluginNotFeasibleError) {
          console.warn("[editPlugin] Beschreibung nicht erfuellbar; fehlende Daten:", err.missing.join(", "));
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "not_feasible" });
        }
        console.error("[editPlugin] Bearbeitung fehlgeschlagen:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Plugin konnte nicht bearbeitet werden." });
      }

      try {
        const saved = await persistPluginEdit(tenantId, result.manifest, result.source, plugin.file_name, installedBy);
        return { plugin: saved, source: result.source };
      } catch (err) {
        console.error("[editPlugin] Write/Upsert fehlgeschlagen:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Plugin-Datei konnte nicht gespeichert werden." });
      }
    }),

  deletePlugin: adminProcedure
    .input(z.object({ plugin_id: z.string().min(1).regex(/^[a-z0-9][a-z0-9-]{0,79}$/) }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const tenantId = ctx.tenantId || "1";
      const plugin = await findPluginByTenant(tenantId, input.plugin_id);

      // Server-seitiger FS-Delete (best effort, idempotent): primär die registrierte Datei,
      // ergänzend die id-basierten Kandidaten (Endungen + Manifest).
      const dir = getPluginDirectory();
      const names = new Set<string>();
      if (plugin?.file_name) {
        names.add(plugin.file_name);
      }
      names.add(`${input.plugin_id}.manifest.json`);
      for (const ext of [".tsx", ".ts", ".jsx", ".js"]) {
        names.add(`${input.plugin_id}${ext}`);
      }
      for (const name of names) {
        try {
          fs.unlinkSync(path.join(dir, name));
        } catch {
          // Datei existiert nicht — best effort, ignorieren.
        }
      }

      // Registry-Delete (Hybrid-Store).
      if (isUsingFallback) {
        fallbackStore.uiPlugins = (fallbackStore.uiPlugins || []).filter(
          (p) => !((p.tenant_id === tenantId || p.tenant_id === "1") && p.plugin_id === input.plugin_id)
        );
        saveFallbackStore();
        return { success: true };
      }

      await pool.query(
        `DELETE FROM sys_ui_plugins WHERE plugin_id = $1 AND (tenant_id = $2 OR tenant_id = '1')`,
        [input.plugin_id, tenantId]
      );
      return { success: true };
    })
});
