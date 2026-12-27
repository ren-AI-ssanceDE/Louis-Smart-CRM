/**
 * Empfänger-Auflösung für den E-Mail-Versand ().
 *
 * Grundsatz: ein nicht auflösbarer Empfänger führt zum Abbruch — es wird NIEMALS ein
 * fremder Kontakt oder eine fremde Firma als Empfänger eingesetzt. Die Auflösungskette
 * ist bewusst zustandslos (Lookups werden injiziert), damit sie ohne Datenbank prüfbar ist.
 */

/** Domänen, die das Produkt selbst als Platzhalter erzeugt hat und die nie versendet werden dürfen. */
export const BLOCKED_EMAIL_DOMAINS = ["kunden.de"] as const;

/**
 * RFC-reservierte Endungen ohne Zustellbarkeit. `.local` ist bewusst NICHT enthalten
 * (kommt in Firmennetzen vor); `example.com` ebenfalls nicht, weil maskierte
 * Bestandsdaten darauf abgebildet sind.
 */
export const BLOCKED_EMAIL_TLDS = ["test", "invalid", "example", "localhost"] as const;

export type RecipientCheckResult = "BLOCKED" | "INVALID";

/** Prüft eine Adresse für den Versandpfad. `null` = versendbar. */
export function checkRecipientAddress(email: string | null | undefined): RecipientCheckResult | null {
  const value = String(email || "").trim().toLowerCase();
  if (!value) return "INVALID";
  const at = value.lastIndexOf("@");
  if (at <= 0 || at === value.length - 1) return "INVALID";
  const domain = value.slice(at + 1);
  if (!domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) return "INVALID";
  if (BLOCKED_EMAIL_DOMAINS.some((blocked) => domain === blocked || domain.endsWith(`.${blocked}`))) {
    return "BLOCKED";
  }
  const tld = domain.split(".").pop() || "";
  if ((BLOCKED_EMAIL_TLDS as readonly string[]).includes(tld)) return "BLOCKED";
  return null;
}

/**
 * Erzwingt die Versendbarkeit einer Adresse (fail-closed).
 *
 * Alle Versandwege rufen diese Prüfung unmittelbar vor dem Aufbau der Verbindung auf; eine
 * gesperrte oder unbrauchbare Adresse bricht den Versand ab. Der Grund wird ausschließlich
 * serverseitig protokolliert, der Aufrufer gibt eine allgemeine Meldung aus.
 */
export function assertSendableRecipient(email: string | null | undefined): void {
  const problem = checkRecipientAddress(email);
  if (!problem) return;
  const reason = problem === "BLOCKED" ? "gesperrte Adresse" : "unbrauchbare Adresse";
  console.error(`[RecipientResolver] Versand verhindert (${reason}): ${String(email || "").trim() || "(leer)"}`);
  throw new Error(
    "Fehler: Diese Empfängeradresse ist nicht zustellbar. Bitte hinterlegen Sie eine gültige Adresse."
  );
}

export interface RecipientLookup {
  /** Empfänger über eine Rechnung (Kontakt → Firma → Rechnungs-E-Mail). */
  invoiceRecipient(invoiceId: string): Promise<string | null>;
  /** Exakter/enthaltener Namens-Treffer bei Kontakten. */
  contactByName(text: string): Promise<string | null>;
  /** Namens-Treffer bei Firmen (nur wenn kein Kontakt gefunden wurde). */
  companyByName(text: string): Promise<string | null>;
}

export type RecipientResolutionError = "NOT_FOUND";

export type RecipientResolution =
  | { ok: true; email: string; via: "direct" | "invoice" | "contact" | "company" }
  | { ok: false; error: RecipientResolutionError; detail: string };

/**
 * Löst einen Empfänger auf: direkte Adresse → Rechnung → Kontakt → Firma.
 * Es gibt KEINEN weiteren Ausweichzweig: bleibt alles leer, ist das Ergebnis `NOT_FOUND`.
 */
export async function resolveRecipientEmail(params: {
  recipientText?: string | null;
  invoiceId?: string | null;
  lookup: RecipientLookup;
}): Promise<RecipientResolution> {
  const text = String(params.recipientText || "").trim();
  const invoiceId = String(params.invoiceId || "").trim();

  if (text.includes("@")) {
    return { ok: true, email: text, via: "direct" };
  }

  if (invoiceId) {
    const fromInvoice = String((await params.lookup.invoiceRecipient(invoiceId)) || "").trim();
    if (fromInvoice.includes("@")) return { ok: true, email: fromInvoice, via: "invoice" };
  }

  if (text.length > 0) {
    const fromContact = String((await params.lookup.contactByName(text)) || "").trim();
    if (fromContact.includes("@")) return { ok: true, email: fromContact, via: "contact" };

    const fromCompany = String((await params.lookup.companyByName(text)) || "").trim();
    if (fromCompany.includes("@")) return { ok: true, email: fromCompany, via: "company" };
  }

  return { ok: false, error: "NOT_FOUND", detail: text };
}
