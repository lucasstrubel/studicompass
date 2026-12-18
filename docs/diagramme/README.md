# Diagramme

Alle Diagramme der Dokumentation sind PlantUML-Quellen (`.puml`). Neben jeder Quelle liegt das gerenderte SVG, das die Markdown-Dokumente einbinden. GitHub stellt PlantUML nicht selbst dar, deshalb werden die SVGs mit versioniert.

## Ordner

| Ordner                         | Inhalt                                                                        | verwendet in                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [`prozess/`](prozess/)         | Entwicklungsablauf, Zeitleiste, Einordnung des Vorgehens                      | [Prozess-Übungen](../uebungen/prozesse.md)                                                         |
| [`architektur/`](architektur/) | Qualitätsbaum, Kontext, Container, Bausteine, Laufzeit, Verteilung            | [arc42](../architektur/arc42.md), [Architektur-Übungen](../uebungen/architektur.md)                |
| [`adr/`](adr/)                 | Diagramme zu einzelnen Entscheidungen                                         | [ADRs](../adr/README.md)                                                                           |
| [`test/`](test/)               | Teststufen, Pipeline, Testdoubles                                             | [Testkonzept](../testkonzept.md)                                                                   |
| [`sicherheit/`](sicherheit/)   | Datenflussdiagramme mit Vertrauensgrenzen, Ablauf eines Missbrauchsfalls      | [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md), [Security-Übung](../uebungen/security.md) |
| [`_stil.puml`](_stil.puml)     | Gemeinsamer Stil (Schrift, Farben, Linien); wird eingebunden, nicht gerendert | alle                                                                                               |

## Rendern

Voraussetzung: Java und das PlantUML-Jar ([plantuml.com/download](https://plantuml.com/download) oder Maven Central, `net.sourceforge.plantuml:plantuml`). Das Jar liegt lokal unter `tools/plantuml.jar` (nicht versioniert) oder wird über `PLANTUML_JAR` angegeben.

```
npm run docs:diagrams
```

Das Skript [`scripts/render-diagrams.mjs`](../../scripts/render-diagrams.mjs) rendert alle `.puml`-Dateien unter `docs/` außer den Includes (Name beginnt mit `_`) zu SVG daneben. Es arbeitet ohne Netzwerk.

- Sequenzdiagramme brauchen kein Graphviz. Alle anderen Diagramme setzen `!pragma layout smetana`, das eingebaute Layout von PlantUML; Graphviz ist damit nicht nötig.
- C4-Diagramme nutzen die Standardbibliothek von PlantUML (`!include <C4/C4_Context>` usw.), die im Jar enthalten ist.
- Alternativ rendert die PlantUML-Erweiterung für VS Code die Dateien in der Vorschau. Sie sollte auf lokales Rendern eingestellt sein, nicht auf einen fremden Server.

## Regeln

- Jede Sicht beantwortet eine Frage; ein Diagramm mischt keine Sichten (Architektur III).
- C4: An jedem Element stehen Art, Technik und Verantwortung, jede Linie ist beschriftet.
- Datenflussdiagramme: Notation nach Shostack (Security I, Folie 20) aus `sicherheit/_dfd.puml`. Rechteck für externe Entitäten, Ellipse für Prozesse, zwei Linien für Datenspeicher, gestrichelt für Vertrauensgrenzen; Flüsse sind nummeriert (F1, F2 …), damit der Text sich auf sie beziehen kann.
- Farben aus `_stil.puml`: Graphit für Linien und Text, Mandarine nur als Akzent, gestrichelte oder graue Elemente für Simuliertes.
- Schrift ist Arial. PlantUML schreibt den Wert von `defaultFontName` als einen einzigen Familiennamen in das SVG. Eine Liste wie „Hanken Grotesk, Arial“ fände kein Browser, und die Diagramme fielen auf eine Serifenschrift zurück.
- Nach jeder Änderung an einer Quelle `npm run docs:diagrams` ausführen und das SVG mit einchecken, danach `npm run docs:pdf`, weil die PDFs die SVGs einbetten.
