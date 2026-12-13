import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const read=p=>readFileSync(new URL('../seitenkino/'+p,import.meta.url),'utf8');
const retired=['/ki-beratung/','/bueroautomatisierung-excel/'];
const active=['index.html','marketing/index.html','webdesign/index.html','werbung-inhalte/index.html','website-fuer-handwerker/index.html','nl/index.html','nl/marketing/index.html','nl/webdesign/index.html','nl/reclame-content/index.html','nl/website-voor-vakbedrijven/index.html'];
const visible=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ');
test('Current pages no longer offer office automation, Excel or general AI consulting',()=>{
  for(const file of active){const html=read(file);assert.doesNotMatch(visible(html),/Büroautomatisierung|Excel|Outlook|KI-Beratung|KI-Einrichtung|Telefonassistenz/);for(const route of retired)assert.ok(!html.includes('href="'+route+'"'),file+' links retired offer');}
});
test('The homepage offer catalogue and metadata agree with marketing and websites',()=>{
  const html=read('index.html');const graph=JSON.parse(html.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1])['@graph'];
  const business=graph.find(x=>x['@type']==='LocalBusiness');
  assert.deepEqual(business.hasOfferCatalog.itemListElement.map(x=>x.itemOffered.url),['https://seitenkino.de/marketing/','https://seitenkino.de/webdesign/','https://seitenkino.de/werbung-inhalte/']);
  assert.doesNotMatch(JSON.stringify(graph),/Excel|Büroautomatisierung|KI-Beratung/);
  assert.match(html,/<title[^>]*>[^<]*Websites[^<]*Werbung[^<]*Bocholt/i);
  assert.match(html,/<textarea\b[^>]*name="nachricht"[^>]*required/);
  assert.match(html,/<input\b[^>]*name="privacyAcknowledged"[^>]*required/);
  assert.doesNotMatch(html,/<option>[^<]*(?:Excel|KI-Beratung)/);
});
test('NL-Suchangaben behalten den Grenzregionbezug und das Einsatzgebiet des Handwerkerangebots', () => {
  const homepage = read('nl/index.html');
  assert.match(homepage, /<title[^>]*>[^<]*Websites[^<]*reclame[^<]*vakbedrijven[^<]*Bocholt/i);
  assert.match(homepage, /<meta\b(?=[^>]*\bname="description")[^>]*\bcontent="[^"]*Duits-Nederlandse grensregio[^"]*"/i);
  const tradePage = read('nl/website-voor-vakbedrijven/index.html');
  assert.match(tradePage, /<title[^>]*>[^<]*vakbedrijven[^<]*Duitsland/i);
  const structuredData = tradePage.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(structuredData, 'Strukturierte Daten zum Angebot');
  const service = JSON.parse(structuredData[1])['@graph'].find((node) => node['@type'] === 'Service');
  assert.equal(service?.areaServed?.name, 'Duitsland');
});
test('Retired offer pages remain crawlable noindex notices without Service claims',()=>{
  const sitemap=read('sitemap.xml'),robots=read('robots.txt');
  for(const route of retired){const html=read(route.slice(1)+'index.html');assert.match(html,/<meta name="robots" content="noindex, follow">/);assert.match(visible(html),/gehören nicht mehr zu unserem Angebot/);assert.ok(!html.includes('"@type": "Service"')&&!html.includes('"@type":"Service"'));assert.ok(!sitemap.includes('<loc>https://seitenkino.de'+route+'</loc>'));assert.ok(!robots.includes('Disallow: '+route));}
});
test('Marketing page explains goals, approval and separate ad spend without fake results',()=>{
  const text=visible(read('marketing/index.html'));
  for(const expected of ['Zielgruppe','Kosten','Freigabe','Anzeigenbudget','Niederländisch'])assert.ok(text.includes(expected),expected);
  assert.doesNotMatch(text,/garantiert neue Kunden|Top 3 in|Bestseller|100 zufriedene/i);
});
