# ADR 0009: Sicherheits-Header und eine strenge Content-Security-Policy für alle Seiten

**Status:** angenommen (18.12.2026). Anlass: Befund aus der Beschäftigung mit Block 05 Security der Vorlesung („Secure by Default“, Security II). Die Produktion sendete als Sicherheits-Header nur `Strict-Transport-Security`, und den setzt Vercel von sich aus.

## Kontext

StudiCompass ist eine statische Website ohne Server und ohne Konten ([ADR 0004](0004-kein-eigenes-backend.md)). Was eine Person einträgt, liegt im `localStorage` ihres Browsers. Skript, das auf der Seite läuft, kann diesen Speicher lesen und ändern. React maskiert jeden Text, den es darstellt, und Links werden nur mit `http` und `https` gespeichert (`src/lib/url.ts`). Das ist **eine** Schutzschicht: Ein Fehler in einer Komponente, in einer der rund 150 Laufzeit-Abhängigkeiten oder in einer künftigen Anbindung hätte keinen zweiten Schutz hinter sich.

Kräfte:

- **Vertraulichkeit (QS-5):** Keine Daten an fremde Server. Bisher ist das eine Zusage, die ein Systemtest auf dem Kernflow prüft, aber nichts, was der Browser durchsetzt.
- **Gestaffelte Abwehr und Secure by Default** (Security II): Eine zweite Schicht soll greifen, wenn die erste versagt, und ohne dass jemand daran denkt.
- **Kein Server:** Header kann nur die Auslieferung setzen. Vercel liest sie aus `vercel.json`.
- **Folien im selben Deployment:** Unter `/praesentation/` liegen reveal.js-Folien. Sie betten die App als `<iframe>` ein. Die Referentenansicht von reveal.js öffnet ein leeres Fenster und schreibt eine Seite mit einem Inline-Skript hinein; dieses Fenster erbt die Policy der Folien.
- **Inline-Styles der Bibliotheken:** Radix UI, der Toaster und die Diagramm-Komponente fügen zur Laufzeit `<style>`-Elemente ein.
- **Testbarkeit (QZ-5):** Eine Policy, die nur in der Produktion gilt, bricht dort auch zuerst. Lokal und in CI muss dieselbe gelten.

### Betrachtete Optionen

1. **Nichts ändern.** React maskiert; das Risiko ist bei erfundenen Daten klein. Bleibt bei einer Schutzschicht und wäre vor jeder Anbindung nachzuholen.
2. **Policy als `<meta>`-Element in `index.html`.** Braucht keinen Hoster und war im früheren Stand `archive/v1.1.0` so gebaut. `frame-ancestors` wirkt in einem `<meta>` aber nicht, andere Header fehlen weiter, und die Folien bräuchten eine eigene Fassung.
3. **Header in `vercel.json`, für die Folien eine schwächere Regel** (`script-src 'unsafe-inline'` unter `/praesentation/`). Einfach, aber `vercel.json` leitet unbekannte Pfade auf die App um. Unter `/praesentation/irgendwas` liefe dann die App mit der schwachen Policy, auf derselben Herkunft und mit demselben `localStorage`.
4. **Header in `vercel.json`, eine Policy für alle Pfade, das eine Inline-Skript per SHA-256-Hash erlaubt.** Der Hash muss bei einem Update von reveal.js angepasst werden.

## Entscheidung

Wir senden für **alle** Pfade dieselben Header und legen sie einmal in [`vercel.json`](../../vercel.json) fest (Option 4):

| Header                    | Wert                                                         | Wirkung                                                                                  |
| ------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `Content-Security-Policy` | `default-src 'self'`                                         | alles, was nicht genannt ist, nur von der eigenen Herkunft                               |
|                           | `script-src 'self' 'sha256-…'`                               | keine Inline-Skripte, kein `eval`; einzige Ausnahme ist die Referentenansicht            |
|                           | `style-src 'self' 'unsafe-inline'`                           | Inline-Styles erlaubt (akzeptiertes Restrisiko, siehe unten)                             |
|                           | `img-src 'self' data:`, `font-src 'self' data:`              | `data:` für Symbole von reveal.js und kleine Schriftteile, die Vite in das CSS einbettet |
|                           | `connect-src 'self'`                                         | der Browser verweigert Anfragen an fremde Server                                         |
|                           | `object-src 'none'`, `base-uri 'none'`, `form-action 'self'` | keine Plugins, keine umgebogenen relativen Adressen, keine Formulare nach außen          |
|                           | `frame-ancestors 'self'`                                     | nur die eigenen Folien dürfen die App einbetten (Schutz vor Clickjacking)                |
| `X-Content-Type-Options`  | `nosniff`                                                    | der Browser rät keine Dateitypen                                                         |
| `Referrer-Policy`         | `no-referrer`                                                | verlinkte Seiten erfahren nicht, welches Modul offen war                                 |
| `Permissions-Policy`      | Kamera, Mikrofon, Standort, Zahlung und USB gesperrt         | die App braucht keine dieser Schnittstellen                                              |

`vite preview` liest dieselbe Datei (`productionHeaders()` in [`vite.config.ts`](../../vite.config.ts)), damit alle Systemtests unter der Policy der Produktion laufen. Enthält `vercel.json` einmal mehr als eine Regel, bricht der Build ab, statt still eine falsche zu testen. Der Entwicklungsserver sendet die Header nicht, weil das Nachladen von Vite Inline-Skripte braucht.

## Konsequenzen

**Positiv**

- QS-5 ist nicht mehr nur geprüft, sondern durchgesetzt: Ein Aufruf an einen fremden Server scheitert im Browser, gleich welcher Code ihn auslöst.
- Eine zweite Schicht hinter der Maskierung von React: Eingeschleustes Inline-Skript, Ereignis-Attribute und `eval` laufen nicht.
- Jeder Systemtest prüft die Policy mit; `e2e/security.e2e.ts` prüft zusätzlich alle Bereiche auf Verletzungen und greift selbst an. Ohne CSP oder mit gelockerter CSP werden diese Tests rot (am 18.12.2026 als Gegenprobe ausgeführt).
- Eine künftige Anbindung muss ihre Adresse in `connect-src` eintragen. Damit steht jede neue Vertrauensgrenze in einem Pull Request.

**Negativ**

- Eine neue Bibliothek, die Inline-Skripte oder fremde Adressen braucht, funktioniert in der Produktion nicht, obwohl sie unter `npm run dev` läuft. Auffallen muss das in `npm run e2e`.
- Der Hash hängt am Wortlaut des Skripts in `public/praesentation/vendor/reveal/plugin/notes.mjs`. Nach einem Update von reveal.js ist er neu zu berechnen; der Test der Referentenansicht wird sonst rot und nennt den Hash in der Konsole.
- In Vercel-Previews blockiert die Policy die eingeblendete Werkzeugleiste von Vercel (fremdes Skript). Auf die Seite selbst hat das keine Wirkung.

**Akzeptierte Restrisiken**

- `style-src 'unsafe-inline'`: Eingeschleuste Styles könnten Inhalte verdecken oder umgestalten, aber kein Skript ausführen und wegen `img-src` und `font-src` nichts nach außen laden. Ohne die Ausnahme fehlen Styles von Radix, Toaster und Diagrammen.
- `frame-ancestors 'self'` statt `'none'`, weil die Folien die App zeigen. Wer Seiten der eigenen Herkunft ausliefern kann, hat die Website ohnehin übernommen.
- Die Policy schützt nicht vor Code, der als Abhängigkeit in das eigene Bundle gelangt: Er läuft mit `'self'`. Dagegen helfen nur Auswahl, Prüfung und Aktualisierung der Abhängigkeiten.

## Überprüfen, wenn

- ein Kanal echt angebunden wird: `connect-src` um genau dessen Adresse erweitern, keine Platzhalter
- Radix UI und der Toaster ohne eingefügte `<style>`-Elemente auskommen oder eine Nonce annehmen: dann `'unsafe-inline'` streichen
- die Website nicht mehr auf Vercel liegt: Header in die Konfiguration des neuen Hosters übertragen
- reveal.js aktualisiert wird oder die Folien entfallen: Hash anpassen oder entfernen

## Bezug

- Code: [`vercel.json`](../../vercel.json), [`vite.config.ts`](../../vite.config.ts) (`productionHeaders`), [`src/lib/url.ts`](../../src/lib/url.ts)
- Tests: [`e2e/security.e2e.ts`](../../e2e/security.e2e.ts) (Header, keine Verletzung auf allen Bereichen, Angriffsversuche, Referentenansicht), [`src/architecture.test.ts`](../../src/architecture.test.ts) (kein Text wird zu Markup oder Code, keine Netzwerkaufrufe)
- Dokumentation: [Testkonzept, Abschnitt 3](../testkonzept.md#3-teststufen), [technische Dokumentation](../TECHNIK.md#sicherheits-header)
