import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
const aqui = import.meta.dirname, dist = join(aqui, '../dist'), claves = Object.fromEntries(readFileSync(join(aqui, 'claves.env'), 'utf8').trim().split('\n').map((l) => l.split('=')));
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' }, archivos = {};
const ver = (d, r) => readdirSync(d).forEach((n) => { const p = join(d, n); if (statSync(p).isDirectory()) ver(p, `${r}/${n}`); else archivos[`${r}/${n}`] = { tipo: T[extname(n)] ?? 'application/octet-stream', gz: gzipSync(readFileSync(p), { level: 9 }).toString('base64') }; });
ver(dist, '');
const r = await fetch(new URL('/subir', process.argv[2]), { method: 'PUT', headers: { 'x-clave': claves.CLAVE_SUBIR, 'content-type': 'application/json' }, body: JSON.stringify({ archivos }) });
console.log(r.status, r.status === 413 ? 'El servidor no acepta un juego tan pesado. Falta publicar el funcion.ts nuevo en Railway (paso 2 de EN-LINEA.md).' : await r.text()); process.exit(r.ok ? 0 : 1);
