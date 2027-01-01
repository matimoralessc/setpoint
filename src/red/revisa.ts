/** Todo lo que llega del otro teléfono pasa por aquí antes de usarse. Puede venir de un programa modificado: se copian solo los datos que el juego conoce y lo demás se bota. */
import { FIN } from '../juego/partido';
import { nuevasStats, type Stats } from '../juego/stats';
import { RAQUETA, ROPA } from '../juego/equipo';
import { ficha } from '../juego/jugadores';
import type { Vec } from '../sim/pelota';
import type { Marcador, Motivo } from '../sim/arbitro';
import { limpiaMarcador, limpiaNombre, limpiaQuien, type Medio } from './amigos';
import type { Mensaje, Quien, Trato } from './encuentro';

const num = (x: unknown, tope = 1e7) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(-tope, Math.min(tope, x)) : 0), ent = (x: unknown, tope?: number) => Math.round(num(x, tope));
const uno = <T>(x: unknown, l: readonly T[], si: T = l[0]) => (l.includes(x as T) ? (x as T) : si), quiza = <T>(x: unknown, f: (x: unknown) => T) => (x === undefined || x === null ? undefined : f(x));
const vec = (v: any): Vec => ({ x: num(v?.x, 1e4), y: num(v?.y, 1e4), z: num(v?.z, 1e4) }), entre = (x: unknown, a: number, b: number) => Math.max(a, Math.min(b, num(x)));
const golpe = (x: unknown) => (typeof x === 'string' && Object.hasOwn(FIN, x) ? (x as keyof typeof FIN) : undefined);
const MOTIVOS: Motivo[] = ['Winner', 'Ace', 'Doble bote', 'Fuera', 'A la red', 'Doble falta', 'Volea antes de la red', 'Tocó la red', 'Tocó al jugador', 'Falta de pie', 'No pasó la red', 'Devolvió sin bote', 'Castigo'];
const dicho = (x: unknown) => (typeof x === 'string' ? x.replace(/[^\p{L}\p{N} .,]/gu, '').slice(0, 40) || undefined : undefined), lugar = (f: any) => ({ x: quiza(f.x, (x) => num(x, 1e4)), z: quiza(f.z, (x) => num(x, 1e4)) });
const fallo = (f: any) => (f?.tipo === 'let' ? { tipo: 'let' as const } : f?.tipo === 'falta' ? { tipo: 'falta' as const, motivo: uno(f.motivo, ['Falta', 'Red', 'Falta de pie'] as const), ...lugar(f) } : f?.tipo === 'punto' ? { tipo: 'punto' as const, para: f.para ? (1 as const) : (0 as const), motivo: uno(f.motivo, MOTIVOS), ...lugar(f) } : undefined);
const cuenta = (s: any) => Object.fromEntries(Object.keys(nuevasStats()).map((k) => [k, num(s?.[k])])) as unknown as Stats;
const marcador = (m: any): Marcador => ({ ...limpiaMarcador({ puntos: m.puntos, games: m.games, sets: m.sets, cerrados: m.cerrados, sacador: m.sacador, primeroTB: m.primeroTB, campo0: m.campo0, ganador: m.ganador ?? undefined } as Marcador), formato: { games: uno(m.formato?.games, [4, 6]), sets: uno(m.formato?.sets, [1, 2]) }, tiebreak: m.tiebreak === true });
const trato = (t: any): Trato | undefined => (/^[\w-]{12,40}$/.test(String(t?.id)) ? { id: String(t.id), sup: uno(t.sup, ['arcilla', 'pasto', 'dura']), luz: uno(t.luz, ['auto', 'dia', 'atardecer', 'noche', 'nublado']), formato: uno(t.formato, ['4x1', '6x1', '6x2']), ayuda: uno(t.ayuda, ['media', 'baja', 'alta']), rapidez: entre(t.rapidez, 0.7, 1.3), carrera: entre(t.carrera, 0.7, 1.3), ritmo: entre(t.ritmo, 0.6, 1.2), saca: t.saca ? 1 : 0 } : undefined);
const medio = (x: any): Medio | undefined => { const t = trato(x?.t); return t && x.m ? { t, m: marcador(x.m), seg: !!x.seg, s: [cuenta(x.s?.[0]), cuenta(x.s?.[1])] } : undefined; };
const quien = (q: any): Quien => limpiaQuien({ id: ficha(String(q?.id)).id, ropa: uno(q?.ropa, ROPA.map((r) => r.id)), raqueta: uno(q?.raqueta, RAQUETA.map((r) => r.id)), n: limpiaNombre(q?.n), p: q?.p });

/** El mensaje ya revisado, o nada si no se entiende. */
export function revisa(m: any): Mensaje | undefined {
  try {
    const b = { n: ent(m.n), w: num(m.w) };
    switch (m.k) {
      case 'e': return { k: 'e', ...b, x: num(m.x, 1e3), z: num(m.z, 1e3), vx: num(m.vx, 1e3), vz: num(m.vz, 1e3), d: num(m.d, 1e3), s: num(m.s), a: entre(m.a, 0, 1), g: golpe(m.g), c: num(m.c), v: m.v ? 1 : 0, ti: num(m.ti), p: quiza(m.p, vec), ar: !!m.ar, l: !!m.l };
      case 's': return { k: 's', ...b, x: num(m.x, 1e3), z: num(m.z, 1e3) };
      case 'a': return { k: 'a', ...b };
      case 'g': return { k: 'g', ...b, p: vec(m.p), v: vec(m.v), q: vec(m.q), go: golpe(m.go), d: { fuerza: entre(m.d.fuerza, 0, 2), calidad: entre(m.d.calidad, 0, 1), saque: !!m.d.saque, tipoSaque: quiza(m.d.tipoSaque, (x) => uno(x, ['plano', 'cortado', 'liftado', 'abajo'] as const)), kmh: Math.abs(ent(m.d.kmh, 400)), pica: quiza(m.d.pica, (x) => num(x, 1e3)), muere: quiza(m.d.muere, (x) => num(x, 1e3)) } };
      case 'f': { const f = fallo(m.f); return f && { k: 'f', n: b.n, f, titulo: dicho(m.titulo) }; }
      case 'r': return { k: 'r', n: b.n, m: marcador(m.m), seg: !!m.seg };
      case 'hola': return { k: 'hola', v: String(m.v).slice(0, 80), q: quien(m.q), en: medio(m.en) };
      case 'va': { const t = trato(m.t); return t && { k: 'va', t, en: medio(m.en) }; }
      case 'di': return { k: 'di', f: ent(m.f, 99) };
      case 'listo': case 'pausa': case 'sigue': case 'revancha': case 'adios': return { k: m.k };
    }
  } catch { } return undefined;
}
