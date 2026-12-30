import * as THREE from 'three';
import type { Gesto, Medida } from '../juego/partido';
import { Boton, Palanca } from './controles';
import { Tablero, type Fila } from './tablero';
import { Medidor, type Estilo } from './medidor';
import { Cortina } from './cortina';

export interface Estado { palanca: boolean; ox: number; oy: number; px: number; py: number; boton: boolean; dx: number; dy: number; gesto?: Gesto; correr: boolean; saque?: boolean }
type Sitio = [x: number, y: number, ancho: number] | undefined;

export class Hud {
  rapido = false; private escena = new THREE.Scene(); private cam = new THREE.OrthographicCamera(0, 1, 1, 0, -400, 400);
  private boton = new Boton(); private palanca = new Palanca(); private tablero = new Tablero(); private med = new Medidor(); private cortina = new Cortina();
  private W = 0; private H = 0; private el = (id: string) => document.getElementById(id)!; private ui = this.el('ui'); private golpe = this.el('golpe'); private base = this.el('base');
  constructor(private r: THREE.WebGLRenderer) { this.escena.add(this.boton.pelota.malla, this.med.grupo, this.cortina.grupo); }
  vestir(_marco: string, sup: string) { this.cortina.vestir(sup); }
  sede(acento: string) { this.tablero.vestir(acento); }
  pasar(detalle = '') { this.cortina.pasar(detalle); }
  aliento(a: number, b: number) { this.tablero.aliento(a, b); }
  marcador(filas: Fila[], aviso = '') { this.tablero.poner(filas, aviso); }
  nota(texto: string, tipo: string, detalle = '') { this.med.nota(texto, tipo, detalle); }
  medir(m: Medida | undefined, x: number, y: number, alto: number, lado: number, estilo: Estilo, tension: number) { this.med.poner(m, x * this.W, (1 - y) * this.H, alto * this.H, lado, estilo, tension, this.W, this.H); }
  callar() { this.med.callar(); this.r.compile(this.escena, this.cam); }
  get midiendo() { return this.med.midiendo; }
  get ocupado() { return this.med.ocupado; }
  private clave = ''; private tM = 0; private sG: Sitio; private sB: Sitio;
  private sitio(e: HTMLElement): Sitio { const a = e.offsetWidth; return a ? [e.offsetLeft + a / 2, e.offsetTop + e.offsetHeight / 2, a] : undefined; }
  dibujar(v: Estado, dt: number) {
    const W = innerWidth, H = innerHeight, c = this.cam, r = this.r; if (W !== this.W || H !== this.H) { this.W = W; this.H = H; c.right = W; c.top = H; c.updateProjectionMatrix(); this.clave = ''; }
    const bt = document.body.classList.contains('bt'), clave = `${this.ui.className}${this.golpe.className.includes('oculto')}`; if (clave !== this.clave || (this.tM -= dt) < 0) { this.clave = clave; this.tM = 0.5; this.sG = this.sitio(this.golpe); this.sB = this.sitio(this.base); }
    const viendo = this.ui.classList.contains('viendo'), g = viendo || bt ? undefined : this.sG, b = viendo || bt ? undefined : this.sB, k = r.getPixelRatio();
    this.boton.pelota.malla.visible = !!g; if (g) this.boton.mover(g[0], H - g[1], g[2], v, dt, k); if (b) this.palanca.mover(b[0], b[1], b[2], v, dt);
    this.med.grupo.visible = !viendo && !!this.sG; this.med.tic(dt); const pasa = this.cortina.tic(dt, W, H, k); if (!g && !pasa && !(this.med.grupo.visible && this.med.grupo.children.some((o) => o.visible))) return;
    r.autoClear = false; r.render(this.escena, c); r.autoClear = true;
  }
}
