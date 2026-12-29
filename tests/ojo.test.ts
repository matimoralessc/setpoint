// La huella y la regla del ojo de halcon dicen lo mismo que el arbitro.
import { expect, it } from 'vitest';
import { huella } from '../src/escena/ojo';
import { lineaSaque, lineaSingles } from '../src/sim/arbitro';
import { ANCHO_SINGLES, LARGO_MEDIO, LINEA_SAQUE } from '../src/sim/medidas';
it('la regla mide justo el margen y termina en el borde de afuera de la linea', () => {
  let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3000; i++) {
    const g = az() * 6.283, dx = Math.sin(g), dz = Math.cos(g), sx = az() < 0.5 ? -1 : 1, saque = az() < 0.4, lado = az() < 0.5, e = (az() - 0.5) * 0.2, sg = az() < 0.5 ? -1 : 1;
    const x = saque ? sx * (lado ? ANCHO_SINGLES + e : 1 + az() * 2) : sg * (lado ? ANCHO_SINGLES + e : az() * 3), z = sg * (saque ? (lado ? 3 : LINEA_SAQUE + e) : lado ? 5 : LARGO_MEDIO + e), l = saque ? lineaSaque(x, z, sx) : lineaSingles(x, z), h = huella(x, z, dx, dz, 1.9, l);
    expect(Math.hypot(h.borde[0] - h.linea[0], h.borde[1] - h.linea[1])).toBeCloseTo(Math.abs(l.m), 6);
    expect(l.nx ? Math.abs(h.linea[0]) : Math.abs(h.linea[1])).toBeCloseTo(l.nx ? ANCHO_SINGLES : saque ? LINEA_SAQUE : LARGO_MEDIO, 5);
    // el borde es de verdad el punto de la elipse mas metido en la cancha
    for (let k = 0; k < 24; k++) { const t = (k / 24) * 6.283, px = h.x + dx * h.a * Math.cos(t) + dz * h.b * Math.sin(t), pz = h.z + dz * h.a * Math.cos(t) - dx * h.b * Math.sin(t); expect((px - h.borde[0]) * l.nx + (pz - h.borde[1]) * l.nz).toBeGreaterThan(-1e-9); }
  }
});
