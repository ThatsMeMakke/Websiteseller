import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { graphs, translations } from '../seitenkino/assets/marketing-home-content.js';

const source = await readFile(new URL('../seitenkino/assets/marketing-home.js', import.meta.url), 'utf8');
const script = new Script(source.replace(/^import [^\n]+\n/, ''), { filename: 'marketing-home.js' });

function node(properties = {}) {
  const attributes = new Map();
  const handlers = new Map();
  return {
    dataset: {}, hidden: false, value: '', maxLength: 1600, checked: false, textContent: '',
    addEventListener(event, handler) { handlers.set(event, handler); },
    fire(event, extra) { return handlers.get(event)?.({ preventDefault() {}, ...extra }); },
    setAttribute(key, value) { attributes.set(key, value); },
    getAttribute(key) { return attributes.get(key) ?? null; },
    removeAttribute(key) { attributes.delete(key); },
    focus() { this.focused = true; },
    remove() { this.removed = true; },
    ...properties,
  };
}

function deferred() {
  let resolve;
  const promise = new Promise(complete => { resolve = complete; });
  return { promise, resolve };
}

const response = (result, code = 200) => ({ ok: code < 400, json: async () => result });
const advance = () => new Promise(resolve => setImmediate(resolve));
const ready = response({ ready: true, sitekey: 'test-sitekey' });

function setup({
  href = 'https://seitenkino.test/',
  contactOnly = false,
  configure = () => ready,
  load = (script, window, turnstile) => { window.turnstile = turnstile; window.seitenKinoTurnstileReady(); },
  challenge = options => options.callback('mock-token'),
  post = () => response({ ok: true }),
} = {}) {
  const fields = {
    name: node({ value: ' Testnaam ', dataset: { error: 'name-fehler' } }),
    email: node({ value: 'test@example.com', validity: {}, dataset: { error: 'mail-fehler' } }),
    nachricht: node({ value: ' Bericht\nmet tekst ', dataset: { error: 'nachricht-fehler' } }),
    privacyAcknowledged: node({
      checked: true,
      dataset: { error: 'datenschutz-fehler' },
    }),
    website: node(),
  };
  // The validity state changes along with the native checkbox.
  Object.defineProperty(fields.privacyAcknowledged, 'validity', {
    get() { return { valueMissing: !this.checked }; },
  });
  const submit = node();
  const draftButton = node();
  const preview = node({ hidden: true });
  const draft = node();
  const mailLink = node();
  const status = node();
  const widget = node();
  const form = node({
    dataset: contactOnly ? { contactOnly: '' } : {},
    elements: fields,
    querySelector() { return submit; },
    reset() {
      this.resetCount = (this.resetCount ?? 0) + 1;
      for (const field of Object.values(fields)) field.value = '';
      fields.privacyAcknowledged.checked = false;
    },
  });
  const nodes = new Map(Object.entries({
    kontaktformular: form, 'anfrage-felder': node(), 'kontakt-status': status, 'kontakt-spampruefung': widget,
    'entwurf-vorbereiten': draftButton, mailentwurf: preview, 'entwurf-inhalt': draft, 'entwurf-oeffnen': mailLink,
    'kontakt-alternative': node(), 'home-structured-data': node(),
  }));
  for (const field of Object.values(fields)) {
    if (field.dataset.error) nodes.set(field.dataset.error, node({ id: field.dataset.error, hidden: true }));
  }

  const languages = [node({ dataset: { language: 'de' } }), node({ dataset: { language: 'nl' } })];
  const headline = node({ dataset: { i18n: 'contactTitle' } });
  const document = {
    documentElement: { lang: href.includes('/nl/') ? 'nl' : 'de' },
    getElementById: id => nodes.get(id),
    querySelectorAll: selector => {
      if (selector === '[data-language]') return languages;
      if (selector === '[data-i18n]') return [headline];
      return [];
    },
    createElement: () => node(),
    head: {
      append(script) {
        loadedScripts.push(script);
        load(script, window, turnstile);
      },
    },
  };
  const window = node();
  const turnstile = {
    render(container, options) {
      assert.equal(container, widget);
      assert.equal(options.sitekey, 'test-sitekey');
      renderOptions.push(options);
      challenge(options);
      return 'widget-id';
    },
    remove(id) { removedWidgets.push(id); },
  };
  const loadedScripts = [];
  const removedWidgets = [];
  const renderOptions = [];
  const requests = [];
  const historyCalls = [];
  const timers = new Map();
  let nextTimer = 0;
  const location = { href };
  const navigate = (method, state, title, url) => {
    historyCalls.push({ method, state, url: url.href });
    location.href = url.href;
  };
  const history = {
    pushState: (...args) => navigate('pushState', ...args),
    replaceState: (...args) => navigate('replaceState', ...args),
  };
  script.runInNewContext({
    graphs, translations, document, window, URL, location, history, AbortController,
    setTimeout(callback, delay) {
      timers.set(++nextTimer, { callback, delay });
      return nextTimer;
    },
    clearTimeout(id) { timers.delete(id); },
    async fetch(url, options) {
      assert.equal(url, '/api/kontakt');
      requests.push(options);
      return options.method === 'POST' ? post(options) : configure();
    },
  });

  return {
    document, nodes, window, fields, form, submit, draftButton, preview, draft, mailLink, status, loadedScripts,
    requests, removedWidgets, renderOptions, languages, location, historyCalls, headline, timers,
    submitForm: () => form.fire('submit'),
    switchLanguage: index => languages[index].fire('click', { button: 0 }),
  };
}

test('Builder erzeugt lokale Assets ohne die eigenständigen DE- und NL-Startseiten zu überschreiben', async (context) => {
  const builder = new URL('./build-marketing-home.mjs', import.meta.url);
  execFileSync(process.execPath, [fileURLToPath(builder), '--check']);
  const project = await mkdtemp(join(tmpdir(), 'seitenkino-home-builder-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  const inputs = [
    'review/build-marketing-home.mjs',
    'designstudien/seitenkino-02-marketing-de-nl-2026-12-06/SeitenKino_02_Marketing_DE_NL.html',
    'seitenkino/assets/fonts/HankenGrotesk.woff2',
    'seitenkino/assets/ki-gesicht-20261130.jpg',
  ];
  for (const input of inputs) {
    const target = join(project, input);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(fileURLToPath(new URL('../' + input, import.meta.url)), target);
  }
  const homepages = [
    ['seitenkino/index.html', '<!doctype html><html lang="de"><title>DE bleibt</title>'],
    ['seitenkino/nl/index.html', '<!doctype html><html lang="nl"><title>NL blijft</title>'],
  ];
  for (const [file, contents] of homepages) {
    const target = join(project, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents);
  }
  const fixtureBuilder = join(project, 'review/build-marketing-home.mjs');
  execFileSync(process.execPath, [fixtureBuilder]);
  execFileSync(process.execPath, [fixtureBuilder, '--check']);
  for (const [file, contents] of homepages) {
    assert.equal(await readFile(join(project, file), 'utf8'), contents, file);
  }
  assert.match(await readFile(join(project, 'seitenkino/assets/marketing-home-content.js'), 'utf8'), /export const translations\b/);
});

test('Eigenständige Startseiten haben SEO-Angaben, lokale Assets und bedienbare Kontaktformulare', async () => {
  const pages = [
    { lang: 'de', file: 'index.html', alternative: '/nl/', alternateLang: 'nl', privacy: '/datenschutz.html#kontaktformular', formId: 'anfrage' },
    { lang: 'nl', file: 'nl/index.html', alternative: '/', alternateLang: 'de', privacy: '/nl/privacy/#contactformulier', formId: 'kontaktformular' },
  ];
  for (const page of pages) {
    const html = await readFile(new URL('../seitenkino/' + page.file, import.meta.url), 'utf8');
    assert.ok(html.includes('<html lang="' + page.lang + '">'));
    assert.ok(html.includes('hreflang="x-default" href="https://seitenkino.de/"'));
    assert.ok(html.includes('href="' + page.privacy + '"'));
    assert.match(html, /<meta\b(?=[^>]*\bname="description")(?=[^>]*\bcontent="[^"]+")[^>]*>/);
    assert.match(html, /<link\b[^>]*\bhref="\/start\/layout\.css(?:\?[^"]*)?"/);
    assert.match(html, /<img\b[^>]*\bsrc="\/assets\/logo-v1-(?:Hell|Dunkel)\.svg"/);
    const contact = html.match(new RegExp('<form\\b(?=[^>]*\\bid="' + page.formId + '")[\\s\\S]*?<\\/form>'))?.[0];
    assert.ok(contact, page.lang + ' Kontaktformular');
    assert.match(contact, /<form\b[^>]*\baction="\/api\/kontakt"/);
    const privacy = contact.match(/<input\b(?=[^>]*\bname="privacyAcknowledged")(?=[^>]*\btype="checkbox")[^>]*>/)?.[0];
    assert.ok(privacy, page.lang + ' Datenschutzhinweis');
    assert.match(privacy, /\srequired(?=\s|>|=)/);
    assert.doesNotMatch(privacy, /\schecked(?=\s|>|=)/);
    assert.match(contact, /<textarea\b(?=[^>]*\bname="nachricht")(?=[^>]*\srequired(?=\s|>|=))[^>]*>/);
    const languageLink = [...html.matchAll(/<a\b[^>]*>/g)].find(([tag]) => (
      tag.includes('href="' + page.alternative + '"') && tag.includes('lang="' + page.alternateLang + '"')
    ));
    assert.ok(languageLink, page.lang + ' Sprachwechsel');
    assert.doesNotMatch(languageLink[0], /\bdata-language\b/);
    if (page.lang === 'nl') {
      assert.match(contact, /<form\b[^>]*\sdata-contact-only(?=\s|>|=)/);
      assert.match(html, /<script\b[^>]*\bsrc="\/assets\/marketing-home\.js(?:\?[^"]*)?"/);
      assert.match(html, /\bid="invite"/);
      assert.match(html, /2 testbedrijven gezocht/i);
    } else {
      assert.match(html, /\bid="invite"/);
    }
    assert.doesNotMatch(html, /data:(?:font|image)\/|<style>|<script>/);
  }
});

test('Alle NL-Kontaktformulare haben die vom Kontaktmodul verwendeten Elemente', async () => {
  const pages = ['nl','nl/voorbeelden/metallbau','kino/nl/contact'];
  const requiredIds = ['kontaktformular', 'anfrage-felder', 'kontakt-status', 'kontakt-spampruefung',
    'entwurf-vorbereiten', 'mailentwurf', 'entwurf-inhalt', 'entwurf-oeffnen', 'kontakt-alternative'];
  for (const page of pages) {
    const html = await readFile(new URL('../seitenkino/' + page + '/index.html', import.meta.url), 'utf8');
    const contact = html.match(/<form\b[^>]*\bid="kontaktformular"[\s\S]*?<\/form>/)?.[0];
    assert.ok(contact, page);
    const ids = [...contact.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    for (const id of requiredIds) assert.equal(ids.filter(value => value === id).length, 1, page + ': ' + id);
    for (const [, id] of contact.matchAll(/\sdata-error="([^"]+)"/g)) assert.ok(ids.includes(id), page + ': ' + id);
    assert.match(contact, /<textarea\b[^>]*\bid="entwurf-inhalt"[^>]*\breadonly\b/);
  }
});

test('NL-Kontaktmodus bewahrt HTML und Sprachroute und sendet simuliert auf Niederländisch', async () => {
  const app = setup({ href: 'https://seitenkino.test/nl/?bron=voorbeeld#kontakt', contactOnly: true });
  await advance();
  await app.switchLanguage(0);
  assert.equal(app.headline.textContent, '');
  assert.deepEqual(app.historyCalls, []);
  assert.equal(app.location.href, 'https://seitenkino.test/nl/?bron=voorbeeld#kontakt');
  await app.submitForm();
  assert.equal(app.renderOptions[0].language, 'nl');
  const [submitted] = app.requests.filter((request) => request.method === 'POST');
  assert.ok(submitted);
  const payload = JSON.parse(submitted.body);
  assert.equal(payload.language, 'nl');
  assert.equal(payload.privacyAcknowledged, true);
  assert.equal(payload.nachricht, 'Bericht\nmet tekst');
  assert.equal(app.status.textContent, translations.nl.delivered);
});

test('Konfigurationsstatus lädt beim Start, Pflichtfelder blockieren die Spam-Prüfung', async () => {
  const app = setup();
  app.fields.privacyAcknowledged.checked = false;
  await app.submitForm();
  assert.equal(app.requests.length, 1);
  assert.equal(app.loadedScripts.length, 0);
  assert.equal(app.fields.privacyAcknowledged.focused, true);
  assert.equal(app.nodes.get('datenschutz-fehler').textContent, translations.de.errorPrivacy);
  app.switchLanguage(1);
  assert.equal(app.nodes.get('datenschutz-fehler').textContent, translations.nl.errorPrivacy);
  assert.equal(app.fields.nachricht.value, ' Bericht\nmet tekst ');
  assert.equal(app.headline.textContent, translations.nl.contactTitle);
});

test('Sprachwechsel nutzt Routen und Browserhistorie ohne Formularinhalte in der URL', async () => {
  const app = setup({ href: 'https://seitenkino.test/?lang=nl&utm_source=example#kontakt' });
  assert.equal(app.document.documentElement.lang, 'nl');
  assert.equal(app.location.href, 'https://seitenkino.test/nl/?utm_source=example#kontakt');
  app.fields.privacyAcknowledged.checked = false;
  app.switchLanguage(0);
  assert.equal(app.document.documentElement.lang, 'de');
  assert.equal(app.languages[0].getAttribute('aria-current'), 'page');
  assert.equal(app.historyCalls.at(-1).method, 'pushState');
  assert.equal(app.historyCalls.at(-1).state, null);
  assert.equal(app.location.href, 'https://seitenkino.test/?utm_source=example#kontakt');
  app.location.href = 'https://seitenkino.test/nl/?utm_source=example#kontakt';
  app.window.fire('popstate');
  assert.equal(app.document.documentElement.lang, 'nl');
  assert.equal(app.fields.email.value, 'test@example.com');
  assert.equal(app.fields.privacyAcknowledged.checked, false);
  assert.equal(app.loadedScripts.length, 0);
});

test('Doppelklick sendet einmal, neue Eingaben bleiben beim bestätigten Versand erhalten', async () => {
  const verification = deferred();
  const delivery = deferred();
  const app = setup({
    href: 'https://seitenkino.test/nl/',
    challenge: options => verification.resolve(options),
    post: () => delivery.promise,
  });
  const sending = app.submitForm();
  await app.submitForm();
  const options = await verification.promise;
  assert.equal(options.language, 'nl');
  assert.equal(app.loadedScripts.length, 1);
  options.callback('mock-token');
  await advance();
  assert.equal(app.submit.disabled, true);
  assert.equal(app.requests.length, 2);
  assert.deepEqual(JSON.parse(app.requests[1].body), {
    name: 'Testnaam', email: 'test@example.com', nachricht: 'Bericht\nmet tekst', website: '',
    privacyAcknowledged: true, formVersion: 'marketing-home-v1', language: 'nl', source: 'home', token: 'mock-token',
  });
  app.fields.nachricht.value += '\nNieuwe tekst';
  app.switchLanguage(0);
  assert.equal(app.submit.textContent, translations.de.sending);
  delivery.resolve(response({ ok: true }));
  await sending;
  assert.match(app.fields.nachricht.value, /Nieuwe tekst$/);
  assert.equal(app.status.textContent, translations.de.deliveredWithEdits);
  assert.deepEqual(app.removedWidgets, ['widget-id']);
});

test('Korrekturen bei laufender Spam-Prüfung werden vor dem POST berücksichtigt', async () => {
  const verification = deferred();
  const app = setup({ challenge: options => verification.resolve(options) });
  const sending = app.submitForm();
  const options = await verification.promise;
  assert.equal(app.requests.length, 1);
  app.fields.email.value = 'corrected@example.com';
  app.fields.nachricht.value = 'Aktualisierte Nachricht.';
  options.callback('mock-token');
  await sending;
  const payload = JSON.parse(app.requests[1].body);
  assert.equal(payload.email, 'corrected@example.com');
  assert.equal(payload.nachricht, 'Aktualisierte Nachricht.');
  assert.equal(app.form.resetCount, 1);
  assert.equal(app.status.textContent, translations.de.delivered);
});

test('Eine während der Spam-Prüfung ungültig gewordene E-Mail-Adresse verhindert den POST', async () => {
  const verification = deferred();
  const app = setup({ challenge: options => verification.resolve(options) });
  const sending = app.submitForm();
  const options = await verification.promise;
  app.fields.email.value = 'unvollständig@';
  options.callback('mock-token');
  await sending;
  assert.equal(app.requests.length, 1);
  assert.equal(app.nodes.get('mail-fehler').textContent, translations.de.errorEmailFormat);
  assert.equal(app.fields.email.value, 'unvollständig@');
  assert.equal(app.fields.email.focused, true);
});

test('Die Zustimmung kann während der Spam-Prüfung zurückgenommen werden', async () => {
  const verification = deferred();
  const app = setup({ challenge: options => verification.resolve(options) });
  const sending = app.submitForm();
  const options = await verification.promise;
  app.fields.privacyAcknowledged.checked = false;
  options.callback('mock-token');
  await sending;
  assert.equal(app.requests.length, 1);
  assert.equal(app.nodes.get('datenschutz-fehler').textContent, translations.de.errorPrivacy);
  assert.equal(app.fields.nachricht.value, ' Bericht\nmet tekst ');
});

test('Erfolg setzt HTTP-Erfolg und JSON ok:true voraus', async () => {
  const rejected = [
    response({ ok: true }, 502),
    response({ ok: false }),
    response({ ok: 'true' }),
    { ok: true, json: async () => { throw new Error('not JSON'); } },
  ];
  for (const answer of rejected) {
    const app = setup({ post: () => answer });
    await app.submitForm();
    assert.equal(app.status.textContent, translations.de.deliveryUnknown);
    assert.equal(app.form.resetCount, undefined);
    assert.equal(app.fields.nachricht.value, ' Bericht\nmet tekst ');
    assert.equal(app.preview.hidden, true);
  }
  const app = setup();
  await app.submitForm();
  assert.equal(app.status.textContent, translations.de.delivered);
  assert.equal(app.form.resetCount, 1);
  assert.equal(app.fields.privacyAcknowledged.checked, false);
});

test('Bei Versandstörung ist der E-Mail-Entwurf eine separate Aktion', async () => {
  const app = setup({ configure: () => response({ ready: false }) });
  await advance();
  assert.equal(app.status.textContent, translations.de.unavailable);
  await app.submitForm();
  assert.equal(app.preview.hidden, true);
  assert.equal(app.requests.length, 2);
  assert.equal(app.loadedScripts.length, 0);
  app.draftButton.fire('click');
  assert.equal(app.preview.hidden, false);
  assert.ok(app.mailLink.href.startsWith('mailto:Info@SeitenKino.de?'));
  assert.match(decodeURIComponent(app.mailLink.href), /Bericht\r\nmet tekst/);
  app.switchLanguage(1);
  assert.ok(app.mailLink.href.includes(encodeURIComponent(translations.nl.mailSubject)));
  assert.equal(app.status.textContent, translations.nl.unavailable);
});

test('Scriptfehler, abgelaufene Challenge und API-Fehler sind lokalisiert', async () => {
  const failingScript = setup({ href: 'https://seitenkino.test/nl/', load: script => script.fire('error') });
  await failingScript.submitForm();
  assert.equal(failingScript.status.textContent, translations.nl.securityLoad);
  assert.equal(failingScript.requests.length, 1);
  const expired = setup({ challenge: options => options['timeout-callback']() });
  await expired.submitForm();
  assert.equal(expired.status.textContent, translations.de.securityTimeout);
  assert.equal(expired.requests.length, 1);
  const failure = setup({ post: () => response({ ok: false, error: 'send' }, 502) });
  await failure.submitForm();
  assert.equal(failure.status.textContent, translations.de.deliveryFailed);
  assert.equal(failure.fields.nachricht.value, ' Bericht\nmet tekst ');
});

test('Unklare Versandbestätigung warnt vor Doppelversand und behält die Eingaben', async () => {
  const cases = [
    () => response({ ok: false, error: 'send-unknown' }, 502),
    () => { throw new TypeError('Network error'); },
  ];
  for (const post of cases) {
    const app = setup({ href: 'https://seitenkino.test/nl/', post });
    await app.submitForm();
    assert.equal(app.status.textContent, translations.nl.deliveryUnknown);
    assert.match(app.status.textContent, /telefonisch/);
    assert.equal(app.requests.length, 2);
    assert.equal(app.form.resetCount, undefined);
    assert.equal(app.fields.nachricht.value, ' Bericht\nmet tekst ');
  }
});
