// Todo lo que pasa entre dos personas fuera de la cancha: presentarse, acordar el partido, partir juntos, pausar, volver y revancha.
import type { Opciones } from '../ui/ui';
import type { Jugada } from './partidoRed';
import { Sala, type Problema } from './sala';

/** Con quien juega cada uno y como va vestido. */
export interface Quien { id: string; ropa: string; raqueta: string }
/** Lo que manda quien creo la sala: los dos juegan con las mismas reglas. */
export type Trato = Pick<Opciones, 'sup' | 'luz' | 'formato' | 'ayuda' | 'rapidez' | 'carrera' | 'ritmo'> & { saca: 0 | 1 };
type Mensaje = Jugada | { k: 'hola'; v: string; q: Quien } | { k: 'va'; t: Trato } | { k: 'listo' | 'pausa' | 'sigue' | 'revancha' | 'adios' };
export interface Con {
  /** Arma la cancha y los jugadores. El partido parte recien cuando los dos terminaron. */ armar(t: Trato, el: Quien): Promise<void>; parte(): void; jugada(j: Jugada): void;
  /** Se detiene o sigue, y por que. */ alto(por?: 'pausa' | 'corte'): void; vuelve(): void; revancha(): void; adios(): void; problema(p: Problema | 'version'): void; codigo(c: string): void;
}
const DEL_PARTIDO = new Set(['e', 's', 'a', 'g', 'f', 'r']);

export class Encuentro {
  readonly sala: Sala; private el?: Quien; private mio = false; private suyo = false; private pide = [false, false]; private saca: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
  /** Hay partido armado: si se corta, se retoma. */ jugando = false; private pausaMia = false; private pausaSuya = false;
  constructor(c: string, private version: string, yo: Quien, private reglas: () => Omit<Trato, 'saca'>, private con: Con) {
    const s = (this.sala = new Sala(c)); s.alProblema = (p) => con.problema(p); s.alEntrar = () => { if (!this.jugando) con.codigo(s.codigo); };
    s.alJuntar = () => { if (!this.jugando) { this.di({ k: 'hola', v: version, q: yo }); return; } if (this.pausaMia) this.di({ k: 'pausa' }); con.vuelve(); this.revisa(); };
    s.alSolo = () => { this.pausaSuya = false; if (this.jugando) con.alto('corte'); else con.codigo(s.codigo); };
    s.alMensaje = (m) => this.llega(m as Mensaje);
  }
  /** Quien creo la sala parte cerca de la camara, para que los dos vean lados distintos de la misma cancha. */
  get cerca() { return this.sala.lado === 0; }
  di(m: Mensaje) { this.sala.enviar(m); }
  private llega(m: Mensaje) {
    if (DEL_PARTIDO.has(m.k)) { if (this.jugando) this.con.jugada(m as Jugada); return; }
    if (m.k === 'hola') { if (m.v !== this.version) { this.sala.cerrar(); this.con.problema('version'); return; } this.el = m.q; if (this.sala.lado === 0) this.propone(); }
    else if (m.k === 'va') void this.arma(m.t);
    else if (m.k === 'listo') { this.suyo = true; this.parte(); }
    else if (m.k === 'pausa') { this.pausaSuya = true; this.revisa(); }
    else if (m.k === 'sigue') { this.pausaSuya = false; this.revisa(); }
    else if (m.k === 'revancha') { this.pide[1] = true; this.con.revancha(); this.otra(); }
    else if (m.k === 'adios') { this.sala.cerrar(); this.con.adios(); }
  }
  private propone() { const t: Trato = { ...this.reglas(), saca: this.saca }; this.saca = this.saca ? 0 : 1; this.di({ k: 'va', t }); void this.arma(t); }
  private async arma(t: Trato) {
    if (!this.el) return; this.mio = this.suyo = this.pausaMia = this.pausaSuya = false; this.pide = [false, false]; this.jugando = true;
    await this.con.armar(this.sala.lado ? { ...t, saca: t.saca ? 0 : 1 } : t, this.el); this.mio = true; this.di({ k: 'listo' }); this.parte();
  }
  private parte() { if (this.mio && this.suyo) this.con.parte(); }
  pausa(si: boolean) { if (this.pausaMia === si) return; this.pausaMia = si; this.di({ k: si ? 'pausa' : 'sigue' }); this.revisa(); }
  /** El partido corre solo si nadie esta en pausa y los dos estan conectados. */
  private revisa() { if (this.pausaMia) return; if (!this.sala.junto) this.con.alto('corte'); else this.con.alto(this.pausaSuya ? 'pausa' : undefined); }
  quiereRevancha() { this.pide[0] = true; this.di({ k: 'revancha' }); this.otra(); }
  private otra() { if (this.pide[0] && this.pide[1] && this.sala.lado === 0) this.propone(); }
  salir() { this.di({ k: 'adios' }); this.sala.cerrar(); }
}
