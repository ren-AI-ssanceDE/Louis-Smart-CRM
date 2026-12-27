# 🧩 UI-Plugins

> UI-Plugins sind **eigene, maßgeschneiderte Ansichten und Funktionen** für Louis Smart CRM — vom Dashboard-Widget bis zur kompletten Zusatzseite. Sie lassen sich **ohne Programmierkenntnisse** per Beschreibung in natürlicher Sprache erstellen und per Mausklick aktivieren oder entfernen. Letzte Aktualisierung: November 2026.

---

## Was sind UI-Plugins?

Stellen Sie sich Louis Smart CRM wie einen **Werkzeugkasten** vor: Rechnungen, Angebote, Kanban-Boards, der KI-Assistent — das ist alles bereits eingebaut. Ein **UI-Plugin** ist ein **zusätzliches Werkzeug, das Sie selbst hinzufügen** — entweder fertig mitgeliefert, von Hand erstellt oder automatisch aus einer Beschreibung generiert.

Ein Plugin kann zum Beispiel:

* eine **eigene Seite** in der Navigation ergänzen (z. B. eine Kalenderansicht, eine Dateiübersicht),
* eine **Kachel auf dem Dashboard** anzeigen (z. B. „Offene Aufgaben", „Termine heute"),
* einen **zusätzlichen Tab im Admin-Bereich** bereitstellen.

Das Besondere: Ein Plugin greift ausschließlich über die **bereits verbundenen Datenquellen** (z. B. Google Kalender, Obsidian, E-Mail) auf Daten zu. Es kann keine Daten am CRM vorbei lesen oder schreiben — alles läuft kontrolliert über die vorhandene Anbindung.

## Was können Sie damit bauen?

Beispiele für Plugins, die bereits enthalten sind:

| Plugin | Was es tut |
|---|---|
| **Google Kalender** | Tages-, Wochen- und Monatsansicht, Anzeigen, Erstellen, Bearbeiten und Löschen von Terminen |
| **Obsidian Dateien** | Alle Dateien des Wissens-Vaults in einem Raster — mit Suche, Vorschau und direktem Bearbeiten |
| **Gmail Posteingang** (Vorlage) | Zeigt die letzten E-Mails der verbundenen E-Mail-Anbindung |

Weitere Ideen: eine Übersicht „Meine offenen Angebote", ein „Geburtstage dieses Monats"-Widget, ein Schnellzugriff auf häufig genutzte Vorgänge — die Grenze ist die der verbundenen Datenquellen.

## Wo finde ich die Plugin-Verwaltung?

Öffnen Sie links in der Navigation den Bereich **ADMIN** und wählen Sie den Reiter **UI-Plugins**.

![Die UI-Plugins-Verwaltung](assets/ui-plugins/admin-plugins-overview.png)

Dort sehen Sie:

* oben rechts den Button **„Plugins suchen"** — er findet alle Plugin-Dateien im Plugin-Verzeichnis,
* die Karte **„Plugin-Builder"** — hier erstellen Sie Plugins ohne Programmierkenntnisse,
* darunter die **Liste der gefundenen Plugins** mit Aktivierungs-Schalter, Freigabe und Verwaltung.

## Ein Plugin aktivieren — Schritt für Schritt

1. Öffnen Sie **ADMIN → UI-Plugins**.
2. Klicken Sie **„Plugins suchen"**, damit Louis alle vorhandenen Plugin-Dateien erkennt.
3. In der Plugin-Karte sehen Sie den **Namen**, die **Beschreibung** und die **Fähigkeiten** (Badges, z. B. `mcp:Google Kalender:list-events`) — diese zeigen, auf welche Datenquellen und Aktionen das Plugin zugreifen möchte.
4. Setzen Sie den Haken bei **„Ich bin einverstanden, dass dieses Plugin mit vollem Code-Zugriff (ohne Sandbox) läuft."** — das ist Ihre ausdrückliche Freigabe für dieses Plugin.
5. Klicken Sie **„Aktivieren"**.

Das Plugin erscheint sofort — je nach Art als neuer Menüpunkt in der Navigation, als Dashboard-Kachel oder als Admin-Tab.

> **Wichtig — aktivieren Sie nur, was Sie kennen.** Ein aktiviertes Plugin läuft mit vollem Zugriff innerhalb des CRM. Prüfen Sie daher Herkunft und Fähigkeiten, bevor Sie die Freigabe erteilen.

## Ein eigenes Plugin ohne Code erstellen

Sie brauchen dafür **keine Programmierkenntnisse** — der **Plugin-Builder** erledigt die Arbeit:

1. Öffnen Sie **ADMIN → UI-Plugins** und gehen Sie zur Karte **„Plugin-Builder"**.
2. Beschreiben Sie in **natürlicher Sprache**, was das Plugin tun soll, z. B.:
   * „Erstelle mir eine neue Seite, die meine verbundenen Daten anzeigt."
   * „Zeige auf dem Dashboard eine Kachel mit den offenen Angeboten."
3. Wählen Sie den **Bereich** aus:
   * **Eigene Seite** — ein neuer Menüpunkt in der Navigation,
   * **Dashboard-Kachel** — ein Widget auf dem Dashboard,
   * **Admin-Tab** — ein zusätzlicher Reiter im Admin-Bereich.
4. Klicken Sie **„Plugin generieren"**.

Louis erstellt daraufhin automatisch die Plugin-Dateien. Das neue Plugin erscheint **deaktiviert und ohne Freigabe** in der Liste — Sie prüfen es, setzen den Freigabe-Haken und klicken **„Aktivieren"**, genau wie oben beschrieben.

## Ein Plugin bearbeiten oder löschen

* **Bearbeiten:** Klicken Sie in der Plugin-Karte auf das Stift-Symbol. Es öffnet sich ein Editor mit dem Quellcode, den Metadaten (Name, Version, Beschreibung, Bereich) und einem zweiten Feld **„Mit Agent bearbeiten"**, in dem Sie eine Änderung erneut in natürlicher Sprache beschreiben können (z. B. „Füge eine zweite Spalte hinzu, die den Status anzeigt.").

  ![Der Plugin-Editor](assets/ui-plugins/admin-plugins-editor.png)

  > **Hinweis:** Nach dem Speichern wird das Plugin **deaktiviert** und muss erneut freigegeben und aktiviert werden. Das ist gewollt: Ihre Freigabe gilt immer für den konkreten, aktuellen Code-Stand.

* **Löschen:** Klicken Sie auf das Papierkorb-Symbol und bestätigen Sie im Warnhinweis mit **„Unwiderruflich Löschen"**. Datei und Eintrag werden vollständig entfernt — das lässt sich nicht rückgängig machen.

## Sicherheit & Vertrauen — einfach erklärt

* **Fähigkeiten (Capabilities):** Jedes Plugin deklariert, welche Datenquellen und Aktionen es nutzt (z. B. `mcp:Google Kalender:list-events`). Diese sehen Sie als Badges in der Plugin-Karte, **bevor** Sie freigeben.
* **Freigabe (Consent):** Der Haken „Ich bin einverstanden …" ist Ihre ausdrückliche Erlaubnis. Ohne diesen Haken lässt sich ein Plugin nicht aktivieren.
* **Herkunft:** Plugins liegen als Dateien in einem eigenen Plugin-Verzeichnis. Nur was dort liegt und per „Plugins suchen" erkannt wird, erscheint in der Liste — Louis lädt nichts Unbekanntes automatisch.
* **Kein Sandbox-Versprechen, sondern klare Regeln:** Ein aktiviertes Plugin läuft mit vollem Vertrauen. Deshalb gilt: nur aktivieren, was Sie kennen und geprüft haben. Datenzugriff erfolgt ausschließlich über die verbundenen Datenquellen — das Plugin kann nicht direkt auf die Datenbank oder Dateien des CRM zugreifen.

## Glossar

| Begriff | Bedeutung |
|---|---|
| **UI-Plugin** | Eine eigene Ansicht/Funktion, die Louis Smart CRM erweitert |
| **Bereich (Area)** | Wo das Plugin erscheint: eigene Seite, Dashboard-Kachel oder Admin-Tab |
| **Fähigkeiten (Capabilities)** | Deklarierte Zugriffe auf Datenquellen/Aktionen, z. B. `mcp:<Quelle>:<Aktion>` |
| **Freigabe (Consent)** | Die ausdrückliche Erlaubnis, dass ein Plugin mit vollem Zugriff läuft |
| **Plugin-Builder** | Baut aus einer Beschreibung in natürlicher Sprache automatisch ein Plugin |
| **„Plugins suchen"** | Erkennt alle Plugin-Dateien im Plugin-Verzeichnis neu |

## Häufige Fragen

**Ich sehe ein Plugin nicht in der Liste.**
Klicken Sie „Plugins suchen". Erscheint es weiterhin nicht, liegt keine gültige Plugin-Datei im Plugin-Verzeichnis (oder die dazugehörige Metadaten-Datei ist fehlerhaft).

**Der „Aktivieren"-Button ist ausgegraut.**
Sie müssen zuerst den Freigabe-Haken setzen. Ohne Freigabe lässt sich kein Plugin aktivieren.

**Mein Plugin zeigt nur „Abfrage fehlgeschlagen".**
Das Plugin spricht eine verbundene Datenquelle an, die den angefragten Zugriff nicht liefern konnte. Der genaue Grund steht im System-Protokoll; wenden Sie sich an die Person, die das Plugin erstellt hat.

**Kann ein Plugin meine CRM-Daten direkt verändern?**
Nein — nicht direkt. Ein Plugin greift ausschließlich über die verbundenen Datenquellen zu. Was dabei erlaubt ist, bestimmt die jeweilige Anbindung und Ihre Freigabe.
