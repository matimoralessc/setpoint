import { ATR, type Atributos } from './atributos';
import type { Ficha } from './jugadores';
export interface Carrera { quien: string; notas: Atributos; xp: number }
export const INICIO: Atributos = { derecha: 62, reves: 54, saque: 60, resto: 54, volea: 54, slice: 50, toque: 52, piernas: 60, fondo: 56, mente: 55 };
export const TOPE = 99;
export const costo = (n: number) => (n < 70 ? 1 : n < 80 ? 2 : n < 90 ? 3 : 4);
export function mejorar(c: Carrera, k: keyof Atributos) { const p = costo(c.notas[k]); if (c.notas[k] >= TOPE || c.xp < p) return false; c.xp -= p; c.notas[k]++; return true; }
export const GANA: Record<string, number> = { futuro: 2, challenger: 3, doscientos: 5, quinientos: 5, mil: 6, slam: 8, finales: 8 };
const BASE: Record<string, Atributos> = Object.fromEntries(Object.entries(ATR).map(([id, n]) => [id, { ...n }]));
export const nuevaCarrera = (quien: string): Carrera => ({ quien, notas: { ...(quien === 'matias' ? INICIO : BASE[quien]) }, xp: 4 });
const PESO: Atributos = { derecha: 1.3, reves: 1.1, saque: 1.5, resto: 1.2, volea: 0.5, slice: 0.4, toque: 0.5, piernas: 1.2, fondo: 1, mente: 1.1 }, CLAVES = Object.keys(PESO) as (keyof Atributos)[], TOTAL = CLAVES.reduce((s, k) => s + PESO[k], 0);
const media = (n: Atributos) => CLAVES.reduce((s, k) => s + n[k] * PESO[k], 0) / TOTAL;
export const crecio = (c: Carrera) => 0.115 * (media(c.notas) - media(BASE[c.quien]));

let puesto = '';
export function ponerNotas(c?: Carrera) { if (puesto) Object.assign(ATR[puesto], BASE[puesto]); puesto = c?.quien ?? ''; if (c) Object.assign(ATR[c.quien], c.notas); }
export function fichaDeCarrera(f: Ficha, c: Carrera): Ficha {
  const n = c.notas, b = BASE[c.quien], d = (k: keyof Atributos) => (n[k] - b[k]) / 100, lim = (x: number) => Math.min(1, Math.max(0.2, x)), s = f.estilo;
  return { ...f, ace: Math.max(0.02, f.ace + 0.2 * d('saque')), primero: f.primero + 0.25 * d('saque'), gana1: f.gana1 + 0.3 * d('saque'), gana2: f.gana2 + 0.3 * d('saque'),
    estilo: { potencia: lim(s.potencia + 0.9 * d('derecha')), efecto: lim(s.efecto + 0.5 * d('derecha')), seguridad: lim(s.seguridad + 0.5 * (d('derecha') + d('reves'))), red: s.red, cortado: s.cortado, piernas: lim(s.piernas + 1.1 * d('piernas')) } };
}
