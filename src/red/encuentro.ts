import type { Opciones } from '../ui/ui';
import type { Jugada } from './partidoRed';
import { FRASES, jugados, limpiaMarcador, limpiaQuien, nuevaId, type Medio } from './amigos';
import { espejo } from './partidoRed';
import { revisa } from './revisa';
import { Sala, type Problema } from './sala';

export interface Quien { id: string; ropa: string; raqueta: string; /** Cómo se llama la persona y su número, para el historial. */ n: string; p: string }
export type Trato = Pick<Opciones, 'sup' | 'luz' | 'formato' | 'ayuda' | 'rapidez' | 'carrera' | 'ritmo'> & { saca: 0 | 1; /** El número del partido, igual en los dos teléfonos. */ id: string };
export type Mensaje = Jugada | { k: 'hola'; v: string; q: Quien; en?: Medio } | { k: 'va'; t: Trato; en?: Medio } | { k: 'di'; f: number } | { k: 'listo' | 'pausa' | 'sigue' | 'revancha' | 'adios' };
export interface Con {
  /** sirve: si dice que no, ya se acordó otro partido y este no hay que armarlo. */
  armar(t: Trato, el: Quien, sirve: () => boolean, en?: Medio): Promise<void>; /** El partido que tiene a medias o en la pantalla, si hay. */ medio(): Medio | undefined; dice(f: string): void; parte(): void; jugada(j: Jugada): void;
  alto(por?: 'pausa' | 'corte'): void; vuelve(): void; revancha(): void; adios(): void; problema(p: Problema | 'version'): void; codigo(c: string): void;
}
/** El mismo partido visto desde el otro lado. */
const alReves = (x: Medio): Medio => ({ t: { ...x.t, saca: x.t.saca ? 0 : 1 }, m: espejo(limpiaMarcador(x.m)), seg: !!x.seg, s: [x.s[1], x.s[0]] });
const DEL_PARTIDO = new Set(['e', 's', 'a', 'g', 'f', 'r']);

export class Encuentro {
  readonly sala: Sala; private el?: Quien; private suEn?: Medio; private tDice = 0; private tOye = 0; private mio = false; private suyo = false; private pide = [false, false]; private saca: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
  /** Ya empezaron los dos. Si la conexión se corta antes, hay que saludarse de nuevo: puede haberse perdido el aviso de uno solo. */
  private partio = false; private vez = 0;
  jugando = false; private pausaMia = false; private pausaSuya = false;
  constructor(c: string, private version: string, private yo: Quien, private reglas: () => Omit<Trato, 'saca' | 'id'>, private con: Con, lugar?: string) {
    const s = (this.sala = new Sala(c, lugar)); s.alProblema = (p) => con.problema(p); s.alEntrar = () => { if (!this.jugando) con.codigo(s.codigo); };
    s.alJuntar = () => { if (!this.partio) { this.saluda(); return; } if (this.pausaMia) this.di({ k: 'pausa' }); con.vuelve(); this.revisa(); };
    s.alSolo = () => { this.pausaSuya = false; if (this.jugando) con.alto('corte'); else con.codigo(s.codigo); };
    s.alMensaje = (x) => { const m = revisa(x); if (m) this.llega(m); };
  }
  get cerca() { return this.sala.lado === 0; }
  private saluda() { this.di({ k: 'hola', v: this.version, q: this.yo, en: this.con.medio() }); }
  di(m: Mensaje) { this.sala.enviar(m); }
  private llega(m: Mensaje) {
    if (DEL_PARTIDO.has(m.k)) { if (this.jugando) this.con.jugada(m as Jugada); return; }
    if (m.k === 'hola') { if (m.v !== this.version) { this.sala.cerrar(); this.con.problema('version'); return; } this.el = limpiaQuien(m.q); this.suEn = m.en && alReves(m.en); if (this.partio) { this.partio = false; this.saluda(); } if (this.sala.lado === 0) this.propone(); }
    else if (m.k === 'va') void this.arma({ ...m.t, saca: m.t.saca ? 0 : 1 }, m.en && alReves(m.en));
    else if (m.k === 'di') { const a = Date.now(), f = FRASES[m.f]; if (f && a - this.tOye > 900) { this.tOye = a; this.con.dice(f); } }
    else if (m.k === 'listo') { this.suyo = true; this.parte(); }
    else if (m.k === 'pausa') { this.pausaSuya = true; this.revisa(); }
    else if (m.k === 'sigue') { this.pausaSuya = false; this.revisa(); }
    else if (m.k === 'revancha') { this.pide[1] = true; this.con.revancha(); this.otra(); }
    else if (m.k === 'adios') { this.sala.cerrar(); this.con.adios(); }
  }
  /** Si los dos traen el mismo partido, siguen desde donde iba más avanzado. Si no, parte uno nuevo. */
  private propone(otro = false) {
    const a = otro ? undefined : this.con.medio(), b = this.suEn, en = a && b && a.t.id === b.t.id ? (jugados(b) > jugados(a) ? b : a) : undefined; this.suEn = undefined;
    const t: Trato = en ? en.t : { ...this.reglas(), saca: this.saca, id: nuevaId() }; if (!en) this.saca = this.saca ? 0 : 1; this.di({ k: 'va', t, en }); void this.arma(t, en);
  }
  private async arma(t: Trato, en?: Medio) {
    if (!this.el) return; this.mio = this.suyo = this.pausaMia = this.pausaSuya = false; this.pide = [false, false]; this.jugando = true; this.partio = false; const vez = ++this.vez;
    await this.con.armar(t, this.el, () => vez === this.vez, en); if (vez !== this.vez) return; this.mio = true; this.di({ k: 'listo' }); this.parte();
  }
  private parte() { if (this.mio && this.suyo) { this.partio = true; this.con.parte(); } }
  pausa(si: boolean) { if (this.pausaMia === si) return; this.pausaMia = si; this.di({ k: si ? 'pausa' : 'sigue' }); this.revisa(); }
  private revisa() { if (this.pausaMia) return; if (!this.sala.junto) this.con.alto('corte'); else this.con.alto(this.pausaSuya ? 'pausa' : undefined); }
  quiereRevancha() { this.pide[0] = true; this.di({ k: 'revancha' }); this.otra(); }
  private otra() { if (this.pide[0] && this.pide[1] && this.sala.lado === 0) this.propone(true); }
  /** Devuelve la frase si alcanzó a salir. */
  dice(f: number) { const a = Date.now(); if (!this.sala.junto || a - this.tDice < 1200) return undefined; this.tDice = a; this.di({ k: 'di', f }); return FRASES[f]; }
  salir() { this.di({ k: 'adios' }); this.sala.cerrar(); }
}
