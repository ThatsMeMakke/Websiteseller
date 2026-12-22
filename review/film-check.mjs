import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { onRequest } from '../seitenkino/functions/kino/assets/ufo.mp4/index.js';
const url = 'https://seitenkino.de/kino/assets/ufo.mp4';
const env = {ASSETS:{async fetch(req){
  const path = new URL(req.url).pathname;
  assert.match(path,/^\/kino\/assets\/ufo-2212-[0-4]\.part$/);
  return new Response(await readFile(new URL('../seitenkino'+path,import.meta.url)));
}}};
const get = (range,method='GET') => onRequest({request:new Request(url,{method,headers:range?{range}:{}}),env});
test('UFO-Spot wird vollständig, unverändert und mit korrekten Bytebereichen geliefert',async()=>{
  const head = await get(null,'HEAD');
  assert.equal(head.headers.get('content-length'),'13842445');
  const response = await get();
  assert.equal(response.status,200);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'15e8b29a1160f1774e9a42de30fe7465d302202ca2f071cfaaba6210c41e4be7');
  for(const [range,start,end] of [['0-1',0,1],['2768990-2769010',2768990,2769010],['-20',13842425,13842444],['13842442-',13842442,13842444]]){
    const piece = await get('bytes='+range);
    assert.equal(piece.status,206);
    assert.equal(piece.headers.get('content-range'),'bytes '+start+'-'+end+'/'+bytes.length);
    assert.deepEqual(Buffer.from(await piece.arrayBuffer()),bytes.subarray(start,end+1));
  }
  assert.equal((await get('bytes=13842445-')).status,416);
});

