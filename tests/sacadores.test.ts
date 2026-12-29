// La dificultad sale de los datos de cada jugador y vale para todos: el que saca fuerte cuesta quebrarlo, sobre todo en pasto, y cada uno es mas dificil donde mejor le va.
import { expect, it } from 'vitest';
import { canonero, nivelRival, Partido } from '../src/juego/partido'; import { enPiso, nivelDe } from '../src/juego/atributos'; import { INSCRITOS, JUGADORES } from '../src/juego/jugadores'; import { humano } from './humano'; import { pasos } from './cuerpo';
const LOS = [...JUGADORES, ...INSCRITOS], SUP = ['arcilla', 'dura', 'pasto'] as const;
it('el saque pesa mas en pasto que en cemento y arcilla, y mas en el que hace mas aces', () => {
  for (const f of LOS) { const [a, d, p] = SUP.map((s) => canonero(f, s, 'medio')); expect(p, f.id).toBeGreaterThanOrEqual(d); expect(d, f.id).toBeGreaterThanOrEqual(a); expect(p, f.id).toBeLessThanOrEqual(1); }
for (const f of LOS) for (const g of LOS) if (f.ace >= g.ace && nivelDe(f.id, 'saque') >= nivelDe(g.id, 'saque')) expect(canonero(f, 'pasto', 'medio')).toBeGreaterThanOrEqual(canonero(g, 'pasto', 'medio'));
});
it('todos se equivocan menos en su mejor piso, y mas nivel es mas dificil', () => {
  for (const f of LOS) { if (enPiso(f.id, 'pasto') > enPiso(f.id, 'dura')) expect(nivelRival('medio', f.id, undefined, 'pasto').error, f.id).toBeLessThanOrEqual(nivelRival('medio', f.id, undefined, 'dura').error);
    for (const s of SUP) { const e = (['facil', 'medio', 'dificil'] as const).map((n) => nivelRival(n, f.id, undefined, s).error); expect(e[1], f.id).toBeLessThan(e[0]); expect(e[2], f.id).toBeLessThan(e[1]); } }
});
it.each(['kyrgios', 'fritz', 'shelton'])('en Medio cuesta quebrarle a %s en Wimbledon, pero se puede', async (riv) => {
  await pasos(); let mios = 0, n = 0, saca = 0; const o = Partido.prototype.paso;
  Partido.prototype.paso = function (this: Partido) { if (this.fase === 'saque') saca = this.sacador; o.call(this); for (const s of this.sucesos) if (s.tipo === 'fallo' && s.fallo.tipo === 'punto' && saca === 1) { n++; if (s.fallo.para === 0) mios++; } };
  try { for (let i = 0; i < 5; i++) humano('medio', 'media', 'pasto', i * 7 + 1, 0.45, 0.04, undefined, {}, 'alcaraz', 0, [], riv, 'wimbledon'); } finally { Partido.prototype.paso = o; }
  const d = `${mios} de ${n}`; if (process.env.VER) process.stderr.write(`${riv} ${d}\n`); expect(mios / n, d).toBeLessThan(0.52); expect(mios / n, d).toBeGreaterThan(0.12);
}, 180000);
