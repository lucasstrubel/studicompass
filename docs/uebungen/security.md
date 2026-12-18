# Übungen zu den Security-Blöcken (Security I und II)

Software Engineering 2, Teil 2, Prof. Dr. Kai Eckert. Lösungen der beiden Karteo-Übungen und Antworten auf die Aufträge „Und dann Ihr eigenes Projekt“ für StudiCompass, dazu kurze Antworten auf die Fragen, die auf den Folien stehen. Ausführlich ausgearbeitet sind die Ergebnisse in der [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md) und im [Sicherheitskonzept](../sicherheit/sicherheitskonzept.md).

Bearbeitung: Einzelarbeit. Stand der Messungen: 18.12.2026.

**Inhalt**

1. [Security I: Bedrohungen am Entwurf finden](#1-security-i-bedrohungen-am-entwurf-finden)
2. [Security II: Schwachstellen im Code und in Abhängigkeiten](#2-security-ii-schwachstellen-im-code-und-in-abhängigkeiten)
3. [Befunde und Folgen](#3-befunde-und-folgen)

---

## 1 Security I: Bedrohungen am Entwurf finden

> 1. Zeichnen Sie das Datenflussdiagramm des Ausschnitts mit Vertrauensgrenzen.
> 2. Finden Sie mit STRIDE je Element Bedrohungen, mindestens eine je Kategorie.
> 3. Bewerten Sie zwei davon und entscheiden Sie, wie Sie sie behandeln.
>
> Und dann Ihr eigenes Projekt: Wählen Sie den Ausschnitt für Teil 4 der Studienleistung. Wo liegen seine Vertrauensgrenzen?
> (Security I, Folie 28)

### 1.1 Bezug: Karteo „Kartensatz teilen“

Wer einen Kartensatz besitzt, erzeugt einen Link zum Teilen. Wer den Link öffnet und angemeldet ist, sieht den Satz und kann ihn in das eigene Konto kopieren. Die Besitzerin kann den Link widerrufen.

#### Aufgabe 1: Datenflussdiagramm

Die Vertrauensgrenze liegt zwischen jedem Browser und dem Server. Drei Dinge zeigt das Diagramm, die in der Beschreibung der Funktion nicht stehen:

- **Es gibt eine dritte externe Entität.** Die Beschreibung nennt Besitzerin und Empfänger. Der Finder (E3) fehlt dort, weil er nicht vorgesehen ist, und gerade deshalb gehört er ins Modell.
- **F6 läuft außerhalb des Systems.** Der Link ist ein Geheimnis, das Karteo ausgibt und danach nicht mehr kontrolliert: Er steht in Chats, Foren und Verläufen.
- **Der Empfänger ist für Karteo nur „irgendein angemeldetes Konto“.** Das System kann nicht erkennen, ob es das richtige ist.

![Datenflussdiagramm Karteo, Kartensatz teilen](../diagramme/sicherheit/dfd-karteo-teilen.svg)

Quelle: [`dfd-karteo-teilen.puml`](../diagramme/sicherheit/dfd-karteo-teilen.puml)

#### Aufgabe 2: STRIDE je Element

Jede Zelle nennt eine Bedrohung aus der Liste darunter oder eine Begründung (a bis e). Ein Strich heißt: Für diese Elementart sieht STRIDE je Element die Kategorie nicht vor (Folie 23).

| Element                                | S   | T        | R   | I              | D    | E    |
| -------------------------------------- | --- | -------- | --- | -------------- | ---- | ---- |
| **E1** Besitzerin                      | K-2 | –        | K-5 | –              | –    | –    |
| **E2** Empfänger                       | (a) | –        | K-5 | –              | –    | –    |
| **E3** Finder                          | K-1 | –        | K-5 | –              | –    | –    |
| **P1** Link erzeugen                   | K-2 | (b)      | K-5 | K-6            | (c)  | K-12 |
| **P2** Link einlösen                   | K-1 | K-3      | K-5 | K-6, K-7, K-13 | K-10 | K-3  |
| **P3** Satz kopieren                   | K-2 | K-4      | K-5 | K-7            | K-9  | K-11 |
| **P4** Link widerrufen                 | K-2 | (b)      | K-5 | K-13           | K-12 | K-12 |
| **D1** Datenbank                       | –   | K-3, K-4 | K-5 | K-8            | K-9  | –    |
| **F1, F4, F10** Aufträge an den Server | –   | (d)      | –   | (d)            | K-10 | –    |
| **F7, F12** Link an den Server         | –   | (d)      | –   | K-8            | K-10 | –    |
| **F2** Link an die Besitzerin          | –   | (d)      | –   | K-8            | (e)  | –    |
| **F9** Satz an den Empfänger           | –   | (d)      | –   | K-7            | (e)  | –    |
| **F6** Link über Mail, Chat oder Forum | –   | K-14     | –   | K-1, K-8       | (e)  | –    |

F3, F5, F8 und F11 bleiben innerhalb der Grenze.

- **(a)** Karteo legt nicht fest, wer der Empfänger ist. Das falsche Konto ist K-1.
- **(b)** P1 und P4 schreiben nur den Datensatz des Links. Verändern ließe sich nur, um welchen Satz es geht: K-12.
- **(c)** Viele Links zu erzeugen belastet nur das eigene Konto. Dieselbe Grenze je Konto wie bei K-9 genügt.
- **(d)** Schützt HTTPS, das für die ganze Anwendung vorausgesetzt ist.
- **(e)** Kommt eine Antwort oder eine Nachricht nicht an, lädt oder schickt man sie erneut.

| Nr.  | Kat. | Bedrohung                                                                                                                                                                           | Maßnahme                                                                                                                                                 |
| ---- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K-1  | S, I | Jemand Unbefugtes nutzt einen weitergegebenen Link. Der Link wirkt wie ein Inhaberschein: Wer ihn hat, gilt als eingeladen.                                                         | widerrufbar, Ablaufdatum als Voreinstellung; Einlösen nur mit Anmeldung                                                                                  |
| K-2  | S    | Jemand handelt als die Besitzerin: an ihrem offenen Rechner oder über eine fremde Seite, die ihren Browser im Hintergrund eine Anfrage schicken lässt (Cross-Site Request Forgery). | ändernde Anfragen nur mit Token gegen fremde Seiten, Cookies mit `SameSite`; Liste aller aktiven Links im Konto                                          |
| K-3  | T, E | Über den Link lässt sich der Originalsatz bearbeiten.                                                                                                                               | Der Link berechtigt nur zum Lesen und Kopieren; jede Änderung prüft, ob der Satz dem Konto gehört                                                        |
| K-4  | T    | Eine Karte enthält Skript statt Text. Es läuft im Browser des Empfängers und wandert mit jeder Kopie in das nächste Konto.                                                          | Karten bei der Ausgabe kodieren, keine HTML-Karten zulassen; Content-Security-Policy als zweite Schicht                                                  |
| K-5  | R    | Die Besitzerin bestreitet, einen Satz mit fremden Inhalten geteilt zu haben; jemand anderes bestreitet, ihn kopiert zu haben.                                                       | Erzeugen, Einlösen, Kopieren und Widerrufen protokollieren, mit Konto und Zeit, ohne den Link selbst                                                     |
| K-6  | I    | Links sind erratbar, etwa fortlaufend nummeriert.                                                                                                                                   | Zufallskennung mit mindestens 128 Bit                                                                                                                    |
| K-7  | I    | Mit dem Satz gehen Lernstand und Notizen der Besitzerin mit.                                                                                                                        | eigene Antwort für das Teilen, die nur Frage und Antwort enthält                                                                                         |
| K-8  | I    | Der Link liegt an Orten, an die niemand denkt: Browserverlauf, Serverprotokoll, Vorschau im Chat, Sicherungskopie der Datenbank.                                                    | in der Datenbank nur der Hashwert der Kennung; Kennung im Protokoll kürzen; `Referrer-Policy`; ohne Anmeldung keine Inhalte, auch nicht für die Vorschau |
| K-9  | D    | Ein Link in einem großen Forum führt zu Tausenden Kopien.                                                                                                                           | Kopieren je Konto und Zeit begrenzen                                                                                                                     |
| K-10 | D    | Ein Programm ruft Links massenhaft ab oder probiert sie durch.                                                                                                                      | Anfragen je Konto und Adresse begrenzen; unbekannte und widerrufene Links gleich beantworten                                                             |
| K-11 | E    | Kopieren mit einer geänderten Ziel-Nummer schreibt in ein fremdes Konto.                                                                                                            | Das Ziel ist kein Parameter, sondern immer das angemeldete Konto                                                                                         |
| K-12 | E, D | Jemand ändert die Nummer des Satzes und teilt einen fremden Satz oder widerruft fremde Links.                                                                                       | Bei P1 und P4 prüft der Server, ob der Satz dem angemeldeten Konto gehört                                                                                |
| K-13 | I    | Der Widerruf greift nicht: Ein Zwischenspeicher liefert den Satz weiter aus. Bereits kopierte Sätze bleiben in jedem Fall.                                                          | Gültigkeit bei jedem Abruf prüfen, Antwort nicht zwischenspeichern; beim Widerruf sagen, dass Kopien bleiben                                             |
| K-14 | T    | Im Chat wird der Link durch einen nachgebauten ersetzt, der auf eine falsche Anmeldeseite führt.                                                                                    | liegt außerhalb des Systems: kurze, erkennbare Adresse; Karteo fragt nach dem Öffnen eines Links nie erneut nach dem Passwort, wenn eine Sitzung besteht |

Über die Lösung der Folie hinaus gehen K-2, K-4, K-8, K-10, K-12, K-13 und K-14. Sie stammen aus Zellen der Matrix, die sonst leer geblieben wären. K-12 ist das Gegenstück zu K-11 an einer Stelle, an die man beim Wort „kopieren“ nicht denkt: Wer vergisst, beim **Erzeugen** des Links das Eigentum zu prüfen, hat aus der Teilen-Funktion einen Zugang zu jedem Satz gebaut.

#### Aufgabe 3: Zwei Risiken bewerten und behandeln

Ausgewählt sind zwei, die auf verschiedene Weise zu behandeln sind.

|                               | K-6: Links sind erratbar                                                                                                | K-1: Weitergegebener Link wird genutzt                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Wahrscheinlichkeit**        | **wahrscheinlich**, wenn fortlaufend nummeriert: Eine Schleife über alle Nummern ist eine Zeile                         | **wahrscheinlich:** Links werden weitergeleitet, dafür sind sie da                                                                               |
| **Schaden**                   | **hoch:** nicht ein Satz, sondern alle geteilten Sätze auf einmal, unbemerkt                                            | **gering**, wenn nur Karten geteilt werden (K-7 behoben): Es ist Lernstoff, den jemand ohnehin herausgegeben hat                                 |
| **Risiko (Folie 25)**         | **hoch**                                                                                                                | **mittel**                                                                                                                                       |
| **Behandlung**                | **mindern**, sodass es praktisch entfällt                                                                               | **mindern und den Rest akzeptieren**                                                                                                             |
| **Maßnahme**                  | 128 Bit aus einem kryptographischen Zufallsgenerator, gleiche Antwort für unbekannte, abgelaufene und widerrufene Links | Widerruf, Ablaufdatum voreingestellt auf das Ende des Semesters, Hinweis beim Erzeugen: „Jeder mit diesem Link kann den Satz sehen und kopieren“ |
| **Restrisiko**                | gering: Der Link kann nur noch gefunden werden, nicht erraten (K-1, K-8)                                                | mittel bis gering: Bis zum Widerruf sehen ihn auch Unbefugte, Kopien bleiben                                                                     |
| **Wo die Entscheidung steht** | Akzeptanzkriterium der Story                                                                                            | ADR: „Teilen über Link statt über Einladung einzelner Konten“                                                                                    |

**Zu K-6, warum 128 Bit genügen.** Angenommen, es gibt eine Million gültige Links und jemand prüft eine Milliarde Kennungen je Sekunde, weit mehr, als der Server überhaupt beantwortet. Bis zum ersten Treffer vergehen im Mittel rund 5 Billiarden Jahre (2¹²⁸ ÷ 10⁶ ÷ 10⁹ ÷ 2 Sekunden). Die Begrenzung der Anfragen (K-10) schützt deshalb den Server, nicht die Links.

```java
byte[] zufall = new byte[16];                       // 128 Bit
new SecureRandom().nextBytes(zufall);               // nicht java.util.Random
String kennung = Base64.getUrlEncoder().withoutPadding().encodeToString(zufall);
```

`UUID.randomUUID()` läge mit 122 zufälligen Bits knapp darunter. Das wäre praktisch ebenso sicher, erfüllt die Anforderung aber nicht wörtlich.

**Zu K-1, warum der Rest bleibt.** Vermeiden ließe sich das Risiko, indem die Besitzerin Konten einzeln einlädt. Dann ist es eine andere Funktion: Der Link im Kurs-Forum, für den sie gedacht ist, ginge nicht mehr. Das Risiko gehört zum Nutzen; es wird begrenzt und bewusst getragen. Wer auch private Sätze teilen will, braucht die Einladung als zweite Möglichkeit.

**Negative Akzeptanzkriterien** (Folie 32), so formuliert, dass je ein Test daraus wird:

- Ein widerrufener Link antwortet wie ein unbekannter, auch wenn der Satz noch in einem Browser offen ist.
- Wer nicht angemeldet ist, erfährt über einen gültigen Link nicht einmal den Titel des Satzes.
- Die Antwort auf einen geteilten Satz enthält weder Lernstand noch Notizen.
- Ben kann für Annas Satz keinen Link erzeugen und keinen widerrufen.
- Eine Ziel-Nummer in der Anfrage zum Kopieren bleibt ohne Wirkung.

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

**Der Unterschied zu Karteo** liegt darin, auf welcher Seite der Grenze der eigene Code steht:

|                        | Karteo                                                | StudiCompass                                             |
| ---------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| Eigener Code läuft     | auf dem Server, innerhalb der Grenze                  | im Browser der Person                                    |
| Vor wem schützt er?    | vor jedem Browser; „der Client gehört dem Angreifer“  | vor Dritten, nicht vor der Person selbst                 |
| Wer prüft Rechte?      | der eigene Server                                     | allein Moodle                                            |
| Wertvollstes Geheimnis | der Link, der das System verlässt                     | der Zugriffsschlüssel, der in das System hineinkommt     |
| Schwerste Bedrohung    | fremde Sätze durch eine geänderte Nummer (K-11, K-12) | der Schlüssel geht an eine falsche Moodle-Adresse (B-01) |

**Ergebnis.** Die [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md) nennt 17 Bedrohungen in allen sechs Kategorien, bewertet und behandelt jede und leitet zehn prüfbare Anforderungen ab. Wichtigste Entscheidung: Die Adresse des Moodle wird nicht eingegeben, sondern fest vorgegeben. Damit verschwindet die Eingabe, über die der Schlüssel gestohlen würde. Der frühere Adapter im Archiv war genau so angreifbar, obwohl seine Tests grün waren.

### 1.3 Fragen auf den Folien

#### Wer könnte das System angreifen, und was hätte er davon? (Folie 4)

| Wer                             | Karteo: Was er davon hätte                                                                  | StudiCompass heute                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Studierende                     | fremde Kartensätze; unbegrenzt Karten erzeugen auf Kosten der Betreiber                     | nichts: Jeder sieht dieselben Beispieldaten                          |
| jemand aus dem Umfeld           | Lernstand und Rückstände einer bestimmten Person                                            | Notizen im Browser eines offenen Geräts                              |
| Konkurrenz oder Verlage         | Skripte und Karten in großer Zahl; Belege für Urheberrechtsverstöße                         | nichts: Der Code ist offen unter MIT-Lizenz                          |
| Kriminelle                      | Zugangsdaten, die anderswo auch passen; der Schlüssel zum Sprachmodell lässt sich verkaufen | Reichweite: verändertes JavaScript auf einer Seite, der Leute trauen |
| jemand, der Inhalte lenken will | ein präpariertes Skript, das falsche Karten erzeugt, die dann geteilt werden                | falsche Regeln im Code unterbringen                                  |

Der Nutzen bestimmt den Aufwand, den jemand treibt. Für StudiCompass folgt daraus: Heute lohnt sich nur der Weg über die Auslieferung. Mit echten Daten lohnt sich der Schlüssel.

#### Fünf harmlose Auskünfte (Folie 15)

**Welche Auskunft hat welchen Schritt möglich gemacht?**

| Auskunft                                                  | Für sich                 | Ermöglicht                                                                                 |
| --------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------ |
| 1. Tom Schmidt arbeitet in der Entwicklung                | steht vermutlich im Netz | einen Namen, den alle kennen: „Tom hat mich gebeten …“                                     |
| 2. Er ist im Urlaub                                       | Höflichkeit am Empfang   | Niemand kann ihn fragen. Das ist die wichtigste Auskunft                                   |
| 3. bis Montag                                             | Beiwerk                  | den Zeitdruck und das Fenster: Vorher fällt es nicht auf                                   |
| 4. Robert Jung vertritt ihn                               | Service                  | die Berufung auf jemanden, der zuständig ist: „Robert meint, Sie schicken ihn mir einfach“ |
| 5. Michael gehört zur selben Abteilung und ist gesprächig | Smalltalk                | jemanden, der den Entwurf hat und die Namen wiedererkennt                                  |

Jede Auskunft ist richtig und harmlos. Zusammen ergeben sie eine Geschichte, die nur jemand von innen kennen kann, und genau dieser Schluss ist falsch.

**Was hätte Michael stutzig machen können?** Der Anrufer berief sich auf zwei Personen, aber keine davon hatte sich selbst gemeldet. Robert, der Vertreter, hätte den Entwurf selbst schicken können. Und der Anrufer musste seine Adresse erst nennen, obwohl er angeblich seit Toms Bitte beteiligt war.

**Welche Regel hätte geholfen?** Eine, die ohne Misstrauen gegen Menschen auskommt: _Unveröffentlichtes geht nur an Adressen, die wir schon kennen; bei einer neuen rufen wir die Person zurück, auf die sich jemand beruft._ Robert wäre einen Anruf entfernt gewesen. Wichtig ist, dass die Regel für alle gilt. Dann ist die Rückfrage keine Kränkung, sondern üblich.

**Übertragen auf StudiCompass:** Derselbe Aufbau trägt den Missbrauchsfall in der [Bedrohungsanalyse 3.3](../sicherheit/bedrohungsanalyse.md#33-ausführlich-der-schlüssel-geht-an-eine-falsche-moodle-adresse). Kurs, Dozent und App sind öffentlich bekannt, die Nachricht im Chat klingt nach innen. Deshalb setzt die Maßnahme nicht auf Aufmerksamkeit, sondern nimmt das Eingabefeld weg. Für das Projekt selbst gilt dieselbe Art Regel: Auf `main` kommt Code nur über einen Pull Request mit Freigabe, egal wer darum bittet. Noch ist das eine Vereinbarung und kein Hindernis (Befund S-7).

#### N26: Welche Schutzziele waren verletzt, was wäre aufgefallen? (Folie 17)

| Befund                                                     | Verletzt                         | Wäre vor dem Start aufgefallen an                                                                     |
| ---------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| kein Certificate Pinning; die App zeigte den alten Betrag  | Integrität, Authentizität        | T am Datenfluss App ↔ Server: Was, wenn jemand dazwischen sitzt?                                      |
| Kontakt-Upload ohne Grenze, 68 Mio. Adressen geprüft       | Vertraulichkeit (wer ist Kunde?) | I und D am Prozess „Kontakte abgleichen“: Was, wenn jemand nicht 200, sondern 68 Mio. Kontakte hat?   |
| Überweisung per Sprachassistent ohne gekoppeltes Gerät     | Authentizität, Autorisierung     | S an der zweiten externen Entität: Jeder Weg zu einer Überweisung braucht dieselbe Prüfung            |
| Kartenkennung und Entkopplungs-Link in der Antwort der API | Vertraulichkeit                  | I am Datenfluss Server → App: Welche Felder braucht die App?                                          |
| fünfstelliger SMS-Code, Versuche unbegrenzt                | Authentizität                    | S und D am Prozess „Code prüfen“: 100 000 Möglichkeiten sind ohne Grenze in kurzer Zeit durchprobiert |

Verletzt war am Ende auch die **Verbindlichkeit**: Eine Überweisung, die der Server für echt hält, kann die Kundin kaum bestreiten.

Aufgefallen wären alle fünf, weil jeder an einem Element an der Vertrauensgrenze liegt. Schwerer zu sehen ist die **Kette**: Kennung, Link und Code sind einzeln mittlere Befunde, zusammen übernehmen sie das Konto. STRIDE je Element findet die Glieder; die Kette findet erst, wer einen Missbrauchsfall von Anfang bis Ende durchspielt. Deshalb enthält unsere Bedrohungsanalyse beides.

**Übertragen auf StudiCompass:** „Welche Felder braucht die App?“ ist B-12 (nur benötigte Daten abrufen), die unbegrenzten Versuche entsprechen B-13. Certificate Pinning kann eine Website nicht leisten, das ist ein Mittel nativer Apps; an seine Stelle treten HTTPS, HSTS und eine feste Adresse.

---

## 2 Security II: Schwachstellen im Code und in Abhängigkeiten

> 1. Finden Sie mindestens vier Schwachstellen.
> 2. Ordnen Sie jede einer STRIDE-Kategorie und, wo es passt, einer Kategorie der OWASP Top 10 zu.
> 3. Skizzieren Sie die Korrektur.
> 4. Welche Prüfung hätte die Schwachstelle gefunden: ein Werkzeug in der Pipeline, ein negativer Test oder nur ein Review?
>
> Und dann Ihr eigenes Projekt: Wo liegen in Ihrem Projekt Schlüssel und Passwörter? Wie viele Abhängigkeiten hat es, direkt und indirekt?
> (Security II, Folie 32)

### 2.1 Bezug: Karteo, Suche im Kartensatz

Der Code von Folie 31, „Die Tests sind grün“:

```java
private static final String MODELL_SCHLUESSEL = "sk-live-4f9a2c...";          // (3)

@GetMapping("/api/kartensaetze/{id}/suche")
List<Karte> suche(@PathVariable long id, @RequestParam String q,
                  Principal nutzer) {                                         // (2)
  try {
    String sql = "SELECT * FROM karte WHERE satz_id = " + id
        + " AND frage LIKE '%" + q + "%'";                                    // (1)
    return jdbc.query(sql, KARTE);                                            // (5)
  } catch (DataAccessException e) {
    throw new ResponseStatusException(
        HttpStatus.INTERNAL_SERVER_ERROR, e.getMessage(), e);                 // (4)
  }
}
```

#### Aufgaben 1, 2 und 4: Schwachstellen, Zuordnung, findende Prüfung

| Nr. | Schwachstelle                                                                                                      | STRIDE | OWASP 2025                                                                                        | Gefunden durch                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | **SQL-Injection:** `q` wird Teil des Befehls                                                                       | T, I   | A05 Injection                                                                                     | **Werkzeug:** SAST verfolgt den Weg von `@RequestParam` zu `jdbc.query`; auch Review und negativer Test |
| 2   | **Keine Rechteprüfung:** `nutzer` wird entgegengenommen und nie benutzt. Jedes Konto durchsucht jeden Satz         | I, E   | A01 Broken Access Control                                                                         | **negativer Test oder Review.** Ein Linter meldet höchstens den unbenutzten Parameter                   |
| 3   | **Schlüssel im Quelltext,** für alle lesbar, die das Repository sehen, auch nach dem Löschen                       | S, I   | A07 Authentication Failures (führt CWE-798, fest eingetragene Zugangsdaten)                       | **Werkzeug:** Secret Scanning; `sk-live-` ist ein bekanntes Muster                                      |
| 4   | **Fehlertext der Datenbank geht an den Client**                                                                    | I      | A10 Mishandling of Exceptional Conditions (führt CWE-209, Fehlermeldung mit vertraulichem Inhalt) | **Review,** DAST, negativer Test                                                                        |
| 5   | **Keine Begrenzung:** Eine leere Suche liefert den ganzen Satz, `%` ebenso; `q` darf beliebig lang sein            | D      | keine eindeutige; am ehesten A06 Insecure Design                                                  | **Review,** Lasttest                                                                                    |
| 6   | **Abgewiesene und auffällige Anfragen hinterlassen keine Spur;** auch der Datenbankfehler wird nicht protokolliert | R      | A09 Security Logging and Alerting Failures                                                        | **Review**                                                                                              |

**Die Schwachstellen verstärken sich.** Nachgestellt mit denselben Abfragen in SQLite:

| Eingabe `q`                                             | Was die Datenbank ausführt                      | Ergebnis                                                                                                                |
| ------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `Haus`                                                  | `… AND frage LIKE '%Haus%'`                     | die passende Karte                                                                                                      |
| `'`                                                     | `… LIKE '%'%'`                                  | Syntaxfehler. Durch (4) erfährt die angreifende Person, dass ihre Eingabe im Befehl landet, und oft auch, wie er lautet |
| `' OR 1=1 -- `                                          | `… satz_id = 7 AND frage LIKE '%' OR 1=1 -- %'` | **alle Karten aller Sätze,** weil `AND` stärker bindet als `OR`                                                         |
| `' UNION SELECT id, id, email, passwort FROM konto -- ` | hängt die Tabelle der Konten an                 | **E-Mail-Adressen und Passwort-Hashes** im Feld „Frage“ und „Antwort“                                                   |

Das beantwortet auch, warum die Rechteprüfung allein nicht genügt: Die dritte Zeile umgeht sie, solange (1) offen ist. Und Parameter allein genügen nicht, denn (2) braucht keine Injection, nur eine andere Nummer.

#### Aufgabe 3: Korrektur

```java
@GetMapping("/api/kartensaetze/{id}/suche")
List<KarteAntwort> suche(@PathVariable long id,
                         @RequestParam @Size(min = 2, max = 100) String q,
                         @RequestParam(defaultValue = "0") @Min(0) @Max(1000) int seite,
                         Principal nutzer) {
  Kartensatz satz = saetze.findById(id)
      .filter(s -> s.sichtbarFuer(nutzer))             // (2) vor jeder Abfrage
      .orElseThrow(NichtGefunden::new);                // fremd und unbekannt: dieselbe Antwort, 404
  return karten.suche(satz.id(), q, seite);
}
```

```java
private static final int SEITENGROESSE = 50;

List<KarteAntwort> suche(long satzId, String q, int seite) {
  String sql = """
      SELECT id, frage, antwort FROM karte
      WHERE satz_id = ? AND frage LIKE ? ESCAPE '!'
      ORDER BY id LIMIT ? OFFSET ?""";                 // (1) Befehl steht fest, (5) begrenzt
  return jdbc.query(sql, KARTE_ANTWORT,
      satzId, "%" + alsText(q) + "%", SEITENGROESSE, seite * SEITENGROESSE);
}

/** % und _ sind in LIKE Platzhalter; gesucht wird das Zeichen selbst. */
private static String alsText(String q) {
  return q.replace("!", "!!").replace("%", "!%").replace("_", "!_");
}
```

```java
@ExceptionHandler(DataAccessException.class)
ProblemDetail datenbankfehler(DataAccessException e) {
  String kennung = UUID.randomUUID().toString();
  log.error("Datenbankfehler {}", kennung, e);         // (6) Einzelheiten nur ins Protokoll
  return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR,
      "Die Suche ist gerade nicht möglich. Kennung: " + kennung);   // (4)
}
```

Zu (3), **in dieser Reihenfolge:** Schlüssel beim Anbieter widerrufen, neuen erzeugen und im Geheimnisspeicher ablegen, der Anwendung beim Start als Umgebungsvariable geben, dann erst die Zeile löschen. In dieser Klasse hat er ohnehin nichts zu suchen; die Suche ruft kein Modell auf.

Der Java-Code ist eine Skizze und nicht kompiliert. Die geänderte Abfrage samt Maskierung wurde mit SQLite geprüft: Alle drei Angriffe oben finden nichts mehr, und die Suche nach `%` findet nur Karten, in denen ein Prozentzeichen steht.

**Was an der Korrektur leicht schiefgeht**

- Parameter schützen Werte, keine Spaltennamen. Käme eine Sortierung dazu (`ORDER BY` nach Wahl), bräuchte sie eine Erlaubtliste.
- 403 statt 404 für fremde Sätze wäre ehrlicher, verrät aber, dass es den Satz gibt.
- Eine Prüfung nur in der Oberfläche („fremde Sätze werden nicht angeboten“) wäre keine Korrektur.

#### Die negativen Tests, die gefehlt haben

```java
static final String SUCHE = "/api/kartensaetze/{id}/suche";

@Test void fremderSatzIstNichtAuffindbar() throws Exception {
  mvc.perform(get(SUCHE, ANNAS_SATZ).param("q", "Haus").with(user("ben")))
     .andExpect(status().isNotFound());
}

@Test void eingabeBleibtText() throws Exception {
  mvc.perform(get(SUCHE, ANNAS_SATZ).param("q", "' OR 1=1 -- ").with(user("anna")))
     .andExpect(status().isOk())
     .andExpect(jsonPath("$").isEmpty());
}

@Test void fehlermeldungVerraetNichts() throws Exception {
  given(karten.suche(anyLong(), any(), anyInt()))
      .willThrow(new DataAccessResourceFailureException("SELECT … konto"));
  mvc.perform(get(SUCHE, ANNAS_SATZ).param("q", "Haus").with(user("anna")))
     .andExpect(status().isInternalServerError())
     .andExpect(content().string(not(containsString("SELECT"))));
}
```

#### Was daraus folgt

Werkzeuge finden (1) und (3), weil beide eine Gestalt haben, die man im Text erkennt. (2) hat keine: Es fehlt eine Zeile, und kein Werkzeug weiß, dass sie da sein müsste. Nur die Anforderung sagt es.

**Bei StudiCompass zeigte sich dasselbe.** CodeQL fand einen falschen Vergleich von Adressen in einem neuen Test. Die frei eingebbare Moodle-Adresse im archivierten Adapter, die viel schwerer wiegt, fand es nicht und konnte es nicht: Der Code tut dort genau, was er soll.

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

### 2.4 Fragen auf den Folien

#### Wer ist für die Sicherheit fremder Bibliotheken verantwortlich? (Folie 4)

**Wer die Anwendung ausliefert.** Die Lizenzen sagen es ausdrücklich: Unter MIT, ISC oder Apache 2.0 wird Software ohne Gewähr überlassen, und 132 unserer 151 Laufzeit-Pakete stehen unter MIT. Wer ein Paket veröffentlicht, schuldet uns nichts; wir schulden den Nutzenden eine Anwendung, die sie nicht schädigt. Für kommerzielle Produkte schreibt das der Cyber Resilience Act fest.

Verantwortlich heißt nicht, allen Code zu lesen. Es heißt: wissen, was drin ist (Stückliste), erfahren, wenn etwas bekannt wird (Alerts), zügig aktualisieren können (grüne Tests) und wenig einbauen. Und wer von einem Paket lebt, sollte überlegen, was er zurückgibt; das ist der eigentliche Punkt des Bildes auf der Folie.

#### Alle Tests des Endpunkts sind grün. Warum findet keiner diese Lücke? (Folie 13)

Weil die Tests aus der Anforderung entstanden sind, und die sagt nur, was gehen soll: „Besitzerin lädt ihren Satz.“ Jeder Test meldet die richtige Person an und fragt nach ihrem eigenen Satz. Das Verbotene kommt darin nicht vor, und auch die **Überdeckung hilft nicht:** Sie misst ausgeführte Zeilen, und die fehlende Prüfung ist keine Zeile. Selbst 100 % und ein Mutationstest blieben still, denn es gibt nichts zu verändern.

Gefunden wird sie nur mit einem **negativen** Kriterium („Ben bekommt Annas Satz nicht“), und das entsteht aus der Bedrohungsanalyse.

**Bei StudiCompass:** Der Befund S-9 ist die kleine Fassung davon. Alle Tests für eigene Termine waren grün, weil alle mit echten Daten arbeiteten. Erst der Test „Tag, den es nicht gibt“ zeigte, dass ein veränderter Speicher den 29.02.2027 einschleusen konnte und Chrome daraus still den 1. März machte.

#### Log4Shell: Wie hätten Sie am Tag der Veröffentlichung herausgefunden, ob Karteo betroffen ist? (Folie 20)

1. **Ist es dabei?** Den Abhängigkeitsbaum fragen, nicht die Projektdatei, denn Log4j kommt meist indirekt: `mvn dependency:tree -Dincludes=org.apache.logging.log4j`.
2. **Im ausgelieferten Stand?** Auf dem Server läuft vielleicht eine andere Version als im Repository. Hier hilft die Stückliste, die beim Ausliefern erzeugt wurde. Ohne sie bleibt nur, in den Archiven auf dem Server nach `JndiLookup.class` zu suchen.
3. **Welches Teil davon?** Verwundbar war `log4j-core`. Baut Karteo auf Spring Boot, wie der Code der Folien nahelegt, protokolliert es ab Werk mit Logback und enthält nur `log4j-api` und eine Brücke; dann wäre es nicht betroffen.
4. **Und die anderen?** Datenbank, Suchserver, Überwachung: Sie stehen in keiner Projektdatei, laufen aber auch.

Bis alles geklärt ist: ausgehende Verbindungen des Servers sperren. Das hätte das Nachladen verhindert.

**Bei StudiCompass** beantworten `npm ls`, die Stückliste aus der CI und `npm audit` dieselbe Frage in Sekunden. Geübt wurde es unfreiwillig: Die Vite-Lücke vom 16.12.2026 fiel in die Arbeit an dieser Übung ([Sicherheitskonzept 6.2](../sicherheit/sicherheitskonzept.md#62-die-log4shell-frage)).

#### Prompt Injection: Was bedeutet das für beide Projekte? (Folien 26 bis 28)

**Karteo** kann sie nicht ganz verhindern, weil das hochgeladene Skript Daten und Anweisungen in einem Text liefert. Es kann den Schaden begrenzen: Das Modell bekommt nur das Skript derselben Person, keine Werkzeuge und keine fremden Daten, seine Antwort wird gegen ein Format geprüft und als Text angezeigt, und vor dem **Teilen** bestätigt ein Mensch die Karten. Der letzte Punkt zählt, weil erst das Teilen aus einer falschen Karte ein Problem für andere macht (K-4).

**StudiCompass** hat kein Sprachmodell. Welche Risiken der OWASP-Liste 2026 mit einem dazukämen und unter welchen Bedingungen es vertretbar wäre, steht im [Sicherheitskonzept 8](../sicherheit/sicherheitskonzept.md#8-assistent-und-sprachmodelle).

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
