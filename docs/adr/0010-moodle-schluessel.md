# ADR 0010: Moodle-Schlüssel nur im Arbeitsspeicher, nur lesend, feste Adresse

**Status:** vorgeschlagen (18.12.2026). Auf `main` gibt es keine Anbindung an Moodle. Dieser ADR hält fest, unter welchen Bedingungen eine gebaut werden dürfte. Anlass ist die [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md); angenommen wird er frühestens, wenn die Hochschule die offenen Fragen unten beantwortet hat.

## Kontext

Von den vier Kanälen ist Moodle der einzige, den der Browser ohne eigenen Server erreichen kann: Die Web Services antworten auf Anfragen fremder Herkunft, und jede angemeldete Person kann sich einen Zugriffsschlüssel erzeugen ([Bedrohungsanalyse, Annahme A2](../sicherheit/bedrohungsanalyse.md#15-annahmen)). Ein früherer Adapter in `archive/v1.1.0` hat das gegen eine eigene Sandbox gezeigt.

Kräfte:

- **Nutzen:** Fristen und Ankündigungen aus dem echten Moodle sind der Kern der Idee, Kanäle zu bündeln.
- **Vertraulichkeit (QS-5):** Der Schlüssel öffnet Moodle im Namen der Person. Bisher verlässt kein Datum den Browser, und die Content-Security-Policy setzt das durch ([ADR 0009](0009-sicherheits-header-und-csp.md)).
- **Rechte:** Der Dienst der Moodle-App, für den Studierende Schlüssel erzeugen können, umfasst auch schreibende Funktionen. Einen rein lesenden Dienst kann nur die Hochschule einrichten.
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

Wir würden Moodle nur unter diesen Bedingungen anbinden (Optionen 1, 4 und 6):

- Der Schlüssel liegt ausschließlich in einer Variablen des Stores, nicht im Zustand, nicht im `localStorage`. Neuladen oder „Moodle trennen“ verwirft ihn.
- Die Adresse des Moodle ist eine Konstante mit `https`. `connect-src` nennt genau diese Adresse.
- Der Client kennt sechs lesende Funktionen und weist jede andere ab, bevor eine Anfrage entsteht.
- Kursdaten werden nicht gespeichert. Noten, Teilnehmende und Nachrichten werden nicht abgerufen.

Einzelheiten und Tests stehen als Anforderungen SA-1 bis SA-10 in der [Bedrohungsanalyse, Abschnitt 3.4](../sicherheit/bedrohungsanalyse.md#34-sicherheitsanforderungen).

**Vor der Annahme zu klären, nur durch die Hochschule:**

1. Sind die Web Services für Studierende eingeschaltet, und ist die Nutzung durch eine studentische Website erwünscht?
2. Kann sie einen eigenen, nur lesenden Dienst für StudiCompass einrichten (Risiken B-07 und B-16)?
3. Wer ist für die Verarbeitung der Daten verantwortlich, und welche Information brauchen die Studierenden?

## Konsequenzen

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

- **B-02:** Eine nachgebaute Website kann weiter nach dem Schlüssel fragen. Solange Studierende ihn von Hand übertragen, lässt sich das nicht verhindern, nur begrenzen: Er ist befristet und in Moodle zurücksetzbar.
- **B-07 und B-16:** Bis die Hochschule einen lesenden Dienst einrichtet, darf der Schlüssel mehr, als die App braucht, und Moodle kann ihre Abrufe nicht von denen der Moodle-App unterscheiden.

**Neutral**

- Das Interface `MoodleService` ändert sich nicht. Für Store und Oberfläche ist es gleich, ob Mock oder Adapter antwortet ([ADR 0001](0001-service-interface-je-kanal.md)).

## Überprüfen, wenn

- die Hochschule eine Anmeldung über ihr Single Sign-on anbietet: Dann entfallen Schlüssel und damit B-01, B-02, B-09 und B-16, und ADR 0004 ist neu zu bewerten
- die App etwas in Moodle schreiben soll
- eine zweite Hochschule dazukommt: Erlaubtliste statt einer Konstanten

## Bezug

- Sicherheit: [Bedrohungsanalyse](../sicherheit/bedrohungsanalyse.md), [Sicherheitskonzept](../sicherheit/sicherheitskonzept.md)
- Code heute: [`src/services/types.ts`](../../src/services/types.ts) (`MoodleService`), [`vercel.json`](../../vercel.json) (`connect-src`)
- Früherer Stand: [`src/services/moodle/`](https://github.com/lucasstrubel/studicompass/tree/archive/v1.1.0/src/services/moodle) auf `archive/v1.1.0`
- Vorlesung: Security I (Risiken behandeln, Folie 25), Security II (Entwurfsprinzipien, Folie 8; Geheimnisse, Folien 18 und 19)
