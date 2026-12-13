import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Keep the assets from the approved bilingual mockup reproducible.
// Both homepages are maintained separately and are never generator outputs.
// Run with --check to verify the checked-in static outputs without writing files.
const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://seitenkino.de';
const portrait = '/assets/ki-gesicht-20261130.jpg';
const font = '/assets/fonts/HankenGrotesk.woff2';
const sourceFile = 'designstudien/seitenkino-02-marketing-de-nl-2026-12-06/SeitenKino_02_Marketing_DE_NL.html';
const source = (await readFile(resolve(root, sourceFile), 'utf8')).replaceAll('\r\n', '\n');

const additions = {
  de: {
    menu: 'Menü',
    heroAction: 'Projekt anfragen',
    heroLead: 'Wir gestalten Websites, Werbebilder und kurze Videos für kleine Betriebe. Vom ersten Text bis zur fertigen Kampagne, auf Deutsch und Niederländisch.',
    examples: 'Beispiele & Preise',
    wish: 'Terminwunsch (optional)',
    wishHint: 'Wann passt es dir? Wir stimmen den Termin erst per E-Mail ab.',
    required: 'Name, E-Mail, Nachricht und Bestätigung sind erforderlich.',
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
    menu: 'Menu',
    title: 'Websites en reclame voor vakbedrijven | SeitenKino Bocholt',
    description: 'SeitenKino maakt websites, reclamebeelden, korte video’s en campagnes voor vakbedrijven en andere kleine bedrijven in de Duits-Nederlandse grensregio.',
    heroTitle: 'Websites en reclame <span class="marked">voor vakbedrijven</span>',
    heroAction: 'Plan bespreken',
    heroLead: 'We maken websites, reclamebeelden en korte video’s voor vakbedrijven en andere kleine bedrijven. Van de eerste tekst tot de complete campagne, in het Nederlands en Duits.',
    heroRegion: 'Vanuit Bocholt, voor bedrijven in de Duits-Nederlandse grensregio.',
    examples: 'Voorbeelden & prijzen',
    wish: 'Voorkeursmoment (optioneel)',
    wishHint: 'Wanneer schikt het je? We spreken eerst per e-mail een tijd af.',
    required: 'Naam, e-mailadres, bericht en bevestiging zijn verplicht.',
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
.hero-links{display:flex;align-items:center;gap:8px 22px;flex-wrap:wrap;margin-top:16px;grid-column:1/-1}
.map-copy .hero-links .jump{margin:0;font-size:1rem}
.compact-nav{display:none}
.wish{margin-top:6px}
.wish summary{min-height:44px;line-height:1.4;padding:10px 0;color:var(--coral);cursor:pointer;font-size:.95rem;font-weight:625}
.wish summary:hover{color:var(--text)}
.wish label{color:var(--muted);font-size:.875rem;display:block;margin-bottom:6px}
.menu dt,.menu dd{hyphens:auto;overflow-wrap:anywhere}
@media(max-width:560px){.menu{grid-template-columns:1fr}}
@media(min-width:671px) and (max-width:755px){
  .hero-links{gap:6px 12px}
  .hero-links .cta,.map-copy .hero-links .jump{font-size:.94rem}
  .hero-links .cta{padding-inline:12px}
}
@media(max-width:1000px){
  .head .nav{display:none}
  .head-inner{position:relative}
  .compact-nav{display:block}
  .compact-nav summary{display:flex;align-items:center;gap:7px;min-height:44px;list-style:none;font-size:.95rem;font-weight:650;cursor:pointer}
  .compact-nav summary::-webkit-details-marker{display:none}
  .compact-nav summary:after{content:"";display:block;width:8px;height:8px;border:solid var(--coral);border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
  .compact-nav[open] summary:after{transform:translateY(2px) rotate(225deg)}
  .compact-nav nav{position:absolute;z-index:5;inset:auto 0 auto auto;top:100%;width:min(100%,22rem);max-height:70vh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:4px 16px;box-shadow:0 10px 24px #0005}
  .compact-nav a{min-height:48px;display:flex;align-items:center;text-decoration:none;font-weight:620}
  .compact-nav a+a{border-top:1px solid var(--rule)}
  .compact-nav a:focus-visible{outline-offset:-2px}
}
@media(max-width:670px){
  .hero-links{margin:7px 0;gap:4px 14px}
  .hero-links .cta,.map-copy .hero-links .jump{font-size:.94rem}
  .hero-links .cta{padding-inline:13px}
}
@media(max-width:350px){
  .brand{font-size:1.3rem}
  .head-actions{gap:9px}
  .hero-links .cta{padding-inline:9px}
  .hero-links{column-gap:10px}
}
`;

const serializeJson = value => JSON.stringify(value).replaceAll('<', '\\u003c');

const output = {
  'seitenkino/assets/marketing-home.css': '/* Generated by review/build-marketing-home.mjs. */\n' + productionCss + '\n' + additionsCss,
  'seitenkino/assets/marketing-home-content.js': '/* Generated by review/build-marketing-home.mjs. */\n' +
    'export const translations = ' + serializeJson(translations) + ';\n' +
    'export const graphs = ' + serializeJson(graphs) + ';\n',
};

const check = process.argv.includes('--check');
for (const [file, content] of Object.entries(output)) {
  const target = resolve(root, file);
  if (check) {
    if ((await readFile(target, 'utf8')).replaceAll('\r\n', '\n') !== content) throw new Error('Neu bauen: ' + file);
  } else {
    await writeFile(target, content);
  }
}
console.log(check ? 'Erzeugte Dateien stimmen mit der Vorlage überein.' : 'Assets der bisherigen zweisprachigen Vorlage erzeugt.');
