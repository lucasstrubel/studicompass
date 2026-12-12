# ADR 0003: „Jetzt“ nur über `DEMO_NOW`

**Status:** angenommen (25.10.2026, Konzeptstand [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0)). Nachträglich dokumentiert am 12.12.2026.

## Kontext

Fast alles, was StudiCompass zeigt, hängt vom aktuellen Zeitpunkt ab: das laufende Semester, ob eine Abmeldefrist noch läuft, wie viele Tage bis zur nächsten Frist bleiben, welche Mitteilungen neu sind, welches Semester als Soll gilt. Der Kernablauf der Präsentation braucht eine bestimmte Lage: Niklas ist im 3. Semester, die Abmeldefrist für Programmierung 2 läuft noch, die Prüfung liegt in der Zukunft.

Die Beispieldaten sind auf einen Zeitpunkt hin erfunden. Mit der Systemzeit würde sich die Lage täglich verschieben: Fristen liefen ab, Semester wechselten, die Demo zeigte an jedem Tag etwas anderes. Tests mit der Systemzeit wären flaky (Qualität II: „Ursachen sind meist Zeit, Reihenfolge, Netz oder Zufall“) und müssten Zeit simulieren (QZ-5, QS-3).

Die Hochschule liegt in Deutschland; Nutzende in anderen Zeitzonen oder Testläufe auf Servern in UTC sollen dieselben Daten und Uhrzeiten sehen.

Gegenläufig: Eine feste Zeit macht die App im Alltag unbrauchbar, sie zeigt immer denselben Montagabend. Eine Uhr, die nicht mitläuft, kann irritieren (Countdown bewegt sich nicht).

### Betrachtete Optionen

1. **Systemzeit** (`new Date()`) mit Beispieldaten, die relativ zum heutigen Tag erzeugt werden.
2. **Systemzeit**, in Tests mit Fake-Timern überschrieben.
3. **Fester Zeitpunkt** als Konstante, überall verwendet.
4. **Uhr als übergebene Abhängigkeit** (`now()`-Funktion), im Prototyp fest belegt.

## Entscheidung

Wir legen den Zeitpunkt „jetzt“ als Konstante `DEMO_NOW` fest (Montag, 25.01.2027, 19:30 Uhr, Europe/Berlin) und verwenden in Komponenten, Store und Fachlogik ausschließlich diese Konstante, nie `new Date()` ohne Argument oder `Date.now()`. Datum und Uhrzeit zeigen wir in der Zeitzone `Europe/Berlin` (`DEMO_TIME_ZONE`), unabhängig vom Gerät.

## Konsequenzen

**Positiv**

- Demo und Präsentation zeigen jederzeit dieselbe Lage; die Abmeldefrist liegt immer in der Zukunft.
- Tests sind reproduzierbar, unabhängig von Datum und Zeitzone des Rechners; keine Fake-Timer für die Uhrzeit nötig (QZ-5, QS-3).
- Die Fachlogik bekommt Zeit als Wert (über `currentTerm` und Fristen im Zustand) und bleibt rein.
- Gleiche Anzeige für alle, auch bei Playwright-Läufen in der CI (UTC-Server, Test mit `timezoneId: Europe/Berlin`).

**Negativ**

- Die App ist ohne Code-Änderung nicht alltagstauglich; für einen echten Betrieb muss „jetzt“ wieder die echte Zeit werden.
- Countdowns laufen nicht; die Oberfläche zeigt immer dieselbe Restzeit bis zur Frist, egal wann man sie öffnet.
- Die Regel muss eingehalten werden, ohne dass der Compiler hilft; ein versehentliches `new Date()` fällt ohne eigene Prüfung nicht auf.
- Die Sandbox- und Testdaten sind an genau dieses Datum gebunden; ein neuer Zeitpunkt erfordert, alle Beispieldaten mitzuziehen.

**Neutral**

- `new Date(wert)` mit Argument ist erlaubt und nötig (Fristen aus den Daten lesen); verboten ist nur das Lesen der Systemzeit.

## Erfahrungen

- Seit Teil 2 prüft ein Architekturtest (`src/architecture.test.ts`), dass `src` außer in Tests kein `new Date()` ohne Argument und kein `Date.now()` enthält. Damit ist der dritte negative Punkt entschärft.
- Option 4 (Uhr als Abhängigkeit) wäre der Weg in einen echten Betrieb: `DEMO_NOW` würde dann der Standardwert einer übergebenen Uhr, wie im Entwurf für den Store vorgeschlagen ([Architektur-Übung 2.5](../uebungen/architektur.md#25-ein-besserer-entwurf)).
- Beim Umbau des Stores am 12.12.2026 wurde Option 4 bewusst **nicht** umgesetzt. Die Selektoren rechnen ebenfalls mit `DEMO_NOW`; eine nur dem Store übergebene Uhr hätte zwei Zeitquellen geschaffen, die auseinanderlaufen können. Diese Entscheidung bleibt deshalb unverändert. Eine Uhr als Abhängigkeit müsste Store und Selektoren gemeinsam erreichen ([Architektur-Übung 2.7](../uebungen/architektur.md#27-umsetzung-am-12122026)).

## Überprüfen, wenn

- StudiCompass mit echten Daten betrieben werden soll;
- Fristen, die in der Präsentation in der Zukunft liegen sollen, an `DEMO_NOW` vorbeiwandern (z. B. nach einer Änderung der Beispieldaten).

## Bezug

- Code: [`src/config/demo.ts`](../../src/config/demo.ts) (`DEMO_NOW`, `DEMO_TIME_ZONE`, `DEMO_CURRENT_TERM`), [`src/lib/zoned-time.ts`](../../src/lib/zoned-time.ts)
- Tests: `src/architecture.test.ts` (keine Systemzeit), [`zoned-time.test.ts`](../../src/lib/zoned-time.test.ts), Playwright-Konfiguration (`timezoneId`)
- Dokumentation: [arc42, Abschnitt 8.1](../architektur/arc42.md#81-zeit), CLAUDE.md („Architektur“)
- Vorlesung: Qualität II (flaky Tests, Testdoubles), Architektur II (Dependency Injection)
