# Architecture Decision Records

Architekturentscheidungen von StudiCompass, festgehalten nach Michael Nygard („Documenting Architecture Decisions“, 2011), wie in Architektur III der Vorlesung Software Engineering 2 eingeführt. Studienleistung Teil 2 („ein ADR zu einer echten Entscheidung“) ist **[ADR 0001](0001-service-interface-je-kanal.md)**; die übrigen ADRs halten weitere Entscheidungen fest, auf die sich die [Architekturdokumentation](../architektur/arc42.md#9-architekturentscheidungen) stützt.

## Verzeichnis

| Nr.                                                  | Titel                                                                       | Status        | entschieden                      | Qualitätsziele                        |
| ---------------------------------------------------- | --------------------------------------------------------------------------- | ------------- | -------------------------------- | ------------------------------------- |
| [0001](0001-service-interface-je-kanal.md)           | Ein Service-Interface je Kanal, Mocks mit Latenz und Fehler                 | angenommen    | 25.10.2026                       | QZ-4 Änderbarkeit, QZ-5 Testbarkeit   |
| [0002](0002-assistent-als-antwortkatalog.md)         | Assistent als Antwortkatalog statt Sprachmodell                             | angenommen    | 25.10.2026                       | QZ-1 Richtigkeit, QZ-5 Testbarkeit    |
| [0003](0003-jetzt-nur-ueber-demo-now.md)             | „Jetzt“ nur über `DEMO_NOW`                                                 | angenommen    | 25.10.2026                       | QZ-5 Testbarkeit                      |
| [0004](0004-kein-eigenes-backend.md)                 | Kein eigenes Backend, statische Website                                     | angenommen    | 25.10.2026                       | Randbedingungen, QS-5 Vertraulichkeit |
| [0005](0005-reine-fachlogik-in-domain.md)            | Reine Fachlogik in `src/domain`, Schichten mit fester Richtung              | angenommen    | 25.10.2026                       | QZ-1, QZ-4, QZ-5                      |
| [0006](0006-simulation-mit-snapshot.md)              | Simulierte Aktionen im Store mit Snapshot                                   | angenommen    | 25.10.2026, umgesetzt 27.10.2026 | QZ-2 Verständlichkeit                 |
| [0007](0007-regelparameter-in-der-fachlogik.md)      | Regelparameter als Konstanten der Fachlogik, Regeldaten leiten sich ab      | angenommen    | 12.12.2026                       | QZ-1 Richtigkeit                      |
| [0008](0008-ungueltige-eingaben-in-der-fachlogik.md) | Die Fachlogik weist ungültige Eingaben mit `RangeError` ab                  | angenommen    | 12.12.2026                       | QZ-1 Richtigkeit, QZ-5 Testbarkeit    |
| [0009](0009-sicherheits-header-und-csp.md)           | Sicherheits-Header und eine strenge Content-Security-Policy für alle Seiten | angenommen    | 18.12.2026                       | QS-5 Vertraulichkeit                  |
| [0010](0010-moodle-schluessel.md)                    | Moodle-Schlüssel nur im Arbeitsspeicher, nur lesend, feste Adresse          | vorgeschlagen | offen                            | QS-5 Vertraulichkeit                  |
| [0011](0011-verbindungsaufbau-je-kanal.md)           | Eigenes Interface für den Verbindungsaufbau                                 | vorgeschlagen | offen                            | QZ-4 Änderbarkeit der Kanäle          |

**Nachträglich dokumentiert (0001 bis 0006).** Diese sechs Entscheidungen fielen in Teil 1 und stehen seit dem Konzeptstand (Tag [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0), 25.10.2026) als Regeln in CLAUDE.md, aber ohne Begründung. Die ADRs wurden am 12.12.2026 geschrieben, um die Begründung nachzuholen. Wo sich seither etwas gezeigt hat, das für oder gegen die Entscheidung spricht, steht es unter „Erfahrungen“, getrennt vom ursprünglichen Kontext.

**Zur Zeit der Entscheidung geschrieben (ab 0007).** Diese Entscheidungen fielen in Teil 2 als Antwort auf Befunde: 0007 und 0008 am 12.12.2026 (A-1 aus der [Architektur-Übung](../uebungen/architektur.md#4-befunde-und-folgen), T-3 und T-5 aus der [Qualitäts-Übung](../uebungen/qualitaet.md#3-befunde-und-folgen)), 0009 am 18.12.2026 zu Block 05 Security. Kontext und Optionen stehen so im ADR, wie sie vor der Entscheidung abgewogen wurden; Code und Tests entstanden im selben Pull Request.

**Vorgeschlagen (0010).** Dieser ADR gehört zur [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md) einer Anbindung, die es auf `main` nicht gibt. Er hält fest, unter welchen Bedingungen sie gebaut werden dürfte, und wird erst angenommen, wenn die offenen Fragen mit der Hochschule geklärt sind.

**Vorgeschlagen (0011).** Folgt aus der Überprüfung von ADR 0001 nach dem Moodle-Versuch: `load()` kennt keinen Verbindungsaufbau. Zu entscheiden, bevor der erste echte Kanal angebunden wird.

## Aufbau

Jeder ADR hat die fünf Teile nach Nygard:

| Teil         | Inhalt                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Titel        | kurz und nummeriert                                                                                                     |
| Status       | vorgeschlagen, angenommen, veraltet oder abgelöst (mit Verweis)                                                         |
| Kontext      | die wirkenden Kräfte, auch die gegenläufigen, wertungsfrei; mit Bezug auf die Qualitätsziele; die betrachteten Optionen |
| Entscheidung | die Antwort in ganzen Sätzen: „Wir …“                                                                                   |
| Konsequenzen | alle Folgen, positive wie negative                                                                                      |

Ergänzend, wo hilfreich: **Erfahrungen** (was seit der Entscheidung beobachtet wurde), **Überprüfen, wenn** (Bedingungen, unter denen die Entscheidung neu zu treffen ist) und **Bezug** (Code, Tests, Dokumentation).

Vorlage: [0000-vorlage.md](0000-vorlage.md).

## Regeln

- Nummern werden fortlaufend vergeben und nie neu vergeben.
- Eine überholte Entscheidung wird nicht gelöscht, sondern als „abgelöst durch ADR n“ markiert; der neue ADR verweist mit „löst ab“ zurück.
- ADRs ändern sich über dieselben Pull Requests wie der Code. Eine Architekturentscheidung ohne ADR erfüllt die [Definition of Done](../definition-of-done.md) nicht (D9).
- Entscheidungen, die Struktur, Qualitätseigenschaften, Abhängigkeiten, Schnittstellen oder Bauweise betreffen, bekommen einen ADR (Nygard 2011).
