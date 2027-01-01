import type { Marcador } from '../sim/arbitro';
import type { Stats } from '../juego/stats';
import type { Quien, Trato } from './encuentro';

/** Lo que va quedando de un partido en línea, visto por quien lo guarda. */
export interface Medio { t: Trato; m: Marcador; seg: boolean; s: [Stats, Stats] }
/** Un partido a medias, con la sala y el lugar que tenía, para poder volver. */
export interface Pendiente extends Medio { el: Quien; c: string; yo: string; cu: number }
interface Resultado { id: string; cu: number; gane: boolean; sets: [number, number][] }
export interface Rival { n: string; g: number; p: number; u: Resultado[] }

const YO = 'setpoint-yo', HISTORIAL = 'setpoint-duelos', PENDIENTE = 'setpoint-pendiente', DURA = 3 * 864e5, LARGO = 12;
export const FRASES = ['¡Buena!', '¡Vamos!', 'Jajaja', '¡Uy!', 'Perdón', '¡Buen partido!'];
const lee = <T>(k: string): T | undefined => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? undefined; } catch { return undefined; } };
const pon = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
export const nuevaId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
const esId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{12,40}$/.test(x);

/** Solo letras, números y espacios: el nombre llega del otro teléfono y se escribe en la pantalla. */
export const limpiaNombre = (x: unknown) => String(x ?? '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trimStart().slice(0, LARGO);
const entero = (x: unknown) => Math.max(0, Math.min(999, Math.trunc(Number(x)) || 0)), par = (x: unknown): [number, number] => [entero((x as number[])?.[0]), entero((x as number[])?.[1])];
export const limpiaMarcador = (m: Marcador): Marcador => ({ ...m, puntos: par(m.puntos), games: par(m.games), sets: par(m.sets), cerrados: (Array.isArray(m.cerrados) ? m.cerrados : []).slice(0, 5).map((c) => ({ games: par(c.games), ...(c.tb ? { tb: par(c.tb) } : {}) })), sacador: m.sacador ? 1 : 0, primeroTB: m.primeroTB ? 1 : 0, campo0: m.campo0 === -1 ? -1 : 1, ganador: m.ganador === undefined ? undefined : m.ganador ? 1 : 0 });
export const limpiaQuien = (q: Quien): Quien => ({ ...q, n: limpiaNombre(q.n).trim(), p: esId(q.p) ? q.p : '' });
export const jugados = (x: Pick<Medio, 's'>) => Number(x.s[0].puntos) + Number(x.s[1].puntos) || 0;

export function yo(): { id: string; n: string } { const g = lee<{ id: string; n: string }>(YO); if (g && esId(g.id)) return { id: g.id, n: limpiaNombre(g.n).trim() }; const q = { id: nuevaId(), n: '' }; pon(YO, q); return q; }
export const llamarme = (n: string) => pon(YO, { ...yo(), n: limpiaNombre(n).trim() });

export function pendiente(): Pendiente | undefined { const x = lee<Pendiente>(PENDIENTE); if (!x?.t?.id || !x.m || !x.s || !x.el || Date.now() - x.cu > DURA) return undefined; return { ...x, el: limpiaQuien(x.el), m: limpiaMarcador(x.m) }; }
export const dejarPendiente = (x: Omit<Pendiente, 'cu'>) => pon(PENDIENTE, { ...x, cu: Date.now() });
export const sinPendiente = () => { try { localStorage.removeItem(PENDIENTE); } catch { } };
/** Cómo va, contado para quien mira: "Vas ganando 3 a 2". */
export function comoVa(m: Marcador) { const q = m.cerrados.length && m.sets[0] !== m.sets[1] ? m.sets : m.games, [a, b] = q, de = q === m.sets ? ' en sets' : ''; return a === b ? (a ? `Van ${a} iguales` : 'Recién empezaba') : `Vas ${a > b ? 'ganando' : 'perdiendo'} ${a} a ${b}${de}`; }

const todos = () => lee<Record<string, Rival>>(HISTORIAL) ?? {};
/** Se anota una sola vez cada partido, aunque el final llegue repetido. */
export function anotar(el: Quien, id: string, m: Marcador) {
  if (!el.p || m.ganador === undefined) return; const h = todos(), r = h[el.p] ?? { n: '', g: 0, p: 0, u: [] }; if (r.u.some((x) => x.id === id)) return; const gane = m.ganador === 0;
  r.n = el.n || r.n; if (gane) r.g++; else r.p++; r.u = [{ id, cu: Date.now(), gane, sets: m.cerrados.map((c) => c.games) }, ...r.u].slice(0, 10); h[el.p] = r; pon(HISTORIAL, h);
}
export const contra = (p: string): Rival | undefined => todos()[p];
export const rivales = () => Object.values(todos()).filter((r) => r.u?.length).map((r) => ({ ...r, n: limpiaNombre(r.n).trim() })).sort((a, b) => b.u[0].cu - a.u[0].cu);
