// Ojo de halcon como en la television: trayectoria sobre la cancha real, huella ovalada en el suelo y una regla entre la huella y la linea.
import * as THREE from 'three';
import { HUELLA, type Margen } from '../sim/arbitro';
import { RADIO_PELOTA } from '../sim/medidas';
import type { Superficie } from '../sim/pelota';

const V = THREE.Vector3, LADOS = 10, TRAMOS = 120, ANCHO = 0.024; // medio ancho de la huella, en metros
const PEGADO = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 };
const plano = (m: THREE.Material, y: number, orden: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); q.position.y = y; q.renderOrder = orden; q.frustumCulled = false; return q; };
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Medidas de la huella: es mas larga mientras mas rasante llega la pelota. Su borde de adentro queda justo donde dice el arbitro. */
export function huella(x: number, z: number, dx: number, dz: number, largo: number, l: Margen) {
  const a = ANCHO * largo, c = dx * l.nx + dz * l.nz, s = dx * l.nz - dz * l.nx, ext = Math.hypot(a * c, ANCHO * s), cor = ext - HUELLA, cx = x + l.nx * cor, cz = z + l.nz * cor;
  // punto de la elipse que mas se acerca a la cancha, y borde de afuera de la linea en esa misma direccion
  const k = (a * a - ANCHO * ANCHO) * c, ex = cx - (k * dx + ANCHO * ANCHO * l.nx) / ext, ez = cz - (k * dz + ANCHO * ANCHO * l.nz) / ext;
  return { a, b: ANCHO, x: cx, z: cz, borde: [ex, ez] as const, linea: [ex + l.nx * l.m, ez + l.nz * l.m] as const };
}

export class OjoHalcon {
  readonly grupo = new THREE.Group();
  private camino = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uV: { value: 0 }, uF: { value: 1 } }, vertexShader: 'attribute float av; varying float vA; varying vec3 vN; void main(){ vA = av; vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vA; varying vec3 vN; uniform float uV, uF; void main(){ if (vA > uV) discard; float l = .55 + .45*abs(vN.z); gl_FragColor = vec4(vec3(.86,.98,.22)*l, mix(.3, .85, smoothstep(uV-.6, uV, vA))*uF); }' }));
  private bola = new THREE.Mesh(new THREE.SphereGeometry(RADIO_PELOTA, 24, 16), new THREE.MeshStandardMaterial({ color: '#d9f032', roughness: 0.95, emissive: '#7d8f10', emissiveIntensity: 0.8 }));
  private sombra = plano(new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.4, depthWrite: false, alphaMap: redondo() }), 0.014, 3);
  private tinte = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...PEGADO }); private marca = plano(this.tinte, 0.003, 4); private tintas: Partial<Record<Superficie, THREE.Texture>> = {};
  private regla = new THREE.Group(); private claro = new THREE.MeshBasicMaterial({ color: '#fff36b', transparent: true, depthWrite: false, ...PEGADO }); private oscuro = new THREE.MeshBasicMaterial({ color: '#0a1410', transparent: true, depthWrite: false, ...PEGADO, ...PEGADO });
  private curva?: THREE.CatmullRomCurve3; private dir = new V(); private hue = { x: 0, z: 0, tam: 0.1, mx: 0, mz: 0 };
  constructor() {
    this.camino.frustumCulled = false; this.camino.renderOrder = 6; this.camino.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    this.grupo.add(this.camino, this.bola, this.sombra, this.marca, this.regla); this.grupo.visible = false;
  }
  /** `vuelo`: puntos de la pelota desde el golpe hasta el bote. */
  /** `soloMarca`: en arcilla no hay medida, el juez solo mira la huella. */
  private solo = false;
  preparar(vuelo: THREE.Vector3[], bote: { x: number; z: number }, linea: Margen, sup: Superficie, soloMarca = false) {
    this.solo = soloMarca;
    const fin = new V(bote.x, RADIO_PELOTA, bote.z), l = vuelo.filter((p, i) => i === 0 || p.distanceTo(vuelo[i - 1]) > 0.02); while (l.length && l[l.length - 1].distanceTo(fin) < 0.15) l.pop(); l.push(fin); if (l.length < 2) l.unshift(new V(bote.x, 1, bote.z - Math.sign(bote.z || 1) * 4));
    this.curva = new THREE.CatmullRomCurve3(l, false, 'centripetal'); this.camino.geometry.dispose(); const g = (this.camino.geometry = new THREE.TubeGeometry(this.curva, TRAMOS, 0.03, LADOS)), av = new Float32Array(g.attributes.position.count); for (let i = 0; i < av.length; i++) av[i] = Math.floor(i / (LADOS + 1)) / TRAMOS; g.setAttribute('av', new THREE.BufferAttribute(av, 1));
    const a = l[l.length - 2], b = l[l.length - 1], h = Math.hypot(b.x - a.x, b.z - a.z) || 1; this.dir.set((b.x - a.x) / h, 0, (b.z - a.z) / h);
    const q = huella(bote.x, bote.z, this.dir.x, this.dir.z, 1.6 + Math.min(0.8, (h / Math.max(0.02, a.y - b.y)) * 0.14), linea);
    this.tinte.map = this.tintas[sup] ??= tinta(sup); this.tinte.needsUpdate = true; this.marca.position.set(q.x, 0.003, q.z); this.marca.rotation.y = Math.atan2(this.dir.x, this.dir.z); this.marca.scale.set(q.b * 2 / LLENO, 1, q.a * 2 / LLENO);
    this.medir(q, linea); const m = Math.abs(linea.m);
    this.hue = { x: q.x, z: q.z, tam: Math.max(0.17, m * 1.6 + q.a * 2.2), mx: (q.borde[0] + q.linea[0]) / 2 * 0.5 + q.x * 0.5, mz: (q.borde[1] + q.linea[1]) / 2 * 0.5 + q.z * 0.5 };
  }
  /** Regla al costado de la huella: dos topes, una flecha de dos puntas y rayitas cada centimetro (cada medio si es muy poco). */
  private medir(q: ReturnType<typeof huella>, l: Margen) {
    for (const c of [...this.regla.children]) { (c as THREE.Mesh).geometry.dispose(); c.removeFromParent(); }
    const m = Math.abs(l.m), tx = -l.nz, tz = l.nx, lado = this.dir.x * tx + this.dir.z * tz > 0 ? -1 : 1, alc = Math.hypot(q.a * (this.dir.x * tx + this.dir.z * tz), q.b * (this.dir.x * l.nx + this.dir.z * l.nz)) + 0.03;
    const g = Math.min(0.0032, 0.0014 + m * 0.03), medio = [(q.borde[0] + q.linea[0]) / 2, (q.borde[1] + q.linea[1]) / 2], centro = (q.x - medio[0]) * tx + (q.z - medio[1]) * tz, off = centro + lado * alc;
    // u: a lo largo de la medida (desde el medio); v: hacia el costado
    const pieza = (u: number, v: number, du: number, dv: number) => { for (const [mat, e, y] of [[this.oscuro, 0.0016, 0.0036], [this.claro, 0, 0.0042]] as const) { const p = plano(mat, y, mat === this.claro ? 8 : 7); p.position.x = medio[0] + l.nx * u + tx * v; p.position.z = medio[1] + l.nz * u + tz * v; p.scale.set(du + e * 2, 1, dv + e * 2); p.rotation.y = Math.atan2(-l.nz, l.nx); this.regla.add(p); } };
    pieza(0, off, m, g); for (const s of [-1, 1]) { pieza((s * m) / 2, (centro + off + lado * 0.012) / 2, g * 0.8, Math.abs(off + lado * 0.012 - centro)); }
    const paso = m < 0.02 ? 0.005 : 0.01; for (let i = 1; i * paso < m - 0.0008; i++) { const u = l.m > 0 ? m / 2 - i * paso : -m / 2 + i * paso; pieza(u, off + lado * 0.005, g * 0.35, i % 5 ? 0.007 : 0.012); }
    const pt = Math.min(0.011, m * 0.32); if (pt > 0.0015) for (const s of [-1, 1]) for (const [mat, e, y] of [[this.oscuro, 0.0016, 0.0036], [this.claro, 0, 0.0042]] as const) { // puntas
      const P = (u: number, v: number) => [medio[0] + l.nx * u + tx * v, y, medio[1] + l.nz * u + tz * v], t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([...P(s * (m / 2 - e * 0.2), off), ...P(s * (m / 2 - pt - e), off + pt * 0.55 + e), ...P(s * (m / 2 - pt - e), off - pt * 0.55 - e)], 3));
      t.setIndex([0, 1, 2, 0, 2, 1]); const f = new THREE.Mesh(t, mat); f.renderOrder = mat === this.claro ? 8 : 7; f.frustumCulled = false; this.regla.add(f); }
  }
  /** `u`: avance del vuelo, de 0 a 1. `tras`: segundos desde que toco el suelo. */
  actualizar(u: number, tras: number, p: THREE.Vector3) {
    const uf = (this.camino.material as THREE.ShaderMaterial).uniforms; uf.uV.value = u >= 1 ? 1.01 : u; uf.uF.value = 1 - suave(0.05, 0.55, tras); this.camino.visible = tras < 0.55; const v = this.bola.visible = this.sombra.visible = tras < 0.42;
    if (v) { if (u < 1) this.curva!.getPointAt(u, this.bola.position); else this.bola.position.copy(p); this.bola.position.y = Math.max(RADIO_PELOTA, this.bola.position.y); const y = this.bola.position.y; this.sombra.position.set(this.bola.position.x, 0.014, this.bola.position.z); this.sombra.scale.setScalar(0.09 + y * 0.05); (this.sombra.material as THREE.MeshBasicMaterial).opacity = 0.55 / (1 + y * 0.6); }
    this.tinte.opacity = tras > 0 ? 1 : 0; const o = suave(0.75, 1, tras); this.claro.opacity = o; this.oscuro.opacity = o * 0.85; this.regla.visible = o > 0 && !this.solo; if (this.solo) this.bola.visible = this.sombra.visible = this.camino.visible = false;
  }
  /** Vista amplia desde arriba, baja a seguir la pelota y termina sobre la huella. */
  camara(cam: THREE.PerspectiveCamera, u: number, tras: number) {
    cam.near = 0.05;
    const c = Math.sign(this.hue.z) || 1, d = this.dir, q = this.curva!.getPointAt(Math.min(1, u), tA), h = this.hue, cerca = suave(0.8, 1, u) * 0.55 + suave(0, 0.8, tras) * 0.45, baja = suave(0.12, 0.72, u);
    // amplia: sobre el que pego; seguimiento: detras y apenas mas arriba que la pelota
    tB.set(h.x * 0.2 + 3.2 * (Math.sign(h.x) || 1), 7.2, -c * 15.5); tC.set(q.x - d.x * 4.2 + d.z * 0.9, Math.max(1.55, q.y + 0.9), q.z - d.z * 4.2 - d.x * 0.9); tB.lerp(tC, baja);
    const L = h.tam * 2.2; tC.set(h.mx - d.x * L * 0.62, L * 0.86, h.mz - d.z * L * 0.62); // en escala logaritmica el acercamiento se siente parejo
    const y0 = tB.y, k = 1 - Math.pow(tC.y / y0, cerca), kf = k / (1 - tC.y / y0); tB.lerp(tC, Math.min(1, kf)); cam.position.copy(tB);
    tC.set(h.x * 0.3, 0, c * 4).lerp(tA.set(q.x, q.y * 0.7, q.z), baja).lerp(tA.set(h.mx, 0, h.mz), suave(0.55, 1, u)); cam.fov = 44 - 10 * cerca; cam.lookAt(tC);
    this.bola.scale.setScalar(Math.max(1, (cam.position.distanceTo(this.bola.position) * 0.0062) / RADIO_PELOTA)); // de lejos se agranda para no perderla
  }
}
const tA = new V(), tB = new V(), tC = new V();
const LLENO = 0.8; // parte del dibujo que ocupa la huella; el resto es la tierra corrida
function redondo() { const c = lienzo(64), x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#bbb'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function lienzo(n: number) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
/** Huella por superficie: en arcilla hunde y corre la tierra; en dura es una mancha oscura; en pasto lo aplasta. */
function tinta(sup: Superficie) {
  const N = 256, c = lienzo(N), x = c.getContext('2d')!, im = x.createImageData(N, N), D = im.data, r2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ru = (u: number, v: number) => { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (r2(i, j) * (1 - a) + r2(i + 1, j) * a) * (1 - b) + (r2(i, j + 1) * (1 - a) + r2(i + 1, j + 1) * a) * b; };
  const C = { arcilla: [96, 34, 13], dura: [9, 13, 24], pasto: [62, 54, 22] }[sup], A = { arcilla: 0.86, dura: 0.8, pasto: 0.8 }[sup];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = ((i + 0.5) / N) * 2 - 1, v = ((j + 0.5) / N) * 2 - 1, r = Math.hypot(u, v) / LLENO, gr = ru(i / 5, j / 5), fi = ru(i / 1.7 + 40, j / 1.7), k = (j * N + i) * 4; // v crece hacia atras: el plano mira hacia -z arriba del dibujo
    const de = 1 - suave(0.93, 1.0, r + (gr - 0.5) * 0.05), to = 0.82 + gr * 0.25 + fi * 0.12; let R = C[0] * to, G = C[1] * to, B = C[2] * to, al = de * A * (0.86 + 0.14 * fi);
    if (sup === 'arcilla') { const ad = suave(-0.2, 0.9, v / (r * LLENO + 1e-4)), mo = suave(0.93, 1.02, r) * (1 - suave(1.05, 1.2, r + (gr - 0.5) * 0.12)) * (0.25 + 0.75 * ad) * (0.55 + 0.45 * fi); if (mo > 0.01 && de < 0.5) { R = 226 * to; G = 128 * to; B = 84 * to; al = Math.max(al, mo * 0.8); } }
    D[k] = R; D[k + 1] = G; D[k + 2] = B; D[k + 3] = al * 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
