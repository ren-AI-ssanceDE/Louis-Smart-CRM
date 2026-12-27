// stdio-Lebenszyklus-Logik (Task C.1, Plan 2026-08-19)
// Recycle (idle/age), Ressourcen-Limit (Default 5),
// OAuth-Temp-Dateien-Cleanup (getEnrichedServerEnvAndHeaders schreibt 8 Pfade, Z. 559-604).
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import type { ServerWithConfig } from "./sdkTransport.js";
import { resolveSandboxedPath, type CredentialFileSpec } from "./oauthProvisioning.js";

export interface PoolEntry<T> {
  handle: T;
  lastUsedAt: number;
  openedAt: number;
  isStdio: boolean;
  /** Anzahl der tool/call-Aufrufe seit Session-Öffnung (für Call-basiertes Recycle). */
  callCount?: number;
}

/**
 * stdio-Sessions vergiften sich bei manchen Paketen (z. B. @cocal/google-calendar-mcp@2.8.1)
 * nach einigen Calls: der Prozess hängt still (kein Socket, keine CPU). Workaround (admin-
 * konfigurierbar via max_calls_s): Session nach N Calls recyceln (frischer Prozess = gesund).
 * max_calls_s = NULL → kein Call-basiertes Recycle (nur idle/lifetime).
 */
export function shouldRecycle<T>(entry: PoolEntry<T>, server: ServerWithConfig, now: number): { recycle: boolean; reason?: string } {
  if (!entry.isStdio) return { recycle: false };
  const maxCalls = server.max_calls_s ?? null;
  if (maxCalls !== null && (entry.callCount ?? 0) >= maxCalls) {
    return { recycle: true, reason: `max_calls_s (${maxCalls})` };
  }
  const idleS = server.idle_timeout_s ?? 300;
  const maxS = server.max_lifetime_s ?? 3600;
  if (now - entry.lastUsedAt >= idleS * 1000) {
    return { recycle: true, reason: `idle_timeout_s (${idleS}s)` };
  }
  if (now - entry.openedAt >= maxS * 1000) {
    return { recycle: true, reason: `max_lifetime_s (${maxS}s)` };
  }
  return { recycle: false };
}

/**
 * Ressourcen-Limit: bei Überschreitung wird die älteste idle stdio-Session geschlossen
 * (Entscheid 2026-08-19, Default 5, Admin-Config mcp_stdio_max_sessions).
 * Gibt die zu schließenden Keys zurück (der Aufrufer schließt + entfernt sie).
 */
export function enforceStdioLimit<T>(pool: Map<string, PoolEntry<T>>, maxSessions: number, now: number): string[] {
  const toClose: string[] = [];
  const stdioEntries = [...pool.entries()].filter(([, e]) => e.isStdio);
  if (stdioEntries.length <= maxSessions) return toClose;
  // Älteste idle zuerst (lastUsedAt aufsteigend)
  stdioEntries.sort((a, b) => a[1].lastUsedAt - b[1].lastUsedAt);
  const excess = stdioEntries.length - maxSessions;
  for (let i = 0; i < excess; i++) {
    toClose.push(stdioEntries[i][0]);
  }
  return toClose;
}

/** Die von der Provisionierung erzeugten OAuth-Temp-Datei-Pfade eines Servers.
 * Nutzt dieselbe abgeleitete Pfadfunktion wie getEnrichedServerEnvAndHeaders
 * (K14): mcpDir + resolveSandboxedPath über die konfigurierten credential_files. */
export function oauthTempFilePaths(server: ServerWithConfig): string[] {
  const uidPart = typeof process.getuid === "function" ? String(process.getuid()) : "app";
  const mcpDir = path.join(os.tmpdir(), `louis-mcp-${uidPart}`, `mcp_server_${server.id_uuid}`);
  const credentialFiles = server.credential_files as CredentialFileSpec[] | null | undefined;
  if (!credentialFiles || credentialFiles.length === 0) return [];
  return credentialFiles.map((spec) => resolveSandboxedPath(mcpDir, spec.path));
}

/** Temp-Dateien beim Recycle/Shutdown löschen (nur die bekannten Namen, best-effort). */
export function cleanupOAuthTempFiles(server: ServerWithConfig): void {
  for (const p of oauthTempFilePaths(server)) {
    try {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } catch {
      /* best-effort */
    }
  }
}
