import * as THREE from 'three';
import { REPOSO, type Hueso } from './huesos';
import { RITMO, TRANSICIONES, UNIDAD } from './transiciones';
export const MUEVE = ['cadera', 'columna', 'pecho', 'homI', 'codI', 'homD', 'codD', 'musI', 'rodI', 'pieI', 'musD', 'rodD', 'pieD'] as const, NU = MUEVE.length, Y = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), pa = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const corto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), otro = (h: Hueso) => (/[ID]$/.test(h) ? h.slice(0, -1) + (h.endsWith('I') ? 'D' : 'I') : h) as Hueso, rumbo = (q: THREE.Quaternion) => Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
export interface Tramo { nombre: string; para: boolean; a: number; b: number; dir: number; q: Float32Array; alto: Float32Array; v: Float32Array; d: Float32Array; pie: Float32Array; cad: Float32Array }
export const TRANSITO = { pie: 1, apoya: 0.03, cad: 0.05, fin: 0.05, rap: 0.1, falta: 0.16, tope: 0.3, lento: 0.75, rapido: 2.5, alcanza: 0.12, hondo: 0.04, frena: 4.5, parte: 4.5, lejos: 1.4, choca: 1.9, espalda: 0.6 };
const CORTES: [string, keyof typeof TRANSICIONES, boolean, number, number, number][] = [['frena', 'frena', true, 0, 22, 0], ['clava', 'cambia', true, 0, 23, 0], ['empuja', 'cambia', false, 23, 51, Math.PI], ['parte', 'parte', false, 6, 41, -Math.PI / 2]];
const TRAMOS: Tramo[] = CORTES.flatMap(([nombre, f, para, a, b, dir]) => [1, -1].map((e) => {
  const F = TRANSICIONES[f], n = F.length, q = new Float32Array(n * NU * 4), L = MUEVE.map(() => new THREE.Quaternion()), alto = new Float32Array(n), v = new Float32Array(n), d = new Float32Array(n), pie = new Float32Array(n * 6), cad = new Float32Array(n), D = dir * e, sx = Math.sin(D), cz = Math.cos(D), av = (r: number[]) => (r[0] * e * sx + r[2] * cz) / 1000;
  F.forEach((r, i) => {
    MUEVE.forEach((h, k) => { const [x, y, z] = [0, 1, 2].map((c) => r[3 + k * 3 + c] / UNIDAD), g = Math.hypot(x, y, z), s = g > 1e-7 ? Math.sin(g / 2) / g : 0.5; L[k].set(x * s, y * s, z * s, Math.cos(g / 2)); const p = MUEVE.indexOf(REPOSO[h][0] as (typeof MUEVE)[number]); if (p >= 0) L[k].premultiply(L[p]); });
    MUEVE.forEach((h, k) => { const w = L[e > 0 ? k : MUEVE.indexOf(otro(h) as (typeof MUEVE)[number])], o = (i * NU + k) * 4; qa.set(w.x, w.y * e, w.z * e, w.w); if (i && qa.x * q[o - NU * 4] + qa.y * q[o + 1 - NU * 4] + qa.z * q[o + 2 - NU * 4] + qa.w * q[o + 3 - NU * 4] < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); qa.toArray(q, o); });
    alto[i] = r[1] / 1000; cad[i] = corto(rumbo(qa.fromArray(q, i * NU * 4)) - D);
    (['I', 'D'] as const).forEach((l, j) => { v3.set(0, 0, 0); for (const [x, y] of [['cadera', `mus${l}`], [`mus${l}`, `rod${l}`], [`rod${l}`, `pie${l}`]] as [Hueso, Hueso][]) { const A = REPOSO[x], B = REPOSO[y]; v3.add(pa.set(B[1] - A[1], B[2] - A[2], B[3] - A[3]).applyQuaternion(qa.fromArray(q, (i * NU + MUEVE.indexOf(x as (typeof MUEVE)[number])) * 4))); } pie[i * 6 + j * 3] = v3.x * sx + v3.z * cz; pie[i * 6 + j * 3 + 1] = v3.x * cz - v3.z * sx; pie[i * 6 + j * 3 + 2] = v3.y + alto[i] - REPOSO.pieD[2]; });
    d[i] = av(r);
  });
  for (let i = 0; i < n; i++) { const x = Math.max(0, i - 1), y = Math.min(n - 1, i + 1); v[i] = Math.max(0, ((d[y] - d[x]) * RITMO) / (y - x)); }
  const fin = Math.max(...d.subarray(a, b + 1)), ini = d[a]; for (let i = 0; i < n; i++) d[i] = para ? fin - d[i] : d[i] - ini;
  return { nombre, para, a, b, dir: D, q, alto, v, d, pie, cad };
}));
/** Elige el tramo de animación que mejor sigue desde donde están los pies y lo avanza al paso del jugador. */
export class Transito {
  tramo?: Tramo; t = 0; alto = 0; costo = 0; rum = 0;
  private lee(a: Float32Array) { const i = Math.min(a.length - 2, Math.floor(this.t)); return a[i] + (a[i + 1] - a[i]) * (this.t - i); }
  /** ¿Tiene los dos pies en el suelo en este cuadro? */
  get firme() { const x = this.tramo!, i = Math.min(x.b, Math.round(this.t)) * 6; return x.pie[i + 2] < 0.05 && x.pie[i + 5] < 0.05; }
  get rapidez() { return this.tramo ? this.lee(this.tramo.v) : 0; }
  elegir(para: boolean, v: number, falta: number, rum: number, cad: number, fin: number, pies: readonly THREE.Vector3[], apoya: readonly boolean[], vuelve = false) {
    const T = TRANSITO, sx = Math.sin(rum), cz = Math.cos(rum), P = pies.flatMap((p) => [p.x * sx + p.z * cz, p.x * cz - p.z * sx]), g0 = corto(cad - rum), f0 = corto(fin - rum), tras = Math.max(1.9, Math.abs(corto(rum)) + 0.3); let mejor = T.tope, m: Tramo | undefined, t = 0;
    for (const x of TRAMOS) if (x.para === para) { const f = corto(x.cad[x.b] - f0), base = para ? T.fin * f * f + (x.nombre === 'clava' && !vuelve ? T.hondo : 0) : 0;
      for (let i = x.a; i < x.b - 2; i++) { if (para && (x.d[i] > falta * 1.25 + 0.1 || x.d[i] < falta * 0.45)) continue; const r = Math.log(Math.max(v, 0.3) / Math.max(x.v[i], 0.3)), q = para ? Math.log(Math.max(falta, 0.08) / Math.max(x.d[i], 0.08)) : 0, g = corto(x.cad[i] - g0); let c = base + T.rap * r * r + T.falta * q * q + T.cad * g * g; if (c >= mejor) continue;
        for (let j = 0; j < 2; j++) { const o = i * 6 + j * 3, a = x.pie[o] - P[j * 2], l = x.pie[o + 1] - P[j * 2 + 1], alza = x.pie[o + 2] > 0.06; c += T.pie * (a * a + l * l) * (apoya[j] ? 1.3 : 0.6) + (alza === apoya[j] ? T.apoya : 0); }
        for (let j = i; j <= x.b && c < mejor; j += 3) { const e = Math.abs(corto(x.cad[j] + rum)) - tras; if (e > 0) c += T.espalda * e * e; }
        if (c < mejor) { mejor = c; m = x; t = i; } } }
    if (!m) return false; this.tramo = m; this.t = t; this.costo = mejor; this.rum = rum; return true;
  }
  /** Gira el tramo con la carrera; avisa si el jugador ya va para otro lado. */
  sigue(rum: number, v: number, dt: number) { const d = corto(rum - this.rum), m = 7 * Math.min(1, v) * dt; if (Math.abs(d) > 1.2) return false; this.rum += Math.min(m, Math.max(-m, d)); return true; }
  /** Avanza y deja en W la postura girada hacia donde corre. Devuelve falso cuando el tramo se acabó. */
  avanzar(v: number, falta: number, dt: number) {
    const x = this.tramo!; let r = v / Math.max(0.35, this.rapidez); if (x.para) { let i = Math.floor(this.t); while (i < x.b && x.d[i] > falta) i++; r = Math.max(r, (i - this.t) / (RITMO * TRANSITO.alcanza)); }
    this.t += dt * RITMO * Math.min(TRANSITO.rapido, Math.max(TRANSITO.lento, r)); if (this.t < x.b) return true; this.t = x.b; return false; }
  poner(W: Record<Hueso, THREE.Quaternion>) {
    const x = this.tramo!, i = Math.min(x.b - 1, Math.floor(this.t)), r = this.t - i, g = this.rum - x.dir, q = x.q, s = NU * 4; let tuerce = 0; this.alto = this.lee(x.alto); qb.setFromAxisAngle(Y, g);
    for (let k = 0; k < NU; k++) { const o = (i * NU + k) * 4, w = W[MUEVE[k]].set(q[o] + (q[o + s] - q[o]) * r, q[o + 1] + (q[o + 1 + s] - q[o + 1]) * r, q[o + 2] + (q[o + 2 + s] - q[o + 2]) * r, q[o + 3] + (q[o + 3 + s] - q[o + 3]) * r).normalize().premultiply(qb); if (k === 1) w.premultiply(qa.setFromAxisAngle(Y, -0.25 * rumbo(w))); else if (k === 2) tuerce = -0.5 * rumbo(w); if (k > 1 && k < 7) w.premultiply(qa.setFromAxisAngle(Y, tuerce)); }
  }
}
