import { NOMBRE_ATR, type Atributos } from '../atributos';
import type { Categoria } from '../calendario';
import type { Carrera, Cuentas } from '../carrera';
import { ficha, INVENTADOS, partir } from '../jugadores';
import { nivelBase, suerteDe } from '../nivel';
import { usd } from '../plata';
import { ESTADOS } from './estados';
import { acostumbrar } from './tacto';
import { PERSONAS, type Efecto, type Persona, type Promesa, type Quien, type Reto } from './tipos';

/** Un partido ya jugado, como lo recuerda la gente. va es la semana de la carrera en que fue. */
export interface Hecho { id: string; puesto: number; gane: boolean; marcador: string; ronda: string; falta: number; torneo: string; cat: Categoria; va: number; jugado: boolean; sorpresa: number; remontada: boolean; paliza: boolean; aces: number; dobles: number; winners: number; errores: number; larga: number; quiebres: number; chances: number }
/** Lo que se cuenta en la cancha. Al simular no hay. */
export type Cuenta = Pick<Hecho, 'aces' | 'dobles' | 'winners' | 'errores' | 'larga' | 'quiebres' | 'chances'> & { remontada?: boolean };
export interface Compromiso { id: string; a: Persona; texto: string; reto: Reto; hasta: number; lleva: number; bien: Efecto; mal: Efecto; diceBien: string; diceMal: string }
/** Algo que se movio, listo para mostrarse. */
export interface Cambio { q: 'plata' | 'puntos' | 'energia' | 'animo' | 'persona' | 'estado' | 'lesion' | 'golpe' | 'torneo' | 'fama' | 'ranking'; t: string; bien: boolean }
export interface Aviso { de: Quien; t: string; bien: boolean; cambios: Cambio[] }
export interface Rival { id: string; desde: number; cruces: number; etapa: number }
export interface Meta { id: string; t: string; tipo: 'puesto' | 'titulos' | 'ganados' | 'ronda'; n: number; cat?: Categoria; premio: number; nivel: 0 | 1 | 2; parte: number; lleva: number; lista?: true; /** Ya te preguntaron si vas por otra. */ sigue?: true }
export interface Recorte { ano: number; sem: number; t: string; baja: string }
export interface Vida {
  v: 1; semilla: number; /** Semanas desde que partio la carrera. */ va: number; puesto: number;
  animo: number; conf: Record<Persona, number>; recuerdos: Partial<Record<Persona, { t: string; va: number }>>;
  marcas: Record<string, number>; vistas: Record<string, number>; citas: { carta: string; semana: number; dato?: Record<string, string> }[];
  /** La carta abierta. Se guarda antes de mostrarla: cerrar y abrir el juego no la cambia. */
  carta?: { id: string; dato?: Record<string, string> }; turno: number; ultimaCarta: number; cuantas: number; ultimoQuien?: Quien; prensa: number;
  estados: { id: string; quedan: number }[]; promesas: Compromiso[]; avisos: Aviso[]; caja: { entra: Cuentas; sale: Cuentas; xp: number };
  amigo: string; rival?: Rival; duelos: Record<string, [number, number]>; racha: number; sinJugar: number; ultimo?: Hecho; torneos: number;
  /** Cuanto se corre la dificultad a tu medida, y con cuantos partidos lo aprendio. */ escalera?: [corre: number, partidos: number]; /** Segundos de tus ultimos cinco partidos. */ tarda?: Partial<Record<'momentos' | 'completo', number[]>>;
  /** Las pantallas que faltan por ver. Las escribe conectar.ts. */ espera?: object[]; /** Los golpes a los que ya te acostumbraste: lo que subas por encima se siente en la cancha. */ huella?: Atributos; /** El golpe que te pidio tu entrenador en la ultima nota, y cuando. */ pide?: [golpe: keyof Atributos, va: number]; /** Las razones de la ultima nota, para no repetirlas. */ dichas?: string[]; /** El plan que usas cuando el partido no pide pensarlo. */ siempre?: string; /** Lo que dejo una semana tranquila, en una linea. Sale en Hoy en vez del cierre entero. */ paso?: string;
  lesion?: [nombre: string, semanas: number]; casa?: number; invita?: number; meta?: Meta; plan?: string; estrellas: Record<string, number>; hechos: Record<string, number>; diario: Recorte[];
}

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), TOPE = 99, NORMAL = 55;
export const azarVida = (v: Vida) => { let x = (v.semilla = (v.semilla + 0x6d2b79f5) | 0); x = Math.imul(x ^ (x >>> 15), 1 | x); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
/** El companero de viaje: alguien inventado de tu nivel, ojala de tu pais o de cerca, para que un dia te toque en el cuadro. */
function amigoDe(quien: string, semilla: number) {
  const yo = ficha(quien), n = Math.min(nivelBase(quien), -0.6), c = INVENTADOS.filter((j) => j.id !== quien).map((j) => ({ id: j.id, d: Math.abs(nivelBase(j.id) - n) - (j.pais === yo.pais ? 0.5 : 0) + 0.4 * suerteDe(`${semilla}|${j.id}|amigo`) }));
  return c.sort((a, b) => a.d - b.d)[0].id;
}
export function nuevaVida(quien: string, puesto: number, semilla = Math.floor(suerteDe(`${quien}|vida`) * 2 ** 31)): Vida {
  return { v: 1, semilla, va: 0, puesto, animo: NORMAL + 5, conf: Object.fromEntries(PERSONAS.map((p) => [p, p === 'casa' ? 65 : 50])) as Record<Persona, number>, recuerdos: {}, marcas: {}, vistas: {}, citas: [], turno: -1, ultimaCarta: -1, cuantas: 0, prensa: -9, estados: [], promesas: [], avisos: [], caja: { entra: {}, sale: {}, xp: 0 }, amigo: amigoDe(quien, semilla), duelos: {}, racha: 0, sinJugar: 0, torneos: 0, estrellas: {}, hechos: {}, diario: [] };
}

/** La raya de cada barra en Tu gente: con mas confianza que eso, esa persona te da lo suyo. Cada una esta donde se llega con trabajo y se puede perder. */
export const RAYA = { entrenador: 70, casa: 75, agente: 55, amigo: 70, hinchas: 85 };
export const cree = (c: { vida?: Vida }, p: keyof typeof RAYA) => !!c.vida && c.vida.conf[p] >= RAYA[p];
/** Lo que los estados y el animo le hacen a tus golpes. Entra en enCancha, asi que vale igual jugando y simulando. */
export function golpesVida(v?: Vida): Partial<Atributos> {
  const o: Partial<Atributos> = {}; if (!v) return o;
  for (const { id } of v.estados) { const da = ESTADOS[id]?.da ?? {}; for (const k of Object.keys(da) as (keyof Atributos)[]) o[k] = (o[k] ?? 0) + da[k]!; }
  o.mente = (o.mente ?? 0) + entre((v.animo - NORMAL) / 12, -4, 3) + (v.conf.hinchas >= RAYA.hinchas ? 3 : 0); return o;
}
export function ponerEstado(v: Vida, id: string, quedan: number) { if (!ESTADOS[id]) return; const x = v.estados.find((y) => y.id === id); if (x) x.quedan = Math.max(x.quedan, quedan); else v.estados.push({ id, quedan }); if (v.estados.length > 5) v.estados.shift(); }
export const sacarEstado = (v: Vida, id: string) => { v.estados = v.estados.filter((x) => x.id !== id); };

/** Una unidad de plata de las cartas: lo que pesa una semana de torneo con ese ranking. */
export const unidad = (puesto: number) => { const n = Math.max(600, 120000 / (puesto + 2) ** 0.75), d = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / d) * d; };
const anota = (o: Cuentas, k: string, n: number) => { if (n) o[k] = (o[k] ?? 0) + n; };
/** La plata y los puntos entran al tiro y quedan anotados para la cuenta de la semana. */
export function platita(c: Carrera, n: number, por = 'Decisiones') { const v = c.vida!, x = Math.round(n); if (!x) return; c.plata += x; anota(x > 0 ? v.caja.entra : v.caja.sale, por, Math.abs(x)); }
export function puntitos(c: Carrera, n: number) { const x = Math.max(-c.xp, Math.round(n)); c.xp += x; c.vida!.caja.xp += x; return x; }

/** Aplica lo que trae una respuesta o una promesa. dentro: ya estas jugando un torneo, asi que una lesion espera a que termine. */
/** La confianza cuesta mas mientras mas alta esta: asi ninguna barra queda pegada en 100 ni en 0, y toda respuesta sigue contando. */
const rinde = (q: number, d: number) => entre(q + d * Math.min(1, (d > 0 ? 100 - q : q) / 50), 0, 100);
export function aplicar(c: Carrera, x: Efecto, dentro: boolean) {
  const v = c.vida!; if (x.plata) platita(c, x.plata * unidad(v.puesto)); if (x.xp) puntitos(c, x.xp);
  if (x.energia) c.energia = entre(c.energia + x.energia, 0, 100); if (x.animo) v.animo = entre(v.animo + x.animo, 0, 100);
  for (const p of Object.keys(x.conf ?? {}) as Persona[]) if (p !== 'rival' || v.rival) v.conf[p] = rinde(v.conf[p], x.conf![p]!);
  if (x.estado) ponerEstado(v, ...x.estado); if (x.quita) sacarEstado(v, x.quita);
  for (const k of Object.keys(x.sube ?? {}) as (keyof Atributos)[]) { c.notas[k] = entre(c.notas[k] + x.sube![k]!, 20, TOPE); c.techo[k] = Math.max(c.techo[k], c.notas[k]); }
  if (x.marca) v.marcas[x.marca] = v.va; if (x.borra) delete v.marcas[x.borra];
  if (x.vuelve) { const [a, b] = x.vuelve.entre; v.citas.push({ carta: x.vuelve.carta, semana: v.va + Math.round(a + azarVida(v) * (b - a)), ...(x.vuelve.dato ? { dato: x.vuelve.dato } : {}) }); }
  if (x.promete) prometer(v, x.promete);
  if (x.lesion) { if (dentro) v.lesion = x.lesion; else if (!c.lesion) c.lesion = { nombre: x.lesion[0], semanas: x.lesion[1] }; }
  if (x.casa) v.casa = v.va; if (x.invita) v.invita = v.va; if (x.fama) c.fama = entre(c.fama * (1 + x.fama), 0.55, 1.6);
}
export function prometer(v: Vida, p: Promesa) { v.promesas = v.promesas.filter((q) => q.id !== p.id); v.promesas.push({ id: p.id, a: p.a, texto: p.texto, reto: p.reto, hasta: v.va + p.semanas, lleva: 0, bien: p.bien, mal: p.mal, diceBien: p.diceBien, diceMal: p.diceMal }); if (v.promesas.length > 3) v.promesas.shift(); }
export const metaReto = (r: Reto) => (r.tipo === 'ganar' || r.tipo === 'seguidos' || r.tipo === 'entrenar' ? r.n : 1);
/** Quedarte esta semana o la invitacion valen solo la semana en que se dieron. */
export const enCasa = (c?: Carrera) => !!c?.vida && c.vida.casa === c.vida.va, invitado = (c?: Carrera) => !!c?.vida && c.vida.invita === c.vida.va;

const NOMBRES: Record<Persona, string> = { entrenador: 'Entrenador', casa: 'Tu casa', agente: 'Representante', amigo: '', rival: '', hinchas: 'Hinchas' }, signo = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}`;
export const nombrePersona = (v: Vida, p: Persona) => (p === 'amigo' ? partir(ficha(v.amigo).nombre)[1] : p === 'rival' ? (v.rival ? partir(ficha(v.rival.id).nombre)[1] : 'Rival') : NOMBRES[p]);
/** Lo que mueve un efecto, dicho corto. */
export function contar(c: Carrera, x: Efecto): Cambio[] {
  const v = c.vida!, o: Cambio[] = [], pon = (q: Cambio['q'], t: string, bien: boolean) => o.push({ q, t, bien }); if (x.plata) { const n = x.plata * unidad(v.puesto); pon('plata', `${n > 0 ? '+' : '−'}${usd(Math.abs(n))}`, n > 0); }
  if (x.lesion) pon('lesion', `${x.lesion[0]}: ${x.lesion[1] === 1 ? 'una semana' : `${x.lesion[1]} semanas`}`, false); if (x.sube) for (const k of Object.keys(x.sube) as (keyof Atributos)[]) pon('golpe', `${NOMBRE_ATR[k]} ${signo(x.sube[k]!)}`, x.sube[k]! > 0);
  if (x.xp) pon('puntos', `${signo(x.xp)} ${Math.abs(x.xp) === 1 ? 'punto' : 'puntos'}`, x.xp > 0); if (x.energia) pon('energia', `${signo(x.energia)} energía`, x.energia > 0); if (x.animo) pon('animo', `${signo(x.animo)} ánimo`, x.animo > 0);
  if (x.estado && ESTADOS[x.estado[0]]) { const q = ESTADOS[x.estado[0]]; pon('estado', `${q.nombre}, ${x.estado[1] === 1 ? '1 partido' : `${x.estado[1]} partidos`}`, !q.malo); } if (x.casa) pon('torneo', 'No juegas esta semana', false); if (x.invita) pon('torneo', 'Invitación al torneo', true); if (x.fama) pon('fama', `Auspicios ${signo(x.fama * 100)} %`, x.fama > 0);
  for (const p of Object.keys(x.conf ?? {}) as Persona[]) { const d = x.conf![p]!; if (d && (p !== 'rival' || v.rival)) pon('persona', `${nombrePersona(v, p)} ${signo(Math.sign(d) * Math.max(1, Math.abs(rinde(v.conf[p], d) - v.conf[p])))}`, d > 0); } return o;
}
function cumplir(c: Carrera, p: Compromiso, bien: boolean) {
  const v = c.vida!, x = bien ? p.bien : p.mal, cambios = contar(c, x); v.promesas = v.promesas.filter((q) => q !== p); aplicar(c, x, true); v.avisos.push({ de: p.a, t: bien ? p.diceBien : p.diceMal, bien, cambios }); if (v.avisos.length > 3) v.avisos.shift(); v.marcas[`promesa-${p.id}-${bien ? 'si' : 'no'}`] = v.va; v.hechos[bien ? 'cumplidas' : 'fallidas'] = (v.hechos[bien ? 'cumplidas' : 'fallidas'] ?? 0) + 1;
}

export interface DelPartido { id: string; puesto: number; gane: boolean; marcador: string; ronda: string; falta: number; torneo: string; cat: Categoria; /** Chance que tenias de ganar. */ chance: number; solo: boolean; cuenta?: Cuenta }
const GRANDE = ['slam', 'mil', 'finales'];
/** marcador viene con los juegos de quien gano primero, como en el cuadro. */
export function partidoVida(c: Carrera, d: DelPartido) {
  const v = c.vida; if (!v) return; const sets = d.marcador.split(', ').map((s) => s.split('-').map(Number)), suyos = sets.reduce((s, [a]) => s + (a || 0), 0), otros = sets.reduce((s, [, b]) => s + (b || 0), 0), k = d.cuenta, g = d.gane;
  const sorpresa = Math.round((g ? entre((0.5 - d.chance) * 2, 0, 1) : -entre((d.chance - 0.5) * 2, 0, 1)) * 100) / 100, vuelta = k?.remontada ?? (sets.length > 1 && sets[0][0] < sets[0][1]);
  v.ultimo = { id: d.id, puesto: d.puesto, gane: g, marcador: d.marcador, ronda: d.ronda, falta: d.falta, torneo: d.torneo, cat: d.cat, va: v.va, jugado: !d.solo, sorpresa, remontada: g && vuelta, paliza: otros <= suyos * 0.34, aces: k?.aces ?? 0, dobles: k?.dobles ?? 0, winners: k?.winners ?? 0, errores: k?.errores ?? 0, larga: k?.larga ?? 0, quiebres: k?.quiebres ?? 0, chances: k?.chances ?? 0 };
  const h = (v.duelos[d.id] ??= [0, 0]); h[g ? 0 : 1]++; v.racha = g ? Math.max(1, v.racha + 1) : Math.min(-1, v.racha - 1); if (v.rival?.id === d.id) v.rival.cruces++;
  for (const x of v.estados) x.quedan--; v.estados = v.estados.filter((x) => x.quedan > 0 && !(ESTADOS[x.id]?.racha && !g)); if (g && v.racha >= 5) ponerEstado(v, 'racha', 99);
  const grande = GRANDE.includes(d.cat); v.animo = entre(v.animo + (g ? 3 + 5 * Math.max(0, sorpresa) + (d.falta ? 0 : grande ? 14 : 8) : (-3 + 5 * Math.min(0, sorpresa) + (d.chance < 0.3 ? 2 : 0)) * (cree(c, 'amigo') ? 0.5 : 1)), 0, 100);
  v.conf.hinchas = rinde(v.conf.hinchas, g ? (d.falta ? (sorpresa > 0.3 && grande ? 2 : 0) : grande ? 8 : 3) : sorpresa < -0.5 && grande ? -2 : 0); if (g && sorpresa > 0.3) v.conf.entrenador = rinde(v.conf.entrenador, 1);
  const llego = g ? d.falta : d.falta + 1;
  for (const p of [...v.promesas]) {
    const r = p.reto; if (r.tipo === 'ganar') p.lleva += g ? 1 : 0; else if (r.tipo === 'seguidos') p.lleva = g ? p.lleva + 1 : 0; else if (r.tipo === 'ronda') { if (llego <= r.falta && (!r.grande || grande)) p.lleva = 1; }
    else if (r.tipo === 'vencer' && g && (r.a === 'mejor' ? d.puesto < v.puesto : d.id === (r.a === 'rival' ? v.rival?.id : v.amigo))) p.lleva = 1;
    if (r.tipo !== 'puesto' && r.tipo !== 'entrenar' && p.lleva >= metaReto(r)) cumplir(c, p, true);
  }
}

export interface DeLaSemana { jugue: boolean; entreno: boolean; descanso: boolean; semanas: number; puesto: number }
/** Se llama al cerrar la semana. Devuelve la plata y los puntos que movieron las decisiones, para el parte. */
export function semanaVida(c: Carrera, d: DeLaSemana) {
  const v = c.vida; if (!v) return { entra: {}, sale: {}, xp: 0 }; v.puesto = d.puesto; if (d.jugue) { v.sinJugar = 0; v.torneos++; } else v.sinJugar += d.semanas;
  v.animo = entre(v.animo + (NORMAL - v.animo) * 0.12 + (d.descanso ? 3 : 0), 0, 100); const hoy = v.va + d.semanas;
  for (const p of [...v.promesas]) { const r = p.reto; if (r.tipo === 'entrenar' && d.entreno) p.lleva++; if (r.tipo === 'puesto' && d.puesto <= r.n) p.lleva = 1; if (p.lleva >= metaReto(r)) cumplir(c, p, true); else if (hoy > p.hasta) cumplir(c, p, false); }
  if (v.lesion) { if (!c.lesion) c.lesion = { nombre: v.lesion[0], semanas: v.lesion[1] + d.semanas }; v.lesion = undefined; }
  const caja = v.caja; v.caja = { entra: {}, sale: {}, xp: 0 }; return caja;
}
/** Parte otra semana. */
export function otraSemana(c: Carrera, semanas: number) { const v = c.vida; if (!v) return; acostumbrar(c, semanas); v.va += semanas; v.cuantas = 0; v.plan = undefined; v.citas = v.citas.filter((x) => v.va - x.semana < 30); }

/** Fin de ano: se revisa la meta y pasan las semanas de pretemporada. Devuelve lo que se cuenta en el cierre. */
export function anoVida(c: Carrera, d: { puesto: number; titulos: number; semanas: number }): string[] {
  const v = c.vida; if (!v) return []; const notas: string[] = []; acostumbrar(c, d.semanas); v.puesto = d.puesto; v.torneos = 0; v.va += d.semanas; for (const p of v.promesas) p.hasta += d.semanas; v.cuantas = 0; v.sinJugar = 0; v.animo = entre(v.animo + (NORMAL + 5 - v.animo) * 0.5, 0, 100); v.estados = v.estados.filter((x) => x.quedan > 3 || ESTADOS[x.id]?.racha);
  return notas;
}
