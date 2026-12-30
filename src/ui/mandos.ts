import type { Gesto, Mando } from '../juego/partido';
const DESLIZA = 24, FONDO = 0.9, RADIO = 52, PELOTA = 0.245;
const hacia = (dx: number, dy: number): Gesto => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'cortado' : 'topspin') : dy < 0 ? 'globo' : 'dejada');
export class Mandos {
  readonly m: Mando = { x: 0, y: 0, correr: false, boton: false };
  alPausar = () => {}; mandoBT = false;
  readonly ver = { palanca: false, ox: 0, oy: 0, px: 0, py: 0, boton: false, dx: 0, dy: 0, gesto: undefined as Gesto | undefined, correr: false, saque: false };
  private teclas = new Set<string>(); private tac = { x: 0, y: 0, boton: false, gesto: undefined as Gesto | undefined }; private idP = -1; private idB = -1; private bx = 0; private by = 0; private cx = 0; private cy = 0; private ancho = 0; private directo = false; private pausaAntes = true; private pulso = false;
  constructor(zona: HTMLElement, golpe: HTMLElement) {
    zona.addEventListener('pointerdown', (e) => { if (this.idP >= 0) return; this.idP = e.pointerId; zona.setPointerCapture(e.pointerId); this.ver.ox = e.clientX; this.ver.oy = e.clientY; this.ver.palanca = true; this.palanca(e); });
    zona.addEventListener('pointermove', (e) => { if (e.pointerId === this.idP) this.palanca(e); });
    const fin = (e: PointerEvent) => { if (e.pointerId !== this.idP) return; this.idP = -1; this.tac.x = this.tac.y = 0; this.ver.palanca = false; };
    zona.addEventListener('pointerup', fin); zona.addEventListener('pointercancel', fin);
    golpe.addEventListener('pointerdown', (e) => {
      if (this.idB >= 0) return; const r = golpe.getBoundingClientRect(); this.idB = e.pointerId; golpe.setPointerCapture(e.pointerId); this.cx = r.left + r.width / 2; this.cy = r.top + r.height / 2; this.ancho = r.width;
      this.bx = e.clientX; this.by = e.clientY; this.ver.dx = this.ver.dy = 0; this.tac.boton = this.pulso = true; this.tac.gesto = this.lugar(e); this.directo = !!this.tac.gesto;
    });
    golpe.addEventListener('pointermove', (e) => { if (e.pointerId === this.idB) this.desliza(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) golpe.addEventListener(t, (e) => { if ((e as PointerEvent).pointerId !== this.idB) return; if (t === 'pointerup') this.desliza(e as PointerEvent); this.idB = -1; this.tac.boton = false; });
    addEventListener('keydown', (e) => { if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) this.alPausar(); this.teclas.add(e.code); });
    addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.soltar());
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  soltar() { this.pulso = false; this.idB = this.idP = -1; this.ver.palanca = false; this.teclas.clear(); this.tac = { x: 0, y: 0, boton: false, gesto: undefined }; }
  private lugar(e: PointerEvent) { const dx = e.clientX - this.cx, dy = e.clientY - this.cy; return Math.hypot(dx, dy) < this.ancho * PELOTA ? undefined : hacia(dx, dy); }
  private desliza(e: PointerEvent) {
    const dx = (this.ver.dx = e.clientX - this.bx), dy = (this.ver.dy = e.clientY - this.by);
    this.tac.gesto = this.directo ? this.lugar(e) : Math.hypot(dx, dy) < DESLIZA ? undefined : hacia(dx, dy);
  }
  private palanca(e: PointerEvent) {
    const v = this.ver; let dx = e.clientX - v.ox, dy = e.clientY - v.oy; const d = Math.hypot(dx, dy);
    if (d > RADIO) { v.ox += dx * (1 - RADIO / d); v.oy += dy * (1 - RADIO / d); dx *= RADIO / d; dy *= RADIO / d; }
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
      b ||= p(0) || p(2);
      const rx = q.axes[2] ?? 0, ry = q.axes[3] ?? 0; if (Math.hypot(rx, ry) > 0.5) g = hacia(rx, ry);
      if (p(9) && !this.pausaAntes) this.alPausar(); this.pausaAntes = p(9);
    }
    const correr = Math.hypot(x, y) > FONDO, v = this.ver;
    v.px = x; v.py = y; v.correr = correr; v.boton = b; v.gesto = b ? g : undefined;
    return Object.assign(this.m, { x, y, correr, boton: b, gesto: g });
  }
}
