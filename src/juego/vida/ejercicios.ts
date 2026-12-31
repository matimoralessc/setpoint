import * as A from '../../sim/arbitro';
import type { Lado } from '../../sim/arbitro';
import { ANCHO_SINGLES, LARGO_MEDIO, RADIO_PELOTA } from '../../sim/medidas';
import { PASO, type Superficie, type Vec } from '../../sim/pelota';
import { contactoMundo, type NombreGolpe } from '../../figura/golpes';
import { NOMBRE_ATR, type Atributos } from '../atributos';
import { entrenar, type Carrera } from '../carrera';
import { ficha, INVENTADOS, partir, type Ficha } from '../jugadores';
import { suerteDe } from '../nivel';
import { Partido, type Ajustes, type Jugador } from '../partido';
import { ROL } from '../personal';
import { Practica, type Ejercicio } from '../practica';
import type { Pedido } from '../tiro';
import { semanasDe, type Temporada } from '../tour';
import { ESTADOS } from './estados';
import { aplicar, contar, type Cambio, type Vida } from './vida';

export type IdEjercicio = 'conos' | 'carro' | 'bolos' | 'resto' | 'luces' | 'cuerda' | 'aros' | 'junta' | 'aguante' | 'pozo';
export type Cosa = 'cono' | 'aro' | 'balde' | 'canasto' | 'tarro' | 'zona' | 'cuerda' | 'numero';
/** Lo que se dibuja en la cancha, en metros. r es el radio, o la mitad del ancho si es zona o canasto. largo es la mitad del fondo de una zona. y es la altura del suelo a la base. */
export interface Blanco {
  cosa: Cosa; x: number; y: number; z: number; r: number; alto: number; largo: number; vale: number;
  /** apagado se dibuja pero no cuenta. caido ya no esta en juego. lleva va en la mano del jugador. */
  estado: 'listo' | 'apagado' | 'caido' | 'lleva';
  /** Momento del ultimo cambio de estado y hacia donde cae. */
  t: number; dx: number; dz: number;
  /** Lo que va pintado en el suelo. Si no viene, es lo que vale. */ dice?: string;
}
const blanco = (cosa: Cosa, x: number, z: number, vale: number, mas: Partial<Blanco> = {}): Blanco => ({ cosa, x, y: 0, z, r: 0.17, alto: 0, largo: 0, vale, estado: 'listo', t: -9, dx: 0, dz: -1, ...mas });
const cono = (x: number, z: number, vale: number, mas: Partial<Blanco> = {}) => blanco('cono', x, z, vale, { r: 0.22, alto: 0.95, ...mas });
const zona = (x: number, z: number, r: number, largo: number, vale: number) => blanco('zona', x, z, vale, { r, largo });
/** Un numero pintado en el suelo, para saber cuanto vale lo que esta detras. */
const numero = (x: number, z: number, vale: number) => blanco('numero', x, z, vale, { r: 0.8, largo: 1.2 });
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export const NIVELES = 5;
/** Rapidez de la maquina en metros por segundo segun el nivel del ejercicio. Bajo 17 la pelota no pasa la red desde el fondo. */
const MAQ = [19.5, 20.5, 21.5, 22.5, 24], MINIMA = 17.5;
const AJUSTE = { facil: -1, medio: 0, dificil: 1 };
/** Altura de la cuerda por nivel. En arcilla la pelota bota mas alta y le pegas de mas atras, asi que sube; en pasto, al reves. Con la pelota rapida el slice pasa mas bajo y con la lenta mas alto: LENTA es cuanto sube en cada nivel. */
const CUERDA = [2.3, 2.2, 2.12, 2.05, 1.98], BOTE: Record<Superficie, number> = { arcilla: 0.24, dura: 0, pasto: -0.1 }, LENTA: Record<Superficie, number[]> = { arcilla: [0, 0, 0.05, 0.15, 0.35], dura: [0, 0.1, 0.2, 0.35, 0.6], pasto: [0.25, 0.5, 0.6, 0.65, 0.65] };
const cuerda = (e: Entreno) => { const r = e.aj.rapidez; return CUERDA[e.nivel] + BOTE[e.sup] + (r > 1 ? -3.5 * (r - 1) : LENTA[e.sup][e.nivel] * ((1 - r) / 0.12)); };
/** Los blancos se achican con el nivel. */
const ANCHO = [1.18, 1.08, 1, 0.92, 0.84];
/** Pelota honda para pegar de fondo y pelota corta para dejadas. */
const honda = (e: Entreno, x: number): Pedido => ({ x, z: 7.8 + e.dado() * 1.4, rapidez: e.v, efecto: 120, margen: 0.5 });
const corta = (e: Entreno, x: number): Pedido => ({ x, z: 5.8 + e.dado() * 0.9, rapidez: 17 + e.nivel * 0.4, efecto: 0, margen: 0.4 });
const lados = (e: Entreno, a: number, b: number) => (e.dado() < 0.5 ? -1 : 1) * (a + e.dado() * (b - a));

export interface Datos {
  id: IdEjercicio; nombre: string; /** Una frase, para la pantalla y la tarjeta. */ como: string; /** Lo que tienta a arriesgar, para la tarjeta. */ premio: string;
  atr: keyof Atributos; base: Ejercicio; /** Pelotas del ejercicio, o 0 si va por reloj. */ tiros: number; /** Segundos de reloj. */ seg?: number;
  /** Puntos para una, dos y tres estrellas en cada nivel. */ metas: [number, number, number][]; /** Por cuanto se multiplican esos puntos con ayuda baja y con alta, para que las estrellas cuesten parecido. baja3 es para la tercera estrella, si no es igual que la primera. */ ayuda: [baja: number, alta: number, baja3?: number]; /** Segundos que toma, medidos. */ dura: number; /** Los blancos en la canchita de la tarjeta: x, z y radio. */ dibujo: [number, number, number][];
  /** Segundos entre una pelota y la siguiente. */ pausa: number; espera: number;
  pone(e: Entreno): Blanco[]; tira?(e: Entreno): Pedido;
  /** Primer bote bueno de tu pelota. Devuelve los puntos o undefined si hay que esperar a que siga. */ bota?(e: Entreno, x: number, z: number): [number, string] | undefined;
  /** Se cerro la pelota sin puntos de suelo: cuenta lo que boto. */ junta?(e: Entreno): [number, string];
  falla?(e: Entreno): void; cada?(e: Entreno): void; mueve?(e: Entreno, dt: number): void;
}

/** Hacia que lado va una pelota para que la pegues con ese golpe. */
const ladoDe = (e: Entreno, g: 'drive' | 'reves') => { const f = e.j[0].f, k: NombreGolpe = g === 'drive' ? 'drive' : f.reves === 1 ? 'reves1' : 'reves2'; return Math.sign(contactoMundo(f, k, -1).x) || 1; };
const dentro = (b: Blanco, x: number, z: number) => (b.cosa === 'aro' ? Math.hypot(x - b.x, z - b.z) < b.r + 0.06 : Math.abs(x - b.x) < b.r + 0.04 && Math.abs(z - b.z) < b.largo + 0.04);
const cae = (e: Entreno, x: number, z: number) => e.blancos.find((b) => (b.cosa === 'zona' || b.cosa === 'aro') && dentro(b, x, z));
const suma = (n: number) => `+${n}`;

export const EJERCICIO: Record<IdEjercicio, Datos> = {
  conos: {
    id: 'conos', nombre: 'Conos al fondo', como: 'Bota los conos con tu derecha', premio: 'Los de la esquina valen 4', atr: 'derecha', base: 'drive', tiros: 12, pausa: 0.35, espera: 0.4,
    metas: [[6, 12, 16], [6, 12, 16], [6, 12, 16], [5, 10, 15], [4, 8, 14]], ayuda: [0.4, 1.15], dura: 40, dibujo: [-3.5, -2.45, -1.8, 0, 1.8, 2.45, 3.5].map((x) => [x, -10.9, 0.3]),
    pone: (e) => [...[-3.5, -2.45, -1.8, -0.65, 0, 0.65, 1.8, 2.45, 3.5].filter((x) => Math.abs(x) >= [0, 0, 0.1, 1, 1][e.nivel]).map((x) => cono(x, -10.9, Math.abs(x) > 3 ? 4 : Math.abs(x) > 1 ? 2 : 1, e.nivel > 3 ? { r: 0.18 } : {})), ...[-3.5, 3.5].map((x) => numero(x, -9.2, 4)), ...[-2.1, 2.1].map((x) => numero(x, -9.2, 2)), ...(e.nivel < 3 ? [numero(0, -9.2, 1)] : [])],
    tira: (e) => honda(e, ladoDe(e, 'drive') * (0.7 + e.dado() * 1.1)),
    junta(e) {
      if (!e.van) return [0, 'Adentro, sin conos']; if (!e.blancos.some((b) => b.cosa === 'cono' && b.estado === 'listo')) { e.repone = true; return [e.van + 5, `Todos abajo, ${suma(e.van + 5)}`]; }
      return [e.van, e.van > 3 ? `Esquina, ${suma(e.van)}` : `Cono abajo, ${suma(e.van)}`];
    },
  },
  carro: {
    id: 'carro', nombre: 'El carro', como: 'Dale al carro con tu revés', premio: 'El balde de la esquina vale 5', atr: 'reves', base: 'reves', tiros: 12, pausa: 0.35, espera: 0.4,
    metas: [[9, 20, 28], [8, 19, 26], [7, 18, 25], [7, 17, 24], [6, 16, 23]], ayuda: [0.45, 1.12], dura: 40, dibujo: [[0, -10.8, 0.9], [-3.45, -10.8, 0.4], [3.45, -10.8, 0.4]],
    pone: (e) => { const l = ladoDe(e, 'reves'); return [blanco('canasto', 0, -10.45, 2, { r: 0.62 * ANCHO[e.nivel], alto: 1.0, largo: 0.35 }), blanco('balde', l * 3.45, -10.6, 5, { r: 0.32, alto: 0.85 }), blanco('balde', -l * 3.45, -10.6, 5, { r: 0.32, alto: 0.85 }), numero(-3.45, -8.9, 5), numero(3.45, -8.9, 5)]; },
    tira: (e) => honda(e, ladoDe(e, 'reves') * (0.7 + e.dado() * 1.1)),
    mueve(e) { const b = e.blancos[0], w = [0.55, 0.7, 0.85, 1, 1.15][e.nivel], a = e.corrido * w; b.x = 2.3 * Math.sin(a); b.dx = 2.3 * w * Math.cos(a); },
    junta: (e) => (e.van ? [e.van + (e.seguidas > 0 ? 1 : 0), e.van > 4 ? `Al balde, ${suma(e.van)}` : `Al carro, ${suma(e.van + (e.seguidas > 0 ? 1 : 0))}`] : [0, 'Adentro, sin darle']),
  },
  bolos: {
    id: 'bolos', nombre: 'Bolos de saque', como: 'Bota los conos con tu saque', premio: 'Los de la orilla valen el doble', atr: 'saque', base: 'saque', tiros: 10, pausa: 1, espera: 0.3,
    metas: [[34, 55, 65], [33, 55, 65], [32, 54, 65], [16, 41, 50], [15, 39, 50]], ayuda: [0.8, 1.08], dura: 40, dibujo: [[0.5, -5.5, 0.4], [2, -5.5, 0.7], [3.5, -5.5, 0.4]],
    pone(e) {
      const s = e.punto.signoX, o: Blanco[] = [], pon = (x: number, z: number, vale: number) => o.push(cono(s * x, z, vale, { r: 0.18, alto: 0.8 })), k = 0.46;
      pon(2, -5.1, 1); pon(2 - k / 2, -5.45, 1); pon(2 + k / 2, -5.45, 1); if (e.nivel < 3) { pon(2 - k, -5.8, 1); pon(2, -5.8, 1); pon(2 + k, -5.8, 1); }
      const u = [0.6, 0.52, 0.46, 0.4, 0.34][e.nivel]; for (const x of [u, 4 - u]) { pon(x, -5.3, 2); pon(x - k / 2, -5.65, 2); pon(x + k / 2, -5.65, 2); o.push(numero(s * x, -3.9, 2)); } o.push(numero(s * 2, -3.9, 1)); return o;
    },
    junta(e) { const n = e.caen, pleno = n > 5 && (e.d.tiros - e.restan) % 2 === 0, k = e.van + (pleno ? 3 : 0); return n ? [k, pleno ? `Pleno, ${suma(k)}` : n === 1 ? `Un cono, ${suma(k)}` : `${n} conos, ${suma(k)}`] : [0, 'Adentro, sin conos']; },
    cada(e) { if ((e.d.tiros - e.restan) % 2 === 0) e.repone = true; },
  },
  resto: {
    id: 'resto', nombre: 'Resto a la esquina', como: 'Devuelve el saque bien hondo', premio: 'Las esquinas valen 3', atr: 'resto', base: 'saque', tiros: 10, pausa: 0.4, espera: 0.1,
    metas: [[7, 13, 19], [7, 12, 18], [6, 11, 16], [5, 9, 14], [4, 8, 13]], ayuda: [0.42, 1.5, 0.65], dura: 45, dibujo: [[-3.1, -10.1, 1], [3.1, -10.1, 1]],
    pone: (e) => { const k = ANCHO[e.nivel], r = 0.95 * k, h = 1.75 * k; return [zona(-ANCHO_SINGLES + r, -LARGO_MEDIO + h, r, h, 3), zona(ANCHO_SINGLES - r, -LARGO_MEDIO + h, r, h, 3), zona(0, -LARGO_MEDIO + h, ANCHO_SINGLES - 2 * r - 0.08, h, 2)]; },
    bota(e, x, z) { const b = cae(e, x, z); return b ? [b.vale, b.vale > 2 ? 'Esquina, +3' : 'Hondo, +2'] : [1, 'Adentro, +1']; },
  },
  luces: {
    id: 'luces', nombre: 'La que se enciende', como: 'Volea a la zona encendida', premio: 'Encendida vale 3, las otras 1', atr: 'volea', base: 'volea', tiros: 17, pausa: 0.3, espera: 0.35,
    metas: [[22, 38, 45], [22, 37, 44], [22, 36, 43], [20, 36, 43], [20, 35, 42]], ayuda: [0.5, 1.07, 0.75], dura: 40, dibujo: [[-2.85, -9.1, 0.8], [0, -9.1, 1.3], [2.85, -9.1, 0.8]],
    pone: (e) => [-1, 0, 1].map((i) => zona(i * 2.85, -9.1, 1.06 * ANCHO[e.nivel], 2.4, 1)),
    tira: (e) => ({ x: lados(e, 0.4, 1.7), z: 8.2, rapidez: e.v + 2, efecto: 40, margen: 0.2 }),
    cada(e) { let i = Math.floor(e.dado() * 3); if (e.blancos[i].vale === 3) i = (i + 1) % 3; e.blancos.forEach((b, k) => { b.vale = k === i ? 3 : 1; b.estado = k === i ? 'listo' : 'apagado'; b.t = e.t; }); },
    bota(e, x, z) { const b = cae(e, x, z); return b ? (b.vale > 1 ? [3, 'Encendida, +3'] : [1, 'La otra, +1']) : [0, 'Entre medio']; },
  },
  cuerda: {
    id: 'cuerda', nombre: 'Bajo la cuerda', como: 'Slice por debajo de la cuerda', premio: 'Carga más y pasa rasante', atr: 'slice', base: 'cortado', tiros: 12, pausa: 0.35, espera: 0.4,
    metas: [[10, 23, 30], [8, 18, 26], [6, 14, 21], [5, 13, 20], [4, 12, 19]], ayuda: [0.3, 1.12, 0.5], dura: 45, dibujo: [[-2.2, -10.4, 1], [0, -10.4, 1], [2.2, -10.4, 1]],
    pone: (e) => [blanco('cuerda', 0, 0, 0, { r: 6.2, alto: cuerda(e) }), zona(0, -LARGO_MEDIO + 1.6, ANCHO_SINGLES, 1.6, 3), zona(0, -LARGO_MEDIO + 5.2, ANCHO_SINGLES, 1.9, 1)],
    tira: (e) => honda(e, lados(e, 0.7, 1.8)),
    bota(e, x, z) { const b = cae(e, x, z); return e.cruza > e.blancos[0].alto ? [0, 'Pasó por arriba de la cuerda'] : b?.vale === 3 ? [3, 'Hondo, +3'] : [1, 'Bajo la cuerda, +1']; },
  },
  aros: {
    id: 'aros', nombre: 'Los seis aros', como: 'Deja la pelota dentro de los aros', premio: 'Los pegados a la red valen 3', atr: 'toque', base: 'dejada', tiros: 12, pausa: 0.35, espera: 0.4,
    metas: [[7, 20, 26], [6, 19, 25], [6, 18, 25], [5, 17, 24], [5, 14, 23]], ayuda: [0.38, 1.1], dura: 40, dibujo: [-2.5, 0, 2.5].flatMap((x) => [[x, -2.3, 0.6], [x, -4.2, 0.6]] as [number, number, number][]),
    pone: (e) => [-2.5, 0, 2.5].flatMap((x) => [blanco('aro', x, -2.3, 3, { r: 0.8 * ANCHO[e.nivel] }), blanco('aro', x, -4.2, 1, { r: 0.8 * ANCHO[e.nivel] })]),
    tira: (e) => corta(e, lados(e, 0.6, 1.6)),
    bota(e, x, z) {
      const b = cae(e, x, z); if (!b) return [0, z < -5.2 ? 'Quedó larga' : 'Cerca del aro']; if (b.estado === 'caido') return [1, 'Aro repetido, +1'];
      b.estado = 'caido'; b.t = e.t; if (e.blancos.every((q) => q.estado === 'caido')) { e.repone = true; return [b.vale + 5, `Los seis aros, ${suma(b.vale + 5)}`]; } return [b.vale, `Al aro, ${suma(b.vale)}`];
    },
  },
  junta: {
    id: 'junta', nombre: 'Junta los tarros', como: 'Junta tarros y llévalos al canasto', premio: 'Mientras más llevas juntos, más valen', atr: 'piernas', base: 'drive', tiros: 0, seg: 45, pausa: 0, espera: 1,
    metas: [[22, 40, 58], [25, 43, 61], [25, 43, 61], [25, 43, 61], [25, 43, 61]], ayuda: [1, 1], dura: 45, dibujo: [],
    pone: (e) => [blanco('canasto', 0, 13.4, 0, { r: 0.5, alto: 0.95, largo: 0.35 }), ...Array.from({ length: 6 }, (_, i) => { const t = blanco('tarro', 0, 0, 1, { r: 0.09, alto: 0.32 }); e.riega(t, i); return t; })],
    tira(e) { const j = e.j[0], u = 0.75, x = clamp(j.x + j.vx * u + (e.dado() - 0.5) * 1.2, -4.5, 4.5), z = clamp(j.z + j.vz * u, 4, 13); return { x, z: clamp(z - 3, 6, 9), rapidez: e.v - 1, efecto: 80, margen: 0.4 }; },
  },
  aguante: {
    id: 'aguante', nombre: 'De lado a lado', como: 'Llega a todas y no falles', premio: 'La racha multiplica por 2 y por 3', atr: 'fondo', base: 'topspin', tiros: 16, pausa: 0.2, espera: 0.15,
    metas: [[18, 29, 39], [18, 29, 39], [17, 27, 38], [14, 25, 37], [10, 18, 28]], ayuda: [0.45, 1.3, 0.75], dura: 45, dibujo: [[-3, -10.4, 1], [3, -10.4, 1]],
    pone: () => [zona(0, -LARGO_MEDIO + 1.5, ANCHO_SINGLES, 1.5, 2)].map((b) => ({ ...b, dice: '+1' })),
    tira(e) { const n = e.d.tiros - e.restan, s = n % 2 ? 1 : -1; return { x: s * ([2.4, 2.7, 2.95, 3.15, 3.3][e.nivel] + (e.dado() - 0.5) * 0.7), z: 8 + e.dado() * 1.3, rapidez: e.v, efecto: 130, margen: 0.5 }; },
    bota(e, x, z) { const m = e.seguidas > 7 ? 3 : e.seguidas > 3 ? 2 : 1, b = cae(e, x, z), n = m + (b ? 1 : 0); return [n, m > 1 ? `Racha de ${e.seguidas + 1}, ${suma(n)}` : b ? `Hondo, ${suma(n)}` : `Adentro, ${suma(n)}`]; },
  },
  pozo: {
    id: 'pozo', nombre: 'El pozo', como: 'Llena el pozo en las esquinas, guárdalo al centro', premio: 'Guárdalo a tiempo: si fallas, lo pierdes', atr: 'mente', base: 'topspin', tiros: 12, pausa: 0.35, espera: 0.5,
    metas: [[4, 11, 18], [4, 11, 18], [4, 10, 18], [3, 10, 18], [3, 10, 18]], ayuda: [0.3, 1.15], dura: 40, dibujo: [[-2.9, -8.9, 1.2], [2.9, -8.9, 1.2], [0, -8.9, 0.8]],
    pone: (e) => { const r = 1.25 * ANCHO[e.nivel]; return [zona(-ANCHO_SINGLES + r, -8.9, r, 2.95, 1), zona(ANCHO_SINGLES - r, -8.9, r, 2.95, 1), zona(0, -8.9, 1.05, 2.95, 0)]; },
    tira: (e) => honda(e, lados(e, 0.6, 1.8)),
    cada(e) { e.blancos.forEach((b, i) => { b.dice = i < 2 ? `+${e.pasos + 2}` : String(e.pozo); }); },
    bota(e, x, z) {
      const b = cae(e, x, z); if (!b) return [0, e.pozo ? 'Adentro, el pozo sigue' : 'Adentro']; if (b.vale) { e.pasos++; e.pozo += e.pasos + 1; b.t = e.t; return [0, `El pozo va en ${e.pozo}`]; }
      const n = e.pozo; if (!n) return [1, 'Al centro, +1']; e.pozo = e.pasos = 0; b.t = e.t; return [n, `Guardaste ${n}`];
    },
    falla(e) { if (e.pozo) e.texto = `Se fue el pozo de ${e.pozo}`; e.pozo = e.pasos = 0; },
  },
};
export const LISTA: Datos[] = Object.values(EJERCICIO);
/** Lo que alcanzas a llevar en los brazos. */
export const CARGA = 5;

/** Un ejercicio en la cancha. Para quien dibuja es una Practica: avisa con el suceso practica y termina cuando terminado es true. Con empezar() se repite. */
export class Entreno extends Practica {
  d!: Datos; nivel!: number; meta!: [number, number, number];
  puntos = 0; /** Pelotas o segundos que faltan. */ restan = 0; texto = ''; blancos: Blanco[] = []; seguidas = 0; mejor = 0; /** Tarros en la mano. */ lleva = 0; /** Puntos sin guardar. */ pozo = 0; pasos = 0; terminado = false; /** Lo mejor de todas las vueltas, para cobrar aunque repitas y te vaya peor. */ logrado = { puntos: 0, estrellas: 0 };
  /** Rapidez de la maquina. */ v = 18; /** Segundos de ejercicio. */ corrido = 0; /** Lo que lleva esta pelota. */ van = 0; caen = 0; repone = false; /** Altura con que tu pelota paso la red. */ cruza = 0;
  private pico?: { x: number; z: number; t: number }; private cola: { t: number; b: Blanco; dx: number; dz: number }[] = []; private prox = 0; private golpeada = -9;
  constructor(f: Ficha, sup: Superficie, aj: Ajustes, id: IdEjercicio, nivel = 0, ayudante?: Ficha, azar?: () => number) {
    super(f, sup, aj, EJERCICIO[id].base, azar);
    this.d = EJERCICIO[id]; this.nivel = clamp(Math.round(nivel), 0, NIVELES - 1); const [b1, alta, b3 = b1] = this.d.ayuda, k = (i: number) => (aj.ayuda === 'baja' ? b1 + ((b3 - b1) * i) / 2 : aj.ayuda === 'alta' ? alta : 1); this.meta = this.d.metas[this.nivel].map((m, i) => Math.max(i + 1, Math.round(m * k(i)))) as [number, number, number]; this.v = Math.max(MINIMA, (MAQ[this.nivel] + AJUSTE[aj.nivel]) * aj.rapidez); if (ayudante) this.j[1].f = ayudante;
    this.empezar();
  }
  /** Parte de cero, tambien para repetirlo. */
  empezar() {
    this.puntos = this.seguidas = this.mejor = this.lleva = this.pozo = this.pasos = this.corrido = 0; this.terminado = this.repone = false; this.restan = this.d.seg ?? this.d.tiros; this.texto = this.d.como; this.cola = [];
    this.cuenta = { tiros: 0, adentro: 0, justos: 0, racha: 0 }; this.prepararPunto(true); this.blancos = this.d.pone(this); this.d.cada?.(this); this.repone = false;
  }
  dado() { return this.azar(); }
  get id() { return this.d.id; }
  get estrellas(): number { return this.meta.filter((m) => this.puntos >= m).length; }
  /** Puntos que faltan para la proxima estrella. */
  get proxima() { const m = this.meta.find((x) => this.puntos < x); return m === undefined ? 0 : m - this.puntos; }
  /** La frase de arriba: primero que hay que hacer y despues donde estan los puntos. */
  get ayuda() { if (this.fase === 'pausa' || this.fase === 'fin') return ''; const n = this.d.id === 'junta' ? Math.floor(this.corrido / 5) : this.cuenta.tiros; return n === 0 ? this.d.como : n === 1 ? this.d.premio : ''; }
  /** Para cobrar: estrellas y puntos de tu mejor vuelta, los que faltaron para la estrella siguiente y los puntos de esta vuelta. Va entero a logro(e, id, ...resultado). */
  get resultado(): [estrellas: number, puntos: number, falta: number, ahora: number] { const { estrellas, puntos } = this.logrado; return [estrellas, puntos, estrellas > 2 ? 0 : this.meta[estrellas] - puntos, this.puntos]; }
  /** Lo que pide ponerTanda en hoy.ts. */
  get tanda() {
    const n = Math.max(0, Math.ceil(this.restan)), id = this.d.id, q = id === 'bolos' ? 'saque' : 'pelota', x = this.seguidas > 7 ? 3 : this.seguidas > 3 ? 2 : 1, va = id === 'junta' ? (this.lleva ? `Llevas ${this.lleva}, ` : '') : id === 'pozo' && this.pozo ? `Pozo de ${this.pozo}, ` : id === 'aguante' && x > 1 ? `Racha por ${x}, ` : '';
    const queda = id === 'junta' ? `${n} ${n === 1 ? 'segundo' : 'segundos'}` : n === 0 ? 'Terminaste' : n === 1 ? `${va ? 'último' : 'Último'} ${q}`.replace(/ltimo pelota/, 'ltima pelota') : `${va ? 'quedan' : 'Quedan'} ${n}${va ? '' : ` ${q}s`}`; return { t: this.d.nombre, puntos: this.puntos, cortes: this.meta, queda: va + queda };
  }
  /** El otro jugador se dibuja: saca o empuja el carro. */
  get conAyudante() { return this.d?.id === 'resto' || this.d?.id === 'carro'; }
  override get conMaquina() { return this.ejercicio !== 'saque'; }
  override get sacador(): Lado { return this.d?.id === 'resto' ? 1 : super.sacador; }
  override botePara(l: Lado) { return this.d?.id === 'junta' && this.prox - this.t < 0.2 ? undefined : super.botePara(l); }

  riega(b: Blanco, i = -1) {
    for (let k = 0; k < 12; k++) { b.x = (this.dado() * 2 - 1) * 5; b.z = 2.2 + this.dado() * 9.5; if (this.blancos.every((q) => q === b || q.estado !== 'listo' || Math.hypot(q.x - b.x, q.z - b.z) > 1.6)) break; }
    b.y = 0; b.estado = 'listo'; b.t = i < 0 ? this.t : -9;
  }
  protected override duraPausa() { return !this.d ? super.duraPausa() : this.restan <= 0 ? 1.1 : this.d.pausa; }
  protected override siguiente() {
    if (!this.d) { super.siguiente(); return; } if (this.restan <= 0) { this.acaba(); return; }
    if (this.repone) { this.repone = false; this.prepararPunto(); this.blancos = this.d.pone(this); } else this.prepararPunto(); this.d.cada?.(this);
    if (this.repone) { this.repone = false; this.blancos = this.d.pone(this); }
  }
  protected acaba() { this.fase = 'fin'; this.terminado = true; if (this.puntos >= this.logrado.puntos) this.logrado = { puntos: this.puntos, estrellas: this.estrellas }; this.sucesos.push({ tipo: 'practica', ok: this.estrellas > 0, texto: 'Terminaste' }); }
  protected override lugares() {
    if (!this.d) return super.lugares(); const l = super.lugares(); if (this.d.id === 'junta') l[0] = { x: 0, z: 11.6 }; return l;
  }
  protected override prepararPunto(colocar = false) {
    if (!this.d) { super.prepararPunto(colocar); return; }
    const o = this.j[1], x = o.x, z = o.z; if (this.d.id === 'bolos') this.saques = Math.floor((this.d.tiros - this.restan) / 2);
    super.prepararPunto(colocar); /* la primera espera, para alcanzar a leer que hay que hacer */ this.espera = this.cuenta.tiros || this.corrido ? this.d.espera : 1.5; this.peso = this.d.id === 'pozo' ? Math.min(0.3, 0.05 + this.pozo * 0.02) : 0; this.van = this.caen = this.cruza = 0; this.pico = undefined;
    if (this.d.id === 'resto') { const l = this.lugares()[1]; o.x = colocar ? l.x : x; o.z = colocar ? l.z : z; }
  }
  protected override pasoPrevio(baja: boolean) {
    if (!this.d || !this.conMaquina) { super.pasoPrevio(baja); return; }
    this.enMano(this.j[1]); const e = this.t - this.tFase, y = this.j[0], l = this.lugares()[0];
    if (e < this.espera || (this.d.id !== 'aguante' && e < 1.1 && Math.hypot(y.x - l.x, y.z - l.z) > 1.4)) return; this.tirar();
  }
  protected override tirar() { if (!this.d) { super.tirar(); return; } this.lanzar(this.d.tira!(this)); if (this.d.id === 'junta') this.prox = this.t + [2.4, 2.1, 1.8, 1.6, 1.45][this.nivel]; }
  protected override opciones(j: Jugador, alta: boolean, aire: boolean): NombreGolpe[] { return this.d?.id === 'resto' ? Partido.prototype['opciones'].call(this, j, alta, aire) : super.opciones(j, alta, aire); }
  protected override decidir(l: Lado, baja: boolean, sube: boolean) { if (this.d?.id !== 'junta') super.decidir(l, baja, sube); }
  protected override mover(l: Lado, dt: number) {
    if (l === 1 && this.d) {
      if (this.d.id === 'resto') Partido.prototype['mover'].call(this, l, dt);
      else if (this.d.id === 'carro') { const b = this.blancos[0], o = this.j[1]; if (!b) return; o.vx = b.dx; o.vz = 0; o.x = b.x + (b.dx < 0 ? 1 : -1) * (b.r + 0.35); o.z = b.z - 0.15; }
      return;
    }
    super.mover(l, dt);
  }

  override paso() {
    super.paso(); if (!this.d || this.fase === 'fin') return; const y = this.j[0]; if (this.fase === 'juego' && this.ultimo === 0 && y.sube && this.t > y.tImp) { y.sube = false; y.irA = this.lugares()[0]; }
    if (this.fase !== 'previo' || this.d.id === 'carro') this.corrido += PASO; this.d.mueve?.(this, PASO);
    while (this.cola.length && this.cola[0].t <= this.t) { const q = this.cola.shift()!; if (q.b.estado === 'listo') this.bota(q.b, q.dx, q.dz); }
    if (this.d.id === 'junta') this.corre();
  }
  /** Junta los tarros: el reloj corre, la maquina tira y tu cargas. */
  private corre() {
    if (this.fase !== 'juego') return; const j = this.j[0], c = this.blancos[0]; this.restan = Math.max(0, this.restan - PASO);
    for (const b of this.blancos) {
      if (b.cosa !== 'tarro') continue;
      if (b.estado === 'listo' && this.lleva < CARGA && Math.hypot(b.x - j.x, b.z - j.z) < 0.75) { b.estado = 'lleva'; b.t = this.t; b.vale = this.lleva++; }
      else if (b.estado === 'lleva') { b.x = j.x; b.z = j.z; b.y = 0.95 + 0.09 * b.vale; }
      else if (b.estado === 'caido' && this.t - b.t > 0.7) this.riega(b);
    }
    if (this.lleva && Math.hypot(c.x - j.x, c.z - j.z) < 1.15) {
      const n = this.lleva, k = (n * (n + 1)) / 2; this.puntos += k; this.mejor = Math.max(this.mejor, n); this.lleva = 0; c.t = this.t; for (const b of this.blancos) if (b.estado === 'lleva') this.riega(b);
      this.avisa(true, `${n === 1 ? 'Un tarro' : `${n} tarros`}, ${suma(k)}`);
    }
    const p = this.pelota.pos; if (this.t - this.golpeada > 1 && this.t - this.tUlt > 0.2 && p.y < 1.7 && Math.hypot(p.x - j.x, p.z - j.z) < 0.38) {
      this.golpeada = this.t; const v = this.pelota.vel; v.x *= -0.2; v.z *= -0.2; j.vx *= 0.2; j.vz *= 0.2; if (this.lleva) { for (const b of this.blancos) if (b.estado === 'lleva') { b.estado = 'caido'; b.t = this.t; b.y = 0; b.dx = this.dado() - 0.5; b.dz = 1; } this.lleva = 0; this.avisa(false, 'Se te cayeron los tarros'); } else this.avisa(false, 'Te pegó la pelota');
    }
    if (this.restan <= 0) { this.fase = 'pausa'; this.tFase = this.t; } else if (this.t >= this.prox) this.tirar();
  }
  private avisa(ok: boolean, texto: string) { this.texto = texto; this.sucesos.push({ tipo: 'practica', ok, texto }); }

  protected override pasoPelota() {
    if (!this.d) { super.pasoPelota(); return; } const a = { ...this.pelota.pos }; super.pasoPelota(); if (this.ultimo !== 0 || this.d.id === 'junta' || this.fase !== 'juego') return; const b = this.pelota.pos;
    if (a.z > 0 && b.z <= 0) this.cruza = a.y + (b.y - a.y) * (a.z / (a.z - b.z || 1)); this.choca(a, b);
    if (this.fase === 'juego' && this.pico && (b.z < -LARGO_MEDIO - 1.3 || Math.abs(b.x) > 7 || this.t - this.pico.t > 1.2)) this.termina();
  }
  /** Tu pelota contra lo que tiene altura. */
  private choca(a: Vec, b: Vec) {
    const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz;
    for (const q of this.blancos) {
      if (q.estado !== 'listo' || !q.alto || q.cosa === 'cuerda') continue;
      const u = L ? clamp(((q.x - a.x) * dx + (q.z - a.z) * dz) / L, 0, 1) : 0, x = a.x + dx * u - q.x, z = a.z + dz * u - q.z, y = a.y + (b.y - a.y) * u; if (y > q.alto + RADIO_PELOTA) continue;
      if (q.cosa === 'canasto' ? Math.abs(x) < q.r + 0.08 && Math.abs(z) < q.largo : Math.hypot(x, z) < q.r + RADIO_PELOTA + 0.06) { const v = this.pelota.vel, r = Math.hypot(v.x, v.z) || 1; this.bota(q, v.x / r - x * 1.2, v.z / r - z * 1.2); }
    }
  }
  private bota(q: Blanco, dx: number, dz: number) {
    if (q.cosa !== 'cono' && q.t > this.tUlt) return;
    const n = Math.hypot(dx, dz) || 1, v = this.pelota.vel; q.dx = q.cosa === 'canasto' ? q.dx : dx / n; q.dz = dz / n; q.t = this.t; this.van += q.vale; this.caen++;
    if (q.cosa === 'cono') { q.estado = 'caido'; v.x *= 0.82; v.z *= 0.82; if (this.d.id === 'bolos') for (const o of this.blancos) { const ex = o.x - q.x, ez = o.z - q.z, d = Math.hypot(ex, ez); if (o !== q && o.estado === 'listo' && d < 0.5 && (ex * q.dx + ez * q.dz) / d > 0.72) this.cola.push({ t: this.t + 0.1, b: o, dx: ex, dz: ez }); } }
    else { v.x *= 0.1; v.z *= 0.1; v.y = Math.min(v.y, 0.5); if (!this.pico) this.pico = { x: q.x, z: q.z, t: this.t }; this.pico.t = Math.min(this.pico.t, this.t - 0.9); }
  }

  protected override avisar(h: A.HechoJuego) {
    if (!this.d) { super.avisar(h); return; } if ((this.fase !== 'juego' && this.fase !== 'saque') || this.d.id === 'junta') return;
    if (h.tipo === 'red') { if (this.ultimo === 0) this.red = true; return; }
    if (h.tipo === 'cuerpo') { if (h.quien === 0) this.pierde('Te tocó la pelota'); else if (this.pico) this.termina(); else if (this.d.id === 'resto') this.cierra(1, 'Directo al cuerpo, +1'); else this.pierde('Cuidado con el ayudante'); return; }
    if (h.tipo !== 'bote') return;
    if (this.ultimo === 1) {
      if (this.d.id === 'resto' && this.punto.botes === 0 && !A.dentroSaque(h.x, h.z, this.punto.signoX, 1)) { super.cerrar(undefined, 'Falta, va de nuevo'); return; }
      if (++this.punto.botes >= 2) this.pierde('Se te pasó'); return;
    }
    if (this.pico) { this.termina(); return; } if (this.caen && this.d.id === 'bolos') { this.pico = { x: h.x, z: h.z, t: this.t - 0.6 }; return; }
    if (h.z > 0) { this.pierde(this.red ? 'A la red' : 'No pasó la red'); return; }
    const ok = this.d.id === 'bolos' ? A.dentroSaque(h.x, h.z, this.punto.signoX, -1) : A.dentroSingles(h.x, h.z);
    if (ok && this.red && this.d.id === 'bolos') { super.cerrar(undefined, 'Let'); return; } if (!ok) { this.pierde('Fuera', h); return; }
    const mal = this.d.base === 'cortado' || this.d.base === 'dejada' ? this.gesto() : ''; if (mal) { this.pierde(mal, h); return; }
    if (this.d.bota) { const [n, t] = this.d.bota(this, h.x, h.z)!; this.cierra(n, t, h); return; } this.pico = { x: h.x, z: h.z, t: this.t };
  }
  private gesto() { const g = this.hecho; return this.d.base === 'cortado' ? (g.startsWith('cortado') ? '' : 'Era con slice: desliza a la izquierda') : g.startsWith('dejada') ? '' : 'Era dejada: desliza hacia abajo'; }
  private termina() { const [n, t] = this.d.junta!(this); this.cierra(n, t, this.pico); }
  private pierde(texto: string, b?: { x: number; z: number }) { this.texto = ''; this.d.falla?.(this); this.seguidas = 0; this.restan--; const t = this.texto || texto; this.texto = t; super.cerrar(false, t, b); }
  private cierra(n: number, texto: string, b?: { x: number; z: number }) {
    this.puntos += n; this.restan--; if (n || this.d.id === 'pozo' || this.d.id === 'aguante') this.mejor = Math.max(this.mejor, ++this.seguidas); else this.seguidas = 0; this.texto = texto; super.cerrar(true, texto, b);
  }
}

/** Marcas guardadas: el nivel en que vas y lo mejor que has hecho, que es nivel por tres mas estrellas. */
const marca = (v: Vida | undefined, id: IdEjercicio) => { const x = v?.estrellas[id] ?? 0, n = Math.min(NIVELES - 1, Math.floor(x / 3)); return { nivel: v?.estrellas[`${id}-n`] ?? n, mejor: x }; };
export function vaEn(c: Carrera, id: IdEjercicio) { const m = marca(c.vida, id); return { nivel: m.nivel, estrellas: clamp(m.mejor - m.nivel * 3, 0, 3) as 0 | 1 | 2 | 3 }; }
/** Repetir mi mejor marca: las estrellas que se pueden cobrar sin jugar. Cero si nunca lo has hecho. */
export const mejorMarca = (c: Carrera, id: IdEjercicio) => Math.min(3, marca(c.vida, id).mejor);

export const EXTRA = [0, 0.2, 0.4, 0.6];
export interface Premio { /** Puntos de la semana en total. */ xp: number; /** Los que van encima de lo que ya da la semana. */ extra: number; estado?: [id: string, partidos: number]; energia: number }
/** Lo que deja un ejercicio. Con cero estrellas, o si lo hace tu equipo, es lo mismo que entrenar sin jugar. En los niveles 4 y 5 el golpe queda afinado un partido mas. */
export function premioDe(c: Carrera, id: IdEjercicio, estrellas: number, semanas = 1, repite = false): Premio {
  const s = Math.min(2, semanas), base = entrenar(c) * s, n = clamp(Math.round(estrellas), 0, 3), extra = Math.max(n > 1 ? 1 : 0, Math.floor(base * EXTRA[n] + 1e-6));
  return { xp: base + extra, extra, ...(n ? { estado: [EJERCICIO[id].atr, Math.max(1, n + (marca(c.vida, id).nivel > 2 ? 1 : 0) - (repite ? 1 : 0))] as [string, number] } : {}), energia: -6 * s };
}
/** Cobra el ejercicio: guarda la marca, cambia de nivel y entrega el extra. Despues la semana sigue con empezar(e, false, 'entrena'), que ya da lo de siempre y gasta la energia. Con repite no se jugo: se cobra la mejor marca. */
export function premiar(e: Temporada, id: IdEjercicio, estrellas: number, repite = false): Premio {
  const c = e.c!, v = c.vida!, m = marca(v, id), p = premioDe(c, id, estrellas, semanasDe(e.n), repite); aplicar(c, { ...(p.extra ? { xp: p.extra } : {}), ...(p.estado ? { estado: p.estado } : {}) }, false); v.marcas[`entreno-${id}`] = v.va; if (v.pide && DE_ATR[v.pide[0]] === id) v.pide = undefined; if (repite) return p;
  if (estrellas) v.estrellas[id] = Math.max(m.mejor, m.nivel * 3 + estrellas); v.estrellas[`${id}-n`] = clamp(m.nivel + (estrellas === 3 ? 1 : estrellas === 0 ? -1 : 0), 0, NIVELES - 1); v.hechos.ejercicios = (v.hechos.ejercicios ?? 0) + 1; return p;
}
const MUESTRA = ['Mañana sale', 'Una estrella', 'Dos estrellas', 'Tres estrellas'], CUAL = ['primera', 'segunda', 'tercera'];
const DICE = [
  ['Hoy no salió. Igual sudaste, y eso cuenta.', 'Hay días así. Mañana partimos por ahí mismo.', 'Tranquilo, el golpe está. Le falta cariño.'],
  ['Va saliendo. Se nota que pusiste atención.', 'Bien. Con diez como la última, me quedo tranquilo.', 'De menos a más. Así me gusta.'],
  ['Eso ya se parece a un partido.', 'Muy bien. Un poco más de cabeza y sale perfecto.', 'Te vi con ganas. Guárdate algo para el torneo.'],
  ['Así te quiero ver el día del partido.', 'No digo nada, para que no se te suba a la cabeza.', 'Grabé esa última en el teléfono. Para presumir.'],
];
export interface Logro { titulo: string; detalle: string; estrellas: 0 | 1 | 2 | 3; marca: boolean; puntos?: string; cambios: Cambio[]; /** Quien lo dice y que dice. */ dice: { nombre: string; t: string } }
/** Lo que pide pintarLogro en hoy.ts. No cambia nada: se llama antes de premiar. puntos no va si es la mejor marca repetida. */
export function logro(e: Temporada, id: IdEjercicio, estrellas: number, puntos?: number, falta = 0, ahora = puntos): Logro {
  const c = e.c!, m = marca(c.vida, id), n = clamp(Math.round(estrellas), 0, 3) as Logro['estrellas'], repite = puntos === undefined, p = premioDe(c, id, n, semanasDe(e.n), repite), l = DICE[n];
  const detalle = repite ? 'Tu mejor marca, sin jugar' : ahora! < puntos ? `Ahora hiciste ${ahora}. Cuenta tu mejor vuelta` : n === 3 ? (m.nivel < NIVELES - 1 ? `Subes al nivel ${m.nivel + 2} de ${NIVELES}` : 'Es el nivel más difícil') : falta ? `Te ${falta === 1 ? 'faltó 1 punto' : `faltaron ${falta} puntos`} para la ${CUAL[n]} estrella` : 'Sumas lo de una semana normal';
  return { titulo: MUESTRA[n], detalle, estrellas: n, marca: !repite && n > 0 && m.nivel * 3 + n > m.mejor, ...(repite ? {} : { puntos: `${puntos} ${puntos === 1 ? 'punto' : 'puntos'}` }), cambios: contar(c, { xp: p.xp, ...(p.estado ? { estado: p.estado } : {}) }), dice: { nombre: profe(c), t: l[Math.floor(suerteDe(`${e.suerte}|${c.vida?.va}|dice${id}`) * l.length)] } };
}
const profe = (c: Carrera) => (c.equipo.entrenador ? ROL.entrenador.gente[c.equipo.entrenador - 1] : 'Don Lalo');

export interface Oferta { id: IdEjercicio; nombre: string; como: string; premio: string; atr: keyof Atributos; /** Por que te toca, en una frase. */ porque: string; de: 'derrota' | 'flojo' | 'entrenador'; nivel: number; estrellas: 0 | 1 | 2 | 3; /** Estrellas que puedes cobrar sin jugar. */ repetir: number; da: [Premio, Premio, Premio, Premio] }
const DE_ATR = Object.fromEntries(LISTA.map((d) => [d.atr, d.id])) as Record<keyof Atributos, IdEjercicio>;
/** Que se trabaja despues de una derrota, y por que. */
function porDerrota(v: Vida): [keyof Atributos, string] | undefined {
  const u = v.ultimo; if (!u || u.gane || v.va - u.va > 5) return undefined; const n = partir(ficha(u.id).nombre)[1];
  if (u.jugado) {
    if (u.dobles >= 4) return ['saque', `${u.dobles} dobles faltas contra ${n}`]; if (u.chances >= 4 && u.quiebres === 0) return ['mente', `${u.chances} chances de quiebre y ninguna adentro`]; if (u.quiebres === 0) return ['resto', `No le quebraste el saque a ${n}`];
    if (u.errores > u.winners * 1.6 + 6) return ['fondo', `${u.errores} errores contra ${n}`]; if (u.larga >= 14) return ['piernas', `Hubo puntos de ${u.larga} golpes`]; return ['reves', `${n} te buscó el revés`];
  }
  const f = ficha(u.id); return f.ace > 0.1 ? ['resto', `${n} saca muy fuerte`] : f.estilo.red > 0.55 ? ['toque', `${n} se te fue a la red`] : f.estilo.potencia > 0.7 ? ['piernas', `${n} te corrió por toda la cancha`] : ['fondo', `${n} te ganó los puntos largos`];
}
const FRASE: Record<keyof Atributos, string> = { derecha: 'quiere tu derecha más profunda', reves: 'quiere tu revés más firme', saque: 'quiere más primeros saques', resto: 'quiere restos más hondos', volea: 'quiere verte en la red', slice: 'quiere un slice que no flote', toque: 'quiere dejadas de verdad', piernas: 'te quiere más rápido', fondo: 'te quiere con más aire', mente: 'quiere cabeza fría en los apretados' };
const QUE: Record<keyof Atributos, string> = { derecha: 'Tu derecha', reves: 'Tu revés', saque: 'Tu saque', resto: 'Tu resto', volea: 'Tu volea', slice: 'Tu slice', toque: 'Tu mano', piernas: 'Tus piernas', fondo: 'Tu aire', mente: 'Tu cabeza' };

/** Los tres ejercicios de esta semana, cada uno con su porque. No cambian aunque se pregunte de nuevo. */
export function ofrecer(e: Temporada): Oferta[] {
  const c = e.c!, v = c.vida, va = v?.va ?? 0, s = (k: string) => suerteDe(`${e.suerte}|${va}|${k}`), hace = (id: IdEjercicio) => { const x = v?.marcas[`entreno-${id}`]; return x === undefined ? 99 : va - x; };
  const atrs = Object.keys(NOMBRE_ATR) as (keyof Atributos)[], libre = atrs.filter((a) => hace(DE_ATR[a]) > 2), o: { a: keyof Atributos; porque: string; de: Oferta['de'] }[] = [], usa = (a: keyof Atributos, porque: string, de: Oferta['de'], siempre = false) => { if (o.length < 3 && (siempre || libre.includes(a)) && !o.some((x) => x.a === a)) o.push({ a, porque, de }); };
  const n = c.equipo.entrenador ? profe(c).split(' ')[0] : profe(c); if (v?.pide && va - v.pide[1] < 5) usa(v.pide[0], `${n} te lo pidió después del partido`, 'entrenador', true);
  const p = v && porDerrota(v); if (p) usa(p[0], p[1], 'derrota');
  const bajo = [...libre].sort((a, b) => c.notas[a] - c.notas[b]), k = s('bajo'), i = k < 0.36 ? 0 : k < 0.64 ? 1 : k < 0.85 ? 2 : 3; for (const a of [...bajo.slice(i), ...bajo.slice(0, i)]) if (!o.some((x) => x.de === 'flojo')) usa(a, a === bajo[0] ? `${QUE[a]} ${a === 'piernas' ? 'son' : 'es'} lo más bajo que tienes` : `${QUE[a]} se ${a === 'piernas' ? 'están' : 'está'} quedando atrás`, 'flojo');
  const pide = [...libre].sort((a, b) => s(`pide${b}`) + Math.min(1, hace(DE_ATR[b]) / 40) - s(`pide${a}`) - Math.min(1, hace(DE_ATR[a]) / 40)); for (const a of pide) usa(a, `${n} ${FRASE[a]}`, 'entrenador');
  return o.map((x) => { const d = EJERCICIO[DE_ATR[x.a]], q = vaEn(c, d.id); return { id: d.id, nombre: d.nombre, como: d.como, premio: d.premio, atr: x.a, porque: x.porque, de: x.de, nivel: q.nivel, estrellas: q.estrellas, repetir: mejorMarca(c, d.id), da: [0, 1, 2, 3].map((k) => premioDe(c, d.id, k, semanasDe(e.n))) as Oferta['da'] }; });
}
/** La oferta como la pide pintarEjercicios en hoy.ts. */
export const tarjeta = (o: Oferta) => ({ id: o.id, t: o.nombre, golpe: NOMBRE_ATR[o.atr], porque: o.porque, estrellas: o.estrellas, premio: `Hasta +${o.da[3].xp} puntos y ${ESTADOS[o.atr].nombre.toLowerCase()}`, dura: `${EJERCICIO[o.id].dura} s`, blancos: EJERCICIO[o.id].dibujo.map(([x, z, r]) => ({ x, z, r })) });
/** De los tres, el que tiene la mejor marca para cobrar sin jugar. */
export const paraRepetir = (l: Oferta[]) => [...l].sort((a, b) => b.repetir - a.repetir).find((o) => o.repetir > 0);

/** Quien saca o empuja el carro: alguien inventado del club, que saca casi siempre adentro. */
export function ayudanteDe(quien: string, id: IdEjercicio, nivel: number): Ficha {
  const l = INVENTADOS.filter((j) => j.id !== quien), f = l[Math.floor(suerteDe(`${quien}|ayudante`) * l.length)]; return { ...f, primero: 0.99, doble: 0, ace: id === 'resto' ? [0.03, 0.05, 0.07, 0.09, 0.11][clamp(Math.round(nivel), 0, NIVELES - 1)] : f.ace };
}
