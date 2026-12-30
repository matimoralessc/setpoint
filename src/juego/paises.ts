import { COPA } from './calendario';
import { borrar, escribir, leer } from './guardado';
import { RETIRADOS } from './inscritos';
import { ficha } from './jugadores';
import { enSuPiso, nivelBase } from './nivel';
import { ORDEN } from './puntos';
import { existe, inventar, nombreRonda, type Partida, type Temporada } from './tour';
import type { Superficie } from '../sim/pelota';

export interface Llave { a: string; b: string; g?: string; partidos: Partida[] }
export interface Copa { v: 1; pais: string; leyendas: boolean; semilla: number; games: number; sets: number; rondas: Llave[][]; elige?: string }
const CLAVE = 'setpoint-paises', TURNO = [1, 0, 2], PISOS: Superficie[] = ['arcilla', 'dura', 'pasto'];
export function equipo(pais: string, leyendas: boolean) { return ['matias', ...ORDEN, ...(leyendas ? RETIRADOS : [])].filter((id) => ficha(id).pais === pais).sort((a, b) => nivelBase(b) - nivelBase(a)).slice(0, 4); }
const fuerza = (pais: string, l: boolean) => { const e = equipo(pais, l); return [0, 1, 2].reduce((s, i) => s + (e[i] ? nivelBase(e[i]) : nivelBase(e[0]) - 0.6), 0) / 3; };
export const paises = (leyendas: boolean) => [...new Set(['matias', ...ORDEN, ...(leyendas ? RETIRADOS : [])].map((id) => ficha(id).pais))].filter((p) => equipo(p, leyendas).length > 1).sort((a, b) => fuerza(b, leyendas) - fuerza(a, leyendas));
const azar = (c: Copa) => { c.semilla = (Math.imul(c.semilla, 48271) >>> 0) % 2147483647 || 7; return c.semilla / 2147483647; };
const llave = (a: string, b: string): Llave => ({ a, b, partidos: [] });
export function crearCopa(pais: string, leyendas: boolean, games: number, sets: number, semilla = Math.floor(Math.random() * 2 ** 30) + 1): Copa {
  const c: Copa = { v: 1, pais, leyendas, semilla, games, sets, rondas: [] }; for (let i = 0; i < 5; i++) azar(c); const ocho = [pais, ...paises(leyendas).filter((p) => p !== pais).slice(0, 7)].sort((a, b) => fuerza(b, leyendas) - fuerza(a, leyendas));
  const resto = ocho.slice(2).map((p) => [azar(c), p] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]); c.rondas.push([llave(ocho[0], resto[0]), llave(resto[1], resto[2]), llave(resto[3], resto[4]), llave(resto[5], ocho[1])]); return c;
}
export const miLlave = (c: Copa) => c.rondas.at(-1)!.find((l) => l.a === c.pais || l.b === c.pais);
export const rivalDe = (c: Copa, l: Llave) => (l.a === c.pais ? l.b : l.a);
export const cuenta = (l: Llave): [number, number] => [0, 1].map((k) => l.partidos.filter((p) => p.g === (k ? p.b : p.a)).length) as [number, number];
const mejorPiso = (pais: string, l: boolean) => PISOS.map((s) => [equipo(pais, l).slice(0, 3).reduce((t, id) => t + enSuPiso(id, s), 0), s] as const).sort((a, b) => b[0] - a[0])[0][1];
export function sede(c: Copa, l = miLlave(c)!): { sup: Superficie; donde: string } { const r = c.rondas.length; return r > 2 ? { sup: 'dura', donde: 'en sede neutral' } : r > 1 ? { sup: mejorPiso(rivalDe(c, l), c.leyendas), donde: 'de visita' } : { sup: mejorPiso(c.pais, c.leyendas), donde: 'en casa' }; }
const quien = (pais: string, k: number, c: Copa) => { const e = equipo(pais, c.leyendas); return e[TURNO[k]] ?? e[0]; };
export const suHombre = (c: Copa, l: Llave, k = l.partidos.length) => quien(rivalDe(c, l), k, c);
export function disponibles(c: Copa, l: Llave) { const e = equipo(c.pais, c.leyendas), ya = l.partidos.flatMap((p) => [p.a, p.b]), q = e.filter((id) => !ya.includes(id)); return q.length ? q : e; }
export const miHombre = (c: Copa, l: Llave) => { const d = disponibles(c, l); return c.elige && d.includes(c.elige) ? c.elige : d[l.partidos.length ? 0 : Math.min(1, d.length - 1)]; };
const RONDA = [4, 2, 1];
export function partido(c: Copa, a: string, b: string, l: Llave, alAnotar?: (gane: boolean, marcador: string) => void): Temporada {
  const n = RONDA[c.rondas.length - 1], fin = n === 1 && Math.max(...cuenta(l)) === 1;
  return { v: 2, s: true, yo: a, ano: 2027, n: 0, semilla: c.semilla, suerte: c.semilla, games: c.games, sets: c.sets, antes: {}, ahora: {}, puestos: {}, hice: {}, ganados: 0, perdidos: 0, titulos: [], mejor: 9999, historia: [],
    copa: { ...COPA, sup: l.a === c.pais || l.b === c.pais ? sede(c, l).sup : 'dura' }, ronda: `${nombreRonda(n)}, partido ${l.partidos.length + 1}`, cuadro: [Array.from({ length: n === 1 && !fin ? 2 : n }, (_, i) => (i ? { a: '', b: '' } : { a, b }))], alAnotar };
}
function jugarLlave(c: Copa, l: Llave) { while (!l.g) { const k = l.partidos.length, p: Partida = { a: quien(l.a, k, c), b: quien(l.b, k, c) }, e = partido(c, p.a, p.b, l); p.marcador = inventar(e, p); azar(c); l.partidos.push(p); cerrar(l); } }
function cerrar(l: Llave) { const [a, b] = cuenta(l); if (a > 1) l.g = l.a; else if (b > 1) l.g = l.b; }
export function anotarDuelo(c: Copa, mio: string, gane: boolean, marcador: string) {
  const l = miLlave(c); if (!l || l.g) return; const el = suHombre(c, l), p: Partida = l.a === c.pais ? { a: mio, b: el } : { a: el, b: mio }; p.g = gane ? mio : el; p.marcador = marcador; l.partidos.push(p); c.elige = undefined; azar(c); cerrar(l); if (l.g) c.rondas.at(-1)!.forEach((x) => jugarLlave(c, x));
}
export function duelo(c: Copa): Temporada | undefined { const l = miLlave(c); if (!l || l.g) return undefined; const yo = miHombre(c, l); return partido(c, yo, suHombre(c, l), l, (gane, m) => { anotarDuelo(c, yo, gane, m); guardarCopa(c); }); }
export function simularDuelo(c: Copa) { const l = miLlave(c); if (!l || l.g) return; const yo = miHombre(c, l), e = partido(c, yo, suHombre(c, l), l), p = e.cuadro![0][0], m = inventar(e, p); anotarDuelo(c, yo, p.g === yo, m); }
export function avanzar(c: Copa) {
  do { const r = c.rondas.at(-1)!; if (r.length === 1) return; r.forEach((x) => jugarLlave(c, x)); c.rondas.push(Array.from({ length: r.length / 2 }, (_, i) => llave(r[i * 2].g!, r[i * 2 + 1].g!))); if (miLlave(c)) return; c.rondas.at(-1)!.forEach((x) => jugarLlave(c, x)); } while (c.rondas.at(-1)!.length > 1);
}
export const campeon = (c: Copa) => (c.rondas.at(-1)!.length === 1 ? c.rondas.at(-1)![0].g : undefined);
export function cargarCopa(): Copa | undefined { const c = leer(CLAVE) as Copa | undefined; return c?.v === 1 && Array.isArray(c.rondas) && c.rondas.length && equipo(c.pais, c.leyendas).length > 1 && c.rondas.flat().every((l) => l.partidos.every((p) => existe(p.a) && existe(p.b))) ? c : undefined; }
export const guardarCopa = (c: Copa) => escribir(CLAVE, c), borrarCopa = () => borrar(CLAVE);
