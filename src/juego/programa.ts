import { SEDES } from '../cancha/sedes';
import { AFORO, casaDe, TECHADOS, type Torneo } from './calendario';
import { RETIRADOS } from './inscritos';
import { ficha } from './jugadores';
import { nivelBase, suerteDe } from './nivel';
import { ORDEN } from './puntos';
import { rivalidad } from './rivalidad';
import { miPartida, ranking, torneo, ultimoCampeon, type Partida, type Temporada } from './tour';

/** Cancha 0 es la central, las que siguen son los otros estadios y despues vienen las numeradas. cabe es la gente que entra y gente la parte que se llena, de 0 a 1. */
export interface Turno { cancha: number; nombre: string; noche: boolean; cabe: number; gente: number }

/** Partidos de la ronda que recibe cada estadio, de la central hacia abajo, segun cuantos se juegan. El resto va a las canchas numeradas. */
const CABEN: Record<string, [partidos: number, ...caben: number[]][]> = {
  slam: [[64, 8, 8, 8], [32, 6, 6, 5], [16, 5, 5, 3], [5, 4, 3, 1]], mil: [[32, 6, 9], [24, 7, 9], [16, 6, 6], [5, 5, 3]],
  quinientos: [[16, 8, 5], [5, 6, 2]], doscientos: [[9, 6], [5, 5]], challenger: [[5, 3]],
};
const NUMERADAS: Record<string, number> = { slam: 14, mil: 8, quinientos: 4, doscientos: 3, challenger: 4, futuro: 4 };
const OTROS: Record<string, string[]> = { wimbledon: ['Cancha 1', 'Cancha 2'], usopen: ['Estadio 2', 'Grandstand'], indianwells: ['Stadium 2'], miami: ['Grandstand'], cincinnati: ['Grandstand'], montecarlo: ['Court des Princes'] };
/** Finales que se juegan de dia aunque el torneo tenga jornada de noche. */
const FINAL_DE_DIA = ['rolandgarros', 'usopen', 'madrid', 'roma', 'cincinnati', 'washington', 'shanghai', 'hangzhou', 'delray'], DOS_NOCHES = ['australia', 'usopen'];

const estadios = (x: Torneo) => (x.cat === 'futuro' ? [] : x.cat === 'challenger' ? [1500] : AFORO[(x.id === 'paises' && casaDe(x.pais, x.sup)?.id) || x.id] ?? [5000]);
export const nombreCancha = (x: Torneo, k: number) => { const n = estadios(x).length; return k >= n ? `Cancha ${n ? k : k + 1}` : k ? OTROS[x.id]?.[k - 1] ?? `Estadio ${k + 1}` : x.estadio ?? 'Cancha central'; };
function caben(x: Torneo, n: number) {
  if (x.cat === 'futuro') return []; if (x.cat === 'finales' || n < 3) return [n]; if (n < 5) return x.cat === 'slam' && x.id === 'wimbledon' ? [2, 2] : x.cat === 'challenger' ? [3] : [n];
  const [, ...l] = CABEN[x.cat].find(([m]) => n >= m)!; return l.slice(0, estadios(x).length);
}

/** Cuanto llama un partido: mandan los mejores del ranking, despues los retirados famosos, el campeon del ano pasado, los de casa y las rivalidades. */
function cartel(e: Temporada, x: Torneo) {
  const orden = new Map((e.s ? ORDEN : ranking(e).map((f) => f.id)).map((id, i) => [id, i])), campeon = e.s ? '' : ultimoCampeon(e, x);
  const uno = (id: string) => { const q = orden.get(id) ?? 400; return 100 * Math.exp(-q / 14) + 30 * Math.exp(-q / 70) + (RETIRADOS.includes(id) && !(e.c && id === e.yo) ? 30 + 24 * nivelBase(id) : 0) + (id === campeon ? 22 : 0) + ({ 1: 60, 2: 30 }[e.sello?.[id] ?? ''] ?? 0) + (ficha(id).pais === x.pais ? (q < 100 ? 26 : 12) : 0); };
  return (p: Partida) => { const [a, b] = [uno(p.a), uno(p.b)].sort((m, n) => n - m); return a + 0.45 * b + (rivalidad(p.a, p.b) ? 24 : 0) + 6 * suerteDe(`${e.suerte}|${e.ano}|${x.id}|${p.a}|${p.b}`); };
}
const LLENA: Record<string, number> = { slam: 0.12, mil: 0.06, quinientos: 0, doscientos: -0.1, finales: 0.12, challenger: -0.3, futuro: -0.44 };

const hechos = new WeakMap<Partida[], Map<Partida, Turno>>();
/** En que cancha juega cada uno en la ronda abierta. Sale siempre igual para el mismo cuadro. */
export function programa(e: Temporada): Map<Partida, Turno> {
  const r = e.cuadro?.at(-1); if (!r) return new Map(); let m = hechos.get(r); if (m) return m; hechos.set(r, (m = new Map())); const x = torneo(e), juegan = r.filter((p) => p.a && p.b), n = juegan.length; if (!n) return m;
  const E = estadios(x), C = caben(x, n), hay = TECHADOS.includes(x.id) && !e.menor ? 1 : NUMERADAS[x.cat] ?? 1, llama = n > 1 ? cartel(e, x) : () => 0, l = juegan.map((p) => [llama(p), p] as const).sort((a, b) => b[0] - a[0]).map((y) => y[1]), en = C.reduce((s, c) => s + c, 0), resto = n - en;
  const se = SEDES[x.id], hayNoche = !e.menor && se?.estrella === 'noche' && se.luz !== 'noche', base = n === 1 ? 0.97 : n === 2 ? 0.86 : n < 5 ? 0.76 : n < 9 ? 0.68 : 0.6, cat = LLENA[x.cat] ?? 0, tope = (v: number) => Math.min(0.97, Math.max(0.06, v));
  let i = 0; C.forEach((c, k) => { for (let j = 0; j < c && i < n; j++, i++) { const noche = hayNoche && (n === 1 ? !FINAL_DE_DIA.includes(x.id) : j < Math.round(c * (k ? (DOS_NOCHES.includes(x.id) ? 0.25 : 0) : 0.4))); m!.set(l[i], { cancha: k, nombre: nombreCancha(x, k), noche, cabe: E[k], gente: tope(base + cat + (noche ? 0.1 : 0) + 0.1 * (1 - j / c) - 0.08 * k) }); } });
  for (let j = 0; i < n; j++, i++) { const k = E.length + (resto <= hay ? j : Math.floor((j * hay) / resto)); m.set(l[i], { cancha: k, nombre: nombreCancha(x, k), noche: false, cabe: 600, gente: tope(0.62 + cat * 1.2 - 0.34 * (j / Math.max(1, resto - 1))) }); }
  return m;
}
export const miTurno = (e: Temporada) => { const p = miPartida(e); return p && programa(e).get(p); };
