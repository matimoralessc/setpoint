import * as THREE from 'three';
import LOGO from '../ui/logo/setpoint.webp';
import { CLARO, letra, lienzo, Pelota, plano, TINTA } from './piezas';

export const TAPA = 0.38; const QUIETA = 0.42, SALE = 0.42, FILO = 10;
const PISO: Record<string, string> = { arcilla: '#c9552c', pasto: '#37884a', dura: '#2f6bd0' };
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), entra = (u: number) => 1 - (1 - u) ** 3, sale = (u: number) => u * u * u;
const liso = (color: string) => new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, toneMapped: false, transparent: true });
export class Cortina {
  grupo = new THREE.Group(); private t = 9; private piso = liso(PISO.arcilla); private panel = plano(1, 1, liso(CLARO)); private filos = [plano(1, 1, this.piso), plano(1, 1, this.piso)]; private bola = new Pelota(); private marca = new Image(); private l = lienzo(420, 150, 3);
  private logo = plano(420, 150, new THREE.MeshBasicMaterial({ map: this.l.t, transparent: true, toneMapped: false, depthTest: false, depthWrite: false })); private x = 0;
  constructor() { this.grupo.visible = false; [this.panel, ...this.filos, this.bola.malla, this.logo].forEach((o, i) => { o.renderOrder = 20 + i; this.grupo.add(o); }); this.marca.src = LOGO; }
  vestir(sup: string) { this.piso.color.set(PISO[sup] ?? PISO.arcilla); }
  pasar(detalle: string) {
    const { x, t } = this.l; x.clearRect(0, 0, 420, 150); x.textAlign = 'center'; if (this.marca.complete && this.marca.width) x.drawImage(this.marca, 30, 10, 360, 360 * this.marca.height / this.marca.width); if (detalle) { x.font = letra(30); x.fillStyle = TINTA; x.fillText(detalle, 210, 132); } t.needsUpdate = true; this.t = 0;
  }
  tic(dt: number, W: number, H: number, nitidez: number) {
    if (this.t > TAPA + QUIETA + SALE) { this.grupo.visible = false; return false; } this.t += Math.min(dt, 0.05);
    const t = this.t, corte = quieto.matches, u = corte ? 1 : entra(Math.min(1, t / TAPA)), s = t < TAPA + QUIETA ? 0 : corte ? 1 : sale(Math.min(1, (t - TAPA - QUIETA) / SALE)), R = H * 0.17, an = W + 20, cx = W / 2 + (u - 1 + s) * (an + R * 2.4), b = cx + an / 2 + FILO + R;
    this.grupo.visible = true; this.panel.position.set(cx, H / 2, 260); this.panel.scale.set(an, H, 1); this.filos.forEach((f, i) => { f.position.set(cx + (i ? -1 : 1) * (an + FILO) / 2, H / 2, 261); f.scale.set(FILO, H, 1); });
    this.bola.rodar((b - this.x) / R, 0); this.x = b; this.bola.poner(b, R + 14, 262, R, nitidez); this.logo.position.set(cx, H / 2, 263); this.logo.scale.setScalar(Math.min(1.25, W / 640)); return true;
  }
}
