import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../seitenkino/', import.meta.url));
const origin = 'https://seitenkino.de';
const examples = ['/beispiele/kfz-werkstatt/', '/beispiele/gartenbau/', '/beispiele/dachdecker/'];
const servicePages = [
  '/ki-beratung/',
  '/bueroautomatisierung-excel/',
  '/webdesign/',
  '/werbung-inhalte/',
];
const publicPages = ['/', '/website-fuer-handwerker/', ...servicePages];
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

function jsonLdDocuments(html) {
  return [...html.matchAll(/<script\b(?=[^>]*\btype=(['"])application\/ld\+json\1)[^>]*>([\s\S]*?)<\/script\s*>/gi)]
    .map((match) => JSON.parse(match[2]));
}

function jsonLdEntities(value) {
  if (!value || typeof value !== 'object') return [];
  const children = Object.values(value).flatMap((child) =>
    Array.isArray(child) ? child.flatMap(jsonLdEntities) : jsonLdEntities(child),
  );
  return [value, ...children];
}

function nestedStrings(value) {
  if (typeof value === 'string') return [value];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(nestedStrings);
}

function canonicalUrl(html) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) => match[0]);
  const tag = links.find((link) => {
    const rel = link.match(/\brel\s*=\s*(['"])(.*?)\1/i)?.[2];
    return rel?.toLowerCase().split(/\s+/).includes('canonical');
  });
  return tag?.match(/\bhref\s*=\s*(['"])(.*?)\1/i)?.[2] ?? null;
}

function typeIncludes(entity, type) {
  const types = Array.isArray(entity['@type']) ? entity['@type'] : [entity['@type']];
  return types.includes(type);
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

test('Startseite, Kontakt, Leistungsangebote und Beispielseiten sind verknüpft', () => {
  const home = references(pages.get('/'));
  const handwerk = references(pages.get('/website-fuer-handwerker/'));
  const privacy = pages.get('/datenschutz.html');
  assert.ok(home.has('/datenschutz.html#kontaktformular'));
  assert.ok(home.has('/impressum.html'));
  assert.ok(home.has('/website-fuer-handwerker/'));
  for (const route of servicePages) assert.ok(home.has(route), 'Startseite → ' + route);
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

test('Indexierungsregeln und Robots-Route stimmen', () => {
  const noindex = /<meta\s+name="robots"\s+content="[^"]*\bnoindex\b/i;
  for (const [route, html] of pages) {
    assert.equal(noindex.test(html), !publicPages.includes(route), route);
  }
  const robots = readFileSync(localFile('/robots.txt'), 'utf8');
  assert.match(robots, /^Disallow: \/api\/\s*$/m);
  assert.match(robots, /^Sitemap: https:\/\/seitenkino\.de\/sitemap\.xml\s*$/m);
});

test('Öffentliche Seiten haben exakt passende Canonicals und Sitemap-Einträge', () => {
  for (const route of publicPages) {
    assert.equal(canonicalUrl(pages.get(route)), origin + route, route + ' Canonical');
  }
  const sitemap = readFileSync(localFile('/sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1]);
  assert.deepEqual(locations.sort(), publicPages.map((route) => origin + route).sort());
});

test('Neue Leistungsseiten laden gemeinsames CSS und bleiben lokal verknüpft', () => {
  for (const route of servicePages) {
    const refs = references(pages.get(route));
    for (const stylesheet of ['/assets/site.css', '/assets/service-pages.css']) {
      assert.ok([...refs].some((reference) => new URL(reference, origin + route).pathname === stylesheet), route + ' → ' + stylesheet);
    }
  }

  for (const stylesheet of ['/assets/site.css', '/assets/service-pages.css']) {
    for (const reference of cssReferences(readFileSync(localFile(stylesheet), 'utf8'))) {
      checkReference(stylesheet, reference);
    }
  }
});

test('JSON-LD der öffentlichen Seiten beschreibt nur belegte Standort- und Angebotsdaten', () => {
  const entitiesByRoute = new Map(publicPages.map((route) => {
    const documents = jsonLdDocuments(pages.get(route));
    assert.ok(documents.length > 0, route + ' enthält JSON-LD');
    return [route, documents.flatMap(jsonLdEntities)];
  }));

  const homepageEntities = entitiesByRoute.get('/');
  const firm = homepageEntities.find((entity) => entity['@id'] === origin + '/#firma');
  assert.ok(firm, 'Startseite enthält die Firma mit stabiler @id');
  assert.ok(typeIncludes(firm, 'LocalBusiness'), 'Firma ist als LocalBusiness ausgezeichnet');
  assert.ok(!typeIncludes(firm, 'ProfessionalService'), 'Firma verwendet nicht ProfessionalService');
  assert.equal(firm.address?.addressLocality, 'Bocholt');
  assert.equal(String(firm.address?.postalCode), '46399');
  assert.notEqual(firm.address?.addressLocality?.toLowerCase(), 'rhede', 'Rhede darf nicht als Firmensitz erscheinen');
  const servedAreas = nestedStrings(firm.areaServed).map((value) => value.toLowerCase());
  assert.ok(servedAreas.includes('bocholt'), 'areaServed enthält Bocholt');
  assert.ok(servedAreas.includes('rhede'), 'areaServed enthält Rhede');

  for (const route of servicePages) {
    const entities = entitiesByRoute.get(route);
    const canonical = origin + route;
    const service = entities.find((entity) => entity['@id'] === canonical + '#leistung' && typeIncludes(entity, 'Service'));
    assert.ok(service, route + ' hat die Service-Entität mit @id ' + canonical + '#leistung');
    assert.equal(service.provider?.['@id'], origin + '/#firma', route + ' verweist auf die Startseitenfirma');
    const breadcrumb = entities.find((entity) => typeIncludes(entity, 'BreadcrumbList'));
    assert.ok(breadcrumb, route + ' enthält BreadcrumbList');
    assert.ok(jsonLdEntities(breadcrumb).some((entity) =>
      entity.item === canonical || entity.item?.['@id'] === canonical || entity['@id'] === canonical,
    ), route + ' BreadcrumbList verweist auf die Seite');
  }

  for (const entities of entitiesByRoute.values()) {
    for (const entity of entities) {
      assert.ok(!('aggregateRating' in entity), 'keine unbelegten Bewertungssterne');
      assert.ok(!('review' in entity), 'keine erfundenen Bewertungen');
      assert.ok(!('ratingValue' in entity), 'keine unbelegten Bewertungssterne');
      assert.ok(!('reviewCount' in entity), 'keine erfundenen Bewertungen');
      assert.ok(!('openingHours' in entity), 'keine unbelegten Öffnungszeiten');
      assert.ok(!('openingHoursSpecification' in entity), 'keine unbelegten Öffnungszeiten');
    }
  }
});

test('Neue Leistungsseiten haben deutsche Sprache und genau eine H1', () => {
  for (const route of servicePages) {
    const html = pages.get(route);
    assert.match(html, /<html\b[^>]*\blang\s*=\s*(['"])de(?:-[A-Za-z0-9-]+)?\1/i, route + ' Sprache');
    assert.equal([...html.matchAll(/<h1\b/gi)].length, 1, route + ' H1-Anzahl');
  }
});
