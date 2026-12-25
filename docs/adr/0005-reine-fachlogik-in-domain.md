# ADR 0005: Reine Fachlogik in `src/domain`, Schichten mit fester Richtung

**Status:** angenommen (25.10.2026, Konzeptstand [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0)). Nachträglich dokumentiert am 12.12.2026.

## Kontext

Der Nutzen von StudiCompass steht und fällt mit der Richtigkeit der Berechnungen: erreichte ECTS, Status, Prognose bis zum Abschluss, Folgen einer Abmeldung. Diese Berechnungen legen Regeln der StuPO aus (QZ-1). Die Regeln haben sich in Teil 1 grundlegend geändert (von erfundenen zu echten Regeln) und ändern sich mit jeder neuen Fassung der Prüfungsordnung.

Der Code entsteht überwiegend mit KI-Assistenz. Ob er stimmt, muss sich unabhängig vom erzeugten Code prüfen lassen, mit Testfällen, deren erwartete Ergebnisse aus der StuPO stammen (QZ-5; Prozesse III).

Dieselben Berechnungen werden an mehreren Stellen gebraucht: Übersicht, Folgen-Check, Studienverlauf, Assistent, „Jetzt wichtig“. Sie müssen überall dasselbe Ergebnis liefern (QS-7).

Die Oberfläche ändert sich häufig und unabhängig von den Regeln (drei Gestaltungsrunden in Teil 1). React-Komponenten sind aufwendiger zu testen als Funktionen.

Gegenläufig: Strikte Schichten bedeuten Durchreichen, mehr Dateien und Typen; manche Berechnung wäre direkt in einer Komponente schneller geschrieben. Für einen Prototyp ist das Zusatzaufwand.

### Betrachtete Optionen

1. **Berechnungen in den Komponenten** bzw. in Hooks.
2. **Berechnungen im Store** (Aktionen und Selektoren).
3. **Eigene Schicht reiner Funktionen** ohne React und ohne Seiteneffekte, darüber Store und Oberfläche mit fester Abhängigkeitsrichtung.

## Entscheidung

Wir legen die gesamte Fachlogik als reine TypeScript-Funktionen in `src/domain` ab, ohne React-Importe, ohne Seiteneffekte und ohne Zugriff auf Systemzeit, Speicher oder Netz, und testen sie vollständig mit Unit-Tests. Die Abhängigkeiten zeigen nur in eine Richtung: Oberfläche → Store und Selektoren → Fachlogik; Store → Services → Daten. Die Oberfläche importiert nie aus `src/data`.

## Konsequenzen

**Positiv**

- Die Fachlogik ist ohne Browser, ohne React und ohne Zeitabhängigkeit testbar; Tests sind schnell und deterministisch (QZ-5).
- Testfälle lassen sich direkt aus der StuPO ableiten (Äquivalenzklassen, Grenzwerte); Spezifikationstests (`*.spec.ts`) wurden in Teil 1 von einem zweiten Modell aus dem Konzept geschrieben, unabhängig vom Code.
- Alle Ansichten rechnen mit denselben Funktionen, Übersicht und Folgen-Check können sich nicht widersprechen (QS-7).
- Neue Regeln oder Gestaltungsrunden berühren jeweils nur eine Schicht.
- Die Fachlogik ließe sich ohne Änderung in einem Server oder einer anderen Oberfläche wiederverwenden.

**Negativ**

- Mehr Struktur als nötig für einen kleinen Prototyp: Fachmodell (`types.ts`, 311 Zeilen), Selektoren, die Daten für die Fachlogik zusammensetzen.
- Die Regel ist eine Konvention; ohne eigene Prüfung fällt ein Verstoß nicht auf.
- Die Auslegung der StuPO ist dennoch auf zwei Orte verteilt: Zahlen im Code der Fachlogik, Texte und Parameter in `src/data/rules.ts` ([Architektur-Übung 1.2](../uebungen/architektur.md#12-den-schnitt-an-zwei-änderungen-prüfen)).
- Einzelne Module wachsen groß (`projection.ts`, bis zum 25.12.2026 rund 530 Zeilen), weil die Prognose viele Regeln zusammenführt.

## Erfahrungen

- In Teil 1 blieb die Fachlogik bei allen drei Gestaltungsrunden unverändert; die Umstellung auf echte Regeln betraf Fachlogik und Daten, nicht die Oberfläche.
- Seit Teil 2 prüft ein Architekturtest (`src/architecture.test.ts`) die Abhängigkeitsrichtung automatisch: `src/domain` importiert weder React noch Store, Services, Daten oder Oberfläche; die Oberfläche importiert weder `src/data` noch `src/services/mock`. Die Überdeckung der Fachlogik wird gemessen (`npm run coverage`, [Testkonzept](../testkonzept.md)).
- Am 12.12.2026 kamen zwei Regeln hinzu: Die Oberfläche nimmt aus `src/services` nur Typen, und kein Modul in `src` ist Teil eines Importzyklus, Typ-Importe eingeschlossen. Der Zyklustest ist grün, nachdem der bekannte Zyklus zwischen Store und Selektoren (Befund A-4) mit `src/store/state.ts` aufgelöst wurde. Die Liste der bekannten Verstöße ist leer, seit die Kanalbeschriftungen in `src/domain/channels.ts` liegen (Befund T-1).
- Ebenfalls seit dem 12.12.2026 liegen Regelparameter als Konstanten in der Fachlogik ([ADR 0007](0007-regelparameter-in-der-fachlogik.md)); `src/data/rules.ts` importiert sie. Das ist die erlaubte Richtung Daten → Fachlogik.
- Ein Mutationstest mit Stryker (`npm run mutation`) misst, wie viele eingebaute Fehler die Tests der Fachlogik finden ([Testkonzept, Abschnitt 11](../testkonzept.md#11-wirksamkeit-der-tests-mutationstest)). Das geht nur, weil die Fachlogik ohne Oberfläche und Store testbar ist: Ein Lauf über alle Mutanten dauert wenige Minuten.
- Am 25.12.2026 wurde die Prognose in Teilberechnungen zerlegt (`plan-placement.ts`, `plan-milestones.ts`, `plan-consequences.ts`). Weil die Fachlogik rein ist, ließ sich das alte Modul direkt mit dem neuen vergleichen: 30.000 erzeugte Studienstände ergaben dieselben Pläne und Fehlermeldungen.

## Überprüfen, wenn

- Regeln nicht mehr im Code, sondern als Konfiguration gepflegt werden sollen (z. B. durch das Prüfungsamt);
- Berechnungen auf einem Server stattfinden sollen.

## Bezug

- Code: [`src/domain/`](../../src/domain/), [`src/store/selectors.ts`](../../src/store/selectors.ts)
- Tests: `src/domain/*.test.ts`, `src/domain/*.spec.ts`, `src/architecture.test.ts`
- Dokumentation: [arc42, Abschnitte 4 und 5](../architektur/arc42.md), CLAUDE.md („Architektur“)
- Vorlesung: Architektur I (Geheimnisprinzip, Kopplung und Kohäsion), Architektur II (Schichten, MVC, Architekturregeln als Tests)
