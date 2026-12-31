import { contactoMundo } from '../../figura/golpes';
import type { Formato, Lado } from '../../sim/arbitro';
import type { Superficie } from '../../sim/pelota';
import { ATR, type Atributos } from '../atributos';
import { JUEGO, type Ficha } from '../jugadores';
import type { Partido, Suceso } from '../partido';
import type { Stats } from '../stats';
import type { Efecto } from './tipos';

/** El plan antes del partido: una idea para jugar y una meta que se puede contar. */

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const NORMAL: Atributos = { derecha: 75, reves: 75, saque: 75, resto: 75, volea: 75, slice: 75, toque: 75, piernas: 75, fondo: 75, mente: 75 };
export const notasDe = (f: Pick<Ficha, 'id'>): Atributos => ATR[f.id] ?? NORMAL;

// ---------- lo que se oye en la cancha ----------
const DE_REVES = ['reves1', 'reves2', 'cortado', 'voleaR', 'dejadaR', 'globoR'];
/** Lado de la derecha de ese jugador, en x: 1 o -1. */
export const ladoDerecha = (p: Partido, l: Lado) => Math.sign(contactoMundo(p.j[l].f, 'drive', -p.campo(l)).x) || 1;
/** Cuenta golpes a partir de los sucesos del partido. No toca nada. */
export class Oido {
  /** Golpes de cada uno por su derecha y por su reves, sin el saque. */
  golpes: [Record<'derecha' | 'reves', number>, Record<'derecha' | 'reves', number>] = [{ derecha: 0, reves: 0 }, { derecha: 0, reves: 0 }];
  /** Errores tuyos por lado. */
  errores = { derecha: 0, reves: 0 };
  dejadas = 0; cortadas = 0;
  /** Donde cayeron tus saques: 1 abierto, -1 a la T, 0 al cuerpo. */
  saques: number[] = [];
  /** Los saques de el: 1 si fue a tu reves, -1 a tu derecha. */
  suyos: number[] = [];
  /** Puntos seguidos: positivos los tuyos. */
  racha = 0;
  private ultimo?: { quien: Lado; saque: boolean; lado: 'derecha' | 'reves' }; private solto = false;
  oye(p: Partido, s: Suceso) {
    if (s.tipo === 'turno') { this.ultimo = undefined; this.solto = false; }
    else if (s.tipo === 'golpe') {
      const g = p.j[s.quien].golpe ?? 'drive', lado = DE_REVES.includes(g) ? 'reves' : 'derecha'; this.ultimo = { quien: s.quien, saque: s.saque, lado }; if (s.saque) return; this.golpes[s.quien][lado]++;
      if (!s.quien) { if (g === 'cortado' || g === 'cortadoDrive') this.cortadas++; else if (g === 'dejadaD' || g === 'dejadaR') this.solto = true; }
    } else if (s.tipo === 'bote' && s.cuenta && this.ultimo?.saque) {
      const x = Math.abs(s.x); if (this.ultimo.quien) this.suyos.push(Math.sign(s.x) * (x - 2.06) * ladoDerecha(p, 0) < 0 ? 1 : -1); else this.saques.push(x > 2.7 ? 1 : x < 1.5 ? -1 : 0); this.ultimo.saque = false;
    } else if (s.tipo === 'fallo' && s.fallo.tipo === 'punto') {
      const g = s.fallo.para; this.racha = g ? Math.min(-1, this.racha - 1) : Math.max(1, this.racha + 1); if (!g && this.solto) this.dejadas++;
      if (g && this.ultimo && !this.ultimo.quien && ['Fuera', 'A la red', 'No pasó la red'].includes(s.fallo.motivo)) this.errores[this.ultimo.lado]++; this.solto = false;
    }
  }
}

// ---------- los planes ----------
/** Lo que se sabe antes de entrar. mios son tus golpes de hoy (enCancha en la carrera). ultimo es el plan que usaste la vez anterior. */
export interface Previa { yo: Ficha; rival: Ficha; sup: Superficie; formato: Formato; momentos: boolean; chance: number; mios?: Atributos; energia?: number; ultimo?: string; /** Cuantos puntos se juegan en los momentos. Las metas estan pensadas para 16. */ puntos?: number }
interface Mira extends Previa { m: Atributos; r: Atributos; j: NonNullable<(typeof JUEGO)[string]> }
export interface Plan {
  id: string; t: string; familia: 'saque' | 'resto' | 'fondo' | 'red' | 'cabeza';
  /** Cuanto calza con este rival. Lo normal anda entre 0 y 1. */
  va: (e: Mira) => number;
  dice: (e: Mira) => string;
  meta: (n: number) => string;
  /** Cuanto hay que juntar en un partido de 45 puntos y en los momentos, que son unos 16. */
  pide: [partido: number, momentos: number];
  cuenta: (s: [Stats, Stats], o: Oido) => number;
}
export const PLANES: Plan[] = [
  { id: 'reves', t: 'A su revés', familia: 'fondo', va: (e) => 0.35 + (e.r.derecha - e.r.reves) / 22 + (e.rival.reves === 1 && e.sup === 'arcilla' ? 0.15 : 0), dice: (e) => (e.r.derecha - e.r.reves > 5 ? 'Su derecha mata. El revés, no tanto: cárgale ese lado.' : e.rival.reves === 1 ? 'Pega el revés a una mano. Hazlo pegar muchos.' : 'Por el revés no te hace daño. Juega ahí y espera la tuya.'), meta: (n) => `Que pegue ${n} reveses`, pide: [30, 11], cuenta: (_, o) => o.golpes[1].reves },
  { id: 'derecha', t: 'A su derecha', familia: 'fondo', va: (e) => 0.05 + (e.r.reves - e.r.derecha) / 12, dice: () => 'Su mejor golpe es el revés. Llévalo al otro lado.', meta: (n) => `Que pegue ${n} derechas`, pide: [32, 12], cuenta: (_, o) => o.golpes[1].derecha },
  { id: 'alargar', t: 'Alargar los puntos', familia: 'fondo', va: (e) => 0.3 + (e.m.fondo - e.r.fondo) / 28 + (0.62 - e.rival.estilo.seguridad) * 0.7 + (e.sup === 'arcilla' ? 0.12 : 0) - ((e.energia ?? 80) < 50 ? 0.35 : 0), dice: (e) => (e.r.fondo < 72 ? 'Le falta aire. Si el punto se alarga, es tuyo.' : 'Se apura solo. Una pelota más y se equivoca.'), meta: (n) => `Gana ${n} puntos de 5 golpes o más`, pide: [8, 3], cuenta: ([s]) => s.medios + s.largos },
  { id: 'cortos', t: 'Puntos cortos', familia: 'saque', va: (e) => 0.25 + (e.r.fondo - e.m.fondo) / 30 + (e.rival.estilo.seguridad - 0.62) * 0.5 + (e.sup === 'pasto' ? 0.15 : 0) + ((e.energia ?? 80) < 55 ? 0.3 : 0), dice: (e) => ((e.energia ?? 80) < 55 ? 'Andas justo de piernas. Termina rápido cada punto.' : 'De fondo no se cansa nunca. Pega primero.'), meta: (n) => `Gana ${n} puntos de 4 golpes o menos`, pide: [13, 5], cuenta: ([s]) => s.cortos },
  { id: 'red', t: 'Subir a la red', familia: 'red', va: (e) => 0.18 + (e.m.volea - 72) / 45 + (e.j.atras ?? 0) * 0.35 + (e.sup === 'pasto' ? 0.15 : 0), dice: (e) => ((e.j.atras ?? 0) > 0.4 ? 'Juega muy atrás. Sube y te queda la cancha entera.' : 'No le gusta pasar. Sube con cada pelota corta.'), meta: (n) => (n === 1 ? 'Gana un punto en la red' : `Gana ${n} puntos en la red`), pide: [5, 2], cuenta: ([s]) => s.redGana },
  { id: 'primero', t: 'Primer saque adentro', familia: 'saque', va: (e) => 0.3 + (e.r.resto - 78) / 26 + (72 - e.m.saque) / 90, dice: (e) => (e.r.resto > 82 ? 'Tu segundo se lo come. Que entre el primero.' : 'Mete el primero, aunque sea más suave.'), meta: (n) => `Mete ${n} primeros saques`, pide: [14, 5], cuenta: ([s]) => s.primeros },
  { id: 'segundo', t: 'Atacar su segundo saque', familia: 'resto', va: (e) => 0.3 + (0.53 - e.rival.gana2) * 5 + (e.rival.doble - 0.035) * 6 + (e.m.resto - 75) / 60, dice: (e) => (e.rival.doble > 0.045 ? 'Hace muchas dobles. Apúralo y se cae solo.' : 'Su segundo saque queda ahí. Métete en la cancha.'), meta: (n) => (n === 1 ? 'Gana un punto con su segundo saque' : `Gana ${n} puntos con su segundo saque`), pide: [5, 2], cuenta: ([, s]) => s.saques - s.primeros - s.gana2 },
  { id: 'dejada', t: 'Sacarlo con dejadas', familia: 'red', va: (e) => 0.12 + (e.j.atras ?? 0.15) * 0.45 + (e.m.toque - 72) / 45 + (76 - e.r.piernas) / 45 + (e.sup === 'arcilla' ? 0.1 : 0), dice: (e) => (e.r.piernas < 74 ? 'Para adelante corre poco. Tírale una dejada.' : 'Te espera muy atrás. La dejada está regalada.'), meta: (n) => (n === 1 ? 'Gana un punto con dejada' : `Gana ${n} puntos con dejada`), pide: [3, 1], cuenta: (_, o) => o.dejadas },
  { id: 'cortado', t: 'Pelota baja', familia: 'fondo', va: (e) => 0.15 + (e.rival.altura - 1.88) * 2.6 + (e.m.slice - 72) / 50 + (e.sup === 'pasto' ? 0.2 : 0), dice: (e) => (e.rival.altura > 1.93 ? 'Es muy alto. Cortada bajita y que se agache.' : 'No le des ritmo. Córtale harto.'), meta: (n) => `Pega ${n} cortadas`, pide: [10, 4], cuenta: (_, o) => o.cortadas },
  { id: 'solido', t: 'Que se equivoque él', familia: 'cabeza', va: (e) => 0.25 + (0.62 - e.rival.estilo.seguridad) * 1.1 + (e.chance < 0.35 ? 0.15 : 0) + (74 - e.r.mente) / 60, dice: (e) => (e.r.mente < 72 ? 'Se desespera rápido. No le regales nada.' : 'Arriesga mucho. Devuélvelas todas.'), meta: (n) => `Sácale ${n} errores`, pide: [10, 4], cuenta: ([, s]) => s.errores },
  { id: 'abierto', t: 'Saque abierto', familia: 'saque', va: (e) => 0.2 + (e.m.saque - 72) / 45 + (78 - e.r.resto) / 40 + (e.j.atras ?? 0) * 0.15, dice: (e) => ((e.j.atras ?? 0) > 0.4 ? 'Resta de muy atrás. Saca abierto y te queda el otro lado.' : 'Restando no anda fino. Sácalo de la cancha.'), meta: (n) => `Saca abierto ${n} veces`, pide: [7, 3], cuenta: (_, o) => o.saques.filter((x) => x > 0).length },
  { id: 'mover', t: 'Hacerlo correr', familia: 'fondo', va: (e) => 0.25 + (79 - e.r.piernas) / 28 + (e.rival.altura > 1.95 ? 0.12 : 0), dice: (e) => (e.r.piernas < 75 ? 'Es lento de piernas. Un lado, otro lado.' : 'Parado te mata. Que nunca pegue quieto.'), meta: (n) => `Que corra ${n} metros`, pide: [420, 160], cuenta: ([, s]) => Math.round(s.metros) },
  { id: 'pasar', t: 'Pasarlo en la red', familia: 'resto', va: (e) => (e.rival.estilo.red - 0.45) * 1.4 + (e.j.saqueRed ?? 0) * 0.5 + (e.j.sube ?? 0) * 0.3, dice: () => 'Se te va a venir a la red. Baja, a los pies, y después pásalo.', meta: (n) => (n === 1 ? 'Gánale un punto en la red' : `Gánale ${n} puntos cuando suba`), pide: [3, 1], cuenta: ([, s]) => s.red - s.redGana },
];
export const planDe = (id?: string) => PLANES.find((x) => x.id === id);
/** Puntos de un partido completo, comparado con uno de 4 juegos. */
const LARGO = ({ games: g, sets: s }: Formato) => (g < 3 ? 0.55 : g < 5 ? 1 : 1.38) * (s === 1 ? 1 : s === 2 ? 2.5 : 4.2);
/** Los puntos que tendria un partido normal: con eso se miden las metas. */
export const cuantos = (e: Pick<Previa, 'formato' | 'momentos' | 'puntos'>) => (e.momentos ? e.puntos ?? 16 : 45 * LARGO(e.formato));
export const cuantoPide = (p: Plan, e: Pick<Previa, 'formato' | 'momentos' | 'puntos'>) => { const n = e.momentos ? (p.pide[1] * cuantos(e)) / 16 : p.pide[0] * LARGO(e.formato), paso = n > 100 ? 10 : 1; return Math.max(1, Math.round(n / paso) * paso); };

export interface Propuesta { plan: Plan; dice: string; meta: string; de: number; /** Para cuantos puntos esta pensada esa meta. */ por?: number; /** Lo propone tu entrenador. */ entrenador: boolean; /** Es el que usaste la vez anterior. */ repite: boolean }
/** Los tres que tocan contra este rival. El primero es el del entrenador. Siempre salen de familias distintas. */
export function proponer(e: Previa): Propuesta[] {
  const x: Mira = { ...e, m: e.mios ?? notasDe(e.yo), r: notasDe(e.rival), j: JUEGO[e.rival.id] ?? {} }, orden = PLANES.map((plan) => ({ plan, v: plan.va(x) })).sort((a, b) => b.v - a.v), van: Plan[] = [];
  for (const { plan } of orden) if (van.length < 3 && !van.some((q) => q.familia === plan.familia)) van.push(plan);
  return van.map((plan, i) => { const de = cuantoPide(plan, e); return { plan, dice: plan.dice(x), meta: plan.meta(de), de, por: cuantos(e), entrenador: !i, repite: plan.id === e.ultimo }; });
}
/** El plan de siempre, cuando el partido no pide pensarlo. Si contra este rival no calza, manda el del entrenador. */
export function deSiempre(l: Propuesta[], e: Previa): Propuesta[] {
  const q = planDe(e.ultimo); if (!q || l[0]?.plan.id === q.id) return l; const x: Mira = { ...e, m: e.mios ?? notasDe(e.yo), r: notasDe(e.rival), j: JUEGO[e.rival.id] ?? {} }; if (q.va(x) < 0.22) return l;
  const de = cuantoPide(q, e); return [{ plan: q, dice: q.dice(x), meta: q.meta(de), de, por: cuantos(e), entrenador: false, repite: true }, ...l.filter((p) => p.plan.id !== q.id)].slice(0, 3);
}

/** Sigue la meta durante el partido. main.ts le pasa cada suceso. */
export class Meta {
  lleva = 0; cumplida = false; readonly oido = new Oido(); private medio = false;
  constructor(readonly plan: Plan, public de: number, readonly delEntrenador = false, private por = 0) {}
  get texto() { return this.plan.meta(this.de); }
  get parte() { return Math.min(1, this.lleva / this.de); }
  /** Devuelve lo que hay que avisar, si pasó algo. A media meta el rival se incomoda un poco y al cumplirla, mas. */
  oye(p: Partido, s: Suceso): string | undefined {
    this.oido.oye(p, s); if (s.tipo !== 'fallo' && s.tipo !== 'golpe' && s.tipo !== 'bote') return; if (this.cumplida) return;
    this.lleva = Math.min(this.de, this.plan.cuenta(p.stats, this.oido)); if (this.lleva >= this.de) { this.cumplida = true; incomodar(p, this.medio ? 0.08 : 0.16); this.medio = true; return `Meta cumplida: ${this.texto.toLowerCase()}. Lo tienes incómodo.`; }
    if (!this.medio && this.de > 2 && this.lleva * 2 >= this.de) { this.medio = true; incomodar(p, 0.08); }
  }
  /** Al terminar. Ganar rapido no castiga: con menos puntos jugados, la meta pide menos. */
  cerrar(puntos: number) { if (this.cumplida || !this.por || puntos >= this.por) return; const paso = this.de > 100 ? 10 : 1; this.de = Math.max(1, Math.ceil((this.de * puntos) / this.por / paso) * paso); this.cumplida = this.lleva >= this.de; this.lleva = Math.min(this.de, this.lleva); }
  /** Premio al terminar. Si no se cumple no pasa nada malo. */
  premio(grande = false): Efecto { return this.cumplida ? { xp: grande ? 2 : 1, animo: 2, conf: { entrenador: this.delEntrenador ? 3 : 1 } } : {}; }
}
/** El rival falla un poco mas. Cambia una copia de su ficha: la original no se toca. */
export function incomodar(p: Partido, cuanto: number) { const f = p.j[1].f; p.j[1].f = { ...f, estilo: { ...f.estilo, seguridad: Math.max(0.2, f.estilo.seguridad - cuanto) } }; }

// ---------- con que llegas a la cancha ----------
/** Aire con que partes segun tu energia de la semana, de 0,55 a 1. */
export const aireDe = (energia: number) => entre(0.55 + (0.45 * energia) / 70, 0.55, 1);
const DUELE: Record<string, number> = { rodilla: 0.35, hombro: 0.25, muneca: 0.25 };
export const dolorDe = (estados: string[], lesion = false) => Math.max(lesion ? 0.4 : 0, ...estados.map((x) => DUELE[x] ?? 0));
/** Cuanta gente mas o menos va a verte: se suma a lo lleno que esta el turno, de -0,1 a 0,1. */
export const gentePor = (hinchas: number) => (entre(hinchas, 0, 100) - 50) * 0.002;
/** Pone en el partido lo que traes de la semana. Se llama una vez, recien creado. */
export function llegar(p: Partido & { tope?: number }, d: { energia: number; estados: string[]; lesion?: boolean }) { const a = aireDe(d.energia); p.j[0].aliento = a; if (p.tope !== undefined) p.tope = a; p.dolor[0] = Math.max(p.dolor[0], dolorDe(d.estados, d.lesion)); }
