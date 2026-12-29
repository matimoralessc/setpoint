// La silla del juez, el juez y las bancas de cada torneo. Mirados en fotos (diciembre de 2026); el dibujo es propio y sin marcas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { POSTE_X } from '../sim/medidas';
import { cajita, pintar, vara } from './red';
/** Media luna (Australia), torre con techo (Paris), piramide ancha (Wimbledon), columna (Nueva York) y la clasica de cuatro patas. */
export type Modelo = 'luna' | 'torre' | 'piramide' | 'columna' | 'clasica';
export interface Silla { modelo: Modelo; a: string; b: string; detalle: string; banca: string; pie: string; chaqueta: string; pantalon: string; gorro?: string }
const CLASICA = (a: string, banca = '#e4e1d8'): Silla => ({ modelo: 'clasica', a, b: '#14171c', detalle: '#a9aba7', banca, pie: a, chaqueta: '#1d2a44', pantalon: '#23262d' });
export const SILLAS: Record<string, Silla> = {
  australia: { modelo: 'luna', a: '#dfe5ea', b: '#14181f', detalle: '#1f8fd8', banca: '#f1f4f6', pie: '#174a94', chaqueta: '#17233d', pantalon: '#cfc6b2', gorro: '#17233d' },
  rolandgarros: { modelo: 'torre', a: '#17513a', b: '#0e3426', detalle: '#b98a56', banca: '#c9713d', pie: '#17513a', chaqueta: '#18223c', pantalon: '#8d9096' },
  wimbledon: { modelo: 'piramide', a: '#123f29', b: '#0b2a1b', detalle: '#b79a4a', banca: '#1a5236', pie: '#0f3522', chaqueta: '#17213a', pantalon: '#f0efe9' },
  usopen: { modelo: 'columna', a: '#1d47a0', b: '#101a33', detalle: '#dfe6ee', banca: '#f3f5f7', pie: '#1b3f8f', chaqueta: '#1f5fd0', pantalon: '#1a2236' },
  indianwells: CLASICA('#4b3f86'), miami: CLASICA('#127c86'), shanghai: CLASICA('#463c86'), paris: CLASICA('#1f5a4d'), finales: CLASICA('#173f96'), cincinnati: CLASICA('#174a80'),
};
export const sillaDe = (sup: string, id?: string) => (id && SILLAS[id]) || (sup === 'pasto' ? { ...SILLAS.wimbledon } : CLASICA(sup === 'arcilla' ? '#17402c' : '#1f4f8a'));
const bola = (r: number[], x: number, y: number, z: number, c: string) => pintar(new THREE.SphereGeometry(1, 14, 10).scale(r[0], r[1], r[2]).translate(x, y, z), c);
/** Tramo redondeado y afinado: brazos, piernas y tronco. */
function miembro(a: number[], b: number[], r0: number, r1: number, c: string) {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length(), pts = [new THREE.Vector2(0, -r0)];
  for (let i = 1; i <= 4; i++) { const t = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(r0 * Math.sin(t), -r0 * Math.cos(t))); }
  for (let i = 1; i <= 4; i++) { const t = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0, r1 * Math.cos(t)), l + r1 * Math.sin(t))); }
  return pintar(new THREE.LatheGeometry(pts, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(p.x, p.y, p.z), c);
}
/** Juez sentado mirando a la cancha (+x). `y` es la altura del asiento. */
function juez(x: number, y: number, s: Silla) {
  const P = '#c98f6b', o: THREE.BufferGeometry[] = [miembro([x - 0.08, y + 0.1, 0], [x - 0.05, y + 0.46, 0], 0.15, 0.17, s.chaqueta), bola([0.13, 0.1, 0.22], x - 0.05, y + 0.52, 0, s.chaqueta),
    miembro([x - 0.045, y + 0.56, 0], [x - 0.02, y + 0.68, 0], 0.055, 0.05, P), bola([0.093, 0.118, 0.078], x, y + 0.77, 0, P), bola([0.022, 0.024, 0.016], x + 0.092, y + 0.755, 0, P),
    bola([0.097, 0.1, 0.084], x - 0.016, y + 0.802, 0, s.gorro ?? '#3a2a1e'), cajita(0.02, 0.2, 0.05, x + 0.105, y + 0.42, 0, '#f2f2ee')];
  if (s.gorro) o.push(pintar(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 14).scale(1.2, 1, 1).translate(x + 0.09, y + 0.815, 0), s.gorro));
  for (const l of [-1, 1]) { const z = l * 0.1;
    o.push(miembro([x - 0.05, y + 0.09, z], [x + 0.36, y + 0.12, z * 1.25], 0.088, 0.066, s.pantalon), miembro([x + 0.37, y + 0.11, z * 1.25], [x + 0.36, y - 0.3, z * 1.2], 0.062, 0.045, s.pantalon), bola([0.13, 0.045, 0.048], x + 0.41, y - 0.36, z * 1.2, '#e9e9e6'),
      miembro([x - 0.05, y + 0.5, l * 0.2], [x + 0.03, y + 0.27, l * 0.25], 0.058, 0.047, s.chaqueta), miembro([x + 0.03, y + 0.27, l * 0.25], [x + 0.26, y + 0.26, l * 0.12], 0.045, 0.034, s.chaqueta), bola([0.05, 0.028, 0.035], x + 0.3, y + 0.26, l * 0.1, P)); }
  return o;
}
/** Todo lo que va al costado de la red, en una sola malla. */
export function crearSilla(s: Silla) {
  const X = -(POSTE_X + 1.35), o: THREE.BufferGeometry[] = []; let y = 1.95;
  const asiento = () => o.push(cajita(0.5, 0.08, 0.52, X, y - 0.02, 0, s.b), cajita(0.07, 0.62, 0.5, X - 0.27, y + 0.3, 0, s.b), ...[-1, 1].flatMap((l) => [cajita(0.46, 0.045, 0.07, X, y + 0.24, l * 0.31, s.b), cajita(0.04, 0.24, 0.04, X + 0.2, y + 0.12, l * 0.31, s.a)]));
  const tablero = () => o.push(vara([X + 0.22, y + 0.24, 0.31], [X + 0.4, y + 0.34, 0.2], 0.014, '#22262c'), pintar(new THREE.BoxGeometry(0.03, 0.17, 0.26).rotateZ(-0.7).translate(X + 0.43, y + 0.38, 0.14), '#1b2026'), vara([X + 0.22, y + 0.24, -0.31], [X + 0.26, y + 0.62, -0.12], 0.009, '#22262c'), bola([0.03, 0.03, 0.03], X + 0.24, y + 0.65, -0.09, '#101215'));
  const peldanos = (x0: number, x1: number, n: number, ancho: number, c: string) => { for (let i = 1; i <= n; i++) { const t = i / (n + 1); o.push(cajita(0.1, 0.03, ancho * (1 - 0.3 * t), x0 + (x1 - x0) * t, (y - 0.1) * t, 0, c)); } };
  const techo = (c: string, alto: number) => { const g = new THREE.CylinderGeometry(0.95, 0.95, 0.86, 14, 1, true, -0.55, 1.1).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2 + Math.PI / 2); g.scale(1, 1, 1); const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const u = g.attributes.uv.getX(i) - 0.5, w = p.getZ(i); v.set(X + 0.05 + u * 1.05, y + alto - u * u * 0.55 - Math.max(0, u) * 0.16, w); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const h = g.clone(), a = h.index!.array as Uint16Array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; h.computeVertexNormals(); h.translate(0, 0.015, 0); o.push(pintar(g, c), pintar(h, c)); };
  if (s.modelo === 'luna') { // capsula en media luna sobre un mastil inclinado
    y = 2.1; const N = 30, pos: number[] = [], idx: number[] = [], R = 1.02, cx = X + 0.28, cy = y + 0.62;
    for (let i = 0; i <= N; i++) { const t = i / N, a = 0.62 * Math.PI + t * 1.06 * Math.PI, g = 0.02 + 0.2 * Math.sin(Math.PI * t) ** 0.8, w = 0.16 + 0.24 * Math.sin(Math.PI * t) ** 0.7; for (const [r, z] of [[R, -w], [R + 0.03, 0], [R, w], [R - g, w * 0.82], [R - g - 0.02, 0], [R - g, -w * 0.82]]) pos.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.03, z); }
    for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + ((j + 1) % 6); idx.push(a, b, a + 6, b, b + 6, a + 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const fuera = pintar(g, s.a); { const c = fuera.attributes.color, p = fuera.attributes.position, d = new THREE.Color(s.b); for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - cx, (p.getY(i) - cy) / 1.03) < R - 0.018) c.setXYZ(i, d.r, d.g, d.b); } o.push(fuera);
    for (const l of [-1, 1]) o.push(pintar(new THREE.CylinderGeometry(0.42, 0.34, 0.035, 22, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(X - 0.02, y + 0.14, l * 0.34), s.b));
    o.push(pintar(new THREE.CylinderGeometry(0.2, 0.34, 2, 4, 1).rotateY(Math.PI / 4).scale(0.8, 1, 1.25).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, -0.16, 0, 0, 0)).translate(X - 0.02, 1.02, 0), s.b), cajita(0.03, 1.5, 0.1, X + 0.24, 0.95, 0, s.detalle), cajita(1.25, 0.12, 0.95, X, 0.06, 0, s.detalle), cajita(1.05, 0.06, 0.8, X, 0.15, 0, s.pie));
    peldanos(X - 0.55, X - 0.3, 5, 0.42, s.a);
    asiento();
  } else if (s.modelo === 'piramide') { // ancha abajo, con repisas y filo dorado
    y = 2.05; for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) o.push(vara([X + dx * 0.62, 0, dz * 0.62], [X + dx * 0.27, y - 0.08, dz * 0.29], 0.045, s.a, 6), vara([X + dx * 0.66, 0.02, dz * 0.645], [X + dx * 0.3, y - 0.1, dz * 0.3], 0.012, s.detalle, 5));
    for (const h of [0.06, 0.5, 0.95, 1.4]) { const k = 0.62 - (0.35 * h) / y; o.push(cajita(2 * k, 0.045, 2 * k, X, h, 0, s.a)); }
    o.push(pintar(new THREE.CylinderGeometry(0.62, 0.84, 0.72, 4, 1).rotateY(Math.PI / 4).translate(X, 0.4, 0), s.b)); asiento(); for (const l of [-1, 1]) o.push(vara([X - 0.27, y, l * 0.24], [X - 0.36, y + 1.2, l * 0.3], 0.02, s.a)); techo(s.a, 1.3);
  } else if (s.modelo === 'columna') { // un solo pie grueso sobre una base
    y = 2.1; o.push(cajita(1.15, 0.24, 0.95, X, 0.12, 0, s.a), cajita(0.95, 0.1, 0.75, X, 0.29, 0, s.pie), cajita(0.26, 1.75, 0.3, X - 0.05, 1.15, 0, s.a), cajita(0.62, 0.1, 0.66, X, y - 0.11, 0, s.a), cajita(0.03, 0.3, 0.6, X + 0.3, y - 0.27, 0, s.a));
    peldanos(X + 0.42, X + 0.2, 5, 0.46, s.detalle); for (const l of [-1, 1]) o.push(vara([X + 0.44, 0.3, l * 0.22], [X + 0.24, y - 0.1, l * 0.2], 0.02, s.a), vara([X - 0.29, y, l * 0.24], [X - 0.38, y + 1.2, l * 0.36], 0.018, s.detalle)); asiento(); techo(s.detalle, 1.3);
  } else { // cuatro patas; en Paris, con paneles, madera y techo
    const T = s.modelo === 'torre'; y = T ? 2.1 : 1.95; for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) o.push(vara([X + dx * 0.46, 0, dz * 0.44], [X + dx * 0.27, y - 0.08, dz * 0.28], T ? 0.038 : 0.028, s.a, 8));
    for (let i = 1; i < 6; i++) { const h = i * 0.33, k = 0.46 - (0.19 * h) / y; o.push(cajita(0.07, 0.035, 2 * k - 0.04, X + k, h, 0, s.detalle)); }
    o.push(cajita(0.64, 0.06, 0.64, X, y - 0.09, 0, s.a)); asiento();
    if (T) { for (const l of [-1, 1]) { o.push(pintar(new THREE.BoxGeometry(0.62, 0.8, 0.03).translate(X, 1.35, l * 0.35), s.a), vara([X + l * 0.3, 0.5, -0.4], [X + l * 0.3, 0.5, 0.4], 0.02, s.detalle), vara([X - 0.28, y, l * 0.26], [X - 0.36, y + 1.2, l * 0.34], 0.018, s.a)); } o.push(cajita(0.5, 0.42, 0.5, X - 0.05, 0.24, 0, s.b)); techo(s.a, 1.3); }
  }
  tablero(); o.push(...juez(X - 0.02, y + 0.03, s));
  for (const l of [-1, 1]) { // bancas de los jugadores, toalla y nevera
    const z = l * 2.6, x = X - 0.35; o.push(cajita(0.5, 0.05, 1.7, x, 0.45, z, s.pie));
    for (const k of [-1, 1]) o.push(pintar(new THREE.BoxGeometry(0.46, 0.05, 0.62, 1, 1, 1).translate(x, 0.5, z + k * 0.4), s.banca), pintar(new THREE.BoxGeometry(0.05, 0.42, 0.62).rotateZ(0.18).translate(x - 0.25, 0.74, z + k * 0.4), s.banca), cajita(0.42, 0.43, 0.06, x, 0.215, z + k * 0.7, s.pie));
    o.push(cajita(0.42, 0.5, 0.5, x, 0.25, z + l * 1.3, s.a), cajita(0.45, 0.05, 0.53, x, 0.52, z + l * 1.3, s.banca), pintar(new THREE.BoxGeometry(0.05, 0.3, 0.3).rotateZ(0.18).translate(x - 0.21, 0.83, z + 0.42), '#f6f6f2'));
  }
  return mergeGeometries(o);
}
