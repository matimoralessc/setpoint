import * as THREE from 'three';
import { MURO_X, MURO_Z } from '../cancha/suelo';

/** Planta del estadio: r es el radio de la esquina junto al muro y k cuanto crece por metro hacia afuera. Con n = 1 la esquina es un corte recto. */
export interface Forma { n: number; r: number; k: number; fijo?: [largo: number, ancho: number] }
export const FORMAS = {
  curva: { n: 10, r: 4, k: 1 }, redonda: { n: 14, r: 4, k: 1.5 }, chaflan: { n: 1, r: 3.4, k: 0.586 }, octogono: { n: 1, r: 4, k: 0.72 }, caja: { n: 1, r: 0.02, k: 0 }, sueltas: { n: 1, r: 0.02, k: 0, fijo: [15.6, 8.4] },
} satisfies Record<string, Forma>;
export interface P { x: number; z: number; nx: number; nz: number }
export interface Tramo { de: number[]; cerrado: boolean }
const Q: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]], L = 'eson';

/** Vuelta completa a distancia d del muro. Pares: lados +x, +z, -x, -z. Impares: la esquina que sigue. Siempre trae los mismos puntos, asi dos vueltas de distinta forma se pueden unir. */
export function vuelta(f: Forma, d: number, sub = 1, esq = Math.max(4, f.n)): P[][] {
  const A = MURO_X + d, B = MURO_Z + d, R = Math.min(f.r + f.k * d, A - 0.6), a = f.fijo ? f.fijo[1] : A - R, b = f.fijo ? f.fijo[0] : B - R;
  const recta = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, nx, nz }));
  const punta = (q: number): P[] => {
    const [sx, sz] = Q[q], cx = sx * (A - R), cz = sz * (B - R), en = (t: number) => ({ x: cx + Math.cos(t) * R, z: cz + Math.sin(t) * R, nx: Math.cos(t), nz: Math.sin(t) }), h = Math.PI / 2;
    if (f.n > 1) return Array.from({ length: esq + 1 }, (_, i) => en((q + i / esq) * h)); const p = en(q * h), s = en((q + 1) * h), m = en((q + 0.5) * h); return recta(p.x, p.z, s.x, s.z, m.nx, m.nz, esq);
  };
  return [recta(A, -b, A, b, 1, 0, sub), punta(0), recta(a, B, -a, B, 0, 1, sub), punta(1), recta(-A, b, -A, -b, -1, 0, sub), punta(2), recta(-a, -B, a, -B, 0, -1, sub), punta(3)];
}
/** Pedazos seguidos de la vuelta. Letras: lados (e s o n). Numeros: esquinas sueltas (1 entre e y s, 2, 3, 4). Una esquina va sola si estan sus dos lados, salvo que se pida abierta. */
export function tramos(lados: string = L, abiertas = false): Tramo[] {
  const va = Array.from({ length: 8 }, (_, i) => (i % 2 ? lados.includes(`${(i + 1) / 2}`) || (!abiertas && lados.includes(L[(i - 1) / 2]) && lados.includes(L[((i + 1) / 2) % 4])) : lados.includes(L[i / 2])));
  if (va.every(Boolean)) return [{ de: [0, 1, 2, 3, 4, 5, 6, 7], cerrado: true }]; const o: Tramo[] = [], ini = va.findIndex((x, i) => x && !va[(i + 7) % 8]); if (ini < 0) return o;
  for (let k = 0; k < 8; k++) { const i = (ini + k) % 8; if (!va[i]) continue; if (k && va[(i + 7) % 8]) o[o.length - 1].de.push(i); else o.push({ de: [i], cerrado: false }); } return o;
}

export type Tinta = string | [string, string];
export type Paso = [d: number, y: number, color?: Tinta];
export class Malla {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private c = new THREE.Color(); private extra: THREE.BufferGeometry[] = [];
  /** Un color que parte con asterisco es un pasillo: de noche se enciende. */
  tri(p: number[], n: number[], h: THREE.ColorRepresentation) { const luz = typeof h === 'string' && h[0] === '*'; this.c.set(luz ? h.slice(1) : h); this.pos.push(...p); this.nor.push(...n); const { r, g, b } = this.c; for (let i = 0; i < p.length; i += 3) this.col.push(r, g, b, luz ? 0 : 1); }
  /** Con "hacia" se ordena para que la cara de adelante mire a ese lado: si no, el material de dos caras la alumbra al reves. */
  cuad(a: number[], b: number[], c: number[], d: number[], h: THREE.ColorRepresentation, hacia?: number[]): void {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(n[0], n[1], n[2]) || 1, m = [n[0] / l, n[1] / l, n[2] / l]; if (hacia && m[0] * hacia[0] + m[1] * hacia[1] + m[2] * hacia[2] < 0) return this.cuad(a, d, c, b, h); this.tri([...a, ...b, ...c, ...a, ...c, ...d], [...m, ...m, ...m, ...m, ...m, ...m], h);
  }
  sumar(...g: THREE.BufferGeometry[]) { this.extra.push(...g); }
  get vacia() { return !this.pos.length && !this.extra.length; }
  geometria() {
    let n = this.pos.length; const G = this.extra.map((q) => (q.index ? q.toNonIndexed() : q)); for (const q of G) n += q.attributes.position.count * 3; const P = new Float32Array(n), N = new Float32Array(n), C = new Uint16Array((n / 3) * 4).fill(65535), K = (k: number, v: number) => { C[k] = Math.round(Math.min(1, v) * 65535); }; P.set(this.pos); N.set(this.nor); this.col.forEach((v, k) => K(k, v)); let i = this.pos.length;
    for (const q of G) { const c = q.attributes.color; P.set(q.attributes.position.array, i); N.set(q.attributes.normal.array, i); for (let k = 0; k < c.count; k++) for (const e of [0, 1, 2]) K((i / 3 + k) * 4 + e, c.array[k * 3 + e]); i += q.attributes.position.count * 3; q.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); return g;
  }
}

/** Corre un perfil (distancia, altura) por los tramos pedidos. El color de cada paso es el del tramo que llega a el; con dos colores se alternan a lo largo. */
export function barrer(m: Malla, f: Forma, perfil: Paso[], tr: Tramo[], { sub = 1, esq = Math.max(4, f.n), otra = f, tapa = '' }: { sub?: number; esq?: number; otra?: Forma; tapa?: string } = {}) {
  const V = perfil.map(([d], i) => vuelta(i && otra !== f && i === perfil.length - 1 ? otra : f, d, sub, esq));
  for (let j = 0; j + 1 < perfil.length; j++) {
    const [d0, y0] = perfil[j], [d1, y1, h] = perfil[j + 1], l = Math.hypot(d1 - d0, y1 - y0) || 1, nd = -(y1 - y0) / l, ny = (d1 - d0) / l, c = h ?? '#888888';
    for (const t of tr) { let k = 0; for (const e of t.de) { const a = V[j][e], b = V[j + 1][e]; for (let i = 0; i + 1 < a.length; i++, k++) {
      const p = a[i], q = a[i + 1], r = b[i], s = b[i + 1]; if (Math.hypot(p.x - q.x, p.z - q.z) + Math.hypot(r.x - s.x, r.z - s.z) < 0.02) continue;
      const n = (w: P) => [w.nx * nd, ny, w.nz * nd]; m.tri([p.x, y0, p.z, q.x, y0, q.z, r.x, y1, r.z, q.x, y0, q.z, s.x, y1, s.z, r.x, y1, r.z], [...n(p), ...n(q), ...n(r), ...n(q), ...n(s), ...n(r)], typeof c === 'string' ? c : c[k % 2]);
    } } }
    if (tapa && d1 > d0) for (const t of tr) if (!t.cerrado) for (const z of [0, 1]) { const e = z ? t.de[t.de.length - 1] : t.de[0], a = V[j][e], b = V[j + 1][e], p = a[z ? a.length - 1 : 0], q = b[z ? b.length - 1 : 0]; m.cuad([p.x, 0, p.z], [q.x, 0, q.z], [q.x, y1, q.z], [p.x, y0, p.z], tapa, z ? [-p.nz, 0, p.nx] : [p.nz, 0, -p.nx]); }
  }
}

const PASILLO = [9.66, 6.5];
/** Puntos donde va cada asiento de una fila, dejando los pasillos libres. */
export function sentar(f: Forma, d: number, d0: number, tr: Tramo[], silla: (p: P) => void, grada?: (p: P) => void, paso = 0.56) {
  const V = vuelta(f, d), W = vuelta(f, d0); for (const t of tr) for (const e of t.de) {
    const a = V[e], u = a[a.length - 1], largo = Math.hypot(u.x - a[0].x, u.z - a[0].z);
    if (e % 2 === 0) {
      const eje = e % 4 === 0 ? 'z' : 'x', M = largo / 2 - (f.r < 0.1 && !f.fijo ? 0.7 : 0.1), pas = PASILLO[(e / 2) % 2], corre = eje === 'z' ? 0.5 : 0, fijo = a[0], en = (w: number): P => (eje === 'z' ? { ...fijo, z: w } : { ...fijo, x: w }), n = Math.floor((2 * M) / paso);
      for (let i = 0; i < n; i++) { const w = -M + (i + 0.5) * ((2 * M) / n), q = w / pas - corre; if (Math.abs(q - Math.round(q)) * pas > 0.74) silla(en(w)); }
      if (grada) for (let j = -9; j <= 9; j++) { const w = (j + corre) * pas; if (Math.abs(w) < M - 0.4) grada(en(w)); }
    } else {
      if (largo < 1.2) continue; const arco = f.n > 1, R = arco ? largo / Math.SQRT2 : 0, l = arco ? (R * Math.PI) / 2 : largo, b = W[e], l0 = Math.hypot(b[b.length - 1].x - b[0].x, b[b.length - 1].z - b[0].z) * (arco ? 1.11 : 1), m = Math.max(1, Math.round(l0 / 8)), n = Math.floor(l / paso);
      const en = (t: number): P => { if (!arco) return { x: a[0].x + (u.x - a[0].x) * t, z: a[0].z + (u.z - a[0].z) * t, nx: a[0].nx, nz: a[0].nz }; const h = (((e - 1) / 2 + t) * Math.PI) / 2, c = Math.cos(h), s = Math.sin(h), [sx, sz] = Q[(e - 1) / 2]; return { x: sx * (Math.abs(a[0].x) - (e === 1 || e === 5 ? R : 0)) + c * R, z: sz * (Math.abs(a[0].z) - (e === 1 || e === 5 ? 0 : R)) + s * R, nx: c, nz: s }; };
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = t * m - 0.5; if (Math.abs(q - Math.round(q)) * (l / m) > 0.74) silla(en(t)); } if (grada) for (let j = 0; j < m; j++) grada(en((j + 0.5) / m));
    }
  }
}

/** Fila de gente lejana: una tira parada por fila; las personas y los asientos los dibuja el material. */
export class Franjas {
  private pos: number[] = []; private nor: number[] = []; private g: number[] = []; private a: number[] = []; private b: number[] = []; private fila = 0;
  poner(f: Forma, d: number, y: number, tr: Tramo[], [A, B]: [string, string], alto = 1.55) {
    const V = vuelta(f, d, 1), ca = new THREE.Color(A), cb = new THREE.Color(B), id = ++this.fila;
    for (const t of tr) for (const e of t.de) {
      const l = V[e]; let s = 0; const total = l.reduce((x, p, i) => (i ? x + Math.hypot(p.x - l[i - 1].x, p.z - l[i - 1].z) : 0), 0), lado = e % 2 === 0, pas = lado ? PASILLO[(e / 2) % 2] : total / Math.max(1, Math.round(total / 8)), ini = lado ? (e % 4 === 0 ? 0.5 * pas : 0) - total / 2 : 0.5 * pas; if (total < 0.6) continue;
      for (let i = 0; i + 1 < l.length; i++) {
        const p = l[i], q = l[i + 1], h = Math.hypot(q.x - p.x, q.z - p.z), s1 = s + h, pon = (w: P, v: number, x: number) => { this.pos.push(w.x, y + v, w.z); this.nor.push(-w.nx * 0.75, 0.66, -w.nz * 0.75); this.g.push(x + ini + 400 * pas, v, pas, id * 8 + e); this.a.push(ca.r, ca.g, ca.b); this.b.push(cb.r, cb.g, cb.b); };
        pon(p, 0, s); pon(q, 0, s1); pon(p, alto, s); pon(q, 0, s1); pon(q, alto, s1); pon(p, alto, s); s = s1;
      }
    }
  }
  get vacia() { return !this.pos.length; }
  geometria() { const g = new THREE.BufferGeometry(), pon = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); pon('position', this.pos, 3); pon('normal', this.nor, 3); pon('aG', this.g, 4); pon('aA', this.a, 3); pon('aB', this.b, 3); return g; }
}
