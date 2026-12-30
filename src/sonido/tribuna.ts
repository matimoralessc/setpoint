import type { Motivo } from '../sim/arbitro';
import type { Sala } from './fabrica';

export interface Escena { fase: string; golpes: number; tension: number; clave: boolean; desde: number }
export interface Final { motivo: Motivo; golpes: number; clave: boolean; gane: boolean; quiebre: boolean; set: boolean; fin: boolean }
export interface Toque { n: string; vol: number; tras: number; dura: number; tono?: number; baja?: number }
const rampa = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BAJO_TECHO = ['roterdam', 'viena', 'paris', 'finales'], GRANDES = ['slam', 'mil', 'finales'], CHICOS = ['challenger', 'futuro'];
export const salaDe = (t: { id: string; cat: string } | undefined, grande: boolean): Sala => (!t ? (grande ? 'estadio' : 'club') : CHICOS.includes(t.cat) ? 'patio' : BAJO_TECHO.includes(t.id) ? 'techado' : GRANDES.includes(t.cat) ? 'estadio' : 'club');

export function clima(e: Escena): { calma: number; ansias: number; tarda: number } {
  const k = e.clave ? 1 : e.tension * 0.6;
  if (e.fase === 'saque') return { calma: 0.14, ansias: 0, tarda: 0.28 };
  if (e.fase === 'previo') { const u = rampa(0.3, 2.6, e.desde); return { calma: 0.85 - (0.52 + 0.14 * k) * u, ansias: 0.45 * k * (1 - u), tarda: 0.5 }; }
  if (e.fase === 'juego') { const u = rampa(2.5, 11, e.golpes + 2.5 * k); return { calma: 0.18 + 0.4 * u, ansias: u ** 1.25, tarda: 0.8 }; }
  const u = e.fase === 'fin' ? rampa(7, 26, e.desde) : 0; return { calma: 1 - 0.75 * u, ansias: (0.15 + 0.4 * k) * (1 - u), tarda: 0.6 };
}

export function reaccion(f: Final, azar: () => number): Toque[] {
  const bueno = f.motivo === 'Winner' || f.motivo === 'Ace', largo = rampa(5, 14, f.golpes), l: Toque[] = [], pon = (n: string, vol: number, tras: number, dura: number, tono = 1, baja?: number) => l.push({ n, vol, tras, dura, tono: tono * (0.97 + azar() * 0.06), baja });
  if (f.fin) { pon('publico-ooh', 0.8, 0, 2.2, 1.04); pon('ovacion-final', 1, 0.15, 8.4); pon('aplauso-largo', 0.8, 0.7, 7.4); return l; }
  if (f.motivo === 'Tocó al jugador') { pon('publico-risas', 0.6, 0.1, 2.2); return l; }
  const n = Math.min(1, 0.22 + 0.34 * +bueno + 0.4 * largo + 0.14 * rampa(12, 20, f.golpes) + (f.set ? 0.5 : f.quiebre ? 0.36 : f.clave ? 0.2 : 0) + 0.1 * +f.gane);
  if (bueno && (f.golpes > 3 || f.motivo === 'Ace' || f.clave)) pon('publico-ooh', 0.35 + 0.45 * n, 0.02, 1.5 + n * 0.7, 1.05);
  else if (!bueno && f.motivo !== 'Castigo') pon('publico-gasp', f.motivo === 'Doble falta' ? 0.55 : 0.28 + 0.42 * Math.max(largo, +f.clave), 0.05, 1.3, f.motivo === 'Doble falta' ? 0.8 : 0.9, f.motivo === 'Doble falta' ? 1500 : 2600);
  if (n > 0.72) pon('ovacion-final', 0.25 + 0.6 * (n - 0.5), 0.12, 2.2 + 2.6 * n);
  if (n > 0.42) pon(n > 0.6 ? 'aplauso-largo' : 'aplauso-corto', 0.4 + 0.5 * n, bueno ? 0.25 : 0.55, 2.2 + 2.4 * n); else pon('aplauso', 0.35 + 0.8 * n, bueno ? 0.2 : 0.6, 1.9);
  return l;
}
