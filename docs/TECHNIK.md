# Technische Dokumentation

Details zu Daten, Architektur, Gestaltung und Tests. Den Einstieg gibt das [README](../README.md), die Konventionen stehen in [CLAUDE.md](../CLAUDE.md).

## Unit-Tests, Überdeckung und Architekturtest

- Vorgehen, Stufen und Endekriterien beschreibt das [Testkonzept](testkonzept.md).
- `npm run coverage` misst Anweisungs-, Zweig-, Funktions- und Zeilenüberdeckung mit V8 (`@vitest/coverage-v8`). Die Schwellen stehen in `vite.config.ts` (gesamt 90/82/88/91 %, `src/domain` 99/96/100/99 %); darunter schlägt der Befehl fehl. Der HTML-Bericht liegt danach unter `coverage/index.html` und wird nicht eingecheckt. CI führt den Befehl nach `npm run check` aus, danach `npm audit --audit-level=high`; weitere Sicherheitsprüfungen stehen [unten](#sicherheitsprüfungen-in-ci).
- `src/architecture.test.ts` prüft die Schichtenregeln, „jetzt nur aus `DEMO_NOW`“, dass die Oberfläche aus `src/services` nur Typen nimmt, dass kein Modul Teil eines Importzyklus ist (Typ-Importe eingeschlossen), dass kein Text zu Markup oder Code wird (`dangerouslySetInnerHTML`, `innerHTML`, `eval` usw.; einzige Ausnahme ist die generierte Datei `components/ui/chart.tsx`) und dass der Code keine Netzwerkaufrufe enthält, als normalen Vitest-Test. Bekannte Verstöße stünden in `KNOWN_VIOLATIONS`; die Liste ist seit dem 12.12.2026 leer und darf nur schrumpfen. Ein Eintrag, der nicht mehr vorkommt, lässt den Test fehlschlagen.
- `npm run mutation` startet den Mutationstest mit Stryker für `src/domain` (`stryker.config.json`). Er nutzt eine eigene, schlanke Vitest-Konfiguration ohne jsdom (`vitest.domain.config.ts`) und dauert lokal etwa vier Minuten. Unter einem Mutation Score von 94 % (`thresholds.break`) endet er mit Fehler. Der HTML-Bericht liegt danach unter `reports/mutation/index.html` (nicht eingecheckt). In CI läuft er als eigener Workflow `mutation.yml`, wenn sich Fachlogik, Daten oder Testdaten ändern; er ist keine Pflichtprüfung. Stand und Auswertung: [Testkonzept, Abschnitt 11](testkonzept.md#11-wirksamkeit-der-tests-mutationstest).
- Der Usability-Test ist nicht automatisiert; Leitfaden und Beobachtungsbogen stehen in [usability-test.md](usability-test.md).
- Dateien `*.boundaries.test.ts` enthalten Testfälle aus Äquivalenzklassen und Grenzwerten; die Klassennamen (g1, u1 …) verweisen auf die [Qualitäts-Übung](uebungen/qualitaet.md). `*.spec.ts` sind Abnahmetests aus der Fachspezifikation.

## End-to-End-Tests

- Playwright nutzt das lokal installierte **Google Chrome** (`channel: "chrome"`); ein Browser-Download ist nicht nötig. Ohne Chrome schlägt `e2e` fehl.
- Der Befehl baut die App (`npm run build`) und startet `vite preview` auf Port 4173. Läuft dort schon ein Server, wird er wiederverwendet.
- `npm run e2e` prüft Übersicht → Folgen-Check → simulierte Abmeldung → Übersicht (Kritisch, SS 2028, SS 2029) → „Rückgängig“, dazu denselben Weg nur per Tastatur und horizontales Scrollen auf den Kernscreens.
- Zusätzlich prüft `e2e` Onboarding und Tour per Tastatur, Postfach-Deep-Links und Gelesenstatus nach Neuladen, neun Assistentenfragen per Klick und Freitext, Fallback, ICS-Download, Profiländerungen, Kanalverbindungen und Demo-Reset. Kalender und Anlaufstellen gehören zu den ergänzenden Screens bei 360 bis 1920 px; der Kalender hat außerdem einen Touchtest bei 360 px. Der Hero-Flow-Test fragt den Assistenten im Fenster vom Folgen-Check aus.
- `vite preview` sendet dieselben Sicherheits-Header wie die Produktion (siehe [Sicherheits-Header](#sicherheits-header)); alle End-to-End-Tests laufen deshalb unter ihrer Content-Security-Policy. `security.e2e.ts` prüft Header und Policy, eingeschleustes Markup und fremde Link-Schemata in gespeicherten Einträgen sowie die Referentenansicht der Folien.
- `npm run check` enthält die End-to-End-Tests nicht; Playwright-Dateien enden auf `.e2e.ts`, damit Vitest sie nicht aufgreift.

## Daten und Berechnungen

- `src/data/` enthält die Demodaten. Regeln stammen aus der StuPO Bachelor der TH Mannheim (Fassung ab 01.09.2026, nichtamtliche Lesefassung, § 56 für UIB) und nennen ihren Paragraphen, Module aus dem [Modulhandbuch UIB](https://module.informatik.th-mannheim.de/UIB). Noten, Termine, Mails und Kontaktdaten sind erfunden; eigene Rechenregeln bleiben mit `verified: false` als „Beispiel“ gekennzeichnet.
- Sechs Services laden POS, Moodle, Mail, Website, Regelwerk und Assistent unabhängig voneinander. Die Mocks warten 500 ms; `FLAGS.simulateErrors` in `src/config/demo.ts` aktiviert Fehler. Es gibt keine Hochschul-Requests.
- Der Store besteht seit dem 12.12.2026 aus Slices: `src/store/demo-store.ts` setzt sie zusammen und konfiguriert `persist`; `slices/resources.ts` hält Ladezustände (`hydrate()` lädt die Daten, `retry()` wiederholt einen einzelnen Service), `slices/simulation.ts` Abmeldung, „Ich trete an“, Snapshot und Was-wäre-wenn, `slices/assistant.ts` den Gesprächsverlauf, `slices/preferences.ts` Einstellungen, Profil und Lesestatus, `slices/own-entries.ts` Notizen, Kurs-Links, Prüfungsvorleistungen und eigene Termine. `state.ts` enthält den Typ `DemoState`, `persistence.ts` Lesen und Prüfen gespeicherter Stände, `validation.ts` die Grenzen eigener Einträge. `src/composition.ts` erzeugt den Store der App mit den Mocks; der Store selbst kennt nur die Interfaces. Unter `/_ui` lassen sich Ladezustände und Fehler beobachten; Übersicht, Folgen-Check und Studienverlauf zeigen sie je Kanal (Phase 3).
- `src/store/selectors.ts` liefert akademischen Zustand, Studienstand und Prognose; die übrigen Werte stehen je Bereich in eigenen Dateien: `deadline-`, `decision-`, `notification-`, `timeline-`, `inbox-`, `module-` und `assistant-selectors.ts`. Berechnete Selektoren liefern bei unverändertem Store stabile Referenzen für React.
- Abmeldung speichert einen Snapshot; `undo()` stellt ihn wieder her, auch nach einem Neuladen. Was-wäre-wenn bleibt temporär. Nutzeränderungen werden unter `DEMO_STORAGE_KEY` gespeichert und durch `resetDemo()` zurückgesetzt. Nach Änderungen an den Beispieldaten `DATA_VERSION` erhöhen. Version 4 (P5-15: Zuständigkeiten und A-09) übernimmt Einstellungen, Simulationen und gültige eigene Einträge aus Version 2 und 3 additiv; ältere Datenversionen werden verworfen. Der Profilname ersetzt nur die Anzeige, nicht die POS-Daten oder akademische Berechnungen. Der Gesprächsverlauf des Assistenten (`assistantThread`) liegt nur im Speicher; `resetDemo()` leert ihn.
- `src/domain/` enthält ausschließlich reine TypeScript-Berechnungen. Die Prognose (`projection.ts`) setzt sich aus Platzierung (`plan-placement.ts`), Meilensteinen (`plan-milestones.ts`) und Folgen (`plan-consequences.ts`) zusammen. Nach drei Fehlversuchen wird die Prognose blockiert; zukünftige Praxis- und Abschlusstermine bleiben offen. Die Zahlen der Regeln (Ampel DR-3, offene Grundlagenprüfungen DR-7, Versuche DR-8, Belastung DR-10) stehen als Konstanten in der Fachlogik; `src/data/rules.ts` bildet Parameter und Text daraus ([ADR 0007](adr/0007-regelparameter-in-der-fachlogik.md)). Ungültige Eingaben weist die Fachlogik mit `RangeError` ab ([ADR 0008](adr/0008-ungueltige-eingaben-in-der-fachlogik.md)). Die Kanalliste `CHANNELS` und ihre Beschriftungen stehen in `src/domain/channels.ts`.

## Ergänzende Funktionen

- Der Assistent ordnet Fragen lokal einem vorbereiteten Antwortkatalog zu. Persönliche Zeilen stammen aus dem aktuellen Studienstand; bei Sonderfällen wird ein kopierbarer Anfrageentwurf vorbereitet. Es wird nichts gesendet.
- Das Postfach bündelt die vier Kanäle mit Filtern, Wichtigkeitsbegründungen und gespeicherten Gelesenmarkierungen. Beispiel: `/postfach?eintrag=i-02`.
- Module & Noten zeigt Kennzahlen und Moduldetails. Von dort öffnen sich der passende Folgen-Check oder der Assistent mit Modulkontext.
- Fristen lassen sich einzeln oder gemeinsam als ICS herunterladen. Tests lesen die Datei mit `ical.js` (Parser von Thunderbird, nur `devDependency`) zurück und vergleichen jede Frist. Ändern sich Titel oder Datum eines eigenen Termins, steigt sein Zähler `revision` und damit `SEQUENCE` im Export, damit Kalender-Apps die neue Fassung erkennen. Der Import in eine echte Kalender-App steht als externe Prüfung noch aus.
- Die Fristen haben eine Kalenderansicht (`/fristen?ansicht=kalender`) mit deutschen Kalendertagen, Fristen, eigenen Terminen, Prüfungsvorleistungen und Prüfungsterminen. Liste und Kalender teilen Quellen und Aktionen.
- Anlaufstellen (ohne eigenen Navigationseintrag, erreichbar über den Assistenten und das Profilmenü) zeigt Zuständigkeiten, Kontakt und Sprechzeiten mit Beispielquellen. Passende Fragen führen in den Assistenten; seine zuständigen Stellen verlinken zurück zur jeweiligen Karte.
- Einstellungen steuern Hinweis-Stil und Benachrichtigungstypen. Getrennte Kanäle behalten geladene Daten in der Sitzung; nach Neuladen lädt ein getrennter Kanal erst beim Wiederverbinden.

## Deployment

Vercel baut die App bei jedem Push und veröffentlicht sie statisch (Preset Vite, Ausgabe `dist/`).

- **Produktion:** `main` → https://studicompass-six.vercel.app
- **Preview:** Jeder andere Branch bekommt eine eigene Preview-URL; im Pull Request verlinkt sie der Vercel-Bot. Previews können eine Vercel-Anmeldung verlangen.
- [`vercel.json`](../vercel.json) leitet alle Pfade ohne passende Datei auf `index.html` um. So öffnen Direktlinks wie `/verlauf` die App auch nach dem Neuladen; die Route löst React Router im Browser auf.

Lokal ist das nicht nötig: `npm run dev` und `npm run preview` liefern für unbekannte Pfade ohnehin `index.html`.

### Sicherheits-Header

- `vercel.json` ist die einzige Quelle: eine Regel für alle Pfade mit `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy` und `Permissions-Policy`. Gründe und akzeptierte Restrisiken: [ADR 0009](adr/0009-sicherheits-header-und-csp.md). `Strict-Transport-Security` setzt Vercel selbst.
- `productionHeaders()` in `vite.config.ts` liest dieselbe Datei für `npm run preview`. `npm run dev` sendet die Header nicht, weil das Nachladen von Vite Inline-Skripte braucht. Was nur im Entwicklungsserver läuft und in der Vorschau nicht, scheitert wahrscheinlich an der Policy; die Konsole des Browsers nennt die verletzte Direktive.
- `script-src` erlaubt genau ein Inline-Skript per SHA-256-Hash: das der Referentenansicht in `public/praesentation/vendor/reveal/plugin/notes.mjs`. Nach einem Update von reveal.js wird der Systemtest der Referentenansicht rot; Chrome nennt den neuen Hash in der Konsole.
- Wer Schwachstellen melden will, findet den Weg in [SECURITY.md](../SECURITY.md) und maschinenlesbar unter `/.well-known/security.txt` (RFC 9116). Das Datum `Expires` dort (01.12.2027) ist rechtzeitig zu verlängern.

### Sicherheitsprüfungen in CI

Warum es diese Prüfungen gibt und was sie nicht finden, steht im [Sicherheitskonzept](sicherheit/sicherheitskonzept.md#7-prüfungen-in-der-pipeline).

Alle laufen bei jedem Pull Request, bei jedem Push auf `main` und zusätzlich montags. Der wöchentliche Lauf findet Meldungen zu Code, den gerade niemand ändert.

| Workflow       | Job                                                    | Prüfung                                                                                                                                                                               |
| -------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `security.yml` | `secrets`                                              | gitleaks in fester Version mit geprüfter Prüfsumme über die gesamte Git-Historie                                                                                                      |
| `security.yml` | `dependencies`                                         | `npm audit --audit-level=high`, `npm audit signatures` (Signaturen der Registry), Stückliste (SBOM, CycloneDX) für alle Pakete und nur für die Laufzeit als Artefakt `sbom` (90 Tage) |
| `codeql.yml`   | `analyze (javascript-typescript)`, `analyze (actions)` | statische Sicherheitsanalyse mit den Abfragen `security-extended`; Befunde stehen auf GitHub unter Security → Code scanning. Ausgenommen ist das mitgelieferte reveal.js.             |

- Alle Actions sind per Commit-SHA eingebunden, die Version steht als Kommentar daneben. Ein verschobener Tag ändert damit nicht, was mit den Rechten des Workflows läuft. Aktualisiert werden sie von Hand.
- Die Stückliste entsteht lokal mit `npm sbom --sbom-format cyclonedx`; sie beschreibt, was auf dem jeweiligen Betriebssystem installiert ist, und unterscheidet sich deshalb leicht von der aus CI.
- Build-Werkzeuge (Tailwind, die CLI `shadcn`, Vite) stehen in `devDependencies`. `npm audit --omit=dev` beurteilt damit nur Pakete, deren Code im Browser landen kann.

## Dokumentation als PDF

Neben jedem Markdown-Dokument unter `docs/` liegt dasselbe Dokument als PDF, für die Abgabe, zum Drucken und für Leser ohne Repository. `npm run docs:pdf` erzeugt alle neu, `npm run docs:pdf -- docs/testkonzept.md` einzelne. Das Skript [`scripts/render-pdf.mjs`](../scripts/render-pdf.mjs) arbeitet ohne Netzwerk:

- `marked` wandelt das Markdown wie GitHub um: Tabellen, Aufgabenlisten und die Anker der Überschriften, damit Links wie `testkonzept.md#9-endekriterien` ihr Ziel behalten. Zwischen Zahl und „%“ oder „ECTS“ und nach „§“ setzt es ein geschütztes Leerzeichen.
- Das lokal installierte Google Chrome druckt die Seite über Playwright als A4, wie bei `npm run e2e` ohne Browser-Download. Die Schriften der App (Hanken Grotesk, Bricolage Grotesque) kommen aus `node_modules/@fontsource-variable`, die Diagramme als SVG aus `docs/diagramme/`. Ein Bild, das nicht lädt, bricht den Lauf ab.
- Die PDF ist getaggt (Struktur für Screenreader) und hat Lesezeichen aus den Überschriften. Die Fußzeile zeigt Titel und Seitenzahl.
- Links innerhalb eines Dokuments bleiben in der PDF. Links auf andere Dokumente und auf Code führen zu GitHub (Branch `main`), weil eine PDF nur absolute Adressen speichert. Vor dem Merge zeigen sie deshalb auf den alten Stand von `main` oder auf Dateien, die es dort noch nicht gibt.
- Reproduzierbar: Chrome schreibt die Uhrzeit des Drucks in die PDF und benennt Tabellenzellen in ihrer Struktur nach internen Nummern, die sich bei jedem Lauf ändern. Das Skript entfernt die Uhrzeit und nummeriert die Zellen der Reihe nach, jeweils ohne die Länge zu ändern, damit die Querverweistabelle der PDF gültig bleibt. Ein zweiter Lauf ohne Änderung an den Dokumenten ändert keine PDF; `git status` zeigt danach, ob die eingecheckten PDFs aktuell sind. Das gilt bei gleicher Chrome-Version und gleichen Systemschriften (Code in Cascadia Mono, Diagramme in Arial, Fußzeile in Segoe UI unter Windows). Ein anderer Rechner erzeugt gleich aufgebaute, aber nicht bytegleiche Dateien.
- CI erzeugt die PDFs nicht, weil die Runner andere Schriften haben. Dass sie aktuell sind, gehört zur [Definition of Done](definition-of-done.md) (D9).
- Nach einer Änderung an einem Diagramm erst `npm run docs:diagrams`, dann `npm run docs:pdf`: Die PDFs betten die SVGs ein.

## Komponenten-Übersicht (nur Entwicklung)

Unter http://localhost:5173/_ui zeigt `npm run dev` die Farb-Tokens, die Typografie und alle shadcn/ui-Komponenten. Dazu gehört die Farbfamilie (`--tone-*`). Die Route gibt es nur im Entwicklungsserver: Im Produktions-Build und damit auch auf Vercel fehlt sie.

Neue shadcn-Komponenten kommen mit `npx shadcn@latest add <name>` nach `src/components/ui/`. Danach:

- `npm run format`
- den Diff von `src/styles/globals.css` prüfen: Die CLI ergänzt dort Variablen und kann Token-Werte überschreiben.
- `bg-accent`/`text-accent-foreground` als Hover- oder Auswahlfläche durch `bg-muted`/`text-foreground` ersetzen (`--accent` ist hier Mandarine)
- eigene Fokus-Ringe (`focus-visible:ring-…`) und `outline-none` an fokussierbaren Elementen entfernen

Nie `shadcn add --overwrite` für vorhandene Komponenten: Die Wrapper weichen bewusst vom Registry-Stand ab. Abweichungen:

- A11y-Korrekturen
- zentraler Fokusring
- neutrale Hover-Fläche in Menü und Select
- `destructive` mit 10 % bzw. 15 % Tönung
- `link` in `--accent-strong`
- Radien ohne Pills, Druckfeedback `scale(0.97)`, Überblendungen mit `ease-strong`, kein `transition-all`
- Recharts-Fläche mit sichtbarem Fokus
- sonner ohne next-themes
- deutsche Beschriftungen: „Schließen“ in Dialog und Sheet; bei sonner der Bereich „Meldungen“ und der Button „Meldung schließen“

## Design-Tokens und Darstellung

- **Farben:** [`src/styles/globals.css`](../src/styles/globals.css) enthält die Werte in `:root`: Grundfarben, Farbfamilie und Statusfarben. Die shadcn-Variablen sind darauf abgebildet. Eigene Tokens gibt es als Tailwind-Klassen, z. B. `text-accent-strong`, `bg-accent-soft`, `bg-tone-blue`, `bg-status-critical-soft`, `text-status-critical-foreground`. Die Modulfarben ordnet `moduleTone()` in [`src/features/dashboard/module-art.ts`](../src/features/dashboard/module-art.ts) zu; `moduleToneStyle()` setzt `--module-tone` und `--module-tone-soft` für Modul-Zeichnung, Balken und Notenkreis. Komponenten verwenden nur Tokens, keine Hex-Werte. [`src/styles/tokens.test.ts`](../src/styles/tokens.test.ts) prüft die Mindestkontraste und die Quelltexte auf Hex-Werte.
- **Identität:** Graphit und Mandarine, Signatur ist die Kurslinie (`EctsHistory`, `CourseDot`), Marke die Nadel (`BrandMark`). Anthrazit ist nur die Kopfzeile des Assistenten-Fensters (`.surface-hero`); die Klasse belegt die Token-Namen lokal neu.
- **Schrift:** Bricolage Grotesque für Titel und die Standortzahl, Hanken Grotesk für die Oberfläche, beide lokal über Fontsource; es gibt keine Requests an fremde Server. Größen über die Typo-Klassen: `text-page-title`, `text-section-title`, `text-card-title`, `text-body` (Standard), `text-meta`, `text-figure`. Zahlen mit `tabular-nums`.
- **Fokus:** Ein Fokusring für alle fokussierbaren Elemente steht zentral in `globals.css`: 2 px `--ring` (= `--accent-strong`), 2 px Abstand. Schneidet ein Elternteil mit `overflow-hidden` ihn ab, kommt er mit `focus-visible:-outline-offset-2` nach innen.
- **Bewegung:** Normalfall CSS mit `--ease-strong`. Motion nur für Nadel und Navigations-Indikator; seine Funktionen laden asynchron (`src/lib/motion-features.ts`). Der Chat mit assistant-ui ist ein eigener Chunk (`AssistantChatLoader`); Tests laden ihn mit `preloadAssistantChat()` vor. `prefers-reduced-motion` schaltet Bewegung ab.
- **Nur helles Design:** Es gibt keinen Dark Mode. `@custom-variant dark` bleibt an die nie gesetzte Klasse `.dark` gebunden, damit die generierten `dark:`-Klassen von shadcn/ui auch bei dunkler Systemeinstellung wirkungslos bleiben.

## App-Shell und Navigation

- **Routen:** [`src/app/router.tsx`](../src/app/router.tsx). Übersicht, Folgen-Check und Onboarding liegen im Haupt-Bundle, damit der Kernablauf ohne Nachladen startet. Die übrigen Seiten sind eigene Chunks über `lazyPage()` ([`src/app/lazy-page.tsx`](../src/app/lazy-page.tsx)) mit Ladezustand und, falls der Chunk fehlt (offline oder neues Deployment bei offenem Tab), dem Angebot, neu zu laden. Die Assistent-Seite ist klein und bleibt im Haupt-Bundle; ihr Chat lädt für sich.
  - Jede Route trägt ihren Titel im `handle`. Er erscheint als Überschrift im Inhaltsbereich und als Browser-Tab-Titel „‹Titel› · StudiCompass“; Seiten mit eigenem Kopf setzen `ownHeader`.
  - Unbekannte Pfade zeigen die 404-Seite. Das Onboarding (`/start`) läuft ohne Shell.
- **Layout:** [`src/components/layout/`](../src/components/layout/), Einträge einmal in `navigation.ts`.
  - ab 1280 px: alle Bereiche als Toplinks und eingerückter Rahmen; kein Hamburger-Menü
  - darunter: Navigation über das Hamburger-Menü, mobil bildschirmfüllende App
  - Das Hamburger-Menü ist ein helles Panel unter dem Button: Hover zeigt eine Vorschau, Klick oder Tastatur fixieren dasselbe Panel als Dialog mit Fokusführung. Die Seite bleibt sichtbar und scharf.
  - Die aktuelle Seite markieren Kontur bzw. Fläche und Fettung, gesteuert über `aria-current`.
- **Topbar:** Marke, Navigation, Glocke mit Zähler und ganz rechts das Profil-Menü.
  - „Jetzt“ ist die feste Demo-Zeit `DEMO_NOW` aus [`src/config/demo.ts`](../src/config/demo.ts): Mo, 25.01.2027, 19:30. Die Topbar zeigt sie nicht mehr; das Testszenario nennt das Datum.
  - Datum und Uhrzeit erscheinen auf jedem Gerät in deutscher Zeit (`DEMO_TIME_ZONE`, Formatierung in [`src/lib/format.ts`](../src/lib/format.ts)).
  - Die Glocke zeigt ungelesene Benachrichtigungen der gewählten Typen und öffnet ein Sheet mit Quellen und Ziel-Links.
- **Assistent-Button:** [`AssistantLauncher`](../src/features/assistant/AssistantLauncher.tsx) unten rechts auf jeder Shell-Seite außer `/assistent`, beim Aufruf mit Sprechblase. Er öffnet ein Fenster mit [`AssistantChat`](../src/features/assistant/AssistantChat.tsx), dem Chat der Assistent-Seite in kompakter Form; beide teilen den Verlauf im Store. Toasts und das Seitenende halten Abstand zum Button.
- **Rechte Spalte:** Eine Seite belegt sie über `handle.rightRail` (Komponente). Ab 1280 px steht sie rechts neben dem Hauptbereich, darunter unter ihm.
- **Tastatur und Scrollen:**
  - Der Skip-Link „Zum Inhalt“ ist das erste fokussierbare Element und setzt den Fokus auf `<main>`.
  - Neue Seiten starten oben (`ScrollRestoration`), Zurück stellt die Position wieder her. Links, die nur Suchparameter ändern, bekommen `preventScrollReset`.

## Projektstruktur

```
src/
  app/          App-Komponente, Routing (Routen, Root-Layout, 404), Provider
  features/     ein Ordner je Bereich (dashboard, planner, modules, decision, …); dev-ui/ = Route /_ui
  components/   ui/ (shadcn), layout/ (App-Shell), common/ (gemeinsame Bausteine)
  domain/       reine Fachlogik in TypeScript, unit-getestet; Regelkonstanten, Kanalliste (channels.ts)
  services/     Schnittstelle je Kanal und für das Regelwerk, Mocks unter mock/
  data/         Dummy-Daten
  store/        Zustand-Store aus Slices (slices/), DemoState (state.ts), Persistenz, Validierung, Selektoren
  config/       Demo-Konfiguration (App-Name, Demo-Zeit, …)
  lib/          Hilfsfunktionen
  styles/       globale Styles und Design-Tokens
```
