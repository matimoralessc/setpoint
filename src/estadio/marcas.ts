import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MURO_R, MURO_X, MURO_Z } from '../cancha/suelo';
import foto from './fotos/marcas.webp';

// Los patrocinadores de los muros: marcas inventadas, de la lamina que hizo Matias. Una sola malla y un solo dibujo.
const ORVELIS = 0, ZYNQO = 1, VELTRAX = 2, NEVORA = 3, BRISALTO = 4, KORVANTA = 5, PROP = 512 / 218;
/** Al fondo van claras y suaves: detras del rival nada puede confundirse con la pelota. */
const FONDO = '#b9cfc4';

export class Marcas {
  readonly malla: THREE.Mesh; private mat: THREE.MeshLambertMaterial;
  constructor() {
    const t = new THREE.TextureLoader().load(foto); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const g: THREE.BufferGeometry[] = [];
    const poner = (m: number, x: number, z: number, giro: number, alto: number, claro: boolean) => {
      const q = new THREE.PlaneGeometry(alto * PROP, alto).rotateY(giro).translate(x, 1.36, z), u = q.attributes.uv, c = new Float32Array(16);
      for (let i = 0; i < 4; i++) { u.setXY(i, ((m % 2) + u.getX(i)) / 2, (2 - (m >> 1) + u.getY(i)) / 3); c.set(claro ? [1, 1, 1, 0] : [1, 1, 1, 1], i * 4); }
      q.setAttribute('tinta', new THREE.BufferAttribute(c, 4)); g.push(q);
    };
    const L = MURO_Z - MURO_R, X = MURO_X - 0.025, Z = MURO_Z - 0.025;
    [ORVELIS, VELTRAX, BRISALTO, KORVANTA, NEVORA, ZYNQO].forEach((m, i, l) => { const z = ((i + 0.5) / l.length - 0.5) * 2 * L; poner(m, -X, z, Math.PI / 2, 1.45, false); poner(m, X, -z, -Math.PI / 2, 1.45, false); });
    for (const s of [-1, 1]) { poner(ORVELIS, -4.7 * s, Z * s, s > 0 ? Math.PI : 0, 1.05, true); poner(NEVORA, 4.7 * s, Z * s, s > 0 ? Math.PI : 0, 1.05, true); }
    this.mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    this.mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tinta; varying float vColor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvColor = tinta.a;');
      const c = new THREE.Color(FONDO);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vColor;').replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb = mix(vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}), diffuseColor.rgb, vColor); diffuseColor.a *= mix(.62, .94, vColor);`);
    };
    this.malla = new THREE.Mesh(mergeGeometries(g), this.mat); this.malla.receiveShadow = true;
  }
}
