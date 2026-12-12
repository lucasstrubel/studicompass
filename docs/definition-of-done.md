# Definition of Done und Definition of Ready

Diese Datei legt fest, wann eine Änderung an StudiCompass fertig ist und wann eine Aufgabe bereit ist, begonnen zu werden. Sie gilt für jede Änderung, gleich ob sie von Hand oder mit KI-Assistenz entstanden ist: Wer freigibt, verantwortet (Prozesse III). Hergeleitet ist sie in den [Prozess-Übungen](uebungen/prozesse.md#32-was-in-der-definition-of-done-aus-teil-1-stand-und-was-fehlte).

Die Kriterien sind so formuliert, dass sie prüfbar sind. Wo ein Werkzeug sie prüft, steht es dabei; die übrigen prüft der Review.

## Definition of Ready

Eine Aufgabe darf begonnen werden, wenn:

1. sie verständlich beschrieben ist, als User Story oder als Befund mit Ist und Soll;
2. sie Akzeptanzkriterien hat, die ohne Rückfrage prüfbar sind;
3. Abhängigkeiten geklärt sind (andere Aufgaben, offene Regelfragen, nötige Entscheidungen);
4. sie in einem Branch und einem PR fertig wird; sonst wird sie geteilt;
5. bei Regeln: der Paragraph der StuPO oder die eigene Rechenregel („Beispiel“) feststeht.

## Definition of Done

### Für jeden Pull Request

| Nr. | Kriterium                                                                                                                                                                                                                                                                                  | geprüft durch                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Die Akzeptanzkriterien der Aufgabe sind erfüllt.                                                                                                                                                                                                                                           | Review                                                                                                                                                                                                                |
| D2  | Typprüfung, Linting, Unit-Tests und Build sind grün.                                                                                                                                                                                                                                       | `npm run check`, CI-Job `check`                                                                                                                                                                                       |
| D3  | Die End-to-End-Tests sind grün, Desktop und 390 px.                                                                                                                                                                                                                                        | `npm run e2e`, CI-Job `e2e`                                                                                                                                                                                           |
| D4  | Neues Verhalten hat Tests, die das Verhalten prüfen und bei einer falschen Rechnung rot würden; Fachlogik in `src/domain` ist vollständig unit-getestet.                                                                                                                                   | Review; `npm run coverage` (Schwellen siehe [Testkonzept](testkonzept.md)); bei Änderungen an `src/domain` der Bericht von `npm run mutation` (Workflow `mutation`): neue überlebende Mutanten getötet oder begründet |
| D5  | Die Architekturregeln sind eingehalten (Abhängigkeitsrichtung, keine Systemzeit, keine Daten direkt in der UI, aus den Services nur Typen in der UI, keine Importzyklen).                                                                                                                  | Architekturtest in `src/architecture.test.ts`                                                                                                                                                                         |
| D6  | Jede neue Aussage zu Regeln oder Fristen zeigt ihre Quelle; StuPO-Regeln nennen ihren Paragraphen, eigene Rechenregeln tragen „Beispiel“.                                                                                                                                                  | Review, `src/data/data.test.ts`                                                                                                                                                                                       |
| D7  | Barrierearm: Kontrast AA (Tokens), sichtbarer Fokus, bedienbar per Tastatur, `aria-label` an Icon-Buttons, `prefers-reduced-motion`.                                                                                                                                                       | `tokens.test.ts`, End-to-End per Tastatur für den Kernablauf, Review für neue Seiten                                                                                                                                  |
| D8  | Jeder Datenbereich hat Lade-, Leer- und Fehlerzustand.                                                                                                                                                                                                                                     | Review, Tests mit `FLAGS.simulateErrors` bzw. fehlschlagenden Mock-Services                                                                                                                                           |
| D9  | Die Dokumentation ist angepasst: CLAUDE.md bei neuen Konventionen, TECHNIK.md bei technischen Änderungen, arc42 bei Änderungen an Bausteinen, Schnittstellen oder Sichten, ein ADR bei einer Architekturentscheidung. Die PDFs geänderter Dokumente sind neu erzeugt (`npm run docs:pdf`). | Review; nach `npm run docs:pdf` zeigt `git status` keine geänderte PDF                                                                                                                                                |
| D10 | Keine neuen bekannten Sicherheitslücken in Abhängigkeiten.                                                                                                                                                                                                                                 | `npm audit`, Dependabot                                                                                                                                                                                               |
| D11 | Die Vercel-Preview des Branches läuft (Zielumgebung).                                                                                                                                                                                                                                      | Vercel-Status im PR                                                                                                                                                                                                   |
| D12 | Bei KI-erzeugtem Code: Der Review hat die Fragen aus Prozesse III beantwortet: Was ist tatsächlich getestet? Welche Annahmen sind nicht aufgeschrieben? Was würde keine Testsuite bemerken?                                                                                                | PR-Beschreibung                                                                                                                                                                                                       |
| D13 | Abnahme durch den Verantwortlichen, danach Merge per Squash und Branch gelöscht.                                                                                                                                                                                                           | GitHub                                                                                                                                                                                                                |

### Für ein Release

Zusätzlich zu allen PR-Kriterien:

1. `main` ist grün in allen CI-Jobs, die Produktion auf Vercel zeigt den Stand.
2. Der Kernablauf (Übersicht → Folgen-Check → simulierte Abmeldung → Übersicht → Rückgängig) wurde einmal von Hand in der Produktion durchgespielt.
3. README und Dokumentation beschreiben den ausgelieferten Stand.
4. Tag und Release auf GitHub nach ausdrücklichem OK.

## Bezug

- Vorlesung: Prozesse II (Definition of Ready und Definition of Done), Prozesse III (Praktiken mit KI-Assistenz, „Mergen oder nicht?“).
- Konventionen: [CLAUDE.md](../CLAUDE.md), Abschnitt „Git“.
- Die Checkliste in jedem PR: [.github/pull_request_template.md](../.github/pull_request_template.md).
