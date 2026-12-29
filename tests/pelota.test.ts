import { describe, expect, it } from 'vitest';
import { alturaRed, POSTE_X } from '../src/sim/medidas';
import { avanzar, PASO, type Hecho, type Pelota, type Superficie } from '../src/sim/pelota';

const lanzar = (pos: number[], vel: number[], giro = [0, 0, 0]): Pelota => ({
  pos: { x: pos[0], y: pos[1], z: pos[2] },
  vel: { x: vel[0], y: vel[1], z: vel[2] },
  giro: { x: giro[0], y: giro[1], z: giro[2] },
});
function simular(p: Pelota, sup: Superficie = 'dura', seg = 3) {
  const h: Hecho[] = [];
  for (let i = 0; i < seg / PASO; i++) h.push(...avanzar(p, sup, i * PASO));
  return h;
}
function trasBote(sup: Superficie) {
  const p = lanzar([0, 1, 5], [0, 0, -25]);
  p.pos.z = -1; // ya paso la red
  while (!avanzar(p, sup).some((h) => h.tipo === 'bote'));
  return p.vel;
}

describe('red', () => {
  it('mide 0,914 al centro y 1,07 en los postes', () => {
    expect(alturaRed(0)).toBeCloseTo(0.914);
    expect(alturaRed(POSTE_X)).toBeCloseTo(1.07);
    expect(alturaRed(POSTE_X + 0.1)).toBeUndefined();
  });
  it('un saque de 60 m/s bajo no la atraviesa', () => {
    const p = lanzar([0, 0.7, 5], [0, 0, -60]);
    expect(simular(p)[0].tipo).toBe('red');
    expect(p.pos.z).toBeGreaterThan(0);
  });
  it('una pelota alta pasa sin tocarla', () => {
    const h = simular(lanzar([0, 1, 11], [0, 6, -22]), 'dura', 1.5);
    expect(h.some((e) => e.tipo === 'red')).toBe(false);
    expect(h[0].tipo === 'bote' && h[0].z < 0).toBe(true);
  });
});

describe('efecto y bote', () => {
  it('el topspin cae antes y el cortado despues', () => {
    const bote = (g: number) => {
      const h = simular(lanzar([0, 1, 11], [0, 6, -25], [g, 0, 0]), 'dura', 2.5)[0];
      return h.tipo === 'bote' ? h.z : NaN;
    };
    expect(bote(-250)).toBeGreaterThan(bote(0));
    expect(bote(200)).toBeLessThan(bote(0));
  });
  it('la arcilla bota mas alto y mas lento que la dura, y la dura que el pasto', () => {
    const [a, d, p] = (['arcilla', 'dura', 'pasto'] as const).map(trasBote);
    expect(a.y).toBeGreaterThan(d.y);
    expect(d.y).toBeGreaterThan(p.y);
    expect(-a.z).toBeLessThan(-d.z);
    expect(-d.z).toBeLessThan(-p.z);
  });
});
