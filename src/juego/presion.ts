import type { Lado, Marcador } from '../sim/arbitro';

/** Cabeza de cada jugador, de 1 a 10 (documento de logica, tabla de atributos sugeridos). Quien no sale en la tabla juega con 7. */
const MENTAL: Record<string, number> = { djokovic: 10, nadal: 10, federer: 9, alcaraz: 9, sinner: 9, delpotro: 8, murray: 8, gonzalez: 7, wawrinka: 7, rios: 6, kyrgios: 5 };
export const mental = (id: string) => MENTAL[id] ?? 7;

// Probabilidades tipicas del circuito: punto y game ganados por el que saca.
const PUNTO = 0.64, GAME = 0.8;
/** Gana el game el que tiene a puntos contra b, si gana cada punto con probabilidad p. `meta` es 4 en un game y 7 en un tie-break. */
function gana(a: number, b: number, p: number, meta: number): number {
  if (a >= meta && a - b >= 2) return 1; if (b >= meta && b - a >= 2) return 0;
  if (a >= meta - 1 && b >= meta - 1) { const iguales = (p * p) / (p * p + (1 - p) * (1 - p)); return a === b ? iguales : a > b ? p + (1 - p) * iguales : p * iguales; }
  return p * gana(a + 1, b, p, meta) + (1 - p) * gana(a, b + 1, p, meta);
}
/** Gana el set el jugador 0, con ga a gb y `saca` al saque. */
function set(ga: number, gb: number, saca: Lado, G: number): number {
  if (ga >= G && ga - gb >= 2) return 1; if (gb >= G && gb - ga >= 2) return 0;
  if (ga === G && gb === G) return 0.5; if (ga > G) return 1; if (gb > G) return 0;
  const p = saca === 0 ? GAME : 1 - GAME, r = saca ? 0 : 1;
  return p * set(ga + 1, gb, r, G) + (1 - p) * set(ga, gb + 1, r, G);
}
const partido = (a: number, b: number, n: number): number => (a >= n ? 1 : b >= n ? 0 : 0.5 * partido(a + 1, b, n) + 0.5 * partido(a, b + 1, n));

/** Cuanto cambia la probabilidad de ganar el partido segun quien gane este punto: 0 (da lo mismo) a 1 (lo decide). */
export function importancia(m: Marcador): number {
  if (m.ganador !== undefined) return 0;
  const [a, b] = m.puntos, s = m.sacador, x = s === 0 ? a : b, y = s === 0 ? b : a, r = (s ? 0 : 1) as Lado, G = m.formato.games, [ga, gb] = m.games, [sa, sb] = m.sets;
  const enSet = partido(sa + 1, sb, m.formato.sets) - partido(sa, sb + 1, m.formato.sets);
  if (m.tiebreak) return (gana(a + 1, b, 0.5, 7) - gana(a, b + 1, 0.5, 7)) * enSet;
  return (gana(x + 1, y, PUNTO, 4) - gana(x, y + 1, PUNTO, 4)) * (set(ga + 1, gb, r, G) - set(ga, gb + 1, r, G)) * enSet;
}
/** Multiplica el error: hasta 1,15 para una cabeza de 5 en el punto mas grande, y hasta 0,95 para una de 10. Chico a proposito. */
export const nervio = (imp: number, cabeza: number) => 1 + Math.min(1, imp / 0.35) * (0.15 - ((Math.max(5, Math.min(10, cabeza)) - 5) / 5) * 0.2);
