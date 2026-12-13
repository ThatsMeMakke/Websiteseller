import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { runIndexNow } from './submit-indexnow.mjs';

const origin = 'https://seitenkino.de';
const endpoint = 'https://api.indexnow.org/indexnow';
const key = '0123456789abcdef0123456789abcdef';
const expectedUrls = [
  '/',
  '/marketing/',
  '/webdesign/',
  '/werbung-inhalte/',
  '/website-fuer-handwerker/',
  '/nl/',
  '/nl/marketing/',
  '/nl/webdesign/',
  '/nl/reclame-content/',
  '/nl/website-voor-vakbedrijven/',
  '/ueber-uns/',
  '/nl/over-ons/',
].map((path) => origin + path);

function sitemap(...urls) {
  const entries = urls.map((url) => `<url><loc>${url}</loc></url>`).join('');
  return `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`;
}

function mockFetch(...responses) {
  const calls = [];
  return {
    calls,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      assert.ok(responses.length, 'Unerwartete Netzwerkanfrage');
      return responses.shift();
    },
  };
}

test('Standardlauf liest die zwölf öffentlichen DE/NL-URLs und stellt keine Netzwerkanfrage', async () => {
  const { calls, fetchImpl } = mockFetch();
  const result = await runIndexNow({ fetchImpl });
  assert.deepEqual([...result.urlList].sort(), [...expectedUrls].sort());
  assert.equal(result.status, null);
  assert.match(result.message, /Trockenlauf/);
  assert.deepEqual(calls, []);
});

test('CLI-Ziele und unbekannte Optionen werden auch mit --submit abgelehnt', async () => {
  const { calls, fetchImpl } = mockFetch();
  await assert.rejects(runIndexNow({ args: ['--submit', expectedUrls[0]], fetchImpl }), /Verwendung/);
  assert.deepEqual(calls, []);
});

test('Sitemap-Ziele werden vor jeder Netzwerkanfrage validiert', async () => {
  const invalidUrls = [
    'keine URL',
    'https://example.com/',
    'https://seitenkino.de.example.com/',
    'http://seitenkino.de/',
    'https://benutzer@seitenkino.de/',
    'https://seitenkino.de:8080/',
    `${origin}/?token=privat`,
    `${origin}/#vorschau`,
    `${origin}/api/`,
    `${origin}/api/kontakt`,
    `${origin}/beispiele/`,
    `${origin}/beispiele/gartenbau/`,
    `${origin}/%61pi/`,
    `${origin}/ki-beratung/../api/`,
  ];
  for (const url of invalidUrls) {
    const { calls, fetchImpl } = mockFetch();
    await assert.rejects(runIndexNow({
      args: ['--submit'], xml: sitemap(expectedUrls[0], url), key, fetchImpl,
    }), /URL in der Sitemap/);
    assert.deepEqual(calls, []);
  }
});

test('Eine leere Sitemap und eine ungültige lokale Schlüsseldatei verhindern den Versand', async () => {
  const { calls, fetchImpl } = mockFetch();
  await assert.rejects(runIndexNow({
    args: ['--submit'], xml: sitemap(), key, fetchImpl,
  }), /keine URLs/);
  await assert.rejects(runIndexNow({
    args: ['--submit'], xml: sitemap(expectedUrls[0]), key: 'kein-schluessel', fetchImpl,
  }), /Schlüssel/);
  assert.deepEqual(calls, []);
});

test('Fehlerhafte, umgeleitete oder fehlende Live-Schlüsseldatei verhindert den POST', async () => {
  for (const response of [
    new Response('falscher Schlüssel'),
    new Response(null, { status: 404 }),
    new Response(null, { status: 302, headers: { location: 'https://example.com/' } }),
  ]) {
    const { calls, fetchImpl } = mockFetch(response);
    await assert.rejects(runIndexNow({
      args: ['--submit'], xml: sitemap(...expectedUrls), key, fetchImpl,
    }), /Schlüsseldatei/);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.method, 'GET');
    assert.equal(calls[0].options.redirect, 'error');
  }
});

test('Nach der Schlüsselprüfung geht genau ein POST mit zwölf eindeutigen URLs raus', async () => {
  const { calls, fetchImpl } = mockFetch(
    new Response(key),
    new Response(null, { status: 200 }),
  );
  const result = await runIndexNow({
    args: ['--submit'], xml: sitemap(...expectedUrls, expectedUrls[0]), key, fetchImpl,
  });
  const keyLocation = `${origin}/${key}.txt`;
  assert.deepEqual(result.urlList, expectedUrls);
  assert.equal(result.status, 200);
  assert.match(result.message, /angenommen/);
  assert.match(result.message, /Indexierung/);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, keyLocation);
  assert.equal(calls[0].options.method, 'GET');
  assert.equal(calls[1].url, endpoint);
  assert.equal(calls[1].options.method, 'POST');
  assert.equal(calls[1].options.redirect, 'error');
  assert.equal(calls[1].options.headers['Content-Type'], 'application/json; charset=utf-8');
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    host: 'seitenkino.de', key, keyLocation, urlList: expectedUrls,
  });
  assert.ok(calls.every(({ options }) => options.signal instanceof AbortSignal));
});

test('HTTP 202 meldet die ausstehende Schlüsselprüfung', async () => {
  const { fetchImpl } = mockFetch(new Response(key), new Response(null, { status: 202 }));
  const result = await runIndexNow({
    args: ['--submit'], xml: sitemap(...expectedUrls), key, fetchImpl,
  });
  assert.equal(result.status, 202);
  assert.match(result.message, /Schlüsselprüfung steht aus/);
});

test('HTTP-Fehler werden ohne Wiederholung als Fehler gemeldet', async () => {
  for (const status of [403, 429, 500]) {
    const { calls, fetchImpl } = mockFetch(new Response(key), new Response(null, { status }));
    await assert.rejects(runIndexNow({
      args: ['--submit'], xml: sitemap(...expectedUrls), key, fetchImpl,
    }), new RegExp(`HTTP ${status}`));
    assert.equal(calls.length, 2);
  }
});
