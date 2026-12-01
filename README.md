# SeitenKino

Statische Website in `seitenkino/`. Den Direktversand des Kontaktformulars übernimmt eine Cloudflare Pages Function. Sie prüft Cloudflare Turnstile und versendet die Anfrage über Brevo.

## Lokal ansehen und prüfen

Die Vorschau startet mit Node.js aus dem Repository.

```sh
node review/release-preview.mjs
```

Die Vorschau läuft unter [127.0.0.1:8821](http://127.0.0.1:8821/). Der lokale Formularendpunkt simuliert eine nicht verfügbare Versandkonfiguration. Der E-Mail-Entwurf lässt sich dort ohne Versand prüfen.

```sh
node --test review/release-content-check.mjs review/seitenkino-contact-check.mjs
git diff --check
```

Die Prüfungen decken lokale Links und Ressourcen, Indexierung und das Verhalten des Kontaktformulars mit simulierten Antworten ab.

## Lokale Auffindbarkeit

Der Arbeitsstand für Bocholt, Rhede, Borken, Südlohn, Vreden, Emmerich und Wesel steht in [SEO.md](SEO.md), einschließlich der ersten bezahlten Suchbegriffs- und Platzierungsmessung. Die vier Leistungsseiten nutzen das bestehende Design und führen zum gemeinsamen Kontaktformular. Die Sitemap führt die sechs öffentlichen Haupt- und Leistungsseiten; bewusst nicht indexierbare Beispielseiten bleiben außerhalb.

## Veröffentlichung

Cloudflare Pages baut das Projekt `seitenkino` aus diesem GitHub-Repository. Produktionsbranch ist `live`, das Projektverzeichnis ist `seitenkino/`. Buildbefehl und separates Ausgabeverzeichnis sind leer. Andere Branches lösen Vorschau-Deployments aus. Der Formularversand benötigt Umgebungsvariablen, die aktuell nur in Produktion hinterlegt sind.

- Direktanfragen benötigen `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` und `BREVO_API_KEY`.
- `MAIL_FROM` und `MAIL_TO` sind optional.
- Die bestehende Termin-API verwendet die KV-Bindung `TERMINE` und `TERMIN_SECRET`.

Nach Übernahme des geprüften Stands in `live` im Pages-Dashboard das Deployment dem Commit zuordnen. Danach die [Startseite](https://seitenkino.de/) und den [Konfigurationsstatus des Formulars](https://seitenkino.de/api/kontakt) prüfen. `ready: true` bestätigt, dass die erforderlichen Variablen gesetzt sind. Eine Prüfung im Empfängerpostfach belegt die tatsächliche Zustellung separat.
