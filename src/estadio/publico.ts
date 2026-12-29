import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { azar } from '../escena/texturas';

// La gente de las tribunas. Todo se mueve en la tarjeta grafica: cada persona sigue la pelota con la cabeza, aplaude y se para.
// Una misma persona se arma en cuatro poses con los mismos puntos: sentada, aplaudiendo, de pie aplaudiendo y de pie con los brazos arriba.
type P3 = [number, number, number];
const PIEL = 0, ROPA = 1, PELO = 2, PANTALON = 3;
const v = (p: P3) => new THREE.Vector3(...p);
function tubo(a: P3, b: P3, r0: number, r1: number) {
  const A = v(a), B = v(b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 3, 1, true);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
/** Mira hacia -z, que es hacia la cancha. */
function persona(pie: boolean, brazos: 'falda' | 'pecho' | 'arriba') {
  const y = pie ? 0.42 : 0, z = pie ? -0.2 : 0, g: THREE.BufferGeometry[] = [];
  const poner = (q: THREE.BufferGeometry, parte: number, cabeza = 0, mano = 0) => {
    const n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([parte, cabeza, mano], i * 3);
    q.setAttribute('tipo', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); g.push(q);
  };
  poner(new THREE.LatheGeometry([[0.14, 0.42], [0.185, 0.78], [0.055, 0.97]].map(([a, b]) => new THREE.Vector2(a, b)), 5).scale(1, 1, 0.64).translate(0, y, z), ROPA);
  poner(new THREE.SphereGeometry(0.104, 5, 4).scale(0.92, 1.2, 1).translate(0, 1.07 + y, z - 0.015), PIEL, 1);
  poner(new THREE.SphereGeometry(0.118, 5, 2, 0, Math.PI * 2, 0, 1.55).rotateX(0.35).scale(0.95, 1.12, 1).translate(0, 1.09 + y, z + 0.005), PELO, 1);
  for (const s of [-1, 1]) {
    const cad: P3 = [s * 0.09, 0.47 + y, z], rod: P3 = pie ? [s * 0.1, 0.45, z - 0.03] : [s * 0.11, 0.49, -0.42], pieP: P3 = pie ? [s * 0.1, 0.02, z] : [s * 0.11, 0.05, -0.4];
    poner(tubo(cad, rod, 0.085, 0.065), PANTALON); poner(tubo(rod, pieP, 0.06, 0.05), PANTALON);
    const hom: P3 = [s * 0.18, 0.86 + y, z], codo: P3 = brazos === 'falda' ? [s * 0.23, 0.62, -0.08] : brazos === 'pecho' ? [s * 0.25, 0.67 + y, z - 0.13] : [s * 0.29, 1.08 + y, z - 0.06];
    const mano: P3 = brazos === 'falda' ? [s * 0.07, 0.57, -0.31] : brazos === 'pecho' ? [s * 0.035, 0.87 + y, z - 0.31] : [s * 0.24, 1.36 + y, z - 0.1];
    poner(tubo(hom, codo, 0.055, 0.045), ROPA); poner(tubo(codo, mano, 0.042, 0.034), PIEL, 0, s * 0.6);
  }
  return mergeGeometries(g.map((q) => (q.index ? q.toNonIndexed() : q)));
}
/** La misma persona en 14 triangulos, para los celulares modestos: pecho y muslos doblados, cara y pelo. */
function simple() {
  const T: [number, P3[]][] = [[ROPA, [[-0.21, 0.92, 0.03], [0, 0.95, -0.09], [-0.16, 0.42, 0.03], [0, 0.42, -0.13]]], [ROPA, [[0, 0.95, -0.09], [0.21, 0.92, 0.03], [0, 0.42, -0.13], [0.16, 0.42, 0.03]]],
    [PANTALON, [[-0.18, 0.5, -0.05], [0.18, 0.5, -0.05], [-0.18, 0.5, -0.42], [0.18, 0.5, -0.42]]], [PANTALON, [[-0.18, 0.5, -0.42], [0.18, 0.5, -0.42], [-0.16, 0.05, -0.4], [0.16, 0.05, -0.4]]],
    [PIEL, [[-0.1, 1.16, -0.02], [0, 1.16, -0.11], [-0.055, 0.93, -0.02], [0, 0.94, -0.1]]], [PIEL, [[0, 1.16, -0.11], [0.1, 1.16, -0.02], [0, 0.94, -0.1], [0.055, 0.93, -0.02]]], [PELO, [[-0.085, 1.24, -0.01], [0.085, 1.24, -0.01], [-0.115, 1.13, -0.09], [0.115, 1.13, -0.09]]]];
  const p: number[] = [], t: number[] = []; for (const [parte, [a, b, c, d]] of T) for (const q of [a, b, c, c, b, d]) { p.push(...q); t.push(parte, 0, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tipo', new THREE.Float32BufferAttribute(t, 3)); g.computeVertexNormals(); return g;
}
// Nada de amarillo ni verde claro: la pelota tiene que verse siempre.
const ROPAS = ['#d9d7d0', '#c9ccd2', '#e2ddd2', '#8fa3bd', '#5d7596', '#33425e', '#2a2d35', '#4a4d55', '#a2584f', '#7d3440', '#c48f7a', '#b7a184', '#6f5a4b', '#8b7f9c', '#4f6f73'];
const PIELES = ['#e0b192', '#d09b78', '#c08a66', '#a06d4b', '#7a4f37', '#e6bfa4'];
const PELOS = ['#1c1512', '#2c2019', '#4a3323', '#6e5033', '#1f1815', '#3a291d', '#54392a', '#241b17', '#7b5a3a', '#46301f', '#a5835a', '#8b8783', '#d6cbb2', '#27364f', '#c8c9c9'];
const PANTS = ['#2b3040', '#3c4660', '#6d6656', '#24262b', '#8a8375', '#4a3f38'];

export class Publico {
  readonly grupo = new THREE.Group();
  private u = { uT: { value: 0 }, uLleno: { value: 0 }, uPalmas: { value: 0 }, uPie: { value: 0 }, uBola: { value: new THREE.Vector3() } };
  private palmas = 0; private pie = 0; private tP = 0; private tE = 0;

  constructor(sillas: THREE.Matrix4[]) {
    const base = persona(false, 'falda'), otra = (g: THREE.BufferGeometry) => g.attributes.position; base.setAttribute('p2', otra(persona(false, 'pecho'))); base.setAttribute('p3', otra(persona(true, 'pecho'))); base.setAttribute('p4', otra(persona(true, 'arriba')));
    const mat = new THREE.MeshLambertMaterial();
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 tipo, p2, p3, p4, cRopa, cPiel, cPelo, cPant; attribute vec4 suerte; varying vec3 vTono;
        uniform float uT, uLleno, uPalmas, uPie; uniform vec3 uBola;`).replace('#include <begin_vertex>', `
        float palma = smoothstep(suerte.x, suerte.x + 0.12, uPalmas * 1.12), alza = smoothstep(suerte.y, suerte.y + 0.2, uPie * 1.2);
        float festejo = alza * step(suerte.z, 0.38), fase = suerte.w * 6.2832;
        vec3 transformed = mix(mix(mix(position, p2, palma), p3, alza), p4, festejo);
        transformed.x += tipo.z * 0.085 * (0.5 + 0.5 * sin(uT * (15.0 + 5.0 * suerte.z) + fase)) * max(palma, alza) * (1.0 - festejo);
        transformed.y += (abs(sin(uT * 5.5 + fase)) * 0.07 * festejo) + 0.006 * sin(uT * 1.7 + fase) * step(0.5, position.y);
        transformed.x += 0.018 * sin(uT * (0.35 + 0.3 * suerte.z) + fase) * smoothstep(0.4, 1.1, position.y);
        if (tipo.y > 0.5) { // la cabeza sigue la pelota
          vec3 d = transpose(mat3(instanceMatrix)) * (uBola - instanceMatrix[3].xyz); float a = clamp(atan(-d.x, -d.z), -1.15, 1.15) * (0.75 + 0.25 * suerte.z), ca = cos(a), sa = sin(a), z0 = -0.2 * alza;
          vec3 q = transformed - vec3(0.0, 0.0, z0); transformed = vec3(q.x * ca + q.z * sa, q.y, -q.x * sa + q.z * ca + z0);
        }
        transformed *= step(suerte.w, uLleno);
        vTono = tipo.x < 0.5 ? cPiel : tipo.x < 1.5 ? cRopa : tipo.x < 2.5 ? cPelo : cPant;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTono;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vTono;');
    };
    const matS = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: '#c4c4c4' }), chica = simple();
    matS.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 tipo, cRopa, cPiel, cPelo, cPant; attribute vec4 suerte; varying vec3 vTono; uniform float uT, uLleno, uPie;`).replace('#include <begin_vertex>', `
        float alza = smoothstep(suerte.y, suerte.y + 0.2, uPie * 1.2); vec3 transformed = position;
        transformed.y += alza * step(0.45, position.y) * (0.4 + 0.06 * abs(sin(uT * 5.5 + suerte.w * 6.2832)));
        transformed *= step(suerte.w, uLleno); vTono = tipo.x < 0.5 ? cPiel : tipo.x < 1.5 ? cRopa : tipo.x < 2.5 ? cPelo : cPant;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTono;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vTono;');
    }; matS.customProgramCacheKey = () => 'publico-simple';
    const sectores: { im: THREE.InstancedMesh; g: THREE.BufferGeometry }[] = [];
    // Por sectores: los que quedan detras de la camara no se dibujan.
    const N = 12, sec: THREE.Matrix4[][] = Array.from({ length: N }, () => []), r = azar(77), c = new THREE.Color(), giro = new THREE.Matrix4();
    for (const m of sillas) sec[Math.floor(((Math.atan2(m.elements[14], m.elements[12]) / (Math.PI * 2) + 1) % 1) * N) % N].push(m);
    for (const l of sec) {
      const g = new THREE.BufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
      const n = l.length, col: Record<string, Float32Array> = {}; for (const k of ['cRopa', 'cPiel', 'cPelo', 'cPant']) col[k] = new Float32Array(n * 3); const su = new Float32Array(n * 4), im = new THREE.InstancedMesh(g, mat, n);
      l.forEach((m, i) => {
        const pon = (k: string, h: string[]) => { const x = 0.62 + r() * 0.24; c.set(h[Math.floor(r() * h.length)]).multiplyScalar(x).toArray(col[k], i * 3); };
        pon('cRopa', ROPAS); pon('cPiel', PIELES); pon('cPelo', PELOS); pon('cPant', PANTS); su.set([r(), r(), r(), r()], i * 4);
        im.setMatrixAt(i, m.clone().multiply(giro.makeRotationY((r() - 0.5) * 0.24)));
      });
      for (const k in col) g.setAttribute(k, new THREE.InstancedBufferAttribute(col[k], 3)); g.setAttribute('suerte', new THREE.InstancedBufferAttribute(su, 4));
      im.computeBoundingSphere(); im.boundingSphere!.radius += 1.2; im.receiveShadow = true; this.grupo.add(im);
      sectores.push({ im, g });
    }
    // La gente simple va toda junta: un solo dibujo en vez de uno por sector.
    const total = sectores.reduce((n, q) => n + q.im.count, 0), junta = new THREE.BufferGeometry(), matriz = new Float32Array(total * 16); for (const k in chica.attributes) junta.setAttribute(k, chica.attributes[k]);
    for (const k of ['cRopa', 'cPiel', 'cPelo', 'cPant', 'suerte']) { const t = k === 'suerte' ? 4 : 3, v = new Float32Array(total * t); let o = 0; for (const { g } of sectores) { v.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } junta.setAttribute(k, new THREE.InstancedBufferAttribute(v, t)); }
    let o = 0; for (const { im } of sectores) { matriz.set(im.instanceMatrix.array.subarray(0, im.count * 16), o); o += im.count * 16; }
    const todos = new THREE.InstancedMesh(junta, matS, total); todos.instanceMatrix.array.set(matriz); todos.frustumCulled = false; todos.visible = false; this.grupo.add(todos);
    this.simple = (si) => { todos.visible = si; for (const { im } of sectores) im.visible = !si; };
  }
  /** Gente de pocos triangulos, para los celulares modestos. */
  simple: (si: boolean) => void;
  /** Que parte de los asientos esta ocupada, 0 a 1. */
  llenar(x: number) { this.u.uLleno.value = x; this.grupo.visible = x > 0; }
  /** Parte del publico que aplaude y que se para, y por cuantos segundos. */
  aplaudir(palmas: number, seg: number, pie = 0) { this.palmas = palmas; this.tP = seg; this.pie = pie; this.tE = pie ? seg * 0.8 : 0; }
  callar() { this.tP = this.tE = 0; }
  avanzar(dt: number, bola: THREE.Vector3) {
    const u = this.u; u.uT.value += dt; this.tP -= dt; this.tE -= dt;
    u.uPalmas.value += ((this.tP > 0 ? this.palmas : 0) - u.uPalmas.value) * (1 - Math.exp(-(this.tP > 0 ? 5 : 1.8) * dt)); u.uPie.value += ((this.tE > 0 ? this.pie : 0) - u.uPie.value) * (1 - Math.exp(-(this.tE > 0 ? 4 : 1.6) * dt));
    u.uBola.value.lerp(bola, 1 - Math.exp(-7 * dt));
  }
}
