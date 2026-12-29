import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pintar } from '../cancha/red';
import { HUESOS, REPOSO, type Hueso, alza, estira } from './huesos';
import { NORMAL, molde, type Cara } from './cara';
import { bandaY, cenir, PELO } from './pelo';
import { armarRostro, medida, materialOjo, materialPeloMalla, materialPestana, materialPiel, O, alaGorro } from './rostro';
import { modelo } from './modelo';
import { BORDE, CAPSULAS, materialCuerpo, toallaMat } from './tela';
export { HUESOS, LARGO, REPOSO, type Hueso } from './huesos';

// Cuerpo de cada jugador: el personaje de Mixamo (jugador.glb) con brazos y piernas propios y ropa pintada en tela.ts, mas gorro, vincha y munequeras.
// Medidas para 1,85 m; se escala segun la altura real. +Z al frente, -X es la derecha.
export interface Aspecto {
  altura: number; zurdo: boolean; piel: string; pelo: string; camiseta: string; short: string; zapatilla: string;
  camiseta2?: string; short2?: string; zapatilla2?: string; calceta?: string; diseno?: number; // diseno 0-6: ver tela.ts
  gorro?: string; gorroAtras?: boolean; vincha?: string; munequera?: string;
  peinado?: 'corto' | 'medio' | 'largo' | 'rizado' | 'rapado' | 'copete';
  /** Segun las hojas `jugador-*`: polo (color del cuello), tercer color, sin mangas, pirata; manga larga y rodillera van en el lado derecho, el tatuaje en el izquierdo. */
  cuello?: string; polo?: boolean; camiseta3?: string; calceta2?: string; disenoShort?: number; sinMangas?: boolean; pirata?: boolean; mangaLarga?: string; rodillera?: boolean; calza?: string; tatuaje?: boolean;
  nudo?: boolean; cola?: 'larga' | 'mono'; entradas?: number; /** La otra muneca; '' es sin munequera. */ munequera2?: string;
  /** Pieza aparte: `caras/<id>.json`, y si existe `caras/<id>.png` pintada encima. */
  cara?: Cara; dibujo?: string; contextura?: number; raqueta: string;
}

function rigido(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, h: Hueso) {
  g = pintar(g, color); const n = g.attributes.position.count, k = HUESOS.indexOf(h);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = k; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const campana = (x: number, c: number, g: number) => Math.exp(-(((x - c) / g) ** 2));
interface Datos { pos: number[]; nor: number[]; uv: number[]; si: number[]; sw: number[]; zona: number[]; abre: number[]; abren: number[]; idx: number[] }

/** Brazo con hombro, biceps, codo y antebrazo: [altura, medio ancho, medio fondo, corrimiento al frente]. */
const BRAZO = [[1.4, 0.034, 0.038, 0], [1.35, 0.039, 0.044, 0.002], [1.315, 0.0415, 0.048, 0.004], [1.28, 0.042, 0.049, 0.005], [1.245, 0.0395, 0.0455, 0.003], [1.215, 0.039, 0.042, 0], [1.19, 0.0395, 0.0415, -0.001], [1.165, 0.0395, 0.0412, 0], [1.135, 0.0385, 0.041, 0.002], [1.1, 0.0385, 0.041, 0.002], [1.06, 0.034, 0.0375, 0.001], [1.02, 0.029, 0.0345, 0], [0.985, 0.0255, 0.0325, 0], [0.955, 0.0245, 0.033, 0], [0.935, 0.0245, 0.033, 0]];
/** Un musculo como loma ovalada sobre la piel: angulo (0 afuera, 90 adelante, 180 adentro, 270 atras), ancho en radianes, altura y largo. */
const loma = (a: number, g: number, w: number, y: number, c: number, l: number) => { let e = Math.abs(a - (g * Math.PI) / 180); e = Math.min(e, Math.PI * 2 - e); return Math.exp(-((e / w) ** 2)) * campana(y, c, l); };
/** Relieve del brazo en metros. `f` de 0 a 1 es cuanto aprieta: con el codo doblado el biceps se junta y sube. */
function musculoBrazo(a: number, y: number, f = 0) {
  const L = (g: number, w: number, c: number, l: number) => loma(a, g, w, y, c, l);
  return 0.0085 * L(8, 0.85, 1.405, 0.042) + 0.0035 * L(60, 0.4, 1.415, 0.035) + 0.003 * L(305, 0.4, 1.41, 0.035) - 0.0045 * L(20, 0.7, 1.338, 0.016) // deltoides y su punta
    + (0.0062 + 0.0075 * f) * L(98, 0.62, 1.292 + 0.014 * f, 0.047 - 0.008 * f) - 0.0052 * L(32, 0.26, 1.27, 0.055) - 0.0052 * L(160, 0.28, 1.28, 0.05) // biceps y los surcos a sus lados
    + 0.0068 * L(312, 0.42, 1.325, 0.044) + 0.0055 * L(232, 0.42, 1.31, 0.05) - 0.0042 * L(272, 0.24, 1.268, 0.036) // triceps en herradura
    + 0.0042 * L(268, 0.33, 1.197, 0.015) + 0.0028 * L(172, 0.28, 1.203, 0.013) + 0.0022 * L(5, 0.28, 1.2, 0.012) - 0.0036 * L(92, 0.5, 1.2, 0.016) // codo y su pliegue
    + f * (0.0068 * L(270, 0.55, 1.197, 0.023) - 0.002 * L(222, 0.32, 1.2, 0.026) - 0.002 * L(318, 0.32, 1.2, 0.026) - 0.003 * L(270, 0.6, 1.245, 0.026) - 0.005 * L(90, 0.6, 1.2, 0.018)) // doblado: sale la punta del hueso, con un hueco a cada lado, y adelante se marca el pliegue
    + (0.0068 + 0.0025 * f) * L(48, 0.52, 1.14, 0.046) + 0.0056 * L(158, 0.62, 1.128, 0.046) + 0.0036 * L(318, 0.42, 1.115, 0.05) - 0.0038 * L(102, 0.24, 1.125, 0.045) - 0.0032 * L(278, 0.22, 1.1, 0.055) // antebrazo
    + 0.0026 * L(325, 0.3, 0.965, 0.012) + 0.0013 * L(82, 0.12, 0.99, 0.04) + 0.0013 * L(112, 0.12, 0.99, 0.04); // muneca y tendones
}
/** Sombra propia del relieve: un punto mas hundido que sus vecinos queda oscuro, y uno mas alto, claro. 0.5 es parejo. */
const hueco = (h: (a: number, y: number) => number, a: number, y: number, r: number) => { const e = 0.017, da = e / r, c = h(a, y); let m = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) m += h(a + i * da, y + j * e); return Math.min(1, Math.max(0, 0.5 + (c - m / 8) * 170)); };
/** Tubo con relieve, parejo en alturas: de las medidas de arriba saca anillos cada centimetro. */
function brazos(d: Datos) {
  const N = 28, Y: number[] = []; for (let y = 1.445; y > 0.935; y -= y < 1.256 && y > 1.146 ? 0.00625 : 0.0125) Y.push(y); /* el codo lleva el doble de anillos */ Y.push(0.935);
  const med = (y: number) => { let j = 0; while (j < BRAZO.length - 2 && BRAZO[j + 1][0] > y) j++; const p = BRAZO[j], q = BRAZO[j + 1], u = Math.min(1, Math.max(0, (p[0] - y) / (p[0] - q[0]))), v = u * u * (3 - 2 * u); return [1, 2, 3].map((k) => p[k] + (q[k] - p[k]) * (0.5 * u + 0.5 * v)); };
  for (const l of ['I', 'D'] as const) {
    const cx = REPOSO[`hom${l}`][1], cz = REPOSO[`hom${l}`][3], ih = HUESOS.indexOf(`hom${l}`), ic = HUESOS.indexOf(`cod${l}`), im = HUESOS.indexOf(`man${l}`), b0 = d.pos.length / 3, m = l === 'I' ? 1 : -1;
    const punto = (a: number, y: number, f: number, o: THREE.Vector3) => { const [rx, rz, dz] = med(y), c = Math.cos(a), s = Math.sin(a), h = musculoBrazo(a, y, f), k = S(1.445, 1.415, y) * 0.35 + 0.65; return o.set(cx + m * c * (rx * k + h), y, cz + dz + s * (rz * k + h)); };
    const normal = (a: number, y: number, f: number) => { const e = 0.004, u = punto(a + 0.06, y, f, new THREE.Vector3()).sub(punto(a - 0.06, y, f, new THREE.Vector3())), v = punto(a, y + e, f, new THREE.Vector3()).sub(punto(a, y - e, f, new THREE.Vector3())); return v.cross(u).multiplyScalar(m).normalize(); };
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    Y.forEach((y) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, n = normal(a, y, 0), n1 = normal(a, y, 1).sub(n); punto(a, y, 0, p); punto(a, y, 1, q).sub(p);
      d.pos.push(p.x, p.y, p.z); d.nor.push(n.x, n.y, n.z); d.uv.push(0.5, 0.5); d.abre.push(q.x, q.y, q.z); d.abren.push(n1.x, n1.y, n1.z); d.zona.push(6, hueco(musculoBrazo, a, y, 0.045));
      const wc = S(1.239, 1.161, y), wm = S(1.02, 0.945, y); d.si.push(ih, ic, im, 0); d.sw.push(1 - wc, wc * (1 - wm), wc * wm, 0); } });
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < N; i++) { const p = b0 + j * N + i, q = b0 + j * N + ((i + 1) % N); if (m > 0) d.idx.push(p, q, p + N, q, q + N, p + N); else d.idx.push(p, p + N, q, q, p + N, q + N); }
  }
}
/** Relieve de la pierna, como fraccion del radio. */
function musculoPierna(a: number, y: number, piel = 1) {
  const L = (g: number, w: number, c: number, l: number) => loma(a, g, w, y, c, l);
  return piel * (0.105 * L(226, 0.5, 0.402, 0.05) + 0.092 * L(312, 0.45, 0.42, 0.05) - 0.07 * L(268, 0.2, 0.395, 0.055) - 0.05 * L(268, 0.8, 0.325, 0.022) + 0.055 * L(90, 0.26, 0.37, 0.12) + 0.045 * L(35, 0.35, 0.4, 0.075) - 0.035 * L(62, 0.16, 0.39, 0.08) // gemelos, canto de la tibia
    + 0.145 * L(140, 0.42, 0.605, 0.032) + 0.105 * L(42, 0.42, 0.652, 0.05) + 0.07 * L(92, 0.35, 0.69, 0.05) - 0.055 * L(112, 0.17, 0.645, 0.035) - 0.05 * L(66, 0.17, 0.635, 0.035) // cuadriceps en gota
    + 0.085 * L(90, 0.36, 0.536, 0.02) - 0.07 * L(90, 0.5, 0.572, 0.012) - 0.05 * L(138, 0.22, 0.54, 0.022) - 0.05 * L(42, 0.22, 0.54, 0.022) + 0.03 * L(90, 0.2, 0.495, 0.014) // rotula
    - 0.06 * L(270, 0.5, 0.54, 0.028) + 0.05 * L(232, 0.2, 0.575, 0.035) + 0.05 * L(308, 0.2, 0.575, 0.035) - 0.045 * L(0, 0.24, 0.63, 0.07)); // tendones de atras
}
/** Pierna y calceta: [altura, x adentro, x afuera, z atras, z adelante], medidas del personaje, con pantorrilla y muslo mas marcados. */
const C = BORDE.calceta;
const PIERNA = [[0.73, 0.045, 0.189, -0.068, 0.1], [0.69, 0.049, 0.188, -0.067, 0.097], [0.65, 0.054, 0.186, -0.066, 0.092], [0.62, 0.058, 0.184, -0.065, 0.086], [0.59, 0.064, 0.181, -0.064, 0.077], [0.565, 0.071, 0.18, -0.063, 0.068], [0.54, 0.077, 0.18, -0.064, 0.063], [0.515, 0.08, 0.182, -0.069, 0.058], [0.49, 0.082, 0.186, -0.079, 0.046], [0.465, 0.082, 0.194, -0.091, 0.034], [0.44, 0.08, 0.201, -0.102, 0.027], [0.41, 0.079, 0.206, -0.111, 0.023], [0.38, 0.081, 0.207, -0.114, 0.018], [0.35, 0.086, 0.205, -0.112, 0.013], [0.32, 0.093, 0.201, -0.106, 0.009], [0.295, 0.099, 0.197, -0.101, 0.006], [C + 0.0008, 0.105, 0.194, -0.096, 0.003], [C, 0.1025, 0.1965, -0.0985, 0.0055], [0.24, 0.1065, 0.1955, -0.095, 0.003], [0.21, 0.111, 0.194, -0.09, 0.001], [0.18, 0.115, 0.192, -0.086, -0.001], [0.15, 0.117, 0.191, -0.084, 0.001], [0.12, 0.118, 0.194, -0.084, 0.008], [0.08, 0.118, 0.198, -0.084, 0.02]];
/** Las medidas con un anillo intermedio en la parte de piel, para que se marque el musculo. */
const ANILLOS = PIERNA.flatMap((r, i) => { const n = PIERNA[i + 1], a = PIERNA[Math.max(0, i - 1)], b = PIERNA[i + 2] ?? n; if (!n || r[0] <= C + 0.001 || n[0] <= C + 0.001) return [r]; return [r, r.map((v, k) => (k ? (9 * (v + n[k]) - a[k] - b[k]) / 16 : (v + n[k]) / 2))]; });
function piernas(d: Datos) {
  const N = 32, M = ANILLOS.length, B0 = ANILLOS.findIndex((r) => r[0] < C + 0.001), B1 = B0 + 1;
  for (const l of ['I', 'D'] as const) {
    const m = l === 'I' ? 1 : -1, ih = HUESOS.indexOf(`mus${l}`), ir = HUESOS.indexOf(`rod${l}`), ip = HUESOS.indexOf(`pie${l}`), b0 = d.pos.length / 3, P: THREE.Vector3[] = [];
    for (const [y, x0, x1, z0, z1] of ANILLOS) for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), zc = z0 + (z1 - z0) * 0.52;
      const piel = y > C ? 1.5 : 0.35; // angulo: 0 afuera, 90 adelante, 180 adentro, 270 atras
      const k = (1 + musculoPierna(a, y, piel)) * (1 - 0.09 * campana(y, 0.38, 0.1)); // pantorrilla de corredor
      P.push(new THREE.Vector3(m * ((x0 + x1) / 2 + (c * k * (x1 - x0)) / 2), y, zc + s * k * (s > 0 ? z1 - zc : zc - z0)));
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const p = P[j * N + i], borde = j === B0 || j === B1 ? j : -1, u = P[Math.max(borde === B1 ? B1 : 0, j - 1) * N + i], v = P[Math.min(borde === B0 ? B0 : M - 1, j + 1) * N + i];
      const n = P[j * N + ((i + 1) % N)].clone().sub(P[j * N + ((i + N - 1) % N)]).cross(u.clone().sub(v)).normalize().multiplyScalar(-m); if (n.x * (p.x - m * 0.146) + n.z * (p.z + 0.02) < 0) n.negate();
      d.pos.push(p.x, p.y, p.z); d.nor.push(n.x, n.y, n.z); d.uv.push(0.5, 0.5); d.abre.push(0, 0, 0); d.abren.push(0, 0, 0); d.zona.push(7, p.y > C ? hueco((a, y) => musculoPierna(a, y) * 0.055, (i / N) * Math.PI * 2, p.y, 0.055) : 0.5);
      const wr = S(0.62, 0.44, p.y), wp = S(0.18, 0.09, p.y); d.si.push(ih, ir, ip, 0); d.sw.push(1 - wr, wr * (1 - wp), wr * wp, 0);
      if (j < M - 1) { const a = b0 + j * N + i, b = b0 + j * N + ((i + 1) % N); if (m > 0) d.idx.push(a, b, a + N, b, b + N, a + N); else d.idx.push(a, a + N, b, b, a + N, b + N); }
    }
  }
}
/** El personaje original casi no tiene cuello: la polera y los hombros bajan esto y el cuello se alarga, con la cabeza en su lugar. */
const BAJA = 0.02, baja = (y: number) => BAJA * S(1.4, 1.54, y);
/** Caida del hombro: la polera del personaje traia el borde levantado, como hombreras. */
const TECHO = [[0, 1.62], [0.07, 1.572], [0.1, 1.549], [0.14, 1.534], [0.175, 1.521], [0.205, 1.502], [0.23, 1.475], [0.25, 1.44], [0.27, 1.392]];
const techo = (x: number) => { let i = 0; while (i < TECHO.length - 2 && TECHO[i + 1][0] < x) i++; const [a, b] = [TECHO[i], TECHO[i + 1]]; return a[1] + (b[1] - a[1]) * Math.min(1, (x - a[0]) / (b[0] - a[0])); };
/** Espalda de la polera: la original se metia en la cintura y salia de golpe, como un escalon. La tela cuelga desde los omoplatos. */
const LOMO = [[1.08, 0], [1.11, 0.007], [1.14, 0.018], [1.17, 0.0215], [1.2, 0.022], [1.23, 0.0195], [1.26, 0.0155], [1.29, 0.0145], [1.32, 0.015], [1.35, 0.007], [1.38, 0.003], [1.41, 0]];
const lomo = (y: number) => { if (y <= 1.08 || y >= 1.41) return 0; const i = Math.min(LOMO.length - 2, Math.floor((y - 1.08) / 0.03)), [a, b] = [LOMO[i], LOMO[i + 1]]; return a[1] + (b[1] - a[1]) * ((y - a[0]) / (b[0] - a[0])); };
/** Contorno de la cintura de la polera, de adelante hacia atras, a 1,06 y a 1,20 m: entre ambas la tela baja pareja. */
const TALLE = [[0.152, 0.161, 0.174, 0.182, 0.178, 0.165, 0.147, 0.131], [0.134, 0.145, 0.158, 0.171, 0.169, 0.159, 0.146, 0.136]];
const talle = (an: number, y: number) => { const t = Math.min(7, Math.max(0, (an / Math.PI) * 8 - 0.5)), i = Math.min(6, Math.floor(t)), f = t - i, g = (F: number[]) => F[i] + (F[i + 1] - F[i]) * f, u = Math.min(1, Math.max(0, (y - 1.06) / 0.14)); return g(TALLE[0]) * (1 - u) + g(TALLE[1]) * u; };
/** Cuanto de la contextura le toca a cada parte: un robusto tiene mas hombro y muslo, no mas muneca ni tobillo. */
const macizo = (z: number, y: number) => (z === 6 ? 0.05 + 0.45 * S(0.98, 1.12, y) + 0.5 * S(1.18, 1.31, y) : z === 7 ? 0.15 + 0.25 * S(0.2, 0.36, y) + 0.45 * S(0.46, 0.62, y) : z === 2 ? 0.85 : z === 4 ? 0.3 : 1);
let datos: Datos | undefined;
/** Cuerpo comun: la polera sin las mangas largas de Mixamo, mas brazos y piernas propios. */
function preparar(): Datos {
  const g = modelo!.cuerpo, A = g.attributes, n = A.position.count, d: Datos = { pos: [], nor: [], uv: [], si: [], sw: [], zona: [], abre: [], abren: [], idx: [] }, br = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let w = 0; for (let j = 0; j < 4; j++) { const p = A.skinWeight.getComponent(i, j); d.si.push(A.skinIndex.getComponent(i, j)); d.sw.push(p); if (/^(hom|cod|man)/.test(HUESOS[A.skinIndex.getComponent(i, j)])) w += p; }
    d.pos.push(A.position.getX(i), A.position.getY(i), A.position.getZ(i)); d.nor.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); d.uv.push(A.uv.getX(i), A.uv.getY(i)); for (const k of ['abre', 'abren'] as const) d[k].push(A[k].getX(i), A[k].getY(i), A[k].getZ(i));
    br[i] = w > 0.5 ? 1 : 0; d.zona.push(A.zona.getX(i), br[i]);
  }
  const I = g.index!, bajo = (i: number) => { const z = A.zona.getX(i), y = A.position.getY(i); return (z === 1 && br[i] && y < BORDE.manga) || (z === 2 && y < BORDE.short) || z === 3 || (z === 0 && y < 0.74); }, alto = (i: number) => A.zona.getX(i) === 0 && A.position.getY(i) > 1.3 && Math.abs(A.position.getX(i)) < 0.2; // la cabeza y el cuello vienen de rostro.ts
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(bajo(a) && bajo(b) && bajo(c)) && !(alto(a) && alto(b) && alto(c))) d.idx.push(a, b, c); }
  brazos(d); piernas(d); return d;
}
/** Gorro de seis panos con visera curva, cortado sobre la cabeza de cada uno: sigue el mapa del craneo con un poco de aire. */
function gorro(a: Aspecto, mapa: (az: number, el: number) => number) {
  const CZ = -0.026, radio = (az: number, el: number) => { let r = 0.11; for (let k = 0; k < 6; k++) { const x = Math.sin(az) * Math.cos(el) * r, y = Math.sin(el) * r, z = CZ + Math.cos(az) * Math.cos(el) * r, l = Math.hypot(x, y, z); r += mapa(Math.atan2(x, z), Math.asin(y / l)) - l; } return r; }; // medido desde el centro del craneo: el boton queda al medio de la copa
  const base = new THREE.Color(a.gorro), N = 72, M = 14, V = 24, L = 6, pos: number[] = [], col: number[] = [], idx: number[] = [], d = a.gorroAtras ? Math.PI : 0;
  const liso = (az: number, el: number) => { let s = 0; for (const [x, y] of [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.12], [0, -0.12], [0.3, 0], [-0.3, 0]]) s += radio(az + x, Math.min(1.5, el + y)); return s / 7; };
  let techo = 0; for (let i = 0; i < 24; i++) techo += liso((i / 24) * Math.PI * 2, 1.3) / 24; const cae = (liso(0, 1.1) - liso(Math.PI, 1.1)) / 2 / Math.cos(1.1); // arriba todos los panos llegan al mismo punto
  const punto = (az: number, el: number, u: number) => { const fr = Math.max(0, Math.cos(az - d)), c0 = S(0.85, 1.45, el), r = Math.max(liso(az, el), radio(az, el) - 0.002) * (1 - c0) + (techo + cae * Math.cos(el) * Math.cos(az) + 0.007 * Math.sin(el) ** 10) * c0 + 0.0085 + 0.006 * Math.sin(u * Math.PI) * (1 + 0.8 * fr), c = Math.cos(el) * r; return [Math.sin(az) * c, O.y + Math.sin(el) * r, CZ + Math.cos(az) * c]; };
  const borde = (az: number) => { let lo = -0.5, hi = 1; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2, q = punto(az, m, 0); if (q[1] < alaGorro(q[2], !!a.gorroAtras)) lo = m; else hi = m; } return lo; };
  const pinta = (k: number) => col.push(base.r * k, base.g * k, base.b * k);
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const az = d + (i / N) * Math.PI * 2, e0 = borde(az), u = j / M; pos.push(...punto(az, e0 + (Math.PI / 2 - e0) * u, u)); pinta((i % 12 === 0 && j < M ? 0.84 : 1) * (j === 0 ? 0.86 : 1));
    if (j < M) { const p = j * N + i, q = j * N + ((i + 1) % N); idx.push(p, q, p + N, q, q + N, p + N); } }
  // visera: nace pegada al borde y su largo llega a cero en las puntas, sin cortes
  const b0 = pos.length / 3, z = a.gorroAtras ? -1 : 1;
  for (const cara of [0, 1]) for (let j = 0; j <= L; j++) for (let i = 0; i <= V; i++) { const v = (i / V) * 2 - 1, az = d + v * 0.98, q = punto(az, borde(az), 0), w = j / L, l = 0.085 * Math.sqrt(1 - v * v) * w;
    pos.push(q[0] * (1 + l * 0.9), q[1] + 0.004 - l * 0.2 - 0.042 * v * v * w * Math.sqrt(1 - v * v) - l * l * 1.6 - (cara ? 0.0035 : 0), q[2] + z * l); pinta(cara ? 0.55 : 1); }
  const K = (L + 1) * (V + 1), cuadro = (p: number, q: number, r: number, t: number) => idx.push(p, q, r, q, t, r);
  for (let i = 0; i < V; i++) { for (let j = 0; j < L; j++) { const p = b0 + j * (V + 1) + i, q = p + V + 1; cuadro(p, q, p + 1, q + 1); cuadro(p + K, p + K + 1, q + K, q + K + 1); } const e = b0 + L * (V + 1) + i; cuadro(e, e + K, e + 1, e + K + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  for (let i = M * N; i < (M + 1) * N; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
  const cima = punto(d, Math.PI / 2, 1), bot = pintar(new THREE.SphereGeometry(0.007, 10, 6).scale(1, 0.45, 1).translate(0, cima[1], cima[2]), a.gorro!); bot.deleteAttribute('uv');
  return mergeGeometries([g.toNonIndexed(), bot.index ? bot.toNonIndexed() : bot]);
}
/** Punta suelta de la vincha anudada atras. */
function cinta(s: number, largo: number) { const g = new THREE.PlaneGeometry(0.021, largo, 1, 5).translate(0, -largo / 2, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = -y / largo; P.setXYZ(i, P.getX(i) * (0.6 + 0.5 * k) + s * (0.004 + 0.018 * k), y + 1.77, -0.112 - 0.012 * Math.sin(k * 2.6)); } g.computeVertexNormals(); return g; }
/** Cuello de polo: banda doblada hacia afuera, abierta adelante. */
function solapa(gordo: number) {
  const N = 40, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const t = Math.PI / 2 + 0.16 + (i / N) * (Math.PI * 2 - 0.32), sn = Math.sin(t), cs = Math.cos(t), fr = Math.max(0, sn), at = Math.max(0, -sn), la = Math.abs(cs), pico = S(0.75, 0.97, fr), r = 0.0795 + 0.004 * at, y = 1.576 + 0.036 * at - 0.004 * fr;
    for (const [o, h] of [[0.0005, -0.006], [0.003, 0.009], [0.01, 0.008], [0.034 + 0.016 * la + 0.004 * at, -0.027 - 0.016 * pico - 0.016 * at]]) { const k = r + gordo * 0.4 + o; pos.push(cs * k, y + h, -0.012 + sn * k); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const p = i * 4 + j, q = p + 4; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Anillo de toalla alrededor de algo ovalado. */
const anillo = (rx: number, rz: number, alto: number, gordo: number) => new THREE.LatheGeometry([[-1, 0], [-0.92, 0.8], [-0.5, 1], [0.5, 1], [0.92, 0.8], [1, 0]].map(([y, r]) => new THREE.Vector2(1 + (r * gordo) / rx, (y * alto) / 2)), 28).scale(rx, 1, rz);


/** Hombro al aire: reparte la esquina del deltoides entre los puntos vecinos. La malla tiene pocos ahi y el contorno quebraba de golpe. */
let vecinos: { de: number[][]; junto: number[][] } | undefined;
function redondear(d: Datos, pos: Float32Array) {
  if (!vecinos) { // puntos repetidos en las costuras: se mueven juntos
    const por = new Map<string, number>(), grupo: number[] = [], junto: number[][] = [], de: Set<number>[] = [];
    for (let i = 0; i < d.pos.length / 3; i++) { const c = `${d.pos[i * 3].toFixed(4)},${d.pos[i * 3 + 1].toFixed(4)},${d.pos[i * 3 + 2].toFixed(4)},${d.zona[i * 2]}`; let k = por.get(c); if (k === undefined) { k = junto.length; por.set(c, k); junto.push([]); de.push(new Set()); } grupo[i] = k; junto[k].push(i); }
    for (let i = 0; i < d.idx.length; i += 3) { const t = [grupo[d.idx[i]], grupo[d.idx[i + 1]], grupo[d.idx[i + 2]]]; for (const x of t) for (const y of t) if (x !== y) de[x].add(y); }
    vecinos = { junto, de: de.map((s) => [...s]) };
  }
  const { junto, de } = vecinos, zona: number[] = [], peso: number[] = [];
  junto.forEach((l, k) => { const i = l[0], x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = d.zona[i * 2]; const w = (z === 1 && d.zona[i * 2 + 1]) || z === 6 ? S(1.33, 1.38, y) * S(0.185, 0.215, x) : 0; if (w > 0.01) { zona.push(k); peso.push(w); } });
  for (let v = 0; v < 10; v++) { const f = v % 2 ? -0.42 : 0.55, sale = zona.map((k, n) => { const m = [0, 0, 0]; for (const o of de[k]) for (let e = 0; e < 3; e++) m[e] += pos[junto[o][0] * 3 + e] / de[k].length; return m.map((x, e) => (x - pos[junto[k][0] * 3 + e]) * f * peso[n]); }); // alisar y devolver volumen, para que no se encoja
    zona.forEach((k, n) => { for (const i of junto[k]) for (let e = 0; e < 3; e++) pos[i * 3 + e] += sale[n][e]; }); }
}

export function crearCuerpo(a: Aspecto) {
  const h = {} as Record<Hueso, THREE.Bone>;
  for (const n of HUESOS) {
    const [padre, x, y, z] = REPOSO[n], b = (h[n] = new THREE.Bone());
    if (padre) { const p = REPOSO[padre]; b.position.set(x - p[1], y - p[2], z - p[3]); h[padre].add(b); } else b.position.set(x, y, z);
  }
  const raiz = new THREE.Group(); raiz.add(h.cadera); raiz.updateMatrixWorld(true);
  const esq = new THREE.Skeleton(HUESOS.map((n) => h[n])), mallas: THREE.SkinnedMesh[] = [], abre = new THREE.Vector2(), mueve = new THREE.Vector4(), aprieta = new THREE.Vector2(), cap = { a: Array.from({ length: CAPSULAS }, () => new THREE.Vector4(0, -9, 0, 0.01)), b: Array.from({ length: CAPSULAS }, () => new THREE.Vector3(0, -9, 0)) }; // abre: cuanto se relaja cada mano (izquierda, derecha)
  const poner = (g: THREE.BufferGeometry, m: THREE.Material) => { const s = new THREE.SkinnedMesh(g, m); s.bind(esq, new THREE.Matrix4()); s.frustumCulled = false; mallas.push(s); };
  if (modelo) { // en las pruebas sin navegador solo existe el esqueleto
    const d = (datos ??= preparar()), n = d.pos.length / 3, gordo = ((a.contextura ?? 1) - 1) * 0.11, pos = new Float32Array(n * 3), p = new THREE.Vector3(), q = new THREE.Vector3(), M = molde(a.cara ?? NORMAL), cu = (a.cara?.cuello ?? 1) - 1, afinar = (v: THREE.Vector3) => { const an = 1 - 0.17 * S(1.5, 1.545, v.y) * S(1.602, 1.582, v.y); v.x *= an; if (v.z < 0) v.z = -0.012 + (v.z + 0.012) * (an * 0.5 + 0.5); const w = S(1.465, 1.525, v.y) * S(1.625, 1.575, v.y + S(0.0, 0.05, v.z) * 0.035); v.x *= 1 + cu * w; v.z += (v.z + 0.02) * cu * 0.6 * w; v.y -= baja(v.y) * (1 - S(1.5, 1.59, v.y)); }, nor = Float32Array.from(d.nor), quieta = new Float32Array(d.nor.length), sm = a.sinMangas, abreP = sm ? d.abre.slice() : d.abre, si = sm ? d.si.slice() : d.si, sw = sm ? d.sw.slice() : d.sw; // quieta: la cabeza sin estirar, para pintarla
    for (let i = 0; i < n; i++) {
      p.fromArray(d.pos, i * 3); q.fromArray(d.nor, i * 3); const z = d.zona[i * 2], br = d.zona[i * 2 + 1];
      if (z !== 4 && p.y < 1.5 && !(z === 0 && p.y > 0.7)) p.addScaledVector(q, gordo * macizo(z, p.y));
      if (z === 1 && br && a.sinMangas) { // hombro al aire: la manga se pega al brazo
        const l = p.x > 0 ? 'homI' : 'homD', cx = REPOSO[l][1], cz = REPOSO[l][3], f = S(1.45, 1.33, p.y), k = Math.max(0, BRAZO.findIndex((b) => b[0] <= p.y) - 1), b0 = BRAZO[k], b1 = BRAZO[k + 1], u = Math.min(1, Math.max(0, (b0[0] - p.y) / (b0[0] - b1[0]))), rx = b0[1] + (b1[1] - b0[1]) * u + gordo, rz = b0[2] + (b1[2] - b0[2]) * u + gordo, dz = b0[3] + (b1[3] - b0[3]) * u;
        const dx = p.x - cx, dy = p.z - cz - dz, m = Math.hypot(dx / rx, dy / rz) || 1; const an = Math.atan2(dy, dx * Math.sign(p.x)), le = Math.hypot(dx, dy) || 1, h = (y: number, g = an) => musculoBrazo(g, y, 0) * S(1.36, 1.31, y), e = 1 / m + (h(p.y) + 0.0012) / le - 1; p.x += dx * e * f; p.z += dy * e * f; // con el mismo relieve del brazo, asi no se nota donde termina una malla y empieza la otra
        const nl = Math.hypot(dx / (rx * rx), dy / (rz * rz)) || 1, da = (h(p.y, an + 0.06) - h(p.y, an - 0.06)) / 0.12 / rx, dh = (h(p.y + 0.004) - h(p.y - 0.004)) / 0.008, sx = Math.sign(p.x); q.fromArray(nor, i * 3).lerp(new THREE.Vector3(dx / (rx * rx) / nl + da * Math.sin(an) * sx, -dh, dy / (rz * rz) / nl - da * Math.cos(an)), f * 0.95).normalize().toArray(nor, i * 3); // la luz sigue al brazo, no a la tela
        { const v = S(1.36, 1.3, p.y), dm = (musculoBrazo(an, p.y, 1) - musculoBrazo(an, p.y, 0)) * v; abreP[i * 3] = sx * Math.cos(an) * dm; abreP[i * 3 + 2] = Math.sin(an) * dm; // se infla con el biceps y, donde termina, sigue solo al brazo
          const ih = HUESOS.indexOf(l); let hu = -1, menor = 0; for (let j = 0; j < 4; j++) { if (si[i * 4 + j] === ih && sw[i * 4 + j] > 0) hu = j; if (sw[i * 4 + j] < sw[i * 4 + menor]) menor = j; }
          if (hu < 0) { hu = menor; si[i * 4 + hu] = ih; sw[i * 4 + hu] = 0; } let to = 0; for (let j = 0; j < 4; j++) to += sw[i * 4 + j]; for (let j = 0; j < 4; j++) sw[i * 4 + j] = (sw[i * 4 + j] / (to || 1)) * (1 - v) + (j === hu ? v : 0); }
      } else if (z === 1 && br) { // manga corta y suelta
        const l = p.x > 0 ? 'homI' : 'homD', f = 0.19 * S(1.47, 1.29, p.y), dx = p.x - REPOSO[l][1], fuera = dx * p.x > 0; p.x += dx * f * (fuera ? 1 : 0.35); p.z += (p.z - REPOSO[l][3]) * f;
      } else if (z === 1) p.addScaledVector(q, 0.004 + 0.012 * S(1.34, 1.08, p.y)); // la polera cae, no aprieta
      else if (z === 7 && a.pirata) { const f = 0.016 * S(0.4, 0.43, p.y) + 0.006 * S(0.43, 0.6, p.y); p.x += q.x * f; p.z += q.z * f; }
      else if (z === 2 && a.pirata) { p.x += q.x * 0.008; p.z += q.z * 0.008; }
      else if (z === 2) { const f = 0.004 + 0.013 * S(0.86, 0.64, p.y); p.x += q.x * f * (q.x * p.x > 0 ? 1 : 0.3); p.z += q.z * f; }
      else if (z === 4 && (p.y < 0.03 || (q.y < -0.4 && p.y < 0.07))) { p.x += (p.x - Math.sign(p.x) * (0.158 + 0.09 * Math.max(0, p.z))) * 0.04; p.y = 0.002 + 0.16 * Math.max(0, p.z - 0.13); } // suela plana, sin toperoles
      else if (z === 0 && p.y > 1.55) { const ux = d.uv[i * 2], uy = d.uv[i * 2 + 1], ojo = ux > 0.81 && uy > 0.42 && uy < 0.53; if (!ojo) { M.girar(p, q.fromArray(nor, i * 3)); q.toArray(nor, i * 3); } p.toArray(quieta, i * 3); if (ojo) { M.ojo(p); if (a.cara?.puntos) p.z -= 0.0012; } else M.mover(p); afinar(p); p.toArray(pos, i * 3); continue; }
      if (z === 0 && p.y > 1.46 && Math.abs(p.x) < 0.1) { p.toArray(quieta, i * 3); afinar(p); p.toArray(pos, i * 3); continue; }
      p.toArray(quieta, i * 3); if (z === 1 && !br && p.z < 0) { const at = S(-0.005, -0.06, p.z); p.z -= lomo(p.y) * at; const fr = at * S(1.02, 1.07, p.y) * S(1.28, 1.2, p.y); if (fr > 0) { q.fromArray(nor, i * 3); q.y *= 1 - 0.85 * fr; q.normalize().toArray(nor, i * 3); } }
      if (z === 1 && !br && p.y > 1.05 && p.y < 1.22) { const f = S(1.05, 1.08, p.y) * S(1.22, 1.17, p.y), an = Math.atan2(Math.abs(p.x), p.z - 0.01), R = Math.hypot(p.x, p.z - 0.01), k = 1 + ((talle(an, p.y) + gordo) / R - 1) * f; p.x *= k; p.z = 0.01 + (p.z - 0.01) * k; q.fromArray(nor, i * 3); q.lerp(new THREE.Vector3(p.x / R, 0.05, (p.z - 0.01) / R), f * 0.85).normalize().toArray(nor, i * 3); }
      if (z === 1) { const k = 1 - 0.1 * S(1.5, 1.56, p.y); p.x *= k; p.z = (p.z + 0.012) * k - 0.012; p.y -= baja(p.y); const t = techo(Math.abs(p.x)) + (a.sinMangas && br ? -0.004 : 0); if (p.y > t) p.y = t + (p.y - t) * 0.25; }
      if (z === 1 && br || z === 6 && p.y > 1.3) { // deltoides: volumen redondo entre el borde de la polera y el brazo, arriba, afuera y atras
        const s = Math.sign(p.x), J = REPOSO[s > 0 ? 'homI' : 'homD'], ax = (p.x - J[1]) * s, ay = p.y - J[2], az = p.z - J[3], l = Math.hypot(ax, ay, az) || 1, e = 0.013 * campana(Math.atan2(ax, ay), 0.85, 0.55) * S(0.012, 0.045, Math.hypot(ax, ay)) * (az > 0 ? S(0.09, 0.02, az) : 1);
        p.x += (ax / l) * s * e; p.y += (ay / l) * e; p.z += (az / l) * e; }
      if (z === 6 && a.sinMangas && p.y > 1.3) { const w = S(1.3, 1.345, p.y), J = REPOSO[p.x > 0 ? 'homI' : 'homD'], e = 1 - (0.1 + 0.22 * S(1.35, 1.42, p.y)) * w; p.x = J[1] + (p.x - J[1]) * e; p.z = J[3] + (p.z - J[3]) * e; for (let j = 0; j < 3; j++) abreP[i * 3 + j] *= 1 - w; } // bajo el hombro al aire el brazo queda adentro y no asoma al apretar
      if (z === 6 && p.y > 1.3) p.y = Math.min(p.y, techo(Math.abs(p.x)) - 0.008); // la piel del hombro queda debajo de la manga
      if (z === 1 && !br) { const at = S(1.46, 1.53, p.y) * S(-0.01, -0.05, p.z); p.y += (0.027 + 0.01 * S(0.055, 0, Math.abs(p.x))) * at; p.z -= 0.015 * at; } // el cuello de la polera sube por la nuca
      if ((z === 1 && !br) || z === 2) { const k = 1 - (0.08 + 0.05 * S(1.15, 1.02, p.y)) * S(1.31, 1.17, p.y) * S(0.84, 0.97, p.y); p.x *= k; p.z = 0.01 + (p.z - 0.01) * k; } // cintura de atleta
      p.y = br || z === 6 ? (z === 1 ? p.y : estira(p.y)) : z === 4 ? p.y : alza(p.y); p.toArray(pos, i * 3);
    }
    if (a.sinMangas) redondear(d, pos);
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new F(d.uv, 2)); g.setAttribute('zona', new F(d.zona, 2)); g.setAttribute('quieta', new THREE.BufferAttribute(quieta, 3)); g.setAttribute('abre', new F(abreP, 3)); g.setAttribute('abren', new F(d.abren, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new F(sw, 4)); g.setIndex(d.idx);
    const k = a.cara ?? NORMAL, pl = { ...PELO, ...k.pelo }; poner(g, materialCuerpo(a, modelo, abre, mueve, aprieta, cap));
    const casco = armarRostro(a, (y, z) => S(pl.banda / 2000 + 0.014, pl.banda / 2000 - 0.004, Math.abs(y - bandaY(z)))); const my = medida(casco.alto, a.altura), ma = 0.35 + 0.65 * my; h.cabeza.scale.set(ma, my, ma); /* despues de armar el esqueleto: antes se anula solo */ poner(casco.piel, materialPiel(a, k, casco.corte, cap)); poner(casco.ojos, materialOjo(k, cap)); poner(casco.pestanas, materialPestana(cap)); if (casco.pelo) poner(casco.pelo, materialPeloMalla(a, k, casco.corte, cap));
    const r: THREE.BufferGeometry[] = [], toalla = (x: THREE.BufferGeometry, color: string, hu: Hueso) => r.push(rigido(x, color, hu));
    if (a.gorro) { const x = gorro(a, casco.radio), k = x.attributes.color, y = rigido(x, '#fff', 'cabeza'); y.setAttribute('color', k); r.push(y); }
    else if (a.vincha) toalla(cenir(casco.radio, pl.banda / 1000, 0.0066), a.vincha, 'cabeza');
    for (const l of ['I', 'D'] as const) { const m = l === (a.zurdo ? 'I' : 'D') ? a.munequera : a.munequera2 ?? (a.altura > 1.86 ? a.munequera : ''); if (m) toalla(anillo(0.029, 0.0345, 0.062, 0.0065).translate(REPOSO[`cod${l}`][1], estira(1.022), REPOSO[`cod${l}`][3]), m, `cod${l}`); }
    if (a.vincha && a.nudo) { const at = casco.radio(Math.PI, 0) + 0.008, y = bandaY(-at); toalla(new THREE.SphereGeometry(0.013, 8, 6).scale(1.1, 1, 0.8).translate(0, y, -at), a.vincha, 'cabeza'); for (const [s, lar] of [[-1, 0.085], [1, 0.07]]) { const c = cinta(s, lar).translate(0, -1.77, 0.112).rotateY(s * 0.8).translate(0, y, -at - 0.004); toalla(c, a.vincha, 'cabeza'); const o = c.clone(); o.index!.array.reverse(); o.computeVertexNormals(); toalla(o, a.vincha, 'cabeza'); } }
    if (a.polo) toalla(solapa(gordo).translate(0, -BAJA, 0.012).scale(0.92, 1, 0.92).translate(0, 0, -0.012), a.cuello ?? a.camiseta, 'pecho');
    if (r.length) { const t = mergeGeometries(r.map((x) => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; })); poner(t, toallaMat()); }
  }
  return { raiz, h, mallas, esq, abre, mueve, aprieta, cap };
}

/** Raqueta: origen en la mano, eje +Y hacia la punta, cara hacia +Z. */
export function crearRaqueta(color: string) {
  const G = new THREE.Group(), p: THREE.BufferGeometry[] = [];
  const cv = new THREE.EllipseCurve(0, 0, 0.128, 0.166), pts = cv.getPoints(40).slice(0, -1).map((v) => new THREE.Vector3(v.x, v.y + 0.42, 0));
  p.push(pintar(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.0115, 6, true), color));
  p.push(pintar(new THREE.CylinderGeometry(0.0165, 0.0175, 0.2, 10).translate(0, 0.02, 0), '#f1f0ec'));
  p.push(pintar(new THREE.CylinderGeometry(0.0205, 0.0205, 0.015, 8).translate(0, -0.085, 0), '#1b1b1d'));
  for (const l of [-1, 1]) p.push(pintar(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[l * 0.006, 0.11], [l * 0.02, 0.17], [l * 0.062, 0.265], [l * 0.085, 0.296]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 10, 0.0105, 6), color));
  p.push(pintar(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10).translate(0, 0.115, 0), '#1b1b1d'));
  for (const a0 of [0.35, 2.25, 3.6, 5.3]) p.push(pintar(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.17, 0.34, 0.5].map((d) => new THREE.Vector3(Math.cos(a0 + d) * 0.1315, Math.sin(a0 + d) * 0.1695 + 0.42, 0))), 8, 0.0095, 5), '#19c3b2'));
  const marco = new THREE.Mesh(mergeGeometries(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }));
  const cu = new THREE.Mesh(new THREE.CircleGeometry(1, 32).scale(0.12, 0.158, 1).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  (cu.material as THREE.Material).onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <map_fragment>', `
vec2 g = abs(fract(vQ/.0135)-.5)*.0135, w = fwidth(vQ)+.0006; vec2 l = clamp((.0011 + w*.5 - g)/w, 0., 1.);
diffuseColor = vec4(vec3(.8,.82,.7), clamp(max(l.x,l.y)*.85, .16, .85));`);
  };
  cu.renderOrder = 3;
  G.add(marco, cu);
  const pos = marco.geometry.attributes.position as THREE.BufferAttribute, sana = new Float32Array(pos.array);
  /** Quiebra el marco: la cabeza se dobla desde el cuello y se aplasta. `false` la deja nueva. */
  const romper = (si: boolean) => {
    for (let i = 0; i < pos.count; i++) { let x = sana[i * 3], y = sana[i * 3 + 1], z = sana[i * 3 + 2]; if (si && y > 0.27) { const u = Math.min(1, (y - 0.27) / 0.05), a = 1.05 * u, d = y - 0.27, q = 1 - 0.28 * Math.max(0, Math.sin((y - 0.27) * 9)); x = x * q + 0.05 * u * Math.sin(y * 17); z += d * Math.sin(a) + 0.02 * Math.sin(x * 40); y = 0.27 + d * Math.cos(a); } pos.setXYZ(i, x, y, z); }
    pos.needsUpdate = true; cu.visible = !si;
  };
  return { grupo: G, marco, romper };
}


