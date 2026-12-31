import { NOMBRE_ATR, type Atributos } from '../atributos';
import type { Carrera } from '../carrera';
import { ficha, partir } from '../jugadores';
import { ROL, ROLES, type Rol } from '../personal';
import { usd } from '../plata';
import { chance, entrada, faltan, laRonda, miPartida, principal, ranking, rival, torneo, type Temporada, type Torneo } from '../tour';
import { CARTAS_SUELTAS, PORTADAS, PREGUNTAS } from './todas';
import { PERSONAS, type Carta, type Cita, type Contra, type Da, type Momento, type Mundo, type Persona, type Quien, type Salida, type Titular } from './tipos';
import { aplicar, azarVida, contar, unidad, type Cambio, type Vida } from './vida';

const POR_ID = new Map([...CARTAS_SUELTAS, ...PREGUNTAS].map((c) => [c.id, c]));
const apellido = (id: string) => partir(ficha(id).nombre)[1], corto = (x: Torneo) => x.nombre.replace('Abierto de ', '');
const cita = (e: Temporada, x: Torneo, q: number): Cita => ({ nombre: corto(x), lugar: x.lugar, pais: x.pais, cat: x.cat, sup: x.sup, entras: entrada(e, x, q).va, local: !!x.pais && x.pais === ficha(e.yo).pais });
const GOLPES = ['derecha', 'reves', 'saque', 'resto', 'volea', 'slice', 'toque'] as (keyof Atributos)[];

/** Lo que las cartas pueden mirar y nombrar, sacado de la carrera de verdad. */
export function mundo(e: Temporada, dato: Record<string, string> = {}): Mundo {
  const c = e.c!, v = c.vida!, f = ficha(e.yo), tabla = ranking(e), yo = tabla.find((x) => x.id === e.yo)!, [n, a] = partir(f.nombre), id = rival(e), orden = GOLPES.map((k) => [c.notas[k], NOMBRE_ATR[k].toLowerCase()] as const).sort((x, y) => y[0] - x[0]), u = v.ultimo, uno = unidad(yo.puesto), R = v.rival;
  let contra: Contra | undefined; if (id && miPartida(e)) contra = { id, apellido: apellido(id), puesto: tabla.find((x) => x.id === id)?.puesto ?? 999, ronda: laRonda(e), falta: faltan(e), h2h: [...(v.duelos[id] ?? [0, 0])] as [number, number], esRival: R?.id === id, esAmigo: v.amigo === id, favorito: chance(e, e.yo, id, torneo(e)) < 0.5 };
  return {
    nombre: n || a, apellido: a, edad: c.edad, pais: f.pais, zurdo: !!f.zurdo, reves: f.reves, puesto: yo.puntos ? yo.puesto : 2400, mejor: yo.puntos ? e.mejor : 2400, ano: e.ano, sem: principal(e).sem, va: v.va, energia: Math.round(c.energia), animo: Math.round(v.animo), plata: c.plata, pobre: c.plata < 3 * Math.max(uno, 1100), lesion: c.lesion?.nombre,
    racha: v.racha, ganados: e.ganados, perdidos: e.perdidos, titulos: e.titulos.length, titulosAno: e.titulos.filter((t) => t.ano === e.ano).length, torneosAno: c.torneos, sinJugar: v.sinJugar,
    ultimo: u && { ...u, apellido: apellido(u.id), hace: v.va - u.va }, torneo: cita(e, principal(e), yo.puesto), juegas: e.cuadro ? cita(e, torneo(e), yo.puesto) : undefined, contra,
    equipo: Object.fromEntries(ROLES.filter((r) => c.equipo[r]).map((r) => [r, ROL[r].gente[c.equipo[r]! - 1]])) as Partial<Record<Rol, string>>, contratos: c.contratos.map((x) => x.marca), amigo: apellido(v.amigo), rival: R && apellido(R.id), contraRival: R ? ([...(v.duelos[R.id] ?? [0, 0])] as [number, number]) : [0, 0],
    conf: (p) => Math.round(v.conf[p]), hizo: (k) => v.marcas[k] !== undefined, hace: (k) => (v.marcas[k] === undefined ? 999 : v.va - v.marcas[k]), us: (k) => usd(Math.abs(k) * uno), fuerte: orden[0][1], flojo: orden.at(-1)![1], dato,
  };
}

export const vivas = (c: Carta, m: Mundo): Salida[] => c.salidas.filter((s) => !s.si || s.si(m));
const sirve = (c: Carta, m: Mundo) => { try { return (!c.si || c.si(m)) && vivas(c, m).length > 1; } catch { return false; } };
const fresca = (v: Vida, c: Carta) => v.vistas[c.id] === undefined || (!c.una && v.va - v.vistas[c.id] >= (c.cada ?? 52));
const NO_ESPERAN = CARTAS_SUELTAS.filter((c) => c.noEspera);
/** Que tan seguido habla la gente en cada momento, si no hay nada pendiente. Todos miran el mismo reloj: hace cuanto que no te habla nadie. Si hay algo grave (peso 9 o mas) sale eso y al tiro; con una lesion hablan mas. */
const HABLA: Record<Momento, number> = { semana: 0, llegada: 0.3, antes: 0.25, despues: 0.3, pretemporada: 1 };
function abrir(v: Vida, c: Carta, dato?: Record<string, string>) { v.carta = { id: c.id, ...(dato ? { dato } : {}) }; v.vistas[c.id] = v.va; v.ultimaCarta = v.va; v.cuantas++; v.ultimoQuien = c.de; if (c.id.startsWith('inicio-') && !c.citada) v.marcas.inicio = v.va; return c; }
function sortear<T>(v: Vida, l: T[], peso: (x: T) => number): T | undefined { let s = l.reduce((n, x) => n + peso(x), 0); if (!l.length || s <= 0) return undefined; s *= azarVida(v); for (const x of l) if ((s -= peso(x)) <= 0) return x; return l.at(-1); }

export const cartaAbierta = (e: Temporada) => { const k = e.c?.vida?.carta, c = k && POR_ID.get(k.id); return c && { carta: c, dato: k!.dato ?? {} }; };
/** Saca la carta que toca en este momento y la deja guardada en la carrera antes de mostrarla. Quien llama guarda la temporada. */
export function sacar(e: Temporada, momento: Momento): boolean {
  const v = e.c?.vida; if (!v) return false; if (v.carta) { if (POR_ID.has(v.carta.id)) return true; v.carta = undefined; }
  const libre = momento === 'semana' || momento === 'pretemporada'; if (libre) { if (v.turno === v.va) return false; v.turno = v.va; }
  for (const x of v.citas.filter((q) => q.semana <= v.va && POR_ID.get(q.carta)?.cuando === momento).sort((p, q) => p.semana - q.semana)) { const c = POR_ID.get(x.carta)!; if (!sirve(c, mundo(e, x.dato))) continue; v.citas = v.citas.filter((q) => q !== x); abrir(v, c, x.dato); return true; }
  const pide = (v.cuantas > 0 && !libre ? NO_ESPERAN : CARTAS_SUELTAS).filter((c) => c.cuando === momento && !c.citada && fresca(v, c)); if (!pide.length) return false; const m = mundo(e), l = pide.filter((c) => sirve(c, m)); if (!l.length) return false;
  const calla = v.va - v.ultimaCarta, urge = Math.max(...l.map((c) => c.peso ?? 1)), grave = l.filter((c) => (c.peso ?? 1) >= 9);
  const p = momento === 'pretemporada' || v.ultimaCarta < 0 || grave.length ? 1 : momento === 'semana' ? (m.lesion ? (calla > 1 ? 1 : 0.5) : calla > 3 ? 0.6 : calla > 2 ? 0.3 : calla > 1 ? 0.1 : HABLA.semana) : Math.min(1, HABLA[momento] * Math.max(1, urge / 2.5)) * (calla > 1 ? 0.5 : 0.1); if (azarVida(v) > p) return false;
  const c = sortear(v, grave.length ? grave : l, (x) => (x.peso ?? 1) * (x.de === v.ultimoQuien ? 0.35 : 1) * (v.vistas[x.id] === undefined ? 1 : 0.5)); if (!c) return false; abrir(v, c); return true;
}

const da = (x: Da, m: Mundo) => (typeof x === 'function' ? x(m) : x);
/** Lo que se ve antes de elegir: cada boton con lo que mueve. */
export function salidas(e: Temporada) { const k = cartaAbierta(e); if (!k) return []; const m = mundo(e, k.dato); return vivas(k.carta, m).map((s) => ({ t: s.t, mueve: contar(e.c!, da(s.da, m)), riesgo: s.azar?.avisa })); }
export interface Respuesta { de: Quien; t: string; dice: string; cambios: Cambio[]; cae: boolean }
export function responder(e: Temporada, i: number): Respuesta | undefined {
  const k = cartaAbierta(e); if (!k) return undefined; const c = e.c!, v = c.vida!, m = mundo(e, k.dato), s = vivas(k.carta, m)[i]; if (!s) return undefined;
  const cae = !!s.azar && azarVida(v) < s.azar.p, x = da(cae ? s.azar!.da : s.da, m), cambios = contar(c, x), dice = cae ? s.azar!.dice : typeof s.dice === 'function' ? s.dice(m) : s.dice; aplicar(c, x, !!e.cuadro && !e.listo); v.carta = undefined;
  for (const p of new Set([k.carta.de, ...Object.keys(x.conf ?? {})])) if (PERSONAS.includes(p as Persona)) v.recuerdos[p as Persona] = { t: s.t, va: v.va }; return { de: k.carta.de, t: s.t, dice, cambios, cae };
}
export const textoCarta = (e: Temporada) => { const k = cartaAbierta(e); if (!k) return ''; return typeof k.carta.texto === 'function' ? k.carta.texto(mundo(e, k.dato)) : k.carta.texto; };

/** La portada del diario al terminar un torneo. */
export function portada(e: Temporada): Titular | undefined { const v = e.c?.vida; if (!v) return undefined; const m = mundo(e); return sortear(v, PORTADAS.filter((t) => { try { return t.si(m); } catch { return false; } }), (t) => t.peso ** 1.6); }
export type { Carrera };
