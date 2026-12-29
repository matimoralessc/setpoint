import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MURO_R, MURO_X, MURO_Z } from '../cancha/suelo';
import { cajita, pintar, vara } from '../cancha/red';
import { azar } from '../escena/texturas';
import { Marcas } from './marcas';
import { Publico } from './publico';

// El estadio nace de un solo contorno (rectangulo redondeado) desplazado hacia afuera.
interface Punto { x: number; z: number; nx: number; nz: number; s: number }
const HX = MURO_X - MURO_R, HZ = MURO_Z - MURO_R;
const ESQ: [number, number, number][] = [[HX, HZ, 0], [-HX, HZ, 1], [-HX, -HZ, 2], [HX, -HZ, 3]];

/** Contorno cerrado a distancia d del muro. */
function contorno(d: number, curva = 12, recta = 1): Punto[] {
  const R = MURO_R + d, o: Punto[] = [];
  let s = 0;
  const poner = (x: number, z: number, nx: number, nz: number) => {
    const u = o[o.length - 1];
    if (u) s += Math.hypot(x - u.x, z - u.z);
    o.push({ x, z, nx, nz, s });
  };
  ESQ.forEach(([cx, cz, k], i) => {
    for (let j = 0; j <= curva; j++) {
      const a = ((k + j / curva) * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
      poner(cx + nx * R, cz + nz * R, nx, nz);
    }
    const [qx, qz] = ESQ[(i + 1) % 4], a = ((k + 1) * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
    for (let j = 1; j < recta; j++) poner(cx + (qx - cx) * (j / recta) + nx * R, cz + (qz - cz) * (j / recta) + nz * R, nx, nz);
  });
  poner(o[0].x, o[0].z, o[0].nx, o[0].nz);
  return o;
}

/** Barre un perfil (d, y) por el contorno. Caras planas, un color por tramo. */
function barrer(perfil: [number, number][], colores: THREE.ColorRepresentation[]) {
  const b = contorno(0), pos: number[] = [], nor: number[] = [], col: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j + 1 < perfil.length; j++) {
    const [d0, y0] = perfil[j], [d1, y1] = perfil[j + 1], l = Math.hypot(d1 - d0, y1 - y0);
    const nd = -(y1 - y0) / l, ny = (d1 - d0) / l;
    c.set(colores[j % colores.length]);
    for (let i = 0; i + 1 < b.length; i++) {
      const p = b[i], q = b[i + 1];
      const v = (k: Punto, d: number, y: number) => {
        pos.push(k.x + k.nx * d, y, k.z + k.nz * d); nor.push(k.nx * nd, ny, k.nz * nd); col.push(c.r, c.g, c.b);
      };
      v(p, d0, y0); v(q, d0, y0); v(p, d1, y1); v(q, d0, y0); v(q, d1, y1); v(p, d1, y1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export const ALTO_MURO = 2.6;
const FILAS = 13, HUELLA = 0.86, ALZA = 0.46, D0 = 1.1;
const dFila = (i: number) => D0 + i * HUELLA, yFila = (i: number) => ALTO_MURO + 0.1 + i * ALZA;
const D_FIN = dFila(FILAS);
const ASIENTO = { arcilla: '#3c6353', pasto: '#3d6b50', dura: '#46618c' };

export class Estadio {
  readonly grupo = new THREE.Group();
  readonly publico: Publico;
  private asientos: THREE.InstancedMesh;
  private luces: THREE.MeshBasicMaterial;
  private muro: THREE.MeshLambertMaterial;
  private halos: THREE.Points;
  private techo: THREE.MeshLambertMaterial;
  private membrana: THREE.Mesh;
  private fierros: THREE.Mesh;
  private arboles: THREE.InstancedMesh;
  private pantallas: THREE.MeshBasicMaterial;
  private arbolDe!: (simple: boolean) => THREE.BufferGeometry;

  constructor() {
    const mate = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const H = '#7d8881', H2 = '#66736c';
    // El muro va aparte: cambia de color con cada sede.
    const frente = new THREE.Mesh(barrer([[0, 0], [0, 0.12], [0, ALTO_MURO], [0.12, ALTO_MURO]], ['#b4b4b4', '#d2d2d2', '#ffffff']), (this.muro = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); frente.castShadow = frente.receiveShadow = true; this.grupo.add(frente);
    const perfil: [number, number][] = [[0.12, ALTO_MURO], [0.12, ALTO_MURO - 0.35], [D0, ALTO_MURO - 0.35]];
    const cols: string[] = [H2, H];
    for (let i = 0; i < FILAS; i++) { perfil.push([dFila(i), yFila(i)], [dFila(i + 1), yFila(i)]); cols.push(H2, H); }
    perfil.push([D_FIN, yFila(FILAS) + 0.6], [D_FIN + 0.3, yFila(FILAS) + 0.6], [D_FIN + 0.3, yFila(FILAS - 1)], [D_FIN + 3.2, yFila(FILAS - 1)]);
    cols.push('#21483a', '#2c5a49', '#21483a', H);
    perfil.push([D_FIN + 3.2, yFila(FILAS)], [D_FIN + 3.5, yFila(FILAS)], [D_FIN + 3.5, 0]);
    cols.push('#cfc6b4', '#d8cfbd', '#c9bda6');
    const cuerpo = new THREE.Mesh(barrer(perfil, cols), mate);
    cuerpo.castShadow = cuerpo.receiveShadow = true;
    this.grupo.add(cuerpo, new Marcas().malla);

    // Asientos vacios y pasillos.
    const g1 = new THREE.PlaneGeometry(0.44, 0.4).rotateX(-Math.PI / 2).translate(0, 0.43, 0.05);
    const g2 = new THREE.PlaneGeometry(0.44, 0.42).rotateX(0.16).rotateY(Math.PI).translate(0, 0.62, 0.27);
    const asiento = mergeGeometries([g1, g2]);
    const mats: THREE.Matrix4[] = [], escal: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    const colocar = (lista: THREE.Matrix4[], x: number, z: number, nx: number, nz: number, y: number) => {
      o.position.set(x, y, z); o.rotation.set(0, Math.atan2(nx, nz), 0); o.updateMatrix(); lista.push(o.matrix.clone());
    };
    for (let i = 0; i < FILAS; i++) {
      const d = dFila(i) + 0.45, R = MURO_R + d, y = yFila(i);
      ESQ.forEach(([cx, cz, k], e) => {
        const n = Math.floor((R * Math.PI) / 2 / 0.56);
        for (let j = 0; j < n; j++) {
          const f = (j + 0.5) / n, a = ((k + f) * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
          if (Math.abs(f - 0.5) * R * 1.57 < 0.75) continue;
          colocar(mats, cx + nx * R, cz + nz * R, nx, nz, y);
        }
        const [qx, qz] = ESQ[(e + 1) % 4], a = ((k + 1) * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
        const largo = Math.hypot(qx - cx, qz - cz), m = Math.floor(largo / 0.56), pas = largo > 20 ? 3 : 2;
        for (let j = 0; j < m; j++) {
          const t = ((j + 0.5) / m), en = t * pas;
          if (Math.abs(en - Math.round(en)) * (largo / pas) < 0.75) continue;
          const x = cx + (qx - cx) * t + nx * R, z = cz + (qz - cz) * t + nz * R;
          colocar(mats, x, z, nx, nz, y);
        }
        for (let j = 0; j <= pas; j++) {
          const t = j / pas, x = cx + (qx - cx) * t + nx * (R - 0.1), z = cz + (qz - cz) * t + nz * (R - 0.1);
          colocar(escal, x, z, nx, nz, y);
        }
        const am = ((k + 0.5) * Math.PI) / 2;
        colocar(escal, cx + Math.cos(am) * (R - 0.1), cz + Math.sin(am) * (R - 0.1), Math.cos(am), Math.sin(am), y);
      });
    }
    const instanciar = (g: THREE.BufferGeometry, m: THREE.Material, l: THREE.Matrix4[]) => {
      const im = new THREE.InstancedMesh(g, m, l.length);
      l.forEach((x, i) => im.setMatrixAt(i, x));
      im.computeBoundingSphere();
      this.grupo.add(im);
      return im;
    };
    this.asientos = instanciar(asiento, new THREE.MeshLambertMaterial(), mats);
    this.asientos.receiveShadow = true;
    this.publico = new Publico(mats); this.grupo.add(this.publico.grupo);
    const r = azar(5), cc = new THREE.Color();
    for (let i = 0; i < mats.length; i++) this.asientos.setColorAt(i, cc.setScalar(0.82 + r() * 0.36));
    instanciar(new THREE.BoxGeometry(1.0, ALZA / 2, 0.4).translate(0, ALZA / 4, 0.42), new THREE.MeshLambertMaterial({ color: '#8b948d' }), escal).receiveShadow = true;

    // Baranda del borde.
    const bar: THREE.BufferGeometry[] = [], cb = contorno(0.06, 8, 6);
    for (let i = 0; i + 1 < cb.length; i++) {
      const p = cb[i], q = cb[i + 1];
      if (Math.abs(p.z) > MURO_Z - 0.5 && Math.abs(q.z) > MURO_Z - 0.5) continue; // sin baranda tras el fondo: la camara mira por ahi
      for (const y of [0.35, 0.75]) bar.push(vara([p.x, ALTO_MURO + y, p.z], [q.x, ALTO_MURO + y, q.z], 0.022, '#aeb6b2', 5));
      bar.push(vara([p.x, ALTO_MURO, p.z], [p.x, ALTO_MURO + 0.75, p.z], 0.022, '#aeb6b2', 5));
    }
    this.grupo.add(new THREE.Mesh(mergeGeometries(bar), mate));

    // Techo de membrana con arcos entre columnas.
    const dCol = D_FIN + 1.6, base = contorno(dCol, 14, 14), total = base[base.length - 1].s;
    const vanos = 16, paso = total / vanos, D_A = D_FIN + 5, D_B = 5.6;
    const altoTecho = (s: number, u: number) => {
      const arco = Math.abs(Math.sin((Math.PI * s) / paso));
      return 12.1 + u * 1.7 + Math.sin(Math.PI * Math.min(u * 1.1, 1)) * 0.9 + arco * (0.35 + 0.5 * u);
    };
    const NU = 7, tp: number[] = [], ti: number[] = [], pb = contorno(0, 14, 14);
    pb.forEach((p, i) => {
      for (let j = 0; j <= NU; j++) {
        const u = j / NU, arco = Math.abs(Math.sin((Math.PI * base[i].s) / paso));
        const d = D_A + (D_B - D_A) * u + (j === NU ? arco * 0.8 : 0) - (j === 0 ? arco * 0.8 : 0);
        tp.push(p.x + p.nx * d, altoTecho(base[i].s, u), p.z + p.nz * d);
        if (i + 1 < pb.length && j < NU) { const a = i * (NU + 1) + j, b = a + NU + 1; ti.push(a, a + 1, b, b, a + 1, b + 1); }
      }
    });
    const gt = new THREE.BufferGeometry();
    gt.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
    gt.setIndex(ti); gt.computeVertexNormals();
    this.techo = new THREE.MeshLambertMaterial({ color: '#e9e3d6', side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.1 });
    const techo = new THREE.Mesh(gt, this.techo);
    this.membrana = techo;
    this.grupo.add(techo);
    // Borde interior y columnas en Y.
    const fierro: THREE.BufferGeometry[] = [], borde: THREE.Vector3[] = [];
    for (let i = 0; i < pb.length; i++) borde.push(new THREE.Vector3().fromArray(tp, (i * (NU + 1) + NU) * 3));
    fierro.push(pintar(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borde.slice(0, -1), true), 220, 0.16, 6, true), '#c9ccc8'));
    const enS = (s: number) => {
      s = ((s % total) + total) % total;
      let i = 0; while (i + 2 < base.length && base[i + 1].s < s) i++;
      const p = base[i], q = base[i + 1], t = (s - p.s) / (q.s - p.s || 1);
      const nx = p.nx + (q.nx - p.nx) * t, nz = p.nz + (q.nz - p.nz) * t, l = Math.hypot(nx, nz);
      return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, nx: nx / l, nz: nz / l };
    };
    const focos: THREE.Matrix4[] = [], halos: number[] = [];
    for (let v = 0; v < vanos; v++) {
      const p = enS(v * paso), y0 = yFila(FILAS - 1);
      fierro.push(vara([p.x, 0, p.z], [p.x, 9.4, p.z], 0.24, '#b9bdb9', 10));
      for (const [ds, dd] of [[-0.36, 0.5], [0.36, 0.5], [-0.12, -6], [0.12, -6]]) {
        const q = enS((v + ds) * paso), u = (D_A - (dCol + dd)) / (D_A - D_B);
        const fin = new THREE.Vector3(q.x + q.nx * dd, altoTecho((v + ds) * paso, u) - 0.12, q.z + q.nz * dd);
        const ini = new THREE.Vector3(p.x, y0 + 0.9, p.z);
        const med = new THREE.Vector3(p.x + (fin.x - p.x) * 0.25, fin.y - 1, p.z + (fin.z - p.z) * 0.25);
        fierro.push(pintar(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(ini, med, fin), 10, 0.12, 6), '#b9bdb9'));
      }
      const q = enS((v + 0.5) * paso), dd = D_B - dCol + 1.2, y = 13.55;
      o.position.set(q.x + q.nx * dd, y, q.z + q.nz * dd);
      o.lookAt(o.position.x * 0.2, 0, o.position.z * 0.3); o.updateMatrix();
      fierro.push(pintar(new THREE.BoxGeometry(2.9, 0.95, 0.12).translate(0, 0, -0.09).applyMatrix4(o.matrix), '#59605d'));
      for (let a = 0; a < 7; a++) for (let b = 0; b < 2; b++)
        focos.push(o.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((a - 3) * 0.4, (b - 0.5) * 0.42, 0)));
      halos.push(o.position.x, o.position.y, o.position.z);
    }
    const mf = new THREE.Mesh(mergeGeometries(fierro), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.fierros = mf;
    this.grupo.add(mf);
    this.luces = new THREE.MeshBasicMaterial();
    instanciar(new THREE.CircleGeometry(0.17, 10), this.luces, focos);
    const c2 = document.createElement('canvas'); c2.width = c2.height = 64;
    const x2 = c2.getContext('2d')!, gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.2, 'rgba(225,236,255,.35)'); gr.addColorStop(1, 'rgba(200,220,255,0)');
    x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    const gh = new THREE.BufferGeometry(); gh.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
    this.halos = new THREE.Points(gh, new THREE.PointsMaterial({ size: 9, map: new THREE.CanvasTexture(c2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.grupo.add(this.halos);

    // Pantallas sin texto en las esquinas del fondo.
    this.pantallas = new THREE.MeshBasicMaterial({ vertexColors: true });
    for (const l of [-1, 1]) {
      const g = new THREE.PlaneGeometry(5.6, 3.1), c = new Float32Array(12);
      [['#0a3f5c'], ['#0a3f5c'], ['#1fa391'], ['#137a86']].forEach(([h], i) => new THREE.Color(h).toArray(c, i * 3));
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const s = new THREE.Mesh(g, this.pantallas);
      s.position.set(l * (HX + 13), 10.4, -(HZ + 13)); s.lookAt(0, 3, 4);
      const marco = new THREE.Mesh(cajita(6, 3.5, 0.25, 0, 0, -0.16, '#15191b'), mf.material);
      s.add(marco); this.grupo.add(s);
    }

    // Exterior: explanada y arboles.
    const piso = new THREE.Mesh(new THREE.RingGeometry(20, 260, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6d7a4c' }));
    piso.position.y = -0.05;
    const plaza = new THREE.Mesh(new THREE.RingGeometry(20, 58, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b3aa98' }));
    this.grupo.add(piso, plaza);
    const arbol = (detalle: number) => {
    const copas: THREE.BufferGeometry[] = [pintar(new THREE.CylinderGeometry(0.22, 0.34, 4, 6).translate(0, 2, 0), '#4b3826')];
    for (const [x, y, z, k] of [[0, 6.6, 0, 2.7], [1.7, 5.4, 0.5, 1.9], [-1.5, 5.6, -0.7, 2], [0.2, 5.2, 1.7, 1.8], [-0.2, 8.3, -0.3, 1.7]]) {
      const g = mergeVertices(new THREE.IcosahedronGeometry(1, detalle).deleteAttribute('uv').deleteAttribute('normal'));
      const p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const [a, b, d] = [p.getX(i), p.getY(i), p.getZ(i)];
        const h = 1 + 0.16 * Math.sin(a * 7 + z * 9) * Math.sin(b * 8 + x) * Math.sin(d * 7) + (r() - 0.5) * 0.22;
        p.setXYZ(i, a * h * k + x, b * h * k * 0.85 + y, d * h * k + z);
        cc.set('#3e6426').multiplyScalar(0.45 + 0.55 * (b * 0.5 + 0.5) + (h - 1) * 2.4).toArray(c, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
      copas.push(g.toNonIndexed());
    }
    return mergeGeometries(copas); };
    const arb: THREE.Matrix4[] = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * 6.283 + r() * 0.05, R = 50 + r() * 26, k = 1.15 + r() * 0.8;
      o.position.set(Math.cos(a) * R, 0, Math.sin(a) * R * 1.12); o.rotation.set(0, r() * 6.3, 0); o.scale.set(k, k * (0.9 + r() * 0.35), k); o.updateMatrix();
      arb.push(o.matrix.clone());
    }
    o.scale.set(1, 1, 1);
    const lleno = arbol(1), ralo = arbol(0); this.arboles = instanciar(lleno, new THREE.MeshLambertMaterial({ vertexColors: true }), arb); this.arbolDe = (si) => (si ? ralo : lleno);
  }

  /** Lo de afuera de la cancha con pocos triangulos y sin sombras encima, para los celulares modestos. */
  simple(si: boolean) { this.publico.simple(si); this.arboles.geometry = this.arbolDe(si); this.asientos.receiveShadow = !si; }

  poner(sup: keyof typeof ASIENTO, noche: boolean, calido: boolean, muro = '#2f6e55') {
    this.muro.color.set(muro);
    (this.asientos.material as THREE.MeshLambertMaterial).color.set(ASIENTO[sup]);
    this.luces.color.set(noche ? '#ffffff' : '#8f9698');
    this.halos.visible = noche;
    // Al atardecer el techo taparia toda la cancha: el sol entra por debajo.
    this.membrana.castShadow = this.fierros.castShadow = !calido;
    (this.arboles.material as THREE.MeshLambertMaterial).color.set(noche ? '#26302c' : '#ffffff');
    this.techo.emissive.set(noche ? '#c9b79a' : calido ? '#c98a5c' : '#cfd6d8');
    this.techo.emissiveIntensity = noche ? 0.16 : 0.22;
    this.pantallas.color.setScalar(noche ? 0.9 : 0.7);
  }
}
