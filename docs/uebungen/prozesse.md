# Übungen zu den Prozess-Blöcken (Prozesse I–III)

Software Engineering 2, Teil 2. Zu jedem Block der Vorlesung gehört ein Auftrag für das eigene Projekt. Hier stehen die Ergebnisse für StudiCompass, das Projekt aus Teil 1, im Stand [`v1.0.0`](https://github.com/lucasstrubel/studicompass/tree/v1.0.0).

Bearbeitung: Einzelarbeit. Wo die Übung eine Gruppe vorsieht (Planning Poker, Diskussion), ist beschrieben, wie das allein ersetzt wurde.

**Inhalt**

1. [Prozesse I: Welches Vorgehen passt?](#1-prozesse-i-welches-vorgehen-passt)
2. [Prozesse II: Backlog-Werkstatt](#2-prozesse-ii-backlog-werkstatt)
3. [Prozesse III: Mergen oder nicht?](#3-prozesse-iii-mergen-oder-nicht)
4. [Folgerungen für Teil 2](#4-folgerungen-für-teil-2)

---

## 1 Prozesse I: Welches Vorgehen passt?

**Worum es geht.** Welches Vorgehensmodell zu StudiCompass passt und woran sich das zeigt.

### 1.1 Die vier Leitfragen für StudiCompass

| Leitfrage                           | StudiCompass in Teil 1                                                                                                                                                                                                                                                                 | Belege                                                                        |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Festlegung vorab oder unterwegs** | Vorab festgelegt waren Problem, Persona, Kernablauf und Architekturregeln (Konzept und Plan als Meilenstein `m0`). Unterwegs gelernt wurden Gestaltung, Inhalte der Regeln und fast alle Details der Oberfläche.                                                                       | Tags `m0`–`m4`, drei Überarbeitungen in [PROZESS.md](../PROZESS.md)           |
| **Zustimmung**                      | Das Team (Abnahme jeder Phase am Gate), der Dozent über Präsentation und Prüfungsleistung. Keine Behörde, keine Zulassung, kein Kunde mit Vertrag.                                                                                                                                     | Gates M1–M4 als Tags; Präsentation 13.11.2026                                 |
| **Kosten eines Fehlers**            | Im Prototyp wenig: Er läuft auf Dummy-Daten, ohne Konten und ohne Netzwerk. Teuer wäre ein Fehler nur inhaltlich: Eine falsche Aussage zur Prüfungsordnung kann im echten Betrieb zu einer schlechten Entscheidung führen. Deshalb nennt jede Regel ihre Quelle und ihren Paragraphen. | [CLAUDE.md](../../CLAUDE.md), Abschnitt „UI und Inhalte“; `src/data/rules.ts` |
| **Geänderte Anforderungen**         | Sie haben sich dreimal grundlegend geändert: Teamtest (23 Befunde), neue Identität „Kurs“ und echte StuPO-Regeln statt erfundener. Jede Änderung war billig, weil Fachlogik, Daten und Oberfläche getrennt sind.                                                                       | Überarbeitungen 1–3 in [PROZESS.md](../PROZESS.md)                            |

### 1.2 Einordnung

StudiCompass entstand in Teil 1 **iterativ und inkrementell, mit Meilensteinen und Prototyping**. Das Problem war zu Beginn nicht verstanden („Was fehlt Studierenden wirklich?“), der Prototyp war das Mittel, es zu verstehen. Gleichzeitig gab es einen festen Termin und einen klaren Kern, deshalb ein Phasenplan mit Gates statt eines freien Backlogs. Ein sequenzielles Vorgehen hätte Anforderungen vorausgesetzt, die es noch nicht gab; reines Scrum hätte ausgelieferte Increments und Nutzende im Betrieb gebraucht.

### 1.3 Welches Prozessmodell tatsächlich gelebt wurde

Nach den Begriffen aus Prozesse I ist StudiCompass **iterativ** (derselbe Kern wurde in drei Überarbeitungen verbessert) und **inkrementell** (Fundament → Fachlogik → Kernablauf → ergänzende Bereiche, jeder Schritt lauffähig und deployt). Das Prozessmodell umfasst mehr als die Reihenfolge der Aufgaben:

| Bestandteil des Prozessmodells | Ausprägung bei StudiCompass                                                                                                   |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Vorgehensmodell                | Double Diamond für die Analyse, danach Phasenplan P1–P5 mit Gates (Meilensteine `m0`–`m4`)                                    |
| Organisationsmodell, Rollen    | Vierergruppe in Teil 1; ein Verantwortlicher für Abnahme und Merge; KI-Assistent als Umsetzer, zweites Modell als Gegenprüfer |
| Projektplanung                 | Phasenplan mit Gates; Befundlisten aus Teamtest und Design-Review als Backlog                                                 |
| Qualitätssicherung             | Prüf-Gate `npm run check` vor jedem PR, End-to-End-Tests des Kernablaufs, Gegenprüfung durch ein zweites Modell, Teamtest     |
| Dokumentation                  | CLAUDE.md (Konventionen), README, PROZESS.md, TECHNIK.md, Präsentationskonzept                                                |
| Werkzeuge                      | GitHub (PRs, Actions), Vercel (Preview je Branch, Produktion aus `main`), Claude Code                                         |

Ein Meilenstein ist nach der Vorlesung „Termin plus Bedingung“. Die Gates von StudiCompass hatten beides: `m3` etwa verlangte den Kernablauf durchgängig auf dem Desktop und im schmalen Handy-Browser, deployt.

![Zeitleiste](../diagramme/prozess/zeitleiste.svg)

Quelle: [`zeitleiste.puml`](../diagramme/prozess/zeitleiste.puml)

### 1.4 Besonderheiten

- **Kein Betrieb, keine Nutzer im Feld.** Gelernt wurde nicht aus der Nutzung ausgelieferter Increments, sondern aus Interviews, Umfrage, Teamtest und Rückmeldung zur Gestaltung. Ein Sprint-Review mit echten Nutzenden gab es nicht.
- **Fester Termin, fester Kern.** Die Präsentation am 13.11. war ein harter Termin. Deshalb ein Phasenplan mit Gates und ein vollständig gebauter Kernablauf statt eines Backlogs, das bis zum Termin abgearbeitet wird.
- **Umsetzung durch einen KI-Assistenten.** Schreiben war billig, Prüfen war der Engpass, genau wie in der Vorlesung beschrieben. Der Prozess hat darauf mit festen Gates, einem zweiten Modell als Gegenprüfer und schriftlichen Konventionen (CLAUDE.md) reagiert.
- **Tailoring.** Kein Literaturprozess wurde unverändert übernommen. Aus Scrum blieben Increment und Definition of Done (implizit im Gate), aus XP Continuous Integration und kleine Änderungen; Rollen wie Product Owner oder Scrum Master gab es nicht.

---

## 2 Prozesse II: Backlog-Werkstatt

**Worum es geht.** Anforderungen aus Teil 1 als User Stories mit Akzeptanzkriterien, geprüft und geschätzt.

### 2.1 Vier User Stories zu StudiCompass

Vier Stories zu den wichtigsten Abläufen. StudiCompass hat bewusst kein Sprachmodell (siehe ADR 0002); S3 beschreibt deshalb einen Assistenten mit Antwortkatalog.

**S1: Folgen prüfen, bevor ich mich abmelde** (Kernablauf)

> Als Studierender mit Nebenjob möchte ich vor einer Prüfungsabmeldung sehen, was sie für meine nächsten Semester bedeutet, um nicht erst Wochen später zu merken, dass mein Plan nicht mehr aufgeht.

Akzeptanzkriterien:

1. Für jede angemeldete Prüfung des laufenden Semesters lässt sich der Folgen-Check öffnen, solange die Abmeldefrist läuft.
2. Der Check stellt „Ich trete an und bestehe“, „Ich trete an und bestehe nicht“ und „Ich melde mich ab“ nebeneinander, mit Studienstand, Status, Meilensteinen und Abschlusssemester.
3. Jede Option zeigt nur die Unterschiede zur Ausgangslage; jede Folge nennt ihre Regel und deren Quelle.
4. Eine Warnung erscheint nur, wenn eine Sonderregel greift (z. B. Bachelorvorprüfung fehlt → Projekt verschiebt sich), nicht bei jeder Abmeldung.
5. „Ich trete an“ und „Abmeldung vornehmen“ sind visuell gleich gewichtet.

**S2: Wissen, wo ich stehe**

> Als Studierender möchte ich auf einen Blick sehen, wie viele ECTS ich habe und wie viele ich laut Plan haben sollte, um nicht selbst rechnen zu müssen.

Akzeptanzkriterien:

1. Die Übersicht zeigt erreichte ECTS, Soll-ECTS bis zum aktuellen Semester und die Differenz.
2. Es zählen nur bestandene Prüfungen mit Note bis 4,0, jedes Modul höchstens einmal (StuPO § 13 Abs. 1).
3. Der Status „Im Plan / Knapp / Kritisch“ erscheint immer als Icon, Text und Farbe, mit der Rechenregel als „Beispiel“ gekennzeichnet.

**S3: Antwort auf eine Frage zur Prüfungsordnung** (Assistent)

> Als Studierender möchte ich eine Frage zur Prüfungsordnung in eigenen Worten stellen und eine kurze Antwort mit Quelle bekommen, um nicht die ganze StuPO lesen zu müssen.

Akzeptanzkriterien:

1. Fragen aus dem Katalog werden auch bei anderer Formulierung erkannt, wenn mindestens zwei Schlüsselwörter eindeutig auf einen Eintrag passen.
2. Jede Antwort nennt Quelle, Paragraph und zuständige Stelle; dazu eine Zeile „Für dich heißt das“ aus dem eigenen Studienstand.
3. Bei unklaren Fragen erfindet der Assistent nichts: Er sagt, dass er die Frage nicht eindeutig zuordnen kann, und schlägt bis zu drei passende Katalogfragen vor.
4. Sonderfälle (Auslandssemester, Härtefall) gehen nie an eine Katalogantwort, sondern an die zuständige Stelle mit vorbereiteter Anfrage.

**S4: Fristen nicht aus fünf Systemen zusammensuchen**

> Als Studierender möchte ich Mitteilungen aus POS, Moodle, Hochschul-Mail und Website an einem Ort sehen, um nichts Wichtiges zu übersehen.

Akzeptanzkriterien:

1. Das Postfach zeigt Einträge aller vier Kanäle, jeweils mit Kanal gekennzeichnet und filterbar.
2. Gelesen-Markierungen bleiben nach dem Neuladen erhalten.
3. Fällt ein Kanal aus, zeigen die übrigen ihre Einträge, und der ausgefallene Kanal bietet „Erneut versuchen“.

### 2.2 INVEST-Prüfung

| Kriterium   | S1                                                                            | S2  | S3  | S4                                                    |
| ----------- | ----------------------------------------------------------------------------- | --- | --- | ----------------------------------------------------- |
| Independent | hängt an S2 (Studienstand als Ausgangslage)                                   | ja  | ja  | ja                                                    |
| Negotiable  | ja, Darstellung offen                                                         | ja  | ja  | ja                                                    |
| Valuable    | Kernnutzen aus der Forschung                                                  | ja  | ja  | mittel: Fristen sind laut Umfrage der schwächste Pain |
| Estimable   | erst nach Klärung der Regeln (Spike nötig)                                    | ja  | ja  | ja                                                    |
| Small       | **nein**: eigentlich ein Epic (Projektion, Vergleich, Simulation, Rückgängig) | ja  | ja  | ja                                                    |
| Testable    | ja, Kriterien prüfbar                                                         | ja  | ja  | ja                                                    |

Folgerung: S1 wurde in Teil 1 tatsächlich zerlegt, nämlich in Fachlogik (Projektion, Vergleich), Folgen-Check-Seite, simulierte Abmeldung mit Rückgängig und Anzeige in der Übersicht (Aufgaben P2 und P3-03).

### 2.3 Schätzung

Planning Poker lebt vom Gespräch über auseinanderliegende Schätzungen, und das fehlt in Einzelarbeit. Ersatzweise wurde jede Story aus zwei Rollen geschätzt, „vorsichtig“ (jemand, der die StuPO nicht kennt) und „optimistisch“ (jemand, der den Code kennt), und die Abweichung begründet.

| Story                                    | vorsichtig | optimistisch | Einigung       | Annahme, die die Abweichung erklärt                                                                                                              |
| ---------------------------------------- | ---------- | ------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1                                       | ∞          | 13           | **∞ → teilen** | Ob „Projekt verschiebt sich“ eindeutig aus der StuPO folgt, war offen. Vor der Schätzung ist ein Spike nötig (Regeln lesen, Fälle aufschreiben). |
| S1a Projektion und Vergleich (Fachlogik) | 13         | 8            | 13             | Wie viele Sonderregeln (Bachelorvorprüfung, Praxissemester, Projekt, Versuche) zusammenwirken                                                    |
| S1b Simulation mit Rückgängig            | 3          | 2            | 3              | Snapshot im Store; Rückgängig auch nach Neuladen                                                                                                 |
| S2                                       | 5          | 3            | 5              | Ob Wiederholungen und Notengrenzen eigene Fälle sind                                                                                             |
| S3                                       | 8          | 5            | 8              | Wie robust die Zuordnung freier Fragen sein muss                                                                                                 |
| S4                                       | 5          | 3            | 3              | Filter und Gelesenstatus sind Standard                                                                                                           |

**War die Einigung leicht?** Nein. Die Größe hängt an Regeln, die erst gelesen und ausgelegt werden müssen; die Unsicherheit liegt im Fachwissen, nicht in der Technik. Deshalb steht vor S1 ein Spike: erst klären, dann schätzen.

**KI-Bezug.** Die tatsächliche Umsetzung von S1a bis S1b dauerte mit KI-Assistenz einen Tag (Meilensteine `m2` und `m3` am 27.10.). Die Story Points sind damit nicht in Stunden umrechenbar und über den Werkzeugwechsel nicht vergleichbar, wie in der Vorlesung beschrieben. Was gleich blieb: Die Klärung der Regeln dauerte so lange wie ohne KI.

---

## 3 Prozesse III: Mergen oder nicht?

**Worum es geht.** Ein echter Pull Request im Review, und was „fertig“ in Teil 1 bedeutete.

### 3.1 Die Prüffragen, angewandt auf einen echten PR

Statt eines erfundenen PRs ein echter: [PR #72 „chore: patch vulnerable dependencies“](https://github.com/lucasstrubel/studicompass/pull/72), mit KI-Assistenz erstellt, lauffähig, alle Tests grün (346 Unit-Tests, End-to-End auf Desktop und 390 px). Er aktualisiert nur `package-lock.json` (309 Zeilen hinzu, 1349 entfernt).

| Prüffrage                              | Antwort                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Echte und scheinbare Testabdeckung** | Getestet ist, dass die App mit den neuen Versionen baut, typgeprüft ist und der Kernablauf im Browser läuft. `react-router` ist Laufzeitcode und durch die End-to-End-Tests (Navigation, Deep-Links, Zurück) gut abgedeckt. Nur scheinbar getestet sind die Werkzeuge: eslint und typescript-eslint laufen im Gate, aber ein Werkzeug, das _weniger_ meldet, fällt nicht auf. Die shadcn-CLI wird im Gate gar nicht ausgeführt. |
| **Unausgesprochene Annahmen**          | Dass Minor- und Patch-Updates innerhalb der erlaubten Bereiche verträglich sind (Semver wird eingehalten). Dass die 84 entfernten Pakete (vor allem Abhängigkeiten des MCP-SDK in der shadcn-CLI) nirgends direkt importiert werden. Dass die Dependabot-Meldungen vollständig sind.                                                                                                                                            |
| **Blinde Flecken der Tests**           | Lizenzänderungen in neuen Versionen; ein kompromittiertes Paket (Lieferkette), das sich unauffällig verhält; ob die Sicherheitslücken in StudiCompass überhaupt ausnutzbar waren (die meisten betreffen Server-Code, StudiCompass ist eine statische Website).                                                                                                                                                                  |
| **Entscheidung**                       | **Mit Auflagen mergen.** Die Laufzeit-Abhängigkeit ist durch Tests gedeckt, die übrigen sind Entwicklungswerkzeuge. Auflage: `npm audit` gehört in das Gate, damit neue Meldungen nicht erst durch Dependabot auffallen.                                                                                                                                                                                                        |

Der PR wurde am 12.12.2026 nach Abnahme gemergt. Die Auflage ist als Lücke im [Testkonzept](../testkonzept.md) und in der Definition of Done aufgenommen.

### 3.2 Was in der Definition of Done aus Teil 1 stand, und was fehlte

In Teil 1 gab es keine Datei „Definition of Done“. Sie stand verteilt im Prozess: in CLAUDE.md („`npm run check` grün vor jedem PR“, „Merge erst nach OK“), in den Gate-Kriterien der Meilensteine und in der CI.

| Punkt der DoD (Vorlesung)     | in Teil 1 vorhanden?                         | wo                                                                      |
| ----------------------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| implementiert und getestet    | ja                                           | `npm run check` (Typprüfung, Lint, Unit-Tests, Build); End-to-End-Tests |
| Code Review erfolgt           | ja, durch ein zweites Modell und die Abnahme | Gegenprüfung je Phase, Abnahme vor dem Merge                            |
| Dokumentation angepasst       | teilweise, ohne Prüfung                      | CLAUDE.md, TECHNIK.md wurden mitgepflegt, aber nichts hat es erzwungen  |
| in der Zielumgebung lauffähig | ja                                           | Vercel-Preview je Branch, Produktion aus `main`                         |

**Was fehlte:**

- **Ausdrücklich formuliert.** Ohne Datei legt jede Person „fertig“ selbst aus. In Teil 1 hielt das Team das durch Absprachen zusammen, für neue Mitwirkende ist es nicht nachvollziehbar.
- **Barrierefreiheit als Kriterium.** Kontraste werden per Test geprüft, Tastaturbedienung nur für den Kernablauf. Für neue Seiten gab es keine Pflicht zur Prüfung.
- **Quellenpflicht als prüfbares Kriterium.** „Jede Aussage zu Regeln zeigt ihre Quelle“ steht in CLAUDE.md, wird aber nicht automatisch geprüft.
- **Sicherheit der Abhängigkeiten** (siehe 3.1).
- **Abgrenzung KI-erzeugter Code.** Die Vorlesung: Wer freigibt, verantwortet, auch generierten Code. Teil 1 hatte die Abnahme, aber kein Kriterium, _was_ bei generiertem Code zu prüfen ist (z. B. „Tests prüfen Verhalten, nicht nur Ausführung“).

Daraus entstand die [Definition of Done](../definition-of-done.md) für Teil 2 und die [PR-Vorlage](../../.github/pull_request_template.md), die sie in jedem Pull Request als Checkliste zeigt.

### 3.3 Der gelebte Ablauf einer Änderung

![Ablauf einer Änderung](../diagramme/prozess/entwicklungsablauf.svg)

Quelle: [`entwicklungsablauf.puml`](../diagramme/prozess/entwicklungsablauf.puml)

Abgleich mit der Pipeline aus Prozesse III:

| Stufe der Pipeline | StudiCompass                                               |
| ------------------ | ---------------------------------------------------------- |
| Änderung (Commit)  | Branch je Änderung, Conventional Commits                   |
| Build              | `vite build` (in `npm run check` und auf Vercel)           |
| Tests              | Vitest (Unit, Komponenten, Store), Playwright (End-to-End) |
| Statische Analyse  | `tsc` im Strict-Modus, ESLint mit Typinformation           |
| Staging            | Vercel-Preview je Branch                                   |
| Produktion         | Vercel aus `main`, nach Squash-Merge                       |

Abweichung von Trunk-based Development: Branches leben bei StudiCompass Stunden bis wenige Tage. Gestapelte PRs (ein PR baut auf dem vorigen auf) wurden genutzt, wenn mehrere Schritte zusammengehören. Feature Flags gibt es nur als Entwicklungsschalter (`FLAGS.simulateErrors`).

---

## 4 Folgerungen für Teil 2

1. Die Definition of Done wird ausdrücklich und liegt im Repository ([definition-of-done.md](../definition-of-done.md)).
2. Jeder PR zeigt sie als Checkliste ([PR-Vorlage](../../.github/pull_request_template.md)).
3. Testlücken aus 3.1 und 3.2 gehen ins [Testkonzept](../testkonzept.md): Überdeckungsmessung, Architekturregeln als Tests, Abhängigkeitsprüfung.
4. Entscheidungen werden als ADR festgehalten ([docs/adr](../adr/README.md)), damit Begründungen nicht nur in Köpfen und Chatverläufen stehen.
