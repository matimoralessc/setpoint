import type { Superficie } from '../sim/pelota';
import { CATEGORIA, CERCA, EXTRA, POR, SEMANAS, SLAMS, tablaDe, turnoDe, type Menor, type Torneo } from './calendario';
import { cerrarAnoCarrera, cerrarSemana, completar, frena, irA, nivelCarrera, nuevaCarrera, ofrecer, partidoJugado, quedarse, salir, type AnoDeCarrera, type Carrera, type Hace } from './carrera';
import { convertir } from './convertir';
import { borrar, escribir, leer, respaldar, segura } from './guardado';
import { RETIRADOS } from './inscritos';
import { INSCRITOS, INVENTADOS, JUGADORES } from './jugadores';
import { enSuPiso, nivelBase, nivelEn, nivelNuevo, suerteDe } from './nivel';
import { CIUDADES, FINALES, premio, zonaDe, type Viaje } from './plata';
import { DE_PARTIDA, ORDEN, puestoPorPuntos, puntosReales, REAL } from './puntos';
import { sumar } from './suma';
import { enCasa, invitado, otraSemana, partidoVida, type Cuenta } from './vida/vida';

export { CALENDARIO, CATEGORIA, POR, PUNTOS, SEMANAS, SLAMS, VIENTO, type Categoria, type Menor, type Torneo } from './calendario';
export interface Partida { a: string; b: string; g?: string; marcador?: string }
export type Puntos = Record<string, Record<string, number>>;
export interface Ano { ano: number; desde?: number; puesto: number; puntos: number; ganados: number; perdidos: number; titulos: string[]; uno: string; grandes: Record<string, string>; turin: string; fuera?: string[]; carrera?: AnoDeCarrera }
export interface Temporada {
  v: 2; yo: string; ano: number; n: number; semilla: number; suerte: number; games: number; sets: number;
  donde?: string; menor?: Menor; cuadro?: Partida[][]; sello?: Record<string, string>; grupos?: string[][]; aparte?: Puntos; listo?: boolean; fin?: boolean;
  antes: Puntos; ahora: Puntos; puestos: Record<string, number>; hice: Record<string, string>;
  ganados: number; perdidos: number; este?: [number, number]; titulos: { id: string; ano: number; menor?: Menor }[]; mejor: number; desde?: number; historia: Ano[]; fuera?: string[]; nuevos?: Record<string, number>;
  c?: Carrera; s?: true; copa?: Torneo; ronda?: string; alAnotar?: (gane: boolean, marcador: string) => void;
}
const F = Object.fromEntries([...JUGADORES, ...INVENTADOS, ...INSCRITOS].map((j) => [j.id, j]));
export const existe = (id: string) => !!F[id];
export const semana = (e: Temporada) => SEMANAS[e.n];
export function torneo(e: Temporada): Torneo {
  if (e.copa) return e.copa; const x = POR[e.donde ?? ''] ?? semana(e)[0]; if (!e.menor) return x;
  const l = e.c && CIUDADES[zonaDe(F[e.yo].pais)], ciudad = l ? l[(e.n * 5 + (e.menor === 'futuro' ? 3 : 0) + e.ano) % l.length] : CERCA[e.n]; return { ...x, cat: e.menor, tam: e.menor === 'challenger' ? 16 : 8, nombre: `${CATEGORIA[e.menor]} de ${ciudad}`, lugar: ciudad, pais: '', dura: 1, estadio: undefined, vel: undefined };
}
/** El torneo del que se habla esta semana: el de tu pais si hay, o el mas grande. */
export const principal = (e: Temporada) => semana(e).find((x) => x.pais === F[e.yo].pais) ?? semana(e)[0];
export const semanasDe = (n: number) => (SEMANAS[n + 1] ? SEMANAS[n + 1][0].sem - SEMANAS[n][0].sem : 1);
const clave = (e: Temporada) => (e.menor ? `ch${e.n}` : torneo(e).id);
const dado = (e: Temporada) => { let x = (e.semilla = (e.semilla + 0x6d2b79f5) | 0); x = Math.imul(x ^ (x >>> 15), 1 | x); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const mezclar = <T>(e: Temporada, l: T[]) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const k = Math.floor(dado(e) * (i + 1)); [o[i], o[k]] = [o[k], o[i]]; } return o; };

const nivel = (e: Temporada, id: string, sup: Superficie) => (id === e.yo && e.c ? nivelCarrera(e.c) : e.s ? nivelBase(id) : e.nuevos?.[id] ? nivelNuevo(id, e.suerte, e.nuevos[id], e.ano, e.n) : nivelEn(id, e.suerte, e.ano, e.n)) + enSuPiso(id, sup);
export const chance = (e: Temporada, a: string, b: string, x: Pick<Torneo, 'cat' | 'sup'>) => 1 / (1 + Math.exp((x.cat === 'slam' ? -1.6 : -1) * (nivel(e, a, x.sup) - nivel(e, b, x.sup))));

export interface Fila { id: string; puntos: number; sube: number; puesto: number }
const CONTAR = [...Object.keys(POR).filter((id) => id !== 'finales'), ...SEMANAS.map((_, i) => `ch${i}`)];
const vuelven = (e: Temporada) => (e.c || e.s ? [] : RETIRADOS.filter((id) => id !== e.yo));
const enCarrera = (e: Temporada) => { const l = [...(e.fuera ? [...ORDEN.filter((id) => !e.fuera!.includes(id)), ...Object.keys(e.nuevos ?? {})] : ORDEN), ...vuelven(e)]; return l.includes(e.yo) ? l : [...l, e.yo]; };
function contar(e: Temporada, de: (t: string) => Record<string, number> | undefined) {
  const l: Record<string, number[]> = {}, van = enCarrera(e); for (const id of van) l[id] = []; for (const t of CONTAR) { const x = de(t); if (x) for (const id in x) l[id]?.push(x[id]); }
  const fin = de('finales') ?? {}, aj = de('aj') ?? {}, o = van.map((id) => ({ id, puntos: sumar(l[id], fin[id], aj[id]) })); return o.sort((a, b) => b.puntos - a.puntos || (a.id === e.yo ? 1 : b.id === e.yo ? -1 : (e.puestos[a.id] ?? 999) - (e.puestos[b.id] ?? 999)));
}
export function ranking(e: Temporada): Fila[] {
  return contar(e, (t) => e.ahora[t] ?? e.antes[t]).map((x, i) => { const q = i < 100 ? i + 1 : Math.max(i + 1, puestoPorPuntos(x.puntos)); return { ...x, puesto: q, sube: (e.puestos[x.id] ?? q) - q }; });
}
export const turin = (e: Temporada): Fila[] => contar(e, (t) => e.ahora[t]).filter((x) => x.puntos > 0).map((x, i) => ({ ...x, puesto: i + 1, sube: 0 }));
export const mio = (e: Temporada) => ranking(e).find((x) => x.id === e.yo)!;
export const puesto = (e: Temporada) => mio(e).puesto;
export const campeonDe = (p?: Record<string, number>, tope = 1) => { let m = '', v = tope - 1; for (const id in p) if (p[id] > v) { v = p[id]; m = id; } return m; };
export const ultimoCampeon = (e: Temporada, x: Torneo) => campeonDe(e.ahora[x.id] ?? e.antes[x.id], tablaDe(x)[0] - (x.cat === 'finales' ? 700 : 0));
export function aTurin(e: Temporada) {
  const r = turin(e).map((x) => x.id), otro = SLAMS.map((s) => campeonDe(e.ahora[s], 2000)).map((id) => r.indexOf(id)).filter((i) => i >= 7 && i < 20).sort((a, b) => a - b)[0]; return [...r.slice(0, 7), r[otro ?? 7]].filter(Boolean);
}
export const corteDe = (x: Pick<Torneo, 'cat' | 'tam'>) => ({ slam: 104, mil: x.tam === 56 ? 48 : 79, quinientos: 55, doscientos: 100, finales: 8, challenger: 500, futuro: 9999 })[x.cat];
export function entrada(e: Temporada, x: Torneo, q = puesto(e)): { va: boolean; por: string } {
  if (x.cat === 'finales') return { va: aTurin(e).includes(e.yo), por: 'Entran los 8 mejores del año' }; const c = e.c && x.cat === 'challenger' ? 320 : corteDe(x); if (q <= c) return { va: true, por: x.cat === 'futuro' ? 'Entran todos' : `Entran los ${c} primeros` };
  if (RETIRADOS.includes(e.yo) && !e.c) return { va: true, por: 'Vuelves con invitación' }; if (invitado(e.c) && !['challenger', 'futuro'].includes(x.cat) && x.id === principal(e).id) return { va: true, por: 'Te invitó el torneo' }; const local = { slam: 250, mil: 200, quinientos: 300, doscientos: 500 }[x.cat as string] ?? 0;
  return F[e.yo].pais === x.pais && q <= local ? { va: true, por: 'Te invitan por ser local' } : { va: false, por: `Entran los ${c} primeros` };
}
export interface Opcion { donde: string; menor?: Menor; x: Torneo; va: boolean; por: string; viaje?: Viaje }
export function opciones(e: Temporada): Opcion[] {
  if (!e.c) return posibles(e); const s = semanasDe(e.n); return posibles(e).map((o) => { const no = o.va ? sinSalir(e, o.x) : ''; return { ...o, viaje: irA(e.c!, o.x, s), ...(no ? { va: false, por: no } : {}) }; });
}
const sinSalir = (e: Temporada, x: Torneo) => (e.c ? frena(e.c, x, semanasDe(e.n)) : '');
function posibles(e: Temporada): Opcion[] {
  const q = puesto(e), o: Opcion[] = semana(e).map((x) => ({ donde: x.id, x, ...entrada(e, x, q) })); if (q <= 50) return o;
  for (const menor of (q > 200 ? ['challenger', 'futuro'] : ['challenger']) as Menor[]) { const x = torneo({ ...e, menor, donde: semana(e)[0].id }); o.push({ donde: semana(e)[0].id, menor, x, ...entrada(e, x, q) }); } return o;
}
export const clasifica = (e: Temporada) => entrada(e, torneo(e)).va && !sinSalir(e, torneo(e));
export const sinPlata = (e: Temporada) => !!e.c && !e.c.lesion && !enCasa(e.c) && !opciones(e).some((o) => o.va) && posibles(e).some((o) => o.va);
function sugerir(e: Temporada) {
  const defiende = (o: Opcion) => (o.menor ? 0 : e.antes[o.donde]?.[e.yo] ?? -1) + (F[e.yo].pais === o.x.pais ? 60 : 0), l = opciones(e).filter((o) => o.va).sort((a, b) => tablaDe(b.x)[0] - tablaDe(a.x)[0] || defiende(b) - defiende(a))[0]; e.donde = l?.donde ?? semana(e)[0].id; e.menor = l?.menor;
}
export function acomodar(e: Temporada) { if (!e.cuadro && !clasifica(e) && opciones(e).some((o) => o.va)) sugerir(e); }
export function elegir(e: Temporada, o: Opcion) { if (e.cuadro) return; e.donde = o.donde; e.menor = o.menor; }

const SIEMBRA: Record<number, number> = { 8: 2, 16: 4, 28: 8, 32: 8, 48: 16, 56: 16, 96: 32, 128: 32 };
function armar(e: Temporada, ids: string[], tam: number): Partida[] {
  const N = 2 ** Math.ceil(Math.log2(tam)), q = N / 4, o = N / 8, S = SIEMBRA[tam], l: (string | undefined)[] = Array(N).fill(undefined), pon = (desde: number, lugares: number[]) => mezclar(e, lugares).forEach((p, i) => { l[p] = ids[desde + i]; });
  pon(0, [0]); pon(1, [N - 1]); if (S > 2) pon(2, [q, 3 * q - 1]); if (S > 4) pon(4, [q - 1, 2 * q - 1, 2 * q, 3 * q]); if (S > 8) { pon(8, [o, 3 * o, 5 * o - 1, 7 * o - 1]); pon(12, [o - 1, 3 * o - 1, 5 * o, 7 * o]); }
  if (S === 32) {
    const libres = Array.from({ length: 32 }, (_, s) => s).filter((s) => s % 4 === 1 || s % 4 === 2).map((s) => ({ p: s % 4 === 1 ? s * 4 + 3 : s * 4, vecino: s % 4 === 1 ? (s - 1) * 4 : (s + 1) * 4 + 3 })), alto = (z: { vecino: number }) => ids.indexOf(l[z.vecino]!) < 8;
    pon(16, libres.filter((z) => !alto(z)).map((z) => z.p)); pon(24, libres.filter(alto).map((z) => z.p));
  }
  for (let i = 0; i < N - tam; i++) l[l.indexOf(ids[i]) ^ 1] = ''; const resto = mezclar(e, ids.slice(S)); for (let i = 0; i < N; i++) l[i] ??= resto.pop();
  return Array.from({ length: N / 2 }, (_, i) => { const [a, b] = [l[i * 2]!, l[i * 2 + 1]!]; return a && b ? { a, b } : { a: a || b, b: '', g: a || b }; });
}
const siguiente = (r: Partida[]): Partida[] => Array.from({ length: r.length / 2 }, (_, i) => ({ a: r[i * 2].g!, b: r[i * 2 + 1].g! }));
const FECHAS = [[[0, 3], [1, 2]], [[0, 2], [1, 3]], [[0, 1], [2, 3]]], fecha = (g: string[][], k: number): Partida[] => g.flatMap((x) => FECHAS[k].map(([i, j]) => ({ a: x[i], b: x[j] })));
export interface FilaGrupo { id: string; jugo: number; gano: number; sets: number; games: number }
export function grupo(e: Pick<Temporada, 'cuadro'>, g: string[]): FilaGrupo[] {
  const p = (e.cuadro ?? []).slice(0, 3).flat().filter((x) => x.g && g.includes(x.a)), cara = (a: string, b: string) => p.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))?.g;
  const f = g.map((id) => { const o = { id, jugo: 0, gano: 0, sets: 0, games: 0 }; for (const x of p) if (x.a === id || x.b === id) { const s = x.g === id ? 1 : -1; o.jugo++; if (s > 0) o.gano++; for (const [m, n] of (x.marcador ?? '').split(', ').map((z) => z.split('-').map(Number))) if (n >= 0) { o.sets += s * Math.sign(m - n); o.games += s * (m - n); } } return o; });
  return f.sort((a, b) => b.gano - a.gano || (f.filter((x) => x.gano === a.gano).length === 2 ? (cara(a.id, b.id) === a.id ? -1 : 1) : 0) || b.sets - a.sets || b.games - a.games || g.indexOf(a.id) - g.indexOf(b.id));
}
const otraRonda = (e: Pick<Temporada, 'cuadro' | 'grupos'>, c: Partida[][]): Partida[] => {
  if (!e.grupos || c.length > 3) return siguiente(c.at(-1)!); if (c.length < 3) return fecha(e.grupos, c.length); const [x, y] = e.grupos.map((g) => grupo({ cuadro: c }, g)); return [{ a: x[0].id, b: y[1].id }, { a: y[0].id, b: x[1].id }];
};
const repartirGrupos = (e: Temporada, ids: string[]) => { const g: string[][] = [[ids[0]], [ids[1]]]; for (const k of [2, 4, 6]) { const z = dado(e) < 0.5 ? 0 : 1; g[z].push(ids[k]); g[1 - z].push(ids[k + 1]); } return g; };

function puntosDe(x: Torneo, c: Partida[][], sello: Record<string, string> = {}, grupos?: string[][]) {
  const p: Record<string, number> = {}, tb = tablaDe(x), L = c.length;
  if (grupos) { for (const id of grupos.flat()) p[id] = 0; c.forEach((r, i) => r.forEach((z) => (p[z.g!] += i < 3 ? 200 : i === 3 ? 400 : 500))); return p; }
  const libre = new Set(c[0].filter((z) => !z.b).map((z) => z.a)); c.forEach((r, i) => r.forEach((z) => { const q = z.g === z.a ? z.b : z.a; if (q) p[q] = tb[i === 1 && libre.has(q) ? L : L - i] ?? 0; })); p[c.at(-1)![0].g!] = tb[0];
  for (const id in sello) if (sello[id] === 'Q' && p[id] !== undefined) p[id] += EXTRA(x); return p;
}
function jugarSolo(e: Temporada, x: Torneo, ids: string[], sello: Record<string, string>) {
  const g = x.cat === 'finales' ? repartirGrupos(e, ids) : undefined, c = [g ? fecha(g, 0) : armar(e, ids, x.tam)];
  for (;;) { for (const p of c.at(-1)!) if (!p.g) { p.g = dado(e) < chance(e, p.a, p.b, x) ? p.a : p.b; if (g) p.marcador = dado(e) < 0.62 ? '6-4, 6-3' : '6-3, 4-6, 6-4'; } if (c.at(-1)!.length === 1) return puntosDe(x, c, sello, g); c.push(otraRonda({ grupos: g }, c)); }
}

const ausente = (e: Temporada, id: string) => suerteDe(`${e.suerte}|${id}|${e.ano}|${Math.floor(e.n / 3)}`) < 0.05;
const ganas = (e: Temporada, id: string, x: Torneo, i: number) => (e.antes[x.id]?.[id] !== undefined ? 1.1 : 0) + (F[id].pais === x.pais ? 0.5 : 0) + 2 * enSuPiso(id, x.sup) + (x.cat === 'quinientos' ? (i < 40 ? 0.35 : 0.1) : i < 12 ? -0.5 : 0) + dado(e) * 0.9;
const minimo = (i: number) => (i < 5 ? 1.35 : i < 12 ? 1.2 : i < 30 ? 1.05 : i < 60 ? 0.95 : 0.8);
const CUPO: Record<number, [directos: number, invitados: number, vuelven: number]> = { 128: [104, 8, 5], 96: [79, 5, 3], 56: [45, 4, 2], 48: [40, 4, 2], 32: [25, 3, 2], 28: [21, 3, 1], 8: [8, 0, 0] };
interface Nomina { ids: string[]; sello: Record<string, string> }
function repartir(e: Temporada, voy?: string): { listas: Record<string, Nomina>; libres: string[] } {
  const sem = semana(e), r = ranking(e), lugar = new Map(r.map((x, i) => [x.id, i])), otros = r.map((x) => x.id).filter((id) => id !== e.yo), sanos = otros.filter((id) => !ausente(e, id)), listas: Record<string, Nomina> = {}, quiere: Record<string, string[]> = {}, usados = new Set<string>([e.yo]), viejos = vuelven(e), activo = (id: string) => !viejos.includes(id);
  const orden = (id: string) => lugar.get(id) ?? 200 - Math.round(60 * (nivelBase(id) + 2.1)), porOrden = (a: string, b: string) => orden(a) - orden(b); for (const x of sem) quiere[x.id] = x.id === voy ? [e.yo] : [];
  if (sem[0].cat === 'finales') { const ocho = aTurin(e).filter((id) => id !== e.yo || voy), m = turin(e).map((x) => x.id).filter((id) => !ocho.includes(id) && id !== e.yo); while (ocho.length < 8) ocho.push(m.shift() ?? otros.find((id) => !ocho.includes(id))!); return { listas: { finales: { ids: ocho, sello: Object.fromEntries(ocho.map((id, i) => [id, `${i + 1}`])) } }, libres: otros.filter((id) => activo(id) && !ocho.includes(id)) }; }
  sanos.forEach((id, i) => {
    if (sem[0].cat === 'slam' || sem[0].cat === 'mil') { const viejo = (REAL[id]?.edad ?? 25) + e.ano - 2027; if (sem[0].cat === 'slam' || dado(e) > (viejo > 35 ? 0.4 : 0.05)) quiere[sem[0].id].push(id); return; }
    const m = sem.map((x) => [ganas(e, id, x, i), x.id] as const).sort((a, b) => b[0] - a[0])[0]; if (m[0] >= minimo(i)) quiere[m[1]].push(id);
  });
  const inventados = libresDeRanking(e);
  for (const x of [...sem].sort((a, b) => tablaDe(b)[0] - tablaDe(a)[0])) {
    const [dir, inv, vueltas] = CUPO[x.tam], l = quiere[x.id].sort(porOrden), sello: Record<string, string> = {}, libre = (id: string) => !usados.has(id), van = l.filter((id) => id === e.yo || libre(id)).slice(0, dir), pon = (id: string, s?: string) => { van.push(id); usados.add(id); if (s) sello[id] = s; };
    van.forEach((id) => usados.add(id)); if (x.id === voy && !van.includes(e.yo)) { van.push(e.yo); sello[e.yo] = 'WC'; }
    const quietos = sanos.filter((id) => activo(id) && libre(id) && !Object.values(quiere).some((q) => q.includes(id))).slice(15).sort((a, b) => orden(a) - orden(b) + (dado(e) - 0.5) * 70); while (van.length < dir && quietos.length) pon(quietos.shift()!); const base = van.length;
    for (const [, id] of viejos.filter((id) => libre(id) && l.includes(id)).map((id) => [nivelBase(id) + 2 * enSuPiso(id, x.sup) + (F[id].pais === x.pais ? 1.5 : 0) + dado(e), id] as const).sort((a, b) => b[0] - a[0]).slice(0, vueltas)) pon(id, 'WC');
    for (const id of [...sanos, ...inventados].filter((id) => activo(id) && libre(id) && F[id].pais === x.pais).slice(0, base + inv - van.length)) pon(id, 'WC');
    const bolsa = [...l, ...sanos.slice(55), ...inventados].filter((id, i, a) => activo(id) && libre(id) && a.indexOf(id) === i).map((id) => [id, orden(id) + dado(e) * 90] as const).sort((a, b) => a[1] - b[1]).map((y) => y[0]);
    while (van.length < x.tam && bolsa.length) pon(bolsa.shift()!, van.length < base + inv && dado(e) < 0.5 ? 'WC' : 'Q');
    for (const id of otros) { if (van.length >= x.tam) break; if (activo(id) && libre(id)) pon(id, 'Q'); }
    van.sort(porOrden); van.slice(0, SIEMBRA[x.tam]).forEach((id, i) => (sello[id] = `${i + 1}`)); listas[x.id] = { ids: van, sello };
  }
  return { listas, libres: sanos.filter((id) => activo(id) && !usados.has(id)) };
}
const libresDeRanking = (e: Temporada) => INVENTADOS.map((j) => j.id).filter((id) => id !== e.yo && !e.nuevos?.[id]);
const NIVELES = [[125, -0.25], [100, -0.4], [75, -0.6], [50, -0.85]], POR_RONDA = [0, 0.07, 0.14, 0.25, 0.5, 1];
function menores(e: Temporada, libres: string[], fuera: string[]) {
  const p: Record<string, number> = {}, r = new Map(ranking(e).map((x, i) => [x.id, i])), grande = semana(e)[0].tam > 32;
  for (const id of libres) { const i = r.get(id)!; if (i < 45 || fuera.includes(id) || dado(e) > (grande ? 0.65 : 0.8)) continue; const [pts, rival] = NIVELES[Math.min(3, Math.floor(dado(e) * (i < 90 ? 3 : 4)))]; let k = 0; while (k < 5 && dado(e) < 1 / (1 + Math.exp(rival + k * 0.09 - nivel(e, id, semana(e)[0].sup)))) k++; if (k) p[id] = Math.round(pts * POR_RONDA[k]); }
  return p;
}
function rivalesMenores(e: Temporada): string[] {
  const inv = libresDeRanking(e).sort((a, b) => nivelBase(b) - nivelBase(a)); if (e.menor === 'futuro') return mezclar(e, inv.slice(Math.min(16, inv.length - 10))).slice(0, 7);
  const r = ranking(e).filter((x) => x.id !== e.yo && x.puesto > 100 && !vuelven(e).includes(x.id) && !ausente(e, x.id)).map((x) => x.id), usa = new Set(Object.values(e.aparte ?? {}).flatMap((p) => Object.keys(p))); return [...mezclar(e, r.filter((id) => !usa.has(id))).slice(0, 7), ...mezclar(e, inv.slice(0, 22))].slice(0, 15).sort((a, b) => nivelBase(b) - nivelBase(a));
}

export function inventar(e: Temporada, p: Partida, g?: string, c = chance(e, p.a, p.b, torneo(e))) {
  p.g = g ?? (dado(e) < c ? p.a : p.b);
  const parejo = 1 - Math.abs(c - 0.5) * 2, set = () => { const g = e.games, x = dado(e) * (0.45 + 0.55 * parejo); return x > 0.82 ? [g + 1, g] : x > 0.66 && g === 6 ? [7, 5] : [g, Math.min(g - 2, Math.floor((x / 0.82) * (g - 1)))]; };
  const s = Array.from({ length: e.sets }, set); if (e.sets === 2 && dado(e) < 0.2 + 0.3 * parejo) s.splice(Math.floor(dado(e) * 2), 0, set().reverse()); return s.map((x) => x.join('-')).join(', ');
}
const abierta = (e: Temporada) => e.cuadro?.at(-1), juego = (e: Temporada, p: Partida) => p.a === e.yo || p.b === e.yo;
export const miPartida = (e: Temporada) => (e.listo ? undefined : abierta(e)?.find((p) => !p.g && juego(e, p)));
export const rival = (e: Temporada) => { const p = miPartida(e); return p && (p.a === e.yo ? p.b : p.a); };
const RONDAS = ['Final', 'Semifinal', 'Cuartos de final', 'Octavos de final'], PRIMERAS = ['Primera ronda', 'Segunda ronda', 'Tercera ronda', 'Cuarta ronda'];
export const nombreRonda = (partidas: number, k = 0, grupos = false) => (grupos && k < 3 ? `Fecha ${k + 1}` : RONDAS[Math.log2(partidas)] ?? PRIMERAS[k]);
export const rondaDe = (e: Temporada) => e.ronda ?? nombreRonda(abierta(e)!.length, e.cuadro!.length - 1, !!e.grupos);
const LA: Record<string, string> = { Final: 'la final', Semifinal: 'la semifinal', 'Cuartos de final': 'los cuartos de final', 'Octavos de final': 'los octavos de final' };
/** La ronda abierta dicha en una frase: "la final", "la segunda ronda". */
export const laRonda = (e: Temporada) => { const r = rondaDe(e); return LA[r] ?? (r.startsWith('Fecha') ? 'la fase de grupos' : `la ${r.toLowerCase()}`); };
/** Cuantas rondas quedan despues de esta. En la final es 0. */
export const faltan = (e: Temporada) => Math.round(Math.log2(abierta(e)!.length));
const corta = (s: string) => s.toLowerCase().replace(' de final', '').replace('primera ronda', '1.ª ronda').replace('segunda ronda', '2.ª ronda').replace('tercera ronda', '3.ª ronda');
function llegue(e: Temporada) {
  const c = e.cuadro!; if (c.at(-1)![0].g === e.yo) return 'Campeón'; let i = c.length - 1; while (i > 0 && !c[i].some((p) => juego(e, p))) i--; if (!c[i].some((p) => juego(e, p))) return ''; const t = corta(nombreRonda(c[i].length, i, !!e.grupos)); return e.grupos && i < 3 ? 'Grupos' : t[0].toUpperCase() + t.slice(1);
}
function seguir(e: Temporada) {
  while (e.cuadro) { const r = abierta(e)!; if (r.some((p) => !p.g && juego(e, p))) return; for (const p of r) if (!p.g) p.marcador = inventar(e, p); if (r.length === 1) { cerrar(e); return; } e.cuadro.push(otraRonda(e, e.cuadro)); }
}
function cerrar(e: Temporada) {
  e.listo = true; const x = torneo(e), c = e.cuadro!, campeon = c.at(-1)![0].g!; if (e.s) { if (campeon === e.yo) e.titulos.push({ id: x.id, ano: e.ano }); return; }
  const p = puntosDe(x, c, e.sello, e.grupos), k = clave(e); e.puestos = Object.fromEntries(ranking(e).map((y) => [y.id, y.puesto])); if (!e.aparte) aparteDe(e, c.flat().flatMap((z) => [z.a, z.b])); const donde = e.aparte!;
  for (const t in donde) e.ahora[t] = { ...donde[t] }; if (e.menor) { const van = enCarrera(e); for (const id in p) if (van.includes(id)) (e.ahora[k] ??= {})[id] = p[id]; } else e.ahora[k] = p; e.aparte = undefined;
  if (e.c && e.menor && p[e.yo] !== undefined && c[0].some((z) => juego(e, z) && z.g !== e.yo)) p[e.yo] = 0;
  if (e.c) cerrarSemana(e.c, { nombre: x.nombre.replace('Abierto de ', ''), jugue: c.flat().some((z) => juego(e, z)), premio: miPremio(e), semanas: semanasDe(e.n), puesto: puesto(e), antes: e.puestos[e.yo], ano: e.ano, azar: () => dado(e) });
  if (p[e.yo] !== undefined) { e.hice[k] = llegue(e); if (campeon === e.yo) { e.titulos.push({ id: x.id, ano: e.ano, ...(e.menor ? { menor: e.menor } : {}) }); } } e.mejor = Math.min(e.mejor, puesto(e));
}
function miPremio(e: Temporada) {
  const x = torneo(e), c = e.cuadro!, L = c.length, i = c.reduce((m, r, k) => (r.some((z) => z.b && juego(e, z)) ? k : m), -1); if (i < 0) return 0;
  if (e.grupos) return c.reduce((s, r, k) => s + (r.some((z) => z.g === e.yo) ? (k < 3 ? FINALES.grupo : k === 3 ? FINALES.semi : FINALES.final) : 0), FINALES.llegar);
  return premio(x, c[i].some((z) => z.g === e.yo) ? 0 : L - i);
}
function aparteDe(e: Temporada, yaEstan: string[]) {
  const { listas, libres } = repartir(e), estan = new Set(yaEstan); e.aparte = {}; for (const x of semana(e)) if (e.menor || x.id !== torneo(e).id) { const l = listas[x.id], faltan = [...libres, ...libresDeRanking(e)].filter((id) => !estan.has(id)); e.aparte[x.id] = jugarSolo(e, x, l.ids.map((id) => (estan.has(id) ? faltan.shift() ?? id : id)), l.sello); }
  e.aparte[`ch${e.n}`] = menores(e, libres, yaEstan);
}
/** Que tan apurado esta el sorteo por juntarte con tu rival: nada si se vieron hace poco, casi siempre si llevan meses. */
const apura = (e: Temporada) => { const v = e.c?.vida, r = v?.rival; if (!v || !r) return 0; const sin = v.va - Math.max(v.marcas['rv-cruce'] ?? -99, r.desde); return sin < 5 ? 0 : sin < 12 ? 0.5 : 0.85; };
const siembra = (s?: string) => { const n = Number(s) || 0; return n < 3 ? n : 32 - Math.clz32(n - 1) + 1; };
/** Cambia a tu rival de lugar con otro de su misma siembra, para que quede en tu camino. Solo en la Carrera y solo si ya estaba en el cuadro. */
function acercar(e: Temporada, r: Partida[]): Partida[] {
  const id = e.c?.vida?.rival?.id; if (!id || dado(e) >= apura(e)) return r; const l = r.flatMap((p) => [p.a, p.b]), yo = l.indexOf(e.yo), el = l.indexOf(id), q = siembra(e.sello?.[id]), d = dado(e); if (yo < 0 || el < 0) return r;
  for (let k = d < 0.55 ? 4 : d < 0.85 ? 8 : 16; k <= l.length / 2; k *= 2) {
    const b = Math.floor(yo / k) * k; if (el >= b && el < b + k) return r; const c = l.slice(b, b + k).filter((x) => x && x !== e.yo && siembra(e.sello?.[x]) === q); if (!c.length) continue;
    const otro = c[Math.floor(dado(e) * c.length)], z = (x: string) => (x === id ? otro : x === otro ? id : x); return r.map((p) => ({ ...p, a: z(p.a), b: z(p.b), ...(p.g ? { g: z(p.g) } : {}) }));
  }
  return r;
}
/** En los torneos chicos, ademas, lo invita si le corresponde jugar ahi. */
function traerRival(e: Temporada, l: string[]): string[] {
  const id = e.c?.vida?.rival?.id; if (!id || l.includes(id) || dado(e) >= apura(e)) return l; const inv = libresDeRanking(e).includes(id), fuera = Object.values(e.aparte ?? {}).some((p) => p[id] !== undefined), q = ranking(e).find((x) => x.id === id)?.puesto ?? 999;
  if (fuera || (e.menor === 'futuro' ? !inv : !inv && q <= 100) || ausente(e, id)) return l; const o = [...l]; o[Math.floor(dado(e) * o.length)] = id; return o;
}
export function empezar(e: Temporada, conmigo: boolean, hace: Hace = 'descansa') {
  if (e.cuadro) return; if (e.s) { sortearSuelto(e); seguir(e); return; } if (e.c) { if (conmigo) salir(e.c, torneo(e), semanasDe(e.n)); else quedarse(e.c, hace); } if (!conmigo) e.menor = undefined; e.sello = e.grupos = undefined;
  const { listas, libres } = repartir(e, conmigo && !e.menor ? torneo(e).id : undefined); e.aparte = {}; for (const x of semana(e)) if (e.menor || x.id !== torneo(e).id) e.aparte[x.id] = jugarSolo(e, x, listas[x.id].ids, listas[x.id].sello);
  if (e.menor) { const l = traerRival(e, rivalesMenores(e)), ids = [...l, e.yo].sort((a, b) => nivel(e, b, 'dura') - nivel(e, a, 'dura')); e.aparte[`ch${e.n}`] = menores(e, libres, l); e.cuadro = [acercar(e, armar(e, ids, ids.length))]; }
  else { const l = listas[torneo(e).id]; e.aparte[`ch${e.n}`] = menores(e, libres, []); e.sello = l.sello; if (torneo(e).cat === 'finales') { e.grupos = repartirGrupos(e, l.ids); e.cuadro = [fecha(e.grupos, 0)]; } else e.cuadro = [acercar(e, armar(e, l.ids, torneo(e).tam))]; }
  seguir(e);
}
export function anotar(e: Temporada, gane: boolean, marcador: string, solo = false, cuenta?: Cuenta) {
  if (e.alAnotar) { e.alAnotar(gane, marcador); return; } const p = miPartida(e); if (!p) return; p.g = gane ? e.yo : p.a === e.yo ? p.b : p.a; p.marcador = marcador; if (gane) e.ganados++; else e.perdidos++; if (e.este) e.este[gane ? 0 : 1]++; const cat = torneo(e).cat, fin = gane && abierta(e)!.length === 1;
  if (e.c) { const id = p.a === e.yo ? p.b : p.a, d = { id, puesto: ranking(e).find((x) => x.id === id)?.puesto ?? 999, gane, marcador, ronda: laRonda(e), falta: faltan(e), torneo: torneo(e).nombre.replace('Abierto de ', ''), cat, chance: chance(e, e.yo, id, torneo(e)), solo, cuenta }; partidoJugado(e.c, cat, gane, fin, solo, semanasDe(e.n)); partidoVida(e.c, d); } seguir(e);
}
export function simular(e: Temporada) { const p = miPartida(e); if (!p) return; const gane = dado(e) < chance(e, e.yo, p.a === e.yo ? p.b : p.a, torneo(e)); anotar(e, gane, inventar(e, { ...p }, gane ? e.yo : p.a === e.yo ? p.b : p.a), true); }
export function pasar(e: Temporada) {
  if (!e.listo || e.s) return; if (e.c) otraSemana(e.c, semanasDe(e.n)); e.menor = e.donde = e.cuadro = e.sello = e.grupos = e.aparte = undefined; e.listo = false; if (++e.n >= SEMANAS.length) cerrarAno(e); sugerir(e);
}
function cerrarAno(e: Temporada) {
  const r = ranking(e), yo = r.find((x) => x.id === e.yo)!; e.historia.push({ ano: e.ano, desde: e.desde, puesto: yo.puesto, puntos: yo.puntos, ganados: e.este?.[0] ?? 0, perdidos: e.este?.[1] ?? 0, titulos: e.titulos.filter((x) => x.ano === e.ano).map((x) => (x.menor ? x.menor : x.id)), uno: r[0].id, grandes: Object.fromEntries(SLAMS.map((s) => [s, campeonDe(e.ahora[s])])), turin: campeonDe(e.ahora.finales), ...(e.c ? { carrera: cerrarAnoCarrera(e.c, { puesto: yo.puesto, titulos: e.titulos.filter((x) => x.ano === e.ano).length, ano: e.ano, azar: () => dado(e) }) } : {}) });
  e.puestos = Object.fromEntries(r.map((x) => [x.id, x.puesto])); e.n = 0; e.ano++; e.antes = e.ahora; e.ahora = {}; e.hice = {}; e.este = [0, 0]; e.desde = yo.puesto; e.fin = true; renovar(e, r);
}
const ADIOS = [0.1, 0.2, 0.35, 0.5, 0.7, 0.9];
function renovar(e: Temporada, r: Fila[]) {
  const van = libresDeRanking(e), se: string[] = []; r.forEach((x, i) => { const edad = (REAL[x.id]?.edad ?? 0) + e.ano - 2027; if (x.id !== e.yo && i > 9 && edad > 35 && van.length > 22 && suerteDe(`${e.suerte}|${x.id}|${e.ano}|adios`) < ADIOS[Math.min(5, edad - 36)]) { se.push(x.id); (e.nuevos ??= {})[van.splice(Math.floor(dado(e) * van.length), 1)[0]] = e.ano; } });
  if (se.length) { e.fuera = [...(e.fuera ?? []), ...se]; e.historia.at(-1)!.fuera = se; }
}
function decide(e: Temporada) {
  const q = puesto(e), l = opciones(e).filter((o) => o.va), g = l.find((o) => ['slam', 'mil', 'finales'].includes(o.x.cat)); if (g) { elegir(e, g); return true; }
  const m = l.filter((o) => !o.menor).map((o) => [ganas(e, e.yo, o.x, q - 1) + (tablaDe(o.x)[0] > 250 ? 0.2 : 0), o] as const).sort((a, b) => b[0] - a[0])[0]; if (m && (m[0] >= minimo(q - 1) || q > 100)) { elegir(e, m[1]); return true; } const c = l.find((o) => o.menor); if (c && q > 60 && dado(e) < 0.8) { elegir(e, c); return true; } return false;
}
function loQueHago(e: Temporada): Hace | undefined {
  const c = e.c!; if (c.lesion) return 'descansa'; const grande = opciones(e).some((o) => o.va && ['slam', 'mil', 'finales'].includes(o.x.cat)); if (c.energia < (grande ? 38 : 58)) return 'descansa'; return decide(e) ? undefined : c.plata < 3000 ? 'clases' : 'entrena';
}
export function terminar(e: Temporada) { while (miPartida(e)) simular(e); }
/** cada: se llama con cada semana ya jugada y todavia sin cerrar. La Carrera lo usa para que las metas, la apuesta y el diario cuenten igual que jugando. */
export function adelantar(e: Temporada, hasta: number, cada?: (e: Temporada) => void) { const ano = e.ano; while (e.ano === ano && e.n < hasta) { if (!e.cuadro) { if (e.c) { const h = loQueHago(e); empezar(e, !h, h); } else empezar(e, decide(e)); } terminar(e); cada?.(e); pasar(e); } }

export function crear(yo: string, games: number, sets: number, carrera = false, semilla = Math.floor(Math.random() * 2 ** 31)): Temporada {
  const e: Temporada = { v: 2, yo, ano: 2027, n: 0, semilla, suerte: semilla, games, sets, antes: puntosReales(), ahora: {}, puestos: {}, hice: {}, ganados: 0, perdidos: 0, este: [0, 0], titulos: [], mejor: 9999, historia: [] };
  if (yo === 'matias' && !carrera) for (const t in DE_PARTIDA) e.antes[t][yo] = DE_PARTIDA[t]; e.puestos = Object.fromEntries(ranking(e).map((x) => [x.id, x.puesto])); e.mejor = e.desde = puesto(e); if (carrera) { e.c = nuevaCarrera(yo, e.mejor, semilla); ofrecer(e.c, e.mejor, e.ano, () => dado(e), 1); } sugerir(e); return e;
}

export function sueltos(yo: string, x: Torneo): Nomina {
  const cien = ORDEN.slice(0, 100), otros = ORDEN.slice(100), dir = { 128: 100, 96: 75, 56: 41, 8: 8 }[x.tam] ?? x.tam, viejos = x.tam > 8 ? RETIRADOS : [], van = cien.slice(0, dir), resto = [...cien.slice(dir), ...otros].slice(0, x.tam - dir - viejos.length), todos = [...van, ...viejos, ...resto], sello: Record<string, string> = {};
  if (!todos.includes(yo)) todos[todos.length - 1] = yo; viejos.forEach((id) => (sello[id] = 'WC')); resto.forEach((id) => (sello[id] = 'Q')); if (![...cien.slice(0, dir), ...viejos].includes(yo)) sello[yo] = 'Q'; todos.slice(0, x.tam === 8 ? 8 : SIEMBRA[x.tam]).forEach((id, i) => (sello[id] = `${i + 1}`)); return { ids: todos, sello: Object.fromEntries(Object.entries(sello).filter(([id]) => todos.includes(id))) };
}
function sortearSuelto(e: Temporada) { const x = torneo(e), l = sueltos(e.yo, x); e.sello = l.sello; if (x.cat === 'finales') { e.grupos = repartirGrupos(e, l.ids); e.cuadro = [fecha(e.grupos, 0)]; } else e.cuadro = [armar(e, l.ids, x.tam)]; }
export const crearTorneo = (yo: string, id: string, games: number, sets: number, semilla = Math.floor(Math.random() * 2 ** 31)): Temporada => ({ v: 2, yo, ano: 2027, n: turnoDe(id), donde: id, semilla, suerte: semilla, games, sets, antes: {}, ahora: {}, puestos: {}, hice: {}, ganados: 0, perdidos: 0, titulos: [], mejor: 9999, historia: [], s: true });

const SUELTO = 'setpoint-torneo', llave = (c: boolean) => (c ? 'setpoint-carrera' : 'setpoint-temporada');
const conocidos = (e: Temporada) => (e.cuadro ?? []).flat().every((p) => F[p.a] && (F[p.b] || !p.b));
const sirve = (e: any): e is Temporada => e?.v === 2 && !!F[e.yo] && !!SEMANAS[e.n] && (!e.donde || !!POR[e.donde]);
function abrir(k: string): Temporada | undefined {
  const e = leer(k); if (e?.v !== 1) { if (!sirve(e)) return undefined; if (e.c) completar(e.c, puesto(e), e.ano, e.n); return e; } if (!F[e.yo] || !conocidos(e)) return undefined; const nueva = !e.s && !e.cuadro && !e.ganados && !e.perdidos && e.ano === 1 && !e.n, x = nueva ? crear(e.yo, e.games, e.sets, !!e.c) : convertir(e); if (!x) return undefined;
  if (nueva && x.c) { x.c.notas = e.c.notas; x.c.xp = e.c.xp; } else if (x.c) completar(x.c, puesto(x), x.ano, x.n);
  if (!x.s && !nueva) { x.puestos = Object.fromEntries(ranking(x).map((y) => [y.id, y.puesto])); x.mejor = e.mejor === 1 ? 1 : puesto(x); if (!x.cuadro) sugerir(x); } respaldar(k, '-1'); escribir(k, x); return x;
}
export const cargarTorneo = () => segura(SUELTO, () => { const e = abrir(SUELTO); return e?.s && e.cuadro && conocidos(e) ? e : undefined; }, comoVa, true);
export const cargarTemporada = (carrera = false) => segura(llave(carrera), () => { const e = abrir(llave(carrera)); return e && !!e.c === carrera && conocidos(e) ? e : undefined; }, (e) => { mio(e); comoVa(e); }, true);
export function guardarTemporada(e: Temporada) { if (!e.copa) escribir(e.s ? SUELTO : llave(!!e.c), e); }
export function borrarTorneo() { borrar(SUELTO); }
export function apartar(carrera: boolean) { respaldar(llave(carrera)); }
export function comoVa(e: Temporada) {
  const n = torneo(e).nombre.replace('Abierto de ', ''); if (miPartida(e)) return `${n}, ${corta(rondaDe(e))}`; if (!e.cuadro) return `ahora viene ${n}`; const r = llegue(e); return !r ? `no jugaste ${n}` : r === 'Campeón' ? `Ganaste ${n}` : r === 'Final' ? 'Perdiste la final' : `Saliste en ${r.toLowerCase()}`;
}
