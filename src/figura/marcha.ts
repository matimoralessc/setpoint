import * as THREE from 'three';
import { HUESOS, MUSLO, REPOSO, type Hueso } from './huesos';

export interface Pista { nombre: string; dur: number; vx: number; vz: number; canal(h: Hueso, r: 'giro' | 'lugar'): ArrayLike<number> }
interface Paso { dur: number; vel: number; ang: number; n: number; q: Float32Array; p: Float32Array; pie: Float32Array; medio?: number[] }
const PASOS: Record<string, Paso> = {};
const NH = HUESOS.length, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), Y2 = new THREE.Vector3(), Y3 = new THREE.Vector3();
export function cargarPasos(l: Pista[]) {
  for (const a of l) {
    const p = a.canal('cadera', 'lugar'), n = p.length / 3, P = Float32Array.from(p), q = new Float32Array(n * NH * 4), W = HUESOS.map(() => new THREE.Quaternion());
    for (let i = 0; i < n; i++) { HUESOS.forEach((h, k) => {
      const c = a.canal(h, 'giro'), pa = REPOSO[h][0]; W[k].set(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3]).normalize(); if (pa) W[k].premultiply(W[HUESOS.indexOf(pa)]);
      const o = (i * NH + k) * 4; if (i && W[k].x * q[o - NH * 4] + W[k].y * q[o + 1 - NH * 4] + W[k].z * q[o + 2 - NH * 4] + W[k].w * q[o + 3 - NH * 4] < 0) W[k].set(-W[k].x, -W[k].y, -W[k].z, -W[k].w); W[k].toArray(q, o);
    });
    P[i * 3 + 1] += MUSLO * Math.max(...(['musI', 'musD'] as Hueso[]).map((h) => Y2.set(0, 1, 0).applyQuaternion(W[HUESOS.indexOf(h)]).y)); }
    const ang = Math.atan2(a.vx, a.vz), pie = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) (['I', 'D'] as const).forEach((l, j) => {
      Y2.set(0, 0, 0); for (const [h, b] of [['cadera', `mus${l}`], [`mus${l}`, `rod${l}`], [`rod${l}`, `pie${l}`]] as [Hueso, Hueso][]) { const A = REPOSO[h], B = REPOSO[b]; Y3.set(B[1] - A[1], B[2] - A[2], B[3] - A[3]).applyQuaternion(qa.fromArray(q, (i * NH + HUESOS.indexOf(h)) * 4)); Y2.add(Y3); }
      pie[i * 4 + j * 2] = Y2.x * Math.sin(ang) + Y2.z * Math.cos(ang); pie[i * 4 + j * 2 + 1] = Y2.y + P[i * 3 + 1] - REPOSO.pieD[2];
    });
    PASOS[a.nombre] = { dur: a.dur, vel: Math.hypot(a.vx, a.vz), ang, n, q, p: P, pie }; if (a.nombre === 'correAtras') PASOS.correAtrasE = espejado(PASOS.correAtras);
  }
}
function espejado(a: Paso): Paso {
  const q = new Float32Array(a.q.length), p = new Float32Array(a.p.length), pie = new Float32Array(a.pie.length), m = Math.round((a.n - 1) / 2);
  for (let i = 0; i < a.n; i++) { const j = (i + m) % (a.n - 1);
    HUESOS.forEach((h, k) => { const o = (j * NH + HUESOS.indexOf(otroLado(h))) * 4, d = (i * NH + k) * 4, g = i && q[d - NH * 4] * a.q[o] - q[d + 1 - NH * 4] * a.q[o + 1] - q[d + 2 - NH * 4] * a.q[o + 2] + q[d + 3 - NH * 4] * a.q[o + 3] < 0 ? -1 : 1; q[d] = a.q[o] * g; q[d + 1] = -a.q[o + 1] * g; q[d + 2] = -a.q[o + 2] * g; q[d + 3] = a.q[o + 3] * g; });
    p[i * 3] = -a.p[j * 3]; p[i * 3 + 1] = a.p[j * 3 + 1]; p[i * 3 + 2] = a.p[j * 3 + 2]; for (let l = 0; l < 2; l++) for (let c = 0; c < 2; c++) pie[i * 4 + l * 2 + c] = a.pie[j * 4 + (1 - l) * 2 + c]; }
  return { ...a, q, p, pie };
}
export const hayPasos = () => !!PASOS.corre;
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const corto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const CRUZA: [number, number] = [3.6, 4.5], PEGA: [number, number] = [0.8, 1.6], VUELTA: [number, number] = [100, 125], LADO: [number, number] = [40, 75];
const TRONCO: Partial<Record<Hueso, number>> = { columna: 0.75, pecho: 0.5, cuello: 0.3, cabeza: 0.2, homI: 0.5, codI: 0.5, manI: 0.5, homD: 0.5, codD: 0.5, manD: 0.5 };

const otroLado = (h: Hueso) => (/[ID]$/.test(h) ? h.slice(0, -1) + (h.endsWith('I') ? 'D' : 'I') : h) as Hueso;

export class Marcha {
  w = 0; alto = 0; lateral = 0; amp = 1; fase = 0; readonly dir = new THREE.Vector3(0, 0, 1);
  readonly W = Object.fromEntries(HUESOS.map((h) => [h, new THREE.Quaternion()])) as Record<Hueso, THREE.Quaternion>;
  private modo = 0; private rum = 0; private izq = true; private iz = 1; private pesos: [Paso, number, number][] = [];
  constructor(private espejo = false) {}
  sube = false;
  avanzar(vx: number, vz: number, dt: number, golpe = 0, mira = 0, arranca = 0, anda = 1, pies?: readonly THREE.Vector3[]) {
    if (!hayPasos()) return; const e = this.espejo ? -1 : 1; vx *= e;
    const v = Math.hypot(vx, vz), parte = this.w < 0.12, va = corto(Math.atan2(vx, vz) - this.rum), tope = 12 * S(0.15, 0.9, v) * dt; if (parte || (Math.abs(va) > 2.1 && v > 0.3)) this.rum += va; else this.rum += Math.min(tope, Math.max(-tope, va));
    const a = this.rum = corto(this.rum), r = corto(a - mira * e), g = Math.abs(r) * 57.3, q = 30 * S(3, 4.5, v), rapido = Math.max(arranca, S(CRUZA[0], CRUZA[1], v), golpe * S(PEGA[0], PEGA[1], v));
    const suelto = 1 - S(50, 78, g) - S(112, 135, g), modo = suelto + (1 - 2 * S(VUELTA[0] + q, VUELTA[1] + q, g) - suelto) * rapido;
    if (parte) this.modo = modo; this.modo += Math.min(5.5 * dt, Math.max(-5.5 * dt, modo - this.modo)); const mo = this.modo, cr = Math.abs(mo), ad = Math.max(0, mo), at = Math.max(0, -mo), l = 1 - cr;
    const meta = v < 0.05 ? 0 : cr * S(0.45, 1.0, v) + l * S(0.8, 1.5, v) * (1 - golpe), cf = Math.max(S(1.9, 3.2, v), arranca), cb = S(1.5, 2.3, v), de = S(LADO[0], LADO[1], g), sen = Math.sin(a - mira * e * 0.5); if (parte || Math.abs(sen) > 0.2) this.izq = sen > 0; this.iz = parte ? +this.izq : Math.min(1, Math.max(0, this.iz + (this.izq ? 9 : -9) * dt)); const iz = this.iz;
    this.sube = meta > this.w + 0.05; this.w += (meta - this.w) * (1 - Math.exp(-(meta > this.w ? 11 : 13) * dt)); if (this.w < 0.004) { this.w = 0; if (meta === 0) return; }
    const L = this.pesos; L.length = 0; const pon = (n: string, w: number) => { if (w > 0.01) { const p = PASOS[n]; L.push([p, w, corto(a - p.ang)]); } }, es = S(-25, 25, corto(r - Math.PI) * -57.3);
    pon('camina', ad * (1 - cf)); pon('corre', ad * cf * (1 - de)); pon('ladoI', ad * cf * de * iz); pon('ladoD', ad * cf * de * (1 - iz)); pon('atras', at * (1 - cb)); pon('correAtras', at * cb * (1 - es)); pon('correAtrasE', at * cb * es); pon('pasoI', l * iz); pon('pasoD', l * (1 - iz));
    this.lateral += (l - this.lateral) * (1 - Math.exp(-10 * dt));
    if (!L.length) return; let t = 0, zan = 0, vm = 0; for (const [p, w] of L) { t += w; zan += w * p.vel * p.dur; vm += w * p.vel; } zan /= t; vm /= t;
    this.amp = Math.min(1.3 - 0.18 * l, Math.max(0.62, Math.sqrt(v / vm))); if (parte && pies) this.calzar(pies, t, Math.sin(a), Math.cos(a), e); this.fase = (this.fase + (v * dt * anda) / (zan * this.amp)) % 1; this.dir.set(Math.sin(a) * e, 0, Math.cos(a));
    this.alto = 0;
    HUESOS.forEach((h, k) => {
      const W = this.W[this.espejo ? otroLado(h) : h]; let x = 0, y = 0, z = 0, w = 0;
      for (const [p, pe, giro] of L) {
        const u = this.fase * (p.n - 1), i = Math.min(p.n - 2, Math.floor(u)), r = u - i, o = (i * NH + k) * 4, s = NH * 4, q = p.q;
        qa.set(q[o] + (q[o + s] - q[o]) * r, q[o + 1] + (q[o + 1 + s] - q[o + 1]) * r, q[o + 2] + (q[o + 2 + s] - q[o + 2]) * r, q[o + 3] + (q[o + 3 + s] - q[o + 3]) * r).normalize();
        qa.premultiply(qb.setFromAxisAngle(Y, giro * (TRONCO[h] ?? 1))); const m = x * qa.x + y * qa.y + z * qa.z + w * qa.w < 0 ? -pe : pe; x += qa.x * m; y += qa.y * m; z += qa.z * m; w += qa.w * m;
        if (k === 0) this.alto += (p.p[i * 3 + 1] + (p.p[i * 3 + 4] - p.p[i * 3 + 1]) * r) * (pe / t);
      }
      W.set(x, y * e, z * e, w).normalize();
    });
  }
  private calzar(pies: readonly THREE.Vector3[], t: number, sx: number, cz: number, e: number) {
    const A = [0, 1].map((j) => { const p = pies[e < 0 ? 1 - j : j]; return p.x * e * sx + p.z * cz; }); let mejor = 9e9;
    for (let k = 0; k < 40; k++) {
      let c = 0; for (let j = 0; j < 2; j++) { let d = 0, y = 0; for (const [p, w] of this.pesos) { const o = Math.round((k / 40) * (p.n - 1)) * 4 + j * 2; d += (p.pie[o] * w) / t; y += (p.pie[o + 1] * w) / t; } c += (d * this.amp - A[j]) ** 2 + 0.3 * y * y; }
      if (c < mejor) { mejor = c; this.fase = k / 40; }
    }
  }
}
export function gesto(nombre: string, h: Hueso, t: number, espejo: boolean, o: THREE.Quaternion, vuelve = false) {
  const p = PASOS[nombre]; if (!p) return false; const n = espejo ? otroLado(h) : h, k = HUESOS.indexOf(n);
  const f = vuelve ? (t / p.dur) % 1 : t / p.dur, u = Math.min(p.n - 1.001, Math.max(0, f * (p.n - 1))), i = Math.floor(u), r = u - i, j = (i * NH + k) * 4, s = NH * 4, q = p.q;
  o.set(q[j] + (q[j + s] - q[j]) * r, q[j + 1] + (q[j + 1 + s] - q[j + 1]) * r, q[j + 2] + (q[j + 2 + s] - q[j + 2]) * r, q[j + 3] + (q[j + 3 + s] - q[j + 3]) * r).normalize();
  if (espejo) o.set(o.x, -o.y, -o.z, o.w); return true;
}
export function vaiven(t: number, o: THREE.Vector3) {
  const p = PASOS.espera; if (!p) return o.set(0, 0, 0); const u = ((t / p.dur) % 1) * (p.n - 1), i = Math.min(p.n - 2, Math.floor(u)), r = u - i;
  if (!p.medio) { p.medio = [0, 0, 0]; for (let k = 0; k < p.n * 3; k++) p.medio[k % 3] += p.p[k] / p.n; }
  const e = (k: number) => p.p[i * 3 + k] + (p.p[i * 3 + 3 + k] - p.p[i * 3 + k]) * r - p.medio![k]; return o.set(e(0), e(1), e(2));
}
