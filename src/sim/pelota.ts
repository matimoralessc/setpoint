import { alturaRed, RADIO_PELOTA as R } from './medidas';

export type Superficie = 'arcilla' | 'pasto' | 'dura';
export interface Vec { x: number; y: number; z: number }
export interface Pelota { pos: Vec; vel: Vec; giro: Vec; viento?: { x: number; z: number }; pica?: number; muere?: number }
export type Hecho =
  | { tipo: 'bote'; x: number; z: number; t: number }
  | { tipo: 'red'; x: number; y: number; t: number };

export const PASO = 1 / 240;
export const G = 9.81;
const MASA = 0.0577;
export const K = (0.5 * 1.2 * Math.PI * R * R) / MASA;
export const CD = 0.55;

export const SUPERFICIES: Record<Superficie, { rebote: number; alza: number; roce: number; agarre: number; hunde: number }> = {
  arcilla: { rebote: 0.775, alza: 0.1, roce: 0.6, agarre: 1, hunde: 0.1 },
  dura: { rebote: 0.795, alza: 0.035, roce: 0.65, agarre: 1, hunde: 0 },
  pasto: { rebote: 0.68, alza: 0.035, roce: 0.5, agarre: 0.6, hunde: 0 },
};
export const FUERTE = { desde: 6, pierde: 0.012 };
export const IRREGULAR = { cada: 0.08, alto: 0.1, lado: 0.03 };

export function avanzar(p: Pelota, sup: Superficie, t = 0): Hecho[] {
  const { pos, vel: v, giro: w } = p;
  const hechos: Hecho[] = [];
  const wx = p.viento?.x ?? 0, wz = p.viento?.z ?? 0, rx = v.x - wx, rz = v.z - wz;
  const rap = Math.hypot(rx, v.y, rz);
  const giro = Math.hypot(w.x, w.y, w.z);
  if (rap > 1e-6) {
    const cl = giro > 1e-6 ? 1 / (2 + rap / (R * giro)) : 0;
    const m = giro > 1e-6 ? (K * cl * rap) / giro : 0;
    const f = K * CD * rap;
    const ax = -f * rx + m * (w.y * rz - w.z * v.y);
    const ay = -f * v.y + m * (w.z * rx - w.x * rz);
    const az = -f * rz + m * (w.x * v.y - w.y * rx);
    v.x += ax * PASO; v.y += ay * PASO; v.z += az * PASO;
  }
  v.y -= G * PASO;
  const a = { ...pos };
  pos.x += v.x * PASO; pos.y += v.y * PASO; pos.z += v.z * PASO;

  if (a.z !== 0 && a.z * pos.z <= 0) {
    const u = a.z / (a.z - pos.z);
    const x = a.x + (pos.x - a.x) * u;
    const y = a.y + (pos.y - a.y) * u;
    const alto = alturaRed(x);
    if (alto !== undefined && y - R < alto) {
      hechos.push({ tipo: 'red', x, y, t: t + u * PASO });
      if (y > alto) {
        const toca = Math.min(1, (alto + R - y) / R);
        v.x *= 0.85 - 0.45 * toca; v.z *= 0.85 - 0.6 * toca; v.y = Math.abs(v.y) * 0.25 + 0.5 + 0.7 * toca;
      } else {
        pos.x = x; pos.y = y; pos.z = Math.sign(a.z) * R;
        v.x *= 0.2; v.y *= 0.2; v.z *= -0.08;
      }
    }
  }
  if (pos.y < R && v.y < 0) {
    const u = a.y > R ? (a.y - R) / (a.y - pos.y) : 0;
    const x = a.x + (pos.x - a.x) * u;
    const z = a.z + (pos.z - a.z) * u;
    const s = SUPERFICIES[sup];
    const caida = -v.y, rasante = Math.hypot(v.x, v.z) / Math.hypot(v.x, v.y, v.z);
    const e = s.rebote + s.alza * rasante - FUERTE.pierde * Math.max(0, caida - FUERTE.desde);
    const sigue = 1 - s.hunde * Math.min(1, caida / FUERTE.desde);
    const sx = v.x + w.z * R;
    const sz = v.z - w.x * R;
    const desl = Math.hypot(sx, sz);
    if (desl > 1e-6) {
      const alfa = 0.55;
      const dv = Math.min(s.roce * (1 + e) * caida, (s.agarre * desl * alfa) / (1 + alfa));
      const ix = (-sx / desl) * dv;
      const iz = (-sz / desl) * dv;
      v.x += ix; v.z += iz;
      w.z += ix / (alfa * R); w.x -= iz / (alfa * R);
    }
    v.x *= sigue; v.z *= sigue; v.y = caida * e;
    if (p.pica) { const k = p.pica * IRREGULAR.lado, vx = v.x; v.x += v.z * k; v.z -= vx * k; v.y *= 1 + IRREGULAR.alto * (1 - 2 * Math.abs(p.pica)); p.pica = 0; }
    if (p.muere) { v.y *= 1 - p.muere; p.muere = 0; }
    pos.x = x; pos.y = R; pos.z = z;
    if (caida > 0.3) hechos.push({ tipo: 'bote', x, z, t: t + u * PASO });
    else v.y = 0;
  }
  return hechos;
}
