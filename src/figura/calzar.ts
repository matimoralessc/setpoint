// Busca cuanto empujar cada rasgo de la cabeza humana para que sus 468 puntos caigan donde los tiene cada jugador.
// Sirve igual para las caras medidas en lamina (`puntos`) y para las que solo tienen medidas sueltas.
import * as THREE from 'three';
import datos from './cabeza.json';
import { medidas, molde, NORMAL, type Cara } from './cara';
import { marcas, puntos, rasgo, rasgos, type Pesos } from './cabeza';

/** Rasgos que mueven la forma de la cara. Lo que no se ve en 468 puntos (orejas, nuca, cuello) se decide aparte. */
const FUERA = /^(ear|head-scale-(vert|depth)|neck|head-back|head-trans|head-angle|head-age|mayor|gordo|flaco|fuerte|africano|asiatico|eyebrows)|epicanthus|eyefold|bag|philtrum|dimples|laugh/;
let N: string[], A: Float64Array, G: Float64Array, F: number; const K = 468, LIBRES = 4; // tamano y lugar no cuestan
/** Cara promedio (lo medido) y cuanto se marca lo que aparta a cada uno. El fondo que da la foto de frente es poco confiable: solo se usa la diferencia. */
let MEDIA: Float64Array, COMUN: Float64Array; const MARCA = 1.25;
const PESO = new Float64Array(K * 3);
function preparar() {
  const { i: id, w } = marcas(), P = puntos(); N = rasgos().filter((n) => !FUERA.test(n)); F = N.length + LIBRES; A = new Float64Array(K * 3 * F); BASE_Z = new Float64Array(K);
  for (let k = 0; k < K; k++) { const b = [0, 1, 2].map((e) => P[id[k * 3] * 3 + e] * w[k * 3] + P[id[k * 3 + 1] * 3 + e] * w[k * 3 + 1] + P[id[k * 3 + 2] * 3 + e] * w[k * 3 + 2]), borde = Math.abs(b[0]) > 0.62;
    for (let e = 0; e < 3; e++) { BASE_Z[k] = (b[2] - 1) * S0; PESO[k * 3 + e] = (e === 2 ? 0.45 : 1) * (borde ? 0.7 : 1); A[(k * 3 + e) * F] = [b[0], b[1] - 8.22, b[2] - 1][e]; A[(k * 3 + e) * F + 1 + e] = 1; } }
  { const L = medidas(); MEDIA = Float64Array.from({ length: K * 3 }, (_, f) => datos.puntos[f] + L.reduce((t, p) => t + p[f], 0) / L.length / 1e4); const M = molde(NORMAL), v = new THREE.Vector3(); COMUN = new Float64Array(K * 3); for (let k = 0; k < K; k++) M.mover(v.fromArray(datos.puntos, k * 3)).toArray(COMUN, k * 3); }
  N.forEach((n, c) => { const r = rasgo(n), m = new Map<number, number>(); r.i.forEach((v, j) => m.set(v, j)); for (let k = 0; k < K; k++) for (let q = 0; q < 3; q++) { const j = m.get(id[k * 3 + q]); if (j !== undefined) for (let e = 0; e < 3; e++) A[(k * 3 + e) * F + LIBRES + c] += (r.d[j * 3 + e] / r.q) * w[k * 3 + q]; } });
  G = new Float64Array(F * F); for (let f = 0; f < K * 3; f++) { const p = PESO[f]; for (let a = 0; a < F; a++) { const x = A[f * F + a] * p; if (x) for (let b = a; b < F; b++) G[a * F + b] += x * A[f * F + b]; } } for (let a = 0; a < F; a++) for (let b = 0; b < a; b++) G[a * F + b] = G[b * F + a];
}
const S0 = 0.116; let BASE_Z: Float64Array;
export interface Calce { pesos: Pesos; /** Metros por decimetro de la base, y corrimiento. */ s: number; x: number; y: number; z: number; error: number }
const FRENO = 0.035, TOPE = 1.1;
export function calzar(c: Cara): Calce {
  if (!A) preparar(); const T = new Float64Array(K * 3), v = new THREE.Vector3(), M = c.puntos?.length ? null : molde(c);
  for (let k = 0; k < K; k++) { v.fromArray(datos.puntos, k * 3); if (M) M.mover(v); else for (let e = 0; e < 3; e++) v.setComponent(e, v.getComponent(e) + c.puntos![k * 3 + e] / 1e4); v.toArray(T, k * 3);
    for (let e = 0; e < 3; e++) { const f = k * 3 + e, d = (T[f] - (M ? COMUN : MEDIA)[f]) * MARCA; T[f] = e === 2 ? BASE_Z[k] + d : MEDIA[f] + d; } }
  // la incognita del tamano multiplica a la base; los rasgos quedan escalados por el tamano tipico
  const b = new Float64Array(F), w = new Float64Array(F); for (let f = 0; f < K * 3; f++) for (let a = 0; a < F; a++) b[a] += A[f * F + a] * PESO[f] * (T[f] / S0); w[0] = 1; w[2] = 1.7245 / S0;
  for (let n = 0; n < 260; n++) for (let a = 0; a < F; a++) { const g = G[a * F + a] + (a < LIBRES ? 0 : FRENO); if (g < 1e-9) continue; let r = b[a]; for (let q = 0; q < F; q++) if (q !== a && w[q]) r -= G[a * F + q] * w[q]; w[a] = a < LIBRES ? r / g : Math.min(TOPE, Math.max(0, r / g)); }
  let e = 0; for (let f = 0; f < K * 3; f++) { let r = -T[f] / S0; for (let a = 0; a < F; a++) r += A[f * F + a] * w[a]; if (f % 3 < 2) e += (r * S0) ** 2; }
  const pesos: Pesos = {}, s = w[0] * S0; N.forEach((n, i) => { if (w[i + LIBRES] > 0.004) pesos[n] = w[i + LIBRES] / w[0]; });
  return { pesos, s, x: w[1] * S0, y: w[2] * S0 - 8.22 * s, z: w[3] * S0 - s, error: Math.sqrt(e / K) };
}
