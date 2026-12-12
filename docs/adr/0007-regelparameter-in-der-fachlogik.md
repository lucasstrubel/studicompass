# ADR 0007: Regelparameter als Konstanten der Fachlogik, Regeldaten leiten sich ab

**Status:** angenommen (12.12.2026). Anlass: Befund A-1 der [Architektur-Übung](../uebungen/architektur.md#12-den-schnitt-an-zwei-änderungen-prüfen).

## Kontext

Die Auslegung der StuPO ist die Entscheidung, die sich in StudiCompass am ehesten ändert: Sie hat sich in Teil 1 schon einmal grundlegend geändert, und jede neue Fassung der Prüfungsordnung ändert sie wieder ([Architektur-Übung 1.3](../uebungen/architektur.md#13-antwort-für-das-eigene-projekt)). Nach dem Geheimnisprinzip soll genau ein Baustein sie verbergen.

Im Stand `v1.0.0` war sie auf zwei Bausteine verteilt. Die Fachlogik rechnete mit festen Zahlen (`6` und `24` für die Ampel, `3` für offene Grundlagenprüfungen und für Prüfungsversuche). Die Regeldaten in `src/data/rules.ts`, die die Oberfläche als Quelle anzeigt, enthielten dieselben Zahlen noch einmal als Parameter und im Text. Nichts verband beide Stellen: Wer nur eine änderte, bekam eine App, deren angezeigte Regel nicht zur Rechnung passt, und kein Test bemerkte es. Die Oberfläche las `maxAttempts` sogar aus den Daten, während die Fachlogik mit der festen `3` rechnete. Nur für DR-10 gab es schon das Muster einer gemeinsamen Quelle: `LOAD_RULE` in der Fachlogik, von den Daten übernommen.

Kräfte:

- **Richtigkeit und Nachvollziehbarkeit (QZ-1):** Angezeigte Regel und Rechnung müssen übereinstimmen; jede Aussage zeigt ihre Quelle.
- **Schichtrichtung ([ADR 0005](0005-reine-fachlogik-in-domain.md)):** Die Fachlogik darf nicht aus `src/data` importieren. Daten dürfen aus der Fachlogik importieren.
- **Änderbarkeit:** Eine neue Fassung der StuPO soll an einer Stelle eingepflegt werden.
- **Lesbarkeit der Regeltexte:** Die Texte der StuPO-Regeln sind sinngemäße Wiedergaben („höchstens drei“), keine Schablonen mit Ziffern.

### Betrachtete Optionen

1. **Beide Stellen behalten, durch Tests verbinden** (Stand nach PR #76).
2. **Parameter in den Daten als Quelle**, die Fachlogik bekommt sie als Argument. Verlangt, dass jede Rechenfunktion die Regeldaten erhält, und macht die Fachlogik von geladenen Daten abhängig.
3. **Konstanten in der Fachlogik als Quelle**, die Regeldaten übernehmen sie, wie bei DR-10.

## Entscheidung

Wir legen die Zahlen jeder Rechenregel als Konstante in der Fachlogik fest (`TRAFFIC_LIGHT_RULE` für DR-3, `FOUNDATION_RULE` für DR-7, `ATTEMPT_RULE` für DR-8 in `src/domain/rules.ts`, `LOAD_RULE` für DR-10 in `src/domain/load.ts`). Die Fachlogik rechnet nur mit diesen Konstanten. `src/data/rules.ts` übernimmt sie als Parameter; den Text der eigenen Regel DR-3 bildet sie aus ihnen. Texte von StuPO-Regeln bleiben ausgeschriebene Wiedergaben; ein Test prüft, dass das ausgeschriebene Zahlwort zur Konstante passt.

## Konsequenzen

**Positiv**

- Eine Stelle je Regel: Eine neue Fassung der StuPO ändert eine Konstante, Anzeige und Rechnung folgen.
- Die Schichtrichtung bleibt: Daten hängen von der Fachlogik ab, nicht umgekehrt.
- Die Oberfläche zeigt, womit gerechnet wird; ihr Rückfallwert für DR-8 ist dieselbe Konstante.
- Tests sind einfacher: Parameter und Konstante sind gleich gebaut, der Test prüft nur noch Text und Rechnung.

**Negativ**

- Die Regeldaten sind keine reinen Daten mehr; sie importieren Code. Würden Regeln künftig aus einem Dienst geladen (echter Betrieb), müsste die Richtung neu entschieden werden.
- Ausgeschriebene Zahlwörter in StuPO-Texten und Fehlermeldungen bleiben eine zweite Stelle; sie sind durch einen Test gesichert, nicht durch Konstruktion.

**Neutral**

- Kein Verhalten ändert sich; alle Zahlen sind dieselben wie vorher.

## Überprüfen, wenn

- Regeln aus einem Dienst kommen sollen statt aus dem Bundle;
- mehrere Prüfungsordnungen gleichzeitig gelten (z. B. für ältere Jahrgänge): Dann gehören die Parameter zum Studiengang des Studierenden und werden übergeben (Option 2).

## Bezug

- Code: [`src/domain/rules.ts`](../../src/domain/rules.ts), [`src/domain/load.ts`](../../src/domain/load.ts), [`src/data/rules.ts`](../../src/data/rules.ts), [`decision.ts`](../../src/domain/decision.ts), [`projection.ts`](../../src/domain/projection.ts), [`assistant-selectors.ts`](../../src/store/assistant-selectors.ts), [`ComparisonTable.tsx`](../../src/features/decision/ComparisonTable.tsx)
- Tests: `rules.boundaries.test.ts` („rule parameters come from the domain“), `load.test.ts`
- Dokumentation: [arc42, Abschnitt 11.2](../architektur/arc42.md#112-technische-schulden), [Testkonzept, Abschnitt 13](../testkonzept.md#13-befunde-und-offene-entscheidungen)
