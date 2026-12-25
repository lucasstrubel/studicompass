# ADR 0010: Moodle-Schlüssel nur im Arbeitsspeicher, nur lesend, feste Adresse

**Status:** abgelehnt (25.12.2026), vorgeschlagen am 18.12.2026. StudiCompass wird nicht an Moodle angebunden; der Kanal bleibt bei Beispieldaten. Warum, steht unter [Ablehnung](#ablehnung-25122026). Der Vorschlag bleibt erhalten, weil er zeigt, unter welchen Bedingungen eine Anbindung vertretbar gewesen wäre. Anlass war die [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md).

## Kontext

Von den vier Kanälen ist Moodle der einzige, den der Browser ohne eigenen Server erreichen kann: Die Web Services antworten auf Anfragen fremder Herkunft ([Bedrohungsanalyse, Annahme A2](../sicherheit/bedrohungsanalyse.md#15-annahmen)). Ein früherer Adapter in `archive/v1.1.0` hat das gegen eine eigene Sandbox gezeigt. Wie Studierende an einen Zugriffsschlüssel kommen, war in der ersten Fassung falsch beschrieben, siehe [Korrektur](#korrektur-25122026).

Kräfte:

- **Nutzen:** Fristen und Ankündigungen aus dem echten Moodle sind der Kern der Idee, Kanäle zu bündeln.
- **Vertraulichkeit (QS-5):** Der Schlüssel öffnet Moodle im Namen der Person. Bisher verlässt kein Datum den Browser, und die Content-Security-Policy setzt das durch ([ADR 0009](0009-sicherheits-header-und-csp.md)).
- **Rechte:** Der Dienst der Moodle-App, für den Moodle Studierenden Schlüssel ausstellt, umfasst auch schreibende Funktionen. Einen rein lesenden Dienst kann nur die Hochschule einrichten.
- **Kein Server ([ADR 0004](0004-kein-eigenes-backend.md)):** Es gibt keinen Ort, an dem ein Schlüssel sicherer läge als im Browser der Person. Ein Server mit den Schlüsseln aller wäre außerdem das lohnendere Ziel.
- **Bequemlichkeit:** Ein gespeicherter Schlüssel erspart die erneute Eingabe nach jedem Neuladen. Eine freie Adresse macht die App für andere Hochschulen nutzbar.

### Betrachtete Optionen

**Wo liegt der Schlüssel?**

1. **Arbeitsspeicher der geöffneten Seite.** Weg nach Neuladen; für die nächste Person am Gerät nicht auffindbar.
2. **`localStorage`.** Bequem, aber dauerhaft lesbar für jedes Skript derselben Herkunft und jede Person am Gerät.
3. **Eigener Server mit Sitzung.** Der Schlüssel verlässt den Browser; Betrieb, Löschkonzept und Haftung kommen hinzu.

**Wohin geht er?**

4. **Feste Adresse im Code.** Keine Eingabe, enge Policy; nur eine Hochschule.
5. **Freie Adresse.** Für jedes Moodle nutzbar; lässt sich zum Diebstahl des Schlüssels nutzen ([B-01](../sicherheit/bedrohungsanalyse.md#33-ausführlich-der-schlüssel-geht-an-eine-falsche-moodle-adresse)).

**Was darf die App damit tun?**

6. **Nur lesen, über eine feste Liste von Funktionen.**
7. **Auch schreiben**, etwa eigene Einträge in den privaten Dateien in Moodle sichern, wie im Archiv.

## Entscheidung

Wir binden Moodle nicht an.

### Ablehnung (25.12.2026)

- **Die Voraussetzung liegt nicht in unserer Hand.** Ob die Web Services für Studierende offen sind und ob es einen nur lesenden Dienst geben kann, entscheidet die Hochschule. Wir haben sie nicht gefragt: Der Aufwand und die ungewisse Antwort stehen in keinem Verhältnis zum Nutzen für einen Prototyp, dessen Entwicklung endet.
- **Der Zugang ist heikler als angenommen.** Ohne Freischaltung durch die Hochschule führt der Weg zum Schlüssel über das Hochschul-Passwort oder die Anmeldung der Moodle-App (Korrektur unten). Ein Passwort fragt StudiCompass nicht ab.
- **Echte Daten brächten Pflichten mit.** Datenschutz und Verantwortung wären vorher zu klären ([Sicherheitskonzept 11](../sicherheit/sicherheitskonzept.md#11-datenschutz-und-grenzen)).
- **Der Prototyp braucht die Anbindung nicht.** Er zeigt die Idee, Kanäle zu bündeln, mit Beispieldaten, und wer ihn ansieht, hat meist keinen Zugang zum Moodle der Hochschule.

Warum auch die Hochschul-Mail nicht angebunden wird, steht in [ADR 0011](0011-verbindungsaufbau-je-kanal.md#entscheidung).

### Korrektur (25.12.2026)

Die erste Fassung nahm an, jede angemeldete Person könne sich im Nutzerprofil unter „Sicherheitsschlüssel“ einen Schlüssel erzeugen. Im Auslieferungszustand von Moodle 4.5 stimmt das nicht:

- Die Seite zeigt Schlüssel für Web Services nur mit dem Recht `moodle/webservice:createtoken` ([`user/managetoken.php`](https://github.com/moodle/moodle/blob/MOODLE_405_STABLE/user/managetoken.php)). Voreingestellt hat es nur die Rolle Manager ([`lib/db/access.php`](https://github.com/moodle/moodle/blob/MOODLE_405_STABLE/lib/db/access.php)).
- Studierende haben das Recht `moodle/webservice:createmobiletoken`. Damit stellt Moodle einen Schlüssel für den Dienst der Moodle-App aus, aber nur über `login/token.php` mit Benutzername und Passwort oder über die Anmeldung der App im Browser.
- Aufgefallen war das nicht, weil die Sandbox im Archiv allen das fehlende Recht gibt ([`seed.php`](https://github.com/lucasstrubel/studicompass/blob/archive/v1.1.0/infra/moodle/seed/seed.php)). Der Versuch dort zeigt also, dass der Adapter funktioniert, nicht, dass Studierende ihn an einem Hochschul-Moodle verbinden könnten.

### Der Vorschlag vom 18.12.2026

Wir würden Moodle nur unter diesen Bedingungen anbinden (Optionen 1, 4 und 6):

- Der Schlüssel liegt ausschließlich in einer Variablen des Stores, nicht im Zustand, nicht im `localStorage`. Neuladen oder „Moodle trennen“ verwirft ihn.
- Die Adresse des Moodle ist eine Konstante mit `https`. `connect-src` nennt genau diese Adresse.
- Der Client kennt sechs lesende Funktionen und weist jede andere ab, bevor eine Anfrage entsteht.
- Kursdaten werden nicht gespeichert. Noten, Teilnehmende und Nachrichten werden nicht abgerufen.

Einzelheiten und Tests stehen als Anforderungen SA-1 bis SA-10 in der [Bedrohungsanalyse, Abschnitt 3.4](../sicherheit/bedrohungsanalyse.md#34-sicherheitsanforderungen).

**Vor der Annahme wäre zu klären gewesen, nur durch die Hochschule:**

1. Sind die Web Services für Studierende eingeschaltet, dürfen sie sich einen Schlüssel erzeugen, und ist die Nutzung durch eine studentische Website erwünscht?
2. Kann sie einen eigenen, nur lesenden Dienst für StudiCompass einrichten (Risiken B-07 und B-16)?
3. Wer ist für die Verarbeitung der Daten verantwortlich, und welche Information brauchen die Studierenden?

## Konsequenzen

**Der Ablehnung**

- Kein Schlüssel, keine echten Studiendaten, keine weitere Adresse in `connect-src`; ADR 0004 und ADR 0009 gelten unverändert.
- Dass Studierende ihre echten Fristen gebündelt sehen, bleibt unbelegt. Das ist die größte Lücke zwischen Prototyp und Produkt.
- `MoodleService` bleibt als Naht erhalten; der Adapter im Archiv wird nicht übernommen.

**Des Vorschlags, wäre er umgesetzt worden**

**Positiv**

- Die schwerste Bedrohung (B-01) entfällt durch Weglassen, nicht durch eine weitere Prüfung.
- Die Policy bleibt eng. `connect-src` wächst um eine Adresse statt auf „alles mit `http` oder `https`“ wie im Archiv.
- Ein gestohlenes oder geteiltes Gerät verrät keinen Schlüssel, sobald die Seite geschlossen ist.
- Kein Server, kein gemeinsamer Bestand an Schlüsseln oder Daten.

**Negativ**

- Nach jedem Neuladen ist der Schlüssel erneut einzugeben. Das ist unbequem und könnte dazu verleiten, ihn in eine Notiz zu kopieren; die App weist beim Verbinden darauf hin.
- StudiCompass funktioniert mit genau einem Moodle. Zieht es um, braucht es einen neuen Stand.
- Das Sichern eigener Einträge in Moodle aus `archive/v1.1.0` entfällt.

**Akzeptierte Restrisiken**

- **B-02:** Eine nachgebaute Website kann weiter nach dem Schlüssel fragen. Solange Studierende ihn von Hand übertragen, lässt sich das nicht verhindern, nur begrenzen: Er ist befristet. Selbst zurücksetzen können Studierende ihn nur, wenn die Hochschule ihnen die Seite „Sicherheitsschlüssel“ freischaltet.
- **B-07 und B-16:** Bis die Hochschule einen lesenden Dienst einrichtet, darf der Schlüssel mehr, als die App braucht, und Moodle kann ihre Abrufe nicht von denen der Moodle-App unterscheiden.

**Neutral**

- Das Interface `MoodleService` ändert sich nicht. Für Store und Oberfläche ist es gleich, ob Mock oder Adapter antwortet ([ADR 0001](0001-service-interface-je-kanal.md)).

## Überprüfen, wenn

- StudiCompass über den Prototyp hinaus betrieben werden soll und die Hochschule mitwirkt
- die Hochschule eine Anmeldung über ihr Single Sign-on anbietet: Dann entfallen Schlüssel und damit B-01, B-02, B-09 und B-16, und ADR 0004 ist neu zu bewerten
- die App etwas in Moodle schreiben soll
- eine zweite Hochschule dazukommt: Erlaubtliste statt einer Konstanten

## Bezug

- Sicherheit: [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md), [Sicherheitskonzept](../sicherheit/sicherheitskonzept.md)
- Code heute: [`src/services/types.ts`](../../src/services/types.ts) (`MoodleService`), [`vercel.json`](../../vercel.json) (`connect-src`)
- Früherer Stand: [`src/services/moodle/`](https://github.com/lucasstrubel/studicompass/tree/archive/v1.1.0/src/services/moodle) auf `archive/v1.1.0`
- Vorlesung: Security I (Risiken behandeln, Folie 25), Security II (Entwurfsprinzipien, Folie 8; Geheimnisse, Folien 18 und 19)
