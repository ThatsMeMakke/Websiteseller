import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequestGet, onRequestPost } from '../seitenkino/functions/api/kontakt.js';
import { bookableDates, slotsFor } from '../seitenkino/functions/api/termin.js';

const env = {
  TURNSTILE_SITE_KEY: 'public-test-key',
  TURNSTILE_SECRET_KEY: 'test-holder-for-turnstile',
  BREVO_API_KEY: 'test-holder-for-brevo',
};
const payload = {
  name: ' Voorbeeld ',
  email: 'inbox@example.test',
  nachricht: 'Hallo,\nik heb een vraag.',
  privacyAcknowledged: true,
  formVersion: 'marketing-home-v1',
  token: 'test-token',
};

function request(data, options = env) {
  return onRequestPost({
    env: options,
    request: new Request('https://seitenkino.test/api/kontakt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    }),
  });
}

function stubNetwork(context, { verify = true, deliveryStatus = 201, transportError = false } = {}) {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({ success: verify });
    }
    if (url === 'https://api.brevo.com/v3/smtp/email') {
      if (transportError) throw new TypeError('Network error');
      return Response.json({}, { status: deliveryStatus });
    }
    throw new Error('Unbekannter externer Dienst: ' + url);
  });
  return calls;
}

test('GET veröffentlicht ausschließlich Bereitschaft und den öffentlichen Sitekey', async () => {
  assert.deepEqual(await onRequestGet({ env }).json(), { ready: true, sitekey: 'public-test-key' });
  assert.deepEqual(await onRequestGet({ env: {} }).json(), { ready: false, sitekey: null });
});

test('Versionsfeld, fehlender Datenschutzhaken und leere Nachricht werden vor Turnstile abgewiesen', async context => {
  const calls = stubNetwork(context);
  const malformed = [
    [null, 400, 'bad-request'],
    [[], 400, 'bad-request'],
    [{ ...payload, formVersion: 'unknown' }, 400, 'bad-request'],
    [{ ...payload, privacyAcknowledged: false }, 422, 'privacy'],
    [{ ...payload, privacyAcknowledged: undefined }, 422, 'privacy'],
    [{ ...payload, privacyAcknowledged: 'true' }, 422, 'privacy'],
    [{ ...payload, nachricht: ' \r\n ' }, 422, 'invalid'],
    [{ ...payload, nachricht: {} }, 422, 'invalid'],
    [{ ...payload, formVersion: undefined, privacyAcknowledged: undefined, nachricht: '' }, 422, 'invalid'],
  ];
  for (const [body, code, error] of malformed) {
    const result = await request(body);
    assert.equal(result.status, code);
    assert.deepEqual(await result.json(), { ok: false, error });
  }
  assert.equal(calls.length, 0);
});

test('Eine neue Anfrage durchläuft Turnstile vor Brevo und übermittelt den Nachrichtentext', async context => {
  const calls = stubNetwork(context);
  const result = await request(payload);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { ok: true });
  assert.equal(calls.length, 2);
  const [verification, delivery] = calls;
  assert.match(verification.url, /turnstile\/v0\/siteverify$/);
  assert.equal(verification.options.body.get('response'), 'test-token');
  assert.match(delivery.url, /brevo\.com\/v3\/smtp\/email$/);
  const mail = JSON.parse(delivery.options.body);
  assert.equal(mail.replyTo.email, 'inbox@example.test');
  assert.equal(mail.replyTo.name, 'Voorbeeld');
  assert.match(mail.textContent, /Hallo,\nik heb een vraag\.$/);
});

test('Eine abgelehnte Spam-Prüfung löst keinen Mailversand aus', async context => {
  const calls = stubNetwork(context, { verify: false });
  const result = await request(payload);
  assert.equal(result.status, 403);
  assert.deepEqual(await result.json(), { ok: false, error: 'captcha' });
  assert.equal(calls.length, 1);
});

test('Eine eindeutige Brevo-Ablehnung wird dem Browser als Versandfehler gemeldet', async context => {
  stubNetwork(context, { deliveryStatus: 400 });
  const result = await request(payload);
  assert.equal(result.status, 502);
  assert.deepEqual(await result.json(), { ok: false, error: 'send' });
});

for (const [label, failure] of [
  ['Netzabbruch', { transportError: true }],
  ['HTTP 408', { deliveryStatus: 408 }],
  ['HTTP 503', { deliveryStatus: 503 }],
]) {
  test('Brevo ' + label + ' erlaubt keine sichere Versandaussage', async context => {
    const calls = stubNetwork(context, failure);
    const result = await request(payload);
    assert.equal(result.status, 502);
    assert.deepEqual(await result.json(), { ok: false, error: 'send-unknown' });
    assert.equal(calls.length, 2);

    const { privacyAcknowledged, formVersion, ...legacy } = payload;
    const previousResult = await request(legacy);
    assert.equal(previousResult.status, 502);
    assert.deepEqual(await previousResult.json(), { ok: false, error: 'send' });
    assert.equal(calls.length, 4);
  });
}

test('Alte Terminanfragen ohne Nachricht und unversionierte Kontaktanfragen funktionieren weiter', async context => {
  const calls = stubNetwork(context);
  const legacy = { name: payload.name, email: payload.email, token: payload.token };
  const date = bookableDates()[0];
  const result = await request({
    ...legacy,
    tel: '0123 4567',
    termin_datum: date,
    termin_zeit: slotsFor(date, 30)[0],
    termin_dauer: 30,
  });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { ok: true, booked: false });
  const plain = await request({ ...legacy, nachricht: 'Nachricht der bisherigen Seite' });
  assert.deepEqual(await plain.json(), { ok: true });
  assert.equal(calls.length, 4);
});

test('Optional request is context only, no slot or reservation', async context => {
  const calls = stubNetwork(context);
  const result = await request({ ...payload, language: 'nl', source: 'trade', meetingWish: 'maandagmiddag' });
  assert.equal(result.status, 200);
  assert.equal(calls.length, 2);
  const mail = JSON.parse(calls[1].options.body);
  assert.match(mail.textContent, /Formularsprache: NL\nEinstieg: Handwerk\nTerminwunsch \(unbestätigt\): maandagmiddag/);
  assert.match(mail.textContent, /Hallo,\nik heb een vraag\.$/);
});
test('Reject unlisted origins, wrong languages and multiline or oversized wishes before delivery', async context => {
  const calls = stubNetwork(context);
  for (const extra of [{ source: 'https://example.test/' }, { source: 'constructor' }, { language: 'xyz' }, { meetingWish: 'one\ntwo' }, { meetingWish: 'x'.repeat(101) }]) {
    assert.equal((await request({ ...payload, ...extra })).status, 422);
  }
  assert.equal(calls.length, 0);
});
