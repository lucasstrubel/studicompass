# ADR 0004: Kein eigenes Backend, statische Website

**Status:** angenommen (25.10.2026, Konzeptstand [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0)). Nachträglich dokumentiert am 12.12.2026. Form und Ton angelehnt an einen früheren Entwurf auf dem Branch `archive/v1.1.0`, Inhalt auf den Stand `v1.0.0` bezogen.

## Kontext

StudiCompass ist ein Hi-Fi-Prototyp für eine Präsentation in wenigen Wochen. Er soll von jedem Gerät mit Browser erreichbar sein, über einen Link, ohne Installation und ohne Anmeldung. Die Hochschulsysteme werden nicht angebunden (ADR 0001), alle Daten sind Beispieldaten.

Kosten: keine laufenden Kosten, kein bezahlter Dienst. Betrieb: niemand im Team betreut einen Server über das Semester hinaus. Datenschutz: Ein Server mit Datenbank würde Daten speichern, die geschützt, gesichert und gelöscht werden müssen; für einen Prototyp ohne echte Daten wäre das Aufwand ohne Nutzen. Sicherheit: Jede Server-Komponente ist eine Angriffsfläche.

Gleichzeitig muss der Prototyp Zustand halten: simulierte Abmeldungen, eigene Termine, Notizen, Einstellungen sollen das Neuladen überstehen. Mehrere Geräte oder Nutzende müssen nicht synchronisiert werden.

Gegenläufig: Ohne Server gibt es keine Benachrichtigungen bei geschlossener App, keinen sicheren Ort für Schlüssel zu fremden Diensten (z. B. Sprachmodell, ADR 0002), keinen Abgleich zwischen Geräten. Eine echte Anbindung einiger Kanäle (Mail über IMAP, POS) wird ohne Server nicht möglich sein.

### Betrachtete Optionen

1. **Single-Page-App mit eigenem Backend** (z. B. Node mit Datenbank) auf einem Hoster.
2. **Single-Page-App mit Backend-as-a-Service** (Datenbank und Authentifizierung eines Anbieters).
3. **Statische Single-Page-App**, Zustand im Browser (`localStorage`), Hosting auf einem statischen CDN.

## Entscheidung

Wir liefern StudiCompass als statische Single-Page-App aus und betreiben weder Server-Code noch Datenbank noch Authentifizierung; der Zustand liegt versioniert im `localStorage` des Browsers, gehostet wird auf Vercel (Produktion aus `main`, Preview je Branch). Die App stellt keine Requests an fremde Server, auch Schriften liegen lokal.

## Konsequenzen

**Positiv**

- Keine laufenden Kosten, kein Betrieb, keine Datenbank, keine Konten.
- Keine personenbezogenen Daten außerhalb des Browsers; nichts zu sichern oder zu löschen (QS-5).
- Kleine Angriffsfläche: statische Dateien, keine Eingaben an einen Server.
- Jeder Branch bekommt automatisch eine Preview-URL; Prüfen in der Zielumgebung ist Teil der Definition of Done (D11).
- Sehr schnelle Auslieferung über ein CDN; Direktlinks funktionieren über den SPA-Rewrite in `vercel.json`.

**Negativ**

- Zustand ist an Browser und Gerät gebunden; ein anderer Browser zeigt den Ausgangszustand.
- Gespeicherte Stände müssen bei jeder Änderung der Beispieldaten migriert oder verworfen werden (`DATA_VERSION`).
- Keine Benachrichtigungen bei geschlossener App, keine sicheren Schlüssel, keine echten Anbindungen, die einen Server erfordern.
- Wer `localStorage` von Hand ändert, kann ungültige Zustände erzeugen; das Einlesen muss jeden Wert prüfen (`readPreferences`, `readOwnEntries`).

**Neutral**

- Die Präsentationsfolien (reveal.js) liegen als statische Dateien im selben Deployment unter `/praesentation/`.

## Erfahrungen

- Nach der Präsentation (Branch `archive/v1.1.0`) zeigte sich die erwartete Grenze: Mail und POS ließen sich nicht ohne Server-Komponente anbinden; dort entstand ein lokaler Vermittler, der bewusst nicht öffentlich deployt wurde. Moodle ließ sich direkt aus dem Browser anbinden. Für `v1.0.0` und Teil 2 gilt diese ADR unverändert.

## Überprüfen, wenn

- Kanäle angebunden werden sollen, die einen Server erfordern (IMAP, POS);
- Zustand zwischen Geräten geteilt werden soll;
- Benachrichtigungen bei geschlossener App gewünscht sind.

## Bezug

- Code: [`vercel.json`](../../vercel.json), [`src/store/demo-store.ts`](../../src/store/demo-store.ts) (`persist`, `migrate`), [`src/store/persistence.ts`](../../src/store/persistence.ts) (`safeStorage`, `readPersisted`), [`src/config/demo.ts`](../../src/config/demo.ts) (`DATA_VERSION`, `DEMO_STORAGE_KEY`)
- Tests: `e2e/hero-flow.e2e.ts` („stays on its own origin“), [`demo-store.test.ts`](../../src/store/demo-store.test.ts) (Persistenz, Migration), [`preferences.test.ts`](../../src/store/preferences.test.ts)
- Dokumentation: [arc42, Abschnitte 2, 7, 8.2](../architektur/arc42.md), [TECHNIK.md](../TECHNIK.md) („Deployment“)
