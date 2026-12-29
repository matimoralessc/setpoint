// La cabeza de cada jugador: una cabeza humana base con mas de doscientos rasgos que se empujan hacia un lado u otro.
// La arma herramientas/cabeza.mjs desde MakeHuman (CC0). Aqui solo se mezcla; las medidas de cada cara las calcula `calzar.ts`.
import * as THREE from 'three';
import url from './cabeza.bin?url';

type Tira = [string, number, number];
interface Parte { v: Tira; uv: Tira; idx: Tira; ref?: Tira; w?: Tira; esc?: Record<'x' | 'y' | 'z', [number, number, number]> }
interface Meta { n: number; q: number; pos: Tira; caja: number[]; partes: Record<'cabeza' | 'pestanas' | 'ojos', Parte>; pelos: Record<string, Parte>; rasgos: Record<string, [Tira, Tira]>; marcas: [Tira, Tira] }
export type Pesos = Record<string, number>;
let meta: Meta, bytes: ArrayBuffer, base: Float32Array;
const vista = ([t, o, n]: Tira) => (t === 'I2' ? new Int16Array(bytes, o, n) : t === 'U2' ? new Uint16Array(bytes, o, n) : new Float32Array(bytes, o, n));

export function abrir(b: ArrayBuffer) { // [largo][json][datos]
  const n = new DataView(b).getUint32(0, true); meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); bytes = b.slice(4 + n); base = Float32Array.from(vista(meta.pos), (x) => x / meta.q);
}
export async function cargarCabeza() { const r = await fetch(url); abrir(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
export const lista = () => !!meta, rasgos = () => Object.keys(meta.rasgos), pelos = () => Object.keys(meta.pelos), puntos = () => base;
/** Los puntos que mueve un rasgo y cuanto, en decimetros. */
export function rasgo(n: string) { const [i, d] = meta.rasgos[n]; return { i: vista(i), d: vista(d), q: meta.q }; }
/** Los 468 puntos de la cara: tres puntos de la malla y cuanto pesa cada uno. */
export const marcas = () => ({ i: vista(meta.marcas[0]), w: vista(meta.marcas[1]) });
export function mezclar(p: Pesos) { const P = base.slice(); for (const [n, w] of Object.entries(p)) { if (!w || !meta.rasgos[n]) continue; const { i, d, q } = rasgo(n), k = w / q; for (let j = 0; j < i.length; j++) { const a = i[j] * 3; P[a] += d[j * 3] * k; P[a + 1] += d[j * 3 + 1] * k; P[a + 2] += d[j * 3 + 2] * k; } } return P; }

/** Una parte ya puesta sobre la cabeza `P`. Los puntos repetidos por la textura comparten la normal: no se ven costuras. */
export function parte(n: string, P: Float32Array) {
  const p = meta.pelos[n] ?? meta.partes[n as 'cabeza'], v = vista(p.v), uv = vista(p.uv), idx = vista(p.idx); let S = P;
  if (p.ref) { const r = vista(p.ref), w = vista(p.w!), m = r.length / 3, e = p.esc!, k = [e.x, e.y, e.z].map(([a, b, d], c) => Math.abs(P[a * 3 + c] - P[b * 3 + c]) / d); S = new Float32Array(m * 3); for (let i = 0; i < m; i++) for (let c = 0; c < 3; c++) S[i * 3 + c] = P[r[i * 3] * 3 + c] * w[i * 6] + P[r[i * 3 + 1] * 3 + c] * w[i * 6 + 1] + P[r[i * 3 + 2] * 3 + c] * w[i * 6 + 2] + w[i * 6 + 3 + c] * k[c]; }
  const N = new Float32Array(S.length), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) { const i = v[idx[t]], j = v[idx[t + 1]], k = v[idx[t + 2]]; a.fromArray(S, i * 3); b.fromArray(S, j * 3).sub(a); c.fromArray(S, k * 3).sub(a); b.cross(c); for (const q of [i, j, k]) { N[q * 3] += b.x; N[q * 3 + 1] += b.y; N[q * 3 + 2] += b.z; } }
  const pos = new Float32Array(v.length * 3), nor = new Float32Array(v.length * 3), tex = new Float32Array(uv.length);
  for (let i = 0; i < v.length; i++) { const q = v[i] * 3; a.fromArray(N, q).normalize().toArray(nor, i * 3); pos[i * 3] = S[q]; pos[i * 3 + 1] = S[q + 1]; pos[i * 3 + 2] = S[q + 2]; tex[i * 2] = uv[i * 2] / 65535; tex[i * 2 + 1] = uv[i * 2 + 1] / 65535; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(tex, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); return g;
}
