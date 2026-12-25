# Bedrohungsanalyse: StudiCompass liest Moodle

Bedrohungsmodell für einen Ausschnitt von StudiCompass: die **lesende Anbindung an das Moodle der Hochschule**. Gegliedert ist es nach den vier Fragen aus Security I (Folie 19). Den Auftrag dazu und die Wahl des Ausschnitts beschreibt die [Security-Übung](../uebungen/security.md#12-studicompass-der-ausschnitt-und-seine-vertrauensgrenzen), das Vorgehen über alle Bereiche das [Sicherheitskonzept](sicherheitskonzept.md).

**Nachtrag, 25.12.2026: Die Anbindung wird nicht gebaut** ([ADR 0010](../adr/0010-moodle-schluessel.md#ablehnung-25122026)). Die Analyse bleibt als Modell eines Entwurfs stehen; „geplant“ meint darin den Stand vom 18.12.2026. Beim Abschluss fiel ein Fehler in Annahme A2 auf: Studierende können sich den Schlüssel im Auslieferungszustand von Moodle nicht im Nutzerprofil erzeugen. Berichtigt sind A2 und die Stellen, die darauf aufbauen (1.1, 1.4, B-02, 3.2, 4.1).

**Stand: 18.12.2026, geplanter Zustand.** Auf `main` gibt es diese Anbindung nicht. StudiCompass ist ein Prototyp mit Beispieldaten, der Kanal Moodle ist ein Mock. Das Modell entsteht also vor dem Code, wo eine Schwachstelle am wenigsten kostet. Zum Abgleich dient ein früherer Versuch im Archiv ([`archive/v1.1.0`](https://github.com/lucasstrubel/studicompass/tree/archive/v1.1.0)), gebaut gegen eine eigene Moodle-Sandbox. Bei jeder Maßnahme steht, wo sie gilt:

| Angabe      | Bedeutung                                                                        |
| ----------- | -------------------------------------------------------------------------------- |
| **heute**   | im Code auf `main` vorhanden und getestet, wirkt auch für die Anbindung          |
| **Archiv**  | im Adapter von `archive/v1.1.0` gebaut, müsste übernommen werden                 |
| **geplant** | gibt es noch nicht; Voraussetzung dafür, dass die Anbindung gebaut werden dürfte |

**Inhalt**

1. [Woran arbeiten wir?](#1-woran-arbeiten-wir)
2. [Was kann schiefgehen?](#2-was-kann-schiefgehen)
3. [Was tun wir dagegen?](#3-was-tun-wir-dagegen)
4. [Haben wir gute Arbeit geleistet?](#4-haben-wir-gute-arbeit-geleistet)
5. [Anhang: Modell des heutigen Prototyps](#5-anhang-modell-des-heutigen-prototyps)

**Das Ergebnis vorab**

- 17 Bedrohungen in allen sechs STRIDE-Kategorien, davon 9 mit hohem Risiko ohne Maßnahmen.
- Das wichtigste Risiko ist kein Programmierfehler, sondern eine Entwurfsentscheidung: **Eine frei eingebbare Moodle-Adresse** lässt sich für den Diebstahl des Zugriffsschlüssels nutzen. Der Adapter im Archiv war genau so gebaut. Die Antwort ist, die Adresse fest vorzugeben; damit entfällt die Eingabe, und die Content-Security-Policy kann eng bleiben.
- Zwei Risiken lassen sich in StudiCompass nicht vollständig beheben, weil sie bei Moodle liegen: Der Schlüssel darf mehr als lesen, und Moodle kann Abrufe der App nicht von denen der Moodle-App unterscheiden. Beides steht in [ADR 0010](../adr/0010-moodle-schluessel.md) als Bedingung, die nur die Hochschule erfüllen könnte.

---

## 1 Woran arbeiten wir?

### 1.1 Der Ausschnitt

> Als Studierender will ich StudiCompass mit meinem Moodle verbinden, damit Übungsfristen, Ankündigungen und mein Fortschritt neben den Daten der anderen Kanäle stehen.

Die Person holt in Moodle ihren Zugriffsschlüssel (Nutzerprofil, „Sicherheitsschlüssel“; das setzt voraus, dass die Hochschule diese Seite für Studierende freischaltet, siehe A2) und trägt ihn in StudiCompass ein. Die App ruft damit die Web Services von Moodle direkt aus dem Browser auf und zeigt, was der Kanal Moodle heute als Beispieldaten liefert: Fristen, Postfach-Einträge und Übungsfortschritt (`MoodleData` in [`src/services/types.ts`](../../src/services/types.ts)). Sie liest nur. Abgaben, Nachrichten und Änderungen in Moodle gehören nicht dazu.

Gewählt ist dieser Ausschnitt, weil er als einziger der vier Kanäle eine dokumentierte Schnittstelle hat, mit der ein Zugriffsrecht, personenbezogene Daten und ein fremder Dienst zusammenkommen.

### 1.2 Datenflussdiagramm

![Datenflussdiagramm der Moodle-Anbindung](../diagramme/sicherheit/dfd-moodle.svg)

Quelle: [`dfd-moodle.puml`](../diagramme/sicherheit/dfd-moodle.puml)

| Element                    | Art             | Aufgabe                                                                                             |
| -------------------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| **E1** Studierende Person  | externe Entität | bedient die App auf ihrem Gerät; trägt den Schlüssel ein                                            |
| **E2** Moodle              | externe Entität | Web Services der Hochschule; kennt Kurse, Fristen, Ankündigungen und Noten                          |
| **E3** Auslieferung        | externe Entität | alles, was den Code in den Browser bringt: npm-Pakete, GitHub, Vercel                               |
| **P1** Zugang annehmen     | Prozess         | nimmt den Schlüssel entgegen, prüft ihn mit einem Abruf, zeigt den Namen aus Moodle zur Bestätigung |
| **P2** Daten abrufen       | Prozess         | ruft die lesenden Funktionen auf                                                                    |
| **P3** Antwort prüfen      | Prozess         | prüft jede Antwort gegen ein Schema, macht aus HTML reinen Text, rechnet Zeiten um                  |
| **P4** anzeigen            | Prozess         | die Oberfläche: Übersicht, Fristen, Postfach, Module                                                |
| **D1** Arbeitsspeicher     | Datenspeicher   | Schlüssel und Kursdaten, solange die Seite offen ist                                                |
| **D2** `localStorage`      | Datenspeicher   | eigene Einträge und Einstellungen, wie heute; keine Daten aus Moodle                                |
| **F1 bis F10** Datenflüsse | Datenfluss      | siehe Diagramm. F2, F3, F6 und F7 bleiben innerhalb der Seite                                       |

### 1.3 Vertrauensgrenzen

Vertraut wird nur der geöffneten Seite selbst. Ihre Grenze wird an vier Stellen überquert:

| Grenze | Zwischen                                | Flüsse | Warum dort das Vertrauen wechselt                                                                                                        |
| ------ | --------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **G1** | Person und Gerät ↔ App                  | F1, F8 | Was eingegeben wird, kann falsch oder untergeschoben sein. Wer vor dem Gerät sitzt, ist nicht sicher die angemeldete Person.             |
| **G2** | App ↔ Moodle                            | F4, F5 | Das Internet liegt dazwischen. Moodle ist ein fremder Dienst; was Lehrende und andere dort schreiben, ist Eingabe für die App.           |
| **G3** | Auslieferung → App                      | F10    | Der Code stammt von 151 fremden Laufzeit-Paketen, einem Build und einem Hoster. Er läuft mit allen Rechten der Seite.                    |
| **G4** | App ↔ dauerhafter Speicher des Browsers | F9     | `localStorage` überlebt die Sitzung. Jede Person mit Zugriff auf das Gerät und jedes Skript derselben Herkunft kann es lesen und ändern. |

**Was hier fehlt: ein eigener Server.** Verbindliche Prüfungen gehören normalerweise auf einen Server (Security I, Folie 17). StudiCompass hat keinen ([ADR 0004](../adr/0004-kein-eigenes-backend.md)), und das ändert die Rollen: Über Zugriffsrechte entscheidet allein Moodle. Die App gehört der Person, die sie bedient; gegen diese Person muss sie nichts schützen. Sie muss die Person vor Dritten schützen. Es gibt auch keinen gemeinsamen Datenbestand, über den jemand an fremde Daten käme. Die Kehrseite: Der Schlüssel muss in den Browser.

### 1.4 Werte und Schutzziele

| Nr. | Wert                                | Vertraulichkeit                             | Integrität                                              | Verfügbarkeit                         | Authentizität, Verbindlichkeit                                    |
| --- | ----------------------------------- | ------------------------------------------- | ------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------- |
| W1  | **Zugriffsschlüssel**               | **hoch:** öffnet Moodle im Namen der Person | gering: ein falscher Schlüssel wird abgewiesen          | gering: Moodle stellt einen neuen aus | **hoch:** Wer ihn hat, handelt in Moodle als die Person           |
| W2  | Fristen, Ankündigungen, Fortschritt | mittel: verraten Studium und Leistungsstand | **hoch:** eine falsche Frist kostet eine Abgabe         | mittel: Moodle selbst bleibt als Weg  | mittel: Es muss erkennbar sein, dass eine Frist aus Moodle stammt |
| W3  | eigene Einträge                     | mittel: persönliche Notizen                 | mittel                                                  | mittel: gibt es nur in diesem Browser | gering                                                            |
| W4  | Code der App                        | keine: öffentlich                           | **hoch:** veränderter Code kann alles, was die App kann | mittel                                | **hoch:** Die Person muss der Website vertrauen können            |

### 1.5 Annahmen

| Nr. | Annahme                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Folge, wenn sie nicht stimmt                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Das Moodle der Hochschule bietet seine Web Services Studierenden an. **Nicht geklärt.** Nur die Hochschule kann das sagen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Die Anbindung entfällt; der Kanal bleibt bei Beispieldaten.                                                                                                   |
| A2  | Moodle verhält sich wie Version 4.5 im Auslieferungszustand. Geprüft im [Quellcode von Moodle](https://github.com/moodle/moodle/tree/MOODLE_405_STABLE): Moodle stellt jeder angemeldeten Person einen Schlüssel für den Dienst der Moodle-App aus, aber nur gegen Benutzername und Passwort (`login/token.php`) oder über die Anmeldung der App. Im Nutzerprofil anzeigen und zurücksetzen lässt er sich nur mit dem Recht `moodle/webservice:createtoken`, das voreingestellt nur Manager haben (berichtigt am 25.12.2026; die Sandbox im Archiv gab es allen). Er gilt 12 Wochen; je Person und Dienst verwendet Moodle einen gültigen Schlüssel weiter; die REST-Schnittstelle antwortet mit `Access-Control-Allow-Origin: *`, ist also aus dem Browser erreichbar. | Laufzeit und Rechte sind anders zu bewerten; ohne Freischaltung im Profil gibt es den Weg aus 1.1 nicht; ohne die CORS-Antwort bräuchte die App einen Server. |
| A3  | Moodle ist nur über HTTPS mit gültigem Zertifikat erreichbar. Betrieb und Absicherung von Moodle sind Sache der Hochschule.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | B-11 wird zum hohen Risiko; ohne HTTPS wird nicht verbunden (SA-3).                                                                                           |
| A4  | Betriebssystem und Browser sind nicht kompromittiert. Gegen Schadsoftware auf dem Gerät und bösartige Browser-Erweiterungen kann eine Website nichts ausrichten.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Außerhalb des Modells; begrenzt durch die Laufzeit des Schlüssels.                                                                                            |
| A5  | StudiCompass bekommt keinen eigenen Server.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Das Modell ist neu aufzustellen: Der Schlüssel läge dann auf einem Server mit vielen Schlüsseln.                                                              |

### 1.6 Wer angreifen könnte

Mögliche Angreifer und ihr Nutzen für diesen Ausschnitt (Security I, Folie 4):

| Wer                                                                          | Was er davon hätte                                                                                     | Mittel                                                         |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Gelegenheitsangreifer, der Zugänge sammelt                                   | Moodle-Zugänge vieler Studierender auf einmal, etwa für weitere Täuschung im Namen echter Kommilitonen | Phishing, nachgebaute Seiten, fertige Werkzeuge                |
| Person aus dem Umfeld (Wohngemeinschaft, Poolraum, Kurs)                     | Neugier: Noten, Notizen, Rückstände; oder ein Streich                                                  | offenes Gerät, Blick über die Schulter                         |
| Person, die in Moodle schreiben darf (Lehrende, Forum, ein gekapertes Konto) | Reichweite: Text, der in der App aller Kursteilnehmenden erscheint                                     | HTML oder Links in Ankündigungen und Kursnamen                 |
| Angreifer auf die Lieferkette                                                | Code in jeder App, die ein Paket nutzt; StudiCompass wäre Beifang, kein Ziel                           | übernommenes Paketkonto, Tippfehler-Paket, manipulierte Action |
| staatliche Stellen                                                           | nichts, was den Aufwand lohnt                                                                          | nicht betrachtet                                               |

---

## 2 Was kann schiefgehen?

### 2.1 STRIDE je Element

Durchgegangen sind die Kategorien, die Security I (Folie 23) je Elementart vorsieht; wo ein Strich steht, sieht die Folie keine vor. Jede Zelle nennt eine Bedrohung aus 2.2 oder eine Begründung (a bis i), warum dort keine steht.

| Element                   | S          | T          | R    | I          | D    | E    |
| ------------------------- | ---------- | ---------- | ---- | ---------- | ---- | ---- |
| **E1** Studierende Person | B-03       | –          | B-07 | –          | –    | –    |
| **E2** Moodle             | B-01       | –          | B-08 | –          | –    | –    |
| **E3** Auslieferung       | B-02       | –          | (a)  | –          | –    | –    |
| **P1** Zugang annehmen    | B-01, B-03 | B-06       | (b)  | B-09       | (c)  | B-16 |
| **P2** Daten abrufen      | B-01       | B-06       | B-07 | B-09, B-12 | B-13 | B-16 |
| **P3** Antwort prüfen     | (d)        | B-04       | B-08 | B-12       | B-14 | B-15 |
| **P4** anzeigen           | B-17       | B-04, B-06 | B-08 | B-03       | B-14 | B-15 |
| **D1** Arbeitsspeicher    | –          | B-06, B-15 | (e)  | B-10, B-15 | (f)  | –    |
| **D2** `localStorage`     | –          | B-05       | (e)  | B-10       | B-05 | –    |
| **F1** Schlüssel eingeben | –          | (g)        | –    | B-03, B-09 | (g)  | –    |
| **F4** Anfrage            | –          | B-11       | –    | B-01, B-11 | B-13 | –    |
| **F5** Antwort            | –          | B-11       | –    | B-11, B-12 | B-14 | –    |
| **F8** Anzeige            | –          | (g)        | –    | B-03       | (g)  | –    |
| **F9** eigene Einträge    | –          | B-05       | –    | B-10       | B-05 | –    |
| **F10** Code der App      | –          | B-06       | –    | (h)        | (i)  | –    |

Die Flüsse F2, F3, F6 und F7 überqueren keine Vertrauensgrenze. Wer sie verändern oder mitlesen könnte, führt bereits Code in der Seite aus; das sind B-06 und B-15.

- **(a)** Welche Fassung wann ausgeliefert wurde und wer sie freigegeben hat, belegen Git-Historie, Pull Requests und die Deployments von Vercel.
- **(b)** Verbinden wirkt nur für die eigene Person. Moodle protokolliert den ersten Abruf ohnehin (B-07).
- **(c)** Ein kurzer Text, den die Person selbst eingibt. Überlasten könnte sie nur ihre eigene Seite.
- **(d)** P3 wird nur von P2 in derselben Seite aufgerufen. Dass die Antwort vom falschen Moodle stammt, ist B-01.
- **(e)** Die Speicher enthalten keine Protokolle; nur dann wäre R zu prüfen (Security I, Folie 23).
- **(f)** Nach dem Neuladen ist D1 leer. Das ist gewollt (SA-2) und kostet nur eine erneute Eingabe.
- **(g)** Zwischen Person und Bildschirm. Wer hier verändert oder unterbricht, kontrolliert das Gerät (Annahme A4).
- **(h)** Der Code ist öffentlich und enthält kein Geheimnis ([Sicherheitskonzept, Abschnitt 5](sicherheitskonzept.md#5-geheimnisse)).
- **(i)** Fällt die Auslieferung aus, fehlt die App, nicht Moodle. Akzeptiert: StudiCompass ist nie der einzige Weg zu einer Frist.

### 2.2 Bedrohungen

| Nr.  | Kat. | Bedrohung                                                                                                                                                                                                                                                                                                       | betroffen | verletzt                       |
| ---- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------ |
| B-01 | S, I | **Der Schlüssel geht an eine falsche Moodle-Adresse.** Jemand bringt die Person dazu, die Adresse eines nachgebauten Moodle einzutragen. Die App schickt den Schlüssel dorthin. Ausführlich in [3.3](#33-ausführlich-der-schlüssel-geht-an-eine-falsche-moodle-adresse).                                        | W1, W2    | Authentizität, Vertraulichkeit |
| B-02 | S    | **Nachgebaute Website.** Eine Seite sieht aus wie StudiCompass und fragt den Schlüssel ab.                                                                                                                                                                                                                      | W1        | Authentizität, Vertraulichkeit |
| B-03 | S, I | **Fremde Person am offenen Gerät.** Im Poolraum oder in der Wohngemeinschaft steht die Seite offen; die fremde Person liest mit oder bedient die App, als wäre sie die angemeldete.                                                                                                                             | W2, W3    | Authentizität, Vertraulichkeit |
| B-04 | T    | **Aus einer unerwarteten Antwort wird eine falsche Frist.** Ein Moodle-Update ändert ein Feld, eine Frist fehlt oder kommt als 0, eine Zeitzone wird falsch umgerechnet. Die App zeigt eine plausible, falsche Zeit.                                                                                            | W2        | Integrität                     |
| B-05 | T, D | **Veränderter oder gelöschter Browser-Speicher.** Jemand mit Zugriff auf das Gerät ändert Einträge, setzt einen schädlichen Link ein, oder der Browser leert den Speicher.                                                                                                                                      | W3        | Integrität, Verfügbarkeit      |
| B-06 | T, E | **Veränderter Code über die Lieferkette.** Ein übernommenes Paket, eine verschobene Action, ein Fehler im Build oder ein übernommenes Hosting-Konto bringt fremden Code in die ausgelieferte Seite; wer das Hosting kontrolliert, kann auch die Policy lockern. Er liest den Schlüssel aus dem Arbeitsspeicher. | W1–W4     | Integrität, Vertraulichkeit    |
| B-07 | R    | **Abrufe sind nicht zuzuordnen.** Moodle protokolliert jeden Aufruf mit Funktion und Herkunft „ws“, aber die App nutzt denselben Dienst und denselben Schlüssel wie die Moodle-App. Weder die Person noch der Betrieb kann belegen, welche der beiden einen Abruf ausgelöst hat.                                | W1        | Verbindlichkeit                |
| B-08 | R    | **„In der App stand eine andere Frist.“** Eine Frist wurde in Moodle verschoben, nachdem die App sie geladen hat. Nachher lässt sich nicht klären, was wann angezeigt wurde.                                                                                                                                    | W2        | Verbindlichkeit, Integrität    |
| B-09 | I    | **Der Schlüssel steht, wo er nicht hingehört:** sichtbar im Eingabefeld, in einer Adresse (Moodle verlangt ihn beim Laden von Dateien als Parameter), in einer Fehlermeldung, in einem Screenshot für den Support.                                                                                              | W1        | Vertraulichkeit                |
| B-10 | I    | **Schlüssel oder Kursdaten bleiben im Browser liegen** und sind am geteilten Rechner für die nächste Person lesbar.                                                                                                                                                                                             | W1, W2    | Vertraulichkeit                |
| B-11 | I, T | **Mitlesen oder Verändern auf dem Weg.** Ohne HTTPS stehen Schlüssel und Fristen im offenen WLAN im Klartext. Vergleichbar mit N26 ohne Certificate Pinning (Security I, Folie 16).                                                                                                                             | W1, W2    | Vertraulichkeit, Integrität    |
| B-12 | I    | **Mehr Daten als nötig.** Der Schlüssel öffnet auch Noten, Teilnehmerlisten und Nachrichten. Was die App abruft, kann durch jeden anderen Fehler abfließen, auch Daten Dritter.                                                                                                                                 | W2        | Vertraulichkeit, Datenschutz   |
| B-13 | D    | **Zu viele Abrufe.** Eine Schleife oder kurze Abstände belasten Moodle; die Hochschule sperrt das Konto oder die App. Bei vielen Nutzenden wirkt es wie ein Angriff.                                                                                                                                            | W2        | Verfügbarkeit                  |
| B-14 | D    | **Moodle antwortet nicht, endlos oder riesig.** Die Übersicht lädt ewig oder die Seite friert ein, ausgerechnet am Abend vor der Abgabe.                                                                                                                                                                        | W2        | Verfügbarkeit                  |
| B-15 | E, I | **Skript in einer Ankündigung.** Moodle liefert Ankündigungen als HTML. Wird der Text ungeprüft als HTML eingesetzt, läuft fremder Code mit den Rechten der App: Er liest den Schlüssel. Dasselbe gilt für einen Link mit `javascript:` als Kursadresse.                                                        | W1–W3     | Autorisierung, Vertraulichkeit |
| B-16 | E    | **Der Schlüssel darf mehr als lesen.** Der Dienst der Moodle-App umfasst auch schreibende Funktionen und das Hochladen von Dateien. Ein Fehler in der App oder ein gestohlener Schlüssel kann deshalb Abgaben, Nachrichten und Dateien verändern.                                                               | W1, W2    | Autorisierung, Integrität      |
| B-17 | S    | **Inhalt gibt sich als Hinweis der App aus.** Eine Ankündigung lautet „Dein Zugang läuft ab. Neu anmelden unter …“ und erscheint zwischen echten Hinweisen von StudiCompass. Das Muster ist von der Prompt Injection bekannt (Security II, Folie 27), hier ohne Sprachmodell.                                   | W1        | Authentizität                  |

### 2.3 Missbrauchsfälle

Die Bedrohungen mit einem bewussten Angreifer als Gegenstück zur User Story aus 1.1 (Security I, Folie 33):

- **MF-1** Als Angreifer will ich, dass Studierende ihren Schlüssel an meine Adresse schicken, um Moodle in ihrem Namen zu nutzen. (B-01, B-02, B-17)
- **MF-2** Als Angreifer will ich Code in die Seite bringen, die den Schlüssel im Speicher hat, um ihn auszulesen. (B-06, B-15)
- **MF-3** Als nächste Person am Rechner im Poolraum will ich sehen, was die vorige dort hinterlassen hat. (B-03, B-10)

---

## 3 Was tun wir dagegen?

### 3.1 Bewertung und Behandlung

Bewertet ist das Risiko **ohne** Maßnahmen nach der Matrix aus Security I (Folie 25):

|                      | Schaden gering | Schaden mittel | Schaden hoch |
| -------------------- | -------------- | -------------- | ------------ |
| **wahrscheinlich**   | mittel         | hoch           | hoch         |
| **möglich**          | gering         | mittel         | hoch         |
| **unwahrscheinlich** | gering         | gering         | mittel       |

Die Matrix ordnet, sie rechnet nicht. Maßstab für „hoch“ ist hier: Jemand handelt in Moodle als die Person, oder eine Abgabe wird versäumt. Maßstab für „wahrscheinlich“: passiert auch ohne Angreifer oder bei jedem Nutzenden.

| Nr.  | Wahrscheinlichkeit | Schaden | Risiko   | Behandlung                    | Maßnahme (Anforderung)                                                                                                                                                                                                                                               | Stand                                                                   | Rest   |
| ---- | ------------------ | ------- | -------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------ |
| B-01 | möglich            | hoch    | **hoch** | **vermeiden**                 | Moodle-Adresse fest im Code, keine Eingabe; `connect-src` nennt nur sie (SA-1)                                                                                                                                                                                       | geplant; enge Policy **heute**                                          | gering |
| B-02 | möglich            | hoch    | **hoch** | mindern, Rest akzeptieren     | Die App fragt nur an einer Stelle nach dem Schlüssel und nie über Nachrichten; Hinweis mit der richtigen Adresse der Website; Schlüssel ist befristet; zurücksetzen lässt er sich nur mit Freischaltung (A2). Beheben kann es nur eine Anmeldung über die Hochschule | geplant; `frame-ancestors` gegen Einbetten **heute**                    | hoch   |
| B-03 | möglich            | mittel  | mittel   | mindern                       | Schlüssel nur im Arbeitsspeicher (SA-2); „Moodle trennen“ sichtbar in den Einstellungen; Kursdaten verschwinden mit der Seite                                                                                                                                        | Archiv                                                                  | gering |
| B-04 | möglich            | hoch    | **hoch** | mindern                       | Schema je Antwort, bei Abweichung Fehlerzustand statt Daten (SA-7); Umrechnung der Zeiten mit Grenzwerttests; Link zum Original an jeder Frist (SA-8)                                                                                                                | Archiv; Zeitzonen-Tests **heute**                                       | mittel |
| B-05 | unwahrscheinlich   | gering  | gering   | mindern                       | Jedes gespeicherte Feld wird beim Lesen geprüft, Links nur `http` und `https`                                                                                                                                                                                        | **heute** (`persistence.ts`, `security.e2e.ts`)                         | gering |
| B-06 | unwahrscheinlich   | hoch    | mittel   | mindern, Rest akzeptieren     | Lockdatei, wenige Laufzeit-Pakete, `npm audit` und Signaturen, Actions per Commit, CodeQL; `connect-src` erschwert den Abfluss. Geplant: zweiter Faktor für das Hosting-Konto                                                                                        | **heute** ([Sicherheitskonzept 6](sicherheitskonzept.md#6-lieferkette)) | mittel |
| B-07 | wahrscheinlich     | gering  | mittel   | übertragen, sonst akzeptieren | Eigener, nur lesender Dienst für StudiCompass in Moodle; er bekäme einen eigenen Schlüssel und einen eigenen Eintrag im Protokoll. Einrichten kann ihn nur die Hochschule                                                                                            | geplant, offen bei der Hochschule                                       | mittel |
| B-08 | möglich            | mittel  | mittel   | mindern                       | Jede Angabe zeigt Kanal, Zeitpunkt des Abrufs und Link zum Original (SA-8)                                                                                                                                                                                           | Kanal **heute**; Zeitpunkt und Link geplant                             | gering |
| B-09 | möglich            | hoch    | **hoch** | vermeiden und mindern         | Schlüssel nur im Rumpf der Anfrage; keine Dateien laden, damit entfällt der Parameter in der Adresse; Eingabefeld verdeckt; eigene Fehlertexte ohne Inhalt der Anfrage (SA-3)                                                                                        | Archiv zum Teil (4.2)                                                   | gering |
| B-10 | möglich            | hoch    | **hoch** | **vermeiden**                 | Weder Schlüssel noch Kursdaten werden gespeichert (SA-2, SA-10)                                                                                                                                                                                                      | Schlüssel: Archiv; Kursdaten: geplant                                   | gering |
| B-11 | möglich            | hoch    | **hoch** | **vermeiden**                 | Nur `https`; die feste Adresse und `connect-src` beginnen mit `https://` (SA-3)                                                                                                                                                                                      | geplant; HSTS für die App selbst **heute** (Vercel)                     | gering |
| B-12 | wahrscheinlich     | mittel  | **hoch** | mindern                       | Nur sechs Funktionen, nur benötigte Felder; keine Noten, Teilnehmenden oder Nachrichten (SA-4, SA-10)                                                                                                                                                                | geplant; Verwerfen unbekannter Felder: Archiv                           | gering |
| B-13 | möglich            | mittel  | mittel   | mindern                       | Abruf beim Verbinden und auf Wunsch, nicht im Takt; nach abgewiesenem Schlüssel keine Wiederholung (SA-9)                                                                                                                                                            | Archiv                                                                  | gering |
| B-14 | wahrscheinlich     | gering  | mittel   | mindern, Rest akzeptieren     | Abbruch nach 10 Sekunden; Fehler nur im Kanal Moodle, die übrigen bleiben nutzbar (SA-9); Grenze für die Größe einer Antwort                                                                                                                                         | Trennung je Kanal **heute** (QS-4); Abbruch: Archiv; Größe: geplant     | gering |
| B-15 | möglich            | hoch    | **hoch** | mindern, zwei Schichten       | Moodle-Texte nur als reiner Text (SA-5); Links nur zur festen Moodle-Adresse (SA-6); Content-Security-Policy ohne Inline-Skript                                                                                                                                      | Architekturtest und Policy **heute**; Text: Archiv; Links: geplant      | gering |
| B-16 | möglich            | hoch    | **hoch** | mindern und übertragen        | Feste Liste lesender Funktionen, alles andere weist der Client vor dem Senden ab (SA-4). Gegen einen gestohlenen Schlüssel hilft nur ein lesender Dienst der Hochschule (wie B-07)                                                                                   | geplant                                                                 | mittel |
| B-17 | möglich            | mittel  | mittel   | mindern                       | Ankündigungen erscheinen nur im Postfach mit Kanal und Absender, nie als Hinweis der App; Adressen im Text werden nicht anklickbar                                                                                                                                   | Trennung je Kanal **heute**; Text: Archiv                               | gering |

**Reihenfolge.** Zuerst die drei, die sich durch Weglassen erledigen (B-01, B-10, B-11): Sie kosten am wenigsten und senken auch das Risiko anderer. Dann B-15 und B-04, die bei jeder Antwort von Moodle greifen. B-02 behält einen hohen Rest, vier einen mittleren (3.2); die Entscheidung zum Schlüssel steht in [ADR 0010](../adr/0010-moodle-schluessel.md).

### 3.2 Was die Restrisiken bedeuten

- **B-02 und B-16** hängen zusammen: Solange Studierende einen Schlüssel von Hand übertragen, können sie ihn auch an der falschen Stelle eintragen, und er kann mehr als nötig. Beides löst erst eine Anmeldung über die Hochschule mit eingeschränkten Rechten. Deshalb gilt das Verbinden über den Schlüssel nur als Übergang und nicht als Vorschlag für den Betrieb.
- **B-02** bleibt hoch: Ein Nachbau ist schnell gemacht, weil der Quellcode öffentlich ist, und ein Missbrauch fällt kaum auf. Die Maßnahmen senken weder Wahrscheinlichkeit noch Schaden spürbar. Getragen wird das nur für die Erprobung im Projekt, nicht für einen Betrieb.
- **B-06** bleibt, weil jede Website den Code ausführt, den sie ausliefert. Die Policy verhindert Anfragen an fremde Adressen, aber nicht, dass Code die Person auf eine fremde Seite **weiterleitet** und den Schlüssel in der Adresse mitschickt. Dagegen gibt es keine Direktive, die Browser umsetzen.
- **B-07** ist für sich harmlos, erschwert aber die Aufklärung nach B-01: Im Protokoll von Moodle sieht der Angreifer aus wie die Person. Wer Verdacht hat, setzt den Schlüssel in Moodle zurück, sofern die Hochschule das freigeschaltet hat (A2); sonst bleibt der Weg über ihren Support. Weil Moodle je Dienst denselben Schlüssel verwendet, meldet das auch die Moodle-App ab.
- **B-04** bleibt mittel, weil auch eine formal richtige Antwort falsch sein kann, etwa wenn Lehrende eine Frist nur mündlich ändern. Der Link zum Original ist dafür die ehrlichere Antwort als eine weitere Prüfung.

### 3.3 Ausführlich: Der Schlüssel geht an eine falsche Moodle-Adresse

**Einordnung.** Spoofing: Ein fremder Server gibt sich als Moodle der Hochschule aus (E2). Die Folge ist Information Disclosure am Fluss F4.

**Schwachstelle.** Die App nimmt die Adresse des Moodle als Eingabe und schickt den Schlüssel dorthin. Im Archiv prüft sie nur, ob die Adresse mit `http` oder `https` beginnt. Formal ist alles in Ordnung: Die Eingabe ist gültig, der Code tut, was er soll, alle Tests sind grün. Der Fehler liegt im Entwurf, also in OWASP A06 Insecure Design, nicht in einer vergessenen Prüfung.

![Missbrauchsfall falsche Moodle-Adresse](../diagramme/sicherheit/missbrauch-moodle.svg)

Quelle: [`missbrauch-moodle.puml`](../diagramme/sicherheit/missbrauch-moodle.puml)

**Ablauf.** Ein Beispiel für eine Täuschung, die nur öffentliche Angaben nutzt (Security I, Folie 15):

1. Der Angreifer liest im öffentlichen Repository nach, wie die App sich verbindet, und setzt einen Server auf, der auf `core_webservice_get_site_info` passend antwortet. Das sind wenige Zeilen.
2. Er schreibt in die Chatgruppe eines Kurses: „Falls StudiCompass bei euch keine Fristen mehr lädt: Moodle hat eine neue Adresse, tragt `https://moodle-mannheim.example` ein.“ Kurs, Dozent und App stimmen, weil das alles öffentlich ist.
3. Wer dem folgt, trägt die Adresse ein und danach den eigenen, echten Schlüssel. Die App meldet „Verbunden“, weil der fremde Server plausibel antwortet.
4. Der Angreifer hat den Schlüssel. Nach Annahme A2 gilt er bis zu 12 Wochen. In dieser Zeit liest er Kurse, Noten und Nachrichten und kann in Moodle auch schreiben (B-16).

**Warum es niemand bemerkt.** In der App sieht alles richtig aus. Moodle sieht einen gültigen Schlüssel und protokolliert einen Abruf wie von der Moodle-App (B-07).

**Bewertung.** _Möglich_, weil der Aufwand gering ist und kein technisches Hindernis überwunden werden muss; nicht _wahrscheinlich_, weil der Ertrag je Opfer klein ist. Schaden _hoch_, weil jemand in Moodle als die Person handelt. Ergibt **hoch**.

**Optionen**

| Option                 | Maßnahme                                                                               | Wirkung                                                                                             | Nachteil                                                                                                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **vermeiden**          | Adresse des Hochschul-Moodle fest im Code; das Formular zeigt sie nur an               | Die Eingabe, die missbraucht wird, gibt es nicht mehr. `connect-src` kann genau eine Adresse nennen | Eine andere Hochschule braucht eine eigene Fassung; zieht Moodle um, ist ein neuer Stand nötig                                                                                                       |
| mindern: Erlaubtliste  | mehrere bekannte Moodle zur Auswahl                                                    | wie oben, für mehrere Hochschulen                                                                   | Jeder Eintrag erweitert `connect-src`; heute gibt es nur eine Hochschule                                                                                                                             |
| mindern: Warnung       | Hinweis „Prüfe die Adresse“ neben dem Feld                                             | gering: Die Nachricht des Angreifers liefert die Erklärung schon mit                                | verlagert die Entscheidung auf die Person, die gerade getäuscht wird                                                                                                                                 |
| mindern: Muster prüfen | nur Adressen zulassen, die auf den Namen der Hochschule enden                          | hilft gegen einfache Fälle                                                                          | leicht falsch gebaut: Wer den Anfang statt des Endes vergleicht, lässt `https://hochschule.example.angreifer.example` durch. Genau diesen Vergleich fand CodeQL am 18.12.2026 in einem unserer Tests |
| übertragen             | Anmeldung über die Hochschule (Single Sign-on), StudiCompass sieht nie einen Schlüssel | beseitigt B-01, B-02, B-09 und B-16 zugleich                                                        | braucht einen Server und die Hochschule; widerspricht heute ADR 0004                                                                                                                                 |
| akzeptieren            | freie Adresse wie im Archiv                                                            | keine                                                                                               | nur vertretbar, solange jeder nur die eigene Sandbox verbindet                                                                                                                                       |

**Entscheidung: vermeiden.** Die Adresse ist eine Konstante, im Formular steht sie als Text. Das entspricht „sichere Voreinstellung“ und „Einfachheit“ aus Security II (Folie 8): Es gibt weniger zu prüfen, statt mehr. Dazu eine zweite, unabhängige Schicht: Die Content-Security-Policy nennt in `connect-src` nur diese Adresse. Selbst wenn ein Fehler im Code eine andere Adresse einsetzt, verweigert der Browser die Anfrage.

**Restrisiko: gering.** Übrig bleibt, dass die Konstante selbst falsch ist. Sie steht an einer Stelle, ändert sich nur per Pull Request, und der Test zu SA-1 vergleicht sie mit der Policy.

### 3.4 Sicherheitsanforderungen

Jede Anforderung sagt, was wovor wie lange geschützt wird (Security I, Folie 32), und hat mindestens ein **negatives** Akzeptanzkriterium, das als Test geschrieben werden kann. Die Nummern in der letzten Spalte verweisen auf den OWASP Application Security Verification Standard 5.0.0.

| Nr.   | Anforderung                                                                                                                     | Negative Akzeptanzkriterien (so geprüft)                                                                                                                                                                                                                        | Bedrohungen | ASVS                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------- |
| SA-1  | Der Schlüssel wird nur an die fest vorgegebene Moodle-Adresse gesendet.                                                         | Es gibt kein Eingabefeld für die Adresse. Eine Adresse aus der Adresszeile oder einem veränderten `localStorage` bleibt ohne Wirkung. Eine Anfrage an jede andere Herkunft scheitert an der Policy, auch an eine, die mit der richtigen beginnt. _(Systemtest)_ | B-01, B-06  | 3.4.3, 14.2.3          |
| SA-2  | Der Schlüssel existiert nur im Arbeitsspeicher, höchstens bis zum Trennen, Neuladen oder Schließen der Seite.                   | Nach dem Verbinden enthalten `localStorage`, `sessionStorage`, Cookies, IndexedDB und die Adresszeile den Schlüssel nicht. Nach „Trennen“ löst kein Teil der App mehr einen Abruf aus. _(Systemtest, Store-Test)_                                               | B-03, B-10  | 14.3.1, 14.3.3         |
| SA-3  | Der Schlüssel wird nur verschlüsselt und nur im Rumpf der Anfrage übertragen und nirgends angezeigt.                            | Keine angefragte Adresse enthält den Schlüssel. Eine Adresse ohne `https` lässt sich nicht bauen. Keine Fehlermeldung enthält Schlüssel, Antworttext oder Adresse mit Parametern. _(Client-Test mit aufgezeichneten Anfragen)_                                  | B-09, B-11  | 14.2.1, 12.2.1, 16.5.1 |
| SA-4  | Die App ruft nur Funktionen aus einer festen Liste lesender Funktionen auf.                                                     | Ein Aufruf mit einem anderen Funktionsnamen, etwa `core_files_upload`, wird abgewiesen, bevor eine Anfrage entsteht. _(Client-Test)_                                                                                                                            | B-12, B-16  | –                      |
| SA-5  | Text aus Moodle wird immer als Text dargestellt.                                                                                | Eine Ankündigung mit `<img src=x onerror=…>` oder `<script>` zeigt höchstens ihren Text; es entsteht kein Element, nichts wird ausgeführt. _(Mapping-Test, Systemtest)_                                                                                         | B-15, B-17  | 1.3.2, 3.2.2           |
| SA-6  | Links aus Moodle führen nur zur festen Moodle-Adresse.                                                                          | Eine Antwort mit `javascript:`, `data:` oder einer fremden Adresse als Kurslink ergibt einen Eintrag ohne Link. _(Mapping-Test)_                                                                                                                                | B-15, B-17  | 1.2.2                  |
| SA-7  | Eine Antwort, die nicht dem erwarteten Aufbau entspricht, wird nicht angezeigt.                                                 | Fehlt ein Pflichtfeld oder hat es den falschen Typ, zeigt der Kanal einen Fehler und keine Frist (fail closed). Eine Frist von 0 ergibt „ohne Frist“, nicht den 01.01.1970. _(Schema-Test)_                                                                     | B-04        | 2.2.1, 16.5.3          |
| SA-8  | Jede Angabe aus Moodle nennt Kanal, Zeitpunkt des Abrufs und einen Link zum Original.                                           | Es gibt keinen Eintrag aus dem Kanal Moodle ohne diese drei Angaben. _(Test über alle Einträge, wie `data.test.ts` für Quellen)_                                                                                                                                | B-04, B-08  | –                      |
| SA-9  | Ein Ausfall von Moodle bleibt auf den Kanal Moodle begrenzt; die App wiederholt Abrufe nicht von selbst.                        | Antwortet Moodle 10 Sekunden nicht, zeigt nur dieser Kanal einen Fehler, alle anderen bleiben nutzbar. Nach „Schlüssel ungültig“ folgt ohne Zutun der Person keine weitere Anfrage. _(Store-Test wie QS-4)_                                                     | B-13, B-14  | 16.5.2                 |
| SA-10 | Abgerufen werden nur Kurse, Fristen, Ankündigungen und Fortschritt der eigenen Person; gespeichert wird davon nichts dauerhaft. | Nach dem Laden enthält `localStorage` keinen Kursnamen und keine Frist aus Moodle. Keine Anfrage betrifft Noten, Teilnehmende oder Nachrichten. _(Systemtest)_                                                                                                  | B-10, B-12  | 14.2.6, 14.3.3         |

Für SA-4 genügen sechs Funktionen, weil `MoodleData` nur Fristen, Postfach und Fortschritt kennt: `core_webservice_get_site_info`, `core_enrol_get_users_courses`, `mod_assign_get_assignments`, `mod_forum_get_forums_by_courses`, `mod_forum_get_forum_discussions` und `core_completion_get_activities_completion_status`. Der Adapter im Archiv rief zusätzlich Kursinhalte und Noten ab.

**Wohin die Ergebnisse gehen** (Security I, Folie 26): Die Anforderungen sind die Akzeptanzkriterien der Story aus 1.1 und gelten als Definition of Ready: Ohne SA-1 bis SA-10 wird die Anbindung nicht begonnen. Die akzeptierten Risiken stehen im ADR.

---

## 4 Haben wir gute Arbeit geleistet?

### 4.1 Prüfung des Modells

| Frage                                                 | Ergebnis                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Beschreibt das Diagramm das System, das gebaut würde? | Ja, abgeglichen mit den Schnittstellen auf `main` (`MoodleService`) und dem Adapter im Archiv (Client, Schemas, Mapping, Store).                                                                                                                                                                                                                                                         |
| Ist jede Zelle der Matrix bearbeitet?                 | Ja: 56 Zellen sind nach Folie 23 zu prüfen; 43 nennen eine Bedrohung, 13 eine Begründung. R ist auch für die Datenspeicher ausgefüllt, obwohl die Folie es einklammert.                                                                                                                                                                                                                  |
| Ist jede Kategorie vertreten?                         | S: 4, T: 4, R: 2, I: 7, D: 3, E: 3 (Bedrohungen mit zwei Kategorien zählen doppelt). Dass I vorn liegt, passt zum Ausschnitt: Er liest nur.                                                                                                                                                                                                                                              |
| Ist jede Bedrohung behandelt?                         | Ja, jede hat eine Entscheidung und einen Rest. Drei Restrisiken liegen bei der Hochschule oder beim Verfahren mit Schlüssel (B-02, B-07, B-16), zwei in der Sache (B-04, B-06).                                                                                                                                                                                                          |
| Sind die Aussagen über Moodle belegt?                 | Laufzeit, Wiederverwendung, Protokollierung, Rechte und CORS sind im Quellcode von Moodle 4.5 nachgelesen (Annahme A2). Beim Weg zum Schlüssel war das am 18.12.2026 nicht gründlich genug: Geprüft war das Recht, einen Schlüssel zu bekommen, nicht, wo er angezeigt wird. Die eigene Sandbox verdeckte den Fehler. Wie die Hochschule ihr Moodle eingestellt hat, ist unbekannt (A1). |
| Was hat STRIDE nicht gefunden?                        | B-17. Die Frage „Was passiert, wenn der Inhalt stimmt, aber täuscht?“ kam aus der Beschäftigung mit Prompt Injection (Security II). Ebenso fällt durch das Raster, ob die Verarbeitung **erlaubt** ist: Datenschutz behandelt das [Sicherheitskonzept, Abschnitt 11](sicherheitskonzept.md#11-datenschutz-und-grenzen).                                                                  |

### 4.2 Abgleich mit dem früheren Adapter

Der Adapter in `archive/v1.1.0` entstand im November 2026 ohne Bedrohungsmodell, mit einer Seite „Sicherheit und Datenschutz“ im Nachhinein. Er war gegen eine eigene Moodle-Sandbox gebaut. Gemessen an den Anforderungen aus 3.4:

| Nr.   | Adapter im Archiv                                                                                                                                     | erfüllt   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| SA-1  | Adresse frei eingebbar, geprüft nur auf `http`/`https`; Policy mit `connect-src 'self' http: https:`                                                  | **nein**  |
| SA-2  | Schlüssel in einer Variablen des Stores, nicht im Zustand und nicht im `localStorage`; Test vorhanden                                                 | ja        |
| SA-3  | Schlüssel im Rumpf, eigene Fehlertexte. Aber: `http` erlaubt, Eingabefeld zeigt den Schlüssel offen, beim Laden der Sicherung steht er in der Adresse | teilweise |
| SA-4  | Der Client ruft jede Funktion auf, deren Namen er bekommt; eine zusätzliche Funktion „Sichern“ schrieb in die privaten Dateien in Moodle              | **nein**  |
| SA-5  | `plainText()` reduziert Ankündigungen auf Text, React maskiert den Rest                                                                               | ja        |
| SA-6  | Adressen aus Antworten (`module.url`, `siteurl`) wurden ohne Prüfung zu Links. Verhindert hätten einen `javascript:`-Link nur React 19 und die Policy | **nein**  |
| SA-7  | Schema je Funktion (zod), Abweichung wird zum Fehler `unexpected`                                                                                     | ja        |
| SA-8  | Kanal ja, Kurslink zum Teil, Zeitpunkt des Abrufs nein                                                                                                | teilweise |
| SA-9  | Abbruch nach 10 Sekunden, Fehler je Kanal, keine selbsttätige Wiederholung                                                                            | ja        |
| SA-10 | rief auch Kursinhalte und Noten ab und speicherte erkannte Änderungen im `localStorage`                                                               | teilweise |

Vier erfüllt, drei teilweise, drei nicht. Die Lücken haben ein gemeinsames Muster: **Was beim Programmieren sichtbar ist, war gelöst** (Schema, Fehlerfälle, Speicherort des Schlüssels). **Was im Entwurf steckt, nicht** (freie Adresse, zu viele Funktionen, zu viele Daten). Die Seite im Archiv nannte die weite `connect-src` sogar als bekannte Grenze, aber als Eigenschaft der Policy und nicht als Folge der freien Adresse. Den Zusammenhang hat erst das Durchgehen von E2 mit „S“ gezeigt. Das ist der Nutzen des Modells an einem Beispiel.

### 4.3 Grenzen

- Das Modell gilt für den beschriebenen Ausschnitt. Der Prototyp von heute steht im Anhang; POS und Hochschul-Mail wären eigene Modelle mit höherem Schutzbedarf: Für die Mail brauchte schon der Versuch im Archiv das Hochschul-Passwort, das weit mehr öffnet als ein Schlüssel für Moodle.
- Die Bewertungen sind Einschätzungen einer Person. Eine zweite Sicht, am besten aus dem Betrieb des Hochschul-Moodle, fehlt.
- Das Modell ist mit KI-Unterstützung entstanden. Was Security I (Folie 35) als Grenze nennt, hat sich bestätigt: Kandidaten für Bedrohungen entstehen schnell, sind aber allgemein. Brauchbar wurden sie erst durch den Abgleich mit dem Code, dem Archiv und dem Quellcode von Moodle. Bewertung und Entscheidung verantwortet, wer den Pull Request abnimmt ([Definition of Done D13](../definition-of-done.md)).

### 4.4 Wann das Modell neu angesehen wird

Sobald sich Vertrauensgrenzen, Datenflüsse oder angebundene Dienste ändern (Security I, Folie 26). Das prüft der Review nach [Definition of Done D14](../definition-of-done.md). Konkret:

- falls die Anbindung doch begonnen wird: Annahmen A1 bis A3 mit der Hochschule klären
- wenn die App etwas in Moodle schreiben soll: B-16 neu bewerten, SA-4 fällt
- wenn ein eigener Server dazukommt: Modell neu aufstellen (A5)
- wenn ein Sprachmodell Ankündigungen zusammenfasst: Ankündigungen werden dann zu Anweisungen für das Modell (indirekte Prompt Injection, [Sicherheitskonzept 8](sicherheitskonzept.md#8-assistent-und-sprachmodelle))

---

## 5 Anhang: Modell des heutigen Prototyps

Das Modell oben beschreibt einen geplanten Stand. Was heute unter [studicompass-six.vercel.app](https://studicompass-six.vercel.app) läuft, hat weniger zu verlieren: keinen Schlüssel, keine echten Hochschuldaten, keine Anfrage an fremde Server. Schützenswert sind die eigenen Einträge (Notizen, Links, Termine) und der Code.

![Datenflussdiagramm des heutigen Prototyps](../diagramme/sicherheit/dfd-prototyp.svg)

Quelle: [`dfd-prototyp.puml`](../diagramme/sicherheit/dfd-prototyp.puml)

| Nr. | Kat. | Element | Bedrohung                                                                        | Risiko | Maßnahme heute                                                                                                           | Rest                                                                                                            |
| --- | ---- | ------- | -------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| H-1 | S    | E2      | Die App wird in eine fremde Seite eingebettet, die Klicks umlenkt (Clickjacking) | gering | `frame-ancestors 'self'` ([ADR 0009](../adr/0009-sicherheits-header-und-csp.md)); Abmeldungen sind ohnehin nur simuliert | gering                                                                                                          |
| H-2 | S    | F8      | Ein eigener Link führt woandershin, als er vorgibt                               | gering | Unter jedem eigenen Link steht der Rechnername des Ziels; nur `http` und `https`                                         | gering, akzeptiert: Beim Knopf „Moodle-Kurs öffnen“ steht er nicht dabei; eingetragen hat ihn die Person selbst |
| H-3 | T    | F6      | Veränderter Code über ein Paket, eine Action oder den Build                      | mittel | wie B-06                                                                                                                 | mittel                                                                                                          |
| H-4 | T    | D1, F2  | Veränderter Speicher bringt ungültige oder schädliche Werte in die App           | gering | `readPersisted` prüft jedes Feld einzeln und verwirft, was nicht passt                                                   | gering                                                                                                          |
| H-5 | T    | F9      | Text in einem Termin schleust weitere Termine in die Kalenderdatei ein           | gering | Zeilenumbrüche und Trennzeichen werden maskiert (`escapeText` in `src/lib/ics.ts`)                                       | gering                                                                                                          |
| H-6 | R    | E1      | Keine: Es gibt keine Handlung mit Wirkung auf andere, also nichts zu bestreiten  | –      | Simulationen sind als solche gekennzeichnet                                                                              | –                                                                                                               |
| H-7 | I    | D1      | Wer das Gerät benutzt, liest Notizen und eigene Termine                          | gering | „Demo zurücksetzen“ löscht alles; Hinweis in der App, dass Daten in diesem Browser bleiben                               | gering, akzeptiert                                                                                              |
| H-8 | D    | D1      | Voller oder gesperrter Speicher, riesige Einträge                                | gering | Obergrenzen je Feld (`src/store/validation.ts`); ohne Speicher läuft die Sitzung weiter (`safeStorage`)                  | gering                                                                                                          |
| H-9 | E    | P2      | Text aus Einträgen läuft als Skript (XSS)                                        | mittel | React maskiert; Architekturtest verbietet Umwege; Content-Security-Policy als zweite Schicht; Systemtest greift an       | gering                                                                                                          |

Die negativen Tests zu H-2, H-4, H-5 und H-9 beschreibt das [Testkonzept, Abschnitt 5.4](../testkonzept.md#54-negative-testfälle-für-die-sicherheit).
