import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// The approved bilingual mockup owns the layout and marketing copy.
// Run with --check to verify the checked-in static outputs without writing files.
const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://seitenkino.de';
const portrait = '/assets/ki-gesicht-20261130.jpg';
const font = '/assets/fonts/HankenGrotesk.woff2';
const sourceFile = 'designstudien/seitenkino-02-marketing-de-nl-2026-12-06/SeitenKino_02_Marketing_DE_NL.html';
const source = (await readFile(resolve(root, sourceFile), 'utf8')).replaceAll('\r\n', '\n');

const additions = {
  de: {
    required: 'Alle Felder und die Bestätigung sind erforderlich.',
    send: 'Nachricht senden',
    sending: 'Wird gesendet …',
    privacyText: 'Ich habe die <a href="/datenschutz.html#kontaktformular">Datenschutzhinweise zur Kontaktaufnahme</a> gelesen.',
    privacyPage: '/datenschutz.html',
    legalPage: '/impressum.html',
    privacy: 'Datenschutz',
    legal: 'Impressum',
    servicesLabel: 'Leistungsseiten',
    marketingPage: '/marketing/',
    webdesignPage: '/webdesign/',
    advertisingPage: '/werbung-inhalte/',
    tradePage: '/website-fuer-handwerker/',
    marketingLink: 'Marketing und Kampagnen',
    webdesignLink: 'Webdesign und Website-Betreuung',
    advertisingLink: 'Werbemotive, Videos und Inhalte',
    tradeLink: 'Website für Handwerker',
    noScript: 'Du kannst uns direkt per <a href="mailto:Info@SeitenKino.de">E-Mail an Info@SeitenKino.de</a> schreiben.',
    errorPrivacy: 'Bitte bestätige, dass du die Datenschutzhinweise gelesen hast.',
    unavailable: 'Der Direktversand ist gerade nicht verfügbar. Du kannst einen E-Mail-Entwurf vorbereiten.',
    securityPending: 'Spam-Prüfung läuft …',
    securityPrompt: 'Bitte schließe die Spam-Prüfung ab.',
    securityLoad: 'Die Spam-Prüfung konnte nicht geladen werden. Versuche es erneut oder nutze den E-Mail-Entwurf.',
    securityTimeout: 'Die Spam-Prüfung hat zu lange gedauert. Versuche es erneut oder nutze den E-Mail-Entwurf.',
    securityFailed: 'Die Spam-Prüfung war nicht erfolgreich. Versuche es erneut oder nutze den E-Mail-Entwurf.',
    deliveryFailed: 'Deine Nachricht konnte nicht gesendet werden. Versuche es erneut oder nutze den E-Mail-Entwurf.',
    deliveryUnknown: 'Der Versand konnte nicht bestätigt werden. Kläre vor einem erneuten Versand bitte telefonisch, ob deine Nachricht angekommen ist.',
    deliveryInvalid: 'Bitte prüfe deinen Namen, deine E-Mail-Adresse und deine Nachricht.',
    delivered: 'Danke, deine Nachricht wurde gesendet.',
    deliveredWithEdits: 'Deine Nachricht wurde gesendet. Deine neueren Eingaben stehen noch im Formular.',
  },
  nl: {
    required: 'Alle velden en de bevestiging zijn verplicht.',
    send: 'Bericht versturen',
    sending: 'Bezig met versturen …',
    privacyText: 'Ik heb de <a href="/nl/privacy/#contactformulier">privacyinformatie over het opnemen van contact</a> gelezen.',
    privacyPage: '/nl/privacy/',
    legalPage: '/nl/colofon/',
    privacy: 'Privacy',
    legal: 'Colofon',
    servicesLabel: 'Diensten',
    marketingPage: '/nl/marketing/',
    webdesignPage: '/nl/webdesign/',
    advertisingPage: '/nl/reclame-content/',
    tradePage: '/nl/website-voor-vakbedrijven/',
    marketingLink: 'Marketing en campagnes',
    webdesignLink: 'Webdesign en websitebeheer',
    advertisingLink: 'Reclamebeelden, video’s en content',
    tradeLink: 'Website voor vakbedrijven',
    noScript: 'Je kunt ons rechtstreeks <a href="mailto:Info@SeitenKino.de">mailen op Info@SeitenKino.de</a>.',
    errorPrivacy: 'Bevestig dat je de privacyinformatie hebt gelezen.',
    unavailable: 'Rechtstreeks versturen is momenteel niet mogelijk. Je kunt een conceptmail voorbereiden.',
    securityPending: 'De spamcontrole wordt uitgevoerd …',
    securityPrompt: 'Rond de spamcontrole af.',
    securityLoad: 'De spamcontrole kon niet worden geladen. Probeer het opnieuw of gebruik de conceptmail.',
    securityTimeout: 'De spamcontrole duurde te lang. Probeer het opnieuw of gebruik de conceptmail.',
    securityFailed: 'De spamcontrole is mislukt. Probeer het opnieuw of gebruik de conceptmail.',
    deliveryFailed: 'Je bericht kon niet worden verstuurd. Probeer het opnieuw of gebruik de conceptmail.',
    deliveryUnknown: 'Het versturen kon niet worden bevestigd. Vraag telefonisch of je bericht is aangekomen voordat je het opnieuw verstuurt.',
    deliveryInvalid: 'Controleer je naam, e-mailadres en bericht.',
    delivered: 'Bedankt, je bericht is verstuurd.',
    deliveredWithEdits: 'Je bericht is verstuurd. Je nieuwere invoer staat nog in het formulier.',
  },
};

const locale = { de: 'de_DE', nl: 'nl_NL' };
const routes = { de: '/', nl: '/nl/' };
const languages = Object.keys(routes);
const originalDictionary = JSON.parse(source.match(/const translations=([^\r\n]+);\r?\nlet language=/)[1]);
const translations = {};
const graphs = {};
for (const lang of languages) {
  const url = origin + routes[lang];
  const other = lang === 'de' ? 'nl' : 'de';
  translations[lang] = {
    ...originalDictionary[lang],
    ...additions[lang],
    canonical: url,
    locale: locale[lang],
    otherLocale: locale[other],
  };
  const copy = translations[lang];
  graphs[lang] = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        '@id': origin + '/#firma',
        name: 'SeitenKino',
        alternateName: 'SeitenKino by MaJeMiLu Design',
        url: origin + '/',
        email: 'Info@SeitenKino.de',
        telephone: '+491723041218',
        description: copy.description,
        image: origin + portrait,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Am Wielbach 5A',
          addressLocality: 'Bocholt',
          postalCode: '46399',
          addressCountry: 'DE',
        },
        areaServed: [
          { '@type': 'City', name: 'Bocholt' },
          { '@type': 'City', name: 'Rhede' },
          { '@type': 'AdministrativeArea', name: 'Kreis Borken' },
          { '@type': 'Country', name: 'Niederlande' },
        ],
        sameAs: ['https://www.google.com/maps?cid=831647719686395348'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: copy.servicesLabel,
          itemListElement: ['marketing', 'webdesign', 'advertising'].map(service => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              '@id': origin + additions.de[service + 'Page'] + '#leistung',
              name: copy[service + 'Link'],
              url: origin + copy[service + 'Page'],
            },
          })),
        },
      },
      {
        '@type': 'WebSite',
        '@id': origin + '/#website',
        url: origin + '/',
        name: 'SeitenKino',
        inLanguage: ['de-DE', 'nl-NL'],
        publisher: { '@id': origin + '/#firma' },
      },
      {
        '@type': 'WebPage',
        '@id': url + '#webpage',
        url,
        name: copy.title,
        description: copy.description,
        inLanguage: locale[lang].replace('_', '-'),
        isPartOf: { '@id': origin + '/#website' },
        about: { '@id': origin + '/#firma' },
      },
    ],
  };
}

const css = source.match(/<style>([\s\S]+?)<\/style>/)[1].trim();
const [inlineFont] = css.match(/data:font\/woff2;base64,[\w+/=]+/);
const [inlinePortrait] = source.match(/data:image\/jpeg;base64,[\w+/=]+/);
for (const [embedded, asset] of [[inlineFont, font], [inlinePortrait, portrait]]) {
  const existing = await readFile(resolve(root, 'seitenkino' + asset));
  if (!existing.equals(Buffer.from(embedded.split(',')[1], 'base64'))) {
    throw new Error('Das vorhandene Asset weicht von der freigegebenen Vorlage ab: ' + asset);
  }
}

const productionCss = css.replace(inlineFont, font)
  .replaceAll('.language-switch button', '.language-switch a')
  .replaceAll('[aria-pressed="true"]', '[aria-current="page"]')
  .replace('.language-switch a:disabled{cursor:default}', '');

const additionsCss = `
/* Contact delivery, accessible privacy acknowledgement and footer links. */
.language-switch a{display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.privacy-row{margin-top:7px;display:grid;grid-template-columns:24px minmax(0,1fr);align-items:start;gap:0 10px}
.privacy-row input{width:20px;height:20px;margin:12px 0 0 2px;accent-color:var(--coral)}
.privacy-row label{min-height:44px;padding:10px 0;color:var(--text);font-size:.92rem;cursor:pointer}
.privacy-row a{color:var(--coral)}
.privacy-row .error{grid-column:2;margin:0}
.early-form .error{font-size:.87rem;color:#ffb6ae}
.mail-fallback{font-size:.9rem;align-self:stretch}
.form-status:not(:empty){margin-top:10px;font-size:.94rem}
.form-status[data-state="error"]{color:#ffb6ae}
.form-status[data-state="success"]{color:var(--text);font-weight:620}
.turnstile-widget:not(:empty){margin-top:12px}
.site-footer-links{display:flex;flex-wrap:wrap;column-gap:18px}
.site-footer-links a{display:inline-flex;align-items:center;min-height:44px}
@media(max-width:470px){.mail-fallback{width:100%}}
`;

const metadata = `
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" data-i18n-href="canonical" href="/">
<link rel="alternate" hreflang="de" href="${origin}/">
<link rel="alternate" hreflang="nl" href="${origin}/nl/">
<link rel="alternate" hreflang="x-default" href="${origin}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SeitenKino">
<meta property="og:title" data-i18n-content="title" content="SeitenKino">
<meta property="og:description" data-i18n-content="description" content="SeitenKino">
<meta property="og:url" data-i18n-content="canonical" content="/">
<meta property="og:locale" data-i18n-content="locale" content="de_DE">
<meta property="og:locale:alternate" data-i18n-content="otherLocale" content="nl_NL">
<meta property="og:image" content="${origin + portrait}">
<meta property="og:image:alt" data-i18n-content="faceAlt" content="SeitenKino">
<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/marketing-home.css">
<script type="application/ld+json" id="home-structured-data"></script>
<script type="module" src="/assets/marketing-home.js"></script>
`;

const languageLinks = `<a href="/" data-language="de" lang="de" hreflang="de" aria-label="Deutsch">DE</a><a href="/nl/" data-language="nl" lang="nl" hreflang="nl" aria-label="Nederlands">NL</a>`;
const contactActions = `
<div class="privacy-row">
  <input type="checkbox" name="privacyAcknowledged" id="anfrage-datenschutz" data-error="datenschutz-fehler" required>
  <label for="anfrage-datenschutz" data-i18n-html="privacyText"></label>
  <p class="error" id="datenschutz-fehler" hidden></p>
</div>
<div class="turnstile-widget" id="kontakt-spampruefung"></div>
<div class="form-actions">
  <button data-i18n="send" class="cta prepare" type="submit"></button>
  <button data-i18n="prepare" id="entwurf-vorbereiten" class="quiet mail-fallback" type="button" aria-controls="mailentwurf" aria-expanded="false"></button>
</div>
</fieldset>
<p class="form-status" role="status" id="kontakt-status"></p>
<p data-i18n-html="noScript" class="contact-alternative" id="kontakt-alternative"></p>
`;

const footerLinks = `
<nav class="site-footer-links" data-i18n-aria-label="servicesLabel" aria-label="Leistungen">
  <a data-i18n="marketingLink" data-i18n-href="marketingPage" href="/marketing/"></a>
  <a data-i18n="webdesignLink" data-i18n-href="webdesignPage" href="/webdesign/"></a>
  <a data-i18n="advertisingLink" data-i18n-href="advertisingPage" href="/werbung-inhalte/"></a>
  <a data-i18n="tradeLink" data-i18n-href="tradePage" href="/website-fuer-handwerker/"></a>
</nav>
<div class="site-footer-links">
  <a data-i18n="legal" data-i18n-href="legalPage" href="/impressum.html"></a>
  <a data-i18n="privacy" data-i18n-href="privacyPage" href="/datenschutz.html"></a>
</div>`;

// Only rewrite the well-defined slots in the supplied, self-contained template.
function replaceSlot(markup, slot, replacement) {
  if (!markup.match(slot)) throw new Error('Erwarteter Vorlagenbereich fehlt: ' + slot);
  return markup.replace(slot, () => replacement);
}

let template = source;
for (const [slot, replacement] of [
  [/<link rel="icon" href="data:,"><style>[\s\S]+?<\/style>/, metadata],
  [/<script>\s*const translations=[\s\S]+?<\/script>/, ''],
  [/data:image\/jpeg;base64,[\w+/=]+/, portrait],
  [/<button type="button" data-language="de"[\s\S]+?<\/button><button type="button" data-language="nl"[\s\S]+?<\/button>/, languageLinks],
  [/<div class="form-actions">[\s\S]+?<\/noscript>/, contactActions],
  [/<form class="early-form" id="kontaktformular"/, '<form action="/api/kontakt" method="post" class="early-form" id="kontaktformular"'],
  [/name="message" required/, 'name="nachricht" required'],
  [/<p data-i18n="draftTo">[^<]*<\/p>/, '<p data-i18n="draftTo"></p><p data-i18n="mailNote"></p>'],
  [/(<span data-i18n="footerRegion">[^<]+<\/span>)/, '<span data-i18n="footerRegion"></span>' + footerLinks],
]) {
  template = replaceSlot(template, slot, replacement);
}
template = template.replaceAll(/aria-describedby="([\w-]+-fehler)"/g, 'data-error="$1"');
template = template.replace('</fieldset>', '<input type="text" name="website" value="" hidden tabindex="-1" autocomplete="off"></fieldset>');
template = template.replace(/^<!doctype html>/i, '<!doctype html>\n<!-- Generated by review/build-marketing-home.mjs. -->');

const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const escapeAttribute = text => escapeText(text).replaceAll('"', '&quot;');
const serializeJson = value => JSON.stringify(value).replaceAll('<', '\\u003c');

function render(lang) {
  const copy = translations[lang];
  const lookup = key => {
    if (!Object.hasOwn(copy, key)) throw new Error('Übersetzung fehlt: ' + lang + '/' + key);
    return copy[key];
  };
  return template
    .replace('<html lang="de">', '<html lang="' + lang + '">')
    .replace('data-language="' + lang + '"', 'data-language="' + lang + '" aria-current="page"')
    .replace(/(<([\w-]+)\b[^>]*\bdata-i18n-html="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/g,
      (_full, opening, _tag, key, closing) => opening + lookup(key) + closing)
    .replace(/(<([\w-]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g,
      (_full, opening, _tag, key, closing) => opening + escapeText(lookup(key)) + closing)
    .replace(/<[^<>]+\bdata-i18n-(?:aria-label|alt|content|href)="[^"]+"[^<>]*>/g, tag => {
      for (const [, attribute, key] of tag.matchAll(/\bdata-i18n-(aria-label|alt|content|href)="([^"]+)"/g)) {
        tag = tag.replace(new RegExp('(\\s' + attribute + '=")[^"]*"'), (_original, prefix) => prefix + escapeAttribute(lookup(key)) + '"');
      }
      return tag;
    })
    .replace('id="home-structured-data"></script>', 'id="home-structured-data">' + serializeJson(graphs[lang]) + '</script>');
}

const output = {
  'seitenkino/index.html': render('de'),
  'seitenkino/nl/index.html': render('nl'),
  'seitenkino/assets/marketing-home.css': '/* Generated by review/build-marketing-home.mjs. */\n' + productionCss + '\n' + additionsCss,
  'seitenkino/assets/marketing-home-content.js': '/* Generated by review/build-marketing-home.mjs. */\n' +
    'export const translations = ' + serializeJson(translations) + ';\n' +
    'export const graphs = ' + serializeJson(graphs) + ';\n',
};

const check = process.argv.includes('--check');
if (!check) await mkdir(resolve(root, 'seitenkino/nl'), { recursive: true });
for (const [file, content] of Object.entries(output)) {
  const target = resolve(root, file);
  if (check) {
    if ((await readFile(target, 'utf8')).replaceAll('\r\n', '\n') !== content) throw new Error('Neu bauen: ' + file);
  } else {
    await writeFile(target, content);
  }
}
console.log(check ? 'Erzeugte Dateien stimmen mit der Vorlage überein.' : 'Startseiten DE/NL und gemeinsame Assets erzeugt.');
