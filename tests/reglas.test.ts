import { describe, expect, it } from 'vitest';
import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { agachado, GLOBO, incomoda, NIVEL, Partido, riesgo, tranquilo, type Gesto } from '../src/juego/partido';
import { PASO } from '../src/sim/pelota';
import { resolver } from '../src/juego/tiro';
import { humano } from './humano';

describe('la red como en la realidad', () => {
  it('una volea comoda no se castiga; estirado, bajo la red o apurado, si', () => {
    expect(incomoda(0.2, 1.3, 14, 1, 0)).toBeLessThan(0.05);
    for (const x of [incomoda(1, 1.3, 14, 1, 0), incomoda(0.2, 0.35, 14, 1, 0), incomoda(0.2, 1.3, 30, 5.5, 0)]) expect(x).toBeGreaterThan(0.5);
  });
  it('con un ataque flojo el rival esta tranquilo para el passing; con uno a la esquina, no', () => {
    expect(tranquilo(1, 0, 11)).toBeGreaterThan(0.9); expect(tranquilo(4, 0.3, 17)).toBeLessThan(0.1);
  });
});
it('apuntar a la linea es mas arriesgado que al medio', () => { expect(riesgo(1)).toBe(1); expect(riesgo(3.75)).toBeGreaterThan(1.5); });
it('cada nivel es mas duro que el anterior', () => { const l = [NIVEL.facil, NIVEL.medio, NIVEL.dificil]; for (let i = 1; i < 3; i++) { expect(l[i].error).toBeLessThan(l[i - 1].error); expect(l[i].vel).toBeGreaterThan(l[i - 1].vel); expect(l[i].aprende).toBeGreaterThan(l[i - 1].aprende); } });
it('la deslizada es corta y poco frecuente', () => {
  const l: number[] = []; let golpes = 0;
  for (const [k, a] of ['nadal', 'alcaraz', 'ruud'].entries()) { const p = new Partido(ficha(a), ficha('djokovic'), 'arcilla', { games: 4, sets: 1 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, [true, true], azar(k + 4)), d = [0, 0];
    for (let i = 0; i < 260 / PASO && p.fase !== 'fin'; i++) { p.paso(); for (const s of p.sucesos.splice(0)) if (s.tipo === 'golpe') golpes++; p.j.forEach((j, q) => { if (j.desl > 0.35) d[q] += Math.hypot(j.vx, j.vz) * PASO; else if (d[q]) { l.push(d[q]); d[q] = 0; } }); } }
  l.sort((a, b) => a - b); const d = JSON.stringify([l.length, golpes, l[l.length >> 1], l.at(-1)]); expect(l.length, d).toBeGreaterThan(2); expect(l.length / golpes, d).toBeLessThan(0.14); expect(l[l.length >> 1], d).toBeLessThan(1.6); expect(l.at(-1), d).toBeLessThan(2.2);
});
it('el globo comodo pasa a menos de 7 metros de alto, y si se suelta bien casi siempre queda adentro', () => {
  const { c } = humano('medio', 'media', 'dura', 5, 0.45, 0.02, 'globo' as Gesto); expect((c.motivosEnContra.Fuera ?? 0) / c.golpes, JSON.stringify(c)).toBeLessThan(0.16);
  const r = resolver({ x: 0, y: 1, z: 12 }, { x: 0, z: -GLOBO.fondo, rapidez: 20, efecto: 60, margen: 0, elev: GLOBO.bajo + 0.3 * (GLOBO.alto - GLOBO.bajo) }), pico = 1 + (Math.sin(r.elev) * r.rapidez) ** 2 / 19.62; expect(pico).toBeLessThan(7); expect(pico).toBeGreaterThan(3.8);
});
it('el plano sirve a la altura de la cintura y no a la rodilla', () => { expect(agachado(0.9)).toBe(0); expect(agachado(0.4)).toBeGreaterThan(0.9); });
it('nadie se desliza al restar ni corriendo hacia adelante', () => {
  for (const [k, sup] of (['arcilla', 'dura', 'pasto'] as const).entries()) { const p = new Partido(ficha('nadal'), ficha('alcaraz'), sup, { games: 4, sets: 1 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, [true, true], azar(k + 9)), an = [-9, -9];
    for (let i = 0; i < 200 / PASO && p.fase !== 'fin'; i++) { p.paso(); p.sucesos.length = 0; p.j.forEach((j, q) => { if (j.desliza !== an[q] && j.desliza > p.t) { expect(p.golpes).toBeGreaterThan(1); expect(Math.abs(j.vx)).toBeGreaterThan(Math.abs(j.vz)); } an[q] = j.desliza; }); } }
});
