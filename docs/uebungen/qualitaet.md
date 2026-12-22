# Übungen zu den Qualitäts-Blöcken (Qualität I und II)

Software Engineering 2, Teil 2, Prof. Dr. Kai Eckert. Antworten auf die Aufträge „Und dann Ihr eigenes Projekt“ für StudiCompass, jeweils mit einer kurzen Lösung der Karteo-Übung als Bezug. Die Ergebnisse sind als Tests im Code umgesetzt und fließen in das [Testkonzept](../testkonzept.md) ein.

Bearbeitung: Einzelarbeit.

**Inhalt**

1. [Qualität I: Testfälle aus der Spezifikation](#1-qualität-i-testfälle-aus-der-spezifikation)
2. [Qualität II: Generierte Tests prüfen](#2-qualität-ii-generierte-tests-prüfen)
3. [Befunde und Folgen](#3-befunde-und-folgen)

---

## 1 Qualität I: Testfälle aus der Spezifikation

> Wählen Sie eine Funktion aus Ihrem Projekt aus Teil 1, die Eingaben prüft. Welche Äquivalenzklassen hat sie? Steht irgendwo, was bei ungültigen Eingaben passieren soll?
> (Qualität I, Folie 37)

### 1.1 Bezug: Karteo `kartenLimit`

`int kartenLimit(int seiten, Detailgrad grad)`: 1 bis 300 Seiten, sonst `IllegalArgumentException`, ebenso bei `grad == null`; Grundlimit 3 Karten je Seite für die ersten 20 Seiten, danach 1 Karte je Seite; `KNAPP` halbiert (abgerundet), `AUSFUEHRLICH` verdoppelt, höchstens 500.

| Parameter | Klasse            | Werte und Grenzwerte              |
| --------- | ----------------- | --------------------------------- |
| `seiten`  | g1 gültig         | 1 bis 20: 1, 20                   |
|           | g2 gültig         | 21 bis 300: 21, 300               |
|           | u1 ungültig       | < 1: 0                            |
|           | u2 ungültig       | > 300: 301                        |
| `grad`    | g3, g4, g5 gültig | `KNAPP`, `NORMAL`, `AUSFUEHRLICH` |
|           | u3 ungültig       | `null`                            |

Minimale Testmenge: gültige Klassen kombinieren, ungültige einzeln. 1/`NORMAL` → 3; 20/`KNAPP` → 30; 21/`AUSFUEHRLICH` → 122; 300/`NORMAL` → 340; 0, 301 und `null` je mit Exception; dazu 210 und 211 mit `AUSFUEHRLICH` → 500 und 500.

Die Grenzen, die nicht in den Eingaben stehen: Der Übergang von g1 zu g2 ist eine Grenze der **Berechnung** (ab Seite 21 gilt eine andere Regel), und die Obergrenze 500 betrifft die **Ausgabe** (210 Seiten ergeben genau 500, ab 211 greift die Begrenzung). Das Abrunden bei `KNAPP` prüft erst ein ungerades Grundlimit (21 Seiten: 61 / 2 = 30).

Genau diese zwei Lehren tragen auch bei StudiCompass: Die wichtigsten Grenzen liegen in abgeleiteten Größen, und eine Testmenge ist erst minimal, wenn sie jede Grenze trifft.

### 1.2 Auswahl der Funktionen

StudiCompass hat mehrere Funktionen, die Eingaben prüfen. Bearbeitet sind vier, weil sie zusammen alle Arten zeigen, wie eine Funktion mit ungültiger Eingabe umgehen kann. Die Tabelle zeigt den Stand bei der Bearbeitung (v1.0.0) und, wo sich etwas geändert hat, den Stand nach den Entscheidungen vom 12.12.2026 (Abschnitt 3):

| Funktion               | Ort                                | Verhalten bei ungültiger Eingabe                                                        | Wo steht das?                                                                                                                                | Tests                                   |
| ---------------------- | ---------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `compareDecision`      | `src/domain/decision.ts`           | `RangeError` mit deutscher Meldung; seit T-5 eine eigene Meldung für das fehlende Modul | v1.0.0: nur im Code und im Kommentar der Funktion; jetzt im Kommentar und in [ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md) | `decision.boundaries.test.ts`           |
| `trafficLight`         | `src/domain/rules.ts`              | v1.0.0: keine Prüfung, liefert irgendeinen Status; jetzt `RangeError` (T-3)             | v1.0.0: **nirgends**; jetzt im Kommentar der Funktion und in ADR 0008                                                                        | `rules.boundaries.test.ts`              |
| `withdrawExam` (Store) | `src/store/slices/simulation.ts`   | gibt `false` zurück, ändert nichts                                                      | v1.0.0: nur im Code; jetzt im Kommentar am Interface `DemoState` in `src/store/state.ts` (T-6)                                               | `withdraw.boundaries.test.ts`           |
| `matchAssistant`       | `src/domain/assistant-matching.ts` | gibt `null` zurück, die Oberfläche zeigt einen Hinweis                                  | im Kommentar und in [ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)                                                                  | `assistant-matching.boundaries.test.ts` |

### 1.3 `compareDecision`: Folgen einer Entscheidung

**Spezifikation.** Für eine im aktuellen Semester angemeldete Prüfung liefert die Funktion die Folgen der Optionen „bestehen“, „nicht bestehen“ und „abmelden“. Abmelden ist nur eine Option, solange die Abmeldefrist läuft (seit dem 22.12.2026; vorher genügte, dass es eine gab); Wiederholungen werden von Amts wegen angemeldet und haben keine (DR-15, StuPO § 14 Abs. 1 und 3). Höchstens drei Versuche (DR-8, § 14 Abs. 2 und 6).

**Eingabe.** Studienstand `state` und Prüfungs-ID `examId`. Geprüft werden Eigenschaften der Prüfung, die `examId` bezeichnet.

| Klasse | Beschreibung                                                                | Repräsentant (Testdaten)                 | Erwartet                                                                         | Quelle des Erwarteten |
| ------ | --------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------- | --------------------- |
| g1     | angemeldet, aktuelles Semester, Erstversuch mit Abmeldefrist                | `e-pr2-ws26` (Programmierung 2)          | drei Optionen; Abmelden verbraucht keinen Versuch                                | DR-5 (§ 7 Abs. 2)     |
| g2     | angemeldet, aktuelles Semester, Wiederholung ohne Abmeldefrist              | `e-bwl2-ws26` (BWL 2, 2. Versuch)        | zwei Optionen, kein Abmelden; Nichtbestehen nutzt den 2. Versuch, Hinweis „info“ | DR-15, DR-8           |
| g3     | wie g2, aber zwei Versuche bereits genutzt (**Grenzwert**: letzter Versuch) | BWL 2 mit zusätzlichem Fehlversuch 2     | Nichtbestehen nutzt den 3. Versuch, Schwere „kritisch“, kein nächster Termin     | DR-8                  |
| u1     | unbekannte Prüfung                                                          | `e-unknown`                              | `RangeError` „Die Prüfung ist in diesem Semester nicht angemeldet.“              | Code                  |
| u2     | Prüfung nicht angemeldet (bestanden, abgemeldet, nicht bestanden)           | `e-ei-ws25`, `e-pr2-ss26`, `e-bwl2-ss26` | `RangeError`                                                                     | Code                  |
| u3     | angemeldet, aber in einem anderen Semester                                  | `e-dm-ws26` mit Semester SS 2027         | `RangeError`                                                                     | Code                  |
| u4     | drei Versuche bereits genutzt (**Grenzwert**: einer mehr als g3)            | BWL 2 mit zusätzlichem Fehlversuch 3     | `RangeError` „Es sind bereits drei Prüfungsversuche genutzt.“                    | DR-8, Code            |
| u5     | Modul der Prüfung fehlt im Studienstand                                     | `e-pr2-ws26` ohne Modul `m-pr2`          | `RangeError` „Zu dieser Prüfung fehlt das Modul im Studienstand.“ (seit T-5)     | ADR 0008              |

Gültige Klassen hängen hier nicht von mehreren Parametern ab, die man kombinieren müsste; jede gültige Klasse ist ein eigener Testfall. Ungültige Klassen werden einzeln getestet, damit eine Prüfung nicht eine andere verdeckt.

**Steht irgendwo, was bei ungültigen Eingaben passieren soll?** In v1.0.0 nur im Code und im Kommentar über der Funktion („Requires a registered current-term exam; rejects unknown or already settled exams“). Die StuPO sagt nichts dazu, weil die Frage dort nicht entsteht. Die Tests für u1 bis u5 hielten deshalb das damalige Verhalten fest; ihr Orakel war der Code. Zwei Beobachtungen:

- u1, u2, u3 und u5 hatten dieselbe Meldung. Für u5 war sie irreführend: Die Prüfung ist angemeldet, nur ihr Modul fehlt (Befund T-5). In der App kann u5 nicht auftreten, weil die Beispieldaten konsistent sind (`data.test.ts`).
- Die Zahl 3 in `attemptsBefore >= 3` stand auch als Parameter `maxAttempts` bei DR-8. Ein Parametertest verband zuerst beide Stellen (Befund A-1 aus der [Architektur-Übung](architektur.md)).

**Seit dem 12.12.2026** legt [ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md) das Verhalten fest: Die Fachlogik weist Eingaben, die kein gültiger Studienstand erzeugt, mit `RangeError` und einer deutschen Meldung ab; die Meldung nennt den Grund. u5 hat eine eigene Meldung (T-5), der Test erwartet sie wörtlich. Die Grenze `maxAttempts` kommt aus der Konstanten `ATTEMPT_RULE` in `src/domain/rules.ts`, aus der auch der angezeigte Parameter von DR-8 gebildet wird ([ADR 0007](../adr/0007-regelparameter-in-der-fachlogik.md), A-1). Die Meldung von u4 schreibt die Zahl als Wort („drei“); ein Test prüft, dass das Wort zur Konstanten passt.

### 1.4 `trafficLight`: Ampel des Studienstands

**Spezifikation.** DR-3 (eigene Rechenregel, „Beispiel“): „Bis 6 ECTS Rückstand im Plan, mehr als 6 und weniger als 24 knapp, ab 24 kritisch; verschobene Meilensteine sind kritisch.“ DR-7 (§ 24 Abs. 1): Prüfungen des Hauptstudiums nur, wenn höchstens drei Prüfungsleistungen der Vorprüfung fehlen; mehr als drei offene Grundlagenprüfungen machen den Status kritisch.

**Eingabe.** `trafficLight(earned, target, milestoneShift = 0, openFoundation = 0)`. Die Regel spricht über den **Rückstand** `target − earned`, eine abgeleitete Größe. Wie bei Karteo liegt die wichtigste Grenze also nicht in einem Parameter.

| Größe            | Klasse     | Werte und Grenzwerte                                    | Erwartet                                                                |
| ---------------- | ---------- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| Rückstand        | g1 gültig  | < 0 (vor dem Plan): −1, auch −30                        | Im Plan                                                                 |
|                  | g2 gültig  | 0 bis 6: 0, 6                                           | Im Plan                                                                 |
|                  | g3 gültig  | mehr als 6 und weniger als 24: 7, 23; auch 6,5 und 23,5 | Knapp                                                                   |
|                  | g4 gültig  | ab 24: 24, 210                                          | Kritisch                                                                |
| `milestoneShift` | g5 gültig  | ≥ 1 (verschoben): 1, 2                                  | Kritisch                                                                |
|                  | g5' gültig | 0 (nicht verschoben); auch −1 darf nicht zählen         | wie Rückstand                                                           |
| `openFoundation` | g6 gültig  | 0 bis 3: 0, 3                                           | wie Rückstand                                                           |
|                  | g6' gültig | ≥ 4: 4                                                  | Kritisch                                                                |
| alle             | u ungültig | NaN, negative ECTS, negative Zahl offener Prüfungen     | v1.0.0: **nicht spezifiziert**; jetzt `RangeError`, Klassen u1–u4 unten |

Die Klasse g1 steht nicht ausdrücklich in DR-3. „Bis 6 ECTS“ schließt aber jeden kleineren Rückstand ein, auch einen negativen; wer vor dem Plan liegt, ist im Plan. Das ist eine Auslegung, die als Testfall sichtbar wird, statt stillschweigend im Code zu stehen.

**Eine Lücke zwischen den Klassen.** Bis zum 18.12.2026 hieß es in DR-3 „7–23 knapp“. Ein Rückstand von 6,5 oder 23,5 ECTS gehörte damit zu keiner Klasse, obwohl die Funktion nicht nur ganze ECTS annimmt ([ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md)). Gerechnet hat sie immer „Knapp“, nur der Regeltext ließ den Fall offen. Seither nennt er beide Grenzen ohne Lücke. Alle Module haben ganze ECTS, deshalb bleiben 7 und 23 die Grenzwerte von g3; 6,5 und 23,5 prüfen, dass zwischen den Klassen nichts liegt.

**Minimale Testmenge.** Gültige Klassen kombinieren, Grenzwerte einzeln treffen:

| Test | Rückstand | Shift | offen | Erwartet | deckt ab                     |
| ---- | --------: | ----: | ----: | -------- | ---------------------------- |
| T1   |        −1 |     0 |     0 | Im Plan  | g1 oben, g5', g6 unten       |
| T2   |         0 |     0 |     3 | Im Plan  | g2 unten, g6 oben            |
| T3   |         6 |     0 |     0 | Im Plan  | g2 oben                      |
| T4   |         7 |     0 |     0 | Knapp    | g3 unten                     |
| T5   |        23 |     0 |     3 | Knapp    | g3 oben, g6 oben             |
| T6   |        24 |     0 |     0 | Kritisch | g4 unten                     |
| T7   |         0 |     1 |     0 | Kritisch | g5 unten                     |
| T8   |         0 |     0 |     4 | Kritisch | g6' unten                    |
| T9   |         0 |    −1 |     0 | Im Plan  | Wert neben der Grenze von g5 |
| T10  |       6,5 |     0 |     0 | Knapp    | g3 zwischen 6 und 7          |
| T11  |      23,5 |     0 |     0 | Knapp    | g3 zwischen 23 und 24        |

Die Tests in `rules.boundaries.test.ts` decken diese Fälle ab, teils mit weiteren Repräsentanten (−30, 210). Zusätzlich prüfen zwei **Eigenschaften** jeden ganzzahligen Rückstand von 60 vor bis 210 hinter dem Plan: Mehr Rückstand ergibt nie einen besseren Status, und eine Verschiebung oder vier offene Prüfungen sind immer kritisch (Qualität II, eigenschaftsbasiertes Testen; der Bereich ist klein genug, um ihn vollständig statt zufällig zu prüfen). Das Soll in diesen Tests ist 210 ECTS, damit auch 210 ECTS Rückstand noch zu gültigen, nicht negativen ECTS führen; ein Grenztest prüft den kleinsten gültigen Fall 0 von 0 ECTS.

**Steht irgendwo, was bei ungültigen Eingaben passieren soll?** In v1.0.0 nicht. `trafficLight` prüfte nichts. NaN ergab „Knapp“, weil jeder Vergleich mit NaN falsch ist; negative ECTS wirkten wie ein großer Rückstand; eine negative Zahl offener Prüfungen wie null. Die Funktion bekommt ihre Werte nur aus `progress.ts` und `projection.ts`, die aus geprüften Daten rechnen, deshalb war das kein Fehler im Betrieb. Es war aber eine Lücke der Spezifikation: Ein Test für die ungültige Klasse hatte kein Orakel. Er stand deshalb als `it.todo` im Code (Befund T-3).

**Entscheidung (12.12.2026, [ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md)):** `trafficLight` weist ungültige Eingaben mit `RangeError` ab. Damit hat die ungültige Klasse ein Orakel und zerfällt in vier Klassen, je eine pro Bedingung, jede einzeln getestet:

| Klasse | Bedingung                                      | Repräsentanten (Grenzwert fett) | Erwartet     |
| ------ | ---------------------------------------------- | ------------------------------- | ------------ |
| u1     | ECTS keine endliche Zahl                       | erreicht NaN, Soll ∞            | `RangeError` |
| u2     | ECTS negativ                                   | erreicht **−1**, Soll **−0,5**  | `RangeError` |
| u3     | Verschiebung keine ganze Zahl                  | 0,5; NaN                        | `RangeError` |
| u4     | offene Prüfungen keine ganze Zahl oder negativ | 1,5; **−1**                     | `RangeError` |

Gültig bleiben ein negativer Rückstand (vor dem Plan, g1) und eine negative Verschiebung (g5'): Beides kann eine Rechnung ergeben und hat in DR-3 eine Bedeutung. Die Gegenstücke auf der gültigen Seite der Grenzen sind 0 ECTS (Grenztest 0 von 0) und 0 offene Prüfungen (T1, T2).

### 1.5 `withdrawExam`: Abmeldung simulieren

**Spezifikation.** DR-5 (§ 7 Abs. 2, § 12 Abs. 1): Bei Erstversuchen ist die Abmeldung „bis zum Tag vor der Prüfung“ möglich. Die Beispieldaten speichern die Frist als Zeitpunkt (`withdrawalDeadline`), „jetzt“ ist `DEMO_NOW`. Nach [ADR 0006](../adr/0006-simulation-mit-snapshot.md) ändert eine Abmeldung nur den Store und legt vorher einen Snapshot an.

| Klasse | Beschreibung                            | Repräsentanten                                        | Erwartet                                     |
| ------ | --------------------------------------- | ----------------------------------------------------- | -------------------------------------------- |
| g1     | Frist läuft noch                        | 1 Tag, 1 Minute nach `DEMO_NOW`; **genau** `DEMO_NOW` | `true`, Prüfung abgemeldet, Snapshot gesetzt |
| u1     | Frist abgelaufen                        | 1 Minute, 1 Tag vor `DEMO_NOW`                        | `false`, nichts geändert                     |
| u2     | keine Frist (Wiederholung, DR-15)       | Feld fehlt                                            | `false`                                      |
| u3     | Frist kein gültiges Datum               | „Ende Januar“, „2027-13-45T23:59:00+01:00“            | `false`                                      |
| u4     | Prüfung unbekannt oder nicht angemeldet | `e-unknown`, `e-ei-ws25` (bestanden)                  | `false`                                      |
| u5     | Prüfung bereits abgemeldet              | zweiter Aufruf für dieselbe Prüfung                   | `false`                                      |
| u6     | POS-Daten noch nicht geladen            | Aufruf vor `hydrate()`                                | `false`                                      |

Der Grenzwert liegt auf der Minute: „bis zum“ heißt einschließlich, deshalb ist eine Frist genau zum aktuellen Zeitpunkt noch offen (`deadline < DEMO_NOW` lehnt ab, nicht `<=`). Die Testfälle verändern nicht die Beispieldaten, sondern ersetzen den POS-Service im Test durch einen Stub, der die Frist je Fall setzt. Das ist nur möglich, weil der Store seine Services als Parameter bekommt ([ADR 0001](../adr/0001-service-interface-je-kanal.md)).

**Steht irgendwo, was bei ungültigen Eingaben passieren soll?** Im Code: Rückgabe `false`, kein Snapshot. Die Oberfläche bietet die Abmeldung nur an, wenn sie möglich ist; der Rückgabewert schützt gegen Aufrufe aus veralteten Ansichten (etwa ein zweites Fenster). In v1.0.0 fehlte ein Kommentar am Interface `withdrawExam: (id: string) => boolean`, anders als bei `saveCourseLink` und `saveCoursework` (Befund T-6). Seit dem 12.12.2026 beschreibt ein Kommentar am Interface `DemoState` (`src/store/state.ts`) alle Fälle aus der Tabelle, auch die Grenze „eine Frist genau zu `DEMO_NOW` ist noch offen“; ebenso bei `confirmAttend` und `undo`.

### 1.6 `matchAssistant`: Frage einer Antwort zuordnen

**Spezifikation** ([ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)): Eine Antwort braucht mindestens zwei passende Schlüsselwörter und einen eindeutig besten Eintrag; sonst antwortet der Assistent nicht und zeigt Vorschläge.

| Klasse | Beschreibung                                                      | Repräsentant (synthetischer Katalog X-1, X-2) | Erwartet |
| ------ | ----------------------------------------------------------------- | --------------------------------------------- | -------- |
| g1     | genau ein Eintrag mit Punktzahl ≥ 2                               | „abmelden frist“                              | X-1      |
| g2     | gemeinsames Schlüsselwort, aber ein Eintrag mit höherer Punktzahl | „pruefung frist“ (X-1: 2, X-2: 1)             | X-1      |
| u1     | Punktzahl 1 (**Grenzwert**)                                       | „abmelden“                                    | `null`   |
| u2     | Gleichstand der besten Einträge                                   | „abmelden versuch“ (X-1: 1, X-2: 1)           | `null`   |
| u2'    | ein Schlüsselwort mehrfach                                        | „abmelden abmelden abmelden“                  | `null`   |
| u3     | Schlüsselwort nur als Teil eines Worts                            | „abmeldenfrist“                               | `null`   |
| u4     | leere Frage, nur Leerzeichen oder Zeichen                         | „“, „ “, „?!“                                 | `null`   |

Wiederholte Schlüsselwörter zählen einmal (u2'); sonst könnte ein einzelnes Wort die Schwelle durch Wiederholung überwinden. Dazu prüft ein Test, dass `suggestQuestions` die Grenze `limit` einhält (auch 0). Der synthetische Katalog hält die Testfälle unabhängig vom Wortlaut der echten Antworten, der sich bei jeder Textänderung verschiebt.

---

## 2 Qualität II: Generierte Tests prüfen

> Nehmen Sie eine Anforderung aus Teil 1. Woher käme das erwartete Ergebnis eines Tests dazu? Stünde es im Code, in der Anforderung oder nirgends?
> (Qualität II, Folie 17)

### 2.1 Bezug: Karteo, generierte Tests für `kartenLimit`

Sechs grüne Tests mit 100 % Zeilen- und Zweigüberdeckung, aber:

- **Abweichungen von der Spezifikation:** `seiten >= 300` weist das gültige 300 ab; `grad == null` wirft eine `NullPointerException` statt der `IllegalArgumentException`. Kein Test prüft 300 oder `null`.
- **Fehlende Klassen:** Grenzwerte 1, 20, 21, 300; `AUSFUEHRLICH` mit geprüftem Wert (der Test prüft nur `> 0`); Ausgabegrenze 500; `null`.
- **Unbemerkte Änderungen:** `Math.min(2 * grund, 600)` oder `2 * grund` ohne Obergrenze bleiben grün. `seiten < 20` statt `<= 20` ist äquivalent und von keinem Test zu finden.
- **Bessere Tests:** `assertEquals(340, kartenLimit(300, NORMAL))` findet die erste Abweichung; `assertEquals(500, kartenLimit(211, AUSFUEHRLICH))` bemerkt beide Änderungen an der Obergrenze.

Die Ursache: Die erwarteten Werte stammen aus dem Code, nicht aus der Spezifikation.

### 2.2 Dieselbe Prüfung an StudiCompass

Die bisherigen direkten Tests der Ampel (`rules.spec.ts`) sind gut gewählt: Sie treffen die Grenzen 6/7 und 23/24, die Verschiebung 1 und die offenen Prüfungen 3/4. Gemessen an der Tabelle in 1.4 fehlen aber:

| Fehlende Klasse oder Grenze        | Folge                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| g1 (vor dem Plan)                  | ein Fehler, der Studierende vor dem Plan als „Knapp“ zeigt, bleibt unbemerkt    |
| Rückstand 0 (untere Grenze von g2) | keine Aussage über den Übergang von „vor“ zu „im“ Plan                          |
| Verschiebung 0 und −1              | ein Fehler, der jeden Wert ungleich 0 als Verschiebung wertet, bleibt unbemerkt |
| ungültige Eingabe                  | nicht testbar ohne Spezifikation (T-3); seit ADR 0008 getestet als u1–u4        |

Die Überdeckung von `rules.ts` war trotzdem vollständig. Wie bei Karteo führen die Tests jede Zeile aus, prüfen aber nicht jede Klasse.

### 2.3 Zwei Änderungen, die alle bisherigen Tests überleben

Wie in Aufgabe 3 der Karteo-Übung, aber nicht nur gedanklich: Die Mutanten wurden am 12.12.2026 in `src/domain/rules.ts` eingebaut und die Domain-Tests gestartet.

| Mutant | Änderung                                                  | Wirkung                                                            | 77 bisherige Domain-Tests | mit `rules.boundaries.test.ts` |
| ------ | --------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------- | ------------------------------ |
| A      | `milestoneShift > 0` → `milestoneShift !== 0`             | ein negativer Wert gilt als Verschiebung                           | alle grün: **überlebt**   | getötet (1 Test rot)           |
| B      | `target - earned <= 6` → `Math.abs(target - earned) <= 6` | wer mehr als 6 ECTS vor dem Plan liegt, wird als „Knapp“ angezeigt | alle grün: **überlebt**   | getötet (2 Tests rot)          |

Die zwei Tests, die das verhindern (Aufgabe 4), stehen in `rules.boundaries.test.ts`:

```ts
it("g1: being far ahead of plan never counts as tight (kills the mutant |target − earned| ≤ 6)", () => {
  expect(trafficLight(120, 90)).toBe("onTrack");
});

it("g5: no shift (0) and a negative value do not count as a shift (kills the mutant shift ≠ 0)", () => {
  expect(trafficLight(90, 90, 0)).toBe("onTrack");
  expect(trafficLight(90, 90, -1)).toBe("onTrack");
});
```

Mutant B ist praktisch bedeutsam: Niklas liegt hinter dem Plan und bemerkt ihn nicht, aber wer Module vorzieht und mehr als 6 ECTS vor dem Plan liegt, sähe eine Warnung, die nicht stimmt. Mutant A ist es kaum, solange die Projektion keine negativen Verschiebungen liefert. Er zeigt trotzdem, dass der Wert neben der Grenze ungetestet war. Ein **äquivalenter Mutant** wäre etwa `target - earned > 23` statt `>= 24`: bei ganzzahligen ECTS gleichwertig, von keinem Test zu finden.

### 2.4 Woher käme das erwartete Ergebnis?

Anforderungen aus Teil 1 (Konzept, Präsentation) und die Herkunft ihres Orakels:

| Anforderung aus Teil 1                                                   | Erwartetes Ergebnis stünde …                                                                 | Folge für den Test                                                                                                                                                                           |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| „Zeigt, ob ich im Plan bin“ (Soll 30 ECTS je Semester, 210 gesamt)       | **in der Anforderung:** StuPO § 3 Abs. 5 und § 56 (210 ECTS, 30 je Semester; DR-2)           | unabhängig vom Code ableitbar: 3 Semester → Soll 90                                                                                                                                          |
| „Ampel mit Im Plan / Knapp / Kritisch“                                   | **in der Anforderung**, aber als eigene Regel des Teams (DR-3 „Beispiel“)                    | Orakel ist eine Teamentscheidung; der Test prüft Konsistenz mit dem angezeigten Regeltext (Parametertest)                                                                                    |
| „Was passiert, wenn ich mich von Programmierung 2 abmelde?“ (Szenario A) | **in der Anforderung:** vor dem Code von Hand gerechnet (65 ECTS, Kritisch, Projekt SS 2028) | `projection.spec.ts`; stimmt der Code nicht, ist entweder die Rechnung oder der Code falsch: beides prüfen                                                                                   |
| „Höchstens drei Versuche“                                                | **in der Anforderung:** StuPO § 14 Abs. 2 und 6                                              | Grenzwert 2/3 Versuche aus dem Gesetzestext                                                                                                                                                  |
| „Abmelden bis zum Tag vor der Prüfung“                                   | **in der Anforderung** (§ 7 Abs. 2), aber die Uhrzeit der Frist **nirgends**                 | Annahme „einschließlich, auf die Minute“; im Test benannt                                                                                                                                    |
| „Der Assistent beantwortet Fragen mit Quelle“                            | **im Code** bzw. in den Daten: Antworttexte stehen im Katalog                                | Gefahr der Tautologie: Ein Test, der den Antworttext aus dem Katalog liest und vergleicht, prüft nichts. Geprüft werden deshalb Zuordnung (Schwellen) und Quellenpflicht, nicht der Wortlaut |
| „Die Folgen sind ohne Vorwissen verständlich“                            | **nirgends** im Code; nur bei Menschen                                                       | kein automatischer Test möglich; Usability-Test mit Erfolgskriterium (Testkonzept, Abschnitt 12)                                                                                             |
| „Countdown bis zur nächsten Frist“                                       | **in der Anforderung** plus festem „jetzt“ (`DEMO_NOW`)                                      | erst durch die feste Zeit wird das Ergebnis vorab angebbar                                                                                                                                   |

Die Spalte zeigt das Muster aus Qualität II: Wo das Erwartete nur im Code steht, beweist ein grüner Test wenig. Bei StudiCompass betrifft das vor allem die Prüfung ungültiger Eingaben (1.3, 1.4) und die Texte des Assistenten.

### 2.5 Nicht deterministische Komponenten

Karteo erzeugt Karten mit einem Sprachmodell und hat deshalb ein Orakelproblem. StudiCompass hat keines, und das ist eine Folge von Entscheidungen:

- Der Assistent ist ein **Antwortkatalog** mit Schlüsselwort-Zuordnung, kein Sprachmodell ([ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)). Gleiche Frage, gleiche Antwort.
- „Jetzt“ ist fest (`DEMO_NOW`, [ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md)); Fristen und Countdowns sind vorab bekannt.
- Die Latenz der Mocks ist fest (500 ms), im Test 0 ms.

Käme im echten Betrieb ein Sprachmodell hinzu, gälte das Vorgehen aus Qualität II: Eigenschaften jeder Antwort (nennt eine Regel aus dem Katalog, nennt ihren Paragraphen, erfindet keine Frist), **metamorphe Beziehungen** (eine umformulierte Frage ergibt dieselbe Regel; eine Frage mit anderem Modul nennt das andere Modul), eine Bewertung an einem **Referenzsatz** von Fragen mit geprüften Antworten vor jedem Modellwechsel und die Rückmeldung im Betrieb („Antwort hilfreich?“).

---

## 3 Befunde und Folgen

| Nr. | Befund                                                                                | Umsetzung (Stand 12.12.2026)                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-3 | Verhalten von `trafficLight` bei ungültiger Eingabe ist nicht spezifiziert            | behoben: `RangeError` nach [ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md); `it.todo` ersetzt durch acht Tests (u1–u4)                                                              |
| T-5 | `compareDecision` meldet bei fehlendem Modul „nicht angemeldet“                       | behoben: eigene Meldung „Zu dieser Prüfung fehlt das Modul im Studienstand.“, Test u5 erwartet sie                                                                                                  |
| T-6 | Rückgabewert von `withdrawExam` ist am Interface nicht beschrieben                    | behoben: Kommentar an `withdrawExam`, `confirmAttend` und `undo` in `src/store/state.ts`                                                                                                            |
| –   | Klassen g1 und Verschiebung 0/−1 der Ampel waren ungetestet, zwei Mutanten überlebten | umgesetzt: `rules.boundaries.test.ts`; seither prüft Stryker die ganze Fachlogik ([Testkonzept 11](../testkonzept.md#11-wirksamkeit-der-tests-mutationstest))                                       |
| A-1 | Regelparameter doppelt (aus der Architektur-Übung)                                    | behoben: eine Quelle in `src/domain/rules.ts`, aus der `src/data/rules.ts` die Parameter bildet ([ADR 0007](../adr/0007-regelparameter-in-der-fachlogik.md)); Tests prüfen Parameter und Zahlwörter |

Alle Befunde stehen gesammelt im [Testkonzept, Abschnitt 13](../testkonzept.md#13-befunde-und-offene-entscheidungen).
