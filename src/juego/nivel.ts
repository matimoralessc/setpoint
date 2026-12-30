import type { Superficie } from '../sim/pelota';
import { PISO_REAL } from './atributos';
import { calidad } from './jugadores';
import { REAL } from './puntos';

const MEJOR: Record<string, number> = { matias: 1.05, jugador10: 2.2, jugador11: 2.2, jugador17: 1.85, jugador14: 1.5, jugador20: 1.5, jugador21: 1.4, jugador18: 1.4, jugador15: 1.1 };
const VUELVE: Record<string, number> = { jugador113: 0.9, jugador118: 0.95, jugador117: 0.5, jugador115: 0.1, jugador116: 0, jugador23: 0, jugador16: 0.1 };
export const nivelBase = (id: string) => VUELVE[id] ?? REAL[id]?.nivel ?? MEJOR[id] ?? -2.1 + 1.9 * calidad(+id.slice(3) || 0);
export function enSuPiso(id: string, sup: Superficie) {
  const r = REAL[id]; if (r) return r.piso[sup]; const p = PISO_REAL[id]; if (!p) return 0; const k = { arcilla: 0, dura: 1, pasto: 2 } as const; return ((p[k[sup]] - (p[0] + p[1] + p[2]) / 3) / 100) * 4;
}
export const suerteDe = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const nivelNuevo = (id: string, suerte: number, debut: number, ano: number, turno: number) => -0.5 + 2.7 * suerteDe(`${suerte}|${id}|techo`) ** 1.6 - 1.3 * Math.exp((debut - ano) / 2.5) + (suerteDe(`${suerte}|${id}|${ano}|${turno >> 3}`) - 0.5) * 0.3;
const crece = (edad: number) => (edad < 20 ? 0.16 : edad < 22 ? 0.11 : edad < 24 ? 0.06 : edad < 29 ? 0 : edad < 32 ? -0.04 : edad < 35 ? -0.1 : -0.2), hecho = new Map<string, number>();
export function nivelEn(id: string, suerte: number, ano: number, turno: number) {
  const r = REAL[id]; if (!r) return nivelBase(id); const k = `${suerte}|${id}|${ano}`; let v = hecho.get(k);
  if (v === undefined) { v = nivelBase(id); for (let y = 2027; y <= ano; y++) v += crece(r.edad + y - 2027) * (y > 2027 ? 1 : 0.5) + (suerteDe(`${suerte}|${id}|${y}`) - 0.5) * (y > 2027 ? 0.45 : 0.3) + (y > 2027 ? (0.6 - v) * 0.04 : 0); if (hecho.size > 4000) hecho.clear(); hecho.set(k, v); }
  return v + (suerteDe(`${k}|${turno >> 3}`) - 0.5) * 0.3;
}
