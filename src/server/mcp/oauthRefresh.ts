import { McpOAuthTokenRecord } from '../../types.js';

// S16: Refresh-Entscheidung (reine Funktion) + Single-Flight-Sperre je Server.
// Der Vorlauf (Skew) kommt aus der Admin-Config (mcp_oauth_refresh_skew_s),
// Default hier 30 s — konsistent mit getMcpAdminConfig.

export function isRefreshNeeded(
  expiresAt: string | null | undefined,
  skewSeconds: number = 30,
  now: number = Date.now()
): boolean {
  if (!expiresAt) return false;
  const expiresMs = Date.parse(expiresAt);
  if (Number.isNaN(expiresMs)) return false;
  return now >= expiresMs - skewSeconds * 1000;
}

export function refreshKey(tenantId: string, serverId: string): string {
  return `${tenantId}:${serverId}`;
}

// Single-Flight: parallele Refresh-Aufrufe für denselben Server teilen sich
// genau EIN laufendes Promise; der Lock wird in jedem Fall (auch bei Fehler)
// wieder freigegeben, damit ein späterer Aufruf erneut refreshen kann.
const refreshInFlight = new Map<string, Promise<unknown>>();

export async function runExclusive<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = refreshInFlight.get(key);
  if (existing) return existing as Promise<T>;
  const p = fn().finally(() => {
    if (refreshInFlight.get(key) === p) refreshInFlight.delete(key);
  });
  refreshInFlight.set(key, p);
  return p;
}

export function hasValidRefreshToken(token: Pick<McpOAuthTokenRecord, 'refresh_token'> | null): boolean {
  return !!(token && token.refresh_token);
}
