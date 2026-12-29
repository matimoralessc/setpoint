// Guarda los ultimos segundos dibujados y los vuelve a mostrar: repeticion del punto y ojo de halcon.
// No vuelve a calcular nada: muestra la misma pelota y los mismos jugadores que se vieron.
import * as THREE from 'three';
import type { Orden } from '../figura/figura';
import type { Superficie, Vec } from '../sim/pelota';
import type { Margen } from '../sim/arbitro';
import { OjoHalcon } from './ojo';

export interface Toma { t: number; p: THREE.Vector3; giro: Vec; rap: number; mano: boolean; o: [Orden, Orden] }
export interface Bote { x: number; z: number; t: number; t0: number; saque: boolean; linea?: Margen; sup?: Superficie }
const MAX = 900;
const copia = (o: Orden): Orden => ({ ...o, punto: o.punto && { ...o.punto }, mira: { ...o.mira } });

export class Repeticion {
  private tomas: Toma[] = [];
  tipo?: 'punto' | 'ojo'; bote?: Bote; private t = 0; private fin = 0; private quieto = 0; private i = 0; private ritmo = 0.5;
  /** Golpe que decidio el punto: ahi el tiempo casi se detiene y la camara se acerca. */ private clave?: { t: number; i: number };
  private ojo = new OjoHalcon(); readonly grupo = this.ojo.grupo; private ini = 0; private tras = 0;
  get activa() { return !!this.tipo; }
  get largo() { return this.tomas.length ? this.tomas[this.tomas.length - 1].t - this.tomas[0].t : 0; }
  limpiar() { this.tomas.length = 0; }
  guardar(t: number, p: THREE.Vector3, giro: Vec, rap: number, mano: boolean, o: [Orden, Orden]) {
    if (this.tomas.length && t <= this.tomas[this.tomas.length - 1].t) return;
    this.tomas.push({ t, p: p.clone(), giro: { ...giro }, rap, mano, o: [copia(o[0]), copia(o[1])] }); if (this.tomas.length > MAX) this.tomas.shift();
  }
  /** Devuelve false si no hay suficiente grabado. */
  empezar(tipo: 'punto' | 'ojo', hasta: number, bote?: Bote, soloMarca = false) {
    if (this.largo < 0.6 || (tipo === 'ojo' && !bote?.linea)) return false;
    this.tipo = tipo; this.bote = bote; this.i = 0; this.tras = 0; const l = this.tomas, z = l[l.length - 1].t; this.quieto = tipo === 'ojo' ? 3.1 : 0.25;
    this.fin = tipo === 'ojo' ? bote!.t : Math.min(hasta, z); this.ini = this.t = Math.max(l[0].t, tipo === 'ojo' ? Math.max(bote!.t0, this.fin - 1.6) : this.fin - 2.6); this.clave = undefined;
    if (tipo === 'punto') for (let i = l.length - 1; i > 0 && l[i].t > this.ini + 0.4 && !this.clave; i--) for (const q of [0, 1]) { const a = l[i - 1].o[q], b = l[i].o[q]; if (b.golpe && a.golpe === b.golpe && a.t < 0 && b.t >= 0 && l[i].t < this.fin - 0.15) this.clave = { t: l[i].t, i: q }; }
    if (soloMarca) this.ini = this.t = this.fin;
    this.ritmo = tipo === 'ojo' ? Math.max(0.2, this.fin - this.ini) / 2.1 : 0.55; this.grupo.visible = tipo === 'ojo';
    if (tipo === 'ojo') this.ojo.preparar(l.filter((k) => k.t >= this.ini && k.t < bote!.t).map((k) => k.p.clone()), bote!, bote!.linea!, bote!.sup!, soloMarca);
    return true;
  }
  /** Avanza y entrega la toma que toca; undefined cuando termino. */
  avanzar(dt: number): Toma | undefined {
    if (this.tipo === 'punto') { const k = this.clave, d = k ? this.t - k.t : 9; this.ritmo = d > -0.34 && d < 0.2 ? 0.2 : 0.7; }
    if (this.t < this.fin) this.t = Math.min(this.fin, this.t + dt * this.ritmo); else { this.tras += dt; if ((this.quieto -= dt) <= 0) { this.parar(); return undefined; } }
    const pide = this.t + (this.tipo === 'ojo' ? this.tras * this.ritmo : 0);
    const L = this.tomas; while (this.i < L.length - 2 && L[this.i + 1].t <= pide) this.i++;
    const a = L[this.i], b = L[this.i + 1] ?? a, u = b.t > a.t ? Math.min(1, Math.max(0, (pide - a.t) / (b.t - a.t))) : 0;
    const mez = (p: Orden, q: Orden): Orden => (Math.hypot(p.x - q.x, p.z - q.z) > 1 || p.golpe !== q.golpe ? p : { ...p, x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, t: p.t + (q.t - p.t) * u, salto: p.salto >= 0 && q.salto > p.salto ? p.salto + (q.salto - p.salto) * u : p.salto });
    return { ...a, p: a.p.clone().lerp(b.p, u), o: [mez(a.o[0], b.o[0]), mez(a.o[1], b.o[1])] };
  }
  get ritmoVisto() { return this.t < this.fin ? this.ritmo : 0; }
  /** El ojo de halcon ya mostro la huella de cerca. */
  get veredicto() { return this.tipo === 'ojo' && this.tras > 0.85; }
  get aterrizo() { return this.tipo === 'ojo' && this.tras > 0; }
  parar() { this.tipo = undefined; this.grupo.visible = false; }
  /** Camara al costado de la cancha, o la secuencia del ojo de halcon. */
  camara(cam: THREE.PerspectiveCamera, k: Toma, nuevo: boolean, dt: number) {
    if (this.tipo === 'ojo') {
      const u = this.fin - this.ini < 1e-3 ? 1 : Math.min(1, (this.t - this.ini) / (this.fin - this.ini)); this.ojo.actualizar(u, this.tras, k.p); this.ojo.camara(cam, u, this.tras);
    } else {
      const c = this.clave, d = c ? this.t - c.t : 9;
      if (c && d > -0.36) { // corte: primer plano del golpe, y despues la pelota se va desde atras de quien pego
        const g = k.o[c.i], f = g.frente; cam.near = 0.1;
        if (d < 0.22) { const u = (d + 0.36) / 0.58, s = Math.sign(g.x) || 1; cam.position.set(g.x - s * (2.5 - 0.3 * u), 0.95 + 0.15 * u, g.z + f * (3.5 - 0.5 * u)); cam.fov = 38 - 5 * u; cam.lookAt(g.x, 1.12, g.z); sM.set(g.x, 1, g.z + f * 6); return; }
        const u = Math.min(1, (d - 0.22) / 1.2); mM.set(k.p.x * 0.8, 0.7, k.p.z * 0.75); sM.lerp(mM, 1 - Math.exp(-5 * dt)); cam.position.set(g.x * 0.6, 2.9 + 0.5 * u, g.z - f * 3.4); cam.fov = 42; cam.lookAt(sM); return;
      }
      const g = k.o[Math.abs(k.o[0].t) < Math.abs(k.o[1].t) || !k.o[1].golpe ? 0 : 1]; mM.set((k.p.x + g.x) * 0.35, 1.0, k.p.z * 0.6 + g.z * 0.3); if (nuevo) sM.copy(mM); else sM.lerp(mM, 1 - Math.exp(-3.2 * dt));
      cam.near = 0.1; cam.fov = 40; cam.position.set(9.4, 2.7, sM.z * 0.35); cam.lookAt(sM);
    }
  }
}
const mM = new THREE.Vector3(), sM = new THREE.Vector3();
