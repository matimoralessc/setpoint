import * as THREE from 'three';
import type { Aspecto } from './cuerpo';
import { CODO, estira, HUESOS, REPOSO, type Hueso } from './huesos';
import { BORDE, natural, TIBIO } from './rostro';
import { ponerCapsulas } from './tela';
import url from './fisicos.bin?url';

interface Forma { n: number; m: number; v: number; t: number }
type Telas = Record<'polera' | 'short' | 'calceta' | 'zapato', string[]> & { solapa?: string[] };
interface Suyo { f: string; c: Telas; o?: Telas; n?: number; p?: string }
interface Caja { tir: Record<string, [number, number]>; f: Record<string, Forma>; j: Record<string, Suyo> }
export interface Manos { pos: ArrayLike<number>; nor: ArrayLike<number>; abre: ArrayLike<number>; abren: ArrayLike<number>; si: ArrayLike<number>; sw: ArrayLike<number> }
type Cap = { a: THREE.Vector4[]; b: THREE.Vector3[] };
let M: Caja | undefined, D: Uint8Array;
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tira = (n: string, fila = 0) => { const [o, k] = M!.tir[n], h = k / 2, r = new Int32Array(h); for (let i = 0; i < h; i++) { const z = D[o + i] | (D[o + h + i] << 8); r[i] = ((z >>> 1) ^ -(z & 1)) + (i % (fila || h) ? r[i - 1] : 0); } return r; };
/** Puntos del cuerpo de un jugador: los del molde mas su diferencia. */
function puntos(id: string) { const f = M!.j[id].f, n = M!.f[f].n, q = tira(f + 'p', n), d = M!.tir['p' + id] && tira('p' + id, n); if (d) for (let i = 0; i < q.length; i++) q[i] += d[i]; return q; }
export async function cargarFisicos() {
  const r = await fetch(url), b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
  M = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); D = new Uint8Array(b, 4 + n);
}
/** Cuerpo medido en la foto del jugador o, si no tiene foto, el comun. */
export const fisicoDe = (a: Aspecto) => { const n = `jugador${a.cara?.retrato ?? 0}`; return M?.j[n] ? n : M ? 'base' : ''; };

/** Base del cuello en piel: anillos del cuello de la cabeza hasta dentro de la polera, y la altura donde termina el cuello de la cabeza. */
export function nucaDe(n: number) {
  const id = `jugador${n}`, f = M?.j[id]?.n; if (!f) return; const c = M!.tir['n' + id][1] / (6 * f), q = tira('n' + id, c), p = new Float32Array(q.length); for (let i = 0; i < f; i++) for (let e = 0; e < 3; e++) for (let j = 0; j < c; j++) p[(i * c + j) * 3 + e] = q[(i * 3 + e) * c + j] / 1e4;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), en = (i: number, j: number, v: THREE.Vector3) => v.fromArray(p, (i * c + ((j + c) % c)) * 3), nor = new Float32Array(f * c * 3);
  for (let i = 0; i < f; i++) for (let j = 0; j < c; j++) { en(i, j + 1, a).sub(en(i, j - 1, b)); const d = en(Math.max(1, i - 1), j, b).clone().sub(en(Math.min(f - 1, Math.max(2, i + 1)), j, b)); d.cross(a).normalize().toArray(nor, (i * c + j) * 3); }
  let zc = 0; for (let j = 0; j < c; j++) zc += p[(c + j) * 3 + 2] / c; const A = Array.from({ length: c }, (_, j) => [Math.atan2(p[(c + j) * 3], p[(c + j) * 3 + 2] - zc), j]).sort((q, r) => q[0] - r[0]), PI2 = Math.PI * 2;
  const tela = (j: number) => p[((f - 3) * c + j) * 3 + 1];
  /** Punto (y normal) del anillo donde termina el cuello de la cabeza, en la direccion de x, z. Devuelve la altura del cuello de la polera ahi. */
  const borde = (x: number, z: number, o: THREE.Vector3, n: THREE.Vector3) => { const g = Math.atan2(x, z - zc); let k = A.findIndex((t) => t[0] > g); if (k < 0) k = 0; const [a1, j1] = A[k], [a0, j0] = A[(k + c - 1) % c], u = Math.min(1, ((g - a0 + PI2) % PI2) / ((a1 - a0 + PI2) % PI2 || 1)); o.copy(en(1, j0, a)).lerp(en(1, j1, b), u); n.fromArray(nor, (c + j0) * 3).lerp(b.fromArray(nor, (c + j1) * 3), u).normalize(); return tela(j0) + (tela(j1) - tela(j0)) * u; };
  return { p, nor, f, c, borde, tela };
}

const HX = REPOSO.homI[1], HZ = REPOSO.homI[3], ih = (h: Hueso) => HUESOS.indexOf(h), LADOS = ['I', 'D'] as const, TOALLA = [[-1, 0], [-0.92, 0.8], [-0.5, 1], [0.5, 1], [0.92, 0.8], [1, 0]], VUELTA = 28;
/** Cuanto sigue al brazo cada punto del hombro: se reparte de a poco por la piel, para que al subir el brazo no salgan puntas ni se corten los musculos. */
const REPARTE = 24;
function repartir(w: Float32Array, zo: Int32Array, idx: number[], de: number[], n: number, q: ArrayLike<number>) {
  let manga = 0; for (let i = 0; i < n; i++) if ((zo[i] & 15) === 1 && w[i] > 200) manga++;
  if (manga > 20) return; // con manga el hombro va tapado y la tela ya sigue al brazo; repartir la separa de la piel en el borde
  const va = (i: number) => i < n && ((zo[i] & 15) === 1 || (zo[i] & 15) === 6), ar: number[] = [], s = new Float32Array(n), k = new Float32Array(n);
  for (let t = 0; t < idx.length; t += 3) { const q = [de[idx[t]], de[idx[t + 1]], de[idx[t + 2]]]; for (let e = 0; e < 3; e++) if (va(q[e]) && va(q[(e + 1) % 3])) ar.push(q[e], q[(e + 1) % 3]); }
  const borde = new Map<number, number>(), une: number[] = []; for (let e = 0; e < ar.length; e += 2) { const c = Math.min(ar[e], ar[e + 1]) * n + Math.max(ar[e], ar[e + 1]); borde.set(c, (borde.get(c) ?? 0) + 1); }
  const orilla = new Set<number>(); for (const [c, k] of borde) if (k === 1) for (const i of [Math.floor(c / n), c % n]) if ((zo[i] & 15) === 6 && q[n + i] > 12400 && (w[i] < 250 || q[n + i] > 13900)) orilla.add(i); // donde la piel se mete en la polera: sigue a la tela mas cercana
  for (const i of orilla) { let m = 9e9, j = -1; for (let t = 0; t < n; t++) if ((zo[t] & 15) === 1 && q[t] * q[i] > 0) { const d = (q[t] - q[i]) ** 2 + (q[n + t] - q[n + i]) ** 2 + (q[2 * n + t] - q[2 * n + i]) ** 2; if (d < m) { m = d; j = t; } } if (m < 400 ** 2) { une.push(i, j); ar.push(i, j); } }
  const fijo = Float32Array.from(w, (x, i) => (x < 110 ? 0 : 255 * THREE.MathUtils.smoothstep(14000 - q[n + i], 0, 900))); // del deltoides para abajo manda el hueso: si no, el brazo se ve quebrado a la mitad
  for (let v = 0; v < REPARTE; v++) { s.fill(0); k.fill(0); for (let e = 0; e < ar.length; e += 2) { const a = ar[e], b = ar[e + 1]; s[a] += w[b]; s[b] += w[a]; k[a]++; k[b]++; } for (let i = 0; i < n; i++) if (k[i]) w[i] += (Math.max(s[i] / k[i], fijo[i]) - w[i]) * 0.5; for (let e = 0; e < une.length; e += 2) w[une[e]] = w[une[e + 1]]; }
  for (let i = 0; i < n; i++) if (k[i]) w[i] = w[i] < 3 ? 0 : w[i] > 252 ? 255 : w[i];
}
/** Malla del cuerpo en reposo: puntos propios de cada jugador, manos del modelo y pesos por formula. */
export function armarFisico(id: string, d: Manos, flexion: (a: number, y: number, f: number) => number, toallas: number[] = [], gordo = 0) {
  const f = M!.j[id].f, { n, m, v: v0 } = M!.f[f], N0 = n + m, nt = TOALLA.length * VUELTA, N = N0 + nt * toallas.length, v = v0 + nt * toallas.length, q = puntos(id), zo = tira(f + 'z'), wi = Float32Array.from(tira(f + 'w')), ma = tira(f + 'm'), de = Array.from(tira(f + 'v')), uv = tira(f + 'u', v0), ca = tira(f + 'c'), idx = Array.from(tira(f + 'i'));
  repartir(wi, zo, idx, de, n, q);
  const P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  if (gordo) for (let i = 0; i < n; i++) { // mas o menos cuerpo: el tronco y las piernas crecen desde el eje, cada brazo desde el suyo
    const x = q[i], y = q[n + i] / 1e4, z = q[2 * n + i], w = wi[i] / 255, s = Math.sign(x), g = gordo * S(1.53, 1.47, y) * (0.3 + 0.7 * S(0.4, 0.8, y)) * S(0.1, 0.16, y), h = gordo * 0.5 * S(0.98, 1.12, y), m = (a: number, b: number) => Math.round(a + (b - a) * w); q[i] = m(x * (1 + g / 0.15), x + (x - s * HX * 1e4) * (h / 0.045) + s * h * 1e4); q[2 * n + i] = m(z + z * (g / 0.12), z + (z - HZ * 1e4) * (h / 0.05)); }
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = q[e * n + i] / 1e4;
  for (let i = 0; i < m; i++) { const k = ma[i] * 3, o = (n + i) * 3; P[o + 1] = estira(d.pos[k + 1]); const cx = Math.sign(d.pos[k]) * HX, ap = 1 - 0.1 * S(0.914, 0.93, P[o + 1]); P[o] = cx + (d.pos[k] - cx) * ap; P[o + 2] = HZ + (d.pos[k + 2] - HZ) * ap; for (let e = 0; e < 3; e++) Nn[o + e] = d.nor[k + e]; }
  const g0 = grosor(q, zo, 0.955, 0.985), g1 = grosor(q, zo, 1.03, 1.05);
  toallas.forEach((s, e) => TOALLA.forEach(([h, r], i) => { for (let j = 0; j < VUELTA; j++) { const k = e * nt + i * VUELTA + j, l = e * nt + i * VUELTA + ((j + 1) % VUELTA), o = (N0 + k) * 3, an = (j / VUELTA) * Math.PI * 2, y = 0.998 + h * 0.048, u = 1 - 0.55 * Math.min(1, (1.046 - y) / 0.09), x = (n: 'x' | 'z' | 'c') => g0[n] + (g1[n] - g0[n]) * u; P[o] = s * (HX + Math.cos(an) * (x('x') + 0.0012 + r * 0.0065)); P[o + 1] = y; P[o + 2] = HZ + x('c') + Math.sin(an) * (x('z') + 0.0012 + r * 0.0065); de.push(N0 + k); if (i) { const q = [v0 + k, v0 + l, v0 + l - VUELTA, v0 + k - VUELTA]; idx.push(...(s > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]])); } } }));
  for (let t = 0; t < idx.length; t += 3) { const [i, j, l] = [de[idx[t]], de[idx[t + 1]], de[idx[t + 2]]]; if (i >= n && i < N0) continue; a.fromArray(P, i * 3); b.fromArray(P, j * 3).sub(a); c.fromArray(P, l * 3).sub(a); b.cross(c); for (const k of [i, j, l]) { Nn[k * 3] += b.x; Nn[k * 3 + 1] += b.y; Nn[k * 3 + 2] += b.z; } }
  for (let i = 0; i < n + m; i++) { const y = P[i * 3 + 1], t = i >= n ? S(0.885, 0.915, y) : zo[i] === 6 ? S(0.985, 0.955, y) : 0; if (t) Nn[i * 3 + 1] *= 1 - t; if (i < n && (zo[i] & 15) === 1 && y > 1.22 && Nn[i * 3 + 1] < 0) Nn[i * 3 + 1] *= 0.3; }
  const at = { position: new Float32Array(v * 3), normal: new Float32Array(v * 3), abre: new Float32Array(v * 3), abren: new Float32Array(v * 3), uv: new Float32Array(v * 2), zona: new Float32Array(v * 2), giro: new Float32Array(v * 2), skinWeight: new Float32Array(v * 4) }, si = new Uint16Array(v * 4), W = new Float32Array(17);
  for (let i = 0; i < v; i++) {
    const g = de[i], o = i * 3, x = P[g * 3], y = P[g * 3 + 1], z = P[g * 3 + 2], to0 = g >= N0, mano = g >= n && !to0, zz = to0 ? 5 : mano ? 0 : zo[g] & 15, al = g >= n || !(zo[g] & 16) ? 1 : -1, w = g >= n ? 1 : wi[g] / 255, l = Math.hypot(Nn[g * 3], Nn[g * 3 + 1], Nn[g * 3 + 2]) || 1, s = x < 0 ? 'D' : 'I';
    for (let e = 0; e < 3; e++) { at.position[o + e] = P[g * 3 + e]; at.normal[o + e] = Nn[g * 3 + e] / l; }
    at.uv[i * 2] = to0 ? Math.abs((((g - N0) % VUELTA) / VUELTA) * 2 - 1) * 0.1 : (uv[i] * 2) / 65535; at.uv[i * 2 + 1] = to0 ? y : (uv[v0 + i] * 2) / 65535; at.zona[i * 2] = to0 && x < 0 ? 5.25 : !to0 && !mano && zo[g] & 32 ? 1.25 : zz; at.zona[i * 2 + 1] = to0 ? 0 : ca[i]; at.giro[i * 2] = w; at.giro[i * 2 + 1] = al;
    if (mano) { const k = ma[g - n]; for (let e = 0; e < 3; e++) { at.abre[o + e] = d.abre[k * 3 + e]; at.abren[o + e] = d.abren[k * 3 + e]; } for (let e = 0; e < 4; e++) { si[i * 4 + e] = d.si[k * 4 + e]; at.skinWeight[i * 4 + e] = d.sw[k * 4 + e]; } continue; }
    const uy = y >= CODO ? y : CODO - (CODO - y) / 1.126; W.fill(0);
    if (zz === 6 || (zz === 1 && w > 0.5)) { const an = Math.atan2(z - HZ, Math.abs(x) - HX), h = (flexion(an, uy, 1) - flexion(an, uy, 0)) * S(1.43, 1.36, y) * S(0.5, 1, w); at.abre[o] = Math.sign(x) * Math.cos(an) * h; at.abre[o + 2] = Math.sin(an) * h; }
    if (zz === 1 || zz === 5 || zz === 6) {
      const cd = S(1.13, 0.985, y), pe = S(1.15, 1.33, y) * (1 - cd), cu = w > 0 ? 0 : 0.3 * S(0.105, 0.075, Math.abs(x)) * S(1.545, 1.585, y), wc = S(1.239, 1.161, uy), wm = S(1.02, 0.945, uy);
      W[0] = cd * (1 - w); W[1] = (1 - cd - pe) * (1 - w); W[2] = pe * (1 - w) - cu; W[3] = cu; W[ih(`hom${s}`)] = w * (1 - wc); W[ih(`cod${s}`)] = w * wc * (1 - wm); W[ih(`man${s}`)] = w * wc * wm;
    } else {
      const wr = S(0.62, 0.44, y), wp = zz === 4 ? S(0.2, 0.105, y) : S(0.18, 0.09, y), h = zz === 2 ? S(0.995, 0.775, y) ** 1.15 : 1, li = zz === 2 ? S(-0.03, 0.03, x) : x > 0 ? 1 : 0, cd = S(1.13, 0.985, y); W[0] = (1 - h) * cd; W[1] = (1 - h) * (1 - cd);
      LADOS.forEach((k, e) => { const u = h * (e ? 1 - li : li); W[ih(`mus${k}`)] = u * (1 - wr); W[ih(`rod${k}`)] = u * wr * (1 - wp); W[ih(`pie${k}`)] = u * wr * wp; });
    }
    let to = 0; for (let e = 0; e < 4; e++) { let k = 0; for (let j = 1; j < 17; j++) if (W[j] > W[k]) k = j; si[i * 4 + e] = k; at.skinWeight[i * 4 + e] = W[k]; to += W[k]; W[k] = 0; } for (let e = 0; e < 4; e++) at.skinWeight[i * 4 + e] /= to;
  }
  const g = new THREE.BufferGeometry(); for (const [k, x] of Object.entries(at)) g.setAttribute(k, new THREE.BufferAttribute(x, x.length / v)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setIndex(idx); return g;
}
/** Medio ancho y medio fondo del brazo a cierta altura, para que la muñequera quede justa. */
function grosor(q: Int32Array, zo: Int32Array, y0: number, y1: number) {
  const n = zo.length; let x = 0, a = 9, b = -9; for (let i = 0; i < n; i++) if (zo[i] === 6 && q[i] > 0 && q[n + i] / 1e4 > y0 && q[n + i] / 1e4 < y1) { x = Math.max(x, Math.abs(q[i] / 1e4 - HX)); a = Math.min(a, q[2 * n + i] / 1e4 - HZ); b = Math.max(b, q[2 * n + i] / 1e4 - HZ); } return { x, z: (b - a) / 2, c: (a + b) / 2 };
}

const HOJAS = import.meta.glob('./fisicos/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>, hojas = new Map<string, { t: THREE.Texture; hay: { value: number } }>(), CABEN = 6;
function hoja(id: string) {
  let h = hojas.get(id); if (h) { hojas.delete(id); hojas.set(id, h); return h; }
  const hay = { value: 0 }, t: THREE.Texture = new THREE.TextureLoader().load(HOJAS[`./fisicos/${id}.webp`], () => { hay.value = 1; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; h = { t, hay }; hojas.set(id, h);
  if (hojas.size > CABEN) { const [v, x] = hojas.entries().next().value!; x.t.dispose(); hojas.delete(v); } return h;
}

const f4 = (x: number) => x.toFixed(4), eje = (h: Hueso) => { const [, x, y, z] = REPOSO[h]; return `vec3(lado*${f4(x)}, ${f4(y)}, ${f4(z)})`; };
const ARTICULA = `
#ifdef COMUN
varying vec3 vR; varying float vCa;
#endif
attribute vec2 zona, giro; attribute vec3 abre, abren; uniform vec2 uAbre, uAprieta, uSuelta, uAlza; varying float vAx; uniform vec4 uMueve, uG[20]; uniform vec3 uCo[4]; varying float vZo;
vec3 gira(vec4 q, vec3 v){ return v+2.*cross(q.xyz, cross(q.xyz, v)+q.w*v); }
void dobla(vec4 q, float w, vec3 c, inout vec3 p, inout vec3 n){ float s = length(q.xyz); if (w < .002 || s < 1e-4) return; float a = atan(s, q.w)*w; q = vec4(q.xyz/s*sin(a), cos(a)); p = c+gira(q, p-c); n = gira(q, n); }
void brazoDobla(inout vec3 p, inout vec3 n, float y, float lado, float w, float suelta){
  int k = lado > 0. ? 0 : 6; vec3 h = ${eje('homI')}, c = ${eje('codI')}, m = ${eje('manI')}; float u = smoothstep(.3, 1., w), ka = smoothstep(1.2, .955, y)*u;
  dobla(uG[k+5], ka, m, p, n); dobla(uG[k+4], smoothstep(.997, .917, y)*u, m, p, n); dobla(uG[k+3], ka, c, p, n); dobla(uG[k+2], smoothstep(1.2436, 1.1506, y)*u, c, p, n);
  dobla(uG[k+1], smoothstep(1.47, 1.24, y)*suelta*u, h, p, n); vec4 q0 = vec4(uQ0.x, lado*uQ0.y, lado*uQ0.z, uQ0.w); vec3 pa = p, pf = p, nf = n; dobla(q0, w, h, p, n); dobla(uG[k], w, h, p, n);
  float ax = smoothstep(h.y+.03, h.y-.04, y); vAx = ax*smoothstep(.2, .5, lado > 0. ? uAlza.x : uAlza.y);
  if (w > .002 && w < .998) { dobla(q0, 1., h, pf, nf); dobla(uG[k], 1., h, pf, nf); p = mix(p, mix(pa, pf, w), mix(.6, .2, smoothstep(.6, .9, lado > 0. ? uAlza.x : uAlza.y))*ax*smoothstep(h.x*lado+.015, h.x*lado-.05, abs(position.x))); } // axila: entre el arco, que la infla, y la cuerda, que la adelgaza; con el brazo arriba casi todo por el arco; por fuera manda el arco, para que el hombro siga redondo
  { float al = smoothstep(.45, .8, lado > 0. ? uAlza.x : uAlza.y)*smoothstep(1.2, 1.29, y)*smoothstep(h.y+.02, h.y-.05, y)*smoothstep(.03, .3, w); if (al > .001) { vec3 b = gira(uG[k], gira(q0, vec3(0., -1., 0.))), r = p-h; r -= b*dot(r, b); n = normalize(mix(normalize(n), r/max(length(r), .001), .8*al)); } } // brazo arriba: la axila se abre y recibe la luz como un brazo redondo, no como el pliegue cerrado
  p += uCo[lado > 0. ? 0 : 1]*w; }
void piernaDobla(inout vec3 p, inout vec3 n, float y, float lado, float w){
  int k = lado > 0. ? 12 : 15; bool zapato = zona.x > 3.5 && zona.x < 4.5; if (zapato) dobla(uG[lado > 0. ? 18 : 19], smoothstep(.074, .11, position.z), vec3(0., .018, .092), p, n); dobla(uG[k+2], zapato ? smoothstep(.2, .105, y) : smoothstep(.18, .09, y), ${eje('pieI')}, p, n); dobla(uG[k+1], smoothstep(.62, .44, y), ${eje('rodI')}, p, n); dobla(uG[k], w, ${eje('musI')}, p, n); p += uCo[lado > 0. ? 2 : 3]*w; }
`;
const NORMAL_V = `
#ifdef COMUN
vR = position; vCa = zona.y;
#endif
vZo = zona.x; vAx = 0.; float zo = zona.x, lado = position.x < 0. ? -1. : 1., yb = position.y; bool enPierna = zo > 1.5 && zo < 4.5 || zo > 6.5; vec3 pB = position, nB = objectNormal;
{ vec2 qa = zo > 5.5 || zo > .5 && zo < 1.5 ? uAprieta : uAbre; float cu = lado > 0. ? qa.x : qa.y; pB += abre*cu; nB += abren*cu;
  float su = zo > .5 && zo < 1.5 ? mix(smoothstep(1.36, .98, yb), uSuelta.x*smoothstep(1.42, 1.27, yb), giro.x) : zo > 1.5 && zo < 2.5 ? uSuelta.y*smoothstep(.88, .62, yb) : 0.;
  if (su > 0.) { vec3 mv = uMueve.xyz+uMueve.w*(1.-giro.x)*vec3(position.z+.01, 0., -position.x), nm = normal*giro.y; mv -= min(dot(mv, nm), 0.)*nm; pB += mv*su; } }
if (!enPierna && giro.x > 0.) brazoDobla(pB, nB, yb, lado, giro.x, zo < 1.5 && zo > .5 ? mix(.4, .85, smoothstep(1.41, 1.31, yb)) : 1.);
else if (enPierna || yb < .995) { float wh = zo > 2.5 ? 1. : pow(smoothstep(.995, .775, yb), 1.15), li = zo > 2.5 ? step(0., position.x) : smoothstep(-.03, .03, position.x); vec3 p0 = pB, n0 = nB, p1 = pB, n1 = nB; if (li > .001) piernaDobla(p0, n0, yb, 1., wh); if (li < .999) piernaDobla(p1, n1, yb, -1., wh); pB = mix(p1, p0, li); nB = mix(n1, n0, li); }
#ifdef USE_SKINNING
  vec4 pesoB = skinWeight*(1.-step(4.5, skinIndex)); float suB = dot(pesoB, vec4(1.)); mat4 matB; if (suB < .002) matB = getBoneMatrix(enPierna ? 0. : 2.); else { pesoB /= suB; matB = pesoB.x*boneMatX+pesoB.y*boneMatY+pesoB.z*boneMatZ+pesoB.w*boneMatW; }
  matB = bindMatrixInverse*matB*bindMatrix; objectNormal = (matB*vec4(nB, 0.)).xyz;
#endif`;
/** La curva de tono del juego aclara los colores medios: la tela va corregida para que salga del color que tiene en la foto. */
const CALMA = `
vec3 calma(vec3 c){ c = min(c, vec3(.98)); vec3 y = mat3(.6430, .0593, .0060, .3112, .9314, .0639, .0458, .0093, .9301)*c, q = .0245786-.432951*y, k = 1.-.983729*y, x = max(mat3(1.7647, -.1470, -.0363, -.6758, 1.1603, -.1624, -.0890, -.0132, 1.1988)*((sqrt(q*q+4.*k*(.000090537+.238081*y))-q)/(2.*k))*.48, 0.); const vec3 L = vec3(.2126, .7152, .0722); float l = dot(L, c), m = dot(L, x); return mix(c*m/max(l, .0001), x, .65)*min(1., l/max(m, .0001)); }
`;
/** Dibujo de la ropa de los que no tienen foto: cuanto lleva del segundo color. Las cartas de la lamina marcan mangas, ruedos y costuras. */
const DIBUJO = `
#ifdef COMUN
varying vec3 vR; varying float vCa; uniform float uDis; uniform vec3 uTono;
float bor(float a, float x){ float w = max(fwidth(x), 1e-5); return clamp((x-a)/w+.5, 0., 1.); }
float raya(float c, float g, float x){ return bor(c-g, x)*(1.-bor(c+g, x)); }
float h31(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rui(vec3 x){ vec3 i = floor(x), t = fract(x); t = t*t*(3.-2.*t);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),t.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),t.x),t.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),t.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),t.x),t.y),t.z); }
float dibujo(int g){
  vec3 P = vR; vec2 q = vMapUv*vec2(1024., 832.); float lado = abs(P.x);
  if (g == 2) return raya(.231, .005, P.y);
  if (g == 1) return max(raya(.004, .011, P.z)*step(.1, lado), max(step(vCa, 7.5)*(1.-bor(.009, ((vCa > 6.5 ? 668.5 : 514.6)-q.y)/483.)), step(14.5, vCa)*(1.-bor(.009, (706.1-q.y)/220.))));
  float br = step(11.5, vCa), t = max(br*(1.-bor(.011, ((vCa > 12.5 ? 801.5 : 737.5)-q.y)/472.)), step(1.49, P.y)*(1.-br)*(1.-bor(.012, (length(vec2(P.x/.073, (P.z+.0115)/.056))-1.02)*.06)));
  if (uDis < .5) return max(t, (1.-br)*step(.1, lado)*(1.-bor(.022+.026*smoothstep(1.02, 1.28, P.y), abs(P.z+.006)))*step(P.y, 1.4));
  if (uDis < 1.5) return max(t, raya(1.36, .035, P.y)*(1.-br));
  if (uDis < 2.5) return max(t, bor(1.425-lado*.18, P.y));
  if (uDis < 3.5) { float u = (q.x-(vCa > .5 ? 420.8 : 138.2))/23.6; return max(t, (1.-br)*(1.-bor(.07, abs(fract(u+.5)-.5)))*(1.-step(2.5, abs(u))*step(1.33, P.y))); }
  if (uDis < 4.5) return max(t, smoothstep(1.34, .96, P.y+(rui(P*vec3(60., 14., 60.))-.5)*.16));
  return max(t, (1.-br)*max(raya(1.29, .016, P.y-P.x*.55), raya(1.235, .008, P.y-P.x*.55)));
}
#endif
`;
const COLOR = `
int zo = int(vZo+.5); bool tela = zo > 0 && zo < 6; vec4 tx = texture2D(map, vMapUv); vec3 cB = tx.rgb; // sobre la piel, menos transparencia marca tela pintada: malla, manga, reloj
if (zo == 5) cB = uMun[vZo > 5.1 ? 1 : 0]*(1.+(hT(floor(vMapUv*650.))-.6)*.3*(1.-smoothstep(.0008, .003, fwidth(vMapUv.x)+fwidth(vMapUv.y))));
else if (tela) { int g = zo == 1 && vZo > 1.1 ? 4 : zo-1; if (uHay < .5) cB = uN0[g]; 
#ifdef COMUN
  else if (g != 3) cB = mix(uN0[g], uN1[g], dibujo(g))*min(dot(tx.rgb, vec3(.3, .59, .11))/dot(uB0[g], vec3(.3, .59, .11)), 1.35);
#endif
  else if (uOtro[g] > .5) { float mz = clamp(tx.a*2.-1., 0., 1.); cB = mix(uN1[g], uN0[g], mz)*min(dot(tx.rgb, vec3(.3, .59, .11))/max(dot(mix(uB1[g], uB0[g], mz), vec3(.3, .59, .11)), .004), 1.35); } } else if (uHay < .5) cB = uPiel;
#ifdef COMUN
else cB *= uTono;
#else
else if (zo > 5) tela = tx.a < .75;
#endif
if (zo == 1 && vAx > .01 && uHay > .5) { // la sombra de la axila viene pintada en la foto: con el brazo arriba no va
  const vec3 L3 = vec3(.3, .59, .11); float l0 = max(dot(uB0[0], L3), .02), qm = dot(textureLod(map, vMapUv, 5.).rgb, L3)/l0, q = dot(tx.rgb, L3)/l0, lc = dot(cB, L3), liso = smoothstep(.3, .12, distance(uB0[0], uB1[0])/max(length(uB0[0]), .1));
  vec3 uno = mix(cB/max(lc, .01), uOtro[0] > .5 ? cB/max(lc, .01) : uB0[0]/l0, .7)*lc*(.86/max(q, .004)), dos = cB*clamp(.62/max(qm, .01), 1., 1.9); // de un color: se borra; de dos: solo se aclara parejo, para no correr el dibujo
  cB = mix(cB, mix(dos, mix(cB, uno, smoothstep(1., .84, q)*smoothstep(.06, .2, max(q, qm))), liso), vAx); }
if (tela) cB = calma(cB);
diffuseColor.rgb = cB*(gl_FrontFacing ? 1. : zo == 4 ? .7 : .4);
`;
/** Giros de cada articulacion, separados en vaiven y torsion, para repartirlos sin que la malla se aplaste. */
export type Giros = { uG: { value: THREE.Vector4[] }; uAlza: { value: THREE.Vector2 }; uCo: { value: THREE.Vector3[] } };
const CENTRO = new THREE.Vector3(0.6, 0, 0.8), ABAJO = new THREE.Vector3(0, -1, 0), Q0 = new THREE.Quaternion().setFromUnitVectors(ABAJO, CENTRO), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3();
const corto = (q: THREE.Quaternion, o: THREE.Vector4) => { const s = q.w < 0 ? -1 : 1; o.set(q.x * s, q.y * s, q.z * s, q.w * s); };
const torcer = (q: THREE.Quaternion, sw: THREE.Vector4, tw: THREE.Vector4) => { const l = Math.hypot(q.y, q.w); if (l > 1e-5) qa.set(0, q.y / l, 0, q.w / l); else qa.identity(); corto(qa, tw); corto(qb.copy(q).multiply(qa.invert()), sw); };
export const nuevosGiros = (): Giros => ({ uG: { value: Array.from({ length: 20 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uAlza: { value: new THREE.Vector2() }, uCo: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) } });
export function articular(h: Record<Hueso, THREE.Bone>, { uG: { value: g }, uCo: { value: o }, uAlza: { value: al } }: Giros) {
  LADOS.forEach((l, e) => {
    const k = e * 6, s = e ? -1 : 1, q = h[`hom${l}`].quaternion; va.set(CENTRO.x * s, CENTRO.y, CENTRO.z); vb.copy(ABAJO).applyQuaternion(q); qa.setFromUnitVectors(va, vb); corto(qa, g[k]); al.setComponent(e, vb.y * 0.5 + 0.5); qb.set(Q0.x, Q0.y * s, Q0.z * s, Q0.w); qc.copy(qa).multiply(qb).invert().multiply(q); { const n = Math.hypot(qc.y, qc.w) || 1; qc.set(0, qc.y / n, 0, qc.w / n); } corto(qc, g[k + 1]);
    torcer(h[`cod${l}`].quaternion, g[k + 2], g[k + 3]); torcer(h[`man${l}`].quaternion, g[k + 4], g[k + 5]); (['mus', 'rod', 'pie'] as const).forEach((n, j) => corto(h[`${n}${l}`].quaternion, g[12 + e * 3 + j])); const punta = h[`pie${l}`].children.find((x) => (x as THREE.Bone).isBone); if (punta) corto(punta.quaternion, g[18 + e]);
    const [, hx, hy, hz] = REPOSO[`hom${l}`], [, px, py, pz] = REPOSO.pecho, [, mx, my, mz] = REPOSO[`mus${l}`], [, cx, cy, cz] = REPOSO.cadera; o[e].copy(h[`hom${l}`].position); o[e].x -= hx - px; o[e].y -= hy - py; o[e].z -= hz - pz; o[2 + e].copy(h[`mus${l}`].position); o[2 + e].x -= mx - cx; o[2 + e].y -= my - cy; o[2 + e].z -= mz - cz;
  });
}
export function materialFisico(id: string, a: Aspecto, abre: THREE.Vector2, mueve: THREE.Vector4, aprieta: THREE.Vector2, giros: Giros, cap: Cap, toallas: (string | undefined)[] = []) {
  const s = M!.j[id], comun = !!s.p, { t, hay } = hoja(id), m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.75 }), col = (c?: string) => new THREE.Color(c ?? '#fff'), en = (c: Telas) => [c.polera, c.short, c.calceta, c.zapato, c.solapa ?? c.polera], B = en(s.c), X = en(s.o ?? s.c), de = (c?: string, d?: string) => c ?? (comun ? d : c), N = [[a.camiseta, de(a.camiseta2, a.short)], [a.short, de(a.short2, a.camiseta)], [a.calceta ?? '#efefec', de(a.calceta2, a.camiseta2 ?? a.short)], [a.zapatilla, de(a.zapatilla2, a.short)], [a.cuello ?? a.camiseta]];
  const igual = (p?: string, q?: string) => !p || !q || Math.hypot(...col(p).toArray().map((v, i) => Math.sqrt(v) - Math.sqrt(col(q).toArray()[i]))) < 0.14, otro = B.map((b, i) => (!comun && igual(X[i][0], N[i][0]) && igual(X[i][1], N[i][1]) ? 0 : 1));
  const u = { uHay: hay, uAbre: { value: abre }, uMueve: { value: mueve }, uAprieta: { value: aprieta }, uSuelta: { value: new THREE.Vector2(a.sinMangas ? 0 : 0.5, a.pirata ? 0.21 : 0.6) }, uQ0: { value: new THREE.Vector4(Q0.x, Q0.y, Q0.z, Q0.w) }, ...giros, uPiel: { value: comun ? natural(a.piel) : col(a.piel) }, uMun: { value: LADOS.map((_, i) => col(toallas[i])) }, uOtro: { value: otro }, uB0: { value: B.map((b) => col(b[0])) }, uB1: { value: B.map((b) => col(b[1] ?? b[0])) }, uN0: { value: N.map((b) => col(b[0])) }, uN1: { value: N.map((b) => col(b[1] ?? b[0])) } }; if (comun) { const p = col(s.p); m.defines!.COMUN = ''; Object.assign(u, { uDis: { value: a.diseno ?? 0 }, uTono: { value: natural(a.piel).multiply(p.setRGB(1 / p.r, 1 / p.g, 1 / p.b)) } }); } m.userData.falta = () => !hay.value;
  m.onBeforeCompile = (x) => { Object.assign(x.uniforms, u); ponerCapsulas(x, cap);
    x.vertexShader = x.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uQ0;').replace('void main() {', ARTICULA + 'void main() {').replace('#include <skinnormal_vertex>', NORMAL_V).replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\n  transformed = (matB*vec4(pB, 1.)).xyz;\n#endif');
    x.fragmentShader = x.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZo, vAx; uniform float uHay, uOtro[5]; uniform vec3 uPiel, uMun[2], uB0[5], uB1[5], uN0[5], uN1[5]; float hT(vec2 p){ p = fract(p*.3183099+.1)*17.; return fract(p.x*p.y*(p.x+p.y)); }' + CALMA).replace('#include <uv_pars_fragment>', '#include <uv_pars_fragment>' + DIBUJO).replace('#include <map_fragment>', '').replace('#include <color_fragment>', COLOR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = !tela ? .62 : zo == 4 ? .55 : zo == 3 || zo == 5 ? .95 : .9;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (!tela) { material.specularColorBlended *= .6; material.specularF90 = .35; } else if (zo != 4) { material.specularColorBlended *= .5; material.specularF90 = .3; }').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nif (!tela) {\n' + TIBIO + '}\n').replace('#include <opaque_fragment>', BORDE.replace('FUERZA', '(tela ? .3 : .08)') + '#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'fisico'; return m;
}
