import { NOMBRE_ATR, type Atributos } from '../atributos';
import type { Carrera } from '../carrera';
import { ESTADOS } from './estados';

/**
 * Lo que se siente en la cancha, de -1 a 1 por golpe: lo que subiste hace poco y como vienes hoy. Un golpe que se siente 0,4 gana unos tres puntos mas de cada cien.
 * No entra al simular, donde bastan los golpes, y se va gastando solo: a los meses lo entrenado ya es tu tenis de siempre.
 */
export const SIENTE = { subiste: 1, estado: 3, animo: 0.3, tope: 0.8, /** La derecha se usa mas que nada y ya pesaba. */ derecha: 0.65, /** Lo que se acostumbra cada semana. */ olvida: 0.03 };
const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), CLAVES = Object.keys(NOMBRE_ATR) as (keyof Atributos)[];

/** Los golpes a los que ya te acostumbraste. */
const huella = (c: Carrera) => (c.vida!.huella ??= { ...c.notas });
/** Pasan las semanas y lo que subiste se hace costumbre. */
export function acostumbrar(c: Carrera, semanas: number) { if (!c.vida) return; const h = huella(c), k = 1 - (1 - SIENTE.olvida) ** semanas; for (const g of CLAVES) h[g] = Math.round((h[g] + (c.notas[g] - h[g]) * k) * 100) / 100; }
export function tacto(c?: Carrera): Partial<Atributos> | undefined {
  const v = c?.vida; if (!c || !v) return; const h = huella(c), o: Partial<Atributos> = {};
  for (const g of CLAVES) { let x = ((c.notas[g] - h[g]) / 25) * SIENTE.subiste + (g === 'mente' ? ((v.animo - 55) / 45) * SIENTE.animo : 0); for (const { id } of v.estados) x += ((ESTADOS[id]?.da[g] ?? 0) / 25) * SIENTE.estado; if (g === 'derecha') x *= SIENTE.derecha; if (x) o[g] = Math.round(entre(x, -SIENTE.tope, SIENTE.tope) * 1000) / 1000; }
  return o;
}

/** Los golpes que hoy andan finos porque los entrenaste. */
export const afinados = (c?: Carrera) => (c?.vida?.estados ?? []).filter((x) => x.id in NOMBRE_ATR).map((x) => x.id as keyof Atributos);
/** El cartel al entrar a la cancha: como vienes hoy. Van a lo mas dos cosas, primero lo que mas pesa. */
export function comoVienes(c?: Carrera): { titulo: string; detalle: string } | undefined {
  const pesa = (id: string) => Object.values(ESTADOS[id].da).reduce((s, x) => s + Math.abs(x), 0), l = (c?.vida?.estados ?? []).filter((x) => ESTADOS[x.id]).sort((a, b) => pesa(b.id) - pesa(a.id)).map((x) => ESTADOS[x.id]); if (!l.length) return;
  return l.length === 1 ? { titulo: l[0].nombre, detalle: l[0].cancha } : { titulo: l[0].nombre, detalle: `${l[0].cancha}. ${l[1].nombre}` };
}
const LUCE: Record<keyof Atributos, string> = { derecha: 'Esa derecha la entrenaste', reves: 'Ese revés lo entrenaste', saque: 'Ese saque lo entrenaste', resto: 'Ese resto lo entrenaste', volea: 'Esa volea la entrenaste', slice: 'Esa cortada la entrenaste', toque: 'Esa mano la entrenaste', piernas: 'Esas piernas las entrenaste', fondo: 'Ese aire lo entrenaste', mente: 'Esa cabeza fría la entrenaste' };
/** Un punto ganado. golpe es el ultimo tuyo y golpes cuantos tuvo el punto. */
export interface Ganado { golpe: string; saca: boolean; golpes: number; resta: boolean; grande: boolean }
const VE: Record<keyof Atributos, (g: Ganado) => boolean> = {
  derecha: (g) => !g.saca && g.golpe === 'drive', reves: (g) => /^reves|^willy/.test(g.golpe), saque: (g) => g.saca, volea: (g) => /^volea|^smash/.test(g.golpe), slice: (g) => !g.saca && /^cortado/.test(g.golpe), toque: (g) => /^dejada|^globo/.test(g.golpe),
  resto: (g) => g.resta && g.golpes < 4, piernas: (g) => g.golpes > 5, fondo: (g) => g.golpes > 7, mente: (g) => g.grande,
};
/** La primera vez que un golpe afinado te gana un punto, se dice. Saca ese golpe de la lista. */
export function luce(l: (keyof Atributos)[], g: Ganado) { const i = l.findIndex((k) => VE[k](g)); return i < 0 ? undefined : LUCE[l.splice(i, 1)[0]]; }
