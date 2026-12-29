// Arma src/figura/cabeza.bin: la cabeza humana, sus rasgos ajustables, ojos, pestanas y pelos. Todo sale de MakeHuman (CC0), bajado en Referencias/MakeHuman.
// Uso: node herramientas/cabeza.mjs [--todos]
import { gunzipSync, gzipSync } from 'node:zlib';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const R = 'Referencias/MakeHuman/', D = R + 'mpfb2/src/mpfb/data/', T = D + 'targets/';
const PELOS = { short01: 'sis', short02: 'sis', short03: 'sis', short04: 'sis', afro01: 'sis', bob01: 'sis', bob02: 'sis', ponytail01: 'sis', long01: 'sis', culturalibre_hair_02: 'pelo1', culturalibre_hair_05: 'pelo1', rehmanpolanski_hair_bun_brown: 'pelo1', cortu_short_messy_hair: 'pelo1' };
const USA = process.argv.includes('--todos') ? Object.keys(PELOS) : ['short01', 'short02', 'short04', 'afro01', 'ponytail01', 'culturalibre_hair_02', 'rehmanpolanski_hair_bun_brown'];
// ---------- base ----------
function obj(f) { const V = [], U = [], F = []; let g = ''; for (const l of readFileSync(f, 'utf8').split('\n')) { const s = l.trim().split(/\s+/); if (s[0] === 'v') V.push(s.slice(1, 4).map(Number)); else if (s[0] === 'vt') U.push(s.slice(1, 3).map(Number)); else if (s[0] === 'g') g = s[1]; else if (s[0] === 'f') F.push({ g, c: s.slice(1).map((x) => x.split('/').map((n) => +n - 1)) }); } return { V, U, F }; }
const blanco = (f) => { const m = new Map(); for (const l of gunzipSync(readFileSync(T + f + '.target.gz')).toString().split('\n')) { const s = l.trim().split(/\s+/); if (s.length === 4 && s[0][0] !== '#') m.set(+s[0], s.slice(1).map(Number)); } return m; };
const B = obj(D + '3dobjs/base.obj'), sumar = (f, k = 1) => { for (const [i, d] of blanco(f)) for (let c = 0; c < 3; c++) B.V[i][c] += d[c] * k; };
const crudo = B.V.map((v) => v.slice());
sumar('macrodetails/caucasian-male-young'); sumar('macrodetails/universal-male-young-averagemuscle-averageweight');
// ---------- que se queda ----------
const CORTE = 6.35, dentro = (i) => B.V[i][1] > CORTE && Math.abs(B.V[i][0]) < 1.5;
const caras = B.F.filter((f) => f.g === 'body' && f.c.every((c) => dentro(c[0])) && !f.c.every((c) => { const [x, y, z] = B.V[c[0]]; return B.U[c[1]][0] < 0.62 && y > 7.2 && y < 7.9 && z > 0.55 && Math.abs(x) < 0.42; })), pest = B.F.filter((f) => /eyelashes/.test(f.g));
const usados = new Set(); for (const f of [...caras, ...pest]) for (const c of f.c) usados.add(c[0]);
function prenda(dir) { // mhclo: cada punto cuelga de tres de la base
  const n = readdirSync(dir).find((x) => x.endsWith('.mhclo')), L = readFileSync(path.join(dir, n), 'utf8').split('\n'), e = {}, v = []; let en = false, archivo = '';
  for (const l of L) { const s = l.trim().split(/\s+/); if (s[0] === 'obj_file') archivo = s[1]; if (/^[xyz]_scale$/.test(s[0])) e[s[0][0]] = s.slice(1).map(Number); if (s[0] === 'verts') { en = true; continue; } if (!en || !s[0] || s[0][0] === '#') continue; if (s[0] === 'delete_verts') break; if (!/^-?\d/.test(s[0])) continue; v.push(s.length === 1 ? [+s[0], +s[0], +s[0], 1, 0, 0, 0, 0, 0] : s.map(Number)); }
  for (const q of v) for (let k = 0; k < 3; k++) usados.add(q[k]); for (const k of 'xyz') if (e[k]) { usados.add(e[k][0]); usados.add(e[k][1]); }
  return { v, e, m: obj(path.join(dir, archivo)), dir };
}
const pelos = Object.fromEntries(USA.map((n) => [n, prenda(`${R}${PELOS[n]}/hair/${n}`)])), ojo = prenda(R + 'sis/eyes/low-poly'), cejas = Array.from({ length: 12 }, (_, i) => prenda(`${R}sis/eyebrows/eyebrow${String(i + 1).padStart(3, '0')}`));
const LISTA = [...usados].sort((a, b) => a - b), IX = new Map(LISTA.map((v, i) => [v, i]));
// ---------- rasgos ----------
const rasgos = {}; const agrega = (n, m, k = 1) => { const o = (rasgos[n] ??= new Map()); for (const [i, d] of m) if (IX.has(i)) { const j = IX.get(i), a = o.get(j) ?? [0, 0, 0]; for (let c = 0; c < 3; c++) a[c] += d[c] * k; o.set(j, a); } };
for (const c of ['head', 'nose', 'eyes', 'chin', 'mouth', 'cheek', 'ears', 'forehead', 'eyebrows', 'neck']) for (const f of readdirSync(T + c)) { if (!f.endsWith('.target.gz')) continue; let n = f.slice(0, -10);
  if (/trans-(in|out)$|nubian|angle-(in|out)|double/.test(n) && !/eye-trans/.test(n)) continue; n = n.replace(/^[lr]-/, ''); agrega(n, blanco(`${c}/${f.slice(0, -10)}`)); }
for (const [n, a, b] of [['africano', 'african-male-young', 'caucasian-male-young'], ['asiatico', 'asian-male-young', 'caucasian-male-young'], ['mayor', 'caucasian-male-old', 'caucasian-male-young'], ['fuerte', 'universal-male-young-maxmuscle-averageweight', 'universal-male-young-averagemuscle-averageweight'], ['flaco', 'universal-male-young-averagemuscle-minweight', 'universal-male-young-averagemuscle-averageweight'], ['gordo', 'universal-male-young-averagemuscle-maxweight', 'universal-male-young-averagemuscle-averageweight']]) { agrega(n, blanco('macrodetails/' + a)); agrega(n, blanco('macrodetails/' + b), -1); }
// ---------- mallas ----------
const partes = [], meta = { n: LISTA.length, partes: {}, rasgos: {}, marcas: {} }; let off = 0;
const guardar = (a) => { const pad = (4 - (off % 4)) % 4; if (pad) { partes.push(Buffer.alloc(pad)); off += pad; } const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), r = [a.constructor.name[0] + a.BYTES_PER_ELEMENT, off, a.length]; partes.push(b); off += b.length; return r; };
const Q = 2000; // unidades por decimetro
meta.pos = guardar(Int16Array.from(LISTA.flatMap((i) => B.V[i].map((x) => Math.round(x * Q)))));
/** Une punto y coordenada de textura; `que` da el indice propio. */
function malla(F, U, que, tex = (u) => u) { const m = new Map(), v = [], uv = [], idx = []; const p = (c) => { const k = c[0] + '/' + c[1]; if (!m.has(k)) { m.set(k, v.length); v.push(que(c[0])); const t = tex(U[c[1]] ?? [0, 0]); uv.push(Math.round(Math.min(1, Math.max(0, t[0])) * 65535), Math.round(Math.min(1, Math.max(0, t[1])) * 65535)); } return m.get(k); };
  for (const f of F) for (let k = 1; k < f.c.length - 1; k++) idx.push(p(f.c[0]), p(f.c[k]), p(f.c[k + 1])); return { v: guardar(Uint16Array.from(v)), uv: guardar(Uint16Array.from(uv)), idx: guardar(Uint16Array.from(idx)), tri: idx.length / 3 }; }
// la cabeza ocupa la derecha de la textura: se recorta
const us = caras.flatMap((f) => f.c.map((c) => B.U[c[1]])), alta = caras.filter((f) => f.c.every((c) => B.V[c[0]][1] > 7.0)).flatMap((f) => f.c.map((c) => B.U[c[1]])).filter((u) => u[0] > 0.55), lim = [Math.min(...alta.map((u) => u[0])), Math.min(...alta.map((u) => u[1])), Math.max(...alta.map((u) => u[0])), Math.max(...alta.map((u) => u[1]))];
console.log('uv cabeza', lim, 'todo', [0, 1].map((k) => [Math.min(...us.map((u) => u[k])), Math.max(...us.map((u) => u[k]))]));
const CAJA = [0.62, 0.13, 1.0, 0.89], corta = (u) => [(u[0] - CAJA[0]) / (CAJA[2] - CAJA[0]), (u[1] - CAJA[1]) / (CAJA[3] - CAJA[1])]; meta.caja = CAJA;
meta.partes.cabeza = malla(caras, B.U, (i) => IX.get(i), corta);
meta.partes.pestanas = malla(pest, B.U, (i) => IX.get(i));
const colgar = (p) => { const r = { ...malla(p.m.F, p.m.U, (i) => i), ref: guardar(Uint16Array.from(p.v.flatMap((q) => q.slice(0, 3).map((i) => IX.get(i))))), w: guardar(Float32Array.from(p.v.flatMap((q) => q.slice(3)))), esc: Object.fromEntries(Object.entries(p.e).map(([k, e]) => [k, [IX.get(e[0]), IX.get(e[1]), e[2]]])) }; return r; };
meta.partes.ojos = colgar(ojo); meta.pelos = {}; for (const [n, p] of Object.entries(pelos)) meta.pelos[n] = colgar(p);
for (const [n, m] of Object.entries(rasgos)) { const e = [...m].filter(([, d]) => Math.hypot(...d) > 0.0009).sort((a, b) => a[0] - b[0]); if (e.length) meta.rasgos[n] = [guardar(Uint16Array.from(e.map((x) => x[0]))), guardar(Int16Array.from(e.flatMap((x) => x[1].map((d) => Math.round(d * Q)))))]; }
meta.q = Q;
// los 468 puntos de MediaPipe sobre esta cabeza (foto de frente: 1000 px = 3 dm, centro a 8.1): de que triangulo cuelga cada uno
{ const P = JSON.parse(readFileSync('herramientas/medir-cara/mh.json', 'utf8')).slice(0, 468), tri = caras.flatMap((f) => f.c.slice(2).map((_, k) => [f.c[0][0], f.c[k + 1][0], f.c[k + 2][0]])).filter((t) => t.some((i) => B.V[i][2] > 0.2)), id = [], w = []; let lejos = 0;
  for (const [px, py] of P) { const x = (px - 500) * 0.003, y = 8.1 - (py - 500) * 0.003; let z = -9, r; for (const t of tri) { const [a, b, c] = t.map((i) => B.V[i]), q = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(q) < 1e-9) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / q, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / q; if (u < 0 || v < 0 || u + v > 1) continue; const h = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); if (h > z) { z = h; r = [t, [1 - u - v, u, v]]; } }
    if (!r) { let m = 9; for (const i of LISTA) { const v = B.V[i], e = Math.hypot(v[0] - x, v[1] - y); if (v[2] > 0.3 && i < 13380 && e < m) { m = e; r = [[i, i, i], [1, 0, 0]]; } } lejos++; } id.push(...r[0].map((i) => IX.get(i))); w.push(...r[1]); }
  meta.marcas = [guardar(Uint16Array.from(id)), guardar(Float32Array.from(w))]; console.log('puntos fuera de la cara', lejos); }
const cab = Buffer.from(JSON.stringify(meta)), largo = Buffer.alloc(8); largo.writeUInt32LE(cab.length); const rel = Buffer.alloc((4 - (cab.length % 4)) % 4, 32); largo.writeUInt32LE(cab.length + rel.length);
const todo = gzipSync(Buffer.concat([largo.subarray(0, 4), cab, rel, ...partes]), { level: 9 }); writeFileSync('src/figura/cabeza.bin', todo);
console.log(LISTA.length, 'puntos', Object.keys(meta.rasgos).length, 'rasgos', (todo.length / 1024).toFixed(0), 'KB', Object.fromEntries([...Object.entries(meta.partes), ...Object.entries(meta.pelos)].map(([k, v]) => [k, v.tri])));
// ---------- texturas ----------
const recorte = async (f, lado, sale, cal = 82) => { const i = sharp(f), { width: w, height: h } = await i.metadata(); await i.extract({ left: Math.round(CAJA[0] * w), top: Math.round((1 - CAJA[3]) * h), width: Math.floor((CAJA[2] - CAJA[0]) * w), height: Math.floor((CAJA[3] - CAJA[1]) * h) }).resize(lado / 2, lado, { fit: 'fill' }).flatten({ background: '#c99' }).webp({ quality: cal }).toFile(sale); };
const X = 'src/figura/texturas/'; await import('node:fs').then((f) => f.mkdirSync(X, { recursive: true }));
await recorte(R + 'sis/skins/young_caucasian_male/young_lightskinned_male_diffuse.png', 1536, X + 'piel-clara.webp'); await recorte(R + 'sis/skins/young_african_male/young_darkskinned_male_diffuse.png', 1536, X + 'piel-oscura.webp');
for (const [n, p] of Object.entries(pelos)) { const f = readdirSync(p.dir).filter((x) => x.endsWith('.png')).sort((a, b) => /norm|spec/i.test(a) - /norm|spec/i.test(b))[0]; const { data, info } = await sharp(path.join(p.dir, f)).resize(768, 768, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let s = 0, c = 0; for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) { s += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]; c++; } const me = s / c; for (let i = 0; i < data.length; i += 4) { const l = Math.min(255, ((0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / me) * 118); data[i] = data[i + 1] = data[i + 2] = l; }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 72, alphaQuality: 80 }).toFile(`${X}pelo-${n}.webp`); }
await sharp(R + 'sis/eyelashes/eyelashes01/eyelashes01.png').resize(256, 256).webp({ quality: 70 }).toFile(X + 'pestanas.webp');
await sharp(R + 'sis/eyes/materials/grey_eye.png').flatten({ background: '#a9a59f' }).resize(512, 512).webp({ quality: 78 }).toFile(X + 'ojo.webp');
// cejas: se pasan de sus laminas a la textura de la cara. Cada una queda en un cuadro del atlas (4 x 3), alfa en gris
const uvDe = new Map(); for (const f of caras) for (const c of f.c) if (!uvDe.has(c[0])) uvDe.set(c[0], corta(B.U[c[1]]));
const LX = 256, LY = 384, atlas = Buffer.alloc(LX * 4 * LY * 3), z = [1, 1, 0, 0]; const todas = [];
for (const c of cejas) todas.push(c.v.map((q) => { const o = [0, 0]; for (let k = 0; k < 3; k++) { const u = uvDe.get(q[k]); if (!u) return null; o[0] += u[0] * q[3 + k]; o[1] += u[1] * q[3 + k]; } return o; }));
for (const t of todas) for (const p of t) if (p) { z[0] = Math.min(z[0], p[0]); z[1] = Math.min(z[1], p[1]); z[2] = Math.max(z[2], p[0]); z[3] = Math.max(z[3], p[1]); }
for (const [n, c] of cejas.entries()) { const { data: im, info } = await sharp(path.join(c.dir, readdirSync(c.dir).find((x) => x.endsWith('.png')))).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const cx = (n % 4) * LX, cy = Math.floor(n / 4) * LY;
  for (const f of c.m.F) for (let k = 1; k < f.c.length - 1; k++) { const t = [f.c[0], f.c[k], f.c[k + 1]], P = t.map((v) => todas[n][v[0]]); if (P.some((p) => !p)) continue; const S = P.map((p) => [((p[0] - z[0]) / (z[2] - z[0])) * LX, (1 - (p[1] - z[1]) / (z[3] - z[1])) * LY]), W = t.map((v) => c.m.U[v[1]]), ar = (S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[2][0] - S[0][0]) * (S[1][1] - S[0][1]); if (!ar) continue;
    for (let y = Math.max(0, Math.floor(Math.min(...S.map((s) => s[1])))); y <= Math.min(LY - 1, Math.max(...S.map((s) => s[1]))); y++) for (let x = Math.max(0, Math.floor(Math.min(...S.map((s) => s[0])))); x <= Math.min(LX - 1, Math.max(...S.map((s) => s[0]))); x++) {
      const b = ((x - S[0][0]) * (S[2][1] - S[0][1]) - (S[2][0] - S[0][0]) * (y - S[0][1])) / ar, g = ((S[1][0] - S[0][0]) * (y - S[0][1]) - (x - S[0][0]) * (S[1][1] - S[0][1])) / ar, a = 1 - b - g; if (a < -0.01 || b < -0.01 || g < -0.01) continue;
      const u = W[0][0] * a + W[1][0] * b + W[2][0] * g, v = 1 - (W[0][1] * a + W[1][1] * b + W[2][1] * g), i = (Math.min(info.height - 1, Math.floor(v * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * 4 + 3, j = (cy + y) * LX * 4 + cx + x; atlas[j] = Math.max(atlas[j], im[i] ?? 0); } } }
await sharp(atlas, { raw: { width: LX * 4, height: LY * 3, channels: 1 } }).webp({ quality: 80 }).toFile(X + 'cejas.webp'); console.log('caja de cejas', z.map((x) => +x.toFixed(4)));
