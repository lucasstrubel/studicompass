# Architekturdokumentation StudiCompass (arc42)

Studienleistung Software Engineering 2, Teil 2, **Teil 1: Architekturüberblick** mit Kontext, Bausteinen und einer Sicht. Gliederung nach [arc42](https://docs.arc42.org) (Starke/Hruschka), Diagramme im Stil des [C4-Modells](https://c4model.com) (Brown) als PlantUML. Gegenstand ist der Stand [`v1.0.0`](https://github.com/lucasstrubel/studicompass/tree/v1.0.0), also der Prototyp der Präsentation am 13.11.2026.

**Für wen.** Wer neu am Projekt arbeitet (Mensch oder KI-Werkzeug), wer den Entwurf prüft und wer die Weiterentwicklung zu einem echten Betrieb bewertet. Was keiner dieser Leser braucht, steht nicht hier. Konventionen für die tägliche Arbeit stehen in [CLAUDE.md](../../CLAUDE.md), technische Einzelheiten in [TECHNIK.md](../TECHNIK.md).

**Umfang.** Die geforderte „eine Sicht“ ist die [Laufzeitsicht des Folgen-Checks](#61-folgen-check-und-simulierte-abmeldung-die-geforderte-sicht). Darüber hinaus sind alle zwölf Abschnitte von arc42 ausgefüllt, mit dem Mindestumfang der arc42-Autoren als Kern: Qualitätsziele als Szenarien (1.2), Kontext (3), Lösungsstrategie (4), Bausteinsicht Ebene 1 (5.1), querschnittliche Konzepte (8).

**Inhalt**

1. [Einführung und Ziele](#1-einführung-und-ziele)
2. [Randbedingungen](#2-randbedingungen)
3. [Kontextabgrenzung](#3-kontextabgrenzung)
4. [Lösungsstrategie](#4-lösungsstrategie)
5. [Bausteinsicht](#5-bausteinsicht)
6. [Laufzeitsicht](#6-laufzeitsicht)
7. [Verteilungssicht](#7-verteilungssicht)
8. [Querschnittliche Konzepte](#8-querschnittliche-konzepte)
9. [Architekturentscheidungen](#9-architekturentscheidungen)
10. [Qualitätsanforderungen](#10-qualitätsanforderungen)
11. [Risiken und technische Schulden](#11-risiken-und-technische-schulden)
12. [Glossar](#12-glossar)

---

## 1 Einführung und Ziele

### 1.1 Aufgabenstellung

StudiCompass ist ein klickbarer Hi-Fi-Prototyp einer Website für Studierende der TH Mannheim. Er bündelt die Kanäle POS, Moodle, Hochschul-Mail und Hochschul-Website, zeigt den eigenen Studienstand und macht sichtbar, was eine Entscheidung wie eine Prüfungsabmeldung für die folgenden Semester bedeutet. Fragen zur Prüfungsordnung beantwortet er mit Quelle.

Ausgangspunkt ist die Nutzerforschung aus Teil 1 ([PROZESS.md](../PROZESS.md)): Studierende verpassen kaum Fristen, aber ihnen fehlt der Überblick über den eigenen Stand und über die Folgen von Sonderregeln. Primäre Persona ist Niklas Brandt, 20, Unternehmens- und Wirtschaftsinformatik (UIB), 3. Semester, Nebenjob 15 Stunden pro Woche.

**Wesentliche Funktionen**

| Funktion                  | Beschreibung                                                                                                                                                                                       | Seite (Route)                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Übersicht                 | Studienstand (ECTS Ist und Soll, Status Im Plan / Knapp / Kritisch), Kurslinie mit ECTS-Verlauf, „Jetzt wichtig“, nächste Fristen                                                                  | `/`                            |
| Folgen-Check              | Vergleich von „antreten und bestehen“, „antreten und nicht bestehen“ und „abmelden“ mit Studienstand, Meilensteinen, Abschlusssemester und Folgen samt Quelle; simulierte Abmeldung mit Rückgängig | `/entscheidung/:examId`        |
| Studienverlauf            | Semesterplan bis zum Abschluss, Was-wäre-wenn durch Verschieben von Modulen (Menü oder Drag & Drop)                                                                                                | `/verlauf`                     |
| Module & Noten            | Modulliste, Notenschnitt, Moduldetails mit Notizen, Kurs-Links und Prüfungsvorleistungen                                                                                                           | `/module`, `/module/:moduleId` |
| Fristen                   | Fristen aller Kanäle und eigene Termine als Liste oder Kalender, ICS-Export                                                                                                                        | `/fristen`                     |
| Postfach                  | Mitteilungen der vier Kanäle, gefiltert und mit Gelesenstatus                                                                                                                                      | `/postfach`                    |
| Assistent                 | Fragen zur Prüfungsordnung, Antworten aus einem Katalog mit Quelle, „Für dich heißt das“ und zuständiger Stelle; Fenster unten rechts und eigene Seite                                             | `/assistent`                   |
| Anlaufstellen             | Zuständigkeiten, Kontakt, Sprechzeiten                                                                                                                                                             | `/anlaufstellen`               |
| Einstellungen, Onboarding | Kanäle verbinden und trennen, Hinweis-Stil, Benachrichtigungen, Profil, Demo zurücksetzen; Einstieg mit Tour                                                                                       | `/einstellungen`, `/start`     |

**Was StudiCompass nicht ist.** Kein Produktivsystem: alle Hochschulsysteme sind simuliert, es gibt keine Konten, keine Server-Komponente und keine Requests an fremde Server. Die Abmeldung ist eine Simulation im Browser. Der Assistent ist kein Sprachmodell.

### 1.2 Qualitätsziele

Fünf Qualitätsziele mit Vorrang, formuliert als prüfbare Szenarien nach Bass/Clements/Kazman (Architektur I). Weitere Qualitätsszenarien stehen in [Abschnitt 10](#10-qualitätsanforderungen).

| Nr.  | Qualitätsziel (ISO/IEC 25010)                                            | Motivation                                                                                                                                                                                                                 |
| ---- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| QZ-1 | **Richtigkeit und Nachvollziehbarkeit der Regeln** (funktionale Eignung) | Eine falsche Aussage zur Prüfungsordnung kann zu einer schlechten Entscheidung führen. Vertrauen entsteht nur, wenn jede Aussage belegt ist.                                                                               |
| QZ-2 | **Verständlichkeit** (Benutzbarkeit)                                     | Kernnutzen ist, die Folgen einer Entscheidung _vorher_ zu erkennen, auch unter Zeitdruck am Abend vor der Frist.                                                                                                           |
| QZ-3 | **Barrierefreiheit** (Benutzbarkeit)                                     | Eine Hochschulanwendung muss für alle Studierenden bedienbar sein.                                                                                                                                                         |
| QZ-4 | **Änderbarkeit der Kanäle** (Wartbarkeit)                                | Echte Systeme würden sich technisch stark unterscheiden und einzeln angebunden, wenn überhaupt; Moodle und Mail wurden am 25.12.2026 verworfen (ADR 0010, 0011). Ein Wechsel soll Oberfläche und Fachlogik nicht berühren. |
| QZ-5 | **Testbarkeit der Fachlogik** (Wartbarkeit)                              | Die Fachlogik wird mit KI-Assistenz geschrieben; ob sie stimmt, entscheiden Tests mit einem Orakel aus der StuPO, nicht der erzeugte Code.                                                                                 |

**Szenarien**

| Nr.  | Quelle                                                      | Stimulus                                                                            | Artefakt                   | Umgebung                    | Antwort                                                                              | Antwortmaß                                                                                   | geprüft durch                                                                                                                                                                                    |
| ---- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------- | --------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| QZ-1 | Studierende                                                 | liest eine Folge im Folgen-Check                                                    | Folgen-Check, Regelwerk    | Normalbetrieb               | Folge nennt die Regel mit Dokument und Paragraph; eigene Rechenregeln als „Beispiel“ | 100 % der Regeln; keine Folge ohne Regel-ID                                                  | `src/data/data.test.ts`, `ConsequenceItem`, Review                                                                                                                                               |
| QZ-2 | Studierende aus der Zielgruppe, ohne Vorwissen über die App | soll entscheiden, ob eine Abmeldung harmlos ist                                     | Übersicht und Folgen-Check | erste Nutzung               | erkennt, ob und welcher Meilenstein sich verschiebt                                  | 4 von 5 Testpersonen benennen die Folge ohne Hilfe richtig                                   | Usability-Test mit Externen; Leitfaden liegt vor ([usability-test.md](../usability-test.md)), nicht durchgeführt (siehe [11](#11-risiken-und-technische-schulden))                               |
| QZ-3 | Studierende ohne Maus                                       | führt den Kernablauf aus                                                            | gesamte Oberfläche         | Desktop und 390 px          | alle Schritte per Tastatur erreichbar, Fokus sichtbar                                | Kernablauf vollständig per Tastatur; Textkontrast ≥ 4,5:1, informationstragende Grafik ≥ 3:1 | `e2e/hero-flow.e2e.ts` („by keyboard only“), `tokens.test.ts`                                                                                                                                    |
| QZ-4 | Entwicklung                                                 | ein Kanal (z. B. Moodle) wird von Beispieldaten auf eine echte Anbindung umgestellt | Services, Store            | Entwicklungszeit            | neue Implementierung der Kanal-Schnittstelle; Oberfläche und Fachlogik unverändert   | keine Änderung außerhalb von `src/services` und der Store-Erzeugung                          | Struktur (ADR [0001](../adr/0001-service-interface-je-kanal.md)); belegt durch den späteren Moodle-Adapter (`archive/v1.1.0`, PR #53: Services, Store-Erzeugung, Einstellungen; keine Fachlogik) |
| QZ-5 | Entwicklung, CI                                             | führt die Unit-Tests aus                                                            | `src/domain`               | beliebiges Datum, ohne Netz | Tests laufen deterministisch                                                         | Ergebnis unabhängig von Datum, Zeitzone und Netz; Fachlogik vollständig unit-getestet        | Vitest, `DEMO_NOW`, Architekturtest, Überdeckungsschwelle, Mutationstest mit Stryker (siehe [Testkonzept](../testkonzept.md))                                                                    |

### 1.3 Stakeholder

| Rolle                                                             | Erwartung an die Architektur und ihre Dokumentation                                           |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Studierende (Persona Niklas)                                      | verlässliche, belegte Aussagen; schnell; funktioniert am Laptop und im schmalen Handy-Browser |
| Dozent und Prüfer (SE2)                                           | nachvollziehbarer Entwurf, begründete Entscheidungen, Bezug auf die Inhalte der Vorlesung     |
| Entwickler (Einzelarbeit in Teil 2)                               | klare Regeln, wo etwas hingehört; schnelle, verlässliche Tests                                |
| KI-Assistent als Umsetzer                                         | kennt Ziele und Entscheidungen nur, wenn sie im Repository stehen (CLAUDE.md, arc42, ADRs)    |
| Hochschul-IT (im echten Betrieb)                                  | Anbindung an POS, Moodle, Mail, Website; Datenschutz; Betrieb                                 |
| Zuständige Stellen (Prüfungsamt, Studiendekanat, Praktikantenamt) | korrekte Wiedergabe der Regeln; Anfragen mit allen nötigen Angaben                            |

---

## 2 Randbedingungen

### 2.1 Technische Randbedingungen

| Randbedingung                   | Erläuterung                                                                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Läuft vollständig im Browser    | Keine Server-Komponente, keine Datenbank, keine Authentifizierung; statisches Hosting auf Vercel ([ADR 0004](../adr/0004-kein-eigenes-backend.md))                           |
| Keine Requests an fremde Server | Auch Schriften liegen lokal (Fontsource); End-to-End-Test prüft, dass die Seite auf ihrer Herkunft bleibt                                                                    |
| Dummy-Daten                     | Alle Hochschulsysteme simuliert; Noten, Termine, Mails und Kontaktdaten erfunden; Regeln aus der StuPO Bachelor (Fassung ab 01.09.2026) und Module aus dem Modulhandbuch UIB |
| Fester Zeitpunkt                | „Jetzt“ ist `DEMO_NOW` (Montag, 25.01.2027, 19:30 Uhr, Europe/Berlin), nie die Systemzeit ([ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md))                              |
| Stack                           | Vite, React, TypeScript (strict), React Router, Tailwind CSS, shadcn/ui (Radix), Zustand, Recharts, date-fns, Vitest, Playwright                                             |
| Browser                         | aktuelle Chrome, Firefox, Safari, Edge; Desktop zuerst, Kernablauf ab 320 px Breite                                                                                          |

### 2.2 Organisatorische Randbedingungen

| Randbedingung            | Erläuterung                                                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lehrprojekt              | Teil 1 als Vierergruppe bis zur Präsentation am 13.11.2026; in Teil 2 Übungen, Code und Dokumentation in Einzelarbeit, ausgehend von `v1.0.0`; das abgegebene PDF gemeinsam als Gruppe |
| KI-gestützte Entwicklung | Code entsteht überwiegend mit Claude Code; Abnahme und Verantwortung beim Menschen                                                                                                     |
| Kosten                   | keine laufenden Kosten: kostenloses Hosting, keine bezahlten Dienste                                                                                                                   |
| Öffentliches Repository  | MIT-Lizenz für den Code; keine fremden Designs, keine echten Nutzerdaten, keine Geheimnisse im Repository                                                                              |
| Prozess                  | Branch und PR je Änderung, Prüf-Gate `npm run check`, CI mit `check` und `e2e`, [Definition of Done](../definition-of-done.md)                                                         |

### 2.3 Konventionen

- Code, Bezeichner und Commits englisch; Oberfläche deutsch mit Du-Ansprache; Dokumentation deutsch.
- Architektur- und Gestaltungsregeln in [CLAUDE.md](../../CLAUDE.md), unter anderem: Farben nur über Tokens, Status immer als Icon, Text und Farbe, jede Regel mit Quelle, keine Nachbildung echter POS- oder Moodle-Oberflächen.
- Diagramme als PlantUML ([Anleitung](../diagramme/README.md)), Entscheidungen als ADR nach Nygard ([Verzeichnis](../adr/README.md)). Jedes Dokument liegt zusätzlich als PDF daneben ([technische Dokumentation](../TECHNIK.md#dokumentation-als-pdf)).

---

## 3 Kontextabgrenzung

### 3.1 Fachlicher Kontext

![Fachlicher Kontext](../diagramme/architektur/kontext-fachlich.svg)

Quelle: [`kontext-fachlich.puml`](../diagramme/architektur/kontext-fachlich.puml)

| Kommunikationspartner    | Eingabe an StudiCompass                                                                                                                  | Ausgabe von StudiCompass                                                                                                  | im Prototyp           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Studierende              | Fragen, Entscheidungen (simulierte Abmeldung, „Ich trete an“), Verschiebungen im Plan, eigene Termine, Notizen, Einstellungen            | Studienstand, Status, Prognose, Folgen mit Quelle, Antworten, gebündelte Mitteilungen, ICS-Dateien, vorbereitete Anfragen | real                  |
| POS (Prüfungsverwaltung) | Studiengang, Studierendendaten, Module mit ECTS und Angebot, Prüfungen mit Status, Note, Versuch und Abmeldefrist; Mitteilungen, Fristen | keine (nur lesend)                                                                                                        | Mock                  |
| Moodle                   | Kursfortschritt, Prüfungsvorleistungen, Mitteilungen, Fristen                                                                            | keine                                                                                                                     | Mock                  |
| Hochschul-Mail           | Mails mit Absender, Betreff, Datum                                                                                                       | keine                                                                                                                     | Mock                  |
| Hochschul-Website        | Mitteilungen, allgemeine Fristen, Benachrichtigungen                                                                                     | keine                                                                                                                     | Mock                  |
| StuPO und Modulhandbuch  | Regeln mit Paragraph, Parameter (z. B. höchstens drei Versuche), Angebotsturnus der Module                                               | keine                                                                                                                     | als Daten eingepflegt |
| Zuständige Stellen       | Kontakt und Sprechzeiten                                                                                                                 | vorbereitete Anfrage (die Studierende selbst verschicken)                                                                 | Beispieldaten         |

### 3.2 Technischer Kontext

![Container und technischer Kontext](../diagramme/architektur/container.svg)

Quelle: [`container.puml`](../diagramme/architektur/container.puml)

| Kanal                           | Technik im Prototyp                                                                     | Technik im echten Betrieb (Ausblick, nicht gebaut)                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Browser ↔ StudiCompass          | HTTPS, statische Dateien von Vercel; SPA-Rewrite für Direktlinks                        | unverändert                                                                                                                        |
| StudiCompass ↔ lokaler Speicher | `localStorage`, JSON über Zustand `persist`, Schlüssel `studicompass:demo`, versioniert | unverändert, ergänzt um serverseitige Daten                                                                                        |
| StudiCompass ↔ POS              | Mock-Service `pos` mit 500 ms Latenz                                                    | offen: POS bietet keine bekannte öffentliche Schnittstelle; Zugriff nur über die Hochschul-IT oder einen serverseitigen Vermittler |
| StudiCompass ↔ Moodle           | Mock-Service `moodle`                                                                   | Moodle-Webservices (REST, Token des Nutzers)                                                                                       |
| StudiCompass ↔ Mail             | Mock-Service `mail`                                                                     | IMAP über einen serverseitigen Vermittler, nur lesend                                                                              |
| StudiCompass ↔ Website          | Mock-Service `website`                                                                  | Feeds oder Auslesen der Website                                                                                                    |
| Entwicklung ↔ Betrieb           | GitHub (Repository, Actions) → Vercel (Build, Deployment)                               | unverändert                                                                                                                        |

Die Spalte „echter Betrieb“ ist eine Einschätzung, keine Zusage. Sie zeigt, warum jeder Kanal hinter einer eigenen Schnittstelle liegt ([ADR 0001](../adr/0001-service-interface-je-kanal.md)): Die Anbindungen werden sich technisch stark unterscheiden.

---

## 4 Lösungsstrategie

| Qualitätsziel oder Randbedingung        | Lösungsansatz                                                                                                                                                                     | Details                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| QZ-1 Richtigkeit, Nachvollziehbarkeit   | Regeln als Daten mit Quelle (`Rule`, `Citation`: Dokument, Paragraph, `verified`); Folgen tragen eine Regel-ID; Quellen als Fußzeile jeder Karte (`CitationList`)                 | [8.3](#83-quellenpflicht), `src/data/rules.ts`                                                            |
| QZ-2 Verständlichkeit                   | Ein Kernablauf im Zentrum (Übersicht → Folgen-Check → simulierte Abmeldung → Übersicht → Rückgängig); Warnung nur, wenn eine Sonderregel greift; Optionen zeigen nur Unterschiede | [6.1](#61-folgen-check-und-simulierte-abmeldung-die-geforderte-sicht), `src/domain/decision.ts`           |
| QZ-3 Barrierefreiheit                   | semantisches HTML, Radix-Komponenten, zentraler Fokusring, Kontraste per Test, reduzierte Bewegung                                                                                | [8.7](#87-barrierefreiheit)                                                                               |
| QZ-4 Änderbarkeit der Kanäle            | Schichtenarchitektur mit einer Schnittstelle je Kanal; Store bekommt die Services von außen (Dependency Injection, `createDemoStore(services)`)                                   | [ADR 0001](../adr/0001-service-interface-je-kanal.md), [5.1](#51-ebene-1-whitebox-studicompass)           |
| QZ-5 Testbarkeit                        | reine Fachlogik ohne React und Seiteneffekte; Zeit als Wert (`DEMO_NOW`); Mocks als Testdoubles                                                                                   | [ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md), [ADR 0005](../adr/0005-reine-fachlogik-in-domain.md) |
| keine Server-Komponente                 | Single-Page-App, Zustand im Browser, statisches Hosting                                                                                                                           | [ADR 0004](../adr/0004-kein-eigenes-backend.md)                                                           |
| Assistent ohne Erfindungen              | deterministischer Abgleich mit einem Antwortkatalog statt Sprachmodell                                                                                                            | [ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)                                                   |
| Entscheidungen ohne Folgen ausprobieren | simulierte Aktionen ändern nur den Store, mit Snapshot für Rückgängig                                                                                                             | [ADR 0006](../adr/0006-simulation-mit-snapshot.md)                                                        |

**Architekturmuster.** StudiCompass ist ein **Schichtenmodell** (Architektur II): Oberfläche → Store/Selektoren → Fachlogik; Store → Services → Daten. Jede Schicht nutzt nur die darunterliegende, es gibt keine Zyklen. Innerhalb der Oberfläche entspricht das Zusammenspiel von Store und Komponenten dem **Beobachter**-Muster aus der MVC-Familie: Komponenten melden sich über `useDemoStore(selector)` am Store an und werden bei Änderungen neu gezeichnet; die Fachlogik kennt die Oberfläche nicht. Die Kanäle sind über **Dependency Inversion** angebunden: Der Store hängt von den Schnittstellen in `src/services/types.ts` ab, nicht von den Mocks.

---

## 5 Bausteinsicht

### 5.1 Ebene 1: Whitebox StudiCompass

![Bausteinsicht Ebene 1](../diagramme/architektur/bausteine-ebene1.svg)

Quelle: [`bausteine-ebene1.puml`](../diagramme/architektur/bausteine-ebene1.puml)

**Begründung des Schnitts.** Die Bausteine folgen dem Geheimnisprinzip (Parnas 1972, Architektur I): Jeder verbirgt eine Entscheidung, die sich ändern kann. Was sich gemeinsam ändert, liegt zusammen (hohe Kohäsion), die Abhängigkeiten zeigen nur nach unten (geringe Kopplung, keine Zyklen). Die Regel ist in CLAUDE.md festgehalten und wird durch einen Architekturtest geprüft ([Testkonzept](../testkonzept.md)).

**Enthaltene Bausteine (Blackbox-Beschreibungen)**

| Baustein                    | Verantwortung                                                                                                                                                 | Schnittstelle                                                                                                                                                                       | Geheimnis (verborgene Entscheidung)                                                                                                               | Ablage                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| app                         | Routing, App-Rahmen, Provider (Motion, Toaster, Tooltips), Start des Ladens                                                                                   | Routen-Tabelle, `App`                                                                                                                                                               | Routenstruktur, welche Seiten nachgeladen werden                                                                                                  | `src/app`                                                           |
| features                    | je Bereich eine Seite mit Teilkomponenten                                                                                                                     | React-Komponenten je Route                                                                                                                                                          | Aufbau und Wortlaut der einzelnen Seiten                                                                                                          | `src/features/*`                                                    |
| components                  | gemeinsame Bausteine der Oberfläche: Status, Quellen, Lade- und Fehlerzustände, Layout, generierte shadcn-Komponenten                                         | React-Komponenten                                                                                                                                                                   | Gestaltung (Tokens, Typografie, Fokus)                                                                                                            | `src/components/common`, `layout`, `ui`                             |
| store                       | Zustand der Anwendung: geladene Daten je Service mit Ladezustand, Einstellungen, Simulationen, eigene Einträge; Persistenz; abgeleitete Werte über Selektoren | `createDemoStore(services, storage)`, Aktionen (`hydrate`, `retry`, `withdrawExam`, `undo`, …), Selektoren (`selectProgress`, `selectDecision`, …)                                  | wie und wo der Zustand gespeichert und migriert wird; wie aus Rohdaten der akademische Zustand entsteht                                           | `src/store` (Ebene 2 in [5.3](#53-ebene-2-whitebox-store))          |
| domain                      | Fachlogik: Studienstand, Regeln, Prognose bis zum Abschluss, Folgen-Check, Notenschnitt, Abgleich von Fragen mit dem Katalog                                  | reine Funktionen (`projectPlan`, `compareDecision`, `trafficLight`, `earnedEcts`, `matchAssistant`, …), Regelkonstanten, Kanalliste (`channels.ts`) und das Fachmodell (`types.ts`) | die Auslegung der StuPO als Rechenregeln, mit den Zahlen jeder Regel an einer Stelle ([ADR 0007](../adr/0007-regelparameter-in-der-fachlogik.md)) | `src/domain`                                                        |
| services                    | Schnittstelle je Kanal und für Regelwerk und Assistent                                                                                                        | `Services` mit `pos`, `moodle`, `mail`, `website`, `rules`, `assistant`, je `load(): Promise<…>`; Liste `SERVICE_KEYS`                                                              | woher die Daten eines Kanals kommen                                                                                                               | `src/services/types.ts`                                             |
| services/mock               | Implementierung aller Services mit Beispieldaten, Latenz und optionalem Fehler                                                                                | `createMockServices(options)`                                                                                                                                                       | dass die Daten erfunden sind; Latenz und Fehlerfälle                                                                                              | `src/services/mock`                                                 |
| composition                 | setzt den Store der App mit den Services zusammen, im Prototyp mit den Mocks                                                                                  | `demoStore`, `useDemoStore(selector)`                                                                                                                                               | welche Implementierung der Kanäle läuft                                                                                                           | `src/composition.ts`                                                |
| data: Regelwerk und Inhalte | Studiengang, 30 Module, 16 Regeln, Anlaufstellen, Antwortkatalog; bleiben im Betrieb                                                                          | exportierte Konstanten                                                                                                                                                              | Fassung von StuPO und Modulhandbuch                                                                                                               | `src/data`: `program`, `modules`, `rules`, `offices`, `assistant-*` |
| data: Beispieldaten         | Prüfungen, Postfach, Fristen, Benachrichtigungen, Fortschritt in Moodle; nur im Prototyp                                                                      | exportierte Konstanten                                                                                                                                                              | Inhalt der Demo                                                                                                                                   | `src/data`                                                          |
| config                      | feste Werte der Demo                                                                                                                                          | `APP_NAME`, `DEMO_NOW`, `DEMO_TIME_ZONE`, `LATENCY_MS`, `FLAGS`, `DATA_VERSION`                                                                                                     | Zeitpunkt, Latenz, Version der Beispieldaten                                                                                                      | `src/config/demo.ts`                                                |
| lib                         | Hilfsfunktionen ohne Fachbezug: Datum und Zeitzone, Formatierung, ICS, URL-Prüfung                                                                            | Funktionen                                                                                                                                                                          | Formate                                                                                                                                           | `src/lib`                                                           |

**Wichtige Schnittstellen**

| Schnittstelle                          | zwischen                                      | Art                                                                                                    |
| -------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Services` (`src/services/types.ts`)   | store → services                              | TypeScript-Interface, je Service `load(): Promise<Daten>`                                              |
| `useDemoStore(selector)`               | features/components → store, über composition | Hook, Beobachter: Komponente zeichnet neu, wenn sich der ausgewählte Wert ändert                       |
| Selektoren (`src/store/*selectors.ts`) | features → store                              | reine, memoisierte Funktionen auf dem Zustand; liefern bei unverändertem Zustand dieselbe Referenz     |
| Fachmodell (`src/domain/types.ts`)     | alle                                          | Typen: `Module`, `ExamRecord`, `Rule`, `Citation`, `AcademicState`, `Projection`, `DecisionOutcome`, … |
| `localStorage`                         | store → Browser                               | JSON, Schlüssel `studicompass:demo`, Version `DATA_VERSION`                                            |

### 5.2 Ebene 2: Whitebox domain

Die Fachlogik ist der riskanteste und am häufigsten geänderte Baustein (drei Überarbeitungen der Regeln in Teil 1). Deshalb, und nur deshalb, wird er eine Ebene tiefer gezeigt (Architektur III).

![Bausteinsicht Ebene 2 domain](../diagramme/architektur/bausteine-ebene2-domain.svg)

Quelle: [`bausteine-ebene2-domain.puml`](../diagramme/architektur/bausteine-ebene2-domain.puml)

| Modul                | Verantwortung                                                                                                                                                        | Regeln                                      | wichtigste Funktionen                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `terms`              | Rechnen mit Semestern                                                                                                                                                | DR-4                                        | `next`, `compare`, `semesterNumber`, `nextOffering`, `format`                               |
| `progress`           | bestandene Prüfungen, ECTS Ist und Soll, genutzte Versuche, offene Grundstudiumsprüfungen                                                                            | DR-1, DR-2, DR-5, DR-6, DR-7, DR-8          | `isPassedExam`, `earnedEcts`, `targetEcts`, `usedAttempts`, `openFoundationModules`         |
| `rules`              | Ampel aus ECTS-Rückstand, Meilensteinverschiebung und offenen Grundstudiumsprüfungen; Zahlen der Regeln; nächstes Angebot                                            | DR-3, DR-4, DR-7, DR-8                      | `trafficLight`, `nextOfferingTerm`, `TRAFFIC_LIGHT_RULE`, `FOUNDATION_RULE`, `ATTEMPT_RULE` |
| `channels`           | die vier Kanäle und ihre Namen, als einzige Liste; daraus `Channel`, `SERVICE_KEYS`, Einstellungen und Postfach                                                      | –                                           | `CHANNELS`, `CHANNEL_LABELS`, `isChannel`                                                   |
| `projection`         | Semesterplan bis zum Abschluss: setzt die drei Teilberechnungen zusammen, rechnet ECTS, Ampel und Abschluss je Semester; gesperrte Prognose; erlaubte Verschiebungen | DR-4, DR-8                                  | `projectPlan`, `allowedMoveTerms`                                                           |
| `plan-placement`     | Verschiebungen prüfen; erster Platz jedes Moduls, bevor Meilensteine etwas verschieben                                                                               | DR-4, DR-15                                 | `placeModules`                                                                              |
| `plan-milestones`    | Projekt, Praxissemester und alles danach auf die Semester legen, die ihre Voraussetzungen erlauben                                                                   | DR-4, DR-6, DR-11                           | `scheduleMilestones`, `termIn`                                                              |
| `plan-consequences`  | was ein Plan und eine Änderung am Plan bedeuten, mit Text, Schwere und Regel                                                                                         | DR-1, DR-4, DR-6, DR-7, DR-10, DR-11, DR-12 | `planConsequences`, `overrideConsequences`, `severityOrder`                                 |
| `plan-terms`         | gemeinsame Semesterrechnung der Planung                                                                                                                              | DR-4, DR-15                                 | `curriculumTerm`, `isOfferedIn`, `offeredAtOrAfter`, `latest`                               |
| `decision`           | Folgen-Check: Optionen im Vergleich zur Ausgangslage; Entscheidung, ob „Jetzt wichtig“                                                                               | DR-5, DR-8, DR-15                           | `compareDecision`, `hasSpecialRuleImpact`                                                   |
| `withdrawal`         | ob eine Abmeldung zu einem Zeitpunkt noch möglich ist; einzige Stelle dieser Regel                                                                                   | DR-5, DR-15                                 | `canWithdraw`                                                                               |
| `grades`             | ECTS-gewichteter Notenschnitt, abgeschnitten auf eine Nachkommastelle                                                                                                | DR-9                                        | `gradeAverage`                                                                              |
| `load`               | Belastungsgrenze je Semester abhängig vom Nebenjob (eigene Rechenregel)                                                                                              | DR-10                                       | `loadLimit`                                                                                 |
| `coursework`         | Zulassung zur Prüfung aus Prüfungsvorleistungen (nur Anzeige)                                                                                                        | DR-13                                       | `examAdmission`                                                                             |
| `milestones`         | welche Module zu welchem Meilenstein gehören                                                                                                                         | DR-6, DR-11, DR-12                          | Typen und Zuordnung                                                                         |
| `assistant-matching` | Frage normalisieren, Sonderfälle erkennen, Katalogeintrag bestimmen, Vorschläge                                                                                      | –                                           | `matchAssistant`, `suggestQuestions`, `isSpecialCase`                                       |
| `types`              | Fachmodell                                                                                                                                                           | –                                           | Typen                                                                                       |

### 5.3 Ebene 2: Whitebox store

Der Store war in `v1.0.0` eine Fabrik mit 781 Zeilen und sechs Verantwortungen ([Architektur-Übung 2](../uebungen/architektur.md#2-architektur-ii-einen-entwurf-prüfen)). Seit dem 12.12.2026 ist er nach dem dort entworfenen Muster in Slices geteilt, je Verantwortung eine; das Verhalten ist unverändert (alle Store-, Seiten- und Systemtests bestehen ohne Änderung). Er wird eine Ebene tiefer gezeigt, weil er der Baustein mit den meisten Abhängigkeiten ist.

![Bausteinsicht Ebene 2 store](../diagramme/architektur/store-slices.svg)

Quelle: [`store-slices.puml`](../diagramme/architektur/store-slices.puml)

| Modul                   | Verantwortung                                                                                                                                                                                                   | Grund zur Änderung                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `demo-store.ts`         | setzt die Slices zusammen, `persist` mit Version und Migration, `resetDemo` über alle Slices                                                                                                                    | neue Slice, neue Version der Beispieldaten |
| `state.ts`              | Typ `DemoState` und seine Teile; von Slices und Selektoren genutzt, ohne die Fabrik zu kennen                                                                                                                   | neuer Zustand oder neue Aktion             |
| `slices/resources.ts`   | Laden je Service mit Ladezustand, Wiederholung, Schutz vor überholten Antworten, Kanäle verbinden                                                                                                               | Anbindung der Kanäle                       |
| `slices/simulation.ts`  | Abmeldung, „Ich trete an“, Snapshot und Rückgängig, Was-wäre-wenn                                                                                                                                               | Fachlichkeit des Folgen-Checks             |
| `slices/assistant.ts`   | Gesprächsverlauf, Verzögerung, Antwort aus dem Katalog                                                                                                                                                          | Gestaltung des Assistenten                 |
| `slices/preferences.ts` | Lesestatus, Hinweise, Ton, Profil, Onboarding                                                                                                                                                                   | Einstellungen und Nutzerforschung          |
| `slices/own-entries.ts` | Notizen, Kurs-Links, Moodle-Adressen, Prüfungsvorleistungen, eigene Termine                                                                                                                                     | Bereiche Module und Fristen                |
| `persistence.ts`        | Standardwerte, Einlesen gespeicherter Stände mit Prüfung jedes Felds, sicherer Speicherzugriff                                                                                                                  | Format der gespeicherten Stände            |
| `validation.ts`         | Grenzen und Prüfungen für eigene Einträge und Profil                                                                                                                                                            | Regeln für Eingaben                        |
| `selectors.ts`          | Studienstand, Fortschritt, Prognose, Regeln; Grundlage der übrigen Selektoren                                                                                                                                   | was die Oberfläche zeigt                   |
| `*-selectors.ts`        | abgeleitete Werte je Bereich: Fristen (`deadline`), Folgen-Check (`decision`), Benachrichtigungen (`notification`), Studienverlauf (`timeline`), Postfach (`inbox`), Module (`module`), Assistent (`assistant`) | was der jeweilige Bereich zeigt            |
| `memoize.ts`            | ein Ergebnis je Zustand, damit Selektoren dieselbe Referenz liefern                                                                                                                                             | –                                          |

**Abweichung vom Entwurf.** Der Entwurf der Übung sah vor, auch „jetzt“ und die Verzögerung des Assistenten zu übergeben. „Jetzt“ bleibt `DEMO_NOW`: Die Selektoren lesen dieselbe Konstante, und eine nur dem Store übergebene Uhr hätte zwei Zeitquellen geschaffen, die in Tests auseinanderlaufen können ([ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md), „Erfahrungen“). Die Verzögerung bleibt fest; Tests nutzen dafür Fake-Timer.

---

## 6 Laufzeitsicht

Ausgewählt nach Bedeutung für die Architektur (arc42, Abschnitt 6): der wichtigste Ablauf (6.1) und der Ablauf an der kritischen Schnittstelle nach außen mit seinen Fehlerfällen (6.2).

### 6.1 Folgen-Check und simulierte Abmeldung (die geforderte Sicht)

**Frage, die die Sicht beantwortet:** Wie wirken Oberfläche, Store und Fachlogik zusammen, wenn Studierende vor einer Abmeldung die Folgen prüfen, die Abmeldung simulieren und wieder zurücknehmen?

![Laufzeitsicht Folgen-Check](../diagramme/architektur/laufzeit-folgen-check.svg)

Quelle: [`laufzeit-folgen-check.puml`](../diagramme/architektur/laufzeit-folgen-check.puml)

**Ablauf im Beispiel der Persona.** Niklas ist für Programmierung 2 angemeldet, die Abmeldefrist läuft noch. Die Übersicht zeigt unter „Jetzt wichtig“ einen Hinweis, weil `hasSpecialRuleImpact` für die Abmeldung eine kritische Folge findet: Ohne Programmierung 2 fehlt die Bachelorvorprüfung, das Unternehmensinformatikprojekt setzt sie voraus (StuPO § 56 Abs. 2) und läuft nur im Sommer. Der Folgen-Check zeigt drei Optionen; bei der Abmeldung verschiebt sich das Projekt von SS 2027 auf SS 2028, der Status wird „Kritisch“. Nach der simulierten Abmeldung zeigt die Übersicht diesen Zustand, bis Niklas „Rückgängig“ wählt.

**Bemerkenswert an diesem Ablauf**

| Abschnitt im Diagramm                                     | Architekturbezug                                                                                                                                                                                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| „Einstieg“, „Vergleich“, Ende der „Simulierten Abmeldung“ | Die gesamte Berechnung ist reine Fachlogik: dieselbe Funktion `projectPlan` rechnet die Ausgangslage, jede Option und den Zustand nach der Simulation. Damit sind Übersicht, Folgen-Check und Studienverlauf zwangsläufig konsistent.                            |
| „Vergleich der Optionen“, Schleife                        | „Nur Unterschiede zeigen“ ist eine Entscheidung der Fachlogik (`decision.ts`), nicht der Oberfläche; sie ist unit-getestet.                                                                                                                                      |
| „Simulierte Abmeldung“                                    | Die Simulation ändert nur den Store (zwei ID-Listen) und speichert vorher einen Snapshot ([ADR 0006](../adr/0006-simulation-mit-snapshot.md)). Prüfungen selbst werden nicht verändert; die Abmeldung wird beim Ableiten des akademischen Zustands eingerechnet. |
| „Simulierte Abmeldung“, Prüfung im Store                  | Die Frist wird gegen `DEMO_NOW` geprüft, nicht gegen die Systemzeit ([ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md)).                                                                                                                                       |
| „Rückgängig“                                              | `selectUndoableExamId` stellt sicher, dass „Rückgängig“ nur die eine Entscheidung zurücknimmt, die seit dem Snapshot getroffen wurde.                                                                                                                            |

**Fehler- und Randfälle**

| Fall                                                                     | Verhalten                                                                                           |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Prüfung nicht angemeldet oder nicht im laufenden Semester                | `compareDecision` wirft `RangeError` mit deutschem Text; die Seite zeigt einen Leerzustand          |
| bereits drei Versuche genutzt                                            | `compareDecision` wirft `RangeError` („Es sind bereits drei Prüfungsversuche genutzt.“)             |
| Wiederholungsprüfung ohne Abmeldefrist (Anmeldung von Amts wegen, DR-15) | Option „abmelden“ entfällt                                                                          |
| Abmeldefrist abgelaufen                                                  | Option „abmelden“ entfällt im Vergleich, `withdrawExam` liefert `false`; beide fragen `canWithdraw` |
| POS-Daten noch nicht geladen oder Fehler                                 | `ResourceBoundary` zeigt Skelett bzw. Fehlerzustand mit Wiederholung (siehe 6.2)                    |

### 6.2 Kanäle laden, Ausfall und Wiederholung

**Frage:** Was passiert beim Start, und wie verhält sich die Oberfläche, wenn ein Kanal nicht liefert?

![Laufzeitsicht Laden](../diagramme/architektur/laufzeit-laden.svg)

Quelle: [`laufzeit-laden.puml`](../diagramme/architektur/laufzeit-laden.puml)

Die sechs Services laden unabhängig voneinander. Fällt einer aus, zeigt nur der betroffene Bereich einen Fehler mit „erneut laden“ (Qualitätsszenario QS-4). Ein Zähler je Service verwirft Antworten älterer Anfragen, wenn inzwischen eine neuere gestartet wurde oder die Demo zurückgesetzt wurde.

---

## 7 Verteilungssicht

StudiCompass läuft auf einem einzigen Ausführungsknoten, dem Browser. arc42 und die Vorlesung erlauben, die Verteilungssicht dann wegzulassen; sie steht hier trotzdem, weil sie zeigt, dass kein Server-Code zur Laufzeit existiert, und weil der Weg vom Commit in die Produktion Teil der Qualitätssicherung ist.

![Verteilungssicht](../diagramme/architektur/verteilung.svg)

Quelle: [`verteilung.puml`](../diagramme/architektur/verteilung.puml)

| Knoten               | Artefakte                                                                                                                                                                                                          | Bemerkung                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Browser              | `index.html`, JS-Chunks (React-Vendor, App, nachgeladen: alle Seiten außer Übersicht, Folgen-Check, Onboarding und Rahmen des Assistenten, dazu Assistenten-Chat und ECTS-Verlauf), CSS, Schriften; `localStorage` | einziger Laufzeitknoten                                            |
| Vercel Edge-Netzwerk | `dist/` aus `vite build`, `vercel.json` (SPA-Rewrite, Sicherheits-Header), `public/praesentation/`                                                                                                                 | Produktion aus `main`, Preview je Branch                           |
| Vercel Build         | `npm run build`                                                                                                                                                                                                    | bei jedem Push                                                     |
| GitHub Actions       | `npm run check`, `npm run e2e` (Chrome auf `ubuntu-latest`), Sicherheitsprüfungen (gitleaks, `npm audit`, CodeQL)                                                                                                  | bei jedem PR und auf `main`; Sicherheitsprüfungen auch wöchentlich |

---

## 8 Querschnittliche Konzepte

### 8.1 Zeit

„Jetzt“ ist ausschließlich `DEMO_NOW` aus `src/config/demo.ts`. Weder Komponenten noch Fachlogik rufen `new Date()` ohne Argument oder `Date.now()` auf; Datumswerte werden in der Zeitzone `Europe/Berlin` angezeigt (`DEMO_TIME_ZONE`, `src/lib/zoned-time.ts`). Das macht Demo und Tests reproduzierbar und erlaubt, die Abmeldefrist für die Präsentation in der Zukunft zu halten. Begründung: [ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md); geprüft durch den Architekturtest.

### 8.2 Persistenz und Migration

Der Store speichert über Zustand `persist` nur, was Nutzende geändert haben: Einstellungen, verbundene Kanäle, simulierte Entscheidungen samt Snapshot, Gelesenstatus, eigene Termine, Notizen, Kurs-Links, Prüfungsvorleistungen, Profil. Geladene Beispieldaten werden nicht gespeichert, sondern bei jedem Start neu geladen. Gespeicherte Daten werden beim Einlesen geprüft (`readPreferences`, `readOwnEntries`, Längengrenzen, Datumsformate). Ändern sich die Beispieldaten, wird `DATA_VERSION` erhöht; ältere Stände werden verworfen oder, wo festgelegt, additiv migriert. „Demo zurücksetzen“ stellt den Ausgangszustand her.

### 8.3 Quellenpflicht

Jede Aussage zu Regeln oder Fristen zeigt ihre Quelle. Regeln sind Daten (`Rule` mit `Citation`): Regeln aus der StuPO tragen Dokument, Paragraph und `verified: true`; eigene Rechenregeln der App (DR-3 Ampel, DR-10 Belastung) tragen `verified: false` und erscheinen mit dem Label „Beispiel“. Folgen (`Consequence`) verweisen über `ruleId` auf ihre Regel. Quellen stehen als Fußzeile am Ende jeder Karte oder Zeile, immer sichtbar (`CitationList`). `src/data/data.test.ts` prüft, dass jede verifizierte Regel einen Paragraphen nennt und alle Verweise auflösbar sind.

### 8.4 Lade-, Leer- und Fehlerzustände

Jeder Datenbereich hat drei Zustände. `ResourceBoundary` bekommt die Services, von denen eine Seite abhängt, und zeigt Skelett, Fehler mit Wiederholung oder den Inhalt; getrennte Kanäle erscheinen als Leerzustand. Fehlertexte sind deutsch und sagen, was zu tun ist. Fehlerfälle lassen sich mit `FLAGS.simulateErrors` oder unter `/_ui` (nur im Entwicklungs-Build) auslösen.

### 8.5 Simulation statt Aktion

Aktionen mit Folgen in echten Systemen (Abmeldung) sind Simulationen: Sie ändern nur den Store, speichern vorher einen Snapshot und sind in der Oberfläche als „simuliert“ gekennzeichnet; Übergaben an Originalsysteme erscheinen nur als neutraler Hinweis („Im echten Betrieb …“). Begründung: [ADR 0006](../adr/0006-simulation-mit-snapshot.md).

### 8.6 Neutralität der Entscheidung

Beim Folgen-Check sind „Ich trete an“ und „Abmeldung vornehmen“ visuell gleich gewichtet; gewarnt wird nur, wenn eine Sonderregel greift. Das ist eine Gestaltungsregel aus der Forschung in Teil 1 (pauschale Warnungen stumpfen ab) und ein ethischer Grundsatz: Die App informiert, sie lenkt nicht.

### 8.7 Barrierefreiheit

Semantisches HTML und Radix-Primitive (Dialoge, Menüs, Tabs mit Tastaturbedienung); zentraler Fokusring aus `globals.css` (2 px, `--ring`), den Komponenten nicht abschalten; `aria-label` an Icon-Buttons; Status immer als Icon, Text und Farbe; Bewegung nur über `transform`, `opacity`, `clip-path` und unter `prefers-reduced-motion` reduziert. Kontraste aller Token-Paare prüft `tokens.test.ts`, die Tastaturbedienung des Kernablaufs ein End-to-End-Test.

### 8.8 Gestaltung über Tokens

Farben, Schriftgrößen und Abstände kommen ausschließlich aus Design-Tokens in `src/styles/globals.css` (Identität „Kurs“: Graphit und Mandarine). Komponenten enthalten keine Hex-Werte. Einzelheiten in [TECHNIK.md](../TECHNIK.md) und CLAUDE.md.

### 8.9 Datenschutz und Sicherheit

Es gibt keine Konten, keine Passwörter und keine Requests an fremde Server; alle Daten bleiben im Browser. Eingaben (Notizen, Links, Termine, Profil) werden auf Länge, Format und erlaubte URL-Schemata geprüft (`src/lib/url.ts`, `src/lib/profile.ts`, `src/store/validation.ts`), beim Speichern und noch einmal bei jedem Laden. Text wird nie zu Markup oder Code; das prüft der Architekturtest. Als zweite, unabhängige Schicht sendet die Website eine strenge Content-Security-Policy ([ADR 0009](../adr/0009-sicherheits-header-und-csp.md)).

Das [Sicherheitskonzept](../sicherheit/sicherheitskonzept.md) beschreibt Schutzbedarf, Entwurfsprinzipien, Lieferkette und Prüfungen in der Pipeline. Im echten Betrieb kämen personenbezogene Studiendaten hinzu. Was das bedeutet, untersucht die [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md) am Beispiel der lesenden Anbindung an Moodle.

### 8.10 Testbarkeit

Die Architektur ist auf Testbarkeit ausgelegt: reine Fachlogik, Zeit als Wert, Services als austauschbare Schnittstelle (der Store nimmt Services und Speicher als Parameter), Mocks mit steuerbarer Latenz und steuerbarem Fehler. Die Schichtenregeln sind selbst ein Test (`src/architecture.test.ts`): Abhängigkeitsrichtung, nur Typen aus `services/types` in der Oberfläche, keine Importzyklen, keine Systemzeit. Ungültige Eingaben weist die Fachlogik mit `RangeError` ab ([ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md)). Das Vorgehen beschreibt das [Testkonzept](../testkonzept.md).

---

## 9 Architekturentscheidungen

Entscheidungen stehen als Architecture Decision Records nach Nygard im Verzeichnis [`docs/adr`](../adr/README.md). Überblick:

| ADR                                                         | Titel                                                                       | Status     | betrifft                                 |
| ----------------------------------------------------------- | --------------------------------------------------------------------------- | ---------- | ---------------------------------------- |
| [0001](../adr/0001-service-interface-je-kanal.md)           | Ein Service-Interface je Kanal, Mocks mit Latenz und Fehler                 | angenommen | QZ-4, QZ-5; Bausteine store, services    |
| [0002](../adr/0002-assistent-als-antwortkatalog.md)         | Assistent als Antwortkatalog statt Sprachmodell                             | angenommen | QZ-1; Baustein domain/assistant-matching |
| [0003](../adr/0003-jetzt-nur-ueber-demo-now.md)             | „Jetzt“ nur über `DEMO_NOW`                                                 | angenommen | QZ-5; Konzept 8.1                        |
| [0004](../adr/0004-kein-eigenes-backend.md)                 | Kein eigenes Backend, statische Website                                     | angenommen | Randbedingungen, Verteilung              |
| [0005](../adr/0005-reine-fachlogik-in-domain.md)            | Reine Fachlogik in `src/domain`, Schichten mit fester Richtung              | angenommen | QZ-1, QZ-5; Bausteinsicht                |
| [0006](../adr/0006-simulation-mit-snapshot.md)              | Simulierte Aktionen im Store mit Snapshot                                   | angenommen | QZ-2; Laufzeitsicht 6.1                  |
| [0007](../adr/0007-regelparameter-in-der-fachlogik.md)      | Regelparameter als Konstanten der Fachlogik, Regeldaten leiten sich ab      | angenommen | QZ-1; Baustein domain/rules, data        |
| [0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md) | Die Fachlogik weist ungültige Eingaben mit `RangeError` ab                  | angenommen | QZ-1, QZ-5; Konzept 8.10                 |
| [0009](../adr/0009-sicherheits-header-und-csp.md)           | Sicherheits-Header und eine strenge Content-Security-Policy für alle Seiten | angenommen | QS-5, QS-8; Konzept 8.9, Verteilung      |
| [0010](../adr/0010-moodle-schluessel.md)                    | Moodle-Schlüssel nur im Arbeitsspeicher, nur lesend, feste Adresse          | abgelehnt  | verworfene Anbindung; Konzept 8.9        |
| [0011](../adr/0011-verbindungsaufbau-je-kanal.md)           | Eigenes Interface für den Verbindungsaufbau                                 | abgelehnt  | QZ-4; Service-Schnittstellen             |

---

## 10 Qualitätsanforderungen

### 10.1 Qualitätsbaum

![Qualitätsbaum](../diagramme/architektur/qualitaetsbaum.svg)

Quelle: [`qualitaetsbaum.puml`](../diagramme/architektur/qualitaetsbaum.puml)

### 10.2 Weitere Qualitätsszenarien

Die Qualitätsziele mit Vorrang (QZ-1 bis QZ-5) stehen mit ihren Szenarien in [1.2](#12-qualitätsziele).

| Nr.  | Merkmal                             | Szenario                                                                                                    | Antwortmaß                                                                                                                        | geprüft durch                                                                                                          |
| ---- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| QS-1 | Richtigkeit                         | Für die Beispieldaten von Niklas werden ECTS, Status und Prognose berechnet.                                | 45 von 210 ECTS, Status und Meilensteine wie in der Präsentation; Grenzfälle der Regeln wie in der StuPO                          | `data.test.ts`, `progress.test.ts`, `projection.test.ts`, `rules.spec.ts`                                              |
| QS-2 | Bedienung im schmalen Handy-Browser | Alle Bereiche werden bei Breiten von 320 bis 1920 px geöffnet.                                              | keine horizontale Scrollleiste; Menü, Assistent und Dialoge bedienbar                                                             | `e2e/abschluss.e2e.ts`, `e2e/phase4.e2e.ts`                                                                            |
| QS-3 | Reproduzierbarkeit                  | Die Test-Suite läuft an einem anderen Tag in einer anderen Zeitzone.                                        | identisches Ergebnis                                                                                                              | `DEMO_NOW`, `DEMO_TIME_ZONE`, Playwright mit `timezoneId: Europe/Berlin`                                               |
| QS-4 | Fehlertoleranz                      | Ein Kanal liefert einen Fehler.                                                                             | Nur der betroffene Bereich zeigt den Fehler mit Wiederholung; alle anderen bleiben nutzbar                                        | `demo-store.test.ts` (Ausfall eines Kanals, Wiederholung), `DashboardPage.test.tsx` (Fehler mit Wiederholung je Kanal) |
| QS-5 | Vertraulichkeit                     | Die App wird mit geöffnetem Assistenten genutzt.                                                            | keine Anfrage an eine fremde Herkunft                                                                                             | `e2e/hero-flow.e2e.ts` („stays on its own origin“), `e2e/security.e2e.ts` (die Policy verweigert fremde Anfragen)      |
| QS-6 | Ladezeit                            | Die Übersicht wird über eine normale Verbindung geöffnet.                                                   | Inhalt nach Ablauf der simulierten Latenz (500 ms) sichtbar; Seiten außerhalb des Kernablaufs werden erst beim Öffnen nachgeladen | Build-Ausgabe, `lazy-page.test.tsx`, `e2e/abschluss.e2e.ts`                                                            |
| QS-7 | Konsistenz                          | Eine Abmeldung wird simuliert.                                                                              | Übersicht, Folgen-Check und Studienverlauf zeigen denselben Zustand                                                               | `e2e/hero-flow.e2e.ts`, gemeinsame Berechnung über `projectPlan`                                                       |
| QS-8 | Integrität                          | Im gespeicherten Stand stehen ein Link mit `javascript:`, HTML in einer Notiz und ein Termin am 29.02.2027. | Die App startet; nichts wird ausgeführt, HTML erscheint als Text, Link und Termin fehlen, gültige Einträge bleiben                | `e2e/security.e2e.ts`, `own-entries.boundaries.test.ts`                                                                |

---

## 11 Risiken und technische Schulden

### 11.1 Risiken

| Risiko                                                                         | Auswirkung                                                                                            | Maßnahme                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auslegung der StuPO ist falsch oder veraltet                                   | falsche Folgen, Vertrauensverlust; im echten Betrieb schlechte Entscheidungen                         | Quellenpflicht mit Paragraph; Hinweis im Onboarding, dass die nichtamtliche Lesefassung zugrunde liegt; Regeln als Daten, die sich ohne Codeänderung anpassen lassen; im echten Betrieb Prüfung durch das Prüfungsamt                               |
| Echte Anbindung ist technisch oder rechtlich nicht möglich (insbesondere POS)  | Kernidee „Kanäle bündeln“ nicht umsetzbar                                                             | Kanäle hinter Schnittstellen (ADR 0001); Prototyp bleibt mit Beispieldaten sinnvoll                                                                                                                                                                 |
| Verständlichkeit nur im Team geprüft                                           | QZ-2 ist nicht belegt                                                                                 | Usability-Test vorbereitet (Leitfaden mit Aufgaben, erwarteten Lösungen und Beobachtungsbogen in [usability-test.md](../usability-test.md)), aber nicht durchgeführt und nicht mehr geplant (entschieden am 25.12.2026); QZ-2 bleibt damit unbelegt |
| Fremder Code gelangt über ein Paket oder eine Action in die Website            | Er kann alles, was die App kann; heute falsche Aussagen zeigen, mit echten Daten auch Schlüssel lesen | Lockdatei, wenige Laufzeit-Pakete, `npm audit` mit Signaturen, Actions per Commit, CodeQL, Content-Security-Policy; ein Rest bleibt ([Sicherheitskonzept 6](../sicherheit/sicherheitskonzept.md#6-lieferkette))                                     |
| Ein Zugriffsschlüssel für Moodle im Browser lässt sich durch Täuschung stehlen | Jemand handelt in Moodle als die Person                                                               | Anbindung wird nicht gebaut (entschieden am 25.12.2026); Bedingungen in der [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md#34-sicherheitsanforderungen) und [ADR 0010](../adr/0010-moodle-schluessel.md)                                    |
| Fachlogik wird mit KI erzeugt                                                  | Fehler, die Tests aus derselben Quelle nicht finden                                                   | Testfälle aus der StuPO ableiten (Äquivalenzklassen, Grenzwerte), Überdeckung messen, Mutationstest mit Stryker ([Testkonzept 11](../testkonzept.md#11-wirksamkeit-der-tests-mutationstest)), Review nach der Definition of Done                    |

### 11.2 Technische Schulden

Stand 25.12.2026. Erledigte Schulden bleiben mit Verweis stehen, damit nachvollziehbar ist, was sich seit `v1.0.0` geändert hat.

**Bewusst akzeptiert** (Entscheidung vom 25.12.2026: Das Projekt ist abgeschlossen, beides bleibt so)

| Schuld                            | Befund                                                                                                                                                                                                                                                                                                | Folge                                                                                                                                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ICS-Import nur mit Parser geprüft | Seit dem 25.12.2026 lesen Tests den Export mit `ical.js` zurück, dem Parser von Thunderbird: Zeitzonen, Zeitumstellung, ganztägige Termine, Zeiträume, Sonderzeichen (`ics-import.test.ts`, `phase4.e2e.ts`). In einer echten Kalender-App (Google, Apple, Outlook) wurde der Import nicht ausgeführt | Abweichungen einzelner Kalender-Apps blieben unbemerkt; der Export ist nur gegen den Parser belegt                                                                                                       |
| `main` nicht geschützt (S-7)      | „Nie direkt auf `main`“ ist nur vereinbart; Vercel liefert jeden Stand von `main` aus                                                                                                                                                                                                                 | Ein versehentlicher Push auf `main` ginge ungeprüft in die Produktion; die Prüfungen der CI liefen erst danach ([Sicherheitskonzept 11](../sicherheit/sicherheitskonzept.md#11-datenschutz-und-grenzen)) |

**Erledigt seit `v1.0.0`**

| Schuld                                                   | Befund in `v1.0.0`                                                                                                                           | Erledigt durch                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Großer Store (A-2)                                       | `src/store/demo-store.ts` hatte 781 Zeilen und rund 30 Aktionen für sechs Verantwortungen                                                    | Slices je Verantwortung, Persistenz und Validierung in eigenen Modulen ([5.3](#53-ebene-2-whitebox-store))                                                                                                                                                                                                                                    |
| Kanalliste an vielen Stellen (A-3)                       | ein neuer Kanal erforderte Änderungen an zehn Stellen in acht Dateien, zwei davon für den Compiler unsichtbar                                | eine Liste `CHANNELS` in `src/domain/channels.ts`; `Channel`, `SERVICE_KEYS`, Ressourcen, Zähler, Verbindungen und Postfach leiten sich ab                                                                                                                                                                                                    |
| Zyklus auf Typebene (A-4)                                | `demo-store.ts` importierte Selektoren, diese den Typ `DemoState` aus `demo-store.ts`                                                        | `DemoState` in `src/store/state.ts`; der Architekturtest prüft jetzt den ganzen Code auf Importzyklen                                                                                                                                                                                                                                         |
| Konstante an der falschen Stelle (A-5)                   | die Oberfläche importierte `CHANNELS` aus `src/services/types.ts`                                                                            | `CHANNELS` in der Fachlogik; der Architekturtest lässt aus `services/types` nur noch Typ-Importe zu                                                                                                                                                                                                                                           |
| Regelparameter doppelt (A-1)                             | Zahlen von DR-3, DR-7 und DR-8 standen im Code und als Parameter in `src/data/rules.ts`, ohne Verbindung                                     | Konstanten in der Fachlogik, Regeldaten übernehmen sie ([ADR 0007](../adr/0007-regelparameter-in-der-fachlogik.md))                                                                                                                                                                                                                           |
| Hilfsfunktion hängt an der Oberfläche (T-1)              | `src/lib/ics.ts` importierte Kanalnamen aus `@/components/common/labels`; vom Architekturtest gefunden                                       | Kanalnamen in `src/domain/channels.ts`; Ausnahmeliste des Architekturtests leer                                                                                                                                                                                                                                                               |
| Unbestimmtes Verhalten bei ungültiger Eingabe (T-3, T-5) | `trafficLight` lieferte für NaN oder negative Werte irgendeinen Status; `compareDecision` meldete ein fehlendes Modul als „nicht angemeldet“ | `RangeError` mit deutscher Meldung je Grund ([ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md))                                                                                                                                                                                                                                 |
| Sicherheit nur vereinbart (S-1 bis S-6, S-8, S-9)        | keine Sicherheits-Header, keine statische Sicherheitsanalyse, veraltete Pakete mit bekannter Lücke, kein Meldeweg, kaum negative Tests       | ADR 0009, Workflows `security.yml` und `codeql.yml`, `SECURITY.md`, negative Tests ([Security-Übung 3](../uebungen/security.md#3-befunde-und-folgen))                                                                                                                                                                                         |
| Geänderter Termin im Export nicht als neuer erkennbar    | ein bearbeiteter eigener Termin behielt UID und `DTSTAMP` ohne `SEQUENCE`; eine Kalender-App konnte die neue Fassung nicht sicher erkennen   | Änderungszähler `revision` je eigenem Termin und Prüfungsvorleistung, im Export als `SEQUENCE`; ältere gespeicherte Stände bleiben gültig und zählen ab 0 (`own-entries.revision.test.ts`)                                                                                                                                                    |
| Große Selektor-Datei                                     | `src/store/selectors.ts` hatte rund 600 Zeilen                                                                                               | Selektoren je Bereich: Fristen, Entscheidung, Benachrichtigungen, Studienverlauf, Postfach und Module in eigenen Dateien; `selectors.ts` behält Studienstand und Prognose ([5.3](#53-ebene-2-whitebox-store))                                                                                                                                 |
| Komplexe Projektion                                      | `src/domain/projection.ts` hatte über 500 Zeilen, davon die interne Funktion `calculate` rund 320                                            | Teilberechnungen in eigenen Modulen: Platzierung, Meilensteine, Folgen ([5.2](#52-ebene-2-whitebox-domain)); gleiche Ergebnisse vor und nach der Zerlegung, abgesichert durch die Tests aus [Testkonzept 5.3](../testkonzept.md#53-klassen-von-projectplan) und den Mutationstest                                                             |
| Bundle-Größe                                             | Haupt-Chunk 508 kB (Warnung von Vite ab 500 kB)                                                                                              | Studienverlauf, Module & Noten, Postfach, Fristen, Anlaufstellen und Einstellungen laden beim ersten Öffnen (`src/app/lazy-page.tsx`); größter Chunk beim Start danach 318 kB (React), Haupt-Chunk 261 kB. Das JavaScript beim Start sank nur um 7 % (827 auf 765 kB), weil Bibliotheken wie React, Radix und `cn` den größten Teil ausmachen |
| Keine Überdeckungsmessung                                | unbekannt, welcher Code ungetestet ist                                                                                                       | `npm run coverage` mit Schwellen in CI; Mutationstest mit Stryker ([Testkonzept, Abschnitte 9 und 11](../testkonzept.md#9-endekriterien))                                                                                                                                                                                                     |

---

## 12 Glossar

| Begriff                   | Bedeutung                                                                                                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanal                     | Herkunftssystem einer Information: POS, Moodle, Hochschul-Mail, Hochschul-Website                                                                                                               |
| Quelle                    | Beleg einer Aussage: Dokument und Paragraph (z. B. StuPO § 56 Abs. 2) oder „Beispiel“ für eigene Rechenregeln. Quelle ≠ Kanal                                                                   |
| StuPO                     | Studien- und Prüfungsordnung Bachelor der TH Mannheim, Fassung ab 01.09.2026; § 56 regelt den Studiengang UIB                                                                                   |
| UIB                       | Unternehmens- und Wirtschaftsinformatik (Bachelor)                                                                                                                                              |
| Bachelorvorprüfung        | Abschluss des Grundstudiums; Voraussetzung für Praxissemester und Unternehmensinformatikprojekt                                                                                                 |
| Meilenstein               | Praxissemester, Unternehmensinformatikprojekt, Bachelorarbeit, Ende des Grundstudiums                                                                                                           |
| Prüfungsvorleistung (PVL) | Leistung, die vor der Modulprüfung erbracht sein muss (StuPO § 56 Abs. 1)                                                                                                                       |
| ECTS                      | Leistungspunkte; 210 für den Abschluss, 30 je Semester im Regelstudienplan                                                                                                                      |
| Status (Ampel)            | Im Plan (bis 6 ECTS Rückstand), Knapp (mehr als 6 und weniger als 24), Kritisch (ab 24 oder verschobener Meilenstein oder mehr als drei offene Grundstudiumsprüfungen); eigene Rechenregel DR-3 |
| Folgen-Check              | Vergleich der Optionen vor einer Prüfungsabmeldung                                                                                                                                              |
| Simulation                | Aktion, die nur den Zustand im Browser ändert und zurückgenommen werden kann                                                                                                                    |
| Was-wäre-wenn             | temporäres Verschieben von Modulen im Studienverlauf, ohne den gespeicherten Zustand zu ändern                                                                                                  |
| DR-n                      | Regel-ID im Regelwerk der App (Demo-Regel), z. B. DR-8 „höchstens drei Versuche“                                                                                                                |
| `DEMO_NOW`                | fester „Jetzt“-Zeitpunkt der Demo: 25.01.2027, 19:30 Uhr                                                                                                                                        |
| Service                   | Schnittstelle, über die der Store die Daten eines Kanals, des Regelwerks oder des Assistenten lädt                                                                                              |
| Mock                      | Implementierung eines Service mit Beispieldaten, Latenz und optionalem Fehler                                                                                                                   |
| Selektor                  | reine Funktion, die aus dem Store-Zustand einen abgeleiteten Wert berechnet                                                                                                                     |
