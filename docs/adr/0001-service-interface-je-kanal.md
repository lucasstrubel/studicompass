# ADR 0001: Ein Service-Interface je Kanal, Mocks mit Latenz und Fehler

**Status:** angenommen (25.10.2026, Konzeptstand [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0); umgesetzt 27.10.2026, [`m2`](https://github.com/lucasstrubel/studicompass/tree/m2)). Nachträglich dokumentiert am 12.12.2026, am 22.12.2026 nach dem Moodle-Versuch überprüft: Die Entscheidung gilt weiter, für den Verbindungsaufbau echter Kanäle reicht sie nicht. Diese Lücke behandelt [ADR 0011](0011-verbindungsaufbau-je-kanal.md) (abgelehnt am 25.12.2026, weil kein echter Kanal angebunden wird).

Studienleistung Software Engineering 2, Teil 2, **Teil 2: ADR zu einer echten Entscheidung.**

## Kontext

StudiCompass bündelt Informationen aus vier Kanälen (POS, Moodle, Hochschul-Mail, Hochschul-Website) und braucht zusätzlich ein Regelwerk und einen Antwortkatalog. Im Prototyp gibt es keine Anbindung an echte Systeme: Er soll vor der Präsentation am 13.11.2026 vollständig klickbar sein, ohne Konten, ohne Server-Komponente und ohne Requests an fremde Server (Randbedingungen, arc42 Abschnitt 2).

Ob und wie sich die Kanäle später anbinden lassen, ist offen und für jeden Kanal verschieden. Moodle hat Webservices mit Zugriffsschlüssel, für POS ist keine öffentliche Schnittstelle bekannt, Mail ginge über IMAP nur mit einer Server-Komponente, die Website bietet keine strukturierten Daten. Auch rechtlich ist offen, was erlaubt ist. Eine Weiterentwicklung wird die Kanäle also einzeln und zu verschiedenen Zeitpunkten anbinden, wenn überhaupt.

Qualitätsziel QZ-4 (Änderbarkeit der Kanäle) verlangt, dass ein Kanal von Beispieldaten auf eine echte Anbindung umgestellt werden kann, ohne Oberfläche und Fachlogik zu ändern. Qualitätsziel QZ-5 (Testbarkeit) verlangt, dass Store und Fachlogik ohne Netz testbar sind und dass sich Fehlerfälle gezielt auslösen lassen. Jeder Datenbereich braucht Lade-, Leer- und Fehlerzustände (CLAUDE.md); um sie zu zeigen und zu testen, müssen Ladezeit und Ausfall eines einzelnen Kanals erzeugbar sein.

Gegenläufig wirken: Der Prototyp wird in wenigen Tagen gebaut, jede Abstraktion kostet Zeit und Code. Die Beispieldaten liegen ohnehin im selben Bundle, ein direkter Import wäre am einfachsten. Einfaches Design (Prozesse III, XP) rät, nur zu bauen, was jetzt gebraucht wird.

### Betrachtete Optionen

1. **Direkter Import.** Store oder Seiten importieren die Beispieldaten aus `src/data`.
2. **Ein gemeinsamer Datendienst.** Eine Schnittstelle `DataService` liefert alle Daten auf einmal.
3. **Ein Service-Interface je Kanal und für Regelwerk und Assistent**, mit einer Mock-Implementierung, die Latenz und Fehler simuliert.

## Entscheidung

Wir legen für jeden Kanal (POS, Moodle, Mail, Website) sowie für Regelwerk und Assistent ein eigenes Service-Interface mit einer asynchronen Methode `load()` an und lassen den Store nur von diesen Interfaces abhängen. Die Implementierungen im Prototyp sind Mocks, die die Beispieldaten nach einer einstellbaren Latenz (500 ms) als frische Kopie liefern und auf Wunsch je Service einen Fehler werfen; der Store bekommt die Services bei seiner Erzeugung übergeben. Welche das sind, legt allein `src/composition.ts` fest.

Einzelheiten:

- `src/services/types.ts` definiert `PosService`, `MoodleService`, `MailService`, `WebsiteService`, `RulesService`, `AssistantService` und das Bündel `Services`.
- `src/services/mock/index.ts` implementiert alle mit `createMockServices({ latencyMs, shouldFail })`; ohne Optionen gelten `LATENCY_MS` und `FLAGS.simulateErrors` aus `src/config/demo.ts`.
- `createDemoStore(services, storage)` hat für die Services keine Voreinstellung (bis zum 22.12.2026 waren es die Mocks, der Store hing damit doch von ihnen ab). `src/composition.ts` setzt Store und Mocks zusammen; der Architekturtest lässt keine andere Datei `src/services/mock` importieren.
- Der Store lädt jeden Service unabhängig und führt je Service einen eigenen Ladezustand (`idle`, `loading`, `ready`, `error`).
- Die Oberfläche importiert nie aus `src/data` und nie aus `src/services/mock`.

![Services und Store](../diagramme/adr/0001-services.svg)

Quelle: [`0001-services.puml`](../diagramme/adr/0001-services.puml)

## Konsequenzen

**Positiv**

- Ein Kanal lässt sich umstellen, indem eine neue Implementierung seines Interfaces übergeben wird; Oberfläche und Fachlogik bleiben unverändert (QZ-4).
- Store und Seiten sind ohne Netz testbar; Tests übergeben Mocks ohne Latenz und lassen gezielt einen Kanal ausfallen (QZ-5).
- Lade- und Fehlerzustände entstehen von selbst und sind sichtbar, weil auch die Mocks asynchron und mit Latenz arbeiten; die Oberfläche ist von Anfang an auf langsame und ausfallende Kanäle eingestellt.
- Fällt ein Kanal aus, bleiben die anderen nutzbar (Qualitätsszenario QS-4), weil jeder Kanal einzeln geladen wird.
- Kanäle lassen sich in den Einstellungen einzeln trennen und verbinden, wie es ein echter Betrieb mit Einwilligung je System erfordern würde.

**Negativ**

- Mehr Code als ein direkter Import: sechs Interfaces, Daten-Typen je Service, eine Mock-Fabrik.
- Ein neuer Kanal ist teurer als ein umgestellter: Er erfordert Änderungen an fünf Stellen, die der Compiler oder ein Test meldet ([Architektur-Übung 2.7](../uebungen/architektur.md#27-umsetzung-am-12122026)). Bis zum Umbau vom 12.12.2026 waren es zehn Stellen in acht Dateien.
- Das Interface `load(): Promise<Daten>` kennt nur „geladen“ oder „Fehler“. Echte Kanäle haben feinere Fälle (Anmeldung abgelaufen, Teilergebnis, Zeitüberschreitung); dafür muss das Interface erweitert werden.
- Mocks können ein falsches Bild der echten Systeme erzeugen: Sie liefern immer vollständige, gültige Daten im erwarteten Format.
- Die künstliche Latenz verlangsamt die Demo und die Tests, die mit Standardwerten laufen.

**Neutral**

- Regelwerk und Antwortkatalog sind keine Kanäle, werden aber genauso geladen. Damit könnten auch sie später aus einer externen Quelle kommen (z. B. Regeln vom Prüfungsamt gepflegt).

## Erfahrungen

- **Teil 1:** Ausfall und Wiederholung je Kanal sind auf Store- und Seitenebene getestet, auf Store-Ebene seit dem 22.12.2026 für alle vier Kanäle, ohne Netz und ohne Abfangen von Requests: `demo-store.test.ts` („isolates a failure of … and supports a successful retry“) übergibt Mocks, bei denen genau ein Kanal fehlschlägt; `DashboardPage.test.tsx` prüft Skelett und Fehler mit Wiederholung je Kanal, `DecisionPage.test.tsx` und `PlannerPage.test.tsx` die Fehlerzustände ihrer Seiten.
- **Nach der Präsentation** (Branch `archive/v1.1.0`, nicht Teil von `v1.0.0`) wurde Moodle tatsächlich angebunden (PR #53). Neben dem neuen Adapter `src/services/moodle` änderten sich ein Abschnitt in den Einstellungen und eine Statusanzeige, keine Datei der Fachlogik und keine andere Seite. Das Qualitätsziel ist damit nur teilweise belegt: Auch der Store wuchs um rund 100 geänderte Zeilen (Quelle wählen, verbinden, Sitzungsstatus) und importierte die Fehlerklasse des Adapters. Der Grund ist das Interface: `load()` kennt keinen Verbindungsaufbau, deshalb landete er im Store. Folge: [ADR 0011](0011-verbindungsaufbau-je-kanal.md).

## Überprüfen, wenn

- der erste echte Kanal angebunden wird: Dann braucht es neben `load()` ein Interface für den Verbindungsaufbau. Beim Moodle-Versuch ist dieser Fall schon eingetreten (ADR 0011);
- ein Kanal Daten nicht als Ganzes, sondern schrittweise oder als Strom liefert (dann passt `load()` nicht mehr);
- Kanäle schreibend angebunden werden (echte Abmeldung statt Simulation);
- die Zahl der Kanäle wächst.

## Bezug

- Code: [`src/services/types.ts`](../../src/services/types.ts), [`src/services/mock/index.ts`](../../src/services/mock/index.ts), [`src/store/demo-store.ts`](../../src/store/demo-store.ts) (`createDemoStore`), [`src/store/slices/resources.ts`](../../src/store/slices/resources.ts) (`load`, seit dem Umbau vom 12.12.2026), [`src/domain/channels.ts`](../../src/domain/channels.ts) (`CHANNELS`, daraus `SERVICE_KEYS`)
- Tests: [`src/store/demo-store.test.ts`](../../src/store/demo-store.test.ts) (Fehler je Kanal, Wiederholung, Wettlauf), [`DashboardPage.test.tsx`](../../src/features/dashboard/DashboardPage.test.tsx) (Lade- und Fehlerzustand je Kanal)
- Dokumentation: [arc42, Abschnitte 4, 5.1, 6.2](../architektur/arc42.md), [Architektur-Übung 1.2](../uebungen/architektur.md#12-den-schnitt-an-zwei-änderungen-prüfen)
- Vorlesung: Architektur II (Dependency Inversion, Dependency Injection), Architektur III (Architecture Decision Records), Qualität II (Testdoubles)
