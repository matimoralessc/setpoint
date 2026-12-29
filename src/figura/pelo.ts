import * as THREE from 'three';

export interface Pelo { remolino: [number, number, number]; rizo: number; mechon: number; suelto: number; punta: number; entradas: number; ralo: number; nuca: number; patilla: number; mechas: string; cuantas: number; largo: number; degradado: number; banda: number }
export const PELO: Pelo = { remolino: [0, 0.8, -0.6], rizo: 0, mechon: 14, suelto: 0.4, punta: 8, entradas: 0.2, ralo: 0, nuca: 1.655, patilla: 1.705, mechas: '', cuantas: 0, largo: 1, degradado: 0, banda: 48 };
export const bandaY = (z: number) => 1.777 + (z - 0.01) * 0.35;
const O = new THREE.Vector3(0, 1.745, 0);
export interface Casco { radio(az: number, el: number): number }
export function cenir(radio: Casco['radio'], alto: number, gordo: number) {
  const N = 64, F = 7, pos: number[] = [], idx: number[] = []; const p = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; for (let j = 0; j < F; j++) { const v = (j / (F - 1)) * 2 - 1; let r = 0.1; for (let k = 0; k < 4; k++) { const y = bandaY(Math.cos(a) * r) + v * alto * 0.5; r = radio(a, Math.atan2(y - O.y, r)) * Math.cos(Math.atan2(y - O.y, r)); } const y = bandaY(Math.cos(a) * r) + v * alto * 0.5, q = r + gordo * (0.35 + 0.65 * Math.sqrt(1 - v * v * 0.98)); p.set(Math.sin(a) * q, y, Math.cos(a) * q); pos.push(p.x, p.y, p.z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < F - 1; j++) { const a = i * F + j, b = a + F; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
