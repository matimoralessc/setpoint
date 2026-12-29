// Botones del menu, la pausa y la practica. En el documento cada boton es invisible y recibe el dedo;
// aqui se dibuja su pieza: una tablilla gruesa que se hunde al apretarla y gira al cambiar de texto, como las fichas del marcador.
// Para sumar uno: data-b3="nombre unico" y data-t="ficha | boton | oscuro | pri | opcion | tabla". El tamano de letra sale del CSS.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { AMARILLO, CREMA, fieltro, letra, lienzo, plano, sombra } from './piezas';

type Tipo = 'ficha' | 'boton' | 'oscuro' | 'pri' | 'opcion' | 'tabla';
interface Dato { clave: string; tipo: Tipo; x: number; y: number; w: number; h: number; px: number; texto: string; titulo: string; n: number; de: number; on: boolean; bola: boolean }
const TINTA = '#152408', REPOSO = -0.22, GRUESO = 16;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const madera = () => new THREE.MeshPhysicalMaterial({ roughness: 0.85, specularIntensity: 0.25, envMapIntensity: 0.5 });

class Pieza {
  grupo = new THREE.Group(); private cuerpo = new THREE.Group(); private caja: THREE.Mesh; private som: THREE.Mesh; private l?: ReturnType<typeof lienzo>; private bola?: THREE.Mesh; private p = 0; private u = 1; private dx = 0; private dy = 0; private pend?: Dato;
  constructor(public d: Dato, private mat: (d: Dato) => THREE.Material, fibra: THREE.Material) {
    const { w, h } = d, tabla = d.tipo === 'tabla'; this.som = sombra(1, 0.5); this.som.scale.set(w * 0.56, h * 0.72, 1); this.som.position.set(2, -6, -40); this.som.visible = !tabla;
    this.caja = new THREE.Mesh(new RoundedBoxGeometry(w, h, GRUESO, 4, tabla ? 3 : 5), mat(d)); this.cuerpo.add(this.caja); this.grupo.add(this.som, this.cuerpo);
    if (!tabla) { this.l = lienzo(w, h); const t = plano(w, h, new THREE.MeshBasicMaterial({ map: this.l.t, transparent: true, toneMapped: false, depthWrite: false })); t.position.z = GRUESO / 2 + 0.6; this.cuerpo.add(t); }
    if (d.bola) { this.bola = new THREE.Mesh(new THREE.SphereGeometry(h * 0.23, 32, 24), fibra); this.bola.rotation.set(0.5, 0.35, 0.5); this.bola.position.z = GRUESO; this.cuerpo.add(this.bola); }
    this.cuerpo.rotation.x = tabla ? 0 : REPOSO; this.pinta(); this.lugar(d);
  }
  igual(d: Dato) { const a = this.d; return a.tipo === d.tipo && Math.abs(a.w - d.w) < 0.6 && Math.abs(a.h - d.h) < 0.6; }
  private lugar(d: Dato) { this.grupo.position.set(d.x, d.y, d.tipo === 'tabla' ? 120 : 170); }
  poner(d: Dato) {
    const a = this.pend ?? this.d, cambia = a.texto !== d.texto || a.on !== d.on || a.n !== d.n; this.lugar(d);
    if (!cambia) return; if (quieto.matches || a.texto === d.texto) { this.d = d; this.pend = undefined; this.caja.material = this.mat(d); this.pinta(); } else { this.pend = d; this.u = 0; }
  }
  private pinta() {
    if (!this.l) return; const { x, t } = this.l, { w, h, texto, titulo, px, tipo, on, n, de } = this.d; x.clearRect(0, 0, w, h); x.textBaseline = 'alphabetic';
    x.fillStyle = tipo === 'pri' || on ? TINTA : CREMA;
    if (tipo === 'ficha') {
      const m = 13, a = w - m * 2, cabe = (s: string, q: number, peso: number) => { x.font = letra(q, peso); const r = Math.min(1, a / x.measureText(s).width); if (r < 1) x.font = letra(q * r, peso); }, y = h / 2;
      x.globalAlpha = 0.86; cabe(titulo, px * 0.68, 500); x.fillText(titulo, m, y - px * 0.36); x.globalAlpha = 1; cabe(texto, px, 600); x.fillText(texto, m, y + px * 0.52);
      for (let i = 0; i < de; i++) { x.fillStyle = i === n ? AMARILLO : 'rgba(255,255,255,.28)'; x.beginPath(); x.arc(m + 3 + i * 10, y + px * 0.52 + 9, 2.7, 0, 7); x.fill(); }
    } else {
      const hueco = this.bola ? h * 0.23 * 2 + 9 : 0; x.font = letra(px, tipo === 'pri' ? 700 : 600); const r = Math.min(1, (w - 12 - hueco) / x.measureText(texto).width); if (r < 1) x.font = letra(px * r, tipo === 'pri' ? 700 : 600);
      const tot = x.measureText(texto).width + hueco, x0 = (w - tot) / 2; x.fillText(texto, x0 + hueco, h / 2 + px * r * 0.35); if (this.bola) this.bola.position.x = x0 + h * 0.23 - w / 2;
    }
    t.needsUpdate = true;
  }
  /** En que parte de la pieza esta el dedo (-1 a 1), para que se incline hacia alla. */
  dedo(x: number, y: number) { this.dx = THREE.MathUtils.clamp((x - this.d.x) / (this.d.w / 2), -1, 1); this.dy = THREE.MathUtils.clamp((y - this.d.y) / (this.d.h / 2), -1, 1); }
  tic(dt: number, abajo: boolean) {
    if (this.d.tipo === 'tabla') return; this.p += ((abajo ? 1 : 0) - this.p) * (1 - Math.exp(-(abajo ? 40 : 14) * dt)); const p = this.p, c = this.cuerpo; let v = 0;
    if (this.u < 1) { const a = this.u; this.u = Math.min(1, a + dt / 0.3); if (a < 0.5 && this.u >= 0.5 && this.pend) { this.d = this.pend; this.pend = undefined; this.caja.material = this.mat(this.d); this.pinta(); } v = this.u < 0.5 ? -this.u * Math.PI : (1 - this.u) * Math.PI; }
    c.rotation.set(REPOSO * (1 - p) - this.dy * 0.1 * p + v, this.dx * Math.min(0.12, 10 / this.d.w) * p, 0); c.scale.setScalar(1 - 0.035 * p); c.position.y = -2.5 * p;
    this.som.position.y = -6 + 5 * p; if (this.bola) this.bola.rotation.z -= p * dt * 9;
  }
  tirar() { this.grupo.removeFromParent(); this.grupo.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as THREE.MeshBasicMaterial; if (k.isMeshBasicMaterial) { k.map?.dispose(); k.dispose(); } }); }
}

export class Botonera {
  grupo = new THREE.Group(); private piezas = new Map<string, Pieza>(); private sucio = true; private tM = 0; private abajo = ''; private toque = [0, 0];
  private claro = madera(); private hondo = madera(); private pri = madera(); private crema = madera(); private fibra = fieltro(0.7);
  constructor() {
    this.pri.color.set('#c3dc1e'); this.crema.color.set(CREMA); this.claro.color.set('#16357a'); this.hondo.color.set('#0b1d48');
    const ensuciar = () => { this.sucio = true; }, ob = new MutationObserver(ensuciar); for (const id of ['menu', 'pausa', 'ejer', 'brepe']) ob.observe(document.getElementById(id)!, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'disabled'] });
    addEventListener('scroll', ensuciar, { capture: true, passive: true }); void Promise.all([500, 600, 700].map((p) => document.fonts.load(letra(20, p)))).then(() => { this.vaciar(); });
    const suelta = () => { this.abajo = ''; };
    addEventListener('pointerdown', (e) => { const b = (e.target as Element).closest?.('button'), q = b?.matches('[data-b3]') ? b : b?.querySelector('[data-b3]'); this.abajo = q?.getAttribute('data-b3') ?? ''; this.toque = [e.clientX, innerHeight - e.clientY]; this.piezas.get(this.abajo)?.dedo(this.toque[0], this.toque[1]); }, true);
    // Un toque muy corto tambien se alcanza a ver hundido.
    addEventListener('pointerup', () => setTimeout(suelta, 70), true); addEventListener('pointercancel', suelta, true); addEventListener('blur', suelta);
  }
  private vaciar() { for (const p of this.piezas.values()) p.tirar(); this.piezas.clear(); this.sucio = true; }
  private material = (d: Dato): THREE.Material => (d.tipo === 'pri' ? this.pri : d.on ? this.crema : d.tipo === 'tabla' || d.tipo === 'oscuro' || d.tipo === 'opcion' ? this.hondo : this.claro);
  private leer(W: number, H: number) {
    const van = new Set<string>();
    document.querySelectorAll<HTMLElement>('#ui [data-b3]').forEach((e) => {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const tipo = e.dataset.t as Tipo, clave = e.dataset.b3!, us = [...e.querySelectorAll('u')];
      const d: Dato = { clave, tipo, x: r.left + r.width / 2, y: H - r.top - r.height / 2, w: r.width, h: r.height, px: parseFloat(getComputedStyle(e).fontSize), texto: tipo === 'tabla' ? '' : ((tipo === 'ficha' ? e.querySelector('b')?.textContent : e.textContent) ?? ''), titulo: tipo === 'ficha' ? e.querySelector('span')?.textContent ?? '' : '', n: us.findIndex((u) => u.className === 'on'), de: us.length, on: tipo === 'opcion' && e.classList.contains('on'), bola: 'bola' in e.dataset };
      van.add(clave); let p = this.piezas.get(clave); if (p && !p.igual(d)) { p.tirar(); p = undefined; } if (p) p.poner(d); else { p = new Pieza(d, this.material, this.fibra); this.piezas.set(clave, p); this.grupo.add(p.grupo); }
    });
    for (const [k, p] of this.piezas) if (!van.has(k)) { p.tirar(); this.piezas.delete(k); }
  }
  /** Devuelve si hay algo que dibujar. */
  tic(dt: number, W: number, H: number, cambio: boolean) {
    if (this.sucio || cambio || (this.tM -= dt) < 0) { this.sucio = false; this.tM = 0.5; this.leer(W, H); }
    for (const [k, p] of this.piezas) p.tic(dt, k === this.abajo); return this.piezas.size > 0 ;
  }
}
