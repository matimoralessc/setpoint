import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Figura } from '../src/figura/figura';
import { DULCE, GOLPES, muestrear, VECTOR, type NombreGolpe } from '../src/figura/golpes';
// Compara las poses del juego con numeros medidos en estudios.
const RAD = 180 / Math.PI;
/** Centro de las cuerdas en el tiempo t, segun los cuadros clave. */
function centro(g: NombreGolpe, t: number) { const o = new Float64Array(VECTOR); muestrear(GOLPES[g], t, o); const l = Math.hypot(o[8], o[9], o[10]); return [0, 1, 2].map((i) => o[5 + i] + (o[8 + i] / l) * DULCE); }
/** Bajada en grados del centro de las cuerdas entre dos tiempos. */
function bajada(g: NombreGolpe, a: number, b: number) { const p = centro(g, a), q = centro(g, b); return Math.atan2(p[1] - q[1], Math.hypot(q[0] - p[0], q[2] - p[2])) * RAD; }
function brazo(g: NombreGolpe, t: number) {
  const f = new Figura({ altura: 1.85, zurdo: false, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' });
  for (let u = GOLPES[g][0].t - 0.4; u <= t + 1e-6; u += 1 / 240) f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: g, t: u, mira: { x: 0, y: 1, z: 20 }, salto: -1 }, 1 / 240);
  const W = (f as unknown as { W: Record<string, THREE.Quaternion> }).W, o = new Float64Array(VECTOR); muestrear(GOLPES[g], t, o);
  const u = new THREE.Vector3(0, -1, 0).applyQuaternion(W.homD), a = new THREE.Vector3(0, -1, 0).applyQuaternion(W.codD), ej = new THREE.Vector3(-o[8], o[9], o[10]);
  return { codo: 180 - u.angleTo(a) * RAD, raqueta: a.clone().negate().angleTo(ej) * RAD };
}
describe('poses contra estudios', () => {
  const k = (g: NombreGolpe, i: number) => GOLPES[g][i], cerca = (x: number, meta: number, tol: number) => { expect(x).toBeGreaterThan(meta - tol); expect(x).toBeLessThan(meta + tol); };
  it('cortado: baja 15 a 25 grados antes del impacto y mas despues, codo casi estirado (Elliott y Christmass)', () => {
    const a = bajada('cortado', -0.02, -0.005); cerca(a, 20, 7); expect(bajada('cortado', 0.005, 0.02)).toBeGreaterThan(a + 5);
    cerca(brazo('cortado', 0).codo, 170, 8); cerca(-k('cortado', 1).hom, 130, 6); cerca(-k('cortado', 3).hom, 100, 10);
  });
  it('volea: armado corto, codo y hombros medidos (Chao y otros; Katsumi y otros)', () => {
    const hom = (g: NombreGolpe, t: number) => { const o = new Float64Array(VECTOR); muestrear(GOLPES[g], t, o); return o[1]; };
    cerca(hom('voleaD', -0.13), 45.8, 3); cerca(hom('voleaD', 0), 30.4, 3); cerca(brazo('voleaD', 0).codo, 152, 10);
    cerca(-hom('voleaR', -0.14), 48.5, 3); cerca(-hom('voleaR', 0), 52.7, 3); cerca(brazo('voleaR', 0).codo, 160, 10);
  });
});
