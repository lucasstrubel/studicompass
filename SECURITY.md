# Sicherheit

## Eine Schwachstelle melden

Bitte melde Schwachstellen **nicht** als öffentliches Issue, sondern über die [private Sicherheitsmeldung auf GitHub](https://github.com/lucasstrubel/studicompass/security/advisories/new) (Reiter „Security“, „Report a vulnerability“). Nötig ist nur ein GitHub-Konto.

Hilfreich sind: betroffene Seite oder Datei, Schritte zum Nachstellen, mögliche Folge und, falls bekannt, ein Vorschlag zur Behebung.

_Please report vulnerabilities privately through the link above, in German or English._

## Was danach passiert

StudiCompass ist ein Lehrprojekt, das eine Person in ihrer Freizeit pflegt. Feste Fristen gibt es deshalb nicht; angestrebt sind eine Antwort innerhalb einer Woche und eine Veröffentlichung erst, wenn die Lücke behoben ist (koordinierte Offenlegung). Wer meldet, wird auf Wunsch genannt.

## Was betroffen sein kann

Gepflegt wird nur der Stand auf `main` und damit die Website unter <https://studicompass-six.vercel.app>. Ältere Tags und der Branch `archive/v1.1.0` werden nicht mehr aktualisiert.

- **Von Interesse:** ausführbarer Code über Eingaben oder gespeicherte Daten, Umgehung der Content-Security-Policy, Daten, die den Browser verlassen, manipulierte Abhängigkeiten oder Workflows.
- **Bekannt und akzeptiert:** Wer Zugriff auf das Gerät hat, kann die lokal gespeicherten Einträge lesen und ändern. Die App hat keine Konten und keinen Server; alle Hochschuldaten sind erfunden.

Welche Sicherheits-Header die Website sendet und welche Restrisiken dabei akzeptiert sind, steht in [ADR 0009](docs/adr/0009-sicherheits-header-und-csp.md). Schutzbedarf, Lieferkette und Prüfungen beschreibt das [Sicherheitskonzept](docs/sicherheit/sicherheitskonzept.md).
