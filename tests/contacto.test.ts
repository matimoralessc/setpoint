import { expect, it } from 'vitest';
import { Figura } from '../src/figura/figura'; import { GOLPES, contacto, type NombreGolpe } from '../src/figura/golpes';
// En el impacto las cuerdas tienen que estar donde esta la pelota.
it('la raqueta llega a la pelota en todos los golpes', () => {
  const mal: string[] = [];
  for (const g of Object.keys(GOLPES) as NombreGolpe[]) for (const dy of [0, -0.3, 0.2]) {
    if (dy && (g === 'saque' || g === 'smash')) continue;
    const f = new Figura({ altura: 1.85, zurdo: false, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), c = contacto(g), p = { x: -c[0], y: c[1] + dy, z: c[2] }, dt = 1 / 120; let t = GOLPES[g][0].t - 0.5;
    for (; t < -1e-6; t += dt) f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: t >= GOLPES[g][0].t ? g : undefined, t, punto: p, mira: p, salto: -1 }, dt);
    f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: g, t: 0, punto: p, mira: p, salto: -1 }, dt);
    const q = f.puntaRaqueta, d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d > 0.13) mal.push(`${g} dy ${dy}: ${d.toFixed(2)} m`);
  }
  expect(mal).toEqual([]);
});
