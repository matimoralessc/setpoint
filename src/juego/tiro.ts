// Resuelve con que velocidad sale la pelota para caer en un punto, usando la misma
// fisica del juego. No hay trayectorias inventadas: la ayuda solo elige el lanzamiento.
import { alturaRed, RADIO_PELOTA } from '../sim/medidas';
import { avanzar, CD, G, K, PASO, type Pelota, type Superficie, type Vec } from '../sim/pelota';

export interface Pedido { x: number; z: number; rapidez: number; efecto: number; margen: number; elev?: number }
export interface Salida { vel: Vec; giro: Vec }

const H = PASO * 2; // paso doble y sin objetos: se resuelve en el instante del golpe
function vuelo(p: Vec, s: Salida) {
  let { x, y, z } = p, { x: vx, y: vy, z: vz } = s.vel, alto = Infinity;
  const { x: wx, z: wz } = s.giro, W = Math.hypot(wx, wz);
  for (let i = 0; i < 6 / H; i++) {
    const r = Math.hypot(vx, vy, vz), f = K * CD * r, m = W > 1e-6 ? (K * r) / (2 + r / (RADIO_PELOTA * W)) / W : 0;
    const ax = -f * vx - m * wz * vy, ay = -f * vy + m * (wz * vx - wx * vz) - G, az = -f * vz + m * wx * vy;
    vx += ax * H; vy += ay * H; vz += az * H;
    const x0 = x, y0 = y, z0 = z;
    x += vx * H; y += vy * H; z += vz * H;
    if (z0 * z <= 0 && z0 !== z) { const u = z0 / (z0 - z); alto = y0 + (y - y0) * u - (alturaRed(x0 + (x - x0) * u) ?? 0) - RADIO_PELOTA; }
    if (y < RADIO_PELOTA && vy < 0) { const u = (y0 - RADIO_PELOTA) / (y0 - y || 1); return { d: Math.hypot(x0 + (x - x0) * u - p.x, z0 + (z - z0) * u - p.z), alto }; }
  }
  return { d: 99, alto };
}
export function lanzar(dir: { x: number; z: number }, rapidez: number, elev: number, efecto: number, curva?: Curva): Salida {
  const c = Math.cos(elev) * rapidez, y = curva?.lado ?? 0, r = curva?.riel ?? 0;
  return { vel: { x: dir.x * c, y: Math.sin(elev) * rapidez, z: dir.z * c }, giro: { x: efecto * dir.z + r * dir.x, y, z: -efecto * dir.x + r * dir.z } };
}
/** Efecto de costado, en rad/s. lado: positivo curva hacia la izquierda del que pega. riel: positivo salta hacia su derecha al picar. */
export interface Curva { lado: number; riel: number }
/** Como resolver, pero para una pelota que se curva: corrige la punteria hasta que pica donde se pidio. */
export function resolverCurva(p: Vec, q: Pedido, curva: Curva, sup: Superficie) {
  let { x, z } = q, margen = q.margen, r = resolver(p, q);
  for (let k = 0; k < 5; k++) {
    const o = lanzar(r.dir, r.rapidez, r.elev, q.efecto, curva), b: Pelota = { pos: { ...p }, vel: o.vel, giro: o.giro }; let toca = false, pica: { x: number; z: number } | undefined;
    for (let i = 0; i < 3 / PASO && !pica && !toca; i++) for (const h of avanzar(b, sup)) if (h.tipo === 'red') toca = true; else pica = h;
    if (toca) margen += 0.06; else if (pica) { x += q.x - pica.x; z += q.z - pica.z; }
    r = resolver(p, { ...q, x, z, margen });
  }
  return r;
}
/** Dejada: la parabola mas baja que pasa la red con ese margen y pica en el punto pedido, este donde este el que pega. */
export function resolverDejada(p: Vec, q: Pedido) {
  const D = Math.hypot(q.x - p.x, q.z - p.z) || 1, dir = { x: (q.x - p.x) / D, z: (q.z - p.z) / D }; let mejor = { dir, rapidez: 14, elev: 0.5 };
  for (let e = 0.12; e < 1; e += 0.04) {
    let a = 3, b = 32; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (vuelo(p, lanzar(dir, m, e, q.efecto)).d < D) a = m; else b = m; }
    mejor = { dir, rapidez: (a + b) / 2, elev: e }; if (vuelo(p, lanzar(dir, mejor.rapidez, e, q.efecto)).alto >= q.margen) break;
  }
  return mejor;
}
/** Devuelve direccion, rapidez y elevacion que llevan la pelota de p a (x, z) por sobre la red. */
export function resolver(p: Vec, q: Pedido) {
  const dx = q.x - p.x, dz = q.z - p.z, D = Math.hypot(dx, dz) || 1, dir = { x: dx / D, z: dz / D };
  const prueba = (v: number, e: number) => vuelo(p, lanzar(dir, v, e, q.efecto));
  if (q.elev !== undefined) {
    let a = 3, b = 45;
    for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (prueba(m, q.elev).d < D) a = m; else b = m; }
    return { dir, rapidez: (a + b) / 2, elev: q.elev };
  }
  let v = q.rapidez, mejor = { dir, rapidez: v, elev: 0.3 };
  for (let k = 0; k < 16; k++, v *= 0.93) {
    let a = -0.35, b = 0.7;
    if (prueba(v, b).d < D) continue;
    for (let i = 0; i < 13; i++) { const m = (a + b) / 2; if (prueba(v, m).d < D) a = m; else b = m; }
    mejor = { dir, rapidez: v, elev: (a + b) / 2 };
    if (prueba(v, mejor.elev).alto >= q.margen) return mejor;
  }
  return mejor;
}
