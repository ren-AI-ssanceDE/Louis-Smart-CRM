# 🧩 UI-Plugin-SDK — Referenz für Entwickler

> Das **UI-Plugin-SDK** erlaubt es, Louis Smart CRM um eigene, in TypeScript/React geschriebene Ansichten zu erweitern. Plugin-Code importiert ausschließlich das kuratierte SDK (`louis-plugin-sdk`); Daten- und Aktionszugriff laufen zentral über die vorhandene Anbindungs-Engine. Letzte Aktualisierung: November 2026.

---

## 1. Überblick & Architektur

Ein UI-Plugin ist eine einzelne Datei (`.tsx` / `.ts` / `.jsx` / `.js`) im Plugin-Verzeichnis, optional begleitet von einer Metadaten-Datei. Die Lade-Kette:

```
Plugin-Datei (Code)  +  <id>.manifest.json (Metadaten)
        │
        ▼
Server-Compiler  (esbuild · transform · jsx: automatic · jsxImportSource: "louis-plugin-sdk")
        │
        ▼
Code-Auslieferung  (nur wenn Plugin aktiviert)
        │
        ▼
Client-SDK  (Import-Map → Blob-URL → Registry → Rendering)
```

* **Plugin-Code wird kompiliert, nicht interpretiert:** Der Server kompiliert die Datei beim Ausliefern mit `esbuild`. JSX wird automatisch auf die SDK-eigene JSX-Runtime umgeleitet (`jsxImportSource: "louis-plugin-sdk"`).
* **Import-Sperre:** Plugin-Code importiert **nur** `louis-plugin-sdk` (bzw. dessen JSX-Runtime). Diese Sperre betrifft das SDK und ist **keine Sandbox:** Plugin-JavaScript läuft mit der Sitzung des angemeldeten Benutzers im selben Origin der Anwendung. Sicherheit entsteht über Opt-in, deklarierte Fähigkeiten, die ausdrückliche Freigabe und die Herkunft der Datei (Abschnitt 7).
* **Daten/Aktionen zentral:** Anzeige und Schreibzugriff laufen über `ctx.callTool` und damit durch die vorhandene Anbindungs-Engine. Dort gilt: ein Werkzeug muss für die Oberfläche freigegeben sein, sonst wird der Aufruf abgewiesen.

### Plugin-Verzeichnis

Plugins liegen in einem eigenen Verzeichnis (konfigurierbar über die Umgebungsvariable `LOUIS_PLUGIN_DIR`; Standard ist ein Ordner `plugins` im Arbeitsverzeichnis). Eine Datei ohne Metadaten-Datei erhält automatisch ein Default-Manifest (`id`/`name` = Dateiname, Version `0.0.0`).

## 2. Plugin-Datei & Manifest

### 2.1 Die Metadaten-Datei (optional)

Neben `<id>.tsx` kann eine Datei `<id>.manifest.json` liegen:

```json
{
  "id": "google-kalender",
  "name": "Google Kalender",
  "version": "1.0.0",
  "description": "Kalender mit Tages-, Wochen- und Monatsansicht …",
  "capabilities": [
    "mcp:Google Kalender:create-event",
    "mcp:Google Kalender:list-events",
    "mcp:Google Kalender:update-event"
  ],
  "area": "page"
}
```

| Feld | Typ | Pflicht | Hinweis |
|---|---|---|---|
| `id` | `string` | ✅ | `^[a-z0-9][a-z0-9-]{0,79}$` — Kleinbuchstaben, Ziffern, Bindestrich, max. 80 Zeichen. Bestimmt auch den Dateinamen `<id>.tsx`. |
| `name` | `string` | ✅ | Anzeigename, darf nicht leer sein. |
| `version` | `string` | – | Default `1.0.0`. |
| `description` | `string` | – | Kurzbeschreibung. |
| `capabilities` | `string[]` | – | Deklarierte Zugriffe im Format `mcp:<Server>:<Tool>`; wird vor der Freigabe angezeigt. |
| `area` | `string` | – | Genau eine Stelle: `page`, `dashboardCard` oder `adminTab`. Die frühere Form `areas` gilt weiter, solange sie genau einen Eintrag nennt; fehlt beides, kommt der Bereich aus `register({ area })` im Code (Beschreibungsdatei ist optional). |

### 2.2 Die Plugin-Datei

```tsx
import { register, Card, Button, Input, useState, parseToolResult } from "louis-plugin-sdk";

// Die Komponente steht auf MODUL-EBENE und erhält den Kontext als Prop `ctx`.
function Page({ ctx }) {
  const [value, setValue] = useState("");

  return (
    <Card title={ctx.i18n.t("title")}>
      <Input value={value} onChange={setValue} placeholder={ctx.i18n.t("hint")} />
      <Button onClick={() => ctx.storage.set("letzter-wert", value)}>
        {ctx.i18n.t("saved")}
      </Button>
    </Card>
  );
}

register({
  id: "mein-plugin",
  area: "page",
  title: "Mein Plugin",

  i18n: {
    de: { title: "Mein Plugin", hint: "Text eingeben", saved: "Gespeichert" },
    en: { title: "My Plugin", hint: "Type something", saved: "Saved" }
  },

  component: Page
});
```

> **Regel:** Das Plugin registriert eine **auf Modulebene definierte Komponente** (`component`) und erhält den Kontext als Prop `ctx`. Hooks (`useState`, `useEffect`, …) stehen direkt in dieser Komponente. Eine innerhalb von `register` definierte Komponente ist deshalb nicht zulässig. Grund: Nur mit stabiler Komponentenidentität behält die Plugin-Fläche ihren Zustand, wenn der Host neu rendert; eine im Aufruf erzeugte Komponente wäre bei jedem Render ein neuer Typ und würde samt Zustand neu aufgebaut.

## 3. SDK-Oberfläche

### 3.1 `register(definition)`

Registriert ein Plugin (dedupliziert über `id`). Die Definition:

| Feld | Typ | Pflicht | Hinweis |
|---|---|---|---|
| `id` | `string` | ✅ | Eindeutig, lowercase, Bindestriche. |
| `area` | `"page" \| "dashboardCard" \| "adminTab"` | ✅ | Wo das Plugin erscheint — genau eine Stelle je Plugin. |
| `title` | `string` | – | Optionaler Titel. |
| `component` | `React.ComponentType<{ ctx: PluginContext }>` | ✅ | Auf Modulebene definierte Komponente; der Host rendert sie mit dem Kontext als Prop. |
| `data` | `Record<string, unknown>` | – | Statische Werte, die dem Plugin als `ctx.data` geliefert werden (nicht aus der Beschreibungsdatei). |
| `i18n` | `Record<string, Record<string, string>>` | – | Plugin-eigene Sprach-Bundles, z. B. `{ de: {…}, en: {…} }`. |
| `apiVersion` | `number` | – | Vertragsversion; fehlt das Feld, gilt `1`. Eine unbekannte Version wird abgelehnt und die Fläche zeigt die allgemeine Fehlermeldung. |

### 3.2 Das `ctx`-Objekt

Die Plugin-Komponente erhält den Kontext als Prop `ctx` mit der gesamten verfügbaren Oberfläche:

```ts
{
  pluginId: string;
  data: Record<string, unknown>;      // statische Werte aus register({ data })

  host: {
    // navigate(ziel, params?) — Ziel + Parameter; siehe 3.4
    navigate: (target: string, params?: Record<string, string>) => void;
    params:   Record<string, string>;   // Parameter der Fläche, auf der das Plugin steht
    notify:   (message: string) => void; // Hinweis anzeigen
  };

  callTool: (server: string, tool: string, args?: Record<string, unknown>) => Promise<unknown>;

  tools: {
    list: () => Promise<Array<{ server_name: string; tool_name: string; description: string; required_args: string[] }>>;
  };

  storage: {
    get: (key: string) => Promise<unknown>;
    set: (key: string, value: unknown) => Promise<void>;
    remove: (key: string) => Promise<void>;
    list: () => Promise<string[]>;
  };

  i18n: {
    t: (key: string, params?: Record<string, string>) => string;
    locale: string;
  };
}
```

### 3.3 Verfügbare React-Hooks

Exportiert werden: `useState`, `useEffect`, `useLayoutEffect`, `useCallback`, `useMemo`, `useRef`, `useId`, `useReducer`, `useContext`, `createContext`, `Fragment`. Weitere React-APIs sind nicht importierbar — die SDK-Oberfläche ist bewusst kuratiert. Benötigt ein Plugin eine weitere API, muss die SDK-Oberfläche dafür erweitert werden.

### 3.4 Bereiche (Areas)

| Area | Wo es erscheint |
|---|---|
| `page` | Neuer Menüpunkt in der Hauptnavigation (`plugin:<id>`) |
| `dashboardCard` | Kachel im Dashboard-Raster |
| `adminTab` | Zusätzlicher Reiter im Admin-Bereich |

Es gibt genau einen Einbauplatz je Plugin. Zwei Ansichten sind zwei Plugins.

**Vernetzung (alles außer Admin).** Aus jedem Plugin ist jeder Datensatz erreichbar, ohne die Fläche
neu aufzubauen — das Plugin bleibt stehen, das CRM öffnet die Zielansicht:

```ts
ctx.host.navigate("invoices",  { id: "…" });          // Rechnung öffnen
ctx.host.navigate("offers",    { id: "…" });          // Angebot öffnen
ctx.host.navigate("companies", { id: "…" });          // Firma öffnen
ctx.host.navigate("contacts",  { id: "…" });          // Kontakt öffnen
ctx.host.navigate("kanban",    { board: "…" });       // Board öffnen
ctx.host.navigate("kanban",    { card: "…" });        // Karte öffnen
ctx.host.navigate("council",   { id: "…" });          // Ratssitzung öffnen
ctx.host.navigate("plugin:<id>", { … });              // Plugin-Seite mit Parametern
```

Erlaubt sind `dashboard`, `companies`, `contacts`, `invoices`, `offers`, `kanban`, `council` und
vorhandene Plugin-Seiten. **Der Admin-Bereich ist ausgeschlossen**, ebenso unbekannte Ziele: die
Anfrage bleibt ohne Wirkung und es erscheint eine generische Meldung. Werte in `params` müssen Text
sein. Dieselbe Kennung lässt sich erneut öffnen — die Anfrage wird jedes Mal gezählt.

Steht ein Plugin auf einer eigenen Seite, bekommt es die Parameter dieser Seite als
`ctx.host.params` (z. B. `ctx.host.params.id`).

## 4. Komponenten-Katalog

Das SDK exportiert 17 accent-gestylte Basiskomponenten. Rohes HTML mit globalen Tailwind-Klassen funktioniert zwar, die kuratierten Komponenten sind jedoch der einheitliche Weg.

| Komponente | Props |
|---|---|
| `Button` | `children`, `onClick?`, `variant?: "primary" \| "secondary" \| "danger"` (Default `primary`), `disabled?` |
| `Card` | `title?`, `children` |
| `Input` | `value?`, `onChange?: (value: string) => void`, `placeholder?` |
| `Select` | `value?`, `onChange?: (value: string) => void`, `options: Array<{ value: string; label: string }>` |
| `Badge` | `children`, `tone?: "blue" \| "orange" \| "green" \| "slate"` (Default `blue`) |
| `TextArea` | `value?`, `onChange?: (value: string) => void`, `placeholder?`, `rows?` (Default `4`) |
| `Stack` | `children`, `direction?: "col" \| "row"` (Default `col`), `gap?: number` (Default `12`) |
| `Grid` | `children`, `columns?: number` (Default `2`), `gap?: number` (Default `12`) |
| `Table` | `columns: Array<{ key: string; label: string; render?: (row) => ReactNode }>`, `rows: Array<Record<string, unknown>>`, `emptyText?` |
| `Tabs` | `tabs: Array<{ value: string; label: string }>`, `value?`, `onChange?: (value: string) => void` |
| `Modal` | `open?`, `title?`, `onClose?`, `children` |
| `Checkbox` | `checked?`, `onChange?: (checked: boolean) => void`, `disabled?`, `children` |
| `Label` | `children`, `htmlFor?` |
| `Spinner` | `label?`, `size?` (Default `16`) |
| `EmptyState` | `text?`, `children` — `Table` nutzt ihn bei 0 Zeilen |
| `Pagination` | `page`, `totalPages`, `onChange?: (page: number) => void` |
| `Portal` | `children` — rendert nach `document.body` (Vollbild-Overlays) |

> **Layout-Hinweis:** Dynamische Werte (Abstände, Spalten) über Inline-`style` setzen statt über zusammengesetzte Tailwind-Klassennamen (z. B. `gap-${n}`) — dynamisch zusammengesetzte Klassen werden vom Styling nicht zuverlässig erzeugt.

## 5. Datenzugriff: `ctx.callTool` + `parseToolResult`

Der gesamte Daten- und Aktionszugriff eines Plugins läuft über `ctx.callTool(server, tool, args)` — es gibt keinen direkten DB-/Router-Zugriff. Der Aufruf löst `server` + `tool` gegen die registrierten Anbindungen auf und führt die Aktion über die Anbindungs-Engine aus.

### 5.1 Rückgabe-Vertrag

* **Erfolg:** `ctx.callTool` liefert das **`content`-Array** der Anbindung zurück — z. B. `[{ type: "text", text: "…" }]`. Es wird **keine** Umschlags-Struktur (`{ success, result, … }`) zurückgegeben; die SDK-Oberfläche normalisiert das Ergebnis.
* **Fehler:** Bei einem fehlgeschlagenen Aufruf **wirft** `ctx.callTool` einen Fehler. Fangen Sie ihn mit `try/catch` ab; der genaue Grund steht im System-Protokoll (nicht im Browser).

### 5.2 `parseToolResult(content)`

Fast alle Anbindungen liefern ihre Daten als **JSON-String in `content[0].text`**. Der Helper `parseToolResult(content)` konvertiert das `content`-Array in den konkatenierten Text — bzw. bei gültigem JSON in das geparste Objekt/Array:

```tsx
import { register, Card, Table, useState, parseToolResult } from "louis-plugin-sdk";

function Page({ ctx }) {
  const [rows, setRows] = useState([]);

  const load = async () => {
    try {
      const content = await ctx.callTool("Google Gmail (E-Mails)", "gmail_list_emails", { query: "" });
      const data = parseToolResult(content);      // Objekt/Array oder Text
      setRows(Array.isArray(data) ? data : []);
    } catch {
      // generischer Fehler — Grund im System-Protokoll
    }
  };

  // … Darstellung von `rows`
  return <Card title={ctx.i18n.t("title")}>{null}</Card>;
}

register({
  id: "gmail-inbox",
  area: "page",
  title: "Gmail Posteingang",
  component: Page
});
```

> **Verwenden Sie immer `parseToolResult`** statt eigener Umschlags-/JSON-Logik — sonst parsen Sie leicht die falsche Ebene.

**`parseTextRecords`** ist der zweite Helfer: `parseTextRecords(value)` nimmt einen Text (oder das Ergebnis von
`parseToolResult`) und liefert die darin enthaltenen Zeilen-Objekte als Liste — gedacht für Anbindungen,
die mehrere Treffer als Textblöcke zurückgeben. Beide Helfer sind reine Funktionen ohne Netzwerkzugriff.

### 5.3 Anbindungen korrekt verdrahten

Die entscheidenden Werte für `ctx.callTool(server, tool, args)` sind die **echten, registrierten Namen** — nicht Anzeige-/Kurznamen:

* **Servername** = der registrierte Name der Anbindung (z. B. `"Google Gmail (E-Mails)"`, nicht `"gmail"`).
* **Toolname** = der registrierte Toolname (z. B. `gmail_list_emails`, nicht ein erratener `list_messages`).
* **Pflicht-Argumente** = die `required`-Felder des Tool-Schemas (z. B. verlangt `gmail_list_emails` ein `query` — ein Aufruf mit nur `{ maxResults }` schlägt fehl).

Die tatsächlichen Namen und Pflicht-Argumente stehen in der Anbindungs-Verwaltung (Admin) bzw. in der Datenbank-Tabelle der erkannten Tools. Falsche Namen oder fehlende Pflicht-Argumente erzeugen nur die generische Plugin-Meldung „Abfrage fehlgeschlagen" — der echte Grund steht im System-Protokoll.

### 5.4 CRM-Daten: der Servername `Louis CRM`

Neben den verbundenen Anbindungen stehen die **CRM-eigenen Werkzeuge** unter dem festen Servernamen `Louis CRM` bereit — z. B. Firmen, Kontakte, Rechnungen, Angebote, Kanban-Boards, Wissensvault, Notizen, Vorlagen und Mail-Entwürfe. Sie werden wie jede andere Quelle über `ctx.callTool` angesprochen, etwa `ctx.callTool("Louis CRM", "crm_list_invoices", { limit: 50 })`.

* **Lesen und Schreiben — zwei Schalter:** Der Administrator entscheidet in den Erweiterungs-Einstellungen getrennt, ob Erweiterungen CRM-Daten lesen und ob sie sie ändern dürfen (Anlegen, Ändern, Löschen, Senden). Standard: Lesen freigegeben, Schreiben gesperrt. Ein ausgeschalteter Bereich erscheint nicht im Werkzeugverzeichnis; Aufrufe daraus schlagen fehl. Zusätzlich braucht jede Erweiterung Aktivierung und Zustimmung.
* **Fester Name:** `Louis CRM` ist für verbundene Anbindungen reserviert und kann als Servername nicht vergeben werden.
* **Mandantenbindung:** Jeder Aufruf sieht ausschließlich die Daten des angemeldeten Mandanten — der Mandant wird nie aus Werkzeug-Argumenten gelesen.

## 6. Storage & i18n

* **Storage:** `await ctx.storage.get("schlüssel")`, `await ctx.storage.set("schlüssel", wert)`,
  `await ctx.storage.remove("schlüssel")` und `await ctx.storage.list()` (Liste der Schlüssel).
  Der Speicher wird serverseitig **atomar** zusammengeführt — zwei gleichzeitige Schreibvorgänge
  überschreiben einander nicht. Ist in der Admin-Oberfläche eine Grenze gesetzt (Bytes der
  serialisierten Daten), wird ein Schreibvorgang über der Grenze abgelehnt; die Meldung ist generisch.
* **i18n:** Plugin-eigene Sprach-Bundles über `register({ …, i18n: { de: {…}, en: {…} } })`; Auflösung über `ctx.i18n.t(key, params)`. Platzhalter werden als `{{name}}` ersetzt.
  Die Reihenfolge ist: Bundle der aktiven Sprache → deutsches Bundle → der Schlüssel selbst
  (einmaliger Hinweis in der Konsole). `ctx.i18n.locale` nennt die aktive Sprache, z. B. `"de"`.
  Ein globaler Lookup in die CRM-Sprachdateien findet **nicht** statt — fremde Schlüssel würden sonst
  den falschen Text zeigen. **Platzhalter brauchen doppelte Klammern:** `{{name}}` wird ersetzt, `{name}`
  nicht — ein einfacher Platzhalter erscheint wörtlich in der Oberfläche, und das SDK meldet das einmal
  je Text in der Browser-Konsole.

### 6.1 Fehlerkanal

Bricht ein Plugin beim Laden oder beim Zeichnen ab, zeigt die Fläche nur eine generische Meldung. Der
Grund landet **serverseitig** im Plugin-Eintrag (`Letzter Fehler`, mit Zeitpunkt), damit der Administrator
ihn dort liest. Übertragen wird die Meldung, nicht der Aufrufstapel; sehr lange Meldungen werden gekürzt,
und je Plugin wird höchstens eine Meldung pro Minute angenommen. Das Plugin selbst kann den Kanal nicht
zum Absturz bringen — schlägt die Meldung fehl, bleibt sie still.

### 6.2 Vertragsversion

`register({ apiVersion })` ist optional. Fehlt der Wert, gilt Version 1. Eine **unbekannte** Version wird
beim Lesen der Datei sichtbar abgelehnt; das Plugin erscheint dann nicht als Fläche. Damit lässt sich eine
Oberfläche später erweitern, ohne alte Plugins stillschweigend zu brechen.

## 7. Sicherheitsmodell

* **Opt-in:** Plugins sind standardmäßig deaktiviert und werden erst nach expliziter Aktivierung geladen.
* **Freigabe (Consent):** Die Aktivierung erfordert die ausdrückliche Zustimmung zum vollen Code-Zugriff (keine Sandbox). Der Consent gilt für den **konkreten Code-Stand**: Wird der Quellcode über den Editor gespeichert, wird das Plugin deaktiviert und muss erneut freigegeben werden. Wird eine Datei dagegen direkt im Plugin-Verzeichnis geändert, lädt die Anwendung sie über ihre Änderungszeit neu — dabei wird der Consent nicht zurückgesetzt.
* **Durchsetzung:** Die Freigabe wird serverseitig geprüft. Ohne aktive Freigabe liefert der Server keinen Plugin-Code aus, führt keine Werkzeuge im Namen eines Plugins aus und gibt dessen Speicher weder frei noch nimmt er Änderungen daran an.
* **Grenze im laufenden Betrieb:** Wird die Freigabe entzogen, verschwindet die Fläche beim nächsten Abgleich (wenige Sekunden, ohne Neuladen der Seite). Ein bereits laufender Werkzeugaufruf kann nicht zurückgenommen werden.
* **Fähigkeiten (Capabilities):** Deklarierte Zugriffe (`mcp:<Server>:<Tool>`) werden vor der Freigabe angezeigt; sie sind eine Deklaration, kein technisches Enforcement.
* **Herkunft:** Nur Dateien im Plugin-Verzeichnis werden erkannt; der Code wird nie im Dateisystem des CRM ausgeführt.
* **Datenzugriff zentral:** Schreibzugriffe laufen über die Anbindungs-Engine; ohne Freigabe des Werkzeugs für die Oberfläche wird der Aufruf abgewiesen. Die Trennung entsteht über Opt-in, Freigaben und Capabilities, nicht über eine Sandbox — Plugin-Code läuft mit den Rechten der Sitzung.

## 8. Beispiele

* **Vorlage (minimal):** `templates/plugin.tsx` — registriert eine Seite mit einer Eingabe und Storage-Speicherung.
* **Anbindung (E-Mail):** `templates/gmail-inbox.tsx` + `gmail-inbox.manifest.json` — lädt E-Mails über `ctx.callTool` + `parseToolResult`.
* **Komplexe Seite (installiertes Beispiel):** „Google Kalender" — Kalender mit Tages-/Wochen-/Monatsansicht über die Kalender-Anbindung.
* **Dateiübersicht (installiertes Beispiel):** „Obsidian Dateien" — Rasteransicht mit Suche, Vorschau und Bearbeiten.

## 9. Fehlerbehebung

| Symptom | Ursache | Lösung |
|---|---|---|
| Plugin erscheint nicht in der Liste | Keine gültige Datei im Plugin-Verzeichnis oder Metadaten-Datei fehlerhaft | „Plugins suchen"; Datei und `id`/Manifest prüfen |
| „Aktivieren" ausgegraut | Freigabe-Haken fehlt | Freigabe erteilen |
| „Abfrage fehlgeschlagen" | Falscher Servername/Toolname oder fehlendes Pflicht-Argument | echte Namen + `required`-Felder prüfen, System-Protokoll lesen |
| Plugin lädt, zeigt aber nichts | Fehler in der Plugin-Komponente zur Laufzeit | Browser-Konsole öffnen; die Oberfläche selbst zeigt nur eine allgemeine Meldung |
| Import-Fehler beim Schreiben | Nicht-SDK-Import verwendet | Nur `louis-plugin-sdk` importieren |

## 10. Ehrliche Grenzen

* **Keine Sandbox.** Nach der Freigabe läuft Plugin-Code mit den Rechten der Sitzung. Der Schutz entsteht
  über Opt-in, Freigabe, Capabilities und Herkunft — nicht über Abschottung.
* **Die Speichergrenze ist eine Einstellung je Mandant** (Bytes der serialisierten Daten). Sie schützt vor
  Versehen, nicht vor einem bösartigen Plugin.
* **Freigabe im laufenden Betrieb:** Ein Entzug entfernt die Fläche beim nächsten Abgleich (wenige
  Sekunden). Ein bereits laufender Werkzeugaufruf läuft zu Ende.
* **Vernetzung reicht bis an die Datensätze**, aber nicht in den Admin-Bereich: eine Plugin-Fläche kann
  keine Administrationseinstellungen öffnen.
* **Parameter sind Text.** Zahlen und Objekte werden nicht durchgereicht.
* **Kein Icon-, Diagramm- oder Markdown-Katalog** — bewusst; Bausteine wachsen nur mit echtem Bedarf.

