import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Gesto } from '../juego/partido';
import type { Estado } from './hud';
import { AMARILLO, aro, CREMA, fieltro, letra, lienzo, NOCHE, plano, sombra } from './piezas';

const lerp = THREE.MathUtils.lerp, sigue = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const LADOS: [Gesto, string, number, number, number][] = [['globo', 'Globo', Math.PI / 2, 0, 1], ['topspin', 'Topspin', 0, 1, 0], ['dejada', 'Dejada', -Math.PI / 2, 0, -1], ['cortado', 'Slice', Math.PI, -1, 0]];
const R = 90, R0 = 66, BOLA = 45;

/** Golpe: una pelota apoyada en las cuerdas de una raqueta. Se hunde al apretar y rueda hacia donde se desliza. */
export class Boton {
  grupo = new THREE.Group(); private bola: THREE.Mesh; private pelusa: THREE.InstancedMesh; private cuerdas: THREE.Mesh; private filo = new THREE.MeshStandardMaterial({ roughness: 0.4 }); private marco = new THREE.MeshPhysicalMaterial({ color: '#0b1713', roughness: 0.38, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12 }); private som: THREE.Mesh;
  private arcos: { g: Gesto; arco: THREE.MeshBasicMaterial; texto: THREE.MeshBasicMaterial; v: number; x: number; y: number }[] = []; private p = new THREE.Vector2(); private hunde = 0; private giro = new THREE.Quaternion(); private uH = { value: 0 };
  constructor() {
    const g = this.grupo; const s0 = sombra(R + 20, 0.42); s0.position.set(3, -6, -60); g.add(s0);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(R0 + 4, 64), new THREE.MeshBasicMaterial({ color: '#05100c', transparent: true, opacity: 0.42, depthWrite: false })); fondo.position.z = -50; g.add(fondo);
    // Encordado: 16 x 16 cuerdas que se hunden alrededor de la pelota.
    const n = 13, { x, t } = lienzo(R0 * 2 + 8, R0 * 2 + 8), L = R0 * 2 + 8;
    x.beginPath(); x.arc(L / 2, L / 2, R0 + 3, 0, 7); x.clip();
    for (const v of [0, 1]) for (let i = 0; i < n; i++) { const c = ((i + 0.5) / n) * L; for (const [w, col, d] of [[2.6, 'rgba(0,0,0,.45)', 1], [1.9, '#cfd0c4', 0], [0.7, '#ffffff', -0.35]] as const) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); if (v) { x.moveTo(c + d, 0); x.lineTo(c + d, L); } else { x.moveTo(0, c + d); x.lineTo(L, c + d); } x.stroke(); } }
    const mc = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 });
    mc.onBeforeCompile = (s) => { s.uniforms.uH = this.uH; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uH; varying vec2 vP;').replace('#include <map_fragment>', `float d = length(vP)/${R0}.; vec2 uv2 = (vMapUv-.5)*(1. + uH*.22*smoothstep(1., .35, d)) + .5; diffuseColor *= texture2D(map, uv2); diffuseColor.rgb *= mix(.55, 1., smoothstep(.62, 1., d));`); };
    this.cuerdas = plano(L, L, mc); this.cuerdas.position.z = -45; g.add(this.cuerdas);
    const m = new THREE.Mesh(aro(R0, R, 13), this.marco); m.position.z = -30; const fi = new THREE.Mesh(aro(R0 - 3.5, R0 + 1.5, 6), this.filo); fi.position.z = -24; g.add(m, fi);
    for (const [k, nombre, a, dx, dy] of LADOS) {
      const arco = new THREE.MeshBasicMaterial({ color: AMARILLO, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), am = new THREE.Mesh(new THREE.RingGeometry(R0 + 2.5, R - 2.5, 40, 1, a - 0.66, 1.32), arco); am.position.z = -12; g.add(am);
      const l = lienzo(R * 2, R * 2), pinta = () => this.curvo(l.x, nombre, a); pinta(); l.t.needsUpdate = true; void document.fonts.load(letra(18)).then(() => { pinta(); l.t.needsUpdate = true; });
      const texto = new THREE.MeshBasicMaterial({ map: l.t, transparent: true, depthWrite: false, toneMapped: false, color: CREMA }), tm = plano(R * 2, R * 2, texto); tm.position.z = -10; g.add(tm); this.arcos.push({ g: k, arco, texto, v: 0, x: dx, y: dy });
    }
    this.som = sombra(BOLA + 14, 0.7); this.som.position.set(5, -9, -20); g.add(this.som);
    const mat = fieltro(); this.bola = new THREE.Mesh(new THREE.SphereGeometry(BOLA, 48, 32), mat); g.add(this.bola); this.bola.position.z = 60;
    // Pelusa: capas finas con agujeros, cada una un poco mas afuera.
    const N = 9, mp = fieltro(0.8); mp.alphaTest = 0.5; const antes = mp.onBeforeCompile;
    mp.onBeforeCompile = (s, r) => { antes.call(mp, s, r); s.vertexShader = s.vertexShader.replace('varying vec3 vO;', 'varying vec3 vO; varying float vC;').replace('vO = normalize(position);', `vO = normalize(position); vC = float(gl_InstanceID)/${N}.;`);
      s.fragmentShader = s.fragmentShader.replace('varying vec3 vO;', 'varying vec3 vO; varying float vC;').replace('#include <alphatest_fragment>', 'vec3 hf = vO*(30. - 2.*vC); float pe = n3(hf*1.6 + 3.*n3(vO*9.)); if (pe < .42 + .4*vC) discard;'); };
    mp.alphaTest = 0; this.pelusa = new THREE.InstancedMesh(new THREE.SphereGeometry(BOLA, 40, 26), mp, N); const o = new THREE.Object3D(); for (let i = 0; i < N; i++) { o.scale.setScalar(1 + 0.055 * ((i + 1) / N)); o.updateMatrix(); this.pelusa.setMatrixAt(i, o.matrix); } this.pelusa.frustumCulled = false; this.bola.add(this.pelusa);
    this.bola.quaternion.setFromEuler(new THREE.Euler(0.5, 0.35, 0.5)); this.vestir('#1d2b4a');
  }
  /** Escribe sobre el aro, siempre derecho para leerlo. */
  private curvo(x: CanvasRenderingContext2D, s: string, a: number) {
    x.clearRect(0, 0, R * 2, R * 2); x.font = letra(17.5); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const rm = (R + R0) / 2, abajo = a < -1, w = [...s].map((c) => x.measureText(c).width + 0.7), tot = w.reduce((p, q) => p + q);
    let u = -tot / 2; [...s].forEach((c, i) => { const d = (u + w[i] / 2) / rm, q = -a + (abajo ? -d : d); u += w[i]; x.save(); x.translate(R + Math.cos(q) * rm, R + Math.sin(q) * rm); x.rotate(q + (abajo ? -Math.PI / 2 : Math.PI / 2)); x.fillText(c, 0, 0.5); x.restore(); });
  }
  vestir(c: string) { this.filo.color.copy(vivo(c)); }
  mover([x, y, ancho]: [number, number, number], v: Estado, dt: number) {
    this.grupo.position.set(x, y, 0); this.grupo.scale.setScalar(ancho / (R * 2 + 6));
    const L = this.arcos.find((q) => q.g === v.gesto), d = Math.hypot(v.dx, v.dy), tope = Math.min(1, 15 / Math.max(1, d)), mx = v.boton ? (L && d < 1 ? L.x * 15 : v.dx * tope) : 0, my = v.boton ? (L && d < 1 ? L.y * 15 : -v.dy * tope) : 0, ax = this.p.x, ay = this.p.y;
    this.p.x = lerp(this.p.x, mx, sigue(24, dt)); this.p.y = lerp(this.p.y, my, sigue(24, dt)); this.hunde = lerp(this.hunde, v.boton ? 1 : 0, sigue(v.boton ? 34 : 13, dt)); this.uH.value = this.hunde;
    // Rueda lo que avanza y, con un golpe elegido, sigue girando hacia ese lado.
    let gx = (this.p.x - ax) / BOLA, gy = (this.p.y - ay) / BOLA; if (L) { gx += L.x * 7 * dt; gy += L.y * 7 * dt; } const a = Math.hypot(gx, gy); if (a > 1e-5) this.bola.quaternion.premultiply(this.giro.setFromAxisAngle(eje.set(-gy / a, gx / a, 0), a));
    this.bola.position.x = this.p.x; this.bola.position.y = this.p.y; this.bola.scale.setScalar(1 - 0.075 * this.hunde); this.som.position.set(this.p.x + 5 - 3 * this.hunde, this.p.y - 9 + 6 * this.hunde, -20);
    for (const q of this.arcos) { q.v = lerp(q.v, v.gesto === q.g ? 1 : 0, sigue(28, dt)); q.arco.opacity = q.v; q.texto.color.copy(claro).lerp(oscuro, q.v); q.texto.opacity = lerp(q.texto.opacity, v.saque && q.x === 0 ? 0.18 : 1, sigue(10, dt)); } // al sacar solo hay cortado y liftado
  }
}
/** El color de la raqueta del jugador va en el filo; si es muy oscuro se aclara para que se vea. */
const vivo = (c: string) => { const k = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; k.getHSL(h); return k.setHSL(h.h, h.s, Math.max(0.42, h.l)); };
const eje = new THREE.Vector3(), claro = new THREE.Color(CREMA), oscuro = new THREE.Color('#13220a');

/** Palanca: el mango de una raqueta visto desde el tapon. Se inclina hacia donde se mueve; a fondo, el borde se enciende y corre. */
export class Palanca {
  grupo = new THREE.Group(); private mango = new THREE.Group(); private filo = new THREE.MeshStandardMaterial({ roughness: 0.4 }); private marco = new THREE.MeshPhysicalMaterial({ color: '#0b1713', roughness: 0.4, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.14 }); private luz: THREE.MeshBasicMaterial; private arco: THREE.Mesh; private som: THREE.Mesh; private q = new THREE.Vector2(); private c = 0; private e = 0.9;
  constructor() {
    const g = this.grupo, s0 = sombra(82, 0.4); s0.position.set(3, -6, -140); g.add(s0);
    const hoyo = new THREE.Mesh(new THREE.CircleGeometry(54, 64), new THREE.MeshBasicMaterial({ color: '#05100c', transparent: true, opacity: 0.5, depthWrite: false })); hoyo.position.z = -135; g.add(hoyo);
    const m = new THREE.Mesh(aro(52, 66, 11), this.marco); m.position.z = -130; const fi = new THREE.Mesh(aro(49, 53, 6), this.filo); fi.position.z = -124; g.add(m, fi);
    this.luz = new THREE.MeshBasicMaterial({ color: AMARILLO, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); this.arco = new THREE.Mesh(new THREE.RingGeometry(55, 63, 48, 1, -0.7, 1.4), this.luz); this.arco.position.z = -115; g.add(this.arco);
    this.som = sombra(44, 0.75); this.som.position.z = -125; g.add(this.som);
    // Mango de ocho lados con overgrip enrollado en diagonal.
    const oct = (r: number) => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4, k = i ? 'lineTo' : 'moveTo'; s[k](Math.cos(a) * r * 1.06, Math.sin(a) * r * 0.97); } s.closePath(); return s; };
    const { x, t } = lienzo(64, 64, 2); x.fillStyle = '#efeee6'; x.fillRect(0, 0, 64, 64); for (let i = -2; i < 4; i++) { const y = i * 32; const l = (o: number, c: string, w: number) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-8, y + o); x.lineTo(72, y + 40 + o); x.stroke(); }; l(0, '#8f8d82', 3); l(3, '#ffffff', 2.5); } for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(80,78,68,.28)'; x.fillRect((i * 37.7) % 64, (i * 23.3) % 64, 1, 1); }
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 34, 1 / 34);
    const goma = new THREE.MeshStandardMaterial({ map: t, roughness: 0.88 }), cuerpo = new THREE.Mesh(new THREE.ExtrudeGeometry(oct(24), { depth: 78, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 }), goma); cuerpo.position.z = 0;
    const tapa = new THREE.Mesh(new THREE.ExtrudeGeometry(oct(27), { depth: 9, bevelEnabled: true, bevelSize: 3.5, bevelThickness: 4, bevelSegments: 4 }), new THREE.MeshPhysicalMaterial({ color: '#2b3a33', roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.4 })); tapa.position.z = 76;
    const cinta = new THREE.Mesh(new THREE.ExtrudeGeometry(oct(27.5), { depth: 6, bevelEnabled: true, bevelSize: 2, bevelThickness: 1.5, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: AMARILLO, roughness: 0.6 })); cinta.position.z = 64;
    const hueco = new THREE.Mesh(aro(11, 16, 3, 48), new THREE.MeshStandardMaterial({ color: AMARILLO, roughness: 0.55 })); hueco.position.z = 88;
    this.mango.add(cuerpo, cinta, tapa, hueco); this.mango.position.z = -110; g.add(this.mango); this.vestir('#1d2b4a');
  }
  vestir(c: string) { this.filo.color.copy(vivo(c)); }
  mover([x, y]: number[], ancho: number, v: Estado, dt: number) {
    const k = sigue(30, dt), n = Math.hypot(v.px, v.py); this.e = lerp(this.e, v.palanca ? 1 : 0.92, sigue(16, dt)); this.grupo.position.set(x, y, 0); this.grupo.scale.setScalar(this.e * (ancho / 120));
    this.q.x = lerp(this.q.x, v.px, k); this.q.y = lerp(this.q.y, v.py, k); this.mango.rotation.set(-this.q.y * 0.42, this.q.x * 0.42, 0); this.som.position.x = this.q.x * 14 + 4; this.som.position.y = this.q.y * 14 - 8;
    this.c = lerp(this.c, v.correr ? 1 : 0, sigue(18, dt)); this.luz.opacity = this.c; if (n > 0.2) this.arco.rotation.z = Math.atan2(v.py, v.px);
  }
}

/** Pausa: una ficha del mismo material, con las dos barras en relieve. */
export class Pausa {
  grupo = new THREE.Group();
  constructor() {
    const s = sombra(32, 0.4); s.position.set(1, -3, -30); const f = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 6, 48).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: NOCHE, roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.2 })), b = new THREE.MeshStandardMaterial({ color: CREMA, roughness: 0.5 }); f.position.z = -14;
    this.grupo.add(s, f); for (const x of [-5, 5]) { const q = new THREE.Mesh(new RoundedBoxGeometry(5.5, 17, 5, 3, 1.6), b); q.position.set(x, 0, -8); this.grupo.add(q); }
  }
}
