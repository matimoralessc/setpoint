// Lo que hace cada uno entre puntos: celebrar, su rito antes de sacar y romper la raqueta. Mismo formato que golpes.ts:
// [t, caderas, hombros, baja, inclina, lado, mano de la raqueta, hacia donde apunta, cara, otra mano, agarre, pie derecho, pie izquierdo], para un diestro.
import { claves, type Clave, type V } from './golpes';

const RAQ: [V, V, V] = [[0.33, 0.86, 0.12], [0.1, -0.42, 0.9], [0.9, 0.1, 0.1]], PD: V = [0.17, 0, -0.04], PI: V = [-0.17, 0, 0.05], LIBRE: V = [-0.3, 0.86, 0.08];
type Paso = [t: number, izq: V, baja?: number, incl?: number, lado?: number, hom?: number, pi?: V];
/** Gesto que hace solo la mano libre; la raqueta cuelga. */
const mano = (l: Paso[]): Clave[] => claves(l.map(([t, izq, baja = 0.03, incl = 5, lado = 0, hom = 0, pi = PI]) => [t, hom * 0.4, hom, baja, incl, lado, ...RAQ, izq, 0, PD, pi]));
const FIN = 2.7;

export const FIESTA: Record<string, Clave[]> = {
  // Nadal: se agacha, sube el puno con la rodilla arriba y lo repite
  puno: mano([[0, LIBRE], [0.28, [-0.36, 0.9, -0.12], 0.17, 22, 0, -18], [0.5, [-0.2, 1.46, 0.4], 0.0, 0, 0, 14, [-0.17, 0.36, 0.3]], [0.78, [-0.33, 1.0, 0.1], 0.13, 16, 0, -10], [1.0, [-0.2, 1.46, 0.4], 0.04, 4, 0, 12, [-0.17, 0.2, 0.22]], [1.26, [-0.31, 1.04, 0.14], 0.11, 14, 0, -6], [1.46, [-0.2, 1.42, 0.4], 0.06, 6, 0, 8], [2.1, [-0.21, 1.36, 0.38], 0.05, 6], [FIN, LIBRE]]),
  // Federer: un puno corto, sin gritar
  calma: mano([[0, LIBRE], [0.35, [-0.24, 1.08, 0.3], 0.05, 8], [0.55, [-0.2, 1.3, 0.38], 0.03, 5], [0.75, [-0.22, 1.18, 0.36], 0.05, 9], [0.95, [-0.2, 1.3, 0.38], 0.03, 5], [1.5, [-0.21, 1.25, 0.36], 0.03, 5], [2.0, LIBRE]]),
  // Dedo a la sien
  sien: mano([[0, LIBRE], [0.45, [-0.17, 1.74, 0.17], 0.03, 4, -3, 12], [0.7, [-0.22, 1.72, 0.22], 0.03, 4, -3, 12], [0.95, [-0.165, 1.74, 0.17], 0.03, 5, -4, 14], [1.2, [-0.22, 1.72, 0.22], 0.03, 4, -3, 12], [1.45, [-0.165, 1.74, 0.17], 0.03, 5, -4, 14], [2.1, [-0.17, 1.74, 0.17], 0.03, 4, -3, 12], [FIN, LIBRE]]),
  // Mano a la oreja: pide mas ruido
  oreja: mano([[0, LIBRE], [0.45, [-0.21, 1.68, 0.05], 0.04, 7, -9, 22], [1.1, [-0.205, 1.69, 0.05], 0.05, 9, -12, 30], [1.7, [-0.21, 1.68, 0.05], 0.05, 8, -12, 18], [2.2, [-0.21, 1.68, 0.05], 0.04, 7, -9, 22], [FIN, LIBRE]]),
  // Djokovic: del pecho hacia la gente, con las dos manos
  corazon: claves([[0, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI],
    ...[0, 1].flatMap((k): Parameters<typeof claves>[0] => [[0.4 + k * 0.95, 0, 0, 0.06, 10, 0, [0.15, 1.3, 0.3], [0.3, 0.9, 0.2], [0.2, 0, 1], [-0.1, 1.34, 0.25], 0, PD, PI], [0.85 + k * 0.95, 0, k ? -20 : 20, 0.02, -3, 0, [0.72, 1.36, 0.3], [0.7, 0.6, 0.3], [0.2, 0, 1], [-0.72, 1.4, 0.3], 0, PD, PI]]),
    [2.2, 0, 0, 0.02, -2, 0, [0.7, 1.3, 0.28], [0.7, 0.5, 0.3], [0.2, 0, 1], [-0.7, 1.32, 0.28], 0, PD, PI], [FIN, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI]]),
  // Brazos al cielo
  brazos: claves([[0, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI], [0.3, 0, 0, 0.13, 14, 0, [0.45, 1.05, 0.25], [0.3, 0.8, 0.4], [0.2, 0, 1], [-0.42, 1.05, 0.25], 0, PD, PI], [0.65, 0, 0, -0.02, -7, 0, [0.46, 2.0, 0.08], [0.12, 0.98, 0.1], [0, 0, 1], [-0.46, 2.0, 0.08], 0, PD, PI],
    [1.3, 0, 8, 0, -8, 0, [0.5, 1.98, 0.05], [0.16, 0.97, 0.1], [0, 0, 1], [-0.5, 1.98, 0.05], 0, PD, PI], [2.0, 0, -8, 0, -7, 0, [0.48, 1.98, 0.06], [0.14, 0.97, 0.1], [0, 0, 1], [-0.48, 1.98, 0.06], 0, PD, PI], [FIN, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI]]),
  // Kyrgios: "¿y que esperaban?"
  show: claves([[0, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI], [0.5, 0, 0, 0.02, -4, 0, [0.62, 1.12, 0.26], [0.8, 0.2, 0.5], [0, 0.9, 0.3], [-0.62, 1.12, 0.26], 0, PD, PI], [1.2, 0, 26, 0.02, -5, 3, [0.64, 1.18, 0.24], [0.8, 0.25, 0.5], [0, 0.9, 0.3], [-0.64, 1.18, 0.24], 0, PD, PI], [2.0, 0, -26, 0.02, -5, -3, [0.62, 1.14, 0.25], [0.8, 0.2, 0.5], [0, 0.9, 0.3], [-0.62, 1.14, 0.25], 0, PD, PI], [FIN, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI]]),
};
/** Celebracion de cada uno. El que no sale aqui aprieta el puno. */
export const CELEBRA: Record<string, keyof typeof FIESTA> = { nadal: 'puno', federer: 'calma', djokovic: 'corazon', alcaraz: 'oreja', wawrinka: 'sien', kyrgios: 'show', shelton: 'oreja', tsitsipas: 'brazos', delpotro: 'brazos', gonzalez: 'brazos', matias: 'brazos', fonseca: 'brazos', medvedev: 'show', sinner: 'calma', ruud: 'calma', rios: 'calma', musetti: 'brazos', garin: 'puno', thiem: 'puno', murray: 'puno', jarry: 'brazos', tabilo: 'calma', deminaur: 'puno', fritz: 'puno', zverev: 'puno' };

/** Rito antes de botar la pelota. */
export const RITO: Record<string, Clave[]> = {
  nadal: mano([[0, LIBRE], [0.4, [-0.25, 0.92, -0.14], 0.05, 9], [0.75, [-0.25, 0.92, -0.14], 0.05, 9], [1.15, [-0.23, 1.5, 0.12], 0.03, 5, 0, -6], [1.5, [0.17, 1.5, 0.17], 0.03, 5, 0, -14], [1.85, [-0.01, 1.66, 0.22], 0.03, 6], [2.1, [-0.14, 1.68, 0.1], 0.03, 6, 2], [2.35, [-0.01, 1.66, 0.22], 0.03, 6], [2.6, [0.12, 1.68, 0.13], 0.03, 6, -2, -10], [3.0, [-0.28, 0.95, 0.25], 0.03, 7]]),
};
export const duraRito = (id: string) => RITO[id]?.at(-1)!.t ?? 0;
/** Cuantas veces bota la pelota y cuanto demora cada bote. */
export const BOTA: Record<string, [veces: number, ciclo: number]> = { djokovic: [9, 0.7], nadal: [4, 0.85], alcaraz: [5, 0.85], zverev: [6, 0.8], sinner: [4, 0.9], medvedev: [2, 0.85], murray: [4, 0.9], delpotro: [5, 0.9] };

/** Dos golpes contra el suelo y se queda mirandola. La raqueta se quiebra en `ROMPE`. */
export const ROMPE = 0.62;
export const ROTURA: Clave[] = claves([[0, 0, 0, 0.03, 5, 0, ...RAQ, LIBRE, 0, PD, PI], [0.36, 10, 24, 0, -8, 0, [0.36, 1.95, -0.06], [0.05, 0.85, -0.5], [1, 0, 0.1], [-0.2, 1.35, 0.35], 0, PD, PI], [ROMPE, -6, -14, 0.24, 42, 0, [0.28, 0.66, 0.5], [0, -0.55, 0.83], [1, 0, 0], [-0.34, 0.95, 0.05], 0, PD, PI],
  [0.95, 8, 20, 0.02, 0, 0, [0.36, 1.85, 0], [0.05, 0.9, -0.4], [1, 0, 0.1], [-0.3, 1.2, 0.3], 0, PD, PI], [1.2, -6, -14, 0.25, 44, 0, [0.28, 0.62, 0.5], [0, -0.55, 0.83], [1, 0, 0], [-0.34, 0.92, 0.05], 0, PD, PI], [1.7, 0, 0, 0.06, 20, 0, [0.3, 0.95, 0.35], [0, -0.2, 0.97], [1, 0, 0], [-0.3, 0.9, 0.1], 0, PD, PI], [2.4, 0, 0, 0.04, 14, 0, [0.3, 0.95, 0.32], [0, -0.2, 0.97], [1, 0, 0], [-0.3, 0.88, 0.1], 0, PD, PI]]);
