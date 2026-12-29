// Los pies de verdad: cada uno esta clavado en el suelo o esta dando un paso. Nunca patina ni pasa a traves del otro.
// Recibe donde quiere cada pie la animacion (la punta, en el mundo) y devuelve donde queda.
import * as THREE from 'three';
const V3 = THREE.Vector3, S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** `suelta`: metros que la animacion se puede alejar del pie clavado antes de dar otro paso. `junta`: separacion minima entre pies al pasar uno junto al otro. */
export const PLANTA = { suelta: 0.2, bajo: 0.035, junta: 0.21, cerca: 0.147 };
interface Apoyo { pos: THREE.Vector3; de: THREE.Vector3; u: number; dur: number; propio: boolean; ant: THREE.Vector3; va: THREE.Vector3; alto: number; quieto: number; /** Cuanto se adelanta al paso (0 a 1). */ ade: number; /** Lo que falta por alcanzar de un salto de la animacion. */ falta: THREE.Vector3; vy: number }
export class Planta {
  readonly pie: [Apoyo, Apoyo] = [0, 1].map(() => ({ pos: new V3(), de: new V3(), u: 1, dur: 0.16, propio: false, ant: new V3(), va: new V3(), alto: 0, quieto: 0, ade: 0, falta: new V3(), vy: 0 })) as unknown as [Apoyo, Apoyo];
  private t = new V3(); private otro = [new V3(), new V3()]; lista = false; /** 1 en paso lateral: los pies no se juntan. */ ancho = 0; /** Pie que toco el suelo en este cuadro. */ toco = -1;
  /** T: punta deseada de cada pie (y = altura de la punta sobre el suelo). ejeX: hacia la izquierda de la cadera. cad: articulacion de cada cadera, en el mundo. libre: 1 mientras resbala a proposito. */
  avanzar(T: readonly THREE.Vector3[], ejeX: THREE.Vector3, cad: readonly THREE.Vector3[], alcance: number, rap: number, libre: number, k: number, dt: number, primero = 0, vx = 0, vz = 0) {
    this.toco = -1; const P = this.pie;
    if (!this.lista || P.some((p, i) => p.ant.distanceToSquared(T[i]) > 1)) { P.forEach((p, i) => { p.pos.copy(T[i]).setY(0); p.ant.copy(T[i]); p.va.set(0, 0, 0); p.vy = 0; p.falta.set(0, 0, 0); p.u = 1; p.alto = 0; }); this.lista = true; }
    P.forEach((p, i) => this.absorber(p, T[i], dt));
    const lejos = (i: number) => Math.hypot(T[i].x - P[i].pos.x, T[i].z - P[i].pos.z), sep = () => (P[0].pos.x - P[1].pos.x) * ejeX.x + (P[0].pos.z - P[1].pos.z) * ejeX.z;
    const dif = lejos(0) - lejos(1), orden = (Math.abs(dif) < 1e-5 ? primero === 0 : dif > 0) ? [0, 1] : [1, 0]; // empate: parte el pie de la mano contraria, asi el zurdo es el espejo
    for (const i of orden) {
      const p = P[i], q = P[1 - i], t = T[i], bajo = t.y < PLANTA.bajo * k, f = 1 - Math.exp(-14 * dt);
      p.va.x += ((t.x - p.ant.x) / dt - p.va.x) * f; p.va.z += ((t.z - p.ant.z) / dt - p.va.z) * f; p.ant.copy(t); p.quieto += dt;
      if (p.u < 1) continue;
      const d = lejos(i), largo = Math.hypot(p.pos.x - cad[i].x, p.pos.z - cad[i].z, cad[i].y), estira = largo > alcance && d > 0.05 * k, cruza = sep() < 0.07 * k && d > 0.04 * k;
      if (libre > 0.05 || (!bajo && d > 0.03 * k) || ((d > PLANTA.suelta * k || estira || cruza) && (q.u >= 1 || d > 0.42 * k))) {
        p.u = 0; p.de.set(p.pos.x - t.x, 0, p.pos.z - t.z); p.propio = bajo; p.dur = p.propio ? Math.min(0.24, Math.max(0.14, 0.23 - rap * 0.018)) : 0.17; p.quieto = 0; p.ade = p.propio ? 1 : 0;
      }
    }
    P.forEach((p, i) => this.otro[i].copy(p.pos));
    for (let i = 0; i < 2; i++) {
      const p = P[i], q = this.otro[1 - i], t = T[i]; p.alto = 0; if (p.u >= 1) continue;
      p.u = Math.min(1, p.u + dt / p.dur); const e = S(0, 1, p.u), v = Math.hypot(p.va.x, p.va.z), ade = Math.min(0.1, (0.16 * k) / Math.max(v, 0.1)) * e * p.ade; if (libre > 0.05) p.ade *= Math.exp(-12 * dt);
      this.t.set(t.x + p.de.x * (1 - e) + p.va.x * ade, 0, t.z + p.de.z * (1 - e) + p.va.z * ade);
      // Al pasar junto al otro pie lo rodea por fuera.
      const s = i ? -1 : 1, dx = this.t.x - q.x, dz = this.t.z - q.z, lat = (dx * ejeX.x + dz * ejeX.z) * s, lar = Math.abs(dx * -ejeX.z + dz * ejeX.x), min = (PLANTA.cerca + (PLANTA.junta + 0.1 * this.ancho - PLANTA.cerca) * (1 - S(0.26, 0.5, lar / k))) * k;
      if (lat < min) this.t.addScaledVector(ejeX, s * (min - lat) * S(0, 0.55, p.u)); this.t.y = 0;
      // Un pie en el aire no retrocede contra el avance del cuerpo: si la animacion cambia de idea a mitad de un paso, el paso se termina.
      if (libre <= 0.05) { const r = Math.hypot(vx, vz), a = r > 0.5 ? ((this.t.x - p.pos.x) * vx + (this.t.z - p.pos.z) * vz) / r : 0; if (a < 0) { const c = (a * S(0.8, 1.8, r)) / r; this.t.x -= vx * c; this.t.z -= vz * c; } }
      p.pos.copy(this.t); p.alto = p.propio ? Math.sin(Math.PI * p.u) ** 0.7 * (0.045 + 0.012 * Math.min(rap, 5)) * k : 0;
      if (p.u >= 1 && (libre > 0.05 || t.y >= PLANTA.bajo * k)) { // sigue en el aire o resbalando: se queda con la animacion, sin salto
        p.de.set(p.pos.x - t.x, 0, p.pos.z - t.z); p.ade = 0; p.propio = false; if (p.de.length() < 0.004 * k) p.u = 0.999; else { p.u = 0; p.dur = 0.12; }
      } else if (p.u >= 1) { p.alto = 0; this.toco = i; }
    }
  }
  /** Un golpe puede arrancar con el pie lejos de donde estaba: el salto se reparte en una decima de segundo en vez de verse en un cuadro. */
  private absorber(p: Apoyo, t: THREE.Vector3, dt: number) {
    const f = Math.exp(-11 * dt), j = this.t; p.falta.multiplyScalar(f); j.copy(t).add(p.falta).sub(p.ant); j.x -= p.va.x * dt; j.z -= p.va.z * dt; j.y -= p.vy * dt;
    const max = 7 * dt, l = j.length(); if (l > max) p.falta.addScaledVector(j, -(l - max) / l);
    const y = p.ant.y; t.add(p.falta); t.y = Math.max(0, t.y); p.vy += ((t.y - y) / dt - p.vy) * (1 - Math.exp(-14 * dt));
  }
  reiniciar() { this.lista = false; }
}
