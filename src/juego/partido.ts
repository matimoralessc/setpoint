import * as A from '../sim/arbitro';
import type { Lado } from '../sim/arbitro';
import { ANCHO_SINGLES, LARGO_MEDIO, LINEA_SAQUE, RADIO_PELOTA } from '../sim/medidas';
import { avanzar, G, IRREGULAR, PASO, type Pelota, type Superficie, type Vec } from '../sim/pelota';
import { contactoMundo, GOLPES, type NombreGolpe } from '../figura/golpes';
import { clase, enCasa, enPiso, mejora, nivelDe, type Atributos } from './atributos';
import { duraRito } from '../figura/gestos';
import { LECTURA, Lectura } from './lectura';
import { anotarPunto, nuevasStats, type Stats } from './stats';
import { DESLIZA, type Arma, type Ficha, JUEGO } from './jugadores';
import { importancia, mental, nervio } from './presion';
import { lanzar, prestada, resolver, resolverCurva, resolverDejada, type Curva, type Pedido } from './tiro';

export type Nivel = 'facil' | 'medio' | 'dificil';
export type Ayuda = 'baja' | 'media' | 'alta';
export type Gesto = 'globo' | 'dejada' | 'cortado' | 'topspin';
export const HUMANO = { plano: { rap: 1, ef: 120, estilo: 110, mar: 0 }, top: { rap: 0.85, ef: 350, estilo: 170, mar: 0.68 } };
export interface Mando { x: number; y: number; correr: boolean; boton: boolean; gesto?: Gesto }
export interface Ajustes { ayuda: Ayuda; nivel: Nivel; rapidez: number; carrera: number; /** Un nivel intermedio: 0 es facil, 1 medio y 2 dificil. Si viene, manda sobre nivel. Solo lo usa la Carrera. */ mano?: number; /** Lo que entrenaste hace poco y como vienes hoy, por golpe, de -1 a 1. Solo lo usa la Carrera y solo vale para la persona. */ siente?: Partial<Atributos> }
export type Nota = 'perfecto' | 'temprano' | 'justo' | 'bien' | 'tarde' | 'nada';
export interface Medida { f: number; a: number; b: number; p: number; queda: number; fuerza: number; suelto: boolean }
export const SOLTAR = 0.1;
export const TOQUE = 0.17, VENTANA: [number, number] = [0.28, 1.0];
export const GLOBO = { bajo: 0.52, alto: 0.88, fondo: 10.1, tiempo: 1.1 };
export const riesgo = (x: number) => 1 + 0.6 * suave(2.5, 3.8, Math.abs(x));
export const agachado = (alto: number) => suave(0.72, 0.38, alto);
const BAJA = { rapidez: 0.24, error: 1.2, red: 1.3 };
export const LIMITE = { justo: 0.035, bien: 0.08, mal: 0.14 };
export const PERFECTO = 0.007, AZUL = { rapidez: 1.13, error: 0.4 };
export const PRESION = 0.25;
export type TipoSaque = 'plano' | 'cortado' | 'liftado';
export const SAQUES: Record<TipoSaque, { rap: number; efecto: number; lado: number; riel: number; margen: number; error: number }> = {
  plano: { rap: 1, efecto: 90, lado: 50, riel: 0, margen: 0.12, error: 1 }, cortado: { rap: 0.9, efecto: 90, lado: 300, riel: -60, margen: 0.16, error: 0.8 }, liftado: { rap: 0.78, efecto: 300, lado: 90, riel: 230, margen: 0.42, error: 0.58 },
};
export const SACA = { tipos: [0.62, 0.25, 0.13], lifta: 0.45, error: 0.83, falla: [0.74, 0.2], abre: 0.5, segundo: 0.22 };
export const DOBLE = { segundos: 0.27, antes: 12, medio: 1.13, tope: 0.4, aprieta: 2.4, red: 0.46, larga: 0.85 };
export function juzgar(dif: number, v = 1) {
  const x = Math.abs(dif) / v, nota: Nota = x <= LIMITE.justo ? 'justo' : x <= LIMITE.bien ? 'bien' : dif < 0 ? 'temprano' : 'tarde';
  const g = suave(LIMITE.bien, LIMITE.mal, x), m = suave(LIMITE.mal, 0.3, x), s = Math.sign(dif);
  return { nota, vel: (nota === 'justo' ? 1 : 0.94) - 0.19 * g - 0.2 * m, error: (nota === 'justo' ? 0.8 : 1.1) + 1.4 * g + 1.2 * m,
    lado: s * g * (2 + 4 * m), alto: s * g * (1.1 + 1.2 * m) };
}
export type Suceso =
  | { tipo: 'pide'; quien: Lado }
  | { tipo: 'conducta'; quien: Lado; por: 'raqueta' | 'tiempo'; grado: number } | { tipo: 'rompe'; quien: Lado } | { tipo: 'lesion'; quien: Lado; fisio: boolean }
  | { tipo: 'golpe'; quien: Lado; pos: Vec; fuerza: number; kmh: number; calidad: number; saque: boolean; tipoSaque?: TipoSaque | 'abajo' }
  | { tipo: 'bote'; x: number; z: number; fuerza: number; cuenta: boolean }
  | { tipo: 'red'; x: number; y: number; fuerza: number }
  | { tipo: 'fallo'; fallo: A.Fallo; texto: string; detalle: string; voz?: A.Llamada }
  | { tipo: 'practica'; ok?: boolean; texto: string; x?: number; z?: number }
  | { tipo: 'tiempo'; nota: Nota; lejos: boolean; arma?: Arma; pista?: string }
  | { tipo: 'cambio'; consejo?: string } | { tipo: 'fin' } | { tipo: 'turno'; coloca: boolean };

export interface Salida { fuerza: number; calidad: number; saque: boolean; tipoSaque?: TipoSaque | 'abajo'; kmh: number; pica?: number; muere?: number }
interface Muestra { t: number; x: number; y: number; z: number; vy: number; botes: number }
interface Plan { golpe: NombreGolpe; t: number; x: number; z: number; p: Vec; costo: number; volea: boolean; apretado: number }
export interface Jugador {
  f: Ficha; x: number; z: number; vx: number; vz: number; auto: boolean;
  golpe?: NombreGolpe; tImp: number; clip: number; punto?: Vec; salto: number;
  plan?: Plan; armado: boolean; tPress: number; tSuelta: number; pegado: boolean; irA?: { x: number; z: number };
  gesto?: Gesto;
  sube?: boolean; lazo?: boolean;
  listo?: boolean;
  willy?: boolean;
  reaccion: number; dejar: boolean; mirar: number; paso: number; desde: number;
  aliento: number;
  desliza: number; desl: number; haciaD?: number;
}
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const suave = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ARMADO: Record<NombreGolpe, number> = { drive: 0.42, reves2: 0.4, reves1: 0.4, cortado: 0.34, cortadoDrive: 0.3, voleaD: 0.13, voleaR: 0.14, smash: 0.36, saque: 0.42, dejadaD: 0.3, dejadaR: 0.34, globoD: 0.3, globoR: 0.34, willy: 0.3 };
const WILLY: Record<string, number> = { jugador16: 0.6, jugador11: 0.12, jugador1: 0.12, jugador7: 0.1 };
export const FIN = Object.fromEntries(Object.entries(GOLPES).map(([k, v]) => [k, v[v.length - 1].t])) as Record<NombreGolpe, number>;
export const T_SAQUE = 1.7, T_SUELTA = 0.92;
export const VOLEA = { zona: 8.8, alcance: 0.12, ventana: 1.45, antes: 0.08 };
export function incomoda(lejos: number, alto: number, llega: number, corre: number, apretado: number) {
  return clamp(0.75 * suave(0.3, 1, lejos) + 0.65 * suave(0.95, 0.4, alto) + 0.5 * suave(17, 29, llega) + 0.45 * suave(2, 5, corre) + 0.4 * apretado, 0, 1);
}
export function tranquilo(corre: number, apuro: number, llega: number) { return clamp(1 - 0.9 * suave(1.1, 3.6, corre) - apuro - 0.45 * suave(11, 18, llega), 0, 1); }
export const RESBALA = { desde: 0.09, rapidez: 0.08, alcance: 0.16, fuerza: 0.88, falta: 0.55, frena: { arcilla: 19, dura: 17, pasto: 17 } };
export const NIVEL = {
  facil: { vel: 0.8, error: 1.7, ritmo: 0.74, saque: 0.68, reaccion: 0.34, margen: 1.5, aprende: 0, firme: 0.97 },
  medio: { vel: 0.97, error: 0.72, ritmo: 0.92, saque: 0.84, reaccion: 0.21, margen: 1.05, aprende: 0.45, firme: 0.882 },
  dificil: { vel: 1.12, error: 0.46, ritmo: 1.12, saque: 1.02, reaccion: 0.07, margen: 0.6, aprende: 1, firme: 0.828 },
};
const ORDEN: Nivel[] = ['facil', 'medio', 'dificil'];
/** Lo que vale una tabla por nivel en un punto entre dos niveles. */
const entre = (n: Nivel | number, de: (k: Nivel) => number) => { if (typeof n === 'string') return de(n); const x = clamp(n, 0, 2), i = Math.min(1, Math.floor(x)), a = de(ORDEN[i]); return a + (de(ORDEN[i + 1]) - a) * (x - i); };
const tablaNivel = (n: Nivel | number) => (typeof n === 'string' ? NIVEL[n] : (Object.fromEntries((Object.keys(NIVEL.medio) as (keyof typeof NIVEL.medio)[]).map((k) => [k, entre(n, (q) => NIVEL[q][k])])) as typeof NIVEL.medio));
export const CLASE = { error: 0.03, vel: 0.003, reaccion: 0.02, ritmo: 0.0035, saque: 0.004, margen: 0.012 };
export const LOCAL = 9;
export const RAPIDO = { pasto: 9, dura: 7, arcilla: 1, suyo: 5, nivel: { facil: 0.25, medio: 1, dificil: 0.5 }, tope: 17, resto: 1.5, errores: [2.15, 0.7] };
export function nivelRival(nivel: Nivel | number, id: string, sede?: string, sup?: Superficie) {
  const n = tablaNivel(nivel), q = clase(id), c0 = (q ? 12.5 * (1 - Math.exp(-(q - 66) / 6))  : 0) * (sup === 'arcilla' ? 0.8 : 1) + LOCAL * enCasa(id, sede), c = Math.min(Math.max(c0, RAPIDO.tope), c0 + (sup && q ? (RAPIDO[sup] + RAPIDO.suyo * enPiso(id, sup)) * entre(nivel, (k) => RAPIDO.nivel[k]) * (1 - 0.65 * suave(84, 89, q)) : 0)), k = (x: number) => Math.exp(x * c);
  return { ...n, firme: 1 - (1 - n.firme) * (0.25 + 1.75 * suave(87, 92, q)), error: n.error * k(-CLASE.error), vel: n.vel * k(CLASE.vel), reaccion: n.reaccion * k(-CLASE.reaccion), ritmo: n.ritmo * k(CLASE.ritmo), saque: n.saque * k(CLASE.saque), margen: n.margen * k(-CLASE.margen) };
}
/** Cuanto mueve cada cosa un golpe que se siente 1. Con 0 todo queda como siempre. */
export const TACTO = { ventana: 0.4, rapidez: 0.07, error: 0.25, saque: 0.07, zona: 0.4, devuelve: 0.6, resto: 0.4, incomoda: 0.4, corre: 0.14, arranca: 0.4, alcance: 0.35, aire: 0.5, cabeza: 0.9, temple: 0.3 };
const SALTO = { raya: 0.42, avanza: 2.3, dura: 0.22 };
export const CANON = { piso: { pasto: 1, dura: 0.55, arcilla: 0.2 }, nivel: { facil: 0.4, medio: 1, dificil: 0.8 }, segundo: 0.45, rapidez: 0.25, bloqueo: 0.33, error: 1.5, define: 0.6 };
export const canonero = (f: Ficha, sup: Superficie, nivel: Nivel | number) => Math.max(suave(0.03, 0.18, f.ace), 0.9 * suave(0.1, 0.95, nivelDe(f.id, 'saque'))) * CANON.piso[sup] * entre(nivel, (k) => CANON.nivel[k]);
const CUCHARA: Record<string, number> = { jugador16: 0.09 }, T_CUCHARA = 0.5;
export const RELOJ = 25;
const RABIA: Record<string, number> = { jugador16: 0.1, jugador5: 0.07, jugador4: 0.06, jugador15: 0.05, jugador18: 0.05, jugador9: 0.05, jugador21: 0.04, jugador24: 0.04, jugador3: 0.03, jugador17: 0.03, jugador7: 0.02, jugador12: 0.02 };
const VIENTO = 0.35;
export const CHALLENGES = 3;
export interface Marca { x: number; z: number; t: number; t0: number; saque: boolean; linea: A.Margen; buena: boolean; cantada: boolean; pego: Lado; llegaba: boolean; segundo: boolean; pide?: boolean }
const CINTA = 0.22;
export const NUEVAS = { rapidez: 0.035, dura: 5 };
export const usadas = (games: number) => (games < 7 ? games : (games - 7) % 9);
const ATRAS = { rapidez: 0.1, angulo: 0.16 };
export const LINEA = { arcilla: 1.7, dura: 0.9, pasto: 0.3, estilo: 0.8, lejos: 0.25, sube: 0.7, corta: 0.6, alta: 0.16, adelanta: 1.4, cede: 2.2, vuelve: 0.55 };
export const RESTA = { arcilla: 2.2, dura: 1.1, pasto: 0.8 };
export const REMATA = { desde: 11.8, hasta: 9.6, rapidez: 0.2, margen: 0.16, efecto: 110, error: 0.4, espera: 0.3, engano: 0.05, volea: 0.04 };
export const TOCA = { corto: 2.6, largo: 1.8, margen: 0.13, flota: 0.55, efecto: 230, corta: 110, engano: 0.14, huele: 0.4, olvida: 0.85, muere: 0.17, volea: 0.1 };
export const PISTA = { parado: 'mal parado', lenta: 'venía muy rápida', adentro: 'estabas muy atrás', alto: 'muy baja' };
export function fina(apuro: number, corre: number, llega: number, z: number, alto: number, toque: number, aire = false) {
  const q = { parado: (1 - (aire ? 0.4 : 0.8) * apuro) * (1 - (aire ? 0.25 : 0.6) * suave(1.2, 4.8, corre)), lenta: 1 - (aire ? 0.4 * suave(24, 34, llega) : 0.75 * suave(13.5, 19.5, llega)), adentro: 1 - 0.65 * suave(10.6, 13.6, z), alto: 1 - 0.5 * suave(0.5, 0.25, alto) - 0.3 * suave(1.25, 1.65, alto) };
  const mal = (Object.keys(q) as (keyof typeof q)[]).reduce((a, b) => (q[b] < q[a] ? b : a));
  return { v: (q.parado * q.lenta * q.adentro * q.alto) ** (1 - 0.35 * toque), pista: q[mal] > 0.72 ? undefined : mal === 'alto' && alto > 1 ? 'muy alta' : PISTA[mal] };
}
export const RED = { piso: { arcilla: 0.75, dura: 1, pasto: 1.5 }, ganas: 2.8, va: 1.4, adelanta: 1, adentro: [10.4, 7.8], prisa: [0.45, 0.95], floja: 0.55, queda: [9, 6.8], sombra: 0.26, llega: 3.6, cierra: 2.6, atras: 0.56, vuelve: 0.65, globo: 0.14 };
export const HABITO = { olvida: 0.22, corre: 1.5, lee: 0.09 };

export const PELOTEO = { rapida: 0.6, alta: 0.3, baja: 0.8, resto: 2, humano: 0.3, leer: 0.18, error: 0.8, ataque: 0.35, saque: 1.06, piso: 0.15 };
const PISO: Record<Superficie, number> = { arcilla: -1, dura: 0, pasto: 0.4 };
const VENTAJA: Record<Arma, { rapidez: number; error: number }> = {
  driveCruzado: { rapidez: 1.08, error: 0.78 }, driveInvertido: { rapidez: 1.07, error: 0.82 }, revesParalelo: { rapidez: 1.07, error: 0.8 },
  definir: { rapidez: 1.12, error: 0.8 }, saque: { rapidez: 1.06, error: 0.88 }, dejada: { rapidez: 1, error: 0.6 }, red: { rapidez: 1.08, error: 0.72 }, cortado: { rapidez: 1.06, error: 0.65 },
};
export function armaDe(f: Ficha, g: NombreGolpe, modo: 'normal' | 'dejada' | 'globo', campo: number, z: number, desdeX: number, haciaX: number): Arma | undefined {
  const lado = Math.sign(contactoMundo(f, 'drive', -campo).x), a = desdeX * lado, b = haciaX * lado;
  const es: Arma[] = [];
  if (modo === 'dejada') es.push('dejada');
  else if (modo === 'normal') {
    if (g === 'cortado' || g === 'cortadoDrive') es.push('cortado');
    else if (g === 'voleaD' || g === 'voleaR') es.push('red');
    else {
      if ((g === 'drive' || g === 'reves1' || g === 'reves2') && Math.abs(z) < 10.4) es.push('definir');
      if (g === 'drive' && a > -0.5 && b < -1.2) es.push('driveCruzado');
      if (g === 'drive' && a < 0.8 && b > 1.2) es.push('driveInvertido');
      if ((g === 'reves1' || g === 'reves2') && a < -0.5 && b < -1.2) es.push('revesParalelo');
    }
  }
  return es.find((x) => f.armas.includes(x));
}

type Idea = 'cruzado' | 'paralelo' | 'centro' | 'angulo' | 'alto' | 'contrapie' | 'dejada' | 'globo' | 'pies';

const t0Desliza = (j: Jugador, t: number) => (t < j.desliza ? 1 : 0);
export class Partido {
  protected memoria: [Idea[], Idea[]] = [[], []]; protected memSaque: [number[], number[]] = [[], []];
  readonly j: [Jugador, Jugador];
  readonly pelota: Pelota = { pos: { x: 0, y: 1, z: 0 }, vel: { x: 0, y: 0, z: 0 }, giro: { x: 0, y: 0, z: 0 } };
  marcador: A.Marcador;
  punto!: A.Punto;
  fase: 'previo' | 'saque' | 'juego' | 'pausa' | 'fin' = 'previo';
  t = 0; tFase = 0;
  segundo = false;
  sucesos: Suceso[] = [];
  golpes = 0;
  visible = true;
  mando: Mando = { x: 0, y: 0, correr: false, boton: false };
  protected antes = false; protected tBaja = -1;
  protected tray: Muestra[] = []; protected bote1?: { x: number; z: number };
  private sorpresa: [number, number] = [0, 0];
  protected saque: { abajo?: boolean; ini: number; imp: number; cargando: boolean; suelta: number; p: Vec; mano: Vec } = { ini: 0, imp: 0, cargando: false, suelta: 0, p: { x: 0, y: 0, z: 0 }, mano: { x: 0, y: 0, z: 0 } };
  protected cambiar = false; protected ultimo: Lado = 0; protected tUlt = 0; protected pared = false;
  protected espera = 0;
  private conQue?: 'derecha' | 'reves';
  protected habito: [number, number] = [0, 0]; protected lectura = new Lectura(); private saco = [[0, 0], [0, 0]];
  private lee = 0; private engano = 0; private muere = 0; private huele: [number, number] = [0, 0];

  constructor(a: Ficha, b: Ficha, readonly sup: Superficie, formato: A.Formato, public aj: Ajustes, auto: [boolean, boolean], protected azar: () => number = Math.random, saca?: Lado) {
    const mk = (f: Ficha, au: boolean): Jugador => ({ f, x: 0, z: 0, vx: 0, vz: 0, auto: au, tImp: 0, clip: 0, salto: -9, armado: false, tPress: -9, tSuelta: -9, pegado: false, reaccion: 0, dejar: false, mirar: 0, paso: -9, desde: 12, aliento: 1, desliza: -9, desl: 0 });
    this.j = [mk(a, auto[0]), mk(b, auto[1])];
    this.marcador = A.nuevoMarcador(formato, saca ?? (this.azar() < 0.5 ? 0 : 1));
    this.prepararPunto(true);
  }
  private lado0: number = 1;
  campo(l: Lado) { return l === 0 ? this.lado0 : -this.lado0; }
  get sacador() { return this.marcador.sacador; }
  private gauss() { return Math.sqrt(-2 * Math.log(1 - this.azar())) * Math.cos(2 * Math.PI * this.azar()); }
  sede?: string;
  private nivs = new Map<string, typeof NIVEL.medio>();
  private niv(j: Jugador) { if (this.j[0].auto && this.j[1].auto) return NIVEL[this.aj.nivel]; const v = this.aj.mano ?? this.aj.nivel, k = j.f.id + v; let n = this.nivs.get(k); if (!n) this.nivs.set(k, (n = nivelRival(v, j.f.id, this.sede, this.sup))); return n; }
  /** Lo que se siente ese golpe hoy. Es 0 para el rival y fuera de la Carrera. */
  private tacto(j: Jugador, k: keyof Atributos) { return j.auto || !this.aj.siente ? 0 : this.aj.siente[k] ?? 0; }
  private hoy(j: Jugador, k: keyof Atributos) { return nivelDe(j.f.id, k) + this.tacto(j, k); }
  private vmax(j: Jugador) { return (1 + TACTO.corre * this.tacto(j, 'piernas')) * (0.9 + 0.1 * j.aliento) * (4.7 + j.f.estilo.piernas * 1.5) * (1 + 0.03 * enPiso(j.f.id, this.sup)) * (1 - 0.15 * (this.dolor?.[this.j.indexOf(j)] ?? 0)) * (j.auto ? this.niv(j).vel : 1) * this.aj.carrera; }

  protected lugares() {
    const s = this.sacador, d = A.sacaDesdeDerecha(this.marcador), cs = this.campo(s), cr = -cs, lado = cs * (d ? 1 : -1);
    const saca = { x: lado * 0.95, z: cs * (LARGO_MEDIO + SALTO.raya) }, resta = { x: -lado * 3.55, z: cr * (LARGO_MEDIO + RESTA[this.sup]) };
    const rj = this.j?.[A.otro(s)]; if (rj) resta.z += cr * ((JUEGO[rj.f.id]?.atras ?? 0) - (rj.auto ? 2.6 * (this.sorpresa?.[s] ?? 0) : 0));
    return s === 0 ? [saca, resta] : [resta, saca];
  }
  protected prepararPunto(colocar = false) {
    this.lado0 = this.marcador.campo0;
    const d = A.sacaDesdeDerecha(this.marcador);
    this.punto = A.nuevoPunto(this.sacador, this.segundo, this.marcador.campo0, d);
    for (const q of this.j) q.sube = false;
    if (this.recarga) this.quedan = this.recarga === 'tiebreak' ? [this.quedan[0] + 1, this.quedan[1] + 1] : [CHALLENGES, CHALLENGES]; this.recarga = undefined;
    this.marca = undefined; this.foto = { marcador: structuredClone(this.marcador), segundo: this.segundo, stats: structuredClone(this.stats), quedan: [...this.quedan] };
    this.peso = importancia(this.marcador); this.fase = 'previo'; this.tFase = this.t; this.golpes = 0; this.tray = []; this.bote1 = undefined; this.pared = false;
    this.espera = 0.9 + this.azar() * 0.7 + (this.jueces && !this.segundo && this.j[this.sacador].auto && (this.marcador.puntos[0] + this.marcador.puntos[1] === 0 || importancia(this.marcador) > 0.175) ? duraRito(this.j[this.sacador].f.id) + 1.6 : 0); this.duele = undefined; this.extra = 0;
    const l = this.lugares();
    this.j.forEach((j, i) => {
      j.plan = undefined; j.armado = false; j.pegado = false; j.dejar = false; j.irA = l[i]; j.desliza = -9; j.desl = 0;
      if (colocar) { j.x = l[i].x; j.z = l[i].z; j.vx = j.vz = 0; j.golpe = undefined; }
    });
    this.punteado = false; this.sucesos.push({ tipo: 'turno', coloca: colocar });
  }

  botePara(l: Lado) { return this.ultimo !== l && this.punto.botes === 0 && this.bote1 && this.bote1.z * this.campo(l) > 0 ? this.bote1 : undefined; }

  paso() {
    const dt = PASO, m = this.mando, baja = m.boton && !this.antes, sube = !m.boton && this.antes; this.antes = m.boton;
    this.t += dt; const t = this.t; this.soplar();
    if (this.multa && t > this.multa.t) { const l = this.multa.l; this.multa = undefined; if (this.fase === 'pausa') this.castigar(l); }
    if (baja) this.tBaja = t;
    if (this.fase === 'previo') this.pasoPrevio(m.boton && this.tBaja > this.tFase);
    else if (this.fase === 'saque') this.pasoSaque(sube);
    if (this.fase === 'juego' || this.fase === 'pausa') this.pasoPelota();
    if (this.fase === 'juego') { this.decidir(0, baja, sube); this.decidir(1, baja, sube); }
    if (this.fase === 'pausa' && t - this.tFase > this.duraPausa()) this.siguiente();
    for (const l of [0, 1] as Lado[]) { this.mover(l, dt); this.lesion(l, dt); if (this.fase === 'juego') this.stats[l].metros += Math.hypot(this.j[l].vx, this.j[l].vz) * dt; }
    if (this.rabia > 0 && t > this.rabia) { this.rabia = -1; if (this.duele !== undefined && this.j[this.duele].auto) this.romper(this.duele); }
    const k = this.marca; if (k?.pide && t - k.t > (this.fase === 'pausa' ? 1.1 : 0.45)) { const l = k.cantada ? A.otro(k.pego) : k.pego; k.pide = false; if (this.puedePedir(l)) this.sucesos.push({ tipo: 'pide', quien: l }); }
  }
  protected punteado = false;
  get recoloca() { return this.fase === 'pausa' && this.punteado && this.marcador.ganador === undefined; }
  get cambiaLado() { return this.cambiar; }
  get faltaPausa() { return this.duraPausa() - (this.t - this.tFase); }
  cortarPausa(quedan: number) { if (this.recoloca && !this.multa) this.tFase = Math.min(this.tFase, this.t - this.duraPausa() + quedan); }
  protected duraPausa(): number { return this.extra + (this.marca && (this.marca.pide || !this.j[this.marca.cantada ? A.otro(this.marca.pego) : this.marca.pego].auto) ? 1.1 : 0) + (this.cambiar ? 2.6 : 2.1) + 0.7 * suave(0.2, 0.6, 1 - Math.min(this.j[0].aliento, this.j[1].aliento)) + 0.5 * suave(0.1, 0.35, importancia(this.marcador)); }
  private ladoDrive(l: Lado) { return Math.sign(contactoMundo(this.j[l].f, 'drive', -this.campo(l)).x) || 1; }
  get jugados() { const m = this.marcador; return m.games[0] + m.games[1] + m.cerrados.reduce((s, x) => s + x.games[0] + x.games[1], 0); }
  get nueva() { return clamp(1 - usadas(this.jugados) / NUEVAS.dura, 0, 1); }
  private abajo(l: Lado) { const m = this.marcador, r = A.otro(l); return clamp((m.sets[r] - m.sets[l]) * 0.6 + Math.max(0, m.games[r] - m.games[l] - 1) * 0.25, 0, 1); }
  get tension() { return clamp(this.peso / 0.35, 0, 1); }
  private get apretado() { const m = this.marcador, a = m.puntos[m.sacador], b = m.puntos[A.otro(m.sacador)]; return m.tiebreak || (b > 2 && b > a) ? 1 : b > 1 && b >= a ? 0.5 : 0; }
  private yerro(j: Jugador) { return (1.02 + (0.64 - j.f.primero) * 2.4) * (1 - 0.2 * this.hoy(j, 'saque')); }
  private nervio(j: Jugador) { return j.auto ? 1 + (nervio(this.peso, mental(j.f.id)) - 1) * (mental(j.f.id) > 8 ? 1 : mejora(j.f.id, 'presion')) : 1 - TACTO.temple * this.tacto(j, 'mente') * this.tension; }
  private templa(j: Jugador) { return Math.max(0, 1 - 0.4 * nivelDe(j.f.id, 'mente') - TACTO.cabeza * this.tacto(j, 'mente')) * mejora(j.f.id, 'presion') * (this.calma[this.j.indexOf(j)] > 0 ? 0.55 : 1); }
  private cual(g: NombreGolpe): keyof Atributos { return g === 'voleaD' || g === 'voleaR' || g === 'smash' ? 'volea' : g === 'cortado' || g === 'cortadoDrive' ? 'slice' : g === 'drive' ? 'derecha' : g === 'saque' ? 'saque' : 'reves'; }
  private mano(j: Jugador, g: NombreGolpe) { return this.hoy(j, this.cual(g)); }
  protected opciones(j: Jugador, alta: boolean, aire: boolean): NombreGolpe[] { return alta ? ['smash'] : aire ? ['voleaD', 'voleaR'] : ['drive', j.f.reves === 1 ? 'reves1' : 'reves2']; }
  peso = 0;
  protected siguiente() {
    if (this.marcador.ganador !== undefined) { this.fase = 'fin'; this.sucesos.push({ tipo: 'fin' }); return; }
    if (this.cambiar) { this.sucesos.push({ tipo: 'cambio', consejo: !this.j[0].auto && this.j[1].auto ? this.lectura.consejo(this.stats) : undefined }); for (const q of this.j) q.aliento = Math.min(1, q.aliento + 0.25); for (const l of [0, 1] as Lado[]) if (this.dolor[l] === 1) { this.dolor[l] = 0.4; this.sucesos.push({ tipo: 'lesion', quien: l, fisio: true }); } }
    this.prepararPunto(this.cambiar || this.punteado); this.cambiar = false;
  }

  protected pasoPrevio(baja: boolean) {
    const s = this.sacador, js = this.j[s], l = this.lugares();
    const listo = (i: number) => Math.hypot(this.j[i].x - l[i].x, this.j[i].z - l[i].z) < (i === s ? 0.5 : 1.2);
    const e = this.t - this.tFase;
    this.enMano(js); this.vence(); if ((this.fase as string) !== 'previo') return;
    if (js.irA) js.irA.z = l[s].z;
    if (!(listo(s) && Math.abs(js.vx) + Math.abs(js.vz) < 1.2) && e < 5) return;
    if (js.auto ? e > this.espera + 0.3 : baja && e > 0.25) {
      this.empezarSaque(s);
    }
  }
  protected empezarSaque(s: Lado) {
    const js = this.j[s];
    js.irA = undefined; js.vx = js.vz = 0;
    const k = js.f.altura / 1.85, fr = -this.campo(s), lado = js.f.zurdo ? -1 : 1;
    const c = contactoMundo(js.f, 'saque', fr);
    Object.assign(this.saque, { abajo: undefined, ini: this.t, imp: this.t + T_SAQUE, cargando: true, suelta: 0, p: { x: js.x + c.x, y: c.y, z: js.z + c.z }, mano: { x: js.x - 0.05 * lado * k * fr, y: 1.79 * k, z: js.z + 0.48 * k * fr } });
    js.gesto = undefined; js.golpe = 'saque'; js.tImp = this.saque.imp; js.punto = this.saque.p; js.clip = -T_SAQUE;
    this.fase = 'saque'; this.tFase = this.t;
    if (js.auto) this.saque.suelta = 1;
  }
  cargaSaque(h = (this.saque.suelta || this.t) - this.saque.ini) { return { f: clamp(h / 1.3, 0, 1.2), ideal: Math.abs(h - 1.3) < this.zona }; }
  /** Medio ancho de la zona buena del saque, en segundos. */
  private get zona() { return 0.18 * (1 + TACTO.zona * this.tacto(this.j[this.sacador], 'saque')); }
  private ventana(j: Jugador) {
    const v = this.pelota.vel, r = Math.hypot(v.x, v.z);
    return { baja: 1, media: 1.3, alta: 1.75 }[this.aj.ayuda] * (0.95 + 0.25 * j.f.estilo.seguridad) * (1 - PRESION * this.tension * this.templa(j)) * (1 + 0.1 * enPiso(j.f.id, this.sup)) * (j.plan ? (1 + 0.1 * this.mano(j, j.plan.golpe)) * (1 + TACTO.ventana * this.tacto(j, this.cual(j.plan.golpe))) : 1) * (this.golpes === 1 ? 1 + TACTO.resto * this.tacto(j, 'resto') : 1) * (1.15 - 0.4 * suave(14, 40, r));
  }
  medidor(): Medida | undefined {
    const j = this.j[0]; if (j.auto) return;
    if (this.fase === 'saque' && this.sacador === 0) { const h = (this.saque.suelta || this.t) - this.saque.ini; if (this.saque.abajo || (!this.cargando && h < 0.35 && this.t - this.saque.suelta > 0.25)) return; return { f: Math.min(1, h / 1.75), a: (1.3 - this.zona) / 1.75, b: (1.3 + this.zona) / 1.75, p: 1.3 / 1.75, queda: 1.3 - h, fuerza: Math.min(1, h / 1.3), suelto: this.saque.suelta > 0 }; }
    if (this.fase !== 'juego' || !j.armado || !j.plan || j.dejar) return;
    const fin = (j.tSuelta > 0 ? j.tSuelta : this.t) - j.tPress; if (j.tSuelta > 0 && fin < TOQUE) return;
    const id = j.plan.t - SOLTAR - j.tPress, w = this.ventana(j) * LIMITE.bien, D = Math.max(0.2, id + SOLTAR + 0.04);
    return { f: clamp(fin / D, 0, 1), a: clamp((id - w) / D, 0, 1), b: clamp((id + w) / D, 0, 1), p: clamp(id / D, 0, 1), queda: id - fin, fuerza: clamp((fin * 0.85) / 0.58, 0, 1), suelto: j.tSuelta > 0 };
  }
  get cargando() { return this.fase === 'saque' && this.saque.cargando && !this.j[this.sacador].auto; }
  protected enMano(j: Jugador) { const p = this.pelota; p.pos.x = j.x; p.pos.y = 1; p.pos.z = j.z; p.vel.x = p.vel.y = p.vel.z = 0; }
  get enLaMano() { return this.fase === 'previo' || (this.fase === 'saque' && this.saque.imp - this.t > T_SUELTA); }

  protected porAbajo(l: Lado) {
    const s = this.saque, js = this.j[l]; s.abajo = true; const k = contactoMundo(js.f, 'cortadoDrive', -this.campo(l)); s.imp = this.t + T_CUCHARA; s.mano = { x: js.x + k.x * 0.8, y: 1.15, z: js.z + k.z }; s.p = { x: js.x + k.x, y: Math.max(0.7, k.y - 0.15), z: js.z + k.z }; js.golpe = 'cortadoDrive'; js.tImp = s.imp; js.punto = s.p; js.clip = -T_CUCHARA; s.cargando = false; s.suelta ||= this.t; return;
  }
  protected ajeno(_l: Lado) { return false; }
  protected pasoSaque(sube: boolean) {
    const s = this.saque, l = this.sacador, js = this.j[l], T = s.imp - this.t;
    if (s.cargando && !js.auto && (this.mando.boton || sube)) js.gesto = this.mando.gesto;
    if (sube && s.cargando && !js.auto) { s.cargando = false; s.suelta = this.t; }
    if (T < T_SUELTA && s.abajo === undefined) {
      s.abajo = js.auto ? !this.segundo && this.golpes === 0 && this.azar() < (CUCHARA[js.f.id] ?? 0) : js.gesto === 'dejada';
      if (s.abajo) { this.porAbajo(l); return; }
    }
    if (s.abajo) { this.pesa = 0;
      const u = clamp(1 - T / T_CUCHARA, 0, 1), p = this.pelota.pos; p.x = s.mano.x + (s.p.x - s.mano.x) * u; p.z = s.mano.z; p.y = s.mano.y + (s.p.y - s.mano.y) * u * u;
      if (T > 0 || this.ajeno(l)) return;
      const sx = this.punto.signoX, cr = -this.campo(l), mx = js.auto ? (this.azar() < 0.5 ? 1 : 3.2) : clamp(2 + this.mando.x * this.campo(0) * sx * 1.55, 0.6, 3.5), ef = -230;
      const r = resolverDejada(s.p, { x: sx * mx, z: cr * 2.9, rapidez: 13, efecto: ef, margen: 0.3 }), mal = (0.7 + 0.5 * this.nervio(js)) * (1 - 0.4 * nivelDe(js.f.id, 'toque')) * (Math.PI / 180);
      this.sorpresa[l] = Math.min(1.5, this.sorpresa[l] + 1); this.pegar(l, s.p, r, ef, this.gauss() * mal, this.gauss() * mal, 0.3, 1, true, undefined, 'abajo'); js.irA = undefined; js.mirar = 0;
      if (js.auto) { js.sube = true; js.irA = { x: sx * mx * 0.4, z: -cr * 5 }; }
      this.fase = 'juego'; this.tFase = this.t; return;
    }
    if (T < T_SUELTA) {
      const u = T_SUELTA - T, vy = (s.p.y - s.mano.y + 0.5 * G * T_SUELTA ** 2) / T_SUELTA, k = u / T_SUELTA, p = this.pelota.pos;
      p.x = s.mano.x + (s.p.x - s.mano.x) * k; p.z = s.mano.z + (s.p.z - s.mano.z) * k; p.y = s.mano.y + vy * u - 0.5 * G * u * u;
    }
    if (T > 0 || this.ajeno(l)) return;
    const seg = this.segundo, sx = this.punto.signoX, cr = -this.campo(l);
    let fuerza: number, calidad: number, ax: number, az = 0, sesgo = 0, tipo: TipoSaque = 'plano', azul = false, parejo = 1, yerra: number | undefined;
    if (js.auto) {
      const J = JUEGO[js.f.id] ?? {}, [pl, co, li] = J.tipos ?? SACA.tipos, q = this.azar(); tipo = seg ? (q < SACA.lifta + 0.6 * li / (co + li) ? 'liftado' : 'cortado') : q < pl ? 'plano' : q < pl + co ? 'cortado' : 'liftado';
      fuerza = seg ? 0.72 + (J.bravo ?? 0) : 0.86 + this.azar() * 0.14; calidad = 1; parejo = seg ? 1 : SACA.error / (pl + co * SACA.falla[0] + li * SACA.falla[1]);
      const ms = this.memSaque[l], alRev = -this.ladoDrive(A.otro(l)) === sx ? 2 : 0, abre = SACA.abre * sx * cr * (js.f.zurdo ? -1 : 1) * (tipo === 'cortado' ? 1 : tipo === 'liftado' ? -1 : 0), pz = [0.42 * (1 - abre), 0.2, 0.38 * (1 + abre) * (J.abierto ?? 1)].map((w, i) => w * (i === alRev ? 1 + (J.reves ?? 0) : 1) * (ms[0] === i ? 0.4 : 1) * (ms[0] === i && ms[1] === i ? 0.2 : 1));
      let r = this.azar() * (pz[0] + pz[1] + pz[2]), zi = 0; while (zi < 2 && (r -= pz[zi]) > 0) zi++;
      ms.unshift(zi); ms.length = Math.min(ms.length, 3); ax = [0.65, 2, 3.35][zi];
      const van = this.saco[l]; van[seg ? 1 : 0]++; if (seg && this.azar() < Math.min(DOBLE.tope, js.f.doble * (1 + this.apretado * (DOBLE.aprieta - 0.2 * mental(js.f.id))) / DOBLE.medio * (van[0] + DOBLE.antes) / (van[1] - 0.5 + DOBLE.antes * (J.segundos ?? DOBLE.segundos * this.yerro(js) ** 3)))) yerra = this.azar();
    } else {
      const h = (s.suelta || this.t) - s.ini, c = this.cargaSaque(h);
      const tarde = h > 1.3 + this.zona; azul = Math.abs(h - 1.3) < PERFECTO * 2; tipo = js.gesto === 'cortado' ? 'cortado' : js.gesto === 'topspin' ? 'liftado' : 'plano';
      if (h >= 0.35) this.sucesos.push({ tipo: 'tiempo', nota: azul ? 'perfecto' : c.ideal ? (Math.abs(h - 1.3) < 0.08 ? 'justo' : 'bien') : tarde ? 'tarde' : 'temprano', lejos: false, arma: c.ideal && !seg && js.f.armas.includes('saque') ? 'saque' : undefined });
      if (h >= 0.35) sesgo = (clamp((h - 1.3 - this.zona) / 0.25, 0, 1) * 1.5 - clamp((1.3 - this.zona - h) / 0.5, 0, 1) * 1.1) * (Math.PI / 180) * this.factorAyuda();
      fuerza = h < 0.35 ? 0.35 : clamp(c.f, 0.35, 1); calidad = tarde ? 0.45 : h < 0.35 || c.ideal ? 1 : 0.85;
      ax = clamp(2 + this.mando.x * this.campo(0) * sx * 1.55, 0.45, 3.6); az = this.mando.y * 0.4;
    }
    const arma = js.f.armas.includes('saque') && !seg && fuerza > 0.75 && calidad === 1 ? VENTAJA.saque : undefined;
    this.pesa = js.auto && !this.j[0].auto ? canonero(js.f, this.sup, this.aj.mano ?? this.aj.nivel) * (seg ? CANON.segundo : 1) : 0;
    const n = this.niv(js), ritmo = (js.auto ? n.saque * PELOTEO.saque * (1 + CANON.rapidez * this.pesa) : 1) * this.aj.rapidez * (arma?.rapidez ?? 1);
    const top = (0.96 + 0.04 * js.aliento) * 30 + 27 * (0.35 + 0.65 * suave(0.04, 0.14, js.f.ace)), S = SAQUES[tipo], mano = js.f.zurdo ? -1 : 1, suave2 = tipo === 'plano' && fuerza <= 0.6, rap = (30 + (top - 30) * fuerza) * ritmo * S.rap * (azul ? 1.06 : 1) * (1 + TACTO.saque * this.tacto(js, 'saque'));
    const pedido: Pedido = { x: sx * ax, z: cr * (LINEA_SAQUE - 0.85 + az), rapidez: rap, efecto: suave2 ? 230 : S.efecto, margen: S.margen }, curva: Curva = { lado: S.lado * mano, riel: S.riel * mano };
    if (yerra !== undefined) { const u = this.azar(); pedido.rapidez = resolverCurva(s.p, pedido, curva, this.sup).rapidez; if (yerra < DOBLE.red) { pedido.z = cr * (1.5 + 1.5 * u); pedido.margen = -9; } else if (yerra < DOBLE.larga) pedido.z = cr * (LINEA_SAQUE + 0.14 + 0.6 * u); else pedido.x = sx * (ANCHO_SINGLES + 0.12 + 0.4 * u); }
    const r = resolverCurva(s.p, pedido, curva, this.sup); this.gastar(js, fuerza * (tipo === 'plano' ? 1 : 0.9), 0.012);
    const base = js.auto ? (seg ? SACA.segundo : (1.02 + (0.64 - js.f.primero) * 2.4) * parejo) * (yerra === undefined ? 1 : 0.5) : (0.3 + fuerza * 0.42) * this.factorAyuda();
    const mal = base * (seg ? 2 * this.nervio(js) - 1 : this.nervio(js)) * (1.3 - 0.3 * js.aliento) * (arma?.error ?? 1) * (1 + (1 - calidad) * 3.2) * S.error * (1 - 0.2 * nivelDe(js.f.id, 'saque')) * (1 - TACTO.error * this.tacto(js, 'saque')) * mejora(js.f.id, seg ? 'segundo' : 'saque') * (azul ? AZUL.error : 1) * (Math.PI / 180);
    this.sorpresa[l] *= 0.7; this.pegar(l, s.p, r, pedido.efecto, sesgo + this.gauss() * mal, this.gauss() * mal * 1.3, fuerza, calidad, true, curva, tipo);
    js.irA = undefined; js.mirar = 0;
    if (js.auto && !seg && this.azar() < (JUEGO[js.f.id]?.saqueRed ?? 0) * (this.sup === 'pasto' ? 1.6 : this.sup === 'arcilla' ? 0.6 : 1)) { js.sube = true; js.irA = { x: sx * ax * 0.25, z: -cr * 4.6 }; }
    this.fase = 'juego'; this.tFase = this.t;
  }
  private gastar(j: Jugador, fuerza: number, k: number) { j.aliento = clamp(j.aliento - k * fuerza ** 3 * this.cansa(j), 0, 1); }
  private pesa = 0;
  private cansa(j: Jugador) { return (1.35 - 0.6 * j.f.estilo.piernas) * (1 - 0.35 * nivelDe(j.f.id, 'fondo')) * (1 - TACTO.aire * this.tacto(j, 'fondo')) * mejora(j.f.id, 'cansa'); }
  private factorAyuda() { return { alta: 0.6, media: 0.95, baja: 1.4 }[this.aj.ayuda]; }

  protected duelo = { error: 1, viene: PELOTEO.humano };
  protected pegar(l: Lado, p: Vec, r: { dir: { x: number; z: number }; rapidez: number; elev: number }, efecto: number, eEl: number, eAz: number, fuerza: number, calidad: number, saque: boolean, curva?: Curva, tipoSaque?: TipoSaque | 'abajo') {
    const c = Math.cos(eAz), s = Math.sin(eAz), dir = { x: r.dir.x * c - r.dir.z * s, z: r.dir.x * s + r.dir.z * c };
    this.lanzada(l, p, lanzar(dir, r.rapidez, r.elev + eEl, efecto, curva), { fuerza, calidad, saque, tipoSaque, kmh: Math.round(r.rapidez * 3.6), pica: this.pica(), muere: this.muere });
  }
  private pica() { if (this.sup !== 'arcilla') return 0; const u = this.azar() / IRREGULAR.cada; return u < 1 ? 2 * u - 1 : 0; }
  protected lanzada(l: Lado, p: Vec, o: { vel: Vec; giro: Vec }, { fuerza, calidad, saque, tipoSaque, kmh, pica, muere }: Salida) {
    Object.assign(this.pelota.pos, p); Object.assign(this.pelota.vel, o.vel); Object.assign(this.pelota.giro, o.giro); this.pelota.pica = pica; this.pelota.muere = muere; this.muere = 0;
    this.golpes++; this.ultimo = l; this.tUlt = this.t;
    this.avisar(saque ? { tipo: 'saque' } : { tipo: 'golpe', quien: l, z: p.z });
    this.limpio = calidad > 0.55; if (saque) this.stats[l].rapido = Math.max(this.stats[l].rapido, kmh);
    this.sucesos.push({ tipo: 'golpe', quien: l, pos: { ...p }, fuerza, kmh, calidad, saque, tipoSaque });
    this.predecir();
    const riv = this.j[A.otro(l)];
    riv.plan = undefined; riv.pegado = false; riv.dejar = false; riv.desde = Math.abs(riv.z); riv.willy = riv.auto && !saque && Math.abs(riv.z) < 9 && (WILLY[riv.f.id] ?? 0) > 0 && this.azar() < WILLY[riv.f.id]; riv.reaccion = this.t + (riv.auto ? this.niv(riv).reaccion + this.engano + (riv.sube ? RED.globo * suave(6.5, 8, o.vel.y) : 0) + (saque ? PELOTEO.leer * (1 - 0.35 * nivelDe(riv.f.id, 'resto')) : -this.lee) : 0.05); riv.mirar = 0;
    if (!riv.auto && this.mando.boton) { riv.armado = true; riv.tPress = this.t; riv.tSuelta = -9; } else riv.armado = false;
    if (saque && !this.j[0].auto && this.bote1) {
      const ab = (Math.abs(this.bote1.x) - 2.06) / 1.4; if (l === 0) { const e = this.lectura.saco((this.marcador.puntos[0] + this.marcador.puntos[1]) % 2 ? 1 : 0, ab); if (riv.auto) riv.reaccion -= LECTURA.saque * e * this.niv(riv).aprende; }
      else this.lectura.resto(Math.sign(this.bote1.x - this.j[0].x) === this.ladoDrive(0) ? -1 : 1);
    }
    this.engano = 0; const yo = this.j[l]; yo.plan = undefined; yo.armado = false; yo.pegado = true;
  }
  protected predecir(ya = 0) {
    const b: Pelota = { pos: { ...this.pelota.pos }, vel: { ...this.pelota.vel }, giro: { ...this.pelota.giro }, viento: this.pelota.viento, pica: this.pelota.pica, muere: this.pelota.muere };
    this.tray = []; if (!ya) this.bote1 = undefined; let botes = ya;
    for (let i = 1; i < 4.5 / PASO; i++) {
      for (const h of avanzar(b, this.sup)) if (h.tipo === 'bote') { botes++; this.bote1 ??= { x: h.x, z: h.z }; }
      this.paredes(b);
      if (botes >= 2) break;
      if (i % 3 === 0) this.tray.push({ t: this.t + i * PASO, x: b.pos.x, y: b.pos.y, z: b.pos.z, vy: b.vel.y, botes });
    }
  }
  private paredes(b: Pelota) {
    let toca = false;
    if (Math.abs(b.pos.z) > 18.3 && b.pos.y < 2.6) { b.pos.z = Math.sign(b.pos.z) * 18.3; b.vel.z *= -0.35; b.vel.x *= 0.7; toca = true; }
    if (Math.abs(b.pos.x) > 10.3 && b.pos.y < 2.6) { b.pos.x = Math.sign(b.pos.x) * 10.3; b.vel.x *= -0.35; b.vel.z *= 0.7; toca = true; }
    return toca;
  }
  protected pasoPelota() {
    const p = this.pelota, vy = -p.vel.y, r = Math.hypot(p.vel.x, p.vel.z);
    for (const h of avanzar(p, this.sup, this.t)) {
      if (h.tipo === 'red') { this.sucesos.push({ tipo: 'red', x: h.x, y: h.y, fuerza: r }); this.avisar({ tipo: 'red' }); if (this.fase === 'juego') { this.predecir(); const q = this.j[A.otro(this.ultimo)]; if (!q.armado) q.plan = undefined; if (q.auto && !q.dejar) { q.plan = undefined; q.reaccion = Math.max(q.reaccion, this.t + CINTA); } } }
      else { this.sucesos.push({ tipo: 'bote', x: h.x, z: h.z, fuerza: vy, cuenta: this.fase === 'juego' }); this.avisar({ tipo: 'bote', x: h.x, z: h.z }); }
    }
    if (this.paredes(p) && !this.pared) { this.pared = true; this.avisar({ tipo: 'bote', x: p.pos.x, z: p.pos.z }); }
    if (this.fase === 'juego' && this.t - this.tUlt > 0.25) for (const l of [0, 1] as Lado[]) {
      const j = this.j[l];
      if (!(j.golpe && Math.abs(j.tImp - this.t) < 0.3) && p.pos.y < j.f.altura && Math.hypot(p.pos.x - j.x, p.pos.z - j.z) < 0.17) {
        p.vel.x *= -0.15; p.vel.z *= -0.15; this.avisar({ tipo: 'cuerpo', quien: l }); break;
      }
    }
  }

  protected avisar(h: A.HechoJuego) {
    if (this.fase !== 'juego' && this.fase !== 'saque') return;
    if (h.tipo === 'bote') h = this.cantarLinea(h);
    const f = A.juzgar(this.punto, h);
    if (f.tipo !== 'sigue') this.fallar(f);
  }
  protected fallar(f: Exclude<A.Fallo, { tipo: 'sigue' }>, titulo?: string) {
    let texto = '', detalle = '', voz: A.Llamada | undefined;
    if (f.tipo === 'falta') { this.segundo = true; texto = f.motivo === 'Red' ? 'Falta, a la red' : f.motivo; detalle = 'Segundo saque'; }
    else if (f.tipo === 'let') { texto = 'Let'; detalle = this.segundo ? 'Se repite el segundo saque' : 'Se repite el saque'; }
    else {
      const sacaba = this.sacador; if (f.motivo !== 'Castigo') anotarPunto(this.stats, this.marcador, f, { segundo: this.punto.segundo, ultimo: this.punto.ultimo, golpes: this.golpes, limpio: this.limpio, red: this.j.map((j) => Math.abs(j.z) < 6) as [boolean, boolean] });
      if (f.para === 1 && this.punto.ultimo === 0 && this.golpes > 1 && this.conQue) this.lectura.fallo(this.conQue);
      this.segundo = false; this.punteado = true; texto = f.motivo;
      const s = A.sumarPunto(this.marcador, f.para), n = this.j[f.para].f.nombre;
      this.cambiar = !!s.cambioLado;
      detalle = s.partido !== undefined ? `Partido para ${n}` : s.set !== undefined ? `Set para ${n}` : s.game !== undefined ? `Game para ${n}` : A.cantar(this.marcador);
      if (s.tiebreak) detalle += ', tie-break';
      voz = A.enVoz(this.marcador, s, [this.j[0].f, this.j[1].f]);
      for (const l of [0, 1] as Lado[]) this.calma[l] = Math.max(0, this.calma[l] - 1);
      if (s.game !== undefined && s.partido === undefined && f.motivo !== 'Castigo') { const l = A.otro(f.para), j = this.j[l]; this.duele = l; if (this.jueces && j.auto && !this.rompio[l] && this.azar() < (RABIA[j.f.id] ?? 0) * (s.set !== undefined || sacaba === l ? 1.8 : 0.6)) this.rabia = this.t + 0.9; }
      if (s.set !== undefined || s.tiebreak) this.recarga = s.tiebreak ? 'tiebreak' : 'set';
    }
    this.parar();
    this.sucesos.push({ tipo: 'fallo', fallo: f, texto: titulo ?? texto, detalle, voz });
  }
  private parar() {
    this.fase = 'pausa'; this.tFase = this.t;
    for (const j of this.j) { j.plan = undefined; j.armado = false; if (j.golpe && this.t < j.tImp - 0.05) j.golpe = undefined; j.irA = undefined; }
  }

  jueces = false; revisa = true;
  quedan: [number, number] = [CHALLENGES, CHALLENGES];
  private recarga?: 'set' | 'tiebreak';
  errores?: number; puntoError = -99;
  marca?: Marca; stats: [Stats, Stats] = [nuevasStats(), nuevasStats()];
  foto?: { marcador: A.Marcador; segundo: boolean; stats: [Stats, Stats]; quedan: [number, number] };
  protected limpio = true;

  conducta: [number, number] = [0, 0]; tiempos: [number, number] = [0, 0];
  duele?: Lado; private rompio: [number, number] = [0, 0]; private calma: [number, number] = [0, 0]; private rabia = -1; private extra = 0;
  puedeRomper(l: Lado) { return this.fase === 'pausa' && this.duele === l && this.marcador.ganador === undefined && this.t - this.tFase < 2.4 && this.extra === 0; }
  romper(l: Lado) {
    if (!this.puedeRomper(l)) return; this.rompio[l]++; this.calma[l] = 8; this.duele = undefined; this.extra = 2.8 + this.t - this.tFase; this.sucesos.push({ tipo: 'rompe', quien: l }); this.multa = { l, t: this.t + 2.1 };
  }
  private multa?: { l: Lado; t: number };
  private castigar(l: Lado) {
    const g = ++this.conducta[l], para = A.otro(l); if (g > 1) this.extra = 0; this.sucesos.push({ tipo: 'conducta', quien: l, por: 'raqueta', grado: Math.min(3, g) }); if (g < 2) return;
    if (g > 2 && !this.marcador.tiebreak) while (this.marcador.puntos[para] < 3 || this.marcador.puntos[para] <= this.marcador.puntos[l]) A.sumarPunto(this.marcador, para);
    this.fallar({ tipo: 'punto', para, motivo: 'Castigo' }, g > 2 ? 'Game de castigo' : 'Punto de castigo');
  }
  get reloj() { return this.jueces && this.fase === 'previo' && !this.segundo && !this.j[this.sacador].auto ? Math.max(0, RELOJ - (this.t - this.tFase)) : undefined; }
  private vence() {
    const l = this.sacador; if (this.reloj !== 0) return; const n = ++this.tiempos[l]; this.sucesos.push({ tipo: 'conducta', quien: l, por: 'tiempo', grado: Math.min(2, n) });
    if (n < 2) this.tFase = this.t - RELOJ + 12; else this.fallar({ tipo: 'falta', motivo: 'Falta' }, 'Falta por tiempo');
  }
  viento?: { x: number; z: number };
  private soplar() { const v = this.viento; if (!v) return; const r = VIENTO * (0.75 + 0.35 * Math.sin(this.t * 0.43) + 0.2 * Math.sin(this.t * 1.7 + 1)); this.pelota.viento = { x: v.x * r, z: v.z * r }; }
  dolor: [number, number] = [0, 0]; private lesiono = false;
  private lesion(l: Lado, dt: number) {
    const j = this.j[l]; if (!this.jueces || this.lesiono || this.fase !== 'juego' || j.aliento > 0.18 || Math.hypot(j.vx, j.vz) < 4 || this.azar() > 0.004 * dt) return;
    this.lesiono = true; this.dolor[l] = 1; this.sucesos.push({ tipo: 'lesion', quien: l, fisio: false });
  }
  private cantarLinea(h: { tipo: 'bote'; x: number; z: number }): A.HechoJuego {
    const P = this.punto, pego = P.ultimo, rec = A.otro(pego), sq = P.fase === 'saque';
    if (P.botes > 0) return h;
    this.marca = undefined; if (!this.jueces || !this.revisa || h.z * P.campo[rec] <= 0 || (sq && P.red)) return h;
    const linea = sq ? A.lineaSaque(h.x, h.z, P.signoX) : A.lineaSingles(h.x, h.z), buena = linea.m >= 0; let v = h;
    if (Math.abs(linea.m) > 0.3) return h;
    this.errores ??= this.azar() < 0.55 ? (this.marcador.formato.sets > 1 ? 2 : 1) : 0;
    const jugados = this.stats[0].puntos + this.stats[1].puntos;
    if (this.errores > 0 && Math.abs(linea.m) < 0.03 && jugados - this.puntoError > 12 && this.azar() < 0.4) {
      const d = linea.m + Math.sign(linea.m || 1) * 0.004; v = { tipo: 'bote', x: h.x + linea.nx * d, z: h.z + linea.nz * d };
    }
    const cantada = (sq ? A.lineaSaque(v.x, v.z, P.signoX) : A.lineaSingles(v.x, v.z)).m >= 0; if (cantada !== buena) { this.errores--; this.puntoError = jugados; }
    this.marca = { x: h.x, z: h.z, t: this.t, t0: this.tUlt, saque: sq, linea, buena, cantada, pego, llegaba: !!this.j[rec].plan, segundo: P.segundo };
    const q = cantada ? rec : pego; if (this.j[q].auto) this.marca.pide = cantada !== buena ? this.azar() < 0.8 : Math.abs(linea.m) < 0.012 && this.quedan[q] > 1 && this.azar() < 0.15;
    return v;
  }
  puedePedir(l: Lado) {
    const m = this.marca; if (!m || (m.cantada ? A.otro(m.pego) : m.pego) !== l || (this.sup !== 'arcilla' && this.quedan[l] < 1)) return false;
    return this.fase === 'pausa' ? this.t - this.tFase < 3.2 : this.fase === 'juego' && m.cantada && this.t - m.t < 1.4;
  }
  revisar(l: Lado): { acierta: boolean; repite: boolean } {
    const m = this.marca!, f = this.foto!, acierta = m.buena !== m.cantada, enJuego = this.fase === 'juego'; this.marca = undefined;
    if (!acierta) {
      if (this.sup !== 'arcilla') this.quedan[l]--;
      if (enJuego) this.fallar({ tipo: 'punto', para: A.otro(l), motivo: 'Winner', x: m.x, z: m.z }, 'Era buena');
      return { acierta, repite: false };
    }
    const q: [number, number] = [...this.quedan];
    if (!enJuego) { this.marcador = structuredClone(f.marcador); this.stats = structuredClone(f.stats); this.quedan = [...f.quedan]; this.recarga = undefined; this.segundo = f.segundo; this.cambiar = false; } else this.quedan = q;
    const p = this.punto; p.segundo = m.segundo; p.ultimo = m.pego;
    if (m.cantada) this.fallar(m.saque && !m.segundo ? { tipo: 'falta', motivo: 'Falta', x: m.x, z: m.z } : { tipo: 'punto', para: l, motivo: m.saque ? 'Doble falta' : 'Fuera', x: m.x, z: m.z }, 'Era mala');
    else if (m.llegaba) { this.segundo = false; this.parar(); this.punteado = true; this.sucesos.push({ tipo: 'fallo', fallo: { tipo: 'let' }, texto: 'Era buena', detalle: 'Se repite el punto' }); return { acierta, repite: true }; }
    else this.fallar({ tipo: 'punto', para: l, motivo: m.saque ? 'Ace' : 'Winner', x: m.x, z: m.z }, 'Era buena');
    return { acierta, repite: false };
  }

  private elegir(l: Lado): Plan | undefined {
    const j = this.j[l], c = this.campo(l), fr = -c, vm = this.vmax(j) * (j.auto ? 0.96 : 0.98), resto = this.golpes === 1;
    const rev: NombreGolpe = j.f.reves === 1 ? 'reves1' : 'reves2';
    let mejor: Plan | undefined;
    const cerca = Math.abs(j.z) < (j.auto && !j.sube ? 6.3 : VOLEA.zona), res = this.resbalon(j), apuro = !j.auto && this.entraba(l);
    const honda = this.bote1 && !resto ? suave(6.4, 8.6, Math.abs(this.bote1.z)) : 0, corta = this.bote1 && !resto ? 1 - honda : 0, ideal = this.fondo(j);
    for (let i = 0; i < this.tray.length; i += 2) {
      const m = this.tray[i], T = m.t - this.t;
      if (T < 0.03 || m.z * c < 0.35) continue;
      const aire = m.botes === 0;
      if (aire && (resto || (!cerca && !(m.y > 2.1 && Math.abs(m.z) < 9) && !apuro))) continue; const inv = aire && !cerca && m.y <= 2.1 ? 2.5 : 0; if (aire && !j.auto && m.y < 0.3) continue;
      const alta = m.y > (aire && !j.auto ? 1.85 : 2.05) && m.vy < 0.5, ops = this.opciones(j, alta, aire); if (alta && aire && !j.auto && m.y < 2.35) ops.push(...this.opciones(j, false, true).filter((g) => !ops.includes(g)));
      if (j.willy && m.botes === 1 && m.vy < 0 && m.y < 0.75 && m.z * c > 10.5) ops.push('willy');
      for (const g of ops) {
        const k = contactoMundo(j.f, g, fr), dy = m.y - k.y;
        if (dy < -0.72 || dy > (g === 'smash' ? 0.3 : aire && !j.auto ? 0.62 : 0.5)) continue;
        if (g === 'willy' && dy > 0.1) continue;
        const z = m.z - k.z; if (z * c < 0.9 || z * c > 17.6) continue;
        const atras = j.auto && j.sube && aire ? Math.max(0, (z - j.z) * c - 0.5) : 0; if (g === 'smash' && dy > 0.3 - 0.45 * suave(0, 2, atras)) continue;
        for (const ap of g === 'smash' ? [0] : [0, 0.5, 1]) {
          const x = m.x - k.x * (1 - 0.7 * ap); if (Math.abs(x) > 9.6) continue;
          const d = Math.hypot(x - j.x, z - j.z), falta = Math.max(0, (atras ? this.tardanza(j, x, z, d, vm * RED.atras) : j.auto ? (d - (aire ? 0 : res * 0.22)) / vm + 0.1 : this.tardanza(j, x, z, Math.max(0, d - 0.35 - (aire ? 0 : res * 0.16)), vm)) - T);
          const peloteo = !aire && g !== 'smash' ? honda * (LINEA.lejos * Math.abs(z * c - ideal) + LINEA.sube * suave(0.2, 2.8, m.vy)) + corta * LINEA.corta * T : 0;
          const costo = inv + peloteo + atras * 0.7 + falta * 14 + ap * 2.4 + Math.abs(dy + (g === 'smash' ? 0.1 : aire ? 0 : -LINEA.alta * corta)) * 1.1 + d * 0.13 + T * 0.35 + (g === rev ? 0.16 + (j.auto ? 0.35 * (JUEGO[j.f.id]?.invierte ?? 0) : 0) : 0) + (g === 'smash' ? -0.4 : 0) + Math.max(0, z * c - 14.4) * 0.35 + (j.plan?.golpe === g ? -0.3 : 0) + (g === 'willy' ? -4 : 0);
          if (!mejor || costo < mejor.costo) mejor = { golpe: g, t: m.t, x, z, p: { x: m.x, y: m.y, z: m.z }, costo, volea: aire, apretado: ap };
          if (falta === 0) break;
        }
      }
    }
    return mejor;
  }
  private fondo(j: Jugador) { return LARGO_MEDIO + LINEA[this.sup] + LINEA.estilo * (JUEGO[j.f.id]?.atras ?? 0); }
  private tardanza(j: Jugador, x: number, z: number, d: number, vm: number) {
    const D = Math.hypot(x - j.x, z - j.z) || 1, u = (j.vx * (x - j.x) + j.vz * (z - j.z)) / D, fr = u < 0 ? -u / 13 : 0, dd = d + (u < 0 ? (u * u) / 26 : 0), v0 = Math.min(vm, Math.max(0, u)), a = 9.5, da = (vm * vm - v0 * v0) / (2 * a);
    return fr + (dd <= da ? (Math.sqrt(v0 * v0 + 2 * a * dd) - v0) / a : (vm - v0) / a + (dd - da) / vm);
  }
  protected decidir(l: Lado, baja: boolean, sube: boolean) {
    const j = this.j[l], t = this.t;
    if (this.ultimo === l || j.pegado) return;
    if (baja && !j.auto && j.dejar && t - j.paso < 0.45 && this.entraba(l)) { j.paso = -9; this.sucesos.push({ tipo: 'tiempo', nota: 'tarde', lejos: false }); }
    if (!j.auto) {
      if (baja && !j.armado) { j.armado = true; j.tPress = t; j.tSuelta = -9; j.gesto = undefined; }
      if (j.armado && (this.mando.boton || (sube && j.tSuelta < 0))) j.gesto = this.mando.gesto;
      if (sube && j.armado && j.tSuelta < 0) j.tSuelta = t;
    }
    if (t < j.reaccion || j.dejar) return;
    if (j.auto && !j.plan && this.bote1) {
      const b = this.bote1, fuera = this.golpes === 1 ? !A.dentroSaque(b.x, b.z, this.punto.signoX, this.campo(l)) : b.z * this.campo(l) > 0 && !A.dentroSingles(b.x, b.z);
      const cuanto = Math.max(Math.abs(b.x) - ANCHO_SINGLES, Math.abs(b.z) - LARGO_MEDIO);
      if (fuera && (this.golpes === 1 || this.azar() < 0.35 + cuanto * 1.4)) { j.dejar = true; return; }
    }
    const T = j.plan ? j.plan.t - t : 9;
    if (t >= j.mirar && T > 0.16) { j.mirar = t + (j.plan ? 0.09 : 0.04); j.plan = this.elegir(l); }
    const p = j.plan; if (!p) { if (j.golpe && t < j.tImp) j.golpe = undefined; return; }
    const resta = p.t - t, activo = j.auto || j.armado;
    if (resta < 1.05 && (!j.golpe || t > j.tImp + 0.3 || (t < j.tImp && j.golpe !== this.tipo(j, p)))) { const g = this.tipo(j, p); if (!j.golpe || t > j.tImp) j.clip = GOLPES[g][0].t; j.golpe = g; }
    if (j.golpe && resta < 1.05) {
      j.tImp = p.t; j.punto = p.p;
      const ini = GOLPES[j.golpe][0].t, arm = -ARMADO[j.golpe];
      const lejos = suave(2.5, 5, Math.hypot(j.vx, j.vz)), hasta = arm + (Math.max(ini, Math.min(arm, -Math.min(resta, 0.78))) - arm) * lejos;
      if (activo) j.clip = resta < -arm ? -resta : Math.max(j.clip, Math.min(hasta, j.clip + PASO * 1.5)); else j.clip = ini;
    }
    if (t < p.t) return;
    if (!activo) {
      const q = this.elegir(l); if (q && q.t > t + 0.05 && Math.hypot(q.x - j.x, q.z - j.z) < this.alcance(j, q) + this.vmax(j) * (q.t - t)) { j.plan = q; j.mirar = t + 0.04; j.golpe = undefined; return; }
      j.golpe = undefined; j.dejar = true; j.paso = t;
      if (this.entraba(l)) this.sucesos.push({ tipo: 'tiempo', nota: 'nada', lejos: Math.hypot(p.x - j.x, p.z - j.z) > this.alcance(j, p) });
      return;
    }
    this.golpear(l, p);
  }
  private tipo(j: Jugador, p: Plan): NombreGolpe {
    const corta = j.auto ? j.reaccion % 1 < j.f.estilo.cortado * (j.f.armas.includes('cortado') ? 1 : 0.6) && p.golpe !== 'drive' : j.armado && (j.gesto === 'cortado' || j.gesto === 'dejada');
    if (!corta || p.volea || p.golpe === 'smash' || p.golpe === 'willy') return p.golpe;
    return p.golpe === 'drive' ? 'cortadoDrive' : 'cortado';
  }
  private alcance(j: Jugador, p?: Plan) { return (j.auto ? 0.85 + (p?.volea ? 0.5 * j.f.estilo.red : 0) : { baja: 0.8, media: 1.0, alta: 1.25 }[this.aj.ayuda] + TACTO.alcance * this.tacto(j, 'piernas') + (p?.volea ? VOLEA.alcance : 0)) + (this.t < j.desliza ? RESBALA.alcance * this.resbalon(j) : 0); }
  private resbalon(j: Jugador) { const d = DESLIZA[j.f.id] ?? 0.25; return this.sup === 'arcilla' ? 0.75 + 0.25 * d : this.sup === 'dura' ? d : d * 0.6; }
  private entraba(l: Lado) { const b = this.bote1; return !b || (this.golpes === 1 ? A.dentroSaque(b.x, b.z, this.punto.signoX, this.campo(l)) : A.dentroSingles(b.x, b.z)); }
  private oficio(j: Jugador, g: NombreGolpe, modo: 'normal' | 'dejada' | 'globo', pasa: boolean) {
    const id = j.f.id, duele = 1 + 0.25 * this.dolor[this.j.indexOf(j)], vol = g === 'voleaD' || g === 'voleaR' || g === 'smash', cor = g === 'cortado' || g === 'cortadoDrive';
    let k = modo === 'normal' ? (1 - 0.25 * this.mano(j, g)) * mejora(id, vol ? 'volea' : cor ? 'cortado' : g === 'drive' ? 'derecha' : 'reves') : (1 - 0.35 * this.hoy(j, 'toque')) * mejora(id, modo);
    if (modo === 'normal') k *= 1 - TACTO.error * this.tacto(j, this.cual(g)); if (this.golpes === 1) k *= (1 - 0.3 * nivelDe(id, 'resto')) * (1 - TACTO.error * this.tacto(j, 'resto')) * mejora(id, 'resto');
    if (pasa) k *= mejora(id, 'passing'); if (j.sube && !vol) k *= mejora(id, 'subida');
    k = Math.max(0.35, k * (1 - 0.18 * enPiso(id, this.sup)) * 1.08); return (j.auto ? k ** 0.5 : k) * duele;
  }
  private golpear(l: Lado, p: Plan) {
    const j = this.j[l], c = this.campo(l), riv = this.j[A.otro(l)], e = j.f.estilo, n = this.niv(j);
    const lejos = Math.hypot(p.x - j.x, p.z - j.z), rap = Math.hypot(j.vx, j.vz);
    const resb = t0Desliza(j, this.t), blando = p.volea && !j.auto;
    if (lejos > this.alcance(j, p)) { j.dejar = true; if (!j.auto) this.sucesos.push({ tipo: 'tiempo', nota: p.t - j.tPress < VENTANA[0] ? 'tarde' : 'nada', lejos: true }); if (j.golpe) j.punto = undefined; return; }
    const g = j.golpe ?? p.golpe, volvio = j.auto ? suave(g === 'smash' ? 0.8 : 3, g === 'smash' ? 3.5 : 7, Math.abs(j.z) - j.desde) * (p.volea && g !== 'smash' ? 0 : 1) : 0, apuro = Math.max(suave(0.25, 0.95, lejos) * mejora(j.f.id, 'estirado'), p.apretado * 0.5, resb * 0.18, volvio * RED.vuelve);
    const ant = p.t - j.tPress, corto = j.tSuelta > 0 && j.tSuelta - j.tPress < TOQUE;
    const w = j.auto ? 1 : this.ventana(j) * (blando ? VOLEA.ventana : 1), v0 = blando ? VOLEA.antes : VENTANA[0], dif0 = corto ? (ant < v0 ? v0 - ant + 0.08 : ant > VENTANA[1] ? -(0.08 + (ant - VENTANA[1]) * 0.15) : LIMITE.bien) : (j.tSuelta > 0 ? j.tSuelta - p.t + SOLTAR : LIMITE.mal * w);
    const dif = blando ? clamp(dif0, -LIMITE.bien * (corto ? 1 : w), LIMITE.bien * (corto ? 1 : w)) : dif0;
    const tpo = j.auto ? { nota: 'justo' as Nota, vel: 1, error: 1, lado: 0, alto: 0 } : juzgar(dif, corto ? 1 : w);
    const prep = j.auto ? 1 : blando ? suave(-0.05, 0.12, p.t - j.tPress) : suave(0.06, 0.34, p.t - j.tPress);
    const azul = !j.auto && !corto && Math.abs(dif) < PERFECTO * (1 - PRESION * this.tension) && apuro < 0.35 && prep > 0.9;
    const vp = this.pelota.vel, llega = Math.hypot(vp.x, vp.z), inc = p.volea && g !== 'smash' ? incomoda(lejos, p.p.y, llega, rap, p.apretado) * (1 - 0.2 * nivelDe(j.f.id, 'volea')) * (1 - TACTO.incomoda * this.tacto(j, 'volea')) : 0;
    let paz = 0, pasa = false, va = false; const baja = !j.auto && !p.volea && g !== 'smash' && !j.gesto ? agachado(p.p.y) : 0;
    let empuje = 1, fuerza: number, x: number, z: number, elev: number | undefined, rapidez: number, efecto: number, margen = 0.35;
    let zDej: number = TOCA.corto + 0.2, mDej = 0, modo: 'normal' | 'dejada' | 'globo' = 'normal'; const cambio = { rap: 1, ef: 0, mar: 0 };
    const cort = g === 'cortado' || g === 'cortadoDrive';
    const tiene = (a: Arma) => j.f.armas.includes(a);
    if (j.auto) {
      const libre = 1 - apuro, L = Math.sign(p.p.x || 1), abierto = riv.x > 0.4 ? -1 : riv.x < -0.4 ? 1 : 0;
      const uno = !riv.auto && this.golpes === 2 && this.sacador === l ? LECTURA.uno * n.aprende : 0;
      const ataque = (1 + uno) * libre * (Math.abs(j.z) < 11.2 || Math.abs(riv.x) > 2.4 ? 1 : 0.4) * (0.5 + e.potencia * 0.5);
      const ancho = ANCHO_SINGLES - n.margen * (0.45 + this.azar() * 0.8 - 0.35 * ataque) - 0.25, red = Math.abs(riv.z) < 5;
      empuje = 1 + PELOTEO.ataque * (1 + PELOTEO.piso * PISO[this.sup]) * ataque * (0.6 + 0.4 * e.potencia);
      fuerza = clamp(0.25 + 0.4 * e.potencia * libre + 0.35 * ataque + 0.15 * this.azar(), 0, 1);
      pasa = red && !p.volea; paz = pasa ? tranquilo(rap, apuro, llega) : 0;
      const w: Partial<Record<Idea, number>> = red && !p.volea
        ? { cruzado: (0.5 + paz) * (abierto === -L ? 1.7 : 1), paralelo: (0.5 + paz) * (abierto === L ? 1.7 : 1), globo: (0.3 + 0.5 * apuro) * (Math.abs(riv.z) < 4 ? 1.3 : 0.6), pies: 0.4, centro: 1.1 * (1 - paz) }
        : { cruzado: 1 + (abierto === -L ? 0.7 * libre : 0), paralelo: 0.3 + 0.3 * libre + (abierto === L ? 0.8 * libre : 0), centro: 0.22 + 0.5 * apuro };
      if (!red && !p.volea) {
        w.alto = (0.12 + 0.3 * e.efecto) * (0.5 + 0.8 * apuro) * (this.sup === 'arcilla' ? 1.4 : 1); if (Math.abs(p.p.x) > 1.6) w.angulo = 0.4 * libre * e.efecto;
        if (Math.abs(riv.vx) > 2) w.contrapie = 0.5 * libre;
        if (Math.abs(j.z) < (tiene('dejada') ? 12.6 : 11.6) && Math.abs(riv.z) > 11.8) w.dejada = (0.16 + e.cortado * 0.3 + (tiene('dejada') ? 0.3 : 0)) * libre * 2 * fina(apuro, rap, llega, Math.abs(j.z), p.p.y, nivelDe(j.f.id, 'toque')).v ** 2 * suave(11.4, 13.4, Math.abs(riv.z)) * (1 - this.huele[l]);
        if (apuro > 0.6) w.globo = 0.35;
      }
      const J = JUEGO[j.f.id] ?? {}, rv = -this.ladoDrive(A.otro(l)), ganas = this.ganas(j); va = !red && !p.volea && g !== 'smash' && this.golpes > 1 && this.azar() < RED.va * ganas * suave(12.4 + 1.2 * Math.min(1, ganas), 10.2, Math.abs(j.z)) * libre;
      if (p.volea) {
        const xr = riv.x + riv.vx * 0.3, hueco = Math.abs(xr) < 0.5 ? 0 : -Math.sign(xr), fondo = suave(9.5, 12, Math.abs(riv.z));
        w.cruzado = hueco === -L ? 2.4 : hueco ? 0.5 : 1; w.paralelo = hueco === L ? 2.4 : hueco ? 0.5 : 1; w.centro = 0.1 + inc; if (Math.abs(riv.vx) > 2.5) w.contrapie = 0.9 * libre;
        if (g !== 'smash') { w.dejada = 0.3 * (J.corta ?? 0.5) * fondo * (1 - inc) * libre; w.angulo = 0.45 * (J.corta ?? 0.7) * (1 - inc) * libre * suave(6.5, 4, Math.abs(j.z)); }
      }
      if (!red && !p.volea) for (const k of ['alto', 'angulo', 'paralelo', 'centro', 'contrapie', 'dejada', 'globo'] as const) if (w[k] && J[k]) w[k]! *= J[k]!;
      if (!red && !p.volea && J.reves) w[rv === -L ? 'cruzado' : 'paralelo']! *= 1 + 0.8 * J.reves;
      if (!red && !riv.auto) { const v = this.lectura.debil() * n.aprende, k = (v > 0 ? rv : -rv) === -L ? 'cruzado' : 'paralelo'; w[k]! *= 1 + LECTURA.busca * Math.abs(v); if (uno && w[abierto === -L ? 'cruzado' : 'paralelo'] && abierto) w[abierto === -L ? 'cruzado' : 'paralelo']! *= 1 + uno; }
      if (va) { w.centro = w.alto = 0; if (w.dejada) w.dejada *= 0.5; }
      const firme = riv.auto ? 1.6 : 1.6 + LECTURA.arma * this.peso * n.aprende;
      const mem = this.memoria[l], arm = (id: Idea) => (id === 'cruzado' || id === 'paralelo') && armaDe(j.f, g, 'normal', c, 99, p.p.x, id === 'cruzado' ? -L * 3 : L * 3) ? firme : 1;
      const ps = (Object.entries(w) as [Idea, number][]).map(([k, v]) => [k, v * arm(k) * (mem[0] === k ? 0.42 : 1) * (mem[1] === k ? 0.7 : 1)] as const);
      let q = this.azar() * ps.reduce((a, b) => a + b[1], 0), id = ps[0][0]; for (const [k, v] of ps) { id = k; if ((q -= v) <= 0) break; }
      mem.unshift(id); mem.length = Math.min(mem.length, 3);
      z = LARGO_MEDIO - n.margen * 0.9 - 1.1 - this.azar() * 3; const hondo = 0.4 + 0.35 * ataque + (0.6 - 0.35 * ataque) * this.azar();
      x = -L * ancho * hondo;
      if (id === 'paralelo') x = L * ancho * hondo; else if (id === 'centro') { x = (this.azar() - 0.5) * 2; z = 10.2; }
      else if (id === 'angulo') { x = -L * (ancho - 0.1); z = 6.4 + this.azar() * 1.2; cambio.rap = 0.8; cambio.ef = 50; }
      else if (id === 'alto') { x = (this.azar() < (J.reves ?? 0) * 0.75 ? rv : abierto || (this.azar() < 0.5 ? -1 : 1)) * ancho * 0.75; z = 10.4; cambio.rap = 0.8; cambio.ef = 60; cambio.mar = 1.1; }
      else if (id === 'contrapie') x = clamp(riv.x - Math.sign(riv.vx) * 2.2, -ancho, ancho);
      else if (id === 'pies') { x = clamp(riv.x + (this.azar() - 0.5) * 1.5, -ancho, ancho); z = 5.4; cambio.rap = 0.82; cambio.ef = 70; }
      else if (id === 'dejada' || id === 'globo') modo = id;
      if (va && (id === 'cruzado' || id === 'paralelo')) { x = Math.sign(x) * ancho * (0.72 + 0.28 * this.azar()); z = LARGO_MEDIO - 0.8 - n.margen * 0.6 - this.azar() * 1.2; const lejos = suave(9, 11.5, Math.abs(j.z)); cambio.rap = 1 - 0.14 * lejos; cambio.mar = 0.5 * lejos; }
      if (pasa && (id === 'cruzado' || id === 'paralelo')) { x = Math.sign(x) * (ANCHO_SINGLES - 0.4 - 0.25 * n.margen - 0.5 * (1 - paz)); z = 8.6; empuje *= 0.78 + 0.32 * paz; }
      else if (pasa && id === 'centro') { x = clamp(riv.x * 0.5, -1.5, 1.5); z = 8.5; empuje *= 0.85; cambio.mar = 0.5; }
      if (modo === 'dejada') x = (this.azar() < 0.6 ? abierto || -L : L) * ancho * 0.75;
    } else {
      const dur = (j.tSuelta > 0 ? j.tSuelta : this.t) - j.tPress, toque = corto;
      fuerza = toque ? 0.3 : clamp(0.42 + dur * 0.85, 0.42, 1);
      const m = this.mando, ap = { alta: 3.45, media: 3.75, baja: 4 }[this.aj.ayuda];
      x = Math.abs(m.x) < 0.18 ? -Math.sign(p.p.x) * Math.min(1.2, Math.abs(p.p.x) * 0.3) : clamp(m.x, -1, 1) * c * ap;
      z = 9.4 + (m.y > 0 ? m.y * 1.1 : m.y * 2.9);
      if (g !== 'smash' && (j.gesto === 'dejada' || j.gesto === 'globo')) modo = j.gesto;
      if (modo === 'dejada') { zDej = TOCA.corto + (m.y > 0 ? m.y * 3.7 : m.y * 0.6) + Math.max(0, tpo.alto) * 1.3; mDej = Math.min(0, tpo.alto) * 0.25; }
    }
    const dej = modo === 'dejada', fi = fina(apuro, rap, llega, Math.abs(j.z), p.p.y, clamp(this.hoy(j, 'toque'), -1, 1.5), p.volea);
    const tras = p.volea ? 0 : suave(13.3, 16.6, Math.abs(j.z)); if (modo === 'normal') x *= 1 - ATRAS.angulo * tras;
    const pot = (0.72 + 0.28 * e.potencia) * (modo === 'normal' ? 1 - ATRAS.rapidez * tras : 1), ritmo = (j.auto ? n.ritmo : 1) * this.aj.rapidez;
    const calidad = clamp((1 - 0.65 * apuro) * (0.45 + 0.55 * prep) * (1 - 0.12 * suave(3.5, 6.5, rap) * mejora(j.f.id, 'corriendo')) * tpo.vel, 0, 1);
    const rem = modo === 'normal' && !p.volea && g !== 'smash' && !cort && this.golpes > 1 ? suave(REMATA.desde, REMATA.hasta, Math.abs(p.p.z)) * suave(0.4, 0.75, p.p.y) * (1 - apuro) * suave(0.55, 0.95, fuerza) * suave(0.6, 0.9, calidad) : 0;
    if (modo === 'normal' && !p.volea && g !== 'smash') z -= LINEA.cede * suave(0.3, 0.9, apuro);
    if (g === 'smash') { rapidez = (30 + 12 * fuerza) * pot * (1 - 0.2 * volvio); efecto = 40; x *= 1 - 0.4 * volvio; z = Math.min(z, 9.6); margen = 0.12; }
    else if (p.volea) { rapidez = (15 + 9 * fuerza) * pot * (1 - 0.36 * inc); efecto = -70; margen = 0.2 + 0.45 * inc; x *= 1 - 0.5 * inc; z = Math.min(z, 9.6) - 2.6 * inc; }
    else if (cort) { rapidez = (17 + 7 * fuerza) * pot; efecto = -190 * (1 + 0.25 * nivelDe(j.f.id, 'slice')); margen = 0.22; }
    else { rapidez = (22 + 15 * fuerza) * pot; efecto = 150 + 190 * e.efecto; margen = 0.16 + 0.24 * e.efecto; }
    rapidez *= (1 - 0.32 * apuro) * (0.8 + 0.2 * prep) * ritmo * (p.p.y < 0.5 ? 0.9 : 1);
    if (resb) { rapidez = Math.max(Math.min(rapidez, 22), rapidez * RESBALA.fuerza); efecto *= 0.6; margen += 0.4; } if (p.apretado) rapidez *= 1 - 0.14 * p.apretado;
    if (!j.auto && !cort && !p.volea && g !== 'smash') { if (j.gesto === 'topspin') { rapidez *= HUMANO.top.rap; efecto = HUMANO.top.ef + HUMANO.top.estilo * e.efecto; margen += HUMANO.top.mar; } else { rapidez *= HUMANO.plano.rap * (1 - BAJA.rapidez * baja); efecto = HUMANO.plano.ef + HUMANO.plano.estilo * e.efecto; margen += HUMANO.plano.mar; } }
    if (!cort && !p.volea && g !== 'smash') { rapidez *= cambio.rap * empuje * (1 + REMATA.rapidez * rem); efecto += cambio.ef + REMATA.efecto * rem; margen = Math.max(0.12, margen + cambio.mar - REMATA.margen * rem); }
    if (dej) { rapidez = 12; efecto = -(TOCA.efecto + TOCA.corta * fi.v); z = zDej + TOCA.largo * (1 - fi.v); margen = TOCA.margen + TOCA.flota * (1 - fi.v) + mDej; }
    if (modo === 'globo') {
      const alto = j.auto ? 0.25 + 0.6 * apuro : clamp(0.3 - 0.45 * this.mando.y + 0.5 * apuro, 0, 1); elev = GLOBO.bajo + (GLOBO.alto - GLOBO.bajo) * alto;
      efecto = p.volea ? 0 : 60; z = GLOBO.fondo + tpo.alto * GLOBO.tiempo + this.gauss() * (0.4 + 0.9 * apuro) * (1 - 0.3 * this.hoy(j, 'toque')) * mejora(j.f.id, 'globo') * (j.auto ? n.error + 0.4 : 1); }
    const arma = calidad > 0.8 && apuro <= 0.45 ? armaDe(j.f, g, modo, c, j.z, p.p.x, x) : undefined, v = arma && VENTAJA[arma];
    if (!j.auto) this.sucesos.push({ tipo: 'tiempo', nota: azul ? 'perfecto' : tpo.nota, lejos: apuro > 0.45, arma, pista: dej ? fi.pista : undefined });
    if (modo === 'normal' && g !== 'smash') rapidez += prestada(llega, suave(0.7, 1, calidad), fuerza, p.volea);
    const bloquea = this.golpes === 1 && !j.auto ? this.pesa * (azul ? 0.5 : 1) : 0, define = this.golpes === 2 && j.auto ? this.pesa : 0; rapidez *= 1 - CANON.bloqueo * bloquea;
    if (azul) rapidez *= AZUL.rapidez; rapidez *= 1 + NUEVAS.rapidez * this.nueva;
    this.gastar(j, fuerza * (g === 'smash' ? 1.15 : cort || modo !== 'normal' ? 0.6 : 1), 0.034);
    if (v) rapidez *= v.rapidez; if (modo === 'normal') rapidez *= 1 + TACTO.rapidez * this.tacto(j, this.cual(g)); if (!cort && !p.volea && modo === 'normal') rapidez *= (1 + 0.04 * this.mano(j, g)) * mejora(j.f.id, 'fuerza');
    const mc = j.f.marco; if (mc) { if (modo === 'normal' && !p.volea) rapidez *= mc.fuerza; if (efecto > 0 && !p.volea) efecto *= mc.efecto; }
    const r = dej ? resolverDejada(p.p, { x, z: -c * z, rapidez, efecto, margen }) : resolver(p.p, { x, z: -c * z, rapidez: rapidez * Math.sqrt(tpo.vel), efecto, margen, elev });
    if (!dej) r.rapidez *= Math.sqrt(tpo.vel);
    const contacto = Math.sign(p.p.x - j.x) || 1, RAD = Math.PI / 180;
    const solos = this.j[0].auto, base = j.auto ? (solos ? 2.75 - 1.35 * e.seguridad : (RAPIDO.errores[0] - RAPIDO.errores[1] * e.seguridad) * n.firme) * n.error * PELOTEO.error * (1 + PELOTEO.piso * PISO[this.sup]) : 1.08 * this.duelo.error * this.factorAyuda();
    const viene = 1 + ((1 + PELOTEO.rapida * suave(10, 24, llega)) * (1 + PELOTEO.alta * suave(1.35, 1.75, p.p.y) * (g === 'smash' || p.volea ? 0 : 1)) * (1 + PELOTEO.baja * suave(0.65, 0.3, p.p.y)) - 1) * (j.auto ? 1 : this.duelo.viene);
    const mal = base * viene * this.nervio(j) * (1 + 0.14 * this.abajo(l) * (0.6 - 0.5 * nivelDe(j.f.id, 'mente'))) * tpo.error * (1.3 - 0.3 * j.aliento) * (1 + 2.4 * (1 - calidad / tpo.vel)) * (0.7 + 0.55 * fuerza) * (modo === 'normal' ? 1 : 1.2) * (this.golpes === 2 && j.auto ? 1 + TACTO.devuelve * this.tacto(riv, 'resto') : 1) * (this.golpes === 1 ? (j.auto ? (solos ? PELOTEO.resto : RAPIDO.resto) * (1 + TACTO.devuelve * this.tacto(riv, 'saque')) : 1.15 + CANON.error * bloquea) : 1 - CANON.define * define) * (v?.error ?? 1) * (azul ? AZUL.error : 1) * (dej ? 1.25 - 0.6 * fi.v : 1 - REMATA.error * rem) * this.oficio(j, g, modo, pasa) * (mc ? mc.error * (p.volea ? mc.volea : 1) : 1) * (1 + 1.5 * inc) * (1 + BAJA.error * baja) * (pasa ? 2 - 1.3 * paz : 1) * (j.auto ? 1 : riesgo(x)) * (Math.PI / 180);
    const fino = dej ? fi.v * (p.volea ? TOCA.volea : 1) : 0; this.muere = TOCA.muere * fino; this.engano = dej ? TOCA.engano * fino * (1 - this.huele[l]) : p.volea ? REMATA.volea : rem * Math.max(REMATA.engano, REMATA.espera - (riv.auto ? this.niv(riv).reaccion : 0.3)); this.huele[l] = dej ? Math.min(1, this.huele[l] * TOCA.olvida + TOCA.huele) : this.huele[l] * TOCA.olvida;
    const der = g === 'drive' || g === 'cortadoDrive';
    j.punto = p.p; j.tImp = this.t; j.golpe = modo === 'normal' || p.volea || g === 'smash' ? g : modo === 'dejada' ? (der ? 'dejadaD' : 'dejadaR') : der ? 'globoD' : 'globoR';
    if (!j.auto && !p.volea && g !== 'smash') this.lectura.pego((this.conQue = g === 'drive' || g === 'cortadoDrive' ? 'derecha' : 'reves')); else if (!j.auto) this.conQue = undefined;
    if (!j.auto) { const k = p.p.x * c > 0 ? 1 : 0, va = Math.abs(x) < 0.9 ? 0 : Math.sign(x) * c, h = this.habito[k]; this.lee = n.aprende * h * va * HABITO.lee; this.habito[k] += (va - h) * HABITO.olvida; } else this.lee = 0;
    this.pegar(l, p.p, r, efecto, ((dej || modo === 'globo' ? 0 : tpo.alto) - BAJA.red * baja) * RAD + this.gauss() * mal, tpo.lado * RAD * contacto * c + this.gauss() * mal * 1.6, fuerza, calidad, false);
    const J2 = j.auto ? JUEGO[j.f.id] ?? {} : {}, ap = j.auto ? this.apreto(l) : undefined, sube = Math.abs(j.z) < 7.2 || (!!ap && this.sigue(j, ap, apuro, modo, va)); j.sube = sube; const b1 = j.auto && sube ? this.bote1 : undefined;
    j.lazo = g === 'drive' && modo === 'normal' && p.p.y > 0.45 && (j.auto || j.gesto === 'topspin') && (j.auto ? this.azar() : 0.5) < (JUEGO[j.f.id]?.lazo ?? 0) + 0.25 * suave(0.5, 0.8, apuro);
    const uno = l === 1 && !this.j[0].auto ? this.habito[x * this.campo(0) > 0 ? 1 : 0] * this.campo(0) * HABITO.corre * n.aprende : 0;
    j.irA = b1 ? { x: clamp(b1.x * RED.sombra, -1.2, 1.2), z: c * (modo === 'dejada' ? 4.6 : p.volea && inc < 0.4 ? RED.cierra : RED.llega) } : { x: clamp(-x * 0.16, -0.9, 0.9) + uno - (sube ? 0 : this.ladoDrive(l) * 0.7 * (J2.invierte ?? 0)), z: c * (sube ? 3.6 : this.fondo(j) - LINEA.adelanta * this.huele[A.otro(l)] - (ap ? RED.adelanta * ap.honda * suave(0.35, 0.9, ap.prisa) : 0)) };
  }
  private ganas(j: Jugador) { return clamp(j.f.estilo.red + (JUEGO[j.f.id]?.sube ?? 0), 0.05, 1.4) ** 1.5 * RED.piso[this.sup]; }
  private apreto(l: Lado) {
    const c = this.campo(l), riv = this.j[A.otro(l)], b = this.bote1; if (!b || b.z * c > 0) return { t: 0, honda: 0, prisa: 0 };
    const zr = Math.abs(riv.z), q = this.tray.find((m) => -m.z * c > zr - 0.6) ?? this.tray[this.tray.length - 1], t = q.t - this.t;
    return { t, honda: suave(7, 10, Math.abs(b.z)), prisa: Math.max(0, Math.abs(q.x - riv.x - riv.vx * 0.15) - 0.6) / Math.max(0.2, t - 0.25) / this.vmax(riv) };
  }
  private sigue(j: Jugador, { t, honda, prisa }: { t: number; honda: number; prisa: number }, apuro: number, modo: 'normal' | 'dejada' | 'globo', va: boolean) {
    const z = Math.abs(j.z), ganas = this.ganas(j); if (!t || modo === 'globo') return false;
    const adentro = suave(RED.adentro[0], RED.adentro[1], z) * Math.min(1, 0.7 + ganas), bien = suave(RED.prisa[0], RED.prisa[1], prisa);
    const alcanza = Math.max(suave(RED.queda[0], RED.queda[1], z - this.vmax(j) * 0.85 * Math.max(0, t - 0.35)), 0.8 * suave(0.9, 1.3, prisa) * suave(13.4, 11.4, z));
    const buena = modo === 'dejada' ? 0.6 : bien + (1 - bien) * RED.floja * honda * (1 - 0.8 * suave(9.5, 12, z));
    return this.azar() < (adentro + (1 - adentro) * Math.min(1, RED.ganas * (va ? 2 : 1) * ganas * buena) * alcanza) * suave(0.6, 0.25, apuro);
  }

  protected mover(l: Lado, dt: number) {
    const j = this.j[l], c = this.campo(l), t = this.t, vm = this.vmax(j);
    let dx = 0, dz = 0;
    const ir = (x: number, z: number, v: number, T = 0) => {
      const ex = x - j.x, ez = z - j.z, d = Math.hypot(ex, ez); if (d < 0.03) return;
      const q = Math.min(v, T > 0 ? Math.max(d / Math.max(T - 0.1, 0.05), Math.min(d * 3.2, v)) : d * 3.4); dx = (ex / d) * q; dz = (ez / d) * q;
    };
    const m = this.mando, mag = Math.min(1, Math.hypot(m.x, m.y)), pal = !j.auto && mag > 0.14;
    const sacando = this.fase === 'saque' && l === this.sacador;
    const siguiendo = j.golpe && t > j.tImp && t < j.tImp + 0.28;
    if (sacando) { dx = dz = 0; }
    else if (this.fase === 'previo') {
      if (pal && l === this.sacador && Math.hypot(j.x - j.irA!.x, j.z - j.irA!.z) < 1.2) {
        const lado = Math.sign(this.lugares()[l].x); j.irA!.x = clamp((j.irA!.x + m.x * c * dt * 2.2) * lado, 0.2, 3.7) * lado;
      }
      if (pal && l !== this.sacador) { dx = m.x * c * 3.4; dz = -m.y * c * 3.4; j.irA = { x: j.x, z: j.z }; }
      else if (j.irA) ir(j.irA.x, j.irA.z, 3.6);
    } else if (this.fase === 'juego' || this.fase === 'saque') {
      const guia = j.plan && !j.dejar && (j.plan.volea && !j.auto && this.aj.ayuda !== 'baja' || (j.auto || j.armado ? this.aj.ayuda !== 'baja' || j.auto : this.aj.ayuda === 'alta' && !pal));
      if (!j.auto && this.ultimo === l && this.golpes && t - j.tImp > 0.35 && m.y > 0.6 && (this.golpes === 1 || Math.abs(j.z) < 10.5)) j.sube = true;
      if (!j.auto && pal && m.y < -0.3) j.sube = false;
      if (guia) { const p = j.plan!; ir(p.x, p.z, vm * (j.auto && p.golpe === 'smash' && (p.z - j.z) * c > 0.5 ? RED.atras : 1), p.t - t); }
      else if (!j.auto && j.sube && j.z * c > 3.6) { ir(j.x, c * 3.4, vm * 0.95); dx = m.x * c * 3.2; }
      else if (pal) { const v = m.correr ? vm : Math.min(vm, 4.7 * this.aj.carrera); dx = m.x * c * v; dz = -m.y * c * v; j.irA = undefined; }
      else if (j.irA && (j.auto || this.aj.ayuda === 'alta') && !siguiendo) ir(j.irA.x, j.irA.z, vm * (j.sube ? 0.95 : 0.72));
      else if (j.irA && this.aj.ayuda === 'media' && this.ultimo === l && !siguiendo) ir(j.x, j.irA.z, vm * LINEA.vuelve);
    } else if (this.fase === 'pausa') { if (!this.punteado && j.golpe === undefined && t - this.tFase > 0.7) { const q = this.t - this.tFase; if (!this.cambiar) { const w = this.lugares()[l]; ir(w.x, w.z, 1.5 * Math.min(1, q)); } } }
    const pl = j.plan, T = pl ? pl.t - t : 9, rj = Math.hypot(j.vx, j.vz), res = this.resbalon(j);
    if (pl && !pl.volea && pl.golpe !== 'smash' && !j.dejar && (j.auto || j.armado) && t > j.desliza && T < RESBALA.desde && T > 0.06 && res > 0.3 && rj > 3.8 && Math.hypot(pl.x - j.x, pl.z - j.z) > rj * T + RESBALA.falta * 0.5 && this.golpes > 1 && Math.abs(j.vx) > 0.8 * rj) { j.desliza = pl.t + 0.02; j.haciaD = Math.sign(j.vx); }
    const resbala = t < j.desliza || (j.desl > 0.05 && siguiendo && rj > 0.9 && j.vx * (j.haciaD ?? 0) > 0);
    j.desl += ((resbala ? 1 : 0) - j.desl) * (1 - Math.exp(-(resbala ? 18 : 7) * dt));
    if (t < j.desliza && pl) { const ex = pl.x - j.x, ez = pl.z - j.z, d = Math.hypot(ex, ez) || 1, q = Math.min(vm * (1 + RESBALA.rapidez * res), d / Math.max(T, 0.03)); dx = (ex / d) * q; dz = (ez / d) * q; }
    if (siguiendo) { dx *= 0.35; dz *= 0.35; }
    const vuela = j.golpe === 'saque' && this.golpes === 1 && this.ultimo === l && t - j.tImp < SALTO.dura; if (vuela) { dx = 0; dz = -c * SALTO.avanza; }
    const rv = Math.hypot(j.vx, j.vz);
    j.aliento = clamp(j.aliento + dt * (this.fase === 'juego' ? -(j.auto ? 0.05 * suave(1.5, 5, rv) : 0.045 * suave(2.5, 6, rv)) * this.cansa(j) : 0.014), 0, 1);
    const riv = this.j[A.otro(l)], faltaRiv = riv.golpe && t < riv.tImp ? riv.tImp - t : 9;
    if (this.ultimo === l && faltaRiv < 0.16 && t - j.salto > 0.7 && this.fase === 'juego' || (this.fase === 'saque' && l !== this.sacador && this.saque.imp - t < 0.16 && t - j.salto > 0.7)) { j.salto = t; j.listo = Math.hypot(j.vx, j.vz) < 1.8; }
    const enSalto = t - j.salto < 0.42;
    if (enSalto && !(j.plan && j.plan.t - t < 0.5)) { dx *= 0.3; dz *= 0.3; }
    const ax = dx - j.vx, az = dz - j.vz, a = Math.hypot(ax, az), frena = dx * j.vx + dz * j.vz < 0 || Math.hypot(dx, dz) < Math.hypot(j.vx, j.vz);
    const lim = vuela ? 15 * dt : resbala ? (t < j.desliza ? 15 : RESBALA.frena[this.sup]) * dt : (frena ? 13 : 9.5 * (1 + TACTO.arranca * this.tacto(j, 'piernas')) * (t - j.salto < 0.75 ? (j.listo ? 1.16 : 0.88) : 1)) * (this.sup === 'arcilla' && frena ? 0.82 : 1) * dt, k = a > lim ? lim / a : 1;
    j.vx += ax * k; j.vz += az * k;
    j.x = clamp(j.x + j.vx * dt, -9.7, 9.7); j.z += j.vz * dt;
    const zc = j.z * c, zMin = this.fase === 'juego' || this.fase === 'saque' ? 0.9 : 0.9;
    if (zc < zMin) { j.z = zMin * c; j.vz = 0; } else if (zc > 17.7) { j.z = 17.7 * c; j.vz = 0; }
    if (j.golpe && t > j.tImp) { j.clip = t - j.tImp; if (j.clip > FIN[j.golpe] || (j.plan && j.plan.t - t < 0.8 && j.clip > 0.3)) j.golpe = undefined; }
    if (j.golpe === 'saque' && t < j.tImp) j.clip = Math.min(t - j.tImp, 0);
  }
}
void RADIO_PELOTA;
