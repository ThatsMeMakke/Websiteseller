import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Script } from 'node:vm';

const source = await readFile(new URL('../seitenkino/assets/site.js', import.meta.url), 'utf8');
const site = new Script(source, { filename: 'site.js' });

function node(properties = {}) {
  const attributes = new Map();
  const classes = new Set();
  const children = new Map();
  const events = new Map();
  return {
    value: '', dataset: {}, hidden: false, disabled: false, textContent: '', children, classes,
    classList: {
      add: name => classes.add(name),
      toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
    },
    querySelector: selector => children.get(selector) || null,
    querySelectorAll: selector => children.get(selector) || [],
    addEventListener(name, callback) { events.set(name, callback); },
    fire(name, event = {}) { return events.get(name)?.({ preventDefault() {}, ...event }); },
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: name => attributes.get(name) || null,
    removeAttribute: name => attributes.delete(name),
    setCustomValidity(message) { this.validationMessage = message; },
    reportValidity() { this.checked = true; },
    focus() { this.focused = true; },
    select() { this.selected = true; },
    scrollIntoView() { this.scrolled = true; },
    remove() { this.removed = true; },
    ...properties,
  };
}

const response = (body, status = 200) => ({ status, ok: status < 400, json: async () => body });
const ready = { ready: true, sitekey: 'non-secret-test-sitekey' };
const token = 'mock-turnstile-token';

function deferred() {
  let resolve;
  const promise = new Promise(complete => { resolve = complete; });
  return { promise, resolve };
}

function setup({
  config = ready,
  send = () => response({ ok: true }),
  challenge = hooks => hooks.callback(token),
  loadScript = (script, window, turnstile) => {
    window.turnstile = turnstile;
    window.seitenKinoTurnstileReady();
  },
  clipboard = async () => {},
  contact = true,
  initialTopic = 'Excel & Auswertungen',
} = {}) {
  const form = node({ reset() { this.resetCount = (this.resetCount || 0) + 1; } });
  const values = { person: ' Beispiel Name ', business: 'Testbetrieb', email: 'test@example.com', phone: '', idea: ' Monatsliste ordnen ', website: '', topic: initialTopic };
  form.elements = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, node({ value })]));
  form.elements.idea.maxLength = 1800;
  form.elements.topic.options = ['Erst einmal gemeinsam schauen', 'Excel & Auswertungen', 'Website & Betreuung'].map(value => ({ value }));
  const button = node({ disabled: true, textContent: 'Nachricht senden' });
  const status = node();
  const preview = node({ hidden: true });
  const draft = node();
  const draftButton = node({ hidden: true });
  const mailto = node();
  const copy = node();
  const copyStatus = node();
  const widget = node();
  for (const [selector, element] of Object.entries({
    'button[type="submit"]': button,
    '.form-status': status,
    '.turnstile-widget, [data-turnstile]': widget,
    '.draft-preview': preview,
    '.draft-text': draft,
    '.draft-fallback': draftButton,
    '.draft-mail': mailto,
    '.copy-draft': copy,
    '.copy-status': copyStatus,
  })) form.children.set(selector, element);

  const menu = node({ hidden: true });
  const nav = node();
  const controls = node({ hidden: true });
  const panels = ['first', 'second'].map(panel => node({ dataset: { panel } }));
  const exampleButtons = ['first', 'second'].map(example => node({ dataset: { example } }));
  const explorer = node();
  explorer.children.set('.example-controls', controls);
  explorer.children.set('[data-example]', exampleButtons);
  explorer.children.set('[data-panel]', panels);

  const starterField = node();
  const starterButton = node({ disabled: true });
  const starter = node();
  const starterStatus = node();
  starter.children.set('.starter-text', starterField);
  starter.children.set('button[type="submit"]', starterButton);
  starter.children.set('.starter-status', starterStatus);
  const starterChoice = node({ dataset: { starter: ' Tabellen ordnen ', starterTopic: 'Excel & Auswertungen' } });
  const websiteChoice = node({ dataset: { starter: 'Website betreuen', starterTopic: 'Website & Betreuung' } });

  const document = node({ documentElement: node(), getElementById: () => null, createElement: () => node() });
  document.children.set('.menu-toggle', menu);
  document.children.set('.main-nav', nav);
  document.children.set('.example-explorer', [explorer]);
  if (contact) {
    document.children.set('.contact-form', form);
    document.children.set('.starter-form', starter);
    document.children.set('.starter-choice', [starterChoice, websiteChoice]);
  }

  const requests = [];
  const scripts = [];
  const removed = [];
  const window = {};
  const turnstile = {
    render(container, options) {
      assert.equal(container, widget);
      assert.equal(options.sitekey, ready.sitekey);
      assert.equal(options.appearance, 'interaction-only');
      assert.equal(options.size, 'compact');
      challenge(options);
      return 'widget-id';
    },
    remove: id => removed.push(id),
  };
  document.head = { append(script) { scripts.push(script); loadScript(script, window, turnstile); } };

  site.runInNewContext({
    document, window, AbortController, setTimeout, clearTimeout,
    navigator: { clipboard: { writeText: clipboard } },
    requestAnimationFrame: callback => callback(),
    async fetch(url, options) {
      assert.equal(url, '/api/kontakt');
      requests.push(options);
      return options.method === 'POST' ? send() : response(config);
    },
  });

  return {
    document, window, form, button, status, preview, draft, draftButton, mailto, copy, copyStatus,
    menu, nav, controls, panels, exampleButtons, starter, starterButton, starterField, starterStatus,
    starterChoice, websiteChoice,
    requests, scripts, removed,
  };
}

test('valid submission loads Turnstile lazily and overlapping submissions dispatch only one POST', async () => {
  const { promise: verifying, resolve: onVerify } = deferred();
  const { promise: posting, resolve: onPost } = deferred();
  const { promise: accepted, resolve: onAccept } = deferred();
  const fixture = setup({ challenge: onVerify, send() { onPost(); return accepted; } });
  const { form, button, status, preview, requests, scripts, removed } = fixture;
  assert.equal(requests.length, 0);
  assert.equal(scripts.length, 0);
  assert.equal(button.disabled, false);

  const submitting = form.fire('submit');
  const challenge = await verifying;
  assert.equal(button.disabled, true);
  assert.equal(status.dataset.state, '');
  assert.match(scripts[0].src, /^https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?/);
  assert.equal(requests.length, 1);
  await form.fire('submit');
  challenge.callback(token);
  await posting;
  await form.fire('submit');
  assert.equal(requests.length, 2);
  assert.equal(button.disabled, true);
  assert.equal(status.dataset.state, '');
  assert.deepEqual(JSON.parse(requests[1].body), {
    name: 'Beispiel Name', firma: 'Testbetrieb', email: 'test@example.com', tel: '',
    nachricht: 'Thema: Excel & Auswertungen\n\nMonatsliste ordnen', website: '', token,
  });

  onAccept(response({ ok: true }));
  await submitting;
  assert.equal(status.dataset.state, 'success');
  assert.equal(form.resetCount, 1);
  assert.equal(preview.hidden, true);
  assert.equal(button.disabled, false);
  assert.deepEqual(removed, ['widget-id']);
});

test('missing configuration exposes a draft and does not contact Turnstile or POST', async () => {
  const { form, status, preview, draft, mailto, requests, scripts } = setup({ config: { ready: false } });
  await form.fire('submit');
  assert.equal(status.dataset.state, 'error');
  assert.equal(preview.hidden, false);
  assert.match(draft.value, /Monatsliste ordnen/);
  assert.match(mailto.href, /^mailto:Info@SeitenKino\.de\?/);
  assert.equal(new URL(mailto.href).searchParams.get('body'), draft.value);
  assert.equal(requests.length, 1);
  assert.equal(scripts.length, 0);
  assert.equal(form.resetCount, undefined);
});

test('blocked Turnstile script preserves the entry and offers the draft', async () => {
  const { form, button, status, preview, requests, scripts } = setup({
    loadScript: script => script.fire('error'),
  });
  await form.fire('submit');
  assert.equal(status.dataset.state, 'error');
  assert.equal(preview.hidden, false);
  assert.equal(requests.length, 1);
  assert.equal(scripts[0].removed, true);
  assert.equal(form.elements.idea.value, ' Monatsliste ordnen ');
  assert.equal(button.disabled, false);
});

test('interactive verification failure announces the fallback and allows a fresh attempt', async () => {
  let callbacks;
  const { form, status, preview, requests, removed } = setup({ challenge: hooks => { callbacks = hooks; } });
  const submitting = form.fire('submit');
  await new Promise(resolve => setImmediate(resolve));
  callbacks['before-interactive-callback']();
  assert.match(status.textContent, /Spam-Prüfung/);
  callbacks['error-callback']();
  await submitting;
  assert.equal(preview.hidden, false);
  assert.equal(requests.length, 1);
  assert.deepEqual(removed, ['widget-id']);

  const retrying = form.fire('submit');
  await new Promise(resolve => setImmediate(resolve));
  callbacks.callback(token);
  await retrying;
  assert.equal(status.dataset.state, 'success');
  assert.equal(requests.length, 3);
});

test('server-side challenge rejection, mail failure and unreadable response never report success', async t => {
  for (const [label, send, statusPattern] of [
    ['challenge rejected', () => response({ ok: false, error: 'captcha' }, 403), /Spam-Prüfung/],
    ['mail service failed', () => response({ ok: false, error: 'send' }, 502), /nicht bestätigt/],
    ['unreadable response', () => ({ json: async () => { throw new Error('Invalid response'); } }), /nicht bestätigt/],
    ['unexpected 200', () => response({ accepted: true }), /nicht bestätigt/],
  ]) {
    await t.test(label, async () => {
      const { form, status, preview, requests } = setup({ send });
      await form.fire('submit');
      assert.equal(status.dataset.state, 'error');
      assert.match(status.textContent, statusPattern);
      assert.equal(preview.hidden, false);
      assert.equal(requests.filter(request => request.method === 'POST').length, 1);
      assert.equal(form.resetCount, undefined);
    });
  }
});

test('native plus custom validation prevents a request for blank content', async () => {
  const { form, requests, status } = setup();
  form.elements.idea.value = '   ';
  await form.fire('submit');
  assert.equal(requests.length, 0);
  assert.equal(form.elements.idea.getAttribute('aria-invalid'), 'true');
  assert.equal(form.elements.idea.checked, true);
  assert.match(status.textContent, /verbessern/);
  form.fire('input');
  assert.equal(form.elements.idea.getAttribute('aria-invalid'), null);
});

test('a filled honeypot does not turn its empty API acknowledgement into delivery success', async () => {
  const { form, status } = setup();
  form.elements.website.value = 'example.com';
  await form.fire('submit');
  assert.equal(status.dataset.state, 'error');
  assert.equal(form.resetCount, undefined);
});

test('if copying is blocked the draft can still be selected and copied manually', async () => {
  const { form, copy, draft, copyStatus } = setup({ config: { ready: false }, clipboard: async () => { throw new Error('Clipboard blocked'); } });
  await form.fire('submit');
  await copy.fire('click');
  assert.equal(draft.selected, true);
  assert.match(copyStatus.textContent, /selbst kopieren/);
});

test('choosing the secondary email option prepares a draft without dispatching', () => {
  const { draftButton, preview, draft, status, requests, scripts } = setup();
  assert.equal(draftButton.hidden, false);
  draftButton.fire('click');
  assert.equal(preview.hidden, false);
  assert.equal(draft.focused, true);
  assert.match(status.textContent, /dort ab/);
  assert.equal(requests.length, 0);
  assert.equal(scripts.length, 0);
});

test('text edited while a submission is pending is kept after acceptance', async () => {
  const { promise: verifying, resolve: onVerify } = deferred();
  const { form, status } = setup({ challenge: onVerify });
  const submitting = form.fire('submit');
  const challenge = await verifying;
  form.elements.idea.value = 'Geänderte Beschreibung';
  form.fire('input');
  challenge.callback(token);
  await submitting;
  assert.equal(status.dataset.state, 'success');
  assert.match(status.textContent, /neueren Änderungen/);
  assert.equal(form.elements.idea.value, 'Geänderte Beschreibung');
  assert.equal(form.resetCount, undefined);
});

test('menu Escape restores focus and example buttons change the visible panel', () => {
  const { document, menu, nav, controls, panels, exampleButtons } = setup({ contact: false });
  assert.equal(menu.hidden, false);
  menu.fire('click');
  assert.equal(menu.getAttribute('aria-expanded'), 'true');
  assert.equal(nav.classes.has('is-open'), true);
  document.fire('keydown', { key: 'Escape' });
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  assert.equal(menu.focused, true);
  assert.equal(controls.hidden, false);
  assert.deepEqual(panels.map(panel => panel.hidden), [false, true]);
  exampleButtons[1].fire('click');
  assert.deepEqual(panels.map(panel => panel.hidden), [true, false]);
  assert.equal(exampleButtons[1].getAttribute('aria-pressed'), 'true');
});

test('starter transfers text and topic into the contact form without dispatching', () => {
  const { form, starter, starterButton, starterChoice, starterField, status, requests } = setup({
    initialTopic: 'Erst einmal gemeinsam schauen',
  });
  form.elements.idea.value = '';
  form.elements.person.value = '';
  assert.equal(starterButton.disabled, false);
  starterChoice.fire('click');
  assert.equal(starterField.value, ' Tabellen ordnen ');
  starter.fire('submit');
  assert.equal(form.elements.idea.value, 'Tabellen ordnen');
  assert.equal(form.elements.topic.value, 'Excel & Auswertungen');
  assert.equal(form.elements.person.focused, true);
  assert.equal(form.elements.idea.focused, undefined);
  assert.match(status.textContent, /übernommen/);
  assert.equal(requests.length, 0);
});

test('starter choices replace untouched suggestions while preserving user-written or edited text', () => {
  const { starterChoice, websiteChoice, starterField, starterStatus } = setup();
  starterChoice.fire('click');
  websiteChoice.fire('click');
  assert.equal(starterField.value, 'Website betreuen');

  starterField.value = 'Ich brauche eine neue Website für unsere Werkstatt.';
  starterField.fire('input');
  starterChoice.fire('click');
  assert.equal(starterField.value, 'Ich brauche eine neue Website für unsere Werkstatt.');
  assert.equal(starterChoice.getAttribute('aria-pressed'), 'true');
  assert.equal(websiteChoice.getAttribute('aria-pressed'), 'false');
  assert.match(starterStatus.textContent, /Excel & Auswertungen/);
  assert.match(starterStatus.textContent, /Text bleibt erhalten/);
});

test('starter appends new content once and preserves a manually chosen contact topic', () => {
  const { form, starter, starterChoice, starterField, status, requests } = setup({
    initialTopic: 'Erst einmal gemeinsam schauen',
  });
  const existing = 'Eigene Beschreibung im Kontaktformular.';
  const addition = 'Noch eine eigene Idee.\n\nMit zweitem Absatz.';
  form.elements.idea.value = existing;
  form.elements.email.value = '';
  form.elements.topic.value = 'Website & Betreuung';
  form.elements.topic.fire('change');
  starterField.value = addition;
  starterChoice.fire('click');
  starter.fire('submit');
  assert.equal(form.elements.idea.value, `${existing}\n\n${addition}`);
  assert.equal(form.elements.topic.value, 'Website & Betreuung');
  assert.equal(form.elements.email.focused, true);
  assert.match(status.textContent, /ergänzt.*Thema bleibt erhalten/);

  starter.fire('submit');
  assert.equal(form.elements.idea.value, `${existing}\n\n${addition}`);
  assert.equal(form.elements.topic.value, 'Website & Betreuung');
  assert.match(status.textContent, /bereits/);
  assert.equal(requests.length, 0);
});

test('when the contact description is full, both texts remain available for editing', () => {
  const { form, starter, starterField, starterStatus } = setup();
  const existing = 'x'.repeat(form.elements.idea.maxLength);
  form.elements.idea.value = existing;
  starterField.value = 'Zusätzlicher Absatz';
  starter.fire('submit');
  assert.equal(form.elements.idea.value, existing);
  assert.equal(starterField.value, 'Zusätzlicher Absatz');
  assert.match(starterStatus.textContent, /1800 Zeichen/);
  assert.equal(form.scrolled, undefined);
});
