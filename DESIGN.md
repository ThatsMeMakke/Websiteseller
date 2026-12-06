---
name: SeitenKino
description: "Schiefer und Koralle für Marketing, Werbung und Websites in der deutsch-niederländischen Grenzregion."
colors:
  slate: "#151a23"
  slate-panel: "#202936"
  text: "#f7f5f1"
  muted: "#c3cbd6"
  line: "#6d7b90"
  coral: "#ff796f"
  coral-ink: "#251514"
typography:
  display:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(58px, 6vw, 82px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-.03em"
  headline:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(36px, 4.6vw, 66px)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-.03em"
  title:
    fontFamily: "Hanken, Arial, sans-serif"
    fontSize: "clamp(28px, 2.7vw, 36px)"
    fontWeight: 740
    lineHeight: 1.04
    letterSpacing: "-.03em"
  body:
    fontFamily: "Hanken, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  field-label:
    fontFamily: "Hanken, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: 1.55
  service-display:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.4rem, 6vw, 4.5rem)"
    fontWeight: 400
    lineHeight: 1.1
  service-headline:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(1.7rem, 4vw, 2.45rem)"
    fontWeight: 400
    lineHeight: 1.1
  service-lead:
    fontFamily: "Hanken, Arial, sans-serif"
    fontSize: "clamp(1.13rem, 2.3vw, 1.32rem)"
    fontWeight: 400
    lineHeight: 1.65
rounded:
  square: "0"
  starter-button: "4px"
  assist-panel: "5px"
  contact-field: "8px"
  starter-field: "9px"
  starter-panel: "16px"
  contact-button: "28px"
  starter-choice: "30px"
  portrait: "50%"
spacing:
  page-gutter: "clamp(22px, 5.5vw, 84px)"
  section-block: "clamp(46px, 5.8vw, 78px)"
  mobile-section-block: "45px"
  form-gap: "18px"
  field-label-gap: "7px"
components:
  starter-panel:
    backgroundColor: "{colors.slate-panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.starter-panel}"
    padding: "clamp(28px, 3.8vw, 48px)"
  button-primary:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.coral-ink}"
    rounded: "{rounded.square}"
    padding: "15px 22px"
  button-starter:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.coral-ink}"
    rounded: "{rounded.starter-button}"
    padding: "13px 20px"
  button-contact:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.coral-ink}"
    rounded: "{rounded.contact-button}"
    padding: "15px 22px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.contact-button}"
    padding: "15px 22px"
  button-quiet-hover:
    backgroundColor: "{colors.slate-panel}"
    textColor: "{colors.text}"
  starter-choice:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.starter-choice}"
    padding: "9px 13px"
  starter-choice-selected:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.coral-ink}"
  contact-field:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.text}"
    rounded: "{rounded.contact-field}"
    padding: "12px 13px"
  starter-field:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.text}"
    rounded: "{rounded.starter-field}"
    padding: "14px"
  assist-panel:
    backgroundColor: "{colors.slate-panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.assist-panel}"
    padding: "28px"
  example-selector-selected:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.coral-ink}"
    rounded: "{rounded.square}"
    padding: "12px 18px"
  portrait:
    rounded: "{rounded.portrait}"
---

# Design System — SeitenKino

## Aktuelle Startseite seit der Vorlage vom 06.12.2026

Die ausdrücklich bereitgestellte Vorlage `SeitenKino_02_Marketing_DE_NL.html` ist die Gestaltungsreferenz für die Startseiten `/` und `/nl/`. Deren Hanken-Typografie, Korallakzente, Kreisausschnitt, Anordnung und zweisprachige Texte werden über `review/build-marketing-home.mjs` in `marketing-home.css` und beide HTML-Seiten übernommen. Die bisherige Georgia-Typografie weiter unten beschreibt die erhaltenen Leistungs-, Beispiel- und Rechtsseiten, nicht den neuen Startseiten-Hero.

Die neue Startseite beginnt mit „Was hast du als Nächstes vor?“ und dem Porträt. Direkt darunter steht das Kontaktformular. Es behält den vorgesehenen Aufbau und ergänzt Direktversand, eine ungekreuzte Datenschutz-Lesebestätigung und benannte Fehler-/Versandzustände. Der Mailentwurf ist eine separate zweite Aktion. Sprachwechsel behalten bereits eingegebene Inhalte, statt sie in Speicher oder URLs zu schreiben. Telefonnummer, E-Mail, Leistungs- und Rechtsseiten sind im Fußbereich erreichbar.

Mobil stehen Titel und Bild nebeneinander, längere Texte und Formular darunter; auf breiten Ansichten stehen die Kontaktüberschrift und Felder in zwei Spalten. Die lokale variable Hanken-Datei und das vorhandene Porträt sind bytegleich mit den eingebetteten Dateien der Vorlage. Schrift-Preload verhindert einen unnötigen anfänglichen Umbruch. Keine neuen Schriften oder Bilddienste.

## Overview

**Creative North Star** „Schiefer, Koralle und das persönliche Gespräch“

Das dunkle Schieferfeld bildet den ruhigen Rahmen. Serifenüberschriften sprechen die Besucher direkt an. Hanken führt durch Beispiele, Navigation und Formulare. Das bereitgestellte Porträt mit warmen Lichtlinien erhält durch den Kreis und die feine Korallenkontur einen klaren Platz neben dem Gesprächseinstieg.

Die Bezeichnungen und Gestaltungsregeln sind aus der Umsetzung abgeleitete Entscheidungen. Grundlage sind `seitenkino/index.html`, `seitenkino/assets/site.css`, `seitenkino/assets/site.js` sowie die Seiten für Impressum, Datenschutz und Handwerk. Die Farbwerte folgen dem tatsächlich wirksamen `body.version-04`.

**Merkmale**

- Dunkle Schieferflächen mit Koralle für Aktionen, Auswahl und Fokus.
- Große Georgia-Überschriften und lokal geladene Hanken Grotesk für Text und Bedienung.
- Dünne Trennlinien, flache Flächen und ein kreisförmiger Bildausschnitt.

## Colors

### Primary

Koralle trägt die Hauptaktionen, gewählten Einstiege, den Tastaturfokus und einzelne Textakzente. Dunkle Schrift auf Koralle kennzeichnet gefüllte Aktionen. Ungefüllte Links und Akzente verwenden Koralle auf Schiefer.

### Neutral

Schiefer bildet den Seitenhintergrund. Das hellere Schieferpanel fasst den Einstieg, Arbeitsbeispiele oder abgegrenzte Abschnitte ein. In solchen Flächen kann die dunklere Stufe als Feldhintergrund dienen. Warmes Weiß trägt Überschriften und Eingaben, Blaugrau die erklärenden Texte. Die Linienfarbe begrenzt Felder, Panels und Inhaltsgruppen.

**Akzent mit Funktion.** Koralle zeigt eine Aktion, Auswahl, Textbetonung oder den aktuellen Fokus an. Eine Fehlermeldung benennt den Fehler zusätzlich in Worten.

## Typography

Georgia mit Times New Roman als Rückfall trägt den Gesprächseinstieg und die großen Abschnittsüberschriften. Hanken Grotesk wird lokal als variable Schrift geladen. Hanken mit Arial als Rückfall trägt Bedienung, Fließtext und die Leistungsüberschriften. Die Rechtsseiten übernehmen die große Georgia-Eröffnung und gliedern die Textabschnitte mit Hanken. Auf der Handwerkerseite setzt Georgia auch Abschnittsüberschriften und Preise.

- Die Hero-Überschrift verwendet den Display-Token. Bis 700 px gilt dort `48px`.
- Die Standard-Abschnittsüberschrift verwendet den Headline-Token mit eigenen Größen für einzelne Abschnitte. Leistungsüberschriften nutzen den Title-Token und füllen höchstens `16ch`.
- Fließtext nutzt den Body-Token und standardmäßig höchstens `60ch`. Die Frage im Einstieg ist auf `32ch` begrenzt. Formularfelder erhalten sichtbare Beschriftungen.

**Überschriften führen.** Beginne einen Abschnitt mit der aussagekräftigen Überschrift. Einordnende Hinweise wie „Anwendungsbeispiel“ benennen die Funktion eines Inhalts.

## Layout

Die Leistungsseiten verwenden eine ruhige Lesespalte bis `50rem`, dieselbe Wortmarke, Schrift und Palette sowie die Service-Typografietokens. Abschnittstrenner haben `28–44px` Innenabstand. Native FAQ-Zeilen behalten mindestens `44px` Höhe, `12px` vertikalen Innenabstand und Abstand nach einer geöffneten Antwort. Die Seiten verlinken auf das gemeinsame Kontaktformular.

Die Startseite arbeitet mit einem mittigen Inhaltsbereich bis `1280px` und variablen Seitenrändern. Diese betragen bis 640 px `22px` und bis 359 px `18px`. Die großen Abschnitte behalten den Rhythmus aus dem Section-Token. Bis 700 px liegen je `45px` ober- und unterhalb des Inhalts. Impressum und Datenschutz begrenzen die Lesespalte auf `50rem`.

Der Einstieg stellt Porträt und Gesprächsfläche auf breiten Bildschirmen nebeneinander. Bis 700 px stehen Frage, Themenwahl, Beschreibung und Aktion vor dem darunter folgenden Porträt. Das Porträt belegt dort höchstens `240px`. Leistungsgruppen und Anwendungsbeispiele wechseln zu einer Spalte. Die Studienzahl steht auf kleinen Geräten ungebrochen oberhalb von Erläuterung, Kontext und Quellenlink.

## Elevation & Depth

**Flächen über Tonwerte.** Schiefer, das hellere Panel und dünne Linien ordnen die Inhalte. Den Einstieg heben die abweichende Fläche und ihre Kontur hervor. Der schmale Ring hält das Porträt visuell zusammen.

Der Seitenanker scrollt weich. Schaltflächen wechseln Hintergrund- und Textfarbe in `150ms`. Bei reduzierter Bewegung erfolgen diese Zustandswechsel und das Scrollen direkt. Abschnitte sind beim Laden sichtbar.

## Shapes

Rechteckige Inhaltsgruppen und Linien liefern die Grundform. Das Einstiegspanel hat `16px` Radius. Die Felder im Einstieg und Kontakt haben `9px` beziehungsweise `8px`. Die Schaltfläche im Einstieg hat `4px` Radius, die Hauptschaltfläche im Kontakt `28px`. Die Themenwahl verwendet `30px` und das Porträt mit Rahmen und Bildfenster `50%`. So tragen die Rundungen zur Unterscheidung der Funktionen bei.

## Components

### Buttons and links

Die gefüllte Aktion ist korallenfarben und direkt beschriftet. Der Kontaktbereich verwendet eine gefüllte Schaltfläche für den Versand und eine transparente, eingefasste Kopieraktion im E-Mail-Entwurf. Transparente Schaltflächen nehmen beim Überfahren die Panel-Farbe an. Die meisten Aktionslinks geben der Berührung mindestens `44px` Höhe. Tastaturfokus erhält eine `3px` starke Korallenkontur mit `5px` Abstand.

### Chips and examples

Die optionalen Themen im Einstieg sind umrandete, umbrechende Auswahlchips mit mindestens `44px` Höhe. Korallenfüllung und `aria-pressed` kennzeichnen die Wahl. Der Beispielwechsel verwendet rechteckige Tasten in einem umrandeten Panel. Auf schmalen Bildschirmen stehen die Optionen untereinander. Die mitgelieferten Beispiele bleiben auch ohne die Umschaltfunktion lesbar.

### Panels and portrait

Der Gesprächseinstieg hat eine eigene Panel-Fläche. Leistungsgruppen mit korallenfarbener Oberkante und die Assistenzfläche mit feiner Kontur bilden verwandte, flache Inhaltsgruppen. Das vorhandene Porträt wird im Kreis freigestellt. Der Korallenring liegt mit Abstand um das Bildfenster.

### Inputs and contact feedback

Felder tragen sichtbare Labels und eine umlaufende dünne Linie. Statusmeldungen erscheinen am Formular. Während des Versands ist die Absendeaktion gedimmt und gesperrt. Die Oberfläche bestätigt den Direktversand nach erfolgreicher Serverantwort. Bei Fehlern bleiben Eingaben erhalten. Turnstile lädt mit einem gültigen Absendeversuch. Der wählbare E-Mail-Entwurf ergänzt den Direktversand als Ausweichweg bei Störungen.

### Navigation

Die Wortmarke hat einen korallenfarbenen Punkt. Die Hauptnavigation arbeitet mit Textlinks, einer Unterstreichung beim Überfahren und einer eigenen Kontaktaktion auf breiten Bildschirmen. Bis 920 px steuert bei aktivem JavaScript der beschriftete Schalter das Menü. Escape schließt das offene Menü und bringt den Fokus zum Schalter zurück. Ohne JavaScript bleiben die Navigationslinks sichtbar.

## Do's and Don'ts

- **Do** Stelle in schmalen Einstiegen die beschriftete Hauptaktion vor das Bild.
- **Do** Setze Georgia für die großen, direkt formulierten Überschriften und Hanken für Text und Bedienung ein.
- **Do** Nutze Flächentöne und dünne Linien zur Gliederung und zeige den Tastaturfokus sichtbar.
- **Don't** Ergänze dekorative Oberzeilen, generische Pfeile an Aktionen oder Statushinweise ohne Informationswert.
- **Don't** Verwende Schattenstufen für gewöhnliche Inhaltsflächen oder eine Eintrittsanimation als Voraussetzung für sichtbare Inhalte.
