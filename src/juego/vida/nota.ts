import type { Atributos } from '../atributos';
import type { Stats } from '../stats';

/** La nota del partido, de 1 a 10. Mira como jugaste contra ese rival, no solo si ganaste. */

export interface Datos {
  gane: boolean;
  /** Juegos de cada set, primero los tuyos. */
  sets: [number, number][];
  /** Tu chance de ganar antes de entrar, de 0 a 1. */
  chance: number;
  rival: string;
  /** Solo si se jugo en la cancha. */
  stats?: [Stats, Stats];
  /** Solo en los momentos: cuanto movio cada uno tu chance. */
  historia?: { titulo: string; marca: string; cambio: number }[];
  plan?: { texto: string; cumplida: boolean };
  /** Errores tuyos por lado, del Oido del plan. */
  errores?: { derecha: number; reves: number };
  /** Tus golpes, para proponer que entrenar cuando el partido fue simulado. */
  notas?: Atributos;
}
export interface Nota { n: number; titulo: string; razones: { texto: string; bien: boolean }[]; entrena: keyof Atributos; porque: string }

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Lee "6-4, 3-6, 7-5" con primero los juegos del que gano, como lo guarda la temporada. */
export const setsDe = (marcador: string, gane: boolean): [number, number][] => [...marcador.matchAll(/(\d+)-(\d+)/g)].map((x) => (gane ? [+x[1], +x[2]] : [+x[2], +x[1]]) as [number, number]);
/** Parte de los juegos que te tocaria ganar con esa chance. */
export const esperada = (chance: number, sets: number) => { const c = entre(chance, 0.02, 0.98); return 0.5 + (sets > 1 ? 0.052 : 0.072) * Math.log(c / (1 - c)); };

interface Razon { v: number; si: string; no: string }
export function nota(d: Datos): Nota {
  const [a, b] = d.sets.reduce(([x, y], s) => [x + s[0], y + s[1]], [0, 0]), parte = (a + 1) / (a + b + 2), espera = esperada(d.chance, d.sets.length), facil = d.chance > 0.7, dificil = d.chance < 0.3, R: Razon[] = [], ajustado = Math.abs(a - b) < 3;
  R.push({ v: entre((parte - espera) * 9, -3.2, 3.2), si: d.gane ? (dificil ? `Le ganaste a ${d.rival}, que era favorito` : ajustado ? `Partido apretado y te lo quedaste` : `Le ganaste a ${d.rival} con claridad`) : `Le peleaste ${a} juegos a ${d.rival}, que era favorito`, no: d.gane ? 'Ganaste, pero le regalaste muchos juegos' : facil ? `Contra ${d.rival} tenías que ganar` : ajustado ? `Se te fue por poco, ${a} a ${b} en juegos` : `${d.rival} te sacó mucha ventaja` });
  R.push({ v: (d.gane ? 1 - d.chance : -d.chance), si: 'Supiste cerrar el partido', no: 'Se te escapó el partido' });
  if (d.stats) {
    const [m, e] = d.stats, n = Math.max(1, m.puntos + e.puntos), pri = m.primeros / Math.max(1, m.saques), sal = m.winners + e.errores - m.errores - e.winners, seg = e.saques - e.primeros, g2 = (seg - e.gana2) / Math.max(1, seg);
    R.push({ v: entre(((m.winners - m.errores) / n) * 6, -1, 1), si: `${m.winners} winners y ${m.errores} errores`, no: `${m.errores} errores y solo ${m.winners} winners` });
    if (m.saques > 5) R.push({ v: entre((pri - 0.6) * 4, -0.7, 0.7), si: `Metiste el ${Math.round(pri * 100)} % de los primeros saques`, no: `Entró solo el ${Math.round(pri * 100)} % de tu primer saque` });
    if (m.dobles > 1) R.push({ v: -Math.min(0.8, (m.dobles / n) * 9), si: '', no: `${m.dobles} dobles faltas` }); if (m.aces > 1) R.push({ v: Math.min(0.6, (m.aces / n) * 6), si: `${m.aces} aces`, no: '' });
    if (m.chances) R.push({ v: entre((m.quiebres / m.chances - 0.38) * 1.6, -0.7, 0.7), si: `Quebraste ${m.quiebres} de ${m.chances} veces que pudiste`, no: `Tuviste ${m.chances} para quebrar y entraron ${m.quiebres}` });
    if (e.chances > 1) R.push({ v: entre((1 - e.quiebres / e.chances - 0.6) * 1.4, -0.6, 0.6), si: `Salvaste ${e.chances - e.quiebres} de ${e.chances} puntos de quiebre`, no: `Te quebró ${e.quiebres} de ${e.chances} veces` });
    if (m.red > 2) R.push({ v: entre((m.redGana / m.red - 0.55) * 1.2, -0.5, 0.5), si: `Ganaste ${m.redGana} de ${m.red} en la red`, no: `En la red ganaste solo ${m.redGana} de ${m.red}` });
    if (seg > 3) R.push({ v: entre((g2 - 0.48) * 1.5, -0.5, 0.5), si: `Le ganaste ${seg - e.gana2} de ${seg} con su segundo saque`, no: `No le hiciste daño a su segundo saque` }); void sal;
  }
  const h = d.historia?.length ? [...d.historia].sort((x, y) => y.cambio - x.cambio) : undefined; if (h) { const t = h.reduce((s, x) => s + x.cambio, 0); R.push({ v: entre(t * 0.9, -0.8, 0.8), si: `Tu mejor momento: ${h[0].titulo.toLowerCase()}, ${h[0].marca}`, no: `Lo que más dolió: ${h.at(-1)!.titulo.toLowerCase()}, ${h.at(-1)!.marca}` }); }
  if (d.plan) R.push({ v: d.plan.cumplida ? 0.4 : -0.05, si: `Cumpliste el plan: ${d.plan.texto.toLowerCase()}`, no: `Quedó pendiente el plan: ${d.plan.texto.toLowerCase()}` });
  const x = R.reduce((s, r, i) => s + r.v * (i < 2 ? 1 : 0.6), 0), n = Math.round(entre(6.6 + (x > 0 ? 3.2 * Math.tanh(x / 3) : 3.8 * Math.tanh(x / 3.6)), 1, 10) * 10) / 10;
  const van = R.filter((r) => (r.v > 0 ? r.si : r.no)).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)), tres = van.slice(0, 3); if (tres.length === 3 && tres.every((r) => r.v < 0)) { const y = van.find((r) => r.v > 0); if (y) tres[2] = y; }
  const e = entrenarQue(d); return { n, titulo: n >= 9 ? 'Partidazo' : n >= 8 ? 'Muy buen partido' : n >= 7 ? 'Buen partido' : n >= 6 ? 'Cumpliste' : n >= 5 ? 'Partido flojo' : 'Un mal día', razones: tres.map((r) => ({ texto: r.v > 0 ? r.si : r.no, bien: r.v > 0 })), ...e };
}
const FLOJO: Record<keyof Atributos, string> = { derecha: 'La derecha es la que más te suma', reves: 'Te van a buscar el revés', saque: 'Con mejor saque sufres menos', resto: 'Te falta quebrar más', volea: 'Arriba en la red estás flojo', slice: 'La cortada te saca de apuros', toque: 'Te falta mano para la dejada', piernas: 'Hay pelotas a las que no llegas', fondo: 'En los puntos largos te quedas sin aire', mente: 'Los puntos grandes se te escapan' };
const PESA: Record<keyof Atributos, number> = { derecha: 1, reves: 1, saque: 0.9, resto: 0.9, volea: 0.5, slice: 0.4, toque: 0.35, piernas: 0.8, fondo: 0.8, mente: 0.8 };
/** Que conviene entrenar despues de este partido, y por que. */
export function entrenarQue(d: Datos): { entrena: keyof Atributos; porque: string } {
  const o: [keyof Atributos, number, string][] = [];
  if (d.stats) {
    const [m, e] = d.stats, pri = m.primeros / Math.max(1, m.saques), l = m.largos + m.medios, L = e.largos + e.medios, seg = e.saques - e.primeros;
    if (m.saques > 7 && pri < 0.55) o.push(['saque', (0.6 - pri) * 4, `Entró solo el ${Math.round(pri * 100)} % de tu primer saque`]); if (m.dobles > 2) o.push(['saque', 0.2 + m.dobles / 12, `Hiciste ${m.dobles} dobles faltas`]);
    if (d.errores) for (const k of ['derecha', 'reves'] as const) if (d.errores[k] > 2) o.push([k, d.errores[k] / Math.max(6, m.puntos + e.puntos) * 3, `Fallaste ${d.errores[k]} ${k === 'reves' ? 'reveses' : 'derechas'}`]);
    if (l + L > 5 && l / (l + L) < 0.42) o.push(['fondo', (0.5 - l / (l + L)) * 2.2, `Perdiste ${L} de ${l + L} puntos largos`]); if (m.chances > 2 && m.quiebres / m.chances < 0.34) o.push(['mente', 0.3 + (0.34 - m.quiebres / m.chances), `Tuviste ${m.chances} para quebrar y entraron ${m.quiebres}`]);
    if (m.red > 2 && m.redGana / m.red < 0.5) o.push(['volea', (0.6 - m.redGana / m.red) * 1.2, `En la red ganaste ${m.redGana} de ${m.red}`]); if (seg > 4 && (seg - e.gana2) / seg < 0.42) o.push(['resto', (0.55 - (seg - e.gana2) / seg) * 1.6, `Le ganaste solo ${seg - e.gana2} de ${seg} con su segundo saque`]);
  }
  const x = o.sort((p, q) => q[1] - p[1])[0]; if (x && x[1] > 0.12) return { entrena: x[0], porque: x[2] };
  const k = d.notas ? (Object.keys(PESA) as (keyof Atributos)[]).sort((p, q) => (99 - d.notas![q]) * PESA[q] - (99 - d.notas![p]) * PESA[p])[0] : d.gane ? 'derecha' : 'fondo'; return { entrena: k, porque: FLOJO[k] };
}
