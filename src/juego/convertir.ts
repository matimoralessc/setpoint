import type { Carrera } from './carrera';
import { CALENDARIO, POR, tablaDe, turnoDe } from './calendario';
import { CIEN, PROTEGIDOS, RETIRADOS } from './inscritos';
import { DE_PARTIDA, puntosReales, REAL } from './puntos';
import { sumar } from './suma';
import type { Puntos, Temporada } from './tour';

const VIEJO = ['brisbane', 'australia', 'roterdam', 'rio', 'santiago', 'indianwells', 'miami', 'montecarlo', 'barcelona', 'madrid', 'roma', 'rolandgarros', 'stuttgart', 'queens', 'wimbledon', 'washington', 'canada', 'cincinnati', 'usopen', 'tokio', 'shanghai', 'viena', 'paris', 'finales'];
const MIOS: Record<string, number[]> = { slam: [2000, 1200, 600, 200, 50], mil: [1000, 500, 220, 90, 25], quinientos: [500, 250, 110, 45, 15], doscientos: [250, 120, 50, 15], finales: [1500, 800, 400, 100] }, FASE = ['Campeón', 'Final', 'Semis', 'Cuartos', 'Octavos'];
const marca = (id: string) => { const i = CIEN.indexOf(id); return i >= 0 ? (i < 32 ? `${i + 1}` : '') : RETIRADOS.includes(id) ? 'WC' : PROTEGIDOS.includes(id) ? 'PR' : 'Q'; };
const sellos = (c: { a: string; b: string }[][]) => Object.fromEntries(c[0].flatMap((p) => [p.a, p.b]).map((id) => [id, marca(id)]).filter((x) => x[1]));

export function convertir(v: any): Temporada | undefined {
  const donde = VIEJO[v.n]; if (!donde || typeof v.yo !== 'string') return undefined; const yo: string = v.yo, n = turnoDe(donde), total = (o: Record<string, number>) => Object.values(o).reduce((s, x) => s + x, 0);
  const base = { v: 2 as const, yo, ano: 2026 + (v.s ? 1 : v.ano), n, semilla: v.semilla, suerte: v.semilla, games: v.games, sets: v.sets, ganados: v.ganados, perdidos: v.perdidos, mejor: 9999, historia: [], puestos: {}, hice: {}, titulos: v.titulos.map((t: { id: string; ano: number }) => ({ ...t, ano: 2026 + (v.s ? 1 : t.ano) })) };
  if (v.s) return { ...base, donde, antes: {}, ahora: {}, listo: v.listo, cuadro: v.cuadro, sello: sellos(v.cuadro), s: true };
  const antes = puntosReales(), ahora: Puntos = {}, hice: Record<string, string> = {}, viejo: Record<string, number> = {}; const parte = !v.c && v.ano === 1; if (!parte) for (const t in antes) delete antes[t][yo]; else if (yo === 'matias') for (const t in DE_PARTIDA) antes[t][yo] = DE_PARTIDA[t];
  const pasados = new Set(CALENDARIO.filter((x) => turnoDe(x.id) < n || (turnoDe(x.id) === n && v.listo)).map((x) => x.id)), menor = (t: string, p: number, fase?: string) => { if (!v.c) return false; const x = POR[t], i = fase ? FASE.indexOf(fase) : -1; return i >= 0 ? MIOS[x.cat]?.[i] !== p : !MIOS[x.cat]?.includes(p); };
  const pone = (o: Puntos, t: string, p: number, fase?: string) => { const m = menor(t, p, fase), k = m ? `ch${turnoDe(t)}` : t; if (!m && p >= tablaDe(POR[t])[0]) for (const id in o[t]) if (o[t][id] >= tablaDe(POR[t])[0] - (t === 'finales' ? 700 : 0)) o[t][id] = tablaDe(POR[t])[1]; (o[k] ??= {})[yo] = p; if (fase && o === ahora) hice[k] = fase.replace('Semis', 'Semifinal'); };
  for (const t of VIEJO) { const a = v.antes?.[t]?.[yo], b = v.ahora?.[t]?.[yo]; if (a !== undefined && POR[t]) pone(antes, t, a); if (pasados.has(t)) { ahora[t] = { ...antes[t] }; delete ahora[t][yo]; if (b !== undefined) pone(ahora, t, b, v.c ? v.c.hice?.[t] : FASE[[2000, 1000, 500, 250, 1500].includes(b) ? 0 : tablaDe(POR[t]).indexOf(b)]); viejo[t] = b ?? 0; } else viejo[t] = a ?? 0; }
  for (const t of pasados) ahora[t] ??= Object.fromEntries(Object.entries(antes[t] ?? {}).filter(([id]) => id !== yo)); for (let i = 0; i < n + (v.listo ? 1 : 0); i++) { const k = `ch${i}`; ahora[k] = { ...Object.fromEntries(Object.entries(antes[k] ?? {}).filter(([id]) => id !== yo)), ...ahora[k] }; }
  const e: Temporada = { ...base, antes, ahora, hice, listo: v.listo, ...(v.cuadro ? { donde, cuadro: v.cuadro, menor: v.menor } : {}), ...(v.c ? { c: { quien: yo, notas: v.c.notas, xp: v.c.xp } as Carrera } : {}) };
  const lo = (t: string) => (ahora[t] ?? antes[t])?.[yo], claves = [...new Set([...Object.keys(antes), ...Object.keys(ahora)])], suma = sumar(claves.filter((t) => t !== 'finales' && t !== 'aj').map((t) => lo(t) ?? 0), lo('finales'));
  if (parte ? total(viejo) > suma : total(viejo) !== suma) (antes.aj ??= {})[yo] = (parte && REAL[yo] ? antes.aj[yo] ?? 0 : 0) + total(viejo) - suma; return e;
}
