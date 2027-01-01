// Prueba de cabezas: mide el cráneo, el pelo y el cuello de los jugadores con cara propia y falla si alguno no parece de una persona.
// Uso: npm run craneo   |   npm run craneo -- [carpeta src de otra versión]
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';

/** Medida, mínimo, máximo. Milímetros del jugador ya puesto en su cuerpo, o proporciones. */
const LIMITES = {
  'lados distintos': [0, 6], // mm: cuánto cambia la parte de atrás entre la izquierda y la derecha
  'bultos': [0, 3.2], // mm: cuánto se sale de una curva suave
  'ancho / largo': [0.68, 0.92], // el cráneo sin pelo, visto desde arriba: una persona va de 0,70 a 0,90
  'nuca / ancho': [0.8, 1.2], // ancho abajo de la oreja contra el ancho mayor: menos es un triángulo, más es una pera
  'vuelo': [0, 42], // mm: pelo que sobresale del cráneo por atrás: más es un hongo
  'entrada de la nuca': [0, 62], // mm: del punto más salido de atrás hasta el cuello
  'cuello / cabeza': [0.56, 0.9], // ancho del cuello contra el de la cabeza
  'escalón del cuello': [0, 2], // mm: donde la piel de la cabeza se junta con la que entra a la polera; menos de 2 no se nota
  'melena o tomate suelto': [0, 9] }; // mm: lo que va pegado al pelo no puede quedar en el aire
const src = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../src')), RAD = Math.PI / 180;
function abrir(f) { const b = zlib.gunzipSync(fs.readFileSync(path.join(src, 'figura', f))), n = b.readUInt32LE(0), M = JSON.parse(b.subarray(4, 4 + n)), D = b.subarray(4 + n);
  return { M, tira(k, w) { const [o, l] = M.tir[k], c = l / 2, r = new Float64Array(c); for (let i = 0; i < c; i++) { const u = D[o + i] + D[o + c + i] * 256, v = u & 1 ? -(u + 1) / 2 : u / 2; r[i] = i % (w || c) ? r[i - 1] + v : v; } return r; } }; }
const R = abrir('retratos.bin'), F = abrir('fisicos.bin'), { na, nb, sube, o: O } = R.M, med = R.tira('med');
const pct = (a, p) => { const b = [...a].filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : 0; };

function medir(id) {
  const f = R.M.j[id], nr = f.nr ?? R.M.nr, s = R.tira('s' + id, na), g = R.tira('g' + id, na), lo = R.tira('l' + id), e = R.M.tir['e' + id] && R.tira('e' + id, na), [ke, dy, dz] = f.mv ?? [1, 0, 0], u = sube.length - 1;
  const alto = (j, c) => { if (e) return e[j * na + c] / 50; const l = lo[c] / 100, b = l + sube[u]; return j <= u ? l + sube[j] : b + ((90 - b) * (j - u)) / (nr - 1 - u); };
  /** Radio por fuera (o sin pelo) en una dirección, en mm; NaN bajo la línea del pelo. */
  const radio = (c, el, pelo = 1) => { c = ((c % na) + na) % na; if (el < alto(0, c) + 1.5) return NaN; let j = 0; while (j < nr - 2 && alto(j + 1, c) <= el) j++; const t = Math.min(1, (el - alto(j, c)) / (alto(j + 1, c) - alto(j, c))), v = (k) => s[k * na + c] + pelo * g[k * na + c]; return ((v(j) * (1 - t) + v(j + 1) * t) / 20) * ke; };
  const cols = (a0, a1) => Array.from({ length: na }, (_, c) => c).filter((c) => { const a = Math.abs((c / na) * 360 - 180); return a >= a0 && a <= a1; }), az = (c) => (c / na) * 360 - 180, m = {};
  const pelo = f.b && !f.vi ? 0 : 1; // un cintillo hunde el pelo a propósito: ahí se mide el cráneo
  const lados = [], bultos = [], vuelo = []; for (let el = -36; el <= 70; el += 4) for (const c of cols(125, 180)) { const r = radio(c, el); lados.push(Math.abs(r - radio(na - c, el))); vuelo.push(r - radio(c, el, 0));
    let q = 0, n = 0; for (const [dc, de] of [[-4, 0], [4, 0], [-3, 9], [3, 9], [-3, -9], [3, -9], [0, 12], [0, -12]]) { const v = radio(c + dc, el + de, pelo); q += v; n++; } const r0 = pelo ? r : radio(c, el, 0); bultos.push(Math.abs(r0 - q / n - 1.2)); }
  m['lados distintos'] = pct(lados, 0.97); m['bultos'] = pct(bultos, 0.9); m['vuelo'] = pct(vuelo, 0.95);
  let ancho = 0, hueso = 0, largo0 = 0, largo1 = 0, atras = 0, casco = 0, abajo = 0; for (let el = -30; el <= 60; el += 2) { const c0 = Math.cos(el * RAD); for (const c of cols(80, 180)) { const r = radio(c, el) * c0, x = Math.abs(Math.sin(az(c) * RAD)) * r; if (x > ancho) ancho = x; const z = -Math.cos(az(c) * RAD) * r; if (z > atras) atras = z; casco = Math.max(casco, -Math.cos(az(c) * RAD) * radio(c, el, 0) * c0 || 0); if (el <= -24 && x > abajo) abajo = x; } }
  // piel: frente y cuello
  const x = R.tira('x' + id), P = (i, k) => (med[k * nb + i] + x[k * nb + i]) / 1e4;
  for (let i = 0; i < nb; i++) { const X = P(i, 0), Y = P(i, 1) - O[1], Z = P(i, 2) - O[2], el = Math.atan2(Y, Math.hypot(X, Z)) / RAD; if (Z < 0 && el < -27 && el > -36) abajo = Math.max(abajo, Math.abs(X) * 1e3 * ke); }
  for (let i = 0; i < nb; i++) { const X = P(i, 0), Y = P(i, 1) - O[1], Z = P(i, 2) - O[2], el = Math.atan2(Y, Math.hypot(X, Z)) / RAD; if (el > 12 && el < 60) { hueso = Math.max(hueso, Math.abs(X)); largo0 = Math.min(largo0, Z); largo1 = Math.max(largo1, Z); } }
  m['ancho / largo'] = (2 * hueso) / (largo1 - largo0); m['nuca / ancho'] = abajo / ancho;
  const n = F.M.j['jugador' + id]?.n; if (n) { const c = F.M.tir['njugador' + id][1] / (6 * n), q = F.tira('njugador' + id, c), A = (i, j, k) => q[(i * 3 + k) * c + j] / 1e4; let zc = 0, izq = 0, der = 0, tras = 1; for (let j = 0; j < c; j++) { zc += A(1, j, 2) / c; izq = Math.min(izq, A(2, j, 0)); der = Math.max(der, A(2, j, 0)); tras = Math.min(tras, A(2, j, 2)); }
    m['cuello / cabeza'] = ((der - izq) * 1e3) / (2 * ancho); m['entrada de la nuca'] = casco - ((O[2] * ke + dz - tras) * 1e3); const pasos = [];
    const po = (i, j) => [Math.atan2(A(i, j, 0), A(i, j, 2) - zc), Math.hypot(A(i, j, 0), A(i, j, 2) - zc), A(i, j, 1)];
    for (let i = 0; i < nb; i++) { const X = P(i, 0) * ke, Y = (P(i, 1) - 1.7) * ke + 1.7 + dy, Z = P(i, 2) * ke + dz - zc, a = Math.atan2(X, Z), rr = Math.hypot(X, Z); if (Y > 1.66 || rr < 0.03) continue; // piel justo bajo el primer anillo: tiene que seguir la misma curva: tiene que seguir la misma curva
      for (let j = 0; j < c; j++) { const g1 = (q) => q - Math.round(q / (2 * Math.PI)) * 2 * Math.PI, [a0, r0, y0] = po(1, j), [a1, r1, y1] = po(1, (j + 1) % c), t = g1(a - a0) / g1(a1 - a0); if (!(t >= 0 && t < 1)) continue; const [, R0, Y0] = po(2, j), [, R1, Y1] = po(2, (j + 1) % c), ya = y0 + (y1 - y0) * t, yb = Y0 + (Y1 - Y0) * t, v = (ya - Y) / (ya - yb); if (v < 0 || v > 0.35) break; const ra = (r0 + (r1 - r0) * t) / Math.cos((Math.min(t, 1 - t) * g1(a1 - a0)) || 0), rb = R0 + (R1 - R0) * t; pasos.push(Math.abs(rr - ra - (rb - ra) * v) * 1e3); break; } }
    m['escalón del cuello'] = pct(pasos, 0.95); }
  // lo que va pegado al pelo: distancia entre su arranque y el pelo
  const fuera = (px, py, pz) => { const X = px - O[0], Y = py - O[1], Z = pz - O[2], r = radio(Math.round((Math.atan2(X, Z) / RAD + 180) / (360 / na)), Math.asin(Y / Math.hypot(X, Y, Z)) / RAD); return Number.isFinite(r) ? Math.hypot(X, Y, Z) * 1e3 * ke - r : 0; }; let suelto = 0;
  if (f.mo) suelto = Math.max(suelto, fuera(f.mo.c[0], f.mo.c[1], f.mo.c[2] + f.mo.r[2])); if (f.co) { const c = f.co, y = c.y[0]; if (c.v) c.v[0].forEach((r, i) => { const a = ((i / (c.v[0].length - 1)) * 2 - 1) * c.a[0] * RAD; suelto = Math.max(suelto, fuera(Math.sin(a) * r / 1e4, y, O[2] - Math.cos(a) * r / 1e4)); }); else if (c.p) suelto = Math.max(suelto, fuera(...c.p[0])); else suelto = Math.max(suelto, Math.min(...c.r.slice(0, c.r.length >> 1).map((r, i) => fuera(r[0], y + ((c.y[1] - y) * i) / (c.r.length - 1), r[2] + r[3])))); } m['melena o tomate suelto'] = suelto;
  return m; }

const ids = Object.keys(R.M.j), T = ids.map((id) => [id, medir(id)]), malos = [], tabla = {};
for (const [k, [a, b]] of Object.entries(LIMITES)) { const v = T.map(([id, m]) => [m[k] ?? 0, id]).sort((p, q) => p[0] - q[0]), mal = v.filter(([x]) => x < a || x > b); tabla[k] = { menor: +v[0][0].toFixed(2), medio: +v[v.length >> 1][0].toFixed(2), mayor: +v.at(-1)[0].toFixed(2), 'mínimo': a, 'máximo': b, fallan: mal.length }; for (const [x, id] of mal) malos.push([id, k, x]); }
console.table(tabla); for (const [id, k, x] of malos.sort((a, b) => a[0] - b[0])) console.log(`jugador ${id}: ${k} ${x.toFixed(2)} (se acepta de ${LIMITES[k][0]} a ${LIMITES[k][1]})`);
const n = new Set(malos.map((x) => x[0])).size; console.log(n ? `\nMal: ${n} de ${ids.length} cabezas no parecen de una persona.` : `\nBien: las ${ids.length} cabezas pasan.`); process.exitCode = n ? 1 : 0;
