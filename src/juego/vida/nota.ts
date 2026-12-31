import type { Atributos } from '../atributos';
import type { Stats } from '../stats';
import type { Caso } from './momentos';

/** La nota del partido, de 1 a 10. Mira como jugaste contra ese rival, no solo si ganaste. Las razones cuentan lo que el marcador no dice. */

export interface Datos {
  gane: boolean;
  /** Juegos de cada set, primero los tuyos. */
  sets: [number, number][];
  /** Tu chance de ganar antes de entrar, de 0 a 1. */
  chance: number;
  rival: string;
  /** Solo si se jugo en la cancha, y solo los puntos que jugaste tu. */
  stats?: [Stats, Stats];
  /** Solo en los momentos: cuanto movio cada uno tu chance. marca es como iban los juegos al empezarlo. */
  historia?: { caso: Caso; marca: string; cambio: number }[];
  /** Errores tuyos por lado, del Oido del plan. */
  errores?: { derecha: number; reves: number };
  /** Tus golpes y los del rival: sirven cuando el partido fue simulado. */
  notas?: Atributos; suyas?: Atributos;
  /** El golpe entrenado que mas puntos te dio. */
  luce?: { golpe: keyof Atributos; n: number };
  /** Tu saque mas rapido de la carrera, si fue en este partido. */
  record?: number;
  /** Las razones que ya se dijeron en la nota anterior. */
  dichas?: string[];
  /** Lo que ya te pidio tu entrenador la ultima vez. */
  pedido?: keyof Atributos;
}
export interface Nota { n: number; razones: { id: string; texto: string; bien: boolean }[]; /** Sin esto no hay nada que corregir. */ entrena?: keyof Atributos; porque: string }

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), u = (n: number, uno: string, varios: string) => (n === 1 ? `un ${uno}` : `${n || 'ningún'} ${n ? varios : uno}`);
/** Lee "6-4, 3-6, 7-5" con primero los juegos del que gano, como lo guarda la temporada. */
export const setsDe = (marcador: string, gane: boolean): [number, number][] => [...marcador.matchAll(/(\d+)-(\d+)/g)].map((x) => (gane ? [+x[1], +x[2]] : [+x[2], +x[1]]) as [number, number]);
/** Parte de los juegos que te tocaria ganar con esa chance. */
export const esperada = (chance: number, sets: number) => { const c = entre(chance, 0.02, 0.98); return 0.5 + (sets > 1 ? 0.052 : 0.072) * Math.log(c / (1 - c)); };
/** Con articulo, para decirlos en una frase. */
export const EL_GOLPE: Record<keyof Atributos, string> = { derecha: 'la derecha', reves: 'el revés', saque: 'el saque', resto: 'el resto', volea: 'la volea', slice: 'el slice', toque: 'el toque', piernas: 'las piernas', fondo: 'la resistencia', mente: 'la mente' };
const ENTRENADO: Record<keyof Atributos, string> = { derecha: 'La derecha que entrenaste te dio', reves: 'El revés que entrenaste te dio', saque: 'El saque que entrenaste te dio', resto: 'El resto que entrenaste te dio', volea: 'La volea que entrenaste te dio', slice: 'El slice que entrenaste te dio', toque: 'El toque que entrenaste te dio', piernas: 'Las piernas que entrenaste te dieron', fondo: 'La resistencia que entrenaste te dio', mente: 'La cabeza fría que entrenaste te dio' };
/** Un momento del partido, contado despues. */
const CUANDO: Record<Caso, (con: string) => string> = {
  remontada: () => 'después de salvar el punto de partido', partida: () => 'los primeros puntos', partidoMio: () => 'tu punto de partido', partidoSuyo: () => 'cuando te tenía a un punto', sacaPartido: () => 'sacando para el partido', restaPartido: () => 'cuando sacaba para ganarte', setMio: () => 'tu punto de set', setSuyo: () => 'cuando tenía punto de set',
  sacaSet: () => 'sacando para el set', restaSet: () => 'cuando sacaba para el set', desempate: () => 'el desempate', quiebre: (con) => `cuando pudiste quebrar${con}`, salvar: (con) => `cuando te podía quebrar${con}`, apretado: (con) => `ese juego apretado${con}`, puerta: (con) => `cuando se abrió la puerta${con}`, juego: (con) => `ese juego${con}`,
};
const LUCIO: Record<keyof Atributos, [gano: string, perdio: string]> = {
  derecha: ['Tu derecha mandó en la cancha', 'Te hizo daño con la derecha'], reves: ['Tu revés aguantó todo', 'Te cargó el revés todo el partido'], saque: ['Tu saque te sacó de apuros', 'Su saque te dejó sin respuesta'], resto: ['Le devolviste todo', 'Te devolvió todo'], volea: ['Arriba en la red ganaste tú', 'Arriba en la red te ganó'],
  slice: ['Tu slice lo sacó de ritmo', 'Su slice te sacó de ritmo'], toque: ['Tus dejadas lo hicieron correr', 'Sus dejadas te hicieron correr'], piernas: ['Llegaste a todas', 'Llegó a todas'], fondo: ['Los puntos largos fueron tuyos', 'Los puntos largos fueron suyos'], mente: ['En los puntos grandes estuviste firme', 'En los puntos grandes estuvo más firme'],
};

interface Razon { id: string; v: number; /** Cuanto entra en la nota. */ w: number; si: string; no: string }
export function nota(d: Datos): Nota {
  const [a, b] = d.sets.reduce(([x, y], s) => [x + s[0], y + s[1]], [0, 0]), sobra = (a + 1) / (a + b + 2) - esperada(d.chance, d.sets.length), dificil = d.chance < 0.33, R: Razon[] = [], pon = (id: string, v: number, w: number, si: string, no = '') => { R.push({ id, v, w, si, no }); };
  if (dificil && (d.gane || sobra > 0.05)) pon('favorito', d.gane ? 1.6 : 0.6, 0, d.gane ? `El favorito era ${d.rival}, y ganaste tú` : `${d.rival} era favorito y le costó`);
  if (d.stats) {
    const [m, e] = d.stats, n = Math.max(1, m.puntos + e.puntos), pocos = n < 30, W = m.winners, E = m.errores, seg = e.saques - e.primeros, g2 = seg - e.gana2, l = m.largos + m.medios, L = e.largos + e.medios, pri = m.primeros / Math.max(1, m.saques);
    if (W + E > 1) pon('tiros', entre(((W - E) / n + 0.06) * 4.5, -1.4, 1.4), 0.5, W ? `Pegaste ${u(W, 'winner', 'winners')} ${E ? `y fallaste ${E === 1 ? 'una sola' : E}` : 'sin fallar ninguna'}` : `Fallaste ${E} y nada más`, W ? `Fallaste ${E} y pegaste ${u(W, 'winner', 'winners')}` : `Fallaste ${E} y no pegaste winners`);
    if (m.saques > 5) pon('primero', entre((pri - 0.8) * 2.2, -0.9, 0.36), 0.5, m.primeros === m.saques ? `Metiste los ${m.saques} primeros saques` : `Tu primer saque entró ${m.primeros} de ${m.saques} veces`, `Tu primer saque entró solo ${m.primeros} de ${m.saques} veces`);
    if (m.dobles > (pocos ? 0 : 1)) pon('dobles', -entre((m.dobles / n) * 9, 0.3, 1), 0.5, '', m.dobles > 1 ? `Regalaste ${m.dobles} dobles faltas` : 'Una doble falta en un punto que pesaba'); if (m.aces > (pocos ? 0 : 1)) pon('aces', entre((m.aces / n) * 8, 0.3, 1), 0.5, m.aces > 1 ? `Metiste ${m.aces} aces` : 'Metiste un ace cuando apretaba');
    if (m.chances) pon('quiebres', entre((m.quiebres / m.chances - 0.4) * 1.8, -0.8, 0.9) * (m.chances > 1 ? 1 : 0.55), 0.5, m.chances === 1 ? 'Tuviste una para quebrar y la metiste' : `Tuviste ${m.chances} para quebrar y metiste ${m.quiebres === m.chances ? 'todas' : m.quiebres}`, m.chances === 1 ? 'Tuviste una para quebrar y se te fue' : `Tuviste ${m.chances} para quebrar y ${m.quiebres ? `entró${m.quiebres > 1 ? 'ron' : ''} ${m.quiebres > 1 ? m.quiebres : 'una'}` : 'no entró ninguna'}`);
    if (e.chances > 1) pon('salva', entre((1 - e.quiebres / e.chances - 0.55) * 1.8, -0.8, 0.9), 0.5, e.quiebres ? `Salvaste ${e.chances - e.quiebres} de ${e.chances} puntos de quiebre` : `Salvaste los ${e.chances} puntos de quiebre`, e.quiebres === e.chances ? `Te quebró las ${e.chances} veces que pudo` : `Te quebró ${e.quiebres} de las ${e.chances} veces que pudo`);
    if (m.red > 2) pon('red', entre((m.redGana / m.red - 0.55) * 1.5, -0.7, 0.7), 0.4, `Subiste ${m.red} veces y ganaste ${m.redGana === m.red ? 'todas' : m.redGana}`, `Subiste ${m.red} veces y ganaste ${m.redGana || 'ninguna'}`.replace(/ganaste 1$/, 'ganaste una'));
    if (seg > 2) pon('segundo', entre((g2 / seg - 0.5) * 1.5, -0.6, 0.7), 0.4, `A su segundo saque le ganaste ${g2 === seg ? 'siempre' : `${g2} de ${seg}`}`, 'Su segundo saque quedaba para pegarle');
    if (l + L > 4) pon('largos', entre((l / (l + L) - 0.5) * 2, -0.8, 0.8), 0.4, `De ${l + L} puntos largos ganaste ${l === l + L ? 'todos' : l}`, `De ${l + L} puntos largos ganaste ${l || 'ninguno'}`.replace(/ganaste 1$/, 'ganaste uno'));
  } else if (d.notas && d.suyas) {
    const k = (Object.keys(LUCIO) as (keyof Atributos)[]).sort((x, y) => (d.notas![y] - d.suyas![y]) * PESA[y] - (d.notas![x] - d.suyas![x]) * PESA[x]), dos = d.gane ? k.slice(0, 2) : k.slice(-2).reverse(); dos.forEach((g, i) => pon(`fue-${g}`, d.gane ? 0.5 - i * 0.1 : -0.5 + i * 0.1, 0, LUCIO[g][0], LUCIO[g][1]));
  }
  if (d.luce?.n) pon('entreno', 0.9 + d.luce.n * 0.1, 0, `${ENTRENADO[d.luce.golpe]} ${d.luce.n === 1 ? 'un punto' : `${d.luce.n} puntos`}`); if (d.record) pon('record', 1, 0, `Tu saque más rápido hasta hoy: ${d.record} km/h`);
  const h = d.historia ?? [], dif = h.map((x) => { const [p, q] = x.marca.split('-').map(Number); return { m: x.marca, d: p - q }; }), baja = [...dif].sort((x, y) => x.d - y.d)[0];
  if (d.gane && baja?.d < -1) pon('vuelta', 1.4, 0.4, `Ibas ${baja.m} y lo diste vuelta`); else if (!d.gane && dif.some((x) => x.d > 1)) pon('fue', -1.1, 0.3, '', `Ibas ${[...dif].sort((x, y) => y.d - x.d)[0].m} arriba y se te fue`);
  if (h.some((x) => x.caso === 'remontada')) pon('vivo', d.gane ? 1.7 : 0.9, 0.3, d.gane ? 'Salvaste un punto de partido y ganaste igual' : 'Salvaste un punto de partido y siguió el partido');
  if (h.length > 1) { const o = [...h].sort((x, y) => y.cambio - x.cambio), x = o[0], y = o.at(-1)!, di = (q: (typeof h)[number]) => CUANDO[q.caso](q.marca === '0-0' ? '' : `, con ${q.marca}`); if (d.gane ? x.cambio > 0.08 : y.cambio > -0.08) pon('mejor', entre(x.cambio * 3, 0, 0.8), 0, `Lo mejor: ${di(x)}`); else if (!d.gane) pon('peor', entre(y.cambio * 3, -0.8, 0), 0, '', `Lo que más dolió: ${di(y)}`); }

  // Ganar suma poco: pesa mas cuantos puntos te llevaste y como les pegaste. En los momentos se gana y se pierde por mas, asi que ahi cada punto vale menos.
  const t = d.stats?.[0].puntos ?? 0, T = t + (d.stats?.[1].puntos ?? 0), parte = (t + 3) / (T + 6) - 0.5, x = 6.35 + (d.gane ? 0.35 + (1 - d.chance) * 0.7 : -0.35 - d.chance * 0.7) + (d.stats ? parte * (d.historia ? 4.2 : 9) + sobra * 1.5 : sobra * 5) + R.reduce((s, r) => s + r.v * r.w, 0), n = Math.round(entre(x > 9 ? 10 - Math.exp(9 - x) : x < 3 ? 3 - 1.6 * (1 - Math.exp((x - 3) / 1.6)) : x, 1, 10) * 10) / 10;
  const hay = R.filter((r) => (r.v > 0 ? r.si : r.no) && Math.abs(r.v) > 0.2).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)), nuevas = hay.filter((r) => !d.dichas?.includes(r.id)), van = nuevas.length > 1 ? nuevas : [...nuevas, ...hay.filter((r) => !nuevas.includes(r))], tres = van.slice(0, 3);
  // Nunca tres retos seguidos: si algo hiciste bien, se dice. Y si ganaste con algo que corregir, tambien.
  if (tres.length === 3 && tres.every((r) => r.v < 0)) { const y = van.find((r) => r.v > 0); if (y) tres[2] = y; } else if (tres.length === 3 && n < 8 && tres.every((r) => r.v > 0)) { const y = van.find((r) => r.v < -0.3); if (y) tres[2] = y; }
  return { n, razones: tres.sort((p, q) => (d.gane ? q.v - p.v : 0)).map((r) => ({ id: r.id, texto: r.v > 0 ? r.si : r.no, bien: r.v > 0 })), ...entrenarQue(d) };
}
const FLOJO: Record<keyof Atributos, string> = { derecha: 'La derecha es la que más te suma', reves: 'Te van a buscar el revés', saque: 'Con mejor saque sufres menos', resto: 'Te falta quebrar más', volea: 'Arriba en la red estás flojo', slice: 'Un buen slice te saca de apuros', toque: 'Te falta mano para la dejada', piernas: 'Hay pelotas a las que no llegas', fondo: 'En los puntos largos te falta aire', mente: 'Los puntos grandes se te escapan' };
const BIEN = ['Así se juega. No toques nada', 'Hoy no te corrijo nada', 'Redondo. Guárdate este partido', 'Eso es lo que venimos trabajando', 'Me voy tranquilo a dormir', 'Se vio fácil, y no lo era', 'Así quiero que juegues siempre', 'Nada que decir. La comida la pago yo', 'Muy bien. Agua, comida y a la cama', 'Hoy hiciste mi trabajo', 'Si juegas así, yo solo miro', 'Bien. Que no se te suba a la cabeza'];
export const PESA: Record<keyof Atributos, number> = { derecha: 1, reves: 1, saque: 0.9, resto: 0.9, volea: 0.5, slice: 0.4, toque: 0.35, piernas: 0.8, fondo: 0.8, mente: 0.8 };
/** Que conviene entrenar despues de este partido, y por que. Si ganaste y no hay nada que corregir, no pide nada. */
export function entrenarQue(d: Datos): { entrena?: keyof Atributos; porque: string } {
  const o: [keyof Atributos, number, string][] = [];
  if (d.stats) {
    const [m, e] = d.stats, n = m.puntos + e.puntos, pri = m.primeros / Math.max(1, m.saques), l = m.largos + m.medios, L = e.largos + e.medios, seg = e.saques - e.primeros, g2 = seg - e.gana2;
    if (m.saques > 5 && pri < 0.52) o.push(['saque', (0.6 - pri) * 4, `Tu primer saque entró ${m.primeros} de ${m.saques}`]); if (m.dobles > 1) o.push(['saque', 0.25 + (m.dobles / n) * 3, `Hiciste ${m.dobles} dobles faltas`]);
    if (d.errores) for (const k of ['derecha', 'reves'] as const) if (d.errores[k] > 2) o.push([k, (d.errores[k] / Math.max(8, n)) * 2.6, `Fallaste ${d.errores[k]} ${k === 'reves' ? 'reveses' : 'derechas'}`]);
    if (l + L > 5 && l / (l + L) < 0.42) o.push(['fondo', (0.5 - l / (l + L)) * 2.2, `Perdiste ${L} de ${l + L} puntos largos`]); if (m.chances > 2 && m.quiebres / m.chances < 0.34) o.push(['mente', 0.3 + (0.34 - m.quiebres / m.chances), `Tuviste ${m.chances} para quebrar y ${m.quiebres ? 'entró una' : 'ninguna entró'}`]);
    if (m.red > 2 && m.redGana / m.red < 0.5) o.push(['volea', (0.6 - m.redGana / m.red) * 1.2, `Subiste ${m.red} veces y ganaste ${m.redGana || 'ninguna'}`.replace(/ganaste 1$/, 'ganaste una')]); if (seg > 3 && g2 / seg < 0.42) o.push(['resto', (0.55 - g2 / seg) * 1.6, 'A su segundo saque no le hiciste daño']);
  }
  for (const q of o) q[1] *= (q[0] === d.pedido ? 0.6 : 1) * (q[0] === 'derecha' ? 0.8 : 1);
  const x = o.sort((p, q) => q[1] - p[1])[0]; if (x && x[1] > (d.gane ? 0.45 : 0.12)) return { entrena: x[0], porque: x[2] };
  const c = d.sets.flat().reduce((s, q) => s * 7 + q, Math.round(d.chance * 100) + (d.stats ? d.stats[0].puntos * 3 + d.stats[1].puntos : 0)); if (d.gane) return { porque: BIEN[c % BIEN.length] };
  const k = d.notas ? (Object.keys(PESA) as (keyof Atributos)[]).sort((p, q) => (99 - d.notas![q]) * PESA[q] - (99 - d.notas![p]) * PESA[p])[c % 2] : 'fondo'; return { entrena: k, porque: FLOJO[k] };
}
/** Lo que pide tu entrenador, segun si juegas de nuevo manana o te vas a la casa. */
export const pideEntrenar = (k: keyof Atributos, sigue: boolean, i: number) => { const g = EL_GOLPE[k], l = sigue ? [`Para el próximo, ojo con ${g}`, `Mañana cuida ${g}`, `Que no te busquen por ahí: ${g}`] : [`Toca entrenar ${g}`, `Esta semana le damos a eso: ${g}`, `Ya sabes lo que viene: ${g}`]; return `${l[i % 3].replace(/ a eso: el /, ' al ').replace(/ a eso: la /, ' a la ').replace(/ a eso: las /, ' a las ')}.`; };
