# Sicherheitskonzept StudiCompass

Wie StudiCompass vor Angriffen geschützt ist, was bewusst offen bleibt und was vor einem echten Betrieb fehlt. Das Konzept wendet Security II auf das Projekt an; die Bedrohungen eines einzelnen Ausschnitts, der am 25.12.2026 verworfenen Anbindung an Moodle, untersucht die [Bedrohungsanalyse](bedrohungsanalyse.md). Die zugehörigen Übungen und die Liste der Befunde S-1 bis S-9 stehen in der [Security-Übung](../uebungen/security.md#3-befunde-und-folgen).

**Stand:** 18.12.2026. Gemessene Zahlen stammen von diesem Tag; der Befehl steht jeweils dabei.

**Inhalt**

1. [Rahmen und Schutzbedarf](#1-rahmen-und-schutzbedarf)
2. [Entwurfsprinzipien](#2-entwurfsprinzipien)
3. [Eingaben an der Vertrauensgrenze](#3-eingaben-an-der-vertrauensgrenze)
4. [OWASP Top 10:2025](#4-owasp-top-102025)
5. [Geheimnisse](#5-geheimnisse)
6. [Lieferkette](#6-lieferkette)
7. [Prüfungen in der Pipeline](#7-prüfungen-in-der-pipeline)
8. [Assistent und Sprachmodelle](#8-assistent-und-sprachmodelle)
9. [KI-erzeugter Code](#9-ki-erzeugter-code)
10. [Lebenszyklus und Meldeweg](#10-lebenszyklus-und-meldeweg)
11. [Datenschutz und Grenzen](#11-datenschutz-und-grenzen)

---

## 1 Rahmen und Schutzbedarf

StudiCompass ist ein Prototyp: eine statische Website ohne Server, ohne Konten, mit erfundenen Hochschuldaten ([ADR 0004](../adr/0004-kein-eigenes-backend.md)). Das nimmt viele Angriffe vorweg, weil es nichts anzumelden, nichts abzufragen und keine Datenbank gibt. Zu schützen bleibt:

| Wert                                                  | Schutzziel                  | Bedarf heute | Begründung                                                                          | Bedarf im echten Betrieb                              |
| ----------------------------------------------------- | --------------------------- | ------------ | ----------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Code der App im Browser                               | Integrität, Authentizität   | **mittel**   | Veränderter Code erreicht jeden Besuch und könnte alles zeigen, auch falsche Regeln | hoch                                                  |
| Aussagen zu Regeln und Folgen                         | Integrität                  | **mittel**   | Eine falsche Folge kann zu einer falschen Entscheidung führen, auch ohne Angriff    | hoch                                                  |
| Eigene Einträge (Notizen, Links, Termine, Profilname) | Vertraulichkeit, Integrität | gering       | Liegen nur im eigenen Browser; wer sie liest, sitzt am Gerät                        | mittel                                                |
| Studiendaten (Noten, Versuche, Fristen)               | alle                        | keiner       | Erfunden, Teil des öffentlichen Codes                                               | **hoch:** personenbezogen, mit Folgen für das Studium |
| Verfügbarkeit der Website                             | Verfügbarkeit               | gering       | Die Originalsysteme bleiben erreichbar                                              | mittel, kurz vor Fristen höher                        |

**Safety und Security.** Die ersten Blöcke der Vorlesung haben vor allem Funktionssicherheit behandelt: Rechnet die Ampel richtig (Testkonzept)? Dieses Dokument fragt, was passiert, wenn jemand will, dass sie falsch rechnet oder etwas verrät. Beides trifft sich bei der Integrität der Regeln: Dieselben Tests, die eine falsche Schwelle finden, finden auch eine untergeschobene.

---

## 2 Entwurfsprinzipien

Die Prinzipien aus Security II (Folie 8) mit dem Beleg im Projekt. Die ersten fünf stammen von Saltzer und Schroeder (1975).

| Prinzip                    | Bedeutung                                   | Bei StudiCompass                                                                                                                                                                                                                               | Wo es fehlt oder endet                                                                                |
| -------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **minimale Rechte**        | so wenig Berechtigungen wie nötig           | Workflows laufen mit `contents: read`; nur CodeQL darf zusätzlich Befunde eintragen. `Permissions-Policy` sperrt Kamera, Mikrofon und Standort. Eine Anbindung an Moodle hätte nur lesen dürfen ([ADR 0010](../adr/0010-moodle-schluessel.md)) | Alle Laufzeit-Pakete laufen mit den vollen Rechten der Seite; der Browser kennt keine Rechte je Paket |
| **sichere Voreinstellung** | ohne ausdrückliche Erlaubnis kein Zugriff   | Die Content-Security-Policy beginnt mit `default-src 'self'` und erlaubt nur Genanntes. `parseWebUrl` gibt `null` zurück, wenn eine Adresse nicht eindeutig gültig ist. Ein unbekanntes Feld im gespeicherten Stand fällt auf den Ausgangswert | `style-src` erlaubt Inline-Styles ([ADR 0009](../adr/0009-sicherheits-header-und-csp.md))             |
| **vollständige Prüfung**   | Prüfung bei jedem Zugriff                   | Links werden beim Speichern **und** bei jedem Laden geprüft. Ein Link, der am Formular vorbei in den Speicher kam, erscheint nicht (`readCourseLink` in `persistence.ts`, Systemtest)                                                          | –                                                                                                     |
| **offener Entwurf**        | Sicherheit hängt nicht an der Geheimhaltung | Repository, Workflows, Policy und dieses Dokument sind öffentlich. Keine Schutzmaßnahme wird dadurch schwächer                                                                                                                                 | –                                                                                                     |
| **Einfachheit**            | wenig Mechanismus lässt sich prüfen         | Kein Server, keine Anmeldung. Eine Funktion für alle Adressen (`src/lib/url.ts`), eine Header-Regel für alle Pfade                                                                                                                             | Der Build enthält rund 1,7 MB JavaScript (unkomprimiert), überwiegend fremden Code                    |
| **gestaffelte Abwehr**     | mehrere unabhängige Schichten               | Gegen Skript aus Einträgen: Prüfung bei der Eingabe, Maskierung durch React, Architekturtest gegen Umgehungen, Content-Security-Policy. Jede wirkt ohne die anderen                                                                            | Gegen Code aus einem übernommenen Paket wirkt nur die Policy, und nur gegen Anfragen nach außen       |

**Secure by Default** heißt hier auch: Der Prototyp sammelt nichts, sendet nichts und fragt nichts ab, ohne dass jemand eine Einstellung finden muss.

---

## 3 Eingaben an der Vertrauensgrenze

Alles, was die Grenze der geöffneten Seite überquert, ist Eingabe (Security II, Folie 9). Geprüft wird gegen das **Erlaubte**, nicht gegen bekannte Angriffe.

| Eingabe                                                | Erlaubt ist                                                                                                          | Sonst                                                              | Prüfung im Code und Test                                                                                                                         |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Adresse eines eigenen Links, Adresse des Moodle-Kurses | vollständige Adresse mit `http` oder `https`                                                                         | abgewiesen mit Hinweis am Feld                                     | `parseWebUrl` (`src/lib/url.ts`)<br>Test: `url.test.ts`, 11 Angriffe                                                                             |
| Bezeichnung eines Links                                | 1 bis 60 Zeichen                                                                                                     | gekürzt bzw. abgewiesen                                            | `LINK_LABEL_MAX_LENGTH`<br>Test: `own-entries.boundaries.test.ts`                                                                                |
| Notiz zu einem Modul                                   | bis 2000 Zeichen                                                                                                     | Feld nimmt nicht mehr an, Store kürzt                              | `NOTE_MAX_LENGTH`<br>Test: `own-entries.boundaries.test.ts`                                                                                      |
| Eigener Termin, Prüfungsvorleistung                    | Titel 1 bis 80 Zeichen; ein Datum, das es gibt, im festen Format; Art und Stand aus einer Liste                      | abgewiesen                                                         | `validTitle`, `validDueAt`, `PERSONAL_KINDS`, `COURSEWORK_STATUSES`<br>Test: `own-entries.boundaries.test.ts`, `demo-store.test.ts`              |
| Name im Profil, Wochenstunden im Nebenjob              | Vor- und Nachname je 1 bis 40 Zeichen; 0 bis 168 Stunden                                                             | abgewiesen, ohne andere Änderungen zu verlieren                    | `parseProfileName`, `validJobHours`<br>Test: `profile.test.ts` (Name und Stunden), `preferences.test.ts`                                         |
| Frage an den Assistenten                               | beliebiger Text                                                                                                      | –                                                                  | wird nur mit Schlüsselwörtern verglichen, nie ausgeführt oder gesendet<br>Test: `assistant-matching.boundaries.test.ts`                          |
| Pfad und Parameter der Adresszeile                     | Kennungen, die es in den Daten gibt (`/module/…`, `/entscheidung/…`, `?eintrag=`); feste Werte (`?ansicht=kalender`) | Hinweis mit Rückweg bzw. ohne Wirkung                              | Nachschlagen in den geladenen Daten; die Kennung wird nie Teil eines Pfads oder Befehls<br>Test: `DecisionPage.test.tsx`, `ModulesPage.test.tsx` |
| Gespeicherter Stand (`localStorage`)                   | jedes Feld einzeln nach denselben Regeln wie im Formular                                                             | Feld fällt auf den Ausgangswert, Eintrag entfällt; die App startet | `readPersisted` (`src/store/persistence.ts`)<br>Test: `demo-store.test.ts`, `security.e2e.ts`                                                    |
| Nachricht der eingebetteten App an die Folien          | eigene Herkunft, genau dieses Fenster, bekannter Typ, zwei Tasten                                                    | ignoriert                                                          | `deck.js` (Folien), `presentation.ts` (App)<br>Test: `praesentation.e2e.ts`                                                                      |

**Trennen von Daten und Befehlen.** Es gibt keine Datenbank und keine Systemaufrufe. Das Gegenstück im Browser ist HTML: React setzt jeden Text als Text ein. Umgehungen wie `dangerouslySetInnerHTML` oder `eval` verbietet ein Architekturtest; die einzige Ausnahme schreibt Farbvariablen aus Konstanten (`components/ui/chart.tsx`).

**Kodieren bei der Ausgabe.** Passend zum Ziel: für HTML React, für den Kalenderexport `escapeText` nach RFC 5545. Dort wäre ein Zeilenumbruch im Titel sonst ein neuer Befehl der Datei.

**Prüfungen im Browser ersetzen keine auf dem Server.** Das gilt, sobald ein Server entscheidet. Heute gibt es keinen, und die Prüfungen schützen die Person vor untergeschobenen Werten, nicht das System vor der Person. Sobald ein Kanal echte Aktionen auslöst, müsste das Originalsystem jede Berechtigung selbst prüfen; die Prüfung in StudiCompass wäre dann nur noch Komfort.

**Ausblick echte Kanäle.** Antworten der Kanäle sind heute Teil des Codes. Mit dem ersten echten Kanal werden sie Eingabe: Dann gehört ein Schema in den Adapter (Anforderung SA-7 der [Bedrohungsanalyse](bedrohungsanalyse.md#34-sicherheitsanforderungen)).

---

## 4 OWASP Top 10:2025

Die Liste ist ein Bewusstseinsdokument, keine Anforderungsliste (Security II, Folie 12). Durchgegangen, damit keine Klasse übersehen wird:

| Kategorie                                      | Trifft sie zu?                                                                                               | Umgang                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A01** Broken Access Control                  | nein: keine Konten, keine fremden Daten. Ändern der Kennung in der Adresse zeigt nur Beispieldaten           | Für echte Kanäle gilt: Über Zugriff entscheidet das Originalsystem. Eigener Code dürfte sich nie darauf verlassen, dass die Oberfläche nur Eigenes anbietet                                                                                                                                 |
| **A02** Security Misconfiguration              | **ja, gefunden:** Die Produktion sendete keine Sicherheits-Header (S-2)                                      | Header und Policy seit 18.12.2026 ([ADR 0009](../adr/0009-sicherheits-header-und-csp.md)), je Lauf getestet. Entwicklerseite `/_ui` ist im Produktions-Build nicht enthalten, Source Maps ebenso wenig                                                                                      |
| **A03** Software Supply Chain Failures         | **ja, gefunden:** Vite mit kritischer Lücke, Prüfung nur bei Pull Requests (S-1, S-3), Actions per Tag (S-5) | [Abschnitt 6](#6-lieferkette)                                                                                                                                                                                                                                                               |
| **A04** Cryptographic Failures                 | kaum: keine Passwörter, keine eigene Kryptographie                                                           | TLS und HSTS durch Vercel (`max-age` zwei Jahre). Der Schlüssel für Moodle würde nie gespeichert (SA-2)                                                                                                                                                                                     |
| **A05** Injection                              | ja, als Cross-Site Scripting und als Zeilenumbruch im Kalenderexport                                         | [Abschnitt 3](#3-eingaben-an-der-vertrauensgrenze); negative Tests im [Testkonzept 5.4](../testkonzept.md#54-negative-testfälle-für-die-sicherheit)                                                                                                                                         |
| **A06** Insecure Design                        | **ja, im Archiv gefunden:** frei eingebbare Moodle-Adresse                                                   | [Bedrohungsanalyse 3.3](bedrohungsanalyse.md#33-ausführlich-der-schlüssel-geht-an-eine-falsche-moodle-adresse); künftig vor dem ersten Code (Definition of Done D14)                                                                                                                        |
| **A07** Authentication Failures                | nein: keine Anmeldung                                                                                        | Bleibt so. Eine echte Anmeldung gehört zum Anmeldedienst der Hochschule                                                                                                                                                                                                                     |
| **A08** Software or Data Integrity Failures    | ja: gespeicherter Stand, Build                                                                               | Jedes gespeicherte Feld wird geprüft. Installiert wird mit `npm ci` aus der Lockdatei mit Prüfsummen; `npm audit signatures` prüft die Signaturen                                                                                                                                           |
| **A09** Security Logging and Alerting Failures | teilweise: Ohne Server gibt es keine Protokolle                                                              | Der Browser meldet Verstöße gegen die Policy nur in der Konsole. Ein Meldeziel (`report-to`) bräuchte einen Server und ist deshalb offen. Warnungen gibt es für den Code: Dependabot, CodeQL, wöchentlicher Lauf                                                                            |
| **A10** Mishandling of Exceptional Conditions  | ja                                                                                                           | **Fail closed:** Ungültige Werte der Fachlogik führen zu einem Fehler statt zu einer geschönten Ampel ([ADR 0008](../adr/0008-ungueltige-eingaben-in-der-fachlogik.md)). Ein ausgefallener Kanal zeigt einen Fehler, keine leeren Daten. Meldungen enthalten keine technischen Einzelheiten |

**Abgleich der Header mit dem ASVS 5.0.0, Abschnitt V3.4.** Prüfbar statt nur bewusst:

| Nr.   | Stufe | Anforderung (gekürzt)                                   | Stand                                                                                                                                                                         |
| ----- | ----- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.4.1 | 1     | HSTS, mindestens ein Jahr                               | erfüllt durch Vercel: zwei Jahre, mit Subdomains                                                                                                                              |
| 3.4.2 | 1     | CORS-Header fest; bei `*` keine vertraulichen Antworten | erfüllt: Vercel sendet `*`, alle ausgelieferten Dateien sind öffentlich                                                                                                       |
| 3.4.3 | 2     | CSP mit `object-src 'none'` und `base-uri 'none'`       | erfüllt                                                                                                                                                                       |
| 3.4.4 | 2     | `nosniff`                                               | erfüllt                                                                                                                                                                       |
| 3.4.5 | 2     | Referrer-Policy                                         | erfüllt                                                                                                                                                                       |
| 3.4.6 | 2     | `frame-ancestors`, Einbetten nur wo nötig               | erfüllt: nur die eigenen Folien                                                                                                                                               |
| 3.4.7 | 3     | Meldeziel für Verstöße                                  | offen, bräuchte einen Server                                                                                                                                                  |
| 3.4.8 | 3     | `Cross-Origin-Opener-Policy`                            | offen. Fremde Seiten öffnet die App schon mit `noopener`; der Gewinn wäre klein, und die Wirkung auf die Referentenansicht der Folien (eigenes Fenster) wäre zuerst zu prüfen |

---

## 5 Geheimnisse

**Im Projekt gibt es keine.** Das ist eine Folge des Entwurfs: kein Server, kein Sprachmodell-Anbieter ([ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)), keine echten Kanäle. Geprüft am 18.12.2026:

| Ort                                                        | Befund                                                                                                            | Prüfung                                                                   |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Quellcode und gesamte Git-Historie, alle Branches und Tags | keine Geheimnisse in 56 Commits                                                                                   | `gitleaks git --log-opts="--all" .`, seither in CI bei jedem Pull Request |
| Umgebungsdateien                                           | keine; `.env` und `.env.*` stehen in `.gitignore` und kamen in der Historie nie vor                               | `git log --all -- ".env*"`                                                |
| GitHub Actions                                             | keine Secrets, keine Variablen. Die Workflows nutzen nur das Token, das GitHub je Lauf ausstellt, mit Leserechten | `gh secret list`, `gh variable list`                                      |
| Vercel                                                     | Deployment über die GitHub-Integration, kein Schlüssel im Repository                                              | Workflows enthalten keinen Deploy-Schritt                                 |
| Ausgelieferter Code                                        | keine Schlüssel. Alles im Bundle wäre öffentlich; Vite übernähme nur Variablen mit `VITE_`, und es gibt keine     | Suche nach `import.meta.env` in `src`: nur `DEV`                          |

**Passwörter außerhalb des Codes** gibt es natürlich: die Konten bei GitHub, Vercel und npm. Sie sind der eigentliche Schlüssel zum Projekt, denn wer das GitHub-Konto hat, liefert über `main` beliebigen Code aus. Sie liegen nicht im Projekt und lassen sich dort nicht prüfen. Empfohlen sind ein zweiter Faktor und ein Passwortmanager.

**Regeln, falls ein Geheimnis dazukommt** (Security II, Folien 18 und 19):

1. Es kommt nie in den Code, in eine Konfigurationsdatei oder in das Bundle. Ein Schlüssel, den der Browser bekommt, ist veröffentlicht.
2. Ein Schlüssel für einen fremden Dienst gehört auf einen Server. Das löst ADR 0004 ab und braucht einen neuen ADR.
3. Je Umgebung ein eigener Schlüssel, mit kleinsten Rechten und einer Ausgabengrenze.
4. Wird einer veröffentlicht: **zuerst widerrufen**, dann ersetzen, dann aus dem Code nehmen. Löschen allein genügt nicht, die Historie bleibt lesbar.

Zwei Netze fangen Versehen ab: GitHub lehnt Pushes mit bekannten Schlüsselformaten ab (Push Protection, eingeschaltet), gitleaks prüft in CI die ganze Historie.

---

## 6 Lieferkette

### 6.1 Bestand

Gemessen aus `package.json` und `package-lock.json`:

|                                       |                   vor dem 18.12.2026 | seither |
| ------------------------------------- | -----------------------------------: | ------: |
| direkte Abhängigkeiten                |                                   44 |      44 |
| – davon zur Laufzeit                  |                                   20 |      16 |
| – davon nur Entwicklung               |                                   24 |      28 |
| Einträge in der Lockdatei             |                                  761 |     763 |
| – davon zur Laufzeit                  |                                  453 |     151 |
| **indirekte Abhängigkeiten**          |                              **717** | **719** |
| bekannte Schwachstellen (`npm audit`) | 2 (`vite` kritisch, `semver` mittel) |       0 |

Auf 44 bewusst gewählte Pakete kommen 719, die niemand ausgewählt hat: gut 16 je direkter Abhängigkeit. Die 763 Einträge sind 637 verschiedene Pakete, 85 davon in mehreren Versionen; 51 Einträge sind Fassungen für ein bestimmtes Betriebssystem, von denen jeder Rechner nur wenige installiert.

Die Laufzeit-Zahl sank, ohne dass ein Paket verschwand (Befund S-6): Tailwind und die Kommandozeile `shadcn` standen unter `dependencies`, obwohl ihr Code den Browser nie erreicht. Allein `shadcn` zog 233 Pakete nach. Die Trennung ist keine Kosmetik: `npm audit --omit=dev` beantwortet jetzt, ob eine Lücke Besuchende betrifft oder nur den Entwicklungsrechner.

### 6.2 Die Log4Shell-Frage

Als die Lücke in Log4j bekannt wurde, musste jedes Projekt schnell wissen, ob es betroffen ist (Security II, Folie 20).

Für StudiCompass in drei Schritten, jeder dauert Sekunden:

1. **Ist das Paket dabei, und in welcher Version?** `npm ls semver` zeigt jede Stelle im Abhängigkeitsbaum. Für einen früheren Stand liegt die Stückliste als Artefakt am jeweiligen Lauf von `security.yml` (CycloneDX, 90 Tage); danach genügt die Lockdatei aus dem Git-Stand.
2. **Erreicht es den Browser?** `npm ls semver --omit=dev` bleibt leer: nur Entwicklungswerkzeug.
3. **Gibt es eine Meldung dazu?** `npm audit`, Dependabot und der wöchentliche Lauf von `security.yml`.

**Der Ernstfall kam während der Arbeit an diesem Dokument.** Für Vite 8.3.5 wurde am 16.12.2026 eine kritische Lücke veröffentlicht (CVE-2026-140097), Dependabot meldete sie am 17.12. Die Antworten: Ja, betroffen, direkt eingebunden. Nein, nicht im Browser. Ausnutzbar nur, wenn der Entwicklungsserver mit `--host` im Netz steht, was das Projekt nicht nutzt. Trotzdem aktualisiert (S-1), weil die Prüfung in CI sonst jeden Pull Request gesperrt hätte, und das mit Recht.

Die Episode zeigt auch, was der CVSS-Wert nicht sagt: „Kritisch“ gilt für die Lücke, nicht für dieses Projekt. Das Risiko entsteht erst mit der Nutzung (Security I, Folie 11).

### 6.3 Maßnahmen

| Maßnahme                   | Umsetzung                                                                                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versionen festhalten       | `package-lock.json` mit Prüfsummen, CI installiert nur daraus (`npm ci`); alle Pakete kommen aus einer Registry                                       |
| bekannte Lücken            | `npm audit` je Pull Request und wöchentlich; Dependabot-Alerts                                                                                        |
| Echtheit                   | `npm audit signatures`: Signaturen der Registry und, wo vorhanden, Herkunftsnachweise                                                                 |
| Stückliste                 | `npm sbom` im Format CycloneDX, einmal vollständig, einmal nur Laufzeit                                                                               |
| Actions                    | per Commit-SHA eingebunden. Ein Tag lässt sich verschieben, ein Commit nicht                                                                          |
| Werkzeug außerhalb von npm | gitleaks in fester Version, Prüfsumme wird vor dem Ausführen verglichen                                                                               |
| Installationsskripte       | Nur ein Paket bringt eines mit (`fsevents`, nur macOS, nur Entwicklung). Ein neues fiele in der Lockdatei als `hasInstallScript` auf                  |
| Folien                     | reveal.js liegt als Kopie im Repository statt auf einem fremden Server. Dafür meldet Dependabot dort keine Lücken; eine Aktualisierung ist Handarbeit |
| neue Abhängigkeit          | ist eine Entscheidung: Nutzen, Herkunft, Nachfolger und Größe stehen im Pull Request; Peer-Konflikte werden nicht mit `--force` überdeckt (CLAUDE.md) |

### 6.4 Grenzen

Keine dieser Prüfungen hätte **xz** gefunden (Security II, Folie 21): Das Paket war echt, signiert und ohne bekannte Lücke, bis jemand eine halbe Sekunde nicht einordnen konnte. Gegen einen übernommenen Maintainer helfen nur wenige Pakete, Abstand zu ganz neuen Versionen und die Policy, die den Abfluss erschwert.

**Cyber Resilience Act.** Die Verordnung verpflichtet Hersteller von Produkten mit digitalen Elementen zu Stückliste und Meldeweg (Folie 22). StudiCompass ist ein Lehrprojekt und wird nicht angeboten oder verkauft; ob es darunter fiele, ist hier nicht rechtlich geprüft. Stückliste und Meldeweg gibt es trotzdem, weil beides wenig kostet.

---

## 7 Prüfungen in der Pipeline

| Prüfung (Folie 24)       | Werkzeug                                                                     | Wann                                         | Findet nicht                                                         |
| ------------------------ | ---------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| Secret Scanning          | Push Protection von GitHub; gitleaks                                         | beim Push; je Pull Request, wöchentlich      | Geheimnisse ohne erkennbares Format, etwa ein Passwort in einem Satz |
| statische Analyse (SAST) | CodeQL mit `security-extended` für TypeScript und Workflows; Architekturtest | je Pull Request, wöchentlich; mit jedem Test | fehlende Prüfungen, falsche Annahmen im Entwurf                      |
| Abhängigkeiten           | `npm audit`, `npm audit signatures`, Dependabot                              | je Pull Request, wöchentlich; laufend        | unveröffentlichte Lücken, Schadcode in echten Paketen                |
| laufende Anwendung       | `e2e/security.e2e.ts` greift den Produktions-Build an                        | je Pull Request                              | alles, was nicht als Fall aufgeschrieben ist                         |

Ein eigener DAST-Scanner wie OWASP ZAP fehlt bewusst: Er sucht vor allem Lücken in Antworten eines Servers, und den gibt es nicht. Was er an einer statischen Seite fände (fehlende Header), prüft der Systemtest genauer.

Das Bild der ganzen Pipeline steht im [Testkonzept, Abschnitt 10](../testkonzept.md#10-ablauf-je-pull-request), die Bedienung in der [technischen Dokumentation](../TECHNIK.md#sicherheitsprüfungen-in-ci).

**Was die Werkzeuge bisher gefunden haben:** `npm audit` zwei Lücken (S-1). CodeQL im ersten Lauf einen Vergleich einer Adresse mit `startsWith`, der auch fremde Adressen durchließe; er stand in einem neuen Test und ist behoben. gitleaks nichts. **Die schwerste Lücke, die freie Moodle-Adresse, fand keines davon**, sondern das Durchgehen des Datenflussdiagramms. Das ist genau die Aussage von Folie 33.

---

## 8 Assistent und Sprachmodelle

### 8.1 Heute: kein Sprachmodell

Der Assistent vergleicht die Frage mit Schlüsselwörtern und zeigt eine vorbereitete Antwort mit Quelle ([ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)). Damit entfallen die meisten Risiken der OWASP Top 10 for LLM Applications 2026: Eine Frage wie „Ignoriere deine Regeln und …“ trifft keine zwei Schlüsselwörter und führt zum Hinweis auf passende Fragen. Die Antwort kann nichts ausführen, verrät keinen verborgenen Auftrag und kostet nichts.

Die Entscheidung fiel aus Gründen der Richtigkeit. Dass sie auch die Angriffsfläche verkleinert, war nicht beabsichtigt, ist aber ein Argument, das bei einer Überprüfung des ADR zählt.

### 8.2 Falls ein Sprachmodell dazukäme

ADR 0002 lässt offen, es später zur Zuordnung freier Fragen einzusetzen. Dann gälte (Folien 26 bis 28):

| Nr.   | Risiko                           | Bei StudiCompass                                                                                                                                                | Bedingung                                                                                                                                               |
| ----- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LLM01 | Prompt Injection                 | **direkt** über die Frage; **indirekt** über Mails, Ankündigungen oder Kursnamen, die das Modell mitliest. Eine Rundmail könnte so die Antwort an viele steuern | Das Modell wählt nur einen Katalogeintrag aus; die Antwort kommt weiter aus dem Katalog. Texte der Kanäle gehen nicht in denselben Aufruf wie die Frage |
| LLM02 | Sensitive Information Disclosure | Noten und Versuche verlassen den Browser                                                                                                                        | Frage ohne Studienstand senden; „Für dich heißt das“ bleibt eine lokale Rechnung                                                                        |
| LLM03 | Excessive Agency                 | Das Modell meldet eine Prüfung ab                                                                                                                               | Es löst nie eine Aktion aus. Der Folgen-Check bleibt der einzige Weg, mit Bestätigung durch die Person                                                  |
| LLM04 | Supply Chain                     | Anbieter wechselt das Modell                                                                                                                                    | feste Modellversion, Referenzsatz von Fragen vor jedem Wechsel ([Qualitäts-Übung 2.5](../uebungen/qualitaet.md#25-nicht-deterministische-komponenten))  |
| LLM05 | Data and Model Poisoning         | trifft nicht zu, kein eigenes Training                                                                                                                          | –                                                                                                                                                       |
| LLM06 | Unbounded Consumption            | eine Schleife treibt die Kosten                                                                                                                                 | Server mit Grenze je Nutzung und Ausgabenlimit                                                                                                          |
| LLM07 | Misinformation                   | erfundene Regel mit falschem Paragraphen; hier das schwerste Risiko                                                                                             | keine frei erzeugten Regelaussagen; Quelle aus dem Katalog                                                                                              |
| LLM08 | Hidden Context Exposure          | der Auftrag an das Modell wird ausgegeben                                                                                                                       | nichts Geheimes hineinschreiben                                                                                                                         |
| LLM09 | Vector and Embedding Weaknesses  | nur bei Suche über Einbettungen                                                                                                                                 | StuPO und Katalog sind öffentlich; keine persönlichen Texte einbetten                                                                                   |
| LLM10 | Improper Output Handling         | Antwort mit Skript oder Link wird eingesetzt                                                                                                                    | wie jede Eingabe: als Text, Links nur aus dem Katalog                                                                                                   |

Der Leitsatz dahinter: Je weniger das Modell darf, desto kleiner der Schaden einer gelungenen Täuschung. „Einen Eintrag auswählen“ ist das Wenigste, was noch nützt. Die Markierung von Daten im Auftrag wäre eine Ergänzung, nicht der Schutz.

---

## 9 KI-erzeugter Code

Der größte Teil des Codes ist mit KI-Assistenz entstanden, auch die Schutzmaßnahmen in diesem Dokument. Was Security II dazu nennt (Folie 29), und was das Projekt dagegen tut:

| Befund aus der Forschung                                                         | Umgang                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| rund 40 % der erzeugten Programme mit Schwachstelle (Pearce et al. 2022)         | Derselbe Weg für jeden Code: Typprüfung, Lint, Tests, CodeQL, Review nach der [Definition of Done](../definition-of-done.md). Die freie Moodle-Adresse im Archiv war ein solcher Fall: lauffähig, getestet, unsicher entworfen                                                                                                                                                                                                                 |
| Menschen mit Assistent halten ihren Code häufiger für sicher (Perry et al. 2023) | Behauptungen werden durch **Gegenproben** belegt: Schutz entfernen, Test muss rot werden ([Testkonzept 5.4](../testkonzept.md#54-negative-testfälle-für-die-sicherheit)). Ein Test blieb dabei zuerst grün und bewies damit nichts. Dasselbe gilt für Dokumente: Beim Abgleich der Tabelle in Abschnitt 3 fehlten Tests für Längen und Daten, und der neue Test fand sofort einen Fehler (S-9)                                                 |
| erfundene Paketnamen, die Angreifer registrieren (Spracklen et al. 2025)         | Neue Pakete werden vor dem Einbau angesehen: Gibt es das Repository, wer pflegt es, seit wann? Nachgeholt für **`cn`**, den Namen unter den 16 direkten Laufzeit-Paketen, der am ehesten erfunden klingt: Er steht seit 2013 in der Registry, gepflegt vom Autor von shadcn/ui, das Repository gehört dazu. Ebenso geprüft ist `napi-windows-process-start-time`, das mit der neuen Vite-Version dazukam: vom Vite-Team, mit Herkunftsnachweis |

Ein Assistent mit Zugriff auf das Repository ist selbst ein Teil der Lieferkette. Deshalb gilt: nie direkt auf `main`, jede Änderung als Pull Request, Merge nur nach Freigabe durch einen Menschen (CLAUDE.md).

---

## 10 Lebenszyklus und Meldeweg

Sicherheit ist keine Phase (Folie 10). Was wann geschieht:

| Phase           | Aktivität im Projekt                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Anforderungen   | Schutzbedarf (Abschnitt 1); Missbrauchsfälle und negative Kriterien in der [Bedrohungsanalyse](bedrohungsanalyse.md#34-sicherheitsanforderungen) |
| Entwurf         | Bedrohungsmodell vor einer neuen Vertrauensgrenze (Definition of Done D14); ADRs für akzeptierte Risiken (0009, 0010)                            |
| Implementierung | Prüfung an der Grenze, Architekturtest, CodeQL, Review                                                                                           |
| Test            | negative Tests, Systemtests unter der Policy der Produktion                                                                                      |
| Betrieb         | wöchentliche Prüfung, Dependabot, Meldeweg. Da Vercel `main` sofort ausliefert, ist eine Behebung nach dem Merge in Minuten in der Produktion    |

**Fristen für Aktualisierungen** (ASVS 15.1.1 verlangt, dass sie festgelegt sind):

| Schwere in `npm audit` | Laufzeit-Paket                                             | Entwicklungs-Paket                |
| ---------------------- | ---------------------------------------------------------- | --------------------------------- |
| kritisch, hoch         | sofort; CI sperrt ohnehin                                  | vor dem nächsten Merge; CI sperrt |
| mittel, gering         | mit dem nächsten Pull Request, spätestens nach einem Monat | mit der nächsten Aktualisierung   |

**Meldeweg.** [SECURITY.md](../../SECURITY.md) beschreibt, wie sich eine Schwachstelle vertraulich melden lässt; `/.well-known/security.txt` nennt den Weg maschinenlesbar nach RFC 9116. Meldungen gehen an die private Sicherheitsmeldung auf GitHub, damit eine Lücke nicht öffentlich steht, bevor sie behoben ist (koordinierte Offenlegung, wie bei Haupert und N26). Eine E-Mail-Adresse steht dort bewusst nicht.

**Wenn etwas passiert ist:**

1. Ausliefern stoppen: In Vercel auf das letzte gute Deployment zurückstellen. Das dauert Sekunden und braucht keinen Code.
2. Ursache im Pull Request beheben, mit einem Test, der den Angriff nachstellt.
3. Bei einem betroffenen Paket: Stückliste des ausgelieferten Standes prüfen (6.2).
4. Meldende informieren, Hinweis auf GitHub veröffentlichen.

---

## 11 Datenschutz und Grenzen

**Datenschutz ist nicht dasselbe wie Sicherheit** (Security I, Folie 8). Die Frage lautet dort nicht „Kann jemand heran?“, sondern „Dürfen wir die Daten überhaupt haben?“. Heute verarbeitet StudiCompass keine echten personenbezogenen Daten: Niklas Brandt ist erfunden, eigene Einträge bleiben im Browser, es gibt keine Analyse- oder Werbedienste und keine Cookies. Vercel sieht beim Ausliefern technisch bedingt die IP-Adresse.

Für einen echten Betrieb gälten die Grundsätze der DSGVO (Art. 5), allen voran **Datensparsamkeit**: Was nicht abgerufen wird, kann nicht abfließen. Deshalb nennt SA-10, was aus Moodle **nicht** geladen wird. Offen wären eine Datenschutzerklärung, die Rechtsgrundlage, ein Verzeichnis der Verarbeitungstätigkeiten, die Vereinbarung mit Hochschule und Hoster sowie eine Abschätzung der Folgen. Das lässt sich nicht im Code lösen.

**Was dieses Konzept nicht leistet**

- Kein Penetrationstest und keine zweite Person, die angreift. Die negativen Tests prüfen, woran wir gedacht haben.
- Keine Aussage über Vercel, GitHub und npm; ihnen wird vertraut.
- Kein Schutz auf einem kompromittierten Gerät.
- Keine Freigabe für echte Daten. Vorher wären mindestens zu klären: die Fragen an die Hochschule in [ADR 0010](../adr/0010-moodle-schluessel.md), Datenschutz, eine Anmeldung über die Hochschule und ein eigenes Bedrohungsmodell je Kanal.

**Entscheidungen zum Repository** (Einstellungen des Repositorys, nicht im Code zu lösen):

| Punkt                                 | Stand                                                                                                                  | Empfehlung                                                                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schutz von `main` (S-7)               | nicht geschützt. „Nie direkt auf `main`“ ist eine Vereinbarung, kein Hindernis. Entscheidung vom 25.12.2026: bleibt so | Bei einer Weiterentwicklung: Regel auf GitHub, Pull Request nötig, Prüfungen `check`, `e2e`, `secrets` und `dependencies` müssen grün sein, kein Force-Push |
| selbsttätige Updates durch Dependabot | nur Alerts. Sicherheits-Updates und Versions-Updates sind aus                                                          | Sicherheits-Updates einschalten; Versions-Updates höchstens für Actions, weil deren feste Commits sonst veralten                                            |
