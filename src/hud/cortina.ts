import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import LOGO from '../ui/logo/setpoint.webp';
import { AMARILLO, fieltro, letra, lienzo, plano } from './piezas';

/** Segundos que tarda en tapar toda la pantalla, y cuanto se queda antes de irse. */
export const TAPA = 0.38; const QUIETA = 0.42, SALE = 0.42;
const PISO: Record<string, string> = { arcilla: '#6e2a16', pasto: '#17502c', dura: '#153f74' };
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), entra = (u: number) => 1 - (1 - u) ** 3, sale = (u: number) => u * u * u;
/** Entre punto y punto pasa una tabla con el logo, empujada por una pelota que rueda. Detras, los jugadores vuelven a su lugar. */
export class Cortina {
  grupo = new THREE.Group(); private t = 9; private mat = new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.4 }); private tabla?: THREE.Mesh; private borde?: THREE.Mesh; private bola = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), fieltro(0.7)); private marca = new Image(); private l = lienzo(420, 150, 3); private logo = plano(420, 150, new THREE.MeshBasicMaterial({ map: this.l.t, transparent: true, toneMapped: false, depthWrite: false })); private W = 0; private H = 0; private giro = 0;
  constructor() { this.grupo.visible = false; this.logo.renderOrder = 11; this.grupo.add(this.bola, this.logo); this.vestir('arcilla'); this.marca.src = LOGO; }
  vestir(sup: string) { this.mat.color.set(PISO[sup] ?? PISO.arcilla); }
  pasar(detalle: string) {
    const { x, t } = this.l; x.clearRect(0, 0, 420, 150); x.textAlign = 'center'; if (this.marca.complete && this.marca.width) x.drawImage(this.marca, 10, 12, 400, 400 * this.marca.height / this.marca.width); if (detalle) { x.font = letra(30, 600); x.fillStyle = AMARILLO; x.fillText(detalle, 210, 134); } t.needsUpdate = true; this.t = 0;
  }
  private armar(W: number, H: number) {
    this.W = W; this.H = H; for (const m of [this.tabla, this.borde]) { m?.geometry.dispose(); m?.removeFromParent(); }
    this.tabla = new THREE.Mesh(new RoundedBoxGeometry(W * 1.5, H * 1.5, 40, 3, 12), this.mat); this.borde = new THREE.Mesh(new RoundedBoxGeometry(16, H * 1.5, 46, 3, 6), new THREE.MeshStandardMaterial({ color: AMARILLO, roughness: 0.85 })); this.grupo.add(this.tabla, this.borde);
    const R = H * 0.2; this.bola.scale.set(R, R, R * 0.6);
  }
  /** Devuelve true mientras se ve. */
  tic(dt: number, W: number, H: number) {
    if (this.t > TAPA + QUIETA + SALE) { this.grupo.visible = false; return false; } if (W !== this.W || H !== this.H) this.armar(W, H);
    this.t += Math.min(dt, 0.05); const t = this.t, corte = quieto.matches, u = corte ? 1 : entra(Math.min(1, t / TAPA)), s = t < TAPA + QUIETA ? 0 : corte ? 1 : sale(Math.min(1, (t - TAPA - QUIETA) / SALE)), R = H * 0.2, largo = W * 1.75 + R * 2;
    // La tabla va inclinada, como un golpe que cruza la cancha: entra por la izquierda y sale por la derecha.
    const cx = W / 2 - (1 - u) * largo + s * largo, inc = -0.16; this.grupo.visible = true; this.tabla!.position.set(cx, H / 2, 260); this.tabla!.rotation.z = inc;
    const dx = (W * 0.75 + 4) * Math.cos(inc), dy = (W * 0.75 + 4) * Math.sin(inc); this.borde!.position.set(cx + dx, H / 2 + dy, 262); this.borde!.rotation.z = inc;
    this.bola.position.set(cx + dx + R * 1.05, H * 0.34, 300); this.giro = -this.bola.position.x / R; this.bola.rotation.set(0.4, 0.3, this.giro);
    this.logo.position.set(W / 2 - (1 - u) * W * 1.25 + s * W * 1.25, H / 2, 300); const k = Math.min(1.25, W / 640); this.logo.scale.setScalar(k); return true;
  }
}
