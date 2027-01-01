import * as THREE from 'three';
import { crearCuerpo, crearRaqueta, HUESOS, LARGO, PUNTERA, REPOSO, type Aspecto, type Hueso } from './cuerpo';
import { hundido } from './torso';
import { gesto, Marcha, PISA, vaiven, type Cambio } from './marcha';
import { TRANSITO } from './transito';
import { Planta, PLANTA } from './planta';
import { aVector, contacto, contactoMundo, DULCE, FINALES, GOLPES, LAZO, SEGUN, LISTA, PUNO, RELAJO, botar, muestrear, unir, UNION, VECTOR, type Clave, type NombreGolpe } from './golpes';

const CAD = REPOSO.cadera[2];
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const RAD = Math.PI / 180;
const Y = new V3(0, 1, 0);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const suave = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const giroCorto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export interface Orden {
  x: number; z: number; vx: number; vz: number;
  frente: number;
  lazo?: boolean;
  golpe?: NombreGolpe; t: number;
  punto?: { x: number; y: number; z: number };
  falta?: number; vuelve?: boolean; va?: { x: number; z: number };
  mira: { x: number; y: number; z: number };
  animo?: 'relajo' | 'puno' | 'lamento';
  bota?: number; botes?: [number, number];
  gesto?: { n: Clave[]; t: number; puno?: boolean };
  cansa?: number;
  salto: number;
  desl?: number;
}
interface Pie { pos: THREE.Vector3; de: THREE.Vector3; u: number; dur: number; yaw: number; yaw0: number; alto: number; lleva?: boolean }

const m4 = new THREE.Matrix4(), vx = new V3(), vy = new V3(), vz = new V3();
function orientar(q: THREE.Quaternion, dir: THREE.Vector3, frente: THREE.Vector3) {
  vy.copy(dir).negate().normalize();
  vz.copy(frente).addScaledVector(vy, -frente.dot(vy));
  if (vz.lengthSq() < 1e-6) vz.set(0, 0, 1).addScaledVector(vy, -vy.z);
  vz.normalize(); vx.crossVectors(vy, vz);
  return q.setFromRotationMatrix(m4.makeBasis(vx, vy, vz));
}

const rumbo = (q: THREE.Quaternion) => Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), qF = new Q4(), qG = new Q4();
/** Giro sobre la vertical, aunque el pie apunte hacia abajo. */
const vuelta = (q: THREE.Quaternion) => giroCorto(2 * Math.atan2(q.y, q.w));
function porFrente(q: THREE.Quaternion, m: THREE.Quaternion, w: number, b = rumbo(m), a = rumbo(q)) { q.premultiply(qF.setFromAxisAngle(Y, -a)); q.slerp(qG.copy(m).premultiply(qF.setFromAxisAngle(Y, -b)), w).premultiply(qF.setFromAxisAngle(Y, a + (b - a) * w)); }
const RECTO = Object.fromEntries((['musI', 'rodI', 'musD', 'rodD'] as Hueso[]).map((n) => { const a = REPOSO[n], b = REPOSO[n.replace('rod', 'pie').replace('mus', 'rod') as Hueso]; return [n, orientar(new Q4(), new V3(b[1] - a[1], b[2] - a[2], b[3] - a[3]), new V3(0, 0, 1)).invert()]; })) as Record<string, THREE.Quaternion>;

export class Figura {
  readonly grupo = new THREE.Group();
  readonly raqueta: ReturnType<typeof crearRaqueta>;
  readonly manoLibre = new V3();
  readonly puntaRaqueta = new V3();
  private c: ReturnType<typeof crearCuerpo>; get centro() { return this.c.raiz.position; }
  readonly W = {} as Record<Hueso, THREE.Quaternion>;
  private k: number; private s: number;
  private pose = new Float64Array(VECTOR); private meta = new Float64Array(VECTOR); private previa = new Float64Array(VECTOR);
  private off = new Float64Array(VECTOR); private offV = new Float64Array(VECTOR); private vel = new Float64Array(VECTOR);
  private lista = aVector(LISTA, new Float64Array(VECTOR));
  private cansa = 0; private aire = 0;
  private tGesto = 0; private gestoW = 0; private gestoN = 'puno'; private espera = 0;
  private topePie = 9;
  private dirD = new THREE.Vector2(0, 1); private avanza = 0; private velW = new THREE.Vector2();
  private frena = 0; private adel = [0, 0]; private esperaD = 0; private pasoG = 1; private deG = new THREE.Vector2(); private topeW = 1; private dirF = new THREE.Vector2(0, 1);
  private quieto = { relajo: aVector(RELAJO, new Float64Array(VECTOR)), puno: aVector(PUNO, new Float64Array(VECTOR)), lamento: aVector(RELAJO, new Float64Array(VECTOR)) };
  private fuente = '';
  private pies: Pie[] = [];
  private yaw = 0; private giro = 0; private marcha: Marcha; private ult = 0; private pivote = [0, 0]; private talon = 0; private talonPie = 0; private paso = 0.016; private altoAgarre = 0.27; private inclV = new THREE.Vector2(); private va = new THREE.Vector2();
  private desl = 0; private guia = -1; private caraAnt = new V3(); private ejeAnt = new V3();
  private tiempo = Math.random() * 9; private cadY = CAD; private iniciada = false;
  private miraQ = new Q4(); private mirada = [0, 0, 0, 0]; private acompana = 0; private cuello = CUELLO; private techo = 9; private armaS = 0; private sube = [0, 0]; private empuja = 0; private bote = { mano: 0, bola: -1, w: 0 }; private subia = 0; private peso = 0; pico = false; private ropa = new Float64Array(9);

  constructor(readonly a: Aspecto) {
    this.c = crearCuerpo(a); this.k = a.altura / 1.85; this.s = a.zurdo ? -1 : 1; this.marcha = new Marcha(a.zurdo); this.tope.set(this.s, 0, 0); this.ult = a.zurdo ? 1 : 0;
    for (const h of HUESOS) this.W[h] = new Q4();
    this.raqueta = crearRaqueta(a.raqueta);
    this.c.raiz.scale.setScalar(this.k);
    this.c.raiz.add(this.raqueta.grupo);
    this.grupo.add(this.c.raiz, ...this.c.mallas);
    this.pose.set(this.lista);
    for (let i = 0; i < 2; i++) this.pies.push({ pos: new V3(), de: new V3(), u: 1, dur: 0.25, yaw: 0, yaw0: 0, alto: 0 });
  }
  get esqueleto() { return this.c.esq; }
  get mallas() { return this.c.mallas; }
  get tobillos() { return this.tob; }
  get corriendo() { return this.marcha.w * (1 - this.marcha.lateral); }
  get escala() { return this.k; }

  private frentes: Record<string, THREE.Vector3> = {}; private giros: Record<string, number> = {}; private giroMax = 16;
  private limitar(clave: string, y: THREE.Vector3, frente: THREE.Vector3, rapidez: number) {
    const f = rB.copy(frente).addScaledVector(y, -frente.dot(y)), largo = f.length(), m = this.frentes[clave];
    if (!m) return (this.frentes[clave] = f.normalize().clone());
    m.addScaledVector(y, -m.dot(y));
    if (m.lengthSq() < 1e-6) return m.copy(f).normalize();
    m.normalize();
    if (largo > 1e-4) { let q = Math.atan2(rC.crossVectors(m, f).dot(y), m.dot(f)); const vq = this.giros[clave] ?? 0; if (Math.abs(q) > 2.4 && vq * q < 0 && Math.abs(vq) > 0.5) q += Math.sign(vq) * Math.PI * 2; const fe = clamp(largo * 4, 0.05, 1), dt = this.paso;
      if (dt > 0) {
        const v0 = this.giros[clave] ?? 0, quiere = clamp(q * 38, -rapidez, rapidez) * fe, ac = rapidez * (clave[0] === 'c' ? 45 : 26) * dt; let v = v0 + clamp(quiere - v0, -ac, ac); if (v * q >= 0 && Math.abs(v * dt) > Math.abs(q)) v = q / dt; this.giros[clave] = v; m.applyAxisAngle(y, v * dt); } }
    return m;
  }
  private rodar(n: Hueso, dir: THREE.Vector3, frente: THREE.Vector3) { return orientar(this.W[n], dir, this.limitar(n, rA.copy(dir).negate().normalize(), frente, /^hom/.test(n) ? this.giroMax : 26)); }

  reiniciar() { this.iniciada = false; this.pesoE.set(0, 0); this.pesoV.set(0, 0); this.pasoG = this.topeW = 1; this.sobraE = this.sobraV = 0; this.prepara = undefined; this.va2.set(0, 0); this.va2V.set(0, 0); this.jala.set(0, 0, 0); this.resto.set(0, 0); this.aparta.set(0, 0, 0); this.apartaM.set(0, 0, 0); this.planta.reiniciar(); this.marcha.reiniciar(); this.paraS = this.ladoC = 0; this.empina.fill(0); this.rodea.fill(0); this.frentes = {}; this.giros = {}; this.palma = {}; this.dirM = {}; this.torsion = {}; this.relM = {}; this.cede2.I.set(0, 0, 0); this.cede2.D.set(0, 0, 0); this.giroCodo = { I: 0, D: 0 }; this.cede = { I: 0, D: 0 }; this.fuente = ''; }

  private prepara?: NombreGolpe; private va2 = new THREE.Vector2(); private va2V = new THREE.Vector2(); private jala = new V3(); private resto = new THREE.Vector2(); private tAnt = 0; private enG = 0; private inclA = 0;
  private llegar(o: Orden, dt: number): Orden {
    if (!(o.golpe && this.prepara && o.t > -0.05 && /^(globo|dejada)/.test(o.golpe))) this.prepara = o.golpe;
    const g = this.prepara, e = this.va2, v = this.va2V, m = this.resto, c = g && g !== 'saque' && o.punto ? alcance(contactoMundo(this.a, g, o.frente), this.a, g, o) : undefined, va = !!c && o.t <= 0 && o.t > GOLPES[g!][0].t + 1e-3, T = va ? Math.max(-o.t, o.falta || 0) : 9; let qx = 0, qz = 0;
    if (va) { const f = faltara(o, o.punto!.x - c!.x, o.punto!.z - c!.z, T), l = f.length(), q = T < CORRE.desde ? Math.min(CORRE.max, (CORRE.parte * l * l) / (l + 0.08)) / (l || 1) : 0; qx = f.x * q; qz = f.y * q; m.copy(f); }
    const n = Math.ceil(dt / 0.005), h = dt / n, w = CORRE.vuelve * (o.golpe ? suave(-0.02, 0.25, o.t) : 1), roce = o.golpe && o.t < 0.3 ? CORRE.para : w;
    for (let i = 0; i < n; i++) {
      const U = Math.max(0.05, T + dt - i * h), ya = T < CORRE.desde, a = ya ? 6 / (U * U) : w * w, b = ya ? 4 / U : 2 * roce;
      const ax = (qx - e.x) * a - v.x * b, az = (qz - e.y) * a - v.y * b, k = Math.min(1, CORRE.fuerza / (Math.hypot(ax, az) || 1)) * h;
      v.x += ax * k; v.y += az * k; e.x += v.x * h; e.y += v.y * h;
    }
    if (va) { const u = suave(0.12, 0.01, T); m.x -= qx + (e.x + v.x * T - qx) * u; m.y -= qz + (e.y + v.y * T - qz) * u; }
    const x = o.x + e.x, z = o.z + e.y; return { ...o, golpe: g, x, z, vx: o.vx + v.x, vz: o.vz + v.y, falta: va ? T : -o.t, punto: c ? { x: x + c.x + m.x, y: o.punto!.y, z: z + c.z + m.y } : o.punto };
  }

  private altoB = 0; private largoB = 0; private varia = new Float64Array(VECTOR); private suma = new Float64Array(VECTOR); private mueveE = new V3(); private sobraE = 0; private sobraV = 0; private centroE = new THREE.Vector2(); private pesoE = new THREE.Vector2(); private pesoV = new THREE.Vector2(); private corria = false; private vuelve = 0; private desde = [new V3(), new V3()];
  private ladoC = 0; private hinca = 0; private hunde = 0; private zanja = 0; private zanjaG = -1; private zanjaU = new THREE.Vector2(); private zanjaL = new THREE.Vector2(); private zanjaD = 0; private zanjaX = 0; private zanjaP = 0; private giraM = new THREE.Vector2(); private paraS = 0; private cambio: Cambio & { apoya: boolean[] } = { para: 0, falta: 0, parte: false, cad: 0, fin: 0, apoya: [true, true], vuelve: false, choca: false, no: true, pisa: 0, guia: 0, centro: false, baja: 0 };
  private lapso = 0; private viva = new Float64Array(VECTOR);
  actualizar(orden: Orden, dt: number) {
    this.lapso = dt;
    dt = clamp(dt, 0.0005, 0.05); const o = this.llegar(orden, dt), cierre = o.golpe !== orden.golpe; this.tiempo += dt; this.paso = dt;
    const { k, s, pose, meta, off, offV, W } = this, h = this.c.h;
    const frenteYaw = o.frente > 0 ? 0 : Math.PI;
    const ge = o.golpe ? undefined : o.gesto, fuente = o.golpe ?? (ge ? `g${ge.n.length}-${ge.n[1].t}` : o.animo ?? 'lista');
    if (o.golpe) muestrear((cierre && FINALES[o.golpe]?.[orden.golpe!]) || (o.lazo && !cierre && o.golpe === 'drive' ? LAZO : GOLPES[o.golpe]), o.t, meta); else if (ge) muestrear(ge.n, ge.t, meta); else meta.set(o.animo ? this.quieto[o.animo] : this.lista);
    if (o.golpe && o.punto && -o.falta! < 0) { this.altoB = clamp(o.punto.y / k - contacto(o.golpe, DULCE)[1], -0.6, 0.6); this.largoB = suave(0.3, 0.6, this.va2.length()); }
    { const V = o.golpe && !cierre && !o.lazo && o.t > 0.045 ? SEGUN[o.golpe] : undefined; if (V) { const c = this.largoB, H = this.altoB, m = this.varia; for (const [n, w] of [['alta', suave(CIERRE.alta[0], CIERRE.alta[1], H) * (1 - c)], ['baja', suave(CIERRE.baja[0], CIERRE.baja[1], H) * (1 - c)], ['corta', c]] as const) if (w > 0.01) { muestrear(V[n], o.t, m); for (let i = 0; i < VECTOR; i++) this.suma[i] += (m[i] - meta[i]) * w; } for (let i = 0; i < VECTOR; i++) { meta[i] += this.suma[i]; this.suma[i] = 0; } } }
    const bt = this.bote; if (o.bota !== undefined) { const antes = bt.bola; botar(o.bota, bt, ...(o.botes ?? [])); this.pico = antes > 0 && bt.bola > antes && this.subia <= 0; this.subia = bt.bola > 0 && antes > 0 ? bt.bola - antes : 0;
      const b = bt.w, a = [0.36, bt.mano, 0.5], c = [0.42, 0.88, -0.16], e = [0.3, -0.86, -0.1]; for (let i = 0; i < 3; i++) { meta[14 + i] += (a[i] - meta[14 + i]) * b; meta[5 + i] += (c[i] - meta[5 + i]) * b; meta[8 + i] += (e[i] - meta[8 + i]) * b; } meta[3] += 9 * b; meta[2] += 0.03 * b;
    } else { bt.w *= Math.exp(-9 * dt); bt.bola = -1; this.pico = false; }
    girarManos(meta, meta[1], -1); const viva = this.viva;
    const brinca = !!o.golpe && this.iniciada && fuente === this.fuente && Math.abs(o.t - this.tAnt - dt) > 0.06; this.tAnt = o.t;
    if (fuente !== this.fuente || brinca) {
      for (let i = 0; i < VECTOR; i++) { off[i] = this.iniciada ? viva[i] - meta[i] : 0; offV[i] = this.iniciada ? this.vel[i] * 0.6 : 0; }
      this.fuente = fuente; if (o.animo === 'puno' || o.animo === 'lamento') { this.tGesto = 0; this.gestoN = o.animo; }
    } else for (let i = 0; i < VECTOR; i++) {
      const d = meta[i] - this.previa[i], max = (i < 2 ? 1400 : i < 5 ? 260 : 26) * dt;
      if (Math.abs(d) > max) off[i] -= d - Math.sign(d) * max;
    }
    this.previa.set(meta);
    const w0 = o.golpe === 'saque' && o.t < -1.5 ? 6 : o.golpe && o.t < 0.05 ? clamp(5 / Math.max(0.06, -o.t), 11, 45) : ge ? 9 : o.animo ? 5 : 9;
    for (let i = 0; i < VECTOR; i++) {
      const e = Math.exp(-w0 * dt), b = offV[i] + w0 * off[i];
      const n = (off[i] + b * dt) * e; offV[i] = (offV[i] - b * w0 * dt) * e; off[i] = n;
      const p = meta[i] + n; this.vel[i] = clamp((p - viva[i]) / dt, -40, 40); viva[i] = p;
    }
    pose.set(viva); girarManos(pose, meta[1] + off[1] * (o.golpe ? suave(0.03, 0.16, Math.abs(o.t)) : 1), 1);
    const [cad, hom, baja0, incl0, lado] = pose as unknown as number[]; let agacha = 0;
    const rap = Math.hypot(o.vx, o.vz);
    this.cansa += ((o.golpe ? 0 : (o.cansa ?? 0) * (o.animo === 'relajo' ? 1 : o.animo ? 0 : 0.3)) - this.cansa) * (1 - Math.exp(-(o.golpe ? 9 : 2.5) * dt));
    this.aire += dt * 3.4 * this.cansa; const sopla = Math.sin(this.tiempo * 2.1 + this.aire), hondo = sopla * this.cansa, inclB = incl0 + 21 * this.cansa + 2.2 * hondo;

    const enG = o.golpe ? suave(-0.75, -0.25, o.t) * (1 - suave(0.25, 0.55, o.t)) * (1 - (o.golpe === 'drive' ? 0.6 : 0) * suave(2, 4, rap) * suave(-0.3, -0.62, o.t)) : 0, enGolpe = this.enG = this.iniciada ? this.enG + clamp(enG - this.enG, -9 * dt, 9 * dt) : enG;
    const paseo = o.animo === 'relajo' && !o.golpe && rap > 0.55 ? giroCorto(Math.atan2(o.vx, o.vz) - frenteYaw) : 0, vira = o.golpe === 'willy' && o.t < 0.35 ? Math.PI * 0.999 : 0;
    if (vira) { const m = this.a.zurdo ? -1 : 1; this.giro = m * Math.min(vira, Math.max(0, m * this.giro) + 8.5 * dt); } else this.giro += clamp(giroCorto(paseo - this.giro) * (1 - Math.exp(-(Math.abs(this.giro) > 1.6 ? 9 : 5) * dt)), -(o.animo ? 4 : 7) * dt, (o.animo ? 4 : 7) * dt);
    this.yaw = frenteYaw + this.giro;
    const raiz = this.c.raiz;
    raiz.position.set(o.x, 0, o.z); raiz.rotation.y = this.yaw;
    const cy = Math.cos(-this.yaw), sy = Math.sin(-this.yaw);
    const aLocal = (x: number, z: number, out: THREE.Vector3, y = 0) => { const X = (x - o.x) / k, Z = (z - o.z) / k; return out.set(X * cy + Z * sy, y / k, -X * sy + Z * cy); };
    const { vx: fx, vz: fz } = orden, rapF = Math.hypot(fx, fz), ax = clamp((fx - this.va.x) / dt, -14, 14), az = clamp((fz - this.va.y) / dt, -14, 14);
    this.va.set(fx, fz);
    const f6 = 1 - Math.exp(-6 * dt);
    const para = rapF > 0.3 ? -(ax * fx + az * fz) / rapF : 0, prep = !!o.golpe && o.t < 0.02;
    if (rap > 0.8) this.dirF.set(o.vx / rap, o.vz / rap);
    const quiere = o.animo ? 0 : suave(4, 9, para) * suave(0.8, 2.4, prep ? rapF : rap);
    this.frena += (quiere - this.frena) * (1 - Math.exp(-(quiere > this.frena ? 16 : 4.5) * dt)); if (this.frena < 0.01) this.frena = 0;
    const br = this.frena, echa = prep ? FRENA.atras * br * suave(0, 0.16, o.falta!) : 0, cede = para > 0 ? 0.008 : 0.022;
    this.inclV.x += ((ax * cede + fx * 0.008) - this.inclV.x) * f6; this.inclV.y += ((az * cede + fz * 0.008) - this.inclV.y) * f6;
    const nX = this.inclV.x - this.dirF.x * echa, nZ = this.inclV.y - this.dirF.y * echa, nx = nX * cy + nZ * sy, nz = -nX * sy + nZ * cy, bx = nx + lado * RAD * s, bz = nz + this.inclA * RAD; let ex = (this.va2.x * cy + this.va2.y * sy) * CORRE.lanza, ez = (-this.va2.x * sy + this.va2.y * cy) * CORRE.lanza;
    { const a = ex * ex + ez * ez, b = bx * ex + bz * ez, c = bx * bx + bz * bz - CORRE.tumba ** 2, r = b * b - a * c, f = a < 1e-9 ? 1 : clamp(r > 0 ? (Math.sqrt(r) - b) / a : b > 0 ? 0 : 1, 0, 1); ex *= f; ez *= f; }
    const ilx = nx + ex, ilz = nz + ez, tx = ex * PALANCA, tz = ez * PALANCA, ty = -(tx * tx + tz * tz) / (2 * PALANCA);

    const hacia = (o.vx * this.dirD.x + o.vz * this.dirD.y) / (rap || 1), ucD = Math.sin(giroCorto(Math.atan2(this.dirD.x * cy + this.dirD.y * sy, -this.dirD.x * sy + this.dirD.y * cy) - this.cadG)), cruza = prep ? 0.75 : FRENA.cruza, alReves = this.guia >= 0 && !prep && this.pasoG >= 1 && Math.abs(ucD) > (rap < FRENA.quieto ? 0.65 : cruza) && (ucD > 0 ? 0 : 1) !== this.guia, tuerce = this.guia >= 0 && ((rap > 1 && hacia < 0.4) || (alReves && rap < FRENA.quieto));
    const pideD = tuerce ? 0 : o.desl ?? 0;
    if (this.guia < 0 && rap > 0.3) this.dirD.set(o.vx / rap, o.vz / rap);
    { const ux = this.dirD.x * cy + this.dirD.y * sy, uz = -this.dirD.x * sy + this.dirD.y * cy, A = this.adel, lado = Math.abs(ucD) > cruza ? (ucD > 0 ? 0 : 1) : -1; let q0 = 0, q1 = 0; const pasa = (i: number) => { this.guia = i; this.esperaD = 0; this.pasoG = 0; this.deG.set(this.pies[i].pos.x - o.x, this.pies[i].pos.z - o.z); };
      for (let i = 0; i < 2; i++) { const d = this.tob[i].x * ux + this.tob[i].z * uz, v = clamp((d - A[i]) / dt, -9, 9); A[i] = d; const q = d + v * FRENA.mira + (i === lado ? FRENA.lado : 0); if (i) q1 = q; else q0 = q; }
      if (this.guia < 0 && pideD > 0.02 && this.iniciada) { this.esperaD += dt; const g = q0 > q1 ? 0 : 1; if (lado < 0 || g === lado || this.esperaD > FRENA.espera) { if (lado < 0 || g === lado) { this.guia = g; this.esperaD = 0; this.pasoG = 1; } else pasa(lado); } } else if (pideD <= 0.02) this.esperaD = 0; else if (alReves) pasa(1 - this.guia); }
    const de = this.desl += ((this.guia < 0 ? 0 : pideD) - this.desl) * (1 - Math.exp(-(pideD > this.desl ? FRENA.entra : tuerce ? 22 : FRENA.sale) * dt)), pasoL = 1 - suave(0.05, 0.6, de);
    const corre = suave(CORRE.trote[0], CORRE.trote[1], rapF), mx = fx + this.va2V.x * corre, mz = fz + this.va2V.y * corre, M = this.marcha, lejos = orden.va ? Math.hypot(orden.va.x - orden.x, orden.va.z - orden.z) : fx * orden.x < 0 ? Math.abs(orden.x) + 0.3 : 1.2, arranca = suave(4.5, 8, -para) * suave(0.2, 0.8, rapF) * suave(1.2, 2.2, lejos);
    this.vuelve += ((o.vuelve && !prep ? 1 : 0) - this.vuelve) * (1 - Math.exp(-9 * dt)); for (let i = 0; i < 2; i++) this.desde[i].copy(this.tob[i]).sub(this.P.cadera ?? tmpA.set(0, 0, 0));
    this.paraS += (para - this.paraS) * (1 - Math.exp(-30 * dt)); const pS = this.paraS, prox = orden.va && rapF > 0.3 ? ((orden.va.x - orden.x) * fx + (orden.va.z - orden.z) * fz) / rapF : 0, tieso = rapF * rapF, P = this.planta.pie, rumM = giroCorto(Math.atan2(mx * cy + mz * sy, -mx * sy + mz * cy)), choca = Math.abs(giroCorto(rumM + (prep ? hom * RAD * s : 0)));
    this.cambio.para = prep && rapF * Math.exp(-3.2 * Math.max(0, o.falta! - 0.41)) > 1.3 ? Math.min(pS, 0) : pS; this.cambio.falta = (rapF > 2.7 * prox && prox > 0.05 ? Math.max(prox, tieso / 30) : tieso / 26) / k; this.cambio.parte = -pS > TRANSITO.parte && rapF > 0.15 && rapF < 2.6 && lejos > TRANSITO.lejos && Math.abs(rumM) < 2.25 && choca < TRANSITO.choca && !o.animo && !(o.golpe && (o.golpe === 'saque' || (o.t > -0.35 && o.t < 0.2))); this.cambio.cad = this.cadG; this.cambio.fin = prep ? -cad * RAD * s : 0; this.cambio.vuelve = !!orden.va && prox < -0.05; this.cambio.choca = choca > TRANSITO.choca + 0.25 && enGolpe > 0.4; this.cambio.centro = !!o.vuelve && !prep && Math.abs(Math.sin(rumM)) > 0.5 && (orden.va ? prox > 0 : fx * orden.x < 0); this.cambio.no = pideD > 0.02 || !!o.animo || !this.iniciada; { const E = o.golpe ? EMPUJE[o.golpe] : undefined; this.cambio.baja = E && o.punto ? Math.max(/^volea/.test(o.golpe!) ? VOLEA.corre : 0, suave(ZANCADA.desde, ZANCADA.hasta, contacto(o.golpe!, DULCE)[1] - o.punto.y / k)) : 0; this.cambio.pisa = E && prep && o.golpe !== 'smash' ? o.falta! - PISA.antes - this.cambio.baja * ZANCADA.justo : 0; if (E) this.cambio.guia = (E.atras > 0) === (s > 0) ? 0 : 1; } for (let i = 0; i < 2; i++) this.cambio.apoya[i] = P[i].u >= 1;
    M.avanzar((mx * cy + mz * sy) / k, (-mx * sy + mz * cy) / k, dt, enGolpe, -hom * RAD * s * enGolpe, arranca, pasoL, this.desde, this.cambio); const vivo = M.tr.tramo;
    if (de > 0.01) M.w = Math.min(M.w, 1 - suave(0.02, 0.85, de));
    if (br > 0.01 && !prep && !vivo) M.w = Math.min(M.w, 1 - 0.8 * br * (1 - suave(FRENA.lento[0], FRENA.lento[1], rap)));
    this.topeW = br > 0.3 && !prep && para > 1 ? Math.min(this.topeW, M.w) : Math.min(1, this.topeW + 7 * dt); M.w = Math.min(M.w, this.topeW);
    if (o.golpe === 'saque' && o.t < 0.5) M.w = Math.min(M.w, suave(0.3, 0.5, o.t));
    if (o.golpe && o.t > 0) M.w = Math.min(M.w, Math.max(vivo && !vivo.para ? suave(0.15, 0.3, o.t) : 0, 1 - suave(0, 0.12, o.t) * (1 - suave(0.9, 2.6, rap))));
    this.tGesto += dt; const conGesto = !o.golpe && o.animo === this.gestoN && this.tGesto < 1.75 ? 1 : 0; this.gestoW += (conGesto - this.gestoW) * (1 - Math.exp(-9 * dt)); const gw = this.gestoW, gEsp = s > 0;
    this.espera += ((o.golpe || o.animo || rap > 0.6 ? 0 : 1) - this.espera) * (1 - Math.exp(-5 * dt)); const es = this.espera;
    const w = M.w, wT = w * (1 - enGolpe);

    let dx = 0, dy = 0, dz = 0, bajaExtra = 0, pega = 0;
    const tt = o.golpe && o.golpe !== 'saque' ? -o.falta! : o.t;
    if (o.golpe && o.punto) {
      const w = tt < 0 ? suave(-0.3, -0.01, tt) : 1 - suave(0.03, 0.3, tt);
      if (w > 0) {
        pega = o.golpe === 'saque' ? 0 : w; const p = aLocal(o.punto.x, o.punto.z, tmpA, o.punto.y).sub(tmpB.set(tx, ty, tz)), c0 = contacto(o.golpe, DULCE);
        dx = clamp(-p.x * s - c0[0], -0.55, 0.55) * w; dy = clamp(p.y - c0[1], -0.75, 0.7) * w; dz = clamp(p.z - c0[2], -0.5, 0.5) * w;
        bajaExtra = clamp(-dy * 0.52, -0.07, 0.28); agacha = clamp(-dy * (o.golpe === 'drive' && !o.lazo ? 46 : 34), 0, o.golpe === 'drive' && !o.lazo ? 23 : 15) * suave(-0.24, -0.06, tt) * suave(0.45, 0.15, tt) * (o.golpe === 'globoD' ? 0 : o.golpe === 'cortadoDrive' ? 0.6 : 1);
      }
    }
    bajaExtra += CORRE.baja * this.va2.length(); agacha += Math.min(24, this.hunde * ZANCADA.lomo);
    { const E = o.golpe && o.punto && !o.animo && EMPUJE[o.golpe] && o.golpe !== 'smash', falta = E ? contacto(o.golpe!, DULCE)[1] - o.punto!.y / k : 0, volea = E && /^volea/.test(o.golpe!), q = E ? Math.max(volea ? VOLEA.paso : 0, suave(ZANCADA.desde, ZANCADA.hasta, falta)) * suave(-0.45, -0.3, tt) * suave(0.2 - 0.06 * this.zanjaX, 0.03 - 0.04 * this.zanjaX, tt) * (1 - suave(4.5, 6, rap)) * (1 - this.desl) : 0;
      if (q > 0.01 && this.zanjaG < 0) { const x = rap > 0.6 ? o.vx : o.punto!.x - o.x, z = rap > 0.6 ? o.vz : o.punto!.z - o.z, n = Math.hypot(x, z) || 1; this.zanjaU.set(x / n, z / n); if (volea) this.zanjaU.addScaledVector(tmpV2.set(0, o.frente), VOLEA.red).normalize(); const ux = this.zanjaU.x * cy + this.zanjaU.y * sy, uz = -this.zanjaU.x * sy + this.zanjaU.y * cy, d = (this.tob[0].x - this.tob[1].x) * ux + (this.tob[0].z - this.tob[1].z) * uz + ZANCADA.lado * ux; this.zanjaG = volea ? ((EMPUJE[o.golpe!]!.atras > 0) === (s > 0) ? 0 : 1) : d > 0 ? 0 : 1; this.zanjaX = clamp((this.zanjaG ? ux : -ux) * 1.5, 0, 1); const va = orden.va, m = Math.max(rap, va && tt < 0 ? ((va.x - orden.x) * this.zanjaU.x + (va.z - orden.z) * this.zanjaU.y) / Math.max(0.15, -tt) : 0); this.zanjaP = 1 - suave(ZANCADA.lento[0], ZANCADA.lento[1], m); } else if (q <= 0.01 && this.zanja < 0.02) this.zanjaG = -1;
      const meta = q * this.zanjaP; this.zanja += (meta - this.zanja) * (1 - Math.exp(-(meta > this.zanja ? 16 : 14) * dt)); this.zanjaL.set(this.zanjaU.x * cy + this.zanjaU.y * sy, -this.zanjaU.x * sy + this.zanjaU.y * cy); const U = this.zanjaU, va = orden.va; this.zanjaD = tt < 0 ? clamp(Math.max(-(o.vx * U.x + o.vz * U.y) * tt, va ? (va.x - orden.x) * U.x + (va.z - orden.z) * U.y : 0) / k, 0, 1) : 0; }
    if (o.golpe === 'drive' && !o.lazo) agacha += 7 * suave(-0.24, -0.02, tt) * suave(0.8, 0.1, tt) * (1 - suave(1.5, 3, rap)) * suave(0.25, 0.02, (o.punto?.y ?? 1) - 1.05) * (1 - Math.min(1, agacha / 12));
    const incl = this.inclA = inclB + agacha;
    let vuelo = 0, carga = 0;
    if (o.salto >= 0 && o.salto < 0.62) {
      const t = o.salto; carga = 0.07 * Math.sin(clamp(t / 0.14, 0, 1) * Math.PI) + 0.1 * Math.sin(clamp((t - 0.34) / 0.28, 0, 1) * Math.PI);
      const u = clamp((t - 0.12) / 0.24, 0, 1); vuelo = 0.075 * 4 * u * (1 - u);
    }
    const E = o.golpe ? EMPUJE[o.golpe] : undefined, atrasE = E ? ((E.atras > 0) === (s > 0) ? 1 : 0) : 0; let estira = 0, asienta = 0, pasa = 0, abreE = 1, tijera = 0;
    if (E && o.punto) {
      const H = this.altoB, quieto = 1 - suave(1.4, 3, rap), firme = cierre ? 0.25 : 1;
      estira = E.sube * clamp(1 + 1.5 * H, 0.2, 1.3) * suave(-0.14, 0.08, tt) * suave(0.62, 0.28, tt) - E.carga * suave(-0.52, -0.28, tt) * suave(-0.04, -0.2, tt) * quieto;
      const alza = (o.golpe === 'smash' ? clamp(H + ESTIRA.salta, 0, ESTIRA.tope) : E.salto * (0.55 + 0.9 * suave(-0.05, 0.3, H)) * suave(-0.25, -0.05, H)) * quieto * firme, T = Math.sqrt((8 * Math.max(alza, 1e-4)) / 9.8), u = (tt + E.parte) / T;
      if (u > 0 && u < 1) vuelo += 4 * alza * u * (1 - u); else if (u >= 1) carga += 0.55 * alza * Math.sin(Math.PI * clamp((tt + E.parte - T) / 0.22, 0, 1));
      asienta = E.peso * suave(-0.3, 0.08, tt) * suave(0.75, 0.4, tt) * (1 - suave(1.8, 3.4, rap)); pasa = E.pasa * suave(0.05, 0.14, tt) * quieto * firme; abreE = 1 + EMPUJA.abre * clamp(-H, 0, 0.4) * suave(0.6, 0.3, tt); if (o.golpe === 'smash') tijera = suave(0.05, 0.13, alza);
    }
    const respira = hondo * 0.012 + sopla * 0.006 * (1 - suave(0.3, 1.5, rap)) + Math.sin(this.tiempo * 6.6) * 0.007 * (o.golpe || o.animo ? 0 : 1) * (1 - suave(0.3, 1.5, rap));

    const ladoR = s > 0 ? 1 : 0;
    const yawPie = this.yaw, lx = o.vx * cy + o.vz * sy;
    const locF = this.dirF.x * cy + this.dirF.y * sy, guiaF = Math.abs(locF) > 0.35 ? (locF > 0 ? 0 : 1) : 1 - ladoR;
    const deseo = (i: number, out: THREE.Vector3, adelanto: number) => {
      const e = i === ladoR ? 18 : 21, q = E && i === atrasE ? pasa : 0, d = -(pose[e] + ((i === ladoR ? 0.3 : -0.3) - pose[e]) * Math.min(1, q * 2)) * s * abreE, f = pose[e + 2] * abreE + q + (tijera ? tijera * (i === ladoR ? TIJERA.atras[2] * suave(-0.16, 0.18, tt) * suave(0.7, 0.45, tt) : TIJERA.guia[2] * suave(-0.12, 0.14, tt) * suave(0.6, 0.35, tt)) : 0);
      const X = d * Math.cos(yawPie) + f * Math.sin(yawPie), Z = -d * Math.sin(yawPie) + f * Math.cos(yawPie);
      const L = (i === guiaF ? 0.3 : -0.12) * br * k, x = X * k + o.vx * adelanto + this.dirF.x * L, z = Z * k + o.vz * adelanto + this.dirF.y * L, m = br > 0.05 ? Math.min(1, ((i === guiaF ? FRENA.alcance : Math.max(0.1, FRENA.alcance - FRENA.zanco * br)) * k) / (Math.hypot(x, z) || 1)) : 1; return out.set(o.x + x * m, 0, o.z + z * m);
    };
    this.piso = 0;
    if (!this.iniciada) for (let i = 0; i < 2; i++) { const p = this.pies[i]; deseo(i, p.pos, 0); p.de.copy(p.pos); p.u = 1; p.yaw = p.yaw0 = yawPie; }
    if (w > 0.6 || this.zanja > 0.4) for (let i = 0; i < 2; i++) {
      const p = this.pies[i], t = tmpB.copy(this.tob[i]); p.pos.set(o.x + (t.x * cy - t.z * sy) * k, 0, o.z + (t.x * sy + t.z * cy) * k); p.de.copy(p.pos); p.u = 1; p.yaw = p.yaw0 = yawPie; p.alto = 0; this.corria = true;
      if (t.y < 0.15 && this.tobY[i] >= 0.15) this.piso = rap; this.tobY[i] = t.y;
    } else {
      const F = this.dirF, delante = (i: number) => (this.pies[i].pos.x - o.x) * F.x + (this.pies[i].pos.z - o.z) * F.y;
      if (this.corria) {
        this.corria = false; const ad = delante(0) > delante(1) ? 0 : 1;
        for (let i = 0; i < 2; i++) if (this.tobY[i] > 0.15) { const p = this.pies[i]; p.u = 0; p.lleva = true; p.dur = i === ad ? 0.15 : 0.2; p.de.set(p.pos.x - o.x, 0, p.pos.z - o.z); this.ult = i; }
      }
      const arrastre = Math.abs(lx) > 0.7 && !(o.golpe && Math.abs(o.t) < 0.2), lead = arrastre ? 0.11 : 0.075, umbral = arrastre ? 0.12 : 0.1 + 0.115 * rap;
      const err = [0, 1].map((i) => deseo(i, tmpB, lead).distanceTo(this.pies[i].pos) + Math.abs(giroCorto(this.pies[i].yaw - yawPie)) * 0.12);
      const guia = lx > 0 ? 0 : 1, orden = arrastre ? (this.ult === guia ? [1 - guia, guia] : [guia, 1 - guia]) : err[0] > err[1] ? [0, 1] : [1, 0];
      for (const i of orden) {
        const p = this.pies[i], q = this.pies[1 - i];
        if (p.u >= 1 && !(M.sube && rap > 0.8 && para < -3 && br < 0.5) && err[i] > umbral && (q.u >= 1 || (rap > 1.8 && q.u > (delante(i) < -0.55 * k ? 0.3 : 0.62)))) { p.u = 0; p.lleva = false; p.de.copy(p.pos); p.yaw0 = p.yaw; p.dur = arrastre ? clamp(0.24 - rap * 0.022, 0.15, 0.22) : clamp(0.3 - rap * 0.008, 0.2, 0.3) * (rap < 1 ? 0.85 : 1); this.ult = i; }
      }
      for (let i = 0; i < 2; i++) {
        const p = this.pies[i];
        if (o.golpe === 'saque' && this.sube[i] > 0.004) { p.pos.lerp(deseo(i, tmpB, 0), 1 - Math.exp(-18 * suave(-0.01, 0.06, o.t) * dt)); p.de.copy(p.pos); p.u = 1; p.alto = 0; continue; }
        if (tijera && this.sube[i] > 0.004) { p.pos.lerp(deseo(i, tmpB, 0), 1 - Math.exp(-24 * dt)); p.de.copy(p.pos); p.u = 1; p.alto = 0; p.yaw0 = p.yaw += giroCorto(yawPie - p.yaw) * (1 - Math.exp(-14 * dt)); continue; }
        if (p.u < 1) {
          p.u = Math.min(1, p.u + dt / p.dur); if (p.u >= 1) this.piso = Math.max(rap, 0.5);
          const t = deseo(i, tmpB, lead + (1 - p.u) * p.dur), e = p.u * p.u * (3 - 2 * p.u);
          if (p.lleva) p.pos.set(o.x + p.de.x * (1 - e) + (t.x - o.x) * e, 0, o.z + p.de.z * (1 - e) + (t.z - o.z) * e); else p.pos.lerpVectors(p.de, t, e);
          p.alto = p.u >= 1 ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, p.u * 1.05))) * (arrastre ? 0.055 : 0.05 + 0.035 * rap);
          p.yaw = p.yaw0 + giroCorto(yawPie - p.yaw0) * e;
        }
      }
      if (!o.golpe) {
        const sep = (this.pies[0].pos.x - this.pies[1].pos.x) * cy + (this.pies[0].pos.z - this.pies[1].pos.z) * sy, falta = (0.24 + 0.1 * M.lateral) * k - sep;
        if (falta > 0) { const i = this.pies[0].u < 1 ? 0 : this.pies[1].u < 1 ? 1 : -1; if (i >= 0) { const g = i ? -falta : falta; this.pies[i].pos.x += g * cy; this.pies[i].pos.z += g * sy; } }
      }
    }

    this.avanza = suave(0.05, 0.5, o.vx * this.dirD.x + o.vz * this.dirD.y);
    if (de > 0.01 && this.avanza > 0) {
      const ux = this.dirD.x, uz = this.dirD.y;
      const e = suave(0.02, 0.85, de) * this.avanza, giroU = giroCorto(Math.atan2(ux, uz) - yawPie);
      const G = this.pasoG = Math.min(1, this.pasoG + dt / FRENA.paso), gE = G * G * (3 - 2 * G);
      for (let i = 0; i < 2; i++) {
        const p = this.pies[i], ad = i === this.guia, L = (ad ? 0.53 : -0.4) * k, a = 1 - Math.exp(-(ad ? 20 : 15) * dt) , sx = i ? -0.05 : 0.05;
        const X = o.x + ux * L + sx * cy * k, Z = o.z + uz * L + sx * sy * k;
        if (G < 1 && (ad || (p.pos.x - o.x) * ux + (p.pos.z - o.z) * uz > L)) {
          if (ad) { p.pos.set(o.x + this.deG.x * (1 - gE) + (X - o.x) * gE, 0, o.z + this.deG.y * (1 - gE) + (Z - o.z) * gE); p.alto = Math.sin(Math.PI * G) * FRENA.alza; p.yaw += giroCorto(yawPie + clamp(giroU, -1.2, 1.2) * 0.62 - p.yaw) * a; } else p.alto = 0;
          p.de.copy(p.pos); p.lleva = false; p.u = 1; continue;
        }
        p.pos.x += o.vx * dt * e + (X - p.pos.x) * a * e; p.pos.z += o.vz * dt * e + (Z - p.pos.z) * a * e; p.de.copy(p.pos); p.lleva = false; if (de > 0.4) p.u = 1; p.alto *= Math.exp(-20 * dt * e);
        p.yaw += giroCorto(yawPie + clamp(giroU, -1.2, 1.2) * (ad ? 0.62 : 0.3) - p.yaw) * a * e;
      }
    } else this.pasoG = 1; if (de <= 0.05 && pideD <= 0.02) this.guia = -1;

    const rebote = rap > 1.2 && w < 0.5 ? (this.pies[0].u < 1 && this.pies[1].u < 1 ? 0.02 : -0.02) : 0;
    let cadMeta = CAD - 0.025 * this.cansa - ((baja0 + bajaExtra) * (1 - 0.5 * de) + 0.2 * de + 0.07 * br * (1 - de)) - carga + vuelo + estira + respira + rebote;
    if (es > 0.01) cadMeta += vaiven(this.tiempo, vG).y * es * 0.6;
    if (w > 0) cadMeta += (M.alto - 0.02 + 0.045 * M.lateral - bajaExtra - cadMeta) * w * (1 - 0.6 * enGolpe); { const r = Math.min(this.P.rodI.y, this.P.rodD.y); this.hinca = clamp(this.hinca + (r < RODILLA ? (RODILLA - r) * 20 : -0.3) * dt, 0, 0.07); if (!this.iniciada) this.hinca = 0; cadMeta += this.hinca; const h = E && o.golpe !== 'smash' && !vuelo ? Math.max(0, ZANCADA.piso - cadMeta) * ZANCADA.sube * enGolpe : 0; this.hunde += (h - this.hunde) * (this.iniciada ? 1 - Math.exp(-40 * dt) : 1); cadMeta += this.hunde; }
    this.cadY += (cadMeta - this.cadY) * (1 - Math.exp(-(vuelo > 0 || enGolpe > 0.5 ? 60 : 22) * dt)); cadMeta = this.cadY;
    const cadP = tmpC.set(0, cadMeta, 0);
    const pI = aLocal(this.pies[0].pos.x, this.pies[0].pos.z, tmpD), pD = aLocal(this.pies[1].pos.x, this.pies[1].pos.z, tmpE);
    { const w = 0.35 * Math.max(0, 1 - rap / 2), c = this.centroE, f = this.iniciada ? 1 - Math.exp(-20 * dt) : 1; c.x += (clamp((pI.x + pD.x) / 2, -0.15, 0.15) * w - c.x) * f; c.y += (clamp((pI.z + pD.z) / 2, -0.2, 0.2) * w - c.y) * f; cadP.x += c.x; cadP.z += c.y; }
    const mE = this.mueveE.set(0, 0, 0), pE = this.pesoE, vE = this.pesoV; { const a = atrasE ? pI : pD, b = atrasE ? pD : pI, n = EMPUJA.frente, qx = asienta > 0 ? (clamp(a.x * n + b.x * (1 - n), -0.3, 0.3) - cadP.x) * asienta : 0, qz = asienta > 0 ? (clamp(a.z * n + b.z * (1 - n), -0.25, 0.3) - cadP.z) * asienta : 0, w0 = EMPUJA.cede, e = Math.exp(-w0 * dt), bx = vE.x + w0 * (pE.x - qx), bz = vE.y + w0 * (pE.y - qz);
      pE.set(qx + (pE.x - qx + bx * dt) * e, qz + (pE.y - qz + bz * dt) * e); vE.set((vE.x - bx * w0 * dt) * e, (vE.y - bz * w0 * dt) * e); cadP.x += pE.x; cadP.z += pE.y; if (E) mE.set(pE.x, (estira + vuelo) * EMPUJA.mano, pE.y).multiplyScalar(suave(0.01, 0.14, tt)); }
    if (o.golpe === 'saque') this.peso += (balanceo(o.t) + (o.t < -1.6 ? 0.018 * Math.sin(this.tiempo * 1.9) : 0) - this.peso) * (1 - Math.exp(-14 * dt)); else this.peso *= Math.exp(-7 * dt);
    cadP.z += this.peso;
    const uw = o.golpe ? unir(o.golpe, o.t, this.unM, o.lazo || cierre) : (this.unM.fill(0), 0), un = this.un, uo = this.unO, fu = Math.exp(-11 * dt); if (o.golpe !== this.unG || brinca) { this.unG = o.golpe; for (let i = 0; i < UNION; i++) uo[i] = un[i]; uo[UNION] = this.unW; for (let i = 0; i < UNION; i++) uo[i] -= this.unM[i]; uo[UNION] -= uw; } this.unW = uw + (uo[UNION] *= fu);
    for (let i = 0; i < UNION; i++) un[i] = this.unM[i] + (uo[i] *= fu); const viaja = 0.85 * (1 - suave(1.2, 3.5, rap)) * (1 - de), pesoX = -un[12] * s * viaja, pesoZ = un[13] * viaja; cadP.x += pesoX + this.aparta.x; cadP.z += pesoZ + this.aparta.z;
    if (es > 0.01) { cadP.x += vG.x * s * es * 0.7; cadP.z += vG.z * es * 0.7; }
    { let q = 0; if (estira > 0 && w < 0.7) for (let i = 0; i < 2; i++) { const u = this.pies[i].u, p = i ? pD : pI, m = REPOSO.musI[1] * (i ? -1 : 1), g = -cad * RAD * s, dh = Math.hypot(p.x - cadP.x - Math.cos(g) * m, p.z - cadP.z + Math.sin(g) * m), a = (LARGO.muslo + LARGO.pierna) * (i === atrasE ? 0.985 : 0.97); q = Math.max(q, cadP.y - vuelo - LARGO.tobillo - Math.sqrt(Math.max(0.2, a * a - dh * dh)) - (REPOSO.cadera[2] - REPOSO.musI[2]) - (i === atrasE ? 0.045 : 0) - (u < 1 ? 0.1 * Math.sin(Math.PI * Math.min(0.5, u)) : 0)); }
      q = Math.min(q, estira) * (1 - suave(0.4, 0.7, w)); const w0 = 24, e = Math.exp(-w0 * dt), b = this.sobraV + w0 * (this.sobraE - q); this.sobraE = q + (this.sobraE - q + b * dt) * e; this.sobraV = (this.sobraV - b * w0 * dt) * e; cadP.y -= this.sobraE; mE.y -= this.sobraE * EMPUJA.mano * suave(0.01, 0.14, tt); }
    const inclinar = (q: THREE.Quaternion, f: number, giro: number, curva = 0) => {
      e3.set((incl * RAD + ilz) * f + curva, 0, (-lado * RAD * s - ilx) * f);
      return q.setFromEuler(e3).multiply(qa.setFromAxisAngle(Y, giro));
    };
    const cadG = -cad * RAD * s, homG = -hom * RAD * s;
    inclinar(W.cadera, 0.5, cadG);
    inclinar(W.columna, 0.78, cadG * 0.55 + homG * 0.45 + this.acompana * 0.45, -0.07);
    inclinar(W.pecho, 1, homG + this.acompana, 0.07);
    { const a0 = rumbo(W.cadera), p0 = rumbo(W.pecho), S = this.giraM, mx = GIRA * dt; let dC = 0, dP = 0;
      if (w > 0.003) {
        const we = w * (1 - enGolpe * 0.75), m = FRENA.tuerce + (1 - w) * 3; let r = giroCorto(rumbo(M.W.cadera) - a0); if (we > 0.04 && Math.abs(r) > 2.4 && r * this.ladoC < 0 && Math.abs(this.ladoC) > 1.2) { const o = r - Math.sign(r) * Math.PI * 2; if (Math.abs(o) < 4) r = o; } this.ladoC = r;
        const rM = a0 + r, cerca = (q: THREE.Quaternion, c: number) => c + giroCorto(rumbo(q) - c), x = -r * (1 - we); porFrente(W.cadera, M.W.cadera, we, rM, a0); dC = r + clamp(x, -m, m); if (Math.abs(x) > m) W.cadera.premultiply(qa.setFromAxisAngle(Y, Math.sign(x) * m - x));
        const tr = wT * (1 - 0.55 * M.lateral); if (wT > 0.003) { porFrente(W.columna, M.W.columna, tr * 0.85, cerca(M.W.columna, rM), cerca(W.columna, a0)); porFrente(W.pecho, M.W.pecho, tr * 0.7, cerca(M.W.pecho, rM), cerca(W.pecho, a0)); dP = rumbo(W.pecho) - p0; }
      } else this.ladoC = 0;
      if (this.iniciada) { S.x = giroCorto(S.x + clamp(giroCorto(dC - S.x), -mx, mx)); S.y = giroCorto(S.y + clamp(giroCorto(dP - S.y), -mx, mx)); } else S.set(giroCorto(dC), giroCorto(dP)); W.cadera.premultiply(qa.setFromAxisAngle(Y, S.x - dC)); W.pecho.premultiply(qa.setFromAxisAngle(Y, S.y - dP)); { const x = giroCorto(rumbo(W.pecho) - rumbo(W.cadera)), q = Math.abs(x) - TALLE; if (q > 0) W.cadera.premultiply(qa.setFromAxisAngle(Y, Math.sign(x) * q)); }
      if (w > 0.003 || Math.abs(S.x) + Math.abs(S.y) > 0.01) { const c = rumbo(W.cadera), p = rumbo(W.pecho), l = rumbo(W.columna), t = Math.min(1, w * 1.5), g = giroCorto(p - c) * 0.5; W.columna.premultiply(qa.setFromAxisAngle(Y, giroCorto(c + g - l) * Math.max(t, suave(0, 0.3, Math.abs(S.x) + Math.abs(S.y))))); } }
    for (const n of ['columna', 'pecho'] as Hueso[]) { if (es > 0.01 && gesto('espera', n, this.tiempo, s < 0, qa, true)) W[n].slerp(qa, es * 0.3); if (gw > 0.01 && gesto(this.gestoN, n, this.tGesto, gEsp, qa)) W[n].slerp(qa, gw * 0.7); }
    h.cadera.position.copy(cadP);
    const pos = this.P;
    pos.cadera.copy(cadP);
    const baja = (x: Hueso, p: Hueso) => { const a = REPOSO[x], b = REPOSO[p]; return pos[x].set(a[1] - b[1], a[2] - b[2], a[3] - b[3]).applyQuaternion(W[p]).add(pos[p]); };
    baja('columna', 'cadera'); baja('pecho', 'columna'); baja('cuello', 'pecho'); baja('homI', 'pecho'); baja('homD', 'pecho'); for (const l of ['I', 'D'] as const) { const j = (l === 'D') === s > 0 ? 6 : 9; pos[`hom${l}`].add(this.corrido[l].set(-un[j] * s, un[j + 1], un[j + 2]).clampLength(0, 0.05).add(tmpK.set(0, 0.018 * suave(0.1, 0.45, pose[j === 6 ? 6 : 15] - 1.49), 0)).applyQuaternion(W.pecho).add(this.cede2[l])); } baja('musI', 'cadera'); baja('musD', 'cadera');

    const L = (i: number, out: THREE.Vector3) => out.set(-pose[i] * s, pose[i + 1], pose[i + 2]);
    const libre = 1 - enGolpe;
    const mano = L(5, tmpF); mano.x += pesoX + tx; mano.y += ty; mano.z += pesoZ + tz; mano.x -= dx * s; mano.y += dy; mano.z += dz; mano.add(mE);
    const alto = cadMeta - (CAD - baja0); if (!(o.golpe && o.punto && Math.abs(o.t) < 0.3)) mano.y += alto * libre;
    const giroP = wT > 0.003 || Math.abs(this.giraM.y) > 1e-3 ? Math.atan2(vz.set(0, 0, 1).applyQuaternion(W.pecho).x, vz.z) - homG : 0, bra = suave(2.6, 4.6, rap) * wT * 0.55 * (1 - M.lateral) * (1 - 0.75 * this.vuelve);
    const conPecho = (v: THREE.Vector3) => v.applyAxisAngle(Y, giroCorto(giroP));
    const braceo = (l: 'I' | 'D') => tmpJ.set(0, -LARGO.brazo, 0).applyQuaternion(M.W[`hom${l}`]).add(vx.set(0, -LARGO.antebrazo - LARGO.puno, 0).applyQuaternion(M.W[`cod${l}`])).add(pos[`hom${l}`]);
    conPecho(mano); if (bra > 0) mano.lerp(braceo(s > 0 ? 'D' : 'I'), bra);
    const eje = conPecho(L(8, tmpG).normalize()), cara = conPecho(L(11, tmpH)), eje0 = tmpL.copy(eje);
    if (o.golpe && dy < -0.05) eje.y -= (clamp(-dy * 0.5, 0, 0.4) + this.hunde * ZANCADA.punta) * (o.golpe === 'saque' ? 0 : 1), eje.normalize();
    const punta = mano.y + eje.y * 0.62; if (punta < 0.06) { eje.y += (0.06 - punta) / 0.62; eje.normalize(); }
    const R = s > 0 ? 'D' : 'I', O = s > 0 ? 'I' : 'D';
    if (pega > 0) mano.addScaledVector(eje0.sub(eje), DULCE * pega);
    { const d = tmpK.copy(mano).sub(pos[`hom${R}`]), n = d.length(), t = this.jala; d.multiplyScalar(Math.max(0, 1 - CORRE.brazo / n) * pega).clampLength(0, 0.3); d.y = Math.max(d.y * Math.min(1, 0.4 + 8 * this.hunde), Math.min(0.4 * d.y, 0.52 - cadP.y)); if (pega > 0 && o.golpe && ALCANCE[o.golpe]) this.alejar(d, tmpI.copy(mano).sub(pos[`hom${R}`]), ALCANCE[o.golpe]!.largo - 0.015, suave(-0.11, -0.03, tt) * suave(0.15, 0.03, tt), cadP.y); t.lerp(d, 1 - Math.exp(-CORRE.jala * dt));
      if (t.lengthSq() > 1e-8) { cadP.add(t); for (const x of TRONCO) pos[x].add(t); h.cadera.position.copy(cadP); } }
    { const g = o.golpe ? SALE[o.golpe] : undefined; if (g && o.t > 0) { // recién pegada la pelota el brazo sigue estirado y se va soltando de a poco
      const [c0, c1, t0, t1] = g, cod = (c0 + (c1 - c0) * suave(t0, t1, o.t)) * RAD, a = LARGO.brazo, b = LARGO.antebrazo, min = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(cod)) + LARGO.puno * 0.8, d = tmpK.copy(mano).sub(pos[`hom${R}`]), n = d.length(), x = (min - n) * suave(0, 0.05, o.t); if (x > 0 && n > 0.05) mano.addScaledVector(d, x / n); } }
    const fuera = o.golpe ? suave(0.02, 0.09, Math.abs(o.t)) : 1; this.libreImp = fuera;
    for (let v = 0; v < 5 && fuera > 0; v++) {
      if (hundido(this, mano, 0.075, tmpK)) mano.addScaledVector(tmpK, fuera);
      this.rodear(R, mano, fuera * 0.5);
      for (const u of [0.12, 0.24, 0.34, 0.44, 0.54]) { tmpL.copy(mano).addScaledVector(eje, u);
        if (hundido(this, tmpL, u > 0.3 ? 0.13 : 0.03, tmpK)) { mano.addScaledVector(tmpK, 0.35 * fuera); eje.addScaledVector(tmpK, (0.55 * fuera) / u).normalize(); }
        const c = tmpK.copy(tmpL).sub(this.P.cabeza), l = c.length(), r = u > 0.3 ? 0.21 : 0.15; if (this.iniciada && l < r && l > 1e-3) eje.addScaledVector(c, (((r - l) / l) * 0.7 * fuera) / u).normalize(); }
    }
    if (this.iniciada) { const an = tmpK.set(0, -1, 0).applyQuaternion(W[`cod${R}`]), ang = an.angleTo(eje), libreI = o.golpe ? 1 - suave(0.09, 0.03, Math.abs(o.t)) : 1;
      if (ang > ATRAS && libreI > 0) { const ejeR = tmpL.crossVectors(an, eje); if (ejeR.lengthSq() < 0.02) ejeR.addScaledVector(this.tope, 0.3); ejeR.normalize(); this.tope.copy(ejeR); eje.applyAxisAngle(ejeR, -(ang - ATRAS) * libreI); } }
    const alto0 = o.golpe === 'saque' || o.golpe === 'smash' ? 0.25 : 0, veloz = 200 * (o.golpe ? suave(-0.26 - alto0, -0.18 - alto0, o.t) * suave(0.3, 0.2, o.t) : 0);
    if (this.iniciada) { const g = this.ejeAnt.angleTo(eje), top = (24 + veloz) * dt; if (g > top) { tmpK.crossVectors(this.ejeAnt, eje); if (tmpK.lengthSq() > 1e-6) eje.copy(this.ejeAnt).applyAxisAngle(tmpK.normalize(), top); } } this.ejeAnt.copy(eje);
    tmpK.copy(cara).addScaledVector(eje, -cara.dot(eje)); if (tmpK.lengthSq() > 1e-6) { tmpK.normalize(); const c0 = this.caraAnt.addScaledVector(eje, -this.caraAnt.dot(eje));
      if (this.iniciada && c0.lengthSq() > 0.05) { c0.normalize(); const g = Math.atan2(tmpL.crossVectors(c0, tmpK).dot(eje), c0.dot(tmpK)), top = (22 + veloz) * dt; if (Math.abs(g) > top) tmpK.copy(c0).applyAxisAngle(eje, Math.sign(g) * top); }
      cara.copy(tmpK); this.caraAnt.copy(tmpK); }
    const metaA = AGARRE[o.golpe ?? 'drive'], pasoA = clamp(giroCorto(metaA - this.agarre), -11 * dt, 11 * dt); this.agarre = this.iniciada ? this.agarre + pasoA : metaA;
    this.techo += ((o.golpe === 'saque' || o.golpe === 'smash' || (o.lazo && o.golpe && o.t > 0) ? 9 : -0.03) - this.techo) * (1 - Math.exp(-(o.golpe === 'saque' || o.golpe === 'smash' ? 30 : 12) * dt)); if (!this.iniciada && !o.golpe) this.techo = -0.03;
    this.armaS = o.golpe === 'saque' ? 0.9 * suave(-0.95, -0.72, o.t) * suave(-0.08, -0.2, o.t) : 0;
    this.giroMax = o.golpe === 'saque' || o.golpe === 'smash' ? 40 : 16;
    if (this.iniciada && pose[17] > 0.5) { const d = tmpK.copy(mano).addScaledVector(eje, this.altoAgarre).sub(pos[`hom${O}`]), n = d.length(), x = n - (LARGO.brazo + LARGO.antebrazo) * 0.99 - LARGO.puno * 0.86; if (x > 0) mano.addScaledVector(d, (-Math.min(x, 0.2) / n) * suave(0.5, 0.9, pose[17]) * suave(0, 0.05, Math.abs(o.golpe ? o.t : 1))); } // a dos manos la raqueta no se aleja más de lo que alcanza la otra
    this.segundo = undefined; if (this.iniciada) this.nuca.set(0, 0.13, 0.02).applyQuaternion(W.cabeza).add(this.P.cabeza); else this.nuca.set(0, 9, 0);
    const manoR = this.brazo(R, mano, -s, eje, 1, cara, this.agarre * s);
    this.raqueta.grupo.position.copy(manoR);
    { const hueco = tmpK.set(0, -Math.sin(0.38), Math.cos(0.38)).applyQuaternion(W[`man${R}`]), a = hueco.angleTo(eje), sobra = (a - 35 * RAD) * (o.golpe ? suave(0.03, 0.09, Math.abs(o.t)) : 1);
      if (this.iniciada && sobra > 0) { tmpL.crossVectors(eje, hueco); if (tmpL.lengthSq() > 1e-6) eje.applyAxisAngle(tmpL.normalize(), sobra); } }
    vy.copy(eje); vz.copy(cara).addScaledVector(vy, -cara.dot(vy));
    if (vz.lengthSq() < 1e-4) vz.set(0, 0, 1).addScaledVector(vy, -vy.z);
    vz.normalize();
    this.vuelta = giroCorto((this.palma[R] ?? 0) - this.agarre * s); const media = Math.atan(Math.tan(this.vuelta)) * (o.golpe ? suave(0.0, 0.07, Math.abs(o.t)) : 1); vz.applyAxisAngle(vy, media);
    vx.crossVectors(vy, vz); this.raqueta.grupo.quaternion.setFromRotationMatrix(m4.makeBasis(vx, vy, vz));
    this.altoAgarre += ((o.golpe === 'reves2' ? 0.088 : 0.25) - this.altoAgarre) * (1 - Math.exp(-14 * dt));
    const otra = L(14, tmpI); otra.x += pesoX + tx; otra.z += pesoZ + tz; otra.y += alto * libre + ty; otra.add(mE); conPecho(otra); if (bra > 0) otra.lerp(braceo(s > 0 ? 'I' : 'D'), bra);
    if (o.golpe && o.golpe !== 'saque' && o.golpe !== 'smash') { const c = enGolpe * (1 - bra) * LIBRE.sigue; otra.y -= Math.max(0, REPOSO.homI[2] - REPOSO.cadera[2] + CAD - baja0 - LIBRE.margen - pos[`hom${O}`].y) * c; otra.add(vx.set(0, 0, LIBRE.lomo * Math.sin(agacha * RAD) * c)); }
    const ag = clamp(pose[17], 0, 1) * (1 - suave(0.12, 0.45, bra));
    otra.lerp(tmpJ.copy(manoR).addScaledVector(eje, this.altoAgarre), ag);
    if (gw > 0.01 && gesto(this.gestoN, `hom${O}`, this.tGesto, gEsp, qa)) {
      tmpJ.set(0, -LARGO.brazo, 0).applyQuaternion(qa).add(pos[`hom${O}`]); gesto(this.gestoN, `cod${O}`, this.tGesto, gEsp, qa); otra.lerp(tmpJ.add(vx.set(0, -LARGO.antebrazo - LARGO.puno, 0).applyQuaternion(qa)), gw);
    }
    this.c.abre.set(s > 0 ? 1 - suave(0.4, 0.9, ag) : 0, s > 0 ? 0 : 1 - suave(0.4, 0.9, ag));
    if (ge?.puno) this.c.abre.set(0, 0);
    this.c.aprieta.set(this.fuerzaB.I, this.fuerzaB.D);
    if (ag < 0.98) for (let v = 0; v < 3; v++) { if (hundido(this, otra, 0.075, tmpJ)) otra.addScaledVector(tmpJ, 1 - ag); this.rodear(O, otra, 1 - ag);
      const o = this.tramos[R]; for (let k = 0; k < 2; k++) { seg.set(o[k], o[k + 1]); seg.closestPointToPoint(otra, true, tmpJ); tmpL.copy(otra).sub(tmpJ); const q = tmpL.length(); if (q < 0.12 && q > 1e-4) otra.addScaledVector(tmpL, ((0.12 - q) / q) * (1 - ag)); } }
    this.segundo = O;
    const mL = this.brazo(O, otra, s, ag > 0.5 ? eje : vz.set(0, 1, 0.3), suave(0.4, 0.9, ag), cara, -s * AGARRE_DOS + this.vuelta);
    this.apartar(!!o.golpe);
    raiz.updateMatrixWorld(true); {
      const d = tmpJ.set(0, -1, 0).applyQuaternion(W[`cod${O}`]), cae = suave(0.6, 0.95, -d.y), b = bt.w; this.manoLibre.copy(mL).addScaledVector(d, 0.05 * cae * (1 - b)); this.manoLibre.y += 0.045 * (1 - cae) * (1 - b) - 0.04 * b; raiz.localToWorld(this.manoLibre); if (bt.bola > 0) this.manoLibre.y = bt.bola * k; }
    this.puntaRaqueta.copy(manoR).addScaledVector(eje, DULCE); raiz.localToWorld(this.puntaRaqueta);

    const topeP = o.golpe === 'saque' || o.golpe === 'smash' || o.golpe === 'willy' || o.animo || o.gesto || ge ? 9 : 0.1 + 0.5 * suave(1.3, 3.6, rap);
    this.topePie = topeP > 1 ? 9 : this.topePie > 1 ? 0.6 : this.topePie + (topeP - this.topePie) * (1 - Math.exp(-16 * dt));
    for (let i = 0; i < 2; i++) { const atras = (cad > 0) === (i === ladoR); this.pivote[i] += (cadG * (atras ? 0.8 : 0.55) - this.pivote[i]) * (1 - Math.exp(-20 * dt)); }
    const suelta = o.golpe === 'drive' || o.golpe === 'reves2' ? suave(-0.12, 0.12, o.t) * (1 - suave(0.3, 0.55, o.t)) : o.golpe === 'reves1' ? 1.35 * suave(-0.06, 0.16, o.t) * (1 - suave(0.46, 0.68, o.t)) : 0;
    if (o.golpe && suelta > 0) this.talonPie = (o.golpe === 'drive') === (ladoR === 1) ? 1 : 0;
    this.talon += (suelta * 0.6 - this.talon) * (1 - Math.exp(-16 * dt)); this.cadG = Math.atan2(vz.set(0, 0, 1).applyQuaternion(W.cadera).x, vz.z);
    { const t = o.golpe === 'saque' ? o.t : 9; this.empuja = 0.62 * suave(-0.17, -0.09, t) * suave(0.2, 0.08, t); this.sube[1 - ladoR] = 0.135 * suave(-0.1, 0.0, t) * suave(0.21, 0.07, t); this.sube[ladoR] = (0.16 * suave(-0.11, 0.0, t) + 0.24 * suave(0.03, 0.24, t)) * suave(0.62, 0.3, t);
      if (tijera) for (const [i, z] of [[ladoR, TIJERA.atras], [1 - ladoR, TIJERA.guia]] as [number, number[]][]) this.sube[i] = tijera * z[3] * suave(z[0], z[0] + 0.15, tt) * suave(z[1], z[1] - 0.17, tt); }
    this.pierna('I', 0, 1, vuelo); this.pierna('D', 1, -1, vuelo);
    this.velW.set(o.vx, o.vz);
    raiz.updateMatrixWorld(true); this.plantar(rap, de, vuelo, dt); this.doblar('I', 0); this.doblar('D', 1);

    const fija = o.golpe && o.punto ? (tt < 0 ? suave(-0.17, -0.05, tt) : o.golpe === 'reves1' ? suave(0.36, 0.14, tt) : suave(0.1, 0.03, tt)) : 0, M0 = o.mira, P0 = o.punto ?? M0;
    const ojo = aLocal(M0.x + (P0.x - M0.x) * fija, M0.z + (P0.z - M0.z) * fija, tmpA, M0.y + (P0.y - M0.y) * fija).sub(baja('cabeza', 'cuello').setY(cadMeta + 0.76)), lh = Math.hypot(ojo.x, ojo.z);
    const lejosY = giroCorto(Math.atan2(ojo.x, ojo.z + (o.golpe ? 0 : Math.max(0, 0.9 - lh))) - homG), atras = o.golpe ? 1 : 1 - suave(2.1, 2.9, Math.abs(lejosY)), gira = clamp(lejosY, -1.25, 1.25) * atras;
    this.acompana += ((o.golpe ? 0 : clamp(gira - Math.sign(gira) * Math.min(0.55, Math.abs(gira)), -0.4, 0.4)) - this.acompana) * (1 - Math.exp(-(o.golpe ? 9 : 4) * dt));
    const gy = gira + homG, gx = clamp(-Math.atan2(ojo.y, Math.max(lh, 0.3)), -0.8, 0.6) * (0.35 + 0.65 * atras);
    const mv = this.mirada; if (!this.iniciada) { mv[0] = gy; mv[1] = gx; mv[2] = mv[3] = 0; }
    for (let i = 0; i < 2; i++) { const w = i ? 13 : 14, x = i ? gx : gy; mv[i + 2] = clamp((mv[i + 2] + w * w * (x - mv[i]) * dt) / (1 + 2 * w * dt), -8.5, 8.5); mv[i] += mv[i + 2] * dt; }
    e3.set(mv[1], mv[0], 0, 'YXZ'); this.miraQ.setFromEuler(e3); e3.order = 'XYZ'; this.cuello += ((o.golpe ? CUELLO : 0.95) - this.cuello) * (1 - Math.exp(-6 * dt));
    qa.copy(W.pecho).invert().multiply(this.miraQ); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w);
    const giroC = clamp(2 * Math.atan2(qa.y, qa.w), -this.cuello, this.cuello); vy.copy(Y).applyQuaternion(qa); const doblez = Math.acos(clamp(vy.y, -1, 1)), dl = Math.hypot(vy.x, vy.z) || 1, ux = vy.x / dl, uz = vy.z / dl;
    const tope = 1 / Math.hypot(ux / 0.42, uz / (uz < 0 ? (o.golpe === 'smash' ? 0.68 : 0.56) : 0.75)), dob = doblez > tope * 0.6 ? tope * (0.6 + 0.4 * Math.tanh((doblez / tope - 0.6) / 0.4)) : doblez;
    this.miraQ.copy(W.pecho).multiply(qa.setFromAxisAngle(vz.set(uz, 0, -ux), dob)).multiply(qb.setFromAxisAngle(Y, giroC));
    W.cabeza.copy(this.miraQ); W.cuello.copy(W.pecho).slerp(this.miraQ, 0.5);

    { const T = this.ropa, w = 17, z = 0.42, gx = Math.atan2(vz.set(0, 0, 1).applyQuaternion(W.columna).x, vz.z) + this.yaw, meta4 = [o.x + (this.P.cadera.x * cy - this.P.cadera.z * sy) * k, this.P.cadera.y * k, o.z + (this.P.cadera.x * sy + this.P.cadera.z * cy) * k, 0];
      if (!this.iniciada) { T.fill(0); meta4.forEach((x, i) => { T[i] = x; }); T[3] = T[8] = gx; }
      T[8] += giroCorto(gx - T[8]); meta4[3] = T[8]; const n = Math.ceil(dt / 0.009), q = dt / n;
      for (let i = 0; i < 4; i++) { const v = i === 0 ? o.vx : i === 2 ? o.vz : 0; for (let j = 0; j < n; j++) { T[i + 4] += (w * w * (meta4[i] - T[i]) - 2 * z * w * (T[i + 4] - v * 0.8)) * q; T[i] += T[i + 4] * q; } }
      const lx = (T[0] - meta4[0]) / k, ly = (T[1] - meta4[1]) / k, lz = (T[2] - meta4[2]) / k, m = Math.hypot(lx, ly, lz), c = m > 1e-5 ? (0.045 * Math.tanh(m / 0.045)) / m : 0;
      vx.set((lx * cy + lz * sy) * c, ly * c * 0.7, (-lx * sy + lz * cy) * c).applyQuaternion(qa.copy(W.columna).invert()); const al = Math.sin(this.tiempo * 19) * 0.0012 * Math.min(4, rap);
      this.c.mueve.set(vx.x + al, vx.y, vx.z + al * 0.6, 0.3 * Math.tanh((T[3] - meta4[3]) / 0.3)); }

    for (const n of HUESOS) { const p = REPOSO[n][0]; h[n].quaternion.copy(W[n]); if (p) h[n].quaternion.premultiply(qa.copy(W[p]).invert()); }
    this.c.punta.forEach((b, i) => { const n = i ? 'pieD' : 'pieI', cae = Math.asin(clamp(-vz.set(0, 0, 1).applyQuaternion(W[n]).y, -1, 1)), y = vy.set(0, -LARGO.tobillo, PUNTERA.z - REPOSO[n][3]).applyQuaternion(W[n]).y + this.P[n].y, d = clamp(cae - Math.asin(clamp(y / PUNTERA.largo, -1, 1)), 0, 1.1); this.dedos[i] += (d - this.dedos[i]) * (this.iniciada ? 1 - Math.exp(-45 * dt) : 1); b.rotation.x = -this.dedos[i]; });
    raiz.updateMatrixWorld(true);
    this.capsulas();
    this.iniciada = true;
  }
  readonly P = Object.fromEntries(HUESOS.map((n) => [n, new V3()])) as Record<Hueso, THREE.Vector3>;

  private brazo(l: 'I' | 'D', meta: THREE.Vector3, sx: number, eje: THREE.Vector3, toma: number, cara: THREE.Vector3, agarre: number) {
    const hom = this.P[`hom${l}`], a = LARGO.brazo, b = LARGO.antebrazo;
    const r = REPOSO[`hom${l}`], p = REPOSO.pecho; this.c.h[`hom${l}`].position.set(r[1] - p[1], r[2] - p[2], r[3] - p[3]).add(rA.copy(this.corrido[l]).applyQuaternion(qa.copy(this.W.pecho).invert()));
    const d = bA.copy(meta).sub(hom), sube = suave(-0.1, 0.35, meta.y - hom.y), max = (a + b) * (l === this.segundo && toma > 0.5 ? 0.998 : toma > 0.98 ? 0.998 - 0.006 * this.libreImp : 0.992); let n = 1; // al pegar el brazo llega casi recto (173 grados)
    const polo0 = bB.set(sx * (0.45 + sube * 1.1), -1 + sube * 0.7, -0.45 + sube * 0.1).applyQuaternion(qa.copy(this.W.pecho).slerp(qb.identity(), 0.3)), polo = bJ;
    { const j = (l === 'D') === this.s > 0 ? 0 : 3, un = this.un, m = Math.hypot(un[j], un[j + 1], un[j + 2]), c = this.unW * suave(0.025, 0.09, m); if (c > 0.01) { rC.set(0, 0, 1).applyQuaternion(this.W.pecho); polo0.normalize().lerp(rA.set((-un[j] * this.s) / m, un[j + 1] / m, un[j + 2] / m).applyAxisAngle(Y, Math.atan2(rC.x, rC.z)), c); } }
    if (this.armaS > 0.01 && (l === 'D') === this.s > 0) polo0.normalize().lerp(rA.set(sx, 0.05, -0.45).normalize().applyQuaternion(this.W.pecho), this.armaS);
    const e1 = bL.copy(cara).addScaledVector(eje, -cara.dot(eje)); if (e1.lengthSq() < 1e-6) e1.set(eje.z, 0, -eje.x); e1.normalize(); const e2 = bM.crossVectors(eje, e1), zm = bN; let giroM = this.palma[l] ?? NaN;
    polo0.applyAxisAngle(rA.copy(d).normalize(), this.cede[l] * toma);
    const apuro = this.despejar(l, meta = bQ.copy(meta), polo0, toma > 0.98 ? this.libreImp : toma > 0.5 ? 0 : 1);
    const u = bE, f = bF, hd = bK.copy(this.dirM[l] ?? d).normalize(), codo = bC; bP.set(0, 0, 0);
    for (let v = 0; v < 8; v++) {
      d.copy(meta).addScaledVector(hd, -LARGO.puno).sub(bP).sub(hom); n = d.length();
      if (v === 1 && n > max) { hom.addScaledVector(d, Math.min(l === this.segundo && toma > 0.5 ? 0.06 : 0.07 - 0.035 * ((l === 'D') === this.s > 0 ? this.libreImp : 1), n - max) / n); this.c.h[`hom${l}`].position.copy(rA.copy(hom).sub(this.P.pecho).applyQuaternion(qa.copy(this.W.pecho).invert())); d.copy(meta).addScaledVector(hd, -LARGO.puno).sub(bP).sub(hom); n = d.length(); }
      n = clamp(n, PLEGADO, max); d.normalize();
      polo.copy(polo0).addScaledVector(d, -polo0.dot(d)).normalize(); if (this.frentes[`polo${l}`] && v < 7) { rA.copy(this.frentes[`polo${l}`]); rA.addScaledVector(d, -rA.dot(d)); if (rA.lengthSq() > 1e-4) polo.copy(rA.normalize()); } else { const techo = (this.armaS > 0 && (l === 'D') === this.s > 0 ? Math.min(this.techo, 0.45 - 0.5 * this.armaS) : this.techo) + 0.35 * Math.max(0, meta.y - hom.y); this.bajarCodo(l, d, n, polo, techo, sx); polo.copy(this.limitar(`polo${l}`, d, polo, Math.min(48, 14 + 26 * suave(0.93, 0.99, n / max) + 40 * apuro))); this.codoLibre(l, d, n, polo, sx, techo); }
      const x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x));
      codo.copy(hom).addScaledVector(d, x).addScaledVector(polo, y); bD.copy(hom).addScaledVector(d, n);
      u.copy(codo).sub(hom).normalize(); f.copy(bD).sub(codo).normalize(); if (v === 7) break; { const w = toma > 0.98 ? this.libreImp : 1 - toma, q = v && w > 0 ? -u.dot(rC.set(0, 0, 1).applyQuaternion(this.W.pecho)) - (ATRAS_ALTO + (ATRAS_MAX - ATRAS_ALTO) * suave(-0.6, -0.95, u.dot(vG.set(0, 1, 0).applyQuaternion(this.W.pecho)))) : 0; if (q > 0) meta.addScaledVector(rC, q * a * 1.3 * w); }
      const antes = bO.copy(hd); hd.copy(f);
      if (toma > 0) {
        const p1 = f.dot(e1), p2 = f.dot(e2), sen = Math.hypot(p1, p2), ang = Math.atan2(p2, p1), g0 = this.palma[l], corto = giroCorto(ang - agarre), sigue = g0 === undefined ? corto : giroCorto(g0 - agarre) + giroCorto(ang - g0), dif = Math.abs(sigue) < Math.PI + 0.6 ? sigue : corto, meta1 = agarre + Math.sign(dif) * Math.max(0, Math.abs(dif) - CEDE);
        giroM = g0 === undefined ? meta1 : g0 + clamp(giroCorto(meta1 - g0), -1, 1) * Math.min(1, AFLOJA * this.paso * suave(0.1, 0.7, sen));
        hd.copy(eje).multiplyScalar(Math.sin(DIAG)).addScaledVector(e1, Math.cos(DIAG) * Math.cos(giroM)).addScaledVector(e2, Math.cos(DIAG) * Math.sin(giroM));
        zm.copy(eje).addScaledVector(hd, -eje.dot(hd)).normalize();
        const doblez = f.angleTo(hd), sobra = 1 - (1 - Math.max(0, doblez - MUNECA) / Math.max(doblez, 1e-4)) * toma;
        if (sobra > 1e-4 && doblez > 1e-4) { rA.crossVectors(hd, f).normalize(); hd.applyAxisAngle(rA, doblez * sobra); zm.applyAxisAngle(rA, doblez * sobra); }
        if (v < 6) hd.lerp(antes, 0.35).normalize();
        bP.copy(zm).cross(hd).normalize().multiplyScalar(-sx * PALMA * toma);
      }
    }
    (this.dirM[l] ??= new V3()).copy(hd); if (toma > 0) this.palma[l] = giroM; else delete this.palma[l];
    const fin = bD.addScaledVector(hd, LARGO.puno).add(bP);
    const plano = bG.copy(f).addScaledVector(u, -f.dot(u)); if (plano.lengthSq() < 1e-4) plano.copy(polo).negate();
    this.rodar(`hom${l}`, u, plano);
    const plano2 = bG.copy(u).addScaledVector(f, -u.dot(f)).negate(); if (plano2.lengthSq() < 1e-4) plano2.copy(polo).negate();
    const e = rA.copy(f).negate(); plano2.addScaledVector(e, -plano2.dot(e)).normalize();
    if (toma > 0) {
      zm.applyQuaternion(qa.setFromUnitVectors(hd, f)); let g = Math.atan2(rC.crossVectors(plano2, zm).dot(e), plano2.dot(zm)); const ga = this.torsion[l]; if (ga !== undefined) g = ga + giroCorto(g - ga); if (Math.abs(g) > 3.6) g = giroCorto(g); this.torsion[l] = g;
      const recto = suave(0.92, 0.985, n / max), tieso = 1.3 + 1.2 * recto;
      this.cede[l] += (clamp(-Math.sign(g) * Math.max(0, Math.abs(g + this.cede[l]) - 1.2), -tieso, tieso) - this.cede[l]) * (1 - Math.exp(-(14 + 20 * recto) * this.paso));
      orientar(this.W[`cod${l}`], f, this.limitar(`cod${l}`, rA.copy(f).negate(), bG.copy(plano2).applyAxisAngle(rA, g * 0.74), 45)); zm.applyQuaternion(qa.setFromUnitVectors(f, hd));
      if (toma > 0.98) { orientar(this.W[`man${l}`], hd, zm); this.frentes[`man${l}`] = (this.frentes[`man${l}`] ?? new V3()).copy(zm); } else this.rodar(`man${l}`, hd, zm);
    } else {
      delete this.torsion[l]; this.cede[l] *= Math.exp(-8 * this.paso);
      let g = Math.atan2(rC.crossVectors(plano2, eje).dot(e), plano2.dot(eje)); if (Math.abs(g) > 2.1) g = Math.sign(g) * 2.1 * (Math.PI - Math.abs(g)) / (Math.PI - 2.1);
      this.rodar(`cod${l}`, f, bG.copy(plano2).applyAxisAngle(rA.copy(f).negate(), g * 0.5)); this.rodar(`man${l}`, f, bI.copy(plano2).applyAxisAngle(rA.copy(f).negate(), g));
    }
    const rel = qa.copy(this.W[`cod${l}`]).invert().multiply(this.W[`man${l}`]), ra = this.relM[l];
    if (ra) { const an = ra.angleTo(rel), mx = 62 * this.paso; if (an > mx) { rel.copy(qb.copy(ra).slerp(rel, mx / an)); this.W[`man${l}`].copy(this.W[`cod${l}`]).multiply(rel); } ra.copy(rel); } else this.relM[l] = rel.clone();
    return this.fin[l === 'D' ? 1 : 0].copy(fin);
  }
  private bajarCodo(l: 'I' | 'D', d: THREE.Vector3, n: number, polo: THREE.Vector3, techo: number, sx: number) {
    const a = LARGO.brazo, b = LARGO.antebrazo, x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x)), alto = Math.sqrt(Math.max(1e-6, 1 - d.y * d.y)); if (y < 0.02 || alto < 0.15 || d.y * x + polo.y * y <= techo) return;
    const cs = clamp((techo - d.y * x) / y / alto, -1, 1), A = rB.set(0, 1, 0).addScaledVector(d, -d.y).multiplyScalar(1 / alto), B = rC.crossVectors(d, A), afuera = vx.set(sx, 0, -0.3).applyQuaternion(this.W.pecho);
    const ya = this.frentes[`polo${l}`] ?? polo, lado = ya.dot(B) * 3 + polo.dot(B) + afuera.dot(B) * 0.6 > 0 ? 1 : -1; polo.copy(A).multiplyScalar(cs).addScaledVector(B, lado * Math.sqrt(1 - cs * cs)).normalize();
  }
  private libreImp = 1; private corrido = { I: new V3(), D: new V3() };
  private un = new Float64Array(UNION); private unM = new Float64Array(UNION); private unW = 0; private unO = new Float64Array(UNION + 1); private unG?: NombreGolpe;
  private tramos = { I: [new V3(), new V3(), new V3()], D: [new V3(), new V3(), new V3()] }; private segundo?: 'I' | 'D'; private cede2 = { I: new V3(), D: new V3() };
  private choque(l: 'I' | 'D', d: THREE.Vector3, polo: THREE.Vector3, x: number, y: number, n: number) {
    const hom = this.P[`hom${l}`], codo = sA.copy(hom).addScaledVector(d, x).addScaledVector(polo, y), wr = sB.copy(hom).addScaledVector(d, n), p = sD, s = sE; let c = 0; sC.set(0, 0, 0); let mayor = 0;
    for (const u of ALTOS) { const h = hundido(this, p.copy(hom).lerp(codo, u), 0.036, s); if (h > 0) { c += h; if (h > mayor) { mayor = h; sC.copy(s); } } }
    for (const u of BAJOS) { p.copy(codo).lerp(wr, u); c += hundido(this, p, 0.04, s); const q = p.distanceTo(this.nuca); if (q < 0.145) c += 0.145 - q; }
    if (this.segundo === l) { const o = this.tramos[l === 'I' ? 'D' : 'I']; c += Math.max(0, 0.088 - entre(codo, wr, o[1], o[2])) * 2 + Math.max(0, 0.09 - entre(hom, codo, o[1], o[2], 0.35)) * 2 + Math.max(0, 0.09 - entre(codo, wr, o[0], o[1])) * 2; }
    return c;
  }
  private rodear(l: 'I' | 'D', mano: THREE.Vector3, w: number) {
    const h = this.P[`hom${l}`]; for (const u of [0.45, 0.65, 0.85]) if (hundido(this, sA.copy(h).lerp(mano, u), 0.03, sB)) mano.addScaledVector(sB, (0.6 * w) / u);
    const m = (LARGO.brazo + LARGO.antebrazo + LARGO.puno) * 0.985, n = mano.distanceTo(h); if (n > m) mano.sub(h).multiplyScalar(1 + (m / n - 1) * w).add(h);
  }
  private codoLibre(l: 'I' | 'D', d: THREE.Vector3, n: number, polo: THREE.Vector3, sx: number, techo: number) {
    const a = LARGO.brazo, b = LARGO.antebrazo, x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x)), meta = this.cede2[l], k = 1 - Math.exp(-22 * this.lapso);
    const alza = (v: THREE.Vector3) => Math.max(0, d.y * x + v.y * y - techo - 0.02); let queda = this.choque(l, d, polo, x, y, n); const arriba = alza(polo);
    if ((queda > 0.002 || arriba > 0.02) && y > 0.03) {
      const p0 = sF.copy(polo), q0 = this.giroCodo[l]; let mejor = 0, costo = queda * 60 + arriba * CODO.alto;
      for (let i = 1; i <= (arriba > 0.02 ? CODO.vueltas : 26); i++) { const g = (i & 1 ? sx : -sx) * Math.ceil(i / 2) * 0.13; const c = this.choque(l, d, rA.copy(p0).applyAxisAngle(d, g), x, y, n) * 60 + alza(rA) * CODO.alto + Math.abs(g) * 0.35 + Math.abs(g - q0) * 0.25; if (c < costo - 1e-4) { costo = c; mejor = g; } }
      for (const h of [0.06, -0.06, 0.03, -0.03, 0.015, -0.015, 0.008, -0.008]) { const g = mejor + h * sx, c = this.choque(l, d, rA.copy(p0).applyAxisAngle(d, g), x, y, n) * 60 + alza(rA) * CODO.alto + Math.abs(g) * 0.35 + Math.abs(g - q0) * 0.25; if (c < costo - 1e-4) { costo = c; mejor = g; } }
      mejor *= Math.max(suave(0.002, 0.012, queda), suave(0.02, 0.06, arriba)); const tope = (queda > 0.03 || arriba > 0.08 ? 24 : 15) * this.paso, g = this.iniciada ? clamp(mejor, -tope, tope) : mejor; this.giroCodo[l] = mejor; polo.copy(p0).applyAxisAngle(d, g).normalize(); this.frentes[`polo${l}`]?.copy(polo); queda = this.choque(l, d, polo, x, y, n);
    } else this.giroCodo[l] *= Math.exp(-14 * this.paso);
    const w = sC; if (queda > 0.004 && w.lengthSq() > 0) w.multiplyScalar(1.5).add(rA.copy(meta)).clampLength(0, 0.05); else w.copy(meta).multiplyScalar(Math.exp(-5 * this.paso)); meta.lerp(w, k);
    { const w = clamp((n - 0.24) / 0.25, 0, 1), q = 1 - w * w * (3 - 2 * w); this.fuerzaB[l] += (q - this.fuerzaB[l]) * (1 - Math.exp(-16 * this.paso)); }
    const t = this.tramos[l]; t[0].copy(this.P[`hom${l}`]); t[1].copy(t[0]).addScaledVector(d, x).addScaledVector(polo, y); t[2].copy(t[0]).addScaledVector(d, n);
  }
  private aparta = new V3(); private apartaM = new V3();
  /** Si la mano queda muy cerca del hombro al pegar, el que se corre es el tronco: baja con las rodillas y se echa para atrás, en vez de doblar el codo. */
  private alejar(t: THREE.Vector3, m: THREE.Vector3, largo: number, w: number, cad: number) {
    const n = m.length(); if (n >= largo || w <= 0) return;
    const y = m.y > 0 ? -Math.min((largo - n) * ESTIRA.baja, Math.max(0, cad - ESTIRA.piso), ESTIRA.hunde) : 0, l = Math.hypot(m.x, m.z) || 1e-3, q = l - Math.sqrt(Math.max(0, largo * largo - (m.y - y) ** 2)); t.y += y * w; if (q < 0) { const c = (Math.max(q, -ESTIRA.corre) * w) / l; t.x += m.x * c; t.z += m.z * c; }
  }
  private apartar(pega: boolean) {
    const m = this.apartaM, p = sA, s = sB; let mayor = 0; sC.set(0, 0, 0);
    if (pega && this.iniciada) for (const l of ['I', 'D'] as const) { const t = this.tramos[l]; for (const [i, u] of [[0, 0.6], [0, 0.85], [1, 0.1], [1, 0.35], [1, 0.6], [1, 0.85]]) { const h = hundido(this, p.copy(t[i]).lerp(t[i + 1], u), 0.036, s); if (h > mayor) { mayor = h; sC.copy(s).setY(0).setLength(h); } } }
    if (mayor > 0.004) m.copy(this.aparta).addScaledVector(sC, -1.2).clampLength(0, 0.09); else m.multiplyScalar(Math.exp(-6 * this.paso));
    this.aparta.lerp(m, 1 - Math.exp(-28 * this.paso));
  }
  private capsulas() {
    const { a, b } = this.c.cap, m = this.c.raiz.matrix, k = this.k; let i = 0;
    const poner = (p: THREE.Vector3, q: THREE.Vector3, r: number) => { sA.copy(p).applyMatrix4(m); a[i].set(sA.x, sA.y, sA.z, r * k); b[i++].copy(q).applyMatrix4(m); }, en = (h: Hueso, x: number, y: number, z: number, o: THREE.Vector3) => o.set(x, y, z).applyQuaternion(this.W[h]).add(this.P[h]);
    poner(en('cabeza', 0, 0.09, 0.02, sB), en('cabeza', 0, 0.13, 0.02, sC), 0.092); poner(en('pecho', 0, 0.12, 0, sB), en('cadera', 0, 0.02, 0, sC), 0.135);
    for (const l of ['I', 'D'] as const) { en(`hom${l}`, 0, 0, 0, sB); en(`hom${l}`, 0, -LARGO.brazo, 0, sC); poner(sB, sC, 0.047); en(`cod${l}`, 0, -LARGO.antebrazo - 0.08, 0, sB); poner(sC, sB, 0.036);
      en(`mus${l}`, 0, 0, 0, sB); sC.copy(this.P[`rod${l}`]); poner(sB, sC, 0.075); poner(sC, sB.copy(this.P[`pie${l}`]), 0.048); }
  }
  private fuerzaB = { I: 0, D: 0 };
  private giroCodo = { I: 0, D: 0 }; private nuca = new V3();
  private despejar(l: 'I' | 'D', meta: THREE.Vector3, polo0: THREE.Vector3, peso: number) { let mucho = 0;
    const hom = this.P[`hom${l}`], a = LARGO.brazo, b = LARGO.antebrazo, d = sA, codo = sB, wr = sC, p = sD, s = sE, polo = sF;
    for (let v = 0; v < 6; v++) {
      wr.copy(meta).addScaledVector(this.dirM[l] ?? d.copy(meta).sub(hom).normalize(), -LARGO.puno); d.copy(wr).sub(hom); const n = clamp(d.length(), PLEGADO, (a + b) * 0.992); d.normalize();
      const x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x)); polo.copy(polo0).addScaledVector(d, -polo0.dot(d)); const lp = polo.length() || 1; polo.multiplyScalar(1 / lp);
      codo.copy(hom).addScaledVector(d, x).addScaledVector(polo, y); wr.copy(hom).addScaledVector(d, n); let toca = false;
      for (const u of [0.05, 0.35, 0.6, 0.85]) if (hundido(this, p.copy(codo).lerp(wr, u), 0.045, s)) { toca = true; if (!v) mucho = Math.max(mucho, s.length()); polo0.addScaledVector(s, ((1.15 - u) * lp * 0.8) / Math.max(y, 0.06)); if (peso > 0) meta.addScaledVector(s, u * 0.55 * peso); }
      if (!toca) break;
    }
    return suave(0.01, 0.06, mucho);
  }
  get resbala() { return this.desl > 0.35 && this.guia >= 0 ? this.pies[this.guia].pos : undefined; }
  piso = 0; private tobY = [0, 0]; private agarre = 0; private vuelta = 0; private relM: Partial<Record<'I' | 'D', THREE.Quaternion>> = {}; private tope = new V3(1, 0, 0); private fin = [new V3(), new V3()]; private dirM: Partial<Record<'I' | 'D', THREE.Vector3>> = {}; private palma: Partial<Record<'I' | 'D', number>> = {}; private torsion: Partial<Record<'I' | 'D', number>> = {}; private cede = { I: 0, D: 0 };

  private dedos = [0, 0]; private abre = [0, 0]; private tob = [new V3(), new V3()]; private cadG = 0;
  private pisa = [0, 1].map(() => { const m = new THREE.Mesh(PISA_G, PISA_M); m.renderOrder = 1; return m; });
  private pide = [0, 1].map(() => ({ t: new V3(), polo: new V3(), q: new Q4(), f: new Q4(), r: new V3(), h: new Q4(), n: new V3() })); private planta = new Planta(); private pun = [new V3(), new V3()]; private talones = [0, 0]; private puntas = [0, 0]; private yawP = [0, 0]; private ejeC = new V3();
  private plantar(rap: number, desl: number, vuelo: number, dt: number) {
    const m = this.c.raiz, k = this.k, alza = vuelo * 1.05 * k, inv = bA; for (let i = 0; i < 2; i++) { const q = this.pide[i]; m.localToWorld(this.pun[i].copy(BOLA).applyQuaternion(q.q).add(q.t)); this.pun[i].y = Math.max(0, this.pun[i].y - m.position.y - alza); this.talones[i] = bB.copy(TALON).applyQuaternion(q.q).y * k; this.puntas[i] = bB.copy(DEDO).applyQuaternion(q.q).y * k; this.yawP[i] = vuelta(q.q) + this.yaw; }
    const rc = rumbo(this.W.cadera), cd = this.yaw + rc + giroCorto(rumbo(this.marcha.W.cadera) - rc) * this.marcha.w, x = this.ejeC.set(Math.cos(cd), 0, -Math.sin(cd));
    this.planta.ancho = this.marcha.lateral * this.marcha.w; this.planta.avanzar(this.pun, this.talones, this.puntas, this.yawP, cd, x, rap, desl * this.avanza, k, dt, this.a.zurdo ? 1 : 0, this.velW.x, this.velW.y);
    for (let i = 0; i < 2; i++) { const p = this.planta.pie[i], q = this.pide[i], g = clamp(giroCorto(p.yaw - cd) - giroCorto(this.yawP[i] - cd), -1.6, 1.6); q.f.copy(q.q).premultiply(qa.setFromAxisAngle(Y, g)); q.r.copy(q.polo).applyAxisAngle(Y, g * 0.85);
      inv.set(p.pos.x, m.position.y + p.alto + p.cae + alza, p.pos.z); m.worldToLocal(inv); q.t.copy(inv).sub(bB.copy(BOLA).applyQuaternion(q.f)); this.planta.corta[i] = this.alcanzar(i, q.f, q.t, this.P[i ? 'musD' : 'musI'], p.alto / k, p.gira);
      const s = this.pisa[i], h = Math.max(0, m.position.y + q.t.y * k - LARGO.tobillo * k), g2 = Math.max(0.01, 1 - h * 3.2); if (!s.parent) this.grupo.add(s); s.position.set(p.pos.x, 0.006, p.pos.z); this.grupo.worldToLocal(s.position); s.rotation.y = this.yaw; s.scale.set(0.3 * g2 * k, 1, 0.5 * g2 * k); }
  }
  private empina = [0, 0]; private rodea = [0, 0];
  /** Si la pierna queda corta o el pie pivotea, gira el pie sobre la punta o sobre el talón, como al empujar. Devuelve lo que falta. */
  private alcanzar(i: number, f: THREE.Quaternion, t: THREE.Vector3, cad: THREE.Vector3, alto: number, gira: number) {
    const max = (LARGO.muslo + LARGO.pierna) * 0.995, ax = bC.set(1, 0, 0).applyQuaternion(f).setY(0).normalize(), cae = -bB.copy(TALON).applyQuaternion(f).y, bajo = 1 - suave(0.01, 0.05, alto), corta = t.distanceTo(cad) - max; let pide = 0;
    const rota = (r: THREE.Vector3, a: number) => { t.sub(r); qa.setFromAxisAngle(ax, a); f.premultiply(qa); t.add(r.applyQuaternion(qa)); };
    if (corta > 0 && bajo > 0) { const f0 = qR.copy(f), t0 = bI.copy(t); let lado = 0;
      for (let v = 0; v < 5; v++) {
        const u = bD.copy(t).sub(cad), n = u.length(), s = n - max; if (s <= 0) break; u.divideScalar(n);
        const rA = bE.copy(BOLA).applyQuaternion(f).negate(), rB = bF.copy(TACO).applyQuaternion(f).negate(), gA = lado < 0 || cae > 0.015 ? 0 : -bG.crossVectors(ax, rA).dot(u), gB = lado > 0 || cae < -0.015 ? 0 : bG.crossVectors(ax, rB).dot(u); if (!lado) lado = gA > gB ? 1 : -1; const g = lado > 0 ? gA : gB; if (g < 0.02 || Math.abs(pide) > 0.7) break;
        const a = Math.min(0.25, (s + 0.001) / g) * lado; pide += a; rota(lado > 0 ? rA : rB, a);
      }
      f.copy(f0); t.copy(t0); }
    pide = Math.max(pide, cae > 0.015 || pide < 0 ? pide : 0.13 * gira) * bajo; const m = 9 * this.lapso, e = (this.empina[i] += clamp(pide - this.empina[i], -m, m));
    if (Math.abs(e) > 1e-3) rota(bE.copy(e > 0 ? BOLA : TACO).applyQuaternion(f).negate(), e);
    this.porFuera(i, t, cad, 1 - bajo); return Math.max(0, t.distanceTo(cad) - max);
  }
  /** Con la cadera muy baja no cabe la pierna debajo: el pie que va por el aire pasa por fuera en vez de arrastrarse. */
  private porFuera(i: number, t: THREE.Vector3, cad: THREE.Vector3, aire: number) {
    const w = bD.copy(t).sub(cad), fuera = bE.set(i ? -1 : 1, 0, 0).applyQuaternion(this.W.cadera).setY(0).normalize(), b = w.dot(fuera), c = w.lengthSq() - 0.31 ** 2, m = 4 * this.lapso, s = c < 0 ? (Math.sqrt(b * b - c) - b) * aire * (1 - suave(0.52, 0.64, cad.y)) : 0;
    this.rodea[i] += clamp(s - this.rodea[i], -m, m); if (this.rodea[i] > 1e-3) t.addScaledVector(fuera, this.rodea[i]);
  }
  private pierna(l: 'I' | 'D', i: number, sx: number, vuelo: number) {
    const cad = this.P[`mus${l}`], pie = this.pies[i], raiz = this.c.raiz, a = LARGO.muslo, b = LARGO.pierna;
    const t = this.grupo.localToWorld(bA.copy(pie.pos)); raiz.worldToLocal(t);
    const yaw = giroCorto(pie.yaw - this.yaw) + sx * 0.2;
    let y = LARGO.tobillo + pie.alto / this.k + vuelo * 1.05 + this.sube[i], punta = Math.max(this.empuja, Math.min(1.5, this.sube[i] * 3.8)) + (pie.u < 1 ? Math.sin(Math.PI * pie.u) * (0.42 + 0.33 * Math.cos(Math.PI * pie.u)) - 0.12 * Math.sin(Math.PI * clamp((pie.u - 0.7) / 0.3, 0, 1)) : 0);
    const dh = Math.hypot(t.x - cad.x, t.z - cad.z), max = (a + b) * 0.996;
    const yMin = cad.y - Math.sqrt(Math.max(0.05, max * max - dh * dh));
    if (yMin > y) { punta += clamp((yMin - y) * 5, 0, 0.85); y = yMin; }
    t.y = y;
    const abre = clamp((Math.atan2((t.x - cad.x) * sx, Math.max(0.2, cad.y - y)) - ABRE.desde) * ABRE.parte, 0, ABRE.max); this.abre[i] += (abre - this.abre[i]) * (1 - Math.exp(-18 * this.lapso));
    const yawF = yaw + this.pivote[i] + sx * this.abre[i], rodilla = yawF + clamp(0.5 * giroCorto(this.cadG - yawF), -0.5, 0.5);
    const w = this.marcha.w, M = this.marcha.W, polo = bC.set(Math.sin(rodilla) + sx * 0.12, 0.05, Math.cos(rodilla)).normalize(), talon = this.talonPie === i ? this.talon : 0;
    e3.set(punta, yaw, 0, 'YXZ'); qa.setFromEuler(e3); const antes = bD.set(0, -LARGO.tobillo, 0.12).applyQuaternion(qa);
    e3.set(punta + talon, yawF, 0, 'YXZ'); const pieQ = this.W[`pie${l}`].setFromEuler(e3); e3.order = 'XYZ';
    t.add(antes).sub(bE.set(0, -LARGO.tobillo, 0.12).applyQuaternion(pieQ));
    if (w > 0.003) {
      const f = bD.copy(this.P.cadera).add(bE.set((REPOSO[`mus${l}`][1]), REPOSO[`mus${l}`][2] - CAD, REPOSO[`mus${l}`][3] - REPOSO.cadera[3]).applyQuaternion(M.cadera));
      f.y += this.marcha.alto - this.P.cadera.y; f.add(tramo(`mus${l}`, `rod${l}`).applyQuaternion(M[`mus${l}`])).add(tramo(`rod${l}`, `pie${l}`).applyQuaternion(M[`rod${l}`]));
      const D = this.marcha.dir, q = f.x * D.x + f.z * D.z; f.addScaledVector(D, q * (this.marcha.amp - 1) + FRENA.corre * this.frena * (1 - this.marcha.real)); f.y += Math.max(0, f.y - LARGO.tobillo - 0.03) * 1 * Math.max(0, this.marcha.amp - 1);
      f.y = LARGO.tobillo + (f.y - LARGO.tobillo) * Math.min(1, this.P.cadera.y / this.marcha.alto) ** 1.5; t.lerp(f, w); polo.lerp(bF.set(0, 0, 1).applyQuaternion(M[`mus${l}`]), w).normalize(); pieQ.slerp(M[`pie${l}`], w);
    }
    if (this.zanja > 0.003) {
      const c = this.P.cadera, U = this.zanjaL, z = this.zanja, ad = i === this.zanjaG, x = bE.set(sx, 0, 0).applyQuaternion(this.W.cadera).setY(0).normalize(), l = x.x * U.x + x.z * U.y, p = this.planta.pie[i], q = (this.tob[i].x - c.x) * U.x + (this.tob[i].z - c.z) * U.y, v = ad ? q : -q, [lo, hi] = ad ? ZANCADA.deja : ZANCADA.queda, a = p.u >= 1 && v > lo && v < hi ? q : ad ? Math.min(ZANCADA.largo, ZANCADA.adelante + this.zanjaD) : -ZANCADA.atras, hacia = this.cadG + clamp(giroCorto(Math.atan2(U.x, U.y) - this.cadG), -1.1, 1.1) * (ad ? 0.6 : 0.3);
      const f = bD.set(c.x + U.x * a + (x.x - U.x * l) * ZANCADA.ancho, LARGO.tobillo, c.z + U.y * a + (x.z - U.y * l) * ZANCADA.ancho); e3.set(ad ? 0 : ZANCADA.talon, hacia, 0, 'YXZ'); qa.setFromEuler(e3); e3.order = 'XYZ';
      if (!ad) f.y += 0.075 * Math.sin(ZANCADA.talon) * 1.6; t.lerp(f, z); pieQ.slerp(qa, z); polo.lerp(bF.set(Math.sin(hacia), 0.05, Math.cos(hacia)), z).normalize();
    }
    t.y = Math.min(t.y, LARGO.tobillo + this.topePie + vuelo * 1.05);
    const o = this.pide[i], r = rumbo(this.W.cadera), h = qR.copy(pieQ).premultiply(qa.setFromAxisAngle(Y, -r)), n = bF.copy(polo).applyAxisAngle(Y, -r); o.t.copy(t); if (this.planta.lista) { o.n.lerp(n, 1 - Math.exp(-45 * this.lapso)).normalize(); o.h.rotateTowards(h, 22 * this.lapso); } else { o.n.copy(n); o.h.copy(h); }
    o.polo.copy(o.n).applyAxisAngle(Y, r); o.q.copy(o.h).premultiply(qa.setFromAxisAngle(Y, r));
  }
  private doblar(l: 'I' | 'D', i: number) {
    const { t, r: polo, f: q } = this.pide[i], pie = this.W[`pie${l}`], bola = this.bola.copy(BOLA).applyQuaternion(q).add(t), polo0 = this.polo0.copy(polo), suelo = Math.min(PLANTA.alza * 0.8, this.suela(q, t)); this.tob[i].copy(t);
    const m = this.metaP.copy(t), pisa = 1 - suave(0.03, 0.1, bola.y), suelto = Math.max(1 - pisa, 0.85 * suave(0.2, 0.55, 2 * (q.w * q.x - q.y * q.z))); this.flexar(l, i, m, polo);
    for (let v = 0; v < 3 && this.tobillo(l, i, q, pie, suelto) > 0.01; v++) {
      m.copy(t).lerp(bN.copy(bola).sub(bO.copy(BOLA).applyQuaternion(pie)), pisa); const h = this.suela(pie, m); if (h < suelo) m.y += suelo - h; this.flexar(l, i, m, polo.copy(polo0));
    }
    this.tobillo(l, i, q, pie, suelto); polo.copy(polo0);
  }
  private metaP = new V3(); private bola = new V3(); private polo0 = new V3();
  private suela(q: THREE.Quaternion, t: THREE.Vector3) { let y = 9; for (const p of SUELA) y = Math.min(y, bM.copy(p).applyQuaternion(q).y); return y + t.y; }
  private tobillo(l: 'I' | 'D', i: number, q: THREE.Quaternion, o: THREE.Quaternion, suelto: number) {
    const s = i ? -1 : 1, r = qR.copy(this.W[`rod${l}`]).invert().multiply(q); if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w);
    const g = this.planta.torc[i] = 2 * Math.atan2(r.y, r.w), T = TOBILLO, b = T.blando; qT.setFromAxisAngle(EJE_Y, -g); r.premultiply(qT); if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w);
    const n = Math.hypot(r.x, r.z), a = 2 * Math.atan2(n, r.w), k = n > 1e-6 ? a / n : 2, x = r.x * k, z = r.z * k, g2 = s * tope(s * g, T.giro[0], T.giro[1], b), x2 = tope(x, T.punta[0], T.punta[1], b), c2 = 1 - T.suelta * suelto, z2 = -s * tope(-s * z, T.canto[0] * c2, T.canto[1] * c2, b * c2), a2 = Math.hypot(x2, z2);
    if (a2 > 1e-6) { const c = Math.sin(a2 / 2) / a2; r.set(x2 * c, 0, z2 * c, Math.cos(a2 / 2)); } else r.identity();
    o.copy(this.W[`rod${l}`]).multiply(qT.setFromAxisAngle(EJE_Y, g2)).multiply(r); return Math.abs(g2 - g) * 0.3 + Math.abs(x2 - x) + Math.abs(z2 - z);
  }
  private flexar(l: 'I' | 'D', i: number, t: THREE.Vector3, polo: THREE.Vector3) {
    const cad = this.P[`mus${l}`], a = LARGO.muslo, b = LARGO.pierna, max = (a + b) * 0.996;
    const d = bB.copy(t).sub(cad), n = clamp(d.length(), 0.3, max); d.normalize();
    polo.addScaledVector(d, -polo.dot(d)).normalize();
    const x = (a * a - b * b + n * n) / (2 * n), h = Math.sqrt(Math.max(0, a * a - x * x));
    {
      const cx = bG.set(i ? -1 : 1, 0, 0).applyQuaternion(this.W.cadera), lat = bF.copy(cad).addScaledVector(d, x).addScaledVector(polo, h).sub(this.P.cadera).dot(cx), min = 0.062; if (lat < min && h > 0.02) { polo.addScaledVector(cx, Math.min(0.9, (min - lat) / h)).addScaledVector(d, -polo.dot(d)).normalize(); } }
    const rod = bD.copy(cad).addScaledVector(d, x).addScaledVector(polo, h), fin = bE.copy(cad).addScaledVector(d, n);
    const mus = orientar(this.W[`mus${l}`], bF.copy(rod).sub(cad), polo).multiply(RECTO[`mus${l}`]);
    const sobra = pasado(this.W.cadera, mus, 0.82); if (sobra) { qa.setFromAxisAngle(d, -sobra * 1.05); polo.applyQuaternion(qa); rod.copy(cad).addScaledVector(d, x).addScaledVector(polo, h); orientar(mus, bF.copy(rod).sub(cad), polo).multiply(RECTO[`mus${l}`]); }
    orientar(this.W[`rod${l}`], bF.copy(fin).sub(rod), polo).multiply(RECTO[`rod${l}`]); this.P[`rod${l}`].copy(rod); this.P[`pie${l}`].copy(fin);
  }
}
export const EMPUJE: Partial<Record<NombreGolpe, { atras: number; carga: number; sube: number; salto: number; parte: number; peso: number; pasa: number }>> = {
  drive: { atras: 1, carga: 0.035, sube: 0.1, salto: 0.06, parte: 0.04, peso: 0.7, pasa: 0.2 }, reves2: { atras: -1, carga: 0.03, sube: 0.1, salto: 0.05, parte: 0.03, peso: 0.75, pasa: 0.16 }, reves1: { atras: -1, carga: 0.035, sube: 0.1, salto: 0.07, parte: 0.03, peso: 0.8, pasa: 0 },
  cortado: { atras: -1, carga: 0, sube: 0.02, salto: 0, parte: 0, peso: 0.7, pasa: 0 }, cortadoDrive: { atras: 1, carga: 0, sube: 0.02, salto: 0, parte: 0, peso: 0.7, pasa: 0 }, voleaD: { atras: 1, carga: 0, sube: 0, salto: 0, parte: 0, peso: 0.5, pasa: 0 }, voleaR: { atras: -1, carga: 0, sube: 0, salto: 0, parte: 0, peso: 0.5, pasa: 0 },
  smash: { atras: 1, carga: 0.08, sube: 0, salto: 0.13, parte: 0.15, peso: 0.4, pasa: 0 },
}, TIJERA = { atras: [-0.18, 0.36, 0.52, 0.42], guia: [-0.12, 0.25, -0.32, 0.22] }, EMPUJA = { frente: 0.68, mano: 0.6, abre: 0.6, cede: 15 };
export const CIERRE = { alta: [0.06, 0.3], baja: [-0.08, -0.32] };
export const CODO = { alto: 14, vueltas: 44 };
export const ABRE = { desde: 0.2, parte: 1.2, max: 0.7 };
export const TOBILLO = { punta: [-0.7, 0.72], canto: [-0.42, 0.54], giro: [-0.42, 0.52], blando: 0.17, suelta: 0.55 };
const BOLA = new V3(0, -LARGO.tobillo, 0.12), TALON = new V3(0, 0, -0.195), DEDO = new V3(0, 0, 0.07), TACO = new V3(0, -LARGO.tobillo, -0.075), SUELA = [[0, -0.09], [0.042, 0.1], [-0.042, 0.1], [0, 0.13]].map(([x, z]) => new V3(x, -LARGO.tobillo + 0.003, z)), qR = new Q4(), qT = new Q4();
const tope = (x: number, a: number, b: number, s: number) => (x > b - s ? b - s + s * Math.tanh((x - b + s) / s) : x < a + s ? a + s - s * Math.tanh((a + s - x) / s) : x);
const [tmpA, tmpB, tmpC, tmpD, tmpE, tmpF, tmpG, tmpH, tmpI, tmpJ, tmpK, tmpL] = Array.from({ length: 12 }, () => new V3());
const [bA, bB, bC, bD, bE, bF, bG, bT, bP, bI, bJ, bK, bL, bM, bN, bO] = Array.from({ length: 16 }, () => new V3());
const [bQ, sA, sB, sC, sD, sE, sF] = Array.from({ length: 7 }, () => new V3());
const [rA, rB, rC] = Array.from({ length: 3 }, () => new V3()), CUELLO = 1.15;
const PALANCA = 0.5 * (REPOSO.columna[2] - REPOSO.cadera[2]) + 0.78 * (REPOSO.pecho[2] - REPOSO.columna[2]) + REPOSO.homD[2] - REPOSO.pecho[2];
export const CORRE = { max: 0.95, parte: 0.82, desde: 0.5, fuerza: 45, arranca: 9.5, vuelve: 5, para: 9, lanza: 0.5, tumba: 0.66, trote: [1.5, 3.5], baja: 0.05, brazo: 0.64, jala: 30 }, TRONCO = ['cadera', 'columna', 'pecho', 'cuello', 'homI', 'homD', 'musI', 'musD'] as const;
/** Dónde quedan hombro y mano al pegar, medidos en el banco [hombro: lado, alto, alto por altura de la pelota, frente, frente por altura; mano: lado, alto, alto por altura, frente], y el largo de hombro a mano que se busca. */
export const ALCANCE: Partial<Record<NombreGolpe, { h: number[]; m: number[]; largo: number }>> = {
  drive: { h: [0.22, 1.33, 0.27, -0.06, -0.14], m: [0.46, 1, 0.48, 0.39], largo: 0.62 }, reves2: { h: [0.08, 1.35, 0.3, 0.15, -0.13], m: [-0.26, 0.96, 0.42, 0.41], largo: 0.605 }, reves1: { h: [0.17, 1.26, 0.24, 0.24, -0.07], m: [-0.13, 0.98, 0.45, 0.63], largo: 0.63 },
  cortado: { h: [0.09, 1.13, 0.31, 0.39, -0.04], m: [-0.39, 0.9, 0.49, 0.44], largo: 0.61 }, cortadoDrive: { h: [0.19, 1.26, 0.2, 0.06, -0.14], m: [0.46, 0.9, 0.36, 0.38], largo: 0.605 }, dejadaD: { h: [0.19, 1.34, 0.18, 0.01, -0.06], m: [0.46, 1.01, 0.41, 0.38], largo: 0.605 }, dejadaR: { h: [0.04, 1.14, 0.32, 0.39, -0.03], m: [-0.46, 0.9, 0.45, 0.42], largo: 0.61 },
  globoD: { h: [0.23, 1.37, 0.31, -0.06, -0.11], m: [0.48, 1.11, 0.57, 0.41], largo: 0.615 }, globoR: { h: [0.12, 1.35, 0.29, 0.17, -0.1], m: [-0.23, 1.03, 0.48, 0.49], largo: 0.61 }, voleaD: { h: [0.12, 1.27, 0.14, 0.07, -0.18], m: [0.36, 0.97, 0.37, 0.48], largo: 0.56 }, voleaR: { h: [0.09, 1.2, 0.29, 0.3, -0.09], m: [-0.4, 0.88, 0.42, 0.51], largo: 0.57 },
  smash: { h: [-0.01, 1.5, 0, -0.01, 0], m: [0.19, 2.08, 1, 0.31], largo: 0.635 },
}, TALLE = 1.2, ESTIRA = { salta: 0.08, tope: 0.24, baja: 0.7, piso: 0.7, hunde: 0.2, corre: 0.24 };
/** El cuerpo se pone más lejos o más cerca de la pelota según la altura a la que venga, para pegarle con el brazo estirado. */
function alcance(c: { x: number; y: number; z: number }, a: Aspecto, g: NombreGolpe, o: Orden) {
  const A = ALCANCE[g]; if (!A) return c; const k = a.altura / 1.85, H = clamp(o.punto!.y / k - contacto(g, DULCE)[1], -0.6, 0.6), { h, m, largo } = A, sube = g === 'smash' ? clamp(H + ESTIRA.salta, 0, ESTIRA.tope) - clamp(-H - 0.08, 0, 0.12) : 0, x = m[0] - h[0], z = m[3] - h[3] - h[4] * H, y = m[1] + m[2] * H - h[1] - h[2] * H - sube, l = Math.hypot(x, z), q = clamp(Math.sqrt(Math.max(0.0025, largo * largo - y * y)) - l, -0.12, 0.3) / l;
  c.x -= x * q * (a.zurdo ? -1 : 1) * k * o.frente; c.z += z * q * k * o.frente; return c;
}
export const GIRA = 12, RODILLA = 0.17;
/** Pelota baja: baja con un paso largo, como en la animación de cambio de dirección, y no sentado sobre los talones. */
export const ZANCADA = { desde: 0.16, hasta: 0.36, lento: [3.6, 5], adelante: 0.42, lado: 1.6, largo: 0.62, atras: 0.34, deja: [0.12, 0.7], queda: [0.16, 0.66], ancho: 0.13, talon: 0.45, piso: 0.74, sube: 0.85, lomo: 190, punta: 1.2, justo: -0.085 };
export const FRENA = { entra: 15, sale: 9, mira: 0.07, lado: 0.15, espera: 0.1, cruza: 0.3, paso: 0.2, alza: 0.09, quieto: 1.8, zanco: 0.5, tuerce: 0.35, lento: [1.1, 2.2], alcance: 0.62, atras: 0.2, corre: 0.1 };
/** La mano libre baja con el hombro cuando la pelota viene baja; si no, el brazo se pliega contra la cara. */
export const LIBRE = { sigue: 1, margen: 0.02, lomo: 0.45 };
/** Volea: un paso hacia la pelota y la red, con el pie contrario adelante. */
export const VOLEA = { paso: 0.8, red: 0.8, corre: 0.6 };
const restoF = new THREE.Vector2(), tmpV2 = new THREE.Vector2();
function faltara(o: Orden, X: number, Z: number, T: number) {
  let x = X - o.x, z = Z - o.z, vx = o.vx, vz = o.vz; const tope = Math.max(5.6, Math.hypot(vx, vz));
  while (T > 1e-4) {
    const h = Math.min(T, 0.0125), d = Math.hypot(x, z), q = d < 0.03 ? 0 : Math.min(tope, Math.max(d / Math.max(T - 0.1, 0.05), Math.min(d * 3.2, tope))) / d, dx = x * q, dz = z * q, ax = dx - vx, az = dz - vz;
    const frena = dx * vx + dz * vz < 0 || Math.hypot(dx, dz) < Math.hypot(vx, vz), k = Math.min(1, ((frena ? 12 : CORRE.arranca) * h) / (Math.hypot(ax, az) || 1)); vx += ax * k; vz += az * k; x -= vx * h; z -= vz * h; T -= h;
  }
  return restoF.set(x, z);
}
/** Codo plegado al máximo (unos 40 grados) y cuánto puede irse el brazo para atrás del pecho (seno del ángulo): colgando y levantado, que es mucho menos. */
const PLEGADO = 0.19, ATRAS_MAX = 0.78, ATRAS_ALTO = 0.4, AFLOJA = 34, ATRAS = 2.1, MUNECA = 0.72, DIAG = 0.38, PALMA = 0.0306, vG = new V3();
const balanceo = (t: number) => 0.04 * (1 - suave(-1.7, -1.25, t)) - 0.06 * suave(-1.7, -1.25, t) * (1 - suave(-1.15, -0.45, t)) + 0.09 * suave(-1.15, -0.4, t) * (1 - suave(-0.4, -0.08, t)) + 0.17 * suave(0.0, 0.26, t) * (1 - suave(0.45, 0.95, t));
function girarManos(p: Float64Array, g: number, v: number) { const c = Math.cos(g * RAD), n = Math.sin(g * RAD) * v; for (const i of [5, 8, 11, 14]) { const x = p[i], z = p[i + 2]; p[i] = x * c + z * n; p[i + 2] = z * c - x * n; } }
/** Salida del golpe: [codo mínimo al pegar, codo mínimo al final, desde y hasta qué segundo se suelta]. */
const SALE: Partial<Record<NombreGolpe, [number, number, number, number]>> = { saque: [160, 95, 0.04, 0.4], drive: [158, 70, 0.03, 0.27], reves2: [152, 65, 0.03, 0.27], reves1: [168, 92, 0.34, 0.76], voleaD: [150, 85, 0.05, 0.35], voleaR: [150, 85, 0.1, 0.45], cortadoDrive: [148, 120, 0.1, 0.5] };
const AGARRE: Record<NombreGolpe, number> = { drive: -1.05, reves2: 0.8, reves1: 0.26, cortado: 1, cortadoDrive: -1.1, voleaD: -0.5, voleaR: 0.9, smash: 1.1, saque: -1.4, dejadaR: 1, dejadaD: -1.1, globoR: 1, globoD: -1.2, willy: -0.85 }, AGARRE_DOS = -1.05, CEDE = 0.85;
const tramo = (a: Hueso, b: Hueso) => bT.set((REPOSO[b][1]) - (REPOSO[a][1]), REPOSO[b][2] - REPOSO[a][2], REPOSO[b][3] - REPOSO[a][3]);
const PISA_G = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), PISA_M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u; void main(){ u = uv-.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ float d = max(0., 1.-length(u)*2.); gl_FragColor = vec4(0., 0., 0., .5*d*d*(3.-2.*d)); }' });
const EJE_Y = new V3(0, 1, 0), qP = new Q4();
function pasado(padre: THREE.Quaternion, hijo: THREE.Quaternion, max: number) { qP.copy(padre).invert().multiply(hijo); const g = giroCorto(2 * Math.atan2(qP.y, qP.w)); return Math.abs(g) > max ? -Math.sign(g) * (Math.abs(g) - max) : 0; }
const qa = new Q4(), qb = new Q4(), e3 = new THREE.Euler();
const ALTOS = [0.45, 0.6, 0.8, 1], BAJOS = [0.25, 0.5, 0.75, 1], seg = new THREE.Line3(), eA = new V3(), eB = new V3();
function entre(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, de = 0) { let m = 9; for (let i = 0; i <= 4; i++) { eA.copy(a).lerp(b, de + (1 - de) * i * 0.25); eB.copy(d).sub(c); const t = clamp(eB.dot(sG.copy(eA).sub(c)) / (eB.lengthSq() || 1), 0, 1); m = Math.min(m, eA.distanceTo(eB.multiplyScalar(t).add(c))); } return m; }
const sG = new V3();
