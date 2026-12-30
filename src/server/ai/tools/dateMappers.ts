// Gemeinsamer ISO-Mapper fuer Rechnungs-Datums- und Zeitstempel-Spalten.
// Eigenes Modul, damit der Listen-Pfad (crm.ts) und der Detail-Pfad
// (mcpServer.ts) denselben Mapper ohne Import-Zyklus nutzen.

const INVOICE_DATE_KEYS = ["issue_date", "service_date", "due_date"] as const;
const INVOICE_TIMESTAMP_KEYS = ["created_at_utc", "updated_at_utc"] as const;

export function mapInvoiceDates<T extends Record<string, unknown>>(row: T): T {
  const mapped = { ...row };
  for (const key of INVOICE_DATE_KEYS) {
    const v = mapped[key];
    if (v instanceof Date) {
      (mapped as Record<string, unknown>)[key] = v.toISOString().slice(0, 10);
    }
  }
  for (const key of INVOICE_TIMESTAMP_KEYS) {
    const v = mapped[key];
    if (v instanceof Date) {
      (mapped as Record<string, unknown>)[key] = v.toISOString();
    }
  }
  return mapped;
}
