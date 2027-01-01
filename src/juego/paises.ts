import type { Superficie } from '../sim/pelota';
import { casaDe, ciudadDe, COPA } from './calendario';
import { borrar, escribir, leer, segura } from './guardado';
import { RETIRADOS } from './inscritos';
import { ficha } from './jugadores';
import { enSuPiso, nivelBase } from './nivel';
import { ORDEN } from './puntos';
import { existe, inventar, type Partida, type Temporada } from './tour';

export interface Punto extends Partida { a2?: string; b2?: string }
export interface Llave { a: string; b: string; g?: string; partidos: Punto[]; sup?: Superficie }
export interface Copa { v: 2; pais: string; leyendas: boolean; semilla: number; games: number; sets: number; rondas: Llave[][]; elige?: string; pareja?: string[] }
const CLAVE = 'setpoint-paises', RONDA = [4, 2, 1], GANA = 3;
export const PISOS: Superficie[] = ['arcilla', 'dura', 'pasto'];
export const PUNTOS: { dia: number; de?: [a: number, b: number] }[] = [{ dia: 1, de: [0, 1] }, { dia: 1, de: [1, 0] }, { dia: 2 }, { dia: 3, de: [0, 0] }, { dia: 3, de: [1, 1] }];
export function equipo(pais: string, leyendas: boolean) { return ['matias', ...ORDEN, ...(leyendas ? RETIRADOS : [])].filter((id) => ficha(id).pais === pais).sort((a, b) => nivelBase(b) - nivelBase(a)).slice(0, 4); }
const fuerza = (pais: string, l: boolean) => { const e = equipo(pais, l); return [0, 0, 1, 1, 2].reduce((s, i) => s + (e[i] ? nivelBase(e[i]) : nivelBase(e[1])), 0) / 5; };
export const paises = (leyendas: boolean) => [...new Set(['matias', ...ORDEN, ...(leyendas ? RETIRADOS : [])].map((id) => ficha(id).pais))].filter((p) => equipo(p, leyendas).length > 1).sort((a, b) => fuerza(b, leyendas) - fuerza(a, leyendas));
const azar = (c: Copa) => { c.semilla = (Math.imul(c.semilla, 48271) >>> 0) % 2147483647 || 7; return c.semilla / 2147483647; };
const llave = (a: string, b: string): Llave => ({ a, b, partidos: [] });
export function crearCopa(pais: string, leyendas: boolean, games: number, sets: number, semilla = Math.floor(Math.random() * 2 ** 30) + 1): Copa {
  const c: Copa = { v: 2, pais, leyendas, semilla, games, sets, rondas: [] }; for (let i = 0; i < 5; i++) azar(c); const ocho = [pais, ...paises(leyendas).filter((p) => p !== pais).slice(0, 7)].sort((a, b) => fuerza(b, leyendas) - fuerza(a, leyendas));
  const resto = ocho.slice(2).map((p) => [azar(c), p] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]); c.rondas.push([llave(ocho[0], resto[0]), llave(resto[1], resto[2]), llave(resto[3], resto[4]), llave(resto[5], ocho[1])]); return c;
}
export const miLlave = (c: Copa) => c.rondas.at(-1)!.find((l) => l.a === c.pais || l.b === c.pais);
export const rivalDe = (c: Copa, l: Llave) => (l.a === c.pais ? l.b : l.a);
export const cuenta = (l: Llave): [number, number] => [0, 1].map((k) => l.partidos.filter((p) => p.g === (k ? p.b : p.a)).length) as [number, number];
export const miCuenta = (c: Copa, l: Llave): [mia: number, suya: number] => { const [a, b] = cuenta(l); return l.a === c.pais ? [a, b] : [b, a]; };
const mejorPiso = (pais: string, l: boolean) => PISOS.map((s) => [equipo(pais, l).slice(0, 3).reduce((t, id) => t + enSuPiso(id, s), 0), s] as const).sort((a, b) => b[0] - a[0])[0][1];
export function sede(c: Copa, l: Llave): { sup: Superficie; donde: string; elijo: boolean; pais: string; ciudad: string } {
  const r = c.rondas.length, mia = l.a === c.pais || l.b === c.pais, local = r > 2 ? '' : !mia ? l.a : r > 1 ? rivalDe(c, l) : c.pais;
  const sup = l.sup ?? (local ? mejorPiso(local, c.leyendas) : 'dura'), casa = casaDe(local, sup); return { sup, donde: !local ? 'en sede neutral' : local === c.pais ? 'en casa' : 'de visita', elijo: local === c.pais && !l.partidos.length, pais: local, ciudad: !local ? 'Bolonia' : casa ? ciudadDe(casa) : '' };
}
export function elegirPiso(c: Copa, s: Superficie) { const l = miLlave(c); if (l && sede(c, l).elijo) l.sup = s; }
const enCancha = (id: string, s: Superficie) => nivelBase(id) + enSuPiso(id, s), mejores = (pais: string, c: Copa, s: Superficie) => equipo(pais, c.leyendas).sort((a, b) => enCancha(b, s) - enCancha(a, s));
const yaJugaron = (l: Llave, dia: number) => l.partidos.filter((p, i) => PUNTOS[i].dia === dia && !p.a2).flatMap((p) => [p.a, p.b]);
const nomina = (pais: string, lado: 0 | 1, c: Copa, l: Llave, k: number) => { const m = mejores(pais, c, sede(c, l).sup), t = PUNTOS[k].de, ya = yaJugaron(l, PUNTOS[k].dia); return t ? [ya.includes(m[t[lado]]) ? m.find((id) => !ya.includes(id)) ?? m[0] : m[t[lado]]] : m.slice(0, 2); };
const lado = (c: Copa, l: Llave) => (l.a === c.pais ? 0 : 1);
export const rivales = (c: Copa, l: Llave, k = l.partidos.length) => nomina(rivalDe(c, l), (1 - lado(c, l)) as 0 | 1, c, l, k);
export const esDobles = (l: Llave) => !l.g && !PUNTOS[l.partidos.length].de;
export function disponibles(c: Copa, l: Llave) {
  const e = equipo(c.pais, c.leyendas); if (esDobles(l)) return e; const ya = yaJugaron(l, PUNTOS[l.partidos.length].dia); return e.filter((id) => !ya.includes(id));
}
export function misHombres(c: Copa, l: Llave): string[] {
  const d = disponibles(c, l), m = mejores(c.pais, c, sede(c, l).sup).filter((id) => d.includes(id)); if (esDobles(l)) return c.pareja?.length === 2 && c.pareja[0] !== c.pareja[1] && c.pareja.every((id) => d.includes(id)) ? c.pareja : m.slice(0, 2);
  const titular = nomina(c.pais, lado(c, l), c, l, l.partidos.length)[0]; return [c.elige && d.includes(c.elige) ? c.elige : d.includes(titular) ? titular : m[0]];
}
export function elegirHombre(c: Copa, l: Llave, id: string) { if (!esDobles(l)) { c.elige = id; return; } const p = misHombres(c, l); if (!p.includes(id)) c.pareja = [p[1], id]; }
export function chanceDobles(mios: string[], suyos: string[], s: Superficie) { const f = (p: string[]) => p.reduce((t, id) => t + enCancha(id, s), 0) / p.length; return 1 / (1 + Math.exp(-0.9 * (f(mios) - f(suyos)))); }

export function partido(c: Copa, a: string, b: string, l: Llave, alAnotar?: (gane: boolean, marcador: string) => void): Temporada {
  const s = sede(c, l), n = RONDA[c.rondas.length - 1], [x, y] = miCuenta(c, l), fin = n === 1 && x === 2 && y === 2, va = !x && !y ? '' : x === y ? `van ${x} a ${y}` : x > y ? `ganas ${x} a ${y}` : `pierdes ${x} a ${y}`;
  return { v: 2, s: true, yo: a, ano: 2027, n: 0, semilla: c.semilla, suerte: c.semilla, games: c.games, sets: c.sets, antes: {}, ahora: {}, puestos: {}, hice: {}, ganados: 0, perdidos: 0, titulos: [], mejor: 9999, historia: [],
    copa: { ...COPA, sup: s.sup, pais: s.pais, lugar: s.ciudad }, ronda: [`punto ${l.partidos.length + 1} de ${PUNTOS.length}`, va].filter(Boolean).join(', '), cuadro: [Array.from({ length: n === 1 && !fin ? 2 : n }, (_, i) => (i ? { a: '', b: '' } : { a, b }))], alAnotar };
}
function simular(c: Copa, l: Llave, x: string[], y: string[]): Punto {
  const p: Punto = { a: x[0], b: y[0] }, s = sede(c, l).sup; if (x[1] && y[1]) { const q = chanceDobles(x, y, s), gana = azar(c) < q; p.a2 = x[1]; p.b2 = y[1]; p.marcador = inventar(partido(c, p.a, p.b, l), p, gana ? p.a : p.b, q); } else p.marcador = inventar(partido(c, p.a, p.b, l), p); return p;
}
function anotar(c: Copa, l: Llave, p: Punto) { l.sup ??= sede(c, l).sup; l.partidos.push(p); c.elige = c.pareja = undefined; azar(c); const [a, b] = cuenta(l); if (a >= GANA) l.g = l.a; else if (b >= GANA) l.g = l.b; }
function jugarLlave(c: Copa, l: Llave) { while (!l.g) { const k = l.partidos.length; anotar(c, l, simular(c, l, nomina(l.a, 0, c, l, k), nomina(l.b, 1, c, l, k))); } }
const terminar = (c: Copa, l: Llave) => { if (l.g) c.rondas.at(-1)!.forEach((x) => jugarLlave(c, x)); };
export function anotarPunto(c: Copa, mio: string, gane: boolean, marcador: string) {
  const l = miLlave(c); if (!l || l.g || esDobles(l)) return; const el = rivales(c, l)[0]; anotar(c, l, { ...(lado(c, l) ? { a: el, b: mio } : { a: mio, b: el }), g: gane ? mio : el, marcador }); terminar(c, l);
}
export function simularPunto(c: Copa) { const l = miLlave(c); if (!l || l.g) return; const yo = misHombres(c, l), el = rivales(c, l); anotar(c, l, lado(c, l) ? simular(c, l, el, yo) : simular(c, l, yo, el)); terminar(c, l); }
export function duelo(c: Copa): Temporada | undefined { const l = miLlave(c); if (!l || l.g || esDobles(l)) return undefined; const yo = misHombres(c, l)[0]; return partido(c, yo, rivales(c, l)[0], l, (gane, m) => { anotarPunto(c, yo, gane, m); guardarCopa(c); }); }
export function fondo(c: Copa): Temporada | undefined { const l = miLlave(c); return l && partido(c, equipo(c.pais, c.leyendas)[0], equipo(rivalDe(c, l), c.leyendas)[0], l); }
export function avanzar(c: Copa) {
  do { const r = c.rondas.at(-1)!; if (r.length === 1) return; r.forEach((x) => jugarLlave(c, x)); c.rondas.push(Array.from({ length: r.length / 2 }, (_, i) => llave(r[i * 2].g!, r[i * 2 + 1].g!))); if (miLlave(c)) return; c.rondas.at(-1)!.forEach((x) => jugarLlave(c, x)); } while (c.rondas.at(-1)!.length > 1);
}
export const campeon = (c: Copa) => (c.rondas.at(-1)!.length === 1 ? c.rondas.at(-1)![0].g : undefined);
const buena = (l: Llave) => Array.isArray(l?.partidos) && l.partidos.length <= PUNTOS.length && l.partidos.every((p) => existe(p.a) && existe(p.b) && (!p.a2 || existe(p.a2)) && (!p.b2 || existe(p.b2)));
export const cargarCopa = () => segura(CLAVE, (): Copa | undefined => {
  const c = leer(CLAVE); if ((c?.v !== 1 && c?.v !== 2) || !Array.isArray(c.rondas) || !c.rondas.length || !c.rondas.flat().every(buena) || equipo(c.pais, c.leyendas).length < 2) return undefined; return { ...c, v: 2 };
}, (c) => { const l = miLlave(c); campeon(c); return l && !l.g && !esDobles(l) && misHombres(c, l); }, true);
export const guardarCopa = (c: Copa) => escribir(CLAVE, c), borrarCopa = () => borrar(CLAVE);
