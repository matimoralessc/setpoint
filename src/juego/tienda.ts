import type { Atributos, Mejora } from './atributos';
import { RAQUETA, type Marco } from './equipo';

export interface Cosa { id: string; nombre: string; texto: string; precio: number }
export const COSAS: Cosa[] = [
  { id: 'bandas', nombre: 'Bandas y cuerda de saltar', texto: 'Recuperas 1 de energía más por semana', precio: 150 },
  { id: 'zapatillas', nombre: 'Zapatillas para cada piso', texto: 'Más 1 en piernas', precio: 900 },
  { id: 'botas', nombre: 'Botas de compresión', texto: 'Recuperas 2 de energía más por semana', precio: 1500 },
  { id: 'reloj', nombre: 'Reloj con sensores', texto: 'Te lesionas un 20 % menos', precio: 2800 },
  { id: 'maquina', nombre: 'Máquina lanzapelotas', texto: 'Más 1 punto por semana de entrenamiento', precio: 4500 },
  { id: 'hielo', nombre: 'Tina de hielo', texto: 'Cada partido te cansa un 8 % menos', precio: 8000 },
  { id: 'video', nombre: 'Análisis de video', texto: 'Más 1 punto por cada partido', precio: 14000 },
  { id: 'gimnasio', nombre: 'Gimnasio propio', texto: 'Más 1 en resistencia y 1 punto por entrenar', precio: 45000 },
  { id: 'cancha', nombre: 'Cancha en casa', texto: 'Más 2 puntos por semana de entrenamiento', precio: 160000 },
  { id: 'frio', nombre: 'Cámara de frío', texto: 'Recuperas 3 de energía más por semana', precio: 320000 },
  { id: 'centro', nombre: 'Centro de entrenamiento', texto: 'Tu techo sube 1 en todo', precio: 900000 },
  { id: 'laboratorio', nombre: 'Laboratorio de golpes', texto: 'Más 3 puntos por semana de entrenamiento', precio: 2500000 },
  { id: 'avion', nombre: 'Avión privado', texto: 'Viajar te cansa la mitad', precio: 6000000 },
  { id: 'academia', nombre: 'Academia con tu nombre', texto: 'Te deja US$ 30.000 por semana', precio: 9000000 },
];
export const CALIDAD = [{ nombre: 'De serie', precio: 0, error: 1 }, { nombre: 'Profesional', precio: 1800, error: 0.975 }, { nombre: 'Hecha a medida', precio: 12000, error: 0.95 }];
export interface Cuerda { id: string; nombre: string; texto: string; precio: number; m: Marco }
export const CUERDAS: Cuerda[] = [
  { id: 'sintetica', nombre: 'Sintética', texto: 'Barata y pareja', precio: 12, m: { fuerza: 1, error: 1.02, efecto: 0.98, volea: 1 } },
  { id: 'poliester', nombre: 'Poliéster', texto: 'Más efecto y control', precio: 18, m: { fuerza: 0.99, error: 0.975, efecto: 1.07, volea: 1.03 } },
  { id: 'hibrida', nombre: 'Híbrida', texto: 'Un poco de todo', precio: 32, m: { fuerza: 1.006, error: 0.98, efecto: 1.04, volea: 0.98 } },
  { id: 'tripa', nombre: 'Tripa natural', texto: 'Más fuerza y mano en la red', precio: 45, m: { fuerza: 1.02, error: 0.99, efecto: 1, volea: 0.92 } },
];
export const KILOS = [20, 22, 24, 26, 28], MANO = 20, RAQUETAS = 3;
export const cuerdaDe = (id: string) => CUERDAS.find((x) => x.id === id) ?? CUERDAS[0];
export function armarRaqueta(id: string, nivel: number, cuerda: string, kilos: number, encordador: number, gastada: boolean): Marco {
  const r = RAQUETA.find((x) => x.id === id)?.m ?? { fuerza: 1, error: 1, efecto: 1, volea: 1 }, s = cuerdaDe(cuerda).m, floja = (24 - kilos) / 4;
  return { fuerza: r.fuerza * s.fuerza * (1 + 0.012 * floja), error: r.error * CALIDAD[nivel].error * s.error * (1 + 0.03 * floja) * (1 - 0.012 * encordador) * (gastada ? 1.05 : 1), efecto: r.efecto * s.efecto * (1 + 0.02 * floja), volea: r.volea * s.volea * (1 - 0.01 * floja) };
}
export interface Golpe { id: string; nombre: string; texto: string; pide: [keyof Atributos, number]; puntos: number; mejora: Partial<Record<Mejora, number>> }
export const GOLPES: Golpe[] = [
  { id: 'saque', nombre: 'Saque de oro', texto: 'Tu primer saque falla menos', pide: ['saque', 82], puntos: 45, mejora: { saque: 0.78 } },
  { id: 'derecha', nombre: 'Derecha demoledora', texto: 'La derecha sale más fuerte y segura', pide: ['derecha', 85], puntos: 50, mejora: { derecha: 0.82, fuerza: 1.03 } },
  { id: 'reves', nombre: 'Revés de acero', texto: 'El revés falla mucho menos', pide: ['reves', 84], puntos: 45, mejora: { reves: 0.78 } },
  { id: 'resto', nombre: 'Muro al resto', texto: 'Devuelves saques que otros no', pide: ['resto', 82], puntos: 45, mejora: { resto: 0.7, estirado: 0.85 } },
  { id: 'red', nombre: 'Dueño de la red', texto: 'Mejor volea y mejor subida', pide: ['volea', 78], puntos: 35, mejora: { volea: 0.72, subida: 0.75 } },
  { id: 'mano', nombre: 'Mano de seda', texto: 'Dejadas y globos más finos', pide: ['toque', 78], puntos: 35, mejora: { dejada: 0.6, globo: 0.7 } },
  { id: 'pulmon', nombre: 'Pulmón de hierro', texto: 'Te cansas menos en puntos largos', pide: ['fondo', 82], puntos: 40, mejora: { cansa: 0.62 } },
  { id: 'fria', nombre: 'Sangre fría', texto: 'No tiemblas en los puntos grandes', pide: ['mente', 82], puntos: 40, mejora: { presion: 0.6 } },
];
