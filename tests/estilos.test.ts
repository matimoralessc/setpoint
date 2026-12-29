import { expect, it } from 'vitest';
import { azar } from '../src/escena/texturas';
import { ficha, INSCRITOS, JUEGO, JUGADORES } from '../src/juego/jugadores';
import { Partido } from '../src/juego/partido';
import { PASO } from '../src/sim/pelota';
import { jugar } from './jugar';
it('cada estilo es de un jugador que existe', () => { const ids = new Set([...JUGADORES, ...INSCRITOS].map((j) => j.id)); expect(Object.keys(JUEGO).filter((k) => !ids.has(k))).toEqual([]); expect(JUGADORES.filter((j) => !JUEGO[j.id]).map((j) => j.id)).toEqual([]); });
it('Nadal pega casi todo de drive y termina con la raqueta sobre la cabeza; Djokovic no', { timeout: 60000 }, () => {
  const mira = (id: string) => { const n = { d: 0, g: 0, l: 0 }, P = Partido.prototype as any, o = P.golpear; P.golpear = function (l: number, p: unknown) { o.call(this, l, p); const j = this.j[l]; if (l === 0) { n.g++; if (j.golpe === 'drive') n.d++; if (j.lazo) n.l++; } }; try { jugar(id, 'zverev', 'arcilla', 'medio', 9); } finally { P.golpear = o; } return { drive: n.d / n.g, lazo: n.l / n.d }; };
  const n = mira('nadal'), d = mira('djokovic'); expect(n.drive).toBeGreaterThan(d.drive); expect(n.lazo).toBeGreaterThan(0.6); expect(d.lazo).toBeLessThan(0.15);
});
it('saque y volea: con la palanca adelante quien saca llega a la red, y hacia atras se cancela', () => {
  const z = (y2: number) => { const p = new Partido(ficha('federer'), ficha('djokovic'), 'pasto', { games: 6, sets: 3 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, [false, true], azar(3), 0) as any; let ini = 0, t1 = -1, min = 99;
    for (let i = 0; i < 12 / PASO; i++) { const m = p.mando; if (p.fase === 'previo') { m.boton = p.t - p.tFase > 1.4; ini = p.t; } else if (p.fase === 'saque') m.boton = p.t - ini < 1.3; else m.boton = false; if (p.fase === 'juego' && p.golpes && t1 < 0) t1 = p.t; const q = t1 < 0 ? -1 : p.t - t1; m.y = q < 0 ? 0 : q < 0.5 ? 1 : q < 0.7 ? y2 : 0; if (q > 0 && q < 2) { min = Math.min(min, Math.abs(p.j[0].z)); if (p.fase !== 'juego') break; } p.paso(); }
    return min; };
  expect(z(1)).toBeLessThan(z(-1) - 1);
});
