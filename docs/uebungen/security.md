# Übungen zu den Security-Blöcken (Security I und II)

Software Engineering 2, Teil 2. Ergebnisse der Aufträge für das eigene Projekt, bezogen auf StudiCompass. Ausführlich ausgearbeitet sind die Ergebnisse in der [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md) und im [Sicherheitskonzept](../sicherheit/sicherheitskonzept.md).

Bearbeitung: Einzelarbeit. Stand der Messungen: 18.12.2026.

**Inhalt**

1. [Security I: Bedrohungen am Entwurf finden](#1-security-i-bedrohungen-am-entwurf-finden)
2. [Security II: Schwachstellen im Code und in Abhängigkeiten](#2-security-ii-schwachstellen-im-code-und-in-abhängigkeiten)
3. [Befunde und Folgen](#3-befunde-und-folgen)

---

## 1 Security I: Bedrohungen am Entwurf finden

**Worum es geht.** Der Ausschnitt von StudiCompass für die Bedrohungsanalyse und seine Vertrauensgrenzen.

### 1.1 Vorgehen

Datenflussdiagramm mit Vertrauensgrenzen zeichnen, STRIDE auf jedes Element anwenden, die Funde bewerten und behandeln. Ausgeführt ist das in der [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md); hier stehen die Wahl des Ausschnitts und das Ergebnis.

### 1.2 StudiCompass: Der Ausschnitt und seine Vertrauensgrenzen

**Die Auswahl.** Ein guter Ausschnitt überquert Vertrauensgrenzen, hat etwas zu verlieren und ist klein genug für ein Diagramm. Vier standen zur Wahl:

| Ausschnitt                         | Vertrauensgrenzen                              | Was zu verlieren ist                                   | Urteil                                                                                                                                                                          |
| ---------------------------------- | ---------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Anbindung an Moodle** (geplant)  | Person, Moodle, Auslieferung, Browser-Speicher | ein Zugriffsschlüssel, personenbezogene Daten, Fristen | **gewählt:** einziger Kanal mit dokumentierter Schnittstelle; es gibt einen früheren Versuch, an dem sich das Modell messen lässt                                               |
| heutiger Prototyp, eigene Einträge | Person, Auslieferung, Browser-Speicher         | Notizen, Vertrauen in die Regeln                       | zu wenig: fast alle Antworten lauten „gibt es nicht“. Als Anhang der Bedrohungsanalyse bearbeitet                                                                               |
| Abmeldung einer Prüfung über POS   | wie Moodle, dazu ein Schreibrecht              | ein Prüfungsversuch                                    | am folgenreichsten, aber POS hat keine öffentliche Schnittstelle. Ein Modell bestünde nur aus Annahmen                                                                          |
| Assistent mit Sprachmodell         | Person, Anbieter, Texte aus den Kanälen        | Richtigkeit der Regeln, Studiendaten                   | nicht geplant ([ADR 0002](../adr/0002-assistent-als-antwortkatalog.md)); behandelt im [Sicherheitskonzept 8](../sicherheit/sicherheitskonzept.md#8-assistent-und-sprachmodelle) |

**Wo liegen seine Vertrauensgrenzen?** Vertraut wird nur der geöffneten Seite selbst. Ihre Grenze wird an vier Stellen überquert:

![Datenflussdiagramm der Moodle-Anbindung](../diagramme/sicherheit/dfd-moodle.svg)

Quelle: [`dfd-moodle.puml`](../diagramme/sicherheit/dfd-moodle.puml)

| Grenze | Zwischen               | Warum dort das Vertrauen wechselt                                                       |
| ------ | ---------------------- | --------------------------------------------------------------------------------------- |
| **G1** | Person und Gerät ↔ App | Eingaben können untergeschoben sein; am Gerät sitzt nicht sicher die angemeldete Person |
| **G2** | App ↔ Moodle           | fremder Dienst über das Internet; was andere dort schreiben, ist Eingabe                |
| **G3** | Auslieferung → App     | Der Code stammt aus 151 fremden Laufzeit-Paketen, einem Build und einem Hoster          |
| **G4** | App ↔ `localStorage`   | überlebt die Sitzung und ist für jede Person am Gerät lesbar und änderbar               |

**Auf welcher Seite der Grenze der eigene Code steht,** bestimmt die Schwerpunkte:

- Er läuft im Browser der Person, nicht auf einem eigenen Server. Er schützt sie vor Dritten, nicht das System vor ihr.
- Rechte prüft allein Moodle.
- Das wertvollste Geheimnis ist der Zugriffsschlüssel, der in die App hineinkommt.
- Am schwersten wiegt, dass dieser Schlüssel an eine falsche Moodle-Adresse geht (B-01).

**Ergebnis.** Die [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md) nennt 17 Bedrohungen in allen sechs Kategorien, bewertet und behandelt jede und leitet zehn prüfbare Anforderungen ab. Wichtigste Entscheidung: Die Adresse des Moodle wird nicht eingegeben, sondern fest vorgegeben. Damit verschwindet die Eingabe, über die der Schlüssel gestohlen würde. Der frühere Adapter im Archiv war genau so angreifbar, obwohl seine Tests grün waren.

### 1.3 Weitere Überlegungen

#### Wer hätte etwas von einem Angriff?

| Wer                             | StudiCompass heute                                                   |
| ------------------------------- | -------------------------------------------------------------------- |
| Studierende                     | nichts: Jeder sieht dieselben Beispieldaten                          |
| jemand aus dem Umfeld           | Notizen im Browser eines offenen Geräts                              |
| Konkurrenz                      | nichts: Der Code ist offen unter MIT-Lizenz                          |
| Kriminelle                      | Reichweite: verändertes JavaScript auf einer Seite, der Leute trauen |
| jemand, der Inhalte lenken will | falsche Regeln im Code unterbringen                                  |

Der Nutzen bestimmt den Aufwand, den jemand treibt. Für StudiCompass folgt daraus: Heute lohnt sich nur der Weg über die Auslieferung. Mit echten Daten lohnt sich der Schlüssel.

#### Täuschung mit öffentlichen Angaben

Einzeln harmlose Angaben ergeben zusammen eine Geschichte, die nach innen klingt. So ist der Missbrauchsfall in der [Bedrohungsanalyse 3.3](../sicherheit/bedrohungsanalyse.md#33-ausführlich-der-schlüssel-geht-an-eine-falsche-moodle-adresse) aufgebaut: Kurs, Dozent und App sind öffentlich bekannt, die Nachricht im Chat wirkt vertraut. Deshalb setzt die Maßnahme nicht auf Aufmerksamkeit, sondern nimmt das Eingabefeld weg. Für das Projekt selbst hilft eine Regel, die für alle gilt: Auf `main` kommt Code nur über einen Pull Request mit Freigabe, egal wer darum bittet. Noch ist das eine Vereinbarung und kein Hindernis (Befund S-7).

#### Einzelne Befunde und ihre Kette

STRIDE je Element findet einzelne Schwächen. Dass mehrere mittlere Befunde zusammen ein Konto kosten können, zeigt erst ein Missbrauchsfall, der von Anfang bis Ende durchgespielt ist. Deshalb enthält unsere Bedrohungsanalyse beides. Für StudiCompass folgt daraus außerdem: nur benötigte Daten abrufen (B-12) und Versuche begrenzen (B-13). Certificate Pinning kann eine Website nicht leisten, das ist ein Mittel nativer Apps; an seine Stelle treten HTTPS, HSTS und eine feste Adresse.

---

## 2 Security II: Schwachstellen im Code und in Abhängigkeiten

**Worum es geht.** Schlüssel, Passwörter und Abhängigkeiten von StudiCompass, und welche Prüfung welche Schwachstelle findet.

### 2.1 Was Werkzeuge finden und was nicht

Werkzeuge erkennen Schwachstellen, die im Text eine Gestalt haben, etwa zusammengesetzte Datenbankbefehle oder eingecheckte Schlüssel. Eine fehlende Rechteprüfung hat keine: Es fehlt eine Zeile, und nur die Anforderung sagt, dass sie da sein müsste.

**Bei StudiCompass zeigte sich das.** CodeQL fand einen falschen Vergleich von Adressen in einem neuen Test. Die frei eingebbare Moodle-Adresse im archivierten Adapter, die viel schwerer wiegt, fand es nicht und konnte es nicht: Der Code tut dort genau, was er soll.

### 2.2 StudiCompass: Wo liegen Schlüssel und Passwörter?

**Nirgends, es gibt keine.** StudiCompass hat keinen Server, keine Anmeldung und kein Sprachmodell; die Kanäle liefern Beispieldaten. Nachgeprüft statt angenommen:

| Frage                                      | Befehl                                | Ergebnis                                   |
| ------------------------------------------ | ------------------------------------- | ------------------------------------------ |
| Steckt etwas im Code oder in der Historie? | `gitleaks git --log-opts="--all" .`   | 56 Commits, alle Branches und Tags: nichts |
| War je eine Umgebungsdatei eingecheckt?    | `git log --all -- ".env*"`            | keine                                      |
| Gibt es Geheimnisse in GitHub Actions?     | `gh secret list`, `gh variable list`  | keine                                      |
| Nutzt der Code Umgebungsvariablen?         | Suche nach `import.meta.env` in `src` | nur `DEV`, kein Geheimnis                  |

Was es gibt, sind Konten: GitHub, Vercel und npm. Das **GitHub-Konto** ist der Generalschlüssel, denn Vercel liefert jeden Stand von `main` aus. Das führt zum offenen Befund S-7.

**Was sich mit Moodle ändern würde:** Dann käme ein Geheimnis dazu, das nicht dem Projekt gehört, sondern jeder Person selbst. Es gehört deshalb nicht in einen Geheimnisspeicher, sondern nur in den Arbeitsspeicher des Browsers ([ADR 0010](../adr/0010-moodle-schluessel.md)). Regeln für eigene Geheimnisse, falls je ein Server dazukommt: [Sicherheitskonzept 5](../sicherheit/sicherheitskonzept.md#5-geheimnisse).

### 2.3 StudiCompass: Wie viele Abhängigkeiten, direkt und indirekt?

**44 direkte und 719 indirekte.** Gezählt aus `package.json` und `package-lock.json`:

|                           | Laufzeit | nur Entwicklung |  gesamt |
| ------------------------- | -------: | --------------: | ------: |
| direkt, selbst ausgewählt |       16 |              28 |  **44** |
| indirekt, mitgebracht     |      135 |             584 | **719** |
| gesamt                    |  **151** |         **612** | **763** |

```
node -e "
  const p = require('./package.json'), l = require('./package-lock.json').packages;
  const alle = Object.keys(l).filter(Boolean);
  const laufzeit = alle.filter((n) => !l[n].dev && !l[n].devOptional).length;
  const direkt = Object.keys({ ...p.dependencies, ...p.devDependencies }).length;
  console.log({ direkt, indirekt: alle.length - direkt, laufzeit, gesamt: alle.length });
"
```

Vier Beobachtungen:

- **Ein Paket, das man auswählt, bringt gut 16 mit.** Allein die Kommandozeile `shadcn`, mit der Komponenten erzeugt werden, zieht 233 nach.
- **Vor dieser Übung galten 453 Pakete als Laufzeit, jetzt 151.** Build-Werkzeuge standen an der falschen Stelle (Befund S-6). Im Browser hat sich nichts geändert, aber die Frage „Betrifft eine Lücke die Besuchenden?“ hat jetzt eine brauchbare Antwort.
- **Beim Zählen fielen zwei bekannte Lücken auf,** eine davon kritisch und zwei Tage alt (S-1).
- **Die Zahl hängt von der Zählweise ab.** 763 Einträge sind 637 verschiedene Pakete, manche in mehreren Versionen. Wer Zahlen vergleicht, muss die Zählweise nennen.

Die Pflege dieser Lieferkette beschreibt das [Sicherheitskonzept 6](../sicherheit/sicherheitskonzept.md#6-lieferkette).

### 2.4 Weitere Überlegungen

#### Verantwortung für fremde Bibliotheken

Verantwortlich ist, wer die Anwendung ausliefert. Die Lizenzen sagen es ausdrücklich: Unter MIT, ISC oder Apache 2.0 wird Software ohne Gewähr überlassen, und 132 unserer 151 Laufzeit-Pakete stehen unter MIT. Wer ein Paket veröffentlicht, schuldet uns nichts; wir schulden den Nutzenden eine Anwendung, die sie nicht schädigt. Für kommerzielle Produkte schreibt das der Cyber Resilience Act fest.

Verantwortlich heißt nicht, allen Code zu lesen. Es heißt: wissen, was drin ist (Stückliste), erfahren, wenn etwas bekannt wird (Alerts), zügig aktualisieren können (grüne Tests) und wenig einbauen.

#### Warum grüne Tests eine Lücke übersehen

Tests entstehen aus Anforderungen, und die sagen meist nur, was gehen soll. Das Verbotene kommt darin nicht vor. Auch die Überdeckung hilft nicht: Sie misst ausgeführte Zeilen, und eine fehlende Prüfung ist keine Zeile. Gefunden wird sie mit einem **negativen** Kriterium, und das entsteht aus der Bedrohungsanalyse.

**Bei StudiCompass** ist der Befund S-9 ein Beispiel. Alle Tests für eigene Termine waren grün, weil alle mit echten Daten arbeiteten. Erst der Test „Tag, den es nicht gibt“ zeigte, dass ein veränderter Speicher den 29.02.2027 einschleusen konnte und Chrome daraus still den 1. März machte.

#### Eine neue Lücke schnell einordnen

`npm ls`, die Stückliste aus der CI und `npm audit` beantworten in Sekunden, ob ein Paket betroffen ist und ob es den Browser erreicht. Geübt wurde es unfreiwillig: Die Vite-Lücke vom 16.12.2026 fiel in die Arbeit an diesem Dokument ([Sicherheitskonzept 6.2](../sicherheit/sicherheitskonzept.md#62-die-log4shell-frage)).

#### Prompt Injection

StudiCompass hat kein Sprachmodell. Welche Risiken der OWASP-Liste 2026 mit einem dazukämen und unter welchen Bedingungen es vertretbar wäre, steht im [Sicherheitskonzept 8](../sicherheit/sicherheitskonzept.md#8-assistent-und-sprachmodelle).

---

## 3 Befunde und Folgen

Gefunden beim Bearbeiten der Übungen am 18.12.2026. Behoben ist, was sich im Code lösen lässt.

| Nr. | Befund                                                                                                                        | Gefunden durch                  | Folge, wenn es so bliebe                                                                     | Umsetzung                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1 | Vite 8.3.5 mit kritischer Lücke (CVE-2026-140097), `semver` 6.3.1 mit mittlerer                                               | `npm audit`, Dependabot         | nur auf Entwicklungsrechnern ausnutzbar, sperrt aber jeden Pull Request                      | behoben: aktualisiert, `npm audit` ohne Meldung                                                                                                                                             |
| S-2 | Die Produktion sendet keine Content-Security-Policy, keinen Schutz vor Einbetten, kein `nosniff`                              | `curl -I`, OWASP A02            | Ein Fehler, der Skript zulässt, hätte keine zweite Schicht                                   | behoben: `vercel.json`, [ADR 0009](../adr/0009-sicherheits-header-und-csp.md); Systemtests                                                                                                  |
| S-3 | Abhängigkeiten werden nur bei Änderungen geprüft                                                                              | Lebenszyklus, Folie 10          | Eine neue Lücke bleibt unbemerkt, solange niemand am Projekt arbeitet                        | behoben: `security.yml` läuft zusätzlich jede Woche                                                                                                                                         |
| S-4 | Kein Weg, eine Schwachstelle vertraulich zu melden                                                                            | Folie 23 (`security.txt`)       | Wer etwas findet, meldet es öffentlich oder gar nicht                                        | behoben: [SECURITY.md](../../SECURITY.md), `security.txt`, private Meldung auf GitHub eingeschaltet                                                                                         |
| S-5 | Keine statische Sicherheitsanalyse, kein Secret Scanning in der CI, Actions nur per Tag                                       | Folie 24                        | Schlüssel und typische Fehler fallen nur im Review auf; ein Tag kann auf anderen Code zeigen | behoben: CodeQL, gitleaks, Signaturen, SBOM; Actions per Commit                                                                                                                             |
| S-6 | Build-Werkzeuge stehen unter den Laufzeit-Abhängigkeiten                                                                      | Zählung in 2.3                  | 453 statt 151 Pakete gelten als ausgeliefert; Meldungen lassen sich nicht einordnen          | behoben: nach `devDependencies` verschoben                                                                                                                                                  |
| S-7 | `main` ist auf GitHub nicht geschützt; Dependabot meldet nur, schlägt aber keine Aktualisierung vor                           | Frage nach den Schlüsseln (2.2) | Ein Versehen oder ein übernommenes Konto liefert ohne Prüfung aus                            | **offen:** Einstellung des Repositorys, Empfehlung im [Sicherheitskonzept 11](../sicherheit/sicherheitskonzept.md#11-datenschutz-und-grenzen)                                               |
| S-8 | Negative Tests lückenhaft: nur eine Schreibweise von `javascript:`, nichts zu HTML in Einträgen, Längen und veränderten Daten | Folie 13, Abgleich der Eingaben | Eine Lockerung der Prüfung bliebe unbemerkt                                                  | behoben: `security.e2e.ts`, `url.test.ts`, `ics.test.ts`, `own-entries.boundaries.test.ts`, Architekturtest ([Testkonzept 5.4](../testkonzept.md#54-negative-testfälle-für-die-sicherheit)) |
| S-9 | Ein Datum, das es nicht gibt (29.02.2027), wird aus dem gespeicherten Stand übernommen und still verschoben                   | neuer Test zu S-8               | Eine plausible, falsche Frist                                                                | behoben: `validDueAt` prüft mit `date-fns`, ob das Datum existiert                                                                                                                          |

Aus der Bedrohungsanalyse kommt ein Befund ohne Nummer dazu, weil er keinen Code auf `main` betrifft: die frei eingebbare Moodle-Adresse im archivierten Adapter. Er ist als Anforderung SA-1 festgehalten und Voraussetzung, bevor die Anbindung gebaut werden darf.

**Was bleibt als Arbeitsweise?** Ein neues Kriterium in der [Definition of Done](../definition-of-done.md) (D14): Kommt eine Eingabe oder eine Vertrauensgrenze dazu, wird die Bedrohungsanalyse angepasst, und die negativen Kriterien sind getestet.
