import { CATEGORIA, POR, type Categoria } from '../calendario';
import { nivelCarrera } from '../carrera';
import { suerteDe } from '../nivel';
import { chance, rival, SEMANAS, torneo, type Temporada } from '../tour';
import { gira, mil } from './prensa';
import type { Carta, Efecto } from './tipos';
import { aplicar, contar, type Aviso, type Meta, type Vida } from './vida';

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mas = (x: number) => Math.max(0, x), logit = (p: number) => { const q = entre(p, 0.001, 0.999); return Math.log(q / (1 - q)); };
export const NIVEL_META = ['Segura', 'Exigente', 'Locura'];
/** Cuantas veces se cumple cada una si juegas parejo, o sea, si ganas lo que tu nivel dice. */
export const CUMPLE = [0.75, 0.4, 0.12];

/* De donde salen los numeros: la computadora vivio mas de 1500 anos de carrera con todo tipo de jugadores, y se anoto como partio y como termino cada uno.
   Se mira tu ranking, tu nivel y tu edad. Cada fila dice hasta donde se llega con 75, 40 y 12 % de probabilidad. */
const MEJOR = [[3.66, 0.66, 0.39, -0.71, -0.31, -0.56, -0.04, -0.21, 0.23], [2.86, 0.33, 0.82, -0.93, -0.12, -0.76, 0.03, -0.14, 0.19], [2.09, 0, 1.01, -0.82, 0.08, -1.05, 0.15, -0.01, 0.28]];
const FIN = [[3.45, 0.17, 0.67, -0.87, 0.2, -0.86, 0.08, -0.11, 0.6], [2.59, -0.05, 1.1, -1.07, 0.24, -1, 0.12, -0.18, 0.47], [1.86, -0.29, 1.26, -0.89, 0.24, -1.17, 0.2, -0.06, 0.51]];
const GANA = [[23.22, -6.31, 7.99, 3.98, -3.28, 15.82, -1.37, 1.12, -8.96], [31.04, -6.27, 5.47, 6.32, -4.28, 16.93, -1.5, 3.13, -8.31], [34.95, -9.08, 7.29, 4.68, -1.51, 16.17, -1.23, 3.37, -8.12]];
const TITULOS = [0.15, -0.15, 0.38, 0.81, -0.48, 0.87, 0, -0.16, -0.41];
const RONDA: Partial<Record<Categoria, [peso: number[], corte: number[]]>> = {
  slam: [[0.28, -1.14, -0.07, -0.16, 2.94, -0.25, -0.92, -0.76], [-4.59, -3.37, -2.1, -0.63, 0.55]],
  mil: [[-0.08, -1.11, -1.05, -0.11, 3.47, 0.16, 0.39, -1.17], [-3.47, -2.32, -1.27, -0.05, 1.11]],
  quinientos: [[0.32, -2.02, 0.87, 1.73, 3.43, 0.19, -0.15, -1.08], [-1.36, -0.23, 0.75, 1.8, 2.56]],
  doscientos: [[-1.11, 0.49, -0.98, 1.66, 3.24, 0.26, -0.14, -1.45], [-1.14, 0.03, 1.33, 2.69, 4.09]],
};
const mira = (q: number, nivel: number, edad: number) => { const l = Math.log(Math.min(q, 2400)) - 4.4; return [1, l, mas(l + 1.2), mas(l), mas(l - 0.9), nivel - 0.6, (nivel - 0.6) * l, mas(22 - edad) / 4, mas(edad - 31) / 5]; };
const punto = (w: number[], x: number[]) => w.reduce((s, a, i) => s + a * x[i], 0);
/** Que tan probable es llegar a y, si se sabe a donde se llega con 75, 40 y 12 %. sube: 1 si mas es mejor, -1 si menos es mejor. */
function curva(w: number[][], x: number[], y: number, sube: 1 | -1) {
  const a = punto(w[0], x), b = Math.max(0.05, sube * (punto(w[1], x) - a)), c = Math.max(b + 0.05, sube * (punto(w[2], x) - a)), d = sube * (y - a), [A, B, C] = CUMPLE.map(logit); return 1 / (1 + Math.exp(-(d < b ? A + ((B - A) * d) / b : B + ((C - B) * (d - b)) / (c - b))));
}
const alMenos = (k: number, m: number) => { let s = 0, p = Math.exp(-m); for (let i = 0; i < k; i++) { s += p; p *= m / (i + 1); } return 1 - s; };

/** Cuanto ganas por sobre lo que tu nivel dice, en los partidos que juegas tu. Con eso las metas se acomodan a tu mano: quien gana casi todo recibe metas mas altas. */
const mano = (v: Vida) => 0.7 * entre((v.hechos.mano ?? 0) / 10, -0.8, 1.6);
const hoy = (e: Temporada) => e.c!.vida!.puesto, yoSoy = (e: Temporada, q = hoy(e)) => mira(q, nivelCarrera(e.c!) + mano(e.c!.vida!), e.c!.edad);
const PUESTOS = [1, 2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 170, 200, 230, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000, 1200, 1500, 2000], PARTIDOS = [3, 5, 8, 10, 12, 15, 18, ...Array.from({ length: 21 }, (_, i) => 20 + 5 * i)];
/** Cuanto gusta cada tipo de meta, en segura, exigente y locura. A quien recien parte no se le pide un titulo como lo mas facil, aunque las cuentas digan que si. */
const GUSTA: Record<Meta['tipo'], number[]> = { puesto: [1, 1, 1.1], ganados: [1.1, 0.5, 0.1], titulos: [0.7, 1.3, 1.1], ronda: [0.8, 1.2, 1.5] }, PAGA = [2, 4.5, 13];
interface Idea { tipo: Meta['tipo']; n: number; cat?: Categoria; p: number }
const meta = (e: Temporada, m: Idea, nivel: 0 | 1 | 2, premio = PAGA[nivel], k = ''): Meta => ({ id: `${e.ano}-${nivel}-${m.tipo}${k}`, t: textoMeta(m.tipo, m.n, hoy(e), m.cat), tipo: m.tipo, n: m.n, ...(m.cat ? { cat: m.cat } : {}), premio, nivel, parte: hoy(e), lleva: 0 });

/** Tres metas para el ano: segura, exigente y locura. Salen siempre iguales mientras no juegues, para que cerrar y abrir no las cambie. */
export function ofrecerMetas(e: Temporada): Meta[] {
  const q = hoy(e), x = yoSoy(e), az = (k: string) => suerteDe(`${e.suerte}|${e.ano}|meta|${k}`), van: Idea[] = [], l: Idea[] = [
    ...PUESTOS.map((n): Idea => ({ tipo: 'puesto', n, p: curva(n < q ? MEJOR : FIN, x, Math.log(n + 0.3), -1) })), ...PARTIDOS.map((n): Idea => ({ tipo: 'ganados', n, p: curva(GANA, x, n, 1) })),
    ...Array.from({ length: 12 }, (_, i): Idea => ({ tipo: 'titulos', n: i + 1, p: alMenos(i + 1, Math.exp(punto(TITULOS, x))) })),
    ...(Object.keys(RONDA) as Categoria[]).flatMap((cat) => RONDA[cat]![1].map((k, n): Idea => ({ tipo: 'ronda', n, cat, p: 1 / (1 + Math.exp(-(punto(RONDA[cat]![0], x.slice(1)) + k))) }))),
  ];
  CUMPLE.forEach((p, nivel) => { const vale = (m: Idea, i: number) => GUSTA[m.tipo][nivel] * Math.exp(-(((logit(m.p) - logit(p)) / 0.32) ** 2)) * (van.some((o) => o.tipo === m.tipo) ? 0.12 : 1) * (!nivel && q > 300 && m.tipo === 'titulos' ? 0.15 : 1) * (0.35 + az(`${nivel}|${i}`)); van.push(l.map((m, i) => ({ m, v: vale(m, i) })).sort((a, b) => b.v - a.v)[0].m); });
  return van.map((m, i) => meta(e, m, i as 0 | 1 | 2));
}
const HASTA = ['Ganar', 'Llegar a la final de', 'Llegar a semifinales de', 'Llegar a cuartos de final de', 'Llegar a octavos de final de'], CORTA = ['campeón', 'la final', 'semifinales', 'cuartos', 'octavos'], LEJOS: Record<string, number> = { Campeón: 0, Final: 1, Semifinal: 2, Cuartos: 3, Octavos: 4 };
export function textoMeta(tipo: Meta['tipo'], n: number, desde: number, cat?: Categoria) {
  if (tipo === 'puesto') return n === 1 ? (desde > 1 ? 'Ser número 1 del mundo' : 'Terminar el año como número 1') : n < desde ? `Entrar a los ${mil(n)} primeros` : `Terminar el año entre los ${mil(n)} primeros`;
  if (tipo === 'titulos') return n > 1 ? `Ganar ${n} títulos en el año` : 'Ganar un título en el año'; if (tipo === 'ganados') return `Ganar ${n} partidos en el año`; return `${HASTA[n]} un ${CATEGORIA[cat ?? 'slam']}`;
}
/** Donde estas parado hoy frente a esa meta, para poder comparar antes de elegir. */
function hoyMeta(e: Temporada, m: Meta) {
  const q = hoy(e), a = e.historia.at(-1); if (m.tipo === 'puesto') return q > 1999 ? 'Hoy no tienes ranking' : m.n < q ? `Hoy vas ${mil(q)}: son ${mil(q - m.n)} puestos` : q > 1 ? `Hoy vas ${mil(q)}. Es no caerse` : 'Hoy lo eres. Todos van por ti';
  if (m.tipo === 'titulos') return a ? (a.titulos.length ? `El año pasado ganaste ${a.titulos.length}` : 'El año pasado no hubo ninguno') : q > 300 ? 'Los Futuros también cuentan' : m.n > 1 ? 'Valen todos los torneos' : 'Vale cualquier torneo'; if (m.tipo === 'ganados') return a ? `El año pasado ganaste ${a.ganados}` : `Son unos ${Math.max(1, Math.round(m.n / 11))} por mes`;
  return m.cat === 'slam' ? 'Tienes cuatro intentos' : m.cat === 'mil' ? 'Tienes nueve intentos' : 'Hay casi todos los meses';
}

/** La plata se fija al elegir: subir en el ranking no cambia lo prometido. */
export const premioMeta = (m: Meta): Efecto => [{ plata: m.premio, animo: 5, conf: { entrenador: 5 } }, { plata: m.premio, xp: 8, animo: 8, fama: 0.05, conf: { hinchas: 6, entrenador: 5 } }, { plata: m.premio, sube: { mente: 2 }, animo: 12, fama: 0.1, conf: { hinchas: 12, agente: 8 } }][m.nivel] as Efecto;

/** Si hay que mostrar las tres metas ahora: una vez por ano y solo al principio. La primera de todas, despues de tu primer torneo. */
export const tocaMeta = (e: Temporada) => { const v = e.c?.vida; return !!v && !v.carta && v.va > 0 && e.n < 6 && v.hechos['mt-ano'] !== e.ano && !(v.meta && parseInt(v.meta.id) === e.ano); };
/** Deja puesta la que eligio. Sin meta es que la salto: ese ano no hay premio, y no se vuelve a preguntar. */
export function ponerMeta(e: Temporada, m?: Meta) { const v = e.c!.vida!; v.hechos['mt-ano'] = e.ano; v.meta = m && { ...m }; }
const junta = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '');
/** Lo que pide pintarMetas de hoy.ts. */
export function vistaMetas(e: Temporada, l = ofrecerMetas(e)) {
  const di = (x: Efecto, n: number) => junta(contar(e.c!, x).slice(0, n).map((y) => y.t)); return { titulo: `Tu meta de ${e.ano}`, detalle: 'Elige una. Apenas la cumplas te pagan y puedes ir por otra más grande. Si no sale, no pierdes nada.', elegida: 1, metas: l.map((m) => ({ id: m.id, nivel: m.nivel, t: m.t, hoy: hoyMeta(e, m), premio: di(premioMeta(m), 2) })) };
}

export interface Avance { parte: number; t: string; lista: boolean }
const titulos = (e: Temporada) => e.titulos.filter((t) => t.ano === e.ano).length, ronda = (e: Temporada, cat: Categoria) => Math.min(9, ...Object.entries(e.hice).filter(([id]) => POR[id]?.cat === cat).map(([, r]) => LEJOS[r] ?? 6));
/** Como va la meta: parte de 0 a 1, una frase corta y si ya se cumplio. Terminar el ano entre los tantos se sabe recien en diciembre. */
export function revisarMeta(e: Temporada): Avance | undefined {
  const m = e.c?.vida?.meta; if (!m) return undefined; if (m.lista) return { parte: 1, t: 'Cumplida', lista: true };
  if (m.tipo === 'puesto') { const p = hoy(e), ya = p <= m.n, faltan = p > 1999 ? 'Todavía sin ranking' : `Vas ${mil(p)}: ${p - m.n === 1 ? 'te falta 1' : `te faltan ${mil(p - m.n)}`}`; if (m.n >= m.parte) return { parte: ya ? 0.9 : entre(m.n / p, 0, 0.8), t: ya ? `Vas ${mil(p)}. Por ahora, adentro` : faltan, lista: false }; return ya ? { parte: 1, t: `Llegaste al ${mil(p)}`, lista: true } : { parte: entre(Math.log(m.parte / p) / Math.log(m.parte / m.n), 0, 0.97), t: faltan, lista: false }; }
  if (m.tipo === 'ronda') { const r = ronda(e, m.cat ?? 'slam'), ya = r <= m.n; return { parte: ya ? 1 : r > 5 ? 0 : entre((6 - r) / (6 - m.n), 0, 0.95), t: r > 5 ? 'Todavía no' : `Tu mejor: ${CORTA[r]}`, lista: ya }; }
  const x = m.tipo === 'titulos' ? titulos(e) : e.este?.[0] ?? 0; return { parte: entre(x / m.n, 0, 1), t: `Llevas ${x} de ${m.n}`, lista: x >= m.n };
}

/** La conversacion de mitad de ano. Sale como una carta mas, citada por metaAlDia. */
export const CARTAS_META: Carta[] = [
  {
    id: 'mt-lista', de: 'entrenador', cuando: 'semana', citada: true, cada: 40, texto: gira(
      (m) => `La meta del año ya está hecha: ${baja(m.dato.meta)}. Dilo en voz alta una vez, y seguimos. ¿Miramos más arriba o cuidamos lo que hay?`,
      (m) => `La pizarra se quedó sin trabajo. Decía "${m.dato.meta}", y ya está. Todavía queda año: ¿miramos más arriba o cuidamos lo que hay?`,
    ),
    salidas: [
      { t: 'Más arriba, y al tiro', da: { conf: { entrenador: 5 }, marca: 'mt-otra' }, dice: gira((m) => `Anoto en la pizarra: ${baja(m.dato.otra)}. Esta la firmas tú, no yo.`, (m) => `Listo: ${baja(m.dato.otra)}. Tuve que pararme en una silla para escribirlo tan arriba.`) },
      { t: 'Cuidemos lo que hay', da: { energia: 8, animo: 4, conf: { hinchas: -4 } }, dice: gira('Una semana sin despertador. Los hinchas ya andaban pidiendo la que sigue.', 'Le puse un marco a la pizarra. Descansa, que en la galería ya preguntan qué viene.') },
    ],
  },
  {
    id: 'mt-mal', de: 'entrenador', cuando: 'semana', citada: true, cada: 40, texto: gira(
      (m) => `Mitad de año, y en la pizarra dice "${m.dato.meta}". ${m.dato.va}. Te pregunto en serio: ¿la peleamos o la cambiamos?`,
      (m) => `Hoy le saqué el polvo a la pizarra. Dice "${m.dato.meta}". ${m.dato.va}. Ya va medio año: ¿la dejo como está o escribo otra?`,
      (m) => `Saqué la cuenta tres veces, por si el malo era yo con los números. Meta: "${m.dato.meta}". ${m.dato.va}. ¿Seguimos con esa o la cambiamos?`,
    ),
    salidas: [
      { t: 'La peleamos. Queda medio año', da: { animo: 6, energia: -5, conf: { entrenador: 6 } }, dice: gira('Di vuelta la pizarra para que la veas mientras comes. Esa semana entrenas con otra cara.', 'Remarqué las letras con plumón nuevo. Esa semana llegaste antes que yo todos los días.', 'Boté la calculadora. Esa semana entrenaste como si quedaran dos días.') },
      { t: 'Una más cerca, para respirar', da: { animo: 4, conf: { hinchas: -5 }, marca: 'mt-baja' }, dice: gira((m) => `Borro y escribo: ${baja(m.dato.otra)}. Paga menos, pero esta se ve desde aquí.`, (m) => `La nueva dice: ${baja(m.dato.otra)}. Paga menos, y se alcanza a leer sin lentes.`, (m) => `Escribí la otra: ${baja(m.dato.otra)}. Paga menos, pero ahora la cuenta sale.`) },
      { t: 'Bórrala. Juego sin cuentas', da: { conf: { entrenador: -7 }, estado: ['confianza', 2], marca: 'mt-fuera' }, dice: gira('La borré con la manga, despacio. Tú sales más liviano. Yo, no tanto.', 'Quedó en blanco. Le dibujé una raqueta para que no se viera tan sola.', 'La guardé detrás del refrigerador. Tú saliste silbando, y yo sin saber qué anotar.') },
    ],
  },
  {
    id: 'mt-bien', de: 'entrenador', cuando: 'semana', citada: true, cada: 40, texto: gira(
      (m) => `Vamos bien con la meta. ${m.dato.va}. Al lado hay una más grande: ${baja(m.dato.otra)}. Si la cumples te pagan las dos. Si no, ninguna.`,
      (m) => `${m.dato.va}, y recién va medio año. Podemos cambiar la meta por una más grande: ${baja(m.dato.otra)}. Si sale, te pagan las dos. Si no, ninguna.`,
    ),
    salidas: [
      { t: 'Las dos o ninguna', da: { conf: { hinchas: 6 }, estado: ['presion', 2], marca: 'mt-sube' }, dice: gira('Se te salió en una entrevista y ya no hay vuelta. Las piernas están. Los nervios también.', 'La escribí con letra grande. Desde ese día pasas frente a la pizarra caminando más rápido.') },
      { t: 'Primero lo primero', da: { estado: ['mente', 3], conf: { hinchas: -4 } }, dice: gira('Una cosa a la vez. Guardo el plumón, y qué alivio.', 'La grande espera hasta enero. En la galería alguien ya había pintado el cartel.') },
    ],
  },
];
const baja = (s = '') => (s ? s[0].toLowerCase() + s.slice(1) : 'una meta nueva');
/** Lo que queda del ano medido desde hoy: a mitad de ano, 0.6 del camino de un ano se cumple cerca del 40 % de las veces, y 0.3 cerca del 67 %. */
function media(e: Temporada, camino: number, nivel: 0 | 1, premio: number, k = '-julio'): Meta { const q = hoy(e), y = Math.log(q) + camino * (punto(MEJOR[1], yoSoy(e)) - Math.log(q)), n = PUESTOS.filter((k) => k < q).sort((a, b) => Math.abs(Math.log(a + 0.3) - y) - Math.abs(Math.log(b + 0.3) - y))[0] ?? 1; return meta(e, { tipo: 'puesto', n, p: 0 }, nivel, premio, k); }
/** La que viene cuando ya cumpliste la del ano: un escalon mas arriba, segun lo que queda de temporada. */
const otra = (e: Temporada) => media(e, entre(1.2 * (1 - e.n / SEMANAS.length), 0.25, 1), 1, 3, '-otra');

/** Despues de esta semana ya no queda ano para otra meta. */
const MITAD = [18, 24], ULTIMA = 38, CIERRA = { bien: ['Lo dijimos en enero y se hizo, sin escándalo.', 'Borré la pizarra con la manga. Hay que hacerle espacio a la otra.', 'En enero se rieron. Hoy nadie se está riendo.'], mal: ['Era la tranquila, por eso pica tanto.', 'Estaba alta y lo sabías. Enero trae otra pizarra.', 'Era una locura, y la intentaste.'] },
  JULIO = { bien: ['La cambiamos en julio y salió. De la otra ya nadie se acuerda.', 'La pusimos en julio, y mira. Ando buscando una pizarra más grande.'], mal: ['Era la más corta y se escapó igual. Enero trae otra pizarra.', 'La subimos en julio y no alcanzó. Enero trae otra pizarra.'] },
  OTRA = { bien: ['', 'La de antes, y ahora esta. Ando buscando una pizarra más grande.'], mal: ['', 'La anterior salió, así que la cuenta sigue a favor. Enero trae otra pizarra.'] };
function paga(e: Temporada, m: Meta, bien: boolean): Aviso {
  const c = e.c!, v = c.vida!, x: Efecto = bien ? premioMeta(m) : {}, cambios = contar(c, x), a: Aviso = { de: 'entrenador', t: `${m.t}: ${bien ? 'cumplido' : 'no se dio'}. ${(m.id.endsWith('-julio') ? JULIO : m.id.endsWith('-otra') ? OTRA : CIERRA)[bien ? 'bien' : 'mal'][m.nivel]}`, bien, cambios }; aplicar(c, x, true); v.hechos[`metas-${bien ? 'si' : 'no'}`] = (v.hechos[`metas-${bien ? 'si' : 'no'}`] ?? 0) + 1; v.avisos.push(a); if (v.avisos.length > 3) v.avisos.shift(); return a;
}
/** Todo lo de la meta en una llamada: anota como te va jugando, paga apenas se cumple, cierra la del ano que termino y pide la conversacion de julio. Se llama al abrir la semana, antes y despues de cada partido; repetirla no hace nada. El aviso queda en v.avisos. */
export function metaAlDia(e: Temporada): Aviso | undefined {
  const a = pasa(e), H = e.c?.vida?.hechos, id = H && rival(e); if (H && id) H['mt-p'] = chance(e, e.yo, id, torneo(e)); else if (H) delete H['mt-p']; return a;
}
function pasa(e: Temporada): Aviso | undefined {
  const c = e.c, v = c?.vida; if (!c || !v) return undefined; const H = v.hechos, M = v.marcas, u = v.ultimo, total = e.ganados + e.perdidos;
  if (H['mt-van'] !== undefined && total > H['mt-van'] && u?.jugado && H['mt-p'] !== undefined) H.mano = (H.mano ?? 0) * 0.98 + (u.gane ? 1 : 0) - H['mt-p']; H['mt-van'] = total;
  const m = v.meta; if (!m) return undefined;
  if (parseInt(m.id) < e.ano) { v.meta = undefined; return m.lista ? undefined : paga(e, m, m.tipo === 'puesto' && (e.historia.at(-1)?.puesto ?? v.puesto) <= m.n); }
  if (M['mt-fuera'] !== undefined) { delete M['mt-fuera']; v.meta = undefined; return undefined; }
  if (M['mt-otra'] !== undefined) { delete M['mt-otra']; v.meta = otra(e); return undefined; }
  if (M['mt-sube'] !== undefined) { delete M['mt-sube']; v.meta = media(e, 0.6, 1, m.premio + 3.5); return undefined; }
  if (M['mt-baja'] !== undefined) { delete M['mt-baja']; v.meta = media(e, 0.3, 0, 1.2); return undefined; }
  const a = revisarMeta(e)!; let o: Aviso | undefined; if (a.lista && !m.lista) { m.lista = true; o = paga(e, m, true); }
  if (m.lista && !m.sigue && !e.cuadro) { m.sigue = true; const x = otra(e); if (e.n <= ULTIMA && x.n < hoy(e)) v.citas.push({ carta: 'mt-lista', semana: v.va, dato: { meta: m.t, va: a.t, otra: x.t } }); }
  if (!e.cuadro && e.n >= MITAD[0] && e.n <= MITAD[1] && H['mt-mitad'] !== e.ano) {
    H['mt-mitad'] = e.ano; const cual = m.lista ? '' : a.parte < 0.35 ? 'mal' : a.parte >= 0.75 && m.nivel < 2 && m.n < m.parte ? 'bien' : '', x = media(e, cual === 'mal' ? 0.3 : 0.6, 1, 0); if (cual && !(x.n >= hoy(e) && cual !== 'mal')) v.citas.push({ carta: `mt-${cual}`, semana: v.va, dato: { meta: m.t, va: a.t, otra: x.t } });
  }
  return o;
}
/** Lo que va en "Lo que tienes abierto". */
export const metaAbierta = (e: Temporada) => { const m = e.c?.vida?.meta, a = revisarMeta(e); return m && a && { t: m.t, va: a.t, parte: a.parte }; };
