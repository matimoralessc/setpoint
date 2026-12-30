import * as THREE from 'three';
import url from './retratos.bin?url';
import type { Aspecto } from './cuerpo';
import { NORMAL } from './cara';
import { HUESOS } from './huesos';
import { puntos } from './cabeza';
import { alaGorro, BORDE, corteDe, encuellar, mapa, TIBIO, type Rostro } from './rostro';
import { CAPSULAS, ponerCapsulas } from './tela';

const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface Mechas { n: number; l: number; w: number; h: number; i: number; b: number; c: [number, number, number]; g?: number; o?: number }
interface Nudo { a: number; e: number; r: number; t: [number, number, number, number][] }
interface Melena { x: [number, number]; y: [number, number]; z: [number, number] }
interface Ficha { ojos: [number, number, number, number][]; el: number; piel: string; me?: Mechas; nr?: number; b?: [number[], number[]]; vc?: string; vd?: string; nu?: Nudo; ma?: Melena }
interface Meta { tir: Record<string, [number, number]>; n: number; nb: number; na: number; nr: number; sube: number[]; o: [number, number, number]; m: [number, number, number]; kn: number; j: Record<string, Ficha> }
let M: Meta | undefined, D: Uint8Array, V: Uint16Array, W: Uint16Array, F: Int32Array, media: Int32Array;
const entero = (n: string) => { const [o, k] = M!.tir[n], h = k / 2, r = new Int32Array(h); for (let i = 0; i < h; i++) { const z = D[o + i] | (D[o + h + i] << 8); r[i] = (z >>> 1) ^ -(z & 1); } return r; };
const suma = (a: Int32Array, fila = a.length) => { for (let i = 1; i < a.length; i++) if (i % fila) a[i] += a[i - 1]; return a; };
const corto = (n: string) => { const [o, k] = M!.tir[n]; return new Uint16Array(D.slice(o, o + k).buffer); };
export async function cargarRetratos() {
  const r = await fetch(url), b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
  M = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); D = new Uint8Array(b, 4 + n); V = corto('v'); W = corto('uv'); F = suma(entero('idx')); media = suma(entero('med'));
}
export const hayRetrato = (n?: number) => !!n && !!M?.j[n];

const HOJA = 1024, PIEL = 576, PELO = 320, OJO = [192, 128], ANCHO = 0.04, MENTON = 732, AROS = 6, GAJOS = 18, SUAVE = 12;
function suavizar(N: Float32Array) {
  const n = N.length / 3, A = N.slice(), T = new Float32Array(N.length), k = M!.kn; const unir = (v: Float32Array) => { for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1; v[i] /= l; v[i + 1] /= l; v[i + 2] /= l; } }; unir(A); unir(N);
  for (let q = 0; q < SUAVE; q++) { T.set(A); for (let t = 0; t < F.length; t += 3) for (let e = 0; e < 3; e++) { const i = V[F[t + e]] * 3, j = V[F[t + ((e + 1) % 3)]] * 3; for (let c = 0; c < 3; c++) { T[i + c] += A[j + c] * 0.5; T[j + c] += A[i + c] * 0.5; } } unir(T); A.set(T); }
  for (let i = 0; i < N.length; i++) N[i] = N[i] * (1 - k) + A[i] * k; unir(N);
}
export function armarRetrato(a: Aspecto, banda: (y: number, z: number) => number): Rostro {
  const k = a.cara ?? NORMAL, id = k.retrato!, f = M!.j[id], { nb, na, sube, o, m } = M!, nr = f.nr ?? M!.nr, d = suma(entero('x' + id)), P = new Float32Array(nb * 3), Q = new Float32Array(nb * 3), N = new Float32Array(nb * 3), B = puntos(), ne = (k.cuello ?? 1) - 1, p = [0, 0, 0], cenir = () => encuellar(p, ne, true);
  for (let i = 0; i < nb; i++) { for (let e = 0; e < 3; e++) p[e] = P[i * 3 + e] = (media[e * nb + i] + d[e * nb + i]) / 1e4 + m[e]; cenir(); Q.set(p, i * 3); }
  const lo = suma(entero('l' + id)), rs = suma(entero('s' + id), na), gr = suma(entero('g' + id), na), tb = M!.tir['t' + id][0], tapado = (i: number) => (D[tb + (i >> 3)] >> (i & 7)) & 1, ult = sube.length - 1, fe = M!.tir['e' + id] && suma(entero('e' + id), na), alto = (j: number, i: number) => { if (fe) return fe[j * na + i] / 50; const l = lo[i] / 100; if (j <= ult) return l + sube[j]; const b = l + sube[ult]; return b + ((90 - b) * (j - ult)) / (nr - 1 - ult); };
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], qu: number[] = [], idx: number[] = [], cab: number[] = [], w = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3();
  for (let t = 0; t < F.length; t += 3) { const [i, j, l] = [V[F[t]], V[F[t + 1]], V[F[t + 2]]]; w.fromArray(Q, i * 3); x.fromArray(Q, j * 3).sub(w); y.fromArray(Q, l * 3).sub(w); x.cross(y); for (const q of [i, j, l]) { N[q * 3] += x.x; N[q * 3 + 1] += x.y; N[q * 3 + 2] += x.z; } if (!(tapado(i) && tapado(j) && tapado(l))) idx.push(F[t], F[t + 1], F[t + 2]); }
  suavizar(N); for (let i = 0; i < V.length; i++) { const q = V[i] * 3; pos.push(Q[q], Q[q + 1], Q[q + 2]); nor.push(N[q], N[q + 1], N[q + 2]); uv.push(W[i * 2] / 65535, W[i * 2 + 1] / 65535); qu.push(B[q], B[q + 1], B[q + 2]); cab.push(0); }
  const h0 = pos.length / 3, G: number[] = [], ox = o[0] + m[0], oy = o[1] + m[1], oz = o[2] + m[2];
  for (let j = 0; j < nr; j++) for (let i = 0; i <= na; i++) {
    const c = i % na, az = (i / na) * Math.PI * 2 - Math.PI, eg = alto(j, c), el = (eg / 180) * Math.PI, dx = Math.sin(az) * Math.cos(el), dy = Math.sin(el), dz = Math.cos(az) * Math.cos(el), r = rs[j * na + c] / 2e4; let g = gr[j * na + c] / 2e4; const yy = oy + dy * (r + g), zz = oz + dz * (r + g);
    if (g > 0.002 && !f.b) { if (a.gorro) { const ala = alaGorro(zz, !!a.gorroAtras); g = 0.002 + (g - 0.002) * (1 - 0.95 * S(ala - 0.022, ala - 0.006, yy)); } else if (a.vincha) g = 0.002 + (g - 0.002) * (1 - 0.88 * banda(yy, zz)); }
    p[0] = ox + dx * r; p[1] = oy + dy * r; p[2] = oz + dz * r; cenir(); G.push(p[0] + dx * g, p[1] + dy * g, p[2] + dz * g); uv.push(i / na, 1 - (PIEL + PELO * (1 - (eg - f.el) / (90 - f.el))) / HOJA); qu.push(0, 12, 0); cab.push(1);
    if (j < nr - 1 && i < na) { const q = h0 + j * (na + 1) + i, s = q + na + 1; idx.push(q, q + 1, s, q + 1, s + 1, s); } }
  const at = (j: number, i: number, v: THREE.Vector3) => v.fromArray(G, (Math.min(nr - 1, Math.max(0, j)) * (na + 1) + ((i + na) % na)) * 3);
  for (let j = 0; j < nr; j++) for (let i = 0; i <= na; i++) { at(j, i + 1, x).sub(at(j, i - 1, w)); at(j + 1, i, y).sub(at(j - 1, i, w)); x.cross(y).normalize(); if (j === nr - 1) x.set(0, 1, 0); nor.push(x.x, x.y, x.z); }
  for (const v of G) pos.push(v);
  f.ojos.forEach(([cx, cy, cz, R], l) => { const e0 = pos.length / 3; for (let j = 0; j <= AROS; j++) for (let i = 0; i < GAJOS; i++) { const t = (j / AROS) * 1.2, an = (i / GAJOS) * Math.PI * 2, nx = Math.sin(t) * Math.cos(an), ny = Math.sin(t) * Math.sin(an), nz = Math.cos(t); pos.push(cx + m[0] + nx * R, cy + m[1] + ny * R, cz + m[2] + nz * R); nor.push(nx, ny, nz); qu.push(0, 14, 0); cab.push(1);
    const px = Math.min(OJO[0] - 1, Math.max(1, ((nx * R) / ANCHO + 0.5) * OJO[0])), py = Math.min(OJO[1] - 1, Math.max(1, (0.5 - (ny * R) / ((ANCHO * OJO[1]) / OJO[0])) * OJO[1])); uv.push((l * OJO[0] + px) / HOJA, 1 - (PIEL + PELO + py) / HOJA);
    if (j < AROS) { const q = e0 + j * GAJOS + i, q1 = e0 + j * GAJOS + ((i + 1) % GAJOS); idx.push(q, q + GAJOS, q1, q1, q + GAJOS, q1 + GAJOS); } } });
  if (f.me) { const { n: cuantos, l, w: an, h: raiz, i: inc, b, c: [cw, ch, cn], g: gm = 44, o: orilla = 0 } = f.me, z = new THREE.Vector3(), nn = new THREE.Vector3(), azar = (k: number) => { const s = Math.sin(k * 127.1 + id * 11.7) * 43758.5453; return s - Math.floor(s); };
    for (let k = 0; k < cuantos; k++) { const el = (Math.asin(1 - 1.62 * ((k + 0.5) / cuantos)) / Math.PI) * 180, az = (k * 0.618033989) % 1, c = Math.floor(az * na), l0 = lo[c] / 100; const sien = Math.abs(Math.abs(az - 0.5) * 360 - 65); if (el < l0 + b + 34 * S(42, 26, sien)) continue; let j = 0; while (j < nr - 2 && alto(j + 1, c) <= el) j++; if (gr[j * na + c] < gm || (f.b && el > f.b[0][c] - 2 && el < f.b[1][c] + 1)) continue; const q = h0 + j * (na + 1) + c, u = (el - alto(j, c)) / (alto(j + 1, c) - alto(j, c)), v = az * na - c;
      for (let e = 0; e < 3; e++) { const m4 = (X: number[]) => (X[q * 3 + e] * (1 - v) + X[(q + 1) * 3 + e] * v) * (1 - u) + (X[(q + na + 1) * 3 + e] * (1 - v) + X[(q + na + 2) * 3 + e] * v) * u; w.setComponent(e, m4(pos)); nn.setComponent(e, m4(nor)); }
      const yy = w.y, zz = w.z; if (!f.b && (a.gorro ? yy > alaGorro(zz, !!a.gorroAtras) - 0.016 : a.vincha && banda(yy, zz) > 0.05)) continue; nn.normalize(); const th = azar(k) * Math.PI, t = azar(k + 0.31), lg = l * (0.7 + 0.6 * azar(k + 0.77)); x.set(0, 1, 0).cross(nn).normalize(); y.copy(nn).cross(x); z.copy(x).multiplyScalar(Math.cos(th)).addScaledVector(y, Math.sin(th)); x.multiplyScalar(-Math.sin(th)).addScaledVector(y, Math.cos(th)).multiplyScalar(inc * (azar(k + 0.5) * 2 - 1)).add(nn).normalize();
      const e0 = pos.length / 3, i0 = Math.floor(t * cn), por = Math.floor(640 / cw), u0 = 384 + (i0 % por) * cw, v0 = PIEL + PELO + Math.floor(i0 / por) * ch; for (const [s, r] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { y.copy(w).addScaledVector(z, (s * an) / 2).addScaledVector(x, r ? lg : -raiz); pos.push(y.x, y.y, y.z); nor.push(nn.x, nn.y, nn.z); uv.push((u0 + (s < 0 ? 1 : cw - 1)) / HOJA, 1 - (v0 + (r ? 1 : ch - 1)) / HOJA); qu.push(orilla, 12, 0); cab.push(1); } idx.push(e0, e0 + 1, e0 + 2, e0 + 1, e0 + 3, e0 + 2, e0 + 1, e0, e0 + 2, e0 + 3, e0 + 1, e0 + 2); } }
  if (f.ma) { const { x: [x0, x1], y: [y0, y1], z: [z0, z1] } = f.ma; for (const l of [0, 1]) { const s = l * 2 - 1, e0 = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(m[0] + s * (x0 + (x1 - x0) * u), m[1] + y0 + (y1 - y0) * v, m[2] + z0 + (z1 - z0) * u); nor.push(s * 0.5, 0.2, 0.84); uv.push((384.5 + l * 156 + v * 155) / HOJA, 1 - (PIEL + PELO + 64.5 + u * 63) / HOJA); qu.push(0, 12, 0); cab.push(1); } idx.push(e0, e0 + 1, e0 + 2, e0 + 1, e0 + 3, e0 + 2, e0 + 1, e0, e0 + 2, e0 + 3, e0 + 1, e0 + 2); } }
  if (f.nu && f.b && a.vincha) { const { a: ag, e: eg, r: rn, t: colas } = f.nu, u = (ag / 360 + 0.5) * na, c = Math.floor(u) % na; let j = 0; while (j < nr - 2 && alto(j + 1, c) <= eg) j++; const q = h0 + j * (na + 1) + c, k = (eg - alto(j, c)) / (alto(j + 1, c) - alto(j, c)), ce = [0, 1, 2].map((e) => pos[q * 3 + e] * (1 - k) + pos[(q + na + 1) * 3 + e] * k), b0 = f.b[0][na / 2], b1 = f.b[1][na / 2];
    const pon = (px: number, py: number, pz: number, nx: number, ny: number, nz: number, s: number, t: number) => { pos.push(ce[0] + px, ce[1] + py, ce[2] + pz); nor.push(nx, ny, nz); uv.push(0.5 + (s - 0.5) * 0.05, 1 - (PIEL + PELO * (1 - (b0 + (b1 - b0) * (0.25 + 0.5 * t) - f.el) / (90 - f.el))) / HOJA); qu.push(0, 12, 0); cab.push(1); };
    let e0 = pos.length / 3; for (let i = 0; i <= 6; i++) for (let l = 0; l <= 8; l++) { const t = (i / 6) * Math.PI, g = (l / 8) * Math.PI * 2, nx = Math.sin(t) * Math.cos(g), ny = Math.cos(t), nz = -Math.sin(t) * Math.sin(g); pon(nx * rn * 1.05, ny * rn, nz * rn * 0.8 - rn * 0.35, nx, ny, nz, l / 8, i / 6); if (i < 6 && l < 8) { const x0 = e0 + i * 9 + l; idx.push(x0, x0 + 1, x0 + 9, x0 + 1, x0 + 10, x0 + 9); } }
    for (const [lado, largo, ancho, abre] of colas) for (const cara of [1, -1]) { e0 = pos.length / 3; const N = 10, M = 4, pl = [0, -0.0050, 0.0012, -0.0042, 0.0006]; for (let i = 0; i <= N; i++) { const t = i / N, cae = largo * t, sal = 0.010 + 0.016 * Math.sin(Math.min(1, t * 1.5) * 1.57) - 0.006 * t, an = ancho * (t < 0.58 ? 0.26 + 0.74 * S(0, 0.58, t) : Math.max(0.02, 1 - ((t - 0.58) / 0.42) ** 1.45)), mx = lado * (0.003 + abre * S(0, 0.9, t)), fo = Math.sin(Math.PI * Math.min(1, 0.12 + t * 1.05)); for (let l = 0; l <= M; l++) { const s = (l / M) * 2 - 1, l0 = Math.max(0, l - 1), l1 = Math.min(M, l + 1), px = Math.max(-0.75, Math.min(0.75, ((pl[l1] - pl[l0]) * fo * M) / ((l1 - l0) * Math.max(an, 0.008)))); pon(mx + (s * an) / 2, -cae - 0.002, -sal + pl[l] * fo + cara * -0.0002, cara * (px + s * 0.25 + lado * 0.12), cara > 0 ? 0.15 : 0.3, -cara * 0.85, l / M, t); if (i < N && l < M) { const x0 = e0 + i * (M + 1) + l; if (cara > 0) idx.push(x0, x0 + 1, x0 + M + 1, x0 + 1, x0 + M + 2, x0 + M + 1); else idx.push(x0, x0 + M + 1, x0 + 1, x0 + 1, x0 + M + 1, x0 + M + 2); } } } } }
  const n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), [ip, iu, ic] = (['pecho', 'cuello', 'cabeza'] as const).map((h) => HUESOS.indexOf(h));
  for (let i = 0; i < n; i++) { const yy = pos[i * 3 + 1], wc = cab[i] ? S(1.5, 1.58, yy) : S(1.568, 1.622, yy + 0.5 * Math.max(0, pos[i * 3 + 2] - 0.045)), wp = cab[i] ? 0 : S(1.56, 1.52, yy) * (1 - wc); si.set([ic, iu, ip, 0], i * 4); sw.set([wc, 1 - wc - wp, wp, 0], i * 4); }
  const g = new THREE.BufferGeometry(), A = THREE.Float32BufferAttribute; g.setAttribute('position', new A(pos, 3)); g.setAttribute('normal', new A(nor, 3)); g.setAttribute('uv', new A(uv, 2)); g.setAttribute('quieta', new A(qu, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(idx);
  let craneo = -9, cima = -9; for (let i = 0; i < nb; i++) craneo = Math.max(craneo, P[i * 3 + 1]); for (let i = 1; i < G.length; i += 3) cima = Math.max(cima, G[i]);
  return { alto: Math.min(cima, craneo + 0.014) - P[MENTON * 3 + 1], piel: g, corte: corteDe(a), radio: mapa([g], (v) => v > 1.62), propio: !!f.b };
}

const HOJAS = import.meta.glob('./retratos/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>, hojas = new Map<string, { t: THREE.Texture; hay: { value: number } }>(), CABEN = 6;
function tenir(img: HTMLImageElement, f: Ficha, c: string) {
  const v = document.createElement('canvas'), x = v.getContext('2d', { willReadFrequently: true })!; v.width = v.height = HOJA; x.drawImage(img, 0, 0); const d = x.getImageData(0, PIEL, HOJA, PELO), p = d.data, k = new THREE.Color(f.vc), z = new THREE.Color(c), l = k.r * 0.3 + k.g * 0.59 + k.b * 0.11, na = M!.na;
  const tres = (q: THREE.Color) => { const h = q.getHex(); return [h >> 16, (h >> 8) & 255, h & 255]; }, [vr, vg, vb] = tres(k), t = tres(z), lv = vr * 0.3 + vg * 0.59 + vb * 0.11, tol = 0.13 + (0.16 * (Math.max(vr, vg, vb) - Math.min(vr, vg, vb))) / Math.max(vr, vg, vb, 1); if (!l) return v;
  for (let i = 0; i < HOJA; i++) { const u = (i / HOJA) * na, c0 = Math.floor(u), en = (b: number[]) => b[c0] + (b[(c0 + 1) % na] - b[c0]) * (u - c0), y0 = Math.floor((1 - (en(f.b![1]) + 5 - f.el) / (90 - f.el)) * PELO), y1 = Math.ceil((1 - (en(f.b![0]) - 3 - f.el) / (90 - f.el)) * PELO); for (let j = Math.max(0, y0); j < Math.min(PELO, y1); j++) { const o = (j * HOJA + i) * 4, y = p[o] * 0.3 + p[o + 1] * 0.59 + p[o + 2] * 0.11, r = y / lv, dc = Math.hypot(p[o] / (y + 20) - vr / (lv + 20), p[o + 1] / (y + 20) - vg / (lv + 20), p[o + 2] / (y + 20) - vb / (lv + 20)), w = S(0.3, 0.5, r) * S(tol + 0.12, tol, dc); for (let e = 0; e < 3; e++) p[o + e] = p[o + e] * (1 - w) + Math.min(255, t[e] * r) * w; } }
  x.putImageData(d, 0, PIEL); return v;
}
function hoja(n: number, c = '') {
  const id = n + c; let h = hojas.get(id); if (h) { hojas.delete(id); hojas.set(id, h); return h; }
  const hay = { value: 0 }, t: THREE.Texture = new THREE.TextureLoader().load(HOJAS[`./retratos/jugador${n}.webp`], () => { if (c) { t.image = tenir(t.image as HTMLImageElement, M!.j[n], c); t.needsUpdate = true; } hay.value = 1; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; h = { t, hay }; hojas.set(id, h);
  if (hojas.size > CABEN) { const [v, x] = hojas.entries().next().value!; x.t.dispose(); hojas.delete(v); } return h;
}
const CARA_V = '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\nvFr = normalMatrix*vec3(skinMatrix*vec4(0., .12, 1., 0.));\n#else\nvFr = normalMatrix*vec3(0., .12, 1.);\n#endif';
const LUZ = `
#if NUM_DIR_LIGHTS > 0
{ vec3 lf = normalize(vFr), ld = directionalLights[0].direction, lh = hemisphereLights[0].direction; const vec3 LU = vec3(.3, .59, .11);
  vec3 am = mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, .5*dot(normal, lh)+.5); float sl = dot(directionalLights[0].color, LU), ma = dot(am, LU), e = sl*saturate(dot(normal, ld))+ma, e0 = sl*max(.12, dot(lf, ld))+dot(mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, .5*dot(lf, lh)+.5), LU), q = e0/max(e, .05), nf = dot(normal, lf);
  float oreja = (1.-step(11., vB.y))*smoothstep(.72, .8, abs(vB.x))*smoothstep(7.5, 7.7, vB.y)*smoothstep(8.6, 8.45, vB.y)*smoothstep(-.3, -.1, vB.z)*smoothstep(.7, .55, vB.z), ks = mix(1., min(pow(q, .7), 2.), smoothstep(-.9, -.4, nf))*(1.+.28*oreja); reflectedLight.directDiffuse *= ks; reflectedLight.indirectDiffuse *= ks*mix(vec3(1.), ma/max(am, vec3(.02)), .6*(1.-esPelo));
  if (esOjo > .5) { vec3 k = diffuseColor.rgb*RECIPROCAL_PI*1.3; reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, k*directionalLights[0].color*max(.12, dot(lf, ld)), .7); reflectedLight.indirectDiffuse = k*mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, .5*dot(lf, lh)+.5); } }
#endif
`;
export function materialRetrato(a: Aspecto, n: number, cap: { a: THREE.Vector4[]; b: THREE.Vector3[] }) {
  const f = M!.j[n], c = a.gorro ?? a.vincha, { t, hay } = hoja(n, f.b && c && c !== f.vd ? c : ''), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, alphaTest: 0.35, alphaToCoverage: true }), u = { uHay: hay, uPiel: { value: new THREE.Color(f.piel) }, uPelo: { value: new THREE.Color(a.pelo) }, uOjo: { value: new THREE.Color(a.cara?.ojos || '#4a2e18') } }; m.userData.falta = () => !hay.value;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); ponerCapsulas(s, cap);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 quieta; varying vec3 vB, vFr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = quieta;').replace('#include <skinnormal_vertex>', CARA_V);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB, vFr; uniform vec3 uPiel, uPelo, uOjo; uniform float uHay;').replace('#include <color_fragment>', `
float esOjo = step(13., vB.y), esPelo = step(11., vB.y)-esOjo; float al = mix(1., diffuseColor.a*(1.-step(.5, vB.x)*smoothstep(.3, .5, abs(dot(normalize(vNormal), normalize(vViewPosition))))), esPelo);
if (uHay < .5) { vec2 q = (vec2(fract(vMapUv.x*5.3333), vMapUv.y*8.)-.5)*vec2(1.5, 1.); diffuseColor.rgb = esOjo > .5 ? mix(uOjo, vec3(.5, .47, .45), smoothstep(.2, .23, length(q))) : mix(uPiel, uPelo, esPelo); al = 1.; }
diffuseColor.rgb = mix(diffuseColor.rgb, uPiel, smoothstep(6.95, 6.65, vB.y)*(1.-step(11., vB.y))); diffuseColor.a = al;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vB.x > .5 && esPelo > .5) normal = normalize(normal+2.6*normalize(vViewPosition));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.62, .85, esPelo), .1, esOjo);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColorBlended *= mix(mix(.6, .16, esPelo), 1., esOjo); material.specularF90 = mix(.35, 1., esOjo);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + LUZ + TIBIO.replace('*bo;', '*bo*(1.-esPelo);')).replace('#include <opaque_fragment>', BORDE.replace('FUERZA', '.05*(1.-esPelo)') + '#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'retrato' + CAPSULAS; return m;
}
