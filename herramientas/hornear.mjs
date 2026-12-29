// Convierte los FBX de Mixamo (Referencias/Animaciones) en src/figura/jugador.glb.
// Uso: node herramientas/hornear.mjs
// 1. Lleva la malla al esqueleto del juego: 17 huesos, brazos abajo, manos cerradas sobre el mango.
// 2. Reduce triangulos y texturas. 3. Extrae los ciclos de paso como orientaciones de esos 17 huesos.
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { leer, THREE } from './fbx.mjs';

const D = new URL('../Referencias/Animaciones/', import.meta.url).pathname, CON = 'Left Strafe.fbx';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
const corto = (n) => n.replace(/^mixamorig\d*/, '');
const HUESOS = ['cadera', 'columna', 'pecho', 'cuello', 'cabeza', 'homI', 'codI', 'manI', 'homD', 'codD', 'manD', 'musI', 'rodI', 'pieI', 'musD', 'rodD', 'pieD'];
const PADRE = { columna: 'cadera', pecho: 'columna', cuello: 'pecho', cabeza: 'cuello', homI: 'pecho', codI: 'homI', manI: 'codI', homD: 'pecho', codD: 'homD', manD: 'codD', musI: 'cadera', rodI: 'musI', pieI: 'rodI', musD: 'cadera', rodD: 'musD', pieD: 'rodD' };
const NODO = { cadera: 'Hips', columna: 'Spine', pecho: 'Spine1', cuello: 'Neck', cabeza: 'Head' }; // articulacion
for (const [l, L] of [['I', 'Left'], ['D', 'Right']]) Object.assign(NODO, { [`hom${l}`]: L + 'Arm', [`cod${l}`]: L + 'ForeArm', [`man${l}`]: L + 'Hand', [`mus${l}`]: L + 'UpLeg', [`rod${l}`]: L + 'Leg', [`pie${l}`]: L + 'Foot' });
const GIRA = { ...NODO, columna: 'Spine1', pecho: 'Spine2' }; // de donde sale la orientacion al animar
function destino(n) { // hueso de Mixamo -> pesos en los huesos del juego
  const l = n.startsWith('Left') ? 'I' : 'D';
  if (n === 'Hips') return [['cadera', 1]]; if (n === 'Spine') return [['columna', 1]]; if (n === 'Spine1') return [['columna', 0.4], ['pecho', 0.6]];
  if (n === 'Spine2' || n.endsWith('Shoulder')) return [['pecho', 1]]; if (n === 'Neck') return [['cuello', 1]]; if (n.startsWith('Head') || /Eye/.test(n)) return [['cabeza', 1]];
  if (n.endsWith('ForeArm')) return [['cod' + l, 1]]; if (n.endsWith('Arm')) return [['hom' + l, 1]]; if (/Hand/.test(n)) return [['man' + l, 1]];
  if (n.endsWith('UpLeg')) return [['mus' + l, 1]]; if (n.endsWith('Leg')) return [['rod' + l, 1]]; return [['pie' + l, 1]];
}

// ---------- Personaje ----------
const g = leer(D + CON); g.updateMatrixWorld(true);
const mallas = {}, atado = {}; // atado: matriz de reposo (T) de cada hueso, en cm
g.traverse((o) => { if (o.isSkinnedMesh) { mallas[o.name.replace('Ch38_', '')] = o; o.skeleton.bones.forEach((b, i) => (atado[corto(b.name)] ??= o.skeleton.boneInverses[i].clone().invert())); } });
const P0 = (n) => new V3().setFromMatrixPosition(atado[n]), Q0 = (n) => new Q4().setFromRotationMatrix(atado[n]);
let alto = 0; { const p = mallas.Hair.geometry.attributes.position; for (let i = 0; i < p.count; i++) alto = Math.max(alto, p.getY(i)); }
const ESC = 1.85 / (alto - 1.5); // 1,85 m con algo de pelo encima
const ZR = { I: -Math.PI / 2, D: Math.PI / 2 }, EZ = new V3(0, 0, 1);
// Transformacion de reposo por hueso de Mixamo: T -> brazos abajo y dedos cerrados.
const M = {}, suelta = {}, MANGO = { palma: 3.0, puno: 9.6, diag: 0.38, radio: 2.45 }; const girar = (m, c, eje, a) => new M4().makeTranslation(c.x, c.y, c.z).multiply(new M4().makeRotationAxis(eje, a)).multiply(new M4().makeTranslation(-c.x, -c.y, -c.z)).premultiply(m);
for (const n in atado) M[n] = new M4();
for (const [l, L, s] of [['I', 'Left', 1], ['D', 'Right', -1]]) {
  // El brazo queda recto: cada tramo se alinea con la vertical desde su propia articulacion.
  const cadena = [L + 'Arm', L + 'ForeArm', L + 'Hand'], fin = [L + 'ForeArm', L + 'Hand', L + 'HandMiddle1']; let m = new M4(), pos = P0(cadena[0]);
  cadena.forEach((n, i) => {
    const d = P0(fin[i]).sub(P0(n)).normalize(), q = new Q4().setFromUnitVectors(new V3(s, 0, 0), new V3(0, -1, 0)).multiply(new Q4().setFromUnitVectors(d, new V3(s, 0, 0)));
    if (i < 2 || true) M[n] = new M4().compose(pos.clone(), q, new V3(1, 1, 1)).multiply(new M4().makeTranslation(...P0(n).negate().toArray()));
    pos = P0(fin[i]).applyMatrix4(M[n]);
  });
  void m;
  // Dedos: cada articulacion se dobla hasta apoyarse en el mango; `suelta` guarda la misma mano relajada.
  const base = M[L + 'Hand'], muneca = P0(L + 'Hand').applyMatrix4(base), mango = (z) => [muneca.x - s * MANGO.palma, muneca.y - MANGO.puno - Math.tan(MANGO.diag) * (z - muneca.z)];
  for (const [d, rel] of Object.entries({ Index: 14, Middle: 20, Ring: 24, Pinky: 28 })) { let ac = base, re = base;
    for (let i = 1; i <= 3; i++) { const n = `${L}Hand${d}${i}`, sig = P0(`${L}Hand${d}${i + 1}`), a0 = ac; let g = 0;
      for (; g < 105; g++) { ac = girar(a0, P0(n), EZ, -s * g * Math.PI / 180); const q = sig.clone().applyMatrix4(ac), [cx, cy] = mango(q.z); if (Math.hypot(q.x - cx, q.y - cy) < MANGO.radio) break; }
      M[n] = ac; re = girar(re, P0(n), EZ, -s * rel * (i === 2 ? 1.35 : 1) * Math.PI / 180); suelta[n] = re; } }
  // El pulgar cruza por encima del mango y apoya la yema al otro lado (fotos agarre-drive y agarre-continental): cada articulacion baja hasta su distancia al eje.
  const qB = new Q4().setFromRotationMatrix(base), META = [[4.1, 88], [2.95, 66], [2.4, 38]]; let pt = P0(`${L}HandThumb1`).applyMatrix4(base);
  for (let i = 1; i <= 3; i++) { const n = `${L}HandThumb${i}`, d0 = P0(`${L}HandThumb${i + 1}`).sub(P0(n)), largo = d0.length(), d1 = d0.clone().applyQuaternion(qB).normalize(), [r, ang] = META[i - 1]; let mejor = null, err = 1e9;
    for (let z = 0; z < 14; z += 0.02) { const [cx, cy] = mango(muneca.z + z), a = ang * Math.PI / 180, c = new V3(cx - s * r * Math.cos(a), cy + r * Math.sin(a), muneca.z + z), e = Math.abs(c.distanceTo(pt) - largo) + (c.z < pt.z ? 1 : 0); if (e < err) { err = e; mejor = c; } }
    const q = new Q4().setFromUnitVectors(d1, mejor.sub(pt).normalize()).multiply(qB);
    M[n] = new M4().compose(pt.clone(), q, new V3(1, 1, 1)).multiply(new M4().makeTranslation(...P0(n).negate().toArray())); suelta[n] = base; pt = P0(`${L}HandThumb${i + 1}`).applyMatrix4(M[n]); if (l === 'D') console.log('pulgar', i, 'error', err.toFixed(2), 'z', (pt.z - muneca.z).toFixed(1)); }
}
/** El personaje solo trae pesos para la palma: aqui se reparten entre los dedos segun el hueso mas cercano. */
const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function dedo(p, L) {
  let me = { D: 1e9 };
  for (const d of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) { const c = [1, 2, 3, 4].map((i) => P0(`${L}Hand${d}${i}`)); let ac = 0;
    for (let i = 0; i < 3; i++) { const e = c[i + 1].clone().sub(c[i]), l = e.length(), t = p.clone().sub(c[i]).dot(e) / (l * l), tc = Math.min(i === 2 ? 9 : 1, Math.max(i === 0 ? -9 : 0, t)), D = p.distanceTo(c[i].clone().addScaledVector(e, i === 0 ? Math.max(0, tc) : tc)); if (D < me.D) me = { D, d, a: ac + tc * l, l1: c[0].distanceTo(c[1]), l2: c[1].distanceTo(c[2]) }; ac += l; } }
  const { d, a, l1, l2, D } = me, g = d === 'Thumb', f = g ? paso(2.6, 1.5, D) : 1, w1 = f * paso(g ? -1.2 : -0.8, g ? 1.6 : 0.8, a), w2 = Math.min(w1, f * paso(l1 - 0.6, l1 + 0.6, a)), w3 = Math.min(w2, f * paso(l1 + l2 - 0.55, l1 + l2 + 0.55, a)), n = `${L}Hand${d}`;
  return [[`${L}Hand`, 1 - w1], [n + 1, w1 - w2], [n + 2, w2 - w3], [n + 3, w3]].filter((x) => x[1] > 0);
}
const REPOSO = {}; for (const h of HUESOS) REPOSO[h] = P0(NODO[h]).applyMatrix4(NODO[h].match(/ForeArm|Hand/) ? M[NODO[h].replace('ForeArm', 'Arm').replace(/Hand$/, 'ForeArm')] : new M4()).multiplyScalar(ESC);
for (const h of ['I', 'D']) { REPOSO['cod' + h].x = REPOSO['man' + h].x = REPOSO['hom' + h].x; REPOSO['cod' + h].z = REPOSO['man' + h].z = REPOSO['hom' + h].z; }
console.log('reposo', Object.entries(REPOSO).map(([k, v]) => `${k}: ${v.toArray().map((x) => x.toFixed(4))}`).join('\n       '));

const ZONA = { Body: 0, Shirt: 1, Shorts: 2, Socks: 3, Shoes: 4, Hair: 5, Eyelashes: 6 };
const CUOTA = { Body: 6600, Shirt: 2600, Shorts: 1500, Socks: 420, Shoes: 1300, Hair: 4600 };
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; await MeshoptDecoder.ready;
function preparar(nombre) {
  const o = mallas[nombre], G = o.geometry, n = G.attributes.position.count, hs = o.skeleton.bones.map((b) => corto(b.name));
  const reg = new Map(), pos = [], nor = [], abre = [], abreN = [], uv = [], ji = [], jw = [], idx = [], p = new V3(), q = new V3(), a = new V3(), N = new V3(), m3 = new THREE.Matrix3();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(G.attributes.position, i); N.fromBufferAttribute(G.attributes.normal, i);
    const u = G.attributes.uv.getX(i), v = 1 - G.attributes.uv.getY(i), k = [p.x, p.y, p.z].map((x) => x.toFixed(3)).join() + '|' + u.toFixed(4) + ',' + v.toFixed(4) + '|' + [N.x, N.y, N.z].map((x) => x.toFixed(1)).join();
    let r = reg.get(k);
    if (r === undefined) {
      r = pos.length / 3; reg.set(k, r); q.set(0, 0, 0); a.set(0, 0, 0); const pe = {}, q2 = new V3(), a2 = new V3(); let tot = 0, wm = 0, lm = '';
      const suma = (h, w) => { tot += w; q.addScaledVector(p.clone().applyMatrix4(M[h]), w); a.addScaledVector(N.clone().applyMatrix3(m3.setFromMatrix4(M[h])), w); const S2 = suelta[h] ?? M[h]; q2.addScaledVector(p.clone().applyMatrix4(S2), w); a2.addScaledVector(N.clone().applyMatrix3(m3.setFromMatrix4(S2)), w); for (const [d, f] of destino(h)) pe[d] = (pe[d] ?? 0) + w * f; };
      for (let j = 0; j < 4; j++) { const w = G.attributes.skinWeight.getComponent(i, j); if (w <= 0) continue; const h = hs[G.attributes.skinIndex.getComponent(i, j)]; if (nombre === 'Body' && /Hand/.test(h)) { wm += w; lm = h.startsWith('Left') ? 'Left' : 'Right'; } else suma(h, w); }
      if (wm) for (const [h, w] of dedo(p, lm)) suma(h, w * wm);
      q2.multiplyScalar(ESC / tot).sub(q.clone().multiplyScalar(ESC / tot)); a2.normalize().sub(a.clone().normalize()); abre.push(q2.x, q2.y, q2.z); abreN.push(a2.x, a2.y, a2.z);
      q.multiplyScalar(ESC / tot); a.normalize(); const L = Object.entries(pe).sort((x, y) => y[1] - x[1]).slice(0, 4), t = L.reduce((s, x) => s + x[1], 0);
      pos.push(q.x, q.y, q.z); nor.push(a.x, a.y, a.z); uv.push(u, v); for (let j = 0; j < 4; j++) { ji.push(L[j] ? HUESOS.indexOf(L[j][0]) : 0); jw.push(L[j] ? L[j][1] / t : 0); }
    }
    idx.push(r);
  }
  const P = new Float32Array(pos), at = new Float32Array((pos.length / 3) * 5); for (let i = 0; i < pos.length / 3; i++) at.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5);
  let I = new Uint32Array(idx), er = 0; const meta = CUOTA[nombre] * 3;
  if (nombre === 'Hair') { // el pelo son tiras sueltas: se conservan las mas grandes en vez de deformarlas
    const comp = new Int32Array(P.length / 3).map((_, i) => i), f = (x) => { while (comp[x] !== x) x = comp[x] = comp[comp[x]]; return x; };
    for (let i = 0; i < I.length; i += 3) { comp[f(I[i])] = f(I[i + 1]); comp[f(I[i + 1])] = f(I[i + 2]); }
    console.log('  tiras de pelo', new Set([...I].map(f)).size);
    [I, er] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, at, 5, [0.2, 0.2, 0.2, 2, 2], null, meta, 0.05, []);
  } else [I, er] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, at, 5, [0.35, 0.35, 0.35, 1, 1], null, meta, 0.03, []);
  const [mapa, un] = MeshoptEncoder.reorderMesh(I, true, true); const S = (src, c) => { const r = new Float32Array(un * c); for (let i = 0; i < mapa.length; i++) if (mapa[i] !== 0xffffffff) for (let j = 0; j < c; j++) r[mapa[i] * c + j] = src[i * c + j]; return r; };
  console.log(nombre, 'triangulos', idx.length / 3, '->', I.length / 3, 'vertices', un, 'error', er.toFixed(4));
  return { I, pos: S(P, 3), nor: S(nor, 3), abre: S(abre, 3), abreN: S(abreN, 3), uv: S(uv, 2), ji: S(ji, 4), jw: S(jw, 4), n: un, zona: ZONA[nombre] };
}
const juntar = (ps) => { const r = { I: [], pos: [], nor: [], abre: [], abreN: [], uv: [], ji: [], jw: [], zona: [] }; let b = 0; for (const p of ps) { for (const i of p.I) r.I.push(i + b); for (const k of ['pos', 'nor', 'abre', 'abreN', 'uv', 'ji', 'jw']) for (const x of p[k]) r[k].push(x); for (let i = 0; i < p.n; i++) r.zona.push(p.zona); b += p.n; } return r; };
const cuerpo = juntar(['Body', 'Shirt', 'Shorts', 'Socks', 'Shoes'].map(preparar)), pelo = juntar([preparar('Hair')]);

// ---------- Texturas ----------
const bruto = readFileSync(D + CON), png = []; for (let i = 0; ;) { i = bruto.indexOf(Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), i); if (i < 0) break; const e = bruto.indexOf('IEND', i) + 8; png.push(bruto.subarray(i, e)); i = e; }
const T = 1024;
/** Borra numero, escudo y logos: rellena el rectangulo con los colores de su borde. */
async function limpiar(buf, zonas) {
  const { data, info } = await sharp(buf).removeAlpha().resize(T, T).raw().toBuffer({ resolveWithObject: true }); const c = info.channels, at = (x, y, k) => data[(y * T + x) * c + k];
  for (const [x0, y0, x1, y1] of zonas.map((z) => z.map((v) => Math.round(v * T / 429)))) { const n = Buffer.from(data);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let k = 0; k < c; k++) { const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0);
      n[(y * T + x) * c + k] = ((1 - u) * at(x0, y, k) + u * at(x1, y, k)) / 2 + ((1 - v) * at(x, y0, k) + v * at(x, y1, k)) / 2; }
    n.copy(data); }
  return sharp(data, { raw: { width: T, height: T, channels: c } });
}
/** Aclara las zapatillas de futbol: pasan a blanco con el mismo sombreado. */
function aclarar(px) { const d = cuerpo, tri = (i) => d.uv.slice(d.I[i] * 2, d.I[i] * 2 + 2).map((v) => v * T), ya = new Uint8Array(T * T);
  for (let i = 0; i < d.I.length; i += 3) { if (d.zona[d.I[i]] !== 4) continue; const [a, b, c] = [tri(i), tri(i + 1), tri(i + 2)], ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!ar) continue;
    const x0 = Math.floor(Math.min(a[0], b[0], c[0])) - 2, x1 = Math.ceil(Math.max(a[0], b[0], c[0])) + 2, y0 = Math.floor(Math.min(a[1], b[1], c[1])) - 2, y1 = Math.ceil(Math.max(a[1], b[1], c[1])) + 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (x < 0 || y < 0 || x >= T || y >= T || ya[y * T + x]) continue; const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar; if (u < -0.15 || v < -0.15 || 1 - u - v < -0.15) continue;
      ya[y * T + x] = 1; const k = (y * T + x) * 3, l = (px[k] + px[k + 1] + px[k + 2]) / 765; px[k] = px[k + 1] = px[k + 2] = Math.round(255 * (0.7 + 0.24 * l)); } } }
const linea = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), PARTE = (i) => { const z = cuerpo.zona[i]; if (z) return ['', 'camiseta', 'short', 'calceta', 'zapatilla'][z]; let m = 0; for (let j = 1; j < 4; j++) if (cuerpo.jw[i * 4 + j] > cuerpo.jw[i * 4 + m]) m = j; const h = HUESOS[cuerpo.ji[i * 4 + m]]; return /cabeza|cuello|pecho/.test(h) ? 'cara' : /man/.test(h) ? 'mano' : /hom|cod/.test(h) ? 'brazo' : 'pierna'; };
const Z = [[222, 300, 252, 352], [83, 104, 101, 124], [149, 171, 171, 190], [376, 249, 395, 268]];
const px = await (await limpiar(png[0], Z)).raw().toBuffer(); aclarar(px);
const base = {}; for (let i = 0; i < cuerpo.zona.length; i++) { const x = Math.min(T - 1, Math.floor(cuerpo.uv[i * 2] * T)), y = Math.min(T - 1, Math.floor(cuerpo.uv[i * 2 + 1] * T)), k = (y * T + x) * 3, b = (base[PARTE(i)] ??= [[], [], []]); for (let j = 0; j < 3; j++) b[j].push(linea(px[k + j] / 255)); }
for (const k in base) base[k] = base[k].map((v) => +v.sort((a, b) => a - b)[v.length >> 1].toFixed(4)); { const f = [0, 0, 0]; let n = 0; for (const [cx, cy] of [[320, 44], [299, 92], [343, 92]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++, n++) { const k = (Math.round((cy + y) * T / 429) * T + Math.round((cx + x) * T / 429)) * 3; for (let j = 0; j < 3; j++) f[j] += linea(px[k + j] / 255); } base.cara = f.map((v) => +(v / n).toFixed(4)); }
console.log('base', JSON.stringify(base));
for (const y0 of [1.6, 1.65, 1.7, 1.725, 1.75, 1.775, 1.8, 1.83, 1.86]) { const m = [cuerpo, pelo].map((d) => { let x = 0, a = -9, b = 9; for (let i = 0; i < d.zona.length; i++) if (Math.abs(d.pos[i * 3 + 1] - y0) < 0.013 && d.zona[i] !== 1) { x = Math.max(x, Math.abs(d.pos[i * 3])); a = Math.max(a, d.pos[i * 3 + 2]); b = Math.min(b, d.pos[i * 3 + 2]); } return `x ${x.toFixed(3)} z ${b.toFixed(3)}..${a.toFixed(3)}`; }); console.log('cabeza', y0, m.join(' | pelo ')); }
const color = await sharp(px, { raw: { width: T, height: T, channels: 3 } }).webp({ quality: 82 }).toBuffer(), normal = await (await limpiar(png[3], Z)).webp({ quality: 80 }).toBuffer();
const mPelo = await sharp(png[4]).metadata(); console.log('pelo canales', mPelo.channels, 'alfa', mPelo.hasAlpha);
// El color del pelo lo pone el juego: la textura solo guarda el brillo de las hebras y su recorte.
const peloTex = await sharp(png[4]).resize(512, 512).ensureAlpha().raw().toBuffer(); { let mx = 1; for (let i = 0; i < peloTex.length; i += 4) mx = Math.max(mx, peloTex[i + 1]); for (let i = 0; i < peloTex.length; i += 4) { const v = Math.min(255, 70 + peloTex[i + 1] * (185 / mx) * 1.5); peloTex[i] = peloTex[i + 1] = peloTex[i + 2] = v; } }
const peloWebp = await sharp(peloTex, { raw: { width: 512, height: 512, channels: 4 } }).webp({ quality: 80, alphaQuality: 90 }).toBuffer();

// ---------- Movimientos ----------
const ALIN = {}; for (const h of HUESOS) ALIN[h] = new Q4().setFromRotationMatrix(M[GIRA[h]]).invert(); // de brazos abajo a la T
const atQ = Object.fromEntries(HUESOS.map((h) => [h, Q0(GIRA[h]).invert()]));
/** Orientaciones en el mundo de los 17 huesos y posicion de la cadera, a 60 por segundo. */
function tomar(f, a, b) {
  const G = leer(D + f + '.fbx'), mix = new THREE.AnimationMixer(G), clip = G.animations.find((c) => c.duration > 0.1), nodo = {}; mix.clipAction(clip).play(); G.traverse((o) => { if (o.isBone) nodo[corto(o.name)] ??= o; });
  const r = [], n = Math.round((Math.min(b ?? 99, clip.duration) - a) * 60);
  for (let i = 0; i <= n; i++) { mix.setTime(Math.min(a + i / 60, clip.duration - 1e-4)); G.updateMatrixWorld(true); const W = {}; for (const h of HUESOS) W[h] = nodo[GIRA[h]].getWorldQuaternion(new Q4()).multiply(atQ[h]).multiply(ALIN[h]); r.push({ W, p: nodo.Hips.getWorldPosition(new V3()).multiplyScalar(ESC) }); }
  return r;
}
const pies = (m, l) => { const p = REPOSO['mus' + l].clone().sub(REPOSO.cadera).applyQuaternion(m.W.cadera); p.add(REPOSO['rod' + l].clone().sub(REPOSO['mus' + l]).applyQuaternion(m.W['mus' + l])); return p.add(REPOSO['pie' + l].clone().sub(REPOSO['rod' + l]).applyQuaternion(m.W['rod' + l])); };
const lejos = (a, b) => HUESOS.reduce((s, h) => s + (/mus|rod|cadera/.test(h) ? 1 : 0.3) * a.W[h].angleTo(b.W[h]) ** 2, 0);
const FASES = 32;
/** Cierra el ciclo sin salto, quita el avance y empieza con el pie izquierdo adelante. */
function ciclo(nombre, m, a = 0, b = m.length - 1) {
  const n = b - a, dur = n / 60, d = m[b].p.clone().sub(m[a].p).setY(0), vel = d.clone().divideScalar(dur), dir = d.clone().normalize(), leeW = (x) => { const i = Math.min(b - 1, a + Math.floor(x)), u = x - Math.floor(x); return { W: Object.fromEntries(HUESOS.map((h) => [h, m[i].W[h].clone().slerp(m[i + 1].W[h], u)])), p: m[i].p.clone().lerp(m[i + 1].p, u) }; };
  const cerrado = (f) => { const x = (((f % 1) + 1) % 1) * n, r = leeW(x), u = x / n; for (const h of HUESOS) { const dq = m[a].W[h].clone().multiply(m[b].W[h].clone().invert()); r.W[h].premultiply(new Q4().slerp(dq, u)); } r.p.y += (m[a].p.y - m[b].p.y) * u; r.p.sub(m[a].p.clone().setY(0)).addScaledVector(d, -u); return r; };
  let c = 0, s = 0; for (let i = 0; i < 64; i++) { const k = cerrado(i / 64), e = pies(k, 'I').sub(pies(k, 'D')).dot(dir); c += e * Math.cos(i / 64 * 2 * Math.PI); s += e * Math.sin(i / 64 * 2 * Math.PI); }
  const f0 = Math.atan2(s, c) / (2 * Math.PI), cu = []; for (let i = 0; i <= FASES; i++) cu.push(cerrado(f0 + i / FASES));
  let mn = 9; for (const k of cu) mn = Math.min(mn, k.p.y + Math.min(pies(k, 'I').y, pies(k, 'D').y));
  if (nombre.startsWith('paso')) for (const k of cu) k.p.y -= mn - 0.123; // el pie apoyado toca el suelo
  console.log(nombre.padEnd(10), 'dura', dur.toFixed(2), 'vel', vel.x.toFixed(2), vel.z.toFixed(2), 'cierre', Math.sqrt(lejos(m[a], m[b])).toFixed(3), 'tobillo bajo', mn.toFixed(3));
  return { nombre, dur, cu, vel };
}
const espejo = (k) => ({ W: Object.fromEntries(HUESOS.map((h) => { const o = h.endsWith('I') ? h.slice(0, -1) + 'D' : h.endsWith('D') ? h.slice(0, -1) + 'I' : h, q = k.W[o]; return [h, new Q4(q.x, -q.y, -q.z, q.w)]; })), p: new V3(-k.p.x, k.p.y, k.p.z) });
const lateral = tomar('Goalkeeper Sidestep Right', 0); // el de la izquierda es su espejo: asi los dos lados se sienten iguales
const PASOS = [ciclo('camina', tomar('Walking', 0)), ciclo('atras', tomar('Walking Backwards', 0)), ciclo('corre', tomar('Standard Run', 0)), ciclo('correAtras', tomar('Standing Run Back', 0)), ciclo('ladoI', tomar('Left Strafe', 0)), ciclo('ladoD', tomar('Right Strafe', 0)), ciclo('pasoD', lateral), ciclo('pasoI', lateral.map(espejo))];

// Gestos: a 20 cuadros por segundo basta, el juego interpola.
for (const [nombre, f, a, b] of [['espera', 'Goalkeeper Idle', 0, 99], ['puno', 'Fist Pump', 0.3, 2.3], ['lamento', 'Defeated', 0.9, 2.5]]) { const m = tomar(f, a, b).filter((_, i) => i % 3 === 0); console.log(nombre, m.length, 'cuadros'); PASOS.push({ nombre, dur: (m.length - 1) / 20, cu: m, vel: new V3() }); }

// ---------- Archivo ----------
const doc = new Document(), buf = doc.createBuffer(), esc = doc.createScene().setExtras({ base });
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); doc.createExtension(KHRMeshQuantization).setRequired(true); doc.createExtension(EXTTextureWebP).setRequired(true);
const acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
const nod = Object.fromEntries(HUESOS.map((h) => [h, doc.createNode(h)])), skin = doc.createSkin().setSkeleton(nod.cadera), inv = [];
for (const h of HUESOS) { const p = REPOSO[h], q = PADRE[h] ? REPOSO[PADRE[h]] : new V3(); nod[h].setTranslation([p.x - q.x, p.y - q.y, p.z - q.z]); if (PADRE[h]) nod[PADRE[h]].addChild(nod[h]); skin.addJoint(nod[h]); inv.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p.x, -p.y, -p.z, 1); }
skin.setInverseBindMatrices(acc('MAT4', new Float32Array(inv))); esc.addChild(nod.cadera);
const mat = (n, c, no) => { const m = doc.createMaterial(n).setBaseColorTexture(doc.createTexture(n).setImage(c).setMimeType('image/webp')).setRoughnessFactor(0.8).setMetallicFactor(0); if (no) m.setNormalTexture(doc.createTexture(n + 'N').setImage(no).setMimeType('image/webp')); return m; };
const i16 = (a) => Int16Array.from(a, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)), u16 = (a) => Uint16Array.from(a, (x) => Math.round(Math.max(0, Math.min(1, x)) * 65535)), i8 = (a, n) => { const r = new Int8Array(a.length / 3 * 4); for (let i = 0; i < a.length / 3; i++) for (let j = 0; j < 3; j++) r[i * 4 + j] = Math.round(a[i * 3 + j] * 127); return r; }; void i8;
for (const [n, d, m] of [['cuerpo', cuerpo, mat('cuerpo', color, normal)], ['pelo', pelo, mat('pelo', peloWebp).setAlphaMode('MASK').setAlphaCutoff(0.4).setDoubleSided(true)]]) {
  const pr = doc.createPrimitive().setMaterial(m).setIndices(acc('SCALAR', new Uint16Array(d.I))).setAttribute('POSITION', acc('VEC3', new Float32Array(d.pos))).setAttribute('NORMAL', acc('VEC3', i16(d.nor), true)).setAttribute('TEXCOORD_0', acc('VEC2', u16(d.uv), true)).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(d.ji))).setAttribute('WEIGHTS_0', acc('VEC4', (() => { const r = new Uint8Array(d.jw.length); for (let i = 0; i < r.length; i += 4) { let s = 0; for (let j = 0; j < 4; j++) s += r[i + j] = Math.round(d.jw[i + j] * 255); r[i] += 255 - s; } return r; })(), true)).setAttribute('_ZONA', acc('SCALAR', new Float32Array(d.zona)));
  if (n === 'cuerpo') pr.setAttribute('_ABRE', acc('VEC3', new Float32Array(d.abre.map((x) => (Math.abs(x) < 1e-5 ? 0 : x))))).setAttribute('_ABREN', acc('VEC3', new Float32Array(d.abreN.map((x) => (Math.abs(x) < 1e-3 ? 0 : x)))));
  esc.addChild(doc.createNode(n).setMesh(doc.createMesh(n).addPrimitive(pr)).setSkin(skin));
}
for (const { nombre, dur, cu, vel } of PASOS) {
  const an = doc.createAnimation(nombre).setExtras({ dur, vx: vel.x, vz: vel.z }), t = acc('SCALAR', Float32Array.from(cu, (_, i) => (i / (cu.length - 1)) * dur));
  const pon = (h, ruta, out) => { const s = doc.createAnimationSampler().setInput(t).setOutput(out); an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nod[h]).setTargetPath(ruta).setSampler(s)); };
  for (const h of HUESOS) { let ant; const v = []; for (const k of cu) { const q = PADRE[h] ? k.W[PADRE[h]].clone().invert().multiply(k.W[h]) : k.W[h].clone(); if (ant && ant.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); ant = q; v.push(q.x, q.y, q.z, q.w); } pon(h, 'rotation', acc('VEC4', i16(v), true)); }
  pon('cadera', 'translation', acc('VEC3', Float32Array.from(cu.flatMap((k) => k.p.toArray()))));
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const sal = new URL('../src/figura/jugador.glb', import.meta.url).pathname; writeFileSync(sal, await io.writeBinary(doc));
console.log('color', color.length >> 10, 'normal', normal.length >> 10, 'pelo', peloWebp.length >> 10, 'KB; total', (statSync(sal).size / 1024).toFixed(0), 'KB');
