import * as THREE from 'three';
import { crearCuerpo, crearRaqueta, HUESOS, LARGO, REPOSO, type Aspecto, type Hueso } from './cuerpo';
import { hundido } from './torso';
import { gesto, Marcha, vaiven } from './marcha';
import { Planta } from './planta';
import { aVector, contacto, DULCE, GOLPES, LAZO, LISTA, PUNO, RELAJO, botar, muestrear, unir, UNION, VECTOR, type Clave, type NombreGolpe } from './golpes';

const CAD = REPOSO.cadera[2];
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const RAD = Math.PI / 180;
const Y = new V3(0, 1, 0);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const suave = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const giroCorto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Lo que la simulacion le cuenta a la figura en cada cuadro. */
export interface Orden {
  x: number; z: number; vx: number; vz: number;
  frente: number;                    // signo de z hacia donde mira (hacia la red)
  /** Drive que termina con la raqueta sobre la cabeza. */ lazo?: boolean;
  golpe?: NombreGolpe; t: number;    // segundos respecto del impacto
  punto?: { x: number; y: number; z: number };
  mira: { x: number; y: number; z: number };
  animo?: 'relajo' | 'puno' | 'lamento';
  /** Segundos parado con la pelota antes de sacar: la bota. */
  bota?: number; /** Cuantos botes y cuanto dura cada uno. */ botes?: [number, number];
  /** Gesto de cuerpo entero entre puntos (celebrar, rito, romper la raqueta) y su reloj. */ gesto?: { n: Clave[]; t: number; /** Con el puno cerrado. */ puno?: boolean };
  cansa?: number;                    // 0 fresco, 1 agotado
  salto: number;                     // segundos desde que partio el split step (o -1)
  /** Peso de la deslizada, 0 a 1: abre las piernas y el cuerpo resbala sobre el pie de adelante. */
  desl?: number;
}
interface Pie { pos: THREE.Vector3; de: THREE.Vector3; u: number; dur: number; yaw: number; yaw0: number; alto: number }

const m4 = new THREE.Matrix4(), vx = new V3(), vy = new V3(), vz = new V3();
/** Orientacion de un hueso que en reposo apunta hacia -Y y mira hacia +Z. */
function orientar(q: THREE.Quaternion, dir: THREE.Vector3, frente: THREE.Vector3) {
  vy.copy(dir).negate().normalize();
  vz.copy(frente).addScaledVector(vy, -frente.dot(vy));
  if (vz.lengthSq() < 1e-6) vz.set(0, 0, 1).addScaledVector(vy, -vy.z);
  vz.normalize(); vx.crossVectors(vy, vz);
  return q.setFromRotationMatrix(m4.makeBasis(vx, vy, vz));
}

/** En reposo las piernas no caen a plomo: esto descuenta su inclinacion natural. */
const RECTO = Object.fromEntries((['musI', 'rodI', 'musD', 'rodD'] as Hueso[]).map((n) => { const a = REPOSO[n], b = REPOSO[n.replace('rod', 'pie').replace('mus', 'rod') as Hueso]; return [n, orientar(new Q4(), new V3(b[1] - a[1], b[2] - a[2], b[3] - a[3]), new V3(0, 0, 1)).invert()]; })) as Record<string, THREE.Quaternion>;

export class Figura {
  readonly grupo = new THREE.Group();
  readonly raqueta: ReturnType<typeof crearRaqueta>;
  readonly manoLibre = new V3(); // en el mundo, para sostener la pelota
  readonly puntaRaqueta = new V3();
  private c: ReturnType<typeof crearCuerpo>;
  readonly W = {} as Record<Hueso, THREE.Quaternion>;
  private k: number; private s: number;
  private pose = new Float64Array(VECTOR); private meta = new Float64Array(VECTOR); private previa = new Float64Array(VECTOR);
  private off = new Float64Array(VECTOR); private offV = new Float64Array(VECTOR); private vel = new Float64Array(VECTOR);
  private lista = aVector(LISTA, new Float64Array(VECTOR));
  private cansa = 0; private aire = 0;
  private tGesto = 0; private gestoW = 0; private gestoN = 'puno'; private espera = 0;
  /** Hasta donde sube un pie: caminando pasa a unos centimetros del suelo; corriendo, lo que pida la zancada. */ private topePie = 9;
  /** Hacia donde se desliza y si todavia va hacia alla, 0 a 1. */ private dirD = new THREE.Vector2(0, 1); private avanza = 0; private velW = new THREE.Vector2();
  /** Cuanto esta frenando, 0 a 1, y hacia donde iba. */ private frena = 0; private dirF = new THREE.Vector2(0, 1);
  private quieto = { relajo: aVector(RELAJO, new Float64Array(VECTOR)), puno: aVector(PUNO, new Float64Array(VECTOR)), lamento: aVector(RELAJO, new Float64Array(VECTOR)) };
  private fuente = '';
  private pies: Pie[] = [];
  private yaw = 0; private giro = 0; private marcha: Marcha; private ult = 0; private pivote = [0, 0]; private talon = 0; private talonPie = 0; private paso = 0.016; private altoAgarre = 0.27; private inclV = new THREE.Vector2(); private va = new THREE.Vector2();
  private desl = 0; private guia = -1; private caraAnt = new V3(); private ejeAnt = new V3();
  private tiempo = Math.random() * 9; private cadY = CAD; private iniciada = false;
  private miraQ = new Q4(); private mirada = [0, 0, 0, 0]; private acompana = 0; private cuello = CUELLO; private techo = 9; private armaS = 0; /** Cuanto levanta cada pie en el salto del saque, en metros. */ private sube = [0, 0]; /** Talones arriba al empujar, en radianes. */ private empuja = 0; private bote = { mano: 0, bola: -1, w: 0 }; private subia = 0; private peso = 0; /** La pelota toco el suelo al botarla. */ pico = false; private ropa = new Float64Array(9);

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
  /** Tobillos en coordenadas del jugador (x positivo = su izquierda). */
  get tobillos() { return this.tob; }
  /** Cuanto corre con zancada; el paso lateral corto no cuenta. */
  get corriendo() { return this.marcha.w * (1 - this.marcha.lateral); }
  get escala() { return this.k; }

  private frentes: Record<string, THREE.Vector3> = {}; private giros: Record<string, number> = {}; /** Tope del giro del hombro en rad/s: cerca de 2400 grados por segundo en el saque y 900 en los golpes de fondo, como en los jugadores medidos. */ private giroMax = 16;
  /** Hacia donde mira algo que rueda sobre el eje y, sin pasar de `rapidez` rad/s: sin esto la muneca y el codo se dan vuelta de golpe. */
  private limitar(clave: string, y: THREE.Vector3, frente: THREE.Vector3, rapidez: number) {
    const f = rB.copy(frente).addScaledVector(y, -frente.dot(y)), largo = f.length(), m = this.frentes[clave];
    if (!m) return (this.frentes[clave] = f.normalize().clone());
    m.addScaledVector(y, -m.dot(y));
    if (m.lengthSq() < 1e-6) return m.copy(f).normalize();
    m.normalize(); // cerca de la alineacion el dato no dice hacia donde mira, asi que se le cree menos
    if (largo > 1e-4) { let q = Math.atan2(rC.crossVectors(m, f).dot(y), m.dot(f)); const vq = this.giros[clave] ?? 0; if (Math.abs(q) > 2.4 && vq * q < 0 && Math.abs(vq) > 0.5) q += Math.sign(vq) * Math.PI * 2; /* casi media vuelta: sigue hacia donde ya iba */ const fe = clamp(largo * 4, 0.05, 1), dt = this.paso;
      if (dt > 0) { // un brazo tiene peso: arranca y frena de a poco, y no puede ir y volver en dos cuadros
        const v0 = this.giros[clave] ?? 0, quiere = clamp(q * 38, -rapidez, rapidez) * fe, ac = rapidez * (clave[0] === 'c' ? 45 : 26) * dt; let v = v0 + clamp(quiere - v0, -ac, ac); if (v * q >= 0 && Math.abs(v * dt) > Math.abs(q)) v = q / dt; this.giros[clave] = v; m.applyAxisAngle(y, v * dt); } }
    return m;
  }
  private rodar(n: Hueso, dir: THREE.Vector3, frente: THREE.Vector3) { return orientar(this.W[n], dir, this.limitar(n, rA.copy(dir).negate().normalize(), frente, /^hom/.test(n) ? this.giroMax : 26)); }

  reiniciar() { this.iniciada = false; this.aparta.set(0, 0, 0); this.apartaM.set(0, 0, 0); this.planta.reiniciar(); this.frentes = {}; this.giros = {}; this.palma = {}; this.dirM = {}; this.torsion = {}; this.relM = {}; this.cede2.I.set(0, 0, 0); this.cede2.D.set(0, 0, 0); this.giroCodo = { I: 0, D: 0 }; this.cede = { I: 0, D: 0 }; this.fuente = ''; }

  private lapso = 0; /** La pose con las manos vistas desde el pecho. */ private viva = new Float64Array(VECTOR);
  actualizar(o: Orden, dt: number) {
    this.lapso = dt;
    dt = clamp(dt, 0.0005, 0.05); this.tiempo += dt; this.paso = dt;
    const { k, s, pose, meta, off, offV, W } = this, h = this.c.h;
    const frenteYaw = o.frente > 0 ? 0 : Math.PI;
    // --- 1. Pose de la parte alta: cuadro clave + diferencia que se apaga sola (nunca salta) ---
    const ge = o.golpe ? undefined : o.gesto, fuente = o.golpe ?? (ge ? `g${ge.n.length}-${ge.n[1].t}` : o.animo ?? 'lista');
    if (o.golpe) muestrear(o.lazo && o.golpe === 'drive' ? LAZO : GOLPES[o.golpe], o.t, meta); else if (ge) muestrear(ge.n, ge.t, meta); else meta.set(o.animo ? this.quieto[o.animo] : this.lista);
    const bt = this.bote; if (o.bota !== undefined) { const antes = bt.bola; botar(o.bota, bt, ...(o.botes ?? [])); this.pico = antes > 0 && bt.bola > antes && this.subia <= 0; this.subia = bt.bola > 0 && antes > 0 ? bt.bola - antes : 0;
      const b = bt.w, a = [0.36, bt.mano, 0.5], c = [0.42, 0.88, -0.16], e = [0.3, -0.86, -0.1]; for (let i = 0; i < 3; i++) { meta[14 + i] += (a[i] - meta[14 + i]) * b; meta[5 + i] += (c[i] - meta[5 + i]) * b; meta[8 + i] += (e[i] - meta[8 + i]) * b; } meta[3] += 9 * b; meta[2] += 0.03 * b;
    } else { bt.w *= Math.exp(-9 * dt); bt.bola = -1; this.pico = false; }
    girarManos(meta, meta[1], -1); const viva = this.viva; // las manos se mezclan vistas desde el pecho: al armar giran con los hombros y rodean el cuerpo, no lo cruzan en linea recta
    if (fuente !== this.fuente) {
      for (let i = 0; i < VECTOR; i++) { off[i] = this.iniciada ? viva[i] - meta[i] : 0; offV[i] = this.iniciada ? this.vel[i] * 0.6 : 0; }
      this.fuente = fuente; if (o.animo === 'puno' || o.animo === 'lamento') { this.tGesto = 0; this.gestoN = o.animo; }
    } else for (let i = 0; i < VECTOR; i++) {
      // Un salto del reloj del golpe tambien se absorbe.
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
    pose.set(viva); girarManos(pose, meta[1] + off[1] * (o.golpe ? suave(0.03, 0.16, Math.abs(o.t)) : 1), 1); // al pegar manda el punto de la pelota
    const [cad, hom, baja0, incl0, lado] = pose as unknown as number[]; let agacha = 0; // tronco adelante en la pelota baja
    const rap = Math.hypot(o.vx, o.vz);
    // Cansancio: respira hondo y rapido, y entre puntos se le cae el tronco. Al pegar no cambia nada.
    this.cansa += ((o.golpe ? 0 : (o.cansa ?? 0) * (o.animo === 'relajo' ? 1 : o.animo ? 0 : 0.3)) - this.cansa) * (1 - Math.exp(-(o.golpe ? 9 : 2.5) * dt));
    this.aire += dt * 3.4 * this.cansa; const sopla = Math.sin(this.tiempo * 2.1 + this.aire), hondo = sopla * this.cansa, inclB = incl0 + 21 * this.cansa + 2.2 * hondo;

    // --- 2. Raiz: hacia la red, y las caderas giran hacia donde corre ---
    const enGolpe = o.golpe ? suave(-0.75, -0.25, o.t) * (1 - suave(0.25, 0.55, o.t)) * (1 - (o.golpe === 'drive' ? 0.6 : 0) * suave(2, 4, rap) * suave(-0.3, -0.62, o.t)) : 0; // corriendo a una derecha los brazos siguen el paso; en el reves las dos manos van en la raqueta
    // Entre puntos camina de frente hacia donde va; en juego el cuerpo siempre mira la red.
    const paseo = o.animo === 'relajo' && !o.golpe && rap > 0.55 ? giroCorto(Math.atan2(o.vx, o.vz) - frenteYaw) : 0, vira = o.golpe === 'willy' && o.t < 0.35 ? Math.PI * 0.999 : 0;
    if (vira) { const m = this.a.zurdo ? -1 : 1; this.giro = m * Math.min(vira, Math.max(0, m * this.giro) + 8.5 * dt); } else this.giro += clamp(giroCorto(paseo - this.giro) * (1 - Math.exp(-(Math.abs(this.giro) > 1.6 ? 9 : 5) * dt)), -(o.animo ? 4 : 7) * dt, (o.animo ? 4 : 7) * dt);
    this.yaw = frenteYaw + this.giro;
    const raiz = this.c.raiz;
    raiz.position.set(o.x, 0, o.z); raiz.rotation.y = this.yaw;
    const cy = Math.cos(-this.yaw), sy = Math.sin(-this.yaw);
    const aLocal = (x: number, z: number, out: THREE.Vector3, y = 0) => { const X = (x - o.x) / k, Z = (z - o.z) / k; return out.set(X * cy + Z * sy, y / k, -X * sy + Z * cy); };
    // Inclinacion por aceleracion: el peso va hacia donde parte.
    const ax = clamp((o.vx - this.va.x) / dt, -14, 14), az = clamp((o.vz - this.va.y) / dt, -14, 14);
    this.va.set(o.vx, o.vz);
    const f6 = 1 - Math.exp(-6 * dt);
    // Frenada: baja la cadera y abre la base hacia donde iba, sin echarse atras.
    const para = rap > 0.3 ? -(ax * o.vx + az * o.vz) / rap : 0, quiere = (o.golpe && o.t < 0.02) || o.animo ? 0 : suave(4, 9, para) * suave(0.8, 2.4, rap);
    if (rap > 0.8) this.dirF.set(o.vx / rap, o.vz / rap);
    this.frena += (quiere - this.frena) * (1 - Math.exp(-(quiere > this.frena ? 16 : 4.5) * dt)); if (this.frena < 0.01) this.frena = 0;
    const br = this.frena, cede = para > 0 ? 0.008 : 0.022;
    this.inclV.x += ((ax * cede + o.vx * 0.008) - this.inclV.x) * f6; this.inclV.y += ((az * cede + o.vz * 0.008) - this.inclV.y) * f6;
    const ilx = this.inclV.x * cy + this.inclV.y * sy, ilz = -this.inclV.x * sy + this.inclV.y * cy;

    // --- 2b. Marcha: ciclos de Mixamo segun direccion y rapidez, vistos desde el jugador ---
    const de = this.desl += ((o.desl ?? 0) - this.desl) * (1 - Math.exp(-22 * dt)), pasoL = 1 - suave(0.05, 0.6, de);
    const M = this.marcha; M.avanzar(((o.vx * cy + o.vz * sy) / k) * pasoL, ((-o.vx * sy + o.vz * cy) / k) * pasoL, dt, enGolpe, !!o.golpe && o.t < 0.05 && Math.abs(cad) > 22 && cad * s * (o.vx * cy + o.vz * sy) > 0);
    if (de > 0.01) M.w = Math.min(M.w, 1 - suave(0.02, 0.85, de)); // al resbalar deja de dar pasos
    if (br > 0.01) M.w = Math.min(M.w, 1 - 0.8 * br);
    if (o.golpe === 'saque' && o.t < 0.5) M.w = Math.min(M.w, suave(0.3, 0.5, o.t)); // el salto del saque lo lleva hacia adelante, pero no corre
    if (o.golpe && o.t > 0) M.w = Math.min(M.w, 1 - suave(0, 0.12, o.t) * (1 - suave(0.9, 2.6, rap))); // al quedar detenido caen los dos pies
    this.tGesto += dt; const conGesto = !o.golpe && o.animo === this.gestoN && this.tGesto < 1.75 ? 1 : 0; this.gestoW += (conGesto - this.gestoW) * (1 - Math.exp(-9 * dt)); const gw = this.gestoW, gEsp = s > 0;
    this.espera += ((o.golpe || o.animo || rap > 0.6 ? 0 : 1) - this.espera) * (1 - Math.exp(-5 * dt)); const es = this.espera;
    const w = M.w, wT = w * (1 - enGolpe);

    // --- 3. Ajuste al punto real de la pelota ---
    let dx = 0, dy = 0, dz = 0, bajaExtra = 0;
    if (o.golpe && o.punto) {
      const w = o.t < 0 ? suave(-0.3, -0.01, o.t) : 1 - suave(0.03, 0.3, o.t);
      if (w > 0) {
        const p = aLocal(o.punto.x, o.punto.z, tmpA, o.punto.y), c0 = contacto(o.golpe, DULCE);
        dx = clamp(-p.x * s - c0[0], -0.55, 0.55) * w; dy = clamp(p.y - c0[1], -0.75, 0.5) * w; dz = clamp(p.z - c0[2], -0.5, 0.5) * w;
        bajaExtra = clamp(-dy * 0.52, -0.07, 0.28); agacha = clamp(-dy * (o.golpe === 'drive' && !o.lazo ? 46 : 34), 0, o.golpe === 'drive' && !o.lazo ? 23 : 15) * suave(-0.24, -0.06, o.t) * suave(0.45, 0.15, o.t) * (o.golpe === 'globoD' ? 0 : o.golpe === 'cortadoDrive' ? 0.6 : 1);
      }
    }
    if (o.golpe === 'drive' && !o.lazo) agacha += 7 * suave(-0.24, -0.02, o.t) * suave(0.8, 0.1, o.t) * (1 - suave(1.5, 3, rap)) * suave(0.25, 0.02, (o.punto?.y ?? 1) - 1.05) * (1 - Math.min(1, agacha / 12)); // el pecho va hacia la pelota, no hacia atras
    const incl = inclB + agacha;
    // --- 4. Split step: carga, despegue corto y caida ---
    let vuelo = 0, carga = 0;
    if (o.salto >= 0 && o.salto < 0.62) {
      const t = o.salto; carga = 0.07 * Math.sin(clamp(t / 0.14, 0, 1) * Math.PI) + 0.1 * Math.sin(clamp((t - 0.34) / 0.28, 0, 1) * Math.PI);
      const u = clamp((t - 0.12) / 0.24, 0, 1); vuelo = 0.075 * 4 * u * (1 - u);
    }
    const respira = hondo * 0.012 + sopla * 0.006 * (1 - suave(0.3, 1.5, rap)) + Math.sin(this.tiempo * 6.6) * 0.007 * (o.golpe || o.animo ? 0 : 1) * (1 - suave(0.3, 1.5, rap));

    // --- 5. Pies: apoyados hasta que el cuerpo los deja atras ---
    const ladoR = s > 0 ? 1 : 0; // indice 0 = pie izquierdo, 1 = derecho
    const yawPie = this.yaw, lx = o.vx * cy + o.vz * sy; // lx: rapidez hacia su izquierda
    const locF = this.dirF.x * cy + this.dirF.y * sy, guiaF = Math.abs(locF) > 0.35 ? (locF > 0 ? 0 : 1) : 1 - ladoR;
    const deseo = (i: number, out: THREE.Vector3, adelanto: number) => {
      const e = i === ladoR ? 18 : 21, d = -pose[e] * s, f = pose[e + 2];
      const X = d * Math.cos(yawPie) + f * Math.sin(yawPie), Z = -d * Math.sin(yawPie) + f * Math.cos(yawPie);
      const L = (i === guiaF ? 0.3 : -0.12) * br * k; return out.set(o.x + X * k + o.vx * adelanto + this.dirF.x * L, 0, o.z + Z * k + o.vz * adelanto + this.dirF.y * L);
    };
    this.piso = 0;
    if (!this.iniciada) for (let i = 0; i < 2; i++) { const p = this.pies[i]; deseo(i, p.pos, 0); p.de.copy(p.pos); p.u = 1; p.yaw = p.yaw0 = yawPie; }
    if (w > 0.6) for (let i = 0; i < 2; i++) { // manda el clip: el pie plantado lo sigue para retomar desde ahi
      const p = this.pies[i], t = tmpB.copy(this.tob[i]); p.pos.set(o.x + (t.x * cy - t.z * sy) * k, 0, o.z + (t.x * sy + t.z * cy) * k); p.de.copy(p.pos); p.u = 1; p.yaw = p.yaw0 = yawPie; p.alto = 0;
      if (t.y < 0.15 && this.tobY[i] >= 0.15) this.piso = rap; this.tobY[i] = t.y;
    } else {
      const arrastre = Math.abs(lx) > 0.7 && !(o.golpe && Math.abs(o.t) < 0.2), lead = arrastre ? 0.11 : 0.075, umbral = arrastre ? 0.12 : 0.1 + 0.115 * rap;
      const err = [0, 1].map((i) => deseo(i, tmpB, lead).distanceTo(this.pies[i].pos) + Math.abs(giroCorto(this.pies[i].yaw - yawPie)) * 0.12);
      // De lado: abre el pie de ese lado y despues junta el otro. Nunca se cruzan.
      const guia = lx > 0 ? 0 : 1, orden = arrastre ? (this.ult === guia ? [1 - guia, guia] : [guia, 1 - guia]) : err[0] > err[1] ? [0, 1] : [1, 0];
      for (const i of orden) {
        const p = this.pies[i], q = this.pies[1 - i];
        if (p.u >= 1 && err[i] > umbral && (q.u >= 1 || (rap > 1.8 && q.u > 0.62))) { p.u = 0; p.de.copy(p.pos); p.yaw0 = p.yaw; p.dur = arrastre ? clamp(0.24 - rap * 0.022, 0.15, 0.22) : clamp(0.3 - rap * 0.008, 0.2, 0.3) * (rap < 1 ? 0.85 : 1); this.ult = i; }
      }
      for (let i = 0; i < 2; i++) {
        const p = this.pies[i];
        if (o.golpe === 'saque' && this.sube[i] > 0.004) { p.pos.lerp(deseo(i, tmpB, 0), 1 - Math.exp(-18 * suave(-0.01, 0.06, o.t) * dt)); p.de.copy(p.pos); p.u = 1; p.alto = 0; continue; } // en el aire va derecho a donde cae
        if (p.u < 1) {
          p.u = Math.min(1, p.u + dt / p.dur); if (p.u >= 1) this.piso = Math.max(rap, 0.5);
          const t = deseo(i, tmpB, lead + (1 - p.u) * p.dur), e = p.u * p.u * (3 - 2 * p.u);
          p.pos.lerpVectors(p.de, t, e);
          p.alto = p.u >= 1 ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, p.u * 1.05))) * (arrastre ? 0.055 : 0.05 + 0.035 * rap);
          p.yaw = p.yaw0 + giroCorto(yawPie - p.yaw0) * e;
        }
      }
      if (!o.golpe) { // separacion minima: el pie que se mueve cede
        const sep = (this.pies[0].pos.x - this.pies[1].pos.x) * cy + (this.pies[0].pos.z - this.pies[1].pos.z) * sy, falta = (0.24 + 0.1 * M.lateral) * k - sep;
        if (falta > 0) { const i = this.pies[0].u < 1 ? 0 : this.pies[1].u < 1 ? 1 : -1; if (i >= 0) { const g = i ? -falta : falta; this.pies[i].pos.x += g * cy; this.pies[i].pos.z += g * sy; } }
      }
    }

    // Deslizada: el pie del lado hacia donde va se estira y resbala plano; el otro queda atras, doblado y en punta.
    if (this.guia < 0 && rap > 0.3) this.dirD.set(o.vx / rap, o.vz / rap);
    this.avanza = suave(0.05, 0.5, o.vx * this.dirD.x + o.vz * this.dirD.y); // al parar, los pies se clavan: para volver hay que dar un paso
    if (de > 0.01 && this.avanza > 0) {
      const ux = this.dirD.x, uz = this.dirD.y, loc = ux * cy + uz * sy; if (this.guia < 0) this.guia = Math.abs(loc) > 0.35 ? (loc > 0 ? 0 : 1) : ladoR;
      const e = suave(0.02, 0.85, de) * this.avanza, giroU = giroCorto(Math.atan2(ux, uz) - yawPie);
      for (let i = 0; i < 2; i++) {
        const p = this.pies[i], ad = i === this.guia, L = (ad ? 0.53 : -0.4) * k, a = 1 - Math.exp(-(ad ? 20 : 15) * dt) , sx = i ? -0.05 : 0.05;
        const X = o.x + ux * L + sx * cy * k, Z = o.z + uz * L + sx * sy * k;
        p.pos.x += o.vx * dt * e + (X - p.pos.x) * a * e; p.pos.z += o.vz * dt * e + (Z - p.pos.z) * a * e; p.de.copy(p.pos); if (de > 0.4) p.u = 1; p.alto *= Math.exp(-20 * dt * e);
        p.yaw += giroCorto(yawPie + clamp(giroU, -1.2, 1.2) * (ad ? 0.62 : 0.3) - p.yaw) * a * e;
      }
    } else if (de <= 0.01) this.guia = -1;

    // --- 6. Cadera y tronco ---
    const rebote = rap > 1.2 && w < 0.5 ? (this.pies[0].u < 1 && this.pies[1].u < 1 ? 0.02 : -0.02) : 0;
    let cadMeta = CAD - 0.025 * this.cansa - ((baja0 + bajaExtra) * (1 - 0.5 * de) + 0.2 * de + 0.07 * br * (1 - de)) - carga + vuelo + respira + rebote;
    if (es > 0.01) cadMeta += vaiven(this.tiempo, vG).y * es * 0.6;
    if (w > 0) cadMeta += (M.alto - 0.02 + 0.045 * M.lateral - bajaExtra - cadMeta) * w * (1 - 0.6 * enGolpe);
    this.cadY += (cadMeta - this.cadY) * (1 - Math.exp(-(vuelo > 0 || enGolpe > 0.5 ? 60 : 22) * dt)); cadMeta = this.cadY;
    const cadP = tmpC.set(0, cadMeta, 0);
    // El peso se corre hacia el pie de apoyo.
    const pI = aLocal(this.pies[0].pos.x, this.pies[0].pos.z, tmpD), pD = aLocal(this.pies[1].pos.x, this.pies[1].pos.z, tmpE);
    if (rap < 2) { const w = 0.35 * (1 - rap / 2); cadP.x += clamp((pI.x + pD.x) / 2, -0.15, 0.15) * w; cadP.z += clamp((pI.z + pD.z) / 2, -0.2, 0.2) * w; }
    if (o.golpe === 'saque') this.peso += (balanceo(o.t) + (o.t < -1.6 ? 0.018 * Math.sin(this.tiempo * 1.9) : 0) - this.peso) * (1 - Math.exp(-14 * dt)); else this.peso *= Math.exp(-7 * dt);
    cadP.z += this.peso;
    // El cuerpo entero viaja sobre los pies: atras al cargar, adelante al pegar. Tronco, hombros y manos van juntos.
    const uw = o.golpe ? unir(o.golpe, o.t, this.unM, o.lazo) : (this.unM.fill(0), 0), un = this.un, uo = this.unO, fu = Math.exp(-11 * dt); if (o.golpe !== this.unG) { this.unG = o.golpe; for (let i = 0; i < UNION; i++) uo[i] = un[i]; uo[UNION] = this.unW; for (let i = 0; i < UNION; i++) uo[i] -= this.unM[i]; uo[UNION] -= uw; } this.unW = uw + (uo[UNION] *= fu);
    for (let i = 0; i < UNION; i++) un[i] = this.unM[i] + (uo[i] *= fu); const viaja = 0.85 * (1 - suave(1.2, 3.5, rap)) * (1 - de), pesoX = -un[12] * s * viaja, pesoZ = un[13] * viaja; cadP.x += pesoX + this.aparta.x; cadP.z += pesoZ + this.aparta.z;
    if (es > 0.01) { cadP.x += vG.x * s * es * 0.7; cadP.z += vG.z * es * 0.7; }
    const inclinar = (q: THREE.Quaternion, f: number, giro: number, curva = 0) => { // curva: la espalda entra en la cintura y sale arriba
      e3.set((incl * RAD + ilz) * f + curva, 0, (-lado * RAD * s - ilx) * f);
      return q.setFromEuler(e3).multiply(qa.setFromAxisAngle(Y, giro));
    };
    const cadG = -cad * RAD * s, homG = -hom * RAD * s;
    inclinar(W.cadera, 0.5, cadG);
    inclinar(W.columna, 0.78, cadG * 0.55 + homG * 0.45 + this.acompana * 0.45, -0.07);
    inclinar(W.pecho, 1, homG + this.acompana, 0.07);
    // El tronco del clip manda mientras corre y cede cuando empieza el golpe.
    if (wT > 0.003) { W.cadera.slerp(M.W.cadera, w * (1 - enGolpe * 0.75)); const tr = wT * (1 - 0.55 * M.lateral); W.columna.slerp(M.W.columna, tr * 0.85); W.pecho.slerp(M.W.pecho, tr * 0.7); }
    for (const n of ['columna', 'pecho'] as Hueso[]) { if (es > 0.01 && gesto('espera', n, this.tiempo, s < 0, qa, true)) W[n].slerp(qa, es * 0.3); if (gw > 0.01 && gesto(this.gestoN, n, this.tGesto, gEsp, qa)) W[n].slerp(qa, gw * 0.7); }
    h.cadera.position.copy(cadP);
    const pos = this.P;
    pos.cadera.copy(cadP);
    const baja = (x: Hueso, p: Hueso) => { const a = REPOSO[x], b = REPOSO[p]; return pos[x].set(a[1] - b[1], a[2] - b[2], a[3] - b[3]).applyQuaternion(W[p]).add(pos[p]); };
    baja('columna', 'cadera'); baja('pecho', 'columna'); baja('cuello', 'pecho'); baja('homI', 'pecho'); baja('homD', 'pecho'); for (const l of ['I', 'D'] as const) { const j = (l === 'D') === s > 0 ? 6 : 9; pos[`hom${l}`].add(this.corrido[l].set(-un[j] * s, un[j + 1], un[j + 2]).clampLength(0, 0.05).add(tmpK.set(0, 0.018 * suave(0.1, 0.45, pose[j === 6 ? 6 : 15] - 1.49), 0)).applyQuaternion(W.pecho).add(this.cede2[l])); } baja('musI', 'cadera'); baja('musD', 'cadera');

    // --- 7. Raqueta y brazos ---
    const L = (i: number, out: THREE.Vector3) => out.set(-pose[i] * s, pose[i + 1], pose[i + 2]);
    const libre = 1 - enGolpe; // al correr los brazos acompanan
    const mano = L(5, tmpF); mano.x += pesoX; mano.z += pesoZ; mano.x -= dx * s; mano.y += dy; mano.z += dz;
    const alto = cadMeta - (CAD - baja0); if (!(o.golpe && o.punto && Math.abs(o.t) < 0.3)) mano.y += alto * libre;
    // Al correr las manos giran con el pecho y se acercan al braceo del clip.
    const giroP = wT > 0.003 ? Math.atan2(vz.set(0, 0, 1).applyQuaternion(W.pecho).x, vz.z) - homG : 0, bra = suave(2.6, 4.6, rap) * wT * 0.55 * (1 - M.lateral);
    const conPecho = (v: THREE.Vector3) => v.applyAxisAngle(Y, giroCorto(giroP));
    const braceo = (l: 'I' | 'D') => tmpJ.set(0, -LARGO.brazo, 0).applyQuaternion(M.W[`hom${l}`]).add(vx.set(0, -LARGO.antebrazo - LARGO.puno, 0).applyQuaternion(M.W[`cod${l}`])).add(pos[`hom${l}`]);
    conPecho(mano); if (bra > 0) mano.lerp(braceo(s > 0 ? 'D' : 'I'), bra);
    const eje = conPecho(L(8, tmpG).normalize()), cara = conPecho(L(11, tmpH));
    if (o.golpe && dy < -0.05) eje.y -= clamp(-dy * 0.5, 0, 0.4) * (o.golpe === 'saque' ? 0 : 1), eje.normalize();
    // La raqueta nunca atraviesa el suelo.
    const punta = mano.y + eje.y * 0.62; if (punta < 0.06) { eje.y += (0.06 - punta) / 0.62; eje.normalize(); }
    const R = s > 0 ? 'D' : 'I', O = s > 0 ? 'I' : 'D';
    // Ni la mano ni la raqueta entran al cuerpo: lo que quedaria adentro se corre hacia adelante o al costado. En el impacto manda el golpe.
    const fuera = o.golpe ? suave(0.02, 0.09, Math.abs(o.t)) : 1; this.libreImp = fuera;
    for (let v = 0; v < 5 && fuera > 0; v++) {
      if (hundido(this, mano, 0.075, tmpK)) mano.addScaledVector(tmpK, fuera);
      this.rodear(R, mano, fuera * 0.5); // a media fuerza: entera hacia saltar el codo
      for (const u of [0.12, 0.24, 0.34, 0.44, 0.54]) { tmpL.copy(mano).addScaledVector(eje, u);
        if (hundido(this, tmpL, u > 0.3 ? 0.13 : 0.03, tmpK)) { mano.addScaledVector(tmpK, 0.35 * fuera); eje.addScaledVector(tmpK, (0.55 * fuera) / u).normalize(); }
        const c = tmpK.copy(tmpL).sub(this.P.cabeza), l = c.length(), r = u > 0.3 ? 0.21 : 0.15; if (this.iniciada && l < r && l > 1e-3) eje.addScaledVector(c, (((r - l) / l) * 0.7 * fuera) / u).normalize(); }
    }
    // Ninguna muneca deja la raqueta apuntando de vuelta por el antebrazo: pasado ese angulo, se queda en el tope. Al impactar manda el golpe.
    if (this.iniciada) { const an = tmpK.set(0, -1, 0).applyQuaternion(W[`cod${R}`]), ang = an.angleTo(eje), libreI = o.golpe ? 1 - suave(0.09, 0.03, Math.abs(o.t)) : 1;
      if (ang > ATRAS && libreI > 0) { const ejeR = tmpL.crossVectors(an, eje); if (ejeR.lengthSq() < 0.02) ejeR.addScaledVector(this.tope, 0.3); ejeR.normalize(); this.tope.copy(ejeR); eje.applyAxisAngle(ejeR, -(ang - ATRAS) * libreI); } }
    // Fuera del impacto la cara de la raqueta gira con rapidez limitada: si el mango pasa apuntando justo hacia donde mira la cara, no da un salto.
    const alto0 = o.golpe === 'saque' || o.golpe === 'smash' ? 0.25 : 0, veloz = 200 * (o.golpe ? suave(-0.26 - alto0, -0.18 - alto0, o.t) * suave(0.3, 0.2, o.t) : 0);
    if (this.iniciada) { const g = this.ejeAnt.angleTo(eje), top = (24 + veloz) * dt; if (g > top) { tmpK.crossVectors(this.ejeAnt, eje); if (tmpK.lengthSq() > 1e-6) eje.copy(this.ejeAnt).applyAxisAngle(tmpK.normalize(), top); } } this.ejeAnt.copy(eje);
    tmpK.copy(cara).addScaledVector(eje, -cara.dot(eje)); if (tmpK.lengthSq() > 1e-6) { tmpK.normalize(); const c0 = this.caraAnt.addScaledVector(eje, -this.caraAnt.dot(eje));
      if (this.iniciada && c0.lengthSq() > 0.05) { c0.normalize(); const g = Math.atan2(tmpL.crossVectors(c0, tmpK).dot(eje), c0.dot(tmpK)), top = (22 + veloz) * dt; if (Math.abs(g) > top) tmpK.copy(c0).applyAxisAngle(eje, Math.sign(g) * top); }
      cara.copy(tmpK); this.caraAnt.copy(tmpK); }
    // La empunadura de cada golpe es fija: la palma no resbala por el mango. Si la muneca llega al tope, gira la raqueta con ella.
    const metaA = AGARRE[o.golpe ?? 'drive'], pasoA = clamp(giroCorto(metaA - this.agarre), -11 * dt, 11 * dt); this.agarre = this.iniciada ? this.agarre + pasoA : metaA;
    // El codo solo pasa el hombro en saques, remates y voleas altas. En la terminacion llega apenas sobre el.
    this.techo += ((o.golpe === 'saque' || o.golpe === 'smash' || (o.lazo && o.golpe && o.t > 0) ? 9 : -0.03) - this.techo) * (1 - Math.exp(-(o.golpe === 'saque' || o.golpe === 'smash' ? 30 : 12) * dt)); if (!this.iniciada && !o.golpe) this.techo = -0.03;
    this.armaS = o.golpe === 'saque' ? 0.9 * suave(-0.95, -0.72, o.t) * suave(-0.08, -0.2, o.t) : 0;
    this.giroMax = o.golpe === 'saque' || o.golpe === 'smash' ? 40 : 16;
    this.segundo = undefined; if (this.iniciada) this.nuca.set(0, 0.13, 0.02).applyQuaternion(W.cabeza).add(this.P.cabeza); else this.nuca.set(0, 9, 0);
    const manoR = this.brazo(R, mano, -s, eje, 1, cara, this.agarre * s);
    this.raqueta.grupo.position.copy(manoR);
    // Si la muneca llego a su tope, la raqueta se queda en el puno: fuera del impacto nunca se separa mas de 35 grados de la mano.
    { const hueco = tmpK.set(0, -Math.sin(0.38), Math.cos(0.38)).applyQuaternion(W[`man${R}`]), a = hueco.angleTo(eje), sobra = (a - 35 * RAD) * (o.golpe ? suave(0.03, 0.09, Math.abs(o.t)) : 1);
      if (this.iniciada && sobra > 0) { tmpL.crossVectors(eje, hueco); if (tmpL.lengthSq() > 1e-6) eje.applyAxisAngle(tmpL.normalize(), sobra); } }
    vy.copy(eje); vz.copy(cara).addScaledVector(vy, -cara.dot(vy));
    if (vz.lengthSq() < 1e-4) vz.set(0, 0, 1).addScaledVector(vy, -vy.z);
    vz.normalize();
    // La raqueta es igual por los dos lados: media vuelta no se ve, asi que nunca gira mas de 90 grados respecto del golpe.
    this.vuelta = giroCorto((this.palma[R] ?? 0) - this.agarre * s); const media = Math.atan(Math.tan(this.vuelta)) * (o.golpe ? suave(0.0, 0.07, Math.abs(o.t)) : 1); vz.applyAxisAngle(vy, media);
    vx.crossVectors(vy, vz); this.raqueta.grupo.quaternion.setFromRotationMatrix(m4.makeBasis(vx, vy, vz));
    this.altoAgarre += ((o.golpe === 'reves2' ? 0.088 : 0.25) - this.altoAgarre) * (1 - Math.exp(-14 * dt));
    const otra = L(14, tmpI); otra.x += pesoX; otra.z += pesoZ; otra.y += alto * libre; conPecho(otra); if (bra > 0) otra.lerp(braceo(s > 0 ? 'I' : 'D'), bra);
    const ag = clamp(pose[17], 0, 1) * (1 - suave(0.12, 0.45, bra));
    otra.lerp(tmpJ.copy(manoR).addScaledVector(eje, this.altoAgarre), ag);
    if (gw > 0.01 && gesto(this.gestoN, `hom${O}`, this.tGesto, gEsp, qa)) { // la mano libre hace el gesto; la otra sostiene la raqueta
      tmpJ.set(0, -LARGO.brazo, 0).applyQuaternion(qa).add(pos[`hom${O}`]); gesto(this.gestoN, `cod${O}`, this.tGesto, gEsp, qa); otra.lerp(tmpJ.add(vx.set(0, -LARGO.antebrazo - LARGO.puno, 0).applyQuaternion(qa)), gw);
    }
    this.c.abre.set(s > 0 ? 1 - suave(0.4, 0.9, ag) : 0, s > 0 ? 0 : 1 - suave(0.4, 0.9, ag));
    if (ge?.puno) this.c.abre.set(0, 0);
    this.c.aprieta.set(this.fuerzaB.I, this.fuerzaB.D);
    if (ag < 0.98) for (let v = 0; v < 3; v++) { if (hundido(this, otra, 0.075, tmpJ)) otra.addScaledVector(tmpJ, 1 - ag); this.rodear(O, otra, 1 - ag); // ni en el otro brazo
      const o = this.tramos[R]; for (let k = 0; k < 2; k++) { seg.set(o[k], o[k + 1]); seg.closestPointToPoint(otra, true, tmpJ); tmpL.copy(otra).sub(tmpJ); const q = tmpL.length(); if (q < 0.12 && q > 1e-4) otra.addScaledVector(tmpL, ((0.12 - q) / q) * (1 - ag)); } }
    this.segundo = O;
    const mL = this.brazo(O, otra, s, ag > 0.5 ? eje : vz.set(0, 1, 0.3), suave(0.4, 0.9, ag), cara, -s * AGARRE_DOS + this.vuelta);
    this.apartar(!!o.golpe);
    raiz.updateMatrixWorld(true); { // la pelota: sobre la palma, entre los dedos si el brazo cuelga, o bajo la palma al botarla
      const d = tmpJ.set(0, -1, 0).applyQuaternion(W[`cod${O}`]), cae = suave(0.6, 0.95, -d.y), b = bt.w; this.manoLibre.copy(mL).addScaledVector(d, 0.05 * cae * (1 - b)); this.manoLibre.y += 0.045 * (1 - cae) * (1 - b) - 0.04 * b; raiz.localToWorld(this.manoLibre); if (bt.bola > 0) this.manoLibre.y = bt.bola * k; }
    this.puntaRaqueta.copy(manoR).addScaledVector(eje, DULCE); raiz.localToWorld(this.puntaRaqueta);

    const topeP = o.golpe === 'saque' || o.golpe === 'smash' || o.golpe === 'willy' || o.animo || o.gesto || ge ? 9 : 0.1 + 0.5 * suave(1.3, 3.6, rap);
    this.topePie = topeP > 1 ? 9 : this.topePie > 1 ? 0.6 : this.topePie + (topeP - this.topePie) * (1 - Math.exp(-16 * dt));
    // --- 8. Piernas ---
    // Los pies pivotean con la cadera: el de atras casi todo, el de adelante la mitad. Asi la torsion no se la lleva la ingle.
    for (let i = 0; i < 2; i++) { const atras = (cad > 0) === (i === ladoR); this.pivote[i] += (cadG * (atras ? 0.8 : 0.55) - this.pivote[i]) * (1 - Math.exp(-20 * dt)); }
    // Al soltar el golpe el talon de atras se levanta.
    const suelta = o.golpe === 'drive' || o.golpe === 'reves2' ? suave(-0.12, 0.12, o.t) * (1 - suave(0.3, 0.55, o.t)) : 0;
    if (o.golpe && suelta > 0) this.talonPie = (o.golpe === 'drive') === (ladoR === 1) ? 1 : 0;
    this.talon += (suelta * 0.6 - this.talon) * (1 - Math.exp(-16 * dt)); this.cadG = Math.atan2(vz.set(0, 0, 1).applyQuaternion(W.cadera).x, vz.z);
    // Saque: despega una decima antes de pegar, la pierna de atras se dobla hacia arriba y cae sobre el pie de adelante.
    { const t = o.golpe === 'saque' ? o.t : 9; this.empuja = 0.62 * suave(-0.17, -0.09, t) * suave(0.2, 0.08, t); this.sube[1 - ladoR] = 0.135 * suave(-0.1, 0.0, t) * suave(0.21, 0.07, t); this.sube[ladoR] = (0.16 * suave(-0.11, 0.0, t) + 0.24 * suave(0.03, 0.24, t)) * suave(0.62, 0.3, t); }
    this.pierna('I', 0, 1, vuelo); this.pierna('D', 1, -1, vuelo);
    this.velW.set(o.vx, o.vz);
    raiz.updateMatrixWorld(true); this.plantar(rap, de, vuelo, dt); this.doblar('I', 0); this.doblar('D', 1);

    // --- 9. La cabeza sigue la pelota ---
    const ojo = aLocal(o.mira.x, o.mira.z, tmpA, o.mira.y).sub(baja('cabeza', 'cuello').setY(cadMeta + 0.76)), lh = Math.hypot(ojo.x, ojo.z);
    // Con la pelota justo encima no hay un "hacia donde" claro: se prefiere el frente.
    // Nadie mira hacia atras girando solo el cuello: si la pelota ya paso, la sigue un poco con el pecho, y cuando queda a la espalda vuelve al frente.
    const lejosY = giroCorto(Math.atan2(ojo.x, ojo.z + Math.max(0, 0.9 - lh)) - homG), atras = o.golpe ? 1 : 1 - suave(2.1, 2.9, Math.abs(lejosY)), gira = clamp(lejosY, -1.25, 1.25) * atras;
    this.acompana += ((o.golpe ? 0 : clamp(gira - Math.sign(gira) * Math.min(0.55, Math.abs(gira)), -0.4, 0.4)) - this.acompana) * (1 - Math.exp(-(o.golpe ? 9 : 4) * dt));
    const gy = gira + homG, gx = clamp(-Math.atan2(ojo.y, Math.max(lh, 0.3)), -0.8, 0.6) * (0.35 + 0.65 * atras);
    // Parte y frena de a poco, como una cabeza que pesa.
    const mv = this.mirada; if (!this.iniciada) { mv[0] = gy; mv[1] = gx; mv[2] = mv[3] = 0; }
    for (let i = 0; i < 2; i++) { const w = i ? 13 : 14, x = i ? gx : gy; mv[i + 2] = clamp((mv[i + 2] + w * w * (x - mv[i]) * dt) / (1 + 2 * w * dt), -8.5, 8.5); mv[i] += mv[i + 2] * dt; }
    e3.set(mv[1], mv[0], 0, 'YXZ'); this.miraQ.setFromEuler(e3); e3.order = 'XYZ'; this.cuello += ((o.golpe ? CUELLO : 0.95) - this.cuello) * (1 - Math.exp(-6 * dt));
    // Respecto del pecho: gira hasta 66 grados, pero hacia atras o de lado se dobla poco; lo que falte lo hacen los ojos.
    qa.copy(W.pecho).invert().multiply(this.miraQ); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w);
    const giroC = clamp(2 * Math.atan2(qa.y, qa.w), -this.cuello, this.cuello); vy.copy(Y).applyQuaternion(qa); const doblez = Math.acos(clamp(vy.y, -1, 1)), dl = Math.hypot(vy.x, vy.z) || 1, ux = vy.x / dl, uz = vy.z / dl;
    const tope = 1 / Math.hypot(ux / 0.42, uz / (uz < 0 ? (o.golpe === 'smash' ? 0.68 : 0.56) : 0.75)), dob = doblez > tope * 0.6 ? tope * (0.6 + 0.4 * Math.tanh((doblez / tope - 0.6) / 0.4)) : doblez;
    this.miraQ.copy(W.pecho).multiply(qa.setFromAxisAngle(vz.set(uz, 0, -ux), dob)).multiply(qb.setFromAxisAngle(Y, giroC));
    W.cabeza.copy(this.miraQ); W.cuello.copy(W.pecho).slerp(this.miraQ, 0.5);

    // --- 9b. La ropa llega con un poco de atraso y se pasa apenas, como tela colgando ---
    { const T = this.ropa, w = 17, z = 0.42, gx = Math.atan2(vz.set(0, 0, 1).applyQuaternion(W.columna).x, vz.z) + this.yaw, meta4 = [o.x + (this.P.cadera.x * cy - this.P.cadera.z * sy) * k, this.P.cadera.y * k, o.z + (this.P.cadera.x * sy + this.P.cadera.z * cy) * k, 0];
      if (!this.iniciada) { T.fill(0); meta4.forEach((x, i) => { T[i] = x; }); T[3] = T[8] = gx; }
      T[8] += giroCorto(gx - T[8]); meta4[3] = T[8]; const n = Math.ceil(dt / 0.009), q = dt / n;
      for (let i = 0; i < 4; i++) { const v = i === 0 ? o.vx : i === 2 ? o.vz : 0; for (let j = 0; j < n; j++) { T[i + 4] += (w * w * (meta4[i] - T[i]) - 2 * z * w * (T[i + 4] - v * 0.8)) * q; T[i] += T[i + 4] * q; } }
      const lx = (T[0] - meta4[0]) / k, ly = (T[1] - meta4[1]) / k, lz = (T[2] - meta4[2]) / k, m = Math.hypot(lx, ly, lz), c = m > 1e-5 ? (0.045 * Math.tanh(m / 0.045)) / m : 0;
      vx.set((lx * cy + lz * sy) * c, ly * c * 0.7, (-lx * sy + lz * cy) * c).applyQuaternion(qa.copy(W.columna).invert()); const al = Math.sin(this.tiempo * 19) * 0.0012 * Math.min(4, rap);
      this.c.mueve.set(vx.x + al, vx.y, vx.z + al * 0.6, 0.3 * Math.tanh((T[3] - meta4[3]) / 0.3)); }

    // --- 10. De orientaciones absolutas a locales ---
    for (const n of HUESOS) { const p = REPOSO[n][0]; h[n].quaternion.copy(W[n]); if (p) h[n].quaternion.premultiply(qa.copy(W[p]).invert()); }
    raiz.updateMatrixWorld(true);
    this.capsulas();
    this.iniciada = true;
  }
  readonly P = Object.fromEntries(HUESOS.map((n) => [n, new V3()])) as Record<Hueso, THREE.Vector3>;

  /** Brazo de dos huesos: el codo cae hacia abajo y afuera, y sube cuando la mano va sobre el hombro. */
  private brazo(l: 'I' | 'D', meta: THREE.Vector3, sx: number, eje: THREE.Vector3, toma: number, cara: THREE.Vector3, agarre: number) {
    const hom = this.P[`hom${l}`], a = LARGO.brazo, b = LARGO.antebrazo;
    const r = REPOSO[`hom${l}`], p = REPOSO.pecho; this.c.h[`hom${l}`].position.set(r[1] - p[1], r[2] - p[2], r[3] - p[3]).add(rA.copy(this.corrido[l]).applyQuaternion(qa.copy(this.W.pecho).invert()));
    const d = bA.copy(meta).sub(hom), sube = suave(-0.1, 0.35, meta.y - hom.y), max = (a + b) * 0.992; let n = 1;
    const polo0 = bB.set(sx * (0.45 + sube * 1.1), -1 + sube * 0.7, -0.45 + sube * 0.1).applyQuaternion(qa.copy(this.W.pecho).slerp(qb.identity(), 0.3)), polo = bJ;
    // El codo sale hacia donde lo llevaba el jugador real, mientras el brazo va doblado. Estirado no hay codo que ubicar.
    { const j = (l === 'D') === this.s > 0 ? 0 : 3, un = this.un, m = Math.hypot(un[j], un[j + 1], un[j + 2]), c = this.unW * suave(0.025, 0.09, m); if (c > 0.01) { rC.set(0, 0, 1).applyQuaternion(this.W.pecho); polo0.normalize().lerp(rA.set((-un[j] * this.s) / m, un[j + 1] / m, un[j + 2] / m).applyAxisAngle(Y, Math.atan2(rC.x, rC.z)), c); } }
    // Al armar el saque el codo va afuera y a la altura del hombro, no pegado al tronco.
    if (this.armaS > 0.01 && (l === 'D') === this.s > 0) polo0.normalize().lerp(rA.set(sx, 0.05, -0.45).normalize().applyQuaternion(this.W.pecho), this.armaS);
    // Manda el mango: la mano lo rodea siempre igual y la muneca y el codo se acomodan. `giroM` es donde queda la palma alrededor del mango.
    const e1 = bL.copy(cara).addScaledVector(eje, -cara.dot(eje)); if (e1.lengthSq() < 1e-6) e1.set(eje.z, 0, -eje.x); e1.normalize(); const e2 = bM.crossVectors(eje, e1), zm = bN; let giroM = this.palma[l] ?? NaN;
    // Si el antebrazo ya va muy torcido, el codo cede.
    polo0.applyAxisAngle(rA.copy(d).normalize(), this.cede[l] * toma);
    const apuro = this.despejar(l, meta = bQ.copy(meta), polo0, toma > 0.98 ? this.libreImp : toma > 0.5 ? 0 : 1);
    const u = bE, f = bF, hd = bK.copy(this.dirM[l] ?? d).normalize(), codo = bC; bP.set(0, 0, 0);
    for (let v = 0; v < 8; v++) {
      d.copy(meta).addScaledVector(hd, -LARGO.puno).sub(bP).sub(hom); n = d.length();
      if (v === 1 && n > max) { hom.addScaledVector(d, Math.min(0.07, n - max) / n); this.c.h[`hom${l}`].position.copy(rA.copy(hom).sub(this.P.pecho).applyQuaternion(qa.copy(this.W.pecho).invert())); d.copy(meta).addScaledVector(hd, -LARGO.puno).sub(bP).sub(hom); n = d.length(); }
      n = clamp(n, 0.1, max); d.normalize();
      polo.copy(polo0).addScaledVector(d, -polo0.dot(d)).normalize(); if (this.frentes[`polo${l}`] && v < 7) { rA.copy(this.frentes[`polo${l}`]); rA.addScaledVector(d, -rA.dot(d)); if (rA.lengthSq() > 1e-4) polo.copy(rA.normalize()); } else { this.bajarCodo(l, d, n, polo, (this.armaS > 0 && (l === 'D') === this.s > 0 ? Math.min(this.techo, 0.45 - 0.5 * this.armaS) : this.techo) + 0.35 * Math.max(0, meta.y - hom.y), sx); polo.copy(this.limitar(`polo${l}`, d, polo, Math.min(48, 14 + 26 * suave(0.93, 0.99, n / max) + 40 * apuro))); this.codoLibre(l, d, n, polo, sx); }
      const x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x));
      codo.copy(hom).addScaledVector(d, x).addScaledVector(polo, y); bD.copy(hom).addScaledVector(d, n);
      u.copy(codo).sub(hom).normalize(); f.copy(bD).sub(codo).normalize(); if (v === 7) break;
      const antes = bO.copy(hd); hd.copy(f);
      if (toma > 0) {
        const p1 = f.dot(e1), p2 = f.dot(e2), sen = Math.hypot(p1, p2), ang = Math.atan2(p2, p1), g0 = this.palma[l], corto = giroCorto(ang - agarre), sigue = g0 === undefined ? corto : giroCorto(g0 - agarre) + giroCorto(ang - g0), dif = Math.abs(sigue) < Math.PI + 0.6 ? sigue : corto, meta1 = agarre + Math.sign(dif) * Math.max(0, Math.abs(dif) - CEDE); // cerca de media vuelta sigue por el mismo lado: no salta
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
    // El codo se dobla hacia adelante del brazo.
    const plano = bG.copy(f).addScaledVector(u, -f.dot(u)); if (plano.lengthSq() < 1e-4) plano.copy(polo).negate();
    this.rodar(`hom${l}`, u, plano);
    const plano2 = bG.copy(u).addScaledVector(f, -u.dot(f)).negate(); if (plano2.lengthSq() < 1e-4) plano2.copy(polo).negate();
    // La muneca gira hasta 145 grados respecto del codo; la mitad la hace el antebrazo, al cruzarse cubito y radio.
    const e = rA.copy(f).negate(); plano2.addScaledVector(e, -plano2.dot(e)).normalize();
    if (toma > 0) { // la mano queda fija al mango; el antebrazo reparte el giro
      zm.applyQuaternion(qa.setFromUnitVectors(hd, f)); let g = Math.atan2(rC.crossVectors(plano2, zm).dot(e), plano2.dot(zm)); const ga = this.torsion[l]; if (ga !== undefined) g = ga + giroCorto(g - ga); if (Math.abs(g) > 3.6) g = giroCorto(g); this.torsion[l] = g;
      const recto = suave(0.92, 0.985, n / max), tieso = 1.3 + 1.2 * recto; // con el brazo estirado gira entero desde el hombro
      this.cede[l] += (clamp(-Math.sign(g) * Math.max(0, Math.abs(g + this.cede[l]) - 1.2), -tieso, tieso) - this.cede[l]) * (1 - Math.exp(-(14 + 20 * recto) * this.paso));
      orientar(this.W[`cod${l}`], f, this.limitar(`cod${l}`, rA.copy(f).negate(), bG.copy(plano2).applyAxisAngle(rA, g * 0.74), 45)); zm.applyQuaternion(qa.setFromUnitVectors(f, hd));
      if (toma > 0.98) { orientar(this.W[`man${l}`], hd, zm); this.frentes[`man${l}`] = (this.frentes[`man${l}`] ?? new V3()).copy(zm); } else this.rodar(`man${l}`, hd, zm);
    } else {
      delete this.torsion[l]; this.cede[l] *= Math.exp(-8 * this.paso);
      let g = Math.atan2(rC.crossVectors(plano2, eje).dot(e), plano2.dot(eje)); if (Math.abs(g) > 2.1) g = Math.sign(g) * 2.1 * (Math.PI - Math.abs(g)) / (Math.PI - 2.1); // ahi la muneca ya no llega: vuelve de a poco al centro, sin saltar de un lado al otro
      this.rodar(`cod${l}`, f, bG.copy(plano2).applyAxisAngle(rA.copy(f).negate(), g * 0.5)); this.rodar(`man${l}`, f, bI.copy(plano2).applyAxisAngle(rA.copy(f).negate(), g));
    }
    // Tope de rapidez de la muneca: lo que falte lo alcanza en el cuadro siguiente.
    const rel = qa.copy(this.W[`cod${l}`]).invert().multiply(this.W[`man${l}`]), ra = this.relM[l];
    if (ra) { const an = ra.angleTo(rel), mx = 62 * this.paso; if (an > mx) { rel.copy(qb.copy(ra).slerp(rel, mx / an)); this.W[`man${l}`].copy(this.W[`cod${l}`]).multiply(rel); } ra.copy(rel); } else this.relM[l] = rel.clone();
    return this.fin[l === 'D' ? 1 : 0].copy(fin);
  }
  /** Si el codo quedaria mas alto que el techo (metros sobre el hombro), rueda hacia abajo por el lado de afuera sin mover la mano. */
  private bajarCodo(l: 'I' | 'D', d: THREE.Vector3, n: number, polo: THREE.Vector3, techo: number, sx: number) {
    const a = LARGO.brazo, b = LARGO.antebrazo, x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x)), alto = Math.sqrt(Math.max(1e-6, 1 - d.y * d.y)); if (y < 0.02 || alto < 0.15 || d.y * x + polo.y * y <= techo) return;
    const cs = clamp((techo - d.y * x) / y / alto, -1, 1), A = rB.set(0, 1, 0).addScaledVector(d, -d.y).multiplyScalar(1 / alto), B = rC.crossVectors(d, A), afuera = vx.set(sx, 0, -0.3).applyQuaternion(this.W.pecho);
    const ya = this.frentes[`polo${l}`] ?? polo, lado = ya.dot(B) * 3 + polo.dot(B) + afuera.dot(B) * 0.6 > 0 ? 1 : -1; polo.copy(A).multiplyScalar(cs).addScaledVector(B, lado * Math.sqrt(1 - cs * cs)).normalize();
  }
  private libreImp = 1; private corrido = { I: new V3(), D: new V3() };
  /** Codos, hombros y peso del jugador real en este instante, ya suavizados. */ private un = new Float64Array(UNION); private unM = new Float64Array(UNION); private unW = 0; private unO = new Float64Array(UNION + 1); private unG?: NombreGolpe;
  /** Codo y muneca de cada brazo en este cuadro, para que el segundo brazo esquive al primero. */ private tramos = { I: [new V3(), new V3(), new V3()], D: [new V3(), new V3(), new V3()] }; private segundo?: 'I' | 'D'; private cede2 = { I: new V3(), D: new V3() };
  /** Cuanto choca el brazo con el tronco, la cabeza y el otro brazo si el codo sale hacia `polo`. En `sC` queda hacia donde sale la parte alta del brazo. */
  private choque(l: 'I' | 'D', d: THREE.Vector3, polo: THREE.Vector3, x: number, y: number, n: number) {
    const hom = this.P[`hom${l}`], codo = sA.copy(hom).addScaledVector(d, x).addScaledVector(polo, y), wr = sB.copy(hom).addScaledVector(d, n), p = sD, s = sE; let c = 0; sC.set(0, 0, 0); let mayor = 0;
    for (const u of ALTOS) { const h = hundido(this, p.copy(hom).lerp(codo, u), 0.036, s); if (h > 0) { c += h; if (h > mayor) { mayor = h; sC.copy(s); } } }
    for (const u of BAJOS) { p.copy(codo).lerp(wr, u); c += hundido(this, p, 0.04, s); const q = p.distanceTo(this.nuca); if (q < 0.145) c += 0.145 - q; }
    if (this.segundo === l) { const o = this.tramos[l === 'I' ? 'D' : 'I']; c += Math.max(0, 0.088 - entre(codo, wr, o[1], o[2])) * 2 + Math.max(0, 0.09 - entre(hom, codo, o[1], o[2], 0.35)) * 2 + Math.max(0, 0.09 - entre(codo, wr, o[0], o[1])) * 2; }
    return c;
  }
  /** Un brazo no llega al otro lado a traves del pecho: si la linea del hombro a la mano lo cruza, la mano da la vuelta por delante. */
  private rodear(l: 'I' | 'D', mano: THREE.Vector3, w: number) {
    const h = this.P[`hom${l}`]; for (const u of [0.45, 0.65, 0.85]) if (hundido(this, sA.copy(h).lerp(mano, u), 0.03, sB)) mano.addScaledVector(sB, (0.6 * w) / u);
    const m = (LARGO.brazo + LARGO.antebrazo + LARGO.puno) * 0.985, n = mano.distanceTo(h); if (n > m) mano.sub(h).multiplyScalar(1 + (m / n - 1) * w).add(h);
  }
  /** El codo puede rodar alrededor de la linea hombro-muneca sin mover la mano. Si donde esta choca, va al lugar libre mas cercano. */
  private codoLibre(l: 'I' | 'D', d: THREE.Vector3, n: number, polo: THREE.Vector3, sx: number) {
    const a = LARGO.brazo, b = LARGO.antebrazo, x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x)), meta = this.cede2[l], k = 1 - Math.exp(-22 * this.lapso);
    let queda = this.choque(l, d, polo, x, y, n);
    if (queda > 0.002 && y > 0.03) {
      const p0 = sF.copy(polo), q0 = this.giroCodo[l]; let mejor = 0, costo = queda * 60;
      for (let i = 1; i <= 26; i++) { const g = (i & 1 ? sx : -sx) * Math.ceil(i / 2) * 0.13; const c = this.choque(l, d, rA.copy(p0).applyAxisAngle(d, g), x, y, n) * 60 + Math.abs(g) * 0.35 + Math.abs(g - q0) * 0.25; if (c < costo - 1e-4) { costo = c; mejor = g; } }
      for (const h of [0.06, -0.06, 0.03, -0.03, 0.015, -0.015, 0.008, -0.008]) { const g = mejor + h * sx, c = this.choque(l, d, rA.copy(p0).applyAxisAngle(d, g), x, y, n) * 60 + Math.abs(g) * 0.35 + Math.abs(g - q0) * 0.25; if (c < costo - 1e-4) { costo = c; mejor = g; } }
      mejor *= suave(0.002, 0.012, queda); const tope = (queda > 0.03 ? 24 : 15) * this.paso, g = this.iniciada ? clamp(mejor, -tope, tope) : mejor; this.giroCodo[l] = mejor; polo.copy(p0).applyAxisAngle(d, g).normalize(); this.frentes[`polo${l}`]?.copy(polo); queda = this.choque(l, d, polo, x, y, n);
    } else this.giroCodo[l] *= Math.exp(-14 * this.paso);
    // Lo que falta lo pone el omoplato: el hombro se adelanta y se abre, hasta 5 cm.
    const w = sC; if (queda > 0.004 && w.lengthSq() > 0) w.multiplyScalar(1.5).add(rA.copy(meta)).clampLength(0, 0.05); else w.copy(meta).multiplyScalar(Math.exp(-5 * this.paso)); meta.lerp(w, k);
    { const w = clamp((n - 0.24) / 0.25, 0, 1), q = 1 - w * w * (3 - 2 * w); this.fuerzaB[l] += (q - this.fuerzaB[l]) * (1 - Math.exp(-16 * this.paso)); }
    const t = this.tramos[l]; t[0].copy(this.P[`hom${l}`]); t[1].copy(t[0]).addScaledVector(d, x).addScaledVector(polo, y); t[2].copy(t[0]).addScaledVector(d, n);
  }
  /** Pelota encima del cuerpo: el tronco se saca del camino de los brazos, hasta 9 cm. La mano no se mueve de la pelota. */
  private aparta = new V3(); private apartaM = new V3();
  private apartar(pega: boolean) {
    const m = this.apartaM, p = sA, s = sB; let mayor = 0; sC.set(0, 0, 0);
    if (pega && this.iniciada) for (const l of ['I', 'D'] as const) { const t = this.tramos[l]; for (const [i, u] of [[0, 0.6], [0, 0.85], [1, 0.1], [1, 0.35], [1, 0.6], [1, 0.85]]) { const h = hundido(this, p.copy(t[i]).lerp(t[i + 1], u), 0.036, s); if (h > mayor) { mayor = h; sC.copy(s).setY(0).setLength(h); } } }
    if (mayor > 0.004) m.copy(this.aparta).addScaledVector(sC, -1.2).clampLength(0, 0.09); else m.multiplyScalar(Math.exp(-6 * this.paso));
    this.aparta.lerp(m, 1 - Math.exp(-28 * this.paso));
  }
  /** Las partes del cuerpo como capsulas, para que se hagan sombra entre ellas (tela.ts). */
  private capsulas() {
    const { a, b } = this.c.cap, m = this.c.raiz.matrix, k = this.k; let i = 0;
    const poner = (p: THREE.Vector3, q: THREE.Vector3, r: number) => { sA.copy(p).applyMatrix4(m); a[i].set(sA.x, sA.y, sA.z, r * k); b[i++].copy(q).applyMatrix4(m); }, en = (h: Hueso, x: number, y: number, z: number, o: THREE.Vector3) => o.set(x, y, z).applyQuaternion(this.W[h]).add(this.P[h]);
    poner(en('cabeza', 0, 0.09, 0.02, sB), en('cabeza', 0, 0.13, 0.02, sC), 0.092); poner(en('pecho', 0, 0.12, 0, sB), en('cadera', 0, 0.02, 0, sC), 0.135);
    for (const l of ['I', 'D'] as const) { en(`hom${l}`, 0, 0, 0, sB); en(`hom${l}`, 0, -LARGO.brazo, 0, sC); poner(sB, sC, 0.047); en(`cod${l}`, 0, -LARGO.antebrazo - 0.08, 0, sB); poner(sC, sB, 0.036);
      en(`mus${l}`, 0, 0, 0, sB); sC.copy(this.P[`rod${l}`]); poner(sB, sC, 0.075); poner(sC, sB.copy(this.P[`pie${l}`]), 0.048); }
  }
  /** Cuanto aprieta cada biceps: crece al doblar el codo. */ private fuerzaB = { I: 0, D: 0 };
  private giroCodo = { I: 0, D: 0 }; private nuca = new V3();
  /** Corre el codo (y si hace falta la mano) para que el brazo pase por fuera del tronco. */
  private despejar(l: 'I' | 'D', meta: THREE.Vector3, polo0: THREE.Vector3, peso: number) { let mucho = 0;
    const hom = this.P[`hom${l}`], a = LARGO.brazo, b = LARGO.antebrazo, d = sA, codo = sB, wr = sC, p = sD, s = sE, polo = sF;
    for (let v = 0; v < 6; v++) {
      wr.copy(meta).addScaledVector(this.dirM[l] ?? d.copy(meta).sub(hom).normalize(), -LARGO.puno); d.copy(wr).sub(hom); const n = clamp(d.length(), 0.1, (a + b) * 0.992); d.normalize();
      const x = clamp((a * a - b * b + n * n) / (2 * n), -a, a), y = Math.sqrt(Math.max(0, a * a - x * x)); polo.copy(polo0).addScaledVector(d, -polo0.dot(d)); const lp = polo.length() || 1; polo.multiplyScalar(1 / lp);
      codo.copy(hom).addScaledVector(d, x).addScaledVector(polo, y); wr.copy(hom).addScaledVector(d, n); let toca = false;
      for (const u of [0.05, 0.35, 0.6, 0.85]) if (hundido(this, p.copy(codo).lerp(wr, u), 0.045, s)) { toca = true; if (!v) mucho = Math.max(mucho, s.length()); polo0.addScaledVector(s, ((1.15 - u) * lp * 0.8) / Math.max(y, 0.06)); if (peso > 0) meta.addScaledVector(s, u * 0.55 * peso); }
      if (!toca) break;
    }
    return suave(0.01, 0.06, mucho);
  }
  /** Pie que resbala en este cuadro, en el mundo. */ get resbala() { return this.desl > 0.35 && this.guia >= 0 ? this.pies[this.guia].pos : undefined; }
  piso = 0; /* rapidez con que un pie toco el suelo en este cuadro, para el sonido de pasos */ private tobY = [0, 0]; private agarre = 0; private vuelta = 0; private relM: Partial<Record<'I' | 'D', THREE.Quaternion>> = {}; private tope = new V3(1, 0, 0); private fin = [new V3(), new V3()]; private dirM: Partial<Record<'I' | 'D', THREE.Vector3>> = {}; private palma: Partial<Record<'I' | 'D', number>> = {}; private torsion: Partial<Record<'I' | 'D', number>> = {}; private cede = { I: 0, D: 0 };

  private tob = [new V3(), new V3()]; private cadG = 0;
  private pisa = [0, 1].map(() => { const m = new THREE.Mesh(PISA_G, PISA_M); m.renderOrder = 1; return m; });
  /** Lo que pide la animacion para cada pie, antes de clavarlo. */ private pide = [0, 1].map(() => ({ t: new V3(), polo: new V3(), q: new Q4() })); private planta = new Planta(); private pun = [new V3(), new V3()]; private cadW = [new V3(), new V3()]; private ejeC = new V3();
  /** Pasa de lo que pide la animacion a pies clavados o dando un paso. Se clava la punta: el talon sube y baja libre. */
  private plantar(rap: number, desl: number, vuelo: number, dt: number) {
    const m = this.c.raiz, inv = bA; for (let i = 0; i < 2; i++) { const q = this.pide[i], l = i ? 'D' : 'I'; m.localToWorld(this.pun[i].set(0, -LARGO.tobillo, 0.12).applyQuaternion(q.q).add(q.t)); this.pun[i].y = Math.max(0, this.pun[i].y - vuelo * 1.05 * this.k); m.localToWorld(this.cadW[i].copy(this.P[`mus${l}`])); }
    const x = this.ejeC.set(1, 0, 0).applyQuaternion(this.W.cadera).applyQuaternion(m.quaternion).setY(0).normalize();
    const antes = [this.pun[0].y, this.pun[1].y]; this.planta.ancho = this.marcha.lateral * this.marcha.w; this.planta.avanzar(this.pun, x, this.cadW, (LARGO.muslo + LARGO.pierna) * 1.03 * this.k, rap, desl * this.avanza, this.k, dt, this.a.zurdo ? 1 : 0, this.velW.x, this.velW.y);
    for (let i = 0; i < 2; i++) { const p = this.planta.pie[i], g = this.pun[i], q = this.pide[i]; inv.set(p.pos.x, m.position.y, p.pos.z); m.worldToLocal(inv); const y = q.t.y; bB.set(0, -LARGO.tobillo, 0.12).applyQuaternion(q.q); q.t.x = inv.x - bB.x; q.t.z = inv.z - bB.z; q.t.y = y + (g.y - antes[i] + Math.max(0, p.alto - g.y)) / this.k;
      const s = this.pisa[i], h = Math.max(0, m.position.y + q.t.y * this.k - LARGO.tobillo * this.k), g2 = Math.max(0.01, 1 - h * 3.2); if (!s.parent) this.grupo.add(s); s.position.set(p.pos.x, 0.006, p.pos.z); this.grupo.worldToLocal(s.position); s.rotation.y = this.yaw; s.scale.set(0.3 * g2 * this.k, 1, 0.5 * g2 * this.k); }
  }
  private pierna(l: 'I' | 'D', i: number, sx: number, vuelo: number) {
    const cad = this.P[`mus${l}`], pie = this.pies[i], raiz = this.c.raiz, a = LARGO.muslo, b = LARGO.pierna;
    const t = this.grupo.localToWorld(bA.copy(pie.pos)); raiz.worldToLocal(t);
    const yaw = giroCorto(pie.yaw - this.yaw) + sx * 0.2;
    let y = LARGO.tobillo + pie.alto / this.k + vuelo * 1.05 + this.sube[i], punta = Math.max(this.empuja, Math.min(1.5, this.sube[i] * 3.8)) + (pie.u < 1 ? Math.sin(Math.PI * pie.u) * (0.42 + 0.33 * Math.cos(Math.PI * pie.u)) - 0.12 * Math.sin(Math.PI * clamp((pie.u - 0.7) / 0.3, 0, 1)) : 0);
    const dh = Math.hypot(t.x - cad.x, t.z - cad.z), max = (a + b) * 0.996;
    // Si la pierna no alcanza, sube el talon (y al saltar, todo el pie).
    const yMin = cad.y - Math.sqrt(Math.max(0.05, max * max - dh * dh));
    if (yMin > y) { punta += clamp((yMin - y) * 5, 0, 0.85); y = yMin; }
    t.y = y;
    const yawF = yaw + this.pivote[i], rodilla = yawF + clamp(0.5 * giroCorto(this.cadG - yawF), -0.5, 0.5);
    const w = this.marcha.w, M = this.marcha.W, polo = bC.set(Math.sin(rodilla) + sx * 0.12, 0.05, Math.cos(rodilla)).normalize(), talon = this.talonPie === i ? this.talon : 0;
    e3.set(punta, yaw, 0, 'YXZ'); qa.setFromEuler(e3); const antes = bD.set(0, -LARGO.tobillo, 0.12).applyQuaternion(qa);
    e3.set(punta + talon, yawF, 0, 'YXZ'); const pieQ = this.W[`pie${l}`].setFromEuler(e3); e3.order = 'XYZ';
    t.add(antes).sub(bE.set(0, -LARGO.tobillo, 0.12).applyQuaternion(pieQ)); // pivotea sobre la punta, que no se mueve
    if (w > 0.003) { // el pie donde lo pone el clip, con la zancada ajustada a la rapidez
      const f = bD.copy(this.P.cadera).add(bE.set((REPOSO[`mus${l}`][1]), REPOSO[`mus${l}`][2] - CAD, REPOSO[`mus${l}`][3] - REPOSO.cadera[3]).applyQuaternion(M.cadera));
      f.y += this.marcha.alto - this.P.cadera.y; f.add(tramo(`mus${l}`, `rod${l}`).applyQuaternion(M[`mus${l}`])).add(tramo(`rod${l}`, `pie${l}`).applyQuaternion(M[`rod${l}`]));
      const D = this.marcha.dir, q = f.x * D.x + f.z * D.z; f.addScaledVector(D, q * (this.marcha.amp - 1)); f.y += Math.max(0, f.y - LARGO.tobillo - 0.03) * 1 * Math.max(0, this.marcha.amp - 1); // zancada larga, talon mas alto
      t.lerp(f, w); polo.lerp(bF.set(0, 0, 1).applyQuaternion(M[`mus${l}`]), w).normalize(); pieQ.slerp(M[`pie${l}`], w);
    }
    t.y = Math.min(t.y, LARGO.tobillo + this.topePie + vuelo * 1.05);
    const o = this.pide[i]; o.t.copy(t); if (this.planta.lista) { o.polo.lerp(polo, 1 - Math.exp(-45 * this.lapso)).normalize(); o.q.rotateTowards(pieQ, 22 * this.lapso); } else { o.polo.copy(polo); o.q.copy(pieQ); }
  }
  private doblar(l: 'I' | 'D', i: number) {
    const cad = this.P[`mus${l}`], a = LARGO.muslo, b = LARGO.pierna, max = (a + b) * 0.996, { t, polo } = this.pide[i];
    this.tob[i].copy(t);
    const d = bB.copy(t).sub(cad), n = clamp(d.length(), 0.3, max); d.normalize();
    polo.addScaledVector(d, -polo.dot(d)).normalize();
    const x = (a * a - b * b + n * n) / (2 * n), h = Math.sqrt(Math.max(0, a * a - x * x));
    { // cada rodilla se queda de su lado: nunca atraviesa la otra
      const cx = bG.set(i ? -1 : 1, 0, 0).applyQuaternion(this.W.cadera), lat = bF.copy(cad).addScaledVector(d, x).addScaledVector(polo, h).sub(this.P.cadera).dot(cx), min = 0.062; if (lat < min && h > 0.02) { polo.addScaledVector(cx, Math.min(0.9, (min - lat) / h)).addScaledVector(d, -polo.dot(d)).normalize(); } }
    const rod = bD.copy(cad).addScaledVector(d, x).addScaledVector(polo, h), fin = bE.copy(cad).addScaledVector(d, n);
    const mus = orientar(this.W[`mus${l}`], bF.copy(rod).sub(cad), polo).multiply(RECTO[`mus${l}`]);
    const sobra = pasado(this.W.cadera, mus, 0.82); if (sobra) { qa.setFromAxisAngle(d, -sobra * 1.05); polo.applyQuaternion(qa); rod.copy(cad).addScaledVector(d, x).addScaledVector(polo, h); orientar(mus, bF.copy(rod).sub(cad), polo).multiply(RECTO[`mus${l}`]); }
    orientar(this.W[`rod${l}`], bF.copy(fin).sub(rod), polo).multiply(RECTO[`rod${l}`]); this.P[`rod${l}`].copy(rod); this.P[`pie${l}`].copy(fin);
    const pie = this.W[`pie${l}`].copy(this.pide[i].q), vira = pasado(this.W[`rod${l}`], pie, 0.6); if (vira) pie.multiply(qa.setFromAxisAngle(EJE_Y, vira)); // el tobillo gira poco: el resto lo pone la pierna
  }
}
const [tmpA, tmpB, tmpC, tmpD, tmpE, tmpF, tmpG, tmpH, tmpI, tmpJ, tmpK, tmpL] = Array.from({ length: 12 }, () => new V3());
const [bA, bB, bC, bD, bE, bF, bG, bT, bP, bI, bJ, bK, bL, bM, bN, bO] = Array.from({ length: 16 }, () => new V3());
const [bQ, sA, sB, sC, sD, sE, sF] = Array.from({ length: 7 }, () => new V3());
const [rA, rB, rC] = Array.from({ length: 3 }, () => new V3()), CUELLO = 1.15;
const AFLOJA = 34, ATRAS = 2.1, MUNECA = 1.0, DIAG = 0.38, PALMA = 0.0306, vG = new V3();
/** Peso en el saque: atras al bajar los brazos, y de ahi sin parar hacia la red. Metros de la cadera. */
const balanceo = (t: number) => 0.04 * (1 - suave(-1.7, -1.25, t)) - 0.06 * suave(-1.7, -1.25, t) * (1 - suave(-1.15, -0.45, t)) + 0.09 * suave(-1.15, -0.4, t) * (1 - suave(-0.4, -0.08, t)) + 0.17 * suave(0.0, 0.26, t) * (1 - suave(0.45, 0.95, t));
/** Pasa manos y raqueta de la vista de la cancha a la del pecho (`v` -1) o al reves (`v` 1). `g` es el giro de los hombros en grados. */
function girarManos(p: Float64Array, g: number, v: number) { const c = Math.cos(g * RAD), n = Math.sin(g * RAD) * v; for (const i of [5, 8, 11, 14]) { const x = p[i], z = p[i + 2]; p[i] = x * c + z * n; p[i + 2] = z * c - x * n; } }
/** Donde queda la palma alrededor del mango (radianes, desde la cara que golpea): semi-western en el drive, continental en cortados, voleas y saque. Fotos `agarre-*`. */
const AGARRE: Record<NombreGolpe, number> = { drive: -1.05, reves2: 0.8, reves1: 0.26, cortado: 1, cortadoDrive: -1.1, voleaD: -0.5, voleaR: 0.9, smash: 1.1, saque: -1.6, dejadaR: 1, dejadaD: -1.1, globoR: 1, globoD: -1.2, willy: -0.85 }, AGARRE_DOS = -1.05, CEDE = 0.85;
const tramo = (a: Hueso, b: Hueso) => bT.set((REPOSO[b][1]) - (REPOSO[a][1]), REPOSO[b][2] - REPOSO[a][2], REPOSO[b][3] - REPOSO[a][3]);
/** Mancha suave bajo cada pie: se achica al levantarlo. Es lo que hace que el cuerpo pese sobre el suelo. */
const PISA_G = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), PISA_M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u; void main(){ u = uv-.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ float d = max(0., 1.-length(u)*2.); gl_FragColor = vec4(0., 0., 0., .5*d*d*(3.-2.*d)); }' });
const EJE_Y = new V3(0, 1, 0), qP = new Q4();
/** Cuanto hay que devolver el giro de un hueso respecto del anterior para no pasar de `max` radianes. */
function pasado(padre: THREE.Quaternion, hijo: THREE.Quaternion, max: number) { qP.copy(padre).invert().multiply(hijo); const g = giroCorto(2 * Math.atan2(qP.y, qP.w)); return Math.abs(g) > max ? -Math.sign(g) * (Math.abs(g) - max) : 0; }
const qa = new Q4(), qb = new Q4(), e3 = new THREE.Euler();
const ALTOS = [0.45, 0.6, 0.8, 1], BAJOS = [0.25, 0.5, 0.75, 1], seg = new THREE.Line3(), eA = new V3(), eB = new V3();
/** Distancia entre dos tramos, por muestreo; el primero desde `de`. */
function entre(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, de = 0) { let m = 9; for (let i = 0; i <= 4; i++) { eA.copy(a).lerp(b, de + (1 - de) * i * 0.25); eB.copy(d).sub(c); const t = clamp(eB.dot(sG.copy(eA).sub(c)) / (eB.lengthSq() || 1), 0, 1); m = Math.min(m, eA.distanceTo(eB.multiplyScalar(t).add(c))); } return m; }
const sG = new V3();
