import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const site = new URL('../seitenkino/', import.meta.url);
const host = 'seitenkino.de';
const origin = `https://${host}`;
const endpoint = 'https://api.indexnow.org/indexnow';
const keyPattern = /^[a-f0-9]{32}$/;
const pagePath = /^\/(?:[a-z0-9-]+\/)*$/;
const timeoutMs = 10_000;

function sitemapUrls(xml) {
  const markup = xml.replace(/<!--[\s\S]*?-->/g, '');
  const entries = [...markup.matchAll(/<loc>([\s\S]*?)<\/loc>/g)];
  if (entries.length === 0) throw new Error('Die Sitemap enthält keine URLs.');

  const urls = entries.map(([, value], index) => {
    const url = value.trim();
    const path = url.slice(origin.length);
    const firstSegment = path.split('/')[1];
    if (!url.startsWith(origin) || !pagePath.test(path) ||
        firstSegment === 'api' || firstSegment === 'beispiele') {
      throw new Error(`Unzulässige URL in der Sitemap (Position ${index + 1}).`);
    }
    return url;
  });
  return [...new Set(urls)];
}

function keyContents(text) {
  return text.replace(/\r?\n$/, '');
}

async function localKey() {
  const entries = await readdir(site, { withFileTypes: true });
  const files = entries.filter((entry) =>
    entry.isFile() && entry.name.endsWith('.txt') && keyPattern.test(entry.name.slice(0, -4)));
  if (files.length !== 1) {
    throw new Error('Im Website-Stamm muss genau eine IndexNow-Schlüsseldatei (32 Hex-Zeichen, .txt) liegen.');
  }
  const [{ name }] = files;
  const key = name.slice(0, -4);
  if (keyContents(await readFile(new URL(name, site), 'utf8')) !== key) {
    throw new Error('Die lokale IndexNow-Schlüsseldatei stimmt nicht mit ihrem Dateinamen überein.');
  }
  return key;
}

async function checkPublicKey(fetchImpl, keyLocation, key) {
  let response;
  let contents;
  try {
    response = await fetchImpl(keyLocation, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 200) contents = keyContents(await response.text());
  } catch {
    throw new Error('Die öffentliche IndexNow-Schlüsseldatei konnte nicht direkt gelesen werden.');
  }

  if (response.status !== 200) {
    throw new Error(`Die öffentliche IndexNow-Schlüsseldatei liefert HTTP ${response.status}.`);
  }
  if (contents !== key) {
    throw new Error('Die öffentliche IndexNow-Schlüsseldatei enthält einen anderen Wert als erwartet.');
  }
}

export async function runIndexNow({ args = [], xml, key, fetchImpl = globalThis.fetch } = {}) {
  const submit = args.length === 1 && args[0] === '--submit';
  if (args.length > 0 && !submit) {
    throw new Error('Verwendung: node review/submit-indexnow.mjs [--submit]');
  }
  const urlList = sitemapUrls(xml ?? await readFile(new URL('sitemap.xml', site), 'utf8'));
  const submissionKey = key ?? await localKey();
  if (!keyPattern.test(submissionKey)) throw new Error('Der lokale IndexNow-Schlüssel ist ungültig.');

  if (!submit) {
    return { urlList, status: null, message: 'Trockenlauf. Es wurde keine Netzwerkanfrage gesendet.' };
  }

  const keyLocation = `${origin}/${submissionKey}.txt`;
  await checkPublicKey(fetchImpl, keyLocation, submissionKey);

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key: submissionKey, keyLocation, urlList }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new Error('Für den IndexNow-Versand liegt keine Antwort vor. Der Empfang ist unklar.');
  }

  const { status } = response;
  switch (status) {
    case 200:
      return { urlList, status, message: 'HTTP 200: IndexNow hat die URLs angenommen. Die Indexierung ist damit nicht bestätigt.' };
    case 202:
      return { urlList, status, message: 'HTTP 202: IndexNow hat die URLs angenommen. Die Schlüsselprüfung steht aus.' };
    default:
      throw new Error(`IndexNow hat die Annahme mit HTTP ${status} nicht bestätigt.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runIndexNow({ args: process.argv.slice(2) });
    console.log(result.message);
    console.log(result.urlList.join('\n'));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
