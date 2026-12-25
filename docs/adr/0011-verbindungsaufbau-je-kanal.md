# ADR 0011: Eigenes Interface für den Verbindungsaufbau

**Status:** abgelehnt (25.12.2026), vorgeschlagen am 22.12.2026. Es wird kein echter Kanal angebunden, damit gibt es für das Interface keinen Nutzer. Die Lücke in [ADR 0001](0001-service-interface-je-kanal.md) bleibt beschrieben.

## Kontext

Nach ADR 0001 hat jeder Kanal ein Interface mit `load()`. Der Versuch, Moodle anzubinden (Branch `archive/v1.1.0`, PR #53), zeigte eine Lücke: Ein echter Kanal muss vor dem Laden verbunden werden, die Verbindung kann ablaufen, und die Person kann sie trennen. `load()` kennt nur „geladen“ oder „Fehler“. Schlüssel, Wechsel der Quelle und Moodle-eigene Fehler landeten deshalb im Store: rund 100 geänderte Zeilen und ein Import aus dem Adapter.

Kräfte:

- **Änderbarkeit (QZ-4):** Ein neuer Kanal soll den Store nicht ändern.
- **Verschiedene Kanäle:** Moodle braucht einen Schlüssel, die Website gar keinen Zugang, bei POS ist die Schnittstelle offen.
- **Einfachheit:** Im Prototyp gibt es keinen echten Kanal; jede Vorarbeit ist heute ungenutzt.
- **Vertraulichkeit:** Der Schlüssel darf nicht in den gespeicherten Zustand geraten ([ADR 0010](0010-moodle-schluessel.md)).

### Betrachtete Optionen

1. **`load()` um Parameter erweitern,** etwa `load(credentials)`. Wenig Code, aber jeder Aufrufer und damit der Store müsste den Zugang kennen.
2. **Verbindungsaufbau im Store lassen,** wie im Moodle-Versuch. Kein neues Interface, aber jeder Kanal ändert den Store.
3. **Ein zweites, optionales Interface je Kanal** für Verbinden, Trennen und den Stand der Verbindung, mit gemeinsamen Fehlerarten.

## Entscheidung

Wir führen `ChannelConnection` nicht ein, weil wir weder Moodle noch die Hochschul-Mail anbinden (25.12.2026):

- **Moodle:** Der Zugang hängt an der Hochschule, die Gründe stehen in [ADR 0010](0010-moodle-schluessel.md#ablehnung-25122026).
- **Hochschul-Mail:** Das Postfach ist über IMAP erreichbar, das ein Browser nicht spricht, und die Anmeldung braucht das [normale Passwort des Hochschul-Kontos](https://www.cit.hs-mannheim.de/service/e-mail-dienste-kalender/studierende-mailclients/smartphone.html). Öffentlich betrieben müsste ein Server von StudiCompass die Passwörter anderer annehmen. Die [Benutzerordnung der Campus IT](https://www.cit.hs-mannheim.de/campus-it/verwaltungs-und-benutzerordnung.html) verlangt, Passwörter vor anderen geheim zu halten, und untersagt automatische Weiterleitungen (§ 7 Abs. 2). Die lokale Brücke in `archive/v1.1.0` umgeht das, nützt aber nur, wer die App selbst startet.

Ein Interface ohne Implementierung wäre Vorarbeit auf Verdacht, gestützt auf einen einzigen Versuch.

**Der Vorschlag vom 22.12.2026** war Option 3: Ein Kanal, der einen Zugang braucht, implementiert neben seinem Service-Interface ein Interface `ChannelConnection` mit `connect(credentials)`, `disconnect()` und einem Stand (`disconnected`, `connected`, `expired`). Der Zugang bleibt in der Implementierung des Kanals. Fehler übersetzt sie in Fehlerarten, die für alle Kanäle gelten.

## Konsequenzen

**Der Ablehnung**

- Kein ungenutzter Code. Alle Kanäle bleiben bei `load()` und Beispieldaten.
- Wer später einen echten Kanal anbindet, muss den Verbindungsaufbau zuerst entscheiden; dieser ADR ist dafür der Ausgangspunkt. QZ-4 bleibt bis dahin nur teilweise belegt ([ADR 0001, Erfahrungen](0001-service-interface-je-kanal.md#erfahrungen)).

**Des Vorschlags, wäre er umgesetzt worden**

**Positiv**

- Der Store kennt nur den Stand der Verbindung, keinen Schlüssel und keine Fehlerklasse eines bestimmten Kanals.
- Kanäle ohne Zugang, etwa die Website, bleiben bei `load()`.

**Negativ**

- Ein weiteres Interface und ein weiterer Zustand je Kanal, die getestet werden müssen.
- Der Entwurf stützt sich auf einen einzigen Versuch. Für POS und Mail kann er sich als unpassend erweisen.
- Teilergebnisse und schrittweises Laden löst er nicht.

## Überprüfen, wenn

- doch ein echter Kanal angebunden werden soll;
- der zweite echte Kanal angebunden wird und seine Anmeldung nicht in dieses Muster passt;
- die Hochschule eine Anmeldung über Single Sign-on anbietet, die für mehrere Kanäle gilt.
