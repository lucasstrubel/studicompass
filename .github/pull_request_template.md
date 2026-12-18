## Was und warum

<!-- Aufgabe oder Befund, Akzeptanzkriterien, Bezug (Story, ADR, Abschnitt der Doku). -->

## Prüfung bei KI-erzeugtem Code

<!-- Was ist tatsächlich getestet? Welche Annahmen sind nicht aufgeschrieben? Was würde keine Testsuite bemerken? -->

## Definition of Done

Siehe [docs/definition-of-done.md](https://github.com/lucasstrubel/studicompass/blob/main/docs/definition-of-done.md).

- [ ] D1 Akzeptanzkriterien erfüllt
- [ ] D2 `npm run check` grün
- [ ] D3 `npm run e2e` grün (Desktop und 390 px)
- [ ] D4 Neues Verhalten hat aussagekräftige Tests, Überdeckung der Fachlogik eingehalten (`npm run coverage`); bei Änderungen an `src/domain` Mutationsbericht geprüft (`npm run mutation`)
- [ ] D5 Architekturregeln eingehalten
- [ ] D6 Regeln und Fristen mit Quelle (Paragraph oder „Beispiel“)
- [ ] D7 Barrierearm (Kontrast, Fokus, Tastatur, `aria-label`, reduzierte Bewegung)
- [ ] D8 Lade-, Leer- und Fehlerzustand je Datenbereich
- [ ] D9 Dokumentation angepasst (CLAUDE.md, TECHNIK.md, arc42, ADR), PDFs neu erzeugt (`npm run docs:pdf`)
- [ ] D10 Sicherheitsprüfungen der CI ohne neue Meldungen (Abhängigkeiten, Geheimnisse, CodeQL)
- [ ] D11 Vercel-Preview läuft
- [ ] D12 Prüffragen zu KI-erzeugtem Code beantwortet
- [ ] D14 Neue Eingabe, neuer Datenspeicher oder neue Vertrauensgrenze: Bedrohungsanalyse angepasst, negative Kriterien getestet
