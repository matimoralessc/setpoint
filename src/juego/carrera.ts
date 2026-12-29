// Modo carrera: partes en los futuros, con golpes a medio hacer, y subes por el ranking del mundo. Sin pantalla.
// Los cortes, la curva de puntos a puesto y los puntos de mejora son estimados mios.
import { ATR, type Atributos } from './atributos';
import type { Ficha } from './jugadores';
export type Menor = 'challenger' | 'futuro';
export interface Carrera { notas: Atributos; /** Puntos de mejora sin gastar. */ xp: number; /** Hasta donde llegue en cada semana de este ano. */ hice: Record<string, string>; /** Mejor puesto del mundo. */ mejor: number }
export const INICIO: Atributos = { derecha: 62, reves: 54, saque: 60, resto: 54, volea: 54, slice: 50, toque: 52, piernas: 60, fondo: 56, mente: 55 };
export const TOPE = 99;
/** Puesto que hace falta para entrar. Santiago invita a los chilenos. */
export const CORTE = { slam: 110, mil: 70, quinientos: 90, doscientos: 150, finales: 8, challenger: 500, futuro: 9999 };
const CURVA: [puntos: number, puesto: number][] = [[0, 900], [3, 780], [16, 640], [25, 590], [60, 480], [120, 380], [200, 290], [300, 215], [450, 150], [600, 110], [800, 80], [1000, 60], [1300, 42], [1700, 28], [2500, 16], [3500, 9], [5000, 5], [7500, 3], [10000, 1]];
export function puestoDelMundo(puntos: number, entreLosMejores: number) {
  if (entreLosMejores === 1) return 1; let i = 1; while (i < CURVA.length - 1 && CURVA[i][0] < puntos) i++;
  const [a, x] = CURVA[i - 1], [b, y] = CURVA[i], u = Math.min(1, Math.max(0, (puntos - a) / (b - a))); return Math.max(entreLosMejores, Math.round(x + (y - x) * u));
}
export const costo = (n: number) => (n < 70 ? 1 : n < 80 ? 2 : n < 90 ? 3 : 4);
export function mejorar(c: Carrera, k: keyof Atributos) { const p = costo(c.notas[k]); if (c.notas[k] >= TOPE || c.xp < p) return false; c.xp -= p; c.notas[k]++; return true; }
/** Puntos en el circuito grande. El cuadro del juego parte en octavos, asi que perder ahi vale lo que una primera ronda. */
export const MIOS: Record<string, number[]> = { slam: [2000, 1200, 600, 200, 50], mil: [1000, 500, 220, 90, 25], quinientos: [500, 250, 110, 45, 15], doscientos: [250, 120, 50, 15], finales: [1500, 800, 400, 100] };
export const GANA: Record<string, number> = { futuro: 2, challenger: 3, doscientos: 5, quinientos: 5, mil: 6, slam: 8, finales: 8 };
export const nuevaCarrera = (): Carrera => ({ notas: { ...INICIO }, xp: 4, hice: {}, mejor: 900 });

const MIAS = { ...ATR.matias };
/** El partido lee las notas de `ATR`: en la carrera son las que llevas; fuera de ella vuelven las de siempre. */
export function ponerNotas(c?: Carrera) { Object.assign(ATR.matias, c?.notas ?? MIAS); }
/** Tu ficha con el fisico y el saque que dan tus notas de hoy. Con las notas de siempre queda igual a la original. */
export function fichaDeCarrera(f: Ficha, c: Carrera): Ficha {
  const n = c.notas, d = (k: keyof Atributos) => (n[k] - MIAS[k]) / 100, lim = (x: number) => Math.min(1, Math.max(0.2, x)), s = f.estilo;
  return { ...f, ace: Math.max(0.02, f.ace + 0.2 * d('saque')), primero: f.primero + 0.25 * d('saque'), gana1: f.gana1 + 0.3 * d('saque'), gana2: f.gana2 + 0.3 * d('saque'),
    estilo: { potencia: lim(s.potencia + 0.9 * d('derecha')), efecto: lim(s.efecto + 0.5 * d('derecha')), seguridad: lim(s.seguridad + 0.5 * (d('derecha') + d('reves'))), red: s.red, cortado: s.cortado, piernas: lim(s.piernas + 1.1 * d('piernas')) } };
}
