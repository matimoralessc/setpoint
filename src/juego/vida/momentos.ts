import { otro, sumarPunto, textoPuntos, type Fallo, type Formato, type Lado, type Marcador } from '../../sim/arbitro';
import type { Superficie } from '../../sim/pelota';
import { partir, type Ficha } from '../jugadores';
import { CHALLENGES, Partido, type Ajustes } from '../partido';
import { importancia } from '../presion';
import { nuevasStats, type Stats } from '../stats';

/** Los momentos: se juegan solo los puntos que deciden. Entre uno y otro el marcador avanza solo, punto a punto, con tu nivel contra el suyo. */

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// ---------- cuanto gana cada uno ----------
/** Puntos que ganas con tu saque (a) y con el suyo (b), de 0 a 1. */
export interface Modelo { a: number; b: number }
const PISO: Record<Superficie, number> = { arcilla: -0.02, dura: 0, pasto: 0.02 };
/** Lo que gana con su saque contra alguien parejo. */
export const servicio = (f: Pick<Ficha, 'primero' | 'gana1' | 'gana2'>, sup: Superficie) => entre(0.64 + 0.8 * (f.primero * f.gana1 + (1 - f.primero) * f.gana2 - 0.67) + PISO[sup], 0.55, 0.72);
const pareja = (p: number, q = p) => (p * q) / (p * q + (1 - p) * (1 - q));
function enJuego(p: number, x: number, y: number): number {
  if (x > 3 && x - y > 1) return 1; if (y > 3 && y - x > 1) return 0; if (x > 2 && y > 2) { const e = pareja(p); return x === y ? e : x > y ? p + (1 - p) * e : p * e; }
  return p * enJuego(p, x + 1, y) + (1 - p) * enJuego(p, x, y + 1);
}
function enDesempate(k: Modelo, x: number, y: number, parte: Lado): number {
  if (x > 6 && x - y > 1) return 1; if (y > 6 && y - x > 1) return 0; const p = Math.floor((x + y + 1) / 2) % 2 === parte ? k.a : k.b;
  if (x > 5 && y > 5) { const e = pareja(k.a, k.b); return x === y ? e : x > y ? p + (1 - p) * e : p * e; } return p * enDesempate(k, x + 1, y, parte) + (1 - p) * enDesempate(k, x, y + 1, parte);
}
function cuentas(k: Modelo, { games: G, sets: S }: Formato) {
  const h = enJuego(k.a, 0, 0), r = enJuego(k.b, 0, 0), tb = [enDesempate(k, 0, 0, 0), enDesempate(k, 0, 0, 1)], hecho = new Map<number, number>();
  const set = (x: number, y: number, s: Lado): number => {
    if (x >= G && x - y > 1) return 1; if (y >= G && y - x > 1) return 0; if (x === G && y === G) return tb[s]; const q = x * 40 + y * 2 + s; let v = hecho.get(q);
    if (v === undefined) { const p = s ? r : h; v = p * set(x + 1, y, otro(s)) + (1 - p) * set(x, y + 1, otro(s)); hecho.set(q, v); } return v;
  }, nuevo = (set(0, 0, 0) + set(0, 0, 1)) / 2, partido = (x: number, y: number): number => (x >= S ? 1 : y >= S ? 0 : nuevo * partido(x + 1, y) + (1 - nuevo) * partido(x, y + 1));
  return { set, partido };
}
/** Tu chance de ganar el partido desde aqui. */
export function chanceDesde(m: Marcador, k: Modelo, c = cuentas(k, m.formato)) {
  if (m.ganador !== undefined) return m.ganador ? 0 : 1; const [x, y] = m.puntos, [ga, gb] = m.games, [sa, sb] = m.sets; let s: number;
  if (m.tiebreak) s = enDesempate(k, x, y, m.primeroTB); else { const p = enJuego(m.sacador ? k.b : k.a, x, y), r = otro(m.sacador); s = p * c.set(ga + 1, gb, r) + (1 - p) * c.set(ga, gb + 1, r); }
  return s * c.partido(sa + 1, sb) + (1 - s) * c.partido(sa, sb + 1);
}
/** Reparte la chance del partido (la misma con que se simula) en cada punto. */
export function calibrar(formato: Formato, mio: number, suyo: number, chance: number): Modelo {
  let a = -0.3, b = 0.3; const de = (d: number): Modelo => ({ a: entre(mio + d, 0.05, 0.97), b: entre(1 - suyo + d, 0.03, 0.95) }), q = entre(chance, 0.002, 0.998);
  for (let i = 0; i < 22; i++) { const d = (a + b) / 2; if (cuentas(de(d), formato).partido(0, 0) < q) a = d; else b = d; } return de((a + b) / 2);
}

// ---------- que vale la pena jugar ----------
export type Caso = 'remontada' | 'partida' | 'partidoMio' | 'partidoSuyo' | 'sacaPartido' | 'restaPartido' | 'setMio' | 'setSuyo' | 'sacaSet' | 'restaSet' | 'desempate' | 'quiebre' | 'salvar' | 'apretado' | 'puerta' | 'juego';
const juegos = (m: Marcador) => m.games[0] + m.games[1] + m.cerrados.reduce((s, x) => s + x.games[0] + x.games[1], 0);
const cierraJuego = (m: Marcador, l: Lado) => m.puntos[l] >= (m.tiebreak ? 6 : 3) && m.puntos[l] > m.puntos[otro(l)];
const juegoDeSet = (m: Marcador, l: Lado) => m.tiebreak || (m.games[l] + 1 >= m.formato.games && m.games[l] >= m.games[otro(l)] + 1);
const cierraSet = (m: Marcador, l: Lado) => cierraJuego(m, l) && juegoDeSet(m, l), ultimoSet = (m: Marcador, l: Lado) => m.sets[l] + 1 >= m.formato.sets;
/** Quien puede terminar el partido con este punto. Esos se juegan siempre. */
export const puntoDePartido = (m: Marcador): Lado | undefined => ([0, 1] as Lado[]).find((l) => cierraSet(m, l) && ultimoSet(m, l));
export function casoDe(m: Marcador): Caso | undefined {
  const p = puntoDePartido(m), [x, y] = m.puntos, s = m.sacador, r = otro(s), alto = Math.max(x, y); if (p !== undefined) return p ? 'partidoSuyo' : 'partidoMio';
  for (const l of [0, 1] as Lado[]) if (cierraSet(m, l)) return l ? 'setSuyo' : 'setMio'; if (m.tiebreak) return 'desempate'; if (cierraJuego(m, r)) return r ? 'salvar' : 'quiebre';
  if (alto === 0) { if (juegoDeSet(m, s)) return ultimoSet(m, s) ? (s ? 'restaPartido' : 'sacaPartido') : s ? 'restaSet' : 'sacaSet'; return 'juego'; }
  if (x === y && x > 1) return 'apretado'; if (m.puntos[r] === 2 && m.puntos[s] < 2) return 'puerta';
}
const faltanSets = (a: number, b: number, S: number): number => (a >= S || b >= S ? 0 : 1 + (faltanSets(a + 1, b, S) + faltanSets(a, b + 1, S)) / 2), largo = new Map<number, number>();
function faltanJuegos(G: number, x: number, y: number, s: Lado): number {
  if ((x >= G && x - y > 1) || (y >= G && y - x > 1)) return 0; if (x === G && y === G) return 1.9; const q = G * 1000 + x * 40 + y * 2 + s; let v = largo.get(q);
  if (v === undefined) { const p = s ? 0.22 : 0.78; v = 1 + p * faltanJuegos(G, x + 1, y, otro(s)) + (1 - p) * faltanJuegos(G, x, y + 1, otro(s)); largo.set(q, v); } return v;
}
/** Puntos que le quedan al partido, mas o menos. */
export function porJugar(m: Marcador) {
  const { games: G, sets: S } = m.formato, [x, y] = m.games, x0 = m.tiebreak ? 1.9 : faltanJuegos(G, x, y, m.sacador); return 6.4 * (x0 + (faltanSets(m.sets[0], m.sets[1], S) - 1) * faltanJuegos(G, 0, 0, 0)) - Math.min(m.tiebreak ? 10 : 5, m.puntos[0] + m.puntos[1]);
}
/** Lo que dura cada momento, en puntos, y cuanto llama. */
const DURA: Record<Caso, [puntos: number, llama: number]> = { remontada: [6, 1], partida: [3, 1], partidoMio: [2, 9], partidoSuyo: [2, 9], sacaPartido: [4.5, 2], restaPartido: [4.5, 2], setMio: [2, 1.3], setSuyo: [2, 1.3], sacaSet: [5, 1.6], restaSet: [5, 1.5], desempate: [6, 1], quiebre: [2.2, 1.1], salvar: [2.2, 1.1], apretado: [3, 0.9], puerta: [3.4, 0.9], juego: [6, 0.8] };
/** Lo que pesa un punto cualquiera en cada formato. Medido con partidos parejos. */
const TIPICA: Record<string, number> = { '2x1': 0.176, '4x1': 0.139, '6x1': 0.099, '2x2': 0.105, '4x2': 0.081, '6x2': 0.06, '2x3': 0.078, '4x3': 0.057, '6x3': 0.0465 };
export const REPARTO = { meta: 16, corto: 1.5, guarda: 2, exige: 0.8, apura: 3, sobra: 3 }, PARTIDA = 3, LARGO = 7, REMONTA = 14; const enteros = new Map<string, number>();
const entero = (f: Formato) => { const k = `${f.games}x${f.sets}`; let v = enteros.get(k); if (v === undefined) enteros.set(k, (v = 6.4 * faltanSets(0, 0, f.sets) * faltanJuegos(f.games, 0, 0, 0))); return v; };
/** Si este punto se juega, dice por que. van son los puntos que ya jugaste. Mira solo lo que ya paso, asi que parar aqui no le cambia la chance a nadie. */
export function para(m: Marcador, van: number, puntos = REPARTO.meta): Caso | undefined {
  const c = casoDe(m); if (!c) return undefined; if (c === 'partidoMio' || c === 'partidoSuyo') return c; const R = REPARTO, meta = puntos + (m.formato.sets < 2 && m.formato.games < 5 ? R.corto : 0);
  const queda = meta - R.guarda - van, dura = c === 'desempate' ? Math.max(2, 11 - m.puntos[0] - m.puntos[1]) : DURA[c][0]; if (queda <= 0 || dura > queda + R.sobra) return undefined;
  const falta = Math.max(4, porJugar(m)), atraso = 1 - falta / entero(m.formato) - van / meta, rel = (importancia(m) * DURA[c][1]) / (TIPICA[`${m.formato.games}x${m.formato.sets}`] ?? 0.06); return rel >= Math.log(3 / Math.min(1, queda / falta)) * Math.max(0.05, R.exige - R.apura * atraso) ? c : undefined;
}
/** Si el momento que partio por ese motivo ya termino. n son los puntos que lleva; cerro, que se cerro el juego. */
export function acabo(m: Marcador, caso: Caso, n: number, cerro: boolean) {
  if (m.ganador !== undefined || n < 1) return false; if (cerro) return true; const c = casoDe(m); if (c === 'partidoMio' || c === 'partidoSuyo' || caso === 'remontada') return false;
  return caso === 'partida' ? n >= PARTIDA : n >= LARGO && !m.tiebreak && c !== 'setMio' && c !== 'setSuyo';
}
const TITULO: Record<Caso, string> = { remontada: 'La remontada', partida: 'Parte el partido', partidoMio: 'Punto de partido', partidoSuyo: 'Punto de partido en contra', sacaPartido: 'Sacas para el partido', restaPartido: 'Saca para el partido', setMio: 'Punto de set', setSuyo: 'Punto de set en contra', sacaSet: 'Sacas para el set', restaSet: 'Saca para el set', desempate: 'Desempate', quiebre: 'Punto de quiebre', salvar: 'Te pueden quebrar', apretado: 'Juego apretado', puerta: 'Se abre una puerta', juego: 'Un juego clave' };

// ---------- lo que se elige entre momento y momento ----------
export type Modo = 'igual' | 'apretar' | 'guardar' | 'saque' | 'resto';
/** mio y suyo: puntos de mas con tu saque y con el suyo. aire: cambio del aliento al volver. gasto: energia de la carrera. Se elige una vez por partido, asi que se tiene que notar. */
export const MODOS: Record<Modo, { t: string; detalle: string; mio: number; suyo: number; aire: number; gasto: number }> = {
  igual: { t: 'Seguir igual', detalle: 'Como vienes jugando', mio: 0, suyo: 0, aire: 0, gasto: 0 },
  apretar: { t: 'Apretar', detalle: 'Ganas más ahora, vuelves con menos aire', mio: 0.06, suyo: 0.06, aire: -0.28, gasto: 3 },
  guardar: { t: 'Guardar piernas', detalle: 'Cedes un poco, vuelves con aire', mio: -0.03, suyo: -0.03, aire: 0.35, gasto: -3 },
  saque: { t: 'Cuidar mi saque', detalle: 'Te quiebran menos, tú también', mio: 0.07, suyo: -0.045, aire: 0, gasto: 0 },
  resto: { t: 'Ir por su saque', detalle: 'Más quiebres, para los dos', mio: -0.045, suyo: 0.07, aire: 0, gasto: 0 },
};
export interface Eleccion { titulo: string; opciones: { id: Modo; t: string; detalle: string }[]; /** La que va si nadie toca. Sin ella todo sigue igual. */ defecto?: Modo }
const opcion = (id: Modo) => ({ id, t: MODOS[id].t, detalle: MODOS[id].detalle });

// ---------- lo que paso mientras tanto ----------
export interface Tramo { antes: [number, number]; ahora: [number, number]; mios: number; suyos: number; quiebres: number; cedidos: number; salvados: number; perdonados: number; sets: { gane: boolean; games: [number, number]; tb: boolean }[]; puntos: number; largos: number; racha: number; eligio: Modo; ultimo?: 'mio' | 'suyo' | 'quiebre' | 'cedido'; /** El juego o el set que cerraste en la cancha justo antes de que avanzara el marcador. */ vivo?: { gane: boolean; set?: [number, number] } }
const nuevoTramo = (m: Marcador, eligio: Modo): Tramo => ({ antes: [...m.games], ahora: [...m.games], mios: 0, suyos: 0, quiebres: 0, cedidos: 0, salvados: 0, perdonados: 0, sets: [], puntos: 0, largos: 0, racha: 0, eligio });
const N = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'], num = (n: number) => N[n] ?? `${n}`, marca = (g: [number, number]) => g.join('-');
/** Lo que se cuenta del tramo. Gana el de mas peso entre los que calzan; con el mismo peso, al azar. */
const quieto = (t: Tramo) => !t.mios && !t.suyos && !t.quiebres && !t.cedidos;
export const FRASES: [si: (t: Tramo) => boolean, peso: number, texto: (t: Tramo) => string][] = [
  [(t) => !!t.vivo?.set && t.vivo.gane && !t.sets.length, 8.5, (t) => `Ganaste el set, ${marca(t.vivo!.set!)}.`],
  [(t) => !!t.vivo?.set && !t.vivo.gane && !t.sets.length, 8.5, (t) => `Se llevó el set, ${marca(t.vivo!.set!)}.`],
  [(t) => t.eligio === 'apretar' && t.quiebres > 0 && !t.cedidos, 8, () => 'Apretaste y le quebraste el saque.'],
  [(t) => t.eligio === 'apretar' && t.cedidos > 0 && !t.quiebres, 8, () => 'Apretaste, pero igual te quebró.'],
  [(t) => t.eligio === 'guardar' && t.cedidos > 0 && !t.quiebres, 8, () => 'Guardaste piernas y te quebró. Vuelves entero.'],
  [(t) => t.eligio === 'guardar' && !t.cedidos && t.puntos > 0, 8, () => 'Guardaste piernas y no te costó nada.'],
  [(t) => t.eligio === 'saque' && t.mios > 0 && !t.cedidos, 8, () => 'Cuidaste tu saque y nadie te lo tocó.'],
  [(t) => t.eligio === 'saque' && t.cedidos > 0, 8, () => 'Cuidaste tu saque, pero te lo quebró.'],
  [(t) => t.eligio === 'resto' && t.quiebres > 0, 8, () => 'Fuiste por su saque y se lo quebraste.'],
  [(t) => t.eligio === 'resto' && !t.quiebres && t.suyos > 0, 8, () => 'Fuiste por su saque, pero aguantó.'],
  [(t) => t.sets.length > 0 && t.sets[0].gane && t.sets[0].tb, 9, (t) => `Ganaste el set ${marca(t.sets[0].games)} en el desempate.`],
  [(t) => t.sets.length > 0 && !t.sets[0].gane && t.sets[0].tb, 9, (t) => `Se te fue el set en el desempate, ${marca(t.sets[0].games)}.`],
  [(t) => t.sets.length > 0 && t.sets[0].gane, 8, (t) => `Te llevaste el set, ${marca(t.sets[0].games)}.`],
  [(t) => t.sets.length > 0 && !t.sets[0].gane, 8, (t) => `Se llevó el set, ${marca(t.sets[0].games)}.`],
  [(t) => t.racha > 3, 7, (t) => `${num(t.racha)[0].toUpperCase() + num(t.racha).slice(1)} juegos seguidos tuyos.`],
  [(t) => t.racha < -3, 7, (t) => `Te ganó ${num(-t.racha)} juegos seguidos.`],
  [(t) => t.quiebres > 0 && t.cedidos > 0, 6, () => 'Quiebres para los dos lados.'],
  [(t) => t.quiebres === 1 && !t.cedidos, 6, () => 'Le quebraste el saque.'],
  [(t) => t.cedidos === 1 && !t.quiebres, 6, () => 'Te quebró el saque.'],
  [(t) => t.quiebres > 1 && !t.cedidos, 6, (t) => `Le quebraste ${num(t.quiebres)} veces.`],
  [(t) => t.cedidos > 1 && !t.quiebres, 6, (t) => `Te quebró ${num(t.cedidos)} veces.`],
  [(t) => t.salvados > 0 && !t.cedidos, 5, (t) => (t.salvados > 1 ? `Salvaste ${num(t.salvados)} puntos de quiebre.` : 'Salvaste un punto de quiebre.')],
  [(t) => t.perdonados > 0 && !t.quiebres, 5, (t) => (t.perdonados > 1 ? `Tuviste ${num(t.perdonados)} para quebrar y se fueron.` : 'Tuviste una para quebrar y se fue.')],
  [(t) => t.mios > 1 && !t.cedidos, 4, (t) => `Aguantaste ${num(t.mios)} saques.`],
  [(t) => t.mios === 1 && !t.cedidos, 3, () => 'Aguantaste tu saque.'],
  [(t) => t.suyos === 1 && !t.mios, 3, () => 'Él aguantó su saque.'],
  [(t) => t.mios > 0 && t.suyos > 0, 3, () => 'Nadie suelta el saque.'],
  [(t) => quieto(t) && !!t.vivo && !t.vivo.set && t.vivo.gane, 2, () => 'Ese juego fue tuyo.'],
  [(t) => quieto(t) && !!t.vivo && !t.vivo.set && !t.vivo.gane, 2, () => 'Ese juego fue de él.'],
  [(t) => quieto(t) && !t.vivo, 2, () => 'Siguen en el mismo juego.'],
];
const DONDE: Record<Caso, (g: string, p: string, él: string) => string> = {
  remontada: (g) => `${g}. Sigues vivo.`, partida: (g) => `${g}.`, partidoMio: (g) => `${g}. Punto de partido.`, partidoSuyo: (g) => `${g}. Punto de partido para él.`, sacaPartido: (g) => `${g}. Sacas para el partido.`, restaPartido: (g) => `${g}, y él saca para el partido.`, setMio: (g) => `${g}. Punto de set.`, setSuyo: (g) => `${g}. Punto de set para él.`,
  sacaSet: (g) => `${g}. Sacas para el set.`, restaSet: (g) => `${g}, y él saca para el set.`, desempate: (_, p) => `Desempate, ${p}.`, quiebre: (g, p) => `${g}, y él saca con ${p}.`, salvar: (g, p) => `${g}, y sacas con ${p}.`, apretado: (g) => `${g}, iguales.`, puerta: (g, p) => `${g}, ${p}.`, juego: (g) => `${g}.`,
};
/** Marcador del juego dicho como en la cancha: primero el que saca. En el desempate, primero tu. */
export function puntosDe(m: Marcador) { const [a, b] = textoPuntos(m); return m.tiebreak || !m.sacador ? `${a}-${b}` : `${b}-${a}`; }
export const dondeVan = (m: Marcador, c: Caso, el = 'él') => DONDE[c](marca(m.games), puntosDe(m), el);

/** van y sets: como iba el marcador al partir. */
export interface Momento { n: number; titulo: string; detalle: string; caso: Caso; van?: [number, number]; sets?: number }
/** cambio: cuanto se movio tu chance de ganar el partido en ese momento, de -1 a 1. */
export interface Jugado { titulo: string; caso: Caso; /** Los juegos al empezarlo. */ marca: string; puntos: number; ganados: number; cambio: number }
interface Salto { m: Marcador; caso: Caso; t: Tramo; stats: [Stats, Stats]; impulso: number; hecho?: Jugado }
const CIERRA = 0.5, PIENSA = 5, MIRA = 1.3, EMPUJA = 0.02;

export class Momentos extends Partido {
  /** Lo que dice la cortina cuando el marcador avanza solo. Vacio si no hay nada que contar. */
  cortina = '';
  /** Segundos que la cortina se queda quieta para alcanzar a leerla. */
  quieta = 0;
  /** En que momento vas. */
  momento!: Momento;
  /** Solo existe mientras se puede elegir, una vez por partido. Si nadie toca nada, todo sigue igual. */
  eleccion?: Eleccion;
  /** Energia de la carrera que costaron tus elecciones. Negativa si la ahorraste. */
  gasto = 0;
  /** De -1 a 1: lo que te empuja el ultimo momento. */
  impulso = 0;
  historia: Jugado[] = [];
  /** Tope del aire con que vuelves a la cancha. */
  tope = 1;
  readonly modelo: Modelo;
  private desde = 0; private ganados = 0; private eran = 0; private antesDe = 0.5; private preguntas = 0; /** Los puntos que llevabas al salvar un punto de partido. */ private salvo = 0;
  private fin?: { hay: boolean; caso?: Caso; ofrece: boolean }; private salto?: Salto; private solos: [Stats, Stats] = [nuevasStats(), nuevasStats()]; private tapa = 0; private dichas: number[] = [];

  /** puntos: cuantos se quieren jugar, mas o menos. */
  constructor(a: Ficha, b: Ficha, sup: Superficie, formato: Formato, aj: Ajustes, auto: [boolean, boolean], chance: number, azar?: () => number, saca?: Lado, private puntos = REPARTO.meta) {
    super(a, b, sup, formato, aj, auto, azar, saca); this.modelo = calibrar(formato, servicio(a, sup), servicio(b, sup), chance); this.abrir('partida');
  }
  /** Puntos que has jugado tu, sin los que pasaron solos. */
  get vivos() { return this.stats[0].puntos + this.stats[1].puntos; }
  /** Las cuentas de todo el partido, con lo que paso entre momento y momento. */
  get total(): [Stats, Stats] { return this.stats.map((s, i) => { const o = { ...s }, x = this.solos[i]; for (const k of Object.keys(x) as (keyof Stats)[]) o[k] = k === 'larga' || k === 'rapido' ? Math.max(o[k], x[k]) : o[k] + x[k]; return o; }) as [Stats, Stats]; }
  private abrir(caso: Caso) {
    const m = this.marcador, n = (this.momento?.n ?? 0) + 1; this.momento = { n, titulo: TITULO[caso], detalle: caso === 'partida' ? 'Los primeros puntos' : dondeVan(m, caso), caso, van: [...m.games], sets: m.cerrados.length };
    this.desde = this.vivos; this.ganados = this.stats[0].puntos; this.eran = juegos(m); this.antesDe = chanceDesde(m, this.modelo);
  }
  private limpiar() { this.fin = this.salto = this.eleccion = undefined; this.cortina = ''; }
  protected override fallar(f: Exclude<Fallo, { tipo: 'sigue' }>, titulo?: string) { this.limpiar(); super.fallar(f, titulo); }
  override revisar(l: Lado) { const r = super.revisar(l); this.limpiar(); return r; }

  private mirar() {
    if (this.fin) return this.fin; const m = this.marcador, hay = this.punteado && acabo(m, this.momento.caso, this.vivos - this.desde, juegos(m) !== this.eran);
    if (this.punteado && this.foto && puntoDePartido(this.foto.marcador) === 1 && m.ganador === undefined) this.salvo = this.vivos;
    const caso = hay ? para(m, this.vivos, this.puntos) ?? (this.salvo && this.vivos - this.salvo < REMONTA ? 'remontada' : undefined) : undefined; return (this.fin = { hay, caso, ofrece: hay && !caso && !this.j[0].auto && !this.preguntas && this.vivos > this.puntos * 0.4 });
  }
  protected override duraPausa() { const d = super.duraPausa(); return this.fase === 'pausa' && this.momento && this.mirar().ofrece ? d + PIENSA : d; }
  override cortarPausa(quedan: number) { super.cortarPausa(this.fase === 'pausa' && this.mirar().ofrece && !this.salto ? Math.max(quedan, PIENSA) : quedan); }
  override paso() {
    super.paso(); if (this.fase !== 'pausa' || this.salto) return; const f = this.mirar(); if (!f.hay || f.caso) return; const falta = this.faltaPausa;
    if (falta <= CIERRA) { this.avanzar(this.eleccion?.defecto ?? 'igual'); this.eleccion = undefined; } else if (f.ofrece && !this.eleccion && this.t - this.tFase > MIRA) { this.preguntas++; this.eleccion = this.preguntar(); }
  }
  private preguntar(): Eleccion {
    const [a, b] = this.marcador.games; return { titulo: '¿Cómo sigues?', opciones: (['apretar', a < b ? 'resto' : 'saque', 'guardar'] as Modo[]).map(opcion) };
  }
  /** Lo que toca la persona. Cierra la pausa al tiro. */
  escoger(id: string) { if (!this.eleccion || this.salto || !this.eleccion.opciones.some((o) => o.id === id)) return; this.avanzar(id as Modo); this.eleccion = undefined; super.cortarPausa(CIERRA); }

  /** Juega solo, punto a punto, hasta lo proximo que vale la pena. No toca nada hasta que baja la cortina. */
  private avanzar(modo: Modo) {
    const m = structuredClone(this.marcador), t = nuevoTramo(m, modo), M = MODOS[modo], ahora = chanceDesde(m, this.modelo), cambio = ahora - this.antesDe, impulso = entre(this.impulso * 0.3 + cambio / 0.15, -1, 1), stats: [Stats, Stats] = [nuevasStats(), nuevasStats()]; let caso: Caso | undefined, ultimo = 0;
    const { van, sets } = this.momento, set = sets !== undefined && m.cerrados.length > sets ? m.cerrados.at(-1)! : undefined; if (set) t.vivo = { gane: set.games[0] > set.games[1], set: [...set.games] }; else if (van && (m.games[0] !== van[0] || m.games[1] !== van[1])) t.vivo = { gane: m.games[0] !== van[0] };
    while (!(caso = para(m, this.vivos, this.puntos)) && t.puntos < 400) {
      const s = m.sacador, corre = t.puntos < 10 ? 1 : 0, p = entre((s ? this.modelo.b + M.suyo * corre : this.modelo.a + M.mio * corre) + impulso * EMPUJA * 0.88 ** t.puntos, 0.02, 0.98), g: Lado = this.azar() < p ? 0 : 1, quiebra = !m.tiebreak && cierraJuego(m, otro(s)); t.puntos++;
      this.contar(stats, s, g, quiebra); if (quiebra && g === s) { if (s) t.perdonados++; else t.salvados++; }
      const e = sumarPunto(m, g); if (e.game === undefined) continue;
      if (t.puntos - ultimo > 9) t.largos++; ultimo = t.puntos; t.racha = g ? Math.min(-1, t.racha - 1) : Math.max(1, t.racha + 1); if (e.set !== undefined) { const x = m.cerrados.at(-1)!; t.sets.push({ gane: !g, games: [...x.games], tb: !!x.tb }); }
      if (g === s) { t[s ? 'suyos' : 'mios']++; t.ultimo = s ? 'suyo' : 'mio'; } else { t[g ? 'cedidos' : 'quiebres']++; t.ultimo = g ? 'cedido' : 'quiebre'; }
    }
    t.ahora = [...m.games]; caso ??= 'juego'; this.salto = { m, caso, t, stats, impulso, hecho: this.resumen(cambio) }; this.cortina = this.relatar(t, m, caso); this.quieta = entre(0.9 + this.cortina.length / 26, 1.6, 3.2);
  }
  private resumen(cambio: number): Jugado { return { titulo: this.momento.titulo, caso: this.momento.caso, marca: marca(this.momento.van ?? this.marcador.games), puntos: this.vivos - this.desde, ganados: this.stats[0].puntos - this.ganados, cambio: Math.round(cambio * 100) / 100 }; }
  /** Reparte en las cuentas un punto que nadie vio. */
  private contar(x: [Stats, Stats], s: Lado, g: Lado, quiebra: boolean) {
    const f = this.j[s].f, S = x[s], u = this.azar(), v = this.azar(), pri = this.azar() < f.primero; x[g].puntos++; S.saques++; if (pri) S.primeros++; if (g === s) S[pri ? 'gana1' : 'gana2']++; if (quiebra) { x[otro(s)].chances++; if (g !== s) x[g].quiebres++; }
    if (g === s && pri && u < f.ace / (f.primero * 0.7)) { S.aces++; S.winners++; } else if (g !== s && !pri && u < f.doble / ((1 - f.primero) * 0.45)) S.dobles++; else if (u > 0.68) x[g].winners++; else if (u > 0.3) x[otro(g)].errores++;
    x[g][v < 0.6 ? 'cortos' : v < 0.87 ? 'medios' : 'largos']++; for (const y of x) y.metros += 9;
  }
  private relatar(t: Tramo, m: Marcador, c: Caso) {
    const van = FRASES.map((f, i) => ({ i, f, v: 0 })).filter((x) => x.f[0](t)); for (const x of van) x.v = x.f[1] + this.azar() * 1.5 - (this.dichas.includes(x.i) ? 2 : 0); van.sort((a, b) => b.v - a.v); const q = van[0]; if (q) this.dichas = [...this.dichas, q.i].slice(-6);
    return `${q ? q.f[2](t) + ' ' : ''}${dondeVan(m, c, partir(this.j[1].f.nombre)[1])}`;
  }

  protected override siguiente() {
    const f = this.mirar(); if (this.marcador.ganador !== undefined && this.historia.length < this.momento.n) this.historia.push(this.resumen((this.marcador.ganador ? 0 : 1) - this.antesDe)); this.quieta = this.salto ? this.quieta : 0; if (!f.hay) { super.siguiente(); this.fin = undefined; return; }
    if (f.caso) { const c = chanceDesde(this.marcador, this.modelo) - this.antesDe; this.historia.push(this.resumen(c)); this.impulso = entre(this.impulso * 0.3 + c / 0.15, -1, 1); super.siguiente(); this.limpiar(); this.abrir(f.caso); return; }
    if (!this.salto) this.avanzar('igual'); const { m, caso, t, stats, impulso, hecho } = this.salto!, M = MODOS[t.eligio], n = juegos(m) - juegos(this.marcador), lados = m.campo0 !== this.marcador.campo0 || n > 1;
    const antes = this.marcador; this.marcador = m; this.historia.push(hecho!); this.impulso = impulso; this.gasto = Math.round((this.gasto + M.gasto) * 10) / 10; stats.forEach((s, i) => { for (const k of Object.keys(s) as (keyof Stats)[]) this.solos[i][k] += s[k]; });
    this['recarga'] = undefined; if (t.sets.length) this.quedan = [CHALLENGES, CHALLENGES]; if (m.tiebreak && !antes.tiebreak) this.quedan = [this.quedan[0] + 1, this.quedan[1] + 1];
    this.j.forEach((j, i) => { const llega = (i ? 1 : this.tope) - 0.18 * (1.3 - j.f.estilo.piernas) * Math.min(1, this.jugados / 12); j.aliento = entre(j.aliento + (llega - j.aliento) * (1 - 0.6 ** Math.max(1, n)) + (i ? 0 : M.aire), 0.25, 1); if (lados && this.dolor[i] === 1) { this.dolor[i] = 0.4; this.sucesos.push({ tipo: 'lesion', quien: i as Lado, fisio: true }); } });
    this.cambiar = false; this.segundo = false; this.prepararPunto(true); this.tapa = this.quieta; this.espera += this.quieta; this.fin = this.salto = this.eleccion = undefined; this.abrir(caso);
  }
  /** Mientras la cortina tapa la cancha no se puede sacar sin querer. */
  protected override pasoPrevio(baja: boolean) { if (this.tapa && this.t - this.tFase < this.tapa) { this.tBaja = -1; baja = false; } else this.tapa = 0; super.pasoPrevio(baja); }
}
