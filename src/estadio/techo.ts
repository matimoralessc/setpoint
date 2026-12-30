import * as THREE from 'three';
import { MURO_X, MURO_Z } from '../cancha/suelo';
import { carpa } from './entorno';
import { FORMAS, Malla, tramos, vuelta, type Forma, type P } from './grada';

export type NombreForma = keyof typeof FORMAS;
export type Techo =
  | { t: 'anillo'; c?: string; y?: number }
  | { t: 'alero'; de: number; a: number; y: number; cae?: number; g?: number; c: string; abajo?: string; hueco?: NombreForma; col?: number; lados?: string; tela?: boolean; raya?: string; luces?: number }
  | { t: 'cerchas'; n: number; y: number; alto?: number; c: string; eje?: 'x' | 'z'; en: number; largo: number; arco?: number }
  | { t: 'pliegues'; y: number; n: number; lados: string; desde: number; largo: number; c?: string }
  | { t: 'carpa'; x: number; z: number; y: number; arco: number; c?: string; nerv?: number; ondas?: number; punta?: number; col?: string }
  | { t: 'paraguas'; de: number; a: number; y: number; n: number; c?: string }
  | { t: 'petalos'; n: number; de: number; a: number; y: number; alza: number; giro: number; c: string; ancho?: number }
  | { t: 'dientes'; n: number; de: number; y: number; alto: number; c: string }
  | { t: 'alas'; n: number; lado: 'n' | 's'; desde: number; y: number; largo: number; c: string }
  | { t: 'arcos'; y: number; alto: number; c: string }
  | { t: 'tapa'; x: number; z: number; y: number; incl: number; c: string }
  | { t: 'mastiles'; d: number; alto: number; y: number; a: number; c: string }
  | { t: 'puntas'; l: string; n: number; d: number; w: number; y: number; alto?: number; c?: string }
  | { t: 'cerrado'; y: number; c: string; vigas?: string; cubo?: boolean; aro?: string; telon?: string; fondo?: string }
  | { t: 'boveda'; x: number; y: number; z: number; c: string; costilla: string };

export class Luces {
  readonly focos: THREE.Matrix4[] = []; readonly halos: number[] = []; private o = new THREE.Object3D();
  /** Panel de focos en un punto, mirando hacia la cancha. */
  panel(m: Malla, x: number, y: number, z: number, cols = 6, filas = 2, c = '#59605d', hacia: [number, number, number] = [x * 0.2, 0, z * 0.3]) {
    const o = this.o; o.position.set(x, y, z); o.lookAt(...hacia); o.updateMatrix(); const v = (a: number, b: number, e: number) => new THREE.Vector3(a, b, e).applyMatrix4(o.matrix).toArray(), w = cols * 0.21 + 0.1, h = filas * 0.21 + 0.08;
    m.cuad(v(-w, -h, -0.03), v(w, -h, -0.03), v(w, h, -0.03), v(-w, h, -0.03), c); m.cuad(v(-w, -h, -0.2), v(-w, h, -0.2), v(w, h, -0.2), v(w, -h, -0.2), c); m.cuad(v(-w, h, -0.2), v(-w, h, -0.03), v(w, h, -0.03), v(w, h, -0.2), c);
    for (let a = 0; a < cols; a++) for (let b = 0; b < filas; b++) this.focos.push(o.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((a - (cols - 1) / 2) * 0.42, (b - (filas - 1) / 2) * 0.42, 0))); this.halos.push(x, y, z);
  }
}
const V = (a: number[]) => new THREE.Vector3(...(a as [number, number, number]));
export function viga(m: Malla, a: number[], b: number[], w: number, c: string, h = w) {
  const A = V(a), B = V(b), d = B.clone().sub(A); if (d.lengthSq() < 1e-6) return; d.normalize(); const s = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), u = new THREE.Vector3().crossVectors(d, s).normalize().multiplyScalar(w / 2), v = new THREE.Vector3().crossVectors(u, d).normalize().multiplyScalar(h / 2);
  const p = (q: THREE.Vector3, i: number, j: number) => [q.x + u.x * i + v.x * j, q.y + u.y * i + v.y * j, q.z + u.z * i + v.z * j]; for (const [i, j, k, l] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) m.cuad(p(A, i, j), p(B, i, j), p(B, k, l), p(A, k, l), c, [(i + k) * u.x + (j + l) * v.x, (i + k) * u.y + (j + l) * v.y, (i + k) * u.z + (j + l) * v.z]);
}
export function cercha(m: Malla, a: number[], b: number[], alto: number, n: number, w: number, c: string, arco = 0) {
  const en = (t: number, y: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + arco * 4 * t * (1 - t) + y, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) { const t = i / n, s = (i + 1) / n; viga(m, en(t, alto), en(s, alto), w, c); viga(m, en(t, 0), en(s, 0), w, c); viga(m, en(t, i % 2 ? alto : 0), en(s, i % 2 ? 0 : alto), w * 0.6, c); viga(m, en(t, 0), en(t, alto), w * 0.6, c); }
}
/** Une dos vueltas de cualquier forma. */
export function unir(m: Malla, a: P[][], ya: number, b: P[][], yb: number, c: string | [string, string], de = [0, 1, 2, 3, 4, 5, 6, 7]) {
  let k = 0; for (const e of de) for (let i = 0; i + 1 < a[e].length; i++) { const p = a[e][i], q = a[e][i + 1], r = b[e][i], s = b[e][i + 1]; if (Math.hypot(p.x - q.x, p.z - q.z) + Math.hypot(r.x - s.x, r.z - s.z) < 0.03) continue; const h = typeof c === 'string' ? c : c[k++ % 2]; const nula = Math.hypot(p.x - q.x, p.z - q.z) < 0.02; m.cuad([p.x, ya, p.z], nula ? [s.x, yb, s.z] : [q.x, ya, q.z], [s.x, yb, s.z], [r.x, yb, r.z], h); }
}
const forma = (f: Forma, n?: NombreForma): Forma => (n ? FORMAS[n] : f);

export function techar(q: Techo, f: Forma, m: Malla, fierro: Malla, tela: Malla, luces: Luces, brillo: Malla) {
  const SUB = 8, ESQ = 8, fijo = q.t === 'alero' && q.lados ? f.fijo : undefined, ring = (d: number, g: Forma = f) => vuelta({ ...g, fijo }, d, SUB, ESQ); if (!['anillo', 'alero'].includes(q.t)) m = fierro;
  if (q.t === 'anillo') anilloDeTela(fierro, tela, luces, q.c ?? '#e9e3d6', q.y ?? 0);
  else if (q.t === 'alero') {
    const F = ring(q.de), D = ring(q.a, forma(f, q.hueco)), y1 = q.y + (q.cae ?? 0), g = q.g ?? 0.5, M = q.tela ? tela : m, de = q.lados ? tramos(q.lados).flatMap((t) => t.de) : undefined, abajo = q.abajo ?? q.c;
    unir(M, F, q.y, D, y1, q.raya ? [q.c, q.raya] : q.c, de); if (!q.tela) { unir(m, F, q.y - g, D, y1 - g, q.raya ? [abajo, q.raya] : abajo, de); } unir(m, D, y1 - g, D, y1 + 0.15, abajo, de); unir(m, F, q.y - g, F, q.y + 0.15, q.c, de);
    if (q.col) { const l = F.flat(), paso = Math.max(1, Math.round(l.length / q.col)); for (let i = 0; i < l.length; i += paso) { const p = l[i], x = p.x - p.nx * 1.2, z = p.z - p.nz * 1.2; if (!q.lados || (de ?? []).some((e) => F[e].includes(p))) viga(m, [x, 0, z], [x, q.y - g, z], 0.5, abajo); } }
    if (q.luces !== 0) { const l = D.filter((_, e) => !de || de.includes(e)).flat(), paso = Math.max(1, Math.round(l.length / (q.luces ?? 18))); for (let i = 0; i < l.length; i += paso) luces.panel(m, l[i].x + l[i].nx * 0.4, y1 - g - 0.35, l[i].z + l[i].nz * 0.4, 6, 2); }
  } else if (q.t === 'cerchas') for (let i = 0; i < q.n; i++) { const w = q.n === 1 ? 0 : -q.en + (2 * q.en * i) / (q.n - 1), a = q.eje === 'z' ? [w, q.y, -q.largo] : [-q.largo, q.y, w], b = q.eje === 'z' ? [w, q.y, q.largo] : [q.largo, q.y, w]; cercha(m, a, b, q.alto ?? 2, Math.round(q.largo / 2.2), 0.28, q.c, q.arco ?? 0); }
  else if (q.t === 'pliegues') for (const l of q.lados) for (let i = 0; i < q.n; i++) {
    const s = l === 'n' || l === 'o' ? -1 : 1, x = l === 'e' || l === 'o', c = q.c ?? '#f2f0ea', d = (k: number) => s * (q.desde + k * 0.55), p = (k: number, u: number, y: number) => (x ? [d(k), y, u] : [u, y, d(k)]), n = 6;
    for (let j = 0; j < n; j++) { const a = -q.largo + (2 * q.largo * j) / n, b = -q.largo + (2 * q.largo * (j + 1)) / n, cae = (u: number) => q.y + 1.6 * (u / q.largo) ** 2; tela.cuad(p(2 * i, a, cae(a)), p(2 * i, b, cae(b)), p(2 * i + 1, b, cae(b) - 2.3), p(2 * i + 1, a, cae(a) - 2.3), c); tela.cuad(p(2 * i + 1, a, cae(a) - 2.3), p(2 * i + 1, b, cae(b) - 2.3), p(2 * i + 2, b, cae(b)), p(2 * i + 2, a, cae(a)), c); }
  } else if (q.t === 'carpa') {
    const NX = 14, NZ = 18, y = (u: number, v: number) => q.y + q.arco * (1 - u * u) + (q.ondas ?? 0) * Math.abs(Math.sin(v * Math.PI * 2.5)) + (q.punta ?? 0) * Math.max(0, 1 - Math.hypot(u, v) * 1.4) ** 2 - Math.max(0, Math.abs(v) - 0.8) * 6, p = (i: number, j: number) => { const u = (i / NX) * 2 - 1, v = (j / NZ) * 2 - 1; return [u * q.x, y(u, v), v * q.z]; };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) tela.cuad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), q.c ?? '#f3f2ec'); const n = q.nerv ?? 6, c = q.col ?? '#e6e8e6';
    for (let k = 0; k <= n; k++) { const v = -0.92 + (1.84 * k) / n; for (let i = 0; i < NX; i++) { const u = (i / NX) * 2 - 1, w = ((i + 1) / NX) * 2 - 1; viga(m, [u * q.x, y(u, v) - 0.35, v * q.z], [w * q.x, y(w, v) - 0.35, v * q.z], 0.3, c); viga(m, [u * q.x, y(u, v) - 1.6, v * q.z], [w * q.x, y(w, v) - (i % 2 ? 1.6 : 1.6), v * q.z], 0.2, c); viga(m, [u * q.x, y(u, v) - (i % 2 ? 1.6 : 0.35), v * q.z], [w * q.x, y(w, v) - (i % 2 ? 0.35 : 1.6), v * q.z], 0.12, c); } for (const s of [-1, 1]) { viga(m, [s * q.x, 0, v * q.z], [s * q.x, y(1, v), v * q.z], 0.55, c); viga(m, [s * q.x, y(1, v) * 0.55, v * q.z], [s * q.x * 0.72, y(0.72, v) - 1.6, v * q.z], 0.25, c); if (k % 2) luces.panel(m, s * q.x * 0.55, y(0.55, v) - 2.2, v * q.z, 7, 2); } }
  } else if (q.t === 'paraguas') {
    const c = q.c ?? '#efece4', F = ring(q.de), D = ring(q.a), l = F.flat(), k = D.flat(), n = q.n; unir(m, F, q.y - 1.2, F, q.y + 0.3, '#c9ccc8'); unir(m, D, q.y + 0.4, D, q.y + 1.3, '#c9ccc8');
    for (let i = 0; i < l.length; i++) { const p = l[i], r = l[(i + 1) % l.length], a = k[i], b = k[(i + 1) % l.length], mx = (p.x + r.x) / 2, mz = (p.z + r.z) / 2, ax = (a.x + b.x) / 2, az = (a.z + b.z) / 2; tela.cuad([p.x, q.y, p.z], [mx, q.y + 1.5, mz], [ax, q.y + 2, az], [a.x, q.y + 0.9, a.z], c); tela.cuad([mx, q.y + 1.5, mz], [r.x, q.y, r.z], [b.x, q.y + 0.9, b.z], [ax, q.y + 2, az], c); }
    for (let i = 0; i < n; i++) { const p = k[Math.floor((i / n) * k.length)]; viga(m, [p.x, q.y + 1, p.z], [p.x * 0.06, q.y + 2.4, p.z * 0.06], 0.1, '#d5d8d4'); viga(m, [p.x, q.y + 1, p.z], [p.x * 0.05, q.y - 2.2, p.z * 0.05], 0.07, '#d5d8d4'); if (i % 2) luces.panel(m, p.x * 1.02, q.y - 0.2, p.z * 1.02, 6, 2); }
    const g = 10; for (let i = 0; i < g; i++) { const a = (i / g) * 6.2832, b = ((i + 1) / g) * 6.2832, P2 = (t: number, r: number, y: number) => [Math.cos(t) * r, y, Math.sin(t) * r]; for (const [r0, y0, r1, y1, h] of [[0.9, q.y + 2.6, 1.5, q.y + 1, c], [1.5, q.y + 1, 1.9, q.y - 1.2, '#e2ded3'], [1.9, q.y - 1.2, 0.4, q.y - 2.6, '#cfcabd']] as [number, number, number, number, string][]) m.cuad(P2(a, r0, y0), P2(b, r0, y0), P2(b, r1, y1), P2(a, r1, y1), h); }
    for (let i = 0; i < l.length; i += 4) viga(m, [l[i].x, 0, l[i].z], [l[i].x, q.y, l[i].z], 0.45, '#c9ccc8');
  } else if (q.t === 'petalos') {
    const N = 9, W = ((Math.PI / q.n) * (q.ancho ?? 1)); const p = (i: number, k: number, s: number) => { const u = k / N, r = q.de + (q.a - q.de) * u, t = (i / q.n) * 6.2832 + q.giro * u * u, w = W * (1 - 0.94 * u ** 1.6) * s, B = 1.13 - 0.13 * u; return [Math.cos(t + w) * r, q.y + q.alza * Math.sin(u * 1.75) + (Math.abs(s) < 0.1 ? 1.1 * (1 - u * 0.6) : 0), Math.sin(t + w) * r * B]; };
    for (let i = 0; i < q.n; i++) for (let k = 0; k < N; k++) for (const s of [-1, 0]) { m.cuad(p(i, k, s), p(i, k + 1, s), p(i, k + 1, s + 1), p(i, k, s + 1), q.c); }
    const c = new THREE.Color(q.c).multiplyScalar(0.72), osc = `#${c.getHexString()}`; for (let i = 0; i < q.n; i++) { for (let k = 0; k < N; k++) for (const s of [-1, 1]) { const a = p(i, k, s), b = p(i, k + 1, s); m.cuad(a, b, [b[0], b[1] - 0.8, b[2]], [a[0], a[1] - 0.8, a[2]], osc); } const t = ((i + 0.5) / q.n) * 6.2832, r = q.de * 0.62; luces.panel(m, Math.cos(t) * r, q.y - 0.6, Math.sin(t) * r * 1.08, 8, 2); }
    const ar = 48; for (let i = 0; i < ar; i++) { const a = (i / ar) * 6.2832, b = ((i + 1) / ar) * 6.2832, e = (t: number, r: number, y: number) => [Math.cos(t) * r, y, Math.sin(t) * r * 1.13]; m.cuad(e(a, q.de, q.y - 2.4), e(b, q.de, q.y - 2.4), e(b, q.de, q.y + 0.6), e(a, q.de, q.y + 0.6), i % 2 ? q.c : osc); m.cuad(e(a, q.de, q.y + 0.6), e(b, q.de, q.y + 0.6), e(b, q.de - 3, q.y), e(a, q.de - 3, q.y), q.c); if (i % 2) viga(m, e(a, q.de - 0.5, 0), e(a, q.de - 0.5, q.y), 0.5, osc); }
  } else if (q.t === 'dientes') {
    const l = ring(q.de).flat(); for (let i = 0; i < q.n; i++) { const c = Math.floor((i / q.n) * l.length), a = l[c], b = l[(c + Math.floor(l.length / q.n) - 1) % l.length], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, h = q.alto; const dentro = (p: number, k: number) => p * k; m.cuad([a.x, q.y, a.z], [b.x, q.y, b.z], [dentro(x * 0.6 + b.x * 0.4, 0.8), q.y + h, dentro(z * 0.6 + b.z * 0.4, 0.84)], [dentro(x * 0.6 + a.x * 0.4, 0.8), q.y + h, dentro(z * 0.6 + a.z * 0.4, 0.84)], q.c); viga(m, [x, q.y, z], [x * 0.8, q.y + h, z * 0.84], 0.4, '#b9bec0'); if (i % 2) luces.panel(m, x * 0.8, q.y + h - 0.4, z * 0.84, 8, 2); }
  } else if (q.t === 'mastiles') { for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const x = sx * (MURO_X + q.d), z = sz * (MURO_Z + q.d), t = [x, q.alto, z]; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) viga(m, [x + u * 2, 0, z + v * 2], t, 0.7, q.c); for (const [u, v] of [[1, 1], [1, 0.45], [0.45, 1]]) viga(m, t, [sx * (MURO_X + q.a) * u, q.y, sz * (MURO_Z + q.a) * v], 0.16, q.c); }
  } else if (q.t === 'puntas') { for (const l of q.l) for (let i = 0; i < q.n; i++) { const u = (i - (q.n - 1) / 2) * q.w * 2, s = l === 'e' || l === 's' ? 1 : -1; if (l === 'e' || l === 'o') carpa(tela, s * (MURO_X + q.d), u, q.w, q.y, q.c ?? '#f4f2ec', q.alto ?? 4); else carpa(tela, u, s * (MURO_Z + q.d), q.w, q.y, q.c ?? '#f4f2ec', q.alto ?? 4); }
  } else if (q.t === 'alas') {
    const s = q.lado === 'n' ? -1 : 1, K = 10; for (let i = 0; i < q.n; i++) { const z = s * (q.desde + i * 1.9); for (let k = 0; k < K; k++) { const u = (k / K) * 2 - 1, w = ((k + 1) / K) * 2 - 1, y = (v: number) => q.y + 3.2 * (1 - v * v), P3 = (v: number, dz: number, dy: number) => [v * q.largo, y(v) + dy, z + s * dz]; tela.cuad(P3(u, -0.8, 0), P3(w, -0.8, 0), P3(w, 0.1, 0.75), P3(u, 0.1, 0.75), q.c); tela.cuad(P3(u, 0.1, 0.75), P3(w, 0.1, 0.75), P3(w, 0.95, 0.1), P3(u, 0.95, 0.1), q.c); m.cuad(P3(u, -0.8, 0), P3(u, 0.95, 0.1), P3(w, 0.95, 0.1), P3(w, -0.8, 0), '#cfc8b8'); } }
  } else if (q.t === 'arcos') {
    const Z = MURO_Z + 22, K = 14; for (const s of [-1, 1]) { const x = (t: number) => s * (MURO_X + 6 + 24 * t), y = (t: number, v: number) => q.y + q.alto * Math.sin((1 - t) * 1.35) * (0.55 + 0.45 * Math.cos(v * 1.2)), N = 7; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const t = i / N, t1 = (i + 1) / N, a = (j / K) * 2 - 1, b = ((j + 1) / K) * 2 - 1; m.cuad([x(t), y(t, a), a * Z], [x(t), y(t, b), b * Z], [x(t1), y(t1, b), b * Z], [x(t1), y(t1, a), a * Z], j % 2 ? q.c : '#b7bec2'); }
      for (let j = 0; j < K; j++) { const a = (j / K) * 2 - 1, b = ((j + 1) / K) * 2 - 1; viga(m, [x(0), y(0, a) + 0.5, a * Z], [x(0), y(0, b) + 0.5, b * Z], 1.1, '#dfe3e4'); if (j % 3 === 1) luces.panel(m, x(0) + s * 0.6, y(0, a) - 0.7, a * Z, 8, 2); } }
  } else if (q.t === 'tapa') { const c = q.c, a = (u: number, v: number, g: number) => [u * q.x, q.y + (v + 1) * 0.5 * q.incl + g, v * q.z]; for (const g of [0, 1.1]) m.cuad(a(-1, -1, g), a(1, -1, g), a(1, 1, g), a(-1, 1, g), c); for (const [u, v, w, z] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.cuad(a(u, v, 0), a(w, z, 0), a(w, z, 1.1), a(u, v, 1.1), '#3a3f44'); for (let i = 0; i <= 5; i++) viga(m, a(-1, (i / 5) * 2 - 1, -0.3), a(1, (i / 5) * 2 - 1, -0.3), 0.35, '#5b6268'); }
  else if (q.t === 'cerrado') cerrar(q, m, luces, brillo); else boveda(q, m, luces);
}

function cerrar(q: Extract<Techo, { t: 'cerrado' }>, m: Malla, luces: Luces, brillo: Malla) {
  const X = 47, Z = 55, y = q.y, c = q.c, V2 = q.vigas ?? '#2a2e34'; m.cuad([-X, y + 6, -Z], [X, y + 6, -Z], [X, y + 6, Z], [-X, y + 6, Z], c); for (const s of [-1, 1]) { m.cuad([-X, 0, s * Z], [X, 0, s * Z], [X, y + 6, s * Z], [-X, y + 6, s * Z], q.telon ?? c); m.cuad([s * X, 0, -Z], [s * X, 0, Z], [s * X, y + 6, Z], [s * X, y + 6, -Z], q.telon ?? c); }
  for (let i = 0; i < 7; i++) { const z = -45 + i * 15; cercha(m, [-X, y + 2.4, z], [X, y + 2.4, z], 2.6, 18, 0.3, V2, 1.6); } for (const x of [-24, 0, 24]) cercha(m, [x, y + 3.4, -Z], [x, y + 3.4, Z], 1.6, 16, 0.22, V2);
  const rig = q.aro ?? '#9fb4d8'; for (const [x0, z0, x1, z1] of [[-9, -20, 9, -20], [9, -20, 9, 20], [9, 20, -9, 20], [-9, 20, -9, -20]]) cercha(m, [x0, y - 3, z0], [x1, y - 3, z1], 0.7, 10, 0.12, '#1d2126'); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) luces.panel(m, s * 9, y - 3.2, -18 + i * 4.5, 4, 2, '#1d2126', [s * 2, 0, -9 + i * 2.25]); for (const x of [-5, 0, 5]) luces.panel(m, x, y - 3.2, s * 20, 4, 2, '#1d2126', [x, 0, s * 9]); viga(brillo, [s * 17, y - 1, -30], [s * 17, y - 1, 30], 0.16, rig); viga(brillo, [-17, y - 1, s * 30], [17, y - 1, s * 30], 0.16, rig); }
  if (q.fondo) for (const s of [-1, 1]) { brillo.cuad([-13, y - 9, s * (Z - 6)], [13, y - 9, s * (Z - 6)], [13, y - 1, s * (Z - 6)], [-13, y - 1, s * (Z - 6)], q.fondo); brillo.cuad([-11, y - 6.4, s * (Z - 6.2)], [4, y - 6.4, s * (Z - 6.2)], [4, y - 3.6, s * (Z - 6.2)], [-11, y - 3.6, s * (Z - 6.2)], '#dfe9f4'); }
  if (q.cubo) { const c0 = y - 7, c1 = y - 2.6, w = 3.4; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, p = (u: number, h: number, k = w) => [Math.cos(a) * k - Math.sin(a) * u, h, Math.sin(a) * k + Math.cos(a) * u]; brillo.cuad(p(-w, c0), p(w, c0), p(w, c1), p(-w, c1), i % 2 ? '#1b4f8f' : '#17437c'); brillo.cuad(p(-w * 0.8, c0 + 2.3, w + 0.03), p(w * 0.3, c0 + 2.3, w + 0.03), p(w * 0.3, c0 + 3.6, w + 0.03), p(-w * 0.8, c0 + 3.6, w + 0.03), '#e8eff6'); brillo.cuad(p(-w * 0.8, c0 + 0.7, w + 0.03), p(w * 0.3, c0 + 0.7, w + 0.03), p(w * 0.3, c0 + 1.9, w + 0.03), p(-w * 0.8, c0 + 1.9, w + 0.03), rig); viga(m, p(w, c1), p(w, y + 2, w), 0.1, V2); } m.cuad([-w, c0, -w], [w, c0, -w], [w, c0, w], [-w, c0, w], '#0d1116'); }
}
function boveda(q: Extract<Techo, { t: 'boveda' }>, m: Malla, luces: Luces) {
  const K = 16, p = (k: number, z: number, r = 1) => { const a = (k / K) * Math.PI; return [-Math.cos(a) * q.x * r, Math.sin(a) ** 0.8 * q.y * r + 1.5, z]; }, N = 10;
  for (let i = 0; i < N; i++) { const z0 = -q.z + (2 * q.z * i) / N, z1 = z0 + (2 * q.z) / N; for (let k = 0; k < K; k++) { const claro = (k === 5 || k === 10) && i > 0 && i < N - 1; m.cuad(p(k, z0), p(k, z1), p(k + 1, z1), p(k + 1, z0), claro ? '#dfe9f2' : k < 2 || k > 13 ? '#6b4a33' : q.c); viga(m, p(k, z0, 0.985), p(k + 1, z0, 0.985), 0.55, q.costilla, 0.9); } for (const s of [-1, 1]) if (i % 2) luces.panel(m, s * 8, q.y - 3.4, z0, 6, 2, '#2b2f33', [s * 2, 0, z0 * 0.5]); }
  for (const s of [-1, 1]) for (let k = 0; k < K; k++) { const a = p(k, s * q.z), b = p(k + 1, s * q.z); m.cuad([a[0], 0, a[2]], [b[0], 0, b[2]], b, a, k % 4 === 1 ? '#d8cdb8' : '#b9a78c'); }
}

function anilloDeTela(m: Malla, tela: Malla, luces: Luces, c: string, sube: number) {
  const f = FORMAS.curva, D_FIN = 12.28, V0 = vuelta(f, 0, 14, 14), pb: P[] = []; [1, 2, 3, 4, 5, 6, 7, 0].forEach((e) => pb.push(...V0[e].slice(0, -1))); const n = pb.length, B = vuelta(f, D_FIN + 1.6, 14, 14), base: P[] = []; [1, 2, 3, 4, 5, 6, 7, 0].forEach((e) => base.push(...B[e].slice(0, -1)));
  const S = [0]; for (let i = 0; i < n; i++) S.push(S[i] + Math.hypot(base[(i + 1) % n].x - base[i].x, base[(i + 1) % n].z - base[i].z)); const total = S[n], vanos = 16, paso = total / vanos, D_A = D_FIN + 5, D_B = 5.6, NU = 7, arco = (s: number) => Math.abs(Math.sin((Math.PI * s) / paso)), y = (s: number, u: number) => 12.1 + sube + u * 1.7 + Math.sin(Math.PI * Math.min(u * 1.1, 1)) * 0.9 + arco(s) * (0.35 + 0.5 * u);
  const p = (i: number, j: number) => { const u = j / NU, q = pb[i % n], a = arco(S[i]), d = D_A + (D_B - D_A) * u + (j === NU ? a * 0.8 : 0) - (j === 0 ? a * 0.8 : 0); return [q.x + q.nx * d, y(S[i], u), q.z + q.nz * d]; };
  for (let i = 0; i < n; i++) { for (let j = 0; j < NU; j++) tela.cuad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c); viga(m, p(i, NU), p(i + 1, NU), 0.3, '#c9ccc8'); }
  const enS = (s: number) => { s = ((s % total) + total) % total; let i = 0; while (i + 1 < n && S[i + 1] < s) i++; const a = base[i], b = base[(i + 1) % n], t = (s - S[i]) / (S[i + 1] - S[i] || 1), nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t, l = Math.hypot(nx, nz); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: nx / l, nz: nz / l }; };
  for (let v = 0; v < vanos; v++) {
    const q = enS(v * paso); viga(m, [q.x, 0, q.z], [q.x, 9.4 + sube, q.z], 0.46, '#b9bdb9');
    for (const [ds, dd] of [[-0.36, 0.5], [0.36, 0.5], [-0.12, -6], [0.12, -6]]) { const k = enS((v + ds) * paso), u = (D_A - (D_FIN + 1.6 + dd)) / (D_A - D_B), fin = [k.x + k.nx * dd, y((v + ds) * paso, u) - 0.12, k.z + k.nz * dd], med = [q.x + (fin[0] - q.x) * 0.3, fin[1] - 2.2, q.z + (fin[2] - q.z) * 0.3]; viga(m, [q.x, 9 + sube, q.z], med, 0.22, '#b9bdb9'); viga(m, med, fin, 0.2, '#b9bdb9'); }
    const k = enS((v + 0.5) * paso), dd = D_B - D_FIN - 0.4; luces.panel(m, k.x + k.nx * dd, 13.55 + sube, k.z + k.nz * dd, 7, 2);
  }
}
