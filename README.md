# StudiCompass

**Dein Studium auf einen Blick – und die Folgen deiner Entscheidungen, bevor du sie triffst.**

[![Check](https://github.com/lucasstrubel/studicompass/actions/workflows/check.yml/badge.svg)](https://github.com/lucasstrubel/studicompass/actions/workflows/check.yml)

**[Live-Demo öffnen](https://studicompass-six.vercel.app)** · [Folien vom 13.11.2026](https://studicompass-six.vercel.app/praesentation/) · [Wie es entstanden ist](docs/PROZESS.md) · [English summary](#english-summary)

![Übersicht: Studienstand mit 45 von 210 ECTS, Status „Knapp“, ECTS-Verlauf als Kurslinie und der Hinweis „Jetzt wichtig“ zur Abmeldefrist](docs/img/uebersicht.jpg)

StudiCompass ist der klickbare Prototyp einer Web-App für Studierende der TH Mannheim. Sie zeigt den eigenen Studienstand und rechnet vor, was eine Entscheidung wie eine Prüfungsabmeldung für die folgenden Semester bedeutet. **Alle Studiendaten sind erfunden und die Hochschulsysteme simuliert; die Prüfungsregeln und Module sind echt.**

Entstanden ist der Prototyp im Modul Software Engineering 2 (Wintersemester 2026/27). Er ist abgeschlossen; was offen bleibt, steht unter [Stand und Grenzen](#stand-und-grenzen).

**In zwei Minuten ausprobieren:** [Demo öffnen](https://studicompass-six.vercel.app), „Demo ohne Einrichtung starten“ wählen, unter „Jetzt wichtig“ auf „Folgen prüfen“ gehen, die Abmeldung simulieren und in der Übersicht rückgängig machen.

## Das Problem

Niklas studiert im 3. Semester Unternehmens- und Wirtschaftsinformatik und arbeitet 15 Stunden pro Woche. Am Abend vor der Abmeldefrist fühlt er sich in Programmierung 2 schlecht vorbereitet und meldet sich ab – das Modul kommt ja nächstes Semester wieder. Was ihm kein System zeigt: Ohne die Prüfung fehlt ihm die Bachelorvorprüfung, das Unternehmensinformatikprojekt setzt sie voraus und läuft nur im Sommer. Sein Abschluss rutscht um ein Semester.

Fünf Interviews und eine Umfrage mit acht Antworten deuten in dieselbe Richtung: Keine der acht befragten Personen hatte eine Frist verpasst, aber vier wussten kaum, wie viele ECTS ihnen fehlen. Unklar sind Folgen vor allem dort, wo eine Sonderregel greift. Die Stichprobe ist klein und zeigt Tendenzen, keine repräsentativen Ergebnisse.

## Was der Prototyp zeigt

**Folgen-Check.** Vor der Abmeldung stehen „Antreten“ und „Abmelden“ nebeneinander: ECTS, Status, Meilensteine, voraussichtlicher Abschluss. Jede Folge nennt ihre Regel und deren Quelle. Beide Optionen sind gleich gewichtet; die App informiert, sie lenkt nicht. Die Abmeldung ist simuliert und lässt sich rückgängig machen.

![Folgen-Check für Programmierung 2: Vergleichstabelle mit den Spalten „Antreten & bestehen“, „Antreten & nicht bestehen“ und „Abmelden“](docs/img/folgen-check.jpg)

**Assistent mit Quellen.** Fragen zur Prüfungsordnung bekommen eine kurze Antwort in Alltagssprache, eine Zeile „Für dich heißt das“ aus dem aktuellen Studienstand, die Quelle und die zuständige Stelle. Gibt es keine eindeutige Regel, sagt der Assistent das und bereitet eine Anfrage vor.

![Assistent: Antwort auf „Was passiert, wenn ich Programmierung 2 schiebe?“ mit persönlicher Zeile, zuständigen Stellen und Quellen](docs/img/assistent.jpg)

Dazu kommen der Studienverlauf mit Was-wäre-wenn (auch per Drag & Drop), Fristen als Liste und Kalender mit ICS-Export, ein gebündeltes Postfach, Module & Noten sowie ein Onboarding mit Produkt-Tour.

## Wichtige Entscheidungen

| Entscheidung                                            | Warum                                                                                                                                                                                                                               |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Der Studienstand steht im Zentrum, nicht ein Kalender   | Die Annahme „Studierende verpassen Fristen“ hielt der Nutzerforschung nicht stand ([Prozess](docs/PROZESS.md#1-entdecken)).                                                                                                         |
| Die App warnt nur, wenn eine Sonderregel greift         | Pauschale Warnungen bei jeder Abmeldung stumpfen ab und sind durch die Forschung nicht gedeckt.                                                                                                                                     |
| Der Assistent ist ein Antwortkatalog, kein Sprachmodell | Eine erfundene Auskunft zur Prüfungsordnung kann ein Semester kosten; jede Regelauskunft nennt deshalb ihre Quelle ([ADR 0002](docs/adr/0002-assistent-als-antwortkatalog.md)).                                                     |
| Die Fachlogik ist reines TypeScript ohne Oberfläche     | Regeln und Prognose lassen sich ohne Browser gegen die Prüfungsordnung testen ([ADR 0005](docs/adr/0005-reine-fachlogik-in-domain.md)).                                                                                             |
| Moodle und Hochschul-Mail sind nicht angebunden         | Der Aufwand und das Risiko für Zugangsdaten und persönliche Daten stehen in keinem Verhältnis zum Nutzen eines Prototyps ([ADR 0010](docs/adr/0010-moodle-schluessel.md), [ADR 0011](docs/adr/0011-verbindungsaufbau-je-kanal.md)). |

## Wer was gemacht hat

- **Ideenfindung, Interviews, Umfrage, Persona, Konzept und der Teamtest** des Prototyps waren Arbeit einer Vierergruppe.
- **Alles Weitere** hat Lucas Strubel gemacht, von der Gestaltung und Umsetzung des Prototyps bis zu automatisierten Tests und Dokumentation.
- **Den Code hat überwiegend Claude Code geschrieben.** Konzept, Entscheidungen und Abnahme lagen beim Menschen. Die Vorgaben dafür stehen offen in [CLAUDE.md](CLAUDE.md), die Prüfkriterien in der [Definition of Done](docs/definition-of-done.md).

## Was echt ist und was nicht

| Echt                                                                                        | Simuliert oder erfunden                                        |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Regeln aus der StuPO Bachelor der TH Mannheim (Fassung ab 01.09.2026), jeweils mit Paragraf | Anbindung an POS, Moodle, Mail und Website (Mock-Services)     |
| Module aus dem [Modulhandbuch UIB](https://module.informatik.th-mannheim.de/UIB)            | Noten, Termine, Mails, Kontaktdaten und die Person Niklas      |
| Berechnung von ECTS, Status, Prognose und Folgen (reine Fachlogik, unit-getestet)           | Der Assistent: vorbereiteter Antwortkatalog, kein Sprachmodell |
|                                                                                             | Die Abmeldung: ändert nur den lokalen Zustand, sendet nichts   |

Es gibt kein Backend, keine Anmeldung und keine Requests an fremde Server. Eigene Rechenregeln der App tragen in der Oberfläche das Label „Beispiel“.

## Technik

Vite · React · TypeScript (strict) · React Router · Tailwind CSS · shadcn/ui · Zustand · Recharts · Vitest und Testing Library · Playwright · Deployment auf Vercel.

Die Fachlogik liegt als reines TypeScript in `src/domain/`. Die Oberfläche liest nur über Store-Selektoren; jeder Kanal hat ein eigenes Service-Interface mit Mock. Ein Architekturtest prüft diese Abhängigkeiten bei jedem Lauf. 602 Unit- und Integrationstests decken 99 % der Anweisungen in der Fachlogik ab (Stand 25.12.2026), dazu kommen Systemtests des Kernablaufs in Chrome, auch nur per Tastatur, und ein Mutationstest der Fachlogik. Mehr dazu in der [technischen Dokumentation](docs/TECHNIK.md).

### Starten

Voraussetzung: Node.js 24 LTS (ab 24.15) oder Node.js 22 (ab 22.22.2).

```sh
npm install
npm run dev
```

Die App läuft dann unter http://localhost:5173. Beim ersten Aufruf öffnet sich das Onboarding; „Demo ohne Einrichtung starten“ überspringt es. Unter Einstellungen lässt sich die Demo zurücksetzen.

### Befehle

| Befehl                  | Zweck                                                                    |
| ----------------------- | ------------------------------------------------------------------------ |
| `npm run dev`           | Entwicklungsserver                                                       |
| `npm run build`         | Produktions-Build nach `dist/` (mit Typprüfung)                          |
| `npm run preview`       | Build lokal ansehen                                                      |
| `npm run lint`          | ESLint                                                                   |
| `npm run typecheck`     | TypeScript-Prüfung (`tsc -b`, ohne Ausgabedateien)                       |
| `npm run test`          | Vitest, einmaliger Lauf                                                  |
| `npm run test:watch`    | Vitest im Watch-Modus                                                    |
| `npm run format`        | Prettier formatiert alle Dateien                                         |
| `npm run format:check`  | Prettier prüft die Formatierung                                          |
| `npm run check`         | Prüf-Gate: typecheck, lint, test und build – muss vor jedem PR grün sein |
| `npm run e2e`           | Playwright: Hero-Flow (Desktop und 390 px) gegen den Produktions-Build   |
| `npm run coverage`      | Vitest mit Überdeckung und Schwellen (`vite.config.ts`)                  |
| `npm run mutation`      | Mutationstest der Fachlogik mit Stryker, Bericht unter `reports/`        |
| `npm run docs:diagrams` | PlantUML-Quellen unter `docs/` zu SVG rendern (Java und PlantUML-Jar)    |
| `npm run docs:pdf`      | jedes Markdown-Dokument unter `docs/` als PDF daneben ablegen            |

`npm run e2e` braucht ein lokal installiertes Google Chrome. GitHub Actions führt `check`, `coverage`, `npm audit` und `e2e` bei jedem Pull Request aus, dazu Sicherheitsprüfungen (CodeQL, Suche nach Geheimnissen, Stückliste der Abhängigkeiten) und bei Änderungen an Fachlogik, Daten oder Testdaten den Mutationstest.

## Dokumentation

- [Studienleistung SE2, Teil 2](docs/studienleistung/README.md): Architekturdokumentation, ADRs, Testkonzept, Übungen und Definition of Done
- [Sicherheitskonzept](docs/sicherheit/sicherheitskonzept.md) und [Bedrohungsanalyse](docs/sicherheit/bedrohungsanalyse.md) einer Moodle-Anbindung, die nicht gebaut wurde
- [Wie es entstanden ist](docs/PROZESS.md): von der Nutzerforschung über Konzept und Prototyp bis zu den Iterationen
- [Technische Dokumentation](docs/TECHNIK.md): Daten und Berechnungen, Design-Tokens, App-Shell, Tests, Deployment
- [CLAUDE.md](CLAUDE.md): Architektur- und Gestaltungskonventionen, an die sich auch die KI-gestützte Entwicklung hält
- [Leitfaden für einen Usability-Test](docs/usability-test.md): vorbereitet, nicht durchgeführt
- [Präsentationskonzept](docs/praesentation/konzept.md) zu den [Folien](https://studicompass-six.vercel.app/praesentation/)

Eine Schwachstelle gefunden? [SECURITY.md](SECURITY.md) beschreibt, wie du sie vertraulich meldest.

Neben jedem Dokument unter `docs/` liegt dasselbe Dokument als PDF, zum Beispiel [Testkonzept als PDF](docs/testkonzept.pdf).

## Stand und Grenzen

Das Projekt ist mit Stand Dezember 2026 abgeschlossen. Seit der Präsentation am 13.11.2026 kamen vor allem Tests, Architektur- und Sicherheitsdokumentation und Fehlerkorrekturen dazu.

- **Kein Usability-Test mit Außenstehenden.** Getestet hat nur das Projektteam. Ein Test mit fünf Studierenden ist [vorbereitet](docs/usability-test.md), wurde aber nicht durchgeführt. Ob die Folgen ohne Vorwissen verständlich sind, ist deshalb nicht belegt.
- **Keine echten Schnittstellen.** Die Demo läuft mit Beispieldaten und einem festen Datum (25.01.2027), damit das Szenario immer gleich bleibt.
- **Ein Studiengang.** Regeln und Module sind für Unternehmens- und Wirtschaftsinformatik hinterlegt.
- **Kalenderexport nicht in Kalender-Apps geprüft.** Die ICS-Dateien sind automatisiert getestet, aber nicht in echten Kalender-Apps.

## English summary

StudiCompass is a clickable web prototype for students at TH Mannheim, a German university of applied sciences. It shows where you stand in your degree and what a decision, such as withdrawing from an exam, does to the following semesters. The interface and the documentation are in German.

- **Problem:** Niklas withdraws from one exam the evening before the deadline. No system tells him that this blocks a required project that only runs in summer, which delays his graduation by a semester.
- **Solution:** a side-by-side comparison of taking the exam and withdrawing, calculated from the real examination regulations, with the source shown for every rule. A few thresholds are our own and labelled as examples (“Beispiel”).
- **Real and simulated:** the regulations and modules are real. All student data is invented, and the university systems and the withdrawal are simulated. The assistant uses prepared answers, not a language model.
- **Contributions:** ideation, interviews, survey, persona, concept and a hands-on team test of the prototype were done by a group of four. Lucas Strubel did the rest, from the design and implementation of the prototype to automated tests and documentation. Most of the code was written by Claude Code; the design decisions and the approval of the results were human.
- **Limits:** only the project team has tested it. A usability test with outside students was prepared but not carried out.
- **Stack:** React, TypeScript, Vite, Tailwind CSS, Zustand, Vitest and Playwright, with no backend.

[Open the live demo](https://studicompass-six.vercel.app) and choose “Demo ohne Einrichtung starten” to skip the setup.

## Lizenz und Fremdinhalte

Der Quellcode steht unter der [MIT-Lizenz](LICENSE). Davon ausgenommen sind:

- Regeltexte und Modulangaben, die aus der Studien- und Prüfungsordnung und dem Modulhandbuch der TH Mannheim stammen
- die Folien und Bilder unter `public/praesentation/`
- die Schriften Bricolage Grotesque und Hanken Grotesk (SIL Open Font License 1.1, Lizenztexte unter `public/praesentation/fonts/`)
- reveal.js (MIT, siehe `public/praesentation/vendor/reveal/LICENSE`)

StudiCompass ist ein studentisches Projekt und kein offizielles Angebot der TH Mannheim. Verbindlich sind allein die Dokumente und Auskünfte der Hochschule. Alle personenbezogenen Daten im Prototyp sind erfunden.
