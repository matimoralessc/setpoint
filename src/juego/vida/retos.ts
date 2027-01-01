import * as A from '../../sim/arbitro';
import type { Lado } from '../../sim/arbitro';
import type { Superficie } from '../../sim/pelota';
import type { NombreGolpe } from '../../figura/golpes';
import { entrenar } from '../carrera';
import { RETIRADOS } from '../inscritos';
import { ficha, INVENTADOS, partir, type Ficha } from '../jugadores';
import { suerteDe } from '../nivel';
import { Partido, type Ajustes, type Jugador } from '../partido';
import { ROL } from '../personal';
import { chance, ranking, torneo, type Temporada } from '../tour';
import type { Efecto, Quien } from './tipos';
import { aplicar, contar, unidad, type Cambio, type Vida } from './vida';

export type IdDesafio = 'siete' | 'ventaja' | 'reves' | 'unsaque' | 'red' | 'cena' | 'nino' | 'viento' | 'largos' | 'canon' | 'club';
export type DeQuien = 'circuito' | 'amigo' | 'idolo' | 'nino' | 'entrenador';
type Punto = Extract<A.Fallo, { tipo: 'punto' }>;
/** A cuantos se juega y con cuanto parte cada uno, primero lo tuyo. */
export interface Medida { hasta: [number, number]; parte: [number, number] }
interface Nombres extends Medida { el: string; yo: string; va: number }

/** Un mini partido con una regla rara. */
export interface Desafio {
  id: IdDesafio; nombre: string; de: DeQuien; /** Quien firma y que hace, si no es lo de siempre. */ firma?: string; cargo?: string;
  /** Cambia segun lo que ya vivieron. undefined es que esta semana no se ofrece. */ segun?(v: Vida): Partial<Desafio> | undefined;
  /** Lo que te dice, en dos lineas. */ texto(n: Nombres): string; /** La regla exacta, en una frase. */ regla(n: Nombres): string;
  /** Puntos o games para ganar, primero los tuyos. Nunca mas de 7: sobre eso el juego anuncia punto de partido antes de tiempo. */ hasta: [number, number]; /** Con cuanto parte cada uno. Con games son los puntos con que parte cada game. */ parte: [number, number]; /** Se juega por games. */ games?: true;
  /** Cambia la medida segun la chance que tienes de ganarle un partido normal. Si no viene, el que es mucho peor que tu parte con ventaja. */ mide?(p: number): Partial<Medida>;
  /** Cuantos puntos vale este punto y que se dice. Cero es que no cuenta. */ vale?(p: PartidoReto, f: Punto): [number, string?];
  /** Quien saca el punto numero n, partiendo de cero. Si no, dos y dos. */ saca?(n: number): Lado;
  opciones?(p: PartidoReto, j: Jugador, l: NombreGolpe[], alta: boolean, aire: boolean): NombreGolpe[];
  /** Antes de cada punto. */ punto?(p: PartidoReto): void; /** Recien le pegaron a la pelota, y quien fue. */ golpe?(p: PartidoReto, l: Lado): void; /** En cada paso, antes de mover la pelota. */ paso?(p: PartidoReto): void;
  nivel?: Ajustes['nivel']; /** Parte de los puntos en que el otro juega a media maquina. */ suave?: number; /** Cambia la ficha del que te reta. */ cambia?(f: Ficha): Ficha; viento?: { x: number; z: number };
  /** Parte de entrenar(c) que ganas encima. */ xp: number; gana: Efecto; pierde: Efecto; diceGana(n: Nombres): string; dicePierde(n: Nombres): string;
}
const enRed = (p: PartidoReto, l: Lado) => Math.abs(p.j[l].z) < 6.4 || !!p.j[l].golpe?.startsWith('volea') || p.j[l].golpe === 'smash';
const FALLAS = ['Fuera', 'A la red', 'Doble falta', 'No pasó la red'];
/** Benja es el nino de las historias largas (historias.ts) y crece con ellas: 0 todavia no lo conoces, 1 recoge pelotas, 2 ya juega torneos, 3 ya es grande. */
const benja = (v: Vida) => { const a = v.vistas['benja-1'], g = v.vistas['benja-4'] ?? a + 104; return a === undefined ? 0 : v.va < g ? 1 : v.va < g + 52 ? 2 : 3; };
/** Benja con 16: pide menos ventaja y da mas pelea. */
const BENJA16: Partial<Desafio> = {
  firma: 'Benja, 16 años', cargo: 'Ya juega torneos', parte: [0, 3], xp: 0.3, nivel: 'medio', suave: 0.65, mide: (p) => ({ parte: [0, p > 0.85 ? 4 : 3] }),
  texto: (n) => `Ya no recojo pelotas, ahora juego torneos. ¡Juguemos!\nTú solo puedes pegar con slice y yo parto con ${n.parte[1]}.`,
  cambia: (f) => ({ ...f, nombre: 'Benja', altura: 1.76, ace: 0.02, doble: 0.04, primero: 0.62, estilo: { potencia: 0.5, efecto: 0.5, seguridad: 0.55, red: 0.3, cortado: 0.15, piernas: 0.8 }, armas: [] }),
  diceGana: () => 'Me ganaste igual. Pero hoy sudaste, ¿ah?', dicePierde: () => '¡TE GANÉ! Lo voy a contar hasta los cuarenta.',
};

export const DESAFIO: Record<IdDesafio, Desafio> = {
  siete: {
    id: 'siete', nombre: 'A siete puntos', de: 'circuito', hasta: [7, 7], parte: [0, 0], xp: 0.3,
    texto: (n) => `Oye, ${n.yo}, ¿a 7 puntos? Rapidito, antes de que cierren la cancha.\nEl que pierde recoge las pelotas.`, regla: () => 'Gana el primero en 7, sin diferencia de dos. Saque de a dos.',
    gana: { animo: 5, estado: ['confianza', 1] }, pierde: { animo: -1 }, diceGana: (n) => `Ya, me ganaste. ${n.yo}, deja las pelotas ahí, yo las recojo.`, dicePierde: () => 'Buen partido. El canasto está al fondo, gracias.',
  },
  ventaja: {
    id: 'ventaja', nombre: 'Te doy 40-0', de: 'idolo', hasta: [2, 2], parte: [3, 0], games: true, xp: 0.4, nivel: 'medio',
    texto: (n) => `Hola, ${n.yo}, te he visto jugar. Te doy 40-0 en cada game.\nCon un punto te basta. Ganas si haces 2 games.`, regla: () => 'Cada game parte 40-0 a tu favor. Con 40 iguales, un solo punto. Gana el primero en 2 games.',
    cambia: (f) => ({ ...f, estilo: { ...f.estilo, piernas: f.estilo.piernas * 0.8 } }),
    gana: { animo: 7, conf: { hinchas: 3 }, estado: ['confianza', 2] }, pierde: { animo: 1 }, diceGana: () => 'Bien jugado. La próxima te doy menos.', dicePierde: () => 'Tranquilo, a mí también me costó años. Vuelve cuando quieras.',
  },
  reves: {
    id: 'reves', nombre: 'Solo con revés', de: 'amigo', hasta: [7, 7], parte: [0, 0], xp: 0.35,
    texto: () => 'Con puro revés no me ganas ni en sueños.\nA 7. Derecha prohibida, para los dos.', regla: () => 'Los dos juegan solo con revés, también en la volea. Gana el primero en 7.',
    opciones: (_p, j, l, alta) => (alta ? l : l.filter((g) => g !== 'drive' && g !== 'voleaD').concat(l.some((g) => g === 'voleaD' || g.startsWith('reves')) ? [] : [j.f.reves === 1 ? 'reves1' : 'reves2'])),
    gana: { animo: 4, conf: { amigo: 5 }, estado: ['reves', 2] }, pierde: { animo: 1, conf: { amigo: 4 } }, diceGana: () => 'Ya, ya, tienes revés. No se lo cuentes a nadie.', dicePierde: () => 'Te lo dije. Ese revés necesita cariño.',
  },
  unsaque: {
    id: 'unsaque', nombre: 'Sin segundo saque', de: 'circuito', hasta: [7, 7], parte: [0, 0], xp: 0.35,
    texto: () => 'Un solo saque por punto. Si lo fallas, punto para el otro.\nA 7. ¿Te atreves?', regla: () => 'No hay segundo saque: si fallas, es punto del otro. Gana el primero en 7.', punto: (p) => { p.segundo = true; },
    gana: { animo: 4, estado: ['saque', 2] }, pierde: { animo: -1 }, diceGana: () => 'Con un saque te basta. Anotado.', dicePierde: () => 'El saque manda, ¿viste? Otro día me das la revancha.',
  },
  red: {
    id: 'red', nombre: 'Todo a la red', de: 'entrenador', hasta: [7, 7], parte: [0, 0], xp: 0.4,
    texto: (n) => `Hoy el fondo no existe, ${n.yo}. Punto ganado arriba vale 3.\nTe traje a ${n.el}, que también sube. A 7.`, regla: () => 'Si ganas el punto arriba, en la red, vale 3. Desde el fondo vale 1. Gana el primero en 7.',
    cambia: (f) => ({ ...f, estilo: { ...f.estilo, red: 0.9 } }), golpe: (p, l) => { const j = p.j[1]; if (l === 1 && p.golpes > 1 && !j.sube && Math.abs(j.z) < 13 && p.dado() < 0.5) { j.sube = true; j.irA = { x: j.x * 0.35, z: Math.sign(j.z) * 4.4 }; } },
    vale: (p, f) => (enRed(p, f.para) ? [3, 'Ganado en la red, vale 3'] : [1]),
    gana: { animo: 4, conf: { entrenador: 5 }, estado: ['volea', 3] }, pierde: { conf: { entrenador: 2 }, estado: ['volea', 1] }, diceGana: () => 'Eso. Ahora hazlo un día de partido.', dicePierde: () => 'Perdiste, pero subiste. Eso era lo que quería ver.',
  },
  cena: {
    id: 'cena', nombre: 'El que falla paga', de: 'amigo', hasta: [3, 3], parte: [0, 0], xp: 0.3,
    texto: () => 'El que falla paga la cena. Los tiros ganadores no cuentan.\nEl primero en 3 come gratis.', regla: () => 'Solo cuentan los errores: si fallas, punto del otro. Los tiros ganadores no suman. Gana el primero en 3.',
    vale: (_p, f) => (FALLAS.includes(f.motivo) ? [1] : [0, 'Buen punto, pero no suma']),
    gana: { animo: 5, plata: 0.1, conf: { amigo: 5 }, estado: ['fondo', 2] }, pierde: { animo: 2, plata: -0.1, conf: { amigo: 6 } }, diceGana: () => 'Ya, pago yo. Pero elijo yo el lugar.', dicePierde: () => 'Voy a pedir postre. Y dos entradas.',
  },
  nino: {
    id: 'nino', nombre: 'Benja te desafía', de: 'nino', firma: 'Benja', segun: (v) => [undefined, {}, BENJA16, undefined][benja(v)], hasta: [7, 7], parte: [0, 4], xp: 0.15, nivel: 'facil', mide: (p) => ({ parte: [0, p > 0.85 ? 5 : 4] }),
    texto: (n) => `Ya junté todas las pelotas. ¡Juguemos!\nTú solo puedes pegar con slice y yo parto con ${n.parte[1]}.`, regla: (n) => `Tú pegas solo con slice. Benja parte con ${n.parte[1]}. Gana el primero en 7.`,
    cambia: (f) => ({ ...f, nombre: 'Benja', altura: 1.52, ace: 0, doble: 0.03, primero: 0.72, estilo: { potencia: 0.3, efecto: 0.3, seguridad: 0.55, red: 0.2, cortado: 0.1, piernas: 0.7 }, armas: [] }),
    paso: (p) => { if (p.fase === 'juego' && p.mando.gesto !== 'dejada' && p.mando.gesto !== 'globo') p.mando.gesto = 'cortado'; },
    gana: { animo: 6, conf: { hinchas: 2 }, estado: ['slice', 2] }, pierde: { animo: 7, conf: { hinchas: 4 } }, diceGana: () => '¡Casi! Mañana traigo a mi hermana y jugamos dos contra uno.', dicePierde: () => '¡LE GANÉ! ¡Mamá, le gané! Nadie me va a creer en el colegio.',
  },
  viento: {
    id: 'viento', nombre: 'Con este viento', de: 'circuito', hasta: [7, 7], parte: [0, 0], xp: 0.35, viento: { x: 9, z: 3 },
    texto: () => 'El viento se está llevando hasta las sillas.\nA 7, sin quejarse. ¿Te tinca?', regla: () => 'Viento fuerte de lado. Gana el primero en 7.',
    gana: { animo: 4, estado: ['mente', 2] }, pierde: { animo: -1, estado: ['mente', 1] }, diceGana: () => 'Con este viento y me ganas igual. Respeto.', dicePierde: () => 'El viento sopla para los dos, ¿ah?',
  },
  largos: {
    id: 'largos', nombre: 'Puntos largos', de: 'entrenador', hasta: [7, 7], parte: [0, 0], xp: 0.4,
    texto: (n) => `Hoy no se apura nadie, ${n.yo}. Punto de 6 golpes o más vale 3.\nTe traje a ${n.el}. A 7.`, regla: () => 'Si el punto llega a 6 golpes o más, vale 3. Si no, vale 1. Gana el primero en 7.',
    vale: (p) => (p.golpes >= 6 ? [3, `${p.golpes} golpes, vale 3`] : [1]),
    gana: { animo: 4, conf: { entrenador: 5 }, estado: ['fondo', 3] }, pierde: { conf: { entrenador: 2 }, estado: ['fondo', 1] }, diceGana: () => 'Así se gana en tierra, en cemento y donde sea.', dicePierde: () => 'Te ganaron el último metro. Eso se entrena.',
  },
  canon: {
    id: 'canon', nombre: 'Aguanta mi saque', de: 'idolo', hasta: [4, 7], parte: [0, 0], xp: 0.4, nivel: 'medio', suave: 0.5, saca: () => 1, mide: (p) => ({ hasta: [p < 0.12 ? 3 : p < 0.45 ? 4 : 5, 7] }), punto: (p) => { p.segundo = true; },
    texto: (n) => `Saco yo todos los puntos, ${n.yo}. Gáname ${n.hasta[0]} antes de que haga 7.\nY saco una sola vez: mi hombro ya no es el de antes.`, regla: (n) => `Él saca siempre, y un solo saque por punto. Tú ganas con ${n.hasta[0]} puntos, él con 7.`,
    gana: { animo: 6, conf: { hinchas: 2 }, estado: ['resto', 3] }, pierde: { animo: 1, estado: ['resto', 1] }, diceGana: () => 'Lees bien el saque. Eso no se enseña.', dicePierde: () => 'Mira el lanzamiento, no la raqueta. Ahí está todo.',
  },
  /** No es un reto de los que llegan: esta siempre, para probar lo que entrenaste sin viajar ni gastar. */
  club: {
    id: 'club', nombre: 'Partido en el club', de: 'circuito', hasta: [2, 2], parte: [0, 0], games: true, xp: 0.2,
    texto: (n) => [`Tengo cancha a las seis, ${n.yo}. Dos games, y el que pierde riega.`, '¿Peloteamos o jugamos en serio? A dos games, sin llorar.', `Me falta ritmo, y a ti también. Dos games, ${n.yo}, y después cada uno a su casa.`, 'La cancha del fondo está libre una hora. A dos games alcanzamos justo.'][n.va % 4], regla: () => 'Gana el primero en 2 games. Con 40 iguales, un solo punto.',
    gana: { animo: 4, estado: ['confianza', 1] }, pierde: { animo: 1 }, diceGana: () => 'Buen partido. La próxima semana, revancha.', dicePierde: () => 'Hoy me tocó a mí. Cuando quieras, de nuevo.',
  },
};
export const RETOS: Desafio[] = Object.values(DESAFIO).filter((d) => d.id !== 'club');
/** El reto tal como va en esta carrera. */
const elDe = (e: Temporada, id: IdDesafio): Desafio => ({ ...DESAFIO[id], ...DESAFIO[id].segun?.(e.c!.vida!) });
/** La medida justa segun tu chance de ganarle un partido normal: el que es mucho mejor da ventaja. */
export function medida(d: Desafio, p = 0.5): Medida {
  if (d.mide) return { hasta: d.hasta, parte: d.parte, ...d.mide(p) }; const k = d.games ? 0 : p > 0.97 ? 0.43 : p > 0.9 ? 0.29 : p > 0.78 ? 0.15 : 0; return { hasta: d.hasta, parte: k ? [0, Math.max(1, Math.round(d.hasta[1] * k))] : d.parte };
}

/** Golpes de un punto antes de que el otro se apure y empiece a fallar: un reto dura de uno a tres minutos. */
const PACIENCIA = 16;

/** Un reto en la cancha. Para quien dibuja es un partido cualquiera sin jueces: los puntos van en marcador.puntos y avisa fin cuando alguien gana. */
export class PartidoReto extends Partido {
  d!: Desafio; tanto!: [number, number]; mide!: Medida; private n = 0; private visto = 0; private suyo?: Ficha; private parejo: Ajustes['nivel'] = 'medio';
  constructor(id: IdDesafio, yo: Ficha, el: Ficha, sup: Superficie, aj: Ajustes, azar?: () => number, mide: Medida = medida(DESAFIO[id]), d: Desafio = DESAFIO[id]) {
    super(yo, el, sup, { games: 9, sets: 1 }, { ...aj, nivel: d.nivel ?? aj.nivel }, [false, true], azar, d.saca?.(0) ?? 0);
    this.d = d; this.mide = mide; this.parejo = this.aj.nivel; this.tanto = d.games ? [0, 0] : [...mide.parte]; this.jueces = false; if (!d.games) this.marcador.sinGames = true; this.viento = d.viento && { ...d.viento }; this.pone(); this.prepararPunto(true);
  }
  dado() { return this.azar(); }
  /** Lo que pide ponerMarca en hoy.ts, para que se vea a cuanto se juega. */
  get avance() { const l = this.d.games ? this.marcador.games[0] : this.tanto[0], de = this.mide.hasta[0]; return { t: this.d.nombre, lleva: l, de, cumplida: l >= de }; }
  /** Quien gana el reto si gana este punto. */
  get ultimoPunto(): Lado | undefined {
    const m = this.marcador, h = this.mide.hasta; return ([0, 1] as Lado[]).find((l) => (this.d.games ? m.games[l] === h[l] - 1 && m.puntos[l] >= 3 : this.tanto[l] === h[l] - 1));
  }
  private pone() {
    const m = this.marcador; if (this.d.games) { m.puntos = [...this.mide.parte]; return; }
    m.tiebreak = true; m.puntos = [...this.tanto]; m.campo0 = 1; m.sacador = this.d.saca ? this.d.saca(this.n) : (Math.floor((this.n + 1) / 2) % 2) as Lado;
  }
  protected override prepararPunto(colocar = false) {
    if (!this.d) { super.prepararPunto(colocar); return; } const m = this.marcador, p = m.puntos; if (!this.d.games) m.puntos = [this.n % 2, 0]; this.d.punto?.(this); if (this.suyo) { this.j[1].f = this.suyo; this.suyo = undefined; } this.aj.nivel = this.d.suave && this.azar() < this.d.suave ? 'facil' : this.parejo; super.prepararPunto(colocar); m.puntos = p;
    this.espera = this.t < 0.1 ? 2.2 : Math.min(this.espera, 0.9); this.visto = 0; if (this.ultimoPunto !== undefined) this.peso = Math.max(this.peso, 0.2);
  }
  /** El lado del saque va por puntos jugados, porque aca el marcador puede sumar de a tres o partir adelantado. */
  protected override lugares() { if (!this.d || this.d.games) return super.lugares(); const m = this.marcador, p = m.puntos; m.puntos = [this.n % 2, 0]; const l = super.lugares(); m.puntos = p; return l; }
  override paso() {
    this.d.paso?.(this); super.paso(); if (this.golpes === this.visto || this.fase !== 'juego') return; this.visto = this.golpes; this.d.golpe?.(this, this.ultimo);
    if (this.golpes > PACIENCIA && !this.suyo) { const f = (this.suyo = this.j[1].f); this.aj.nivel = 'facil'; this.j[1].f = { ...f, estilo: { ...f.estilo, seguridad: 0 } }; }
  }
  protected override opciones(j: Jugador, alta: boolean, aire: boolean) { const l = super.opciones(j, alta, aire); return this.d?.opciones ? this.d.opciones(this, j, l, alta, aire) : l; }
  protected override duraPausa() { return this.d && this.marcador.ganador === undefined ? 1.7 : super.duraPausa(); }
  protected override fallar(f: Exclude<A.Fallo, { tipo: 'sigue' }>, titulo?: string) {
    if (!this.d || f.tipo !== 'punto') { super.fallar(f, titulo); return; }
    const m = this.marcador, g = this.d.games, h = this.mide.hasta, [vale, dice] = this.d.vale?.(this, f) ?? [1], antes = m.games[0] + m.games[1]; if (!g) m.puntos = [0, 0]; else if (m.puntos[0] === 3 && m.puntos[1] === 3) m.puntos[A.otro(f.para)] = 2; // con 40 iguales se juega un solo punto
    super.fallar(f, titulo); this.cambiar = false; m.campo0 = 1; const s = this.sucesos.at(-1)!; let detalle = dice ?? '';
    if (g) { if (m.games[0] + m.games[1] > antes) { if (m.games[f.para] >= h[f.para]) m.ganador = f.para; else m.puntos = [...this.mide.parte]; } }
    else { this.tanto[f.para] = Math.min(h[f.para], this.tanto[f.para] + vale); this.n++; if (this.tanto[f.para] >= h[f.para]) m.ganador = f.para; else this.pone(); m.puntos = [...this.tanto]; detalle ||= `${this.tanto[0]} a ${this.tanto[1]}`; }
    if (m.ganador !== undefined) { m.cerrados = [{ games: g ? [...m.games] : [...this.tanto] }]; detalle = `Reto para ${this.j[m.ganador].f.nombre}`; }
    if (s.tipo === 'fallo') { if (detalle) s.detalle = detalle; s.voz = undefined; }
  }
}

export interface Reta {
  id: IdDesafio; nombre: string; de: DeQuien; /** Para la cara de la carta. */ quien: Quien; /** El jugador que esta al otro lado. */ rival: string; /** Quien habla y que hace. */ firma: string; cargo: string; texto: string; regla: string; mide: Medida;
  /** Lo que ganas, ya listo para mostrarse. */ cambios: Cambio[]; /** Semanas que quedan para aceptarlo, contando esta. */ quedan: number;
}
const CARGO: Record<DeQuien, string> = { circuito: 'Del circuito, como tú', amigo: 'Tu compañero de viaje', idolo: 'Leyenda retirada', nino: 'Recoge pelotas en el club', entrenador: 'Tu entrenador' };
const QUIEN: Record<DeQuien, Quien> = { circuito: 'desconocido', amigo: 'amigo', idolo: 'desconocido', nino: 'nino', entrenador: 'entrenador' };
/** Un reto se repite despues de DESCANSO semanas, o antes si ya pasaron todos: entonces vuelve el mas antiguo. */
const ESPERA = 4, ABIERTO = 2, DESCANSO = 60;

function quienReta(e: Temporada, d: Desafio, va: number): string {
  const v = e.c!.vida!, s = (k: string) => suerteDe(`${e.suerte}|${va}|${d.id}|${k}`), uno = (l: string[]) => l[Math.floor(s('quien') * l.length)]; if (d.de === 'amigo') return v.amigo;
  if (d.de === 'idolo') return uno(RETIRADOS.filter((x) => x !== e.yo)); if (d.de === 'nino') { const pais = ficha(e.yo).pais, l = INVENTADOS.filter((x) => x.id !== e.yo), del = l.filter((x) => x.pais === pais), q = del.length ? del : l; return q[Math.floor(suerteDe(`${e.yo}|nino`) * q.length)].id; } // el nino es del pais de tu club
  const t = ranking(e), i = t.findIndex((x) => x.id === e.yo), l = t.slice(Math.max(0, i - 12), i + 13).map((x) => x.id).filter((x) => x !== e.yo && x !== v.amigo && x !== v.rival?.id); return l.length ? uno(l) : uno(INVENTADOS.map((x) => x.id).filter((x) => x !== e.yo));
}
const profe = (e: Temporada) => { const n = e.c!.equipo.entrenador; return n ? ROL.entrenador.gente[n - 1] : 'Don Lalo'; };
const extraDe = (e: Temporada, d: Desafio) => Math.max(1, Math.round(entrenar(e.c!) * d.xp));
const nombres = (e: Temporada, d: Desafio, rival: string, m: Medida): Nombres => ({ ...m, va: e.c!.vida!.va, yo: partir(ficha(e.yo).nombre)[0] || partir(ficha(e.yo).nombre)[1], el: d.de === 'nino' ? 'Benja' : partir(ficha(rival).nombre)[1] });

/** La semana en que se abre la ventana del proximo reto. Va de 4 a 6 semanas despues del anterior y queda abierta dos. */
export function ventana(e: Temporada): number {
  const v = e.c!.vida!; let desde = v.marcas.reto ?? 0, k = 0, x = desde + ESPERA + Math.floor(3 * suerteDe(`${e.suerte}|${desde}|reto`)); while (v.va >= x + ABIERTO && k++ < 200) { desde = x + 1; x = desde + ESPERA + Math.floor(3 * suerteDe(`${e.suerte}|${desde}|reto`)); } return x;
}
const puede = (e: Temporada) => !!e.c?.vida && !e.c.lesion && e.c.energia >= 15;
/** El reto abierto esta semana, si hay. No cambia aunque se pregunte de nuevo. */
export function retoDe(e: Temporada): Reta | undefined {
  if (!puede(e)) return undefined; const v = e.c!.vida!, x = ventana(e); if (v.va < x) return undefined;
  const hace = (d: Desafio) => { const m = v.marcas[`reto-${d.id}`]; return m === undefined ? 999 : v.va - m; }, s = (d: Desafio) => suerteDe(`${e.suerte}|${x}|${d.id}`), l = RETOS.filter((d) => !d.segun || d.segun(v)), listos = l.filter((d) => hace(d) > DESCANSO);
  return reta(e, elDe(e, (listos.length ? listos.sort((a, b) => s(a) - s(b)) : l.sort((a, b) => hace(b) - hace(a)))[0].id), x, x + ABIERTO - v.va);
}
/** El partido suelto del club, con alguien de tu nivel. */
export const enElClub = (e: Temporada) => (puede(e) ? reta(e, elDe(e, 'club'), e.c!.vida!.va, 1) : undefined);
function reta(e: Temporada, d: Desafio, x: number, quedan: number): Reta {
  const c = e.c!, rival = quienReta(e, d, x), mide = medida(d, chance(e, e.yo, rival, torneo(e))), n = nombres(e, d, rival, mide), da = !d.mide && mide.parte[1] > 0;
  return { id: d.id, nombre: d.nombre, de: d.de, quien: QUIEN[d.de], rival, firma: d.firma ?? (d.de === 'entrenador' ? profe(e) : ficha(rival).nombre), cargo: d.cargo ?? (d.de === 'entrenador' && !c.equipo.entrenador ? 'El profe de siempre' : CARGO[d.de]), mide, texto: d.texto(n) + (da ? (d.de === 'entrenador' ? ` Él parte con ${mide.parte[1]}.` : ` Eso sí, parto con ${mide.parte[1]}.`) : ''), regla: d.regla(n) + (da ? ` El otro parte con ${mide.parte[1]}.` : ''), cambios: contar(c, premioReto(e, d.id, true)), quedan };
}
/** Una cena es una cena: nunca mas de 300 dolares, ni mas de lo que tienes. */
const cuenta = (e: Temporada, gane: boolean) => { const c = e.c!, u = unidad(c.vida!.puesto), n = Math.min(0.1 * u, 300); return (gane ? n : -Math.min(n, Math.max(0, c.plata))) / u; };
export function premioReto(e: Temporada, id: IdDesafio, gane: boolean): Efecto { const d = elDe(e, id), x: Efecto = gane ? { xp: extraDe(e, d), ...d.gana } : { ...d.pierde }; if (x.plata) x.plata = cuenta(e, gane); return x; }
/** El partido listo para la cancha. yo es tu ficha de carrera. Se juega en el piso de la semana. */
export function armarReto(e: Temporada, r: Reta, yo: Ficha, aj: Ajustes, azar?: () => number) {
  const d = elDe(e, r.id), f = ficha(r.rival); return new PartidoReto(r.id, yo, d.cambia?.(f) ?? f, torneo(e).sup, aj, azar, r.mide, d);
}
/** Cierra el reto. gane undefined es que dijiste que no o no lo jugaste: no pasa nada malo. Despues la semana sigue con empezar(e, false, 'entrena') si lo jugaste. */
export function cerrarReto(e: Temporada, r: Reta, gane?: boolean): { firma: string; quien: Quien; dice: string; cambios: Cambio[] } {
  const c = e.c!, v = c.vida!, d = elDe(e, r.id), n = nombres(e, d, r.rival, r.mide); if (r.id !== 'club') v.marcas.reto = v.va; if (gane === undefined) return { firma: r.firma, quien: r.quien, dice: 'Dale, otro día será.', cambios: [] };
  const x = premioReto(e, r.id, gane), cambios = contar(c, x); aplicar(c, x, false); v.marcas[`reto-${r.id}`] = v.va; v.hechos[gane ? 'retosGanados' : 'retosPerdidos'] = (v.hechos[gane ? 'retosGanados' : 'retosPerdidos'] ?? 0) + 1;
  return { firma: r.firma, quien: r.quien, dice: gane ? d.diceGana(n) : d.dicePierde(n), cambios };
}
