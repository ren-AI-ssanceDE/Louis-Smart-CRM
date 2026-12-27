// Zugriffsschutz für den Konfigurations-Endpunkt des Telegram-Gates.
//
// Der Endpunkt liefert den Bot-Token. Er darf nur noch vom eigenen Gate-Container abgerufen werden,
// deshalb prüft der Server einen gemeinsamen Nachweis. Ist kein Nachweis konfiguriert, ist der
// Endpunkt gesperrt (fail-closed) — eine offene Hintertür würde den Zweck aufheben.
import crypto from "node:crypto";

export const GATEWAY_TOKEN_HEADER = "x-gateway-token";
export const GATEWAY_TOKEN_ENV = "CRM_CONFIG_TOKEN";

function expectedToken(): string {
  return (process.env[GATEWAY_TOKEN_ENV] || "").trim();
}

/** True, wenn ein Nachweis konfiguriert ist. Bei false ist der Endpunkt gesperrt. */
export function isGatewayTokenConfigured(): boolean {
  return expectedToken().length > 0;
}

/**
 * Prüft den übergebenen Nachweis zeitkonstant.
 * Beide Seiten werden zuerst gehasht, damit unterschiedliche Längen keinen Rückschluss erlauben.
 */
export function isGatewayRequestAuthorized(headerValue: string | string[] | undefined): boolean {
  const expected = expectedToken();
  if (expected.length === 0) return false;
  const provided = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (typeof provided !== "string" || provided.length === 0) return false;

  const providedHash = crypto.createHash("sha256").update(provided).digest();
  const expectedHash = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}
