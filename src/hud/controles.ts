import type { Gesto } from '../juego/partido';
import type { Estado } from './hud';
import { Pelota } from './piezas';

const mezcla = (a: number, b: number, k: number) => a + (b - a) * k, sigue = (k: number, dt: number) => 1 - Math.exp(-k * dt), corto = (n: number) => Math.round(n * 10) / 10;
const HACIA: Record<Gesto, [number, number]> = { globo: [0, 1], topspin: [1, 0], dejada: [0, -1], cortado: [-1, 0] };
const TEXTO: Record<Gesto, [string, string]> = { globo: ['Globo', 'Globo'], topspin: ['Topspin', 'Liftado'], dejada: ['Dejada', 'Por abajo'], cortado: ['Slice', 'Cortado'] };
const mover = (e: HTMLElement, t: string) => { if (e.dataset.t !== t) { e.dataset.t = t; e.style.transform = t; } };

export class Boton {
  pelota = new Pelota(); private caja = document.getElementById('golpe')!; private lados = [...this.caja.querySelectorAll<HTMLElement>('[data-g]')]; private x = 0; private y = 0; private hunde = 0; private clave = '';
  mover(cx: number, cy: number, ancho: number, v: Estado, dt: number, nitidez: number) {
    const clave = `${v.gesto}${v.boton}${!!v.saque}`; if (clave !== this.clave) { this.clave = clave; this.caja.classList.toggle('ap', v.boton); this.caja.classList.toggle('saque', !!v.saque); for (const l of this.lados) { const g = l.dataset.g as Gesto; l.classList.toggle('on', g === v.gesto); l.lastElementChild!.textContent = TEXTO[g][+!!v.saque]; } }
    const R = ancho * 0.18, L = v.gesto && HACIA[v.gesto], d = Math.hypot(v.dx, v.dy), t = v.boton && !L ? Math.min(1, R * 0.16 / Math.max(1, d)) : 0, k = sigue(24, dt), ax = this.x, ay = this.y;
    this.x = mezcla(this.x, L ? L[0] * R * 0.16 : v.dx * t, k); this.y = mezcla(this.y, L ? L[1] * R * 0.16 : -v.dy * t, k); this.hunde = mezcla(this.hunde, v.boton ? 1 : 0, sigue(v.boton ? 34 : 13, dt));
    this.pelota.rodar((this.x - ax) * 2.4 / R + (L ? L[0] * 7 * dt : 0), (this.y - ay) * 2.4 / R + (L ? L[1] * 7 * dt : 0)); this.pelota.poner(cx + this.x, cy + this.y, 0, R * (1 - 0.07 * this.hunde), nitidez);
  }
}

export class Palanca {
  private base = document.getElementById('base')!; private arco = this.base.querySelector('i')!; private perilla = this.base.querySelector('b')!; private x = 0; private y = 0; private clave = '';
  mover(cx: number, cy: number, ancho: number, v: Estado, dt: number) {
    const clave = `${v.palanca}${v.correr}`; if (clave !== this.clave) { this.clave = clave; this.base.classList.toggle('ap', v.palanca); this.base.classList.toggle('corre', v.correr); }
    const k = sigue(34, dt), r = ancho * 0.29; this.x = mezcla(this.x, v.px * r, k); this.y = mezcla(this.y, -v.py * r, k);
    mover(this.base, v.palanca ? `translate(${corto(v.ox - cx)}px,${corto(v.oy - cy)}px)` : 'none'); mover(this.perilla, `translate(${corto(this.x)}px,${corto(this.y)}px)`);
    if (v.correr) mover(this.arco, `rotate(${corto(Math.atan2(-v.py, v.px) * 57.2958)}deg)`);
  }
}
