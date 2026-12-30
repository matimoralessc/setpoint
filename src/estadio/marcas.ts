import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MURO_R, MURO_X, MURO_Z } from '../cancha/suelo';
import foto from './fotos/marcas.webp';
import type { Vestido } from './estadio';
import type { Plano } from './plano';

const ORVELIS = 0, ZYNQO = 1, VELTRAX = 2, NEVORA = 3, BRISALTO = 4, KORVANTA = 5, PROP = 512 / 218;
const FONDO = '#b9cfc4';

const W = 1024, H = 160;
/** Nombre de la ciudad pintado en el centro de los muros de fondo. */
function letrero(t: string, c: string) {
  const l = document.createElement('canvas'); l.width = W; l.height = H; const x = l.getContext('2d')!, o = new THREE.CanvasTexture(l); o.colorSpace = THREE.SRGBColorSpace; o.anisotropy = 8;
  const pinta = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.font = '700 132px "Barlow Condensed", sans-serif'; (x as unknown as { letterSpacing: string }).letterSpacing = '9px'; x.fillStyle = c; const w = x.measureText(t).width, k = Math.min(1.12, (W - 24) / w); x.setTransform(k, 0, 0, 1, (W - w * k) / 2, 0); x.fillText(t, 0, 126); o.needsUpdate = true; };
  pinta(); void document.fonts.load('700 40px "Barlow Condensed"').then(pinta); return o;
}

export class Marcas {
  readonly grupo = new THREE.Group(); private mat: THREE.MeshLambertMaterial; private avisos: Record<string, THREE.Mesh> = {}; private ciudad: THREE.Mesh; private puesto = ''; private textos = new Map<string, THREE.Texture>(); private uPropia = { value: 0 };
  constructor() {
    const t = new THREE.TextureLoader().load(foto); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    this.mat.onBeforeCompile = (s) => {
      s.uniforms.uPropia = this.uPropia;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tinta; varying float vColor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvColor = tinta.a;');
      const c = new THREE.Color(FONDO);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vColor; uniform float uPropia;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uPropia;').replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb = mix(vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}), diffuseColor.rgb, vColor); diffuseColor.a *= mix(.62, .94, vColor);`);
    };
    for (const [k, y, alto, fondo] of [['muro', 1.36, 1.45, 1.05], ['lona', 1.08, 1.1, 0.86]] as [string, number, number, number][]) { const m = new THREE.Mesh(this.paneles(y, alto, fondo, k === 'lona'), this.mat); m.receiveShadow = true; m.visible = false; this.avisos[k] = m; this.grupo.add(m); }
    const Z = MURO_Z - 0.03, g = [-1, 1].map((s) => new THREE.PlaneGeometry(1, H / W).rotateY(s > 0 ? Math.PI : 0).translate(0, 0, Z * s));
    this.ciudad = new THREE.Mesh(mergeGeometries(g), new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); this.ciudad.receiveShadow = true; this.ciudad.visible = false; this.grupo.add(this.ciudad);
  }
  private paneles(y: number, alto: number, fondo: number, pocos: boolean) {
    const g: THREE.BufferGeometry[] = [], L = MURO_Z - MURO_R, X = MURO_X - 0.025, Z = MURO_Z - 0.025;
    const poner = (m: number, x: number, z: number, giro: number, h: number, claro: boolean) => {
      const q = new THREE.PlaneGeometry(h * PROP, h).rotateY(giro).translate(x, y, z), u = q.attributes.uv, c = new Float32Array(16);
      for (let i = 0; i < 4; i++) { u.setXY(i, ((m % 2) + u.getX(i)) / 2, (2 - (m >> 1) + u.getY(i)) / 3); c.set(claro ? [1, 1, 1, 0] : [1, 1, 1, 1], i * 4); }
      q.setAttribute('tinta', new THREE.BufferAttribute(c, 4)); g.push(q);
    };
    (pocos ? [VELTRAX, KORVANTA, NEVORA] : [ORVELIS, VELTRAX, BRISALTO, KORVANTA, NEVORA, ZYNQO]).forEach((m, i, l) => { const z = ((i + 0.5) / l.length - 0.5) * 2 * L; poner(m, -X, z, Math.PI / 2, alto, false); poner(m, X, -z, -Math.PI / 2, alto, false); });
    for (const s of [-1, 1]) { poner(ORVELIS, -4.7 * s, Z * s, s > 0 ? Math.PI : 0, fondo, true); poner(NEVORA, 4.7 * s, Z * s, s > 0 ? Math.PI : 0, fondo, true); } return mergeGeometries(g);
  }
  poner(q: Plano, v: Vestido) {
    const oscuro = v.noche || v.interior; this.uPropia.value = oscuro ? 0.42 : 0.05; { const m = this.ciudad.material as THREE.MeshLambertMaterial; m.emissive.set(v.tinta ?? '#f3f4f1'); m.emissiveIntensity = oscuro ? 0.25 : 0; }
    const lona = !!q.lona, k = `${v.avisos ?? true}${lona}${v.ciudad}${v.tinta}`; if (k === this.puesto) return; this.puesto = k; const si = v.avisos ?? true; this.avisos.muro.visible = si && !lona; this.avisos.lona.visible = si && lona;
    this.ciudad.visible = !!v.ciudad; if (!v.ciudad) return; const c = v.tinta ?? '#f3f4f1', id = v.ciudad + c; let t = this.textos.get(id); if (!t) this.textos.set(id, (t = letrero(v.ciudad, c))); const m = this.ciudad.material as THREE.MeshLambertMaterial; if (!m.map) m.needsUpdate = true; m.map = t; const w = lona ? 5 : 6.2; this.ciudad.scale.set(w, w, 1); this.ciudad.position.y = lona ? 1.12 : 1.42;
  }
}
