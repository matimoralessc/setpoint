// El tronco como un tubo ovalado: sirve para que brazos, manos y raqueta pasen por fuera, y para probarlo.
import * as THREE from 'three';
import { alza, REPOSO, type Hueso } from './huesos';

/** Medidas del cuerpo con ropa: [altura, medio ancho, fondo atras, fondo adelante]. */
export const TUBO = [[0.86, 0.165, -0.115, 0.125], [0.98, 0.15, -0.1, 0.114], [1.1, 0.135, -0.082, 0.112], [1.25, 0.148, -0.097, 0.125], [1.38, 0.16, -0.115, 0.125], [1.47, 0.14, -0.105, 0.085], [1.53, 0.075, -0.085, 0.05]].map(([y, ...r]) => [alza(y), ...r]);
const inv = new THREE.Quaternion(), q = new THREE.Vector3(), n = new THREE.Vector3();
const tramo = (y: number): Hueso => (y > alza(1.25) ? 'pecho' : y > alza(1.1) ? 'columna' : 'cadera');
export type Pose = { W: Record<Hueso, THREE.Quaternion>; P: Record<Hueso, THREE.Vector3> };

/** Cuanto se mete `p` en el tronco (metros, positivo es adentro) y hacia donde sale: siempre hacia adelante o al costado, nunca por la espalda si venia de adelante. */
export function hundido({ W, P }: Pose, p: THREE.Vector3, margen: number, sale?: THREE.Vector3) {
  let h: Hueso = 'pecho'; // en que tramo de la columna esta
  for (const c of ['pecho', 'columna', 'cadera'] as Hueso[]) { h = c; q.copy(p).sub(P[c]).applyQuaternion(inv.copy(W[c]).invert()); q.y += REPOSO[c][2]; q.x += REPOSO[c][1]; q.z += REPOSO[c][3]; if (tramo(q.y) === c) break; }
  const y = q.y, T = TUBO; if (y < T[0][0] || y > T[T.length - 1][0] + margen) return 0;
  let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++;
  const u = Math.min(1, Math.max(0, (y - T[i][0]) / (T[i + 1][0] - T[i][0]))), m = (k: number) => T[i][k] + (T[i + 1][k] - T[i][k]) * u, cz = (m(2) + m(3)) / 2, rx = m(1) + margen, rz = (m(3) - m(2)) / 2 + margen;
  const X = q.x / rx, Z = (q.z - cz) / rz, r = Math.hypot(X, Z); if (r >= 1) return 0;
  // rayo desde un punto de la espalda hasta el borde: la salida cambia de a poco, sin saltos
  const zb = -0.75, dz = Z - zb, l = Math.hypot(X, dz) || 1, a = X / l, b = dz / l, m1 = a * 0 + b * zb, k = -m1 + Math.sqrt(m1 * m1 + 1 - zb * zb);
  n.set(a * k * rx - q.x, 0, cz + (zb + b * k) * rz - q.z); const f = Math.min((1 - r) * Math.min(rx, rz), n.length());
  if (sale) sale.copy(n).applyQuaternion(W[h]);
  return f;
}
