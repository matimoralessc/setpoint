// Partido entre dos celulares. Cada uno simula el partido completo desde su lado: el jugador 0 es siempre el de este celular.
// Cada celular manda sobre su jugador y sobre la pelota que le viene: pega sin demora y canta el pique. Cuando el golpe del otro
// llega por la red, la pelota se adelanta lo que tardo el mensaje; como la fisica es la misma, los dos ven el mismo vuelo.
import * as A from '../sim/arbitro';
import type { Lado } from '../sim/arbitro';
import { PASO, type Superficie, type Vec } from '../sim/pelota';
import type { NombreGolpe } from '../figura/golpes';
import type { Ficha } from '../juego/jugadores';
import { FIN, Partido, type Ajustes, type Salida } from '../juego/partido';

type Cobro = Exclude<A.Fallo, { tipo: 'sigue' }>;
/** Lo que un jugador cuenta de si mismo varias veces por segundo. */
interface Estado { k: 'e'; n: number; w: number; x: number; z: number; vx: number; vz: number; d: number; s: number; a: number; g?: NombreGolpe; c: number; v: number; ti: number; p?: Vec; ar?: boolean; l?: boolean }
export type Jugada = Estado
  | { k: 's'; n: number; w: number; x: number; z: number } | { k: 'a'; n: number; w: number }
  | { k: 'g'; n: number; w: number; p: Vec; v: Vec; q: Vec; go?: NombreGolpe; d: Salida }
  | { k: 'f'; n: number; f: Cobro; titulo?: string }
  | { k: 'r'; n: number; m: A.Marcador; seg: boolean };
/** Cada cuanto se manda el estado, cuanto se espera el golpe del otro y lo mas viejo que se adelanta un mensaje, en segundos. */
const CADA = 0.04, AGUANTA = 0.3, VIEJO = 0.4;
/** Entre dos personas el punto dura lo que en el circuito: afinado con tests/red (largo medio de los puntos). Estimado. */
export const DUELO = { error: 1.6, viene: 1 };
const voltea = <T>(p: [T, T]): [T, T] => [p[1], p[0]], cerca = (a: number, b: number, k: number) => a + (b - a) * k;
/** El mismo marcador visto desde la otra cancha. */
export const espejo = (m: A.Marcador): A.Marcador => ({ ...m, puntos: voltea(m.puntos), games: voltea(m.games), sets: voltea(m.sets), sacador: A.otro(m.sacador), primeroTB: A.otro(m.primeroTB), campo0: -m.campo0 as 1,
  cerrados: m.cerrados.map((c) => ({ games: voltea(c.games), tb: c.tb && voltea(c.tb) })), ganador: m.ganador === undefined ? undefined : A.otro(m.ganador) });

export class PartidoRed extends Partido {
  protected duelo = DUELO;
  /** Numero del saque que se juega: un mensaje de otro punto no se usa. */ private serie = 0;
  private llegando = false; private visto?: Estado & { t0: number }; private tEstado = -1; private clipAntes = 0;
  /** Momento en que el otro deberia pegar; la pelota lo espera ahi un instante. */ private toca?: number; private debe = 0; /** El otro ya pego y esta terminando el movimiento. */ private termina = false;
  /** Salto que dio la pelota al llegar un golpe: el dibujo lo reparte en unos cuadros. */ readonly corrige: Vec = { x: 0, y: 0, z: 0 };
  constructor(yo: Ficha, el: Ficha, sup: Superficie, formato: A.Formato, aj: Ajustes, saca: Lado, cerca: boolean, private ritmo: number, private enviar: (j: Jugada) => void, /** Reloj comun de los dos celulares, en segundos. */ private ahora: () => number, azar?: () => number) {
    super(yo, el, sup, formato, aj, [false, false], azar, saca);
    if (!cerca) this.marcador.campo0 = -1;
    this.prepararPunto(true); this.serie = 1; this.sucesos.length = 0;
  }
  private edad(w: number) { return Math.min(VIEJO, Math.max(0, this.ahora() - w)) * this.ritmo; }
  protected prepararPunto(colocar = false) { super.prepararPunto(colocar); this.serie++; this.visto = this.toca = undefined; this.debe = 0; this.termina = false; }

  // ---------- Lo mio, que se cuenta ----------
  paso() {
    super.paso(); const k = Math.exp(-14 * PASO), c = this.corrige; c.x *= k; c.y *= k; c.z *= k;
    if (this.t - this.tEstado < CADA) return; this.tEstado = this.t;
    const j = this.j[0], r = (x: number) => Math.round(x * 1000) / 1000;
    this.enviar({ k: 'e', n: this.serie, w: r(this.ahora()), x: r(j.x), z: r(j.z), vx: r(j.vx), vz: r(j.vz), d: r(j.desl), s: r(this.t - j.salto), a: r(j.aliento), g: j.golpe, c: r(j.clip), v: j.clip - this.clipAntes > PASO * 2 ? 1 : 0, ti: r(this.t - j.tImp), p: j.golpe && j.punto, ar: j.armado, l: j.lazo });
    this.clipAntes = j.clip;
  }
  protected pasoPrevio(baja: boolean) { if (this.sacador === 0) super.pasoPrevio(baja); else this.enMano(this.j[1]); }
  protected empezarSaque(s: Lado) { super.empezarSaque(s); if (s === 0) this.enviar({ k: 's', n: this.serie, w: this.ahora(), x: this.j[0].x, z: this.j[0].z }); }
  protected porAbajo(l: Lado) { super.porAbajo(l); if (l === 0) this.enviar({ k: 'a', n: this.serie, w: this.ahora() }); }
  protected ajeno(l: Lado) { return l === 1; }
  protected lanzada(l: Lado, p: Vec, o: { vel: Vec; giro: Vec }, d: Salida) {
    super.lanzada(l, p, o, d); this.toca = undefined; this.debe = 0; this.j[1].armado = false;
    if (l === 0) this.enviar({ k: 'g', n: this.serie, w: this.ahora(), p: { ...p }, v: o.vel, q: o.giro, go: this.j[0].golpe, d });
  }
  protected decidir(l: Lado, baja: boolean, sube: boolean) { if (l === 0) super.decidir(l, baja, sube); }

  // ---------- Quien canta ----------
  protected avisar(h: A.HechoJuego) {
    if (this.fase !== 'juego' && this.fase !== 'saque') return; const P = this.punto;
    if ((h.tipo === 'golpe' && h.quien === 1) || (h.tipo === 'saque' && this.sacador === 1)) { P.fase = h.tipo === 'saque' ? 'saque' : 'juego'; P.ultimo = 1; P.botes = 0; P.toques++; P.red = false; return; } // ya lo reviso su celular
    if (h.tipo === 'golpe' || h.tipo === 'saque' || P.ultimo === 1) super.avisar(h); else A.juzgar(P, h); // la mia la canta el que la recibe
  }
  protected fallar(f: Cobro, titulo?: string) {
    if (!this.llegando) this.enviar({ k: 'f', n: this.serie, f: f.tipo === 'punto' ? { ...f, para: A.otro(f.para) } : f, titulo });
    this.toca = undefined; super.fallar(f, titulo);
  }

  // ---------- Lo del otro, que llega ----------
  recibir(m: Jugada) {
    if (m.k === 'r') { this.repetir(espejo(m.m), m.seg, m.n); return; }
    if (m.k === 's' && this.fase === 'pausa' && m.n === this.serie + 1) this.siguiente(); // el otro ya paso al punto siguiente
    if (m.n !== this.serie) return; const j = this.j[1], t = this.t;
    if (m.k === 'e') { this.estado(m); return; }
    if (m.k === 'f') { if (this.fase === 'juego' || this.fase === 'saque') { this.llegando = true; this.fallar(m.f, m.titulo); this.llegando = false; } return; }
    const edad = this.edad(m.w), s = this.saque;
    if (m.k === 's') { if (this.fase !== 'previo' || this.sacador !== 1) return; j.x = m.x; j.z = m.z; this.empezarSaque(1); s.cargando = s.abajo = false; s.ini -= edad; s.imp -= edad; j.tImp = s.imp; return; }
    if (m.k === 'a') { if (this.fase !== 'saque' || this.sacador !== 1) return; this.porAbajo(1); s.imp -= edad; j.tImp = s.imp; return; }
    if (this.fase !== (m.d.saque ? 'saque' : 'juego')) return;
    const b = this.pelota.pos, a = { ...b };
    if (m.d.saque) { this.fase = 'juego'; this.tFase = t; j.irA = undefined; }
    j.golpe = m.go; j.punto = m.p; this.lanzada(1, m.p, { vel: m.v, giro: m.q }, m.d); j.tImp = t - edad; j.clip = edad; this.termina = true;
    for (let i = Math.round(edad / PASO); i > 0; i--) this.pasoPelota();
    if ((this.fase as string) === 'juego') this.predecir(this.punto.botes);
    const c = this.corrige; c.x = a.x - b.x; c.y = a.y - b.y; c.z = a.z - b.z;
  }
  private estado(m: Estado) {
    const j = this.j[1], t0 = this.t - this.edad(m.w); this.visto = { ...m, t0 }; j.salto = t0 - m.s; j.lazo = m.l;
    if (this.fase === 'saque' && this.sacador === 1) return; // el saque ya tiene su propio reloj
    if (this.termina && j.golpe && m.ti >= 0) return;
    if (!m.g || m.ti >= 0) { if (!m.g && j.golpe && j.clip < 0) j.golpe = undefined; this.toca = undefined; return; }
    this.termina = false; if (j.golpe !== m.g) { j.golpe = m.g; j.clip = m.c; }
    j.tImp = t0 - m.ti; j.punto = m.p; this.toca = m.ar && this.fase === 'juego' && this.ultimo === 0 ? j.tImp : undefined;
  }
  protected pasoPelota() {
    if (this.toca !== undefined && this.fase === 'juego' && this.t >= this.toca) { if (this.t < this.toca + AGUANTA) { this.debe++; return; } this.toca = undefined; }
    while (this.debe > 0) { this.debe--; super.pasoPelota(); }
    super.pasoPelota();
  }
  protected mover(l: Lado, dt: number) {
    if (l === 0) { super.mover(l, dt); return; }
    const j = this.j[1], m = this.visto, t = this.t;
    if (m) {
      const d = Math.min(0.25, t - m.t0), x = m.x + m.vx * d, z = m.z + m.vz * d, lejos = Math.hypot(x - j.x, z - j.z) > 2.5, k = lejos ? 1 : 1 - Math.exp(-14 * dt), q = 1 - Math.exp(-22 * dt);
      j.vx = cerca(j.vx, m.vx, q); j.vz = cerca(j.vz, m.vz, q); j.x = cerca(j.x + j.vx * dt, x, k); j.z = cerca(j.z + j.vz * dt, z, k);
      j.desl = cerca(j.desl, m.d, q); j.aliento = m.a;
    }
    if (!j.golpe) return;
    if (this.fase === 'saque' && this.sacador === 1) { j.clip = Math.min(t - j.tImp, 0); return; }
    if (this.termina) { j.clip = t - j.tImp; if (j.clip > FIN[j.golpe]) j.golpe = undefined; }
    else if (m) j.clip = Math.min(0, Math.max(j.clip, cerca(j.clip, m.c + m.v * Math.min(0.25, t - m.t0), 1 - Math.exp(-30 * dt))));
  }

  // ---------- Volver despues de un corte ----------
  /** El punto que se jugaba al cortarse se juega de nuevo. Lo pide quien creo la sala y manda su marcador. */
  reanudar() { this.enviar({ k: 'r', n: this.serie, m: this.marcador, seg: this.segundo }); this.repetir(this.marcador, this.segundo, this.serie); }
  private repetir(m: A.Marcador, seg: boolean, n: number) {
    this.marcador = structuredClone(m); this.segundo = seg; if (m.ganador !== undefined) { if (this.fase !== 'fin') { this.fase = 'fin'; this.sucesos.push({ tipo: 'fin' }); } return; }
    this.cambiar = false; this.prepararPunto(true); this.serie = n + 1;
  }
}
