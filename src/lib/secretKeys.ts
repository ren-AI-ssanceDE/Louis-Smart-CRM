// Erkennung von Geheimnis-Schlüsseln in Umgebungsvariablen.
// Liegt in lib, damit Server UND Admin-Oberfläche dieselbe Regel benutzen (keine zweite Kopie).
// Bewusst ohne Node-Abhängigkeiten — dieses Modul wird auch ins Frontend-Bundle gezogen.

// Ein Segment muss exakt eines der Wörter sein, damit MONKEY oder KEYBOARD nicht als Geheimnis gilt.
const SECRET_KEY_PATTERN =
  /(^|_)(SECRET|PASSWORT|PASSWORD|TOKEN|API_KEY|APIKEY|CREDENTIAL|CREDENTIALS|AUTH|KEY)($|_)/i;

// Struktur-Schlüssel tragen nie ein Geheimnis: Endungen auf ID/URL/URI/ENDPOINT/HOST/PORT/PATH
// sowie öffentliche Schlüssel und Keystores.
const SECRET_KEY_EXCLUSIONS: readonly RegExp[] = [
  /(URL|URI|ENDPOINT|HOST|PORT|PATH|ID)$/i,
  /^ID$/i,
  /PUBLIC[_-]?KEY/i,
  /KEYSTORE/i,
];

/** True, wenn der Schlüssel einer Umgebungsvariablen ein Geheimnis trägt. */
export function isSecretEnvKey(key: string): boolean {
  const normalized = key.trim();
  if (normalized.length === 0) return false;
  if (SECRET_KEY_EXCLUSIONS.some((re) => re.test(normalized))) return false;
  return SECRET_KEY_PATTERN.test(normalized);
}
