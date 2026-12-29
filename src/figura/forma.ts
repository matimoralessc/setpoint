// Estira la cabeza comun para que 468 puntos de la cara caigan donde estan en la lamina de cada jugador.
// Entre punto y punto la piel sigue suave (funciones de base radial). Los puntos los escribe herramientas/cara.mjs.
import * as THREE from 'three';
import datos from './cabeza.json';

const A = datos.anclas, C: number[][] = [...datos.usa.map((i) => datos.puntos.slice(i * 3, i * 3 + 3))], NC = datos.usa.length;
for (let i = 0; i < A.length; i += 4) C.push(A.slice(i, i + 3));
const M = C.length, T = M + 4, SUAVE = 0.0006;
let lu: Float64Array | undefined, orden: Int32Array;
/** El sistema es el mismo para todos: se factoriza una sola vez. */
function factorizar() {
  const a = new Float64Array(T * T); orden = new Int32Array(T);
  for (let i = 0; i < M; i++) { for (let j = 0; j < M; j++) a[i * T + j] = Math.hypot(C[i][0] - C[j][0], C[i][1] - C[j][1], C[i][2] - C[j][2]) - (i === j ? SUAVE : 0); for (let k = 0; k < 4; k++) a[i * T + M + k] = a[(M + k) * T + i] = k ? C[i][k - 1] : 1; }
  for (let i = 0; i < T; i++) orden[i] = i;
  for (let c = 0; c < T; c++) {
    let p = c; for (let i = c + 1; i < T; i++) if (Math.abs(a[i * T + c]) > Math.abs(a[p * T + c])) p = i;
    if (p !== c) { for (let j = 0; j < T; j++) { const t = a[c * T + j]; a[c * T + j] = a[p * T + j]; a[p * T + j] = t; } const t = orden[c]; orden[c] = orden[p]; orden[p] = t; }
    const d = a[c * T + c]; for (let i = c + 1; i < T; i++) { const f = (a[i * T + c] /= d); if (f) for (let j = c + 1; j < T; j++) a[i * T + j] -= f * a[c * T + j]; }
  }
  return a;
}
function resolver(b: Float64Array) {
  const a = (lu ??= factorizar()), x = new Float64Array(T);
  for (let i = 0; i < T; i++) { let s = b[orden[i]]; for (let j = 0; j < i; j++) s -= a[i * T + j] * x[j]; x[i] = s; }
  for (let i = T - 1; i >= 0; i--) { let s = x[i]; for (let j = i + 1; j < T; j++) s -= a[i * T + j] * x[j]; x[i] = s / a[i * T + i]; }
  return x;
}
const plano = Float64Array.from(C.flat());
/** `p`: cuanto se corre cada uno de los 468 puntos, en decimas de milimetro (x, y, z). */
export function forma(p: number[]) {
  const ancho = (i: number) => (datos.puntos[i * 3] + p[i * 3] / 1e4) / datos.puntos[i * 3], craneo = 1 + ((ancho(127) + ancho(356) + ancho(162) + ancho(389)) / 4 - 1) * 0.9;
  const w = [0, 1, 2].map((e) => { const b = new Float64Array(T); datos.usa.forEach((i, n) => (b[n] = p[i * 3 + e] / 1e4)); for (let i = 0; i < A.length; i += 4) b[NC + i / 4] = A[i + 3] && e === 0 ? A[i] * (craneo - 1) : 0; return resolver(b); });
  const [wx, wy, wz] = w;
  const mover = (q: THREE.Vector3) => {
    if (q.y < 1.545) return q; let dx = wx[M] + wx[M + 1] * q.x + wx[M + 2] * q.y + wx[M + 3] * q.z, dy = wy[M] + wy[M + 1] * q.x + wy[M + 2] * q.y + wy[M + 3] * q.z, dz = wz[M] + wz[M + 1] * q.x + wz[M + 2] * q.y + wz[M + 3] * q.z;
    for (let i = 0, k = 0; i < M; i++, k += 3) { const a = plano[k] - q.x, b = plano[k + 1] - q.y, c = plano[k + 2] - q.z, r = Math.sqrt(a * a + b * b + c * c); dx += wx[i] * r; dy += wy[i] * r; dz += wz[i] * r; }
    const f = Math.min(1, (q.y - 1.545) / 0.025); q.x += dx * f; q.y += dy * f; q.z += dz * f; return q;
  };
  return { mover, craneo };
}
