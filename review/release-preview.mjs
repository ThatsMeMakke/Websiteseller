import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { onRequest as streamSpot } from '../seitenkino/functions/kino/assets/ufo.mp4/index.js';

async function serveSpot(url, request, response) {
  const ASSETS = { async fetch(asset) {
    const path = new URL(asset.url).pathname;
    if (!/^\/kino\/assets\/ufo-2212-[0-4]\.part$/.test(path)) return new Response(null, {status:404});
    const bytes = await readFile(resolve(site,'.'+path));
    const range = byteRange(asset.headers.get('Range'),bytes.length);
    return range ? new Response(bytes.subarray(range.start,range.end+1),{status:206}) : new Response(bytes);
  }};
  const result = await streamSpot({request:new Request(url,{method:request.method,headers:request.headers}),env:{ASSETS}});
  response.writeHead(result.status,Object.fromEntries(result.headers));
  if (result.body) await pipeline(result.body,response);
  else response.end();
}

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '8821' },
    'simulate-contact': { type: 'boolean', default: false },
  },
});
const port = Number(values.port);
if (!/^\d+$/.test(values.port) || port < 1 || port > 65535) {
  throw new Error('--port erwartet eine ganze Zahl zwischen 1 und 65535.');
}

const origin = `http://127.0.0.1:${port}`;
const site = resolve(fileURLToPath(new URL('../seitenkino/', import.meta.url)));
const reference = fileURLToPath(new URL('../../output/seitenkino-release-2026-11-30/mockup-original.html', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf',
  '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/vnd.microsoft.icon',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};
const simulateContact = values['simulate-contact'];
const simulationToken = 'seitenkino-local-preview';
const simulationScript = `<script>
window.turnstile = {
  render(_container, options) {
    queueMicrotask(() => options.callback(${JSON.stringify(simulationToken)}));
    return 'local-preview-widget';
  },
  remove() {},
};
</script>`;
// Keep preview-only addresses and responses local. No request or mail is forwarded.
const simulatedErrors = new Map([
  ['preview-spam@example.invalid', [403, 'captcha']],
  ['preview-fout@example.invalid', [502, 'send']],
  ['preview-onzeker@example.invalid', [502, 'send-unknown']],
]);

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function handleContact(request, response) {
  if (request.method === 'GET') {
    return json(response, 200, { ready: simulateContact, sitekey: simulateContact ? 'local-preview' : null });
  }
  if (request.method !== 'POST') return response.writeHead(405, { Allow: 'GET, POST' }).end();
  if (!simulateContact) return json(response, 503, { ok: false, error: 'local-no-mail' });
  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 16 * 1024) {
      request.resume();
      return json(response, 413, { ok: false, error: 'bad-request' });
    }
    chunks.push(chunk);
  }
  let form;
  try {
    form = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return json(response, 400, { ok: false, error: 'bad-request' });
  }
  if (form?.formVersion !== 'marketing-home-v1' || form.privacyAcknowledged !== true) {
    return json(response, 422, { ok: false, error: 'privacy' });
  }
  if (![form.name, form.email, form.nachricht].every((field) => typeof field === 'string' && field.trim())) {
    return json(response, 422, { ok: false, error: 'invalid' });
  }
  if (form.token !== simulationToken) return json(response, 403, { ok: false, error: 'captcha' });

  const simulatedError = simulatedErrors.get(form.email.trim().toLowerCase());
  if (simulatedError) {
    const [status, error] = simulatedError;
    return json(response, status, { ok: false, error });
  }
  return json(response, 200, { ok: true });
}

function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || size === 0) return null;
  const [, first, last] = match;
  if (!first) {
    const suffix = Number(last);
    if (!Number.isSafeInteger(suffix) || suffix < 1) return null;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(first);
  const end = last ? Number(last) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) return null;
  return { start, end: Math.min(size - 1, end) };
}

createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const url = new URL(request.url, origin);
    if (url.pathname === '/kino/assets/ufo.mp4') return await serveSpot(url,request,response);
    if (url.pathname === '/api/kontakt') return await handleContact(request, response);
    if (!['GET', 'HEAD'].includes(request.method)) return response.writeHead(405, { Allow: 'GET, HEAD' }).end();

    let path = reference;
    if (url.pathname !== '/__reference') {
      const decoded = decodeURIComponent(url.pathname);
      if (decoded.includes('\\') || /^\/(?:functions|api)(?:\/|$)/i.test(decoded)) return response.writeHead(404).end();
      path = resolve(site, `.${decoded.endsWith('/') ? decoded + 'index.html' : decoded}`);
      if (!path.startsWith(site + sep)) return response.writeHead(403).end();
    }
    const file = await stat(path);
    if (file.isDirectory()) return response.writeHead(308, { Location: url.pathname + '/' + url.search }).end();
    const extension = extname(path);
    const type = types[extension];
    if (!file.isFile() || !type) return response.writeHead(404).end();
    response.setHeader('Content-Type', type);

    if (simulateContact && extension === '.html') {
      const html = await readFile(path, 'utf8');
      const body = html.replace(/<head\b[^>]*>/i, (head) => head + '\n' + simulationScript);
      response.setHeader('Content-Security-Policy', "script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'self'");
      response.setHeader('Content-Length', Buffer.byteLength(body));
      return response.end(request.method === 'HEAD' ? undefined : body);
    }

    let range;
    if (extension === '.mp4') {
      response.setHeader('Accept-Ranges', 'bytes');
      const header = request.headers.range?.trim();
      if (request.method === 'GET' && /^bytes=/i.test(header ?? '') && !header.includes(',')) {
        range = byteRange(header, file.size);
        if (!range) return response.writeHead(416, { 'Content-Range': `bytes */${file.size}` }).end();
        response.statusCode = 206;
        response.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${file.size}`);
      }
    }
    response.setHeader('Content-Length', range ? range.end - range.start + 1 : file.size);
    if (request.method === 'HEAD') return response.end();
    await pipeline(createReadStream(path, range), response);
  } catch {
    if (!response.headersSent && !response.destroyed) response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`SeitenKino Release-Vorschau: ${origin}/. Ausschließlich lokal. Kein Mailversand. Vorlage: /__reference.`);
  if (simulateContact) {
    console.log('Kontaktsimulation aktiv. Erfolg: test@example.invalid. Fehler: ' + [...simulatedErrors.keys()].join(', ') + '.');
  }
});
