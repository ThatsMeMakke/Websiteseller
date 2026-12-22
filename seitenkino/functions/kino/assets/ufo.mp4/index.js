// Expose the five unchanged chunks as one seekable, same-origin MP4.
const total = 13842445;
const partSize = 2769000;
const etag = '"ufo-15e8b29a1160f1774e9a"';

export async function onRequest({ request, env }) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status:405,headers:{Allow:'GET, HEAD'}});
  const headers = new Headers({'Content-Type':'video/mp4', 'Accept-Ranges':'bytes',
    'Cache-Control':'public, max-age=86400', 'ETag':etag, 'X-Content-Type-Options':'nosniff'});
  if (request.headers.get('If-None-Match') === etag) return new Response(null, {status:304, headers});
  let first = 0, last = total - 1, status = 200;
  const raw = request.headers.get('Range');
  const range = /^bytes=(\d*)-(\d*)$/i.exec(raw || '');
  const ifRange = request.headers.get('If-Range');
  if (range && request.method === 'GET' && (!ifRange || ifRange === etag)) {
    if (range[1]) {
      first = Number(range[1]);
      if (range[2]) last = Math.min(last, Number(range[2]));
    } else first = Math.max(0, total - Number(range[2]));
    if (first > last || first >= total) return new Response(null, {status:416,headers:{'Content-Range':'bytes */'+total}});
    status = 206;
    headers.set('Content-Range', 'bytes '+first+'-'+last+'/'+total);
  }
  const length = last - first + 1;
  headers.set('Content-Length',String(length));
  if (request.method === 'HEAD') return new Response(null, {headers});
  const pipe = typeof FixedLengthStream === 'function' ? new FixedLengthStream(length) : new TransformStream();
  const writer = pipe.writable.getWriter();
  async function send() {
    for (let i = Math.floor(first/partSize); i <= Math.floor(last/partSize); i++) {
      const offset = i*partSize;
      const from = Math.max(0, first-offset), to = Math.min(last-offset, partSize-1);
      const url = new URL('/kino/assets/ufo-2212-'+i+'.part', request.url);
      const asset = await env.ASSETS.fetch(new Request(url, {headers:{Range:'bytes='+from+'-'+to}}));
      if (![200,206].includes(asset.status)) throw new Error('Filmdatei fehlt');
      const data = new Uint8Array(await asset.arrayBuffer());
      const chunk = asset.status === 206 ? data : data.subarray(from,to+1);
      if (chunk.length !== to-from+1) throw new Error('Filmdatei unvollständig');
      await writer.write(chunk);
    }
    await writer.close();
  }
  send().catch(error => writer.abort(error).catch(() => {}));
  return new Response(pipe.readable, {status, headers});
}

