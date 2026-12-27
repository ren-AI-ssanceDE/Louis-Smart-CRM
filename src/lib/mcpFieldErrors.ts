// S29: ordnet eine Verbindungs-/Anbindungs-Fehlermeldung genau EINEM Formularfeld zu.
// Nicht zuordenbare Fehler liefern null → die UI zeigt eine generische Meldung
// (Grund im Server-Log); die Feldmarkierung ergänzt die Regel „Fehler nie über den
// Browser", sie ersetzt sie nicht. Liegt in src/lib, damit Server UND UI dieselbe
// Zuordnung nutzen (keine Doppelpflege).

export type McpFieldKey =
  | 'oauth_client_id'
  | 'oauth_client_secret'
  | 'oauth_scopes'
  | 'endpoint_or_command'
  | 'command_args'
  | 'connect_timeout_s';

export function mapMcpErrorToField(error: string | null | undefined): McpFieldKey | null {
  if (!error) return null;
  const msg = error.toLowerCase();

  // 401 / invalid_client → Client-ID (Secret wird als zweiter Kandidat mitgeführt).
  if (/401|\binvalid_client\b|\binvalid client\b|\bunauthorized\b/.test(msg)) {
    return 'oauth_client_id';
  }

  // 403 / insufficient_scope → Scopes.
  if (/403|\binsufficient_scope\b|\binsufficient scope\b|\bscope\b/.test(msg)) {
    return 'oauth_scopes';
  }

  // Prozess startet nicht → Befehl/Argumente.
  if (/command not found|\benoent\b|no such file|spawn.*failed|exec format|not recognized as (an internal|a cmdlet)|cannot find module/.test(msg)) {
    return 'endpoint_or_command';
  }

  // Zeitüberschreitung beim Verbinden → Endpoint/Timeouts.
  if (/timeout|timed out|zeitüberschreitung|abgebrochen|econnrefused|enotfound/.test(msg)) {
    return 'connect_timeout_s';
  }

  return null;
}
