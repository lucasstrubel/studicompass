# StudiCompass – klickbarer Prototyp

Arbeitstitel „StudiCompass“ – der Name steht nur in `src/config/demo.ts` (`APP_NAME`).

## Worum es geht
Web-App, die Studierenden der TH Mannheim hilft, ihren Studienstand zu überblicken und Entscheidungen mit Folgen (z. B. eine Prüfungsabmeldung) informiert zu treffen. Sie bündelt POS, Moodle, Hochschul-Mail und Website und beantwortet Fragen zur Prüfungsordnung mit Quellenangabe.
Selbsterklärender Hi-Fi-Prototyp, kein Produktivsystem. Alle Hochschul-Schnittstellen sind **Dummy-Daten**.
Primäre Persona: **Niklas Brandt**, 20, Unternehmens- und Wirtschaftsinformatik (UIB), 3. Semester, Nebenjob 15 Std./Woche.
Regeln stammen aus der StuPO Bachelor (Fassung ab 01.09.2026, § 56 für UIB), Module aus dem Modulhandbuch UIB (module.informatik.th-mannheim.de). Noten, Termine, Mails und Kontaktdaten bleiben erfunden.

**Der Code ist die Quelle der Wahrheit.** Die Konventionen unten beschreiben den aktuellen Stand; sie dürfen geändert werden, wenn Lucas es so entscheidet. Tests werden angepasst, wenn sich das Verhalten bewusst ändert.

## Stack
Vite · React · TypeScript (strict) · React Router · Tailwind CSS · shadcn/ui (Radix) · lucide-react · Motion · assistant-ui (Runtime und Eingabe des Chats) · Zustand (persist) · Recharts (über shadcn `chart`) · date-fns (Locale `de`) · @dnd-kit/core · Vitest + Testing Library · Playwright · Fontsource (Bricolage Grotesque, Hanken Grotesk, lokal) · Deployment: Vercel (statisch, SPA-Rewrite).
Kein Backend, keine Datenbank, keine Authentifizierung, keine Requests an fremde Server.
- Peer-Dependency-Konflikte nicht mit `--force` oder `--legacy-peer-deps` überdecken: stoppen und Konflikt samt Optionen an Lucas melden.

## Befehle
```
npm run dev        # Entwicklungsserver
npm run build      # Produktions-Build
npm run preview    # Build lokal ansehen
npm run lint       # ESLint
npm run typecheck  # tsc -b
npm run test       # Vitest
npm run coverage   # Vitest mit Überdeckung und Schwellen (vite.config.ts), in CI nach check
npm run check      # typecheck + lint + test + build  ← vor jedem PR grün
npm run e2e        # Playwright gegen den Produktions-Build (installiertes Chrome, nicht Teil von check)
npm run mutation   # Stryker-Mutationstest für src/domain (vitest.domain.config.ts, Bericht unter reports/), nicht Teil von check
npm run docs:diagrams  # PlantUML-Quellen unter docs/ zu SVG rendern (Java + tools/plantuml.jar)
npm run docs:pdf       # jedes Markdown-Dokument unter docs/ als PDF daneben ablegen (installiertes Chrome)
```

## Ordnerstruktur
```
src/
  app/          App.tsx, router.tsx, lazy-page.tsx (Seiten als eigene Chunks), providers.tsx (Motion, Toaster, Tooltip)
  features/     je Bereich Seite + Teilkomponenten:
                dashboard/ planner/ modules/ decision/ assistant/ inbox/ deadlines/ settings/ onboarding/
                dev-ui/ (Entwickler-Route /_ui, nur im Dev-Build)
  components/
    ui/         shadcn-Komponenten (generiert)
    layout/     AppShell, NavigationMenu, Topbar, RightRail
    common/     StatusBadge, ChannelBadge, Countdown, EctsProgress, ConsequenceItem,
                CitationList, DemoBadge, EmptyState, ErrorState, PageHeader, BrandMark, CourseDot, Segmented
  domain/       reines TypeScript: types, channels, terms, progress, rules, load, projection
                (Teilberechnungen: plan-placement, plan-milestones, plan-consequences, plan-terms), decision, withdrawal, grades,
                assistant-matching (+ Tests daneben)
  services/     Interfaces je Kanal und Regelwerk; mock/ mit Latenz und optionalem Fehler
  data/         Dummy-Daten
  composition.ts  setzt Store und Mocks zusammen (`demoStore`, `useDemoStore`); einzige Datei, die services/mock importiert
  store/        demo-store.ts (setzt die Slices zusammen), slices/, state.ts (DemoState), persistence.ts,
                validation.ts, Selektoren je Bereich (selectors.ts = Studienstand und Prognose, sonst *-selectors.ts)
  config/       demo.ts (APP_NAME, DEMO_NOW, LATENCY_MS, FLAGS)
  lib/          cn, Formatierung (Datum, Countdown, ECTS, Noten), ics
  styles/       globals.css (Tailwind, Design-Tokens)
public/praesentation/   reveal.js-Folien für SE2 (statisch, nicht von Vite gebaut); Quelle: docs/praesentation/konzept.md
docs/                   PROZESS.md (Entstehung, für Besucher des Repos), TECHNIK.md (technische Details), img/ (Screenshots fürs README)
                        studienleistung/ (Einstieg SE2 Teil 2), architektur/arc42.md, adr/, testkonzept.md, uebungen/,
                        sicherheit/ (bedrohungsanalyse.md für die verworfene Moodle-Anbindung, ADR 0010, sicherheitskonzept.md),
                        definition-of-done.md, usability-test.md, diagramme/ (PlantUML + SVG);
                        neben jedem Dokument seine PDF (aus `npm run docs:pdf`, nie von Hand bearbeiten)
.github/workflows/      check.yml: `npm run check`, `npm run coverage`, `npm audit` und `npm run e2e` bei jedem PR und auf main;
                        mutation.yml: `npm run mutation` bei Änderungen an Fachlogik, Daten oder Testdaten (keine Pflichtprüfung);
                        security.yml: gitleaks über die Historie, `npm audit` mit Signaturen, SBOM; codeql.yml: CodeQL;
                        beide bei jedem PR, auf main und wöchentlich. Actions immer per Commit-SHA mit Version als Kommentar
```

## Architektur
Abhängigkeiten nur in diese Richtung: UI → Store/Selektoren → Domain; Store → Services → Data.
- `src/domain` ist pure TypeScript: keine React-Imports, keine Seiteneffekte, vollständig unit-getestet.
- `src/architecture.test.ts` prüft diese Richtungen, die `DEMO_NOW`-Regel, dass die UI aus `src/services` nur Typen importiert, und dass es keine Importzyklen gibt (auch nicht über Typ-Importe); bekannte Ausnahmen nur über `KNOWN_VIOLATIONS`, die Liste darf nur schrumpfen (derzeit leer). Er verbietet außerdem, Text zu Markup oder Code zu machen (`dangerouslySetInnerHTML`, `innerHTML`, `eval`; Ausnahme nur `components/ui/chart.tsx`), und Netzwerkaufrufe. Neue Regeln oder Rechnungen bekommen Tests aus Äquivalenzklassen und Grenzwerten mit Orakel aus StuPO oder Regeltext (`docs/testkonzept.md`).
- UI importiert **nie** direkt aus `src/data`; Daten kommen über Services in den Store.
- Zahlen einer Regel (Schwellen, Höchstwerte) stehen einmal als Konstante in `src/domain` (`TRAFFIC_LIGHT_RULE`, `FOUNDATION_RULE`, `ATTEMPT_RULE`, `LOAD_RULE`); `src/data/rules.ts` bildet Parameter und Text daraus (ADR 0007). Ungültige Eingaben weist die Fachlogik mit `RangeError` und deutscher Meldung ab (ADR 0008).
- Übersicht, Folgen-Check, Onboarding und die Assistent-Seite liegen im Haupt-Bundle; jede andere Seite lädt über `lazyPage()` (`src/app/lazy-page.tsx`) beim ersten Öffnen.
- Die Kanalliste ist `CHANNELS` in `src/domain/channels.ts`; Service-Schlüssel, leere Ressourcen und Kanalaufzählungen leiten sich daraus ab.
- Jeder Kanal (POS, Moodle, Mail, Website) und das Regelwerk haben ein eigenes Service-Interface. Der Store bekommt die Services übergeben und kennt keine Voreinstellung; die Auswahl trifft nur `src/composition.ts` (ADR 0001). Mocks simulieren Latenz und optional Fehler (`FLAGS.simulateErrors`).
- Ob eine Abmeldung noch möglich ist, entscheidet nur `canWithdraw(exam, now)` in `src/domain/withdrawal.ts`.
- „Jetzt“ ist ausschließlich `DEMO_NOW` – nie `new Date()` oder `Date.now()` in Komponenten oder Domäne.
- Simulierte Aktionen (z. B. Abmeldung) ändern nur den Store, speichern vorher einen Snapshot (Rückgängig) und sind im UI als Simulation erkennbar.
- Persistenz über Zustand `persist` mit `version`. Ändern sich Dummy-Daten: Version erhöhen, damit alte Demo-Stände verworfen werden. „Demo zurücksetzen“ in den Einstellungen.
- Nur helles Design: kein Theme-Code. `@custom-variant dark` in `globals.css` bleibt an die nie gesetzte Klasse `.dark` gebunden, damit die generierten `dark:`-Klassen von shadcn wirkungslos bleiben – nicht entfernen.
- Sicherheits-Header und Content-Security-Policy stehen nur in `vercel.json`, eine Regel für alle Pfade (ADR 0009); `vite preview` sendet dieselben, der Entwicklungsserver nicht. Keine Inline-Skripte, keine fremden Adressen; eine neue Adresse in `connect-src` nur mit ADR.
- Neue Eingabe, neuer Datenspeicher oder Verbindung nach außen: Liste der Eingaben in `docs/sicherheit/sicherheitskonzept.md` bzw. Bedrohungsanalyse anpassen, negativer Test dazu (D14). Grenzen für eigene Einträge stehen in `src/store/validation.ts` und gelten für Formular **und** gespeicherten Stand.
- Build-Werkzeuge gehören in `devDependencies`, auch `shadcn` und Tailwind.
- App-Starts und GUI-Tests öffnen Fenster auf Lucas' Desktop: vorher ankündigen.

## UI und Inhalte
- Topnavigation und helles Menü-Panel unter dem Hamburger statt permanenter Sidebar und mobiler Tab-Leiste; ab 1280 px stehen alle Bereiche in der Topbar (Übersicht, Studienverlauf, Fristen, Assistent, Postfach, Module & Noten), den Hamburger gibt es nur darunter. Anlaufstellen hat keinen eigenen Eintrag in der Navigation; der Weg führt über den Assistenten und das Profilmenü. Assistent-Button mit Sprechblase und Fenster unten rechts.
- Die Übersicht liest alle Werte über Store-Selektoren (`src/store/*selectors.ts`, je Bereich eine Datei); Lade- und Fehlerzustände je Kanal über `ResourceBoundary`.
- UI auf Deutsch mit Du-Ansprache; Code, Bezeichner und Commits auf Englisch; README auf Deutsch. **Quelle** (Beleg) ≠ **Kanal** (Herkunftssystem).
- Farben **nur über Tokens** aus `src/styles/globals.css`. Keine Hex-Werte in Komponenten.
- Identität „Kurs“: Graphit und Mandarine. Mandarine (`--accent`) ist Markenfarbe, **nie** Statusfarbe und nie Text auf hellem Grund (dort `--accent-strong`). Text auf Mandarine-Flächen in `--accent-foreground` (Graphit). Neutrale Hover- und Auswahlflächen (Menüs, Listen) sind `bg-muted`, nicht `bg-accent`. Bringt eine neue shadcn-Komponente `bg-accent` als Hover mit, beim Hinzufügen umstellen.
- Flächen: kühles Fast-Weiß als Arbeitsfläche, Weiß mit Haarlinie als Fläche, ein gemeinsamer Schatten nur für Schwebendes. **Keine Box in einer Box**; Listen sind Zeilen in einer Fläche. Anthrazit ist nur die Kopfzeile des Assistenten-Fensters (`.surface-hero`, kein Theme): Sie belegt die Token-Namen lokal neu, Kontraste prüft `tokens.test.ts`. Darauf nur wenig Text in mindestens `text-body`, nie `text-meta`.
- Mandarine nur für Logo, Nadel, Kurslinie, ECTS-Balken, aktive Navigation und Assistent-Button; `--accent-strong` für Links und Fokusring, `--accent-soft` für „Jetzt wichtig“ und „Für dich heißt das“. Farbfamilie (`--tone-*`) für Module, Noten, ECTS und den Meilenstein-Chip im Studienverlauf (Violett) – ECTS-Balken und Kurslinie in Mandarine auf Weiß (dort erreicht sie 3:1); die Farbfamilie nie als Statusfarbe. Informationshaltige Fortschrittsbalken nutzen die starken Töne (≥ 3:1 zum Track).
- Signatur ist die Kurslinie (△ Start, nummerierte Kreise, ◎ Abschluss): Karte der Übersicht, Kopf der Semesterspalten, Schrittanzeige im Onboarding. Keine weitere Dekoration. Icons aus Lucide; eigene SVGs nur für die Nadel (`BrandMark`) und die Modul-Zeichnungen (`ModuleIllustration`).
- Schriftgrößen über die Typo-Klassen (`text-page-title` … `text-figure`); Zahlen (ECTS, Countdown, Noten) mit `tabular-nums`. Bricolage Grotesque nur auf `text-page-title`, `text-section-title` und `text-figure`, nie auf Labels, Buttons oder Tabellendaten. Kein Kicker über Überschriften, keine farbige Seitenkante.
- Status „Im Plan / Knapp / Kritisch“ immer als Icon + Text + Farbe.
- Diagramme der Dokumentation nur als PlantUML (`.puml` neben dem gerenderten SVG), nie Mermaid.
- Neben jedem Markdown-Dokument unter `docs/` liegt seine PDF. Nach einer Änderung am Dokument oder an einem eingebundenen Diagramm `npm run docs:pdf` ausführen und die PDF mit einchecken; Links auf andere Dateien führen in der PDF zu GitHub (`main`).
- Realistische deutsche Texte; kein Lorem Ipsum, keine Bildplatzhalter, keine sichtbaren TODOs.
- Jede Aussage zu Regeln oder Fristen zeigt ihre Quelle (`CitationList`); Regeln aus der StuPO nennen ihren Paragraphen (`section`, `verified: true`); eigene Rechenregeln der App tragen das Label „Beispiel“. Quellen stehen als Fußzeile am Ende ihrer Karte oder Zeile, unter den Aktionen, immer sichtbar.
- Jeder Datenbereich hat Lade-, Leer- und Fehlerzustand.
- Barrierearm: Kontrast AA, sichtbarer Fokus, Kernflow per Tastatur, semantisches HTML, `aria-label` an Icon-Buttons, `prefers-reduced-motion`.
- Fokusring zentral aus `globals.css` (`:focus-visible`, 2 px `--ring` = `--accent-strong`, 2 px Abstand): Komponenten zeichnen keinen eigenen Ring und schalten ihn nicht mit `outline-none` ab (Ausnahme: nicht bedienbare Sprungziele mit `tabIndex={-1}`). Auf `.surface-hero` wird `--ring` lokal zur hellen Akzentfarbe. Schneidet ein Elternteil mit `overflow-hidden` ihn ab: `focus-visible:-outline-offset-2`.
- Bewegung: Kurve `--ease-strong`, nur `transform`, `opacity` und `clip-path`, kein `transition-all`, Ausgänge schneller als Eingänge. CSS ist der Normalfall; Motion nur für Unterbrechbares (Nadel, Navigations-Indikator). Eine geplante Geste: Die Kurslinie zeichnet sich einmal je Sitzung und nach einer Entscheidung. Keine Seitenübergänge, keine hochzählenden Zahlen. `AnimatePresence` nicht um Radix-Flächen, weil es Knoten in Tests hält.
- Keine Login- oder Passwortfelder. Keine Nachbildung echter POS- oder Moodle-Oberflächen; Übergaben an Originalsysteme nur als neutraler Hinweis („Im echten Betrieb …“).
- Beim Folgen-Check sind „Ich trete an“ und „Abmeldung vornehmen“ visuell gleich gewichtet – die App informiert, sie lenkt nicht.

## Git
- Branch pro Änderung: `feat/<kurzname>`, `fix/<kurzname>` oder `chore/<kurzname>`; Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Nie direkt auf `main`. Abschluss: `npm run check` grün → push → PR mit `gh` → Merge per Squash erst nach OK von Lucas → Branch löschen.
- Gepusht wird nur zum GitHub-Remote `origin`. Merges, Tags, Releases, Secrets und Repository-Einstellungen nur mit ausdrücklichem OK von Lucas.
- `main` ist immer deploybar (Vercel deployt `main` als Produktion; jeder andere Branch bekommt eine Preview-URL).
- Nie einchecken: Datenbanken, Logs, Secrets (`.env`), echte Nutzerdaten, fremde Designs.
- Jeder PR folgt der Definition of Done (`docs/definition-of-done.md`, Checkliste in `.github/pull_request_template.md`).
- Dateien als UTF-8 mit den Zeilenenden aus `.gitattributes` (LF, Windows-Skripte CRLF).
