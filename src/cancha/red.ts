import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { alturaRed, POSTE_X, RED_POSTE } from '../sim/medidas';
import { crearSilla, sillaDe, type Silla } from './silla';
import { GLSL_RED } from './suelo';

export function pintar(g: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
  const c = new THREE.Color(color), n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
export const cajita = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.ColorRepresentation) =>
  pintar(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
export function vara(a: number[], b: number[], r: number, c: THREE.ColorRepresentation, lados = 8) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p);
  const g = new THREE.CylinderGeometry(r, r, d.length(), lados);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return pintar(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), c);
}

export class Red {
  readonly grupo = new THREE.Group();
  private golpe = { value: new THREE.Vector4(0, 0, 0, 0) }; // x, y, fuerza, tiempo

  constructor() {
    const NX = 96, NY = 8, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const x = -POSTE_X + (2 * POSTE_X * i) / NX;
      pos.push(x, (alturaRed(x)! * j) / NY, 0);
      if (i < NX && j < NY) { const a = j * (NX + 1) + i; idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.uGolpe = this.golpe;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; uniform vec4 uGolpe;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vQ = position.xy; float dG = distance(position.xy, uGolpe.xy);
transformed.z += uGolpe.z*exp(-dG*dG*1.6)*exp(-uGolpe.w*4.)*cos(uGolpe.w*16.);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ;\n${GLSL_RED}`)
        .replace('#include <map_fragment>', `
vec2 w = max(vec2(length(vec2(dFdx(vQ.x),dFdy(vQ.x))), length(vec2(dFdx(vQ.y),dFdy(vQ.y)))), vec2(.0008));
float al = altoRed(vQ.x);
float ce = clamp((vQ.y-(al-.058))/max(w.y,.001)+.5,0.,1.), ti = clamp((.025-abs(vQ.x))/max(w.x,.001)+.5,0.,1.);
float ba = clamp((.02-vQ.y)/max(w.y,.001)+.5,0.,1.);
float bl = max(ce, ti);
float cost = .9 + .1*smoothstep(.0,.006,abs(vQ.y-(al-.05)));
diffuseColor.rgb = mix(vec3(.012), vec3(.86,.85,.82)*cost, bl);
diffuseColor.a = max(max(malla(vQ, w), ba), bl);`);
    };
    const malla = new THREE.Mesh(g, m);
    malla.renderOrder = 2;
    this.grupo.add(malla);

    const V = '#123524', partes: THREE.BufferGeometry[] = [];
    for (const l of [-1, 1]) {
      const x = l * (POSTE_X + 0.055);
      partes.push(vara([x, 0, 0], [x, RED_POSTE + 0.02, 0], 0.055, V, 20));
      partes.push(pintar(new THREE.SphereGeometry(0.055, 20, 8, 0, 7, 0, Math.PI / 2).scale(1, 0.6, 1).translate(x, RED_POSTE + 0.02, 0), V));
      partes.push(cajita(0.24, 0.02, 0.2, x, 0.01, 0, V));
    }
    const mx = POSTE_X + 0.11; // manivela
    partes.push(vara([mx, 0.8, 0], [mx + 0.04, 0.8, 0], 0.045, '#9a9c9e', 16));
    partes.push(vara([mx + 0.045, 0.8, 0], [mx + 0.05, 0.62, 0.03], 0.012, '#b4b6b8'));
    partes.push(vara([mx + 0.05, 0.62, 0.03], [mx + 0.16, 0.62, 0.03], 0.018, '#191919'));
    const fijo = new THREE.Mesh(mergeGeometries(partes), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
    fijo.castShadow = fijo.receiveShadow = true;
    this.grupo.add(fijo);
    this.lado.castShadow = this.lado.receiveShadow = true; this.grupo.add(this.lado); this.vestir(sillaDe('dura'));
  }
  /** Silla, juez y bancas del torneo. */
  private lado = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); private puesta = '';
  vestir(s: Silla) { const k = JSON.stringify(s); if (k === this.puesta) return; this.puesta = k; this.lado.geometry.dispose(); this.lado.geometry = crearSilla(s); }
  golpear(x: number, y: number, f: number) { this.golpe.value.set(x, y, f, 0); }
  avanzar(dt: number) { this.golpe.value.w += dt; }
}
