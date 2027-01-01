import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { conSalas } from './salas.mjs';
const raiz = join(import.meta.dirname, 'dist'), TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' }, gz = new Map();
const servidor = createServer((q, r) => {
  let ruta; try { ruta = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
  if (ruta === '/salud') { r.end('ok'); return; }
  if (ruta === '/') ruta = '/index.html';
  const f = join(raiz, ruta);
  if (!f.startsWith(raiz) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No existe'); return; }
  const e = extname(f), h = { 'content-type': TIPO[e] ?? 'application/octet-stream', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'cache-control': ruta.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (/js|css|html/.test(e) && /gzip/.test(q.headers['accept-encoding'] ?? '')) { if (!gz.has(f)) gz.set(f, gzipSync(readFileSync(f), { level: 9 })); r.writeHead(200, { ...h, 'content-encoding': 'gzip', vary: 'accept-encoding' }).end(gz.get(f)); return; }
  r.writeHead(200, h); createReadStream(f).pipe(r);
});
conSalas(servidor);
servidor.listen(process.env.PORT ?? 4173, '0.0.0.0', function () { console.log('SetPoint en el puerto', this.address().port); });
