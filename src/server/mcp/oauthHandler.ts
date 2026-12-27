import { pool, isUsingFallback, fallbackStore, saveFallbackStore, cleanDbRow } from '../db.js';
import { McpOAuthTokenRecord, McpExternalServer } from '../../types.js';
import { encryptSecret, decryptSecret } from './secretCrypto.js';
import { verifyOAuthState } from './oauthDiscovery.js';
import { resolveOAuthMetadata, exchangeAuthorizationCode, refreshAccessToken } from './oauthFlow.js';
import { isRefreshNeeded, runExclusive, refreshKey, hasValidRefreshToken } from './oauthRefresh.js';

export async function saveMcpOAuthToken(
  tenantId: string,
  serverId: string,
  provider: string,
  accessToken: string,
  refreshToken?: string,
  expiresInSeconds?: number,
  scopes?: string[]
): Promise<void> {
  const expiresAt = expiresInSeconds ? new Date(Date.now() + expiresInSeconds * 1000).toISOString() : null;
  const id = `token_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  if (isUsingFallback) {
    if (!fallbackStore.mcpOauthTokens) fallbackStore.mcpOauthTokens = [];
    const existingIdx = fallbackStore.mcpOauthTokens.findIndex(
      (t) => (t.tenant_id === tenantId || t.tenant_id === '1') && t.server_id === serverId
    );
    const record: McpOAuthTokenRecord = {
      id: existingIdx >= 0 ? fallbackStore.mcpOauthTokens[existingIdx].id : id,
      tenant_id: tenantId,
      server_id: serverId,
      provider,
      // Tokens verschlüsselt speichern (echte AES-256-GCM, Klartext in DB)
      access_token: encryptSecret(accessToken) ?? accessToken,
      refresh_token: encryptSecret(refreshToken) || (existingIdx >= 0 ? fallbackStore.mcpOauthTokens[existingIdx].refresh_token : null),
      expires_at: expiresAt,
      scopes: scopes || null,
      created_at: existingIdx >= 0 ? fallbackStore.mcpOauthTokens[existingIdx].created_at : new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      fallbackStore.mcpOauthTokens[existingIdx] = record;
    } else {
      fallbackStore.mcpOauthTokens.push(record);
    }
    saveFallbackStore();
    return;
  }

  const query = `
    INSERT INTO mcp_oauth_tokens (id, tenant_id, server_id, provider, access_token, refresh_token, expires_at, scopes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (tenant_id, server_id) DO UPDATE SET
      access_token = EXCLUDED.access_token,
      refresh_token = COALESCE(EXCLUDED.refresh_token, mcp_oauth_tokens.refresh_token),
      expires_at = EXCLUDED.expires_at,
      scopes = EXCLUDED.scopes,
      updated_at = NOW()
  `;

  await pool.query(query, [id, tenantId, serverId, provider, encryptSecret(accessToken), encryptSecret(refreshToken) || null, expiresAt, scopes || null]);
}

export async function getMcpOAuthToken(
  tenantId: string,
  serverId: string
): Promise<McpOAuthTokenRecord | null> {
  if (isUsingFallback) {
    if (!fallbackStore.mcpOauthTokens) fallbackStore.mcpOauthTokens = [];
    const record = fallbackStore.mcpOauthTokens.find(
      (t) => (t.tenant_id === tenantId || t.tenant_id === '1') && t.server_id === serverId
    );
    if (!record) return null;
    // C.3b: entschlüsseln (Fallback-Store kann verschlüsselte Werte enthalten)
    return {
      ...record,
      access_token: decryptSecret(record.access_token ?? null),
      refresh_token: decryptSecret(record.refresh_token ?? null) || null
    };
  }

  const res = await pool.query(
    `SELECT * FROM mcp_oauth_tokens WHERE server_id = $1 AND (tenant_id = $2 OR tenant_id = '1') LIMIT 1`,
    [serverId, tenantId]
  );

  if (res.rows.length === 0) return null;
  const row = cleanDbRow(res.rows[0]) as McpOAuthTokenRecord;
  // C.3b: gespeicherte Tokens können verschlüsselt sein (lv1:) — vor Nutzung entschlüsseln
  return {
    ...row,
    access_token: decryptSecret(row.access_token ?? null),
    refresh_token: decryptSecret(row.refresh_token ?? null) || null
  };
}

async function loadOAuthServer(tenantId: string, serverId: string): Promise<McpExternalServer | null> {
  if (isUsingFallback) {
    return (
      fallbackStore.mcp_external_servers?.find(
        (s) => s.id_uuid === serverId && (s.tenant_id === tenantId || s.tenant_id === "1")
      ) ?? null
    );
  }
  const res = await pool.query(
    `SELECT * FROM sys_mcp_external_servers WHERE id_uuid = $1 AND (tenant_id = $2 OR tenant_id = '1') LIMIT 1`,
    [serverId, tenantId]
  );
  return res.rows.length > 0 ? (cleanDbRow(res.rows[0]) as McpExternalServer) : null;
}

function getClientCredentials(
  server: McpExternalServer
): { clientId: string | null; clientSecret: string | undefined } {
  const clientId = server.oauth_client_id ?? null;
  const clientSecret = server.oauth_client_secret_encrypted
    ? decryptSecret(server.oauth_client_secret_encrypted) || undefined
    : undefined;
  return { clientId, clientSecret };
}

// S17: vor Token-Nutzung aktualisieren. Liefert einen gültigen Token zurück —
// bei abgelaufenem/nötigem Refresh wird genau einmal (Single-Flight) erneuert.
export interface OAuthTokenState {
  token: McpOAuthTokenRecord | null;
  reconnectRequired: boolean;
}

export async function getValidOAuthState(
  tenantId: string,
  serverId: string,
  skewSeconds: number = 30
): Promise<OAuthTokenState> {
  const token = await getMcpOAuthToken(tenantId, serverId);
  if (!token) return { token: null, reconnectRequired: false };
  if (!isRefreshNeeded(token.expires_at, skewSeconds)) return { token, reconnectRequired: false };
  // S19: abgelaufen und ohne Refresh-Token → klarer Zustand statt 401-Rauschen.
  if (!hasValidRefreshToken(token)) return { token, reconnectRequired: true };

  try {
    const refreshed = await runExclusive(refreshKey(tenantId, serverId), () =>
      refreshTokenForServer(tenantId, serverId, token)
    );
    return { token: refreshed, reconnectRequired: false };
  } catch {
    // S19: Refresh fehlgeschlagen → klarer Zustand statt 401-Rauschen.
    return { token, reconnectRequired: true };
  }
}

export async function getValidMcpOAuthToken(
  tenantId: string,
  serverId: string,
  skewSeconds: number = 30
): Promise<McpOAuthTokenRecord | null> {
  return (await getValidOAuthState(tenantId, serverId, skewSeconds)).token;
}

// S17 (401-Retry): erzwingt einen Refresh unabhängig von der Ablauf-Entscheidung.
// Wird nach einer 401-Antwort aufgerufen; ohne Refresh-Token bleibt der Bestand.
export async function forceRefreshOAuthToken(
  tenantId: string,
  serverId: string
): Promise<McpOAuthTokenRecord | null> {
  const token = await getMcpOAuthToken(tenantId, serverId);
  if (!token || !hasValidRefreshToken(token)) return token;
  return runExclusive(refreshKey(tenantId, serverId), () =>
    refreshTokenForServer(tenantId, serverId, token)
  );
}

async function refreshTokenForServer(
  tenantId: string,
  serverId: string,
  token: McpOAuthTokenRecord
): Promise<McpOAuthTokenRecord> {
  const refreshToken = token.refresh_token;
  if (!refreshToken) return token;

  const server = await loadOAuthServer(tenantId, serverId);
  if (!server) return token;
  const { clientId, clientSecret } = getClientCredentials(server);
  if (!clientId) return token;

  const metadata = await resolveOAuthMetadata(server);
  const refreshed = await refreshAccessToken({
    metadata,
    refreshToken,
    clientId,
    clientSecret,
    scopes: token.scopes ?? undefined,
  });

  const scopes = refreshed.scope ? refreshed.scope.split(" ") : (token.scopes ?? undefined);
  await saveMcpOAuthToken(
    tenantId,
    serverId,
    metadata.issuer,
    refreshed.access_token,
    refreshed.refresh_token,
    refreshed.expires_in,
    scopes
  );
  return (await getMcpOAuthToken(tenantId, serverId)) ?? token;
}

export async function deleteMcpOAuthToken(
  tenantId: string,
  serverId: string
): Promise<void> {
  if (isUsingFallback) {
    if (!fallbackStore.mcpOauthTokens) fallbackStore.mcpOauthTokens = [];
    fallbackStore.mcpOauthTokens = fallbackStore.mcpOauthTokens.filter(
      (t) => !(t.server_id === serverId && (t.tenant_id === tenantId || t.tenant_id === '1'))
    );
    saveFallbackStore();
    return;
  }

  await pool.query(
    `DELETE FROM mcp_oauth_tokens WHERE server_id = $1 AND (tenant_id = $2 OR tenant_id = '1')`,
    [serverId, tenantId]
  );
}

export async function handleMcpOAuthCallback(
  code: string,
  stateRaw: string,
  redirectUri: string
): Promise<{ success: boolean; message?: string }> {
  const statePayload = verifyOAuthState(stateRaw);
  const { tenantId = "1", serverId, codeVerifier } = statePayload;
  const effectiveRedirectUri = statePayload.redirectUri || redirectUri;

  const server = await loadOAuthServer(tenantId, serverId);
  if (!server) throw new Error("Server nicht gefunden");
  const { clientId, clientSecret } = getClientCredentials(server);
  if (!clientId) throw new Error("Client-ID fehlt im Server-Datensatz");

  const metadata = await resolveOAuthMetadata(server);
  const token = await exchangeAuthorizationCode({
    metadata,
    code,
    redirectUri: effectiveRedirectUri,
    clientId,
    clientSecret,
    codeVerifier,
  });

  const scopes = token.scope ? token.scope.split(" ") : (server.oauth_scopes ?? undefined);
  await saveMcpOAuthToken(
    tenantId,
    serverId,
    metadata.issuer,
    token.access_token,
    token.refresh_token,
    token.expires_in,
    scopes
  );
  return { success: true };
}
