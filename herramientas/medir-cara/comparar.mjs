// Compara las caras 3D con las laminas usando el mismo detector. Uso: node comparar.mjs CARPETA cortar foto.png | node comparar.mjs CARPETA medir
// Razones de la cara de frente, divididas por el ancho entre pupilas: asi no importa la escala.
import fs from 'node:fs'; import { createRequire } from 'node:module'; const sharp = createRequire(process.cwd() + '/')('sharp');
const [, , D, que, foto] = process.argv, ids = Object.keys(JSON.parse(fs.readFileSync(`${D}/cajas.json`)));
if (que === 'orden') console.log(ids.join(','));
if (que === 'cortar') { const c = Math.round((await sharp(foto).metadata()).width / 5); await Promise.all(ids.map((id, i) => sharp(foto).extract({ left: (i % 5) * c, top: Math.floor(i / 5) * c, width: c, height: c }).png().toFile(`${D}/laminas/modelo-${id}.png`))); }
if (que === 'medir') {
  const A = JSON.parse(fs.readFileSync(`${D}/salida/laminas.json`)), B = JSON.parse(fs.readFileSync(`${D}/salida/modelos.json`));
  const M = (P) => { const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), o = d(468, 473), ojos = (P[468][1] + P[473][1]) / 2; return { alto: (P[152][1] - ojos) / o, sien: d(127, 356) / o, pomulo: d(234, 454) / o, mejilla: d(132, 361) / o, mandib: d(172, 397) / o, menton: d(150, 379) / o, nariz: d(129, 358) / o, boca: d(61, 291) / o, labios: d(0, 17) / o, ojoAlto: (d(159, 145) + d(386, 374)) / 2 / o, ojoAncho: (d(33, 133) + d(362, 263)) / 2 / o, ceja: (ojos - (P[105][1] + P[334][1]) / 2) / o }; };
  const s = {}; let t = 0; for (const id of ids) { const a = A[`jugador-${id}.png`]?.frente, b = B[`modelo-${id}.png`]?.frente; if (!a || !b) { console.log(id, 'sin cara'); continue; } const x = M(a.p), y = M(b.p), r = Object.fromEntries(Object.keys(x).map((k) => [k, Math.round((y[k] / x[k] - 1) * 100)])); if (!t++) console.log(''.padEnd(10), Object.keys(x).map((k) => k.padStart(8)).join('')); console.log(id.padEnd(10), Object.values(r).map((v) => `${v}%`.padStart(8)).join('')); for (const k in r) (s[k] ??= []).push(r[k]); }
  console.log('media'.padEnd(10), Object.values(s).map((l) => `${(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1)}%`.padStart(8)).join('')); }
