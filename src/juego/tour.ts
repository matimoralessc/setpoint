import { enPiso, nivelDe } from './atributos';
import type { Superficie } from '../sim/pelota';
import { INSCRITOS, INVENTADOS, JUGADORES, type Ficha } from './jugadores';
import { CIEN, PROTEGIDOS, QUALY, RETIRADOS } from './inscritos';
import { CORTE, GANA, MIOS, nuevaCarrera, puestoDelMundo, type Carrera, type Menor } from './carrera';
import { borrar, escribir, leer, respaldar } from './guardado';

export type Categoria = 'slam' | 'mil' | 'quinientos' | 'doscientos' | 'finales' | Menor;
export interface Torneo { id: string; nombre: string; lugar: string; pais: string; mes: string; sem: number; dura: number; cat: Categoria; sup: Superficie; estadio?: string; vel?: number }
export const CATEGORIA: Record<Categoria, string> = { slam: 'Grand Slam', mil: 'Masters 1000', quinientos: 'ATP 500', doscientos: 'ATP 250', finales: 'Finales', challenger: 'Challenger', futuro: 'Futuro' };
export const PUNTOS: Record<Categoria, number[]> = { slam: [2000, 1300, 800, 400, 200], mil: [1000, 650, 400, 200, 100], quinientos: [500, 330, 200, 100, 50], doscientos: [250, 165, 100, 50], finales: [1500, 1000, 600, 200], challenger: [100, 50, 25, 14], futuro: [25, 16, 8, 3] };
const CERCA: Record<string, string> = { brisbane: 'Burnie', australia: 'Canberra', roterdam: 'Amberes', rio: 'Concepción', santiago: 'Temuco', indianwells: 'Phoenix', miami: 'Monterrey', montecarlo: 'Niza', barcelona: 'Tarragona', madrid: 'Valencia', roma: 'Perugia', rolandgarros: 'Lyon', stuttgart: 'Halle', queens: 'Nottingham', wimbledon: 'Surbiton', washington: 'Lexington', canada: 'Granby', cincinnati: 'Columbus', usopen: 'Hartford', tokio: 'Yokohama', shanghai: 'Chengdú', viena: 'Linz', paris: 'Orleans', finales: 'Bérgamo' };
const LARGOS = ['australia', 'indianwells', 'miami', 'madrid', 'roma', 'rolandgarros', 'wimbledon', 'usopen', 'shanghai', 'canada', 'cincinnati'];
const t = (id: string, nombre: string, lugar: string, pais: string, sem: number, mes: string, cat: Categoria, sup: Superficie, estadio?: string, vel?: number): Torneo => ({ id, nombre, lugar, pais, mes, sem, dura: LARGOS.includes(id) ? 2 : 1, cat, sup, estadio, vel });
export const CALENDARIO: Torneo[] = [
  t('brisbane', 'Brisbane', 'Australia', 'AUS', 1, 'enero', 'doscientos', 'dura'),
  t('australia', 'Abierto de Australia', 'Melbourne', 'AUS', 3, 'enero', 'slam', 'dura', 'Estadio de Melbourne', 1.02),
  t('roterdam', 'Róterdam', 'Países Bajos', 'NED', 6, 'febrero', 'quinientos', 'dura'),
  t('rio', 'Río de Janeiro', 'Brasil', 'BRA', 7, 'febrero', 'quinientos', 'arcilla'),
  t('santiago', 'Santiago', 'Chile', 'CHI', 8, 'febrero', 'doscientos', 'arcilla'),
  t('indianwells', 'Indian Wells', 'Estados Unidos', 'USA', 9, 'marzo', 'mil', 'dura', 'Stadium 1', 0.98),
  t('miami', 'Miami', 'Estados Unidos', 'USA', 11, 'marzo', 'mil', 'dura', 'Hard Rock Stadium', 0.98),
  t('montecarlo', 'Montecarlo', 'Mónaco', 'MON', 14, 'abril', 'mil', 'arcilla', 'Court Rainier III', 0.98),
  t('barcelona', 'Barcelona', 'España', 'ESP', 15, 'abril', 'quinientos', 'arcilla', 'Pista central de Barcelona'),
  t('madrid', 'Madrid', 'España', 'ESP', 16, 'abril', 'mil', 'arcilla', 'Estadio de Madrid', 1.05),
  t('roma', 'Roma', 'Italia', 'ITA', 18, 'mayo', 'mil', 'arcilla', 'Campo Centrale', 0.97),
  t('rolandgarros', 'Roland Garros', 'París', 'FRA', 21, 'mayo', 'slam', 'arcilla', 'Estadio de París'),
  t('stuttgart', 'Stuttgart', 'Alemania', 'GER', 23, 'junio', 'doscientos', 'pasto'),
  t('queens', "Queen's", 'Londres', 'GBR', 24, 'junio', 'quinientos', 'pasto'),
  t('wimbledon', 'Wimbledon', 'Londres', 'GBR', 26, 'junio', 'slam', 'pasto', 'Centre Court'),
  t('washington', 'Washington', 'Estados Unidos', 'USA', 30, 'julio', 'quinientos', 'dura'),
  t('canada', 'Canadá', 'Toronto', 'CAN', 31, 'agosto', 'mil', 'dura', 'Sobeys Stadium'),
  t('cincinnati', 'Cincinnati', 'Estados Unidos', 'USA', 33, 'agosto', 'mil', 'dura', 'Center Court'),
  t('usopen', 'US Open', 'Nueva York', 'USA', 35, 'agosto', 'slam', 'dura', 'Estadio de Nueva York', 0.99),
  t('tokio', 'Tokio', 'Japón', 'JPN', 39, 'septiembre', 'quinientos', 'dura'),
  t('shanghai', 'Shanghái', 'China', 'CHN', 40, 'octubre', 'mil', 'dura', 'Qizhong Arena', 1.02),
  t('viena', 'Viena', 'Austria', 'AUT', 42, 'octubre', 'quinientos', 'dura', undefined, 1.02),
  t('paris', 'París', 'Francia', 'FRA', 44, 'noviembre', 'mil', 'dura', 'Accor Arena', 1.05),
  t('finales', 'Finales ATP', 'Turín', 'ITA', 46, 'noviembre', 'finales', 'dura', 'Inalpi Arena', 1.04),
];
export interface Partida { a: string; b: string; g?: string; marcador?: string }
type Puntos = Record<string, Record<string, number>>;
export interface Temporada {
  v: 1; yo: string; ano: number; n: number; semilla: number; games: number; sets: number;
  cuadro?: Partida[][]; listo?: boolean;
  antes: Puntos; ahora: Puntos; puestos: Record<string, number>;
  c?: Carrera; menor?: Menor;
  s?: true;
  ganados: number; perdidos: number; titulos: { id: string; ano: number }[]; mejor: number;
}
export const torneo = (e: Temporada): Torneo => { const x = CALENDARIO[e.n]; return e.menor ? { ...x, cat: e.menor, nombre: `${CATEGORIA[e.menor]} de ${CERCA[x.id]}`, lugar: CERCA[x.id], dura: 1, estadio: undefined, vel: undefined } : x; };
const dado = (e: Temporada) => { let x = (e.semilla = (e.semilla + 0x6d2b79f5) | 0); x = Math.imul(x ^ (x >>> 15), 1 | x); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const mezclar = <T>(e: Temporada, l: T[]) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const k = Math.floor(dado(e) * (i + 1)); [o[i], o[k]] = [o[k], o[i]]; } return o; };

export function fuerza(f: Ficha, sup: Superficie) {
  const s = f.estilo, sirve = f.primero * f.gana1 + (1 - f.primero) * f.gana2;
  return 9 * (sirve - 0.66) + 2.4 * s.seguridad + 1.1 * s.potencia + 1.2 * s.piernas + 0.4 * s.efecto
    + 2.8 * enPiso(f.id, sup) + 0.9 * nivelDe(f.id, 'mente') + 0.6 * nivelDe(f.id, 'resto');
}
export const VIENTO: Record<string, number> = { indianwells: 4.5, miami: 4, usopen: 3.5, australia: 3, santiago: 3 };
const F = Object.fromEntries([...JUGADORES, ...INVENTADOS, ...INSCRITOS].map((j) => [j.id, j]));
export const chance = (a: string, b: string, sup: Superficie) => 1 / (1 + Math.exp(-1.7 * (fuerza(F[a], sup) - fuerza(F[b], sup))));

const sorpresa = (a: string, b: string, sup: Superficie) => { const f = (id: string) => { const x = fuerza(F[id], sup); return x > 4.5 ? 4.5 + (x - 4.5) * 0.45 : x; }; return 1 / (1 + Math.exp(-1.25 * (f(a) - f(b)))); };
export function ranking(e: Temporada): { id: string; puntos: number; sube: number }[] {
  const l = JUGADORES.map((j) => ({ id: j.id, puntos: CALENDARIO.reduce((s, x) => s + ((e.ahora[x.id] ?? e.antes[x.id])?.[j.id] ?? 0), 0), sube: 0 }));
  l.sort((a, b) => b.puntos - a.puntos || (a.id === e.yo ? 1 : b.id === e.yo ? -1 : 0));
  l.forEach((x, i) => { x.sube = (e.puestos[x.id] ?? i + 1) - (i + 1); }); return l;
}
export const puesto = (e: Temporada) => ranking(e).findIndex((x) => x.id === e.yo) + 1;
export const clasifica = (e: Temporada): boolean => (e.c && torneo(e).cat !== 'finales' ? entra(e, e.menor) : torneo(e).cat !== 'finales' || puesto(e) <= 8);
export const mundo = (e: Temporada) => { const r = ranking(e), i = r.findIndex((x) => x.id === e.yo); return puestoDelMundo(r[i].puntos, i + 1); };
export function entra(e: Temporada, menor?: Menor) { const x = CALENDARIO[e.n], m = mundo(e); if (menor) return m <= CORTE[menor]; if (x.cat === 'finales') return puesto(e) <= 8; return m <= CORTE[x.cat] || (x.id === 'santiago' && F[e.yo].pais === 'CHI' && m <= 500); }

function sortear(e: Temporada, conmigo: boolean): Partida[] {
  if (conmigo && e.menor) { const l = mezclar(e, [e.yo, ...mezclar(e, INVENTADOS.slice(...(e.menor === 'futuro' ? [0, 9] : [7, 16]))).slice(0, 7).map((x) => x.id)]); return [0, 2, 4, 6].map((i) => ({ a: l[i], b: l[i + 1] })); }
  const to = torneo(e), n = to.cat === 'doscientos' || to.cat === 'finales' ? 8 : 16, r = ranking(e).map((x) => x.id), otros = r.filter((x) => x !== e.yo), faltan = n - (conmigo ? 1 : 0);
  let van: string[];
  if (to.cat === 'slam' || to.cat === 'mil' || to.cat === 'finales') van = otros.slice(0, faltan);
  else {
    const peso = (id: string) => dado(e) + (F[id].pais === to.pais ? 0.6 : 0) - (to.cat === 'doscientos' && otros.indexOf(id) < 5 ? 0.7 : 0);
    van = otros.map((id) => [id, peso(id)] as const).sort((a, b) => b[1] - a[1]).slice(0, faltan).map((x) => x[0]);
  }
  if (conmigo) van.push(e.yo);
  van.sort((a, b) => r.indexOf(a) - r.indexOf(b));
  const lugar: (string | undefined)[] = Array(n).fill(undefined), cab = n === 16 ? [0, 15, ...(dado(e) < 0.5 ? [4, 11] : [11, 4])] : [0, 7];
  cab.forEach((p, i) => { lugar[p] = van[i]; }); const resto = mezclar(e, van.slice(cab.length)); for (let i = 0; i < n; i++) lugar[i] ??= resto.pop();
  return Array.from({ length: n / 2 }, (_, i) => ({ a: lugar[i * 2]!, b: lugar[i * 2 + 1]! }));
}
function inventar(e: Temporada, p: Partida) {
  const c = (e.s ? sorpresa : chance)(p.a, p.b, torneo(e).sup), ga = dado(e) < c; p.g = ga ? p.a : p.b;
  const parejo = 1 - Math.abs(c - 0.5) * 2, set = () => { const g = e.games, x = dado(e) * (0.45 + 0.55 * parejo); return x > 0.82 ? [g + 1, g] : x > 0.66 && g === 6 ? [7, 5] : [g, Math.min(g - 2, Math.floor((x / 0.82) * (g - 1)))]; };
  const s = Array.from({ length: e.sets }, set); if (e.sets === 2 && dado(e) < 0.2 + 0.3 * parejo) s.splice(Math.floor(dado(e) * 2), 0, set().reverse());
  p.marcador = s.map((x) => x.join('-')).join(', ');
}
const abierta = (e: Temporada) => e.cuadro?.at(-1);
export const miPartida = (e: Temporada) => (e.listo ? undefined : abierta(e)?.find((p) => !p.g && (p.a === e.yo || p.b === e.yo)));
export const RONDAS = ['Final', 'Semifinal', 'Cuartos de final', 'Octavos de final', 'Tercera ronda', 'Segunda ronda', 'Primera ronda'];
export const nombreRonda = (partidas: number) => RONDAS[Math.log2(partidas)] ?? '';
function seguir(e: Temporada) {
  while (e.cuadro) {
    const r = abierta(e)!; for (const p of r) if (!p.g) { if (p.a === e.yo || p.b === e.yo) return; inventar(e, p); }
    if (r.length === 1) { cerrar(e); return; }
    e.cuadro.push(Array.from({ length: r.length / 2 }, (_, i) => ({ a: r[i * 2].g!, b: r[i * 2 + 1].g! })));
    if (abierta(e)!.some((p) => p.a === e.yo || p.b === e.yo)) return;
  }
}
function cerrar(e: Temporada) {
  if (e.s) { e.listo = true; if (abierta(e)![0].g === e.yo) e.titulos.push({ id: torneo(e).id, ano: e.ano }); return; }
  const to = torneo(e), tabla = PUNTOS[to.cat], c = e.cuadro!, pts: Record<string, number> = {}; e.puestos = Object.fromEntries(ranking(e).map((x, i) => [x.id, i + 1]));
  c.forEach((r, i) => r.forEach((p) => { pts[p.g === p.a ? p.b : p.a] = tabla[c.length - i]; })); const campeon = c.at(-1)![0].g!; pts[campeon] = tabla[0]; const hasta = tabla.indexOf(pts[e.yo]); if (e.c && !e.menor && hasta >= 0) pts[e.yo] = MIOS[to.cat][hasta];
  if (e.menor) e.ahora[to.id][e.yo] = pts[e.yo]; else e.ahora[to.id] = pts; e.listo = true;
  if (e.c) { e.c.mejor = Math.min(e.c.mejor, mundo(e)); if (pts[e.yo] !== undefined) { e.c.hice[to.id] = ['Campeón', 'Final', 'Semis', 'Cuartos', 'Octavos'][hasta]; if (campeon === e.yo) e.c.xp += GANA[to.cat]; } } if (campeon === e.yo) e.titulos.push({ id: to.id, ano: e.ano }); e.mejor = Math.min(e.mejor, puesto(e));
}
export function empezar(e: Temporada, conmigo: boolean) {
  if (e.cuadro) return; if (e.s) { e.cuadro = [sortear128(e)]; return; }
  if (!conmigo) e.menor = undefined; else if (e.menor) { const m = e.menor; e.menor = undefined; e.cuadro = [sortear(e, false)]; seguir(e); e.cuadro = undefined; e.listo = false; e.menor = m; }
  e.cuadro = [sortear(e, conmigo && clasifica(e))]; if (!miPartida(e)) seguir(e); }
export function anotar(e: Temporada, gane: boolean, marcador: string) {
  const p = miPartida(e); if (!p) return; p.g = gane ? e.yo : p.a === e.yo ? p.b : p.a; p.marcador = marcador; if (gane) e.ganados++; else e.perdidos++; if (e.c) e.c.xp += gane ? GANA[torneo(e).cat] : 1; seguir(e);
}
export function pasar(e: Temporada) {
  if (!e.listo) return; e.menor = undefined; e.cuadro = undefined; e.listo = false; e.puestos = Object.fromEntries(ranking(e).map((x, i) => [x.id, i + 1]));
  if (++e.n >= CALENDARIO.length) { e.n = 0; e.ano++; e.antes = e.ahora; e.ahora = {}; if (e.c) e.c.hice = {}; }
}
export function resultado(e: Temporada, id: string) {
  if (e.c) return e.c.hice[id] ?? ''; const pts = e.ahora[id]?.[e.yo]; if (pts === undefined) return ''; const i = PUNTOS[CALENDARIO.find((x) => x.id === id)!.cat].indexOf(pts);
  return ['Campeón', 'Final', 'Semis', 'Cuartos', 'Octavos'][i] ?? '';
}
export function crear(yo: string, games: number, sets: number, semilla = Math.floor(Math.random() * 2 ** 31)): Temporada {
  const e: Temporada = { v: 1, yo, ano: 0, n: 0, semilla, games, sets, antes: {}, ahora: {}, puestos: {}, ganados: 0, perdidos: 0, titulos: [], mejor: 99 };
  for (let i = 0; i < CALENDARIO.length; i++) { empezar(e, false); pasar(e); }
  e.mejor = puesto(e); return e;
}
export function crearCarrera(games: number, sets: number, semilla?: number): Temporada { const e = crear('matias', games, sets, semilla); e.c = nuevaCarrera(); return e; }
export const SLAMS = ['australia', 'rolandgarros', 'wimbledon', 'usopen'];
export const inscritos = (yo: string) => { const q = [...QUALY]; if (![...CIEN, ...PROTEGIDOS, ...RETIRADOS, ...q].includes(yo)) q[q.length - 1] = yo; return [...CIEN, ...PROTEGIDOS, ...RETIRADOS, ...q]; };
export const marca = (id: string) => { const i = CIEN.indexOf(id); return i >= 0 ? (i < 32 ? `${i + 1}` : '') : RETIRADOS.includes(id) ? 'WC' : PROTEGIDOS.includes(id) ? 'PR' : 'Q'; };
function sortear128(e: Temporada): Partida[] {
  const van = inscritos(e.yo), l: (string | undefined)[] = Array(128).fill(undefined), pon = (desde: number, sitios: number[]) => mezclar(e, sitios).forEach((p, i) => { l[p] = van[desde + i]; }), sec = Array.from({ length: 32 }, (_, s) => s);
  pon(0, [0]); pon(1, [127]); pon(2, [32, 95]); pon(4, [31, 63, 64, 96]); pon(8, [16, 48, 79, 111]); pon(12, [15, 47, 80, 112]);
  const libres = sec.filter((s) => s % 4 === 1 || s % 4 === 2).map((s) => ({ p: s % 4 === 1 ? s * 4 + 3 : s * 4, vecino: s % 4 === 1 ? (s - 1) * 4 : (s + 1) * 4 + 3 })), alto = (q: { vecino: number }) => van.indexOf(l[q.vecino]!) < 8;
  pon(16, libres.filter((q) => !alto(q)).map((q) => q.p)); pon(24, libres.filter(alto).map((q) => q.p));
  const resto = mezclar(e, van.slice(32)); for (let i = 0; i < 128; i++) l[i] ??= resto.pop();
  return Array.from({ length: 64 }, (_, i) => ({ a: l[i * 2]!, b: l[i * 2 + 1]! }));
}
export function crearTorneo(yo: string, id: string, games: number, sets: number, semilla = Math.floor(Math.random() * 2 ** 31)): Temporada {
  return { v: 1, yo, ano: 1, n: CALENDARIO.findIndex((x) => x.id === id), semilla, games, sets, antes: {}, ahora: {}, puestos: {}, ganados: 0, perdidos: 0, titulos: [], mejor: 99, s: true };
}
const SUELTO = 'setpoint-torneo', llave = (c: boolean) => (c ? 'setpoint-carrera' : 'setpoint-temporada');
const conocidos = (e: Temporada) => (e.cuadro ?? []).flat().every((p) => F[p.a] && F[p.b]);
const sirve = (e: any): e is Temporada => e?.v === 1 && !!F[e.yo] && !!CALENDARIO[e.n];
export function cargarTorneo(): Temporada | undefined { const e = leer(SUELTO); return sirve(e) && e.s && e.cuadro && conocidos(e) ? e : undefined; }
export function cargarTemporada(carrera = false): Temporada | undefined { const e = leer(llave(carrera)); if (!sirve(e) || !!e.c !== carrera) return undefined; if (!conocidos(e)) { e.cuadro = undefined; e.listo = false; e.menor = undefined; } return e; }
export function guardarTemporada(e: Temporada) { escribir(e.s ? SUELTO : llave(!!e.c), e); }
export function borrarTorneo() { borrar(SUELTO); }
export function borrarTemporada(carrera: boolean) { borrar(llave(carrera)); }
export function apartar(carrera: boolean) { respaldar(llave(carrera)); }
const corta = (partidas: number) => nombreRonda(partidas).toLowerCase().replace('primera ronda', '1.ª ronda').replace('segunda ronda', '2.ª ronda').replace('tercera ronda', '3.ª ronda');
export function comoVa(e: Temporada) {
  const n = torneo(e).nombre.replace('Abierto de ', ''), r = abierta(e); if (miPartida(e)) return `${n}, ${corta(r!.length)}`; if (r?.[0].g === e.yo) return `Ganaste ${n}`;
  const i = e.cuadro!.findIndex((c) => c.some((p) => p.g && p.g !== e.yo && (p.a === e.yo || p.b === e.yo))); return `Saliste en ${corta(e.cuadro![i]?.length ?? 1)}`;
}
