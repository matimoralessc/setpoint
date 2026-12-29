// Controles, marcador y medidor: objetos 3D con luz propia, dibujados encima de la cancha con la misma camara plana (1 unidad = 1 px).
// Los toques los siguen recibiendo elementos invisibles del documento (#golpe, #zona, #bpausa): aqui solo se dibuja.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Gesto } from '../juego/partido';
import { Boton, Palanca, Pausa } from './controles';
import { Tablero, type Fila } from './tablero';
import { Medidor } from './medidor';
import { Botonera } from './botonera';
import { Cortina } from './cortina';
import { Calco } from './calco';

export interface Estado { palanca: boolean; ox: number; oy: number; px: number; py: number; boton: boolean; dx: number; dy: number; gesto?: Gesto; correr: boolean; saque?: boolean }

export class Hud {
  private escena = new THREE.Scene(); private cam = new THREE.OrthographicCamera(0, 1, 1, 0, -400, 400);
  private boton = new Boton(); private palanca = new Palanca(); private pausa = new Pausa(); private tablero = new Tablero(); private med = new Medidor(); private botones = new Botonera(); private cortina = new Cortina();
  private W = 0; private H = 0; private el = (id: string) => document.getElementById(id)!;
  private ui = this.el('ui'); private golpe = this.el('golpe'); private marc = this.el('marc');
  constructor(private r: THREE.WebGLRenderer) {
    const pm = new THREE.PMREMGenerator(r); this.escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.escena.environmentIntensity = 0.3; pm.dispose();
    const sol = new THREE.DirectionalLight('#fff4e2', 2.1); sol.position.set(-120, 260, 300); const borde = new THREE.DirectionalLight('#bcd8ff', 0.6); borde.position.set(260, -80, 90);
    this.escena.add(sol, borde, this.boton.grupo, this.palanca.grupo, this.pausa.grupo, this.tablero.grupo, this.med.grupo, this.botones.grupo, this.cortina.grupo); this.cam.position.z = 0;
  }
  /** Colores que dependen de quien juega y donde. */
  vestir(marco: string, sup: string) { this.boton.vestir(marco); this.palanca.vestir(marco); this.cortina.vestir(sup); }
  /** Color de la sede: la franja del marcador. */
  sede(acento: string) { this.tablero.vestir(acento); }
  /** Pasa el logo de lado a lado. Tapa todo a los TAPA segundos. */
  pasar(detalle = '') { this.cortina.pasar(detalle); }
  /** Cuanto aire le queda a cada uno, de 0 a 1. */
  aliento(a: number, b: number) { this.tablero.aliento(a, b); }
  marcador(filas: Fila[], aviso = '') { this.tablero.poner(filas, aviso); }
  nota(texto: string, tipo: string) { this.med.nota(texto, tipo); }
  medir(m?: { f: number; a: number; b: number; p: number }, x = 0, y = 0, lado = 1) { this.med.poner(m, Math.min(0.86, Math.max(0.14, x)) * this.W, (1 - Math.min(0.8, Math.max(0.46, y))) * this.H, lado); }
  get ocupado() { return this.med.ocupado; }
  /** Medir el documento cuesta: se hace solo al cambiar de pantalla o de tamano, y cada medio segundo por si acaso. */
  private sitio: Partial<Record<string, [number, number, number]>> = {}; private esquina = [0, 0]; private clave = ''; private tM = 0;
  private medirSitios() { for (const id of ['golpe', 'base', 'bpausa', 'marc']) this.sitio[id] = this.centro(id); const q = this.el('marc').getBoundingClientRect(); this.esquina = [q.left, this.H - q.top]; }
  private centro(id: string): [number, number, number] | undefined { const b = this.el(id).getBoundingClientRect(); return b.width ? [b.left + b.width / 2, this.H - b.top - b.height / 2, b.width] : undefined; }
  /** Calidad rapida: los controles y el marcador se guardan como una imagen y solo se vuelven a dibujar cuando algo cambia. */
  rapido = false; private calco = new Calco(); private vivos: THREE.Object3D[] = [this.med.grupo, this.botones.grupo, this.cortina.grupo]; private quietos: THREE.Object3D[] = [this.boton.grupo, this.palanca.grupo, this.pausa.grupo, this.tablero.grupo];
  private capa() {
    const r = this.r, ver = this.vivos.map((o) => o.visible); this.vivos.forEach((o) => { o.visible = false; }); this.calco.actualizar(r, this.escena, this.cam); this.vivos.forEach((o, i) => { o.visible = ver[i]; });
    this.calco.pegar(r);
  }
  dibujar(v: Estado, dt: number) {
    const W = innerWidth, H = innerHeight, c = this.cam, cambio = W !== this.W || H !== this.H; if (W !== this.W || H !== this.H) { this.W = W; this.H = H; c.right = W; c.top = H; c.updateProjectionMatrix(); }
    const viendo = this.ui.classList.contains('viendo'), bt = document.body.classList.contains('bt'), clave = `${W}x${H}${this.ui.className}${this.golpe.className}${this.marc.className}`;
    if (clave !== this.clave || (this.tM -= dt) < 0) { this.clave = clave; this.tM = 0.5; this.medirSitios(); }
    const q = this.sitio, g = viendo || bt ? undefined : q.golpe, b = viendo || bt ? undefined : q.base, p = viendo ? undefined : q.bpausa, t = viendo ? undefined : q.marc;
    this.boton.grupo.visible = !!g; if (g) this.boton.mover(g, v, dt);
    this.palanca.grupo.visible = !!b; if (b) this.palanca.mover(v.palanca ? [v.ox, H - v.oy] : [b[0], b[1]], b[2], v, dt);
    this.pausa.grupo.visible = !!p; if (p) this.pausa.grupo.position.set(p[0], p[1], 0);
    this.tablero.grupo.visible = !!t; if (t) { this.tablero.grupo.position.set(this.esquina[0], this.esquina[1], 0); this.tablero.tic(dt); }
    this.med.grupo.visible = !viendo && !!p; this.med.tic(dt);
    const hay = this.botones.tic(dt, W, H, cambio), pasa = this.cortina.tic(dt, W, H); if (!hay && !pasa && !g && !b && !p && !t) return;
    const r = this.r, ex = r.toneMappingExposure; r.toneMappingExposure = 1; r.autoClear = false; r.clearDepth();
    if (this.rapido && this.quietos.some((o) => o.visible)) { this.capa(); const ver = this.quietos.map((o) => o.visible); this.quietos.forEach((o) => { o.visible = false; }); if (hay || pasa || this.med.grupo.children.some((o) => o.visible)) r.render(this.escena, c); this.quietos.forEach((o, i) => { o.visible = ver[i]; }); }
    else r.render(this.escena, c);
    r.autoClear = true; r.toneMappingExposure = ex;
  }
}
