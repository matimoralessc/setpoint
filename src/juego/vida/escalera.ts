import type { Nivel } from '../partido';
import { faltan, torneo, type Temporada } from '../tour';

/** La dificultad de la Carrera. Parte segun el torneo y se acomoda sola a como juegas. 0 es facil, 1 medio y 2 dificil. */
export const ESCALERA = {
  futuro: 0.5, challenger: 0.55, grande: 0.8, /** Cuanto la corre lo que elegiste en Ajustes. */ elegida: { facil: -0.3, medio: 0, dificil: 0.4 } as Record<Nivel, number>,
  /** Y cuanto mas o menos que lo esperado te deja ganar. */ gusto: { facil: 0.1, medio: 0, dificil: -0.1 } as Record<Nivel, number>,
  baja: -0.5, sube: 0.35, /** Los primeros partidos aprende rapido y despues lento. */ rapido: 0.14, lento: 0.05, primeros: 8, /** Tira de vuelta al centro: el que juega mejor gana mas, no le toca siempre lo mismo. */ resorte: 0.3,
};
const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function manoDe(e: Temporada, elegida: Nivel) {
  const S = ESCALERA, parte = e.menor === 'futuro' ? S.futuro : e.menor === 'challenger' ? S.challenger : S.grande; return entre(parte + S.elegida[elegida] + (e.c?.vida?.escalera?.[0] ?? 0), 0, 2);
}
/** Despues de cada partido que jugaste tu. chance es lo que el juego esperaba; juegos, los tuyos y los suyos. */
export function acomodarMano(e: Temporada, elegida: Nivel, gane: boolean, chance: number, [a, b]: [number, number]) {
  const v = e.c?.vida; if (!v) return; const S = ESCALERA, [va, n] = v.escalera ?? [0, 0], pareja = 1 / (1 + Math.exp((0.5 - (a + 1) / (a + b + 2)) / 0.075));
  v.escalera = [Math.round(entre(va + (((gane ? 1 : 0) + pareja) / 2 - chance - S.gusto[elegida] - S.resorte * va) * (n < S.primeros ? S.rapido : S.lento), S.baja, S.sube) * 1000) / 1000, n + 1];
}

/** Cuantos puntos se juegan en Los momentos. Las primeras rondas van rapido y la final se juega con calma. */
export const PUNTOS_MOMENTOS = { final: 15, semifinal: 13, antes: 11 };
export const largoMomentos = (e: Temporada) => { const f = faltan(e); return f === 0 ? PUNTOS_MOMENTOS.final : f === 1 && torneo(e).cat !== 'finales' ? PUNTOS_MOMENTOS.semifinal : PUNTOS_MOMENTOS.antes; };

/** Lo que te demoras de verdad: el promedio de tus ultimos cinco partidos de ese modo, en minutos. Antes de eso, un calculo. entero es cuanto mas largo es el formato. */
export type Dura = 'momentos' | 'completo';
export function anotarMinutos(e: Temporada, modo: Dura, seg: number, entero = 1) { const v = e.c?.vida; if (!v || seg < 20) return; const l = ((v.tarda ??= {})[modo] ??= []); l.push(Math.round(seg / entero)); if (l.length > 5) l.shift(); }
export function minutosDe(e: Temporada, modo: Dura, calculo: number, entero = 1) { const l = e.c?.vida?.tarda?.[modo]; return Math.max(2, Math.round((l?.length ? (l.reduce((s, x) => s + x, 0) / l.length) * entero : calculo) / 60)); }
