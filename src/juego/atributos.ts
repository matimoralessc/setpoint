import type { Superficie } from '../sim/pelota';
import { FILAS, notas } from './inscritos';

// Las cualidades de cada tenista, de 0 a 100, y su habilidad especial. Todo esto cambia el juego: lo usa `partido.ts`.
// Los porcentajes por superficie de `PISO_REAL` son datos (tennis-db.com, carrera ATP, consultado en diciembre de 2026).
// Las notas son criterio mio, apoyado en esos datos, en los games ganados al resto (ATP) y en como juega cada uno.
export interface Atributos { derecha: number; reves: number; saque: number; resto: number; volea: number; slice: number; toque: number; piernas: number; fondo: number; mente: number }
export const NOMBRE_ATR: Record<keyof Atributos, string> = { derecha: 'Derecha', reves: 'Revés', saque: 'Saque', resto: 'Resto', volea: 'Volea', slice: 'Slice', toque: 'Toque', piernas: 'Piernas', fondo: 'Resistencia', mente: 'Mente' };
const a = (derecha: number, reves: number, saque: number, resto: number, volea: number, slice: number, toque: number, piernas: number, fondo: number, mente: number): Atributos => ({ derecha, reves, saque, resto, volea, slice, toque, piernas, fondo, mente });
export const ATR: Record<string, Atributos> = {
  //            der rev saq res vol sli toq pie fon men
  matias: a(84, 74, 82, 74, 74, 66, 70, 82, 78, 80), alcaraz: a(97, 88, 82, 93, 88, 78, 98, 98, 90, 91), sinner: a(97, 96, 90, 95, 76, 68, 74, 91, 86, 93),
  djokovic: a(90, 97, 86, 99, 78, 74, 82, 94, 95, 99), zverev: a(80, 92, 94, 83, 66, 66, 66, 80, 88, 78), medvedev: a(76, 91, 88, 92, 60, 68, 66, 87, 90, 80),
  musetti: a(80, 90, 74, 80, 78, 93, 94, 86, 82, 74), shelton: a(89, 70, 95, 68, 84, 66, 72, 83, 84, 82), fritz: a(88, 84, 95, 72, 66, 62, 62, 72, 80, 82),
  tsitsipas: a(91, 70, 86, 68, 86, 74, 76, 82, 80, 72), nadal: a(99, 87, 78, 95, 87, 76, 86, 95, 100, 99), federer: a(97, 87, 96, 82, 95, 98, 97, 90, 83, 90),
  fonseca: a(94, 82, 80, 76, 72, 60, 68, 83, 76, 82), deminaur: a(80, 80, 72, 93, 84, 72, 74, 99, 94, 85), delpotro: a(99, 76, 90, 76, 70, 74, 66, 68, 74, 90),
  gonzalez: a(98, 72, 82, 72, 66, 82, 66, 77, 78, 79), kyrgios: a(88, 82, 97, 64, 86, 74, 95, 72, 60, 66), murray: a(80, 94, 82, 95, 83, 88, 92, 93, 94, 88),
  rios: a(87, 93, 74, 88, 82, 70, 96, 88, 72, 74), ruud: a(92, 72, 82, 74, 62, 64, 66, 85, 88, 80), thiem: a(95, 91, 82, 78, 68, 88, 72, 90, 91, 80),
  wawrinka: a(90, 97, 86, 72, 68, 86, 70, 72, 82, 89), tabilo: a(80, 76, 84, 72, 76, 76, 91, 78, 74, 74), jarry: a(90, 74, 91, 64, 70, 60, 64, 64, 68, 70), garin: a(85, 82, 68, 79, 58, 62, 66, 82, 85, 73),
};
/** Porcentaje de partidos ganados en su carrera: arcilla, cemento y pasto. Matias no juega el circuito: para el todos los pisos son normales. */
export const PISO_REAL: Record<string, [number, number, number]> = {
  alcaraz: [83.6, 79.6, 89.7], sinner: [75.5, 80.8, 78.3], djokovic: [80.4, 84, 85.6], zverev: [74.1, 70.6, 68.4], medvedev: [56.7, 73.3, 67.1], musetti: [65.1, 54.4, 62.1],
  shelton: [55.3, 65.3, 58.1], fritz: [56.1, 62.6, 67.1], tsitsipas: [73.7, 62.5, 53.3], nadal: [89.8, 77.4, 78.4], federer: [75.7, 83, 86.9], deminaur: [53.9, 65.5, 65.7],
  murray: [66, 73.4, 78.5], ruud: [73.6, 54.5, 38.5], wawrinka: [61.5, 60.8, 49.3],
  fonseca: [58.5, 60.6, 45.5], delpotro: [67.9, 72.1, 69], gonzalez: [67.9, 60.8, 62.9], kyrgios: [58.7, 64.3, 62.5],
  rios: [68.9, 67.2, 40], thiem: [68.5, 58.3, 45.5], tabilo: [54.5, 48.3, 47.1], jarry: [53.3, 39.5, 50], garin: [58, 40, 47.6],
};
const LUGAR: Record<Superficie, 0 | 1 | 2> = { arcilla: 0, dura: 1, pasto: 2 };
for (const f of FILAS) ATR[f[0]] = notas(f);
/** A los inscritos de los Grand Slams les cuenta cuanto mejor o peor les va en ese piso que en los otros. */
const COMPARADO: Record<string, [number, number, number]> = Object.fromEntries(FILAS.map((f) => [f[0], [66 + f[13], 66 + f[14], 66 + f[15]]]));
/** Que tan comodo esta en un piso: -1 le cuesta mucho, 0 normal, 1 casi invencible. */
export const enPiso = (id: string, s: Superficie) => Math.max(-1, Math.min(1, (((PISO_REAL[id] ?? COMPARADO[id])?.[LUGAR[s]] ?? 65) - 66) / 22));
/** Donde cada uno se agranda, 0 a 1: su historia en ese torneo o la gente a favor. Nadal gano 14 veces Roland Garros; Djokovic, 10 Australia; Federer, 8 Wimbledon. El resto, estimado. Nadal lleva poco porque en arcilla su propio juego ya lo hace casi invencible. */
export const CASA: Record<string, Record<string, number>> = {
  rolandgarros: { nadal: 0.3, djokovic: 0.2, alcaraz: 0.3 }, usopen: { shelton: 0.85, federer: 0.4, djokovic: 0.4, alcaraz: 0.4, fritz: 0.4, delpotro: 0.4 },
  australia: { djokovic: 0.5, federer: 0.5, sinner: 0.5, deminaur: 0.45, kyrgios: 0.45 }, wimbledon: { federer: 1, djokovic: 0.7, alcaraz: 0.5, murray: 0.6, kyrgios: 0.6 },
  montecarlo: { nadal: 0.2 }, barcelona: { nadal: 0.2, alcaraz: 0.4 }, madrid: { alcaraz: 0.3 }, roma: { nadal: 0.1, musetti: 0.4, sinner: 0.4 }, finales: { sinner: 0.5, djokovic: 0.4, federer: 0.4 },
  santiago: { garin: 0.5, tabilo: 0.5, jarry: 0.5, gonzalez: 0.5, rios: 0.5 }, rio: { fonseca: 0.5 }, paris: { djokovic: 0.4 },
};
export const enCasa = (id: string, sede?: string) => (sede && CASA[sede]?.[id]) || 0;
/** De 50 a 100 pasa a -1..1: 75 es lo normal del circuito. */
export const nivelDe = (id: string, k: keyof Atributos) => Math.max(-1, Math.min(1, ((ATR[id]?.[k] ?? 75) - 75) / 25));

/** Donde pesa una habilidad. Es cuanto se multiplica el error o el castigo: menos de 1 ayuda. `cansa` es el cansancio y `estirado`, llegar lejos. */
export type Mejora = 'cansa' | 'estirado' | 'resto' | 'derecha' | 'reves' | 'cortado' | 'dejada' | 'globo' | 'volea' | 'saque' | 'segundo' | 'passing' | 'presion' | 'corriendo' | 'subida' | 'fuerza';
export interface Habilidad { nombre: string; texto: string; mejora: Partial<Record<Mejora, number>> }
const h = (nombre: string, texto: string, mejora: Habilidad['mejora']): Habilidad => ({ nombre, texto, mejora });
export const HABILIDAD: Record<string, Habilidad> = {
  matias: h('Hambre de red', 'Define mejor adentro de la cancha y su primer saque falla menos', { saque: 0.8, derecha: 0.88 }),
  nadal: h('Nunca se rinde', 'Casi no se cansa y devuelve bolas imposibles', { cansa: 0.3, estirado: 0.6, passing: 0.75 }),
  djokovic: h('Muro al resto', 'Devuelve el saque como nadie y no tiembla en los puntos grandes', { resto: 0.5, presion: 0.3, estirado: 0.8 }),
  alcaraz: h('Corre y dejada', 'Llega a todo y su dejada sale casi siempre', { dejada: 0.5, corriendo: 0.5, estirado: 0.8 }),
  federer: h('Slice de seda', 'Su cortado casi no falla y volea con una mano suave', { cortado: 0.45, volea: 0.7, saque: 0.85 }),
  sinner: h('Pelota pesada', 'Pega igual de fuerte por los dos lados', { derecha: 0.85, reves: 0.8, fuerza: 1.04 }),
  zverev: h('Primer saque', 'Mete el primer saque y lo aprovecha', { saque: 0.65, reves: 0.88 }),
  medvedev: h('Pulpo', 'Resta desde muy atrás y saca todo', { resto: 0.7, estirado: 0.75 }),
  musetti: h('Muñeca', 'Mezcla cortados y dejadas para romper el ritmo', { cortado: 0.6, dejada: 0.65 }),
  shelton: h('Cañón zurdo', 'Saca muy fuerte y no baja la fuerza con el segundo', { saque: 0.75, segundo: 0.6, fuerza: 1.03 }),
  fritz: h('Saque y derecha', 'Domina los puntos cortos detrás del saque', { saque: 0.68, derecha: 0.88 }),
  tsitsipas: h('Ataque completo', 'Su derecha abre la cancha para cerrar en la red', { derecha: 0.85, subida: 0.75, volea: 0.8 }),
  fonseca: h('Martillo', 'Su derecha a la carrera sale igual de fuerte', { derecha: 0.85, corriendo: 0.7, fuerza: 1.05 }),
  deminaur: h('Demonio veloz', 'El más rápido: casi nunca llega estirado', { corriendo: 0.45, estirado: 0.7, resto: 0.8 }),
  delpotro: h('Derecha de Tandil', 'La derecha plana más dura de todas', { derecha: 0.75, fuerza: 1.08 }),
  gonzalez: h('Mano de piedra', 'Se corre y revienta la derecha', { derecha: 0.78, fuerza: 1.07 }),
  kyrgios: h('Showman', 'Saque enorme y mano de mago, pero se desconecta', { saque: 0.6, dejada: 0.6, presion: 1.3 }),
  murray: h('Globo y contragolpe', 'Pasa y levanta globos cuando subes', { globo: 0.45, passing: 0.65, resto: 0.75 }),
  rios: h('Mano de zurdo', 'Toma la pelota temprano y encuentra ángulos raros', { reves: 0.8, dejada: 0.65, resto: 0.85 }),
  ruud: h('Derecha pesada', 'Mucho efecto con la derecha desde el fondo', { derecha: 0.78, cansa: 0.75 }),
  thiem: h('Todo al palo', 'Pega a fondo por los dos lados sin cansarse', { reves: 0.82, cansa: 0.65, fuerza: 1.04 }),
  wawrinka: h('Stanimal', 'El revés a una mano que atraviesa la cancha', { reves: 0.68, presion: 0.7, fuerza: 1.04 }),
  tabilo: h('Zurda de seda', 'Dejadas y ángulos que nadie espera', { dejada: 0.55, saque: 0.85 }),
  jarry: h('Torre', 'Saque y derecha desde arriba', { saque: 0.7, fuerza: 1.04 }),
  garin: h('Gladiador de arcilla', 'Aguanta los puntos largos', { cansa: 0.6, derecha: 0.9 }),
};
export const mejora = (id: string, k: Mejora) => HABILIDAD[id]?.mejora[k] ?? 1;
// Los inventados de los torneos chicos: de 52 a 70 segun el nivel, con altos y bajos propios.
for (let i = 0; i < 16; i++) ATR[`inv${i}`] = Object.fromEntries((Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).map((k, n) => [k, Math.round(52 + 0.85 * i + ((i * 5 + n * 7) % 11) * 0.5)])) as unknown as Atributos;

/** Que tan bueno es en total, de 0 a 100: los golpes de fondo pesan mas que la volea o el toque. Quien no tiene notas (los inventados) da 0. */
export const clase = (id: string) => { const a = ATR[id]; if (!a || id.startsWith('inv')) return 0; return (2 * a.derecha + 2 * a.reves + 1.5 * a.saque + 1.5 * a.resto + a.piernas + 1.5 * a.fondo + 1.5 * a.mente + 0.5 * a.volea + 0.25 * a.slice + 0.25 * a.toque) / 12; };
