import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MURO_X, MURO_Z } from '../cancha/suelo';
import { azar } from '../escena/texturas';
import { anochecer, crearEntorno } from './entorno';
import { barrer, Franjas, FORMAS, Malla, sentar, tramos, vuelta, type Forma, type P, type Paso } from './grada';
import { Marcas } from './marcas';
import { enPenumbra, PENUMBRA } from './penumbra';
import type { Grada, Plano } from './plano';
import { Publico } from './publico';
import { Luces, techar, viga } from './techo';

export const ALTO_MURO = 2.6;
export interface Vestido { noche: boolean; calido: boolean; interior: boolean; muro: string; sol: THREE.Vector3; ciudad?: string; avisos?: boolean; tinta?: string }
const halo = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.2, 'rgba(225,236,255,.35)'); g.addColorStop(1, 'rgba(200,220,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
};
const doble = { vertexColors: true, side: THREE.DoubleSide } as const;

export class Estadio {
  readonly grupo = new THREE.Group(); readonly publico = new Publico(); readonly marcas = new Marcas();
  private obra = new THREE.Group(); private plano?: Plano; private ralo = false; private lejos = 0; private cima = 0; private sombra: { m: THREE.Mesh; d: number; y: number }[] = [];
  private m = {
    cuerpo: enPenumbra(new THREE.MeshLambertMaterial(doble), 'cuerpo', false, true, 'muro'), muro: new THREE.MeshLambertMaterial(doble), silla: enPenumbra(new THREE.MeshLambertMaterial(), 'silla', true), grada: enPenumbra(new THREE.MeshLambertMaterial(), 'grada', true),
    techo: enPenumbra(new THREE.MeshLambertMaterial(doble), 'techo', false, true, 'techo'), fierro: enPenumbra(new THREE.MeshLambertMaterial(doble), 'fierro', false, false), tela: enPenumbra(new THREE.MeshLambertMaterial({ ...doble, emissive: '#ffffff', emissiveIntensity: 0.1 }), 'fierro', false, false), brillo: new THREE.MeshBasicMaterial(doble), foco: new THREE.MeshBasicMaterial(),
    halo: new THREE.PointsMaterial({ size: 9, map: halo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), reja: new THREE.MeshBasicMaterial({ color: '#1d2a26', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
  };
  private asiento = mergeGeometries([new THREE.PlaneGeometry(0.44, 0.4).rotateX(-Math.PI / 2).translate(0, 0.43, 0.05), new THREE.PlaneGeometry(0.44, 0.42).rotateX(0.16).rotateY(Math.PI).translate(0, 0.62, 0.27)]);
  private escalon = new THREE.BoxGeometry(1, 1, 0.4).translate(0, 0.5, 0.42); private foco = new THREE.CircleGeometry(0.17, 8);

  constructor() { this.grupo.add(this.obra, this.marcas.grupo); }

  private levantar(q: Plano) {
    this.obra.traverse((x) => { const m = x as THREE.Mesh; if (m.geometry && !m.userData.especie && m.geometry !== this.asiento && m.geometry !== this.escalon && m.geometry !== this.foco) m.geometry.dispose(); (x as THREE.InstancedMesh).isInstancedMesh && (x as THREE.InstancedMesh).dispose(); }); this.obra.clear(); this.sombra = []; this.publico.vivo = undefined;
    const f: Forma = FORMAS[q.forma], bajo = new Malla(), alto = new Malla(), techo = new Malla(), fierro = new Malla(), tela = new Malla(), brillo = new Malla(), muro = new Malla(), luces = new Luces(), franjas = new Franjas(), sillas: THREE.Matrix4[] = [], tono: THREE.Color[] = [], pasos: THREE.Matrix4[] = [], r = azar(5), o = new THREE.Object3D(), techos = q.techos ?? [];
    const poner = (l: THREE.Matrix4[], p: P, y: number, sy = 1) => { o.position.set(p.x, y, p.z); o.rotation.set(0, Math.atan2(p.nx, p.nz), 0); o.scale.set(1, sy, 1); o.updateMatrix(); l.push(o.matrix.clone()); }, todo = tramos();
    if (q.lona) { barrer(muro, f, [[0, 0], [0, 0.1, '#b4b4b4'], [0, 2.05, '#e6e6e6'], [0.05, 2.05, '#ffffff'], [0.05, 0, '#c4c4c4']], todo); this.cerco(f, bajo, q); } else barrer(muro, f, [[0, 0], [0, 0.12, '#b4b4b4'], [0, ALTO_MURO, '#d2d2d2'], [0.12, ALTO_MURO, '#ffffff'], ...(q.gradas.some((g) => (g.d ?? 1.1) > 1.2 || g.l) ? ([[0.12, 0, '#a8a8a8']] as Paso[]) : [])], todo);
    let lejos = 0, cima = ALTO_MURO; for (const g of q.gradas) { const [d, y] = this.graderia(g, f, q, bajo, alto, franjas, r, (p, y, c) => { poner(sillas, p, y); tono.push(c); }, (p, y, a) => poner(pasos, p, y, a / 2)); if (d > lejos) lejos = d; if (y > cima) cima = y; } this.lejos = lejos; this.cima = cima;
    if (!q.lona) for (const [e, l] of vuelta(f, 0.06, 8).entries()) if (e !== 2 && e !== 6) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) < 0.02) continue; for (const y of [0.35, 0.75]) viga(bajo, [a.x, ALTO_MURO + y, a.z], [b.x, ALTO_MURO + y, b.z], 0.04, '#aeb6b2'); viga(bajo, [a.x, ALTO_MURO, a.z], [a.x, ALTO_MURO + 0.75, a.z], 0.04, '#aeb6b2'); }
    for (const t of techos) techar(t, f, techo, fierro, tela, luces, brillo); if (q.torres) this.torres(q.torres, fierro, luces); if (q.pantallas) this.pantallas(q.pantallas, f, fierro, brillo, techos.some((t) => t.t !== 'alero' || !t.lados)); if (q.banderas) this.banderas(q.banderas, f, fierro);
    const suma = (g: Malla, m: THREE.Material, d: number, y: number, recibe = true) => { if (g.vacia) return; const x = new THREE.Mesh(g.geometria(), m); x.receiveShadow = recibe; this.obra.add(x); this.sombra.push({ m: x, d, y }); return x; };
    suma(muro, this.m.muro, 0, ALTO_MURO); suma(bajo, this.m.cuerpo, 0, 0); suma(alto, this.m.cuerpo, lejos, cima); const cubre = techos.map((t) => (t.t === 'anillo' ? [5.6, 13.8] : t.t === 'alero' ? [t.a, t.y + (t.cae ?? 0)] : [-99, 0])), at = Math.min(99, ...cubre.map((c) => c[0])), ty = Math.max(0, ...cubre.map((c) => c[1])); suma(techo, this.m.techo, at, ty); suma(tela, this.m.tela, at, ty, false); suma(fierro, this.m.fierro, -99, 0); suma(brillo, this.m.brillo, -99, 0, false);
    const instanciar = (g: THREE.BufferGeometry, m: THREE.Material, l: THREE.Matrix4[]) => { const im = new THREE.InstancedMesh(g, m, l.length); l.forEach((x, i) => im.setMatrixAt(i, x)); im.computeBoundingSphere(); this.obra.add(im); return im; };
    if (sillas.length) { const s = instanciar(this.asiento, this.m.silla, sillas), c = new THREE.Color(); tono.forEach((t, i) => s.setColorAt(i, c.copy(t).multiplyScalar(0.82 + r() * 0.36))); s.receiveShadow = true; s.name = 'sillas'; const g = this.publico.gradas(sillas); g.name = 'gente'; this.obra.add(g); this.publico.vivo = g; }
    if (pasos.length) instanciar(this.escalon, this.m.grada, pasos).receiveShadow = true; if (!franjas.vacia) this.obra.add(this.publico.franjas(franjas.geometria()));
    if (luces.focos.length) instanciar(this.foco, this.m.foco, luces.focos); if (luces.halos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(luces.halos, 3)); const p = new THREE.Points(g, this.m.halo); p.name = 'halos'; this.obra.add(p); }
    const az = 180 - ((q.vuelo?.de ?? 0.62) * 180) / Math.PI, e = crearEntorno(q.entorno, (x, z, k) => Math.abs(((Math.atan2(x, -z) * 180) / Math.PI - az + 540) % 360 - 180) > (Math.hypot(x, z) < 40 ? 16 : 28) && (Math.abs(x) > MURO_X + lejos + k || Math.abs(z) > MURO_Z + lejos + k), this.ralo); e.name = 'entorno'; this.obra.add(e); this.simple(this.ralo);
  }

  /** Levanta una graderia y devuelve hasta donde llega: distancia y altura. */
  private graderia(g: Grada, f: Forma, q: Plano, bajo: Malla, alto: Malla, franjas: Franjas, r: () => number, silla: (p: P, y: number, c: THREE.Color) => void, paso: (p: P, y: number, alza: number) => void): [number, number] {
    const tr = tramos(g.l, g.ab), [H2, H] = g.piso ?? ['#66736c', '#7d8881'], fondo = g.fondo ?? '#c9bda6', d0 = g.d ?? 1.1, ini: Paso[] = q.lona || d0 > 1.2 ? [[d0, 0], [d0, g.y ?? 0.45, H2]] : [[0.12, ALTO_MURO], [0.12, ALTO_MURO - 0.35, H2], [d0, ALTO_MURO - 0.35, H]], VIVAS = q.vivas ?? 13; let d = d0, y = g.y ?? (q.lona || d0 > 1.2 ? 0.45 : ALTO_MURO + 0.1), P0 = ini, n = 0; const borde0 = typeof fondo === 'string' ? fondo : fondo[0];
    g.p.forEach((p, k) => {
      const h = p.h ?? 0.86, a = p.a ?? 0.46, borde = p.borde ?? borde0, [A, B] = typeof p.s === 'string' ? [p.s, p.s] : p.s, ca = new THREE.Color(A), cb = new THREE.Color(B);
      if (k) {
        const base = y; d += 1.1; P0.push([d, base, H]); let t = base + (p.sube ?? 1.7) - 0.15; if (p.palco) { const c = p.palco.c ?? '#14191f', w = p.palco.borde ?? '#d9dcda'; t = base + 0.95 + p.palco.y; P0.push([d, base + 0.95, w], [d + 0.25, base + 0.95, w], [d + 0.25, t, c], [d, t, w]); } else P0.push([d, t, H2]);
        y = t + 0.15; if (p.entra) { d -= p.entra; P0.push([d, t, '#8c9290']); } barrer(k === 1 ? bajo : alto, f, P0, tr, { tapa: H2 }); P0 = [[d, t], [d, y + 0.85, borde], [d + 0.14, y + 0.85, borde], [d + 0.14, y, H2]]; d += 1.04; P0.push([d, y, H]);
      }
      const ini = d; for (let i = 0; i < p.f; i++, n++) {
        P0.push([d, y, H2], [d + h, y, H]);
        if (n < VIVAS) sentar(f, d + 0.45, ini + 0.45, tr, (s) => silla(s, y, r() < 0.5 ? ca : cb), (s) => paso(s, y, a)); else franjas.poner(f, d + 0.5, y, tr, [A, B]);
        d += h; y += a;
      }
      y -= a;
    });
    const fin = d, remate = g.remate ?? borde0; if (g.corona) { const c = g.corona.c ?? '#14191f', w = g.corona.borde ?? '#e4e6e3'; P0.push([d, y + 0.5, w], [d + 0.3, y + 0.5, w], [d + 0.3, y + 0.5 + g.corona.y, c], [d - 1.4, y + 0.6 + g.corona.y, '#4a504d'], [d - 1.4, y + 1 + g.corona.y, w], [d + 3, y + 1 + g.corona.y, w]); d += 2.7; y += 0.4 + g.corona.y; }
    if (g.pasillo) { P0.push([d, y + 1.06, '#21483a'], [d + 0.3, y + 1.06, '#2c5a49'], [d + 0.3, y, '#21483a'], [d + g.pasillo, y, H], [d + g.pasillo, y + 0.46, '#cfc6b4'], [d + g.pasillo + 0.3, y + 0.46, '#d8cfbd'], [d + g.pasillo + 0.3, 0, fondo]); d += g.pasillo + 0.3; } else if (!g.corona) { const t = y + 1 + (g.alto ?? 0); P0.push([d, t, remate], [d + 0.3, t, remate], [d + 0.3, t - 1.1, remate]); this.fachada(P0, d + 0.3, t - 1.1, fondo); d += 0.3; } else { this.fachada(P0, d + 0.3, y + 1, fondo); d += 0.3; }
    barrer(g.p.length === 1 ? bajo : alto, f, P0, tr, { tapa: H2, sub: typeof fondo === 'string' ? 1 : 12 }); return [Math.max(fin, d), y];
  }

  /** Cara de afuera: tela lisa en las tribunas bajas; en los estadios grandes, pasillos abiertos entre losas. */
  private fachada(l: Paso[], d: number, y: number, c: Paso[2]) {
    const n = y > 11 ? Math.floor((y - 3.4) / 4.7) : 0; for (let i = 0; i < n; i++) { const a = y - 2.9, b = y - 4.7; l.push([d, a, c], [d - 1.1, a, '#7d8284'], [d - 1.1, b, ['*#1f2428', '*#4a5257']], [d, b, '#cfd2cf']); y = b; } l.push([d, 0, c]);
  }

  /** Reja sobre la lona de las canchas chicas. */
  private cerco(f: Forma, m: Malla, q: Plano) {
    const c = q.reja ?? '#5c6b63', V = vuelta(f, 0.03, 8), g: number[] = []; for (const [e, l] of V.entries()) { const alto = e === 2 || e === 6 ? 3.7 : 2.9; if (e % 2) continue; for (let i = 0; i < l.length; i++) { const a = l[i]; viga(m, [a.x, 0, a.z], [a.x, alto, a.z], 0.07, c); if (i + 1 < l.length) { const b = l[i + 1]; viga(m, [a.x, alto, a.z], [b.x, alto, b.z], 0.05, c); g.push(a.x, 2.05, a.z, b.x, 2.05, b.z, b.x, alto, b.z, a.x, 2.05, a.z, b.x, alto, b.z, a.x, alto, a.z); } } }
    const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); this.obra.add(new THREE.Mesh(x, this.m.reja));
  }
  private torres({ n, d, alto, c = '#8d9496', incl = 0, z = MURO_Z * 0.92 }: NonNullable<Plano['torres']>, m: Malla, luces: Luces) {
    const l = n / 2; for (const s of [-1, 1]) for (let i = 0; i < l; i++) { const zz = -z + (2 * z * i) / (l - 1), x = s * (MURO_X + d), cx = x - s * incl, cz = zz * (1 - incl / 60); viga(m, [x, 0, zz], [cx, alto, cz], 0.55, c); viga(m, [x + s * 0.9, 0, zz], [cx, alto * 0.98, cz], 0.2, c); for (const y of [0.25, 0.5, 0.75]) viga(m, [x + (cx - x) * y, alto * y, zz + (cz - zz) * y], [x + s * 0.9 * (1 - y) + (cx - x) * y, alto * y, zz + (cz - zz) * y], 0.12, c); luces.panel(m, cx - s * 0.5, alto, cz, 6, 5, '#565c5e'); }
  }
  private pantallas({ n, d, y, w, h, mira = 3 }: NonNullable<Plano['pantallas']>, f: Forma, m: Malla, brillo: Malla, cuelga: boolean) {
    const V = vuelta({ ...f, fijo: undefined }, d, 1, 8), T = [['#0a3f5c', '#1fa391'], ['#103a6e', '#1c86b8']]; for (const [i, e] of (n === 4 ? [1, 3, 5, 7] : [5, 7]).entries()) { const p = V[e][4], o = new THREE.Object3D(); o.position.set(p.x, y, p.z); o.lookAt(0, mira, p.z * 0.1); o.updateMatrix(); const v = (a: number, b: number, k: number) => new THREE.Vector3(a, b, k).applyMatrix4(o.matrix).toArray(), a = w / 2, b = h / 2, [c0, c1] = T[i % 2]; for (const k of [-0.6, 0.6]) { const [x, , z] = v(k * a, 0, -0.35); viga(m, [x, cuelga ? y : 0, z], [x, cuelga ? y + b + 4.5 : y + b * 0.8, z], cuelga ? 0.14 : 0.34, '#7d868b'); }
      m.cuad(v(-a - 0.2, -b - 0.2, -0.08), v(a + 0.2, -b - 0.2, -0.08), v(a + 0.2, b + 0.2, -0.08), v(-a - 0.2, b + 0.2, -0.08), '#59626a'); brillo.cuad(v(-a, -b, 0), v(a, -b, 0), v(a, b, 0), v(-a, b, 0), c0); for (const k of [-1, 1]) brillo.cuad(v(-a * 0.86, k * b * 0.42 - b * 0.24, 0.02), v(a * 0.5, k * b * 0.42 - b * 0.24, 0.02), v(a * 0.5, k * b * 0.42 + b * 0.24, 0.02), v(-a * 0.86, k * b * 0.42 + b * 0.24, 0.02), c1); for (const k of [-1, 1]) brillo.cuad(v(a * 0.6, k * b * 0.42 - b * 0.24, 0.02), v(a * 0.86, k * b * 0.42 - b * 0.24, 0.02), v(a * 0.86, k * b * 0.42 + b * 0.24, 0.02), v(a * 0.6, k * b * 0.42 + b * 0.24, 0.02), '#dfe9ee'); }
  }
  private banderas({ c, n, d, y }: NonNullable<Plano['banderas']>, f: Forma, m: Malla) {
    const l = vuelta({ ...f, fijo: undefined }, d, 12, 6).flat(), s = Math.max(1, l.length / n); for (let i = 0; i < n; i++) { const p = l[Math.floor(i * s)], h = 3.4, w = 1.9, t = [-p.nz, p.nx], a = c[i % c.length], b = c[(i + 1) % c.length], q = (u: number, v: number) => [p.x + t[0] * u * w + p.nx * Math.sin(u * 3) * 0.16, y + h - v, p.z + t[1] * u * w + p.nz * Math.sin(u * 3) * 0.16]; viga(m, [p.x, y - 1, p.z], [p.x, y + h, p.z], 0.07, '#d8dcda'); for (const [u, w2] of [[0, 0.5], [0.5, 1]]) { m.cuad(q(u, 0.62), q(w2, 0.62), q(w2, 0), q(u, 0), a); m.cuad(q(u, 1.24), q(w2, 1.24), q(w2, 0.62), q(u, 0.62), b); } }
  }

  simple(si: boolean) { this.ralo = si; for (const h of this.obra.children) { h.userData.simple?.(si); if (h.name === 'sillas') h.receiveShadow = !si; } }

  /** Pone el estadio pedido con su luz. Solo lo vuelve a construir si cambia el plano. */
  poner(plano: Plano, v: Vestido) {
    if (plano !== this.plano) { this.plano = plano; this.levantar(plano); } const { noche, calido, interior } = v, m = this.m, oscuro = noche || interior;
    m.muro.color.set(plano.lona ?? v.muro); m.muro.emissive.copy(m.muro.color); m.muro.emissiveIntensity = oscuro ? 0.16 : 0.04; m.foco.color.set(oscuro ? '#ffffff' : '#8f9698'); this.obra.getObjectByName('halos') && (this.obra.getObjectByName('halos')!.visible = oscuro); m.halo.size = interior ? 3.4 : 9; m.grada.color.set('#8b948d');
    m.tela.emissive.set(noche ? '#c9b79a' : interior ? '#8d97a8' : calido ? '#c98a5c' : '#cfd6d8'); m.tela.emissiveIntensity = noche ? 0.16 : calido ? 0.24 : 0.42; m.tela.color.set(noche ? '#8d93a0' : '#ffffff'); m.fierro.color.set(noche ? '#a3abbd' : '#ffffff'); m.brillo.color.setScalar(oscuro ? 1 : 0.8);
    PENUMBRA.uRebote.value = interior ? 0.1 : noche ? 0.2 : calido ? 0.26 : 0.36; PENUMBRA.uFuera.value.set(noche ? '#6b7690' : '#ffffff'); PENUMBRA.uPasillo.value = noche ? 0.85 : 0; PENUMBRA.uTinte.value.set(oscuro ? plano.tinte ?? '#aab4cc' : plano.techado ?? '#ffffff'); anochecer(noche, calido); this.marcas.poner(plano, v);
    const e = Math.max(0.1, v.sol.y), sx = Math.abs(v.sol.x) / e, sz = Math.abs(v.sol.z) / e; for (const s of this.sombra) s.m.castShadow = !interior && (MURO_X + s.d - s.y * sx > 6.4 || MURO_Z + s.d - s.y * sz > 14.5);
  }
  /** Toma aerea de la presentacion: u va de 0 a 1 y la camara se acerca mientras gira un poco. */
  vuelo(cam: THREE.PerspectiveCamera, u = 0.5) { const v = this.plano?.vuelo ?? { r: 36 + this.lejos * 1.9, y: 15 + this.cima * 1.5 }, a = (v.de ?? 0.62) + (u - 0.5) * 0.2, k = 1.05 - u * 0.1; cam.position.set(Math.sin(a) * v.r * k, v.y * k, Math.cos(a) * v.r * k); cam.fov = v.fov ?? 40; cam.lookAt(0, v.mira ?? 2, -4); }
  /** Altura de lo construido en ese punto, para que ninguna camara quede dentro de la graderia. */
  alturaEn(x: number, z: number) { const d = Math.max(Math.abs(x) - MURO_X, Math.abs(z) - MURO_Z), l = Math.abs(x) - MURO_X > Math.abs(z) - MURO_Z ? (x > 0 ? 'e' : 'o') : z > 0 ? 's' : 'n'; let y = d > 0 ? ALTO_MURO : 0; for (const g of this.plano?.gradas ?? []) { if (g.l && !g.l.includes(l)) continue; const d0 = g.d ?? 1.1, p = g.p[0]; if (d > d0) y = Math.max(y, (g.y ?? ALTO_MURO + 0.1) + Math.min(p.f, Math.floor((d - d0) / (p.h ?? 0.86))) * (p.a ?? 0.46) + 1.35); } return y; }
}
