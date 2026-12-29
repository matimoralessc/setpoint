// Practica: una maquina tira pelotas del golpe elegido. Usa la misma fisica y los mismos
// golpes del partido; solo cambia quien manda la pelota y como se cuenta.
import * as A from '../sim/arbitro';
import type { Lado } from '../sim/arbitro';
import { LARGO_MEDIO } from '../sim/medidas';
import type { Superficie } from '../sim/pelota';
import { contactoMundo, type NombreGolpe } from '../figura/golpes';
import type { Ficha } from './jugadores';
import { Partido, type Ajustes, type Jugador } from './partido';
import { resolver, type Pedido } from './tiro';

export type Ejercicio = 'drive' | 'reves' | 'topspin' | 'cortado' | 'dejada' | 'globo' | 'volea' | 'smash' | 'saque';
export const EJERCICIOS: [Ejercicio, string][] = [['drive', 'Drive'], ['reves', 'Revés'], ['topspin', 'Topspin'], ['cortado', 'Slice'], ['dejada', 'Dejada'], ['globo', 'Globo'], ['volea', 'Volea'], ['smash', 'Smash'], ['saque', 'Saque']];
/** Como se hace cada golpe con un solo boton. */
export const COMO: Record<Ejercicio, string> = {
  drive: 'Mantén la pelota cuando pasa la red y suelta en verde', reves: 'Mantén la pelota cuando pasa la red y suelta en verde',
  topspin: 'Desliza la pelota a la derecha y suelta en verde', cortado: 'Desliza la pelota a la izquierda y suelta en verde', dejada: 'Desliza la pelota hacia abajo y suelta en verde', globo: 'Desliza la pelota hacia arriba y suelta en verde',
  volea: 'Mantén la pelota antes de que llegue a la red y suelta en verde', smash: 'Mantén la pelota cuando empieza a bajar y suelta en verde', saque: 'Mantén la pelota y suelta en verde. Apunta con la palanca',
};
export const MAQUINA = { x: 0, y: 1.05, z: -11.3 };
const RAPIDEZ = { facil: 18, medio: 20, dificil: 23 };

export class Practica extends Partido {
  ejercicio!: Ejercicio;
  cuenta = { tiros: 0, adentro: 0, justos: 0, racha: 0 };
  private red = false; private saques = 0;
  constructor(f: Ficha, sup: Superficie, aj: Ajustes, ejercicio: Ejercicio, azar?: () => number) {
    super(f, f, sup, { games: 6, sets: 1 }, aj, [false, true], azar, 0);
    this.elegirEjercicio(ejercicio);
  }
  elegirEjercicio(e: Ejercicio) {
    this.ejercicio = e; this.cuenta = { tiros: 0, adentro: 0, justos: 0, racha: 0 }; this.saques = 0;
    this.prepararPunto(true);
  }
  get conMaquina() { return this.ejercicio !== 'saque'; }
  override get enLaMano() { return !this.conMaquina && super.enLaMano; }
  protected override duraPausa() { return 1.1; }
  protected override siguiente() { this.prepararPunto(); }

  protected override lugares() {
    if (!this.ejercicio || !this.conMaquina) return super.lugares();
    const z = this.ejercicio === 'volea' ? 3.7 : this.ejercicio === 'smash' ? 4.6 : this.ejercicio === 'dejada' ? 9.6 : LARGO_MEDIO + 0.9;
    return [{ x: 0, z }, { x: 9.6, z: -17 }]; // el segundo cuerpo no se usa: queda lejos y no se dibuja
  }
  protected override prepararPunto(colocar = false) {
    if (!this.ejercicio) { super.prepararPunto(colocar); return; } // llamada del constructor base
    this.marcador.sacador = this.conMaquina ? 1 : 0;
    this.marcador.puntos = [this.saques % 2, 0]; // alterna el lado del saque
    this.segundo = false; this.red = false;
    super.prepararPunto(colocar);
    this.espera = 0.8;
    const o = this.j[1]; o.x = 9.6; o.z = -17; o.vx = o.vz = 0; o.golpe = undefined;
  }
  protected override enMano(j: Jugador) {
    super.enMano(j); if (this.conMaquina) Object.assign(this.pelota.pos, MAQUINA);
  }
  protected override pasoPrevio(baja: boolean) {
    if (!this.conMaquina) { super.pasoPrevio(baja); return; }
    this.enMano(this.j[1]);
    const e = this.t - this.tFase, y = this.j[0], l = this.lugares()[0];
    if (e < this.espera || (e < 3 && Math.hypot(y.x - l.x, y.z - l.z) > 0.8)) return;
    this.tirar();
  }
  private tirar() {
    const f = this.j[0].f, v = RAPIDEZ[this.aj.nivel] * this.aj.rapidez, volea = this.ejercicio === 'volea';
    if (this.ejercicio === 'smash') { this.lanzar({ x: (this.azar() - 0.5) * 2.4, z: 7.2 + this.azar() * 0.8, rapidez: 12, efecto: -20, margen: 0.3, elev: 0.98 }); return; }
    const corta = this.ejercicio === 'dejada' ? 2.2 : 0, mixto = this.ejercicio === 'topspin' || this.ejercicio === 'cortado' || this.ejercicio === 'globo' || this.ejercicio === 'dejada';
    // El lado sale del mismo punto de contacto del golpe, asi un zurdo recibe al reves.
    const g: NombreGolpe = this.ejercicio === 'reves' ? (f.reves === 1 ? 'reves1' : 'reves2') : 'drive';
    const lado = volea || mixto ? (this.azar() < 0.5 ? -1 : 1) : Math.sign(contactoMundo(f, g, -1).x);
    const x = lado * (volea ? 0.5 + this.azar() * 1.6 : 0.7 + this.azar() * 1.1), z = volea ? 7.4 : 7.8 - corta + this.azar() * 1.4;
    this.lanzar({ x, z, rapidez: corta ? v * 0.86 : v, efecto: volea ? 40 : 120, margen: volea ? 0.3 : 0.6 });
  }
  private lanzar(q: Pedido) {
    const r = resolver(MAQUINA, q);
    this.fase = 'juego'; this.tFase = this.t; this.golpes = 1; this.j[0].irA = undefined;
    this.pegar(1, { ...MAQUINA }, r, q.efecto, 0, 0, 0.5, 1, false);
    this.j[0].salto = this.t - 0.05; // el split step acompana la salida de la pelota
  }
  protected override opciones(j: Jugador, alta: boolean, aire: boolean): NombreGolpe[] {
    const o = super.opciones(j, alta, aire);
    if (this.ejercicio === 'volea') return aire && !alta ? o : [];
    if (this.ejercicio === 'smash') return alta ? ['smash'] : [];
    return alta || aire ? [] : this.ejercicio === 'drive' ? [o[0]] : this.ejercicio === 'reves' ? [o[1]] : o;
  }
  protected override decidir(l: Lado, baja: boolean, sube: boolean) { if (l === 0) super.decidir(l, baja, sube); }
  protected override mover(l: Lado, dt: number) { if (l === 0) super.mover(l, dt); }

  private hecho = ''; // para cuando la pelota da el bote, el jugador ya termino el gesto
  protected override pegar(...a: Parameters<Partido['pegar']>) { if (a[0] === 0) this.hecho = this.j[0].golpe ?? ''; super.pegar(...a); }

  /** En vez del umpire del partido: solo importa si el tiro propio entro. */
  protected override avisar(h: A.HechoJuego) {
    if (this.fase !== 'juego' && this.fase !== 'saque') return;
    if (h.tipo === 'red') { if (this.ultimo === 0) this.red = true; return; }
    if (h.tipo === 'cuerpo') { this.cerrar(false, 'Te tocó la pelota'); return; }
    if (h.tipo !== 'bote') return;
    if (this.ultimo === 1) { if (++this.punto.botes >= 2) this.cerrar(false, 'Se te pasó'); return; }
    const pasa = h.z * this.campo(0) < 0;
    if (!pasa) { this.cerrar(false, this.red ? 'A la red' : 'No pasó la red'); return; }
    if (this.conMaquina) { const ok = A.dentroSingles(h.x, h.z), mal = ok ? this.falta(Math.abs(h.z)) : ''; this.cerrar(ok && !mal, ok ? mal || 'Adentro' : 'Fuera', h); return; }
    const ok = A.dentroSaque(h.x, h.z, this.punto.signoX, -this.campo(0));
    if (ok && this.red) { this.cerrar(undefined, 'Let'); return; }
    this.cerrar(ok, ok ? 'Adentro' : 'Fuera', h);
  }
  /** El golpe entro, pero no era el que se practica o no quedo donde sirve. */
  private falta(z: number) {
    const g = this.hecho, e = this.ejercicio;
    if (e === 'cortado') return g.startsWith('cortado') ? '' : 'Desliza a la izquierda';
    if (e === 'topspin') return this.j[0].gesto === 'topspin' ? '' : 'Desliza a la derecha';
    if (e === 'dejada') return !g.startsWith('dejada') ? 'Desliza hacia abajo' : z > 5 ? 'Quedó larga' : '';
    if (e === 'globo') return !g.startsWith('globo') ? 'Desliza hacia arriba' : z < 7 ? 'Quedó corto' : '';
    return '';
  }
  private cerrar(ok: boolean | undefined, texto: string, b?: { x: number; z: number }) {
    const c = this.cuenta;
    if (ok !== undefined) { c.tiros++; if (ok) { c.adentro++; c.racha++; } else c.racha = 0; if (!this.conMaquina) this.saques++; }
    this.fase = 'pausa'; this.tFase = this.t;
    const j = this.j[0]; j.plan = undefined; j.armado = false; j.irA = undefined; if (j.golpe && this.t < j.tImp - 0.05) j.golpe = undefined;
    this.sucesos.push({ tipo: 'practica', ok, texto, x: b?.x, z: b?.z });
  }
}
