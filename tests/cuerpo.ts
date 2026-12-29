// Vara de medir del cuerpo: cuanto se mete un brazo en el tronco, la cabeza o el otro brazo, y que tan rapido se tuerce.
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import type { Figura } from '../src/figura/figura'; import { cargarPasos } from '../src/figura/marcha'; import { LARGO, type Hueso } from '../src/figura/huesos'; import { hundido } from '../src/figura/torso';
export async function pasos() {
  await MeshoptDecoder.ready; const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read('src/figura/jugador.glb');
  cargarPasos(d.getRoot().listAnimations().map((a) => ({ nombre: a.getName(), ...(a.getExtras() as any), canal: (h: any, c: any) => { const ac = a.listChannels().find((q) => q.getTargetNode()!.getName() === h && q.getTargetPath() === (c === 'giro' ? 'rotation' : 'translation'))!.getSampler()!.getOutput()!, o: number[] = []; for (let i = 0; i < ac.getCount(); i++) o.push(...ac.getElement(i, [])); return o; } })));
}
const V = () => new THREE.Vector3(), c = { I: [V(), V(), V(), V()], D: [V(), V(), V(), V()] }, p = V(), a1 = V(), a2 = V(), l = new THREE.Line3(), q = new THREE.Quaternion();
/** Distancia entre dos tramos, por muestreo. */
const cerca = (A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, D: THREE.Vector3) => { l.set(C, D); let m = 9; for (let i = 0; i <= 8; i++) { p.copy(A).lerp(B, i / 8); l.closestPointToPoint(p, true, a1); m = Math.min(m, p.distanceTo(a1)); } return m; };
/** Centimetros que se cruzan: brazo con tronco, con cabeza y con el otro brazo. */
export function cruces(f: Figura) {
  const W = (f as any).W as Record<Hueso, THREE.Quaternion>, P = f.P; let tronco = 0, cabeza = 0;
  for (const s of ['I', 'D'] as const) { const k = c[s]; k[0].copy(P[`hom${s}`]); k[1].set(0, -LARGO.brazo, 0).applyQuaternion(W[`hom${s}`]).add(k[0]); k[2].set(0, -LARGO.antebrazo, 0).applyQuaternion(W[`cod${s}`]).add(k[1]); k[3].set(0, -LARGO.puno, 0).applyQuaternion(W[`man${s}`]).add(k[2]);
    for (const [i, u] of [[0, 0.6], [0, 0.8], [1, 0], [1, 0.25], [1, 0.5], [1, 0.75], [2, 0], [2, 0.5], [2, 1]]) { p.copy(k[i]).lerp(k[i + 1], u); tronco = Math.max(tronco, hundido({ W, P }, p, 0.025)); a2.set(0, 0.13, 0.02).applyQuaternion(W.cabeza).add(P.cabeza); if (i) cabeza = Math.max(cabeza, 0.13 - p.distanceTo(a2)); } }
  const A = c.I, B = c.D, juntas = A[3].distanceTo(B[3]) < 0.16; // con las dos manos en el mango los punos van pegados
  let brazos = Math.max(0.07 - cerca(A[1], A[2], B[1], B[2]), 0.075 - cerca(A[0], A[1], B[1], B[2]), 0.075 - cerca(A[1], A[2], B[0], B[1]));
  if (!juntas) brazos = Math.max(brazos, 0.065 - cerca(A[2], A[3], B[1], B[2]), 0.065 - cerca(A[1], A[2], B[2], B[3])); 
  return { tronco: tronco * 100, cabeza: cabeza * 100, brazos: Math.max(0, brazos) * 100 };
}
/** Giro propio de un hueso sobre su eje respecto del padre, en grados. */
export const torcion = (f: Figura, h: Hueso, padre: Hueso) => { const W = (f as any).W; q.copy(W[padre]).invert().multiply(W[h]); return 2 * Math.atan2(q.y * Math.sign(q.w || 1), Math.abs(q.w)) * 57.3; };
/** Angulo del codo: 180 es estirado. */
export const codo = (s: 'I' | 'D') => { a1.copy(c[s][0]).sub(c[s][1]); a2.copy(c[s][2]).sub(c[s][1]); return a1.angleTo(a2) * 57.3; };
