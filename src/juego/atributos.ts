import type { Superficie } from '../sim/pelota';
import { FILAS, notas } from './inscritos';

export interface Atributos { derecha: number; reves: number; saque: number; resto: number; volea: number; slice: number; toque: number; piernas: number; fondo: number; mente: number }
export const NOMBRE_ATR: Record<keyof Atributos, string> = { derecha: 'Derecha', reves: 'Revés', saque: 'Saque', resto: 'Resto', volea: 'Volea', slice: 'Slice', toque: 'Toque', piernas: 'Piernas', fondo: 'Resistencia', mente: 'Mente' };
const a = (derecha: number, reves: number, saque: number, resto: number, volea: number, slice: number, toque: number, piernas: number, fondo: number, mente: number): Atributos => ({ derecha, reves, saque, resto, volea, slice, toque, piernas, fondo, mente });
export const ATR: Record<string, Atributos> = {
  matias: a(84, 74, 82, 74, 74, 66, 70, 82, 78, 80), jugador1: a(97, 88, 82, 93, 88, 78, 98, 98, 90, 91), jugador2: a(97, 96, 90, 95, 76, 68, 74, 91, 86, 93),
  jugador3: a(90, 97, 86, 99, 78, 74, 88, 94, 95, 99), jugador4: a(80, 92, 94, 83, 66, 66, 66, 80, 88, 78), jugador5: a(76, 91, 88, 92, 60, 68, 66, 87, 90, 80),
  jugador6: a(80, 90, 74, 80, 78, 93, 94, 86, 82, 74), jugador7: a(89, 70, 95, 68, 84, 66, 72, 83, 84, 82), jugador8: a(88, 84, 95, 72, 66, 62, 62, 72, 80, 82),
  jugador9: a(91, 70, 86, 68, 86, 74, 76, 82, 80, 72), jugador10: a(99, 87, 78, 95, 87, 76, 86, 95, 100, 99), jugador11: a(97, 87, 96, 82, 95, 98, 97, 90, 83, 90),
  jugador12: a(94, 82, 80, 76, 72, 60, 68, 83, 76, 82), jugador13: a(80, 80, 72, 93, 84, 72, 74, 99, 94, 85), jugador14: a(99, 76, 90, 76, 70, 74, 66, 68, 74, 90),
  jugador15: a(98, 72, 82, 72, 66, 82, 66, 77, 78, 79), jugador16: a(88, 82, 97, 64, 86, 74, 95, 72, 60, 66), jugador17: a(80, 94, 82, 95, 83, 88, 92, 93, 94, 88),
  jugador18: a(87, 93, 74, 88, 82, 70, 96, 88, 72, 74), jugador19: a(92, 72, 82, 74, 62, 64, 66, 85, 88, 80), jugador20: a(95, 91, 82, 78, 68, 88, 72, 90, 91, 80),
  jugador21: a(90, 97, 86, 72, 68, 86, 70, 72, 82, 89), jugador22: a(80, 76, 84, 72, 76, 76, 91, 78, 74, 74), jugador23: a(90, 74, 91, 64, 70, 60, 64, 64, 68, 70), jugador24: a(85, 82, 68, 79, 58, 62, 66, 82, 85, 73),
};
export const PISO_REAL: Record<string, [number, number, number]> = {
  jugador1: [83.6, 79.6, 89.7], jugador2: [75.5, 80.8, 78.3], jugador3: [80.4, 84, 85.6], jugador4: [74.1, 70.6, 68.4], jugador5: [56.7, 73.3, 67.1], jugador6: [65.1, 54.4, 62.1],
  jugador7: [55.3, 65.3, 58.1], jugador8: [56.1, 62.6, 67.1], jugador9: [73.7, 62.5, 53.3], jugador10: [89.8, 77.4, 78.4], jugador11: [75.7, 83, 86.9], jugador13: [53.9, 65.5, 65.7],
  jugador17: [66, 73.4, 78.5], jugador19: [73.6, 54.5, 38.5], jugador21: [61.5, 60.8, 49.3],
  jugador12: [58.5, 60.6, 45.5], jugador14: [67.9, 72.1, 69], jugador15: [67.9, 60.8, 62.9], jugador16: [58.7, 64.3, 62.5],
  jugador18: [68.9, 67.2, 40], jugador20: [68.5, 58.3, 45.5], jugador22: [54.5, 48.3, 47.1], jugador23: [53.3, 39.5, 50], jugador24: [58, 40, 47.6],
};
const LUGAR: Record<Superficie, 0 | 1 | 2> = { arcilla: 0, dura: 1, pasto: 2 };
for (const f of FILAS) ATR[f[0]] = notas(f);
const COMPARADO: Record<string, [number, number, number]> = Object.fromEntries(FILAS.map((f) => [f[0], [66 + f[13], 66 + f[14], 66 + f[15]]]));
export const enPiso = (id: string, s: Superficie) => Math.max(-1, Math.min(1, (((PISO_REAL[id] ?? COMPARADO[id])?.[LUGAR[s]] ?? 65) - 66) / 22));
export const CASA: Record<string, Record<string, number>> = {
  rolandgarros: { jugador10: 0.3, jugador3: 0.2, jugador1: 0.3 }, usopen: { jugador7: 0.85, jugador11: 0.4, jugador3: 0.4, jugador1: 0.4, jugador8: 0.4, jugador14: 0.4 },
  australia: { jugador3: 0.5, jugador11: 0.5, jugador2: 0.5, jugador13: 0.45, jugador16: 0.45 }, wimbledon: { jugador11: 1, jugador3: 0.7, jugador1: 0.5, jugador17: 0.6, jugador16: 0.6 },
  montecarlo: { jugador10: 0.2 }, barcelona: { jugador10: 0.2, jugador1: 0.4 }, madrid: { jugador1: 0.3 }, roma: { jugador10: 0.1, jugador6: 0.4, jugador2: 0.4 }, finales: { jugador2: 0.5, jugador3: 0.4, jugador11: 0.4 },
  santiago: { jugador24: 0.5, jugador22: 0.5, jugador23: 0.5, jugador15: 0.5, jugador18: 0.5 }, rio: { jugador12: 0.5 }, paris: { jugador3: 0.4 },
};
export const enCasa = (id: string, sede?: string) => (sede && CASA[sede]?.[id]) || 0;
export const nivelDe = (id: string, k: keyof Atributos) => Math.max(-1, Math.min(1, ((ATR[id]?.[k] ?? 75) - 75) / 25));

export type Mejora = 'cansa' | 'estirado' | 'resto' | 'derecha' | 'reves' | 'cortado' | 'dejada' | 'globo' | 'volea' | 'saque' | 'segundo' | 'passing' | 'presion' | 'corriendo' | 'subida' | 'fuerza';
export interface Habilidad { nombre: string; texto: string; mejora: Partial<Record<Mejora, number>> }
const h = (nombre: string, texto: string, mejora: Habilidad['mejora']): Habilidad => ({ nombre, texto, mejora });
export const HABILIDAD: Record<string, Habilidad> = {
  matias: h('Hambre de red', 'Define mejor adentro de la cancha y su primer saque falla menos', { saque: 0.8, derecha: 0.88 }),
  jugador10: h('Nunca se rinde', 'Casi no se cansa y devuelve bolas imposibles', { cansa: 0.3, estirado: 0.6, passing: 0.75 }),
  jugador3: h('Muro al resto', 'Devuelve el saque como nadie y no tiembla en los puntos grandes', { resto: 0.5, presion: 0.3, estirado: 0.8 }),
  jugador1: h('Corre y dejada', 'Llega a todo y su dejada sale casi siempre', { dejada: 0.5, corriendo: 0.5, estirado: 0.8 }),
  jugador11: h('Slice de seda', 'Su cortado casi no falla y volea con una mano suave', { cortado: 0.45, volea: 0.7, saque: 0.85 }),
  jugador2: h('Pelota pesada', 'Pega igual de fuerte por los dos lados', { derecha: 0.85, reves: 0.8, fuerza: 1.04 }),
  jugador4: h('Primer saque', 'Mete el primer saque y lo aprovecha', { saque: 0.65, reves: 0.88 }),
  jugador5: h('Pulpo', 'Resta desde muy atrás y saca todo', { resto: 0.7, estirado: 0.75 }),
  jugador6: h('Muñeca', 'Mezcla cortados y dejadas para romper el ritmo', { cortado: 0.6, dejada: 0.65 }),
  jugador7: h('Cañón zurdo', 'Saca muy fuerte y no baja la fuerza con el segundo', { saque: 0.75, segundo: 0.6, fuerza: 1.03 }),
  jugador8: h('Saque y derecha', 'Domina los puntos cortos detrás del saque', { saque: 0.68, derecha: 0.88 }),
  jugador9: h('Ataque completo', 'Su derecha abre la cancha para cerrar en la red', { derecha: 0.85, subida: 0.75, volea: 0.8 }),
  jugador12: h('Martillo', 'Su derecha a la carrera sale igual de fuerte', { derecha: 0.85, corriendo: 0.7, fuerza: 1.05 }),
  jugador13: h('Rayo', 'El más rápido: casi nunca llega estirado', { corriendo: 0.45, estirado: 0.7, resto: 0.8 }),
  jugador14: h('Derecha demoledora', 'La derecha plana más dura de todas', { derecha: 0.75, fuerza: 1.08 }),
  jugador15: h('Derecha de piedra', 'Se corre y revienta la derecha', { derecha: 0.78, fuerza: 1.07 }),
  jugador16: h('Showman', 'Saque enorme y mano de mago, pero se desconecta', { saque: 0.6, dejada: 0.6, presion: 1.3 }),
  jugador17: h('Globo y contragolpe', 'Pasa y levanta globos cuando subes', { globo: 0.45, passing: 0.65, resto: 0.75 }),
  jugador18: h('Mano de zurdo', 'Toma la pelota temprano y encuentra ángulos raros', { reves: 0.8, dejada: 0.65, resto: 0.85 }),
  jugador19: h('Derecha pesada', 'Mucho efecto con la derecha desde el fondo', { derecha: 0.78, cansa: 0.75 }),
  jugador20: h('Todo al palo', 'Pega a fondo por los dos lados sin cansarse', { reves: 0.82, cansa: 0.65, fuerza: 1.04 }),
  jugador21: h('Revés de acero', 'El revés a una mano que atraviesa la cancha', { reves: 0.68, presion: 0.7, fuerza: 1.04 }),
  jugador22: h('Zurda de seda', 'Dejadas y ángulos que nadie espera', { dejada: 0.55, saque: 0.85 }),
  jugador23: h('Torre', 'Saque y derecha desde arriba', { saque: 0.7, fuerza: 1.04 }),
  jugador24: h('Gladiador de arcilla', 'Aguanta los puntos largos', { cansa: 0.6, derecha: 0.9 }),
};
export const mejora = (id: string, k: Mejora) => HABILIDAD[id]?.mejora[k] ?? 1;
for (let i = 0; i < 16; i++) ATR[`inv${i}`] = Object.fromEntries((Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).map((k, n) => [k, Math.round(52 + 0.85 * i + ((i * 5 + n * 7) % 11) * 0.5)])) as unknown as Atributos;

export const clase = (id: string) => { const a = ATR[id]; if (!a || id.startsWith('inv')) return 0; return (2 * a.derecha + 2 * a.reves + 1.5 * a.saque + 1.5 * a.resto + a.piernas + 1.5 * a.fondo + 1.5 * a.mente + 0.5 * a.volea + 0.25 * a.slice + 0.25 * a.toque) / 12; };
