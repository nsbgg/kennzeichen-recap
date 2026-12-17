# Kennzeichen Recap

Erstelle aus deinem Kennzeichensammler-Backup einen animierten Jahresrückblick. Du kannst einzelne Karten als PNG teilen, die ganze Story als ZIP speichern oder alle Tabellen als CSV exportieren.

**Läuft im Browser, auch offline.** Die App verarbeitet dein Backup auf deinem Gerät. Sie benötigt weder ein Konto noch einen Backenddienst.

![Startseite von Kennzeichen Recap mit der Backup-Auswahl, der Demo und der Kapitelvorschau](docs/start.png)

## Schnellstart

1. Lade das Repository über **Code → Download ZIP** herunter und entpacke es vollständig.
2. Öffne `index.html` per Doppelklick. Mit **Demo ansehen** kannst du die Story ohne eigene Daten ausprobieren.
3. Wähle **Backup auswählen** oder ziehe dein Backup ins Fenster. Unterstützt werden SQLite und KX1, auch mit zlib oder gzip komprimiert. Die Grenzen liegen bei 30 MB Dateigröße und 100 MB entpackten Daten.
4. Wähle dein **Sammeljahr** und starte die Story. Der CSV-Export enthält unabhängig davon alle Jahre.

## Dein Jahresrückblick

<img src="docs/demo.png" width="270" align="right" alt="Demokarte mit 186 Funden an 170 Sammeltagen in drei Ländern">

Acht Kapitel zeigen deine Funde, den ersten Sammeltag, Länder, den Tagesrekord, Monate, Wochentage, die längste Serie und die Jahresübersicht. Mit einem Kennzeichenkatalog erhältst du für jedes vollständig gesammelte Land eine zusätzliche Glückwunschkarte mit animiertem Länderumriss.

- Die Story wechselt nach jeweils sechs Sekunden zum nächsten Kapitel und hält auf der letzten Karte an.
- Mit Pfeiltasten oder Wischen blätterst du vor und zurück. Pos1 und Ende springen zur ersten und letzten Karte. Escape schließt die Story.
- Bei reduzierter Bewegung erscheinen die Endwerte sofort. Der automatische Wechsel startet auf Wunsch.
- **PNG speichern** und **Alle als ZIP** exportieren die fertigen Karten in 1080 × 1350 Pixeln, auch während einer Animation.

<br clear="right">

## Kennzeichenkatalog

**Online** lädt die Seite beim Öffnen automatisch eine feste Version der [Druckvorlage von DerWahreManni](https://github.com/DerWahreManni/DerWahreManni.github.io/blob/d49f872336a160206d2742959dcfe652467d680f/fehlende-kennzeichen-druckvorlage.html) von GitHub. Der Browser prüft die SHA-256-Prüfsumme und liest ausschließlich den JSON-Katalog aus dem Text. Die Seite führt keinen Code aus der Vorlage aus. Der Katalog wird nicht mit dem Projekt verteilt.

**Offline oder bei einem fehlgeschlagenen Abruf** kannst du nach dem Import über **Katalog laden (JSON)** einen eigenen vollständigen Katalog auswählen. Ohne Katalog funktionieren die acht Standardkapitel und der CSV-Export der Originaltabellen. Nicht zuordenbare Einträge der Kategorie `laender` erscheinen als „Unbekannt“.

Mit Katalog ergänzt die App die CSV um die Tabelle `recap_zuordnung`, löst Länderkürzel auf und prüft auf vollständig gesammelte Länder. Der Katalog steht bis zum Neuladen im Tab zur Verfügung.

### Dateiformat

Die JSON-Datei enthält ein Array mit bis zu 50.000 Einträgen und ist höchstens 10 MB groß. Dieses frei erfundene Beispiel zeigt die Struktur.

```json
[
  { "land": "deutschland", "id": 90001, "kennzeichen": "XX", "ort": "Beispielstadt" },
  { "land": "deutschland", "id": 90002, "kennzeichen": "XY", "ort": "Musterort" }
]
```

- `land` entspricht dem Landesschlüssel im Backup. Gültig sind die Schlüssel aus [outlines.js](outlines.js) sowie `uk2` und `laender`.
- `id` ist eine nicht negative ganze Zahl und entspricht `gesehen.kennid`. `kennzeichen` ist das Kürzel.
- Optional sind `ort`, `ableitung`, `bundesland`, `besonderes`, `alt`, `punkte` und `sourceTable`. Werte sind Text oder Zahlen.

**Vollständigkeit hängt von deinem Katalog ab.** Für eine Glückwunschkarte müssen alle regionalen IDs mit nicht leerem Kürzel im ausgewählten Kalenderjahr vorkommen. Wiederholungen und Varianten derselben ID zählen einmal. Die Kategorie `laender` ist davon ausgenommen. Für Großbritannien genügt eine der beiden Listen `uk` oder `uk2`. Sind beide vollständig, erscheint die Karte einmal mit der größeren Anzahl.

## Datenschutz und Export

- Die App sendet keine Backups oder ausgewählten Kataloge an einen Server. Es gibt keine Telemetrie, keine extern geladenen Schriften und keine dauerhafte Speicherung der ausgewählten Dateien im Browser.
- Beim Besuch einer gehosteten Version ruft der Browser die Website beim Hoster und den öffentlichen Katalog bei `raw.githubusercontent.com` ab. GitHub erhält dabei die IP-Adresse und die Herkunftsdomain der Seite. Der Browser sendet keine Cookies, Seitenpfade oder Backupdaten mit. Für den Abruf gilt ein Zeitlimit von sechs Sekunden. Für die vollständig lokale Nutzung öffne die entpackte `index.html`.
- CSV-Dateien enthalten alle Originaltabellen und können persönliche Informationen enthalten. Prüfe Exporte und Screenshots vor dem Teilen. Hänge echte Backups auch bei Fehlerberichten nicht an.
- Die CSV verwendet UTF-8 mit BOM und Semikolon. `__table` benennt die Quelltabelle. Binärdaten erscheinen als Hexadezimaltext, große Ganzzahlen als Dezimaltext. Potenzielle Tabellenkalkulationsformeln erhalten ein führendes Apostroph. NULL und Leertext bleiben im Export nicht unterscheidbar. Behalte das Originalbackup zur Wiederherstellung.
- Die Story zählt gespeicherte Zeilen in `gesehen`. Die Spalte `datum` hat Vorrang. Die App erkennt unter anderem `TT.MM.JJJJ`, ISO-Daten und Unix-Zeitstempel. Sie gruppiert nach UTC-Kalendertagen. Funde ohne gültiges Datum bleiben in der CSV erhalten.

## Entwicklung

Für die Entwicklung benötigst du Node.js 22 und npm. Zum direkten Öffnen der Website ist keine Installation nötig.

```sh
npm ci
npm test
npm start
```

Der lokale Server läuft unter [localhost:5173](http://localhost:5173). Über HTTP nutzt die App die ES-Module. Bei direktem Dateistart verwendet sie das mitgelieferte `offline.js` mit eingebetteter SQLite-Engine. Führe nach Änderungen an den Modulen oder der Engine `npm run build` aus und übernimm das aktualisierte Bundle.

### Browsertest

```sh
npx playwright-core install chromium
npm run dist
npm run test:import
```

Der Test öffnet die öffentliche Version aus `dist/` ohne Netzwerk und verwendet eine synthetische SQLite-Datei. Geprüft werden unter anderem die Ladezeit der Anzeige, die Jahresauswahl, der optionale JSON-Katalog, Glückwunschkarten sowie PNG-, ZIP- und CSV-Exporte.

### Eigener Katalog für die lokale Entwicklung

Auf `localhost` und `127.0.0.1` lädt die App beim Öffnen nur die lokale `mapping.json` aus dem Projektordner. Für den Doppelklick erzeugt `npm run catalog:local` daraus die private Begleitdatei `catalog.local.js`. Erneuere sie nach Änderungen oder entferne sie, wenn der Katalog nicht mehr automatisch geladen werden soll. Verwende nur selbst erzeugte Begleitdateien. Beide Dateien sind von Git und dem öffentlichen Build ausgeschlossen.

## Statisch veröffentlichen

1. Führe `npm ci`, `npm run dist`, `npm test` und `npm run test:import` aus.
2. Verwende **ausschließlich den Inhalt von `dist/`** für das statische Hosting. Das Verzeichnis wird aus einer festen [Dateiliste](release.cjs) erstellt. Relative Pfade unterstützen Unterverzeichnisse.

Beim Teilen der Website verwenden Messenger und soziale Netzwerke die Vorschaugrafik [share.jpg](share.jpg) mit 1200 × 630 Pixeln. Passe bei einer eigenen Domain die absoluten URLs für Canonical, Open Graph und die X-Karte in `index.html` an.

Ein persönliches Backup gehört außerhalb des Repositorys. Prüfe vor jedem Commit die Dateiliste mit `git status --short`. Die Ignore-Regeln erfassen bekannte Dateinamen und Verzeichnisse, können aber beliebig umbenannte Dateien nicht sicher erkennen.

## Herkunft und Lizenzen

Der eigene Quellcode von Kennzeichen Recap steht unter der [MIT-Lizenz](LICENSE) © 2026 nsbgg. Für Bibliotheken, Schriften und Daten Dritter gelten die jeweiligen Lizenz- und Nutzungsbedingungen.

- Orientierung für das Backupformat und die Verknüpfung über `land` und `kennid` gab [DerWahreManni/DerWahreManni.github.io](https://github.com/DerWahreManni/DerWahreManni.github.io). Der dortige Kennzeichenbestand wird nicht mitgeliefert.
- Die vereinfachten Länderumrisse stammen aus [Natural Earth, Admin 0 Countries 1:50m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) ([Public Domain](https://www.naturalearthdata.com/about/terms-of-use/)).
- Die Jahresauswahl orientiert sich am kompakten Dropdown von [GedFlow](https://gedflow.noahsbeller.de/). Die Titelillustration wurde für dieses Projekt generiert.
- [sql.js](vendor/LICENSE-sql.js) steht unter MIT, pako unter [MIT](vendor/LICENSE-pako) und [Zlib](vendor/LICENSE-zlib). Für [Manrope](vendor/LICENSE-Manrope) und [IBM Plex Sans](vendor/LICENSE-IBM-Plex-Sans) gilt die SIL Open Font License.
