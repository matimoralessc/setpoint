import * as THREE from 'three';
import type { Suelo } from '../cancha/suelo';

export type Luz = 'atardecer' | 'dia' | 'noche' | 'nublado' | 'interior';
const L = {
  atardecer: { sol: [-0.72, 0.6, -0.5], c: '#ffb27a', i: 4.2, cielo: '#d9b4bd', piso: '#8a5a40', h: 1.5, hor: '#ffb469', med: '#e58f7d', cen: '#5c6ea6', disco: [-0.62, 0.17, -0.77], nube: '#ffc7a8', exp: 1.0 },
  dia: { sol: [-0.5, 0.95, -0.42], c: '#fff1d6', i: 4.0, cielo: '#cfe2ff', piso: '#7f8a58', h: 1.7, hor: '#cfe4f5', med: '#6fb0ec', cen: '#2468bd', disco: [-0.5, 0.95, -0.42], nube: '#ffffff', exp: 1.0 },
  noche: { sol: [0.3, 1, 0.42], c: '#eef4ff', i: 3.0, cielo: '#a9bbdf', piso: '#26402f', h: 1.25, hor: '#141f3b', med: '#0a1024', cen: '#04060f', disco: [0, -1, 0], nube: '#1b2442', exp: 1.05 },
  nublado: { sol: [-0.42, 1, -0.36], c: '#f3f1ec', i: 2.5, cielo: '#e3e9f0', piso: '#7d846c', h: 2.35, hor: '#dfe4e8', med: '#bcc7d1', cen: '#8fa0b3', disco: [-0.42, 1, -0.36], nube: '#eef1f3', exp: 1.02 },
  interior: { sol: [0.16, 1, 0.24], c: '#f5f7ff', i: 3.1, cielo: '#aeb9d2', piso: '#2b3440', h: 1.2, hor: '#0b0e14', med: '#07090d', cen: '#040507', disco: [0, -1, 0], nube: '#0b0e14', exp: 1.05 },
} as const;

export class Ambiente {
  readonly sol = new THREE.DirectionalLight();
  readonly hemi = new THREE.HemisphereLight();
  readonly dirSol = new THREE.Vector3();
  exposicion = 1;
  private u = {
    uHor: { value: new THREE.Color() }, uMed: { value: new THREE.Color() }, uCen: { value: new THREE.Color() },
    uNube: { value: new THREE.Color() }, uDisco: { value: new THREE.Vector3() }, uSolC: { value: new THREE.Color() },
    uRuido: { value: null as THREE.Texture | null }, uNoche: { value: 0 },
  };

  constructor(private escena: THREE.Scene, private suelo: Suelo) {
    this.u.uRuido.value = suelo.u.uRuido.value;
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uHor,uMed,uCen,uNube,uDisco,uSolC; uniform sampler2D uRuido; uniform float uNoche;
void main(){
  vec3 d = normalize(vD); float h = max(d.y, 0.);
  vec3 c = mix(uHor, uMed, smoothstep(0., .22, h)); c = mix(c, uCen, smoothstep(.15, .8, h));
  vec2 q = d.xz/(h+.16);
  float n = texture2D(uRuido, q*.05).r*.65 + texture2D(uRuido, q*.17+.3).g*.35;
  c = mix(c, uNube, smoothstep(.54, .76, n)*smoothstep(.02, .2, h)*.75);
  float s = max(dot(d, normalize(uDisco)), 0.);
  c += uSolC*(pow(s, 1400.)*8. + pow(s, 60.)*.35 + pow(s, 7.)*.16)*(1.-uNoche);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
    cielo.renderOrder = -1; cielo.frustumCulled = false;
    const s = this.sol.shadow;
    this.sol.castShadow = true;
    s.mapSize.set(4096, 4096);
    const c = s.camera; c.left = c.bottom = -32; c.right = c.top = 32; c.near = 1; c.far = 140;
    s.bias = -0.0004; s.normalBias = 0.03; s.radius = 3;
    s.autoUpdate = false;
    escena.add(cielo, this.sol, this.sol.target, this.hemi);
  }

  simple(si: boolean) { const s = this.sol.shadow, n = si ? 2048 : 4096; if (s.mapSize.x === n) return; s.mapSize.set(n, n); s.map?.dispose(); s.map = null; s.needsUpdate = true; }

  /** Con lejos se corre la neblina: los cerros altos quedan a mas de 200 m. */
  poner(luz: Luz, lejos = 420) {
    const l = L[luz];
    this.dirSol.fromArray(l.sol).normalize();
    this.sol.position.copy(this.dirSol).multiplyScalar(70);
    this.sol.color.set(l.c); this.sol.intensity = l.i;
    this.hemi.color.set(l.cielo); this.hemi.groundColor.set(l.piso); this.hemi.intensity = l.h;
    this.u.uHor.value.set(l.hor); this.u.uMed.value.set(l.med); this.u.uCen.value.set(l.cen);
    this.u.uNube.value.set(l.nube); this.u.uDisco.value.fromArray(l.disco); this.u.uSolC.value.set(l.c);
    this.u.uNoche.value = this.suelo.u.uNoche.value = luz === 'noche' || luz === 'interior' ? 1 : 0;
    this.suelo.u.uSol.value.copy(this.dirSol);
    this.suelo.u.uCielo.value.set(l.med).lerp(new THREE.Color(l.hor), 0.5);
    this.exposicion = l.exp;
    this.escena.fog = new THREE.Fog(l.hor, 90 + (lejos - 420) * 0.4, lejos);
    this.sol.shadow.needsUpdate = true;
  }
}
