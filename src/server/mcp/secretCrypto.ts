// Secret-Verschlüsselung (Task C.3, Plan 2026-08-19)
// ⚠️ 2026-08-19: auth_token_encrypted war KLARTEXT (Spaltenname suggerierte nur Verschlüsselung).
// Echte AES-256-GCM-Verschlüsselung mit Magic-Prefix "lv1:" für idempotente Migration (C.3b).
// Schlüssel-Priorität: (1) Env LOUIS_SECRET_KEY, (2) Key-Datei (automatisch generiert + persistent;
// Pfad über LOUIS_SECRET_KEY_FILE, sonst ~/.louis-crm/louis-secret.key — plattformunabhängig),
// (3) Dev-Fallback nur, wenn keine der beiden verfügbar ist.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const MAGIC = "lv1:";
const ALGO = "aes-256-gcm";
const IV_LEN = 12;
const TAG_LEN = 16;
const DEV_FALLBACK_SECRET = "louis-dev-fallback-key-2026";
const DEFAULT_KEY_FILE = path.join(os.homedir(), ".louis-crm", "louis-secret.key");

let warnedDevKey = false;

function deriveKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

// Liest den Schlüssel aus der Datei oder erzeugt ihn einmalig (0o600) — persistent. Bei
// Fehlern (kein Dateisystem/Schreibrecht) → null → Dev-Fallback.
function readOrCreateKeyFile(filePath: string): string | null {
  try {
    if (fs.existsSync(filePath)) {
      const existing = fs.readFileSync(filePath, "utf8").trim();
      if (existing.length > 0) return existing;
    }
    const secret = crypto.randomBytes(32).toString("hex");
    fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
    fs.writeFileSync(filePath, secret, { encoding: "utf8", mode: 0o600 });
    return secret;
  } catch {
    return null;
  }
}

function getKey(): Buffer {
  const env = process.env.LOUIS_SECRET_KEY;
  if (env && env.length > 0) {
    return deriveKey(env);
  }
  const keyFile = process.env.LOUIS_SECRET_KEY_FILE;
  // Datei-Pfad nur im Produktionsbetrieb oder bei explizitem Pfad nutzen — im
  // Entwicklungs-/Fallback-Modus ohne Pfad direkt auf den Dev-Fallback (kein Dateisystem-Zugriff).
  if (keyFile || process.env.NODE_ENV === "production") {
    const fileSecret = readOrCreateKeyFile(keyFile || DEFAULT_KEY_FILE);
    if (fileSecret) {
      return deriveKey(fileSecret);
    }
  }
  if (!warnedDevKey) {
    warnedDevKey = true;
    console.warn("[MCP Secrets] Kein Verschlüsselungs-Key verfügbar — Dev-Fallback-Key wird verwendet (nur für den Fallback-Modus ohne persistenten Key, NICHT für Produktion!)");
  }
  return deriveKey(DEV_FALLBACK_SECRET);
}

/** True, wenn der Wert bereits verschlüsselt ist (Magic-Prefix). */
export function isEncryptedSecret(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(MAGIC);
}

/** Verschlüsselt einen Klartext-Secret (idempotent: bereits verschlüsselte Werte bleiben). */
export function encryptSecret(plain: string | null | undefined): string | null {
  if (plain === null || plain === undefined || plain === "") return null;
  if (isEncryptedSecret(plain)) return plain;
  const key = getKey();
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return MAGIC + Buffer.concat([iv, tag, enc]).toString("base64");
}

// Ein falscher Schlüssel darf nicht wie falsche Zugangsdaten aussehen: einmal je Schlüssel
// wird protokolliert, dass ein gespeicherter Wert nicht entschlüsselbar ist (ohne Wert, ohne Chiffrat).
const warnedKeyFingerprints = new Set<string>();

function warnDecryptFailure(key: Buffer): void {
  const fingerprint = crypto.createHash("sha256").update(key).digest("hex").slice(0, 8);
  if (warnedKeyFingerprints.has(fingerprint)) return;
  warnedKeyFingerprints.add(fingerprint);
  console.warn(
    `[MCP Secrets] Gespeicherter Wert ist mit dem aktuellen Schlüssel nicht entschlüsselbar (Schlüssel-Fingerabdruck ${fingerprint}). Der Rohwert wird unverändert zurückgegeben — Schlüssel prüfen (LOUIS_SECRET_KEY / LOUIS_SECRET_KEY_FILE).`
  );
}

/** Entschlüsselt mit explizitem Key (Rotation: Legacy-Key → neuer Key, Skript migrate-mcp-secrets.ts). */
export function decryptSecretWithKey(stored: string | null | undefined, key: Buffer): string {
  if (stored === null || stored === undefined || stored === "") return "";
  if (!isEncryptedSecret(stored)) return stored;
  try {
    const raw = Buffer.from(stored.slice(MAGIC.length), "base64");
    const iv = raw.subarray(0, IV_LEN);
    const tag = raw.subarray(IV_LEN, IV_LEN + TAG_LEN);
    const data = raw.subarray(IV_LEN + TAG_LEN);
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    warnDecryptFailure(key);
    return stored; // fail-safe: Wert durchreichen statt werfen
  }
}

/** Entschlüsselt einen gespeicherten Secret. Klartext-Bestand (vor Migration) wird durchgereicht. */
export function decryptSecret(stored: string | null | undefined): string {
  return decryptSecretWithKey(stored, getKey());
}
