import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../seitenkino/', import.meta.url));
const origin = 'https://seitenkino.de';
const examples = ['/beispiele/kfz-werkstatt/', '/beispiele/gartenbau/', '/beispiele/dachdecker/'];
const publicPages = ['/', '/website-fuer-handwerker/'];
const supplementaryPages = [
  '/impressum.html', '/datenschutz.html', '/404.html', '/website-fuer-handwerker/',
];
const pages = new Map(
  [...new Set([...publicPages, ...supplementaryPages, ...examples])].map((route) => [
    route,
    readFileSync(localFile(route), 'utf8'),
  ]),
);

function localFile(pathname) {
  const document = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
  return resolve(site, '.' + decodeURIComponent(document));
}

function cleanHtml(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
}

function cssReferences(css) {
  return [...css.matchAll(/\burl\(\s*(["']?)([^"')]+)\1\s*\)/g)].map((match) => match[2].trim());
}

function references(html) {
  const markup = cleanHtml(html);
  const links = [...markup.matchAll(/\b(?:href|src|poster)=("|')([^"']+)\1/gi)].map((match) => match[2]);
  const images = [...markup.matchAll(/\bproperty="og:image"\s+content="([^"]+)"/g)].map((match) => match[1]);
  return new Set([...links, ...images, ...cssReferences(markup)]);
}

function includesId(html, id) {
  return [...html.matchAll(/\bid=(["'])([^"']+)\1/g)].some((match) => match[2] === id);
}

function checkReference(route, reference) {
  const target = new URL(reference, origin + route);
  if (target.origin !== origin) return;

  const file = localFile(target.pathname);
  assert.ok(statSync(file, { throwIfNoEntry: false })?.isFile(), route + ' → ' + reference + ' fehlt');
  if (target.hash && file.endsWith('.html')) {
    const html = pages.get(target.pathname) ?? readFileSync(file, 'utf8');
    assert.ok(includesId(html, decodeURIComponent(target.hash.slice(1))), route + ' → ' + reference + ' hat kein Sprungziel');
  }
}

for (const [route, html] of pages) {
  test('Lokale Links, Sprungziele und Dateien: ' + route, () => {
    for (const reference of references(html)) checkReference(route, reference);
  });
}

test('Startseite, Kontakt, Handwerksangebot und Beispielseiten sind verknüpft', () => {
  const home = references(pages.get('/'));
  const handwerk = references(pages.get('/website-fuer-handwerker/'));
  const privacy = pages.get('/datenschutz.html');
  assert.ok(home.has('/datenschutz.html#kontaktformular'));
  assert.ok(home.has('/impressum.html'));
  assert.ok(home.has('/website-fuer-handwerker/'));
  assert.ok(includesId(privacy, 'kontaktformular'));
  assert.ok(handwerk.has('/#kontakt'));
  assert.ok(references(pages.get('/404.html')).has('/#kontakt'));
  assert.match(pages.get('/website-fuer-handwerker/'), /ab 1\.499 €[\s\S]*129 € im Monat/);

  for (const route of examples) {
    assert.ok(home.has(route), 'Startseite → ' + route);
    assert.ok([...handwerk].some((link) => new URL(link, origin + '/website-fuer-handwerker/').pathname === route));
    assert.ok([...references(pages.get(route))].some((link) => new URL(link, origin + route).href === origin + '/#beispiele'));
  }

  for (const route of ['/impressum.html', '/datenschutz.html']) {
    const links = references(pages.get(route));
    assert.ok([...links].some((link) => link.toLowerCase() === 'mailto:info@seitenkino.de'));
    assert.ok(links.has('tel:+491723041218'));
  }
});

test('Unterseiten laden gemeinsame Gestaltung und lokale Schriftdateien', () => {
  const stylesheet = '/assets/site.css';
  for (const route of supplementaryPages) {
    const html = pages.get(route);
    assert.ok([...references(html)].some((link) => new URL(link, origin + route).pathname === stylesheet));
    assert.match(html, /<body class="version-04 legal-page\b/);
  }
  for (const reference of cssReferences(readFileSync(localFile(stylesheet), 'utf8'))) {
    checkReference(stylesheet, reference);
  }
});

test('Indexierung und Sitemap enthalten die Startseite und die Handwerksseite', () => {
  const noindex = /<meta\s+name="robots"\s+content="[^"]*\bnoindex\b/i;
  for (const [route, html] of pages) {
    assert.equal(noindex.test(html), !publicPages.includes(route), route);
  }
  const sitemap = readFileSync(localFile('/sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locations.sort(), publicPages.map((route) => origin + route).sort());
  const robots = readFileSync(localFile('/robots.txt'), 'utf8');
  assert.match(robots, /^Disallow: \/api\/\s*$/m);
  assert.match(robots, /^Sitemap: https:\/\/seitenkino\.de\/sitemap\.xml\s*$/m);
});
