# ADR 0008: Die Fachlogik weist ungültige Eingaben mit `RangeError` ab

**Status:** angenommen (12.12.2026). Anlass: Befunde T-3 und T-5 der [Qualitäts-Übung](../uebungen/qualitaet.md#1-qualität-i-testfälle-aus-der-spezifikation).

## Kontext

Die Übung Qualität I fragt: „Steht irgendwo, was bei ungültigen Eingaben passieren soll?“ Für StudiCompass war die Antwort uneinheitlich:

- `compareDecision` warf bei einer nicht angemeldeten Prüfung einen `RangeError` mit deutscher Meldung, die der Folgen-Check anzeigt; ein fehlendes Modul meldete es aber ebenfalls als „nicht angemeldet“ (T-5).
- `trafficLight` prüfte nichts. NaN ergab „Knapp“, negative ECTS wirkten wie ein großer Rückstand, eine negative Zahl offener Prüfungen wie null (T-3). Ein Test für diese Fälle hatte kein Orakel und stand als `it.todo` im Code.

Kräfte:

- **Richtigkeit (QZ-1):** Eine Ampel, die aus unsinnigen Werten einen plausiblen Status macht, verschleiert einen Fehler weiter oben.
- **Testbarkeit (QZ-5):** Ohne festgelegtes Verhalten gibt es für ungültige Klassen keinen Test.
- **Robustheit der Oberfläche:** Die Ampel wird beim Darstellen berechnet. Eine Ausnahme dort würde eine Seite abbrechen, wenn je ungültige Werte ankämen.
- **Herkunft der Werte:** Die Fachlogik bekommt ihre Werte nur aus Fortschritt und Projektion, die aus geprüften Beispieldaten rechnen (`data.test.ts`). Ungültige Werte sind ein Programmierfehler, keine Nutzereingabe.

### Betrachtete Optionen

1. **Nichts prüfen, als Vorbedingung dokumentieren.** Einfach, aber Fehler bleiben still.
2. **Ungültiges auf einen sicheren Wert abbilden** (z. B. „Kritisch“). Die Oberfläche bricht nie ab, zeigt aber eine Aussage ohne Grundlage.
3. **Mit `RangeError` abweisen**, wie es `compareDecision` schon tut.

## Entscheidung

Wir lassen Funktionen der Fachlogik, die Eingaben prüfen, ungültige Eingaben mit einem `RangeError` und einer deutschen Meldung abweisen. Jede Ursache hat ihre eigene Meldung. Für die Ampel gilt: ECTS (erreicht und Soll) sind endlich und nicht negativ; Verschiebung und offene Grundlagenprüfungen sind ganze Zahlen, offene Prüfungen nicht negativ. Ein Rückstand unter null (vor dem Plan) ist gültig und „Im Plan“; eine Verschiebung von null oder weniger ist keine Verspätung. Wo eine Seite einen solchen Fehler erwarten muss, fängt sie ihn ab und zeigt die Meldung, wie der Folgen-Check (`kind: "blocked"`).

## Konsequenzen

**Positiv**

- Jede ungültige Klasse hat ein festgelegtes Verhalten und einen Test (`rules.boundaries.test.ts`, `decision.boundaries.test.ts`, `projection.boundaries.test.ts`); das `it.todo` ist erledigt.
- Ein Fehler in Fortschritt oder Projektion fällt sofort auf, statt als falsche Ampel durchzurutschen.
- Einheitliche Regel für die ganze Fachlogik, die neue Funktionen übernehmen.

**Negativ**

- Die Übersicht fängt einen Fehler der Ampel nicht ab; ein Programmierfehler würde die Seite abbrechen statt eine falsche Ampel zu zeigen. Das ist gewollt (laut statt still), verlangt aber, dass Fortschritt und Projektion getestet bleiben.
- Jede Prüfung kostet etwas Code und einen Vergleich je Aufruf; bei den Datenmengen des Prototyps ohne Bedeutung.

## Überprüfen, wenn

- Werte für die Fachlogik aus Nutzereingaben oder echten Kanälen stammen, ohne vorher geprüft zu werden: Dann gehört die Prüfung an die Grenze (Adapter oder Store), und die Oberfläche braucht einen Fehlerzustand für die Ampel.

## Bezug

- Code: [`src/domain/rules.ts`](../../src/domain/rules.ts) (`trafficLight`), [`src/domain/decision.ts`](../../src/domain/decision.ts) (`compareDecision`), [`src/domain/projection.ts`](../../src/domain/projection.ts) (`projectPlan`: Verschiebungen, Studienplan ohne Praxissemester), [`src/store/selectors.ts`](../../src/store/selectors.ts) (`selectDecision`, Fall `blocked`)
- Tests: `rules.boundaries.test.ts` („invalid input is rejected“), `decision.boundaries.test.ts`, `projection.boundaries.test.ts` (Klassen u1–u6, [Testkonzept 5.3](../testkonzept.md#53-klassen-von-projectplan))
- Dokumentation: [Qualitäts-Übung 1.3 und 1.4](../uebungen/qualitaet.md#13-comparedecision-folgen-einer-entscheidung), [Testkonzept, Abschnitt 13](../testkonzept.md#13-befunde-und-offene-entscheidungen)
