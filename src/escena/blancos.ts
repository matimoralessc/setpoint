import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Blanco, Cosa } from '../juego/vida/ejercicios';

/** Lo que se pone en la cancha para entrenar: conos, baldes, canastos, tarros, aros, zonas pintadas y la cuerda. Una malla por cosa, repetida. */
type Solida = Extract<Cosa, 'cono' | 'balde' | 'canasto' | 'tarro' | 'aro'>;
const CUANTOS: Record<Solida, number> = { cono: 14, balde: 4, canasto: 1, tarro: 8, aro: 14 };
/** Color segun lo que vale. El cero es para guardar. */
const COLOR = ['#3ddc84', '#f4f6f5', '#7cc8ff', '#ffd23f', '#ff7a2f', '#ff7a2f'], NARANJO = '#ff6a1f', color = (n: number) => COLOR[Math.min(5, Math.max(0, Math.round(n)))];
const TONO: Record<Solida, (b: Blanco) => string> = { cono: (b) => (b.vale > 3 ? '#ffd23f' : b.vale > 1 ? '#4fb8ff' : NARANJO), balde: () => '#ffd23f', canasto: () => '#ffffff', tarro: () => '#e4f53c', aro: (b) => (b.estado === 'caido' ? COLOR[0] : color(b.vale)) };

function junta(...l: [g: THREE.BufferGeometry, c: string, x?: number, y?: number, z?: number][]) {
  return mergeGeometries(l.map(([g, c, x = 0, y = 0, z = 0]) => {
    const q = g.index ? g.toNonIndexed() : g; q.translate(x, y, z); const k = new THREE.Color(c), n = q.attributes.position.count, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(o, i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(o, 3)); return q;
  }));
}
const cil = (a: number, b: number, h: number, n = 14, abierto = false) => new THREE.CylinderGeometry(a, b, h, n, 1, abierto), caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Todas miden 1 de alto y 1 de radio, y se estiran a la medida del blanco. */
const FORMA: Record<Solida, () => THREE.BufferGeometry> = {
  cono: () => junta([cil(0.16, 0.86, 0.95), '#ffffff', 0, 0.525], [cil(0.43, 0.6, 0.16), '#5a5a5a', 0, 0.56], [caja(2.1, 0.06, 2.1), '#8a8a8a', 0, 0.03]),
  balde: () => junta([cil(1, 0.74, 1, 16, true), '#ffffff', 0, 0.5], [cil(1.05, 1.05, 0.07, 16), '#7a7a7a', 0, 0.96], [new THREE.CircleGeometry(0.93, 16).rotateX(-Math.PI / 2), '#22303a', 0, 1.0]),
  canasto: () => {
    const l: Parameters<typeof junta> = [[caja(2, 0.42, 2), '#c9d2d6', 0, 0.72], [caja(2.06, 0.05, 2.08), '#17324a', 0, 0.94], [caja(2.06, 0.05, 2.08), '#17324a', 0, 0.5]];
    for (const x of [-0.9, 0.9]) for (const z of [-0.8, 0.8]) l.push([caja(0.08, 0.5, 0.14), '#17324a', x, 0.25, z]);
    for (let i = 0; i < 22; i++) l.push([new THREE.SphereGeometry(1, 7, 5).scale(0.07, 0.044, 0.124), '#d7ee3c', ((i % 8) - 3.5) * 0.24 + (i % 3) * 0.03, 0.97 + (i % 2) * 0.022, (Math.floor(i / 8) - 1) * 0.55]); return junta(...l);
  },
  tarro: () => junta([cil(1, 1, 0.9, 14), '#ffffff', 0, 0.45], [cil(1.03, 1.03, 0.34, 14), '#2c5a35', 0, 0.42], [cil(1.04, 1.04, 0.1, 14), '#e8ecea', 0, 0.95]),
  aro: () => junta([new THREE.TorusGeometry(1, 0.06, 6, 36).rotateX(Math.PI / 2), '#ffffff']),
};
const sol = { uSol: { value: new THREE.Vector3(0.3, 1, 0.2) }, uF: { value: 0.42 } };
/** La misma sombra pegada al suelo que usan los jugadores, pero para mallas repetidas. */
function sombra() {
  const m = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, fog: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, sol);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSol;').replace('#include <project_vertex>', 'vec4 wS = modelMatrix * instanceMatrix * vec4(transformed, 1.); wS.xz -= uSol.xz/uSol.y*wS.y; wS.y = .014;\nvec4 mvPosition = viewMatrix * wS; gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uF;').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0., 0., 0., uF);');
  }; return m;
}
const CARAS = '0123456789+';
function numeros() {
  const c = document.createElement('canvas'); c.width = 64 * CARAS.length; c.height = 96; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 92px "Barlow Condensed", sans-serif'; [...CARAS].forEach((k, i) => g.fillText(k, 64 * i + 32, 52));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; return t;
}

export class Blancos {
  readonly grupo = new THREE.Group();
  private solidas = {} as Record<Solida, THREE.InstancedMesh>; private piso?: THREE.Mesh; private letras?: THREE.Mesh; private cuerda?: THREE.Mesh;
  private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); private matSombra = sombra();
  private matPiso = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, fog: false }); private matLetras?: THREE.MeshBasicMaterial;
  private lista?: Blanco[]; private firma = '';
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private e = new THREE.Vector3(); private a = new THREE.Vector3(); private k = new THREE.Color();
  constructor() { this.grupo.visible = false; }

  /** De donde viene la luz y que tan oscura es la sombra. Los mismos valores de ponerSombra. */
  luz(s: THREE.Vector3, fuerza: number) { sol.uSol.value.copy(s); sol.uF.value = fuerza; }
  /** Se llama en cada cuadro con los blancos del ejercicio y su reloj. Sin lista, no se ve nada. */
  cuadro(l?: Blanco[], t = 0) {
    this.grupo.visible = !!l; if (!l) { this.lista = undefined; return; } if (l !== this.lista) { this.lista = l; this.firma = ''; this.arma(l); }
    const n = { cono: 0, balde: 0, canasto: 0, tarro: 0, aro: 0 };
    for (const b of l) {
      if (b.cosa === 'zona' || b.cosa === 'cuerda' || b.cosa === 'numero') continue; const s = this.malla(b.cosa), i = n[b.cosa]; if (i >= CUANTOS[b.cosa]) continue; n[b.cosa]++; this.pone(b, t); s.setMatrixAt(i, this.m); s.setColorAt(i, this.k.set(TONO[b.cosa](b)));
      if (b.cosa === 'tarro' && b.estado === 'listo') { const a = this.malla('aro'), j = n.aro++; this.q.identity(); a.setMatrixAt(j, this.m.compose(this.p.set(b.x, 0.03, b.z), this.q, this.e.set(0.42, 0.5, 0.42))); a.setColorAt(j, this.k.set('#ffffff')); }
    }
    for (const c of Object.keys(this.solidas) as Solida[]) { const s = this.solidas[c]; s.visible = n[c] > 0; s.count = n[c]; s.instanceMatrix.needsUpdate = true; if (s.instanceColor) s.instanceColor.needsUpdate = true; const o = s.userData.sombra as THREE.InstancedMesh | undefined; if (o) { o.visible = s.visible; o.count = s.count; } }
    this.pinta(l, t);
  }
  soltar() { this.grupo.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); for (const m of [this.mat, this.matSombra, this.matPiso, this.matLetras]) m?.dispose(); this.matLetras?.map?.dispose(); this.grupo.removeFromParent(); }

  private malla(c: Solida) {
    let s = this.solidas[c]; if (s) return s; s = this.solidas[c] = new THREE.InstancedMesh(FORMA[c](), this.mat, CUANTOS[c]); s.frustumCulled = false; this.grupo.add(s);
    if (c !== 'aro') { const o = new THREE.InstancedMesh(s.geometry, this.matSombra, CUANTOS[c]); o.instanceMatrix = s.instanceMatrix; o.frustumCulled = false; o.renderOrder = 1; s.userData.sombra = o; this.grupo.add(o); } return s;
  }
  /** Donde va: parado, cayendo hacia donde lo empujaron o temblando por el golpe. */
  private pone(b: Blanco, t: number) {
    const u = t - b.t, alto = b.alto || 0.5; this.q.identity(); this.p.set(b.x, b.y, b.z); this.e.set(b.r, alto, b.largo || b.r);
    if (b.cosa === 'aro') { this.p.y = 0.035; this.e.y = b.r; if (u < 0.35 && u >= 0) this.e.multiplyScalar(1 + 0.12 * Math.sin((u / 0.35) * Math.PI)); }
    else if (b.estado === 'caido') {
      const k = Math.min(1, u / 0.34), g = k * k * (1 + 0.12 * Math.sin(Math.min(1, Math.max(0, (u - 0.34) / 0.3)) * Math.PI) * -1), tumba = Math.PI / 2 + Math.atan(b.r / alto) * 0.7;
      this.a.set(b.dz, 0, -b.dx).normalize(); this.q.setFromAxisAngle(this.a, tumba * g); const roce = 0.35 * Math.min(1, u / 0.6); this.p.x += b.dx * (b.r + roce); this.p.z += b.dz * (b.r + roce); this.a.set(-b.dx * b.r, 0, -b.dz * b.r).applyQuaternion(this.q); this.p.add(this.a); this.p.y = Math.max(this.p.y, 0.01);
    } else if (u < 0.45 && u >= 0 && (b.cosa === 'balde' || b.cosa === 'canasto')) { this.a.set(1, 0, 0); this.q.setFromAxisAngle(this.a, -0.16 * Math.sin(u * 28) * (1 - u / 0.45)); }
    this.m.compose(this.p, this.q, this.e);
  }

  private arma(l: Blanco[]) {
    for (const x of [this.piso, this.letras, this.cuerda]) if (x) { x.geometry.dispose(); this.grupo.remove(x); } this.piso = this.letras = this.cuerda = undefined;
    const z = l.filter((b) => b.cosa === 'zona'); if (z.length) {
      const pos: number[] = [], col: number[] = [], cuad = (x0: number, x1: number, z0: number, z1: number) => { pos.push(x0, 0.016, z1, x1, 0.016, z1, x1, 0.016, z0, x0, 0.016, z1, x1, 0.016, z0, x0, 0.016, z0); for (let i = 0; i < 6; i++) col.push(1, 1, 1, 0); };
      for (const b of z) { const a = b.x - b.r, c = b.x + b.r, d = b.z - b.largo, f = b.z + b.largo, w = 0.09, h = 0.16; cuad(a, c, d, f); cuad(a, a + w, d, f); cuad(c - w, c, d, f); cuad(a, c, d, d + h); cuad(a, c, f - h, f); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); this.piso = new THREE.Mesh(g, this.matPiso); this.piso.renderOrder = 0; this.grupo.add(this.piso);
    }
    const c = l.find((b) => b.cosa === 'cuerda'); if (c) {
      const h = c.alto, q: Parameters<typeof junta> = [[cil(0.035, 0.045, h + 0.12, 8), '#e9edee', -c.r, (h + 0.12) / 2], [cil(0.035, 0.045, h + 0.12, 8), '#e9edee', c.r, (h + 0.12) / 2], [caja(c.r * 2, 0.045, 0.045), '#ffffff', 0, h]];
      const n = 26; for (let i = 0; i < n; i++) { const s = new THREE.Shape([new THREE.Vector2(-0.16, 0), new THREE.Vector2(0.16, 0), new THREE.Vector2(0, -0.27)]); q.push([new THREE.ShapeGeometry(s), i % 2 ? '#ffffff' : '#ff4b3a', -c.r + ((i + 0.5) * 2 * c.r) / n, h, 0]); }
      for (const [g] of q) g.deleteAttribute('uv'); this.cuerda = new THREE.Mesh(junta(...q), this.mat); this.grupo.add(this.cuerda);
    }
  }
  /** Colores de las zonas y los numeros pintados. Solo toca la memoria cuando algo cambia o recien acertaste. */
  private pinta(l: Blanco[], t: number) {
    if (this.piso) {
      const c = this.piso.geometry.attributes.color as THREE.BufferAttribute; let i = 0;
      for (const b of l) { if (b.cosa !== 'zona') continue; const u = t - b.t, luz = u >= 0 && u < 0.4 ? 1 - u / 0.4 : 0, on = b.estado !== 'apagado', f = (on ? (b.vale === 1 ? 0.14 : 0.3) : 0.05) + 0.45 * luz, o = Math.min(1, (on ? 0.85 : 0.35) + luz); this.k.set(on ? color(b.vale) : '#ffffff'); for (let k = 0; k < 30; k++) c.setXYZW(i++, this.k.r, this.k.g, this.k.b, k < 6 ? f : o); }
      c.needsUpdate = true;
    }
    const que = l.filter((b) => (b.cosa === 'zona' || b.cosa === 'aro' || b.cosa === 'numero') && b.estado !== 'caido'), s = que.map((b) => `${b.dice ?? b.vale}${b.estado}`).join('|'); if (s === this.firma) return; this.firma = s;
    if (this.letras) { this.letras.geometry.dispose(); this.grupo.remove(this.letras); this.letras = undefined; } const pos: number[] = [], uv: number[] = [], col: number[] = [];
    for (const b of que) {
      const d = b.dice ?? String(b.vale), n = d.length, W = b.cosa === 'aro' ? b.r * 0.75 : Math.min(1.15, (b.r * 1.7) / n), H = b.cosa === 'aro' ? b.r * 1.55 : Math.min(2.9, b.largo * 1.75); this.k.set(b.estado === 'apagado' ? '#ffffff' : color(b.vale)); const o = b.estado === 'apagado' ? 0.35 : 0.95;
      for (const cx of b.cosa === 'zona' && b.r > 2.6 ? [b.x - b.r * 0.62, b.x + b.r * 0.62] : [b.x]) [...d].forEach((h, i) => { const j = CARAS.indexOf(h); if (j < 0) return; const x0 = cx + (i - n / 2) * W, x1 = x0 + W, z0 = b.z - H / 2, z1 = b.z + H / 2, u0 = j / CARAS.length, u1 = (j + 1) / CARAS.length; pos.push(x0, 0.02, z1, x1, 0.02, z1, x1, 0.02, z0, x0, 0.02, z1, x1, 0.02, z0, x0, 0.02, z0); uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); for (let k = 0; k < 6; k++) col.push(this.k.r, this.k.g, this.k.b, o); });
    }
    if (!pos.length) return; this.matLetras ??= new THREE.MeshBasicMaterial({ map: numeros(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); this.letras = new THREE.Mesh(g, this.matLetras); this.letras.renderOrder = 1; this.grupo.add(this.letras);
  }
}
