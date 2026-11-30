import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const site=resolve(fileURLToPath(new URL('../seitenkino/',import.meta.url)));
const evidence=fileURLToPath(new URL('../../output/seitenkino-release-2026-11-30/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const port=8821;
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const url=new URL(req.url,`http://127.0.0.1:${port}`);
  if(url.pathname==='/api/kontakt'){
    res.setHeader('Content-Type','application/json; charset=utf-8');
    if(req.method==='GET') return res.end(JSON.stringify({ready:false,sitekey:null}));
    return res.writeHead(503).end(JSON.stringify({ok:false,error:'local-no-mail'}));
  }
  if(!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  try{
    let path;
    if(url.pathname==='/__reference') path=resolve(evidence,'mockup-original.html');
    else {
      const decoded=decodeURIComponent(url.pathname);
      if(decoded.includes('\\')||decoded.startsWith('/functions/')||decoded.startsWith('/api/')) return res.writeHead(404).end();
      path=resolve(site,`.${decoded.endsWith('/')?decoded+'index.html':decoded}`);
      if(!path.startsWith(site+sep)) return res.writeHead(403).end();
      if((await stat(path)).isDirectory()) return res.writeHead(308,{Location:url.pathname+'/'}).end();
    }
    const type=types[extname(path)];
    if(!type) return res.writeHead(404).end();
    const body=await readFile(path);
    res.setHeader('Content-Type',type);
    res.setHeader('Content-Length',body.length);
    return res.end(req.method==='HEAD'?undefined:body);
  }catch{return res.writeHead(404).end('Nicht gefunden');}
}).listen(port,'127.0.0.1',()=>console.log(`SeitenKino Release-Vorschau: http://127.0.0.1:${port}/ — ausschließlich lokal; kein Mailversand. Vorlage: /__reference`));
