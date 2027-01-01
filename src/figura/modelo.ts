import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import url from './jugador.glb?url';
import { cargarCabeza } from './cabeza';
import { cargarTexturas } from './rostro';
import { cargarRetratos } from './retrato';
import { cargarFisicos } from './fisico';
import { cargarPasos, type Pista } from './marcha';

export interface Modelo { cuerpo: THREE.BufferGeometry; pelo: THREE.BufferGeometry; piel: THREE.MeshStandardMaterial; hebras: THREE.MeshStandardMaterial; base: Record<string, number[]> }
export let modelo: Modelo | undefined;
export async function cargarModelo(va: (parte: number) => void = () => {}) {
  let n = 0; const suma = <T>(x: Promise<T>) => x.then((y) => { va(++n / 4); return y; });
  cargarTexturas(); const [g] = await Promise.all([suma(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)), suma(cargarCabeza()), suma(cargarRetratos()), suma(cargarFisicos())]), m: Record<string, THREE.SkinnedMesh> = {};
  g.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m[o.name] = o as THREE.SkinnedMesh; });
  const geo = (n: string) => { const q = m[n].geometry; const z = q.attributes._zona; q.deleteAttribute('_zona'); q.setAttribute('zona', z); for (const k of ['abre', 'abren']) if (q.attributes['_' + k]) { q.setAttribute(k, q.attributes['_' + k]); q.deleteAttribute('_' + k); } return q; };
  const mp = m.cuerpo.material as THREE.MeshStandardMaterial, mh = m.pelo.material as THREE.MeshStandardMaterial;
  for (const t of [mp.map, mp.normalMap, mh.map]) if (t) t.anisotropy = 4;
  modelo = { cuerpo: geo('cuerpo'), pelo: geo('pelo'), piel: new THREE.MeshStandardMaterial({ map: mp.map, normalMap: mp.normalMap, vertexColors: true, roughness: 0.78 }), hebras: new THREE.MeshStandardMaterial({ map: mh.map, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.7 }), base: g.scene.userData.base };
  cargarPasos(g.animations.map((a): Pista => ({ nombre: a.name, ...(a.userData as { dur: number; vx: number; vz: number }), canal: (h, r) => a.tracks.find((t) => t.name === `${h}.${r === 'giro' ? 'quaternion' : 'position'}`)!.values as Float32Array })));
}
