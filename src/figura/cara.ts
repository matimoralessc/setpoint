// La cara de cada jugador es una pieza aparte: `caras/<id>.json`, y si se quiere `caras/<id>.png` pintada encima.
// Como cambiarlas: caras/LEEME.md. Este archivo estira la cabeza comun hasta calzar con esas medidas.
import * as THREE from 'three';
import { forma } from './forma';
import type { Pelo } from './pelo';

/** Medidas de una foto de frente y otra de perfil, todas divididas por la distancia entre las pupilas. */
export interface Cara {
  // Alto, desde la linea de los ojos hacia abajo
  nariz: number; boca: number; menton: number;
  /** Desde la linea de los ojos hacia arriba, hasta el centro de la ceja. */ ceja: number; /** Desde la linea de los ojos hasta donde nace el pelo. */ frente: number;
  // Ancho total
  narizAncho: number; bocaAncho: number; labios: number; /** A la altura de los ojos, sin orejas. */ ancho: number; /** A la altura de la boca. */ mandibula: number; /** Punta del menton. */ mentonAncho: number; /** De oreja a oreja. */ orejas: number;
  // Perfil: cuanto sale cada cosa respecto de la raiz de la nariz
  narizSale: number; labioSale: number; mentonSale: number; /** Hueso de la nariz, 0 recto. */ puente: number;
  /** 1 normal; menos, ojos mas cerrados. */ apertura: number; /** Positivo: cae hacia afuera. */ caida: number;
  /** Forma medida punto por punto en la lamina; si esta, manda sobre las medidas de arriba. */ puntos?: number[];
  /** Borde del pelo en la lamina, en mm desde el centro de la cabeza, cada 10 grados de -50 a 90. */ volumen?: { lado: number[]; adelante: number[]; atras: number[] };
  pelo?: Partial<Pelo>; piel?: string; barbaColor?: string; /** Barba en el borde de la mandibula. */ quijada?: number; /** Ancho del cuello: 1 es el de la cabeza comun. */ cuello?: number; /** Corte de pelo (ver CORTES en rostro.ts). */ corte?: string; /** Ceja 0 a 11 de texturas/cejas.webp. */ cejaForma?: number;
  // Pintura
  ojos: string; /** Vacio: segun la piel. */ labio: string; cejaGrosor: number; cejaColor: string; bigote: number; perilla: number; mejillas: number; patillas: number; pecas: number; rubor: number;
}
export const NORMAL: Cara = { nariz: 0.69, boca: 1.1, menton: 1.9, ceja: 0.27, frente: 1.02, narizAncho: 0.59, bocaAncho: 0.84, labios: 0.24, ancho: 2.22, mandibula: 1.95, mentonAncho: 0.85, orejas: 2.85, narizSale: 0.38, labioSale: 0.15, mentonSale: 0.07, puente: 0, apertura: 1, caida: 0, ojos: '#4a3020', labio: '', cejaGrosor: 1, cejaColor: '', bigote: 0, perilla: 0, mejillas: 0, patillas: 0, pecas: 0, rubor: 0 };

const DATOS = import.meta.glob('./caras/*.json', { eager: true, import: 'default' }) as Record<string, Partial<Cara>>;
const DIBUJOS = import.meta.glob('./caras/*.{png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const cara = (id?: string): Cara => ({ ...NORMAL, ...(id ? DATOS[`./caras/${id}.json`] : undefined) });
export const dibujo = (id?: string) => (id ? DIBUJOS[`./caras/${id}.png`] ?? DIBUJOS[`./caras/${id}.webp`] : undefined);
/** Promedio de las caras medidas: lo que cada uno se aparta de aqui es lo que lo hace reconocible. */
export const medidas = () => Object.values(DATOS).filter((d) => d.puntos?.length).map((d) => d.puntos!);
export const conCara = () => Object.keys(DATOS).map((k) => k.slice(8, -5));

// ---------- Puntos de la cabeza comun, en metros ----------
export const OJO: [number, number] = [0.0342, 1.7245];
const B = { ceja: 1.7455, nariz: 1.674, boca: 1.652, menton: 1.597, cuello: 1.555, labio: 0.008 };
type Curva = [number, number][];
/** Curva suave que pasa por los puntos y nunca retrocede (Fritsch-Carlson); afuera sigue recta. */
function curva(p: Curva) {
  const n = p.length, d: number[] = [], m: number[] = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x: number) => { if (x <= p[0][0]) return p[0][1] + (x - p[0][0]) * m[0]; if (x >= p[n - 1][0]) return p[n - 1][1] + (x - p[n - 1][0]) * m[n - 1]; let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, G = (x: number, c: number, g: number) => Math.exp(-(((x - c) / g) ** 2));

/** El hueso de la ceja no baja mas que esto; lo que falta lo baja la pintura. */
const CEJA_MIN = 0.0148;
export interface Molde { mover(p: THREE.Vector3): THREE.Vector3; /** El globo del ojo se corre entero, sin estirarse: asi el iris queda redondo. */ ojo(p: THREE.Vector3): THREE.Vector3; girar(p: THREE.Vector3, n: THREE.Vector3): void; /** Cuanto se angosta el craneo: gorro y vincha lo siguen. */ craneo: number; /** Cuanto baja la ceja pintada, en metros. */ ceja: number }
/** La normal sigue a la superficie estirada: se inclina con la inversa traspuesta del cambio. */
function giro(mover: Molde['mover']) {
  const H = 0.0006, q = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3();
  return (p: THREE.Vector3, n: THREE.Vector3) => { if (p.y < B.cuello + 0.01) return; mover(q.copy(p)); mover(a.copy(p).setX(p.x + H)).sub(q).divideScalar(H); mover(b.copy(p).setY(p.y + H)).sub(q).divideScalar(H); mover(t.copy(p).setZ(p.z + H)).sub(q).divideScalar(H);
    const x = n.x, y = n.y, z = n.z, bt = new THREE.Vector3().crossVectors(b, t), ta = new THREE.Vector3().crossVectors(t, a), ab2 = new THREE.Vector3().crossVectors(a, b); n.set(0, 0, 0).addScaledVector(bt, x).addScaledVector(ta, y).addScaledVector(ab2, z).normalize(); };
}
/** Profundidad del ojo de la cabeza comun. */ const Z_OJO = 0.098;
const guardados = new WeakMap<number[], Molde>();
export function molde(c: Cara): Molde {
  if (c.puntos?.length) { let m = guardados.get(c.puntos); if (!m) { const f = forma(c.puntos), d = new THREE.Vector3(OJO[0], OJO[1], Z_OJO), o = f.mover(d.clone()).sub(d); m = { mover: f.mover, ojo: (p) => p.set(p.x + Math.sign(p.x) * o.x, p.y + o.y, p.z + o.z), girar: giro(f.mover), craneo: f.craneo, ceja: 0 }; guardados.set(c.puntos, m); } return m; }
  if (c.puntos && !c.puntos.length) return { mover: (p) => p, ojo: (p) => p, girar: () => {}, craneo: 1, ceja: 0 }; // la cabeza comun tal cual
  const u = (0.064 * 2.05) / ((c.menton + c.ancho) / 2), y0 = OJO[1], ab = 0.0065; // u: distancia entre pupilas; todas las cabezas quedan de tamano parecido
  const yBoca = y0 - c.boca * u, gl = (c.labios * u) / 2, yNariz = Math.max(y0 - c.nariz * u, yBoca + gl + 0.006);
  const alto = curva([[B.cuello, B.cuello], [B.menton, y0 - c.menton * u], [B.boca - B.labio, yBoca - gl * 1.08], [B.boca, yBoca], [B.boca + B.labio, yBoca + gl * 0.92], [B.nariz, yNariz], [y0 - ab, y0 - ab * c.apertura], [y0 + ab, y0 + ab * c.apertura], [B.ceja, y0 + Math.max(c.ceja * u, CEJA_MIN)], [1.796, y0 + c.frente * u], [1.84, 1.832], [1.875, 1.858]]);
  const craneo = 1 + ((c.ancho * u) / 0.162 - 1) * 0.8, borde = (c.ancho * u) / 2, mand = (c.mandibula * u) / 2, oreja = Math.max((c.orejas * u) / 2, borde + 0.012), io = u / 2;
  const cae = 0.62 * mand + 0.38 * borde; // ancho a la altura de la nariz
  const filas: { y: number; f: (x: number) => number; k: number }[] = [
    { y: B.cuello, f: (x) => x, k: 1 },
    { y: 1.602, f: curva([[0, 0], [0.02, (c.mentonAncho * u) / 2 * 0.72], [0.0595, mand * 0.88], [0.09, mand * 0.88 + 0.03]]), k: mand / 0.0685 },
    { y: B.boca, f: curva([[0, 0], [0.0265, (c.bocaAncho * u) / 2], [0.0685, mand], [0.098, mand + 0.03]]), k: mand / 0.0685 },
    { y: 1.68, f: curva([[0, 0], [0.0175, (c.narizAncho * u) / 2], [0.0765, cae], [0.098, oreja - 0.004]]), k: cae / 0.0765 },
    { y: 1.704, f: curva([[0, 0], [0.012, 0.0112], [OJO[0], io], [0.0797, borde * 0.99], [0.098, oreja]]), k: borde / 0.081 },
    { y: y0, f: curva([[0, 0], [OJO[0] - 0.013, io - 0.0128], [OJO[0] + 0.013, io + 0.0128], [0.081, borde], [0.098, oreja]]), k: borde / 0.081 },
    { y: 1.752, f: curva([[0, 0], [OJO[0], (io + OJO[0] * craneo) / 2], [0.08, 0.08 * craneo], [0.1, Math.max(oreja, 0.1 * craneo)]]), k: craneo },
    { y: 1.79, f: (x) => x * craneo, k: craneo },
  ];
  // Perfil: [altura, cuanto cambia la profundidad al centro, ancho de la zona]
  const dn = c.narizSale * u - 0.028, dl = c.labioSale * u - 0.014, dm = c.mentonSale * u - 0.006;
  const mover = (p: THREE.Vector3) => {
    if (p.y < B.cuello) return p; const x = Math.abs(p.x), s = p.x < 0 ? -1 : 1, y = p.y; let i = 0; while (i < filas.length - 2 && y > filas[i + 1].y) i++;
    const A = filas[i], C = filas[i + 1], w = S(A.y, C.y, y), frente = S(0.0, 0.055, p.z), en = (F: typeof A) => { const r = F.f(x); return frente < 1 && x < 0.075 ? r * frente + x * F.k * (1 - frente) : r; };
    const fz = S(0.03, 0.1, p.z), ly = Math.max(-1, Math.min(1, (x - OJO[0]) / 0.014)) * c.caida * 0.0022 * G(y, y0, 0.011) * fz;
    p.z += fz * (dn * G(y, 1.683, 0.0125) * G(x, 0, 0.0155) + 0.35 * dn * G(y, 1.7, 0.014) * G(x, 0, 0.011) + c.puente * u * G(y, 1.703, 0.011) * G(x, 0, 0.0085) + dl * G(y, B.boca, 0.017) * G(x, 0, 0.034) + dm * G(y, 1.612, 0.02) * G(x, 0, 0.036));
    p.x = s * (en(A) * (1 - w) + en(C) * w); p.y = alto(y) - ly; return p;
  };
  return { mover, ojo: mover, girar: giro(mover), craneo, ceja: Math.max(0, CEJA_MIN - c.ceja * u) };
}
