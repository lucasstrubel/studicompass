# Usability-Test StudiCompass: Leitfaden und Beobachtungsbogen

Anleitung für den Usability-Test aus dem [Testkonzept, Abschnitt 12](testkonzept.md#12-validierung-usability-test). Sie ist so geschrieben, dass eine Person den Test ohne weitere Vorbereitung durchführen kann: Vorbereitung, Text zum Vorlesen, Aufgaben mit erwarteter Lösung, Bogen zum Mitschreiben und Auswertung.

Stand: 25.12.2026. Der Test wurde vorbereitet, aber **nicht durchgeführt**, und das Projekt ist ohne ihn abgeschlossen. Es gibt keine Ergebnisse; ob Außenstehende die Folgen verstehen, ist nicht belegt (Befund T-2). Der Leitfaden bleibt als Vorlage stehen, falls jemand den Test später durchführt.

## Inhalt

1. [Zweck](#1-zweck)
2. [Rahmen](#2-rahmen)
3. [Vorbereitung](#3-vorbereitung)
4. [Ablauf einer Sitzung](#4-ablauf-einer-sitzung)
5. [Text zum Vorlesen](#5-text-zum-vorlesen)
6. [Aufgaben](#6-aufgaben)
7. [Nachbefragung](#7-nachbefragung)
8. [Beobachtungsbogen](#8-beobachtungsbogen)
9. [Auswertung](#9-auswertung)
10. [Ergebnis](#10-ergebnis)
11. [Datenschutz und Fairness](#11-datenschutz-und-fairness)
12. [Grenzen des Tests](#12-grenzen-des-tests)

---

## 1 Zweck

Alle automatischen Tests verifizieren: Sie prüfen, ob StudiCompass rechnet und anzeigt, was die Spezifikation verlangt. Ob Studierende die angezeigten Folgen **verstehen**, kann kein automatischer Test zeigen. Das ist Validierung, und sie geht nur mit Menschen aus der Zielgruppe.

Der Test beantwortet eine Frage: **Erkennt jemand, der StudiCompass nicht kennt, ohne Hilfe, welche Folge eine Prüfungsabmeldung hat?**

| Bezug                                                             | Inhalt                                                                                                    |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [QZ-2 Verständlichkeit](architektur/arc42.md#12-qualitätsziele)   | Antwort: erkennt, ob und welcher Meilenstein sich verschiebt. Maß: 4 von 5 benennen die Folge ohne Hilfe. |
| [Risiko R-8](testkonzept.md#81-produktrisiken-und-testtiefe)      | Folgen werden nicht verstanden, obwohl sie richtig berechnet sind; nur durch Validierung prüfbar.         |
| [Befund T-2](testkonzept.md#13-befunde-und-offene-entscheidungen) | Verständlichkeit ist bisher nur im Team geprüft (Teamtest 28.10., [PROZESS.md](PROZESS.md)).              |
| [Endekriterium für ein Release](testkonzept.md#91-kriterien)      | Usability-Test mit dem Kriterium aus QZ-2 bestanden.                                                      |

## 2 Rahmen

| Punkt        | Festlegung                                                                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Teilnehmende | fünf Studierende der TH Mannheim, die StudiCompass nicht kennen. Fünf Personen finden erfahrungsgemäß den größten Teil der schweren Verständnisprobleme; für eine Quote „4 von 5“ ist fünf die Mindestzahl. |
| Auswahl      | mindestens drei aus einem Bachelor der Fakultät Informatik, höchstens zwei aus dem eigenen Kurs; mindestens zwei im 1. bis 3. Semester (die Phase, in der die Bachelorvorprüfung offen ist)                 |
| Ausschluss   | wer die Präsentation vom 13.11. gesehen, am Teamtest teilgenommen oder am Code mitgearbeitet hat                                                                                                            |
| Dauer        | 20 bis 25 Minuten je Person, davon etwa 12 Minuten Aufgaben                                                                                                                                                 |
| Ort          | ruhiger Raum an der Hochschule oder Videokonferenz mit geteiltem Bildschirm der teilnehmenden Person                                                                                                        |
| Gerät        | Laptop mit Google Chrome, Fensterbreite mindestens 1280 px (Desktop-Ansicht mit allen Bereichen in der Kopfzeile). Wer das Smartphone-Format testen will, macht eine eigene Runde, nicht gemischt.          |
| Version      | Produktions-URL https://studicompass-six.vercel.app (Stand `main`); die Version im Bogen notieren: letzter Commit von `main` auf GitHub, die Website selbst zeigt keinen an                                 |
| Rollen       | eine Person moderiert und schreibt mit. Mit zwei Personen: eine moderiert, eine schreibt mit und spricht nicht.                                                                                             |
| Aufzeichnung | keine Ton- oder Bildaufzeichnung; nur handschriftliche oder getippte Notizen im Bogen (Abschnitt 11)                                                                                                        |
| Vergütung    | keine; ein Dank am Ende                                                                                                                                                                                     |

## 3 Vorbereitung

### 3.1 Einmal vor der ersten Sitzung

- [ ] Fünf Termine vereinbaren, Pseudonyme P1 bis P5 in der Reihenfolge der Termine vergeben.
- [ ] Bogen aus Abschnitt 8 fünfmal ausdrucken oder als Datei je Person anlegen.
- [ ] Aufgabenkarten vorbereiten: je Aufgabe ein Zettel mit dem Text aus Abschnitt 6 (Kasten „Aufgabenkarte“), damit alle denselben Wortlaut lesen.
- [ ] Prüfen, dass die Produktions-URL den erwarteten Stand zeigt (Abschnitt 3.3). Ändert sich `main` während der Testreihe, den Test mit der neuen Version neu beginnen oder die Abweichung im Ergebnis vermerken.
- [ ] Probedurchlauf mit einer Person, die nicht mitzählt (z. B. aus dem Team), um Zeiten und Wortlaut zu prüfen.

### 3.2 Vor jeder Sitzung

- [ ] Chrome in einem **Inkognito-Fenster** öffnen: Dann gibt es keinen gespeicherten Demo-Stand aus einer früheren Sitzung. Ohne Inkognito: in StudiCompass unter Einstellungen „Demo zurücksetzen“.
- [ ] https://studicompass-six.vercel.app öffnen. Es erscheint die Einrichtung. Auf **„Demo ohne Einrichtung starten“** klicken. Die Einrichtung gehört nicht zum Test.
- [ ] Die Übersicht zeigt „Guten Abend, Niklas“. Das Browserfenster maximieren, Zoom 100 %.
- [ ] Keine weiteren Tabs, Lesezeichenleiste ausblenden.
- [ ] Bogen mit Pseudonym, Datum und Version beschriften.

### 3.3 Erwarteter Ausgangszustand

StudiCompass rechnet mit einem festen „Jetzt“: **Montag, 25.01.2027, 19:30 Uhr**. Die Persona ist Niklas Brandt, 3. Semester Unternehmens- und Wirtschaftsinformatik. Alle Werte stammen aus Beispieldaten und sind an jedem Tag gleich.

| Wo                                                                      | Was zu sehen ist                                                                                                                               |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Übersicht, „Dein Studienstand“                                          | **45** ECTS von 210, „15 ECTS hinter dem Soll von 60“, Status „Knapp“                                                                          |
| gleiche Karte, Prognosen                                                | Semesterende (Prognose): **75 von 90**; Abschluss (Prognose): „WS 2028/29 – in Regelstudienzeit“                                               |
| Übersicht, „Jetzt wichtig“ (unter dem ECTS-Verlauf, eventuell scrollen) | „Programmierung 2: Abmeldung nur noch bis morgen, 23:59 Uhr“, „noch 1 Tag, 4 Std.“, Schaltfläche „Folgen prüfen“; darunter die Zeile „Quellen“ |
| rechte Spalte, „Nächste Frist danach“                                   | Abmeldung **Datenmanagement**, Do, 28.01.2027, 23:59 (nicht die Frist aus Aufgabe 4)                                                           |
| unten rechts                                                            | Assistent-Button, beim ersten Aufruf mit der Sprechblase „Hallo Niklas!“                                                                       |

**Ist und Prognose nicht verwechseln:** Erreicht sind 45 ECTS, das Soll nach zwei abgeschlossenen Semestern ist 60. Die 75 ECTS sind eine Prognose für das Ende des laufenden Semesters (Soll dann 90). Sie gilt nur, wenn Niklas alle fünf angemeldeten Prüfungen (30 ECTS) besteht. Der Rückstand beträgt in beiden Fällen 15 ECTS.

Weicht etwas davon ab, ist der Demo-Stand nicht frisch: zurücksetzen und neu beginnen.

## 4 Ablauf einer Sitzung

| Zeit (min) | Schritt                                                                 | Abschnitt |
| ---------: | ----------------------------------------------------------------------- | --------- |
|          2 | Begrüßung, Einverständnis, lautes Denken erklären                       | 5.1, 5.2  |
|          1 | Rolle als Niklas erklären                                               | 5.3       |
|          1 | Aufgabe 0: erster Eindruck                                              | 6         |
|         12 | Aufgaben 1 bis 4, nach jeder Aufgabe die Einschätzung der Schwierigkeit | 6         |
|          5 | Nachbefragung                                                           | 7         |
|          1 | Dank, Verabschiedung                                                    | 5.4       |
|          3 | Notizen vervollständigen (ohne die Person)                              | 8         |

Während der Aufgaben gilt:

- Nicht helfen, nicht erklären, nicht bestätigen („genau“, „richtig“). Auf Fragen antworten: „Was würdest du denn vermuten?“ oder „Mach es so, wie du es für richtig hältst.“
- Verstummt die Person, nach etwa 15 Sekunden nachfragen: „Was denkst du gerade?“
- Hilfe nur in zwei festen Stufen (Abschnitt 6.6). Jede Hilfe im Bogen vermerken.
- Eine Aufgabe endet, wenn die Person sagt, sie sei fertig, oder nach der Höchstzeit der Aufgabe.

## 5 Text zum Vorlesen

### 5.1 Begrüßung

> Danke, dass du dir Zeit nimmst. Ich zeige dir heute einen Prototyp, eine Website für Studierende, und möchte sehen, wie gut man sich darin zurechtfindet. Getestet wird die Website, nicht du. Wenn etwas nicht klappt, liegt das an der Website, und genau das möchte ich herausfinden. Du kannst also nichts falsch machen.
>
> Ich habe an der Website mitgearbeitet. Du musst trotzdem keine Rücksicht nehmen: Kritik hilft mir mehr als Lob.

### 5.2 Einverständnis und lautes Denken

> Ich schreibe mit, was du tust und sagst. Ich nehme nichts auf, weder Ton noch Bild, und ich notiere keinen Namen, nur ein Kürzel wie P1. Die Notizen werte ich für eine Studienleistung aus und lösche sie danach. Du kannst jederzeit abbrechen, ohne Begründung. Ist das in Ordnung für dich?

Nur weiter, wenn die Person zustimmt. Zustimmung im Bogen ankreuzen.

> Bitte denk laut: Sag, was du siehst, was du suchst, was du erwartest und was dich überrascht. Das fühlt sich am Anfang komisch an, hilft mir aber sehr. Ich werde während der Aufgaben kaum etwas sagen und dir nicht helfen. Das ist Absicht, nicht unhöflich.

### 5.3 Rolle

> Die Website zeigt nicht deine Daten, sondern die von Niklas. Niklas studiert im 3. Semester Unternehmens- und Wirtschaftsinformatik und arbeitet nebenher 15 Stunden pro Woche. Stell dir vor, du bist Niklas. Heute ist Montagabend, der 25. Januar 2027. Die Daten sind erfunden, und alles, was du klickst, ist nur simuliert. Du kannst also nichts kaputt machen.

### 5.4 Abschluss

> Das war's schon, vielen Dank. Deine Hinweise fließen direkt in die nächste Version ein. Hast du noch Fragen an mich?

Erst jetzt dürfen Fragen zur Website beantwortet und Missverständnisse aufgeklärt werden.

## 6 Aufgaben

Die Aufgabenkarte wird vorgelesen und auf den Tisch gelegt. Die Person beginnt jede Aufgabe auf der Übersicht, außer Aufgabe 3 (sie schließt an Aufgabe 2 an). Wenn nötig, vor der Aufgabe über das Logo zur Übersicht zurückkehren; der Demo-Stand bleibt dabei erhalten.

Die erwarteten Lösungen sind das Testorakel. Sie stammen aus den Beispieldaten und den Regeln (Zeile „Quelle“) und sind in den Systemtests abgesichert (Zeile „automatisch geprüft in“). Die Person sieht sie nie.

### 6.1 Aufgabe 0: erster Eindruck

> **Aufgabenkarte:** Schau dir die Seite 10 Sekunden lang an, ohne etwas anzuklicken. Wofür ist diese Website da?

| Punkt             | Inhalt                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------ |
| Zweck             | prüft, ob der Zweck der Übersicht ohne Erklärung ankommt; Aufwärmen für das laute Denken   |
| erwartete Antwort | sinngemäß: Überblick über den eigenen Studienstand, Fristen oder anstehende Entscheidungen |
| Bewertung         | nur beschreibend, zählt nicht für das Erfolgskriterium                                     |
| beobachten        | was zuerst genannt wird (Studienstand, Frist, Assistent); ob „Knapp“ verstanden wird       |

### 6.2 Aufgabe 1: Studienstand

> **Aufgabenkarte:** Wie viele ECTS fehlen dir gerade zum Soll?

| Punkt                  | Inhalt                                                                                                                                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| erwartete Lösung       | **15 ECTS** (45 ECTS erreicht, Soll 60); wer zusätzlich „Knapp“ nennt, hat den Status verstanden                                                                                                                                                       |
| gelöst, wenn           | die Zahl 15 genannt wird oder die Rechnung 60 − 45. Auch 90 − 75 zählt, weil der Rückstand der Prognose gleich groß ist; im Bogen vermerken, dass Ist und Prognose verwechselt wurden. 45 (als 90 − 45) und 165 (bis zum Abschluss) sind nicht gelöst. |
| Höchstzeit             | 2 Minuten                                                                                                                                                                                                                                              |
| Quelle                 | Regelstudienplan 30 ECTS pro Semester (DR-2, StuPO § 3 Abs. 5, § 56); Ampel nach DR-3 (Beispielregel der App)                                                                                                                                          |
| automatisch geprüft in | `src/features/dashboard/DashboardPage.test.tsx` („45“, „ECTS von 210“, „15 ECTS hinter dem Soll von 60“, „75 von 90“), `e2e/phase5.e2e.ts` („15 ECTS hinter dem Soll“, „75 von 90“)                                                                    |
| beobachten             | wird die Karte „Dein Studienstand“ gefunden; wird „Soll“ verstanden; werden die erreichten 45 ECTS von der Prognose „75 von 90“ unterschieden; wird „Knapp“ als Warnung gelesen                                                                        |

### 6.3 Aufgabe 2: Folge einer Abmeldung (Kernaufgabe für QZ-2)

> **Aufgabenkarte:** Du überlegst, dich von der Klausur in Programmierung 2 abzumelden. Was würde das für dein weiteres Studium bedeuten? Melde dich noch nicht ab, sondern finde es nur heraus.

| Punkt                  | Inhalt                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| erwartete Lösung       | **Das Unternehmensinformatikprojekt verschiebt sich vom SS 2027 ins SS 2028** (ein Jahr), weil die Bachelorvorprüfung fehlt. Dazu: Bachelorarbeit und Abschluss voraussichtlich SS 2029 statt WS 2028/29, Status „Kritisch“. Das Praxissemester bleibt im WS 2027/28.                                                                                                               |
| gelöst, wenn           | der verschobene Meilenstein genannt wird: das Projekt (oder „Praxisprojekt“, „Projekt im 4. Semester“) kommt später. „Das Studium dauert länger“ oder nur die spätere Bachelorarbeit, ohne das Projekt, gilt als **teilweise**. Meint die Person das Praxissemester, ist das falsch: Es verschiebt sich nicht. Bei „Praxisprojekt“ deshalb nachfragen: „Was genau meinst du damit?“ |
| Höchstzeit             | 4 Minuten                                                                                                                                                                                                                                                                                                                                                                           |
| Weg (nicht verraten)   | Übersicht → „Jetzt wichtig“: Der Hinweistext nennt die Folge bereits. Ausführlich über „Folgen prüfen“ → Folgen-Check „Programmierung 2 – antreten oder abmelden?“; alternativ Assistent: „Was passiert, wenn ich Programmierung 2 schiebe?“                                                                                                                                        |
| Quelle                 | Bachelorvorprüfung als Voraussetzung des Projekts: StuPO § 56 Abs. 2 (DR-11); Angebot nur im Sommer: Modulhandbuch UIB (DR-4); Szenario A der Präsentation                                                                                                                                                                                                                          |
| automatisch geprüft in | `src/domain/projection.spec.ts` (Szenario A), `e2e/hero-flow.e2e.ts` („SS 2028“, „SS 2029“)                                                                                                                                                                                                                                                                                         |
| beobachten             | welcher Weg gewählt wird; ob der Hinweistext („Morgen um 23:59 ist Schluss. …“, unter „Jetzt wichtig“ und oben im Folgen-Check) gelesen wird; ob der Folgen-Check überhaupt geöffnet wird; ob „Warum?“ geöffnet wird; ob die Person versehentlich schon abmeldet; ob „Ich trete an“ und „Abmeldung vornehmen“ als gleichwertig wirken                                               |

Meldet sich die Person in Aufgabe 2 schon (simuliert) ab, zählt die Aufgabe trotzdem, wenn die Folge genannt wird. Den Umstand im Bogen notieren; Aufgabe 3 beginnt dann direkt mit dem Rückgängigmachen.

### 6.4 Aufgabe 3: Abmelden und zurücknehmen

> **Aufgabenkarte:** Du entscheidest dich, dich von Programmierung 2 abzumelden. Mach das in der Website. Danach überlegst du es dir anders: Nimm die Abmeldung wieder zurück.

| Punkt                  | Inhalt                                                                                                                                                                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| erwartete Lösung       | „Abmeldung vornehmen“ → Bestätigung „Abmeldung simulieren“ → Übersicht zeigt „Kritisch“ und die Prognose 65 von 90; dann „Rückgängig“ (Meldung unten rechts, etwa 8 Sekunden sichtbar; Hinweis oben auf der Übersicht oder im Studienverlauf; Folgen-Check) → wieder „Knapp“, Prognose 75 von 90. Die erreichten 45 ECTS ändern sich dabei nicht. |
| gelöst, wenn           | die Abmeldung simuliert wurde und die Übersicht am Ende wieder „Knapp“ zeigt                                                                                                                                                                                                                                                                      |
| Höchstzeit             | 3 Minuten                                                                                                                                                                                                                                                                                                                                         |
| automatisch geprüft in | `e2e/hero-flow.e2e.ts` (mit Maus und nur per Tastatur)                                                                                                                                                                                                                                                                                            |
| beobachten             | wird erkannt, dass die Abmeldung nur simuliert ist (Dialog „Im Prototyp wird sie simuliert.“, Kennzeichnung „Simulation“); welcher der drei Wege zum Rückgängigmachen genutzt wird; verschwindet die Meldung, bevor sie gelesen ist                                                                                                               |

**Vor Aufgabe 4** muss die Abmeldung zurückgenommen sein, sonst fehlt Programmierung 2 unter „Jetzt wichtig“ und damit die erwartete Quellenzeile. Hat die Person Aufgabe 3 nicht gelöst, nimmt die moderierende Person die Abmeldung über „Rückgängig“ auf der Übersicht selbst zurück.

### 6.5 Aufgabe 4: Frist und Quelle

> **Aufgabenkarte:** Bis wann kannst du dich von Programmierung 2 abmelden? Und woher weißt du, dass das stimmt?

| Punkt                  | Inhalt                                                                                                                                                                                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| erwartete Lösung       | **morgen, Dienstag 26.01.2027, 23:59 Uhr**; Quelle: StuPO § 7 Abs. 2 (Abmeldung bis zum Tag vor der Prüfung), angezeigt in der Zeile „Quellen“ unter „Jetzt wichtig“ als „StuPO Bachelor (ab 01.09.2026), § 7 Abs. 2, § 12 Abs. 1“, neben dem Modulhandbuch und § 56 Abs. 2; dieselbe StuPO-Stelle steht unter „Fristen“ bei der Abmeldefrist |
| gelöst, wenn           | Datum oder „morgen 23:59“ **und** die StuPO als Quelle genannt werden (der Paragraph ist nicht nötig); nur das Datum, auch mit „POS“ als Quelle, gilt als **teilweise**. Donnerstag, 28.01. ist falsch: Das ist die Frist für Datenmanagement („Nächste Frist danach“).                                                                       |
| Höchstzeit             | 3 Minuten                                                                                                                                                                                                                                                                                                                                     |
| Quelle                 | Regel DR-5 (`src/data/rules.ts`), Frist `d-pr2-abm` (`src/data/deadlines.ts`)                                                                                                                                                                                                                                                                 |
| automatisch geprüft in | `src/features/dashboard/DashboardPage.test.tsx` (Frist, Countdown und Quellen unter „Jetzt wichtig“), `src/features/deadlines/DeadlinesPage.test.tsx` (StuPO bei Abmeldefristen)                                                                                                                                                              |
| beobachten             | wird die Quellenzeile als Beleg wahrgenommen oder überlesen; wird der Bereich „Fristen“ genutzt (dort stehen bei dieser Frist POS als Herkunft des Datums und die StuPO als Regel); wird der Unterschied zwischen Quelle (StuPO) und Kanal (POS) verstanden                                                                                   |

### 6.6 Hilfestufen

Nur wenn die Person nicht weiterkommt: Sie sagt es ausdrücklich, oder sie sucht bis zum Zeitpunkt in der Tabelle ohne Fortschritt. Zuerst H1, H2 frühestens zu diesem Zeitpunkt (halbe Höchstzeit). So bleibt nach der Hilfe noch die andere Hälfte der Zeit.

| Aufgabe | H2 frühestens nach | Ende der Aufgabe (Höchstzeit) |
| ------- | -----------------: | ----------------------------: |
| 1       |           1:00 min |                      2:00 min |
| 2       |           2:00 min |                      4:00 min |
| 3       |           1:30 min |                      3:00 min |
| 4       |           1:30 min |                      3:00 min |

| Stufe | Wortlaut                                                                                                                                                                                                                                                                                          | Wirkung auf die Bewertung             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| H1    | „Was würdest du als Nächstes versuchen?“                                                                                                                                                                                                                                                          | keine: gibt keine Information         |
| H2    | Aufgabe 2 und 3: „Schau dir den Bereich ‚Jetzt wichtig‘ an.“ Aufgabe 3 nach der Abmeldung (der Bereich ist dann leer): „Schau dir den Anfang der Übersicht an.“ Aufgabe 1: „Schau dir die Karte ‚Dein Studienstand‘ an.“ Aufgabe 4: „Schau dir im Bereich ‚Jetzt wichtig‘ die unterste Zeile an.“ | Aufgabe gilt als **mit Hilfe** gelöst |

Die Höchstzeit gilt immer, auch nach einer Hilfe. Ist die Aufgabe dann nicht gelöst: abbrechen, als **nicht gelöst** werten und freundlich zur nächsten übergehen („Danke, das hilft mir schon sehr. Machen wir mit der nächsten weiter.“).

### 6.7 Einschätzung nach jeder Aufgabe

Nach den Aufgaben 1 bis 4 je eine Frage (Single Ease Question):

> Wie leicht oder schwer war diese Aufgabe, von 1 „sehr schwer“ bis 7 „sehr leicht“?

## 7 Nachbefragung

In dieser Reihenfolge, offen fragen und wörtlich mitschreiben:

1. Was ist dir am meisten in Erinnerung geblieben?
2. Wo warst du unsicher oder überrascht?
3. Wenn du morgen wirklich vor dieser Entscheidung stündest: Würdest du dich auf die Angaben verlassen? Warum (nicht)?
4. Was hat dir gefehlt?
5. Würdest du so eine Website nutzen, wenn es sie für dein echtes Studium gäbe?

## 8 Beobachtungsbogen

Je Person ein Bogen. Nur Pseudonym, kein Name, keine Matrikelnummer, keine Angaben, die eine Person erkennbar machen.

```text
Pseudonym: P__   Datum: __.__.____   Uhrzeit: __:__   Version (Commit): ________
Einverständnis gegeben: [ ] ja       Moderation: ____   Protokoll: ____
Studiengang (Kürzel): ______   Semester: [ ] 1–3  [ ] 4–7  [ ] Master
Kennt StudiCompass nicht: [ ] bestätigt     Gerät/Browser/Breite: ______________

AUFGABE 0  Erster Eindruck
  Antwort (wörtlich): ____________________________________________________

AUFGABE 1  ECTS zum Soll                                   Höchstzeit 2 min
  Ergebnis: [ ] gelöst  [ ] mit Hilfe (H2)  [ ] nicht gelöst   Zeit: ___ s
  Genannte Zahl: ______   Bezug: [ ] Ist (45 von 60)  [ ] Prognose (75 von 90)  [ ] unklar
  „Knapp“ verstanden: [ ] ja [ ] nein [ ] nicht erwähnt
  SEQ (1–7): ___
  Beobachtungen / Zitate: ________________________________________________

AUFGABE 2  Folge einer Abmeldung (QZ-2)                    Höchstzeit 4 min
  Ergebnis: [ ] gelöst  [ ] teilweise  [ ] mit Hilfe (H2)  [ ] nicht gelöst
  Zeit: ___ s
  Genannte Folge (wörtlich): ____________________________________________
  Meilenstein genannt: [ ] Projekt SS 2028  [ ] Abschluss später  [ ] anderer: ____  [ ] keiner
  Weg: [ ] Jetzt wichtig  [ ] Studienverlauf  [ ] Assistent  [ ] Module  [ ] anderer: ____
  Folgen-Check geöffnet: [ ] ja [ ] nein   „Warum?“ geöffnet: [ ] ja [ ] nein
    Schon abgemeldet: [ ] ja [ ] nein
  SEQ (1–7): ___
  Beobachtungen / Zitate: ________________________________________________

AUFGABE 3  Abmelden und zurücknehmen                       Höchstzeit 3 min
  Ergebnis: [ ] gelöst  [ ] mit Hilfe (H2)  [ ] nicht gelöst   Zeit: ___ s
  Simulation erkannt: [ ] ja [ ] nein [ ] unklar
  Rückgängig über: [ ] Meldung unten  [ ] Hinweis Übersicht/Verlauf  [ ] Folgen-Check  [ ] anderes
  SEQ (1–7): ___
  Beobachtungen / Zitate: ________________________________________________

AUFGABE 4  Frist und Quelle                                Höchstzeit 3 min
  Ergebnis: [ ] gelöst  [ ] teilweise (nur Datum)  [ ] mit Hilfe (H2)  [ ] nicht gelöst
  Zeit: ___ s
  Genannte Frist: ____________   Genannte Quelle: ____________
  SEQ (1–7): ___
  Beobachtungen / Zitate: ________________________________________________

NACHBEFRAGUNG
  1 Erinnerung: __________________________________________________________
  2 Unsicher / überrascht: _______________________________________________
  3 Verlassen auf Angaben: [ ] ja [ ] eher ja [ ] eher nein [ ] nein  Warum: ____
  4 Gefehlt: _____________________________________________________________
  5 Nutzung: [ ] ja [ ] vielleicht [ ] nein

PROBLEME (je Zeile eines; Schwere 0–4, siehe Abschnitt 9.2)
  Nr | Aufgabe | Was passierte | Wo (Seite, Element) | Schwere
  ___|_________|_______________|_____________________|________
```

## 9 Auswertung

### 9.1 Kennzahlen je Aufgabe

| Kennzahl     | Berechnung                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------- |
| Erfolgsquote | Anzahl „gelöst“ (ohne H2) durch Anzahl Personen; „teilweise“ und „mit Hilfe“ getrennt ausweisen |
| Zeit         | Median der Zeiten der gelösten Durchläufe                                                       |
| Leichtigkeit | Median der SEQ (1–7)                                                                            |
| Wege         | Häufigkeit je Weg (Aufgabe 2 und 3)                                                             |

**Erfolgskriterium (QZ-2):** Aufgabe 2 von mindestens **4 von 5** Personen gelöst, ohne H2 und nicht nur teilweise. Zusätzlich aus dem Testkonzept: Aufgabe 4 von mindestens 4 von 5 mit Quelle gelöst. Aufgaben 1 und 3 haben kein eigenes Kriterium; ihre Befunde gehen in die Liste der Probleme ein.

### 9.2 Schwere der Probleme

Jedes beobachtete Problem bekommt eine Schwere nach Nielsen. Gleiche Probleme bei mehreren Personen werden zusammengefasst; die Häufigkeit steht dabei.

| Schwere | Bedeutung                                                                 | Folge                                   |
| ------: | ------------------------------------------------------------------------- | --------------------------------------- |
|       0 | kein Problem                                                              | –                                       |
|       1 | kosmetisch                                                                | beheben, wenn Zeit ist                  |
|       2 | gering: verzögert, die Person kommt selbst weiter                         | einplanen                               |
|       3 | schwer: Person kommt nur mit Hilfe weiter oder versteht etwas falsch      | vor dem nächsten Release beheben        |
|       4 | kritisch: falsche Entscheidung wahrscheinlich (z. B. Folge nicht erkannt) | sofort beheben, Test danach wiederholen |

### 9.3 Vom Befund zur Änderung

1. Probleme aller Bögen in eine Liste übertragen, zusammenfassen, Schwere und Häufigkeit eintragen.
2. Für jedes Problem mit Schwere 3 oder 4 ein Issue anlegen, mit Pseudonym, Aufgabe und wörtlichem Zitat, ohne Personendaten.
3. Ergebnis in Abschnitt 10 eintragen und Befund T-2 im [Testkonzept](testkonzept.md#13-befunde-und-offene-entscheidungen) aktualisieren: „behoben“, wenn das Kriterium erfüllt ist, sonst „Test durchgeführt, Kriterium verfehlt“ mit Verweis auf die Issues.
4. Nach Änderungen an Übersicht oder Folgen-Check den Test mit **neuen** Personen wiederholen; wer schon teilgenommen hat, kennt die Lösung.

## 10 Ergebnis

Nicht durchgeführt, deshalb leer. Wer den Test später durchführt, trägt die Ergebnisse hier ein.

| Aufgabe                  | gelöst | teilweise | mit Hilfe | nicht gelöst | Zeit (Median) | SEQ (Median) | Kriterium |
| ------------------------ | -----: | --------: | --------: | -----------: | ------------: | -----------: | --------- |
| 1 ECTS zum Soll          |        |         – |           |              |               |              | –         |
| 2 Folge einer Abmeldung  |        |           |           |              |               |              | ≥ 4 von 5 |
| 3 Abmelden, zurücknehmen |        |         – |           |              |               |              | –         |
| 4 Frist und Quelle       |        |           |           |              |               |              | ≥ 4 von 5 |

| Nr. | Problem | Aufgabe | Häufigkeit | Schwere | Issue |
| --- | ------- | ------- | ---------: | ------: | ----- |
|     |         |         |            |         |       |

## 11 Datenschutz und Fairness

- **Datensparsamkeit:** Keine Namen, keine Matrikelnummern, keine Aufzeichnung. Erfasst werden nur Pseudonym, Studiengangskürzel, Semesterbereich und Beobachtungen. Die Zuordnung Pseudonym zu Person wird nicht notiert.
- **Keine echten Studiendaten:** Die Teilnehmenden geben nichts über ihr eigenes Studium ein; sie handeln als Niklas mit Beispieldaten. Die Website sendet keine Daten an einen Server (QS-5), der Demo-Stand liegt nur im Browser und verschwindet mit dem Inkognito-Fenster.
- **Freiwilligkeit:** Abbruch jederzeit ohne Begründung; die Notizen der Person werden dann verworfen.
- **Aufbewahrung:** Bögen bis zum Abschluss der Auswertung, danach löschen oder vernichten. Ins Repository kommen nur die zusammengefassten Ergebnisse aus Abschnitt 10, nie die Bögen.
- **Kein Druck:** Die Teilnahme hat keinen Einfluss auf Noten oder Beziehungen im Kurs. Wer mit der moderierenden Person in einem Abhängigkeitsverhältnis steht (Tutorium, Bewertung), nimmt nicht teil.

## 12 Grenzen des Tests

| Grenze                                                                                                   | Umgang                                                                                                              |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Fünf Personen zeigen Probleme, aber keine belastbaren Quoten.                                            | Quote nur als Kriterium für „gut genug für den Prototyp“ lesen, nicht als statistischen Beleg.                      |
| Die Teilnehmenden spielen eine Persona; echte Betroffenheit und Zeitdruck am Abend vor der Frist fehlen. | Nachbefragung Frage 3 fragt nach dem Vertrauen in einer echten Lage; Zitate dazu gesondert auswerten.               |
| Die moderierende Person hat die Website gebaut (Erwartungseffekt).                                       | fester Wortlaut, feste Hilfestufen, Bewertungsregeln vor dem Test festgelegt; wenn möglich Moderation durch Dritte. |
| Aufgabe 1 bis 4 folgen dem Kernablauf und lenken auf ihn.                                                | Aufgabe 0 ohne Lenkung; Wege und Umwege werden protokolliert.                                                       |
| Nur Desktop-Ansicht.                                                                                     | Smartphone-Format als eigene Runde; die Bedienbarkeit bei 320 px prüfen bereits die Systemtests.                    |
| Kein Test mit assistiven Technologien (Screenreader).                                                    | Barrierefreiheit (QZ-3) prüfen automatische Tests; ein Test mit Betroffenen wäre ein eigener Testlauf.              |
