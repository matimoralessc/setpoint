import * as THREE from 'three';
const V3 = THREE.Vector3, S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, corto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const PLANTA = { suelta: 0.2, bajo: 0.03, junta: 0.21, cerca: 0, empuja: 5, lento: 0.45, paso: [40, 800], alza: 0.09, sube: 3.6, baja: 2.6, posa: 2.2, tuerce: 1, desliza: [0.15, 0.4], torcido: [0.25, 0.45], pivota: 8 };
/** Alto que necesita un pie para ir a esta velocidad sin rozar el suelo. */
const alto = (v: number) => { const [a, b] = PLANTA.paso; return v > 0 ? (Math.sqrt(a * a + 4 * b * v) - a) / (2 * b) : 0; };
interface Apoyo { pos: THREE.Vector3; de: THREE.Vector3; u: number; dur: number; propio: boolean; ant: THREE.Vector3; va: THREE.Vector3; alto: number; ade: number; falta: THREE.Vector3; vy: number; abre: number; yaw: number; cae: number; gira: number }
/** Cada pie está quieto en el suelo o va por el aire: mientras más rápido se mueve, más alto tiene que ir. */
export class Planta {
  readonly pie: [Apoyo, Apoyo] = [0, 1].map(() => ({ pos: new V3(), de: new V3(), u: 1, dur: 0.16, propio: false, ant: new V3(), va: new V3(), alto: 0, ade: 0, falta: new V3(), vy: 0, abre: 0, yaw: 0, cae: 0, gira: 0 })) as unknown as [Apoyo, Apoyo];
  private t = new V3(); private otro = [new V3(), new V3()]; lista = false; ancho = 0; toco = -1; readonly torc = [0, 0]; readonly corta = [0, 0];
  avanzar(T: readonly THREE.Vector3[], talon: readonly number[], punta: readonly number[], yaw: readonly number[], cadera: number, ejeX: THREE.Vector3, rap: number, libre: number, k: number, dt: number, primero = 0, vx = 0, vz = 0) {
    this.toco = -1; const P = this.pie, tuerce = (i: number) => corto(yaw[i] - cadera) - corto(P[i].yaw - cadera), des = S(PLANTA.desliza[0], PLANTA.desliza[1], libre), ox = vx * dt * des, oz = vz * dt * des;
    if (!this.lista || P.some((p, i) => p.ant.distanceToSquared(T[i]) > 1)) { P.forEach((p, i) => { p.pos.copy(T[i]).setY(0); p.ant.copy(T[i]); p.va.set(0, 0, 0); p.vy = 0; p.falta.set(0, 0, 0); p.u = 1; p.alto = 0; p.yaw = yaw[i]; }); this.lista = true; }
    P.forEach((p, i) => { this.absorber(p, T[i], dt); p.pos.x += ox; p.pos.z += oz; });
    const lejos = (i: number) => Math.hypot(T[i].x - P[i].pos.x, T[i].z - P[i].pos.z), sep = () => (P[0].pos.x - P[1].pos.x) * ejeX.x + (P[0].pos.z - P[1].pos.z) * ejeX.z, suela = (i: number) => T[i].y - P[i].cae, rT = [0, 0]; P.forEach((p, i) => { p.cae = Math.max(0, -talon[i], -punta[i] * (p.u < 1 ? S(0, 0.45, p.u) : 0)); });
    const dif = lejos(0) - lejos(1), orden = (Math.abs(dif) < 1e-5 ? primero === 0 : dif > 0) ? [0, 1] : [1, 0];
    for (const i of orden) {
      const p = P[i], q = P[1 - i], t = T[i], bajo = suela(i) < PLANTA.bajo * k, f = 1 - Math.exp(-14 * dt); rT[i] = Math.hypot(t.x - p.ant.x - ox, t.z - p.ant.z - oz) / dt;
      p.va.x += ((t.x - p.ant.x) / dt - p.va.x) * f; p.va.z += ((t.z - p.ant.z) / dt - p.va.z) * f; p.ant.copy(t);
      if (p.u < 1) continue;
      const d = lejos(i), estira = this.corta[i] > 0.008 && d > 0.04 * k, cruza = sep() < 0.07 * k && d > 0.04 * k, gira = Math.abs(tuerce(i)) > PLANTA.tuerce;
      if ((!bajo && d > 0.03 * k) || ((d > PLANTA.suelta * (1 - 0.5 * des) * k || estira || cruza || gira) && (q.u >= 1 || d > 0.42 * k || (estira && rap > 1)))) {
        p.u = p.abre = 0; p.de.set(p.pos.x - t.x, 0, p.pos.z - t.z); p.propio = bajo; p.dur = p.propio ? Math.min(0.24, Math.max(0.14, 0.23 - rap * 0.018)) : 0.17; p.ade = p.propio ? 1 : 0;
      }
    }
    P.forEach((p, i) => this.otro[i].copy(p.pos));
    for (let i = 0; i < 2; i++) {
      const p = P[i], q = this.otro[1 - i], t = T[i], h = suela(i), gira = tuerce(i), va = p.u >= 1 ? 0.6 + PLANTA.pivota * Math.max(S(0.02, 0.08, talon[i] / k), S(PLANTA.torcido[0], PLANTA.torcido[1], Math.abs(this.torc[i]))) : 14; { const y = Math.min(va * dt, Math.max(-va * dt, gira * (1 - Math.exp(-24 * dt)))); p.yaw += y; p.gira += ((p.u >= 1 ? S(0.8, 3, Math.abs(y) / dt) : 0) - p.gira) * (1 - Math.exp(-22 * dt)); }
      if (p.u >= 1) { p.alto = Math.max(0, p.alto - PLANTA.baja * k * dt); continue; }
      p.u = Math.min(1, p.u + dt / p.dur); const e = S(0, 1, p.u), wx = p.va.x - vx * des, wz = p.va.z - vz * des, ade = Math.min(0.1, (0.16 * k) / Math.max(Math.hypot(wx, wz), 0.1)) * e * p.ade;
      this.t.set(t.x + p.de.x * (1 - e) + wx * ade, 0, t.z + p.de.z * (1 - e) + wz * ade);
      const s = i ? -1 : 1, dx = this.t.x - q.x, dz = this.t.z - q.z, lat = (dx * ejeX.x + dz * ejeX.z) * s, lar = Math.abs(dx * -ejeX.z + dz * ejeX.x), min = (PLANTA.cerca + (PLANTA.junta + 0.1 * this.ancho - PLANTA.cerca) * (1 - S(0.35, 0.7, lar / k))) * k;
      const ab = Math.max(0, min - lat) * S(0, 0.55, p.u); p.abre += Math.min(PLANTA.empuja * dt, Math.max(-PLANTA.empuja * dt, ab - p.abre)); if (p.abre > 0) this.t.addScaledVector(ejeX, s * p.abre); this.t.y = 0;
      if (des < 1) { const r = Math.hypot(vx, vz), a = r > 0.5 ? ((this.t.x - p.pos.x) * vx + (this.t.z - p.pos.z) * vz) / r : 0; if (a < 0) { const c = (a * S(0.8, 1.8, r) * (1 - des)) / r; this.t.x -= vx * c; this.t.z -= vz * c; } }
      const mx = this.t.x - p.pos.x, mz = this.t.z - p.pos.z, l = Math.hypot(mx, mz), pide = Math.max(h, Math.min(PLANTA.alza, alto(l / dt / k - PLANTA.lento)) * k, p.propio && p.u < 1 ? Math.sin(Math.PI * p.u) ** 0.7 * (0.045 + 0.012 * Math.min(rap, 5)) * k : 0);
      p.alto += Math.min(PLANTA.sube * k * dt, Math.max(-PLANTA.baja * k * dt, pide - p.alto)); const lim = (PLANTA.lento + (PLANTA.paso[0] + (PLANTA.paso[1] * p.alto) / k) * (p.alto / k)) * k * dt, c = l > lim ? lim / l : 1; p.pos.x += mx * c; p.pos.z += mz * c;
      if (p.u >= 1) { if (h < PLANTA.bajo * k && l * (1 - c) < 0.02 * k && (p.propio || rT[i] < PLANTA.posa)) this.toco = i; else { p.u = 0.999; p.propio = false; p.ade = 0; p.de.set(0, 0, 0); } }
    }
  }
  private absorber(p: Apoyo, t: THREE.Vector3, dt: number) {
    const f = Math.exp(-11 * dt), j = this.t; p.falta.multiplyScalar(f); j.copy(t).add(p.falta).sub(p.ant); j.x -= p.va.x * dt; j.z -= p.va.z * dt; j.y -= p.vy * dt;
    const max = 7 * dt, l = j.length(); if (l > max) p.falta.addScaledVector(j, -(l - max) / l);
    const y = p.ant.y; t.add(p.falta); t.y = Math.max(0, t.y); p.vy += ((t.y - y) / dt - p.vy) * (1 - Math.exp(-14 * dt));
  }
  reiniciar() { this.lista = false; this.torc.fill(0); this.corta.fill(0); }
}
