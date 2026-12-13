# SeitenKino

Statische Website in `seitenkino/`. Den Direktversand des Kontaktformulars übernimmt eine Cloudflare Pages Function. Sie prüft Cloudflare Turnstile und versendet die Anfrage über Brevo.

## Lokal ansehen und prüfen

Die Startseiten auf `/` und `/nl/` werden direkt in `seitenkino/index.html` und `seitenkino/nl/index.html` gepflegt. Der Generator reproduziert die gemeinsamen Assets der früheren zweisprachigen Vorlage, einschließlich der Kontaktübersetzungen. Er schreibt keine Startseite. Cloudflare liefert die eingecheckten Dateien ohne Buildschritt aus.

```sh
node review/build-marketing-home.mjs
node review/build-marketing-home.mjs --check
```

Die Vorschau startet mit Node.js aus dem Repository.

```sh
node review/release-preview.mjs
```

Die Vorschau läuft unter [127.0.0.1:8821](http://127.0.0.1:8821/). Die [NL-Fassung](http://127.0.0.1:8821/nl/) öffnet die lokalisierten Filme, Poster und Beispielseiten. Der lokale Formularendpunkt simuliert eine nicht verfügbare Versandkonfiguration. Der E-Mail-Entwurf lässt sich dort ohne Versand prüfen.

```sh
node --test review/release-content-check.mjs review/indexnow-check.mjs review/marketing-positioning-check.mjs review/marketing-home-check.mjs review/contact-api-check.mjs review/seitenkino-contact-check.mjs
git diff --check
```

Die Prüfungen decken lokale Links und Ressourcen, Sprache und Canonicals, strukturierte Daten, Sitemap/IndexNow sowie Formular und API mit simulierten Turnstile-/Brevo-Antworten ab. Die lokale Vorschau versendet keine Nachrichten. Die NL-Startseite sendet direkt nach Spamprüfung und Lesebestätigung zum Datenschutz. Der E-Mail-Entwurf bleibt eine separate Alternative. Die Sprachfassungen haben eigene URLs. Beim Wechsel aus dem begonnenen NL-Formular fragt die Seite vor einem möglichen Verlust der Eingabe nach.

## Lokale Auffindbarkeit

Der aktuelle Arbeitsstand steht in [SEO.md](SEO.md). Seit der Nutzerentscheidung vom 06.12.2026 stehen Marketing, Werbung und Websites im Mittelpunkt. Die Sitemap enthält zehn zweisprachig verknüpfte Haupt- und Leistungsseiten und zwei Unternehmensseiten. Die fiktiven Beispielkampagnen und die früheren Büro-/KI-Seiten sind mit `noindex` erreichbar. Historische Suchmessungen sind keine neue Messung für die Neuausrichtung.

```sh
node review/submit-indexnow.mjs
```

Dieser IndexNow-Befehl ist ein Trockenlauf ohne Netzwerkzugriff. Erst `--submit` meldet die tatsächlich veröffentlichten URLs. Eine Annahme durch IndexNow bestätigt keine Indexierung oder Platzierung.

## Veröffentlichung

Cloudflare Pages baut das Projekt `seitenkino` aus diesem GitHub-Repository. Produktionsbranch ist `live`, das Projektverzeichnis ist `seitenkino/`. Buildbefehl und separates Ausgabeverzeichnis sind leer. Andere Branches lösen Vorschau-Deployments aus. Der Formularversand benötigt Umgebungsvariablen, die aktuell nur in Produktion hinterlegt sind.

Die Veröffentlichung der neuen Vorlage wurde am 06.12.2026 ausdrücklich beauftragt. Genau eine gekennzeichnete Testmail über das neue Formular an Info@SeitenKino.de wurde separat erlaubt. Das sind konkrete Freigaben für diesen Stand, keine Dauerfreigabe für weitere Änderungen. Prüf- und Veröffentlichungsnachweise liegen unter `../output/seitenkino-veroeffentlichung-2026-12-06/`.

- Direktanfragen benötigen `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` und `BREVO_API_KEY`.
- `MAIL_FROM` und `MAIL_TO` sind optional.
- Die bestehende Termin-API verwendet die KV-Bindung `TERMINE` und `TERMIN_SECRET`.

Nach Übernahme des geprüften Stands in `live` im Pages-Dashboard das Deployment dem Commit zuordnen. Danach die [Startseite](https://seitenkino.de/) und den [Konfigurationsstatus des Formulars](https://seitenkino.de/api/kontakt) prüfen. `ready: true` bestätigt, dass die erforderlichen Variablen gesetzt sind. Eine Prüfung im Empfängerpostfach belegt die tatsächliche Zustellung separat.

Rückweg: der zuvor erfolgreiche Produktionscommit `32753dc30411f89244483a3154b92cb9100dc757` ist über Cloudflare-Deployment `61f76b75-30bb-463e-acb3-0f6dcbc022c1` erhalten. Kein Datenbankumbau, keine neue Infrastruktur und keine neuen Laufzeitabhängigkeiten.
