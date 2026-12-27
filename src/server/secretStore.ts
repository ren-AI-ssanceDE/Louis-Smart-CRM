// Zentrale Secret-Schicht.
//
// Ein Ort entscheidet, welche Datenbank-Spalten und welche Umgebungsvariablen-Schlüssel
// Geheimnisse tragen, und wandelt deren Werte idempotent über secretCrypto.
//
// Warum eine Allowlist und kein Namensmuster für Spalten: ein Muster wie TOKEN trifft auch
// oauth_token_endpoint (eine URL) — dann würde ein Wert verschlüsselt, der gar kein Geheimnis ist.
// Die Spaltenliste ist deshalb gemessen (information_schema) und wird nur bewusst erweitert.
//
// Bewusste Ausnahme: auth_secret (Signaturgeheimnis der Sitzungen) wird nicht verschlüsselt.
import { decryptSecret, encryptSecret, isEncryptedSecret } from "./mcp/secretCrypto.js";
import { isSecretEnvKey } from "../lib/secretKeys.js";

export { isSecretEnvKey };

/**
 * Datenbank-Spalten, deren Wert ein Geheimnis ist (gemessen am Bestand, 18.11.2026).
 *
 * Hinweis für Erweiterungen: zwei Bereiche haben heute KEINEN Schreibpfad im Code und sind deshalb
 * nur vorsorglich enthalten — `basic_auth_password`/`session_token` der Gateway-Konfiguration und
 * `mcp_stdio_env_base` (JSONB, wird gelesen und angewendet, aber von keiner Stelle geschrieben).
 * Wird dort je ein Schreibpfad ergänzt, MUSS er über diese Schicht laufen, sonst entsteht neuer
 * Klartext. Bewusste Ausnahme bleibt `auth_secret` (Signaturgeheimnis der Sitzungen).
 */
export const DB_SECRET_COLUMNS: readonly string[] = [
  "api_key_secret",
  "embedding_api_key_secret",
  "smtp_password_secret",
  "bot_token",
  "stt_api_key",
  "google_api_key",
  "basic_auth_password",
  "session_token",
  "access_token",
  "refresh_token",
  "auth_token_encrypted",
  "oauth_client_secret_encrypted",
  "client_cert",
  "client_key",
  "custom_headers",
];

const DB_SECRET_COLUMN_SET = new Set(DB_SECRET_COLUMNS.map((c) => c.toLowerCase()));

/** True, wenn der Spaltenname zu einem Geheimnis gehört. */
export function isSecretColumn(columnName: string): boolean {
  return DB_SECRET_COLUMN_SET.has(columnName.toLowerCase());
}

function mapSecretEnvValues(
  env: Record<string, string> | null | undefined,
  transform: (value: string) => string
): Record<string, string> {
  const source = env ?? {};
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (typeof value === "string" && isSecretEnvKey(key)) {
      result[key] = transform(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/** Verschlüsselt Secret-Felder einer env_vars-Map; andere Felder bleiben unverändert. Idempotent. */
export function encryptEnvVarsSecrets(
  env: Record<string, string> | null | undefined
): Record<string, string> {
  return mapSecretEnvValues(env, (value) => encryptSecret(value) ?? value);
}

/** Entschlüsselt Secret-Felder einer env_vars-Map; Klartext wird durchgereicht. */
export function decryptEnvVarsSecrets(
  env: Record<string, string> | null | undefined
): Record<string, string> {
  return mapSecretEnvValues(env, (value) => decryptSecret(value));
}

/** True, wenn irgendein Feld der Umgebung als Geheimnis gilt (Diagnose/Protokollmodus). */
export function secretEnvKeys(env: Record<string, string> | null | undefined): string[] {
  return Object.keys(env ?? {}).filter((key) => isSecretEnvKey(key));
}

/**
 * Verschlüsselt Secret-Spalten einer Zeile (Objektform), idempotent.
 * Wird für den lokalen JSON-Speicher genutzt, damit dort kein Klartext landet.
 */
export function encryptSecretFields<T extends Record<string, unknown>>(row: T): T {
  const record: Record<string, unknown> = row;
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string" && value.length > 0 && isSecretColumn(key)) {
      record[key] = encryptSecret(value);
    }
  }
  return row;
}

/**
 * Entschlüsselt Secret-Spalten einer einzelnen Zeile (Objektform).
 * Nicht-String-Werte und unbekannte Spalten bleiben unangetastet.
 */
export function decryptSecretFields<T extends Record<string, unknown>>(row: T): T {
  const record: Record<string, unknown> = row;
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string" && isSecretColumn(key)) {
      record[key] = decryptSecret(value);
    }
  }
  return row;
}

interface SecretResultLike {
  fields?: ReadonlyArray<{ name: string }> | null;
  rows?: unknown;
}

/**
 * Entschlüsselt Secret-Spalten eines pg-Ergebnisses an Ort und Stelle und gibt dasselbe
 * Ergebnisobjekt zurück (die Typen von pool.query bleiben dadurch unberührt).
 * Der Ausgabespaltenname entscheidet — ein Alias umgeht die Entschlüsselung bewusst.
 */
export function decryptSecretResult<T extends SecretResultLike>(result: T): T {
  const fields = result.fields;
  if (!Array.isArray(fields) || !Array.isArray(result.rows)) return result;

  const secretIndexes: number[] = [];
  for (let i = 0; i < fields.length; i++) {
    if (isSecretColumn(fields[i].name)) secretIndexes.push(i);
  }
  if (secretIndexes.length === 0) return result;

  for (const row of result.rows as unknown[]) {
    if (!row || typeof row !== "object") continue;
    if (Array.isArray(row)) {
      for (const index of secretIndexes) {
        const value: unknown = row[index];
        if (typeof value === "string") row[index] = decryptSecret(value);
      }
      continue;
    }
    const record = row as Record<string, unknown>;
    for (const index of secretIndexes) {
      const name = fields[index].name;
      const value = record[name];
      if (typeof value === "string") record[name] = decryptSecret(value);
    }
  }
  return result;
}

/**
 * Wandelt benannte Bereiche eines Speicherobjekts (Objekt oder Array von Objekten).
 * Deckt Secret-Spalten nach Allowlist UND env_vars-Maps nach Schlüsselmuster ab.
 * Wird für den lokalen JSON-Speicher genutzt — dort gibt es keinen Query-Pfad.
 */
export function transformSecretBranches(
  store: Record<string, unknown>,
  branches: readonly string[],
  mode: "encrypt" | "decrypt"
): void {
  for (const branch of branches) {
    const value = store[branch];
    if (!value || typeof value !== "object") continue;
    const items: unknown[] = Array.isArray(value) ? value : [value];
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      if (mode === "encrypt") {
        encryptSecretFields(record);
      } else {
        decryptSecretFields(record);
      }
      const envVars = record.env_vars;
      if (envVars && typeof envVars === "object" && !Array.isArray(envVars)) {
        const envRecord = envVars as Record<string, string>;
        record.env_vars =
          mode === "encrypt" ? encryptEnvVarsSecrets(envRecord) : decryptEnvVarsSecrets(envRecord);
      }
    }
  }
}

/** Liste der Secret-Spalten, die in diesem Ergebnis vorkommen (Protokollmodus). */
export function secretColumnsInResult(result: SecretResultLike): string[] {
  const fields = result.fields;
  if (!Array.isArray(fields)) return [];
  return fields.map((field) => field.name).filter((name) => isSecretColumn(name));
}

/** True, wenn ein gespeicherter Wert bereits verschlüsselt ist (Weitergabe an Skripte). */
export function isStoredSecretEncrypted(value: string | null | undefined): boolean {
  return isEncryptedSecret(value);
}
