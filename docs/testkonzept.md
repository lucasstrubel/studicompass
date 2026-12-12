# Testkonzept StudiCompass

Studienleistung Software Engineering 2, Teil 3: was auf welcher Stufe womit geprüft wird. Die Gliederung folgt der Vorlesung Qualität II (Gegenstand, Vorgehen, Risiken, Endekriterien, Umgebung und Testdaten). Abschnitt 2 ist die Übersicht als Tabelle nach dem Vorbild Karteo; alles danach begründet und vertieft sie.

Stand: 12.12.2026, Branch `chore/sl-testkonzept`, Ausgangspunkt `v1.0.0`. Alle Zahlen sind gemessen, nicht geschätzt (Abschnitt 9.2).

## Inhalt

1. [Gegenstand](#1-gegenstand)
2. [Übersicht: Stufe, Gegenstand, Vorgehen, Ende](#2-übersicht-stufe-gegenstand-vorgehen-ende)
3. [Teststufen](#3-teststufen)
4. [Testdoubles](#4-testdoubles)
5. [Testentwurf und Testorakel](#5-testentwurf-und-testorakel)
6. [Werkzeuge](#6-werkzeuge)
7. [Umgebung und Testdaten](#7-umgebung-und-testdaten)
8. [Risiken](#8-risiken)
9. [Endekriterien](#9-endekriterien)
10. [Ablauf je Pull Request](#10-ablauf-je-pull-request)
11. [Wirksamkeit der Tests: Mutationstest](#11-wirksamkeit-der-tests-mutationstest)
12. [Validierung: Usability-Test](#12-validierung-usability-test)
13. [Befunde und offene Entscheidungen](#13-befunde-und-offene-entscheidungen)
14. [Qualitätsziele und ihre Tests](#14-qualitätsziele-und-ihre-tests)
15. [Pflege des Konzepts](#15-pflege-des-konzepts)

---

## 1 Gegenstand

### 1.1 Testobjekt

StudiCompass ist ein klickbarer Prototyp: eine statische Website (React, TypeScript), die Studienstand, Fristen und Folgen einer Entscheidung aus Beispieldaten berechnet. Getestet wird der Stand im Repository, also der Quellcode unter `src/`, der Produktions-Build und die Konfiguration für Build und Deployment. Bausteine und Schichten beschreibt die [Architekturdokumentation, Abschnitt 5](architektur/arc42.md#5-bausteinsicht).

| Baustein             | Ort                              | Warum testen                                                                                                | Schwerpunkt                                       |
| -------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Fachlogik            | `src/domain`                     | berechnet ECTS, Ampel, Meilensteine und Folgen einer Entscheidung; ein Fehler hier ist eine falsche Aussage | Richtigkeit gegen die StuPO, Grenzwerte           |
| Store und Selektoren | `src/store`                      | verbindet Kanäle, Fachlogik und Oberfläche; hält die Simulation mit Snapshot                                | Laden, Fehler je Kanal, Simulation und Rückgängig |
| Services und Mocks   | `src/services`                   | Schnittstelle zu den Kanälen; Mocks steuern Latenz und Fehler                                               | Verhalten der Doubles selbst                      |
| Beispieldaten        | `src/data`                       | 30 Module, 16 Regeln, 12 Assistenten-Antworten; Inkonsistenzen erzeugen falsche Anzeigen                    | Konsistenz (IDs, Verweise, Quellen)               |
| Hilfsfunktionen      | `src/lib`                        | Datum, Zeitzone, Formatierung, Kalenderexport, Prüfung von Eingaben                                         | Formate, Grenzfälle der Eingabe                   |
| Oberfläche           | `src/features`, `src/components` | was Studierende sehen und bedienen                                                                          | Inhalte, Zustände, Tastatur, Barrierefreiheit     |
| Gesamtsystem         | Produktions-Build im Browser     | Ablauf über mehrere Seiten, Routing, Persistenz, Breiten                                                    | Kernflow Folgen-Check, Reproduzierbarkeit         |
| Struktur             | ganzes `src/`                    | die Schichtenregeln aus [ADR 0005](adr/0005-reine-fachlogik-in-domain.md) gehen sonst unbemerkt verloren    | Abhängigkeitsrichtung, „jetzt“ nur aus `DEMO_NOW` |

### 1.2 Zu prüfende Qualitätsmerkmale

Nach ISO 25010, in der Reihenfolge der [Qualitätsziele](architektur/arc42.md#12-qualitätsziele):

- **Funktionale Eignung, Richtigkeit:** Berechnungen entsprechen der StuPO (QZ-1). Wichtigstes Merkmal, deshalb die strengsten Endekriterien.
- **Benutzbarkeit:** Folgen einer Entscheidung sind ohne Hilfe verständlich (QZ-2), Kernflow per Tastatur, Kontraste AA (QZ-3).
- **Wartbarkeit, Änderbarkeit:** Kanäle lassen sich tauschen (QZ-4); geprüft über die Schichtenregeln.
- **Zuverlässigkeit:** Ausfall eines Kanals betrifft nur seinen Bereich (QS-4).
- **Reproduzierbarkeit:** gleiche Ergebnisse an jedem Tag und in jeder Zeitzone (QZ-5).
- **Vertraulichkeit:** keine Anfragen an fremde Server (QS-5); keine Schwachstellen hoher Schwere in Abhängigkeiten.

### 1.3 Was nicht getestet wird

Bewusst ausgeschlossen, mit Begründung. Das gehört zum Gegenstand: Wer das Konzept liest, soll die Lücken kennen.

| Nicht getestet                                                     | Begründung                                                                                             | Risiko und Ausgleich                                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Echte Anbindung an POS, Moodle, Mail und Website                   | gibt es im Prototyp nicht; alle Kanäle sind Mocks ([ADR 0001](adr/0001-service-interface-je-kanal.md)) | beim Bau eines Adapters Vertragstests gegen die Schnittstelle in `services/types.ts` ergänzen   |
| Rechtliche Richtigkeit der StuPO-Auslegung                         | Testorakel ist die nichtamtliche Lesefassung; die Prüfung der Auslegung ist Sache des Prüfungsamts     | Quellenpflicht mit Paragraph in der Oberfläche; Hinweis im Onboarding                           |
| Generierte shadcn-Komponenten (`src/components/ui`)                | Fremdcode aus dem shadcn-Generator, nur Darstellung; getestet wird ihre Verwendung                     | Barrierefreiheit der Bausteine prüft `a11y.test.tsx`; von der Überdeckung ausgenommen           |
| Entwickler-Route `/_ui` (`src/features/dev-ui`)                    | nur im Dev-Build vorhanden, nicht ausgeliefert                                                         | Rauchtests vorhanden, aber von der Überdeckung ausgenommen                                      |
| Browser außer Chrome (Firefox, Safari)                             | nur ein Browser in CI, um Laufzeit und Pflege gering zu halten; Standard-Web-APIs ohne Sonderfälle     | manuelle Sichtprüfung vor einem Release                                                         |
| Lastverhalten und Performance unter Last                           | statische Website auf einem CDN, kein Server; Last entsteht nur im Browser des Nutzers                 | Bundle-Größe als technische Schuld ([arc42 11.2](architektur/arc42.md#112-technische-schulden)) |
| Import der exportierten `.ics`-Datei in Kalender-Apps              | erfordert fremde Apps; der Export ist unit-getestet (`ics.test.ts`)                                    | einmalige manuelle Prüfung, als Schuld geführt                                                  |
| Folien unter `public/praesentation`                                | nicht Teil der App, nur statisch ausgeliefert                                                          | ein E2E-Test prüft, dass sie erreichbar sind (`praesentation.e2e.ts`)                           |
| Verhalten bei ungültiger Eingabe in die Ampel (NaN, negative ECTS) | nicht spezifiziert: Die Fachlogik bekommt ihre Werte nur aus geprüften Daten                           | als offene Entscheidung T-3 geführt (Abschnitt 13), im Test als `it.todo` sichtbar              |

---

## 2 Übersicht: Stufe, Gegenstand, Vorgehen, Ende

| Stufe                    | Gegenstand                                                                  | Vorgehen                                                                                                                                                                                             | Ende                                                                                                                      |
| ------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Statische Prüfung**    | gesamter Quellcode, Abhängigkeiten, Design-Tokens                           | `tsc` strict, ESLint mit Typinformation; Architekturtest prüft Schichtenregeln und „jetzt nur aus `DEMO_NOW`“; Kontrasttest der Tokens; `npm audit`                                                  | keine Fehler, keine Warnungen; keine Regelverletzung außer der bekannten T-1; keine Schwachstelle der Stufe high/critical |
| **Komponententest**      | Fachlogik `src/domain`, Hilfsfunktionen `src/lib`, Beispieldaten `src/data` | Vitest; Testfälle aus der StuPO über Äquivalenzklassen und Grenzwerte; unabhängige Spezifikationstests (`*.spec.ts`); Parametertests verbinden Regeltext und Rechnung                                | alle grün; Überdeckung `src/domain` ≥ 97 % Anweisungen, ≥ 90 % Zweige, 100 % Funktionen; jede Regel DR-1…DR-16 mit Test   |
| **Integrationstest**     | Store mit Mock-Services, Selektoren, Seiten mit Store                       | Vitest und Testing Library in jsdom; Mocks ohne Latenz oder mit gezieltem Fehler je Kanal; injizierter POS-Stub für Grenzwerte der Abmeldefrist; Abfragen über Rollen und Namen wie ein Screenreader | alle grün; Überdeckung gesamt ≥ 90 % Anweisungen, ≥ 80 % Zweige; jeder Kanal mit Lade-, Leer- und Fehlerzustand geprüft   |
| **Systemtest**           | Produktions-Build im echten Browser                                         | Playwright in Google Chrome, Zeitzone Europe/Berlin; Kernflow Folgen-Check mit Rückgängig, Tastaturbedienung, Breiten 320–1920 px, keine Anfrage an fremde Herkunft                                  | alle 38 Tests grün ohne Wiederholung (`retries: 0`)                                                                       |
| **Abnahme, Validierung** | Verständlichkeit der Folgen für Studierende                                 | Usability-Test mit fünf Studierenden, die den Prototyp nicht kennen, mit Aufgaben und lautem Denken (Abschnitt 12)                                                                                   | 4 von 5 benennen die Folge einer Abmeldung ohne Hilfe richtig (QZ-2); **noch nicht durchgeführt**                         |

![Teststufen](diagramme/test/teststufen.svg)

Quelle: [`teststufen.puml`](diagramme/test/teststufen.puml)

---

## 3 Teststufen

### 3.1 Statische Prüfung

Läuft ohne den Code auszuführen und fängt ganze Fehlerklassen ab, bevor ein Test geschrieben ist.

| Prüfung         | Werkzeug und Ort                                                               | Was sie findet                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typprüfung      | `npm run typecheck` (`tsc -b`, `strict`)                                       | falsche Typen, fehlende Fälle, `undefined`-Zugriffe; die Fachtypen in `src/domain/types.ts` sind der Vertrag zwischen den Schichten                                   |
| Lint            | `npm run lint` (ESLint mit `typescript-eslint` type-aware, React-Hooks-Regeln) | nicht behandelte Promises, unsichere `any`, Fehler in Hook-Abhängigkeiten                                                                                             |
| Architekturtest | `src/architecture.test.ts`                                                     | Import gegen die Schichtrichtung, Dummy-Daten oder Mocks in der Oberfläche, `new Date()` ohne Argument und `Date.now()` außerhalb der Tests                           |
| Tokens          | `src/styles/tokens.test.ts`                                                    | Farbpaare unter AA (4,5:1 Text, 3:1 Grafik), auch auf der dunklen Kopfzeile `.surface-hero`; Hex-Farben außerhalb von `globals.css`; eigene Fokusringe in Komponenten |
| Abhängigkeiten  | `npm audit --audit-level=high` in CI                                           | bekannte Schwachstellen hoher oder kritischer Schwere ([Definition of Done D10](definition-of-done.md))                                                               |

Der **Architekturtest** ist neu in diesem Schritt. Er liest alle Quelldateien als Text (`import.meta.glob` mit `?raw`) und prüft die Importe mit regulären Ausdrücken, ohne zusätzliche Abhängigkeit wie dependency-cruiser. Geprüfte Regeln:

| Regel                                                                                      | Herkunft                                                                                          |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `src/domain` importiert nur aus `src/domain` (kein React, Store, Service, Daten, keine UI) | [ADR 0005](adr/0005-reine-fachlogik-in-domain.md), CLAUDE.md                                      |
| Die Oberfläche importiert nie aus `src/data` oder `src/services/mock`                      | ADR 0001, ADR 0005                                                                                |
| Die Oberfläche nutzt aus `src/services` nur `services/types`                               | ADR 0001; bekannte Schuld `CHANNELS` ([arc42 11.2](architektur/arc42.md#112-technische-schulden)) |
| Store, Services, Daten, Fachlogik und `lib` importieren nie die Oberfläche                 | ADR 0005                                                                                          |
| Der Store holt Daten nur über Services, nie direkt aus `src/data`                          | ADR 0001                                                                                          |
| Services und Daten hängen nie vom Store ab                                                 | ADR 0005                                                                                          |
| „Jetzt“ nur aus `DEMO_NOW`: kein `new Date()` ohne Argument, kein `Date.now()`             | [ADR 0003](adr/0003-jetzt-nur-ueber-demo-now.md)                                                  |

Bekannte Verstöße stehen in einer Liste im Test (`KNOWN_VIOLATIONS`). Ein eigener Test schlägt fehl, wenn ein Eintrag nicht mehr vorkommt; die Liste kann also nur schrumpfen. Ein Selbsttest prüft, dass die Hilfsfunktionen die verbotenen Muster erkennen; sonst würde ein kaputter Parser alle Regeln stillschweigend bestehen lassen. Der Test fand beim ersten Lauf einen echten Verstoß: Befund T-1 (Abschnitt 13).

### 3.2 Komponententest

Testet Funktionen isoliert, ohne Oberfläche und ohne Store. Die Fachlogik ist rein (keine Seiteneffekte, Zeit als Wert), deshalb braucht diese Stufe keine Doubles außer festen Testdaten.

| Gegenstand         | Dateien                                                                             | Vorgehen                                                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fortschritt, Ampel | `progress.test.ts`, `progress.spec.ts`, `rules.spec.ts`, `rules.boundaries.test.ts` | Äquivalenzklassen und Grenzwerte des ECTS-Rückstands (DR-3), offene Grundlagenprüfungen (DR-7), verschobener Meilenstein                                                                                            |
| Projektion         | `projection.test.ts`, `projection.spec.ts`, `milestones.test.ts`                    | Meilensteine (Projekt, Praxissemester, Abschluss) mit und ohne Abmeldung; Szenarien aus der Präsentation                                                                                                            |
| Entscheidung       | `decision.test.ts`, `decision.boundaries.test.ts`                                   | gültige und ungültige Klassen der Eingabeprüfung von `compareDecision`, Grenzfall letzter Versuch (DR-8)                                                                                                            |
| Semester, Termine  | `terms.test.ts`, `load.test.ts`, `coursework.test.ts`                               | Semesterfolge, Angebotsturnus (DR-4), Arbeitslast, Studienleistungen                                                                                                                                                |
| Assistent          | `assistant-matching.test.ts`, `assistant-matching.boundaries.test.ts`               | Schwelle von zwei Schlüsselwörtern, Gleichstand, ganze Wörter, leere Eingaben ([ADR 0002](adr/0002-assistent-als-antwortkatalog.md))                                                                                |
| Hilfsfunktionen    | `src/lib/*.test.ts` (9 Dateien)                                                     | Formatierung, Zeitzone, Kalenderexport, Prüfung von URLs und Profileingaben                                                                                                                                         |
| Beispieldaten      | `src/data/data.test.ts`                                                             | Summen (210 ECTS, 30 je Semester, 45 bestanden); Verweise zwischen Modulen, Prüfungen, Anlaufstellen, Regeln und Folgefragen; belegte Regeln nennen die StuPO, eigene Rechenregeln sind als Beispiel gekennzeichnet |

Die Dateien mit dem Zusatz **`.boundaries`** sind neu und enthalten die Testfälle, die systematisch aus der Spezifikation abgeleitet sind (Abschnitt 5.1). Die Klassennamen (g1, u1 …) in den Testnamen verweisen auf die Tabellen in der [Qualitäts-Übung](uebungen/qualitaet.md).

### 3.3 Integrationstest

Prüft das Zusammenspiel: Store mit Services, Selektoren mit Fachlogik, Seiten mit Store. Die Kanäle sind Mocks (Abschnitt 4).

| Gegenstand                         | Dateien                                                                                      | Was geprüft wird                                                                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Store                              | `demo-store.test.ts`                                                                         | Laden aller Kanäle, Ausfall eines Kanals und Wiederholung, Simulation mit Snapshot und Rückgängig, Migration persistierter Stände, Validierung eigener Einträge |
| Abmeldung an den Grenzen der Frist | `withdraw.boundaries.test.ts`                                                                | Frist genau „jetzt“, eine Minute davor und danach, fehlende und ungültige Frist; unbekannte, nicht angemeldete und doppelt abgemeldete Prüfung                  |
| Selektoren                         | `selectors.test.ts`, `assistant-selectors.test.ts`, `preferences.test.ts`, `profile.test.ts` | dieselbe Berechnung für Übersicht, Folgen-Check und Studienverlauf; Antworten des Assistenten mit Werten aus dem Studienstand                                   |
| Seiten                             | `src/features/**/*Page.test.tsx` und weitere (17 Dateien)                                    | Inhalte, Lade-, Leer- und Fehlerzustand je Kanal (`ResourceBoundary`), Bedienung über Rollen und Namen, Rückgängig nach einer Entscheidung                      |
| Shell, Routing, Bausteine          | `App.test.tsx`, `router.test.tsx`, `AppShell.test.tsx`, `common.test.tsx`, `a11y.test.tsx`   | Navigation, Sprungziele, Seitentitel, gemeinsame Komponenten; zugängliche Namen und Pfeiltasten der UI-Bausteine (Dialog, Popover, Tabs, Slider, Meldungen)     |

Abfragen in den Seitentests gehen über `getByRole` und zugängliche Namen. Damit prüft jeder Test nebenbei, dass ein Element für Screenreader richtig ausgezeichnet ist (QZ-3).

### 3.4 Systemtest

Playwright öffnet den **Produktions-Build** (`npm run build`, dann `vite preview`) in Google Chrome. Die Konfiguration steht in `playwright.config.ts`: Zeitzone `Europe/Berlin`, keine Wiederholungen bei Fehlern, damit instabile Tests auffallen statt verdeckt zu werden.

| Datei                  |  Tests | Gegenstand                                                                                                                                                                                |
| ---------------------- | -----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero-flow.e2e.ts`     |      5 | Kernflow: Abmeldung von Programmierung 2 simulieren und rückgängig machen, mit Maus und nur per Tastatur; Assistent im Folgen-Check; Seitenbreite; keine fremde Herkunft (QS-5)           |
| `feedback.e2e.ts`      |     11 | Befunde aus dem Teamtest (P5-09 bis P5-13): Topbar ab 1280 px, Quellen als Fußzeile, Studienverlauf mit Drag & Drop per Maus und Touch, ECTS-Verlauf, eigene Termine, Prüfungsvorleistung |
| `phase4.e2e.ts`        |      6 | Onboarding per Tastatur, Postfach mit Deep-Link, alle Katalogfragen des Assistenten mit Kalenderexport, Breiten 360–1920 px ohne Überlauf, Demo zurücksetzen                              |
| `abschluss.e2e.ts`     |      3 | alle Bereiche bei 320 px ohne Überlauf und bedienbar; Studienverlauf wird erst beim Öffnen geladen und bietet bei Ladefehler eine Wiederholung                                            |
| `calendar.e2e.ts`      |      3 | Kalender der Fristen: Abmeldefrist und Prüfung, eigener Termin bleibt nach Neuladen, 360 px ohne Scrollen                                                                                 |
| `phase5.e2e.ts`        |      3 | Aufgaben T1, T3, T4 und T5 aus dem Testplan auf den Beispieldaten; Erklärung „Warum?“                                                                                                     |
| `praesentation.e2e.ts` |      3 | Folien laden aus lokalen Dateien; Tastenkürzel von Folien und App stören sich nicht                                                                                                       |
| `profile.e2e.ts`       |      2 | Profil im Onboarding, Anlaufstellen mit Verweisen zum Assistenten und zurück                                                                                                              |
| `review-fixes.e2e.ts`  |      2 | Regressionen aus dem Review von PR 29: Profil ohne POS-Daten, ungültige Uhrzeit bei der Zeitumstellung                                                                                    |
| **gesamt**             | **38** |                                                                                                                                                                                           |

Der Systemtest läuft in CI als eigener Job, lokal mit `npm run e2e`. Er ist nicht Teil von `npm run check`, weil er einen Browser braucht und rund eine Minute dauert.

---

## 4 Testdoubles

Begriffe nach Meszaros, wie in Qualität I eingeführt.

| Double                                 | Art         | Ort                             | Zweck                                                                                             |
| -------------------------------------- | ----------- | ------------------------------- | ------------------------------------------------------------------------------------------------- |
| `createMockServices({ latencyMs: 0 })` | Fake        | `src/services/mock/index.ts`    | funktionierende Kanäle mit Beispieldaten, im Test ohne Wartezeit; jede Antwort eine frische Kopie |
| `shouldFail(key)`                      | Stub        | Option von `createMockServices` | lässt genau einen Kanal fehlschlagen, um Ausfall und Wiederholung zu prüfen (QS-4)                |
| `FLAGS.simulateErrors`                 | Stub        | `src/config/demo.ts`            | alle Kanäle schlagen fehl; Schalter für die Demo und manuelle Prüfung                             |
| eigener `pos.load`                     | Stub        | `withdraw.boundaries.test.ts`   | setzt die Abmeldefrist je Testfall, ohne die Beispieldaten zu ändern                              |
| `academicFixture()`                    | Testdaten   | `src/test/academic-fixture.ts`  | fester Studienstand von Niklas, den Tests kopieren und gezielt verändern (`structuredClone`)      |
| `localStorage` von jsdom               | Fake        | Testumgebung                    | Persistenz und Migration ohne Browser                                                             |
| `DEMO_NOW`, `DEMO_CURRENT_TERM`        | feste Werte | `src/config/demo.ts`            | „jetzt“ ist der 25.01.2027, 19:30 Uhr; damit sind Fristen und Countdowns an jedem Tag gleich      |

Dass diese Doubles ohne Tricks möglich sind, ist eine Folge der Architektur: Der Store bekommt Services und Speicher als Parameter (`createDemoStore(services, storage)`), die Fachlogik bekommt die Zeit als Wert. Es gibt kein Module-Mocking (`vi.mock`) für eigene Module. [ADR 0001](adr/0001-service-interface-je-kanal.md) und [ADR 0003](adr/0003-jetzt-nur-ueber-demo-now.md) nennen Testbarkeit als Kraft; dieser Abschnitt ist der Beleg.

![Testdoubles](diagramme/test/testdoubles.svg)

Quelle: [`testdoubles.puml`](diagramme/test/testdoubles.puml)

---

## 5 Testentwurf und Testorakel

### 5.1 Verfahren

| Verfahren               | Einsatz                                                                                                                                                                   | Beispiel                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Äquivalenzklassen       | jede Funktion, die Eingaben prüft oder in Kategorien einteilt; gültige und ungültige Klassen getrennt                                                                     | Ampel g1–g6, `compareDecision` g1–g3 und u1–u5                               |
| Grenzwertanalyse        | an jeder Klassengrenze der Wert auf und neben der Grenze                                                                                                                  | Rückstand 6/7 und 23/24 ECTS; Frist genau `DEMO_NOW` und eine Minute davor   |
| Spezifikationsbasiert   | Testfälle aus Regeltext und Konzept, nicht aus dem Code                                                                                                                   | `*.spec.ts`, Szenarien der Präsentation in `projection.spec.ts`              |
| Parametertests          | prüfen, dass die angezeigten Regelparameter (`src/data/rules.ts`) die sind, mit denen gerechnet wird                                                                      | DR-3, DR-7, DR-8 in `rules.boundaries.test.ts`; DR-10 schon vorher           |
| Zustandsbasiert         | Abfolge von Aktionen im Store                                                                                                                                             | laden → abmelden → zweite Abmeldung abgelehnt → rückgängig                   |
| Erfahrungsbasiert       | Fehlerklassen aus Reviews und Nutzertest werden zu Regressionstests                                                                                                       | `review-fixes.e2e.ts`, `feedback.e2e.ts`                                     |
| Eigenschaftsbasiert     | eine Eigenschaft gilt für alle Eingaben eines Bereichs; der gültige Bereich der Ampel ist so klein, dass jeder ganzzahlige Wert geprüft wird statt zufälliger Stichproben | mehr Rückstand ergibt nie einen besseren Status (`rules.boundaries.test.ts`) |
| Strukturregeln          | Architektur als ausführbarer Test                                                                                                                                         | `architecture.test.ts`                                                       |
| Mutationstest (manuell) | Wirksamkeit der Tests prüfen: kleine Änderung am Code muss einen Test rot machen                                                                                          | Abschnitt 11                                                                 |

Die vollständigen Klassentabellen mit Repräsentanten stehen in der [Qualitäts-Übung, Abschnitt 1](uebungen/qualitaet.md#1-qualität-i-testfälle-aus-der-spezifikation).

### 5.2 Woher die erwarteten Ergebnisse kommen

Das Testorakel entscheidet, ob ein Test etwas beweist. Wird das erwartete Ergebnis aus dem Code abgelesen, prüft der Test nur, dass der Code tut, was er tut. Deshalb gilt:

| Art der Aussage                         | Orakel                                                                                                    | Beispiel                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Regel aus der StuPO                     | Text der StuPO Bachelor (Fassung ab 01.09.2026) mit Paragraph; die Regel in `src/data/rules.ts` nennt ihn | höchstens drei Prüfungsversuche (DR-8); Fristen der Abmeldung                                                    |
| Eigene Rechenregel der App („Beispiel“) | Regeltext in `src/data/rules.ts`, entschieden im Team und in der Oberfläche als „Beispiel“ gekennzeichnet | Ampel-Schwellen 6 und 24 ECTS (DR-3)                                                                             |
| Studienverlauf, Module                  | Modulhandbuch UIB (Angebot, ECTS, Semester)                                                               | ECTS, Semesterlage und Angebotsturnus je Modul; daraus der nächste Termin einer Wiederholung (DR-4)              |
| Szenario der Präsentation               | von Hand gerechnete Erwartung aus dem Konzept, vor dem Code festgelegt                                    | Szenario A: Abmeldung von Programmierung 2 ergibt 65 ECTS, „Kritisch“, Projekt im SS 2028 (`projection.spec.ts`) |
| Oberfläche                              | Konventionen in CLAUDE.md und Befunde aus dem Nutzertest                                                  | Status immer als Icon, Text und Farbe                                                                            |
| Kontrast                                | WCAG 2.2 (4,5:1, 3:1), berechnet nach der Formel der relativen Leuchtdichte                               | `tokens.test.ts`                                                                                                 |

Die Spezifikationstests `*.spec.ts` entstanden als Abnahmetests aus der Fachspezifikation, getrennt von den Tests, die zusammen mit der Implementierung geschrieben wurden (`*.test.ts`). Weil die Fachlogik überwiegend mit KI erzeugt wurde, ist diese Trennung wichtig: Ein Test aus derselben Quelle wie der Code teilt dessen Fehler (Qualität II, „generierte Tests prüfen“).

---

## 6 Werkzeuge

| Werkzeug                                      | Version (package.json) | Zweck                                                             | Aufruf                        |
| --------------------------------------------- | ---------------------- | ----------------------------------------------------------------- | ----------------------------- |
| Vitest                                        | 5                      | Testrunner für Komponenten- und Integrationstests, jsdom-Umgebung | `npm run test`                |
| `@vitest/coverage-v8`                         | 5                      | Anweisungs-, Zweig-, Funktions- und Zeilenüberdeckung, Schwellen  | `npm run coverage`            |
| Testing Library (React, user-event, jest-dom) | –                      | Seiten rendern, bedienen wie ein Mensch, Abfragen über Rollen     | in den `*.test.tsx`           |
| Playwright                                    | –                      | Systemtest im installierten Google Chrome                         | `npm run e2e`                 |
| TypeScript                                    | 6.0                    | statische Typprüfung                                              | `npm run typecheck`           |
| ESLint mit typescript-eslint                  | –                      | statische Analyse mit Typinformation                              | `npm run lint`                |
| npm audit                                     | –                      | bekannte Schwachstellen in Abhängigkeiten                         | in CI                         |
| GitHub Actions                                | –                      | führt alle Stufen je Pull Request aus                             | `.github/workflows/check.yml` |

`npm run check` fasst Typprüfung, Lint, Tests und Build zusammen und muss vor jedem Pull Request grün sein ([Definition of Done](definition-of-done.md)). Der Bericht der Überdeckung liegt nach `npm run coverage` als HTML unter `coverage/index.html` (nicht eingecheckt).

---

## 7 Umgebung und Testdaten

### 7.1 Umgebung

| Stufe                   | Umgebung                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Komponente, Integration | Node 24, Vitest mit jsdom; CSS wird geleert, außer `globals.css?raw` für den Kontrasttest                                 |
| System                  | Produktions-Build über `vite preview` auf festem Port, Google Chrome (Kanal `chrome`), Desktop-Profil und schmale Breiten |
| CI                      | GitHub Actions `ubuntu-latest`, Node 24, `npm ci` aus der Lock-Datei                                                      |
| Lokal                   | Windows 11 mit installiertem Chrome; gleiche Befehle                                                                      |

### 7.2 Zeit und Zeitzone

„Jetzt“ ist immer `DEMO_NOW` = 25.01.2027, 19:30 Uhr (MEZ), das aktuelle Semester `DEMO_CURRENT_TERM` = WS 2026/27. Formatierung und Fristen rechnen in `DEMO_TIME_ZONE` = Europe/Berlin, Playwright setzt dieselbe Zeitzone. Damit gibt es keine Tests, die an einem anderen Tag oder auf einem Rechner in einer anderen Zeitzone anders ausgehen (QZ-5). Der Architekturtest sichert die Regel ab.

### 7.3 Testdaten

- **Beispieldaten** in `src/data`: Persona Niklas Brandt (UIB, 3. Semester), 30 Module aus dem Modulhandbuch, 16 Regeln DR-1 bis DR-16, 12 Antworten des Assistenten, Mails, Termine. Noten, Termine und Kontaktdaten sind erfunden; es gibt keine echten personenbezogenen Daten.
- **Fixture** `academicFixture()` liefert den Studienstand als frisches Objekt; Tests verändern eine Kopie und lassen die Beispieldaten unberührt.
- **Synthetische Daten** dort, wo echte Daten den Testfall verwischen würden: eigener Antwortkatalog X-1/X-2 im Assistenten-Test, zusätzliche Fehlversuche in BWL 2 für den Grenzfall des letzten Versuchs.
- **Persistenz:** Tests leeren `localStorage` vor jedem Lauf; Migrationstests legen alte Stände gezielt an. Ändern sich die Beispieldaten, steigt `DATA_VERSION` (derzeit 6), und alte Stände werden verworfen.

---

## 8 Risiken

### 8.1 Produktrisiken und Testtiefe

Risiko = Wahrscheinlichkeit × Schaden. Die Testtiefe folgt dem Risiko.

| Nr.  | Risiko                                                             | Wahrscheinlichkeit | Schaden | Testtiefe und Maßnahme                                                                             |
| ---- | ------------------------------------------------------------------ | ------------------ | ------- | -------------------------------------------------------------------------------------------------- |
| R-1  | Folge einer Abmeldung falsch berechnet (Meilenstein, Versuch)      | mittel             | hoch    | höchste: Äquivalenzklassen, Grenzwerte, Spezifikationstests, Mutationstest, Domain-Schwellen 97/90 |
| R-2  | Ampel zeigt „Im Plan“, obwohl der Rückstand kritisch ist           | mittel             | hoch    | Grenzwerte 6/7 und 23/24; Parametertest gegen den angezeigten Regeltext                            |
| R-3  | angezeigter Regeltext und Rechnung laufen auseinander (Befund A-1) | hoch               | mittel  | Parametertests für DR-3, DR-7, DR-8, DR-10                                                         |
| R-4  | Abmeldung nach Fristende wird als möglich angezeigt                | niedrig            | hoch    | Grenzwerte der Frist auf die Minute; Systemtest des Kernflows                                      |
| R-5  | Ausfall eines Kanals legt die ganze Übersicht lahm                 | niedrig            | mittel  | Integrationstest je Kanal mit `shouldFail`                                                         |
| R-6  | Schichtenregeln erodieren unbemerkt                                | mittel             | mittel  | Architekturtest in jedem Lauf                                                                      |
| R-7  | Tests hängen von Datum oder Zeitzone ab                            | niedrig            | mittel  | `DEMO_NOW`, feste Zeitzone, Architekturtest                                                        |
| R-8  | Folgen werden nicht verstanden, obwohl sie richtig sind            | mittel             | hoch    | nur durch Validierung prüfbar: Usability-Test (Abschnitt 12), offen                                |
| R-9  | Kontrast unter AA nach einer Farbänderung                          | niedrig            | mittel  | `tokens.test.ts`                                                                                   |
| R-10 | Schwachstelle in einer Abhängigkeit                                | mittel             | mittel  | `npm audit --audit-level=high` in CI, Dependabot                                                   |

### 8.2 Projektrisiken

| Risiko                                               | Maßnahme                                                                                                         |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Tests und Code aus derselben KI-Quelle teilen Fehler | Orakel aus StuPO und Konzept (5.2); Mutationstest (11); Review-Fragen zu KI-Code in der Definition of Done (D12) |
| Hohe Überdeckung täuscht Qualität vor                | Überdeckung ist Mindestmaß, nicht Ziel; Mutationstest zeigt, dass überdeckte Zeilen nicht geprüft sein müssen    |
| Instabile Systemtests werden ignoriert               | `retries: 0`; ein roter Test blockiert den Merge                                                                 |
| Einzelarbeit: kein zweiter Mensch prüft              | Pull Request mit Checkliste, CI als unabhängige Instanz, Gegencheck durch ein zweites Werkzeug                   |

---

## 9 Endekriterien

### 9.1 Kriterien

Ein Pull Request ist aus Sicht des Tests fertig, wenn alle Kriterien erfüllt sind. CI prüft alle automatisch, außer dem letzten.

| Nr. | Kriterium                                                                                                          | geprüft durch                                     |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| E-1 | `npm run check` grün: keine Typ- oder Lint-Fehler, alle Komponenten- und Integrationstests grün, Build erfolgreich | CI-Job `check`                                    |
| E-2 | Überdeckung gesamt ≥ 90 % Anweisungen, ≥ 80 % Zweige, ≥ 85 % Funktionen, ≥ 90 % Zeilen                             | `npm run coverage`, Schwellen in `vite.config.ts` |
| E-3 | Überdeckung `src/domain` ≥ 97 % Anweisungen, ≥ 90 % Zweige, 100 % Funktionen, ≥ 97 % Zeilen                        | dieselbe Konfiguration, Schwelle je Ordner        |
| E-4 | Architekturtest grün, keine neuen bekannten Verstöße                                                               | `architecture.test.ts`                            |
| E-5 | alle Systemtests grün ohne Wiederholung                                                                            | CI-Job `e2e`                                      |
| E-6 | keine Schwachstelle der Stufe high oder critical                                                                   | `npm audit --audit-level=high`                    |
| E-7 | neue Regel oder geänderte Rechnung hat Tests aus Äquivalenzklassen und Grenzwerten mit Orakel aus der Quelle       | Review nach Definition of Done                    |

Für ein Release kommt hinzu: Usability-Test mit dem Kriterium aus QZ-2 bestanden (Abschnitt 12).

Die Schwellen liegen knapp unter dem gemessenen Stand. Sie sollen verhindern, dass ungetesteter Code hinzukommt, und nicht zu Tests zwingen, die nur Zeilen abdecken. Die Domain-Schwelle wurde geprüft: Mit 95 % Zweigen statt 90 % schlägt `npm run coverage` fehl („Coverage for branches (92.47%) does not meet "src/domain/**/*.ts" threshold (95%)“).

### 9.2 Gemessener Stand

Gemessen am 12.12.2026 mit `npm run coverage` (V8).

| Bereich                         | Anweisungen |      Zweige |  Funktionen |      Zeilen |
| ------------------------------- | ----------: | ----------: | ----------: | ----------: |
| gesamt vor diesem Schritt       |     90,88 % |     83,34 % |           – |           – |
| **gesamt**                      | **90,92 %** | **83,38 %** | **90,47 %** | **91,90 %** |
| `src/domain` vor diesem Schritt |      98,7 % |      92,1 % |           – |           – |
| **`src/domain`**                |  **99,0 %** |  **92,5 %** |   **100 %** |  **99,3 %** |
| davon `projection.ts`           |           – |     88,63 % |           – |           – |
| davon `progress.ts`             |           – |     94,11 % |           – |           – |

Umfang: 54 Testdateien mit 404 Komponenten- und Integrationstests (dazu ein offener `it.todo`), 9 Dateien mit 38 Systemtests.

Die Überdeckung ist mit den neuen Tests kaum gestiegen (Domain-Zweige +0,4 Punkte). Das ist das erwartete Ergebnis: Die neuen Tests decken kaum neue Zeilen ab, sie prüfen bereits überdeckte Zeilen schärfer. Wie viel das ausmacht, zeigt erst der Mutationstest (Abschnitt 11).

`projection.ts` liegt bei den Zweigen unter der Domain-Schwelle, der Ordner insgesamt darüber. Die nicht überdeckten Zweige betreffen Sonderfälle der Meilensteinberechnung; sie sind Kandidat für die Zerlegung von `calculate` ([arc42 11.2](architektur/arc42.md#112-technische-schulden)).

---

## 10 Ablauf je Pull Request

![CI-Pipeline](diagramme/test/ci-pipeline.svg)

Quelle: [`ci-pipeline.puml`](diagramme/test/ci-pipeline.puml)

1. Branch nach den Git-Regeln in CLAUDE.md, Änderung mit Tests.
2. Lokal `npm run check`, bei Änderungen an der Fachlogik `npm run coverage`, bei Änderungen an Abläufen `npm run e2e`.
3. Pull Request mit der Checkliste der [Definition of Done](definition-of-done.md).
4. GitHub Actions führt die Jobs `check` (mit Überdeckung und `npm audit`) und `e2e` parallel aus; Vercel baut eine Vorschau.
5. Merge per Squash erst, wenn alles grün ist und das Review nach der Definition of Done abgeschlossen ist.

---

## 11 Wirksamkeit der Tests: Mutationstest

Überdeckung misst, welche Zeilen ausgeführt werden, nicht, ob ein Test einen Fehler darin bemerkt. Ein Mutationstest baut gezielt kleine Fehler ein (Mutanten) und prüft, ob ein Test rot wird. Überlebt ein Mutant, fehlt ein Test.

Durchgeführt manuell am 12.12.2026 an der Ampel `trafficLight` in `src/domain/rules.ts`, der Funktion mit dem höchsten Risiko (R-2). Ausgangscode:

```ts
if (milestoneShift > 0 || openFoundation > 3 || target - earned >= 24)
  return "critical";
return target - earned <= 6 ? "onTrack" : "tight";
```

| Mutant | Änderung                                                  | Fehler, den er nachbildet                     | mit den 77 bisherigen Domain-Tests | mit den neuen Tests                                      |
| ------ | --------------------------------------------------------- | --------------------------------------------- | ---------------------------------- | -------------------------------------------------------- |
| A      | `milestoneShift > 0` → `milestoneShift !== 0`             | ein negativer Wert gilt als Verschiebung      | **überlebt**                       | getötet: 1 Test rot („shift -1 → onTrack“)               |
| B      | `target - earned <= 6` → `Math.abs(target - earned) <= 6` | wer weit vor dem Plan liegt, gilt als „Knapp“ | **überlebt**                       | getötet: 2 Tests rot (Rückstand −30 und 120 von 90 ECTS) |

Beide Mutanten liegen in Zeilen, die zu 100 % überdeckt waren. Die Ursache: Die bisherigen Tests prüften nur die Klassen „Rückstand“ und nie die Klasse „vor dem Plan“ (g1) oder den Wert neben der Grenze der Verschiebung. Genau diese Lücke schließen Äquivalenzklassen, die aus der Spezifikation statt aus dem Code abgeleitet sind.

Nach dem Versuch wurde `rules.ts` wiederhergestellt; `git status` zeigte die Datei unverändert. Ein automatischer Mutationstest (Stryker) wäre der nächste Schritt; er ist wegen Laufzeit und zusätzlicher Abhängigkeit nicht Teil von CI (offene Entscheidung T-4).

---

## 12 Validierung: Usability-Test

Alle Stufen bis hierhin verifizieren: Sie prüfen, ob das System die Spezifikation erfüllt. Ob die Spezifikation das Problem der Studierenden löst, prüft nur die Validierung mit Menschen aus der Zielgruppe. Für StudiCompass ist das QZ-2, das wichtigste nicht automatisierbare Ziel.

| Punkt            | Planung                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Teilnehmende     | fünf Studierende der TH Mannheim, die den Prototyp nicht kennen; möglichst nicht aus dem eigenen Kurs                                                                                                       |
| Ablauf           | je 20 Minuten, Produktions-URL im eigenen Browser, lautes Denken, keine Hilfe während der Aufgaben                                                                                                          |
| Aufgaben         | 1. „Wie viele ECTS fehlen dir zum Soll?“ 2. „Was passiert, wenn du dich von Programmierung 2 abmeldest?“ 3. „Mach die Abmeldung rückgängig.“ 4. „Bis wann kannst du dich abmelden, und woher weißt du das?“ |
| Erfolgskriterium | Aufgabe 2: 4 von 5 nennen ohne Hilfe den verschobenen Meilenstein (QZ-2); Aufgabe 4: 4 von 5 finden die Quelle                                                                                              |
| Auswertung       | Erfolg je Aufgabe, Zeit, Zitate; Befunde als Issues; Wiederholung nach Änderungen                                                                                                                           |
| Stand            | **nicht durchgeführt.** In Teil 1 testeten nur die vier Teammitglieder ([PROZESS.md](PROZESS.md), Teamtest 28.10.); der Nachweis mit Externen fehlt (Befund T-2)                                            |

---

## 13 Befunde und offene Entscheidungen

Befunde, die beim Erstellen dieses Konzepts entstanden sind. Code wurde dafür nicht geändert; die Entscheidung liegt bei Lucas.

| Nr. | Befund                                                                                                                                                                                                                                                                                  | Vorschlag                                                                                                          | Status                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| T-1 | `src/lib/ics.ts` importiert `@/components/common/labels`: eine Hilfsfunktion hängt von der Oberfläche ab. Gefunden vom Architekturtest beim ersten Lauf.                                                                                                                                | die Beschriftungen nach `src/lib` oder `src/domain` verschieben, danach den Eintrag aus `KNOWN_VIOLATIONS` löschen | offen, als bekannte Ausnahme im Test |
| T-2 | Verständlichkeit (QZ-2) ist nicht mit Externen validiert.                                                                                                                                                                                                                               | Usability-Test nach Abschnitt 12                                                                                   | offen                                |
| T-3 | Verhalten von `trafficLight` bei ungültiger Eingabe (NaN, negative ECTS, negative Zahl offener Prüfungen) ist nicht spezifiziert. Heute ergibt NaN „Knapp“ (alle Vergleiche sind falsch), negative ECTS wirken wie ein großer Rückstand, eine negative Zahl offener Prüfungen wie null. | entscheiden: als unmöglich dokumentieren (Eingaben kommen nur aus geprüften Daten) oder mit `RangeError` abweisen  | offen, im Test als `it.todo`         |
| T-4 | Mutationstests laufen nur manuell.                                                                                                                                                                                                                                                      | Stryker für `src/domain` in einem eigenen, nicht blockierenden Workflow                                            | offen                                |
| T-5 | `compareDecision` meldet bei fehlendem Modul „Die Prüfung ist in diesem Semester nicht angemeldet.“, obwohl sie angemeldet ist ([Qualitäts-Übung 1.3](uebungen/qualitaet.md#13-comparedecision-folgen-einer-entscheidung)).                                                             | eigene Meldung oder als unmöglich dokumentieren (die Beispieldaten sind konsistent, `data.test.ts`)                | offen                                |
| T-6 | Der Rückgabewert von `withdrawExam` (`false` bei ungültiger Prüfung oder abgelaufener Frist) ist am Interface nicht beschrieben, anders als bei `saveCourseLink`.                                                                                                                       | Kommentar am Interface                                                                                             | offen                                |
| A-1 | Regelparameter stehen doppelt: als Zahl im Code und als Parameter im angezeigten Regeltext. Aus der [Architektur-Übung](uebungen/architektur.md).                                                                                                                                       | jetzt verbunden durch Parametertests für DR-3, DR-7 und DR-8; langfristig eine gemeinsame Quelle                   | teilweise behoben (Tests)            |

---

## 14 Qualitätsziele und ihre Tests

| Ziel                                  | Szenario (kurz)                              | Tests                                                                                                   |
| ------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| QZ-1 Nachvollziehbarkeit, Richtigkeit | jede Aussage mit Quelle, Rechnung nach StuPO | `data.test.ts` (Quellen), Domain-Tests, `*.boundaries.test.ts`, `*.spec.ts`, Parametertests             |
| QZ-2 Verständlichkeit                 | Folge ohne Hilfe erkannt                     | Usability-Test (offen); unterstützend `DecisionPage.test.tsx`, `hero-flow.e2e.ts`                       |
| QZ-3 Barrierefreiheit                 | Kernflow per Tastatur, AA                    | `tokens.test.ts`, `a11y.test.tsx`, Abfragen über Rollen, Tastaturtest in `hero-flow.e2e.ts`             |
| QZ-4 Änderbarkeit                     | neuer Kanal ohne Änderung der Oberfläche     | `architecture.test.ts` (Oberfläche kennt nur `services/types`), Store-Tests mit ausgetauschten Services |
| QZ-5 Reproduzierbarkeit               | gleiche Ergebnisse an jedem Tag              | `architecture.test.ts` (Zeitregel), `zoned-time.test.ts`, Playwright mit fester Zeitzone                |
| QS-4 Fehlertoleranz                   | ein Kanal fällt aus                          | `demo-store.test.ts`, `DashboardPage.test.tsx`                                                          |
| QS-5 Vertraulichkeit                  | keine fremde Herkunft                        | `hero-flow.e2e.ts`, `npm audit`                                                                         |

---

## 15 Pflege des Konzepts

- Das Konzept ändert sich im selben Pull Request wie die Tests, die es beschreibt.
- Neue Regel in `src/data/rules.ts`: Äquivalenzklassen in der [Qualitäts-Übung](uebungen/qualitaet.md) ergänzen, Test mit Klassennamen schreiben, bei Parametern einen Parametertest.
- Neue Schicht oder neue Abhängigkeitsregel: Regel im Architekturtest ergänzen und in Abschnitt 3.1 eintragen.
- Schwellen der Überdeckung nur anheben, nie senken, ohne den Grund hier zu dokumentieren.
- Zahlen in Abschnitt 9.2 bei jeder größeren Änderung neu messen.
