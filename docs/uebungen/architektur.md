# Übungen zu den Architektur-Blöcken (Architektur I–III)

Software Engineering 2, Teil 2, Prof. Dr. Kai Eckert. Antworten auf die Aufträge „Und dann Ihr eigenes Projekt“ für StudiCompass im Stand [`v1.0.0`](https://github.com/lucasstrubel/studicompass/tree/v1.0.0), jeweils mit einer kurzen Lösung der Karteo-Übung als Bezug. Die Ergebnisse fließen in die [Architekturdokumentation](../architektur/arc42.md) und die [ADRs](../adr/README.md) ein.

Bearbeitung: Einzelarbeit.

**Inhalt**

1. [Architektur I: In Bausteine schneiden](#1-architektur-i-in-bausteine-schneiden)
2. [Architektur II: Einen Entwurf prüfen](#2-architektur-ii-einen-entwurf-prüfen)
3. [Architektur III: Einen ADR schreiben](#3-architektur-iii-einen-adr-schreiben)
4. [Befunde und Folgen](#4-befunde-und-folgen)

---

## 1 Architektur I: In Bausteine schneiden

> Welche Entscheidung aus Teil 1 wird sich am wahrscheinlichsten ändern? Welcher Baustein verbirgt sie, oder verbirgt sie keiner?

### 1.1 Der Schnitt von StudiCompass

Wie in der Karteo-Übung: Bausteine mit Verantwortung in einem Satz und ihrem Geheimnis. Die vollständige Blackbox-Tabelle steht in [arc42, Abschnitt 5.1](../architektur/arc42.md#51-ebene-1-whitebox-studicompass).

| Baustein                                     | Verantwortung                             | Geheimnis                                                        |
| -------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------- |
| Oberfläche (`app`, `features`, `components`) | zeigt Zustand und nimmt Eingaben an       | Aufbau, Wortlaut und Gestaltung der Seiten                       |
| Store mit Selektoren                         | hält den Zustand und leitet Werte ab      | Speicherung, Migration, Zusammensetzen des akademischen Zustands |
| Fachlogik (`domain`)                         | rechnet Studienstand, Prognose und Folgen | Auslegung der StuPO als Rechenregeln                             |
| Services                                     | liefern die Daten je Kanal                | woher die Daten kommen                                           |
| Mocks und Beispieldaten                      | simulieren die Kanäle                     | dass und wie die Daten erfunden sind                             |
| Konfiguration                                | feste Werte der Demo                      | Zeitpunkt, Latenz, Datenversion                                  |

**Abhängigkeiten und Zyklen.** Die Abhängigkeiten zeigen nur nach unten (Oberfläche → Store → Fachlogik; Store → Services → Daten), siehe [Diagramm Ebene 1](../architektur/arc42.md#51-ebene-1-whitebox-studicompass). Zwischen den Bausteinen gibt es keinen Zyklus. Innerhalb des Stores gibt es einen auf Typebene (Abschnitt 2.3).

### 1.2 Den Schnitt an zwei Änderungen prüfen

Wie bei Karteo („anderer Anbieter des Sprachmodells“, „anderes Verfahren für den Wiederholungsplan“) zwei Änderungen, eine an der Datenherkunft und eine an der Fachlogik:

![Änderungsszenarien](../diagramme/architektur/aenderungsszenarien.svg)

Quelle: [`aenderungsszenarien.puml`](../diagramme/architektur/aenderungsszenarien.puml)

**Änderung A: Moodle wird echt angebunden.**

| Baustein                     | Änderung                                                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `services`                   | neuer Adapter, der `MoodleService` implementiert: Webservice aufrufen, Antwort prüfen, auf `MoodleData` abbilden |
| `store`                      | nur bei der Erzeugung: `createDemoStore` bekommt für `moodle` den Adapter statt des Mocks                        |
| `features/settings`          | Eingabe des Zugangs (Moodle-Adresse und Schlüssel)                                                               |
| Fachlogik, übrige Oberfläche | **keine**                                                                                                        |

Das Geheimnis „woher die Daten kommen“ ist gut verborgen. Belegt ist das nicht nur auf dem Papier: Nach der Präsentation wurde genau diese Änderung gebaut (Branch `archive/v1.1.0`, Commit `afae755`, PR #53). Sie änderte den neuen Ordner `src/services/moodle`, den Store (107 Zeilen für die Umschaltung zwischen Beispieldaten und echtem Moodle), einen neuen Abschnitt in den Einstellungen und eine Anzeige in `ChannelStatus`, aber keine Datei der Fachlogik und keine andere Seite. Erst die folgenden PRs (#54–#56) brachten neue Funktionen auf Basis der echten Daten und erweiterten dafür die Schnittstelle um ein Feld (`courses`) und das Fachmodell. Nebenbefund: Der Store wuchs bis `v1.1.0` um über 600 Zeilen, das bestätigt Befund A-2 unten. Einschränkung: Ein echter Kanal kennt Fehler, die der Mock nicht kennt (abgelaufener Schlüssel, Zeitüberschreitung, unerwartetes Format). Die Schnittstelle `load(): Promise<…>` überträgt sie nur als „Fehler beim Laden“; feinere Fehlerarten bräuchten eine Erweiterung der Schnittstelle.

**Änderung B: Die Schwellen der Ampel ändern sich** (DR-3: bis 6 ECTS Rückstand „Im Plan“, ab 24 „Kritisch“).

| Stelle                                | Inhalt                                                                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/rules.ts`, `trafficLight` | die Zahlen `6` und `24` stehen fest im Code                                                                                                  |
| `src/data/rules.ts`, DR-3             | der angezeigte Regeltext „Bis 6 ECTS im Plan, 7–23 knapp, ab 24 kritisch“ und die Parameter `onTrackMaxDeficit: 6`, `criticalMinDeficit: 24` |

Die Parameter in den Daten werden im Code nirgends gelesen. Ändert jemand nur eine der beiden Stellen, zeigt die App einen Regeltext, der nicht zur Rechnung passt, und kein Test bemerkt es. Dasselbe gilt für DR-7 (`maxOpenFoundation: 3`) und teilweise für DR-8: Die Oberfläche liest `maxAttempts` aus den Regeldaten, die Fachlogik rechnet mit einer festen `3`. Nur für DR-10 sichert ein Test, dass Parameter und Konstante übereinstimmen (`src/domain/load.test.ts`).

### 1.3 Antwort für das eigene Projekt

**Welche Entscheidung ändert sich am wahrscheinlichsten?** Zwei Kandidaten:

1. **Die Datenherkunft der Kanäle** (Beispieldaten statt echter Systeme). Sie ist die erklärte Grenze des Prototyps und der erste Schritt jeder Weiterentwicklung. Sie wird vom Baustein **Services** verborgen, und zwar gut (Änderung A).
2. **Die Auslegung der StuPO.** In Teil 1 hat sie sich schon einmal grundlegend geändert (von erfundenen zu echten Regeln), und jede neue Fassung der Prüfungsordnung ändert sie wieder. Sie wird vom Baustein **Fachlogik** verborgen, **aber nicht vollständig**: Die Zahlen stehen im Code, Texte und Parameter in den Daten, und nichts verbindet beide (Änderung B). Das Geheimnis ist auf zwei Bausteine verteilt.

**Folge.** Die Parameter der Regeln aus `src/data/rules.ts` und die Konstanten der Fachlogik bekommen eine gemeinsame Quelle oder werden mindestens durch Tests verbunden, wie bei DR-10. Die Tests sind Teil des [Testkonzepts](../testkonzept.md); die Zusammenführung steht als technische Schuld in [arc42, Abschnitt 11](../architektur/arc42.md#112-technische-schulden).

### 1.4 Die Prüffragen der Vorlesung

| Frage (Architektur I)                                                                 | StudiCompass                                                                |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Hat jeder Baustein ein Geheimnis, und ist es eine Entscheidung, die sich ändern kann? | ja; Ausnahme: die StuPO-Auslegung ist auf Fachlogik und Daten verteilt      |
| Sind die Abhängigkeiten frei von Zyklen?                                              | zwischen Bausteinen ja; innerhalb des Stores ein Zyklus auf Typebene        |
| Bleiben die beiden Änderungen lokal?                                                  | A ja (drei Bausteine am Rand); B nein (zwei Stellen derselben Entscheidung) |

---

## 2 Architektur II: Einen Entwurf prüfen

> Prüfen Sie eine Klasse mit vielen Abhängigkeiten aus Ihrem Projekt aus Teil 1 mit denselben drei Fragen.

### 2.1 Auswahl

StudiCompass ist funktional geschrieben (TypeScript, React), Klassen gibt es kaum. Die Entsprechung einer Klasse mit vielen Abhängigkeiten ist die Fabrik **`createDemoStore`** in [`src/store/demo-store.ts`](https://github.com/lucasstrubel/studicompass/blob/v1.0.0/src/store/demo-store.ts) (Stand `v1.0.0`): 781 Zeilen, rund 30 Aktionen, Abhängigkeiten zu Services, Speicher, Selektoren, Fachlogik, Konfiguration und Hilfsfunktionen.

Die Abschnitte 2.1 bis 2.5 prüfen diesen Stand. Der Umbau nach dem Entwurf aus 2.5 folgte am 12.12.2026; was davon umgesetzt ist und wo er abweicht, steht in [2.7](#27-umsetzung-am-12122026).

![createDemoStore heute](../diagramme/architektur/demo-store-ist.svg)

Quelle: [`demo-store-ist.puml`](../diagramme/architektur/demo-store-ist.puml)

### 2.2 Frage 1: Welche Verantwortungen hat die Fabrik? Wer verlangt jeweils Änderungen?

| Verantwortung                                                                               | Wer verlangt Änderungen (Grund zur Änderung nach Martin)                        |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Laden der Kanäle mit Ladezustand, Wiederholung, Wettlauf-Schutz, Verbinden und Trennen      | wer die Anbindung der Hochschulsysteme verantwortet (Hochschul-IT, Entwicklung) |
| Simulation: Abmeldung, „Ich trete an“, Snapshot, Rückgängig, Was-wäre-wenn                  | die Fachlichkeit (Prüfungsamt, Regeln) und die Gestaltung des Kernablaufs       |
| Assistent: Gesprächsverlauf, Verzögerung, Antwort bestimmen                                 | wer den Assistenten gestaltet                                                   |
| Einstellungen und Profil, Onboarding                                                        | Gestaltung und Nutzerforschung                                                  |
| eigene Einträge mit Validierung: Notizen, Kurs-Links, Prüfungsvorleistungen, eigene Termine | die jeweiligen Bereiche (Module, Fristen)                                       |
| Persistenz und Migration der gespeicherten Stände                                           | wer die Beispieldaten ändert (`DATA_VERSION`)                                   |

**Befund (SRP).** Sechs Gründe zur Änderung in einer Einheit. Kohäsion ist gering: Eine Änderung am Assistenten berührt dieselbe Datei wie eine an der Migration. Das zeigt sich auch an der Testdatei: `demo-store.test.ts` hat 435 Zeilen und prüft alle sechs Bereiche.

### 2.3 Frage 2: Was muss sich ändern, wenn ein Kanal hinzukommt? Und wenn ein Kanal ein anderes Format liefert?

Analog zu Karteo („dritter Anbieter“, „Antwort als JSON“):

**Ein fünfter Kanal** (z. B. ein Stundenplan-System) erfordert Änderungen an zehn Stellen in acht Dateien:

| Datei                                                 | Stelle                                                                                                          |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/domain/types.ts`                                 | Typ `Channel`                                                                                                   |
| `src/services/types.ts`                               | Daten-Typ, Service-Interface, `ServiceData`, `Services`, `CHANNELS`                                             |
| `src/services/mock/index.ts`                          | neuer Mock                                                                                                      |
| `src/store/demo-store.ts`                             | `SERVICE_KEYS`, Zähler `requests`, Ladefunktionen `loaders`, `emptyResources`, Einlesen von `connectedChannels` |
| `src/store/selectors.ts`                              | Zusammenführen von Postfach und Fristen (zählt die Kanäle einzeln auf)                                          |
| `src/components/common/labels.ts`, `ChannelBadge.tsx` | Beschriftung und Symbol                                                                                         |
| `src/features/dev-ui/DemoDataPanel.tsx`               | Liste der Kanäle                                                                                                |

**Befund (OCP).** Der Store ist für neue Kanäle nicht offen: Die Liste der Kanäle steht an mehreren Stellen. TypeScript findet die meisten Stellen (fehlende Schlüssel in `Record<ServiceKey, …>`), aber nicht die Aufzählungen in `selectors.ts`.

**Ein anderes Format** eines bestehenden Kanals (z. B. Moodle liefert JSON aus Webservices): Nur der Adapter ändert sich, er bildet auf `MoodleData` ab. Store und Fachlogik bleiben unverändert. Hier wirkt die Schnittstelle wie bei Karteo.

### 2.4 Frage 3: Wovon hängt die Fabrik ab? Lässt sie sich ohne Netz, Datenbank und Mailserver testen?

| Abhängigkeit                                                     | Art                                                  | testbar ohne Infrastruktur?                                                                                                             |
| ---------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `Services`                                                       | übergeben (Dependency Injection), Standard: Mocks    | ja: Tests übergeben `createMockServices({ latencyMs: 0, shouldFail })`                                                                  |
| `StateStorage`                                                   | übergeben, Standard: `localStorage` mit Fehlerschutz | ja: jsdom stellt `localStorage`, Tests leeren ihn nach jedem Fall                                                                       |
| `DEMO_NOW`, `DATA_VERSION`                                       | fest importiert                                      | ja, weil fest; aber nicht austauschbar: ein Test, der eine abgelaufene Frist prüfen will, braucht andere Daten statt einer anderen Zeit |
| Verzögerung des Assistenten (`ASSISTANT_DELAY_MS`, `setTimeout`) | fest                                                 | nur mit Fake-Timern (`vi.useFakeTimers()`)                                                                                              |
| Selektoren, `projectPlan`, `lib`                                 | fest importiert                                      | ja, reine Funktionen                                                                                                                    |

**Befund (DIP, DI).** Die riskanten Abhängigkeiten (Datenherkunft, Speicher) sind bereits umgekehrt und werden übergeben. Das ist der Grund, warum der Store ohne Netz testbar ist. Nicht übergeben werden Zeit und Verzögerung. Außerdem gibt es einen **Zyklus auf Typebene**: `demo-store.ts` importiert Selektoren, die Selektoren importieren den Typ `DemoState` aus `demo-store.ts`. Zur Laufzeit entfällt der Typ-Import, die Kopplung bleibt: Wer den Store umbaut, muss die Selektoren mitdenken.

### 2.5 Ein besserer Entwurf

![Vorschlag Store aus Slices](../diagramme/architektur/demo-store-soll.svg)

Quelle: [`demo-store-soll.puml`](../diagramme/architektur/demo-store-soll.puml)

| Befund                                | Prinzip            | Abhilfe im Entwurf                                                                                                                     |
| ------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| sechs Verantwortungen in einer Fabrik | SRP                | je Verantwortung eine Slice (Zustand-Muster „Slices“), die Fabrik setzt sie zusammen                                                   |
| Kanalliste an zehn Stellen            | OCP                | eine Liste der Services, aus der Schlüssel, Zähler, Ladefunktionen und leere Ressourcen abgeleitet werden; `CHANNELS` in die Fachlogik |
| Zeit und Verzögerung fest importiert  | DIP, DI            | `createDemoStore({ services, storage, now, delayMs })`                                                                                 |
| Zyklus auf Typebene                   | ADP (keine Zyklen) | `DemoState` in eine eigene Datei `state.ts`, von der Fabrik und Selektoren abhängen                                                    |
| Migration vermischt mit Aktionen      | SRP                | `persistence.ts` mit `partialize`, `migrate` und den Lesefunktionen                                                                    |

Der Entwurf ändert kein Verhalten; die bestehenden Tests (`demo-store.test.ts`, `selectors.test.ts`, End-to-End) sichern einen Umbau ab. Er ist am 12.12.2026 umgesetzt, mit einer bewussten Abweichung bei der Zeit ([2.7](#27-umsetzung-am-12122026)).

### 2.6 Karteo-Übung zum Vergleich

`KartenService` vereint Prompt, Anbieterwahl, Parsen, Speichern und Benachrichtigen (SRP), unterscheidet Anbieter per Fallunterscheidung (OCP) und erzeugt Verbindung und Mailer selbst (DIP, DI). Abhilfe: Schnittstelle Sprachmodell mit Adapter je Anbieter, Schnittstellen für Ablage und Benachrichtigung, Übergabe im Konstruktor, Nachbedingung des Parsers festlegen. Der Vergleich zeigt: StudiCompass hatte das DIP-Problem an der Datenherkunft bereits gelöst (ADR 0001), das SRP-Problem im Store in `v1.0.0` aber nicht.

### 2.7 Umsetzung am 12.12.2026

Der Entwurf aus 2.5 ist umgesetzt, ohne Änderung des Verhaltens: Alle Store-, Selektor- und Seitentests liefen nach dem Umbau unverändert grün. Die Bausteinsicht des umgebauten Stores steht in [arc42, Abschnitt 5.3](../architektur/arc42.md#53-ebene-2-whitebox-store).

![Store aus Slices, umgesetzt](../diagramme/architektur/store-slices.svg)

Quelle: [`store-slices.puml`](../diagramme/architektur/store-slices.puml)

| Befund                                                 | Umgesetzt als                                                                                                                                                                | Beleg                                                              |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| sechs Verantwortungen (A-2, SRP)                       | fünf Slices unter `src/store/slices/` (Ressourcen, Simulation, Assistent, Einstellungen, eigene Einträge); `demo-store.ts` setzt sie nur noch zusammen (77 statt 781 Zeilen) | unveränderte Tests in `demo-store.test.ts` und `selectors.test.ts` |
| Migration vermischt mit Aktionen (SRP)                 | `persistence.ts` (Lesen, Prüfen, Standardwerte), `validation.ts` (Grenzen und Prüfungen eigener Einträge)                                                                    | `demo-store.test.ts` (Migration, ungültige Werte)                  |
| Kanalliste an zehn Stellen (A-3, OCP)                  | eine Liste `CHANNELS` in `src/domain/channels.ts`; `SERVICE_KEYS`, Zähler, leere Ressourcen, `connectedChannels`, Postfach und Fristen werden daraus abgeleitet              | `service-keys.test.ts`, `channels.test.ts`                         |
| Zyklus auf Typebene (A-4, ADP)                         | `DemoState` in `src/store/state.ts`; Fabrik, Slices und Selektoren hängen davon ab                                                                                           | Architekturtest „keine Importzyklen“ (auch Typ-Importe)            |
| Oberfläche importiert Werte aus `services/types` (A-5) | `CHANNELS` kommt aus der Fachlogik; die Oberfläche nimmt aus `services/types` nur noch Typen                                                                                 | Architekturtest „nur Typen aus den Services“                       |
| Zeit und Verzögerung fest importiert (DIP, DI)         | **nicht umgesetzt**, siehe unten                                                                                                                                             | [ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md)                |

**Abweichung: „jetzt“ und die Verzögerung werden nicht übergeben.** Der Entwurf sah `createDemoStore({ services, storage, now, delayMs })` vor. Beim Umbau zeigte sich: Die Selektoren rechnen ebenfalls mit `DEMO_NOW` (Countdown, Fristen, aktuelles Semester). Ein übergebenes `now` nur im Store hätte zwei Zeitquellen geschaffen, die auseinanderlaufen können, etwa wenn ein Test die Abmeldefrist im Store verschiebt, die Anzeige der Frist aber weiter mit `DEMO_NOW` rechnet. Das widerspricht ADR 0003 („jetzt“ nur aus `DEMO_NOW`). Die Tests der Frist ersetzen deshalb weiter die Daten (eigener POS-Stub), nicht die Zeit. Die Verzögerung des Assistenten ist als `ASSISTANT_DELAY_MS` exportiert; Tests nutzen Fake-Timer. Würde „jetzt“ später echt, müsste es an einer Stelle für Store **und** Selektoren übergeben werden; das ist eine eigene Entscheidung.

**Ein fünfter Kanal nach dem Umbau.** Statt zehn Stellen in acht Dateien (2.3) sind es noch fünf, und jede meldet der Compiler oder ein Test:

| Datei                                    | Stelle                                                     | Wer meldet sie                                                         |
| ---------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| `src/domain/channels.ts`                 | Eintrag in `CHANNELS` und Beschriftung in `CHANNEL_LABELS` | Compiler (`Record<Channel, string>`)                                   |
| `src/services/types.ts`                  | Daten-Typ, Service-Interface, `ServiceData`, `Services`    | Compiler                                                               |
| `src/services/mock/index.ts`             | neuer Mock                                                 | Compiler (`Services`); `service-keys.test.ts` vergleicht die Schlüssel |
| `src/store/slices/resources.ts`          | Ladefunktion in `loaders`                                  | Compiler (abgebildeter Typ über alle `ServiceKey`)                     |
| `src/components/common/ChannelBadge.tsx` | Symbol                                                     | Compiler (`Record<Channel, …>`)                                        |

---

## 3 Architektur III: Einen ADR schreiben

> Welche Entscheidung aus Teil 1 würde ein neues Teammitglied am ehesten infrage stellen? Schreiben Sie Titel und Kontext dazu.

### 3.1 Antwort

Am ehesten infrage gestellt wird: **„Warum hat der Assistent kein Sprachmodell?“** Ein Assistent, der Fragen in eigenen Worten beantwortet, ist heute mit einem Sprachmodell naheliegend, und der Abgleich mit einem Katalog wirkt dagegen altmodisch.

**Titel:** ADR 0002: Assistent als Antwortkatalog statt Sprachmodell

**Kontext:** Studierende stellen Fragen zur Prüfungsordnung, deren Antworten Folgen haben (Abmeldung, Wiederholung, Zulassung). Qualitätsziel QZ-1 verlangt, dass jede Aussage zu Regeln ihre Quelle mit Paragraph nennt; eine erfundene oder ungenaue Antwort wiegt schwerer als keine. Die Forschung in Teil 1 zeigte: Studierende wollen wissen, wo eine Antwort steht. Der Prototyp läuft ohne Server-Komponente und ohne Requests an fremde Server, und er soll keine laufenden Kosten verursachen. Ein Sprachmodell eines Anbieters bräuchte beides, ein selbst betriebenes eine Server-Komponente mit erheblichem Betriebsaufwand. Die Antworten eines Sprachmodells sind nicht deterministisch und schwer zu testen (Qualität II). Gleichzeitig sollen Fragen in eigenen Worten möglich sein, und für Sonderfälle muss es einen Weg zur zuständigen Stelle geben.

Der vollständige ADR mit Entscheidung und Konsequenzen: [ADR 0002](../adr/0002-assistent-als-antwortkatalog.md).

### 3.2 Zweiter Kandidat

**„Warum ist ‚jetzt‘ der 25.01.2027?“** Wer den Code zum ersten Mal liest, hält `DEMO_NOW` leicht für einen Rest aus der Entwicklung. Ausgearbeitet als [ADR 0003](../adr/0003-jetzt-nur-ueber-demo-now.md).

### 3.3 Karteo-Übung zum Vergleich: ADR 6 „Sprachmodell eines Anbieters oder selbst betrieben?“

- **Kontext:** Kartengenerierung braucht ein Sprachmodell. Änderbarkeit (Anbieter in höchstens zwei Personentagen tauschbar, ADR 3), Zuverlässigkeit (Lernen bleibt ohne Sprachmodell möglich), Performance (erste Karten nach höchstens 30 s), Sicherheit und Datenschutz (Skripte enthalten urheberrechtlich geschützte und teils personenbezogene Inhalte). Ergänzt: Kosten je Skript, Betriebsaufwand und Erfahrung im Team, Lizenz des Modells.
- **Entscheidung:** Wir nutzen zum Start das Sprachmodell eines Anbieters mit Auftragsverarbeitung in der EU über die Schnittstelle aus ADR 3 und prüfen nach drei Monaten anhand von Kosten und Qualität am Referenzsatz, ob ein selbst betriebenes Modell trägt.
- **Konsequenzen:** positiv: kein Betrieb von GPU-Servern, schneller Start, Qualität messbar; negativ: laufende Kosten je Skript, Abhängigkeit von Preisen und Verfügbarkeit, Skripte verlassen die Hochschule (Einwilligung nötig).

Der Unterschied zu StudiCompass: Bei Karteo _ist_ das Sprachmodell der Kern des Nutzens, bei StudiCompass wäre es nur eine bequemere Eingabe, und die Kosten an Verlässlichkeit überwiegen.

---

## 4 Befunde und Folgen

Die Spalte „Folge“ ist der Vorschlag aus der Übung, die Spalte „Umsetzung“ der Stand nach den Entscheidungen vom 12.12.2026.

| Nr. | Befund                                                                              | Folge (Vorschlag)                                                                                                         | Umsetzung (12.12.2026)                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-1 | Regelparameter (DR-3, DR-7, DR-8) stehen doppelt in Daten und Code, ohne Verbindung | Tests, die Parameter und Konstanten verbinden ([Testkonzept](../testkonzept.md)); gemeinsame Quelle als technische Schuld | behoben: Konstanten in `src/domain/rules.ts`, `src/data/rules.ts` bildet Parameter und Text daraus ([ADR 0007](../adr/0007-regelparameter-in-der-fachlogik.md)) |
| A-2 | `createDemoStore` hat sechs Verantwortungen (SRP)                                   | Entwurf „Slices“ (2.5); technische Schuld in arc42                                                                        | behoben: fünf Slices, `persistence.ts`, `validation.ts` (2.7); Abweichung bei der Zeit begründet                                                                |
| A-3 | Kanalliste an zehn Stellen (OCP)                                                    | eine Liste, daraus abgeleitet; technische Schuld                                                                          | behoben: `CHANNELS` in `src/domain/channels.ts`, `SERVICE_KEYS` daraus; fünf Stellen statt zehn, alle vom Compiler oder Test gemeldet                           |
| A-4 | Zyklus auf Typebene zwischen Store und Selektoren                                   | `DemoState` in eigene Datei; technische Schuld                                                                            | behoben: `src/store/state.ts`; der Architekturtest prüft jetzt den ganzen Code auf Importzyklen                                                                 |
| A-5 | Oberfläche importiert `CHANNELS` aus `services/types`                               | in die Fachlogik verschieben; Architekturtest erlaubt bis dahin nur `services/types`                                      | behoben: Die Oberfläche importiert aus `services/types` nur Typen; der Architekturtest prüft das                                                                |
| A-6 | Datenherkunft gut verborgen (Änderung A)                                            | als ADR 0001 festgehalten; Architekturtest sichert die Richtung                                                           | keine Änderung nötig                                                                                                                                            |
