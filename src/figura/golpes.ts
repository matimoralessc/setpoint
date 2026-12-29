// Cuadros clave de cada golpe. Tiempo en segundos respecto del impacto.
// Posiciones [derecha, arriba, adelante] en metros desde el piso bajo la cadera, para un diestro de 1,85 m.
// Giros en grados: positivo = girado hacia el lado de la raqueta.
import { REALES } from './golpesReales';
/** Distancia de la mano al centro de las cuerdas. */
export const DULCE = 0.42;
export type V = [number, number, number];
export interface Clave {
  t: number; cad: number; hom: number; // giro de caderas y de hombros respecto del frente
  baja: number; incl: number; lado: number; // flexion (m), inclinacion adelante y lateral (grados)
  mano: V; eje: V; cara: V; izq: V; agarre: number; // agarre: 1 = la otra mano va en la raqueta
  pd?: V; pi?: V; // pies [derecha, alza, adelante]
}
export type NombreGolpe = 'drive' | 'reves2' | 'reves1' | 'cortado' | 'cortadoDrive' | 'voleaD' | 'voleaR' | 'smash' | 'saque' | 'dejadaD' | 'dejadaR' | 'globoD' | 'globoR' | 'willy';
type Fila = [t: number, cad: number, hom: number, baja: number, incl: number, lado: number, mano: V, eje: V, cara: V, izq: V, agarre: number, pd?: V, pi?: V];
const c = (f: Fila[]): Clave[] => f.map(([t, cad, hom, baja, incl, lado, mano, eje, cara, izq, agarre, pd, pi]) => ({ t, cad, hom, baja, incl, lado, mano, eje, cara, izq, agarre, pd, pi }));

export const claves = c;
const PD: V = [0.3, 0, 0], PI: V = [-0.3, 0, 0];
export const LISTA: Clave = c([[0, 0, 0, 0.17, 29, 0, [0.12, 0.92, 0.5], [-0.42, 0.72, 0.5], [0.5, 0.1, 0.8], [-0.1, 1.02, 0.58], 1, [PD[0] * 1.32, PD[1], PD[2]], [PI[0] * 1.32, PI[1], PI[2]]]])[0]; // agachado y abierto, como la foto jugador-espera
export const RELAJO: Clave = c([[0, 8, 3, 0.004, 4, 2, [0.31, 0.84, 0.12], [0.08, -0.42, 0.9], [0.9, 0.1, 0.1], [-0.3, 0.86, 0.08], 0, [0.17, 0, 0.05], [-0.13, 0, -0.05]]])[0];
export const PUNO: Clave = c([[0, -8, -16, 0.1, 10, 0, [0.34, 0.92, 0.1], [0.2, -0.3, 0.9], [0.9, 0.1, 0.1], [-0.17, 1.33, 0.36], 0, [0.24, 0, -0.1], [-0.24, 0, 0.12]]])[0];
const fd: V = [0.36, 0, -0.16], fi: V = [-0.24, 0, 0.24];   // semi abierto de drive
const bd: V = [0.06, 0, 0.32], bi: V = [-0.32, 0, -0.18];   // cerrado de reves
const cd: V = [0.06, 0, 0.36];                               // pie de adelante del cortado: impacto 12 cm mas alla
const sd: V = [0.2, 0, -0.3], si: V = [-0.08, 0, 0.18];      // perfil de saque

const BASE = {
  drive: c([
    [-0.8, 30, 52, 0.12, 14, 0, [0.3, 1.14, 0.3], [-0.1, 0.95, 0.12], [0.8, 0, 0.5], [0.12, 1.24, 0.36], 1, fd, fi],
    [-0.42, 70, 97, 0.15, 10, 4, [0.5, 1.28, -0.24], [0.12, 0.88, -0.42], [0.95, -0.1, 0.1], [0.3, 1.22, 0.46], 0, fd, fi],
    [-0.17, 48, 78, 0.18, 10, 6, [0.56, 0.88, -0.28], [0.3, -0.35, -0.86], [0.8, -0.5, 0.4], [-0.2, 1.2, 0.46], 0, fd, fi],
    [-0.055, 18, 34, 0.15, 10, 4, [0.55, 0.86, 0.1], [0.78, -0.16, -0.55], [0.55, -0.2, 0.8], [-0.36, 1.18, 0.3], 0, fd, fi],
    [0, 4, 10, 0.11, 10, 2, [0.47, 0.97, 0.37], [0.99, -0.03, 0.08], [0, -0.05, 1], [-0.36, 1.2, 0.2], 0, fd, fi],
    [0.08, -8, -14, 0.08, 10, 0, [0.22, 1.2, 0.55], [0.5, 0.5, 0.68], [-0.7, -0.3, 0.6], [-0.36, 1.22, 0.16], 0, fd, fi],
    [0.25, -24, -52, 0.06, 8, -2, [-0.2, 1.36, 0.28], [-0.5, 0.2, -0.82], [-0.6, -0.7, 0.2], [-0.36, 1.3, 0.2], 0, [0.3, 0, 0.02], fi],
    [0.42, -18, -40, 0.08, 11, -1, [-0.16, 1.18, 0.44], [-0.8, 0.45, 0.05], [-0.1, -0.5, 0.75], [-0.34, 1.16, 0.36], 0, [0.3, 0, 0.02], fi],
    [0.6, -4, -8, 0.1, 16, 0, [0.04, 1.0, 0.46], [-0.6, 0.45, 0.6], [0.5, 0, 0.8], [-0.14, 1.08, 0.54], 1, PD, PI]]),
  reves2: c([
    [-0.8, -30, -52, 0.12, 14, 0, [-0.16, 1.08, 0.34], [-0.3, 0.92, 0.12], [-0.8, 0, 0.5], [-0.2, 1.14, 0.36], 1, bd, bi],
    [-0.4, -58, -98, 0.15, 12, -4, [-0.4, 1.02, -0.02], [-0.25, 0.6, -0.75], [-0.9, 0, 0.3], [-0.42, 1.06, -0.06], 1, bd, bi],
    [-0.16, -42, -76, 0.18, 12, -5, [-0.42, 0.8, 0], [-0.4, -0.45, -0.8], [-0.7, -0.5, 0.5], [-0.44, 0.78, -0.04], 1, bd, bi],
    [-0.05, -24, -42, 0.15, 12, -3, [-0.38, 0.84, 0.2], [-0.82, -0.25, -0.5], [-0.5, -0.2, 0.85], [-0.45, 0.82, 0.15], 1, bd, bi],
    [0, -14, -20, 0.11, 12, -2, [-0.27, 0.96, 0.4], [-0.98, -0.04, 0.14], [0, -0.05, 1], [-0.35, 0.96, 0.4], 1, bd, bi],
    [0.08, 0, 6, 0.08, 10, 0, [-0.05, 1.18, 0.5], [-0.5, 0.5, 0.7], [0.7, -0.3, 0.6], [-0.1, 1.24, 0.55], 1, bd, bi],
    [0.25, 16, 46, 0.06, 8, 2, [0.24, 1.34, 0.24], [0.45, 0.25, -0.85], [0.6, -0.7, 0.2], [0.2, 1.46, 0.2], 1, bd, bi],
    [0.6, 3, 6, 0.1, 16, 0, [0.12, 0.98, 0.46], [-0.5, 0.5, 0.6], [0.5, 0, 0.8], [-0.1, 1.06, 0.54], 1, PD, PI]]),
  reves1: c([
    [-0.8, -32, -58, 0.12, 14, 0, [-0.16, 1.12, 0.34], [-0.25, 0.94, 0.1], [-0.8, 0, 0.5], [-0.3, 1.3, 0.3], 1, bd, bi],
    [-0.4, -62, -106, 0.16, 12, -4, [-0.4, 1.16, -0.04], [0.05, 0.86, -0.5], [-0.9, 0, 0.3], [-0.4, 1.4, -0.12], 1, bd, bi],
    [-0.16, -56, -92, 0.19, 14, -5, [-0.42, 0.84, 0.06], [-0.4, -0.42, -0.82], [-0.7, -0.5, 0.5], [-0.42, 0.96, -0.16], 0, bd, bi],
    [-0.05, -50, -74, 0.16, 14, -4, [-0.36, 0.86, 0.42], [-0.9, -0.2, -0.38], [-0.4, -0.2, 0.9], [-0.4, 0.98, -0.2], 0, bd, bi],
    [0, -46, -58, 0.12, 14, -3, [-0.2, 0.98, 0.63], [-0.98, 0.02, 0.2], [0, -0.04, 1], [-0.42, 1.0, -0.24], 0, bd, bi],
    [0.08, -45, -56, 0.08, 10, 0, [0.0, 1.32, 0.74], [-0.4, 0.75, 0.52], [0.5, -0.5, 0.7], [-0.46, 1.02, -0.3], 0, bd, bi],
    [0.26, -42, -54, 0.05, 6, 2, [0.37, 1.77, 0.59], [0.3, 0.92, 0.1], [0.8, -0.2, 0.5], [-0.5, 1.04, -0.34], 0, bd, bi],
    [0.42, -36, -46, 0.07, 9, 1, [0.4, 1.66, 0.58], [0.12, 0.95, 0.15], [0.7, -0.1, 0.6], [-0.52, 0.98, -0.16], 0, bd, bi],
    [0.65, -6, -8, 0.1, 16, 0, [0.14, 1.08, 0.42], [-0.35, 0.78, 0.4], [0.5, 0, 0.8], [-0.12, 1.16, 0.46], 1, PD, PI]]),
  cortado: c([
    [-0.7, -34, -62, 0.1, 14, 0, [-0.14, 1.24, 0.32], [-0.1, 0.97, 0.05], [-0.7, 0.2, 0.6], [-0.26, 1.4, 0.28], 1, cd, bi],
    [-0.34, -82, -126, 0.11, 14, -3, [-0.32, 1.44, -0.1], [0.32, 0.8, -0.5], [-0.8, 0.4, 0.4], [-0.28, 1.62, -0.22], 1, cd, bi],
    [-0.09, -70, -106, 0.1, 20, -3, [-0.49, 1.14, 0.14], [-0.72, 0.3, -0.6], [-0.4, 0.4, 0.8], [-0.42, 1.12, -0.24], 0, cd, bi],
    [0, -62, -96, 0.09, 25, -3, [-0.52, 0.94, 0.42], [-0.97, 0.17, 0.14], [0, 0.17, 1], [-0.44, 1.04, -0.3], 0, cd, bi],
    [0.1, -60, -94, 0.09, 25, -2, [-0.37, 0.73, 0.57], [-0.78, 0.07, 0.6], [0.25, 0.72, 0.6], [-0.46, 1.04, -0.34], 0, cd, bi],
    [0.3, -50, -72, 0.1, 19, 0, [0.0, 1.06, 0.8], [-0.2, 0.42, 0.88], [0.3, 0.85, -0.3], [-0.48, 1.06, -0.34], 0, cd, bi], // el brazo termina largo hacia la red y la cara abierta, mirando al cielo
    [0.42, -44, -60, 0.1, 18, 0, [0.04, 1.08, 0.76], [-0.2, 0.52, 0.83], [0.3, 0.8, 0], [-0.48, 1.05, -0.3], 0, cd, bi],
    [0.68, -4, -6, 0.1, 16, 0, [0.14, 1.06, 0.42], [-0.35, 0.78, 0.4], [0.5, 0, 0.8], [-0.12, 1.14, 0.46], 1, PD, PI]]),
  cortadoDrive: c([
    [-0.6, 28, 48, 0.14, 14, 0, [0.32, 1.26, 0.28], [0, 0.97, 0.1], [0.6, 0.2, 0.7], [0.04, 1.24, 0.42], 0, fd, fi],
    [-0.3, 46, 66, 0.16, 12, 2, [0.46, 1.42, 0], [0.25, 0.9, -0.3], [0.5, 0.4, 0.7], [-0.06, 1.2, 0.46], 0, fd, fi],
    [0, 12, 20, 0.18, 16, 2, [0.42, 1.0, 0.42], [0.95, 0.15, 0.2], [0, 0.32, 1], [-0.32, 1.12, 0.26], 0, fd, fi],
    [0.14, 0, 0, 0.17, 16, 0, [0.2, 0.86, 0.58], [0.6, 0.2, 0.75], [-0.3, 0.6, 0.7], [-0.34, 1.12, 0.22], 0, fd, fi],
    [0.6, 0, 0, 0.11, 18, 0, [0.12, 1.04, 0.42], [-0.35, 0.76, 0.45], [0.5, 0, 0.8], [-0.12, 1.12, 0.48], 1, PD, PI]]),
  voleaD: c([
    [-0.5, 12, 14, 0.16, 18, 0, [0.22, 1.14, 0.44], [0.1, 0.95, 0.2], [0.2, 0.1, 1], [-0.1, 1.16, 0.48], 0, [0.3, 0, -0.08], [-0.24, 0, 0.1]],
    [-0.13, 37, 46, 0.18, 18, 2, [0.42, 1.16, 0.28], [0.42, 0.9, -0.1], [0.2, 0.15, 1], [-0.16, 1.16, 0.46], 0, [0.32, 0, -0.1], [-0.12, 0, 0.34]],
    [0, 36, 30, 0.18, 20, 2, [0.415, 1.011, 0.475], [0.84, 0.52, 0.12], [0, 0.15, 1], [-0.26, 1.12, 0.4], 0, [0.32, 0, -0.1], [-0.1, 0, 0.42]],
    [0.12, 26, 22, 0.18, 20, 0, [0.33, 0.9, 0.62], [0.72, 0.52, 0.42], [-0.1, 0.35, 1], [-0.3, 1.12, 0.34], 0, [0.32, 0, -0.1], [-0.1, 0, 0.42]],
    [0.45, 0, 0, 0.14, 20, 0, [0.12, 1.06, 0.44], [-0.35, 0.76, 0.45], [0.5, 0, 0.8], [-0.12, 1.14, 0.5], 1, PD, PI]]),
  voleaR: c([
    [-0.5, -12, -16, 0.16, 18, 0, [-0.02, 1.12, 0.44], [-0.25, 0.94, 0.15], [-0.2, 0.1, 1], [-0.12, 1.3, 0.42], 1, [0.24, 0, 0.1], [-0.3, 0, -0.08]],
    [-0.14, -30, -48, 0.18, 18, -2, [-0.32, 1.12, 0.22], [-0.2, 0.96, -0.12], [-0.2, 0.15, 1], [-0.3, 1.36, 0.18], 1, [0.14, 0, 0.3], [-0.32, 0, -0.1]],
    [0, -37, -53, 0.18, 20, -2, [-0.415, 0.97, 0.515], [-0.62, 0.77, 0.12], [0, 0.15, 1], [-0.42, 1.08, -0.02], 0, [0.1, 0, 0.42], [-0.32, 0, -0.1]],
    [0.12, -32, -44, 0.18, 20, 0, [-0.3, 0.88, 0.6], [-0.55, 0.72, 0.42], [0.1, 0.35, 1], [-0.44, 1.06, -0.08], 0, [0.1, 0, 0.42], [-0.32, 0, -0.1]],
    [0.45, 0, 0, 0.14, 20, 0, [0.12, 1.06, 0.44], [-0.35, 0.76, 0.45], [0.5, 0, 0.8], [-0.12, 1.14, 0.5], 1, PD, PI]]),
  smash: c([
    [-0.75, 44, 66, 0.1, 0, 0, [0.4, 1.4, 0.0], [0.1, 0.95, 0.0], [0.6, 0, 0.7], [-0.05, 1.75, 0.35], 0, sd, si],
    [-0.36, 58, 92, 0.14, -8, 6, [0.42, 1.62, -0.22], [-0.05, 0.98, 0.1], [0.9, 0, 0.3], [0.1, 2.0, 0.3], 0, sd, si],
    [-0.24, 45, 76, 0.1, -8, 7, [0.38, 1.62, -0.23], [0.08, 0.05, -1], [0.85, 0, 0.35], [0, 1.78, 0.33], 0, sd, si], // la raqueta cae por detras
    [-0.12, 28, 52, 0.04, -6, 8, [0.3, 1.6, -0.2], [0.22, -0.62, -0.75], [0.6, 0, 0.8], [-0.1, 1.5, 0.35], 0, sd, si],
    [-0.05, 13, 26, 0, 1, 9, [0.26, 1.84, -0.02], [0.32, 0.2, -0.9], [0.8, 0, 0.5], [-0.12, 1.34, 0.3], 0, sd, si],
    [0, 4, 8, -0.03, 6, 10, [0.18, 2.1, 0.28], [0.02, 0.97, 0.2], [0, -0.2, 1], [-0.14, 1.2, 0.26], 0, sd, si],
    [0.12, -10, -18, 0, 13, 4, [0.04, 1.5, 0.66], [-0.1, -0.3, 0.95], [-0.2, -0.95, -0.2], [-0.16, 1.16, 0.2], 0, [0.2, 0, 0.1], si],
    [0.32, -22, -38, 0.1, 17, 0, [-0.3, 0.9, 0.42], [-0.8, -0.55, -0.05], [-0.4, -0.5, 0.5], [-0.24, 1.18, 0.16], 0, [0.2, 0, 0.25], [-0.2, 0, 0]],
    [0.75, 0, 0, 0.12, 20, 0, [0.12, 1.02, 0.42], [-0.42, 0.72, 0.5], [0.5, 0.1, 0.8], [-0.1, 1.1, 0.5], 1, PD, PI]]),
  // Saque: posicion de trofeo con tronco a 25 grados y rodilla delantera cerca de 65 (Jacquier-Bret y Gorce, 2024).
  saque: c([
    // De lado a la red (hombros a 78 grados): las manos se juntan delante del pecho, que mira al costado, y la raqueta apunta a la red.
    [-1.7, 70, 78, 0.04, 6, 0, [0.42, 1.06, 0.06], [-0.2, 0.3, 0.93], [0.9, 0.2, 0.1], [0.34, 1.12, 0.36], 0, sd, si],
    [-1.25, 68, 78, 0.08, 10, 0, [0.42, 0.82, -0.04], [0.05, -0.45, 0.85], [0.9, 0.1, 0.1], [0.32, 0.84, 0.3], 0, sd, si],
    [-0.92, 64, 84, 0.1, 4, 2, [0.5, 0.98, -0.3], [0.35, -0.1, -0.9], [0.6, -0.6, 0.4], [0.05, 1.72, 0.48], 0, sd, si],
    [-0.7, 66, 94, 0.16, -8, 6, [0.52, 1.3, -0.3], [0.2, 0.65, -0.65], [0.9, -0.1, 0.3], [0.08, 2.08, 0.32], 0, sd, si],
    [-0.42, 64, 100, 0.23, -22, 10, [0.44, 1.52, -0.26], [-0.12, 0.97, 0.12], [0.95, 0, 0.2], [0.12, 2.08, 0.3], 0, sd, si],
    [-0.27, 51, 84, 0.13, -18, 11, [0.38, 1.56, -0.25], [0.05, 0.05, -1], [0.85, 0, 0.3], [0.02, 1.9, 0.33], 0, sd, si],
    [-0.13, 34, 62, 0.02, -12, 12, [0.3, 1.58, -0.22], [0.22, -0.65, -0.72], [0.6, 0, 0.8], [-0.08, 1.45, 0.36], 0, sd, si],
    [-0.05, 16, 30, -0.08, 0, 13, [0.26, 1.84, -0.02], [0.35, 0.2, -0.9], [0.8, 0, 0.5], [-0.14, 1.3, 0.3], 0, sd, si],
    [0, 6, 12, -0.21, 8, 13, [0.16, 2.215, 0.28], [0.0, 0.97, 0.22], [0.05, -0.15, 1], [-0.14, 1.24, 0.26], 0, sd, [-0.09, 0, 0.34]],
    [0.12, -10, -14, -0.05, 22, 6, [0.06, 1.56, 0.7], [-0.1, -0.35, 0.93], [-0.4, -0.9, -0.2], [-0.16, 1.18, 0.2], 0, [0.2, 0, -0.36], [-0.1, 0, 0.42]], // va por el aire: cae con el pie de adelante dentro de la cancha
    [0.32, -22, -36, 0.12, 32, 0, [-0.32, 0.84, 0.44], [-0.8, -0.55, -0.05], [-0.4, -0.5, 0.5], [-0.24, 1.16, 0.18], 0, [0.2, 0, -0.3], [-0.12, 0, 0.44]],
    [0.85, 0, 0, 0.12, 20, 0, [0.12, 1.0, 0.42], [-0.42, 0.72, 0.5], [0.5, 0.1, 0.8], [-0.1, 1.1, 0.5], 1, PD, PI]]),
};

/** Dejada y globo se arman igual que el cortado, para que no se note antes: solo cambia lo que pasa despues del impacto. */
const desde = (b: Clave[], f: Fila[]) => [...b.filter((k) => k.t <= 0), ...c(f)];
const LISTO: Fila = [0.75, 0, 0, 0.12, 18, 0, [0.12, 1.04, 0.42], [-0.4, 0.74, 0.45], [0.5, 0, 0.8], [-0.12, 1.12, 0.48], 1, PD, PI];
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mez = (a: V, b: V, w: number) => a.map((x, i) => x + (b[i] - x) * w) as V;
/** Cuerpo de un jugador real (golpesReales.ts) con la raqueta y el punto de impacto de los cuadros de arriba, para que el juego no cambie. Los pies quedan mas abiertos que los suyos: pegaba casi parado.
 *  En las voleas el giro y la inclinacion siguen siendo los medidos en estudios; del jugador salen las manos y la altura. */
function real(g: keyof typeof REALES, entra: [number, number]): Clave[] {
  const b = BASE[g], cero = b.find((k) => k.t === 0)!, o = new Float64Array(CAMPOS), F = REALES[g], f0 = F.find((f) => f[0] === 0)!;
  const err = cero.mano.map((x, i) => x - f0[6 + i]) as V, fin = b[b.length - 1].t;
  const una = (f: number[]): Clave => {
    const t = f[0]; muestrear(b, t, o); const w = S(entra[0], entra[1], t) * (g === 'drive' ? 1 - S(0.2, 0.42, t) : 1 - S(fin * 0.46, fin * 0.95, t)), wg = g === 'voleaD' || g === 'voleaR' ? 0 : w, wi = g === 'smash' ? wg * (1 - 0.56 * S(-0.16, -0.02, t)) : wg, /* el remate captado se doblaba 50 grados adelante y 36 al lado a la vez: la cabeza se iba con el tronco */ v = (i: number): V => [o[i], o[i + 1], o[i + 2]], n = (i: number, x: number) => o[i] + (x - o[i]) * w;
    const wp = g === 'saque' ? 0.4 * (1 - S(-0.1, 0.1, t)) : 0.4, cerca = Math.exp(-((t / 0.13) ** 2)), baja = g === 'drive' || g === 'reves2' ? 0.1 * S(0.06, 0.2, t) : 0, mano = [0, 1, 2].map((i) => f[6 + i] + err[i] * cerca - (i === 1 ? baja : 0) + (i === 1 && g === 'saque' ? 0.13 * S(-0.8, -0.58, t) * S(-0.1, -0.22, t) : 0)) as V; // termina a la altura del menton: mas arriba el antebrazo tapaba la cara
    // armado de derecha: la cadera gira menos que los hombros, y el brazo libre cruza paralelo a la red
    const ar = g === 'drive' ? S(-0.85, -0.62, t) * S(-0.1, -0.27, t) : 0, cad = o[0] + (f[1] - o[0]) * wg, iz = mez(v(14), [f[9], f[10], f[11]], g === 'saque' ? w * S(-0.34, -0.14, t) : w); iz[1] += Math.max(0, 1.3 - iz[1]) * ar; if (g === 'drive') { const ab = S(-0.12, 0.02, t) * (1 - S(0.24, 0.45, t)); iz[0] -= 0.1 * ab; iz[2] -= 0.1 * ab; } // al pegar, el brazo libre se recoge a su lado y deja pasar al otro
    return { t, cad: cad - Math.max(0, cad - 84) * ar, hom: o[1] + (f[2] - o[1]) * wg, baja: n(2, f[3]) + (g === 'saque' ? 0.022 * Math.exp(-((t / 0.12) ** 2)) - 0.145 * Math.exp(-(((t - 0.06) / 0.085) ** 2)) + 0.03 * Math.exp(-(((t + 0.13) / 0.05) ** 2)) + 0.035 * Math.exp(-(((t - 0.29) / 0.07) ** 2)) : 0), incl: o[3] + (f[4] - o[3]) * (g === 'smash' ? wg * (1 - 0.8 * S(-0.16, -0.02, t)) : wi) + (g === 'saque' ? 6 * Math.exp(-(((t - 0.31) / 0.11) ** 2)) : 0), lado: o[4] + (f[5] - o[4]) * wi, mano: mez(v(5), mano, w), eje: v(8), cara: v(11), izq: iz, agarre: o[17],
      pd: mez(v(18), [f0[12], 0, f0[13]], w * wp), pi: mez(v(21), [f0[14], 0, f0[15]], w * wp) };
  };
  const l = [...b.filter((k) => k.t < F[0][0]), ...F.map(una), ...b.filter((k) => k.t > F[F.length - 1][0] + 0.03 && k.t <= fin)];
  return g === 'smash' ? l.map((k) => { const w = S(0.04, 0.16, k.t) * (1 - S(0.5, 0.72, k.t)); return { ...k, izq: [k.izq[0] - 0.16 * w, k.izq[1] + 0.04 * w, k.izq[2] - 0.2 * w] as V }; }) : l; // en el remate el brazo libre se abre a su lado: el otro termina cruzando por delante
}
/** De perfil el tronco se inclina hacia donde mira el pecho, no de costado hacia la red. En el impacto mandan los estudios. */
const haciaElPecho = (l: Clave[]) => l.map((k) => { const a = k.hom * 0.6 * S(0.05, 0.3, Math.abs(k.t)) * Math.PI / 180; return { ...k, incl: k.incl * Math.cos(a), lado: k.lado - k.incl * Math.sin(a) }; });
const CAMPOS = 27;
export const VECTOR = CAMPOS;
const cache = new Map<Clave, Float64Array>();
const vec = (k: Clave) => { let v = cache.get(k); if (!v) cache.set(k, (v = aVector(k, new Float64Array(CAMPOS)))); return v; };
BASE.cortado = haciaElPecho(BASE.cortado); BASE.reves1 = haciaElPecho(BASE.reves1);
/** La terminacion se sostiene: despues del final del golpe el reloj va mas lento, y recien ahi vuelve a la espera. */
const sostener = (G: Record<NombreGolpe, Clave[]>) => { for (const g in G) { const n = g as NombreGolpe, m = /^volea/.test(n) ? 0.08 : n === 'saque' || n === 'smash' ? 0.14 : 0.24; G[n] = G[n].map((k) => ({ ...k, t: k.t + m * S(0.24, 0.5, k.t) })); } return G; };
export const GOLPES: Record<NombreGolpe, Clave[]> = sostener({
  ...BASE, drive: real('drive', [-0.85, -0.7]), reves2: real('reves2', [-0.85, -0.7]), saque: real('saque', [-1.15, -0.8]), smash: real('smash', [-0.62, -0.4]), voleaD: real('voleaD', [-0.55, -0.35]), voleaR: real('voleaR', [-0.55, -0.35]),
  /** Gran Willy: de espaldas a la red, corriendo hacia el fondo, entre las piernas. La figura lo dibuja mirando hacia atras. */
  willy: c([
    [-0.7, 0, 0, 0.1, 16, 0, [0.34, 1.0, 0.3], [0.1, 0.5, 0.85], [0.9, 0.1, 0.1], [-0.36, 1.0, 0.2], 0, [0.2, 0, 0.1], [-0.2, 0, -0.05]],
    [-0.32, 6, 14, 0.12, 14, 0, [0.34, 1.3, 0.34], [0.1, 0.8, 0.55], [0.95, 0, 0.1], [-0.42, 1.1, 0.2], 0, [0.32, 0, 0.12], [-0.32, 0, -0.02]],
    [-0.12, 0, 4, 0.22, 26, 0, [0.16, 0.95, 0.44], [0, -0.75, 0.66], [0, 0.6, 0.8], [-0.5, 1.12, 0.14], 0, [0.4, 0, 0.04], [-0.4, 0, 0.04]],
    [0, 0, 0, 0.26, 34, 0, [0.03, 0.74, 0.3], [0, -0.87, -0.5], [0, -0.5, 0.87], [-0.52, 1.1, 0.12], 0, [0.42, 0, 0.02], [-0.42, 0, 0.02]],
    [0.09, 0, 0, 0.25, 34, 0, [0.02, 0.7, 0.2], [0, -0.6, -0.8], [0, -0.8, 0.6], [-0.5, 1.1, 0.12], 0, [0.42, 0, 0.02], [-0.42, 0, 0.02]],
    [0.3, 0, 0, 0.18, 24, 0, [0.16, 0.8, 0.4], [0, -0.7, 0.7], [0.2, 0.6, 0.7], [-0.42, 1.05, 0.15], 0, [0.36, 0, 0.02], [-0.36, 0, 0.02]],
    [0.7, 0, 0, 0.12, 18, 0, [0.12, 1.02, 0.42], [-0.4, 0.74, 0.45], [0.5, 0, 0.8], [-0.12, 1.1, 0.48], 0, PD, PI]]),
  dejadaR: desde(BASE.cortado, [
    [0.1, -60, -92, 0.12, 25, -2, [-0.44, 0.88, 0.53], [-0.92, 0.2, 0.34], [0.15, 0.65, 0.75], [-0.46, 1.04, -0.3], 0, cd, bi],
    [0.32, -44, -66, 0.12, 22, 0, [-0.24, 0.98, 0.58], [-0.62, 0.48, 0.58], [0.3, 0.8, 0.5], [-0.42, 1.06, -0.18], 0, cd, bi], LISTO]),
  dejadaD: desde(BASE.cortadoDrive, [
    [0.1, 8, 14, 0.13, 20, 1, [0.42, 0.9, 0.55], [0.92, 0.2, 0.34], [-0.15, 0.65, 0.75], [-0.34, 1.14, 0.26], 0, fd, fi],
    [0.32, 2, 4, 0.12, 20, 0, [0.28, 1.0, 0.58], [0.6, 0.5, 0.58], [-0.3, 0.8, 0.5], [-0.3, 1.14, 0.32], 0, fd, fi], LISTO]),
  globoR: desde(BASE.cortado, [
    [0.1, -52, -80, 0.07, 14, -2, [-0.36, 1.2, 0.58], [-0.78, 0.5, 0.42], [0.2, -0.4, 0.9], [-0.46, 1.04, -0.3], 0, cd, bi],
    [0.32, -28, -36, 0.02, 2, 0, [0.06, 1.7, 0.4], [-0.1, 0.95, 0.2], [0.6, -0.3, 0.7], [-0.42, 1.06, -0.12], 0, cd, bi], LISTO]),
  globoD: desde(BASE.cortadoDrive, [
    [0.1, 4, 6, 0.08, 12, 1, [0.36, 1.2, 0.6], [0.78, 0.5, 0.42], [-0.2, -0.4, 0.9], [-0.34, 1.16, 0.24], 0, fd, fi],
    [0.32, -10, -22, 0.02, 0, 0, [0.02, 1.7, 0.4], [0.05, 0.95, 0.2], [-0.6, -0.3, 0.7], [-0.32, 1.2, 0.24], 0, fd, fi], LISTO]),
});

/** El final de Nadal: despues del impacto la raqueta sube, pasa sobre la cabeza y termina en el mismo lado donde partio. Hasta el impacto es el drive de siempre. */
export const LAZO: Clave[] = [...GOLPES.drive.filter((k) => k.t <= 0.045), ...c([
  [0.1, -6, -8, 0.07, 6, 4, [0.4, 1.34, 0.5], [0.5, 0.84, 0.2], [-0.45, 0.05, 0.9], [-0.38, 1.2, 0.18], 0, fd, fi],
  [0.19, -10, -14, 0.05, 2, 6, [0.36, 1.66, 0.34], [0.05, 0.98, -0.2], [-0.25, 0.22, 0.95], [-0.4, 1.18, 0.14], 0, fd, fi],
  [0.3, -12, -16, 0.04, 0, 6, [0.3, 1.86, 0.14], [-0.42, 0.42, -0.8], [-0.1, 0.9, 0.42], [-0.42, 1.14, 0.14], 0, [0.32, 0, -0.06], fi],
  [0.44, -8, -10, 0.05, 2, 5, [0.38, 1.8, 0.04], [-0.3, 0.1, -0.95], [0.1, 0.99, 0.08], [-0.4, 1.12, 0.2], 0, [0.32, 0, -0.04], fi],
  [0.58, -4, -4, 0.07, 8, 2, [0.4, 1.5, 0.12], [0.1, 0.9, -0.42], [0.6, 0.3, 0.75], [-0.3, 1.14, 0.34], 0, [0.3, 0, 0], fi],
  [0.84, -2, -4, 0.1, 16, 0, [0.06, 1.1, 0.42], [-0.42, 0.72, 0.42], [0.5, 0, 0.8], [-0.13, 1.16, 0.48], 1, PD, PI]])];

/** El saque es un solo gesto: se promedian los cuadros vecinos para que nada se detenga y parta de nuevo. El latigazo y el impacto quedan intactos. */
{ const G = GOLPES.saque, a = G[0].t, z = G[G.length - 1].t, o = new Float64Array(VECTOR), l: Clave[] = [], ancho = (t: number) => 0.075 * (1 - S(-0.42, -0.24, t)) + 0.06 * S(0.2, 0.42, t);
  const T = [...Array(Math.round((z - a) / 0.05) + 1)].map((_, i) => a + i * 0.05).filter((t) => (t < -0.31 || t > 0.21) && t < z - 0.02).concat(G.map((k) => k.t).filter((t) => t >= -0.31 && t <= 0.21), z).sort((x, y) => x - y);
  for (const t of T) { const g = ancho(t), s = new Float64Array(VECTOR); let W = 0; for (let j = -8; j <= 8; j++) { const w = g > 0.002 ? Math.exp(-((j / 4) ** 2) / 2) : j ? 0 : 1; muestrear(G, t + (j / 4) * g, o); W += w; for (let i = 0; i < VECTOR; i++) s[i] += o[i] * w; }
    s.forEach((x, i) => { s[i] = x / W; }); /* vuelve por delante del cuerpo, sin rozarlo */ s[7] += 0.11 * S(0.3, 0.55, t) * (1 - S(0.7, 1, t)); const v = (i: number): V => [s[i], s[i + 1], s[i + 2]], carga = 0.045 + 0.1 * S(-1.45, -0.5, t), m = S(-1.7, -1.4, t) * (1 - S(-0.5, -0.3, t)); // las rodillas se cargan de corrido durante el lanzamiento
    l.push({ t, cad: s[0], hom: s[1], baja: s[2] + (carga - s[2]) * m, incl: s[3], lado: s[4], mano: v(5), eje: v(8), cara: v(11), izq: v(14), agarre: s[17], pd: v(18), pi: v(21) }); }
  GOLPES.saque = l; }

/** Botar la pelota antes de sacar. `s`: segundos desde que se paro a sacar. Alto de la palma y, si va en el aire, alto de la pelota. */
export const BOTES = { antes: 0.7, ciclo: 0.95, veces: 3 };
export function botar(s: number, o = { mano: 0, bola: -1, w: 0 }, veces = BOTES.veces, ciclo = BOTES.ciclo) {
  const { antes } = BOTES, c = s - antes, fin = ciclo * veces, u = c > 0 && c < fin ? c % ciclo : 0, t1 = 0.175, tf = 0.565, y0 = 0.78, v2 = (y0 - 0.033) * 2 / (tf - t1), a = u - 0.16;
  o.w = S(0, 0.55, s) * (1 - S(fin, fin + 0.6, c)); o.bola = -1;
  o.mano = 0.93 - 0.11 * S(0, 0.16, u) + 0.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, a / tf))) ** 2 + 0.11 * S(0.16 + tf, ciclo, u);
  if (a > 0 && a < tf) o.bola = a < t1 ? y0 - 3.4 * a - 4.95 * a * a : 0.033 + v2 * (a - t1) - (v2 / (tf - t1) / 2) * (a - t1) ** 2;
  return o;
}

/** Punto de contacto nominal: mano + raqueta en t = 0. */
export function contacto(n: NombreGolpe, dulce = DULCE): V {
  const k = GOLPES[n].find((x) => x.t === 0)!, l = Math.hypot(...k.eje);
  return [0, 1, 2].map((i) => k.mano[i] + (k.eje[i] / l) * dulce) as V;
}

export function aVector(k: Clave, o: Float64Array) {
  let i = 0;
  o[i++] = k.cad; o[i++] = k.hom; o[i++] = k.baja; o[i++] = k.incl; o[i++] = k.lado;
  for (const v of [k.mano, k.eje, k.cara, k.izq]) for (const x of v) o[i++] = x;
  o[i++] = k.agarre;
  for (const v of [k.pd ?? PD, k.pi ?? PI]) for (const x of v) o[i++] = x;
  while (i < CAMPOS) o[i++] = 0;
  return o;
}

/** Interpola los cuadros con una curva suave (Hermite de tiempos desiguales). */
export function muestrear(cl: Clave[], t: number, o: Float64Array) {
  const n = cl.length;
  if (t <= cl[0].t) return o.set(vec(cl[0]));
  if (t >= cl[n - 1].t) return o.set(vec(cl[n - 1]));
  let i = 0; while (cl[i + 1].t < t) i++;
  const a = cl[i], b = cl[i + 1], p = cl[i - 1], q = cl[i + 2], h = b.t - a.t, u = (t - a.t) / h;
  const A = vec(a), B = vec(b), P = p && vec(p), Q = q && vec(q);
  const h00 = (1 + 2 * u) * (1 - u) ** 2, h10 = u * (1 - u) ** 2, h01 = u * u * (3 - 2 * u), h11 = u * u * (u - 1);
  for (let j = 0; j < CAMPOS; j++) {
    const d = (B[j] - A[j]) / h;
    const m0 = P ? (((A[j] - P[j]) / (a.t - p.t)) * h + d * (a.t - p.t)) / (h + a.t - p.t) : 0;
    const m1 = Q ? (((Q[j] - B[j]) / (q.t - b.t)) * h + d * (q.t - b.t)) / (h + q.t - b.t) : 0;
    o[j] = h00 * A[j] + h10 * h * m0 + h01 * B[j] + h11 * h * m1;
  }
}

/** Punto de contacto nominal en el mundo, relativo al jugador que mira hacia `frente`. */
export function contactoMundo(a: { altura: number; zurdo: boolean }, g: NombreGolpe, frente: number) {
  if (g === 'willy') frente = -frente; const k = a.altura / 1.85, [d, y, f] = contacto(g), s = a.zurdo ? -1 : 1;
  return { x: -d * s * k * frente, y: y * k, z: f * k * frente };
}

/** Lo que amarra el cuerpo en un golpe: codo derecho, codo izquierdo, hombro derecho, hombro izquierdo (xyz cada uno) y peso (xz). Sale de los mismos jugadores que las manos. */
export const UNION = 14;
const corre = (t: number, g: NombreGolpe) => t + (/^volea/.test(g) ? 0.08 : g === 'saque' || g === 'smash' ? 0.14 : 0.24) * S(0.24, 0.5, t);
const UNIONES = Object.fromEntries(Object.entries(REALES).map(([g, F]) => [g, F.map((f) => [corre(f[0], g as NombreGolpe), ...f.slice(16)])])) as Record<string, number[][]>;
const SIN_CAPTURA: Partial<Record<NombreGolpe, number>> = { reves1: 1, cortado: 0.8, cortadoDrive: 0.8, dejadaD: 0.5, dejadaR: 0.5, globoD: 0.7, globoR: 0.7 };
/** Devuelve cuanto manda (0 a 1) y deja los datos en `o`. Sin captura solo se traslada el peso: atras al armar, adelante al soltar. */
export function unir(g: NombreGolpe, t: number, o: Float64Array, lazo = false) {
  o.fill(0); const F = UNIONES[g];
  if (!F) { const p = SIN_CAPTURA[g] ?? 0; o[13] = p * (t < 0 ? -0.1 * S(0, 0.32, -t) * (1 - S(0.5, 0.8, -t)) : 0.06 * S(0, 0.2, t) * (1 - S(0.3, 0.65, t))); return 0; }
  const a = F[0][0], z = F[F.length - 1][0], w = S(a, a + 0.22, t) * (1 - S(z - 0.3, z, t)) * (lazo ? 1 - S(0.02, 0.16, t) : 1); if (w <= 0) return 0;
  let i = 0; while (i < F.length - 2 && F[i + 1][0] < t) i++;
  const A = F[i], B = F[i + 1], u = Math.min(1, Math.max(0, (t - A[0]) / (B[0] - A[0]))); for (let k = 0; k < UNION; k++) o[k] = A[k + 1] + (B[k + 1] - A[k + 1]) * u; for (let k = 6; k < UNION; k++) o[k] *= w; return g === 'saque' || g === 'smash' || g.startsWith('volea') ? w * S(0.03, 0.14, Math.abs(t)) : w;
}
