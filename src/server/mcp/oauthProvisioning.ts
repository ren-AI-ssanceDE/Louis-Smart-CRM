import path from 'node:path';
import { McpOAuthTokenRecord } from '../../types.js';

// S20–S23: datengetriebene Unterprozess-Provisionierung.
// Reine Funktionen, damit sie ohne die schwere Engine unit-testbar sind.
// Die Konfiguration (token_env_map, credential_files, home_mode, working_dir,
// stdio_env) kommt aus dem Server-Datensatz — keine hartkodierten Anbieter-Namen.

export interface TokenForInjection {
  access_token: string;
  refresh_token?: string | null;
}

// S20: Token-Injektion über token_env_map. Leeres Mapping setzt kein Env-Token.
export function applyTokenEnvMap(
  envVars: Record<string, string>,
  tokenEnvMap: Record<string, string> | null | undefined,
  token: TokenForInjection | null | undefined
): void {
  if (!token || !tokenEnvMap) return;
  if (tokenEnvMap.access_token) {
    envVars[tokenEnvMap.access_token] = token.access_token;
  }
  if (tokenEnvMap.refresh_token && token.refresh_token) {
    envVars[tokenEnvMap.refresh_token] = token.refresh_token;
  }
}

export function tokenEnvNamesFromMap(
  tokenEnvMap: Record<string, string> | null | undefined
): { access?: string; refresh?: string } {
  return {
    access: tokenEnvMap?.access_token || undefined,
    refresh: tokenEnvMap?.refresh_token || undefined,
  };
}

export function hasOAuthTokenForInjection(token: McpOAuthTokenRecord | null | undefined): boolean {
  return !!(token && token.access_token);
}

// S21: Credential-Dateien über Vorlagen mit Pfad-Sandbox.

export interface CredentialFileSpec {
  path: string;
  content_type?: 'oauth_client_keys' | 'oauth_token' | 'json';
  template?: Record<string, unknown>;
  env?: string;
}

export interface CredentialContext {
  client_id?: string;
  client_secret?: string;
  redirect_uri?: string;
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  scope?: string;
  expiry_date?: number;
}

// Blockiert absolute Pfade und "../"-Ausbrüche — die Datei muss im Basisverzeichnis bleiben.
export function resolveSandboxedPath(baseDir: string, relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) {
    throw new Error(`Credential-Pfad muss relativ sein: ${relPath}`);
  }
  const baseResolved = path.resolve(baseDir);
  const resolved = path.resolve(baseDir, normalized);
  if (resolved !== baseResolved && !resolved.startsWith(baseResolved + path.sep)) {
    throw new Error(`Credential-Pfad verlässt das Verzeichnis: ${relPath}`);
  }
  return resolved;
}

function interpolate(template: string, context: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_all, key: string) => {
    const value = context[key];
    if (value === undefined || value === null) return '';
    if (typeof value === 'string') return value;
    return String(value);
  });
}

function defaultClientKeysContent(ctx: CredentialContext): string {
  const data = {
    web: {
      client_id: ctx.client_id ?? '',
      client_secret: ctx.client_secret ?? '',
      redirect_uris: [ctx.redirect_uri ?? ''],
    },
    installed: {
      client_id: ctx.client_id ?? '',
      client_secret: ctx.client_secret ?? '',
      redirect_uris: [ctx.redirect_uri ?? ''],
    },
  };
  return JSON.stringify(data, null, 2);
}

function defaultTokenContent(ctx: CredentialContext): string {
  const data: Record<string, unknown> = {
    access_token: ctx.access_token ?? '',
    token_type: ctx.token_type ?? 'Bearer',
  };
  if (ctx.refresh_token) data.refresh_token = ctx.refresh_token;
  if (ctx.scope) data.scope = ctx.scope;
  if (ctx.expiry_date) data.expiry_date = ctx.expiry_date;
  return JSON.stringify(data, null, 2);
}

export function renderCredentialFile(spec: CredentialFileSpec, ctx: CredentialContext): string {
  if (spec.template) {
    return interpolate(JSON.stringify(spec.template, null, 2), ctx as Record<string, unknown>);
  }
  if (spec.content_type === 'oauth_client_keys') return defaultClientKeysContent(ctx);
  if (spec.content_type === 'oauth_token') return defaultTokenContent(ctx);
  return '{}';
}

export interface CredentialFileToWrite {
  absolutePath: string;
  relativePath: string;
  content: string;
  env?: string;
}

export function buildCredentialFileList(
  credentialFiles: CredentialFileSpec[] | null | undefined,
  ctx: CredentialContext,
  baseDir: string
): CredentialFileToWrite[] {
  if (!credentialFiles || credentialFiles.length === 0) return [];
  return credentialFiles.map((spec) => ({
    absolutePath: resolveSandboxedPath(baseDir, spec.path),
    relativePath: spec.path,
    content: renderCredentialFile(spec, ctx),
    env: spec.env,
  }));
}

// S22: Home-Verzeichnis des Unterprozesses datengetrieben.
// 'config_dir' setzt HOME auf das Konfigurationsverzeichnis (wo die Credential-
// Dateien liegen); 'default' oder leer verändert nichts.
export function applyHomeMode(
  envVars: Record<string, string>,
  homeMode: string | null | undefined,
  configDir?: string
): void {
  if (homeMode === 'config_dir' && configDir) {
    envVars['HOME'] = configDir;
  }
}

// S23: Basis-Umgebung für Unterprozesse. Server-Wert (stdio_env) überschreibt den
// globalen Wert (mcp_stdio_env_base); leere Werte setzen nichts.
export function applyStdioEnv(
  envVars: Record<string, string>,
  stdioEnv: Record<string, string> | null | undefined,
  baseEnv: Record<string, string> | null | undefined
): void {
  if (baseEnv) Object.assign(envVars, baseEnv);
  if (stdioEnv) Object.assign(envVars, stdioEnv);
}

// S25: ssl_verify → rejectUnauthorized. Streng NUR bei true; false oder leer
// toleriert selbstsignierte Zertifikate (bisheriges Verhalten lokaler Server).
export function resolveTlsRejectUnauthorized(sslVerify: boolean | null | undefined): boolean {
  return sslVerify === true;
}
