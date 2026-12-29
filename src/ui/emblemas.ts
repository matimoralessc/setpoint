// Emblemas de los torneos: medallas de metal y esmalte hechas aqui, inspiradas en cada ciudad. No copian ningun logo real.
// El marco dice la categoria: medalla de oro (Grand Slam), escudo de plata (1000), hexagono de acero (500), rombo de bronce (250), octogono de oro (Finales).
// Para cambiar uno: su dibujo esta en DIBUJO (caja de 100 x 100, y hacia abajo) y sus dos colores en COLOR.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { CALENDARIO, type Categoria, type Torneo } from '../juego/tour';

export const COLOR: Record<string, [string, string]> = {
  brisbane: ['#12b5a6', '#0a5560'], australia: ['#1fa2ff', '#0b3f9e'], roterdam: ['#ff7a1a', '#9c2c06'], rio: ['#14b45c', '#085a3c'], santiago: ['#e8323c', '#7c0d2a'], indianwells: ['#b44fc4', '#4c1a68'], miami: ['#ff4f9a', '#8a1560'], montecarlo: ['#e5472f', '#8a1a18'],
  barcelona: ['#c4245a', '#3c1a6e'], madrid: ['#8a4dff', '#3a148c'], roma: ['#e0682c', '#7c2410'], rolandgarros: ['#e2602a', '#8c2c0e'], stuttgart: ['#f2a818', '#94500a'], queens: ['#a03ce0', '#46107c'], wimbledon: ['#1f9a50', '#0b4a30'], washington: ['#3558e0', '#141f70'],
  canada: ['#f0353a', '#86101c'], cincinnati: ['#2f8cf0', '#123c8c'], usopen: ['#2a62f0', '#0c2068'], tokio: ['#f0405c', '#7a1238'], shanghai: ['#e23a6a', '#6c1050'], viena: ['#d8344a', '#5c1030'], paris: ['#4a58f0', '#1c1a80'], finales: ['#2b3f8c', '#0a1238'],
};
const R = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`, C = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, P = (...p: number[]) => `M${p.reduce((s, v, i) => s + (i ? (i % 2 ? ' ' : 'L') : '') + v, '')}Z`;
const L = (x: number, y: number, a: number, b: number, w = 3) => { const l = Math.hypot(a - x, b - y), m = (-(b - y) / l) * (w / 2), n = ((a - x) / l) * (w / 2); return P(x + m, y + n, a + m, b + n, a - m, b - n, x - m, y - n); };
/** Banda curva: grados, 0 a la derecha y 270 arriba. */
const A = (x: number, y: number, r: number, w: number, d: number, h: number) => { const p: number[] = [], n = 28; for (const [q, s] of [[r + w / 2, 1], [r - w / 2, -1]]) for (let i = 0; i <= n; i++) { const g = ((s > 0 ? d + ((h - d) * i) / n : h - ((h - d) * i) / n) * Math.PI) / 180; p.push(+(x + q * Math.cos(g)).toFixed(2), +(y + q * Math.sin(g)).toFixed(2)); } return P(...p); };
const rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)), aro = (x: number, y: number, r: number, w: number) => C(x, y, r) + C(x, y, r - w), olas = (y: number) => [0, 1, 2].map((i) => A(32 + i * 18, y, 9, 3, 20, 160));
const palma = (x: number, y: number, s: number, i = 0) => [P(x - 2 * s, y + 34 * s, x + 2.4 * s, y + 34 * s, x + 1.4 * s + i, y, x - 1 * s + i, y), ...[-160, -125, -55, -20, 15, 165].map((g) => { const a = (g * Math.PI) / 180, l = 17 * s, X = x + i, u = Math.cos(a), v = Math.sin(a); return `M${X} ${y}Q${X + u * l * 0.6 - v * 5 * s} ${y + v * l * 0.6 - Math.abs(u) * 6 * s} ${X + u * l} ${y + v * l + 5 * s}Q${X + u * l * 0.5} ${y + v * l * 0.5 + 1 * s} ${X} ${y + 2.5 * s}Z`; })];
const rayos = (x: number, y: number, r: number, l: number, n: number, d: number, h: number) => rep(n, (i) => { const g = ((d + ((h - d) * i) / (n - 1)) * Math.PI) / 180, c = Math.cos(g), s = Math.sin(g); return L(x + c * r, y + s * r, x + c * (r + l), y + s * (r + l), 3.2); });
const estrella = (x: number, y: number, r: number) => P(...rep(10, (i) => i as unknown as string).flatMap((_, i) => { const g = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return [+(x + q * Math.cos(g)).toFixed(2), +(y + q * Math.sin(g)).toFixed(2)]; }));
const arco = (x: number, y: number, w: number, h: number) => `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`;
const raqueta = (s: number) => { const X = 50 + s * 19, Y = 31, l = Math.hypot(31, 37), u = (-s * 31) / l, v = 37 / l; return [aro(X, Y, 13, 3.2), L(X + u * 12, Y + v * 12, 50 - s * 12, 68, 4.6), L(X - 11, Y, X + 11, Y, 1.5), L(X, Y - 11, X, Y + 11, 1.5)]; };
const DIBUJO: Record<string, string[]> = {
  brisbane: [A(50, 58, 28, 4, 180, 360), R(16, 57, 68, 4), ...[30, 40, 50, 60, 70].map((x) => R(x - 1, 58 - Math.sqrt(784 - (x - 50) ** 2), 2, Math.sqrt(784 - (x - 50) ** 2))), ...olas(64)],
  australia: [`M34 54A16 16 0 0 1 66 54Z`, ...rayos(50, 54, 20, 11, 7, 180, 360), R(20, 57, 60, 3.6), ...olas(62)],
  roterdam: [L(42, 62, 56, 20, 5), ...[70, 77, 84].map((x, i) => L(55 - i, 22 + i * 5, x + 2, 60, 1.7)), L(55, 22, 26, 60, 2.4), R(16, 60, 70, 4), ...olas(65)],
  rio: ['M14 66C26 64 28 30 40 27C52 25 52 56 60 62C66 48 74 46 78 52L88 66Z', C(70, 32, 7), L(42, 28, 76, 50, 1.5)],
  santiago: [P(14, 66, 34, 38, 42, 48, 54, 26, 70, 48, 76, 42, 88, 66), estrella(28, 27, 8)],
  indianwells: [aro(62, 38, 13, 3), ...palma(38, 32, 0.95, 3), 'M14 68Q34 56 52 64T88 62V68Z'],
  miami: [...palma(38, 30, 0.95, -4), ...palma(60, 37, 0.75, 4), ...olas(64)],
  montecarlo: [P(48, 20, 48, 56, 24, 56), P(52, 28, 74, 56, 52, 56), 'M20 60H80L70 69H30Z'],
  barcelona: rep(4, (i) => { const x = 25 + i * 15, h = i % 3 ? 20 : 32; return `M${x} 68V${h + 14}Q${x + 2} ${h + 3} ${x + 5} ${h}Q${x + 8} ${h + 3} ${x + 10} ${h + 14}V68Z${R(x + 4, h + 20, 2, 8)}${R(x + 4, h + 32, 2, 8)}`; }),
  madrid: [`${R(18, 38, 64, 30)}${arco(24, 48, 11, 20)}${arco(42, 43, 16, 25)}${arco(65, 48, 11, 20)}`, P(36, 35, 50, 24, 64, 35), R(16, 35, 68, 3)],
  roma: [P(18, 36, 50, 20, 82, 36), R(18, 38, 64, 3.5), ...rep(5, (i) => R(21 + i * 13, 43, 6, 19)), R(16, 63, 68, 5)],
  rolandgarros: ['M48.500 16H51.500L54 40Q58 58 70 69H60Q58 60 50 60Q42 60 40 69H30Q42 58 46 40Z', R(41, 41, 18, 3), R(36, 52, 28, 3)],
  stuttgart: [R(48, 40, 4, 29), P(38, 30, 62, 30, 59, 40, 41, 40), R(41, 25, 18, 4), R(49, 14, 2, 12), 'M34 69H66L60 65H40Z'],
  queens: [P(22, 60, 18, 32, 34, 45, 50, 24, 66, 45, 82, 32, 78, 60), R(22, 63, 56, 5), C(18, 28, 3.4), C(50, 20, 3.8), C(82, 28, 3.4)],
  wimbledon: [...raqueta(1), ...raqueta(-1), C(50, 66, 4.6)],
  washington: [`M34 46A16 17 0 0 1 66 46Z`, R(47, 20, 6, 10), C(50, 18, 2.6), R(32, 48, 36, 3), ...rep(5, (i) => R(34 + i * 7, 52, 4, 9)), R(24, 62, 52, 6)],
  canada: [P(50, 15, 55, 26, 62, 23, 60, 38, 68, 31, 70, 36, 80, 35, 76, 44, 80, 47, 65, 57, 66, 62, 52, 60, 52, 71, 48, 71, 48, 60, 34, 62, 35, 57, 20, 47, 24, 44, 20, 35, 30, 36, 32, 31, 40, 38, 38, 23, 45, 26)],
  cincinnati: [R(30, 22, 6, 42), R(64, 22, 6, 42), A(50, 26, 15, 2.6, 0, 180), L(30, 25, 14, 56, 2.6), L(70, 25, 86, 56, 2.6), R(12, 56, 76, 4), ...[42, 50, 58].map((x) => R(x - 0.8, 40, 1.6, 17)), ...olas(65)],
  usopen: [R(20, 46, 10, 22), R(32, 36, 9, 32), P(43, 68, 43, 32, 46, 32, 46, 25, 49, 25, 50, 14, 51, 25, 54, 25, 54, 32, 57, 32, 57, 68), R(59, 40, 9, 28), R(70, 50, 10, 18)],
  tokio: [aro(50, 38, 20, 2.4), 'M18 28Q50 36 82 28L80 35Q50 41 20 35Z', R(26, 43, 48, 4), P(33, 38, 38, 38, 36, 69, 30, 69), P(62, 38, 67, 38, 70, 69, 64, 69), R(48, 37, 4, 7)],
  shanghai: [C(50, 56, 9), C(50, 34, 6), R(48.5, 12, 3, 58), C(50, 22, 3), L(50, 58, 34, 70, 3), L(50, 58, 66, 70, 3)],
  viena: [aro(50, 40, 23, 2.6), aro(50, 40, 5, 5), ...rep(6, (i) => { const g = (i * Math.PI) / 6; return L(50 + Math.cos(g) * 22, 40 + Math.sin(g) * 22, 50 - Math.cos(g) * 22, 40 - Math.sin(g) * 22, 1.3); }), ...rep(12, (i) => { const g = (i * Math.PI) / 6; return R(47.6 + Math.cos(g) * 24, 37.8 + Math.sin(g) * 24, 4.8, 4.4); }), L(50, 40, 36, 70, 3), L(50, 40, 64, 70, 3)],
  paris: [`${R(24, 30, 52, 39)}${arco(40, 42, 20, 27)}`, R(22, 24, 56, 4), R(27, 19, 46, 3.5)],
  finales: ['M36 20H64Q64 44 52.500 48V58H60V63H40V58H47.500V48Q36 44 36 20Z', A(34, 28, 8, 2.8, 60, 285), A(66, 28, 8, 2.8, -105, 120), R(34, 65, 32, 4), estrella(50, 30, 6)],
};
const MARCO: Record<Categoria, { p: string; claro: string; m: string }> = {
  slam: { p: C(50, 50, 48), claro: '#ffd45c', m: 'Grand Slam' }, mil: { p: 'M50 2C62 8 78 10 92 9C96 50 86 80 50 98C14 80 4 50 8 9C22 10 38 8 50 2Z', claro: '#f1f5ff', m: '1000' }, quinientos: { p: P(50, 2, 92, 26, 92, 74, 50, 98, 8, 74, 8, 26), claro: '#b9cbea', m: '500' },
  doscientos: { p: 'M44 4Q50 -2 56 4L96 44Q102 50 96 56L56 96Q50 102 44 96L4 56Q-2 50 4 44Z', claro: '#e79a62', m: '250' }, finales: { p: P(30, 2, 70, 2, 98, 30, 98, 70, 70, 98, 30, 98, 2, 70, 2, 30), claro: '#ffc93e', m: 'Finales' }, challenger: { p: 'M44 4Q50 -2 56 4L96 44Q102 50 96 56L56 96Q50 102 44 96L4 56Q-2 50 4 44Z', claro: '#cfd6e2', m: '100' }, futuro: { p: 'M44 4Q50 -2 56 4L96 44Q102 50 96 56L56 96Q50 102 44 96L4 56Q-2 50 4 44Z', claro: '#c98f5f', m: '25' },
};
const formas = (d: string, k = 1) => new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" transform="translate(${-50 * k} ${50 * k}) scale(${k} ${-k})" d="${d}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));

/** Un estudio de foto chico: arma la medalla, la retrata y tambien la muestra girando. */
export class Estudio {
  readonly lienzo = document.createElement('canvas'); private r = new THREE.WebGLRenderer({ canvas: this.lienzo, alpha: true, antialias: true, preserveDrawingBuffer: true });
  private esc = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(20, 1, 10, 2000); private luz = new THREE.PointLight('#fff', 15000); private hechas = new Map<string, THREE.Group>(); private copa?: THREE.Group; private papel?: THREE.InstancedMesh; private vuelo: number[][] = [];
  constructor() {
    const pm = new THREE.PMREMGenerator(this.r); this.esc.environment = pm.fromScene(new RoomEnvironment(), 0.02).texture; this.esc.environmentIntensity = 0.62; pm.dispose();
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1; const s = new THREE.DirectionalLight('#fff', 1.5); s.position.set(-60, 110, 140); this.luz.position.set(60, 60, 90); this.esc.add(s, this.luz); this.cam.position.z = 330;
  }
  private medalla(to: Torneo) {
    let g = this.hechas.get(to.id); if (g) return g; g = new THREE.Group(); this.hechas.set(to.id, g); const f = MARCO[to.cat], [c1, c2] = COLOR[to.id];
    const metal = new THREE.MeshStandardMaterial({ color: f.claro, metalness: 1, roughness: 0.24 }), extr = (d: string, k: number, alto: number, bi: number) => new THREE.ExtrudeGeometry(formas(d, k), { depth: alto, bevelEnabled: true, bevelSize: bi, bevelThickness: bi, bevelSegments: 4, curveSegments: 40 });
    const cuerpo = new THREE.Mesh(extr(f.p, 1, 7, 1.6), metal); cuerpo.position.z = -8;
    const x = document.createElement('canvas'); x.width = x.height = 256; const q = x.getContext('2d')!, gr = q.createLinearGradient(40, 0, 216, 256); gr.addColorStop(0, c1); gr.addColorStop(1, c2); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); // esmalte, con rayos que salen del centro
    q.globalAlpha = 0.08; q.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { q.beginPath(); q.moveTo(128, 118); const a = (i * Math.PI) / 8; q.arc(128, 118, 260, a, a + Math.PI / 16); q.fill(); }
    const t = new THREE.CanvasTexture(x); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.ShapeGeometry(formas(f.p, 0.87), 48), po = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < po.count; i++) uv.setXY(i, po.getX(i) / 100 + 0.5, po.getY(i) / 100 + 0.5);
    const cara = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: t, color: '#d6d6d6', roughness: 0.6, clearcoat: 0.45, clearcoatRoughness: 0.25, envMapIntensity: 0.35, specularIntensity: 0.4 })); cara.position.z = 1.2;
    const dib = new THREE.Group(), blanco = new THREE.MeshStandardMaterial({ color: to.cat === 'slam' || to.cat === 'finales' ? '#ffe28a' : '#f7f9ff', metalness: 0.92, roughness: 0.2 }); for (const d of DIBUJO[to.id]) dib.add(new THREE.Mesh(extr(d, 0.8, 2.2, 0.45), blanco)); dib.position.set(0, to.cat === 'doscientos' ? 2 : 5, 1.6); if (to.cat === 'doscientos') dib.scale.setScalar(0.86);
    // La cinta con la categoria
    const an = to.cat === 'slam' ? 74 : to.cat === 'finales' ? 62 : 50, cl = document.createElement('canvas'); cl.width = 512; cl.height = 128; const w = cl.getContext('2d')!; w.fillStyle = '#0a1738'; w.fillRect(0, 0, 512, 128); w.fillStyle = '#fff'; w.font = 'italic 800 104px "Barlow Condensed", sans-serif'; w.textAlign = 'center'; w.save(); w.translate(256, 100); const es = 512 / 128 / (an / 17); w.scale(es, 1); w.fillText(f.m, 0, 0); w.restore();
    const tl = new THREE.CanvasTexture(cl); tl.colorSpace = THREE.SRGBColorSpace; tl.anisotropy = 4; const cinta = new THREE.Mesh(new THREE.BoxGeometry(an + 3, 20, 5), metal), rot = new THREE.Mesh(new THREE.PlaneGeometry(an, 17), new THREE.MeshPhysicalMaterial({ map: tl, roughness: 0.4, clearcoat: 0.8 })); cinta.position.set(0, -31, 3); rot.position.set(0, -31, 5.6);
    g.add(cuerpo, cara, dib, cinta, rot); return g;
  }
  private solo(o: THREE.Object3D) { for (const g of [...this.hechas.values(), this.copa, this.papel]) g?.removeFromParent(); this.esc.add(o); }
  private tamano(w: number, h: number, k: number) { this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** Retrato de un torneo, como direccion de imagen. */
  async retrato(to: Torneo) {
    const g = this.medalla(to); this.solo(g); g.rotation.set(-0.06, -0.2, 0); g.position.y = 0; this.tamano(256, 256, 1); this.cam.position.set(0, 0, 330); this.cam.lookAt(0, 0, 0); this.luz.position.set(40, 60, 110); this.r.render(this.esc, this.cam);
    return new Promise<string>((ok) => this.lienzo.toBlob((b) => ok(b ? URL.createObjectURL(b) : ''), 'image/webp', 0.92));
  }
  /** Dibuja la medalla girando; giro es lo que la movio el dedo. */
  girar(to: Torneo, w: number, h: number, t: number, giro: number) {
    const g = this.medalla(to); if (!g.parent) this.solo(g); else for (const o of this.hechas.values()) if (o !== g) o.removeFromParent(); this.copa?.removeFromParent(); this.papel?.removeFromParent();
    if (this.lienzo.width !== Math.floor(w * Math.min(2, devicePixelRatio)) || this.cam.aspect !== w / h) this.tamano(w, h, Math.min(2, devicePixelRatio));
    const ent = 1 - (1 - Math.min(1, t / 0.9)) ** 4; g.rotation.set(Math.sin(t * 0.7) * 0.07, Math.sin(t * 0.9) * 0.42 + giro + (1 - ent) * 5, 0); g.position.y = 0; this.cam.position.set(0, 0, 330 + (1 - ent) * 160); this.cam.lookAt(0, 0, 0); this.luz.position.set(Math.sin(t * 1.4) * 110, 50, 95); this.r.render(this.esc, this.cam);
  }
  /** La entrega: copa de oro con la medalla del torneo en la base y papel picado. */
  premio(to: Torneo, w: number, h: number, t: number) {
    if (!this.copa) {
      const oro = new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 1, roughness: 0.16, side: THREE.DoubleSide }), v = (l: number[][]) => l.map(([x, y]) => new THREE.Vector2(x, y)), perfil = new THREE.SplineCurve(v([[7, 8], [5, 14], [5.5, 22], [14, 32], [25, 48], [29, 66], [31, 84], [33, 88], [31, 88.5], [28.5, 84], [26, 66], [21, 50], [2, 36], [0.1, 35]])).getPoints(120);
      const c = (this.copa = new THREE.Group()); c.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 96), oro), new THREE.Mesh(new THREE.LatheGeometry(v([[0.1, 9], [9, 9], [17, 5], [18, 1], [18, -1], [0.1, -1]]), 96), oro));
      for (const s of [-1, 1]) { const asa = new THREE.CatmullRomCurve3([[29, 78], [44, 82], [49, 66], [40, 48], [21, 42]].map(([x, y]) => new THREE.Vector3(x * s, y, 0))); c.add(new THREE.Mesh(new THREE.TubeGeometry(asa, 60, 2.1, 14), oro)); }
      const base = new THREE.Mesh(new THREE.CylinderGeometry(21, 24, 22, 96), new THREE.MeshPhysicalMaterial({ color: '#0b1a44', roughness: 0.25, clearcoat: 1 })); base.position.y = -12; c.add(base);
      this.papel = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), 260); this.papel.frustumCulled = false; const cl = [...COLOR[to.id], '#d9f032', '#ffffff', '#ffd45c'].map((x) => new THREE.Color(x));
      for (let i = 0; i < 260; i++) { this.vuelo.push([(Math.random() - 0.5) * 420, Math.random() * 260, (Math.random() - 0.5) * 150, 16 + Math.random() * 26, Math.random() * 9, 1 + Math.random() * 4]); this.papel.setColorAt(i, cl[i % cl.length]); }
    }
    this.solo(this.copa); this.esc.add(this.papel!); const m = this.medalla(to); this.copa.add(m); m.scale.setScalar(0.2); m.rotation.set(0, 0, 0); m.position.set(0, -12, 24.5);
    if (this.cam.aspect !== w / h) this.tamano(w, h, Math.min(2, devicePixelRatio)); const ent = 1 - (1 - Math.min(1, t / 1.6)) ** 4;
    this.copa.position.set(w > h * 1.4 ? 62 : 0, -34 - (1 - ent) * 70, 0); this.copa.rotation.y = Math.sin(t * 0.5) * 0.5 + (1 - ent) * 6; this.cam.position.set(0, 8, 360); this.cam.lookAt(0, 2, 0); this.luz.position.set(62 + Math.sin(t) * 90, 70, 100);
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(); this.vuelo.forEach(([x, y, z, v, f, g], i) => { V.set(x + Math.sin(t * 1.3 + f) * 9, 90 - (((y + t * v) % 260) - 60) + (1 - Math.min(1, t / 0.8)) * 160, z); this.papel!.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(t * g + f, t * g * 0.7, f)), S)); }); this.papel!.instanceMatrix.needsUpdate = true;
    this.r.render(this.esc, this.cam);
  }
  /** Devuelve la medalla de la copa a su tamano. */
  finPremio(to: Torneo) { const m = this.medalla(to); m.removeFromParent(); m.scale.setScalar(1); m.position.set(0, 0, 0); }
}
let est: Estudio | undefined; export const estudio = () => (est ??= new Estudio());
/** Imagen vacia, mientras se arma el emblema. */ export const NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export const EMBLEMA: Record<string, string> = {};
let armando: Promise<void> | undefined;
/** Retrata los 24 de a poco, sin trabar la pantalla. */
export const retratar = () => (armando ??= (async () => { await document.fonts.load('italic 800 40px "Barlow Condensed"'); for (const to of CALENDARIO) { EMBLEMA[to.id] = await estudio().retrato(to); document.querySelectorAll<HTMLImageElement>(`img[data-em="${to.id}"]`).forEach((i) => { i.src = EMBLEMA[to.id]; }); await new Promise((ok) => setTimeout(ok, 30)); } })());
