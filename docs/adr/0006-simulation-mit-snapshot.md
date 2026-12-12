# ADR 0006: Simulierte Aktionen im Store mit Snapshot

**Status:** angenommen (25.10.2026, Konzeptstand [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0); umgesetzt 27.10.2026 mit dem Folgen-Check, P3-03). Nachträglich dokumentiert am 12.12.2026.

## Kontext

Der Kernablauf endet mit einer Entscheidung: Niklas meldet sich von Programmierung 2 ab oder tritt an. Damit der Prototyp den Nutzen zeigt, muss die Entscheidung Wirkung haben: Die Übersicht soll danach den neuen Status zeigen, der Studienverlauf die verschobenen Meilensteine (QZ-2). In der Präsentation und in Tests muss sich der Ablauf beliebig oft wiederholen lassen.

Eine echte Abmeldung ist nicht möglich (keine Anbindung, ADR 0001) und wäre im Prototyp auch nicht gewollt. Die Oberfläche darf keine echten POS- oder Moodle-Oberflächen nachbilden und muss deutlich zeigen, dass nichts übermittelt wurde (CLAUDE.md). Ethisch soll die App informieren, nicht lenken: Eine Simulation, die man zurücknehmen kann, lädt zum Ausprobieren ein, ohne Druck in eine Richtung.

Die Prüfungsdaten kommen aus dem POS-Service und werden bei jedem Start neu geladen (ADR 0004: nur Nutzeränderungen werden gespeichert). Die Entscheidung muss das Neuladen überstehen, sonst wäre der Ablauf in der Präsentation fragil.

Gegenläufig: Ein Zustand „simuliert abgemeldet“ neben den echten Prüfungsdaten heißt, dass jede Berechnung beides zusammenführen muss. Rückgängig über mehrere Schritte (Verlauf) wäre mächtiger, aber aufwendiger.

### Betrachtete Optionen

1. **Prüfungsdaten im Store direkt ändern** (Status auf „abgemeldet“), Rückgängig durch erneutes Laden.
2. **Liste der simulierten Entscheidungen** neben den Prüfungsdaten, beim Ableiten des akademischen Zustands eingerechnet; vor jeder Entscheidung ein Snapshot dieser Liste für Rückgängig.
3. **Vollständiger Verlauf** (Undo-Stack) aller Änderungen.

## Entscheidung

Wir speichern simulierte Entscheidungen als Listen von Prüfungs-IDs (`withdrawnExamIds`, `confirmedExamIds`) im Store, rechnen sie erst beim Ableiten des akademischen Zustands in die Prüfungsdaten ein und sichern vor jeder Entscheidung einen Snapshot dieser Listen, den „Rückgängig“ wiederherstellt. Die Simulation ist in der Oberfläche als solche gekennzeichnet; Übergaben an Originalsysteme erscheinen nur als neutraler Hinweis („Im echten Betrieb …“).

## Konsequenzen

**Positiv**

- Die geladenen Prüfungsdaten bleiben unverändert; die Simulation ist eine dünne Schicht darüber, Rückgängig ist trivial und zuverlässig.
- Entscheidung und Snapshot werden gespeichert und überstehen das Neuladen, auch „Rückgängig“ funktioniert danach noch.
- Übersicht, Folgen-Check und Studienverlauf zeigen dieselbe Wirkung, weil alle über denselben abgeleiteten Zustand rechnen (QS-7).
- `selectUndoableExamId` stellt sicher, dass „Rückgängig“ an einer Prüfung nur deren Entscheidung zurücknimmt.
- Der Ablauf ist beliebig oft wiederholbar; „Demo zurücksetzen“ stellt den Ausgangszustand her.

**Negativ**

- Nur eine Ebene Rückgängig: Nach zwei Entscheidungen lässt sich nur die letzte zurücknehmen.
- Die Prüfung der Frist steht in der Store-Aktion (`withdrawExam`), nicht in der Fachlogik; die Fachlogik (`compareDecision`) prüft ihrerseits den Status. Die Regeln „wann ist eine Abmeldung möglich“ sind damit auf zwei Bausteine verteilt.
- Jede neue Art simulierter Aktion braucht eine eigene Liste und eigene Regeln zum Einrechnen.

**Neutral**

- Was-wäre-wenn im Studienverlauf (`whatIf`) ist bewusst flüchtig und wird bei einer Entscheidung verworfen.

## Überprüfen, wenn

- Aktionen echt an ein System übergeben werden sollen (dann wird die Simulation zur Vorschau vor einer echten Aktion);
- mehrere Entscheidungen nacheinander zurückgenommen werden sollen.

## Bezug

- Code: [`src/store/slices/simulation.ts`](../../src/store/slices/simulation.ts) (`withdrawExam`, `confirmAttend`, `undo`, `snapshot`; bis zum Umbau vom 12.12.2026 in `demo-store.ts`), [`src/store/state.ts`](../../src/store/state.ts) (Verhalten bei ungültiger Prüfung, Befund T-6), [`src/store/selectors.ts`](../../src/store/selectors.ts) (`selectAcademicState`, `selectUndoableExamId`), [`src/components/common/WithdrawalNotice.tsx`](../../src/components/common/WithdrawalNotice.tsx)
- Tests: [`demo-store.test.ts`](../../src/store/demo-store.test.ts), [`DecisionPage.test.tsx`](../../src/features/decision/DecisionPage.test.tsx), `e2e/hero-flow.e2e.ts` (Ablauf mit Maus und Tastatur)
- Dokumentation: [arc42, Abschnitte 6.1 und 8.5](../architektur/arc42.md)
