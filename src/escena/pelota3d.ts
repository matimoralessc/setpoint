import * as THREE from 'three';
import { RADIO_PELOTA } from '../sim/medidas';
import type { Superficie } from '../sim/pelota';

const N = 16, MARCAS = 140, POLVO = 120;
const TINTA: Record<Superficie, string> = { arcilla: '#7e2f12', pasto: '#4a4a1c', dura: '#0c1f4c' };

/** Pelota, estela, sombra vertical, marcas de bote y polvo de arcilla. */
export class Pelota3D {
  readonly grupo = new THREE.Group();
  private bola: THREE.Mesh; private mancha: THREE.Mesh; private estela: THREE.Mesh; private pts: THREE.Vector3[] = []; private uE = { uC: { value: new THREE.Color(0.93, 1, 0.45) }, uF: { value: 0.5 } };
  private marcas: THREE.InstancedMesh; private iM = 0; private nace = new THREE.InstancedBufferAttribute(new Float32Array(MARCAS).fill(-99), 1); private uM = { uT: { value: 0 }, uDura: { value: 9 } }; private aro: THREE.Mesh; private tAro = 9; private guia: THREE.Mesh;
  private polvo: THREE.Points; private vP = new Float32Array(POLVO * 3); private iP = 0; private sup: Superficie = 'arcilla'; private uP = { value: new THREE.Color() };
  private giro = new THREE.Quaternion(); private d = new THREE.Object3D();
  constructor() {
    const m = new THREE.MeshStandardMaterial({ color: '#d9f032', roughness: 0.95, emissive: '#7d8f10', emissiveIntensity: 0.9 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = normalize(position);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <color_fragment>', `
float a = atan(vO.z, vO.x), c = vO.y - .44*cos(2.*a)*1.0; diffuseColor.rgb = mix(vec3(.93), diffuseColor.rgb, smoothstep(.05, .1, abs(c)));`);
    };
    this.bola = new THREE.Mesh(new THREE.SphereGeometry(RADIO_PELOTA * 1.5, 20, 14), m); // un poco mas grande para verla en el celular
    const disco = (r0: number, r1: number, c: string, o: number, orden: number) => {
      const q = new THREE.Mesh(r0 ? new THREE.RingGeometry(r0, r1, 40) : new THREE.CircleGeometry(r1, 24), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      q.geometry.rotateX(-Math.PI / 2); q.position.y = 0.018; q.renderOrder = orden; q.frustumCulled = false; return q;
    };
    this.mancha = disco(0, 1, '#000', 0.45, 2); this.aro = disco(0.8, 1, '#fff', 0, 2); this.guia = disco(0.82, 1, '#e6ff4a', 0, 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const al = new Float32Array(N * 2), ix: number[] = [];
    for (let i = 0; i < N; i++) { al[i * 2] = al[i * 2 + 1] = 1 - i / (N - 1); if (i < N - 1) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    g.setAttribute('al', new THREE.BufferAttribute(al, 1)); g.setIndex(ix);
    this.estela = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.uE, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float al; varying float vA; void main(){ vA = al; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }', fragmentShader: 'varying float vA; uniform vec3 uC; uniform float uF; void main(){ gl_FragColor = vec4(uC, vA*vA*uF); }' }));
    this.estela.frustumCulled = false; this.estela.renderOrder = 4;
    this.marcas = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MARCAS);
    this.marcas.geometry.setAttribute('nace', this.nace);
    (this.marcas.material as THREE.Material).onBeforeCompile = (s) => { // la huella queda unos segundos y se borra de a poco
      Object.assign(s.uniforms, this.uM);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float nace; uniform float uT, uDura; varying float vM; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = 1. - smoothstep(uDura*.6, uDura, uT - nace); vQ = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM; varying vec2 vQ;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vM * mix(1., smoothstep(1., .55, length(vQ)), .6);');
    };
    this.marcas.frustumCulled = false; this.marcas.renderOrder = 0;
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POLVO * 3), 3)); gp.setAttribute('vida', new THREE.BufferAttribute(new Float32Array(POLVO), 1));
    this.polvo = new THREE.Points(gp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: this.uP }, vertexShader: 'attribute float vida; varying float vV; void main(){ vV = vida; vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = vida > 0. ? (1.6 - vida)*420./-p.z*.16 : 0.; }', fragmentShader: 'uniform vec3 uC; varying float vV; void main(){ float r = length(gl_PointCoord-.5); gl_FragColor = vec4(uC, smoothstep(.5,.1,r)*vV*.4); }' }));
    this.polvo.frustumCulled = false;
    this.grupo.add(this.bola, this.mancha, this.estela, this.marcas, this.aro, this.guia, this.polvo);
    this.limpiar();
  }
  poner(sup: Superficie) { this.sup = sup; (this.marcas.material as THREE.MeshBasicMaterial).color.set(TINTA[sup]); (this.marcas.material as THREE.MeshBasicMaterial).opacity = sup === 'arcilla' ? 0.8 : 0.3; this.uM.uDura.value = sup === 'arcilla' ? 10 : 2.5; this.uP.value.set(sup === 'arcilla' ? '#e08a5c' : sup === 'pasto' ? '#c9cfa0' : '#b9c6dd'); this.limpiar(); }
  limpiar() { this.d.scale.setScalar(0); this.d.updateMatrix(); for (let i = 0; i < MARCAS; i++) this.marcas.setMatrixAt(i, this.d.matrix); this.marcas.instanceMatrix.needsUpdate = true; this.cortar(); }
  cortar() { this.pts.length = 0; }
  /** El color de la estela cuenta el efecto: naranja con mucho topspin, celeste cortada, clara si va plana. */
  private tenir(w: { x: number; z: number }) {
    const a = this.pts[0], b = this.pts[2]; if (!b) return; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d < 1e-4) return; const ef = (w.x * dz - w.z * dx) / d;
    const top = THREE.MathUtils.smoothstep(ef, 330, 430), cor = THREE.MathUtils.smoothstep(-ef, 50, 150), c = this.uE.uC.value; c.setRGB(0.93, 1, 0.45).lerp(NARANJA, top).lerp(CELESTE, cor); this.uE.uF.value = 0.5 + 0.35 * Math.max(top, cor);
  }
  bote(x: number, z: number, vx: number, vz: number, fuerza: number) {
    const r = Math.hypot(vx, vz), d = this.d; d.position.set(x, 0.012, z); d.rotation.set(0, Math.atan2(vx, vz), 0); d.scale.set(this.sup === 'arcilla' ? 0.058 : 0.045, 1, 0.065 + Math.min(0.13, r * 0.0042)); d.updateMatrix();
    const im = this.iM++ % MARCAS; this.marcas.setMatrixAt(im, d.matrix); this.marcas.instanceMatrix.needsUpdate = true; this.nace.setX(im, this.uM.uT.value); this.nace.needsUpdate = true;
    const n = this.sup === 'arcilla' ? 12 : 4, p = this.polvo.geometry.attributes.position as THREE.BufferAttribute, v = this.polvo.geometry.attributes.vida as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { const k = this.iP++ % POLVO, a = Math.random() * 6.28, q = Math.random() * 0.7; p.setXYZ(k, x, 0.03, z); v.setX(k, 0.6 + Math.random() * 0.4); this.vP.set([Math.cos(a) * q + vx * 0.03, 0.4 + Math.random() * fuerza * 0.12, Math.sin(a) * q + vz * 0.03], k * 3); }
  }
  /** Pie que resbala: deja una raya corta y levanta polvo. */
  derrape(x: number, z: number, vx: number, vz: number) {
    if (this.sup !== 'dura') { const d = this.d; d.position.set(x, 0.011, z); d.rotation.set(0, Math.atan2(vx, vz), 0); d.scale.set(0.055, 1, 0.17); d.updateMatrix(); const im = this.iM++ % MARCAS; this.marcas.setMatrixAt(im, d.matrix); this.marcas.instanceMatrix.needsUpdate = true; this.nace.setX(im, this.uM.uT.value); this.nace.needsUpdate = true; }
    const n = this.sup === 'arcilla' ? 5 : 1, p = this.polvo.geometry.attributes.position as THREE.BufferAttribute, v = this.polvo.geometry.attributes.vida as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { const k = this.iP++ % POLVO; p.setXYZ(k, x + (Math.random() - 0.5) * 0.2, 0.03, z + (Math.random() - 0.5) * 0.2); v.setX(k, 0.5 + Math.random() * 0.4); this.vP.set([vx * 0.35 + (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.7, vz * 0.35 + (Math.random() - 0.5) * 0.6], k * 3); }
  }
  /** Marca blanca donde se decidio el punto. */
  senalar(x: number, z: number) { this.aro.position.x = x; this.aro.position.z = z; this.tAro = 0; }
  guiar(p?: { x: number; z: number }) { const m = this.guia.material as THREE.MeshBasicMaterial; m.opacity += ((p ? 0.5 : 0) - m.opacity) * 0.2; if (p) { this.guia.position.x = p.x; this.guia.position.z = p.z; } this.guia.scale.setScalar(0.26); this.guia.visible = m.opacity > 0.02; }
  actualizar(p: THREE.Vector3, w: { x: number; y: number; z: number }, cam: THREE.Camera, dt: number, rap: number, real = false) {
    this.uM.uT.value += dt;
    const ag = real ? 1 : Math.max(1, (cam.position.distanceTo(p) * 0.0031) / (RADIO_PELOTA * 1.5)); // de lejos se agranda para no perderla
    this.bola.position.copy(p); this.bola.position.y = Math.max(p.y, RADIO_PELOTA * 1.5 * ag * 0.8); this.bola.scale.setScalar(ag); const g = Math.hypot(w.x, w.y, w.z);
    if (g > 0.1) { this.giro.setFromAxisAngle(tA.set(w.x / g, w.y / g, w.z / g), Math.min(g * dt, 1.2)); this.bola.quaternion.premultiply(this.giro); }
    const h = Math.max(0, p.y), s = 0.05 * ag + h * 0.022; this.mancha.position.x = p.x; this.mancha.position.z = p.z; this.mancha.scale.setScalar(s); (this.mancha.material as THREE.MeshBasicMaterial).opacity = 0.62 / (1 + h * 0.45);
    this.pts.unshift(p.clone()); if (this.pts.length > N) this.pts.length = N;
    const a = this.estela.geometry.attributes.position as THREE.BufferAttribute, n = this.pts.length; this.estela.visible = n > 2 && rap > 6; if (this.estela.visible) this.tenir(w);
    if (this.estela.visible) { for (let i = 0; i < N; i++) { const q = this.pts[Math.min(i, n - 1)], b = this.pts[Math.min(i + 1, n - 1)], e = this.pts[Math.max(0, Math.min(i, n - 1) - 1)]; tA.copy(e).sub(b); tB.copy(cam.position).sub(q).cross(tA).normalize().multiplyScalar(0.042 * ag * (1 - i / N)); a.setXYZ(i * 2, q.x + tB.x, q.y + tB.y, q.z + tB.z); a.setXYZ(i * 2 + 1, q.x - tB.x, q.y - tB.y, q.z - tB.z); } a.needsUpdate = true; }
    this.tAro += dt; const mA = this.aro.material as THREE.MeshBasicMaterial; mA.opacity = this.tAro < 2 ? 0.9 * (1 - this.tAro / 2) : 0; this.aro.visible = mA.opacity > 0; this.aro.scale.setScalar(0.16 + 0.35 * Math.exp(-this.tAro * 6));
    const pp = this.polvo.geometry.attributes.position as THREE.BufferAttribute, vv = this.polvo.geometry.attributes.vida as THREE.BufferAttribute;
    for (let i = 0; i < POLVO; i++) { const v = vv.getX(i); if (v <= 0) continue; vv.setX(i, v - dt * 1.5); this.vP[i * 3 + 1] -= 2.2 * dt; pp.setXYZ(i, pp.getX(i) + this.vP[i * 3] * dt, Math.max(0.02, pp.getY(i) + this.vP[i * 3 + 1] * dt), pp.getZ(i) + this.vP[i * 3 + 2] * dt); }
    pp.needsUpdate = vv.needsUpdate = true;
  }
}
const NARANJA = new THREE.Color().setRGB(1, 0.42, 0.08), CELESTE = new THREE.Color().setRGB(0.3, 0.75, 1);
const tA = new THREE.Vector3(), tB = new THREE.Vector3();
