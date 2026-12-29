import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAQUINA } from '../juego/practica';
import { sombraDe } from './sombra';
/** Maquina lanzapelotas: caja con tolva, ruedas y boca. Hecha en codigo, una sola malla. */
export function crearMaquina() {
  const p: THREE.BufferGeometry[] = [], a = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rx = 0, rz = 0) => {
    g = g.index ? g.toNonIndexed() : g; g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z);
    const k = new THREE.Color(c), n = g.attributes.position.count, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(o, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(o, 3)); p.push(g);
  };
  a(new THREE.BoxGeometry(0.52, 0.72, 0.5), '#17324a', 0, 0.56, 0);
  a(new THREE.BoxGeometry(0.54, 0.05, 0.52), '#d9f032', 0, 0.94, 0);
  a(new THREE.CylinderGeometry(0.42, 0.24, 0.3, 4, 1, true), '#dfe5e2', 0, 1.33, -0.08);
  a(new THREE.CylinderGeometry(0.075, 0.075, 0.3, 16), '#0c1318', 0, MAQUINA.y, 0.2, Math.PI / 2);
  a(new THREE.BoxGeometry(0.3, 0.26, 0.3), '#17324a', 0, 1.06, -0.06);
  for (const x of [-0.3, 0.3]) a(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 18), '#101418', x, 0.17, -0.08, 0, Math.PI / 2);
  for (let i = 0; i < 14; i++) a(new THREE.SphereGeometry(0.036, 8, 6), '#cfe33a', Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 1.43 + (i % 3) * 0.012, -0.08 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i));
  const g = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
  g.add(m, sombraDe(m)); g.position.set(MAQUINA.x, 0, MAQUINA.z - 0.32); g.visible = false; return g;
}
