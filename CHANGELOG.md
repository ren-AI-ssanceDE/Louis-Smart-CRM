# Changelog — Louis Smart CRM

Alle wesentlichen Änderungen pro Version. Format basiert auf [Keep a Changelog](https://keepachangelog.com/).

## [2.2.5] — 2026-12-31

- **Erweiterungen:** Inhalte aus jedem Kanal — Wetter, Projektstatus, E-Mail, Kalender, Dokument oder beliebige MCP-Daten — lassen sich zentral als Datei im Wissensvault, beim Unternehmen oder beim Kontakt speichern. Text-/Web-Formate werden durchsuchbar indexiert, PDFs als Datei abgelegt.
- **Erweiterungen:** Louis AI findet die passenden MCP-Werkzeuge für eine Anfrage gezielt (Suche und Basis-Set statt aller Werkzeuge auf einmal).
- **Sicherheit:** Security Policy mit privatem Meldeweg für Sicherheitsmeldungen.

## [2.2.4] — 2026-12-30

- **Erweiterungen:** Die CRM-Funktionen stehen jetzt auch eigenen Oberflächen zur Verfügung — Lesen und Schreiben lassen sich getrennt freigeben, und der Builder weist darauf hin, wenn für eine Anfrage keine passende Datenquelle verfügbar ist.
- **Erweiterungen:** Die Rechnungsliste reicht Datum und Betrag wieder korrekt durch — Monats-Auswertungen in eigenen Oberflächen zeigen dadurch vollständige Beträge über alle Monate statt leerer Einträge.

## [2.2.3] — 2026-12-29

- **Bedienung:** Der Verwaltungsbereich ist jetzt vollständig zweisprachig. Alle Beschriftungen, Menüpunkte und Formulare folgen durchgängig der gewählten Sprache (Deutsch/Englisch) — zuvor blieben einzelne Bereiche unübersetzt.

## [2.2.2] — 2026-12-28

- **Sicherheit:** Sicherheitsmeldung in einem internen Baustein behoben.

## [2.2.1] — 2026-12-28

- **Abhängigkeiten:** Zentrale Bausteine auf den aktuellen Stand gebracht (E-Mail-Versand, MCP-Anbindung, Anmeldung, Tabellen-Import) und eine Reihe von Sicherheitsmeldungen behoben.
- **MCP-Verbindung:** Umleitungen auf eine andere Adresse werden wieder korrekt verfolgt.

## [2.2.0] — 2026-12-12

- **UI-Plugins:** Eigene Ansichten und Funktionen direkt im CRM — per Beschreibung in natürlicher Sprache erzeugt oder als TypeScript-Datei eingebunden; erscheinen als eigene Seite, Dashboard-Kachel oder Admin-Tab. Mit Werkzeugverzeichnis, eigenem Speicher je Plugin (mit einstellbarer Grenze) und Fehlerkanal.
- **MCP-Anbindung:** Generische OAuth-Anbindung mit automatischer Token-Erneuerung — jeder Dienst mit oder ohne OAuth anbindbar, ohne fest verdrahtete Vorgaben; jede Server-Einstellung liegt im Admin-Bereich.
- **MCP-Toolaufrufe:** Jeder Aufruf hält strikt das Schema des Ziel-Dienstes ein — Dienste mit strenger Prüfung weisen Louis nicht mehr wegen zusätzlicher Felder ab.
- **MCP-Listenparameter:** Kommagetrennte Werte für Listen-Parameter wandelt Louis automatisch in echte Listen um — Wetter-Kacheln und ähnliche Abfragen laufen zuverlässig.
- **Plugin-Builder:** Listen-Parameter werden beim Erzeugen eines Plugins direkt als Liste geschrieben.
- **Sicherheit:** Zugangsdaten werden zentral verschlüsselt gespeichert und entschlüsselt ausgeliefert; der Schlüssel entsteht automatisch.
- **Telegram-Dienst:** Die Konfiguration setzt jetzt einen Nachweis voraus.
- **Installation:** Das Datenbank-Passwort kommt aus der Umgebungs-Vorlage; die Anleitung führt Schritt für Schritt durch den Start.

## [2.1.17] — 2026-10-23

- **E-Mail-Versand:** Zu große Anhänge werden mit einer klaren Meldung abgefangen (Grenze konfigurierbar); die Zertifikatsprüfung des Servers ist standardmäßig aktiv und lässt sich für eigene Server gezielt lockern.
- **Kontakt- und Firmenlisten:** Überlange Felder werden beim Anzeigen gekürzt, Listen bleiben vollständig statt leer.
- **Datenherkunft:** Beim Bearbeiten eines Kontakts bleibt die Kennzeichnung (automatisch oder manuell angelegt) unverändert erhalten.
- **Vektorsuche:** Sehr große Einbettungsmodelle fallen sauber auf eine fallback-Suche zurück statt abzubrechen.
- **Eigenbetrieb:** Das Datenbank-Passwort kommt aus der Umgebung statt aus einer festen Vorgabe, und die internen Dienste sind nur noch lokal erreichbar.

## [2.1.16] — 2026-09-10

- **Offene Rechnungen erscheinen wieder zuverlässig unter „Offen":** In der Rechnungsliste blieb der Reiter „Offen" leer, obwohl offene Rechnungen vorhanden waren — auch nach dem Buchen einer Rechnung landete man auf einer leeren Ansicht. Jetzt zeigt der Reiter alle offenen Belege, einschließlich überfälliger, und die Zählung am Reiter passt zur angezeigten Liste.
- **Klarere Status-Kennzeichnungen:** Offene Rechnungen tragen „OFFEN", überfällige „ÜBERFÄLLIG", stornierte „STORNIERT".
- **Angebotsliste:** Der Reiter „Abgelehnt" zeigt abgelehnte Angebote, die Kennzeichnung trägt lesbaren Text, und abgelehnte Angebote sind schreibgeschützt.

## [2.1.15] — 2026-09-03

- **MCP-Zugriffe auf Kanban-Karten führen erteilte Berechtigungen zuverlässig aus:** Wenn ein API-Schlüssel die Berechtigung zum Löschen oder Ändern von Karten besitzt, wird die Aktion jetzt sofort und dauerhaft ausgeführt — vorher erschien in diesen Fällen eine Entwurfs-Meldung, obwohl kein Entwurfs-Workflow vorgesehen war. Auch aus automatisierten Abläufen heraus schreiben Kanban-Schritte jetzt direkt.
- **Karten bleiben immer ihrem Board zugeordnet:** Beim Anlegen und Verschieben von Karten wird geprüft, dass die Ziel-Spalte wirklich zum gewählten Board gehört. Die Datenbank erzwingt diese Konsistenz zusätzlich technisch — Karten können nicht mehr in einem Zustand landen, in dem sie keiner sichtbaren Spalte zugeordnet sind, aber dennoch mitgezählt werden.

## [2.1.14] — 2026-09-02

- **Notizen aus automatisierten Abläufen werden zuverlässig gespeichert:** In gelernten Workflows, in denen ein Schritt auf die Ergebnisse vorheriger Schritte zugreift (zum Beispiel eine Analyse, gefolgt von einer Notiz), wurde die Notiz unter bestimmten Umständen nicht angelegt. Jetzt wird die eigentliche Anweisung sauber von den vorherigen Ergebnissen getrennt — die Notiz entsteht zuverlässig mit dem gewünschten Text.

## [2.1.13] — 2026-09-01

- **Der LLM Council läuft jetzt zuverlässig durch:** Die Berater-Runden haben kein starres Zeitlimit mehr — das Timeout ist im Admin-Bereich einstellbar, und schlägt ein Berater beim ersten Versuch fehl, wird automatisch ein zweiter Versuch unternommen, bevor ehrlich über einen Ausfall berichtet wird. Damit landen Diskussionen nicht mehr „stumm“ im Zeitlimit, sondern kommen zu einem echten Ergebnis.
- **Der Rat sitzt jetzt sichtbar am Tisch:** Während einer Debatte zeigt eine Tisch-Ansicht die fünf Berater und den Vorsitzenden. Sobald ein Berater seine Antwort liefert, wird sein Platz grün — der Fortschritt der Runde ist jederzeit sichtbar, inklusive Antwortzeiten und Laufzeit, statt eines leeren „Berechne…“.
- **Neuer Auto-Modus für komplette Debatten:** Mit einem Schalter bei der Erstellung startet Runde 1 wie gewohnt manuell — danach wechseln und starten die Folgerunden und die abschließende Synthese vollautomatisch. Ohne Auto-Modus bleibt alles beim gewohnten manuellen Ablauf, die Tisch-Ansicht bleibt nach jeder Runde sichtbar.
- **Datei-Anhänge per Drag & Drop werden zuverlässig angehängt:** Zieht man eine Datei in den Mail-Dialog, wird sie jetzt korrekt als Anhang übernommen, statt versehentlich heruntergeladen zu werden.

## [2.1.12] — 2026-08-31

- **Firma-Bedingungen in gelernten Workflows treffen exakt die genannte Firma:** Wird ein Ablauf gelernt wie „Wenn ein Kontakt angelegt wird, der zur Firma ‚Muster GmbH' gehört …“, wird jetzt der vollständige Firmenname als Bedingung übernommen — die Automatisierung greift nur beim passenden Unternehmen, nicht mehr bei einer beliebigen Firma mit ähnlichem Namen. Die Zuordnung bevorzugt zudem den exakten Namen und ist bei ähnlichen Firmennamen eindeutig.
- **Automatisierte Anbindungen können Workflows mit den Katalog-Tool-Namen lernen:** Externe Systeme (über MCP) können Workflows jetzt mit den Namen anlegen, die ihnen die Schnittstelle selbst anbietet (z. B. „Notiz erstellen“) — intern werden diese automatisch auf die ausführbaren Abläufe übersetzt. Reine Lese-Funktionen bleiben weiterhin bewusst außen vor, damit keine Abläufe gespeichert werden, die nicht ausführbar sind.
- **Fehlgeschlagene Aufgaben werden ehrlich gemeldet:** Schlägt ein Tool oder eine Anbindung fehl (z. B. weil eine E-Mail nicht erstellt werden konnte), meldet Louis das jetzt als Fehler — statt stillschweigend eine erfundene Erfolgsmeldung mit nicht existierender Bestätigungsnummer auszugeben. Die Beschreibung der E-Mail-Erstellung weist zudem deutlich auf den internen Entwurfs- und Freigabeprozess hin.

## [2.1.11] — 2026-08-29

- **KI-Suche über Namen funktioniert zuverlässig:** Fragt ihr den KI-Assistenten nach einem Kontakt, einer Firma oder einer Rechnung (z. B. „Zeige mir den Kontakt Max Mustermann"), findet er den Eintrag jetzt zuverlässig — die Namenssuche nutzt das korrekte Suchfeld, auch wenn ältere Anfragen weiterhin gültig sind.
- **Gelernte Workflows entsprechen exakt dem gelernten Ablauf:** Werden Abläufe aus dem Chat gelernt („Wenn ein Kontakt angelegt wird …"), speichert das System den Inhalt der aktuellen Anweisung — nicht mehr Inhalte aus früheren Gesprächen. Firma-Bedingungen („…der zur Firma X gehört") werden als Trigger-Bedingung übernommen.
- **Workflow-Ziele treffen den auslösenden Eintrag:** Ein Workflow-Schritt wie „lege eine Notiz am Kontakt an" bezieht sich jetzt auf den Kontakt, der das Ereignis ausgelöst hat — die Notiz landet am richtigen Eintrag.
- **Firmenauflösung in Workflows weiter abgesichert:** Die Zielsuche über Firmennamen („an der Firma X", „am Unternehmen Y") funktioniert in allen Betriebsmodi konsistent.

## [2.1.10] — 2026-08-29

- **Firmenauflösung in automatisierten Abläufen korrigiert:** Workflows, die eine Firma anhand ihres Namens suchen, funktionieren wieder zuverlässig — die Suche nutzt jetzt das korrekte Namensfeld.

## [2.1.9] — 2026-08-28

- **Anzeigename wird bei Namensänderungen synchron gehalten:** Ändert ihr Vor- oder Nachnamen eines Kontakts, wird der Anzeigename automatisch mitgeführt — in der Oberfläche, über Schnittstellen und in automatisierten Abläufen.
- **Namensfelder vor versehentlicher Überschreibung geschützt:** Ein übergebener Anzeigename kann die Vor-/Nachnamensfelder nicht mehr ungewollt verändern.

## [2.1.8] — 2026-08-28

- **Kontakte über MCP mit allen Feldern anlegen und bearbeiten:** Externe Anbindungen (z. B. KI-Assistenten) können jetzt sämtliche Kontaktdaten übergeben — von Anrede, Adresse und Telefon bis zu Bankdaten, USt-IdNr., Opt-ins und Labels. Bisher gingen weitergehende Angaben verloren.
- **Vollständige Kontaktdaten bei Anlage und Änderung:** Alle Eingaben werden zuverlässig gespeichert — auch verantwortliche Person, Preisliste und weitere Detailfelder.

## [2.1.7] — 2026-08-25

- **Workflow-E-Mails enthalten jetzt den echten Inhalt:** E-Mails aus automatisierten Abläufen (z. B. nach einem Datei-Upload) werden mit dem befüllten Vorlagen-Inhalt erstellt statt mit einer leeren oder fehlerhaften Nachricht — als Entwurf zur Freigabe, sofern kein Sofortversand eingestellt ist.
- **Zuverlässigere Workflow-Ausführung:** Ergebnisse vorheriger Schritte fließen in nachfolgende Schritte ein; Warte- und Bedingungs-Schritte bleiben davon unberührt und laufen exakt wie konfiguriert.
- **Kontakt-Bezüge in Workflows verbessert:** „Lege eine Notiz am Kontakt … an" findet den richtigen Kontakt auch bei ausführlichen Formulierungen.
- **Kleinere UI-Korrektur:** Die Bedingungs-Editoren im Workflow-Formular nutzen die volle Breite — Auswahlfelder zeigen ihre Beschriftung, Eingabefelder laufen nicht mehr über den Rand.

## [2.1.6] — 2026-08-25

### 🎯 Fokus: Stabile Workflows & vollständige Kontrolle über automatisierte Abläufe

#### 📋 Workflow-Liste mit Pagination
* Die Liste der erlernten Workflows ist jetzt paginiert (5/10/20 pro Seite) —
  auch bei vielen Workflows bleiben alle Abläufe sichtbar und auffindbar.

#### 🔒 Keine internen Bezeichnungen mehr im Workflow-Lernen
* Wenn Louis einen Workflow per Chat lernt, wird nur noch eine **saubere,
  verständliche Beschreibung** gespeichert — keine technischen/rohen
  Prompt-Anteile mehr, die den Workflow in der Übersicht unlesbar machten.

#### 🛡️ Workflow-Lernen zuverlässig & ohne Duplikate
* Der Lern-Auftrag per Chat legt den Workflow jetzt **genau einmal** an —
  zuvor konnte Louis den Ablauf zusätzlich ein zweites Mal mit eigenem Namen
  speichern.

#### 🔧 Bedingungen (Trigger-Filter) robuster
* Ungültige Bedingungs-Einträge (z. B. aus früheren Versionen oder
  automatisiert angelegt) werden beim Anzeigen bereinigt — Workflows mit
  solchen Bedingungen **verschwinden nicht mehr** aus der Liste und lassen
  sich wieder bearbeiten.

#### 🧪 Qualität
* Umfangreiche Absicherung aller Workflow-Pfade (Lernen, Trigger, Bedingungen,
  Pagination, Ausführung) in den automatisierten Tests ergänzt.

## [2.1.5] — 2026-08-24

### 🎯 Fokus: Zuverlässige Workflow-Trigger & stabiles Workflow-Lernen

#### ⚡ Datei-Upload-Trigger funktionieren jetzt überall
* Dateien, die direkt über die **Kontakt- oder Firmen-Seite** hochgeladen werden,
  lösen jetzt zuverlässig Workflow-Trigger aus (z. B. „Wenn eine Datei mit dem
  Namen Businessplan hochgeladen wird → …“). Zuvor griff der Trigger nur bei
  einem Teil der Upload-Wege — der direkte Upload in Kontakt/Unternehmen blieb
  stumm.

#### 🤖 Louis lernt Workflows zuverlässig per Chat
* Der Auftrag „Lerne einen Workflow: Wenn … hochgeladen/bezahlt/fällig wird →
  …“ führt jetzt **deterministisch** zum Anlegen des Workflows — unabhängig
  von der Modell-Entscheidung. Zuvor konnte Louis den Auftrag gelegentlich nur
  als Notiz „merken“, ohne den Workflow tatsächlich anzulegen (der Trigger
  fehlte dann).

#### 🧪 Qualität
* E2E-Absicherung für den echten Upload-Pfad ergänzt.

## [2.1.4] — 2026-08-24

### 🎯 Fokus: Präzise Automatisierung (Trigger-Bedingungen, Wissens-Upload) & Testtiefe

#### ⚡ Workflow-Trigger mit Bedingungen
* Ereignis-Trigger lassen sich jetzt **eingrenzen**: Bedingungen wie „Unternehmen gleich X“ oder „Dateiname endet auf .pdf“ bestimmen, wann ein Workflow startet.
* **UND/ODER-Verknüpfung**: Mehrere Bedingungen werden wahlweise mit „alle müssen passen“ (UND) oder „mindestens eine reicht“ (ODER) verbunden.
* Der angereicherte Ereignis-Payload enthält für Uploads zusätzlich die zugeordnete Firma — Bedingungen auf Unternehmensebene funktionieren damit für Kontakt- und Firmen-Dateien gleichermaßen.

#### 🧠 Internes Wissen als Trigger
* Neues Ereignis `knowledge.file_uploaded`: Workflows können auf Uploads **ins interne Wissen** reagieren (z. B. „bei neuer Markdown-Datei eine Notiz anlegen“).

#### 🤖 Louis lernt Workflows mit Triggern
* Louis kann im Chat Workflows **mit Trigger** speichern (z. B. „Wenn eine Datei an die Firma X hochgeladen wird, lege eine Notiz an“) — Ereignis, Bedingungen und Verknüpfung werden übernommen.
* Unstrukturierte Lern-Inputs mit Trigger-Hinweisen („wenn … hochgeladen“, „sobald … bezahlt“) werden automatisch erkannt.

#### 🧪 Qualität
* Mutation-Test-Abdeckung der Authentifizierungs-Logik deutlich erhöht (Zielschwelle von 60 % erreicht) — Login, Token- und Session-Pfade sowie die Schlüsselverwaltung sind jetzt testseitig abgesichert.

## [2.1.3] — 2026-08-22

### 🎯 Fokus: Bedienbarkeit & Konsistenz (Council, E-Mail-Anhänge, Rückfragen)

#### 🗣️ LLM Council: einheitliche Bedienoberfläche
* Die Council-Seite (Multi-LLM-Diskussionsforum) nutzt jetzt durchgängig die CRM-Design-Sprache: Standard-Seitenkopf, einheitliche Karten-, Button- und Eingabestile, wiederverwendete Dialog-Komponente statt eigener Fenster.
* Die Session-Übersicht (vergangene Debatten) bleibt als Seitenleiste erhalten — im gewohnten Look der übrigen Module.
* Redundante Bedienelemente entfernt: ein klarer Einstieg für neue Debatten.

#### 📎 E-Mail-Anhänge: Auswahl per Suche + Drag & Drop
* Die Anhangs-Auswahl im E-Mail-Dialog ist jetzt eine Such-Combobox: Live-Filterung, bereits angehängte Dateien sind markiert, Escape/Outside-Klick schließt die Auswahl.
* Anhänge lassen sich zusätzlich per Drag & Drop direkt in den Dialog ziehen.
* Behoben: Das Auswahl-Dropdown wurde am Dialogrand abgeschnitten und ist jetzt vollständig lesbar.

#### 💬 Rückfragen: Antworten schließen die Frage
* Beantwortet Louis im Chat eine offene Rückfrage (z. B. aus einem Workflow), wird diese automatisch als beantwortet markiert — der Rückfrage-Pool bleibt sauber.

#### 🧪 Qualität
* Test-Suite vollständig grün und reproduzierbar (683 Unit-Tests), deterministische UI-Tests für den Council ergänzt.

## [2.1.2] — 2026-08-21

### 🎯 Fokus: Zuverlässigkeit der KI-Pfade (Vault, Kalender, Tokens, Live-Status)

#### 🐛 Vault-Suche: doppelt-verschachtelte Query behoben
- **Kern-Fix:** Tool-Vertrag korrigiert — `query` ist reiner Freitext (kein „als JSON"-Hinweis mehr), plus modell-agnostischer Query-Unwrap (`normalizeQueryValue`, rekursiv, max. 3 Ebenen) an allen Query-Einstiegen (Vault-Suche/Lesen, Wissenssuche, Session-Recall, CRM-Listen).
- Live verifiziert: Thought-Log zeigt `query: "Willkommen"` statt JSON-im-JSON; Golden-Replay 34/34 mit 0 LLM-Calls (110 Golden-Files neu aufgezeichnet).

#### 🔌 Google Kalender: Wechsel auf den aktiven SOTA-Server
- **Root-Cause:** Das bisherige Paket `mcp-google-calendar` 0.0.5 (seit 03/2025 ungepflegt) lieferte durch eine Zod-4-Inkompatibilität leere Input-Schemas — Terminerstellung scheiterte immer mit HTTP 400.
- **Fix:** Wechsel auf `@cocal/google-calendar-mcp` (aktiv gepflegt, korrekte Schemas, flache Parameter), OAuth-Umstellung (`GOOGLE_CALENDAR_MCP_TOKEN_PATH`), Tool-Suffixe migriert, Namens-Duplikate nach Server-Wechsel werden aktiv-bevorzugt aufgelöst.
- **Ergebnis:** 13 Kalender-Tools mit vollständigen Schemas; Termin anlegen/lesen/bearbeiten/löschen live verifiziert (200 statt 400).

#### ⚡ Token-Verbrauch: Memory-Prefetch-Budget hart durchgesetzt
- Ein 8.000-Zeichen-Memory-Eintrag (inkl. Tracking-URLs) sprengte das Prefetch-Budget und blähte jede Anfrage auf. Budget wird jetzt hart durchgesetzt (Einträge gekürzt statt gesprengt), Riesen-Eintrag bereinigt.
- **Messung:** Termin-Anfrage 91.423 → **35.451 Input-Tokens (-61%)**, Folge-Nachricht 52.899 → **18.297 (-65%)**.

#### 💬 Live-Status im Chat: „Was macht Louis gerade?"
- Während der Antwort zeigt die UI **über dem Eingabefeld**, welches Tool / welcher Workflow / welcher Skill gerade ausgeführt wird („Verwende Tool: vault_search" / „Führe Workflow aus: …" / „Nutzt Skill: …").
- Zusätzlich erscheint in der Nachricht ein **Live-Thought-Block** mit den letzten Denk-Schritten (scrollbar, einklappbar) — nach der Antwort übernimmt der finale Thought-Log.
- Technik: In-Memory-Status-Registry (Referenz auf den Thought-Log, TTL-Cleanup) + tRPC-Endpoint + Polling (~800ms, nur während der Verarbeitung).

### ✅ Qualität & Tests

- Unit-Tests: **668/668** (78 Dateien; +31 seit 2.0.0: Query-Normalisierung, SOTA-Server, Memory-Budget, Live-Status)
- Golden-Replay: 34/34 deterministisch (0 LLM-Calls); MCP-Volltest: Kalender 6/6 grün (SOTA)
- Live-E2E live-status: Status-Zeile + Thought-Block erscheinen/verschwinden korrekt
- Alle Gates: check:rules, lint, pre-commit-Hook grün; heilige Dateien unangetastet

---

# Changelog — Louis Smart CRM

Alle wesentlichen Änderungen pro Version. Format basiert auf [Keep a Changelog](https://keepachangelog.com/).

## [2.1.1] — 2026-08-21

Doku- und Infrastruktur-Pflege nach 2.1.0:

### 📝 Dokumentation
- **README:** Tool-Steuerung über Chatprofile beschrieben (eigene Tools immer verfügbar, externe MCP-Tools pro Profil regelbar — Admin-Freigaben, Session-Override)
- **MCP-Namespace korrigiert:** `mcp_<server>_<tool>` statt `mcp_<server>__<tool>` (Louis-AI- und Systemarchitektur-Readme)
- **README/CHANGELOG/Releases:** interne Verweise entfernt (öffentlicher Stand = nur öffentliche Inhalte)

### 🔧 Infrastruktur
- **PostgreSQL-Volume-Auto-Erkennung:** `npm run setup:volumes` erkennt das vorhandene Volume auf jedem System (kein Umbenennen — Abwärtskompatibilität für alle Installationen); Compose nutzt `POSTGRES_VOLUME` mit `external`-Schutz
- **Watchdog für öffentliches Repo:** automatische Prüfung auf interne Referenzen (still bei Grün, Alarm bei Rot)

## [2.1.0] — 2026-08-21

Weiterentwicklung auf V2-Basis: MCP-Client-Engine (SDK-Umbau), Chatprofile, DAG-Workflow-Reifung und deutlich erweiterte Qualitätsabsicherung.

### 🚀 Highlights

- **MCP-Client-Engine:** Umstellung auf `@modelcontextprotocol/sdk` v1.30 (Subpath-Imports), stabile Fassade `McpClientEngine`; **49 externe Tools** über die Client-Engine getestet — Google Gmail (26), Google Kalender (6), Google Drive (1), Obsidian (16). Unterstützt Streamable-HTTP, SSE und HTTPS mit selbstsignierten Zertifikaten.
- **Chatprofile:** Profil-Auswahl im Chat-Header (Main/Schalter), Admin-Freigaben, Tool-Auswahl pro Profil, Warm-Resume über das Default-Profil, Session-Rotation mit Eltern/Kind-Verkettung.
- **DAG-Workflows:** Human-Gates, WAIT-Knoten mit Scheduler-Resume, `ask_user_question`- und `delegate_subtask`-Schritte, Audit-Trail-Statusbadges, Workflow-Instanzen-Log mit DAG-Visualisierung.
- **KI-Assistent:** Session-Recall mit Volltextsuche (gewichtete `ts_rank` + Recency), Memory & Skills, XML-Tool-Call-Sanitizer, Antwort-Guards, Chat-Datei-Upload mit optionaler Wissensdatenbank-Indizierung.
- **E-Rechnung:** ZUGFeRD/XRechnung als PDF/A-3 (Mustang-Validierungs-Gate, Ghostscript-Normalisierung) — Referenzvalidierung 5/5 Szenarien.

### 🐛 Wichtige Fixes (Auswahl)

- **MCP-SDK-Umbau:** fehlender Root-Export in SDK v1.30 (Subpath-Imports); Raw-Kompatibilitäts-Fallback für Google-Pakete mit `$schema`-Input-Schemas; Hard-Timeouts für stdio/Streaming; `stderr: inherit` gegen Deadlocks.
- **Engine-Fix:** Fehlerbehandlung im ReAct-Loop, deterministische Tool-Auswahl (`getToolByNormalizedName` exakt zuerst).
- **Browser-Dialog-Guard:** neue Dialoge werden serverseitig blockiert (Inline-2-Stufen statt `window.confirm`); Bestand bleibt unangetastet.
- **DB-/Container-Parametrisierung:** `TEST_DB_NAME`/`TEST_APP_CONTAINER`/`TEST_DB_CONTAINER` — Tests laufen gegen den Test-Stack statt gegen eine nicht existierende DB.
- **Login-Race:** deterministisches Auth-Setup (direktes Fill statt Preset-Klick).
- **Stryker-Kontext:** `.stryker-tmp` (Sandbox-Kopien) aus dem Docker-Build-Kontext ausgeschlossen.

### 🔧 Infrastruktur & Tests

- **CI (GitHub Actions, Cloud):** 4 Jobs — Gates (check:rules + lint), Unit-Tests, Stryker (Mutation-Score), E2E (hermetisch + ephemeral inkl. AI-Suiten via Golden-Replay) — grün bei jedem Push.
- **Golden-File-Replay:** AI-Suiten (37 Fälle) deterministisch aus aufgezeichneten LLM-Antworten (0 Provider-Calls im CI); zustandsabhängige Fälle (Session-Recall/Web-Recherche) laufen in der Nightly.
- **Nightly-Regression:** tägliche Komplettsuite gegen den Live-Stack, meldet nur bei Rot.
- **Mutation-Testing:** Stryker mit Baseline-Gate (auth.ts 17,6 %; Ziel ≥ 60 %).

### ⚠️ Bekannte Restrisiken (akzeptiert für 2.1.0)

- Tenant-List-Vektor (`OR tenant_id = '1'`-Muster in Listen-Tools) — offen (Folgearbeit)
- Lokaler-LLM-Subtask-Pfad unter paralleler LLM-Last (Timeout) — bekannte Restlücke
- Gmail-Delete-Scope: Google erlaubt kein hartes Löschen über die API — dokumentiert (Option A)
- `drive_search` (transient) und `obsidian_active_file_get_path` (Umgebung) — dokumentierte Client-Volltest-Hinweise

---

## [2.0.0] — 2026-08-17

Release der Produktionsreife: 103 Commits seit dem V1-Import, abgesichert durch 316 Unit-Tests, Live-E2E (102/103), MCP-Volltest (45/45) und ZUGFeRD-Referenzvalidierung.

### 🚀 Highlights V2

- **KI-Assistent (Louis AI)**: ReAct-Loop mit nativem Tool-Calling (3 Ausgabepfade: strukturierte `tool_calls`, XML-Tool-Calls, JSON-Freitext), einheitlicher Draft-Flow mit Freigabe, LLM-Kritikschleife nur bei CRM-Änderungen, Ankündigungs-Schutz mit Tool-Call-Retry, XML-Sanitizer für Chat-Antworten, Chat-Datei-Upload (5 Dateien, 25 MB, optionale Wissensdatenbank-Indizierung), Session-Recall, Memory & Skills, Subtask-Delegation mit Output-Schemas.
- **Workflows**: DAG als einziger Workflow-Pfad (mit Auto-Migration), visueller DAG-Editor (React Flow), Vorlagen-Bibliothek, Versionierung, Dry-Run/Simulation, 5-Felder-Cron + weekly, Trigger-Events (offer/kanban/invoice), Human-Gates, WAIT-Knoten, `ask_user_question`- und `delegate_subtask`-Schritte.
- **MCP**: Katalog 24 → 42 Tools (Notizen, Vault, Mails, Kanban, Templates, Angebote, Sessions, Workflows), Preset-Katalog mit Admin-Aktivierung und deprecated-Nachfolgern, Tenant-Isolation im Get-Pfad, Streamable-HTTP-Handshake + SSE-Parsing, HTTPS-MCP mit selbstsignierten Zertifikaten, widerrufbare API-Schlüssel.
- **Obsidian-Anbindung**: echtes Obsidian-MCP über das Local REST API Plugin (bearer, Admin-Felder), vaultStore auf Plugin-Tools gemappt, Tier-1-Integration mit Upsert + Skills-Fallback.
- **E-Rechnung**: ZUGFeRD/XRechnung als PDF/A-3 mit Mustang-Validierungs-Gate und Ghostscript-Normalisierung (heilige Datei `src/lib/zugferd.ts`, unangetastet).
- **Sicherheit**: Passwort-Hashing auf bcrypt (per-User-Salt, Kostenfaktor 10) mit Lazy-Migration bestehender Hashes; vollständige MCP-Audit-Pflicht (CREATE/UPDATE/DELETE) mit filterbarem/exportierbarem Audit-Log.

### 🐛 Wichtige Fixes (Auswahl)

- **Auth-Secret in der DB statt Code/Env:** Das Session-Secret wird beim ersten Start generiert und in `sys_app_security` gespeichert — kein hartkodierter Fallback mehr (Regel: keine Einstellungen in Dateien; alle Konfiguration über Admin-Panel/DB).
- **Workflow-Notiz persistiert wirklich:** `create_note_draft`-Schritte im linearen Workflow-Executor und im DAG-Executor (Dispatch `executeCreateNoteDraft` + LLM-Dispatch `CreateNote`) übergeben `bypassApproval=true` — vorher liefen alle drei Pfade als No-Op (nur Draft-Meldung bzw. nur Audit ohne DB-Eintrag). Live verifiziert: Notiz in `sys_louis_ai_notes` (Test Testkunde, `ai_workflow(_dag)`).
- Council-MCP: Session-Upsert (INSERT … ON CONFLICT) — `crm_run_council_deliberation` benutzbar
- Angebots-Finalisierung: „Output validation failed" behoben (ISO-Mapper für pg-Date-Spalten in offers-Router)
- MCP-Mapping-Cluster: `notes_create` persistiert wirklich; Feldnamen-Drift (`invoice_line_items`, `note_id_uuid`, `draft_id_uuid`) behoben + Drift-Guard-Test
- Obsidian-Lesezugriff robust gegen MCP-Fehlerantworten; XML-Tool-Call-Parsing robuster (unvollständige Blöcke, Attribut-Parameter)
- Scheduler/WAIT: kein Endlos-Loop, ISO-Mapper für `execute_at_utc`
- Audit-Konsistenz (nur CREATE/UPDATE/DELETE), Admin-Usability (Token-Verbrauch, Agent-Jobs, Governance)
- 429-Build-Fix: Lato-Fonts aus dem Build-Kontext statt GitHub-Download

### 🔧 Infrastruktur & Tests

- Qualitäts-Gates: `check:rules` (any-Verbot, i18n, **Heilige-Dateien-Guard**), lint, test:unit, build; pre-commit-Hook
- Test-Infra: 316 Unit-Tests, Mock-MCP-Server-Auto-Start (globalSetup), MCP-Volltest 45/45, Live-E2E 102/103 (nur bekannter F24-LLM-Flake), Workflow-QA-Suite
- Stack: Docker Compose (App, DB+pgvector, Whisper, Telegram-Gate, Ollama), lokales LLM devstral-small-2:24b für Coding-Subtasks (Kaltstart-Fix, VRAM-Optimierung)

### ⚠️ Bekannte Restrisiken (akzeptiert für V2)

- Tenant-List-Vektor (`OR tenant_id = '1'`-Muster in Listen-Tools) — offen (Folgearbeit)
- Lokaler-LLM-Subtask-Pfad unter paralleler LLM-Last (Timeout) — bekannte Restlücke
- Workflow-Schritt `create_note_draft` persistiert nicht (No-Op) — Freigabe ausstehend
- Bestands-Ordner `…__ren_ai_ssance_` (trailing `_`, Windows-Mount) — kosmetisch, App findet ihn per ID

---

## [1.0.0] — 2026-08-04 (Basis)

CRM-Grundgerüst (Firmen, Kontakte, Angebote, Rechnungen), Chat mit Google-GenAI, ZUGFeRD-Erzeugung, Docker-Stack. Danach 13 Erweiterungsrunden mit laufenden Funktions- und Qualitätserweiterungen, die in 2.0.0 münden.
