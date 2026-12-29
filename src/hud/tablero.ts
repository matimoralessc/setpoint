// Marcador como grafica de television: una sola pieza, dibujada de una vez y a toda la nitidez de la pantalla. Diseno propio.
import * as THREE from 'three';
import { AMARILLO, letra, plano } from './piezas';

export interface Celda { v: string; tipo: 'set' | 'perdido' | 'game' | 'punto' }
export interface Fila { nombre: string; foto?: string; saca?: boolean; celdas: Celda[] }
const FILA = 26, FRANJA = 6, CORTE = 9, MARGEN = 8, W = 340, H = FILA * 2 + 26 + MARGEN * 2, TINTA = '#0b1730', NOCHE = '#07142e';
const ancho = (c: Celda) => (c.v.length > 2 ? 16 + c.v.length * 8 : c.tipo === 'punto' ? 36 : c.tipo === 'game' ? 27 : 19);
const suave = (u: number) => 1 - (1 - u) ** 3, AIRE = (v: number) => (v > 0.6 ? '#69e08a' : v > 0.35 ? '#ffc94d' : '#ff6a4d');

export class Tablero {
  grupo = new THREE.Group(); private c = document.createElement('canvas'); private x = this.c.getContext('2d')!; private t = new THREE.CanvasTexture(this.c); private k = 0;
  private filas: Fila[] = []; private aviso = ''; private va = ''; private uAviso = 0; private acento = '#2f7fe0'; private aire: number[] = []; private sucio = true; private nom = 0; private fotos = new Map<string, HTMLImageElement>();
  /** Numeros que estan cambiando: lo que decia y cuanto falta. */ private giros = new Map<string, { de: string; u: number }>(); private brillo = [0, 0];
  constructor() {
    this.t.colorSpace = THREE.SRGBColorSpace; this.t.minFilter = THREE.LinearFilter; this.t.generateMipmaps = false;
    const m = plano(W, H, new THREE.MeshBasicMaterial({ map: this.t, transparent: true, premultipliedAlpha: true, toneMapped: false, depthWrite: false })); m.position.set(W / 2 - MARGEN, -H / 2 + MARGEN, 0); this.grupo.add(m);
    void Promise.all([600, 700, 800].map((p) => document.fonts.load(letra(20, p)))).then(() => { this.nom = 0; this.sucio = true; });
  }
  vestir(acento: string) { if (acento !== this.acento) { this.acento = acento; this.sucio = true; } }
  poner(filas: Fila[], aviso: string) {
    const antes = this.filas, igual = antes.length === filas.length && filas.every((f, i) => f.nombre === antes[i].nombre);
    if (!igual) { this.nom = 0; this.giros.clear(); this.brillo = [0, 0]; }
    else filas.forEach((f, i) => { const a = antes[i].celdas; if (a.length === f.celdas.length) f.celdas.forEach((c, j) => { if (c.v !== a[j].v) { this.giros.set(`${i}${j}`, { de: a[j].v, u: 0 }); const n = (q: string) => (q === 'V' || q === 'AD' ? 50 : +q || 0); if (c.tipo === 'punto' ? n(c.v) > n(a[j].v) : c.tipo === 'game') this.brillo[i] = 1; } }); });
    this.filas = filas; for (const f of filas) if (f.foto && !this.fotos.has(f.foto)) { const im = new Image(); im.onload = () => { this.sucio = true; }; im.src = f.foto; this.fotos.set(f.foto, im); }
    this.aviso = aviso; if (aviso) this.va = aviso; this.sucio = true;
  }
  aliento(...a: number[]) { a.forEach((v, i) => { if (Math.abs(v - (this.aire[i] ?? -1)) > 0.01) { this.aire[i] = v; this.sucio = true; } }); }
  tic(dt: number) {
    const meta = this.aviso ? 1 : 0; if (this.uAviso !== meta) { this.uAviso = meta ? Math.min(1, this.uAviso + dt / 0.3) : Math.max(0, this.uAviso - dt / 0.2); this.sucio = true; }
    for (const [k, g] of this.giros) { g.u += dt / 0.3; if (g.u >= 1) this.giros.delete(k); this.sucio = true; }
    this.brillo.forEach((b, i) => { if (b > 0) { this.brillo[i] = Math.max(0, b - dt / 0.9); this.sucio = true; } });
    if (this.sucio) { this.sucio = false; this.pintar(); }
  }
  /** Placa inclinada, como las del menu. */
  private placa(x0: number, y: number, w: number, h: number, color: string) { const x = this.x, c = (CORTE * h) / (FILA * 2); x.beginPath(); x.moveTo(x0 + c, y); x.lineTo(x0 + w + c, y); x.lineTo(x0 + w, y + h); x.lineTo(x0, y + h); x.closePath(); x.fillStyle = color; x.fill(); }
  private pintar() {
    const k = Math.min(4, Math.max(2, devicePixelRatio || 1)), x = this.x; if (k !== this.k) { this.k = k; this.c.width = W * k; this.c.height = H * k; this.t.dispose(); }
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); const F = this.filas; if (!F.length) { this.t.needsUpdate = true; return; }
    x.textBaseline = 'alphabetic'; const X = MARGEN, Y = MARGEN, conFoto = F.some((f) => f.foto), izq = FRANJA + (conFoto ? 34 : 10); if (!this.nom) { x.font = letra(19); this.nom = Math.ceil(Math.max(64, ...F.map((f) => x.measureText(f.nombre).width))) + 20; }
    const cols = Math.max(...F.map((f) => f.celdas.length)), anc = Array.from({ length: cols }, (_, j) => Math.max(...F.map((f) => (f.celdas[j] ? ancho(f.celdas[j]) : 0)))), nums = anc.reduce((a, b) => a + b, 0), total = izq + this.nom + nums, alto = F.length * FILA, corr = (y: number, h: number) => (CORTE * (alto - y - h / 2)) / (FILA * 2);
    if (this.uAviso > 0) { // rotulo de punto de quiebre, de set o de partido: baja desde atras
      x.save(); x.beginPath(); x.rect(0, Y + alto, W, 40); x.clip(); x.font = letra(15, 700); const w = x.measureText(this.va).width + 20, y = Y + alto - 21 + 21 * suave(this.uAviso); this.placa(X - 3, y, w, 21, this.acento); x.fillStyle = '#fff'; x.fillText(this.va, X + 9, y + 15.5); x.restore(); }
    x.save(); x.shadowColor = 'rgba(0,8,26,.55)'; x.shadowBlur = 7 * k; x.shadowOffsetY = 2 * k; this.placa(X, Y, total, alto, NOCHE); x.restore();
    x.save(); { const c = (CORTE * alto) / (FILA * 2); x.beginPath(); x.moveTo(X + c, Y); x.lineTo(X + total + c, Y); x.lineTo(X + total, Y + alto); x.lineTo(X, Y + alto); x.closePath(); x.clip(); }
    const g = x.createLinearGradient(0, Y, 0, Y + alto); g.addColorStop(0, '#15305f'); g.addColorStop(1, NOCHE); x.fillStyle = g; x.fillRect(X, Y, total + 12, alto); this.placa(X, Y, FRANJA, alto, this.acento);
    let u = X + izq + this.nom; anc.forEach((w, j) => { const t = F[0].celdas[j]?.tipo; if (t === 'game') this.placa(u, Y, w, alto, '#f3f6ff'); else if (t === 'punto') this.placa(u, Y, w + 12, alto, AMARILLO); u += w; });
    F.forEach((f, i) => {
      const y = Y + i * FILA, d = corr(i * FILA, FILA), im = f.foto ? this.fotos.get(f.foto) : undefined, b = this.brillo[i]; if (b > 0) { x.globalAlpha = 0.65 * b; this.placa(X + FRANJA + d - 4.5, y, izq + this.nom - FRANJA, FILA, this.acento); x.globalAlpha = 1; }
      if (im?.complete && im.width) { x.save(); x.beginPath(); x.roundRect(X + FRANJA + 5 + d, y + 6, 21, 14, 1.5); x.clip(); x.drawImage(im, X + FRANJA + 5 + d, y + 6, 21, 14); x.restore(); }
      x.font = letra(19); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(f.nombre, X + izq + d, y + 19.5);
      if (f.saca) { x.beginPath(); x.arc(X + izq + this.nom - 9 + d, y + FILA / 2, 3.4, 0, 7); x.fillStyle = AMARILLO; x.fill(); }
      if (f.foto && this.aire[i] !== undefined) { const w = this.nom - 20, a = Math.max(0.03, Math.min(1, this.aire[i])); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(X + izq + d, y + FILA - 3.6, w, 2); x.fillStyle = AIRE(a); x.fillRect(X + izq + d, y + FILA - 3.6, w * a, 2); }
      let q = X + izq + this.nom; x.textAlign = 'center'; f.celdas.forEach((c, j) => {
        const w = anc[j], cx = q + w / 2 + d, r = this.giros.get(`${i}${j}`), e = r ? suave(r.u) : 1; x.save(); x.beginPath(); x.rect(q - 4, y + 1, w + 18, FILA - 2); x.clip();
        x.font = letra(c.tipo === 'punto' ? 20 : 19, c.tipo === 'perdido' ? 600 : 800); x.fillStyle = c.tipo === 'set' ? '#fff' : c.tipo === 'perdido' ? 'rgba(205,220,255,.6)' : TINTA; x.fillText(c.v, cx, y + 19.8 + (1 - e) * FILA); if (r) x.fillText(r.de, cx, y + 19.8 - e * FILA); x.restore(); q += w; });
    });
    x.fillStyle = 'rgba(255,255,255,.14)'; if (F.length > 1) x.fillRect(X + FRANJA + 5, Y + FILA - 0.5, izq + this.nom + anc.reduce((s, w, j) => s + (/game|punto/.test(F[0].celdas[j]?.tipo ?? '') ? 0 : w), 0) - FRANJA, 1);
    x.fillStyle = 'rgba(11,23,48,.16)'; { const s = anc.reduce((a, w, j) => a + (/game|punto/.test(F[0].celdas[j]?.tipo ?? '') ? 0 : w), X + izq + this.nom); x.fillRect(s + 4, Y + FILA - 0.5, total, 1); }
    x.restore(); this.t.needsUpdate = true;
  }
}
