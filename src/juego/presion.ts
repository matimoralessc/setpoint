import type { Lado, Marcador } from '../sim/arbitro';

const MENTAL: Record<string, number> = { jugador3: 10, jugador10: 10, jugador11: 9, jugador1: 9, jugador2: 9, jugador14: 8, jugador17: 8, jugador15: 7, jugador21: 7, jugador18: 6, jugador16: 5 };
export const mental = (id: string) => MENTAL[id] ?? 7;

const PUNTO = 0.64, GAME = 0.8;
function gana(a: number, b: number, p: number, meta: number): number {
  if (a >= meta && a - b >= 2) return 1; if (b >= meta && b - a >= 2) return 0;
  if (a >= meta - 1 && b >= meta - 1) { const iguales = (p * p) / (p * p + (1 - p) * (1 - p)); return a === b ? iguales : a > b ? p + (1 - p) * iguales : p * iguales; }
  return p * gana(a + 1, b, p, meta) + (1 - p) * gana(a, b + 1, p, meta);
}
function set(ga: number, gb: number, saca: Lado, G: number): number {
  if (ga >= G && ga - gb >= 2) return 1; if (gb >= G && gb - ga >= 2) return 0;
  if (ga === G && gb === G) return 0.5; if (ga > G) return 1; if (gb > G) return 0;
  const p = saca === 0 ? GAME : 1 - GAME, r = saca ? 0 : 1;
  return p * set(ga + 1, gb, r, G) + (1 - p) * set(ga, gb + 1, r, G);
}
const partido = (a: number, b: number, n: number): number => (a >= n ? 1 : b >= n ? 0 : 0.5 * partido(a + 1, b, n) + 0.5 * partido(a, b + 1, n));

export function importancia(m: Marcador): number {
  if (m.ganador !== undefined) return 0;
  const [a, b] = m.puntos, s = m.sacador, x = s === 0 ? a : b, y = s === 0 ? b : a, r = (s ? 0 : 1) as Lado, G = m.formato.games, [ga, gb] = m.games, [sa, sb] = m.sets;
  const enSet = partido(sa + 1, sb, m.formato.sets) - partido(sa, sb + 1, m.formato.sets);
  if (m.tiebreak) return (gana(a + 1, b, 0.5, 7) - gana(a, b + 1, 0.5, 7)) * enSet;
  return (gana(x + 1, y, PUNTO, 4) - gana(x, y + 1, PUNTO, 4)) * (set(ga + 1, gb, r, G) - set(ga, gb + 1, r, G)) * enSet;
}
export const nervio = (imp: number, cabeza: number) => 1 + Math.min(1, imp / 0.35) * (0.15 - ((Math.max(5, Math.min(10, cabeza)) - 5) / 5) * 0.2);
