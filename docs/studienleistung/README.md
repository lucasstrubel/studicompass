# Studienleistung Software Engineering 2, Teil 2

Einstieg in die Abgaben zur zweiten Hälfte der Vorlesung Software Engineering 2 (Prof. Dr. Kai Eckert, TH Mannheim, Wintersemester 2026/27). Teil 1 der Vorlesung („Das richtige System entwickeln“) endete mit der Präsentation von StudiCompass am 13.11.2026. Teil 2 („Das System richtig entwickeln“) behandelt Prozesse, Architektur, Qualitätssicherung, Security und Ethik und wendet sie auf dasselbe Projekt an, ausgehend vom Stand der Präsentation ([`v1.0.0`](https://github.com/lucasstrubel/studicompass/tree/v1.0.0)).

Bearbeitung: Einzelarbeit. Die verbindliche Aufgabenstellung steht in Moodle; die Zuordnung unten folgt den Ankündigungen auf den Folien.

## Abgaben

| Teil  | Inhalt laut Vorlesung                                         | Abgabe                                                                                                                                      | Vorlesungsbezug                                                               |
| ----- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **1** | Architekturüberblick mit Kontext, Bausteinen und einer Sicht  | [Architekturdokumentation nach arc42](../architektur/arc42.md)                                                                              | Architektur I–III; Ankündigung Architektur III, Folie 42                      |
| **2** | ADR zu einer echten Entscheidung                              | [ADR 0001: Ein Service-Interface je Kanal](../adr/0001-service-interface-je-kanal.md), dazu weitere ADRs im [Verzeichnis](../adr/README.md) | Architektur III; Ankündigung Folie 42                                         |
| **3** | Knappes Testkonzept: was auf welcher Stufe womit geprüft wird | [Testkonzept](../testkonzept.md) mit den zugehörigen Tests im Code                                                                          | Qualität I und II; Ankündigung Qualität I, Folie 4, und Qualität II, Ausblick |

Grundlage für Teil 4 (Bedrohungsanalyse eines Ausschnitts, Security I) ist die [Bedrohungsanalyse der Moodle-Anbindung](../sicherheit/bedrohungsanalyse.md); das [Sicherheitskonzept](../sicherheit/sicherheitskonzept.md) ordnet sie in das ganze Projekt ein.

## Übungen „Und dann Ihr eigenes Projekt“

Jede Vorlesung endet mit einer Übung zu Karteo und einem Auftrag für das eigene Projekt. Die Antworten für StudiCompass:

| Block           | Auftrag (gekürzt)                                                                     | Antwort                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Prozesse I      | Vorhaben aus Teil 1 in die Reihe der Vorgehensmodelle einordnen                       | [Prozesse, Abschnitt 1](../uebungen/prozesse.md#1-prozesse-i-welches-vorgehen-passt)                                              |
| Prozesse II     | Anforderung als Story schreiben und schätzen                                          | [Prozesse, Abschnitt 2](../uebungen/prozesse.md#2-prozesse-ii-backlog-werkstatt)                                                  |
| Prozesse III    | Prüffragen an einen PR; was steht in der Definition of Done, was fehlt                | [Prozesse, Abschnitt 3](../uebungen/prozesse.md#3-prozesse-iii-mergen-oder-nicht), [Definition of Done](../definition-of-done.md) |
| Architektur I   | Welche Entscheidung ändert sich am wahrscheinlichsten, welcher Baustein verbirgt sie? | [Architektur, Abschnitt 1](../uebungen/architektur.md#1-architektur-i-in-bausteine-schneiden)                                     |
| Architektur II  | Eine Klasse mit vielen Abhängigkeiten prüfen                                          | [Architektur, Abschnitt 2](../uebungen/architektur.md#2-architektur-ii-einen-entwurf-prüfen)                                      |
| Architektur III | Welche Entscheidung würde ein neues Teammitglied infrage stellen? Titel und Kontext   | [Architektur, Abschnitt 3](../uebungen/architektur.md#3-architektur-iii-einen-adr-schreiben)                                      |
| Qualität I      | Äquivalenzklassen einer Funktion, die Eingaben prüft                                  | [Qualität, Abschnitt 1](../uebungen/qualitaet.md#1-qualität-i-testfälle-aus-der-spezifikation)                                    |
| Qualität II     | Woher käme das erwartete Ergebnis eines Tests?                                        | [Qualität, Abschnitt 2](../uebungen/qualitaet.md#2-qualität-ii-generierte-tests-prüfen)                                           |
| Security I      | Ausschnitt für die Bedrohungsanalyse wählen; wo liegen seine Vertrauensgrenzen?       | [Security, Abschnitt 1](../uebungen/security.md#1-security-i-bedrohungen-am-entwurf-finden)                                       |
| Security II     | Wo liegen Schlüssel und Passwörter? Wie viele Abhängigkeiten, direkt und indirekt?    | [Security, Abschnitt 2](../uebungen/security.md#2-security-ii-schwachstellen-im-code-und-in-abhängigkeiten)                       |

## Dokumente im Überblick

```
docs/
  studienleistung/README.md     dieser Einstieg
  architektur/arc42.md          Teil 1: Architekturdokumentation (arc42, C4-Diagramme)
  adr/                          Teil 2: Architecture Decision Records nach Nygard
  testkonzept.md                Teil 3: Testkonzept
  sicherheit/                   Bedrohungsanalyse (Grundlage für Teil 4) und Sicherheitskonzept
  uebungen/                     Antworten auf die Übungen je Block
  definition-of-done.md         Definition of Ready und Definition of Done
  diagramme/                    PlantUML-Quellen und gerenderte SVGs
.github/pull_request_template.md   Definition of Done als Checkliste in jedem PR
```

Neben jedem Dokument liegt eine PDF mit demselben Namen, etwa [`testkonzept.pdf`](../testkonzept.pdf) oder [`arc42.pdf`](../architektur/arc42.pdf), für die Abgabe und zum Drucken. Links auf andere Dokumente und auf Code führen in den PDFs zu GitHub.

## Konventionen der Dokumentation

- **Nah am Code.** Alle Dokumente sind Markdown im Repository und ändern sich über dieselben Pull Requests wie der Code (Architektur III, „Was Dokumentation brauchbar macht“).
- **Auch als PDF.** Bearbeitet wird nur das Markdown; `npm run docs:pdf` erzeugt die PDFs daraus ([technische Dokumentation](../TECHNIK.md#dokumentation-als-pdf)).
- **Diagramme als Code.** Alle Diagramme sind PlantUML ([Anleitung](../diagramme/README.md)). Die Quelle liegt neben dem gerenderten SVG und ist unter jedem Diagramm verlinkt.
- **Belegt.** Aussagen über das System verweisen auf Dateien im Repository; Aussagen über Regeln nennen den Paragraphen der StuPO.
- **Ehrlich zum Prototyp.** StudiCompass ist ein Prototyp auf Dummy-Daten. Wo die Dokumentation den echten Betrieb beschreibt, ist das als Ausblick gekennzeichnet.
- **Sprache.** Deutsch; Bezeichner aus dem Code bleiben englisch und stehen in `Code-Schrift`.
