import type { Gesto, Mando } from '../juego/partido';
/** Cuanto hay que deslizar el dedo sobre el boton para elegir golpe, y desde donde la palanca corre a fondo. */
const DESLIZA = 24, FONDO = 0.9, RADIO = 52;
// Tactil, teclado y mando Bluetooth llegan a lo mismo: palanca y UN boton de golpe que tambien se desliza.
export class Mandos {
  readonly m: Mando = { x: 0, y: 0, correr: false, boton: false };
  alPausar = () => {}; mandoBT = false;
  /** Lo que muestran los controles dibujados: donde esta la palanca y cuanto se movio el dedo en el boton. */
  readonly ver = { palanca: false, ox: 0, oy: 0, px: 0, py: 0, boton: false, dx: 0, dy: 0, gesto: undefined as Gesto | undefined, correr: false, saque: false };
  private teclas = new Set<string>(); private tac = { x: 0, y: 0, boton: false, gesto: undefined as Gesto | undefined }; private idP = -1; private idB = -1; private bx = 0; private by = 0; private pausaAntes = true; private pulso = false; // un toque mas corto que un cuadro tampoco se pierde
  constructor(zona: HTMLElement, golpe: HTMLElement) {
    zona.addEventListener('pointerdown', (e) => { if (this.idP >= 0) return; this.idP = e.pointerId; zona.setPointerCapture(e.pointerId); this.ver.ox = e.clientX; this.ver.oy = e.clientY; this.ver.palanca = true; this.palanca(e); });
    zona.addEventListener('pointermove', (e) => { if (e.pointerId === this.idP) this.palanca(e); });
    const fin = (e: PointerEvent) => { if (e.pointerId !== this.idP) return; this.idP = -1; this.tac.x = this.tac.y = 0; this.ver.palanca = false; };
    zona.addEventListener('pointerup', fin); zona.addEventListener('pointercancel', fin);
    golpe.addEventListener('pointerdown', (e) => { if (this.idB >= 0) return; this.idB = e.pointerId; golpe.setPointerCapture(e.pointerId); this.bx = e.clientX; this.by = e.clientY; this.ver.dx = this.ver.dy = 0; this.tac.boton = this.pulso = true; this.tac.gesto = undefined; });
    golpe.addEventListener('pointermove', (e) => { if (e.pointerId === this.idB) this.desliza(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) golpe.addEventListener(t, (e) => { if ((e as PointerEvent).pointerId !== this.idB) return; if (t === 'pointerup') this.desliza(e as PointerEvent); this.idB = -1; this.tac.boton = false; });
    addEventListener('keydown', (e) => { if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) this.alPausar(); this.teclas.add(e.code); });
    addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.soltar());
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  soltar() { this.pulso = false; this.idB = this.idP = -1; this.ver.palanca = false; this.teclas.clear(); this.tac = { x: 0, y: 0, boton: false, gesto: undefined }; }
  /** El golpe se elige con la direccion que mas pesa. Volver al centro lo deshace; al soltar queda el ultimo. */
  private desliza(e: PointerEvent) {
    const dx = (this.ver.dx = e.clientX - this.bx), dy = (this.ver.dy = e.clientY - this.by);
    this.tac.gesto = Math.hypot(dx, dy) < DESLIZA ? undefined : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'cortado' : 'topspin') : dy < 0 ? 'globo' : 'dejada';
  }
  private palanca(e: PointerEvent) {
    const v = this.ver; let dx = e.clientX - v.ox, dy = e.clientY - v.oy; const d = Math.hypot(dx, dy);
    if (d > RADIO) { v.ox += dx * (1 - RADIO / d); v.oy += dy * (1 - RADIO / d); dx *= RADIO / d; dy *= RADIO / d; } // la base sigue al dedo
    this.tac.x = dx / RADIO; this.tac.y = -dy / RADIO;
  }
  leer() {
    const t = this.teclas, k = (...c: string[]) => c.some((x) => t.has(x));
    let x = this.tac.x, y = this.tac.y, b = this.tac.boton || this.pulso, g = this.tac.gesto; this.pulso = false;
    const kx = +k('ArrowRight', 'KeyD') - +k('ArrowLeft', 'KeyA'), ky = +k('ArrowUp', 'KeyW') - +k('ArrowDown', 'KeyS');
    if (kx || ky) { const n = Math.hypot(kx, ky); x = kx / n; y = ky / n; }
    b ||= k('Space', 'Enter'); g = k('KeyI') ? 'globo' : k('KeyK') ? 'dejada' : k('KeyJ') ? 'cortado' : k('KeyL') ? 'topspin' : g;
    this.mandoBT = false;
    for (const q of navigator.getGamepads?.() ?? []) {
      if (!q || !q.connected) continue; this.mandoBT = true;
      const gx = q.axes[0] ?? 0, gy = -(q.axes[1] ?? 0), n = Math.hypot(gx, gy);
      if (n > 0.18) { const f = Math.min(1, (n - 0.18) / 0.75) / n; x = gx * f; y = gy * f; }
      const p = (i: number) => !!q.buttons[i]?.pressed;
      if (p(14)) x = -1; if (p(15)) x = 1; if (p(12)) y = 1; if (p(13)) y = -1;
      b ||= p(0) || p(2); // A o X golpea; la palanca derecha elige el golpe
      const rx = q.axes[2] ?? 0, ry = q.axes[3] ?? 0; if (Math.hypot(rx, ry) > 0.5) g = Math.abs(rx) > Math.abs(ry) ? (rx < 0 ? 'cortado' : 'topspin') : ry < 0 ? 'globo' : 'dejada';
      if (p(9) && !this.pausaAntes) this.alPausar(); this.pausaAntes = p(9);
    }
    const correr = Math.hypot(x, y) > FONDO, v = this.ver; // palanca a fondo: corre. A medias: camina
    v.px = x; v.py = y; v.correr = correr; v.boton = b; v.gesto = b ? g : undefined;
    return Object.assign(this.m, { x, y, correr, boton: b, gesto: g });
  }
}
