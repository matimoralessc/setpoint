import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const D = import.meta.dirname, T = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
http.createServer((q, r) => { const U = new URL(q.url, 'http://x'), u = decodeURIComponent(U.pathname);
  if (u === '/lista') return r.end(JSON.stringify(fs.readdirSync(D + '/laminas').filter((x) => x.startsWith(U.searchParams.get('f') ?? 'jugador-'))));
  if (q.method === 'POST') { let b = ''; q.on('data', (x) => (b += x)); q.on('end', () => { fs.writeFileSync(`${D}/salida/${path.basename(u)}.json`, b); r.end('ok'); }); return; }
  const f = path.normalize(D + u); if (!f.startsWith(D) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); }).listen(9445, '127.0.0.1');
