/**
 * Datenbank-/Fallback-Store-Anbindung der Empfänger-Auflösung ().
 *
 * Liefert die Lookups für `resolveRecipientEmail`. Bewusst getrennt von der reinen
 * Auflösungslogik, damit diese ohne Datenbank testbar bleibt.
 */
import { pool, isUsingFallback, fallbackStore } from "../db.js";
import type { Contact, Company } from "../../types.js";
import type { RecipientLookup } from "./recipientResolver.js";

export function buildRecipientLookup(tenantId: string): RecipientLookup {
  return {
    async invoiceRecipient(invoiceId: string): Promise<string | null> {
      if (isUsingFallback) {
        const inv = fallbackStore.invoices?.find(
          (i) => i.id_uuid === invoiceId || i.invoice_number === invoiceId || i.invoice_number?.toLowerCase() === invoiceId.toLowerCase()
        );
        if (!inv) return null;
        const contact =
          fallbackStore.contacts?.find((c) => c.id_uuid === inv.associated_contact_id) ||
          fallbackStore.contacts?.find((c) => c.associated_company_id === inv.associated_company_id && (c.email_address || c.email_2));
        const company = fallbackStore.companies?.find((co) => co.id_uuid === inv.associated_company_id);
        return contact?.email_address || contact?.email_2 || company?.email_address || company?.email_2 || null;
      }
      try {
        // Die Kennung kann eine Rechnungs-UUID oder eine Rechnungsnummer sein. Beide Fälle werden
        // getrennt abgefragt: ein gemeinsamer Vergleich typisiert den Parameter als UUID, und die
        // Nummernsuche scheitert dann an LOWER() (kennt keinen UUID-Typ).
        const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invoiceId);
        const matchClause = looksLikeUuid ? "i.id_uuid = $2" : "LOWER(i.invoice_number) = LOWER($2)";
        const res = await pool.query(
          `SELECT COALESCE(
             ct.email_address, ct.email_2,
             ct_fallback.email_address, ct_fallback.email_2,
             co.email_address, co.email_2
           ) AS target_email
           FROM fiscal_billing_invoices i
           LEFT JOIN core_registry_companies co ON i.associated_company_id = co.id_uuid
           LEFT JOIN core_registry_contacts ct ON i.associated_contact_id = ct.id_uuid
           LEFT JOIN LATERAL (
             SELECT email_address, email_2 FROM core_registry_contacts
             WHERE (associated_company_id = i.associated_company_id OR id_uuid = i.associated_contact_id)
               AND (email_address IS NOT NULL AND email_address != '')
             LIMIT 1
           ) ct_fallback ON i.associated_company_id IS NOT NULL OR i.associated_contact_id IS NOT NULL
           WHERE (i.tenant_id = $1 OR i.tenant_id = '1') AND ${matchClause}
           LIMIT 1`,
          [tenantId, invoiceId]
        );
        return res.rows[0]?.target_email || null;
      } catch (err) {
        console.error(
          "[RecipientResolver] Rechnungs-Empfänger konnte nicht ermittelt werden:",
          err instanceof Error ? err.message : err
        );
        return null;
      }
    },

    async contactByName(text: string): Promise<string | null> {
      if (isUsingFallback) {
        const contact = fallbackStore.contacts?.find(
          (c: Contact) =>
            c.tenant_id === tenantId &&
            (c.full_legal_name?.toLowerCase().includes(text.toLowerCase()) ||
              `${c.first_name || ""} ${c.last_name || ""}`.toLowerCase().includes(text.toLowerCase()))
        );
        return contact?.email_address || contact?.email_2 || null;
      }
      try {
        const res = await pool.query(
          `SELECT COALESCE(ct.email_address, ct.email_2, co.email_address, co.email_2) AS target_email
           FROM core_registry_contacts ct
           LEFT JOIN core_registry_companies co ON ct.associated_company_id = co.id_uuid
           WHERE (ct.tenant_id = $1 OR ct.tenant_id = '1') AND (
             LOWER(ct.full_legal_name) LIKE LOWER($2) OR
             LOWER(ct.first_name || ' ' || ct.last_name) LIKE LOWER($2)
           ) AND (ct.email_address IS NOT NULL OR ct.email_2 IS NOT NULL OR co.email_address IS NOT NULL OR co.email_2 IS NOT NULL)
           LIMIT 1`,
          [tenantId, `%${text}%`]
        );
        return res.rows[0]?.target_email || null;
      } catch (err) {
        console.warn("[RecipientResolver] Kontakt-Empfänger konnte nicht ermittelt werden:", err);
        return null;
      }
    },

    async companyByName(text: string): Promise<string | null> {
      if (isUsingFallback) {
        const company = fallbackStore.companies?.find(
          (co: Company) => co.tenant_id === tenantId && co.full_legal_name?.toLowerCase().includes(text.toLowerCase())
        );
        return company?.email_address || company?.email_2 || null;
      }
      try {
        const res = await pool.query(
          `SELECT COALESCE(co.email_address, co.email_2, ct.email_address, ct.email_2) AS target_email
           FROM core_registry_companies co
           LEFT JOIN core_registry_contacts ct ON ct.associated_company_id = co.id_uuid
           WHERE (co.tenant_id = $1 OR co.tenant_id = '1') AND LOWER(co.full_legal_name) LIKE LOWER($2)
           AND (co.email_address IS NOT NULL OR co.email_2 IS NOT NULL OR ct.email_address IS NOT NULL OR ct.email_2 IS NOT NULL)
           LIMIT 1`,
          [tenantId, `%${text}%`]
        );
        return res.rows[0]?.target_email || null;
      } catch (err) {
        console.warn("[RecipientResolver] Firmen-Empfänger konnte nicht ermittelt werden:", err);
        return null;
      }
    },
  };
}
