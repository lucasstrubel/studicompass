# ADR 0002: Assistent als Antwortkatalog statt Sprachmodell

**Status:** angenommen (25.10.2026, Konzeptstand [`m0`](https://github.com/lucasstrubel/studicompass/tree/m0)). Nachträglich dokumentiert am 12.12.2026; Titel und Kontext entstanden in der [Architektur-Übung 3](../uebungen/architektur.md#3-architektur-iii-einen-adr-schreiben).

## Kontext

Studierende stellen Fragen zur Prüfungsordnung, deren Antworten Folgen haben: ob eine Abmeldung als Versuch zählt, wann eine Wiederholung stattfindet, was für das Praxissemester fehlt. Qualitätsziel QZ-1 verlangt, dass jede Aussage zu Regeln ihre Quelle mit Paragraph nennt. Eine erfundene oder ungenaue Antwort wiegt schwerer als keine, weil sie zu einer Entscheidung mit Folgen führen kann. Die Forschung in Teil 1 zeigte, dass Studierende bei Antworten wissen wollen, wo sie stehen.

Gleichzeitig sollen Fragen in eigenen Worten möglich sein, nicht nur über ein Menü. Die Antwort soll den eigenen Studienstand einbeziehen („Für dich heißt das“). Für Fälle, die die Regeln nicht eindeutig klären (Auslandssemester, Härtefall), muss es einen Weg zur zuständigen Stelle geben.

Randbedingungen: keine Server-Komponente, keine Requests an fremde Server, keine laufenden Kosten (arc42 Abschnitt 2). Ein Sprachmodell eines Anbieters bräuchte einen Schlüssel, der nicht im Browser liegen darf, also eine Server-Komponente, und es verursacht Kosten je Anfrage. Ein selbst betriebenes Modell bräuchte einen Server mit erheblichem Betriebsaufwand. Die Fragen enthielten personenbezogene Angaben zum Studium, die dann den Browser verließen.

Testbarkeit (QZ-5): Ausgaben eines Sprachmodells sind nicht deterministisch; prüfen lassen sie sich nur über Eigenschaften und Bewertungen an einem Referenzsatz (Qualität II), nicht über ein festes erwartetes Ergebnis.

Gegenläufig: Ein Sprachmodell versteht Formulierungen weit besser als ein Abgleich von Schlüsselwörtern, beantwortet auch Fragen außerhalb eines Katalogs und wirkt zeitgemäß. Ein Katalog deckt nur ab, was vorher aufgeschrieben wurde.

### Betrachtete Optionen

1. **Sprachmodell eines Anbieters**, ggf. mit Abruf der StuPO-Abschnitte (Retrieval).
2. **Selbst betriebenes Sprachmodell.**
3. **Antwortkatalog mit deterministischem Abgleich**: vorbereitete Antworten mit Quelle; die Frage wird über Normalisierung und Schlüsselwörter einem Eintrag zugeordnet.
4. **Nur Menü** ohne freie Eingabe.

## Entscheidung

Wir beantworten Fragen aus einem vorbereiteten Antwortkatalog und ordnen freie Fragen deterministisch zu: über eine exakte Übereinstimmung oder mindestens zwei Schlüsselwörter, die eindeutig auf einen Eintrag zeigen. Ist die Zuordnung nicht eindeutig, sagt der Assistent das und schlägt bis zu drei Katalogfragen vor; Sonderfälle gehen nie an eine Katalogantwort, sondern an die zuständige Stelle mit einer vorbereiteten Anfrage.

Einzelheiten:

- Katalog als Daten: `src/data/assistant-catalog.ts` (zwölf Einträge, je Antwort, Regel-IDs, zuständige Stelle, Schlüsselwörter), Rückfall in `assistant-fallback.ts`.
- Abgleich als reine Funktion: `src/domain/assistant-matching.ts` (`normalizeQuestion`, `isSpecialCase`, `matchAssistant`, `suggestQuestions`).
- „Für dich heißt das“ wird aus dem Studienstand berechnet (`src/store/assistant-selectors.ts`), nicht im Katalog festgeschrieben.
- Die Oberfläche (assistant-ui) stellt einen Chat dar; sie ist von der Art der Antwortfindung unabhängig.

## Konsequenzen

**Positiv**

- Jede Antwort hat eine Quelle mit Paragraph und eine zuständige Stelle (QZ-1); der Assistent erfindet nichts.
- Ehrlich bei Unklarheit: kein Raten, sondern Nachfrage mit Vorschlägen.
- Vollständig testbar mit festen erwarteten Ergebnissen (`assistant-matching.test.ts`, End-to-End-Test aller Katalogfragen).
- Keine Server-Komponente, keine Kosten, keine Daten außerhalb des Browsers.
- Antwortet sofort; die sichtbare Verzögerung von 800 ms ist bewusst gesetzt, damit die Antwort als Antwort wahrgenommen wird.

**Negativ**

- Nur Fragen, die im Katalog vorbereitet sind, werden beantwortet; alle anderen enden in Vorschlägen oder beim Hinweis auf die zuständige Stelle.
- Die Zuordnung über Schlüsselwörter ist empfindlich gegenüber ungewöhnlichen Formulierungen, Tippfehlern und Verneinungen.
- Der Katalog muss bei jeder Änderung der StuPO von Hand gepflegt werden.
- Ein Chat-Fenster weckt Erwartungen an ein Sprachmodell, die der Katalog nicht erfüllt.

**Neutral**

- Weil die Oberfläche von der Antwortfindung getrennt ist, ließe sich ein Sprachmodell später hinter derselben Darstellung einsetzen, etwa nur zur Zuordnung einer Frage zu einem Katalogeintrag, während die Antwort weiter aus dem Katalog kommt.

## Überprüfen, wenn

- eine Server-Komponente ohnehin entsteht (dann ist ein Sprachmodell zur Zuordnung freier Fragen ohne Schlüssel im Browser möglich);
- Usability-Tests zeigen, dass Fragen häufig nicht zugeordnet werden;
- ein Sprachmodell nachweisbar Quellen zuverlässig angibt, geprüft an einem Referenzsatz von Fragen mit bekannter Antwort.

## Bezug

- Code: [`src/domain/assistant-matching.ts`](../../src/domain/assistant-matching.ts), [`src/data/assistant-catalog.ts`](../../src/data/assistant-catalog.ts), [`src/store/assistant-selectors.ts`](../../src/store/assistant-selectors.ts), `src/features/assistant/`
- Tests: [`assistant-matching.test.ts`](../../src/domain/assistant-matching.test.ts), [`assistant-selectors.test.ts`](../../src/store/assistant-selectors.test.ts), `e2e/phase4.e2e.ts` („alle Katalogfragen und der Sonderfall per Klick“, Freitext und Rückfall)
- Dokumentation: [arc42, Abschnitt 4](../architektur/arc42.md#4-lösungsstrategie), [PROZESS.md](../PROZESS.md) (Ideenparkplatz „echtes Sprachmodell“)
- Vorlesung: Architektur III (Architecture Decision Records), Qualität II (Testen nicht deterministischer Komponenten), Ethik und Verantwortung
