// Esqueleto comun de todos los jugadores.
export const HUESOS = ['cadera', 'columna', 'pecho', 'cuello', 'cabeza', 'homI', 'codI', 'manI', 'homD', 'codD', 'manD', 'musI', 'rodI', 'pieI', 'musD', 'rodD', 'pieD'] as const;
export type Hueso = (typeof HUESOS)[number];
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** El personaje de origen es corto de muslo y de antebrazo: se alargan estos metros, y el tronco se acorta lo mismo para no cambiar la altura. */
export const MUSLO = 0.045, ANTEBRAZO = 0.028, CODO = 1.2006, MUNECA = 0.9785;
export const alza = (y: number) => y + MUSLO * S(0.5428, 0.9151, y) * (1 - S(0.95, 1.3, y));
export const estira = (y: number) => (y >= CODO ? y : y >= MUNECA ? CODO - (CODO - y) * (1 + ANTEBRAZO / (CODO - MUNECA)) : y - ANTEBRAZO);
/** Articulaciones en reposo (brazos abajo). Salen de herramientas/hornear.mjs. */
export const ORIGEN: Record<Hueso, [Hueso | null, number, number, number]> = {
  cadera: [null, 0, 0.9701, 0.0267], columna: ['cadera', 0, 1.1275, 0.0309], pecho: ['columna', 0, 1.2509, 0.0299], cuello: ['pecho', 0, 1.5506, -0.0294], cabeza: ['cuello', 0, 1.6137, -0.0149],
  homI: ['pecho', 0.2007, 1.4904, -0.0296], codI: ['homI', 0.2007, 1.2006, -0.0296], manI: ['codI', 0.2007, 0.9785, -0.0296],
  homD: ['pecho', -0.2007, 1.4904, -0.0292], codD: ['homD', -0.2007, 1.2006, -0.0292], manD: ['codD', -0.2007, 0.9783, -0.0292],
  musI: ['cadera', 0.0956, 0.9151, 0.0204], rodI: ['musI', 0.1308, 0.5428, -0.0018], pieI: ['rodI', 0.1527, 0.1248, -0.0381],
  musD: ['cadera', -0.0956, 0.9151, 0.0164], rodD: ['musD', -0.1308, 0.5428, -0.0024], pieD: ['rodD', -0.1527, 0.1248, -0.0418],
};
/** Los dos lados iguales: el de origen traia hasta 4 mm de diferencia. */
export const REPOSO = Object.fromEntries(HUESOS.map((h) => { const [p, x] = ORIGEN[h], g = ORIGEN[(/[ID]$/.test(h) ? h.slice(0, -1) + (h.endsWith('I') ? 'D' : 'I') : h) as Hueso], y = (ORIGEN[h][2] + g[2]) / 2, z = (ORIGEN[h][3] + g[3]) / 2; return [h, [p, x, /^(cod|man)/.test(h) ? estira(y) : /^(cadera|columna|pecho|mus)/.test(h) ? alza(y) : y, z]]; })) as unknown as typeof ORIGEN;
const largo = (a: Hueso, b: Hueso) => Math.hypot(...[1, 2, 3].map((i) => (REPOSO[a][i] as number) - (REPOSO[b][i] as number)));
/** Largo de cada tramo. `puno`: de la muneca al centro del mango. */
export const LARGO = { brazo: largo('homD', 'codD'), antebrazo: largo('codD', 'manD'), puno: 0.098, muslo: largo('musD', 'rodD'), pierna: largo('rodD', 'pieD'), tobillo: REPOSO.pieD[2] };

