import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pintar } from '../cancha/red';
import { azar } from '../escena/texturas';
import { Malla } from './grada';
import { viga } from './techo';

/** Los rumbos van en grados: 0 es el fondo (-z), 90 la derecha (+x), 180 atras y 270 la izquierda. */
export type Rumbo = [desde: number, hasta: number];
export type Especie = 'frondoso' | 'pino' | 'paraguas' | 'palma' | 'cipres' | 'cactus';
export interface Arboles { t: Especie; n: number; r: [number, number]; az?: Rumbo; alto?: number; c?: string }
export interface Monte { az: Rumbo; r: number; alto: number; base: string; cima: string; nieve?: number; rug?: number; hondo?: number }
export interface Casas { t: 'torre' | 'bloque' | 'casa'; az: Rumbo; r: [number, number]; n: number; alto: [number, number]; c: string[]; techo?: string }
export type Adorno =
  | { t: 'estadio'; az: number; r: number; R: number; alto: number; c: [string, string]; lados?: number; techo?: string; aro?: string }
  | { t: 'canchas'; n: number; az: Rumbo; r: number; dentro: string; fuera: string; reja?: string }
  | { t: 'carpas'; n: number; az: Rumbo; r: [number, number]; c?: string; alto?: number }
  | { t: 'minarete'; az: number; r: number; alto: number; c: string }
  | { t: 'iglesia'; az: number; r: number; c: string; techo: string }
  | { t: 'chorro'; az: number; r: number; alto: number }
  | { t: 'edificio'; az: number; r: number; w: number; h: number; d: number; c: string; techo?: string; terrazas?: string }
  | { t: 'invernadero'; az: number; r: number; w: number; d: number; alto: number; c?: string }
  | { t: 'domo'; az: number; r: number; R: number; c: string }
  | { t: 'luces'; az: Rumbo; r: number; alto: number; n: number };
export interface Entorno { suelo: string; plaza?: string; rPlaza?: number; arboles?: Arboles[]; montes?: Monte[]; mar?: { az: Rumbo; r: number; c?: string }; casas?: Casas[]; otros?: Adorno[]; lejos?: number }

const rad = (g: number) => (g * Math.PI) / 180, en = (az: number, r: number, y = 0): [number, number, number] => [Math.sin(rad(az)) * r, y, -Math.cos(rad(az)) * r];
const ruido = (s: number) => { const v = Math.sin(s * 127.1) * 43758.5453; return v - Math.floor(v); }, suave = (x: number, q: number) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return ruido(i + q) * (1 - t) + ruido(i + 1 + q) * t; };

function bola(k: number, x: number, y: number, z: number, c: string, det: number, chata = 0.85, r: () => number = Math.random) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, det).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, col = new Float32Array(p.count * 3), cc = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const [a, b, d] = [p.getX(i), p.getY(i), p.getZ(i)], h = 1 + 0.16 * Math.sin(a * 7 + z * 9) * Math.sin(b * 8 + x) * Math.sin(d * 7) + (r() - 0.5) * 0.22; p.setXYZ(i, a * h * k + x, b * h * k * chata + y, d * h * k + z); cc.set(c).multiplyScalar(0.45 + 0.55 * (b * 0.5 + 0.5) + (h - 1) * 2.4).toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g.toNonIndexed();
}
const tronco = (r0: number, r1: number, h: number, c: string) => pintar(new THREE.CylinderGeometry(r1, r0, h, 6).translate(0, h / 2, 0), c);
const hechos = new Map<string, THREE.BufferGeometry>();
function especie(t: Especie, ralo: boolean): THREE.BufferGeometry {
  const k = `${t}${ralo}`, ya = hechos.get(k); if (ya) return ya; const r = azar(5), d = ralo ? 0 : 1, g: THREE.BufferGeometry[] = [];
  if (t === 'frondoso') { g.push(tronco(0.34, 0.22, 4, '#4b3826')); for (const [x, y, z, q] of [[0, 6.6, 0, 2.7], [1.7, 5.4, 0.5, 1.9], [-1.5, 5.6, -0.7, 2], [0.2, 5.2, 1.7, 1.8], [-0.2, 8.3, -0.3, 1.7]]) g.push(bola(q, x, y, z, '#4b7330', d, 0.85, r)); }
  else if (t === 'paraguas') { g.push(tronco(0.3, 0.2, 9.4, '#6d4a34')); for (const [x, y, z, q] of [[0, 10.4, 0, 3.5], [1.9, 10, 0.7, 2.3], [-1.8, 10.1, -0.9, 2.4], [0.3, 10.1, -1.9, 2.2]]) g.push(bola(q, x, y, z, '#35581f', d, 0.36, r)); }
  else if (t === 'pino' || t === 'cipres') { const f = t === 'cipres', c = new THREE.Color(f ? '#2f4a26' : '#2c4a2a'); g.push(tronco(0.24, 0.16, 2, '#4a3524')); for (let i = 0; i < (f ? 2 : 4); i++) { const q = new THREE.ConeGeometry(f ? 1.05 - i * 0.2 : 2.5 - i * 0.52, f ? 6.4 : 3.6, ralo ? 5 : 8).translate(0, f ? 4.4 + i * 3 : 3 + i * 2.1, 0); g.push(pintar(q, c.clone().multiplyScalar(0.8 + i * 0.14))); } }
  else if (t === 'palma') {
    g.push(tronco(0.24, 0.15, 9, '#8a7355'), bola(0.42, 0, 9.05, 0, '#6d5a35', 0, 1, r)); const m = new Malla(), N = ralo ? 11 : 17; for (let i = 0; i < N; i++) { const a = i * 2.4, sube = [0.95, 0.45, -0.05][i % 3], l = 2.9 + 0.5 * ((i * 7) % 3) * 0.5, p = (u: number, w: number) => { const q = l * u * (1 - 0.16 * u * u), y = 9.1 + sube * 2.1 * u - (1.5 + 0.9 * (1 - sube)) * u * u, k = 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.16)) * w; return [Math.cos(a) * q - Math.sin(a) * k, y - Math.abs(w) * 0.2, Math.sin(a) * q + Math.cos(a) * k]; }, C = ['#6a8f3c', '#557f33', '#6f7434'][i % 3]; for (let k = 0; k < 4; k++) for (const w of [-1, 0]) m.cuad(p(k / 4, w), p((k + 1) / 4, w), p((k + 1) / 4, w + 1), p(k / 4, w + 1), C); } m.sumar(...g.splice(0)); g.push(m.geometria());
  } else { const c = '#5f7f45', q = (r0: number, h: number, x: number, y: number) => g.push(pintar(new THREE.CylinderGeometry(r0 * 0.9, r0, h, 7).translate(x, y + h / 2, 0), c)); q(0.34, 5.6, 0, 0); q(0.24, 2.2, 1.15, 2.6); q(0.24, 1.8, -1.05, 1.9); g.push(pintar(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 6).rotateZ(Math.PI / 2).translate(0.6, 2.7, 0), c), pintar(new THREE.CylinderGeometry(0.2, 0.2, 1, 6).rotateZ(Math.PI / 2).translate(-0.55, 2, 0), c)); }
  const o = mergeGeometries(g.map((q) => { for (const n in q.attributes) if (!['position', 'normal', 'color'].includes(n)) q.deleteAttribute(n); return q.index ? q.toNonIndexed() : q; })); hechos.set(k, o); return o;
}

function monte(q: Monte): THREE.BufferGeometry {
  const [a0, a1] = q.az, N = Math.max(6, Math.round((a1 - a0) / 2.6)), K = 7, rug = q.rug ?? 9, pos: number[] = [], col: number[] = [], idx: number[] = [], A = new THREE.Color(q.base), B = new THREE.Color(q.cima), W = new THREE.Color('#eef2f6'), c = new THREE.Color(), hondo = q.hondo ?? q.alto * 1.1;
  for (let i = 0; i <= N; i++) {
    const az = a0 + ((a1 - a0) * i) / N, orilla = a1 - a0 > 355 ? 1 : Math.min(1, Math.min(i, N - i) / (N * 0.16)) ** 0.7, u = az / rug, h = q.alto * orilla * (0.3 + 0.52 * suave(u, q.r) + 0.24 * suave(u * 2.7, q.r + 9) + 0.13 * suave(u * 6.1, q.r + 31));
    for (let j = 0; j <= K; j++) { const t = j / K, s = suave(u * 3.3 + j * 0.7, j * 7.7 + q.r) - 0.5, y = h * t ** 0.86 * (1 + s * 0.34 * (1 - t)), [x, , z] = en(az + s * 1.6 * (1 - t), q.r + hondo * t * (0.75 + s * 0.5)); pos.push(x, j ? y : -3, z); const v = y / q.alto; c.copy(A).lerp(B, Math.min(1, Math.max(0, v * 1.35 - 0.12 + s * 0.35))).multiplyScalar(0.82 + 0.36 * (s + 0.5)); if (q.nieve && v > q.nieve + s * 0.3) c.copy(W).multiplyScalar(1.05 + 0.2 * s); col.push(c.r, c.g, c.b); if (i < N && j < K) { const a = i * (K + 1) + j, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.toNonIndexed(); g.dispose(); return n;
}
/** Caja girada con techo plano o a dos aguas. */
function casa(m: Malla, x: number, z: number, giro: number, w: number, h: number, d: number, c: string, techo?: string, agua = 0) {
  const s = Math.sin(giro), k = Math.cos(giro), p = (u: number, y: number, v: number) => [x + u * k + v * s, y, z - u * s + v * k], a = w / 2, b = d / 2; for (const [u, v, q, r] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) m.cuad(p(u, 0, v), p(q, 0, r), p(q, h, r), p(u, h, v), c);
  if (!agua) { m.cuad(p(-a, h, b), p(a, h, b), p(a, h, -b), p(-a, h, -b), techo ?? '#8d9296'); return; } const t = techo ?? '#6d4433', e = 0.7; m.cuad(p(-a - e, h - 0.3, b + e), p(a + e, h - 0.3, b + e), p(a + e, h + agua, 0), p(-a - e, h + agua, 0), t); m.cuad(p(a + e, h - 0.3, -b - e), p(-a - e, h - 0.3, -b - e), p(-a - e, h + agua, 0), p(a + e, h + agua, 0), t); for (const q of [-a, a]) m.cuad(p(q, h, b), p(q, h, -b), p(q, h + agua, 0), p(q, h + agua, 0), c);
}

const VENTANAS = { uNoche: { value: 0 } };
function conVentanas() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'ventanas';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, VENTANAS); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vNo = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNo; uniform float uNoche; float luzV;').replace('#include <color_fragment>', `#include <color_fragment>
      { luzV = 0.; if (abs(vNo.y) < .2) { vec2 q = vec2(dot(vW.xz, normalize(vec2(-vNo.z, vNo.x))) / 2.7, vW.y / 3.1), c = floor(q), f = q - c, w = fwidth(q); float v = step(.24, f.x) * step(f.x, .76) * step(.3, f.y) * step(f.y, .8) * step(.4, vW.y), lj = smoothstep(.35, .9, max(w.x, w.y)), h = fract(sin(dot(c, vec2(12.98, 78.2)) + floor(dot(vNo.xz, vec2(7., 3.)))) * 43758.5); v = mix(v, .26, lj); h = mix(h, .5, lj);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .14, .19) + .12 * h, v * mix(.5, .85, uNoche)); luzV = v * mix(step(.56, h), .4, lj) * uNoche; } }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += luzV * vec3(1., .72, .4) * .9;');
  }; return m;
}
const MAT = { tierra: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), monte: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), casas: conVentanas(), arbol: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mar: new THREE.MeshPhongMaterial({ color: '#2a6ea0', shininess: 60, specular: '#5b7f98' }), luces: new THREE.PointsMaterial({ size: 1.7, color: '#ffcf8a', transparent: true, opacity: 0.9, fog: false, sizeAttenuation: true }) };
/** Oscurece el paisaje de noche: las luces del estadio no llegan hasta alla. */
export function anochecer(noche: boolean, calido: boolean) { VENTANAS.uNoche.value = noche ? 1 : 0; MAT.tierra.color.set(noche ? '#3a4452' : '#ffffff'); MAT.monte.color.set(noche ? '#1c2536' : calido ? '#e6cfe0' : '#ffffff'); MAT.monte.emissive.set(calido ? '#8f5a66' : '#000000'); MAT.monte.emissiveIntensity = 0.42; MAT.casas.color.set(noche ? '#2c3444' : '#ffffff'); MAT.arbol.color.set(noche ? '#2d3a38' : '#ffffff'); MAT.mar.color.set(noche ? '#0c1a2c' : calido ? '#3f6d8c' : '#2a6ea0'); MAT.luces.visible = noche; }

/** Todo lo que se ve fuera del estadio. "fuera" dice si un punto queda libre del edificio. */
export function crearEntorno(q: Entorno, fuera: (x: number, z: number, margen: number) => boolean, simple: boolean): THREE.Group {
  const o = new THREE.Group(), r = azar(31), T = new Malla(), C = new Malla(), F = 392, mar = q.mar, seco = (az: number, d: number) => !mar || d < mar.r - 6 || !(((az - mar.az[0] + 720) % 360) < mar.az[1] - mar.az[0]);
  const G = 72, anillo = (r0: number, r1: number, y: number, c: string, var_ = 0.1) => { const a = new THREE.Color(c); for (let i = 0; i < G; i++) { const u = (i / G) * 360, w = ((i + 1) / G) * 360; if (mar && r1 > mar.r && !seco((u + w) / 2, r1)) { if (r0 < mar.r) T.cuad(en(u, r0, y), en(w, r0, y), en(w, mar.r, y), en(u, mar.r, y), c); continue; } T.cuad(en(u, r0, y), en(w, r0, y), en(w, r1, y), en(u, r1, y), a.clone().multiplyScalar(1 - var_ / 2 + r() * var_)); } };
  const R = [9, q.rPlaza ?? 58, 95, 140, 210, F]; R.slice(1).forEach((b, i) => anillo(R[i], b, i ? -0.06 : -0.03, i ? q.suelo : q.plaza ?? '#b3aa98', i ? 0.16 : 0.04));
  for (const x of q.casas ?? []) for (let i = 0; i < x.n; i++) {
    const az = x.az[0] + ((i + r() * 0.8) / x.n) * (x.az[1] - x.az[0]), d = x.r[0] + r() * (x.r[1] - x.r[0]), [px, , pz] = en(az, d), h = x.alto[0] + r() ** 1.6 * (x.alto[1] - x.alto[0]), c = x.c[Math.floor(r() * x.c.length)], gi = x.t === 'torre' ? (Math.floor(r() * 4) * Math.PI) / 8 : rad(-az) + (r() - 0.5) * 0.5; if (!fuera(px, pz, 14) || !seco(az, d)) continue;
    if (x.t === 'casa') casa(C, px, pz, gi, 8 + r() * 7, h, 7 + r() * 4, c, x.techo, 2.4 + r() * 1.4); else if (x.t === 'bloque') casa(C, px, pz, gi, 16 + r() * 18, h, 12 + r() * 5, c, x.techo); else { const w = 11 + r() * 9; casa(C, px, pz, gi, w, h, w * (0.8 + r() * 0.4), c); if (r() < 0.45) casa(C, px, pz, gi, w * 0.55, h + 6 + r() * 12, w * 0.5, c); }
  }
  for (const x of q.otros ?? []) adorno(x, T, C, o, r);
  if (!T.vacia) { const m = new THREE.Mesh(T.geometria(), MAT.tierra); m.receiveShadow = true; o.add(m); } if (!C.vacia) o.add(new THREE.Mesh(C.geometria(), MAT.casas));
  if (q.montes?.length) { const m = new Malla(); m.sumar(...q.montes.map(monte)); o.add(new THREE.Mesh(m.geometria(), MAT.monte)); }
  if (mar) { const g = new THREE.CircleGeometry(F, 40, rad(90 - mar.az[1]), rad(mar.az[1] - mar.az[0])).rotateX(-Math.PI / 2).translate(0, -0.9, 0); o.add(new THREE.Mesh(g, MAT.mar)); }
  const M = new THREE.Object3D(); for (const x of q.arboles ?? []) {
    const l: THREE.Matrix4[] = [], [a0, a1] = x.az ?? [0, 360]; for (let i = 0, k = 0; i < x.n && k < x.n * 6; k++) { const az = a0 + r() * (a1 - a0), d = x.r[0] + r() * (x.r[1] - x.r[0]), [px, , pz] = en(az, d), e = (x.alto ?? 1) * (0.8 + r() * 0.5); if (!fuera(px, pz, x.t === 'palma' || x.t === 'cipres' ? 1.6 : 3.4) || !seco(az, d + 4)) continue; i++; M.position.set(px, 0, pz); M.rotation.set(0, r() * 6.3, 0); M.scale.set(e, e * (0.9 + r() * 0.3), e); M.updateMatrix(); l.push(M.matrix.clone()); }
    const im = new THREE.InstancedMesh(especie(x.t, simple), MAT.arbol, l.length), cc = new THREE.Color(); l.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cc.set(x.c ?? '#ffffff').multiplyScalar(0.86 + r() * 0.3)); }); im.computeBoundingSphere(); im.userData.especie = x.t; o.add(im);
  }
  o.userData.simple = (si: boolean) => o.children.forEach((h) => { if (h.userData.especie) (h as THREE.InstancedMesh).geometry = especie(h.userData.especie as Especie, si); }); return o;
}

function adorno(q: Adorno, T: Malla, C: Malla, o: THREE.Group, r: () => number) {
  if (q.t === 'estadio') {
    const [x, , z] = en(q.az, q.r), n = q.lados ?? 28, p = (i: number, R: number, y: number) => { const a = ((i + 0.5) / n) * 6.2832; return [x + Math.cos(a) * R, y, z + Math.sin(a) * R]; }, G = q.alto;
    for (let i = 0; i < n; i++) { const w = (k0: number, y0: number, k1: number, y1: number, c: string) => T.cuad(p(i, q.R * k0, y0), p(i + 1, q.R * k0, y0), p(i + 1, q.R * k1, y1), p(i, q.R * k1, y1), c), raya = n > 20 ? q.c[i % 2] : q.c[0]; w(0.93, 0, 0.95, G * 0.3, q.c[1]); w(0.95, G * 0.3, 0.98, G * 0.36, q.c[0]); w(0.94, G * 0.36, 0.97, G * 0.62, raya); w(0.99, G * 0.62, 1, G, raya); w(1, G, 0.96, G + 1, q.techo ?? q.c[0]); w(0.96, G + 1, q.techo ? 0.42 : 0.86, q.techo ? G + 4 : G * 0.92, q.techo ?? q.c[1]); if (q.aro) w(1.005, G * 0.66, 1.01, G * 0.78, q.aro); }
  } else if (q.t === 'canchas') for (let i = 0; i < q.n; i++) {
    const az = q.az[0] + ((i + 0.5) / q.n) * (q.az[1] - q.az[0]), [cx, , cz] = en(az, q.r), W = 9.2, H = 17.6, c = (x0: number, z0: number, x1: number, z1: number, y: number, h: string) => T.cuad([cx + x0, y, cz + z0], [cx + x1, y, cz + z0], [cx + x1, y, cz + z1], [cx + x0, y, cz + z1], h, [0, 1, 0]); c(-W, -H, W, H, 0.01, q.fuera); c(-5.5, -11.9, 5.5, 11.9, 0.03, q.dentro); for (const [a, b, d, e] of [[-5.5, -11.9, -5.4, 11.9], [5.4, -11.9, 5.5, 11.9], [-4.15, -11.9, -4.05, 11.9], [4.05, -11.9, 4.15, 11.9], [-5.5, -11.9, 5.5, -11.8], [-5.5, 11.8, 5.5, 11.9], [-4.1, -6.45, 4.1, -6.35], [-4.1, 6.35, 4.1, 6.45], [-0.05, -6.4, 0.05, 6.4]]) c(a, b, d, e, 0.045, '#dfe3e0');
    const v = q.reja ?? '#2f5a45'; for (const [a, b, d, e] of [[-W, -H, W, -H], [W, -H, W, H], [W, H, -W, H], [-W, H, -W, -H]]) { T.cuad([cx + a, 0, cz + b], [cx + d, 0, cz + e], [cx + d, 2, cz + e], [cx + a, 2, cz + b], v); viga(T, [cx + a, 3, cz + b], [cx + d, 3, cz + e], 0.07, '#8f9896'); viga(T, [cx + a, 0, cz + b], [cx + a, 3.1, cz + b], 0.1, '#8f9896'); } T.cuad([cx - 6.4, 0.1, cz], [cx + 6.4, 0.1, cz], [cx + 6.4, 1, cz], [cx - 6.4, 1, cz], '#39433f'); T.cuad([cx - 6.4, 0.94, cz], [cx + 6.4, 0.94, cz], [cx + 6.4, 1.03, cz], [cx - 6.4, 1.03, cz], '#f2f2ee');
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) if ((i + s) % 2 === 0) T.cuad([cx + s * (W + 0.5 + k * 0.7), 0.6 + k * 0.42, cz - 9], [cx + s * (W + 1.1 + k * 0.7), 0.6 + k * 0.42, cz - 9], [cx + s * (W + 1.1 + k * 0.7), 0.6 + k * 0.42, cz + 9], [cx + s * (W + 0.5 + k * 0.7), 0.6 + k * 0.42, cz + 9], '#6f7a78');
  } else if (q.t === 'carpas') for (let i = 0; i < q.n; i++) { const az = q.az[0] + ((i + 0.5) / q.n) * (q.az[1] - q.az[0]), [x, , z] = en(az, q.r[0] + r() * (q.r[1] - q.r[0])); carpa(T, x, z, 4 + r() * 1.5, q.alto ?? 3, q.c ?? '#f4f3ee'); }
  else if (q.t === 'minarete') { const [x, , z] = en(q.az, q.r), a = q.alto; casa(C, x, z, 0.3, 9, a, 9, q.c); casa(T, x, z, 0.3, 9.8, a + 1.4, 9.8, q.c, q.c); casa(T, x, z, 0.3, 4.2, a + 8, 4.2, q.c, '#3f7f63', 3); }
  else if (q.t === 'iglesia') { const [x, , z] = en(q.az, q.r); casa(T, x, z, 0.2, 9, 34, 9, q.c); const p = (a: number, y: number) => [x + Math.cos(a) * 6.2 * (y > 40 ? 0 : 1), y, z + Math.sin(a) * 6.2 * (y > 40 ? 0 : 1)]; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.585, b = a + 1.5708; T.cuad(p(a, 34), p(b, 34), p(b, 62), p(a, 62), q.techo); } casa(T, x + 18, z + 6, 0.2, 30, 14, 13, q.c, q.techo, 8); }
  else if (q.t === 'chorro') { const [x, , z] = en(q.az, q.r); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832, b = ((i + 1) / 6) * 6.2832; T.cuad([x + Math.cos(a), 0, z + Math.sin(a)], [x + Math.cos(b), 0, z + Math.sin(b)], [x + 7 + Math.cos(b) * 4, q.alto, z + Math.sin(b) * 3], [x + 7 + Math.cos(a) * 4, q.alto, z + Math.sin(a) * 3], '#f4f9fc'); } }
  else if (q.t === 'edificio') { const [x, , z] = en(q.az, q.r), g = rad(-q.az), s = Math.sin(g), k = Math.cos(g); casa(C, x, z, g, q.w, q.h, q.d, q.c, q.techo ?? '#a9aca8', q.techo ? 3.2 : 0); if (q.terrazas) for (let y = 3.2; y < q.h; y += 3.3) { const v = q.d / 2 + 1.1; casaPlaca(T, x + v * s, z + v * k, g, q.w * 0.94, y, 2.3, q.terrazas); } }
  else if (q.t === 'invernadero') { const [x, , z] = en(q.az, q.r), g = rad(-q.az), s = Math.sin(g), k = Math.cos(g), p = (u: number, y: number, v: number) => [x + u * k + v * s, y, z - u * s + v * k], c = q.c ?? '#9fc4c0', N = 12; for (let i = 0; i < N; i++) { const a = -q.w / 2 + (q.w * i) / N, b = a + q.w / N, perfil = [[q.d / 2, 0], [q.d / 2, q.alto * 0.62], [0, q.alto], [-q.d / 2, q.alto * 0.62], [-q.d / 2, 0]]; for (let j = 0; j < 4; j++) { const [v0, y0] = perfil[j], [v1, y1] = perfil[j + 1]; T.cuad(p(a + 0.12, y0, v0), p(b - 0.12, y0, v0), p(b - 0.12, y1, v1), p(a + 0.12, y1, v1), (i + j) % 3 ? c : '#c6dcd8'); viga(T, p(a, y0, v0), p(a, y1, v1), 0.22, '#e9ecea'); viga(T, p(a, y1, v1), p(b, y1, v1), 0.18, '#e9ecea'); } } }
  else if (q.t === 'domo') { const [x, , z] = en(q.az, q.r), N = 16, K = 6, p = (i: number, j: number) => { const a = (i / N) * 6.2832, b = (j / K) * 1.5708; return [x + Math.cos(a) * Math.cos(b) * q.R, Math.sin(b) * q.R * 0.72, z + Math.sin(a) * Math.cos(b) * q.R]; }; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) T.cuad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), i % 2 ? q.c : '#dfe8ec'); }
  else if (q.t === 'luces') { const v: number[] = []; for (let i = 0; i < q.n; i++) { const t = r(), az = q.az[0] + r() * (q.az[1] - q.az[0]); v.push(...en(az, q.r + t * 40, 3 + t ** 1.5 * q.alto)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.add(new THREE.Points(g, MAT.luces)); }
}
function casaPlaca(T: Malla, x: number, z: number, g: number, w: number, y: number, d: number, c: string) { const s = Math.sin(g), k = Math.cos(g), p = (u: number, h: number, v: number) => [x + u * k + v * s, h, z - u * s + v * k], a = w / 2, b = d / 2; T.cuad(p(-a, y, b), p(a, y, b), p(a, y, -b), p(-a, y, -b), c); T.cuad(p(-a, y - 0.2, b), p(a, y - 0.2, b), p(a, y + 0.9, b), p(-a, y + 0.9, b), c); }
export function carpa(T: Malla, x: number, z: number, w: number, y: number, c: string, alto = 2.6) {
  const n = 8, p = (i: number, k: number, h: number) => { const a = (i / n) * 6.2832 + Math.PI / 4, e = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [x + Math.cos(a) * w * e * k, h, z + Math.sin(a) * w * e * k]; };
  for (let i = 0; i < n; i++) { T.cuad(p(i, 1, y), p(i + 1, 1, y), p(i + 1, 0.4, y + alto * 0.36), p(i, 0.4, y + alto * 0.36), c); T.cuad(p(i, 0.4, y + alto * 0.36), p(i + 1, 0.4, y + alto * 0.36), p(i + 1, 0.05, y + alto), p(i, 0.05, y + alto), c); } for (let i = 0; i < n; i += 2) viga(T, p(i, 1, 0), p(i, 1, y), 0.12, '#dfe2e0');
}
