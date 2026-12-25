# Testkonzept StudiCompass

Studienleistung Software Engineering 2, Teil 3: was auf welcher Stufe womit geprüft wird. Die Gliederung folgt der Vorlesung Qualität II (Gegenstand, Vorgehen, Risiken, Endekriterien, Umgebung und Testdaten). Abschnitt 2 ist die Übersicht als Tabelle; alles danach begründet und vertieft sie.

Stand: 12.12.2026, nach den Entscheidungen zu den Befunden (Branch `fix/sl-befunde`), Ausgangspunkt `v1.0.0`. Alle Zahlen sind gemessen, nicht geschätzt (Abschnitte 9.2 und 11).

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
- **Sicherheit:** keine Anfragen an fremde Server (QS-5); untergeschobene Einträge bleiben wirkungslos (QS-8); keine Schwachstellen hoher Schwere in Abhängigkeiten. Schutzbedarf und Maßnahmen: [Sicherheitskonzept](sicherheit/sicherheitskonzept.md).

### 1.3 Was nicht getestet wird

Bewusst ausgeschlossen, mit Begründung. Das gehört zum Gegenstand: Wer das Konzept liest, soll die Lücken kennen.

| Nicht getestet                                                      | Begründung                                                                                                                                                   | Risiko und Ausgleich                                                                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Echte Anbindung an POS, Moodle, Mail und Website                    | gibt es im Prototyp nicht; alle Kanäle sind Mocks ([ADR 0001](adr/0001-service-interface-je-kanal.md))                                                       | beim Bau eines Adapters Vertragstests gegen die Schnittstelle in `services/types.ts` ergänzen   |
| Rechtliche Richtigkeit der StuPO-Auslegung                          | Testorakel ist die nichtamtliche Lesefassung; die Prüfung der Auslegung ist Sache des Prüfungsamts                                                           | Quellenpflicht mit Paragraph in der Oberfläche; Hinweis im Onboarding                           |
| Generierte shadcn-Komponenten (`src/components/ui`)                 | Fremdcode aus dem shadcn-Generator, nur Darstellung; getestet wird ihre Verwendung                                                                           | Barrierefreiheit der Bausteine prüft `a11y.test.tsx`; von der Überdeckung ausgenommen           |
| Entwickler-Route `/_ui` (`src/features/dev-ui`)                     | nur im Dev-Build vorhanden, nicht ausgeliefert                                                                                                               | Rauchtests vorhanden, aber von der Überdeckung ausgenommen                                      |
| Browser außer Chrome (Firefox, Safari)                              | nur ein Browser in CI, um Laufzeit und Pflege gering zu halten; Standard-Web-APIs ohne Sonderfälle                                                           | manuelle Sichtprüfung vor einem Release                                                         |
| Lastverhalten und Performance unter Last                            | statische Website auf einem CDN, kein Server; Last entsteht nur im Browser des Nutzers                                                                       | Bundle-Größe als technische Schuld ([arc42 11.2](architektur/arc42.md#112-technische-schulden)) |
| Import der exportierten `.ics`-Datei in Kalender-Apps               | erfordert fremde Apps; der Export ist unit-getestet (`ics.test.ts`) und wird mit `ical.js`, dem Parser von Thunderbird, zurückgelesen (`ics-import.test.ts`) | einmalige manuelle Prüfung, als Schuld geführt                                                  |
| Folien unter `public/praesentation`                                 | nicht Teil der App, nur statisch ausgeliefert                                                                                                                | ein E2E-Test prüft, dass sie erreichbar sind (`praesentation.e2e.ts`)                           |
| Mutationstest außerhalb von `src/domain` (Store, Oberfläche, `lib`) | Stryker mit jsdom brauchte für die Fachlogik allein über 25 Minuten; Store und Oberfläche verbinden vor allem, sie rechnen kaum                              | Integrationstests mit Rollen und Namen; die Rechenlogik liegt nach ADR 0005 in `src/domain`     |

---

## 2 Übersicht: Stufe, Gegenstand, Vorgehen, Ende

| Stufe                    | Gegenstand                                                                  | Vorgehen                                                                                                                                                                                                        | Ende                                                                                                                                                          |
| ------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Statische Prüfung**    | gesamter Quellcode, Abhängigkeiten, Design-Tokens                           | `tsc` strict, ESLint mit Typinformation; Architekturtest prüft Schichtenregeln, „jetzt nur aus `DEMO_NOW`“, nur Typen aus den Services in der Oberfläche und Importzyklen; Kontrasttest der Tokens; `npm audit` | keine Fehler, keine Warnungen; keine Regelverletzung (Liste bekannter Verstöße leer); keine Schwachstelle der Stufe high/critical                             |
| **Komponententest**      | Fachlogik `src/domain`, Hilfsfunktionen `src/lib`, Beispieldaten `src/data` | Vitest; Testfälle aus der StuPO über Äquivalenzklassen und Grenzwerte; unabhängige Spezifikationstests (`*.spec.ts`); Regelparameter aus einer Quelle (ADR 0007); Mutationstest mit Stryker für `src/domain`    | alle grün; Überdeckung `src/domain` ≥ 99 % Anweisungen, ≥ 96 % Zweige, 100 % Funktionen; jede Regel DR-1…DR-16 mit Test; Mutation Score ≥ 94 % (Abschnitt 11) |
| **Integrationstest**     | Store mit Mock-Services, Selektoren, Seiten mit Store                       | Vitest und Testing Library in jsdom; Mocks ohne Latenz oder mit gezieltem Fehler je Kanal; injizierter POS-Stub für Grenzwerte der Abmeldefrist; Abfragen über Rollen und Namen wie ein Screenreader            | alle grün; Überdeckung gesamt ≥ 90 % Anweisungen, ≥ 82 % Zweige; jeder Kanal mit Lade-, Leer- und Fehlerzustand geprüft                                       |
| **Systemtest**           | Produktions-Build im echten Browser                                         | Playwright in Google Chrome, Zeitzone Europe/Berlin; Kernflow Folgen-Check mit Rückgängig, Tastaturbedienung, Breiten 320–1920 px, keine Anfrage an fremde Herkunft                                             | alle 45 Tests grün ohne Wiederholung (`retries: 0`)                                                                                                           |
| **Abnahme, Validierung** | Verständlichkeit der Folgen für Studierende                                 | Usability-Test mit fünf Studierenden, die den Prototyp nicht kennen, mit Aufgaben und lautem Denken (Abschnitt 12, [Leitfaden](usability-test.md))                                                              | 4 von 5 benennen die Folge einer Abmeldung ohne Hilfe richtig (QZ-2); Leitfaden liegt vor, **nicht durchgeführt**                                             |

![Teststufen](diagramme/test/teststufen.svg)

Quelle: [`teststufen.puml`](diagramme/test/teststufen.puml)

---

## 3 Teststufen

### 3.1 Statische Prüfung

Läuft ohne den Code auszuführen und fängt ganze Fehlerklassen ab, bevor ein Test geschrieben ist.

| Prüfung         | Werkzeug und Ort                                                               | Was sie findet                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typprüfung      | `npm run typecheck` (`tsc -b`, `strict`)                                       | falsche Typen, fehlende Fälle, `undefined`-Zugriffe; die Fachtypen in `src/domain/types.ts` sind der Vertrag zwischen den Schichten                                                                 |
| Lint            | `npm run lint` (ESLint mit `typescript-eslint` type-aware, React-Hooks-Regeln) | nicht behandelte Promises, unsichere `any`, Fehler in Hook-Abhängigkeiten                                                                                                                           |
| Architekturtest | `src/architecture.test.ts`                                                     | Import gegen die Schichtrichtung, Dummy-Daten oder Mocks in der Oberfläche, Werte aus den Services in der Oberfläche, Importzyklen, `new Date()` ohne Argument und `Date.now()` außerhalb der Tests |
| Tokens          | `src/styles/tokens.test.ts`                                                    | Farbpaare unter AA (4,5:1 Text, 3:1 Grafik), auch auf der dunklen Kopfzeile `.surface-hero`; Hex-Farben außerhalb von `globals.css`; eigene Fokusringe in Komponenten                               |
| Abhängigkeiten  | `npm audit --audit-level=high`, `npm audit signatures` in CI, auch wöchentlich | bekannte Schwachstellen hoher oder kritischer Schwere ([Definition of Done D10](definition-of-done.md)); Pakete, deren Signatur nicht zur Registry passt                                            |
| SAST            | CodeQL (`codeql.yml`) mit `security-extended` für TypeScript und Workflows     | unsichere Muster und Datenflüsse im eigenen Code, etwa Text, der zu Markup wird, oder zu weite Rechte in Workflows                                                                                  |
| Geheimnisse     | gitleaks (`security.yml`) über die ganze Git-Historie                          | eingecheckte Schlüssel, auch in alten Commits                                                                                                                                                       |

Der **Architekturtest** ist neu in diesem Schritt. Er liest alle Quelldateien als Text (`import.meta.glob` mit `?raw`) und prüft die Importe mit regulären Ausdrücken, ohne zusätzliche Abhängigkeit wie dependency-cruiser. Geprüfte Regeln:

| Regel                                                                                                                                                                                              | Herkunft                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `src/domain` importiert nur aus `src/domain` (kein React, Store, Service, Daten, keine UI)                                                                                                         | [ADR 0005](adr/0005-reine-fachlogik-in-domain.md), CLAUDE.md                               |
| Die Oberfläche importiert nie aus `src/data` oder `src/services/mock`                                                                                                                              | ADR 0001, ADR 0005                                                                         |
| Die Oberfläche nutzt aus `src/services` nur `services/types`, und daraus nur Typen                                                                                                                 | ADR 0001; Befund A-5, behoben am 12.12.2026 (`CHANNELS` liegt in `src/domain/channels.ts`) |
| Store, Services, Daten, Fachlogik und `lib` importieren nie die Oberfläche                                                                                                                         | ADR 0005                                                                                   |
| Der Store holt Daten nur über Services, nie direkt aus `src/data`                                                                                                                                  | ADR 0001                                                                                   |
| Services und Daten hängen nie vom Store ab                                                                                                                                                         | ADR 0005                                                                                   |
| „Jetzt“ nur aus `DEMO_NOW`: kein `new Date()` ohne Argument, kein `Date.now()`                                                                                                                     | [ADR 0003](adr/0003-jetzt-nur-ueber-demo-now.md)                                           |
| Kein Modul in `src` ist Teil eines Importzyklus, Typ-Importe eingeschlossen                                                                                                                        | Architektur II (keine Zyklen); Befund A-4, behoben am 12.12.2026 (`src/store/state.ts`)    |
| Kein Text wird zu Markup oder Code: kein `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `eval`, `new Function`; einzige Ausnahme `components/ui/chart.tsx` (Farbvariablen aus dem Code) | Security II (Injection, XSS), seit 18.12.2026                                              |
| Kein Netzwerkaufruf: kein `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`                                                                                                      | [ADR 0004](adr/0004-kein-eigenes-backend.md), QS-5, seit 18.12.2026                        |

Bekannte Verstöße stehen in einer Liste im Test (`KNOWN_VIOLATIONS`). Ein eigener Test schlägt fehl, wenn ein Eintrag nicht mehr vorkommt; die Liste kann also nur schrumpfen. Ein Selbsttest prüft, dass die Hilfsfunktionen die verbotenen Muster erkennen; sonst würde ein kaputter Parser alle Regeln stillschweigend bestehen lassen. Der Test fand beim ersten Lauf einen echten Verstoß: Befund T-1 (Abschnitt 13). Seit dem 12.12.2026 ist T-1 behoben und die Liste leer.

Die zwei Regeln vom 12.12.2026 brauchen mehr als reguläre Ausdrücke auf einer Zeile. Für „nur Typen“ unterscheidet der Test Wert- und Typ-Importe (`import type`, `export type`). Für Zyklen löst er jeden Import zu einer Datei auf (Alias `@/`, relative Pfade, `index.ts`) und sucht im entstehenden Graphen per Tiefensuche nach Kreisen; Typ-Importe zählen mit, weil auch sie Module koppeln (Befund A-4 war ein Zyklus nur über einen Typ). Der Selbsttest prüft beide Hilfsfunktionen an kleinen Beispielen.

### 3.2 Komponententest

Testet Funktionen isoliert, ohne Oberfläche und ohne Store. Die Fachlogik ist rein (keine Seiteneffekte, Zeit als Wert), deshalb braucht diese Stufe keine Doubles außer festen Testdaten.

| Gegenstand         | Dateien                                                                                                                              | Vorgehen                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fortschritt, Ampel | `progress.test.ts`, `progress.spec.ts`, `rules.spec.ts`, `rules.boundaries.test.ts`                                                  | Äquivalenzklassen und Grenzwerte des ECTS-Rückstands (DR-3), offene Grundlagenprüfungen (DR-7), verschobener Meilenstein                                                                                                                                                                                                                  |
| Projektion         | `projection.test.ts`, `projection.spec.ts`, `projection.boundaries.test.ts`, `projection.consequences.test.ts`, `milestones.test.ts` | Meilensteine (Projekt, Praxissemester, Abschluss) mit und ohne Abmeldung; Szenarien aus der Präsentation; gültige und ungültige Verschiebungen; jede Folge mit Schwere, Regel und Text; Grenze DR-7 bei 2, 3 und 4 offenen Prüfungen; gesperrte Prognose; Studienpläne ohne Projekt oder mit Projekt im Winter (Klassen in Abschnitt 5.3) |
| Entscheidung       | `decision.test.ts`, `decision.boundaries.test.ts`                                                                                    | gültige und ungültige Klassen der Eingabeprüfung von `compareDecision`, Grenzfall letzter Versuch (DR-8), nächster Versuch nach DR-4 und DR-15, wann die Übersicht eine Entscheidung hervorhebt                                                                                                                                           |
| Abmeldefrist       | `withdrawal.boundaries.test.ts`                                                                                                      | Frist genau „jetzt“, eine Minute davor und danach, fehlend und ungültig; der Folgen-Check bietet „abmelden“ nur bei offener Frist an (DR-5, DR-15)                                                                                                                                                                                        |
| Semester, Termine  | `terms.test.ts`, `load.test.ts`, `coursework.test.ts`                                                                                | Semesterfolge, Angebotsturnus (DR-4), Arbeitslast, Studienleistungen                                                                                                                                                                                                                                                                      |
| Assistent          | `assistant-matching.test.ts`, `assistant-matching.boundaries.test.ts`                                                                | Schwelle von zwei Schlüsselwörtern, Gleichstand, ganze Wörter, leere Eingaben ([ADR 0002](adr/0002-assistent-als-antwortkatalog.md))                                                                                                                                                                                                      |
| Kanäle             | `channels.test.ts`                                                                                                                   | eine Liste der Kanäle, Beschriftungen, Erkennung von Kanalschlüsseln                                                                                                                                                                                                                                                                      |
| Hilfsfunktionen    | `src/lib/*.test.ts` (12 Dateien)                                                                                                     | Formatierung, Zeitzone, Kalenderexport samt Rücklesen mit einem fremden Parser, Prüfung von URLs und Profileingaben                                                                                                                                                                                                                       |
| Beispieldaten      | `src/data/data.test.ts`                                                                                                              | Summen (210 ECTS, 30 je Semester, 45 bestanden); Verweise zwischen Modulen, Prüfungen, Anlaufstellen, Regeln und Folgefragen; belegte Regeln nennen die StuPO, eigene Rechenregeln sind als Beispiel gekennzeichnet; Prüfungen wie in POS (Anmeldungen nur im aktuellen Semester, keine nach drei Versuchen, ein Bestehen je Modul)       |

Die Dateien mit dem Zusatz **`.boundaries`** sind neu und enthalten die Testfälle, die systematisch aus der Spezifikation abgeleitet sind (Abschnitt 5.1). `projection.consequences.test.ts` entstand nach dem ersten Mutationstest: Es prüft, was der Folgen-Check zu jeder Option sagt (Abschnitt 11). Die Klassennamen (g1, u1 …) in den Testnamen verweisen auf die Tabellen in der [Qualitäts-Übung](uebungen/qualitaet.md), bei `projectPlan` auf Abschnitt 5.3.

### 3.3 Integrationstest

Prüft das Zusammenspiel: Store mit Services, Selektoren mit Fachlogik, Seiten mit Store. Die Kanäle sind Mocks (Abschnitt 4).

| Gegenstand                         | Dateien                                                                                      | Was geprüft wird                                                                                                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Store                              | `demo-store.test.ts`, `service-keys.test.ts`                                                 | Laden aller Kanäle, Ausfall und Wiederholung für jeden der vier Kanäle, Simulation mit Snapshot und Rückgängig, Migration persistierter Stände, Validierung eigener Einträge |
| Abmeldung an den Grenzen der Frist | `withdraw.boundaries.test.ts`                                                                | Frist genau „jetzt“, eine Minute davor und danach, fehlende und ungültige Frist; unbekannte, nicht angemeldete und doppelt abgemeldete Prüfung                               |
| Selektoren                         | `selectors.test.ts`, `assistant-selectors.test.ts`, `preferences.test.ts`, `profile.test.ts` | dieselbe Berechnung für Übersicht, Folgen-Check und Studienverlauf; Antworten des Assistenten mit Werten aus dem Studienstand                                                |
| Seiten                             | `src/features/**/*Page.test.tsx` und weitere (17 Dateien)                                    | Inhalte, Lade-, Leer- und Fehlerzustand je Kanal (`ResourceBoundary`), Bedienung über Rollen und Namen, Rückgängig nach einer Entscheidung                                   |
| Shell, Routing, Bausteine          | `App.test.tsx`, `router.test.tsx`, `AppShell.test.tsx`, `common.test.tsx`, `a11y.test.tsx`   | Navigation, Sprungziele, Seitentitel, gemeinsame Komponenten; zugängliche Namen und Pfeiltasten der UI-Bausteine (Dialog, Popover, Tabs, Slider, Meldungen)                  |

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
| `security.e2e.ts`      |      7 | Sicherheits-Header und Content-Security-Policy, Angriffsversuche auf gespeicherte Einträge, Meldeweg, Referentenansicht der Folien (Abschnitt 5.4)                                        |
| **gesamt**             | **45** |                                                                                                                                                                                           |

Der Systemtest läuft in CI als eigener Job, lokal mit `npm run e2e`. Er ist nicht Teil von `npm run check`, weil er einen Browser braucht und rund zwei Minuten dauert.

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

Dass diese Doubles ohne Tricks möglich sind, ist eine Folge der Architektur: Der Store bekommt Services und Speicher als Parameter (`createDemoStore(services, storage)`), die Fachlogik bekommt die Zeit als Wert. Es gibt kein Module-Mocking (`vi.mock`) für eigene Module. „Jetzt“ wird bewusst nicht übergeben: Store und Selektoren rechnen beide mit `DEMO_NOW`, eine zweite Zeitquelle könnte auseinanderlaufen ([Architektur-Übung 2.7](uebungen/architektur.md#27-umsetzung-am-12122026)). Tests der Frist ersetzen deshalb die Daten, nicht die Zeit. [ADR 0001](adr/0001-service-interface-je-kanal.md) und [ADR 0003](adr/0003-jetzt-nur-ueber-demo-now.md) nennen Testbarkeit als Kraft; dieser Abschnitt ist der Beleg.

![Testdoubles](diagramme/test/testdoubles.svg)

Quelle: [`testdoubles.puml`](diagramme/test/testdoubles.puml)

---

## 5 Testentwurf und Testorakel

### 5.1 Verfahren

| Verfahren             | Einsatz                                                                                                                                                                                      | Beispiel                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Äquivalenzklassen     | jede Funktion, die Eingaben prüft oder in Kategorien einteilt; gültige und ungültige Klassen getrennt                                                                                        | Ampel g1–g6 und u1–u4, `compareDecision` g1–g3 und u1–u5, `projectPlan` g1–g2 und u1–u6 |
| Grenzwertanalyse      | an jeder Klassengrenze der Wert auf und neben der Grenze                                                                                                                                     | Rückstand 6/7 und 23/24 ECTS; Frist genau `DEMO_NOW` und eine Minute davor              |
| Spezifikationsbasiert | Testfälle aus Regeltext und Konzept, nicht aus dem Code                                                                                                                                      | `*.spec.ts`, Szenarien der Präsentation in `projection.spec.ts`                         |
| Parametertests        | prüfen, dass die angezeigten Regelparameter (`src/data/rules.ts`) die sind, mit denen gerechnet wird; seit ADR 0007 aus derselben Konstanten, die Tests prüfen zusätzlich Zahlwörter im Text | DR-3, DR-7, DR-8 in `rules.boundaries.test.ts`; DR-10 schon vorher                      |
| Zustandsbasiert       | Abfolge von Aktionen im Store                                                                                                                                                                | laden → abmelden → zweite Abmeldung abgelehnt → rückgängig                              |
| Erfahrungsbasiert     | Fehlerklassen aus Reviews und Nutzertest werden zu Regressionstests                                                                                                                          | `review-fixes.e2e.ts`, `feedback.e2e.ts`                                                |
| Eigenschaftsbasiert   | eine Eigenschaft gilt für alle Eingaben eines Bereichs; der gültige Bereich der Ampel ist so klein, dass jeder ganzzahlige Wert geprüft wird statt zufälliger Stichproben                    | mehr Rückstand ergibt nie einen besseren Status (`rules.boundaries.test.ts`)            |
| Strukturregeln        | Architektur als ausführbarer Test                                                                                                                                                            | `architecture.test.ts`                                                                  |
| Mutationstest         | Wirksamkeit der Tests prüfen: kleine Änderung am Code muss einen Test rot machen; erst zwei Mutanten von Hand, dann Stryker über die ganze Fachlogik                                         | Abschnitt 11                                                                            |

Die vollständigen Klassentabellen mit Repräsentanten stehen in der [Qualitäts-Übung, Abschnitt 1](uebungen/qualitaet.md#1-qualität-i-testfälle-aus-der-spezifikation), die von `projectPlan` in Abschnitt 5.3.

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

Wo ein erwarteter Wert zuerst aus einem Probelauf des Codes kam (etwa die Ampel je Semester), wurde er vor dem Eintragen aus Regeltext und Modulhandbuch nachgerechnet; der Kommentar im Test nennt die Rechnung, wenn sie nicht offensichtlich ist (Beispiel: „Bis SS 2028 ist nur das Projekt mit 25 ECTS geschafft“ für DR-6).

### 5.3 Klassen von `projectPlan`

`projectPlan` rechnet den Studienverlauf bis zum Abschluss, mit Verschiebungen aus dem Studienverlauf und mit den Ergebnissen, die der Folgen-Check durchspielt (bestanden, nicht bestanden, abgemeldet). Die Klassen entstanden nach dem ersten Mutationstest (Abschnitt 11) und stehen deshalb hier statt in der Qualitäts-Übung. Repräsentanten aus den Beispieldaten von Niklas: Start WS 2025/26, aktuelles Semester WS 2026/27, Wahlpflichtmodul 3 (`m-wpa3`) im 7. Semester, jedes Semester angeboten.

**Eingabeprüfung der Verschiebungen** (`projection.boundaries.test.ts`, Klassennamen in den Testnamen):

| Klasse | Eingabe                                                               | Repräsentant                                       | Erwartung                                                                                       | Orakel         |
| ------ | --------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------- |
| g1     | Verschiebung auf den eigenen Platz im Studienplan (**Grenzwert**)     | `m-wpa3` auf WS 2028/29                            | gültig, keine Folgen                                                                            | DR-4           |
| g2     | Verschiebung in ein späteres Semester mit Angebot                     | `m-wpa3` auf SS 2029                               | gültig, Abschluss SS 2029                                                                       | DR-4           |
| u1     | ein Semester vor dem Platz im Studienplan (**Grenzwert**)             | `m-wpa3` auf SS 2028                               | `RangeError` „Das Modul wird in diesem Semester nicht angeboten oder der Termin liegt zu früh.“ | DR-4, ADR 0008 |
| u2     | das aktuelle Semester                                                 | `m-wpa3` auf WS 2026/27                            | dieselbe Meldung                                                                                | ADR 0008       |
| u3     | Semester ohne Angebot                                                 | BWL 2 (nur Sommer) auf WS 2027/28                  | dieselbe Meldung                                                                                | DR-4           |
| u4     | Modul unbekannt, schon bestanden oder zweimal verschoben              | `missing`, `m-ei`, zweimal `m-pr2`                 | `RangeError` „Das Modul kann nicht verschoben werden.“                                          | ADR 0008       |
| u5     | Studienplan ohne Praxissemester                                       | UIB ohne `m-ps`                                    | `RangeError` „Der Studienverlaufsplan braucht ein Praxissemester.“                              | DR-6, ADR 0008 |
| u6     | ungültige Verschiebung, während ein anderes Modul die Prognose sperrt | BWL 2 mit drei Fehlversuchen, `m-wpa3` auf SS 2028 | Meldung von u1 statt einer gesperrten Prognose                                                  | DR-8, ADR 0008 |

**Klassen des Studienstands und des Studienplans**, die der Studienstand von Niklas allein nicht enthält; die Tests verändern eine Kopie der Beispieldaten:

| Klasse                                                           | Repräsentant                                                                                              | Erwartung                                                                                                                             | Orakel                       |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Studienplan ohne Projekt                                         | UIB ohne `m-up`                                                                                           | kein Projekttermin, keine Projektverschiebung; Praxissemester WS 2027/28, Abschluss WS 2028/29                                        | DR-11 gilt nicht             |
| Projekt nur im Winter angeboten                                  | `m-up` mit Angebot WS                                                                                     | Projekt WS 2027/28 statt SS 2027, der Text nennt das Wintersemester; aktuelles und spätere Semester „Kritisch“, Abschluss unverändert | DR-11, DR-3                  |
| Praxissemester nur wegen fehlender ECTS des Hauptstudiums später | alle Module des Hauptstudiums aus Semester 3 und 4 außer dem Projekt hinter das Praxissemester verschoben | Praxissemester WS 2028/29, Projekt bleibt; die 30 ECTS des Praxissemesters zählen nicht mit; Abschluss nach DR-6                      | DR-6                         |
| letzter Versuch, noch nicht genutzt (**Grenzwert**)              | BWL 2 mit zwei genutzten Versuchen                                                                        | Prognose läuft, auch wenn BWL 2 verschoben wird; gesperrt erst, wenn der dritte Versuch nicht bestanden ist                           | DR-8                         |
| gesperrte Prognose                                               | dritter Versuch von BWL 2 nicht bestanden                                                                 | listet nur Sicheres: bestandene Module in ihrem Semester und die Anmeldungen, die bleiben                                             | DR-8                         |
| abgemeldete Prüfung eines Moduls mit jährlichem Angebot          | Wirtschaftsinformatik 3 nur im Winter, Prüfung abgemeldet                                                 | nächstes Angebot WS 2027/28, nicht das nächste Semester (anders als nach Nichtbestehen, DR-15)                                        | DR-4, DR-5                   |
| bestandenes Wahlpflichtmodul aus Semester 7                      | `m-wpa3` im SS 2026 bestanden, dann Abmeldung von Programmierung 2                                        | bleibt im SS 2026, obwohl sich alles nach dem Projekt verschiebt                                                                      | DR-1, Bestehen ist endgültig |
| Studienstand nach Projekt und Praxissemester (6. Semester)       | alle Module der Semester 1 bis 5 in ihrem Semester bestanden, aktuelles Semester SS 2028                  | Projekt SS 2027 und Praxissemester WS 2027/28 bleiben, nichts verschiebt sich, Abschluss WS 2028/29                                   | DR-1, Bestehen ist endgültig |
| vier offene Grundlagenprüfungen                                  | vier bestandene Prüfungen aus Semester 1 und 2 entfernt                                                   | zählen nur für die Ampel des aktuellen Semesters; WS 2025/26 bleibt mit 25 von 30 ECTS „Im Plan“                                      | DR-7, DR-3                   |

### 5.4 Negative Testfälle für die Sicherheit

Normale Tests prüfen, ob etwas funktioniert. Ob etwas **nicht** möglich ist, prüft nur ein Test, der es versucht (Security I, „Vom Missbrauchsfall zum Akzeptanzkriterium“). Das Orakel ist hier ein Verbot: Der Angriff bleibt ohne Wirkung. Angegriffen werden die Stellen, an denen fremder oder gespeicherter Text in die App kommt.

| Angriff                                                                                                                                                                      | erwartet                                                             | Test                                        | Gegenprobe am 18.12.2026: Schutz entfernt                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| Link mit `javascript:`, `data:`, `vbscript:`, `file:` oder `blob:`, auch mit Großbuchstaben, Leerzeichen, Tabulator oder Steuerzeichen                                       | abgewiesen                                                           | `url.test.ts` (11 Fälle)                    | Prüfung des Schemas entfernt: alle 11 rot                      |
| Gespeicherter Stand im `localStorage` mit `javascript:`-Link                                                                                                                 | der Link erscheint nicht, die gültigen bleiben                       | `security.e2e.ts`                           | rot                                                            |
| HTML in Bezeichnung, Notiz, Prüfungsvorleistung und eigenem Termin                                                                                                           | erscheint als Text, es entsteht kein Element, nichts wird ausgeführt | `security.e2e.ts`                           | Bezeichnung als HTML eingesetzt: rot, auch der Architekturtest |
| Zeilenumbruch mit `BEGIN:VEVENT` im Titel eines Termins                                                                                                                      | der Kalenderexport enthält weiter genau einen Termin                 | `ics.test.ts` (3 Fälle)                     | Maskierung entfernt: rot                                       |
| Steuerzeichen im Titel eines Termins                                                                                                                                         | fehlen im Kalenderexport, die Datei bleibt gültig                    | `ics-import.test.ts`                        | am 25.12.2026 ohne die Filterung: rot                          |
| Eingeschleustes `<script>`, Ereignis-Attribut, `eval`, Anfrage an einen fremden Server                                                                                       | der Browser verweigert alle vier                                     | `security.e2e.ts`                           | Policy gelockert: rot                                          |
| Eigene Einträge über der erlaubten Länge, mit unbekannter Art oder unbekanntem Stand, mit einem Datum, das es nicht gibt; über das Formular und über den gespeicherten Stand | abgewiesen oder gekürzt                                              | `own-entries.boundaries.test.ts` (25 Fälle) | Grenzen entfernt: 8 Fälle rot, kein älterer Test               |
| Ungültige Werte in einzelnen Feldern des gespeicherten Standes                                                                                                               | das Feld fällt auf den Ausgangswert zurück, die App startet          | `demo-store.test.ts` (seit Teil 1)          | nicht erneut ausgeführt                                        |

Die Gegenprobe ersetzt hier den Mutationstest, der nur `src/domain` abdeckt. Sie hat sich gelohnt: Der Test „Anfrage an einen fremden Server“ blieb zuerst auch ohne Policy grün, weil die Anfrage dann an der Herkunftsregel des Browsers (CORS) scheiterte. Er prüft seitdem den Grund, nicht nur den Fehlschlag.

Auch der erste Lauf von CodeQL fand etwas, und zwar in diesem Test: Er verglich die blockierte Adresse mit `startsWith("https://example.org")`, was auch `https://example.org.angreifer.example` erfüllt. Im Test war das harmlos, in einer Prüfung von Adressen wäre es eine Lücke. Der Test vergleicht seitdem die ganze Adresse.

Die Grenzwerttests der eigenen Einträge entstanden beim Abgleich der [Liste aller Eingaben](sicherheit/sicherheitskonzept.md#3-eingaben-an-der-vertrauensgrenze) mit den Tests. Sie fanden einen Fehler (S-9 der [Security-Übung](uebungen/security.md#3-befunde-und-folgen)): Ein veränderter Speicher konnte den 29.02.2027 einschleusen, und Chrome machte daraus den 1. März. `validDueAt` prüft seitdem, ob es das Datum gibt. Welche Angriffe überhaupt zu versuchen sind, sagt die [Bedrohungsanalyse](sicherheit/bedrohungsanalyse.md); ihre negativen Akzeptanzkriterien (SA-1 bis SA-10) werden zu Tests, sobald die Anbindung an Moodle gebaut wird.

---

## 6 Werkzeuge

| Werkzeug                                           | Version (package.json) | Zweck                                                                 | Aufruf                                      |
| -------------------------------------------------- | ---------------------- | --------------------------------------------------------------------- | ------------------------------------------- |
| Vitest                                             | 5                      | Testrunner für Komponenten- und Integrationstests, jsdom-Umgebung     | `npm run test`                              |
| `@vitest/coverage-v8`                              | 5                      | Anweisungs-, Zweig-, Funktions- und Zeilenüberdeckung, Schwellen      | `npm run coverage`                          |
| Testing Library (React, user-event, jest-dom)      | –                      | Seiten rendern, bedienen wie ein Mensch, Abfragen über Rollen         | in den `*.test.tsx`                         |
| Playwright                                         | –                      | Systemtest im installierten Google Chrome                             | `npm run e2e`                               |
| TypeScript                                         | 6.0                    | statische Typprüfung                                                  | `npm run typecheck`                         |
| ESLint mit typescript-eslint                       | –                      | statische Analyse mit Typinformation                                  | `npm run lint`                              |
| npm audit, npm sbom                                | –                      | bekannte Schwachstellen, Signaturen und Stückliste der Abhängigkeiten | `check.yml`, `security.yml`                 |
| CodeQL                                             | Action v4              | statische Sicherheitsanalyse                                          | `codeql.yml`                                |
| gitleaks                                           | 8.30.1                 | Suche nach Geheimnissen in der Git-Historie                           | `security.yml`                              |
| Stryker (`@stryker-mutator/core`, `vitest-runner`) | 10.1                   | Mutationstest der Fachlogik                                           | `npm run mutation`, Workflow `mutation.yml` |
| GitHub Actions                                     | –                      | führt alle Stufen je Pull Request aus                                 | `.github/workflows/`                        |

`npm run check` fasst Typprüfung, Lint, Tests und Build zusammen und muss vor jedem Pull Request grün sein ([Definition of Done](definition-of-done.md)). Der Bericht der Überdeckung liegt nach `npm run coverage` als HTML unter `coverage/index.html`, der Bericht des Mutationstests nach `npm run mutation` unter `reports/mutation/index.html` (beide nicht eingecheckt).

Stryker bringt zwei transitive Abhängigkeiten in Versionen mit bekannten Schwachstellen mittlerer Schwere mit: `minimatch` 10.2 (von Stryker selbst festgelegt) und `qs` 6.15 (über `typed-rest-client`). `npm audit fix` konnte sie nicht anheben, weil die Versionen fest vorgegeben sind. `package.json` hebt sie deshalb über `overrides` gezielt nur unterhalb von Stryker an (`minimatch` ^11.0.8, `qs` ^6.17.2). Das ist kein Übergehen eines Konflikts mit `--force` oder `--legacy-peer-deps`: Es gibt keinen Peer-Konflikt, und Stryker läuft mit den neuen Versionen (Abschnitt 11). `npm audit` meldet danach keine Schwachstelle. Bringt ein Update von Stryker selbst neuere Versionen mit, werden die `overrides` entfernt.

---

## 7 Umgebung und Testdaten

### 7.1 Umgebung

| Stufe                   | Umgebung                                                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Komponente, Integration | Node 24, Vitest mit jsdom; CSS wird geleert, außer `globals.css?raw` für den Kontrasttest                                                          |
| System                  | Produktions-Build über `vite preview` auf festem Port, Google Chrome (Kanal `chrome`), Desktop-Profil und schmale Breiten                          |
| Mutationstest           | Node 24, Stryker mit Vitest in Node ohne jsdom und ohne Setup-Datei (`vitest.domain.config.ts`), nur Tests aus `src/domain`; lokal 11 Testprozesse |
| CI                      | GitHub Actions `ubuntu-latest`, Node 24, `npm ci` aus der Lock-Datei                                                                               |
| Lokal                   | Windows 11 mit installiertem Chrome; gleiche Befehle                                                                                               |

### 7.2 Zeit und Zeitzone

„Jetzt“ ist immer `DEMO_NOW` = 25.01.2027, 19:30 Uhr (MEZ), das aktuelle Semester `DEMO_CURRENT_TERM` = WS 2026/27. Formatierung und Fristen rechnen in `DEMO_TIME_ZONE` = Europe/Berlin, Playwright setzt dieselbe Zeitzone. Damit gibt es keine Tests, die an einem anderen Tag oder auf einem Rechner in einer anderen Zeitzone anders ausgehen (QZ-5). Der Architekturtest sichert die Regel ab.

### 7.3 Testdaten

- **Beispieldaten** in `src/data`: Persona Niklas Brandt (UIB, 3. Semester), 30 Module aus dem Modulhandbuch, 16 Regeln DR-1 bis DR-16, 12 Antworten des Assistenten, Mails, Termine. Noten, Termine und Kontaktdaten sind erfunden; es gibt keine echten personenbezogenen Daten.
- **Fixture** `academicFixture()` liefert den Studienstand als frisches Objekt; Tests verändern eine Kopie und lassen die Beispieldaten unberührt.
- **Synthetische Daten** dort, wo echte Daten den Testfall verwischen würden: eigener Antwortkatalog X-1/X-2 im Assistenten-Test, zusätzliche Fehlversuche in BWL 2 für den Grenzfall des letzten Versuchs.
- **Persistenz:** Tests leeren `localStorage` vor jedem Lauf; Migrationstests legen alte Stände gezielt an. Ändern sich die Beispieldaten, steigt `DATA_VERSION` (derzeit 8), und alte Stände werden verworfen.

---

## 8 Risiken

### 8.1 Produktrisiken und Testtiefe

Risiko = Wahrscheinlichkeit × Schaden. Die Testtiefe folgt dem Risiko.

| Nr.  | Risiko                                                                                           | Wahrscheinlichkeit    | Schaden | Testtiefe und Maßnahme                                                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------ | --------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| R-1  | Folge einer Abmeldung falsch berechnet (Meilenstein, Versuch)                                    | mittel                | hoch    | höchste: Äquivalenzklassen, Grenzwerte, Spezifikationstests, Mutationstest, Domain-Schwellen 99/96                                             |
| R-2  | Ampel zeigt „Im Plan“, obwohl der Rückstand kritisch ist                                         | mittel                | hoch    | Grenzwerte 6/7 und 23/24; Parametertest gegen den angezeigten Regeltext                                                                        |
| R-3  | angezeigter Regeltext und Rechnung laufen auseinander (Befund A-1)                               | niedrig (vorher hoch) | mittel  | eine Quelle für die Zahlen (ADR 0007); Parametertests für DR-3, DR-7, DR-8, DR-10 und für Zahlwörter                                           |
| R-4  | Abmeldung nach Fristende wird als möglich angezeigt                                              | niedrig               | hoch    | Grenzwerte der Frist auf die Minute; Systemtest des Kernflows                                                                                  |
| R-5  | Ausfall eines Kanals legt die ganze Übersicht lahm                                               | niedrig               | mittel  | Integrationstest je Kanal mit `shouldFail`                                                                                                     |
| R-6  | Schichtenregeln erodieren unbemerkt                                                              | mittel                | mittel  | Architekturtest in jedem Lauf                                                                                                                  |
| R-7  | Tests hängen von Datum oder Zeitzone ab                                                          | niedrig               | mittel  | `DEMO_NOW`, feste Zeitzone, Architekturtest                                                                                                    |
| R-8  | Folgen werden nicht verstanden, obwohl sie richtig sind                                          | mittel                | hoch    | nur durch Validierung prüfbar: Usability-Test (Abschnitt 12); Leitfaden liegt vor, nicht durchgeführt; Risiko bleibt bestehen                  |
| R-9  | Kontrast unter AA nach einer Farbänderung                                                        | niedrig               | mittel  | `tokens.test.ts`                                                                                                                               |
| R-10 | Schwachstelle in einer Abhängigkeit                                                              | mittel                | mittel  | `npm audit` je Pull Request und wöchentlich, Signaturen, Stückliste, Dependabot                                                                |
| R-11 | Fremder Text (gespeicherte Einträge, später echte Kanäle) wird als Markup oder Skript ausgeführt | niedrig               | hoch    | Architekturtest, negative Tests (5.4), CodeQL, Content-Security-Policy als zweite Schicht ([ADR 0009](adr/0009-sicherheits-header-und-csp.md)) |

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

Ein Pull Request ist aus Sicht des Tests fertig, wenn alle Kriterien erfüllt sind. CI prüft E-1 bis E-6 automatisch; E-7 ist Sache des Reviews, E-8 liefert ein eigener Workflow, der den Merge nicht sperrt.

| Nr. | Kriterium                                                                                                                                                                           | geprüft durch                                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| E-1 | `npm run check` grün: keine Typ- oder Lint-Fehler, alle Komponenten- und Integrationstests grün, Build erfolgreich                                                                  | CI-Job `check`                                                    |
| E-2 | Überdeckung gesamt ≥ 90 % Anweisungen, ≥ 82 % Zweige, ≥ 88 % Funktionen, ≥ 91 % Zeilen                                                                                              | `npm run coverage`, Schwellen in `vite.config.ts`                 |
| E-3 | Überdeckung `src/domain` ≥ 99 % Anweisungen, ≥ 96 % Zweige, 100 % Funktionen, ≥ 99 % Zeilen                                                                                         | dieselbe Konfiguration, Schwelle je Ordner                        |
| E-4 | Architekturtest grün, keine neuen bekannten Verstöße                                                                                                                                | `architecture.test.ts`                                            |
| E-5 | alle Systemtests grün ohne Wiederholung                                                                                                                                             | CI-Job `e2e`                                                      |
| E-6 | keine Schwachstelle der Stufe high oder critical, kein Geheimnis in der Historie, kein offener Befund der statischen Sicherheitsanalyse                                             | `npm audit --audit-level=high`, Workflows `security` und `codeql` |
| E-7 | neue Regel oder geänderte Rechnung hat Tests aus Äquivalenzklassen und Grenzwerten mit Orakel aus der Quelle                                                                        | Review nach Definition of Done                                    |
| E-8 | Mutation Score der Fachlogik nicht unter der Schwelle `break` (94 %) aus `stryker.config.json`; neue überlebende Mutanten in geändertem Code getötet oder in Abschnitt 11 begründet | Workflow `mutation` (keine Pflichtprüfung), Review nach D4        |

Für ein Release kommt hinzu: Usability-Test mit dem Kriterium aus QZ-2 bestanden (Abschnitt 12, [Leitfaden](usability-test.md)). Dieses Kriterium ist **nicht erfüllt**: Der Test wurde nicht durchgeführt. Der Abschluss des Projekts im Dezember 2026 ist deshalb der Abschluss eines Prototyps, kein Release im Sinne dieses Konzepts.

Die Schwellen liegen knapp unter dem gemessenen Stand, bei den Zweigen rund zwei Punkte darunter. Sie sollen verhindern, dass ungetesteter Code hinzukommt, und nicht zu Tests zwingen, die nur Zeilen abdecken. Mit den Tests aus Abschnitt 11 stieg die Überdeckung; die Schwellen wurden am 12.12.2026 entsprechend angehoben (vorher gesamt 90/80/85/90 %, `src/domain` 97/90/100/97 %). Die Domain-Schwelle wurde geprüft: Mit 99 % Zweigen schlägt `npm run coverage` fehl („Coverage for branches (98.96%) does not meet "src/domain/**/*.ts" threshold (99%)“), alle anderen Schwellen hielten. Für den Mutation Score gilt dasselbe Vorgehen: `break` liegt rund zwei Punkte unter dem gemessenen Stand von 96,12 %.

### 9.2 Gemessener Stand

Gemessen am 12.12.2026 mit `npm run coverage` (V8; Werte abgeschnitten wie in der Ausgabe von Vitest). Drei Stände: vor den Grenzwerttests aus Abschnitt 5.1, mit ihnen (Pull Request zum Testkonzept) und nach den Entscheidungen zu den Befunden (Abschnitt 13, Mutationstest in Abschnitt 11).

| Bereich                                | Anweisungen |      Zweige |  Funktionen |      Zeilen |
| -------------------------------------- | ----------: | ----------: | ----------: | ----------: |
| gesamt vor den Grenzwerttests          |     90,88 % |     83,34 % |           – |           – |
| gesamt mit Grenzwerttests              |     90,92 % |     83,38 % |     90,47 % |     91,90 % |
| **gesamt nach den Befunden**           | **91,08 %** | **84,18 %** | **90,59 %** | **92,10 %** |
| `src/domain` vor den Grenzwerttests    |      98,7 % |      92,1 % |           – |           – |
| `src/domain` mit Grenzwerttests        |      99,0 % |      92,5 % |       100 % |      99,3 % |
| **`src/domain` nach den Befunden**     | **99,68 %** | **98,96 %** |   **100 %** |   **100 %** |
| davon `projection.ts` (vorher 88,63 %) |     99,45 % |     98,29 % |       100 % |       100 % |
| davon `progress.ts` (vorher 94,11 %)   |       100 % |       100 % |       100 % |       100 % |
| davon `decision.ts`                    |       100 % |       100 % |       100 % |       100 % |

Umfang am 18.12.2026: 60 Testdateien mit 532 Komponenten- und Integrationstests, davon 17 Dateien mit 195 Tests der Fachlogik; 10 Dateien mit 45 Systemtests. Am 12.12.2026 waren es 489 und 38; hinzu kamen die negativen Tests und Grenzwerttests aus Abschnitt 5.4. Die Überdeckung änderte das kaum (erneut gemessen: 91,16 % der Anweisungen, 84,27 % der Zweige, 90,59 % der Funktionen, 92,18 % der Zeilen). Das `it.todo` aus T-3 ist durch Tests ersetzt. Seit dem 22.12.2026 sind es 61 Testdateien mit 547 Tests: Ausfall und Wiederholung für jeden Kanal, die Fristregel in der Fachlogik und die Regel des Architekturtests zum Zusammensetzen. Seit dem 25.12.2026 sind es 64 Testdateien mit 600 Tests (91,50 % der Anweisungen, 84,53 % der Zweige, 91,29 % der Funktionen, 92,55 % der Zeilen): Seiten, die erst beim Öffnen laden, haben Tests für Lade- und Fehlerzustand; der Kalenderexport wird mit einem fremden Parser zurückgelesen, und geänderte eigene Termine tragen darin eine höhere `SEQUENCE`. Das fand zwei Fehler im Export: Mischte ein Zeitraum Tag und Uhrzeit, war `DTSTART` ungültig oder begann um 0 Uhr UTC statt um 0 Uhr deutscher Zeit, und Steuerzeichen im Titel standen in der Datei, obwohl RFC 5545 sie verbietet. Mit den Beispieldaten trat der erste nicht auf.

Die Grenzwerttests hoben die Überdeckung kaum (Domain-Zweige +0,4 Punkte): Sie prüften bereits überdeckte Zeilen schärfer. Erst die Klassen, die der Mutationstest aufdeckte (Abschnitt 5.3), erreichten neue Zweige, vor allem in `projection.ts`. In `src/domain` waren danach nur noch drei Zweige und eine Anweisung nicht überdeckt, alle in `projection.ts` und alle Schutzcode für Zustände, die konsistente Daten nicht erzeugen: die Meldung „Modul fehlt im Studienverlaufsplan.“ und zweimal der Ersatzwert `?? 0` beim Nachschlagen eines Moduls (Abschnitt 11.3). Diese Tests sicherten am 25.12.2026 die Zerlegung von `calculate` ab ([arc42 5.2](architektur/arc42.md#52-ebene-2-whitebox-domain)). Seitdem verteilen sich die drei Zweige auf `projection.ts` (98,07 % Zweige), `plan-milestones.ts` (96,42 %) und `plan-consequences.ts` (97,87 %); `src/domain` insgesamt liegt bei 99,71 % der Anweisungen und 98,93 % der Zweige.

---

## 10 Ablauf je Pull Request

![CI-Pipeline](diagramme/test/ci-pipeline.svg)

Quelle: [`ci-pipeline.puml`](diagramme/test/ci-pipeline.puml)

1. Branch nach den Git-Regeln in CLAUDE.md, Änderung mit Tests.
2. Lokal `npm run check`, bei Änderungen an der Fachlogik `npm run coverage` und `npm run mutation`, bei Änderungen an Abläufen `npm run e2e`.
3. Pull Request mit der Checkliste der [Definition of Done](definition-of-done.md).
4. GitHub Actions führt die Jobs `check` (mit Überdeckung und `npm audit`) und `e2e` parallel aus, dazu die Workflows `security` und `codeql`, bei Änderungen an Fachlogik, Daten oder Testdaten zusätzlich den Workflow `mutation` (keine Pflichtprüfung); Vercel baut eine Vorschau.
5. Merge per Squash erst, wenn alles grün ist und das Review nach der Definition of Done abgeschlossen ist.

---

## 11 Wirksamkeit der Tests: Mutationstest

Überdeckung misst, welche Zeilen ausgeführt werden, nicht, ob ein Test einen Fehler darin bemerkt. Ein Mutationstest baut gezielt kleine Fehler ein (Mutanten) und prüft, ob ein Test rot wird. Überlebt ein Mutant, fehlt ein Test, oder der Mutant ändert nichts, was man beobachten kann (äquivalenter Mutant).

### 11.1 Versuch von Hand

Zuerst von Hand am 12.12.2026, an der Ampel `trafficLight` in `src/domain/rules.ts`, der Funktion mit dem höchsten Risiko (R-2). Ausgangscode (Stand `v1.0.0`, vor ADR 0007 und ADR 0008):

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

Nach dem Versuch wurde `rules.ts` wiederhergestellt; `git status` zeigte die Datei unverändert. Zwei Mutanten von Hand sind eine Stichprobe. Deshalb folgte der automatische Mutationstest über die ganze Fachlogik (Befund T-4).

### 11.2 Stryker über die ganze Fachlogik

| Punkt             | Festlegung                                                                                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Werkzeug          | Stryker 10.1 mit dem Vitest-Runner (`@stryker-mutator/vitest-runner`), Konfiguration in `stryker.config.json`                                                                     |
| mutierte Dateien  | alle Dateien in `src/domain` außer Tests, Spezifikationstests und `types.ts` (nur Typen): 11 Dateien, 1032 Mutanten                                                               |
| Tests             | nur die Tests der Fachlogik (17 Dateien), über `vitest.domain.config.ts` in Node, ohne jsdom und ohne Setup-Datei                                                                 |
| Abdeckungsanalyse | `perTest`: Jeder Mutant läuft nur gegen die Tests, die seine Zeile ausführen, im Mittel rund 13 Tests je Mutant                                                                   |
| Laufzeit          | rund vier Minuten lokal mit 11 Testprozessen                                                                                                                                      |
| Schwellen         | `high` 96, `low` 94, `break` 94: Unter 94 % endet `npm run mutation` mit Fehler                                                                                                   |
| Bericht           | Konsole, `reports/mutation/index.html` und `reports/mutation/mutation.json` (nicht eingecheckt); im Workflow als Artefakt `mutation-report` für 14 Tage                           |
| Auslöser          | `npm run mutation` lokal; Workflow `mutation.yml` bei Änderungen an `src/domain`, `src/data`, `src/test`, an der Konfiguration oder am Lockfile, bei Push auf `main` und von Hand |

Drei Entscheidungen dazu:

- **Node statt jsdom.** Der erste Lauf mit der normalen Vitest-Konfiguration (jsdom, Setup-Datei der Testing Library, alle Testdateien je Mutant) lief nach 25 Minuten noch und wurde abgebrochen. Die Fachlogik braucht kein DOM ([ADR 0005](adr/0005-reine-fachlogik-in-domain.md)); in Node dauert ein Lauf rund vier Minuten.
- **Nur die Tests der Fachlogik zählen.** Store- und Seitentests führen die Fachlogik auch aus und würden manche Mutanten zusätzlich töten. Gezählt wird trotzdem nur, was die Komponententests finden: Die Stufe, die die Rechnungen absichern soll (Abschnitt 3.2), soll es allein können. Der Score ist damit eine untere Grenze.
- **Keine Pflichtprüfung.** Ein überlebender Mutant ist ein Hinweis, den ein Mensch prüft, und nicht automatisch ein Fehler (Abschnitt 11.3). Der Workflow sperrt den Merge deshalb nicht, schlägt aber unter der Schwelle `break` sichtbar fehl; die Definition of Done verlangt, den Bericht anzusehen (D4).

**Mutation Score** = (getötet + Zeitüberschreitung) / (getötet + Zeitüberschreitung + überlebt + ohne Abdeckung). Eine Zeitüberschreitung zählt als getötet, weil der Mutant eine Endlosschleife erzeugt, die der Testlauf bemerkt. „Ohne Abdeckung“ heißt: Kein Test führt die Zeile aus.

**Ergebnisse.** Die Läufe 1 bis 5 am 12.12.2026 mit derselben Konfiguration und denselben 1032 Mutanten; zwischen den Läufen kamen nur Tests hinzu (und die Textkorrekturen aus T-8).

| Lauf | neu hinzugekommen                                                                                                                   | Domain-Tests | getötet | Zeitüberschreitung | überlebt | ohne Abdeckung |       Score |
| ---: | ----------------------------------------------------------------------------------------------------------------------------------- | -----------: | ------: | -----------------: | -------: | -------------: | ----------: |
|    1 | Ausgangslage nach den Befunden T-1 bis T-6                                                                                          |          137 |     792 |                 15 |      204 |             21 |     78,20 % |
|    2 | jede Folge mit Text, Schwere und Regel (T-7); Versuche und nächster Termin je Option; Kanalnamen; Zählung der Versuche              |          166 |     918 |                 14 |       96 |              4 |     90,31 % |
|    3 | gültige und ungültige Verschiebungen; was ein Plan festhält                                                                         |          177 |     937 |                 14 |       77 |              4 |     92,15 % |
|    4 | Lage offener Module; Ampel je Semester                                                                                              |          180 |     946 |                 14 |       68 |              4 |     93,02 % |
|    5 | Klassen aus Abschnitt 5.3 (T-9): gesperrte Prognose, andere Studienpläne, DR-6 allein, letzter Versuch, Studienstand im 6. Semester |          193 |     978 |                 14 |       39 |              1 | **96,12 %** |

| Datei                   |  Lauf 1 |      Lauf 5 | übrig nach Lauf 5 |
| ----------------------- | ------: | ----------: | ----------------: |
| `assistant-matching.ts` | 95,52 % |       100 % |                 0 |
| `channels.ts`           | 33,33 % |       100 % |                 0 |
| `coursework.ts`         |   100 % |       100 % |                 0 |
| `decision.ts`           | 82,35 % |     94,85 % |                 7 |
| `grades.ts`             |   100 % |       100 % |                 0 |
| `load.ts`               |   100 % |       100 % |                 0 |
| `milestones.ts`         |   100 % |       100 % |                 0 |
| `progress.ts`           | 90,28 % |     97,22 % |                 2 |
| `projection.ts`         | 67,71 % |     94,62 % |                31 |
| `rules.ts`              | 98,04 % |       100 % |                 0 |
| `terms.ts`              |   100 % |       100 % |                 0 |
| **gesamt**              | 78,20 % | **96,12 %** |            **40** |

**Lauf 6 nach der Zerlegung (25.12.2026).** Die Prognose steht seitdem in `projection.ts` und vier Modulen `plan-*.ts`. Mit 207 Domain-Tests ergeben sich 1052 Mutanten: 1006 getötet, 11 Zeitüberschreitungen, 34 überleben, einer ohne Abdeckung, Score **96,67 %**. Der Code ist ein anderer, die Werte sind deshalb nur ungefähr mit Lauf 5 vergleichbar.

| Datei                  |  Lauf 6 | übrig |
| ---------------------- | ------: | ----: |
| `projection.ts`        | 96,57 % |     7 |
| `plan-placement.ts`    | 97,59 % |     2 |
| `plan-milestones.ts`   | 93,75 % |     6 |
| `plan-consequences.ts` | 94,29 % |    10 |
| `plan-terms.ts`        | 95,65 % |     1 |

Ein erster Lauf nach der Zerlegung ließ vier Mutanten überleben, die ein bestandenes Projekt oder Praxissemester wie ein offenes behandelten. Zwei neue Tests schließen das: Ein vorzeitig bestandener Meilenstein bleibt in seinem Semester.

**Was der erste Lauf zeigte.** Die Überdeckung von `src/domain` lag bei 99 % der Anweisungen, der Mutation Score bei 78 %. Fast alle Überlebenden lagen in `projection.ts` und `decision.ts`, und zwar in den Folgen: Die Tests führten die Zeilen aus, die Titel, Text, Schwere und Regel einer Folge bilden, prüften aber meist nur, ob eine Folge mit einer bestimmten ID vorkommt (T-7). Der Hinweis zu DR-7 lief in keinem Domain-Test. Beim Schreiben der fehlenden Tests fielen zwei Sprachfehler in sichtbaren Texten auf (T-8). Der Mutationstest hat damit nicht nur Testlücken gefunden, sondern über die Tests auch Fehler im Produkt.

**Was Lauf 4 zeigte (T-9).** Nach den Folgen blieben Lücken, die die Beispieldaten von Niklas nicht abdecken können: Die gesperrte Prognose (DR-8) wurde nur über ihre Folge geprüft, nie über die Module, die sie noch zeigt; ein Studienplan ohne Projekt oder mit einem Projekt im Winter kommt bei UIB nicht vor; das Praxissemester verschob sich in keinem Test allein wegen fehlender ECTS (DR-6); und die Ampel des aktuellen Semesters wurde nur in Fällen geprüft, in denen sie aus einem zweiten Grund ohnehin „Kritisch“ war. Lauf 5 schließt diese Lücken mit den Klassen aus Abschnitt 5.3 und einem Test der Beispieldaten (`data.test.ts`).

**Wirkung auf die Überdeckung.** Die Tests aus Lauf 2 bis 4 hoben die Zweigüberdeckung kaum, weil sie bereits ausgeführte Zeilen schärfer prüften. Die Tests aus Lauf 5 erreichen dagegen neue Zweige: `projection.ts` stieg von 88,63 % auf 98,29 % Zweige (Abschnitt 9.2).

### 11.3 Verbliebene Mutanten

Nach Lauf 6 bleiben 35 von 1052 Mutanten (nach Lauf 5: 40 von 1032): 34 überleben, einer läuft in keinem Test. Jeder ist einer von drei Kategorien zugeordnet. Kein verbliebener Mutant zeigt eine Lücke, die ein Test aus der Spezifikation schließen könnte.

**Äquivalent: 23 Mutanten.** Sie ändern nichts, was ein Aufrufer beobachten kann.

| Stelle                                                                                                           | Anzahl | Begründung                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------- | -----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sortierung der Folgen nach Schwere (`severityOrder` in `plan-consequences.ts`, `decision.ts` Z. 79–81)           |      8 | Die Folgen entstehen bereits in der Reihenfolge kritisch, knapp, Info, und die Sortierung ist stabil. Sie sichert künftige Folgen ab.                            |
| Vergleich mit der Ausgangslage über ID und Schwere (`decision.ts` Z. 58, 60; `plan-consequences.ts` Z. 114, 116) |      4 | Der Text einer Folge bestimmt ihre ID und ihre Schwere; zwei Folgen mit gleichem Text und anderer ID oder Schwere gibt es nicht.                                 |
| `item && original && module` vor dem Hinweis zum nächsten Termin (`plan-consequences.ts` Z. 138)                 |      4 | `calculate` hat die Verschiebung vorher geprüft; danach existieren alle drei immer.                                                                              |
| Schleifenwächter beim Praxissemester (`plan-milestones.ts` Z. 91, 93)                                            |      3 | Mit einem vollständigen Studienplan sind 30 ECTS des Hauptstudiums immer erreichbar. Der Wächter verhindert nur eine Endlosschleife bei einem fehlerhaften Plan. |
| überflüssige Teilbedingung (`projection.ts` Z. 86 `modules.length === 0`)                                        |      1 | Ohne Module gibt es kein Praxissemester.                                                                                                                         |
| `"withdraw"` → `""` (`decision.ts` Z. 49)                                                                        |      1 | Die Projektion behandelt jede Aktion außer „nicht bestanden“ und „verschieben“ als Abmeldung.                                                                    |
| Gleichstand in `latest` (`plan-terms.ts` Z. 18)                                                                  |      1 | Zwei gleiche Semester sind austauschbare Werte.                                                                                                                  |
| `exam.grade !== undefined` (`progress.ts` Z. 8)                                                                  |      1 | `Number.isFinite(undefined)` ist ohnehin falsch.                                                                                                                 |

**Unmöglicher Zustand bei konsistenten Daten: 10 Mutanten.** Sie betreffen Schutzcode für Daten, die POS so nicht liefert. Dass die Beispieldaten diese Annahmen erfüllen, prüft seit Lauf 5 `data.test.ts` („records exams as POS would“).

| Stelle                                                                                                                                                           | Anzahl | Annahme                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -----: | ---------------------------------------------------------------------- |
| Nachschlagen eines Moduls im eigenen Plan (`plan-milestones.ts` Z. 25 mit Meldung ohne Abdeckung; `?.` in `plan-milestones.ts` Z. 67 und `projection.ts` Z. 101) |      4 | Der Plan entsteht aus der Modulliste; jedes Modul ist darin.           |
| angemeldete Prüfung in einem anderen als dem aktuellen Semester (`plan-placement.ts` Z. 72, `projection.ts` Z. 183)                                              |      2 | Anmeldungen gibt es nur für das laufende Semester.                     |
| gesperrtes Modul, das noch angemeldet ist, ohne dass der Folgen-Check es durchspielt (`projection.ts` Z. 187)                                                    |      3 | Nach drei genutzten Versuchen ist keine Anmeldung mehr möglich (DR-8). |
| zwei bestandene Prüfungen eines Moduls im selben Semester (`progress.ts` Z. 22)                                                                                  |      1 | Ein bestandenes Modul wird nicht erneut geprüft.                       |

**Mit dem Studienplan UIB und dem Stand von Niklas nicht beobachtbar: 2 Mutanten.**

| Stelle                                                        | Begründung                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isCurrent` immer falsch (`projection.ts` Z. 60)              | Offene Grundlagenprüfungen zählen für die Ampel des aktuellen Semesters (DR-7). Im 3. Semester verschiebt jede offene Grundlagenprüfung das Projekt (DR-11) und macht das aktuelle Semester ohnehin „Kritisch“. Beobachtbar erst nach dem regulären Projektsemester. |
| `history.length > 0` immer falsch (`plan-placement.ts` Z. 84) | Betrifft ein Modul, das vor seinem Semester im Studienplan versucht und abgemeldet wurde. Bei UIB landet es trotzdem im selben Semester: Module aus Semester 6 und 7 rücken danach ohnehin auf ihren Platz im Plan, Module aus Semester 4 gibt es nur im Sommer.     |

Die zweite Kategorie folgt aus einer Entscheidung: Die Fachlogik vertraut den Daten aus POS, und ihr Schutzcode verhindert nur Abstürze bei Daten, die es nicht gibt. Kämen die Daten aus echten Schnittstellen, gehörte die Prüfung dieser Annahmen nach [ADR 0008](adr/0008-ungueltige-eingaben-in-der-fachlogik.md) an die Grenze (Adapter oder Store); die Mutanten blieben dann weiterhin unerreichbar.

---

## 12 Validierung: Usability-Test

Alle Stufen bis hierhin verifizieren: Sie prüfen, ob das System die Spezifikation erfüllt. Ob die Spezifikation das Problem der Studierenden löst, prüft nur die Validierung mit Menschen aus der Zielgruppe. Für StudiCompass ist das QZ-2, das wichtigste nicht automatisierbare Ziel. Die Tabelle fasst die Planung zusammen; alle Einzelheiten stehen im [Leitfaden](usability-test.md).

| Punkt            | Planung                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Teilnehmende     | fünf Studierende der TH Mannheim, die den Prototyp nicht kennen; möglichst nicht aus dem eigenen Kurs                                                                                                                                                                                                                                                                                                  |
| Ablauf           | je 20 Minuten, Produktions-URL im eigenen Browser, lautes Denken, keine Hilfe während der Aufgaben                                                                                                                                                                                                                                                                                                     |
| Aufgaben         | 0. erster Eindruck (10 Sekunden) 1. „Wie viele ECTS fehlen dir zum Soll?“ 2. „Was würde eine Abmeldung von Programmierung 2 bedeuten?“ 3. „Melde dich ab und nimm es wieder zurück.“ 4. „Bis wann kannst du dich abmelden, und woher weißt du das?“                                                                                                                                                    |
| Erfolgskriterium | Aufgabe 2: 4 von 5 nennen ohne Hilfe den verschobenen Meilenstein (QZ-2); Aufgabe 4: 4 von 5 finden die Quelle                                                                                                                                                                                                                                                                                         |
| Auswertung       | Erfolg je Aufgabe, Zeit, Leichtigkeit (Single Ease Question 1–7), Zitate; Probleme mit Schwere 0–4 nach Nielsen, ab Schwere 3 als Issue; Wiederholung nach Änderungen mit neuen Personen                                                                                                                                                                                                               |
| Stand            | **vorbereitet, nicht durchgeführt.** Leitfaden mit Text zum Vorlesen, erwarteten Lösungen, Hilfestufen, Beobachtungsbogen und Auswertung: [usability-test.md](usability-test.md). In Teil 1 testeten nur die vier Teammitglieder ([PROZESS.md](PROZESS.md), Teamtest 28.10.); der Nachweis mit Externen fehlt (Befund T-2). Entscheidung vom 25.12.2026: Das Projekt wird ohne den Test abgeschlossen. |

---

## 13 Befunde und offene Entscheidungen

Befunde, die beim Erstellen dieses Konzepts und bei den Mutationstests entstanden sind. Die Entscheidungen fielen am 12.12.2026; die Spalte „Status“ zeigt den Stand danach, die Spalte „Vorschlag“ den ursprünglichen Vorschlag. Die Befunde S-1 bis S-9 aus Block 05 Security stehen mit ihrer Umsetzung in der [Security-Übung, Abschnitt 3](uebungen/security.md#3-befunde-und-folgen).

| Nr. | Befund                                                                                                                                                                                                                                                                                                                                                                                              | Vorschlag                                                                                                          | Status                                                                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-1 | `src/lib/ics.ts` importiert `@/components/common/labels`: eine Hilfsfunktion hängt von der Oberfläche ab. Gefunden vom Architekturtest beim ersten Lauf.                                                                                                                                                                                                                                            | die Beschriftungen nach `src/lib` oder `src/domain` verschieben, danach den Eintrag aus `KNOWN_VIOLATIONS` löschen | **behoben:** `CHANNEL_LABELS` liegt in `src/domain/channels.ts`; `KNOWN_VIOLATIONS` ist leer                                                                           |
| T-2 | Verständlichkeit (QZ-2) ist nicht mit Externen validiert.                                                                                                                                                                                                                                                                                                                                           | Usability-Test nach Abschnitt 12                                                                                   | **nicht behoben:** [Leitfaden mit Beobachtungsbogen](usability-test.md) vorbereitet, Test nicht durchgeführt (Entscheidung vom 25.12.2026)                             |
| T-3 | Verhalten von `trafficLight` bei ungültiger Eingabe (NaN, negative ECTS, negative Zahl offener Prüfungen) war nicht spezifiziert. NaN ergab „Knapp“ (alle Vergleiche sind falsch), negative ECTS wirkten wie ein großer Rückstand, eine negative Zahl offener Prüfungen wie null.                                                                                                                   | entscheiden: als unmöglich dokumentieren (Eingaben kommen nur aus geprüften Daten) oder mit `RangeError` abweisen  | **behoben:** `RangeError` nach [ADR 0008](adr/0008-ungueltige-eingaben-in-der-fachlogik.md); `it.todo` ersetzt durch acht Tests (Klassen u1–u4)                        |
| T-4 | Mutationstests liefen nur manuell.                                                                                                                                                                                                                                                                                                                                                                  | Stryker für `src/domain` in einem eigenen, nicht blockierenden Workflow                                            | **umgesetzt:** `npm run mutation`, Workflow `mutation.yml`, Ergebnis in Abschnitt 11                                                                                   |
| T-5 | `compareDecision` meldete bei fehlendem Modul „Die Prüfung ist in diesem Semester nicht angemeldet.“, obwohl sie angemeldet ist ([Qualitäts-Übung 1.3](uebungen/qualitaet.md#13-comparedecision-folgen-einer-entscheidung)).                                                                                                                                                                        | eigene Meldung oder als unmöglich dokumentieren (die Beispieldaten sind konsistent, `data.test.ts`)                | **behoben:** eigene Meldung „Zu dieser Prüfung fehlt das Modul im Studienstand.“ (ADR 0008)                                                                            |
| T-6 | Der Rückgabewert von `withdrawExam` (`false` bei ungültiger Prüfung oder abgelaufener Frist) war am Interface nicht beschrieben, anders als bei `saveCourseLink`.                                                                                                                                                                                                                                   | Kommentar am Interface                                                                                             | **behoben:** Kommentar an `withdrawExam`, `confirmAttend` und `undo` in `src/store/state.ts`                                                                           |
| A-1 | Regelparameter standen doppelt: als Zahl im Code und als Parameter im angezeigten Regeltext. Aus der [Architektur-Übung](uebungen/architektur.md).                                                                                                                                                                                                                                                  | verbunden durch Parametertests für DR-3, DR-7 und DR-8; langfristig eine gemeinsame Quelle                         | **behoben:** eine Quelle in `src/domain/rules.ts` ([ADR 0007](adr/0007-regelparameter-in-der-fachlogik.md)); Tests prüfen Parameter und Zahlwörter                     |
| T-7 | Der erste Lauf von Stryker ergab 78,2 %: Die Domain-Tests führten die Folgen des Folgen-Checks aus, prüften aber kaum, was sie sagen (Titel, Text, Schwere, Regel). Der Hinweis zu DR-7 („Grenze erreicht“, „Grenze überschritten“) lief in keinem Domain-Test.                                                                                                                                     | Tests aus Szenarien und Regeltexten, nicht aus dem Code                                                            | **behoben:** `projection.consequences.test.ts`, `projection.boundaries.test.ts` und weitere Fälle (Abschnitt 11)                                                       |
| T-8 | Zwei sichtbare Sprachfehler: „kläre das weitere Vorgehen mit dem Zentrale Prüfungsverwaltung“ (blockierte Prognose) und „Viele Grüße, Ihr Zentrale Prüfungsverwaltung“ (Beispielmail). Gefunden beim Schreiben der Tests zu T-7.                                                                                                                                                                    | korrigieren                                                                                                        | **behoben:** „mit der Zentralen Prüfungsverwaltung“, „Ihre Zentrale Prüfungsverwaltung“; `DATA_VERSION` 7, weil sich Beispieldaten ändern                              |
| T-9 | Nach T-7 überlebten in `projection.ts` noch Mutanten, die echte Lücken zeigten: Die gesperrte Prognose war nur über ihre Folge geprüft, Studienpläne ohne Projekt oder mit Projekt im Winter kamen nicht vor, das Praxissemester verschob sich in keinem Test allein wegen fehlender ECTS (DR-6), die Ampel des aktuellen Semesters war nur in Fällen geprüft, in denen sie ohnehin „Kritisch“ war. | Tests mit konstruierten Studienständen                                                                             | **behoben:** Klassen in Abschnitt 5.3, Test der Beispieldaten in `data.test.ts`; Mutation Score 96,12 %; die 40 verbliebenen Mutanten sind in Abschnitt 11.3 begründet |

---

## 14 Qualitätsziele und ihre Tests

| Ziel                                  | Szenario (kurz)                              | Tests                                                                                                                                                   |
| ------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| QZ-1 Nachvollziehbarkeit, Richtigkeit | jede Aussage mit Quelle, Rechnung nach StuPO | `data.test.ts` (Quellen), Domain-Tests, `*.boundaries.test.ts`, `*.spec.ts`, `projection.consequences.test.ts`, Parametertests, Mutationstest           |
| QZ-2 Verständlichkeit                 | Folge ohne Hilfe erkannt                     | Usability-Test ([Leitfaden](usability-test.md), nicht durchgeführt); unterstützend `DecisionPage.test.tsx`, `hero-flow.e2e.ts`                          |
| QZ-3 Barrierefreiheit                 | Kernflow per Tastatur, AA                    | `tokens.test.ts`, `a11y.test.tsx`, Abfragen über Rollen, Tastaturtest in `hero-flow.e2e.ts`                                                             |
| QZ-4 Änderbarkeit                     | neuer Kanal ohne Änderung der Oberfläche     | `architecture.test.ts` (Oberfläche nimmt aus den Services nur Typen), `service-keys.test.ts` (eine Kanalliste), Store-Tests mit ausgetauschten Services |
| QZ-5 Reproduzierbarkeit               | gleiche Ergebnisse an jedem Tag              | `architecture.test.ts` (Zeitregel), `zoned-time.test.ts`, Playwright mit fester Zeitzone                                                                |
| QS-4 Fehlertoleranz                   | ein Kanal fällt aus                          | `demo-store.test.ts`, `DashboardPage.test.tsx`                                                                                                          |
| QS-5 Vertraulichkeit                  | keine fremde Herkunft                        | `hero-flow.e2e.ts`, `security.e2e.ts` (Policy verweigert fremde Anfragen), `architecture.test.ts` (kein Netzwerkaufruf), `npm audit`                    |
| QS-8 Integrität                       | untergeschobene Einträge bleiben wirkungslos | `security.e2e.ts`, `own-entries.boundaries.test.ts`, `url.test.ts`, `ics.test.ts`, `architecture.test.ts` (kein Markup aus Text)                        |

---

## 15 Pflege des Konzepts

- Das Konzept ändert sich im selben Pull Request wie die Tests, die es beschreibt.
- Neue Regel in `src/data/rules.ts`: Äquivalenzklassen in der [Qualitäts-Übung](uebungen/qualitaet.md) ergänzen, Test mit Klassennamen schreiben, bei Parametern einen Parametertest.
- Neue Schicht oder neue Abhängigkeitsregel: Regel im Architekturtest ergänzen und in Abschnitt 3.1 eintragen.
- Schwellen der Überdeckung nur anheben, nie senken, ohne den Grund hier zu dokumentieren.
- Zahlen in Abschnitt 9.2 bei jeder größeren Änderung neu messen.
- Neue Eingabe oder Vertrauensgrenze: Bedrohungsanalyse anpassen, negative Testfälle in Abschnitt 5.4 ergänzen (D14).
- Änderung an `src/domain`: `npm run mutation` (oder den Workflow `mutation`) ansehen; überlebende Mutanten im geänderten Code mit einem Test aus der Spezifikation töten oder in Abschnitt 11 als äquivalent begründen. Die Schwelle `break` nur anheben, nie senken, ohne den Grund hier zu dokumentieren.
