// El aspecto de los demas jugadores de un Grand Slam, uno por uno, mirando sus fotos oficiales: piel, pelo, corte, barba y rasgos de la cara.
// Son medidas y colores puestos a ojo, no fotos. Los de siempre tienen su cara medida aparte, en `figura/caras`; si aqui alguien recibe un archivo ahi, manda el archivo.
import type { Cara } from '../figura/cara';
import type { Pelo } from '../figura/pelo';

/** Cortes: `alto` son mm que se suman al pelo arriba, a los lados y atras. */
const CORTES: Record<string, { pelo: Partial<Pelo>; alto: [number, number, number] }> = {
  ralo: { pelo: { mechon: 7, punta: 2, suelto: 0.15, entradas: 0.65, ralo: 0.2 }, alto: [-15, -11, -11] },
  alras: { pelo: { mechon: 8, punta: 3, suelto: 0.2, degradado: 0.7 }, alto: [-14, -11, -9] },
  corto: { pelo: { mechon: 12, punta: 7, degradado: 0.3 }, alto: [-8, -7, -6] },
  medio: { pelo: { mechon: 17, punta: 13, suelto: 0.55 }, alto: [-2, -3, -3] },
  copete: { pelo: { mechon: 16, punta: 16, suelto: 0.6, degradado: 0.45, remolino: [0, 0.5, -1] }, alto: [4, -7, -5] },
  raya: { pelo: { mechon: 20, punta: 14, suelto: 0.35, remolino: [0.5, 0.9, -0.3] }, alto: [-2, -4, -4] },
  flequillo: { pelo: { mechon: 20, punta: 14, suelto: 0.45, remolino: [0, 1, -0.35] }, alto: [-2, 0, -2] },
  largo: { pelo: { mechon: 22, punta: 18, suelto: 0.6, rizo: 0.25, nuca: 1.6, patilla: 1.67 }, alto: [1, 9, 9] },
  ondas: { pelo: { mechon: 19, rizo: 0.55, suelto: 0.6, punta: 12 }, alto: [2, 0, -1] },
  rizado: { pelo: { mechon: 15, rizo: 0.95, suelto: 0.6 }, alto: [7, 3, 2] },
  rulos: { pelo: { mechon: 17, rizo: 0.9, suelto: 0.7, nuca: 1.61, patilla: 1.68 }, alto: [11, 16, 13] },
  afro: { pelo: { mechon: 9, rizo: 1, suelto: 0.5, degradado: 0.35 }, alto: [10, 3, 3] },
  crespo: { pelo: { mechon: 7, rizo: 1, suelto: 0.3, degradado: 0.5 }, alto: [-7, -8, -7] },
};
const MEDIDO = { lado: [85, 88, 92, 98, 104, 106, 109, 111, 113, 116, 119, 121, 121, 120, 120], adelante: [120, 120, 120, 124, 126, 126, 126, 128, 133, 137, 138, 137, 134, 128, 121], atras: [104, 105, 106, 108, 112, 115, 118, 120, 122, 124, 125, 125, 124, 122, 121] };

/** Rasgos sueltos que se combinan; el ultimo manda. Van en las unidades de `caras/LEEME.md`. */
const RASGOS: Record<string, Partial<Cara>> = {
  larga: { menton: 2.06, boca: 1.17, ancho: 2.12, mandibula: 1.84 }, ancha: { ancho: 2.36, mandibula: 2.08 }, fina: { ancho: 2.1, mandibula: 1.76, mentonAncho: 0.72 }, redonda: { ancho: 2.36, mandibula: 2.06, menton: 1.82, mentonAncho: 0.8 },
  quijada: { mandibula: 2.12, mentonAncho: 1 }, menton: { mentonSale: 0.15, mentonAncho: 0.95 }, narizon: { narizSale: 0.47, nariz: 0.75, puente: 0.03 }, narizFina: { narizAncho: 0.52 }, narizAncha: { narizAncho: 0.71, narizSale: 0.35, puente: -0.02 },
  cejas: { cejaGrosor: 1.4, ceja: 0.23 }, cejaFina: { cejaGrosor: 0.65 }, labios: { labios: 0.36, bocaAncho: 0.92 }, labioFino: { labios: 0.17 }, frente: { frente: 1.18 }, orejas: { orejas: 3.12 }, pecas: { pecas: 0.6, rubor: 0.2 }, hondo: { ceja: 0.2, apertura: 0.86 },
  // Parpado sin pliegue, ojo alargado que sube apenas hacia afuera, ceja mas alta y puente de la nariz bajo.
  rasgado: { apertura: 0.64, caida: -0.34, ceja: 0.34, puente: -0.045, narizSale: 0.32, narizAncho: 0.65, ancho: 2.32, mandibula: 2, ojos: '#2a1a12' }, muyRasgado: { apertura: 0.61, caida: -0.36 }, alargado: { apertura: 0.71, caida: -0.28 },
  azul: { ojos: '#4a5f6c' }, verde: { ojos: '#59664a' }, miel: { ojos: '#6b4a28' }, oscuro: { ojos: '#2a1a12' },
};
const CL = '#e2b294', RO = '#dda58a', ME = '#cf9a76', TR = '#c08a63', CA = '#8d5f41', NE = '#5f3d2a';
/** piel, pelo, corte, cabeza ('' | g gorro | a gorro hacia atras | v vincha), barba 0 a 1, rasgos separados por espacio, color de la barba. */
type Linea = [piel: string, pelo: string, corte: string, cabeza: string, barba: number, rasgos: string, barbaColor?: string];
export const ASPECTO: Record<string, Linea> = {
  fils: [CA, '#17100c', 'afro', '', 0.4, 'narizAncha labios cejas'], cobolli: [ME, '#6a4a2f', 'ondas', 'v', 0.25, 'quijada cejas miel'], tiafoe: [NE, '#120d0a', 'crespo', 'v', 0.85, 'ancha narizAncha labios'],
  jodar: [ME, '#2f2018', 'corto', 'g', 0, 'fina cejas narizFina'], paul: [CL, '#6b4c30', 'corto', 'a', 0.35, 'quijada hondo azul'], lehecka: [CL, '#5c4029', 'copete', '', 0.15, 'larga fina labioFino azul'],
  mensik: [CL, '#3b291c', 'raya', '', 0.05, 'ancha quijada cejas'], davidovich: [RO, '#b28e55', 'medio', 'v', 0.5, 'quijada azul', '#a87f4a'], auger: [CA, '#1a120d', 'crespo', '', 0.12, 'larga narizAncha labios frente'],
  nakashima: ['#c99570', '#15100d', 'medio', '', 0.04, 'rasgado cejas labios quijada'], fcerundolo: [TR, '#1c1410', 'ondas', '', 0.5, 'cejas narizon hondo'], darderi: [ME, '#1f1611', 'medio', 'v', 0.2, 'cejas ancha labios'],
  tien: ['#d2a27d', '#100c0a', 'flequillo', '', 0, 'rasgado muyRasgado redonda cejaFina labios'], rublev: [RO, '#9a6338', 'largo', 'v', 0.12, 'fina larga pecas verde', '#a8683a'], khachanov: [ME, '#2b1d14', 'corto', 'g', 0.95, 'quijada narizon cejas'],
  bublik: [CL, '#80603d', 'medio', 'v', 0.4, 'larga labioFino azul', '#8d673f'], vacherot: [ME, '#3a271a', 'ondas', '', 0.7, 'quijada cejas miel'], blockx: [RO, '#5b3e28', 'flequillo', '', 0, 'larga cejas quijada'],
  etcheverry: [ME, '#4a3220', 'corto', 'v', 0.45, 'larga cejas verde'], hurkacz: [RO, '#55391f', 'copete', '', 0.5, 'larga fina azul'], fery: [CL, '#553a26', 'raya', '', 0, 'fina cejas miel'],
  buse: [RO, '#8c5b35', 'ondas', 'a', 0, 'redonda pecas orejas cejaFina'], vanassche: [CL, '#6c4c33', 'corto', '', 0, 'fina larga azul orejas'], michelsen: [RO, '#a37b4c', 'rizado', 'a', 0, 'ancha cejaFina pecas azul'],
  arnaldi: [ME, '#3a271b', 'raya', '', 0.05, 'cejas narizFina labios'], humbert: [CL, '#33231a', 'rizado', '', 0, 'fina larga narizon orejas'], struff: [RO, '#6a4a31', 'corto', 'a', 0.42, 'ancha quijada menton hondo azul', '#6f4c31'],
  zandschulp: [CL, '#a67c4a', 'corto', 'g', 0.3, 'larga quijada azul', '#ad7440'], borges: [ME, '#2e2018', 'medio', 'g', 0.5, 'narizon cejas miel'], merida: [TR, '#6d4a2b', 'copete', '', 0.25, 'cejas narizon'],
  berrettini: [TR, '#17110d', 'corto', 'a', 0.65, 'quijada cejas labios hondo'], bergs: [RO, '#a27a48', 'medio', '', 0.12, 'fina cejaFina azul'], halys: [ME, '#4b3321', 'corto', '', 0.6, 'quijada larga verde'],
  tirante: [ME, '#231812', 'medio', '', 0.45, 'cejas fina labios'], gea: [ME, '#372619', 'copete', '', 0.08, 'quijada cejas orejas'], navone: [RO, '#33241a', 'alras', '', 0.45, 'orejas ancha narizon'],
  griekspoor: [RO, '#76573a', 'corto', '', 0.2, 'quijada azul labioFino'], shapovalov: [RO, '#94713f', 'corto', 'g', 0.25, 'larga fina azul', '#9a7142'], norrie: [RO, '#4a3323', 'copete', 'v', 0.4, 'larga quijada narizFina azul'],
  baez: ['#c5906a', '#1a130f', 'corto', '', 0, 'redonda cejas'], jcerundolo: [RO, '#3d2a1c', 'ondas', '', 0, 'fina larga orejas narizon'], collignon: [CL, '#553b27', 'copete', '', 0.35, 'quijada ancha hondo'],
  faria: [ME, '#241911', 'corto', '', 0.4, 'cejas quijada verde'], rinderknech: [ME, '#4a3423', 'medio', '', 0.45, 'larga azul narizFina'], hijikata: ['#cf9c78', '#14100d', 'corto', 'g', 0.04, 'rasgado alargado quijada labios'],
  machac: [CL, '#4d3523', 'medio', 'a', 0.6, 'fina larga', '#6b4627'], mannarino: [RO, '#8a6a4c', 'ralo', '', 0.55, 'frente larga azul', '#85603f'], vallejo: [ME, '#1b130f', 'rizado', '', 0.55, 'cejas narizon labios'],
  bellucci: [ME, '#30211a', 'largo', 'v', 0.05, 'fina narizon cejas'], marozsan: [CL, '#33241a', 'copete', '', 0, 'larga cejas fina'], kecmanovic: [RO, '#4b3423', 'corto', '', 0.3, 'ancha quijada verde'],
  ugocarabelli: [ME, '#241811', 'medio', '', 0.18, 'narizon cejas fina'], diazacosta: [ME, '#241912', 'corto', 'g', 0.12, 'larga narizFina'], hanfmann: [RO, '#80603c', 'medio', '', 0.5, 'larga quijada azul', '#946a3d'],
  quinn: [RO, '#a9743f', 'corto', 'g', 0, 'fina pecas orejas cejaFina azul'], kopriva: [ME, '#3b291c', 'medio', '', 0.4, 'larga narizon'], munar: [TR, '#1c140f', 'corto', '', 0.4, 'cejas quijada narizon'],
  landaluce: [RO, '#a6794a', 'rizado', '', 0, 'larga fina cejaFina azul'], altmaier: [CL, '#33241b', 'raya', '', 0.05, 'ancha cejas narizFina'], molcan: [RO, '#6b4a2f', 'copete', '', 0.25, 'quijada azul pecas'],
  safiullin: [RO, '#3a291d', 'alras', '', 0.7, 'frente hondo ancha azul'], atmane: [ME, '#1f1611', 'corto', 'a', 0.45, 'larga narizon cejas verde'], carreno: [RO, '#553b27', 'corto', '', 0.4, 'fina larga orejas narizon'],
  svajda: [ME, '#3b2a1d', 'medio', 'g', 0.25, 'fina narizon cejas'], medjedovic: [RO, '#6a4c34', 'alras', '', 0, 'redonda labioFino azul'], burruchaga: [ME, '#1b130f', 'medio', '', 0.12, 'cejas labios fina'],
  droguet: [ME, '#221811', 'rizado', '', 0.75, 'cejas narizon larga'], majchrzak: [RO, '#6a4c33', 'corto', 'g', 0, 'quijada hondo azul'], samuel: [RO, '#7a4e2c', 'rizado', '', 0.12, 'larga pecas verde'],
  duckworth: [RO, '#5f4128', 'copete', '', 0.35, 'larga labioFino azul', '#7a4c2a'], basilashvili: [ME, '#1f1611', 'medio', 'v', 0.95, 'narizon cejas larga'], kovacevic: [RO, '#4a3322', 'rizado', 'g', 0.25, 'quijada ancha labios'],
  wong: ['#d0a07c', '#120e0b', 'flequillo', 'v', 0, 'rasgado muyRasgado larga labios'], jacquet: [RO, '#7a5838', 'alras', 'a', 0.6, 'larga fina frente', '#8b5c34'], seyboth: [ME, '#33231a', 'medio', '', 0.4, 'cejas quijada verde'],
  prizmic: [ME, '#1d1410', 'copete', '', 0.35, 'cejas fina quijada'], fearnley: [RO, '#553a25', 'copete', '', 0.75, 'quijada cejas azul'], dzumhur: [TR, '#17110e', 'alras', '', 0.9, 'narizon cejas larga frente'],
  trungelliti: [TR, '#5a3b24', 'rulos', '', 0.55, 'larga narizon'], bonzi: [CL, '#33241a', 'copete', '', 0.75, 'larga fina narizon'], bu: ['#d3a37f', '#100c0a', 'corto', '', 0, 'rasgado muyRasgado quijada larga cejaFina'],
  brooksby: [RO, '#76543a', 'corto', '', 0, 'larga labioFino orejas azul pecas'], giron: [TR, '#1b130f', 'corto', 'g', 0.15, 'cejas quijada narizon'], virtanen: [CL, '#6f5135', 'corto', 'a', 0.3, 'ancha quijada azul cejaFina'],
  piros: [RO, '#8c6942', 'copete', '', 0.05, 'larga azul fina'], walton: [RO, '#7d5c3a', 'medio', 'g', 0, 'quijada azul narizFina'], zheng: ['#d6a883', '#0f0b0a', 'corto', '', 0, 'rasgado redonda orejas cejas'],
  cilic: [ME, '#211711', 'corto', '', 0.55, 'larga narizon cejas orejas'], rune: [CL, '#a07747', 'raya', 'a', 0.06, 'ancha quijada cejaFina azul'], korda: [RO, '#a27845', 'medio', 'a', 0.15, 'larga fina azul', '#a8763f'],
  cazaux: [ME, '#4a3220', 'rizado', 'a', 0.05, 'cejas fina labios'], kokkinakis: [TR, '#1e1511', 'corto', '', 0.6, 'larga cejas narizon'], dimitrov: [ME, '#2a1c14', 'medio', 'v', 0.4, 'quijada cejas narizFina'],
  draper: [RO, '#5f432b', 'medio', 'g', 0.15, 'quijada ancha hondo azul'], popyrin: [ME, '#241912', 'medio', '', 0.4, 'larga narizon cejas'], shevchenko: [CL, '#2b1e16', 'raya', '', 0.1, 'fina cejas hondo'],
  damm: [CL, '#a1784a', 'copete', '', 0, 'larga quijada azul cejaFina'], harris: [TR, '#2b1d15', 'rulos', 'g', 0.6, 'larga fina narizon'], moutet: [RO, '#553821', 'corto', 'g', 0.8, 'narizon hondo azul', '#86502a'],
  sonego: [ME, '#221811', 'corto', '', 0.25, 'larga fina narizon orejas'], mpetshi: [NE, '#120d0a', 'crespo', '', 0.15, 'larga narizAncha labios'], wu: ['#d2a17c', '#100c0a', 'medio', '', 0.03, 'rasgado cejas narizFina labios'],
  shimabukuro: ['#c8936c', '#1a120e', 'ondas', '', 0.12, 'rasgado alargado larga cejas'], basavareddy: [CA, '#120d0a', 'medio', 'a', 0.05, 'cejas fina labios oscuro'],
};
/** La luz de la cancha aclara mucho el pelo castano: se guarda mas oscuro de lo que se ve en la foto. */
const opaco = (h: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.66).toString(16).padStart(2, '0')).join('');
/** Lo que usa `jugadores.ts`: colores, corte y la cara armada con sus rasgos. Una pizca propia de cada uno evita que dos con los mismos rasgos salgan gemelos. */
export function rasgos(id: string, base: Cara) {
  const l = ASPECTO[id]; if (!l) return undefined; const [piel, pelo, corte, cabeza, nota, r, barbaColor] = l, barba = nota < 0.1 ? 0 : nota ** 0.6, q = CORTES[corte], c: Cara = { ...base };
  for (const k of r.split(' ')) Object.assign(c, RASGOS[k]);
  let h = 7; for (const x of id) h = (h * 31 + x.charCodeAt(0)) >>> 0; const v = (n: number) => (((h >>> (n * 4)) & 15) / 15 - 0.5) * 2;
  c.nariz += v(0) * 0.03; c.boca += v(1) * 0.03; c.menton += v(2) * 0.05; c.ancho += v(3) * 0.05; c.mandibula += v(4) * 0.05; c.bocaAncho += v(5) * 0.05; c.narizAncho += v(6) * 0.02; c.orejas += v(7) * 0.06;
  c.boca = Math.max(c.boca, c.nariz + 0.36); c.piel = piel; c.corte = corte;
  Object.assign(c, { bigote: barba * 0.85, perilla: barba * 0.95, mejillas: Math.max(0, barba - 0.12) * 0.85, quijada: barba * 0.9, patillas: 0.25 + barba * 0.5, barbaColor: barbaColor ?? '' });
  const [a, b, d] = q.alto, sube = (i: number) => Math.min(1, Math.max(0, (i - 5) / 5)); // de la sien para arriba
  c.volumen = { lado: MEDIDO.lado.map((m, i) => Math.max(84, m + b * (1 - sube(i)) + ((a + b) / 2) * sube(i))), adelante: MEDIDO.adelante.map((m, i) => m + (i > 6 ? a : 0)), atras: MEDIDO.atras.map((m, i) => m + d * (1 - sube(i)) + ((a + d) / 2) * sube(i)) }; // arriba se juntan
  const cima = 120 + a; for (const k of ['lado', 'adelante', 'atras'] as const) for (const [i, w] of [[12, 0.4], [13, 0.75], [14, 1]]) c.volumen[k][i] += (cima - c.volumen[k][i]) * w;
  c.pelo = { ...q.pelo };
  return { cara: c, piel, pelo: opaco(pelo), cabeza };
}
