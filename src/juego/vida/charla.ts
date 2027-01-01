import type { Partido } from '../partido';
import type { Ficha } from '../jugadores';
import type { Oido } from './plan';

/** La conversacion del cambio de lado. Solo cuando algo se repite de verdad, y maximo dos veces por partido. */

type Estilo = Ficha['estilo'];
/** mio y suyo: lo que cambia del estilo, de -1 a 1. aire: aliento al tiro. juegos: cuanto dura. */
export interface Cambio { mio?: Partial<Estilo>; suyo?: Partial<Estilo>; aire?: number; juegos: number }
export interface Dicho { id: string; t: string; detalle: string; da: Cambio }
export interface Conversacion { id: string; dice: string; opciones: [Dicho, Dicho]; segundos: number }
interface Mira { p: Partido; o: Oido }
interface Patron { id: string; /** 0 si no se nota. Mas alto, mas claro. */ ve: (m: Mira) => number; dice: (m: Mira) => string; opciones: [Dicho, Dicho] }

const pc = (a: number, b: number) => Math.round((100 * a) / Math.max(1, b));
export const PATRONES: Patron[] = [
  { id: 'saqueIgual', ve: ({ o }) => { const u = o.saques.slice(-7), a = u.filter((x) => x > 0).length, t = u.filter((x) => x < 0).length; return u.length > 5 && Math.max(a, t) >= u.length - 1 ? 0.9 : 0; }, dice: ({ o }) => `Sacas siempre ${o.saques.slice(-7).filter((x) => x > 0).length > 3 ? 'abierto' : 'a la T'}. Ya te espera ahí.`, opciones: [{ id: 'variar', t: 'Voy a variar', detalle: 'Le cuesta más leerte', da: { suyo: { seguridad: -0.1 }, juegos: 3 } }, { id: 'fuerte', t: 'Mismo lado, más fuerte', detalle: 'Pegas más fuerte', da: { mio: { potencia: 0.1 }, juegos: 3 } }] },
  { id: 'errorReves', ve: ({ o }) => (o.errores.reves > 3 && o.errores.reves > 2 * o.errores.derecha ? 0.6 + o.errores.reves / 20 : 0), dice: ({ o }) => `Llevas ${o.errores.reves} errores de revés. Te lo está buscando.`, opciones: [{ id: 'cubrir', t: 'Cubrirlo con la derecha', detalle: 'Corres más, fallas menos', da: { mio: { piernas: 0.12, seguridad: 0.06 }, aire: -0.05, juegos: 3 } }, { id: 'margen', t: 'Darle más altura', detalle: 'Más margen, menos fuerza', da: { mio: { seguridad: 0.14, potencia: -0.05 }, juegos: 3 } }] },
  { id: 'errorDerecha', ve: ({ o }) => (o.errores.derecha > 4 && o.errores.derecha > 2 * o.errores.reves ? 0.55 + o.errores.derecha / 25 : 0), dice: ({ o }) => `Van ${o.errores.derecha} errores de derecha. Estás apurado.`, opciones: [{ id: 'margen', t: 'Bajar un cambio', detalle: 'Más margen, menos fuerza', da: { mio: { seguridad: 0.14, potencia: -0.05 }, juegos: 3 } }, { id: 'soltar', t: 'Soltar el brazo', detalle: 'Pegas más fuerte', da: { mio: { potencia: 0.1 }, juegos: 3 } }] },
  { id: 'suSaque', ve: ({ o }) => { const u = o.suyos.slice(-9), n = u.filter((x) => x > 0).length; return u.length > 6 && (n >= u.length - 1 || n < 2) ? 0.8 : 0; }, dice: ({ o }) => { const u = o.suyos.slice(-9), n = u.filter((x) => x > 0).length; return n > u.length / 2 ? `Te saca al revés ${n} de ${u.length}.` : `Te saca a la derecha ${u.length - n} de ${u.length}.`; }, opciones: [{ id: 'esperar', t: 'Esperarlo ahí', detalle: 'Llegas más cómodo', da: { mio: { seguridad: 0.1 }, juegos: 3 } }, { id: 'meterse', t: 'Meterme en la cancha', detalle: 'Lo apuras, falla más', da: { suyo: { seguridad: -0.1 }, juegos: 3 } }] },
  { id: 'largosPierdo', ve: ({ p: { stats: [a, b] } }) => { const n = a.largos + b.largos + a.medios + b.medios, k = a.largos + a.medios; return n > 6 && k / n < 0.36 ? 0.75 : 0; }, dice: ({ p: { stats: [a, b] } }) => `Los puntos largos son de él: ${b.largos + b.medios} de ${a.largos + a.medios + b.largos + b.medios}.`, opciones: [{ id: 'antes', t: 'Terminar antes', detalle: 'Pegas más fuerte', da: { mio: { potencia: 0.1 }, juegos: 3 } }, { id: 'aguantar', t: 'Aguantarle', detalle: 'Recuperas aire y llegas más', da: { mio: { piernas: 0.1 }, aire: 0.12, juegos: 3 } }] },
  { id: 'largosGano', ve: ({ p: { stats: [a, b] } }) => { const n = a.largos + b.largos + a.medios + b.medios, k = a.largos + a.medios; return n > 6 && k / n > 0.66 ? 0.6 : 0; }, dice: ({ p: { stats: [a, b] } }) => `Los puntos largos son tuyos: ${a.largos + a.medios} de ${a.largos + a.medios + b.largos + b.medios}.`, opciones: [{ id: 'mover', t: 'Moverlo más', detalle: 'Se cansa y falla más', da: { suyo: { seguridad: -0.08, piernas: -0.08 }, juegos: 3 } }, { id: 'aire', t: 'Guardar aire', detalle: 'Recuperas aliento', da: { aire: 0.2, juegos: 1 } }] },
  { id: 'primero', ve: ({ p: { stats: [a] } }) => (a.saques > 11 && a.primeros / a.saques < 0.48 ? 0.85 : 0), dice: ({ p: { stats: [a] } }) => `Entra solo el ${pc(a.primeros, a.saques)} % de tu primer saque.`, opciones: [{ id: 'suave', t: 'Sacar más suave', detalle: 'Más margen, menos fuerza', da: { mio: { seguridad: 0.14, potencia: -0.06 }, juegos: 3 } }, { id: 'igual', t: 'Seguir fuerte', detalle: 'Pegas más fuerte', da: { mio: { potencia: 0.08 }, juegos: 3 } }] },
  { id: 'segundo', ve: ({ p: { stats: [, b] } }) => { const n = b.saques - b.primeros, g = n - b.gana2; return n > 5 && g / n > 0.6 ? 0.7 : 0; }, dice: ({ p: { stats: [, b] } }) => `Le ganas ${b.saques - b.primeros - b.gana2} de ${b.saques - b.primeros} con su segundo saque.`, opciones: [{ id: 'apurar', t: 'Apurarlo más', detalle: 'Falla más', da: { suyo: { seguridad: -0.1 }, juegos: 3 } }, { id: 'seguro', t: 'Seguir así, seguro', detalle: 'Más margen para ti', da: { mio: { seguridad: 0.1 }, juegos: 3 } }] },
  { id: 'red', ve: ({ p: { stats: [, b] } }) => (b.red > 3 && b.redGana / b.red > 0.66 ? 0.8 : 0), dice: ({ p: { stats: [, b] } }) => `Sube y te gana: ${b.redGana} de ${b.red} en la red.`, opciones: [{ id: 'bajas', t: 'Tirarle a los pies', detalle: 'La volea le queda incómoda', da: { suyo: { seguridad: -0.1 }, juegos: 3 } }, { id: 'atras', t: 'Clavarlo atrás', detalle: 'Pegas más hondo y fuerte', da: { mio: { potencia: 0.1 }, juegos: 3 } }] },
  { id: 'aire', ve: ({ p }) => (p.j[0].aliento < 0.5 ? 0.95 - p.j[0].aliento / 2 : 0), dice: () => 'Vienes con la lengua afuera.', opciones: [{ id: 'respirar', t: 'Respirar', detalle: 'Recuperas aire, pegas más suave', da: { aire: 0.25, mio: { potencia: -0.05 }, juegos: 2 } }, { id: 'corto', t: 'Acortar los puntos', detalle: 'Pegas más fuerte', da: { mio: { potencia: 0.1 }, juegos: 2 } }] },
  { id: 'racha', ve: ({ o }) => (o.racha < -5 ? 0.9 : 0), dice: ({ o }) => `Van ${-o.racha} puntos seguidos de él. Cortemos esto.`, opciones: [{ id: 'calma', t: 'Bajar el ritmo', detalle: 'Más margen y más aire', da: { mio: { seguridad: 0.1 }, aire: 0.1, juegos: 2 } }, { id: 'golpe', t: 'Salir a pegar', detalle: 'Pegas más fuerte', da: { mio: { potencia: 0.12 }, juegos: 2 } }] },
];

const suma = (e: Estilo, d: Partial<Estilo>, signo: number): Estilo => { const o = { ...e }; for (const k of Object.keys(d) as (keyof Estilo)[]) o[k] = Math.min(1.1, Math.max(0.1, o[k] + signo * d[k]!)); return o; };
export class Charla {
  /** Cuantas van. El tope es dos por partido. */
  van = 0; private dichos: string[] = []; private activos: { da: Cambio; hasta: number; antes: [Estilo, Estilo] }[] = []; private abierta?: Conversacion;
  constructor(private p: Partido, private o: Oido) {}
  private get juego() { const m = this.p.marcador; return m.games[0] + m.games[1] + m.cerrados.reduce((s, x) => s + x.games[0] + x.games[1], 0); }
  /** Se llama en cada cambio de lado. Devuelve la conversacion, o nada si no hay de que hablar. */
  cambio(): Conversacion | undefined {
    this.vencer(); if (this.van > 1 || this.p.marcador.ganador !== undefined || this.p.j[0].auto) return; const m = { p: this.p, o: this.o }, x = PATRONES.filter((q) => !this.dichos.includes(q.id)).map((q) => ({ q, v: q.ve(m) })).filter((q) => q.v > 0).sort((a, b) => b.v - a.v)[0]; if (!x) return;
    this.van++; this.dichos.push(x.q.id); return (this.abierta = { id: x.q.id, dice: x.q.dice(m), opciones: x.q.opciones, segundos: 6 });
  }
  /** Lo que eligio. Sin respuesta no cambia nada. */
  responde(id?: string) { const o = this.abierta?.opciones.find((x) => x.id === id); this.abierta = undefined; if (!o) return; const [a, b] = this.p.j; this.activos.push({ da: o.da, hasta: this.juego + o.da.juegos, antes: [a.f.estilo, b.f.estilo] }); this.poner(o.da, 1); if (o.da.aire) a.aliento = Math.min(1, Math.max(0.2, a.aliento + o.da.aire)); return o; }
  private poner(d: Cambio, signo: number) { const [a, b] = this.p.j; if (d.mio) a.f = { ...a.f, estilo: suma(a.f.estilo, d.mio, signo) }; if (d.suyo) b.f = { ...b.f, estilo: suma(b.f.estilo, d.suyo, signo) }; }
  /** Quita lo que ya cumplio sus juegos. Se puede llamar en cada turno. */
  vencer() { const j = this.juego; this.activos = this.activos.filter((x) => { if (j < x.hasta) return true; this.poner(x.da, -1); return false; }); }
}
