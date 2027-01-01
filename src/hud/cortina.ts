export const TAPA = 0.38; const QUIETA = 0.42, SALE = 0.42;
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), entra = (u: number) => 1 - (1 - u) ** 3, sale = (u: number) => u * u * u;

export class Cortina {
  private caja = document.getElementById('telon')!; private bola = this.caja.querySelector<HTMLElement>('.bola')!; private t = 9; private q = QUIETA;
  /** quieta: segundos que se queda tapando, para alcanzar a leer. */
  pasar(detalle: string, quieta = 0) { this.q = Math.max(QUIETA, quieta); this.caja.querySelector('strong')!.textContent = detalle; this.t = 0; this.caja.classList.add('on'); }
  tic(dt: number, W: number, H: number) {
    if (this.t > 8) return; this.t += Math.min(dt, 0.05); const t = this.t, corte = quieto.matches, Q = this.q; if (t > TAPA + Q + SALE) { this.t = 9; this.caja.classList.remove('on'); return; }
    const u = corte ? 1 : entra(Math.min(1, t / TAPA)), s = t < TAPA + Q ? 0 : corte ? 1 : sale(Math.min(1, (t - TAPA - Q) / SALE)), R = H * 0.17, x = (u - 1 + s) * (W + R * 2.2);
    this.caja.style.transform = `translateX(${x.toFixed(1)}px)`; this.bola.style.transform = `rotate(${(x / R).toFixed(3)}rad)`;
  }
}
