import { sumarPunto } from '../../sim/arbitro';
import type { Superficie } from '../../sim/pelota';
import type { Ficha } from '../jugadores';
import type { Partido } from '../partido';
import type { Charla } from './charla';
import { calibrar, Momentos, servicio } from './momentos';
import { incomodar, planDe, type Meta, type Propuesta } from './plan';

/** El partido a medias. Se anota al empezar cada punto y apenas termina: si sales, te llaman o se cierra el juego, sigue donde iba, y un punto perdido no se juega de nuevo. */
const CLAVE = 'setpoint-partido';
/** Lo que Momentos lleva por su cuenta y que tiene que volver igual. */
const SUYO = ['momento', 'gasto', 'impulso', 'historia', 'desde', 'ganados', 'eran', 'antesDe', 'callado', 'preguntas', 'solos', 'dichas'];
/** A es lo que se sabia antes de entrar (chance, energia, modo). El plan se guarda por su nombre, porque trae funciones. */
export interface Guardado<A = unknown> { de: string; a: A; plan?: Omit<Propuesta, 'plan'> & { id: string }; foto: NonNullable<Partido['foto']>; aire: [number, number]; dolor: [number, number]; recarga?: unknown; suyo?: Record<string, unknown>; meta?: { lleva: number; cumplida: boolean; medio: boolean; oido: object }; charla?: { van: number; dichos: string[] } }
const como = <T>(x: T) => x as unknown as Record<string, unknown>;

/** contado: el punto ya termino. Sin eso, se guarda como estaba al empezarlo. */
export function dejar<A extends { plan?: Propuesta }>(de: string, a: A, p: Partido, contado: boolean, meta?: Meta, charla?: Charla) {
  if (!p.foto) return; const { plan, ...sin } = a, P = como(p), g: Guardado = { de, a: sin, recarga: P.recarga, foto: contado ? { marcador: p.marcador, segundo: false, stats: p.stats, quedan: p.quedan } : p.foto, aire: [p.j[0].aliento, p.j[1].aliento], dolor: p.dolor };
  if (plan) { const { plan: q, ...x } = plan; g.plan = { ...x, id: q.id }; } if (p instanceof Momentos) g.suyo = Object.fromEntries(SUYO.map((k) => [k, P[k]]));
  if (meta) g.meta = { lleva: meta.lleva, cumplida: meta.cumplida, medio: como(meta).medio as boolean, oido: { ...meta.oido, ultimo: undefined } }; if (charla) g.charla = { van: charla.van, dichos: como(charla).dichos as string[] };
  try { localStorage.setItem(CLAVE, JSON.stringify(g)); } catch { }
}
export const olvidar = () => { try { localStorage.removeItem(CLAVE); } catch { } };
/** Lo guardado, solo si es de este mismo partido. */
export function dejado<A extends { plan?: Propuesta }>(de: string): { g: Guardado; a: A } | undefined {
  try { const g = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Guardado | null; if (!g || g.de !== de || !g.foto?.marcador) return undefined; const q = g.plan && planDe(g.plan.id); return { g, a: { ...(g.a as A), ...(g.plan && q ? { plan: { ...g.plan, plan: q } } : {}) } }; } catch { return undefined; }
}
/** Deja el partido recien creado como estaba. Se llama al final, despues de poner la energia. */
export function volver(p: Partido, g: Guardado, meta?: Meta, charla?: Charla) {
  Object.assign(p, structuredClone({ marcador: g.foto.marcador, stats: g.foto.stats, quedan: g.foto.quedan, segundo: g.foto.segundo, dolor: g.dolor, recarga: g.recarga })); if (p instanceof Momentos && g.suyo) Object.assign(p, structuredClone(g.suyo));
  p.sucesos.length = 0; p['prepararPunto'](true); p.j.forEach((j, i) => (j.aliento = g.aire[i]));
  if (meta && g.meta) { const { oido, ...m } = structuredClone(g.meta); Object.assign(meta, m); Object.assign(meta.oido, oido); if (m.medio) incomodar(p, m.cumplida ? 0.16 : 0.08); } if (charla && g.charla) Object.assign(charla, structuredClone(g.charla));
}
/** Termina solo desde donde quedo, punto a punto, con la misma chance de siempre. */
export function acabarSolo(g: Guardado, yo: Ficha, el: Ficha, sup: Superficie, chance: number, azar: () => number) {
  const m = structuredClone(g.foto.marcador), k = calibrar(m.formato, servicio(yo, sup), servicio(el, sup), chance); for (let i = 0; m.ganador === undefined && i < 2000; i++) sumarPunto(m, azar() < (m.sacador ? k.b : k.a) ? 0 : 1); return m;
}
