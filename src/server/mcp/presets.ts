import { z } from 'zod';
import { McpPresetDefinition } from '../../types.js';
import type { CredentialFileSpec } from './oauthProvisioning.js';

// S26: PRE-Config-Datenformat — typisiert UND Zod-validiert.
// Eine PRE-Config beschreibt einen kompletten MCP-Datensatz (Transport, Befehl/Argumente
// oder Endpoint, Auth-Art, Felder mit Pflicht/Geheimnis/Hinweis, Scopes, Token-Injektion,
// Credential-Dateien, Protokollversion, Timeouts). Ungültige Datensätze (stdio ohne Befehl,
// http/sse ohne Endpoint) werden beim Laden abgelehnt.

const mcpPreConfigFieldSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['string', 'password', 'select', 'boolean']),
  required: z.boolean(),
  secret: z.boolean().optional(),
  hint: z.string().optional(),
  description: z.string().optional(),
  placeholder: z.string().optional(),
  options: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  defaultValue: z.string().optional(),
});

const mcpPreConfigCredentialFileSchema = z.object({
  path: z.string().min(1),
  content_type: z.enum(['oauth_client_keys', 'oauth_token', 'json']).optional(),
  template: z.record(z.string(), z.unknown()).optional(),
  env: z.string().optional(),
});

export const mcpPreConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  icon: z.string(),
  category: z.string(),
  transportType: z.enum(['stdio', 'sse', 'streamable_http', 'http']),
  command: z.string().optional(),
  args: z.array(z.string()).optional(),
  url: z.string().optional(),
  authType: z.enum(['none', 'basic', 'bearer', 'api_key', 'oauth2']),
  requiredScopes: z.array(z.string()).optional(),
  oauthIssuer: z.string().optional(),
  oauthAuthorizationEndpoint: z.string().optional(),
  oauthTokenEndpoint: z.string().optional(),
  oauthResource: z.string().optional(),
  oauthAuthorizationExtraParams: z.record(z.string(), z.string()).optional(),
  fields: z.array(mcpPreConfigFieldSchema),
  headers: z.record(z.string(), z.string()).optional(),
  envVars: z.record(z.string(), z.string()).optional(),
  tokenEnvMap: z.record(z.string(), z.string()).optional(),
  credentialFiles: z.array(mcpPreConfigCredentialFileSchema).optional(),
  homeMode: z.string().optional(),
  workingDir: z.string().optional(),
  stdioEnv: z.record(z.string(), z.string()).optional(),
  mcpProtocolVersion: z.string().optional(),
  connectTimeoutS: z.number().int().positive().optional(),
  idleTimeoutS: z.number().int().positive().optional(),
  maxLifetimeS: z.number().int().positive().optional(),
  maxCallsS: z.number().int().positive().optional(),
  refreshSkewS: z.number().int().positive().optional(),
  defaultToolMappings: z.array(z.object({
    mcpToolName: z.string(),
    louisToolName: z.string(),
    description: z.string(),
    enabled: z.boolean(),
  })).optional(),
}).superRefine((preset, ctx) => {
  const isStdio = preset.transportType === 'stdio';
  const isHttp = ['http', 'sse', 'streamable_http'].includes(preset.transportType);
  if (isStdio && !preset.command) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `stdio-PRE-Config '${preset.id}' braucht ein command`, path: ['command'] });
  }
  if (isHttp && !preset.url) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${preset.transportType}-PRE-Config '${preset.id}' braucht eine url`, path: ['url'] });
  }
});

export type McpPreConfig = z.infer<typeof mcpPreConfigSchema>;

export const MCP_PRESETS_CATALOG: McpPresetDefinition[] = [
  {
    id: 'google-calendar',
    name: 'Google Kalender',
    description: 'Direkter Zugriff auf Termine, Erstellung von Meetings und Kalender-Synchronisation via Google Calendar MCP.',
    icon: 'Calendar',
    category: 'google',
    transportType: 'stdio',
    command: 'npx',
    // 051 (2026-08-21): SOTA-Wechsel — altes Paket mcp-google-calendar@0.0.5 lieferte
    // leere inputSchemas (zodToJsonSchema bricht mit transitivem zod@4) → 400 bei create.
    // @cocal/google-calendar-mcp@2.6.2: aktiv (1.173 Star), Zod-4-nativ, korrekte Schemas,
    // flache Event-Parameter. Tool-Suffixe wechseln (create_calendar_event → create-event).
    args: ['-y', '@cocal/google-calendar-mcp'],
    authType: 'oauth2',
    requiredScopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ],
    oauthIssuer: 'https://accounts.google.com',
    oauthAuthorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    oauthTokenEndpoint: 'https://oauth2.googleapis.com/token',
    oauthAuthorizationExtraParams: { access_type: 'offline', prompt: 'consent' },
    fields: [
      {
        key: 'oauth_client_id',
        label: 'OAuth Client-ID',
        type: 'string',
        required: true,
        hint: 'Google Cloud Console OAuth 2.0 Client-ID'
      },
      {
        key: 'oauth_client_secret',
        label: 'OAuth Client-Secret',
        type: 'password',
        required: true,
        secret: true,
        hint: 'Google Cloud Console OAuth Client-Secret'
      }
    ],
    credentialFiles: [
      { path: 'gcp-oauth.keys.json', content_type: 'oauth_client_keys', env: 'GOOGLE_OAUTH_CREDENTIALS' },
      { path: 'token.json', content_type: 'oauth_token', env: 'GOOGLE_CALENDAR_MCP_TOKEN_PATH' }
    ],
    connectTimeoutS: 15,
    idleTimeoutS: 1800,
    maxLifetimeS: 3600,
    maxCallsS: 1,
    defaultToolMappings: [
      { mcpToolName: 'list_events', louisToolName: 'google_calendar_list_events', description: 'Termine aus Google Kalender auflisten', enabled: true },
      { mcpToolName: 'create_event', louisToolName: 'google_calendar_create_event', description: 'Neuen Kalendereintrag erstellen', enabled: true },
      { mcpToolName: 'delete_event', louisToolName: 'google_calendar_delete_event', description: 'Kalendereintrag löschen', enabled: true }
    ]
  },
  {
    id: 'google-gmail',
    name: 'Google Gmail (E-Mails)',
    description: 'Posteingang durchsuchen, E-Mails lesen und Nachrichten verfassen via Gmail MCP Integration.',
    icon: 'Mail',
    category: 'google',
    transportType: 'stdio',
    command: 'npx',
    args: ['-y', '@monsoft/mcp-gmail'],
    authType: 'oauth2',
    requiredScopes: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.modify'
    ],
    oauthIssuer: 'https://accounts.google.com',
    oauthAuthorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    oauthTokenEndpoint: 'https://oauth2.googleapis.com/token',
    oauthAuthorizationExtraParams: { access_type: 'offline', prompt: 'consent' },
    fields: [
      {
        key: 'oauth_client_id',
        label: 'OAuth Client-ID',
        type: 'string',
        required: true,
        hint: 'Google Cloud Console OAuth 2.0 Client-ID'
      },
      {
        key: 'oauth_client_secret',
        label: 'OAuth Client-Secret',
        type: 'password',
        required: true,
        secret: true,
        hint: 'Google Cloud Console OAuth Client-Secret'
      }
    ],
    // Paket liest $HOME/.gmail-mcp/gcp-oauth.keys.json und credentials.json (bzw. die Env-Pfade).
    credentialFiles: [
      { path: '.gmail-mcp/gcp-oauth.keys.json', content_type: 'oauth_client_keys', env: 'GMAIL_OAUTH_PATH' },
      { path: '.gmail-mcp/credentials.json', content_type: 'oauth_token', env: 'GMAIL_CREDENTIALS_PATH' }
    ],
    homeMode: 'config_dir',
    defaultToolMappings: [
      { mcpToolName: 'search_emails', louisToolName: 'gmail_search_emails', description: 'Gmail Nachrichten durchsuchen', enabled: true },
      { mcpToolName: 'send_email', louisToolName: 'gmail_send_email', description: 'E-Mail über Gmail versenden', enabled: true }
    ]
  },
  {
    id: 'google-workspace',
    name: 'Google Workspace (Drive, Docs, Sheets)',
    description: 'Zugriff und Suche in Google Drive, Docs & Sheets Dateien.',
    icon: 'Folder',
    category: 'google',
    transportType: 'stdio',
    command: 'npx',
 // deprecated @modelcontextprotocol/server-gdrive → aktive Community-Lösung
    args: ['-y', '@modelcontextprotocol/server-gdrive'],
    authType: 'oauth2',
    requiredScopes: [
      'https://www.googleapis.com/auth/drive.readonly',
      'https://www.googleapis.com/auth/drive.file'
    ],
    oauthIssuer: 'https://accounts.google.com',
    oauthAuthorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    oauthTokenEndpoint: 'https://oauth2.googleapis.com/token',
    oauthAuthorizationExtraParams: { access_type: 'offline', prompt: 'consent' },
    fields: [
      {
        key: 'oauth_client_id',
        label: 'OAuth Client-ID',
        type: 'string',
        required: true,
        hint: 'Google Cloud Console OAuth 2.0 Client-ID'
      },
      {
        key: 'oauth_client_secret',
        label: 'OAuth Client-Secret',
        type: 'password',
        required: true,
        secret: true,
        hint: 'Google Cloud Console OAuth Client-Secret'
      }
    ],
    // Paket liest den Token ausschliesslich unter dem per Env übergebenen Pfad und beendet sich sonst.
    credentialFiles: [
      { path: 'credentials.json', content_type: 'oauth_token', env: 'GDRIVE_CREDENTIALS_PATH' }
    ],
    homeMode: 'config_dir',
    defaultToolMappings: [
      { mcpToolName: 'search', louisToolName: 'gdrive_search_files', description: 'Google Drive Dateien und Dokumente durchsuchen', enabled: true }
    ]
  },
  {
    id: 'obsidian-mcp',
    name: 'Obsidian',
    // 2026-08-16: ECHTES Obsidian-MCP — das Local-REST-API-Plugin
    // Konfiguration NUR im Admin (URL + API-Key) — kein .env, kein Vault-Pfad im Code.
    // Konfiguration NUR im Admin (URL + API-Key) — kein.env, kein Vault-Pfad im Code.
    // (Dateisystem-Zugriff obsidian-mcp@2 wurde verworfen — kein Backup-Preset gewünscht.)
    description: 'Echtes Obsidian-MCP: verbindet sich mit dem Local-REST-API-Plugin in Obsidian (eigener MCP-Server). Obsidian muss laufen; URL + API-Key im Admin eintragen.',
    icon: 'BookOpen',
    category: 'knowledge',
    transportType: 'http',
    url: '{{OBSIDIAN_MCP_URL}}',
    authType: 'bearer',
    fields: [
      {
        key: 'OBSIDIAN_MCP_URL',
        label: 'Obsidian MCP URL',
        type: 'string',
        required: true,
        placeholder: 'http://host.docker.internal:27123/mcp/',
        description: 'MCP-Endpunkt des Local-REST-API-Plugins (HTTP: http://127.0.0.1:27123/mcp/ — im Container: http://host.docker.internal:27123/mcp/)'
      },
      {
        key: 'auth_token',
        label: 'Bearer-Token',
        type: 'password',
        required: true,
        secret: true,
        placeholder: 'API-Key aus Obsidian: Einstellungen → Local REST API',
        hint: 'Bearer-Token aus dem Local-REST-API-Plugin (Obsidian: Einstellungen → Local REST API → API Key)'
      }
    ],
    defaultToolMappings: [
      // Echte Tools des Local-REST-API-MCP-Servers (16 Tools, README verifiziert)
 // : Ziel-Vault annotiert — ALLE diese Tools zeigen auf den OBSIDIAN-Vault
      // (Tier 1), NICHT auf den internen Wissensvault (knowledge_data_vault). Die
      // Katalog-Pendants vault_read/vault_search kapseln obsidian_vault_read/obsidian_search.
      { mcpToolName: 'vault_read', louisToolName: 'obsidian_vault_read', description: 'Datei aus dem Obsidian-Vault lesen', enabled: true },
      { mcpToolName: 'vault_write', louisToolName: 'obsidian_vault_write', description: 'Datei in den Obsidian-Vault schreiben', enabled: true },
      { mcpToolName: 'vault_patch', louisToolName: 'obsidian_vault_patch', description: 'Abschnitt in einer Notiz gezielt patchen', enabled: true },
      { mcpToolName: 'vault_delete', louisToolName: 'obsidian_vault_delete', description: 'Datei aus dem Vault löschen (Papierkorb)', enabled: true },
      { mcpToolName: 'search_simple', louisToolName: 'obsidian_search', description: 'Vault-Volltextsuche (Obsidian-Suche)', enabled: true },
      { mcpToolName: 'search_query', louisToolName: 'obsidian_search_query', description: 'Strukturierte Suche (JsonLogic)', enabled: true },
      { mcpToolName: 'vault_list', louisToolName: 'obsidian_vault_list', description: 'Verzeichnis im Vault auflisten', enabled: true },
      { mcpToolName: 'active_file_get_path', louisToolName: 'obsidian_active_file', description: 'Aktuell geöffnete Datei in Obsidian lesen', enabled: true }
    ]
  }
];

export function getPresetById(id: string): McpPresetDefinition | undefined {
  return MCP_PRESETS_CATALOG.find((p) => p.id === id);
}

export function getPresetsByCategory(category: string): McpPresetDefinition[] {
  return MCP_PRESETS_CATALOG.filter((p) => p.category === category);
}

export function interpolatePresetConfig(
  preset: McpPresetDefinition,
  fieldValues: Record<string, string>
): { command?: string; args?: string[]; url?: string; env?: Record<string, string> } {
  let command = preset.command;
  let url = preset.url;
  let args = preset.args ? [...preset.args] : undefined;
  const env: Record<string, string> = {};

  for (const [key, value] of Object.entries(fieldValues)) {
    if (url) {
      url = url.replace(new RegExp(`{{${key}}}`, 'g'), value);
    }
    if (command) {
      command = command.replace(new RegExp(`{{${key}}}`, 'g'), value);
    }
    if (args) {
      args = args.map((arg) => arg.replace(new RegExp(`{{${key}}}`, 'g'), value));
    }
    // Feldwerte zusätzlich als Umgebungsvariablen an den Unterprozess geben
    // (datengetrieben: jeder Feld-Key wird zum Env-Namen).
    env[key] = value;
  }

  return {
    command,
    args,
    url,
    env
  };
}

// S26: Katalog beim Laden validieren — eine ungültige PRE-Config bricht den Import
// (fehlender Befehl bei stdio, fehlender Endpoint bei http/sse, fehlendes Pflichtfeld).
mcpPreConfigSchema.array().parse(MCP_PRESETS_CATALOG);

// S28: Installation — eine PRE-Config wird VOLLSTÄNDIG in den Server-Datensatz übernommen.
// Fehlende Felder bleiben leer (null) — es wird NICHTS still ergänzt. Ohne PRE-Config
// (eigener Server) bleiben alle Felder leer (der Nutzer füllt sie selbst).
export interface PreConfigInstallFields {
  transport_type: string;
  endpoint_or_command: string;
  command_args: string[];
  env_vars: Record<string, string>;
  headers: Record<string, string>;
  auth_type: string;
  auth_token: string | null;
  oauth_scopes: string[];
  oauth_issuer: string | null;
  oauth_authorization_endpoint: string | null;
  oauth_token_endpoint: string | null;
  oauth_resource: string | null;
  oauth_authorization_extra_params: Record<string, string> | null;
  oauth_client_id: string | null;
  oauth_client_secret: string | null;
  token_env_map: Record<string, string> | null;
  credential_files: CredentialFileSpec[] | null;
  home_mode: string | null;
  working_dir: string | null;
  stdio_env: Record<string, string> | null;
  mcp_protocol_version: string | null;
  connect_timeout_s: number | null;
  idle_timeout_s: number | null;
  max_lifetime_s: number | null;
  max_calls_s: number | null;
  refresh_skew_s: number | null;
}

export function buildServerFromPreConfig(
  preset: McpPresetDefinition,
  fieldValues: Record<string, string>
): PreConfigInstallFields {
  const interpolated = interpolatePresetConfig(preset, fieldValues);
  const authToken = typeof fieldValues.auth_token === 'string' && fieldValues.auth_token ? fieldValues.auth_token : null;
  return {
    transport_type: preset.transportType,
    endpoint_or_command: interpolated.url || interpolated.command || '',
    command_args: interpolated.args || [],
    env_vars: interpolated.env || {},
    headers: preset.headers || {},
    auth_type: preset.authType,
    auth_token: authToken,
    oauth_scopes: preset.requiredScopes || [],
    oauth_issuer: preset.oauthIssuer || null,
    oauth_authorization_endpoint: preset.oauthAuthorizationEndpoint || null,
    oauth_token_endpoint: preset.oauthTokenEndpoint || null,
    oauth_resource: preset.oauthResource || null,
    oauth_authorization_extra_params: preset.oauthAuthorizationExtraParams || null,
    oauth_client_id: typeof fieldValues.oauth_client_id === 'string' ? fieldValues.oauth_client_id : null,
    oauth_client_secret: typeof fieldValues.oauth_client_secret === 'string' ? fieldValues.oauth_client_secret : null,
    token_env_map: preset.tokenEnvMap || null,
    credential_files: (preset.credentialFiles as CredentialFileSpec[] | undefined) || null,
    home_mode: preset.homeMode || null,
    working_dir: preset.workingDir || null,
    stdio_env: preset.stdioEnv || null,
    mcp_protocol_version: preset.mcpProtocolVersion || null,
    connect_timeout_s: preset.connectTimeoutS ?? null,
    idle_timeout_s: preset.idleTimeoutS ?? null,
    max_lifetime_s: preset.maxLifetimeS ?? null,
    max_calls_s: preset.maxCallsS ?? null,
    refresh_skew_s: preset.refreshSkewS ?? null,
  };
}
