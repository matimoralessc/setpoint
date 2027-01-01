import LOGO from './logo/setpoint.webp';
import PELOTA from './afiche/pelota.webp';
import D_CARRERA from './afiche/carrera.webp';
import D_TEMPORADA from './afiche/temporada.webp';
import D_TORNEO from './afiche/torneo.webp';
import D_RAPIDO from './afiche/rapido.webp';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './estilo.css';
import './afiche.css';
import { importante, textoPuntos, type Formato, type Marcador } from '../sim/arbitro';
import type { tabla } from '../juego/stats';
import { ATR, HABILIDAD, NOMBRE_ATR, PISO_REAL, type Atributos } from '../juego/atributos';
import { ARMA, ficha, JUGADORES, partir, type Arma } from '../juego/jugadores';
import type { Ayuda, Nivel, Nota } from '../juego/partido';
import { COMO, EJERCICIOS, type Ejercicio, type Practica } from '../juego/practica';
import type { Superficie } from '../sim/pelota';
import type { Luz } from '../escena/ambiente';
import { apartar, borrarTorneo, cargarTemporada, cargarTorneo, comoVa, crear, crearTorneo, empezar, guardarTemporada, mio, miPartida, rondaDe, torneo, type Temporada } from '../juego/tour';
import type { Hud } from '../hud/hud';
import type { Celda, Fila } from '../hud/tablero';
import { RAQUETA, ROPA } from '../juego/equipo';
import { elegirTorneo, pintarTemporada } from './temporada';
import { pintarPendiente } from './conectar';
import type { Entreno, IdEjercicio } from '../juego/vida/ejercicios';
import type { Reta } from '../juego/vida/retos';
import { COMO_TANDA, estrellas, marca, pelotaDe } from '../juego/metas';
import { borrarCopa, cargarCopa, crearCopa, duelo, fondo, guardarCopa } from '../juego/paises';
import { comoVaCopa, elegirPais, pintarPaises } from './paises';
import { pintarPartir } from './partir';
import { mil, tres } from './piezas';
import { retratar } from './emblemas';
import { ICONO, type Icono } from './iconos';
import { comoVa as comoVaDuelo, FRASES, pendiente, sinPendiente, type Pendiente } from '../red/amigos';
import { pintarLinea, type EstadoLinea } from './linea';
import { Paso } from './paso';
import { programar } from './avisos';
import { avisoRotas, rotasVistas, segura } from '../juego/guardado';
import { recuerda, ultimo, type Modo } from '../juego/ultimo';
import { enApp, permiso, respaldar, SERVIDOR } from '../nativo';

export type Camara = 'tv' | 'cerca' | 'alta';
export interface Opciones { yo: string; rival: string; sup: Superficie; luz: Luz | 'auto'; nivel: Nivel; formato: string; ayuda: Ayuda; camara: Camara; ritmo: number; rapidez: number; carrera: number; calidad: string; fps: boolean; ejercicio: Ejercicio; repe: string; revision: string; viento: string; ropa: string; raqueta: string; tam: string; medidor: boolean; sonido: boolean; quejidos: boolean; presenta: boolean; juez: boolean; publico: boolean; avisos: string }
const BASE: Opciones = { yo: 'matias', rival: 'jugador1', sup: 'arcilla', luz: 'auto', nivel: 'medio', formato: '4x1', ayuda: 'media', camara: 'tv', ritmo: 0.9, rapidez: 1, carrera: 1, calidad: 'auto', fps: false, ejercicio: 'drive', repe: 'auto', revision: 'pedir', viento: 'no', ropa: 'propia', raqueta: 'propia', tam: 'medio', medidor: true, sonido: true, quejidos: true, presenta: true, juez: true, publico: true, avisos: 'pregunta' };
export const formato = (o: Opciones): Formato => { const [g, s] = o.formato.split('x').map(Number); return { games: g, sets: s }; };
const LL = 'setpoint-opciones';
export function cargar(): Opciones { try { const g = JSON.parse(localStorage.getItem(LL) ?? '{}'); const o = { ...BASE }; for (const k in BASE) if (typeof g[k] === typeof (BASE as never)[k]) (o as Record<string, unknown>)[k] = g[k]; return o; } catch { return { ...BASE }; } }
const guardar = (o: Opciones) => { try { localStorage.setItem(LL, JSON.stringify(o)); } catch { } };

type Valor = string | number | boolean;
type Op = [clave: keyof Opciones, titulo: string, ops: [valor: Valor, nombre: string, detalle?: string][]];
const MENU: Op[] = [
  ['sup', 'Cancha', [['arcilla', 'Arcilla', 'Lenta'], ['pasto', 'Pasto', 'Rápida'], ['dura', 'Dura', 'Pareja']]],
  ['luz', 'Luz', [['auto', 'Auto', 'Según la cancha'], ['dia', 'Día'], ['atardecer', 'Atardecer'], ['noche', 'Noche']]],
  ['nivel', 'Dificultad', [['facil', 'Fácil'], ['medio', 'Media'], ['dificil', 'Difícil']]],
  ['formato', 'Partido', [['4x1', 'Set corto', 'A 4 juegos'], ['6x1', 'Un set', 'A 6 juegos'], ['6x2', 'Mejor de 3', 'Sets a 6 juegos']]],
];
const SI: Op[2] = [[true, 'Sí'], [false, 'No']];
const AJUSTES: [titulo: string, icono: Icono, lista: Op[]][] = [
  ['Juego', 'jugar', [
    ['nivel', 'Dificultad del rival', [['facil', 'Fácil'], ['medio', 'Media'], ['dificil', 'Difícil']]],
    ['ayuda', 'Ayuda al moverte y apuntar', [['baja', 'Poca'], ['media', 'Media'], ['alta', 'Mucha']]],
    ['revision', 'Pelotas dudosas', [['pedir', 'Pides la revisión'], ['auto', 'Se revisan solas']]],
    ['repe', 'Repeticiones', [['auto', 'Automáticas'], ['boton', 'Con botón'], ['no', 'No']]],
    ['viento', 'Viento en partido rápido', [['no', 'No'], ['suave', 'Suave'], ['fuerte', 'Fuerte']]],
  ]],
  ['Velocidad', 'velocidad', [
    ['ritmo', 'Ritmo del juego', [[0.75, 'Lento'], [0.9, 'Medio'], [1, 'Real']]],
    ['rapidez', 'Velocidad de la pelota', [[0.88, 'Baja'], [1, 'Normal'], [1.1, 'Alta']]],
    ['carrera', 'Velocidad al correr', [[0.9, 'Baja'], [1, 'Normal'], [1.15, 'Alta']]],
  ]],
  ['Controles', 'control', [
    ['tam', 'Tamaño de los controles', [['chico', 'Chicos'], ['medio', 'Medianos'], ['grande', 'Grandes']]],
    ['medidor', 'Barra para pegar a tiempo', SI],
    ['camara', 'Cámara', [['tv', 'TV'], ['cerca', 'Cerca'], ['alta', 'Alta']]],
  ]],
  ['Imagen', 'imagen', [
    ['calidad', 'Calidad de imagen', [['auto', 'Automática'], ['alta', 'Alta'], ['baja', 'Media'], ['rapida', 'Rápida']]],
    ['publico', 'Público en la tribuna', SI],
    ['fps', 'Mostrar la fluidez (fps)', SI],
  ]],
  [enApp ? 'Sonido y avisos' : 'Sonido', 'sonido', [['sonido', 'Sonido', SI], ['juez', 'Voz del juez', SI], ['quejidos', 'Quejidos al pegar', SI], ['presenta', 'Presentación y celebración', SI], ...(enApp ? [['avisos', 'Avisarte cuando te toque jugar', [['si', 'Sí'], ['no', 'No']]] as Op] : [])]],
];
const MAQ: Op = ['nivel', 'Pelotas de la máquina', [['facil', 'Lentas'], ['medio', 'Medias'], ['dificil', 'Rápidas']]];
/** En la Carrera la dificultad se acomoda sola a como juegas: lo que se elige es si te deja ganar un poco mas o un poco menos. */
const MEDIDA: Op = ['nivel', 'Dificultad', [['facil', 'Suave', 'Ganas un poco más'], ['medio', 'A tu medida', 'Se acomoda a cómo juegas'], ['dificil', 'Exigente', 'Cuesta más']]];
const NOTA: Record<Nota, string> = { perfecto: 'Perfecto', temprano: 'Temprano', justo: 'Muy bien', bien: 'Bien', tarde: 'Tarde', nada: 'Mantén la pelota' };
const MENOS = ['Dobles faltas', 'Errores no forzados'], CLAVE = ['Aces', 'Dobles faltas', 'Primer saque adentro', 'Winners', 'Errores no forzados', 'Quiebres', 'Puntos ganados'];
const CLARO: Record<string, string> = { 'Puntos cortos, hasta 4 golpes': 'Puntos de hasta 4 golpes', 'Puntos medios, de 5 a 8': 'Puntos de 5 a 8 golpes', 'Puntos largos, 9 o más': 'Puntos de 9 o más' };
type Filas = ReturnType<typeof tabla>;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pct = (x: number) => `${(x * 100).toFixed(x < 0.2 ? 1 : 0).replace('.', ',')} %`;

export const PAIS: Record<string, string> = { CHI: 'Chile', ESP: 'España', ITA: 'Italia', SRB: 'Serbia', GER: 'Alemania', RUS: 'Rusia', USA: 'Estados Unidos', GRE: 'Grecia', SUI: 'Suiza', BRA: 'Brasil', AUS: 'Australia', ARG: 'Argentina', GBR: 'Reino Unido', NOR: 'Noruega', AUT: 'Austria', BEL: 'Bélgica', BIH: 'Bosnia y Herzegovina', BUL: 'Bulgaria', CAN: 'Canadá', CHN: 'China', CRO: 'Croacia', CZE: 'Chequia', DEN: 'Dinamarca', FIN: 'Finlandia', FRA: 'Francia', GEO: 'Georgia', HKG: 'Hong Kong', HUN: 'Hungría', JPN: 'Japón', KAZ: 'Kazajistán', MON: 'Mónaco', NED: 'Países Bajos', PAR: 'Paraguay', PER: 'Perú', POL: 'Polonia', POR: 'Portugal', RSA: 'Sudáfrica', SVK: 'Eslovaquia' };

const FOTOS = import.meta.glob('./caras/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const BANDERAS = import.meta.glob('./banderas/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const cara = (id: string) => FOTOS[`./caras/${id}.webp`] ?? '';
export const bandera = (id: string) => BANDERAS[`./banderas/${ficha(id).pais}.webp`] ?? ''; const nom = (id: string) => partir(ficha(id).nombre)[1];
const llama = (n: [string, string]) => n.map((x, i) => (!i && x === n[1] ? 'Tú' : partir(x)[1])) as [string, string];
const cab = (id: string, titulo: string) => `<header class="cab"><button id="${id}" class="vol">Volver</button><h2>${titulo}</h2></header>`;
const teja = (id: string, icono: Icono, titulo: string, clase = '') => `<button id="${id}" class="teja ${clase}"><i>${ICONO[icono]}</i><strong>${titulo}</strong></button>`;
const grande = (id: string, icono: Icono, titulo: string) => `<button id="${id}" class="pl lima"><i>${ICONO[icono]}</i><strong>${titulo}</strong></button>`;
const RUEDA = ([['globo', 'Globo'], ['topspin', 'Topspin'], ['dejada', 'Dejada'], ['cortado', 'Slice']] as const).map(([g, n]) => `<span data-g="${g}"><i>${ICONO[g]}</i><b>${n}</b></span>`).join('');
const bola = (id: string, dentro = '') => `<svg class="bola" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".82"><stop offset="0" stop-color="#eefc7d"/><stop offset=".45" stop-color="#d3e733"/><stop offset=".82" stop-color="#a5ba1c"/><stop offset="1" stop-color="#74850f"/></radialGradient></defs><circle cx="50" cy="50" r="49" fill="url(#${id})"/><path d="M1.5 41C29 38 43 54 40 98M58 2C56 34 74 53 98.5 50" fill="none" stroke="#66740d" stroke-opacity=".35" stroke-width="7.5"/><path d="M1.5 41C29 38 43 54 40 98M58 2C56 34 74 53 98.5 50" fill="none" stroke="#f7f8ec" stroke-width="4.6"/>${dentro}</svg>`;
const ARCO = `<svg viewBox="0 0 150 96" aria-hidden="true">${Array.from({ length: 13 }, (_, i) => `<rect x="${(-3.4).toFixed(1)}" y="${(-7 - i * 0.7).toFixed(1)}" width="6.8" height="${(14 + i * 1.4).toFixed(1)}" rx="2" transform="translate(${(12 + i * 10.5).toFixed(1)} ${(76 - Math.sin((i / 12) * 2.3) * 52).toFixed(1)}) rotate(${(-Math.cos((i / 12) * 2.3) * 46).toFixed(0)})" fill="${i > 8 && i < 12 ? '#1fae68' : i < 9 ? '#12291f' : '#d9a08f'}"/>`).join('')}</svg>`;

export class UI {
  o = cargar();
  alJugar = () => {}; alCambiar = () => {}; alSeguir = () => {}; alSalir = () => {}; alPausar = () => {}; alPracticar = () => {}; alGira = () => {}; alEntrenar = (_id: IdEjercicio, _otra?: Entreno) => {}; alRetar = (_r: Reta) => {}; alEjercicio = () => {}; alRepetir = () => {}; alSaltar = () => {}; alChallenge = () => {}; alRomper = () => {}; alStats = (): string => ''; alTocar = () => {}; alSala = (_c: string, _v?: Pendiente) => {}; alDecir = (_i: number) => {}; alDejarSala = () => {}; alRevancha = () => {}; alGirar = (_px: number) => {};
  hud?: Hud; haySonido = false; red = false; /** Cómo van en el historial, para el final de un partido en línea. */ cuentas = ''; gira?: Temporada; cerca = false; vista: 'duo' | 'yo' | 'rival' = 'duo'; sitio: 'inicio' | 'partido' | 'temporada' = 'inicio';
  private tA = 0; private tV = 0; private ant = '-'; private espera = 0; private seccion = 0; private slam = 'australia'; private elige = ''; private porPaises = false; private pais = 'CHI'; private leyendas = false;
  private casa = true; private mirando = false; private vuelve = () => {}; private previo = { yo: '', rival: '' }; private hoja: 'golpes' | 'numeros' | 'ropa' | 'raqueta' = 'golpes';
  private placa: Fila[] = []; private nums: Filas = []; private nombres: [string, string] = ['', '']; private prac?: Practica;
  constructor(private version: string) {
    const frases = FRASES.map((f, i) => `<button class="pl" data-f="${i}">${f}</button>`).join('');
    $('ui').innerHTML = `<div id="zona"></div><div id="base" class="palo"><i></i><b></b></div>
<button id="golpe" class="rueda" aria-label="Golpe. Desliza o toca: arriba globo, abajo dejada, izquierda slice, derecha topspin">${RUEDA}</button>
<div id="marc" role="img"></div><div id="chips"><div id="gran"></div><div id="cond" aria-live="polite"></div><div id="meta"></div></div>
<div id="centro"><div id="aviso" role="status"><strong></strong><span></span></div><div id="ayuda"></div></div>
<div id="acc"><div id="vel"></div><div id="ejer" class="oculto"></div><button id="bchal" class="pl lima oculto"><strong></strong><span></span></button><button id="brepe" class="pl oculto"><i>${ICONO.repetir}</i>Repetición</button><button id="brompe" class="pl oculto">Romper raqueta</button><button id="bdice" class="pl oculto" aria-label="Decir algo" aria-expanded="false">${ICONO.decir}</button><div id="frases" class="oculto">${frases}</div></div>
<button id="bpausa" aria-label="Pausa">${ICONO.pausa}</button><div id="fps"></div>
<div id="repe" class="oculto"><div id="rtit">Repetición</div><div id="ojo"><strong></strong><span></span></div><p>Toca para seguir</p></div>
<div id="velo"></div><div id="menu"></div><div id="pausa" class="oculto"></div><div id="dicho" role="status"></div><div id="telon" aria-hidden="true"><img alt="" src="${LOGO}" width="1200" height="248"><strong></strong><img class="bola" alt="" src="${PELOTA}" width="800" height="784"></div><div id="cartel" role="status"></div><div id="franja" aria-hidden="true"></div><div id="paso" aria-hidden="true"><i></i><div><img alt="" src="${PELOTA}" width="800" height="784"></div><strong></strong></div><div id="gira"><i>${ICONO.telefono}</i>Gira la pantalla para jugar</div>`;
    this.paso = new Paso(); $('bpausa').onclick = () => this.alPausar(); $('brepe').onclick = () => this.alRepetir(); $('brompe').onclick = () => this.alRomper(); $('bchal').onpointerdown = (e) => { e.stopPropagation(); this.alChallenge(); }; $('repe').onpointerdown = () => this.alSaltar(); $('bdice').onclick = () => this.frases($('frases').classList.contains('oculto')); this.hablar($('frases'), () => this.frases(false)); for (const i of ['bdice', 'frases']) $(i).onpointerdown = (e) => e.stopPropagation();
    addEventListener('resize', () => this.lugar()); void document.fonts.load('700 20px "Barlow Condensed"').then(() => this.lugar()); this.medida(); this.inicio();
  }
  private medida() { document.body.style.setProperty('--k', `${{ chico: 0.66, medio: 0.82, grande: 1 }[this.o.tam] ?? 0.82}`); }
  private lugar() { const u = $('ui'), rem = parseFloat(getComputedStyle(document.documentElement).fontSize), r = Math.ceil($('marc').getBoundingClientRect().right + rem), p = $('bpausa').getBoundingClientRect(); if (!p.width) return; const poco = innerWidth - 2 * r < 25 * rem; u.style.setProperty('--lado', `${r}px`); u.style.setProperty('--otro', `${poco ? Math.ceil(innerWidth - p.left + rem) : r}px`); u.classList.toggle('angosto', poco); }
  private poner(k: keyof Opciones, v: Valor) {
    (this.o as unknown as Record<string, Valor>)[k] = v; guardar(this.o); if (k !== 'avisos') { this.medida(); this.alCambiar(); return; }
    // El telefono puede decir que no: ahi el ajuste vuelve solo a No y dice donde se cambia
    void (async () => { if (v === 'si' && !(await permiso())) { this.o.avisos = 'no'; guardar(this.o); const b = document.querySelector<HTMLElement>('[data-k=avisos][data-i="1"]'), t = b?.closest('.op')?.querySelector('span'); b?.parentElement!.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', `${q === b}`)); if (t) t.textContent = 'Primero actívalos en los ajustes del teléfono'; } this.anotado(); })();
  }

  private fichas(lista: Op[], antes = '') { return `<div class="campos">${antes}${lista.map(([k, t, ops]) => { const n = (ops.find((x) => x[0] === this.o[k]) ?? ops[0])[1]; return `<button class="giro" data-k="${k}" aria-haspopup="listbox" aria-label="${t}: ${n}. Toca para cambiar"><span>${t}</span><b>${n}</b>${ICONO.abre}</button>`; }).join('')}</div>`; }
  private atar(raiz: HTMLElement, lista: Op[], tras: () => void) {
    raiz.querySelectorAll<HTMLElement>('.giro[data-k]').forEach((b) => (b.onclick = () => { const [k, t, ops] = lista.find((x) => x[0] === b.dataset.k)!; this.abrir(b, t, ops, this.o[k], (v) => { this.poner(k, v); tras(); raiz.querySelector<HTMLElement>(`.giro[data-k="${k}"]`)?.focus({ preventScroll: true }); }); }));
  }
  private abrir(b: HTMLElement, titulo: string, ops: Op[2], actual: Valor, elige: (v: Valor) => void, clase = '') {
    const r = b.getBoundingClientRect(), d = document.createElement('div'), a = document.createElement('div'), cierra = () => { d.remove(); b.setAttribute('aria-expanded', 'false'); }; d.className = 'sobre'; a.className = `abre ${clase}`; a.setAttribute('role', 'listbox'); a.setAttribute('aria-label', titulo);
    a.innerHTML = ops.map(([v, n, x], i) => `<button role="option" data-i="${i}" aria-selected="${v === actual}">${n}${x ? `<small>${x}</small>` : ''}${clase ? '' : ICONO.si}</button>`).join(''); a.style.minWidth = `${r.width}px`; d.append(a); $('ui').append(d); b.setAttribute('aria-expanded', 'true');
    const w = a.offsetWidth, h = a.offsetHeight, arriba = r.top - h - 6; a.style.left = `${Math.max(12, Math.min(clase ? r.right - w : r.left, innerWidth - w - 12))}px`; a.style.top = `${arriba >= 8 ? arriba : Math.max(8, Math.min(r.bottom + 6, innerHeight - h - 8))}px`;
    d.onclick = (e) => { if (e.target === d) cierra(); }; d.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cierra(); b.focus({ preventScroll: true }); } };
    a.querySelectorAll<HTMLElement>('button').forEach((q) => (q.onclick = () => { cierra(); elige(ops[+q.dataset.i!][0]); })); a.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
  }
  primerPlano(si: boolean) { this.cerca = si; clearTimeout(this.espera); const b = document.getElementById('plano'); if (b) b.textContent = si ? 'Ver cuerpo' : 'Ver cara'; }
  private presentar() { this.primerPlano(true); this.espera = window.setTimeout(() => this.primerPlano(false), 2400); }
  readonly paso: Paso;
  get enCasa() { return document.body.classList.contains('casa'); }
  barrer(cambia: () => void, atras = false) { return this.paso.entre(cambia, atras); }
  /** Para entrar a la cancha o salir de ella: tapa todo mientras se arma. */
  aCancha(cambia: () => void, atras = false) { return this.paso.aCancha(cambia, atras, atras ? '' : 'Preparando la cancha'); }
  private dosToques(b: HTMLElement, aviso: string, f: () => void) {
    const t = b.querySelector('strong')!, antes = t.textContent, vuelve = () => { delete b.dataset.si; b.classList.remove('seguro'); t.textContent = antes; };
    b.onclick = () => { if (b.dataset.si) { f(); return; } b.dataset.si = '1'; b.classList.add('seguro'); t.textContent = aviso; setTimeout(vuelve, 3500); };
  }

  /** El menu principal. Lo ultimo que se jugo queda en el boton grande, para seguir con un toque, y los otros modos abajo. */
  inicio() {
    this.casa = true; this.sitio = 'inicio'; this.vista = 'duo'; this.gira = undefined; this.mirando = false; const m = $('menu'), o = this.o, medias = SERVIDOR ? segura('setpoint-pendiente', pendiente) : undefined, e = cargarTemporada(), ca = cargarTemporada(true), su = cargarTorneo(), copa = cargarCopa(), rota = avisoRotas(); this.mostrar('menu'); this.primerPlano(false); document.body.classList.add('casa');
    const nombre = (k: Op) => k[2].find((x) => x[0] === o[k[0]])?.[1] ?? '', va1 = ca && mio(ca), semana = (x: Temporada) => (x.fin ? `Terminó ${x.ano - 1}` : `Semana ${torneo(x).sem}`), torn = !su ? (copa ? comoVaCopa(copa) : 'Slams y Davis') : miPartida(su) ? rondaDe(su).replace(' de final', '') : su.cuadro!.at(-1)![0].g === su.yo ? 'Campeón' : 'Quedaste fuera';
    const rank = va1 ? (va1.puntos ? `Vas ${mil(va1.puesto)}` : 'Sin ranking') : 'Elige jugador', M: Record<Modo, { id: string; t: string; c?: string; d: string; img: string; sigue?: [string, string, string?] }> = {
      rapido: { id: 'ijug', t: 'Partido rápido', c: 'Partido', d: `Contra ${nom(o.rival)}`, img: D_RAPIDO },
      temporada: { id: 'item', t: 'Temporada', d: e ? semana(e) : 'Todo el año', img: D_TEMPORADA, sigue: e && !e.fin ? ['Seguir temporada', `${nom(e.yo)}, ${comoVa(e)}`] : undefined },
      carrera: { id: 'icar', t: 'Carrera', d: rank, img: D_CARRERA, sigue: ca && !ca.fin ? ['Seguir carrera', `${nom(ca.yo)}, ${semana(ca).toLowerCase()}`, va1!.puntos ? `${rank} del mundo` : rank] : undefined },
      torneo: { id: 'itor', t: 'Torneo', d: torn, img: D_TORNEO, sigue: su && miPartida(su) ? ['Seguir torneo', comoVa(su)] : undefined } };
    const orden: Modo[] = ['temporada', 'carrera', 'torneo', 'rapido'], u = ultimo() ?? (ca ? 'carrera' : e ? 'temporada' : 'rapido'), g = M[u].sigue ? u : 'rapido', G = M[g], [titulo, dice, mas] = G.sigue ?? [G.t, `${nom(o.yo)} contra ${nom(o.rival)}`, [nombre(MENU[0]), nombre(MENU[3]).toLowerCase()].filter(Boolean).join(', ')], pil = (id: string, i: Icono, t: string) => `<button id="${id}" class="pl"><i>${ICONO[i]}</i>${t}</button>`;
    m.className = 'ini'; m.innerHTML = `<h1><img src="${LOGO}" alt="SetPoint" width="1200" height="248"></h1><nav><button id="${G.id}" class="gordo"><span><strong${titulo.length > 14 ? ' class="extenso"' : ''}>${titulo}</strong><b>${dice}</b>${mas ? `<b>${mas}</b>` : ''}</span><img alt="" src="${G.img}"><i>${ICONO.jugar}</i></button><div class="modos">${orden.filter((k) => k !== g).map((k) => `<button id="${M[k].id}" class="modo"><img alt="" src="${M[k].img}"><strong>${M[k].c ?? M[k].t}</strong><span>${M[k].d}</span></button>`).join('')}</div><div class="links">${pil('ipra', 'practica', 'Práctica')}${pil('ijus', 'jugadores', 'Jugadores')}${pil('icon', 'ajustes', 'Ajustes')}${SERVIDOR ? pil('ilin', 'red', 'En línea') : ''}</div></nav>${rota ? `<aside class="pide rota"><p>No pudimos abrir ${rota}. No se borró.</p><button class="pl lima"><strong>Entendido</strong></button></aside>` : medias ? `<aside class="pide medias"><p>Partido a medias con ${medias.el.n || nom(medias.el.id)}. ${comoVaDuelo(medias.m)}</p><button class="pl lima"><strong>Seguir</strong></button><button class="pl">Dejarlo</button></aside>` : enApp && o.avisos === 'pregunta' && (ca || e || su) ? '<aside class="pide"><p>¿Te aviso cuando te toque jugar?</p><button class="pl lima"><strong>Sí</strong></button><button class="pl">No</button></aside>' : ''}`;
    setTimeout(() => void retratar(), 900); this.anotado();
    m.querySelectorAll<HTMLElement>('.pide button').forEach((b, i) => (b.onclick = () => { if (rota) { rotasVistas(); this.inicio(); return; } if (medias) { if (i) { sinPendiente(); this.inicio(); } else this.barrer(() => { this.casa = false; this.alSala(medias.c, medias); }); return; } m.querySelector('.pide')!.remove(); this.poner('avisos', i ? 'no' : 'si'); }));
    const va = (id: string, f: () => void) => ($(id).onclick = () => this.barrer(() => { this.casa = false; f(); }));
    va('ijug', () => this.menu()); va('item', () => this.temporada()); va('icar', () => this.temporada(true)); va('itor', () => { this.porPaises = !su && !!copa; this.torneo(); }); if (SERVIDOR) va('ilin', () => this.linea()); $('ipra').onclick = () => this.aCancha(() => this.alPracticar());
    va('ijus', () => { this.mirando = true; this.vuelve = () => this.inicio(); this.ver('yo'); }); va('icon', () => { m.className = 'conf'; document.body.classList.remove('casa'); this.sitio = 'partido'; this.alCambiar(); this.ajustes(m, () => this.barrer(() => this.inicio(), true)); });
  }
  /** Deja la copia de las partidas y los avisos al dia. Solo hace algo en la app del telefono. */
  anotado() { if (!enApp) return; respaldar(); programar(this.o.avisos === 'si', this.o.rival); }
  linea(e: EstadoLinea = {}) {
    this.sitio = 'partido'; this.vista = 'yo'; this.mostrar('menu'); this.primerPlano(false); this.alCambiar(); const L = MENU.filter(([k]) => k !== 'nivel');
    pintarLinea($('menu'), e, nom(this.o.yo), this.fichas(L), {
      seguir: () => { const x = pendiente(); if (x) this.alSala(x.c, x); else this.linea(); }, dejar: () => { sinPendiente(); this.linea(); },
      volver: () => { this.alDejarSala(); if (e.codigo || e.invita || e.entrando || e.vuelve) this.linea(); else this.barrer(() => this.inicio(), true); }, crear: () => this.alSala('nueva'), entrar: (c) => this.alSala(c),
      quien: () => { this.mirando = true; this.vuelve = () => this.linea(e.invita ? { invita: e.invita } : {}); this.ver('yo'); } });
    this.atar($('menu'), L, () => this.linea());
  }
  espera2(titulo: string, detalle: string) { const p = $('pausa'); this.mostrar('pausa'); p.className = 'final espera'; p.innerHTML = `<h2${titulo.length > 20 ? ' class="extenso"' : ''}>${titulo}</h2><p class="det">${detalle}</p><div class="tejas">${teja('bsal', 'salir', 'Salir del partido')}</div>`; $('bsal').onclick = () => this.aCancha(() => this.alSalir(), true); }
  torneo() {
    if (this.porPaises) { this.paises(); return; }
    const e = cargarTorneo(), m = $('menu'), f = formato(this.o); this.sitio = 'temporada'; this.mostrar('menu');
    if (e) { recuerda('torneo'); this.gira = e; this.pintarGira(e, () => { borrarTorneo(); this.torneo(); }); return; }
    this.gira = crearTorneo(this.o.yo, this.slam, f.games, f.sets); const L = MENU.filter(([k]) => k === 'formato' || k === 'nivel');
    elegirTorneo(m, this.slam, this.fichas(L, `<button id="quien" class="giro quien"><span>Juegas con</span><b>${nom(this.o.yo)}</b><em>Cambiar</em></button>`), {
      volver: () => this.barrer(() => this.inicio(), true), paises: () => this.aPaises(true), slam: (id) => { this.slam = id; this.torneo(); m.querySelector<HTMLElement>(`[data-id="${id}"]`)!.focus({ preventScroll: true }); },
      armar: () => this.barrer(() => { const g = this.gira!; empezar(g, true); guardarTemporada(g); this.torneo(); }) });
    this.atar(m, L, () => this.torneo());
    $('quien').onclick = () => this.barrer(() => { this.gira = undefined; this.sitio = 'partido'; this.mirando = true; this.vuelve = () => this.torneo(); this.alCambiar(); this.ver('yo'); });
  }
  private aPaises(si: boolean) { this.barrer(() => { this.porPaises = si; this.torneo(); }); }
  private paises() {
    const c = cargarCopa(), m = $('menu'), f = formato(this.o), L = MENU.filter(([k]) => k === 'formato' || k === 'nivel'); this.sitio = 'temporada'; this.mostrar('menu');
    const con = { nombres: PAIS, bandera: (p: string) => BANDERAS[`./banderas/${p}.webp`] ?? '', cara, volver: () => { this.barrer(() => this.inicio(), true); }, torneos: () => this.aPaises(false), barrer: (g: () => void) => { this.barrer(g); } };
    const lejos = crearTorneo(this.o.yo, 'finales', f.games, f.sets); this.gira = lejos;
    if (c) { pintarPaises(m, c, { ...con, jugar: () => this.aCancha(() => { this.gira = duelo(c); this.alGira(); }), nueva: () => { borrarCopa(); this.torneo(); }, fondo: () => { this.gira = fondo(c) ?? lejos; } }); return; }
    elegirPais(m, { pais: this.pais, leyendas: this.leyendas }, (antes) => this.fichas(L, antes), { ...con, pais: (p) => { this.pais = p; this.paises(); m.querySelector<HTMLElement>(`[data-p="${p}"]`)!.focus({ preventScroll: true }); }, leyendas: () => { this.leyendas = !this.leyendas; this.paises(); $('leyendas').focus({ preventScroll: true }); },
      armar: () => this.barrer(() => { guardarCopa(crearCopa(this.pais, this.leyendas, f.games, f.sets)); this.torneo(); }) });
    this.atar(m, L, () => this.paises());
  }
  temporada(carrera = false) {
    const e = cargarTemporada(carrera); this.sitio = 'temporada'; this.mostrar('menu'); this.gira = e; if (!e) { this.partir(carrera); return; } recuerda(carrera ? 'carrera' : 'temporada');
    this.pintarGira(e, () => this.barrer(() => this.partir(carrera)));
  }
  private partir(carrera: boolean) {
    const m = $('menu'), L = MENU.filter(([k]) => k === 'formato' || k === 'nivel').map((x) => (carrera && x[0] === 'nivel' ? MEDIDA : x)), hay = !!cargarTemporada(carrera); this.gira = undefined; this.elige ||= this.o.yo;
    pintarPartir(m, { carrera, hay, quien: this.elige, paises: PAIS, fichas: this.fichas(L), bandera, cara, volver: () => this.barrer(() => (hay ? this.temporada(carrera) : this.inicio()), true), elegir: (id) => { this.elige = id; this.partir(carrera); },
      empezar: (id) => this.barrer(() => { const f = formato(this.o); apartar(carrera); guardarTemporada(crear(id, f.games, f.sets, carrera)); this.temporada(carrera); }) });
    this.atar(m, L, () => this.partir(carrera));
  }
  private conGira(nueva: () => void) { return { bandera, cara, volver: () => { this.barrer(() => this.inicio(), true); }, jugar: () => { this.aCancha(() => this.alGira()); }, nueva, paises: () => this.aPaises(true), barrer: (f: () => void) => { this.barrer(f); }, entrenar: (id: IdEjercicio, otra?: Entreno) => { this.aCancha(() => this.alEntrenar(id, otra)); }, retar: (r: Reta) => { this.aCancha(() => this.alRetar(r)); } }; }
  private pintarGira(e: Temporada, nueva: () => void) { pintarTemporada($('menu'), e, this.conGira(nueva)); }

  private secciones(practica: boolean, menu: boolean) {
    const fuera = (k: string) => (practica && /repe|viento|revision/.test(k)) || (!menu && k === 'viento');
    return AJUSTES.filter(([t]) => (t !== 'Sonido' || this.haySonido) && (!this.red || !/Juego|Velocidad/.test(t))).map(([t, i, l]): (typeof AJUSTES)[number] => [t, i, l.filter((x) => !fuera(x[0])).map((x) => (x[0] !== 'nivel' ? x : practica ? MAQ : this.gira?.c ? MEDIDA : x))]);
  }
  private ajustes(raiz: HTMLElement, sale: () => void, practica = false) {
    const menu = raiz.id === 'menu', s = this.secciones(practica, menu), n = s.length + +menu; this.seccion = Math.min(this.seccion, n - 1);
    raiz.innerHTML = `${cab('cvol', 'Ajustes')}<div role="tablist" aria-label="Partes de los ajustes">${[...s, ...(menu ? [['Créditos', 'ayuda', []] as (typeof AJUSTES)[number]] : [])].map(([t, i], k) => `<button role="tab" data-s="${k}"><i>${ICONO[i]}</i>${t}</button>`).join('')}</div><section role="tabpanel"></section>`; raiz.querySelector<HTMLElement>('#cvol')!.onclick = sale;
    const panel = raiz.querySelector('section')!, pinta = () => {
      raiz.querySelectorAll<HTMLElement>('[data-s]').forEach((b, i) => b.setAttribute('aria-selected', `${i === this.seccion}`)); const l = s[this.seccion]?.[2]; panel.scrollTop = 0;
      panel.innerHTML = l ? l.map(([k, t, ops]) => `<div class="op" role="group" aria-label="${t}"><span>${t}</span><div class="seg">${ops.map(([v, q], i) => `<button data-k="${k}" data-i="${i}" aria-pressed="${v === this.o[k]}">${q}</button>`).join('')}</div></div>`).join('') : `<p class="cred">Datos ATP: TML-Database. Victorias por superficie: tennis-db.com. Las notas de cada golpe son una estimación.<br><br>Golpes adaptados de Tennis-MoCap, Pulgarin-Giraldo y otros, CC BY-SA 3.0. Banderas: flag-icons, MIT.<br><br>Versión ${this.version}.</p>`;
      panel.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => (b.onclick = () => { const [k, , ops] = l.find((x) => x[0] === b.dataset.k)!; b.parentElement!.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', `${q === b}`)); this.poner(k, ops[+b.dataset.i!][0]); }));
    };
    raiz.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => (b.onclick = () => { this.seccion = +b.dataset.s!; pinta(); })); pinta();
  }

  menu() {
    if (this.casa) { this.inicio(); return; }
    const m = $('menu'), v = this.vista; this.mostrar('menu'); if (this.sitio === 'inicio') { this.sitio = 'partido'; this.alCambiar(); } if (v !== 'duo') { this.elegir(v); return; }
    const lado = (k: 'yo' | 'rival') => { const f = ficha(this.o[k]); return `<button class="lado ${k}" data-k="${k}" aria-label="Cambiar ${k === 'yo' ? 'tu jugador' : 'rival'}: ${f.nombre}"><small>${k === 'yo' ? 'Tú' : 'Rival'}</small><strong>${f.nombre}</strong><span><img alt="" src="${bandera(f.id)}">${PAIS[f.pais] ?? f.pais}</span><b>Cambiar</b></button>`; };
    m.className = 'duo'; m.innerHTML = `<button id="dvol" class="vol">Volver</button>${lado('yo')}${lado('rival')}<div class="barra-b">${this.fichas(MENU)}${grande('jugar', 'jugar', 'Jugar')}</div>`;
    m.querySelectorAll<HTMLElement>('.lado').forEach((b) => (b.onclick = () => this.ver(b.dataset.k as 'yo' | 'rival'))); this.atar(m, MENU, () => this.menu());
    $('jugar').onclick = () => { recuerda('rapido'); this.aCancha(() => this.alJugar()); }; $('dvol').onclick = () => this.barrer(() => this.inicio(), true);
  }
  private ver(v: 'duo' | 'yo' | 'rival') { this.vista = v; this.primerPlano(false); if (v !== 'duo') { this.previo = { yo: this.o.yo, rival: this.o.rival }; this.hoja = 'golpes'; } this.menu(); }
  private elegir(k: 'yo' | 'rival') {
    const m = $('menu'), otro = k === 'yo' ? 'rival' : 'yo'; m.className = 'uno';
    m.innerHTML = `<div id="toma" aria-hidden="true"></div><button id="dvol" class="vol">Volver</button><button id="plano" class="pl">Ver cuerpo</button><div id="datos"></div><div id="tira">${JUGADORES.map((f) => `<button data-id="${f.id}" aria-label="${f.nombre}"${f.id === this.o[otro] && !this.mirando ? ' disabled' : ''}><img alt="" src="${cara(f.id)}"><span>${nom(f.id)}</span></button>`).join('')}</div>${grande('listo', 'si', 'Elegir')}`;
    const marcar = (suave: boolean) => { this.datos(k); m.querySelectorAll<HTMLElement>('#tira button').forEach((b) => { const si = b.dataset.id === this.o[k]; b.classList.toggle('on', si); b.setAttribute('aria-pressed', `${si}`); if (si) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: suave ? 'smooth' : 'auto' }); }); };
    m.querySelectorAll<HTMLElement>('#tira button').forEach((b) => (b.onclick = () => { if (this.o[k] === b.dataset.id) { this.alTocar(); return; } if (b.dataset.id === this.o[otro]) this.o[otro] = this.o[k]; this.o[k] = b.dataset.id!; guardar(this.o); this.alCambiar(); marcar(true); this.presentar(); }));
    const sale = (antes?: () => void) => { if (this.mirando) this.barrer(() => { this.mirando = false; antes?.(); this.vuelve(); }, true); else { antes?.(); this.ver('duo'); } };
    $('listo').onclick = () => sale(); $('dvol').onclick = () => sale(() => { Object.assign(this.o, this.previo); guardar(this.o); this.alCambiar(); }); $('plano').onclick = () => this.primerPlano(!this.cerca); marcar(false); this.presentar();
    const t = $('toma'); let x = 0, mov = 0;
    t.onpointerdown = (e) => { t.setPointerCapture(e.pointerId); x = e.clientX; mov = 0; };
    t.onpointermove = (e) => { if (!t.hasPointerCapture(e.pointerId)) return; const d = e.clientX - x; x = e.clientX; mov += Math.abs(d); this.alGirar(d); };
    t.onpointerup = () => { if (mov < 8) this.alTocar(); };
  }
  private datos(k: 'yo' | 'rival') {
    const f = ficha(this.o[k]), d = $('datos'), H = [['golpes', 'Golpes'], ['numeros', 'Números'], ...(k === 'yo' ? [['ropa', 'Ropa'], ['raqueta', 'Raqueta']] : [])] as [typeof this.hoja, string][];
    d.innerHTML = `<header><img alt="${PAIS[f.pais] ?? f.pais}" src="${bandera(f.id)}"><h3${f.nombre.length > 13 ? ' class="extenso"' : ''}>${f.nombre}</h3><small>${k === 'yo' ? 'Tu jugador' : 'Tu rival'}</small></header><div role="tablist" class="seg">${H.map(([h, t]) => `<button role="tab" data-h="${h}" aria-selected="${h === this.hoja}">${t}</button>`).join('')}</div><section role="tabpanel"></section>`; $('listo').lastElementChild!.textContent = /ropa|raqueta/.test(this.hoja) ? 'Listo' : 'Elegir';
    d.querySelectorAll<HTMLElement>('[data-h]').forEach((b) => (b.onclick = () => { this.hoja = b.dataset.h as typeof this.hoja; if (/ropa|raqueta/.test(this.hoja) && this.cerca) this.primerPlano(false); this.datos(k); }));
    const p = d.querySelector('section')!; if (this.hoja === 'ropa' || this.hoja === 'raqueta') { this.equipo(p); return; }
    if (this.hoja === 'golpes') {
      const e = ATR[f.id], hab = HABILIDAD[f.id];
      p.innerHTML = `<p class="hab"><b>${hab.nombre}.</b> ${hab.texto}.</p><div class="es">${(Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).map((x) => `<span>${NOMBRE_ATR[x]}</span><b>${e[x]}</b><div class="barra"><i style="width:${e[x]}%"></i></div>`).join('')}</div>`; return;
    }
    const ps = PISO_REAL[f.id], dato = (t: string, v: number) => `<div><span>${t}</span><b>${pct(v)}</b></div>`;
    p.innerHTML = `<p class="hab"><b>${f.zurdo ? 'Zurdo' : 'Diestro'}</b>, revés a ${f.reves === 1 ? 'una mano' : 'dos manos'}. ${PAIS[f.pais] ?? f.pais}, ${f.altura.toFixed(2).replace('.', ',')} m.</p><div class="nu">${dato('Primer saque adentro', f.primero)}${dato('Gana con el primer saque', f.gana1)}${dato('Gana con el segundo saque', f.gana2)}${dato('Saques directos', f.ace)}</div>${ps ? `<h4>Partidos que gana en cada cancha</h4><div class="pis">${(['Arcilla', 'Dura', 'Pasto'] as const).map((t, i) => `<div class="p${i}"><b>${Math.round(ps[i] as number)} %</b><span>${t}</span></div>`).join('')}</div>` : ''}`; this.largo(p);
  }
  private largo(p: HTMLElement) { p.classList.toggle('largo', p.scrollHeight > p.clientHeight + 2); }
  private equipo(p: HTMLElement) {
    const o = this.o, ropa = this.hoja === 'ropa';
    p.innerHTML = ropa ? `<div class="ropa" role="group" aria-label="Ropa">${ROPA.map((x) => `<button data-v="${x.id}" aria-pressed="${x.id === o.ropa}"><i style="${x.c ? `--a:${x.c.camiseta};--z:${x.c.short}` : '--a:#ffffff;--z:#c5d3c7'}"></i>${x.nombre}</button>`).join('')}</div>`
      : `<div class="raqs" role="group" aria-label="Raqueta">${RAQUETA.map((x) => { const [mas, menos] = x.texto.split(', '); return `<button data-v="${x.id}" aria-pressed="${x.id === o.raqueta}" aria-label="${x.nombre}: ${x.texto}" style="--a:${x.color ?? '#8fa196'}"><i></i><b>${mas}</b><span>${menos ?? x.nombre}</span></button>`; }).join('')}</div>`;
    p.querySelectorAll<HTMLElement>('button').forEach((b) => (b.onclick = () => { this.poner(ropa ? 'ropa' : 'raqueta', b.dataset.v!); this.equipo(p); }));
  }

  tablaStats(filas: Filas, n: [string, string]) { this.nums = filas; this.nombres = llama(n); return this.stats(filas); }
  private stats(filas: Filas) {
    const [a, b] = this.nombres; return `<div class="stats"><div class="nn"><b>${a}</b><b>${b}</b></div>${filas.map((f) => { const [x, y] = f.n, s = x + y, mas = f.t === 'Distancia corrida' || x === y ? -1 : x > y === !MENOS.includes(f.t) ? 0 : 1, c = (i: number) => (mas === i ? ' class="mas"' : ''), barra = (i: number) => `<i${c(i)} style="width:${s ? (f.n[i] / s) * 50 : 0}%"></i>`; return `<div><b${c(0)}>${f.v[0]}</b><span>${CLARO[f.t] ?? f.t}<u>${barra(0)}${barra(1)}</u></span><b${c(1)}>${f.v[1]}</b></div>`; }).join('')}</div>`;
  }
  private encima(clase: string, titulo: string, dentro = '') { const d = document.createElement('section'); d.className = `encima ${clase}`; d.innerHTML = `${cab('bvol', titulo)}${dentro}`; $('pausa').append(d); d.querySelector<HTMLElement>('#bvol')!.onclick = () => d.remove(); return d; }
  private numeros() { this.alStats(); this.encima('numeros', 'Estadísticas', `<div class="par">${this.stats(this.nums.slice(0, 8))}${this.stats(this.nums.slice(8))}</div>`); }
  private como() {
    const c = (t: string, x: string, d: string) => `<div><div class="dib">${d}</div><h3>${t}</h3><p>${x}</p></div>`, f = (id: string, baja = '') => `<span><img alt="" src="${bandera(id)}">${nom(id)}<s class="${baja}"></s></span>`;
    this.encima('como', 'Cómo se juega', `<div class="pasos">${c('Muévete', 'Lleva la palanca al borde para correr. Al pegar, apunta hacia donde la tengas.', '<div class="palo ap corre"><i></i><b></b></div>')}${c('Pega a tiempo', 'Mantén la pelota cuando viene hacia ti. Suéltala cuando la barra esté en <b>verde</b>.', ARCO)}${c('Elige el golpe', 'Desliza la pelota o toca el golpe que quieres. Sin deslizar, sale plano.', `<div class="rueda">${RUEDA}${bola('bola-como')}</div>`)}${c('Tu energía', 'Es la línea <b>verde</b> bajo tu nombre. Correr la gasta. Si se acaba, fallas más.', `<div class="mini">${f(this.o.yo)}${f(this.o.rival, 'bajo')}</div>`)}</div>`);
  }
  private donde(gira: boolean) { const e = gira ? this.gira : undefined, n = (k: Op) => k[2].find((x) => x[0] === this.o[k[0]])?.[1] ?? ''; return this.red ? 'En línea' : e ? `${torneo(e).nombre}${e.cuadro ? `, ${rondaDe(e).toLowerCase()}` : ''}` : `${n(MENU[0])}, ${n(MENU[3]).toLowerCase()}`; }
  private placar() { return `<table class="placar">${this.placa.map((x) => `<tr><th>${x.nombre}</th><td>${x.saca ? '<i aria-label="saca"></i>' : ''}</td>${x.celdas.map((c) => `<td class="${c.tipo}">${c.v}</td>`).join('')}</tr>`).join('')}</table>`; }
  /** El ejercicio o el reto de la semana libre que se está jugando, para la pausa. filas solo en un ejercicio, que no tiene marcador. */ hace?: { t: string; dice: string; filas?: () => [string, string][] };
  pausa(titulo = 'Pausa', fin = false, practica = false, gira = false) {
    const p = $('pausa'), sal = () => this.aCancha(() => this.alSalir(), true); this.mostrar('pausa');
    if (fin && gira && this.gira?.c) { this.alStats(); pintarPendiente(p, this.gira, { ...this.conGira(sal), volver: sal, otra: sal, ir: sal, numeros: () => this.numeros() }); return; }
    if (fin) {
      this.alStats(); const [a, b] = titulo.split(': '); p.className = 'final'; p.innerHTML = `<h2${a.length > 16 ? ' class="extenso"' : ''}>${a}</h2><p><span>${b ?? ''}</span>${this.red && this.cuentas ? `<small>${this.cuentas}</small>` : ''}</p><div class="tejas${this.red ? ' tres' : ''}">${grande('bseg', gira ? 'torneo' : 'repetir', gira ? 'Ver el cuadro' : this.red ? 'Revancha' : 'Jugar otra vez')}${teja('bstat', 'numeros', 'Estadísticas')}${this.red ? teja('bfra', 'decir', 'Decir algo') : ''}${gira ? '' : teja('bsal', 'salir', this.red ? 'Salir' : 'Volver al menú')}</div><aside>${this.stats(this.nums.filter((f) => CLAVE.includes(f.t)))}</aside>`;
      $('bseg').onclick = () => (this.red ? this.alRevancha() : gira ? sal() : this.aCancha(() => this.alJugar())); if ($('bsal')) $('bsal').onclick = sal; const fr = $('bfra'); if (fr) fr.onclick = () => this.abrir(fr, 'Decir algo', FRASES.map((f, i) => [i, f]), -1, (i) => this.alDecir(+i), 'nueve');
    } else {
      const h = this.hace, q = practica && !h ? this.prac : undefined; p.className = 'pau';
      p.innerHTML = `<div class="carta"><header><div><h2>${h ? h.t : 'Pausa'}</h2><p>${h ? h.dice : q ? `${COMO[q.ejercicio]}. ${COMO_TANDA}` : this.donde(gira)}</p></div>${h?.filas ? `<table class="placar">${h.filas().map(([a, b]) => `<tr><th>${a}</th><td class="punto">${b}</td></tr>`).join('')}</table>` : q ? `<table class="placar"><tr><th>Adentro</th><td class="punto">${q.cuenta.adentro} de ${q.cuenta.tiros}</td></tr><tr><th>A tiempo</th><td class="punto">${q.cuenta.justos}</td></tr></table>` : this.placar()}</header>${grande('bseg', 'jugar', 'Seguir')}<div class="tejas">${q || h?.filas ? '' : teja('bstat', 'numeros', 'Estadísticas')}${teja('bcom', 'ayuda', 'Cómo se juega')}${teja('baju', 'ajustes', 'Ajustes')}${teja('bsal', 'salir', 'Salir')}</div></div>`;
      $('bseg').onclick = () => this.alSeguir(); this.dosToques($('bsal'), h ? 'No se cuenta. Toca otra vez' : gira ? (this.gira?.c ? 'Se guarda. Toca otra vez' : 'Partes de cero. Toca otra vez') : 'Toca otra vez para salir', sal); $('bcom').onclick = () => this.como(); $('baju').onclick = () => { const d = this.encima('conf', 'Ajustes'); this.ajustes(d, () => d.remove(), practica); };
    }
    if ($('bstat')) $('bstat').onclick = () => this.numeros();
  }

  cuenta(p: Practica) {
    const c = p.cuenta, e = $('ejer'), n = EJERCICIOS.find(([k]) => k === p.ejercicio)![1]; this.prac = p; this.hud?.marcador([{ nombre: 'Adentro', celdas: [{ v: `${c.adentro} de ${c.tiros}`, tipo: 'punto' }] }, { nombre: 'A tiempo', celdas: [{ v: `${c.justos}`, tipo: 'punto' }] }]); $('meta').innerHTML = `${tres(estrellas(c.adentro))}${pelotaDe(c.tiros)}`; this.lugar();
    if (e.dataset.e === p.ejercicio) return; e.dataset.e = p.ejercicio; e.innerHTML = `<button class="pl" aria-haspopup="listbox" aria-label="Ejercicio: ${n}. Toca para cambiar"><strong>${n}</strong>${ICONO.abre}</button>`; const b = e.firstElementChild as HTMLElement;
    b.onclick = () => this.abrir(b, 'Ejercicio', EJERCICIOS.map(([k, t]) => [k, t, tres(estrellas(marca(k)))]), p.ejercicio, (v) => { this.o.ejercicio = v as Ejercicio; guardar(this.o); this.alEjercicio(); }, 'nueve');
  }
  tiempo(n: Nota, lejos: boolean, arma?: Arma, pista?: string) {
    const bueno = n === 'justo' || n === 'perfecto', nada = n === 'nada'; this.hud?.nota(nada && lejos ? 'Muy lejos' : NOTA[n], lejos && (n === 'justo' || n === 'bien') ? 'lejos' : n, nada ? '' : pista ? `${bueno || n === 'bien' ? 'pero' : 'y'} ${pista}` : lejos ? (bueno || n === 'bien' ? 'pero lejos' : 'y lejos') : arma && bueno ? ARMA[arma].toLowerCase() : '');
  }
  repeticion(tipo?: 'punto' | 'ojo') {
    $('repe').classList.toggle('oculto', !tipo); if (tipo) { this.challenge(); this.puedeRepetir(false); } $('ui').classList.toggle('viendo', !!tipo); $('rtit').textContent = tipo === 'ojo' ? 'Ojo de halcón' : 'Repetición'; $('ojo').className = '';
  }
  fallo(margen: number, marca = false) {
    const o = $('ojo'), si = margen >= 0; if (marca) $('rtit').textContent = 'El juez mira la marca'; o.children[0].textContent = si ? 'Buena' : 'Mala'; o.className = si ? 'on si' : 'on';
    o.children[1].textContent = marca ? '' : `${si ? 'Adentro' : 'Afuera'} por ${Math.max(0.1, Math.abs(margen) * 100).toFixed(1).replace('.', ',')} cm`;
  }
  challenge(n?: number, marca = false) { const b = $('bchal'), k = n === undefined ? '' : marca ? 'Ver la marca' : 'Challenge'; if (b.dataset.k !== k + n) { b.dataset.k = k + n; b.children[0].textContent = k; b.children[1].textContent = n === undefined || marca ? '' : `Te ${n === 1 ? 'queda 1' : `quedan ${n}`}`; } b.classList.toggle('oculto', !k); $('ui').classList.toggle('reclama', !!k); }
  private frases(si: boolean) { $('frases').classList.toggle('oculto', !si); $('bdice').setAttribute('aria-expanded', `${si}`); }
  private hablar(d: HTMLElement, tras: () => void) { d.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => (b.onclick = () => { tras(); this.alDecir(+b.dataset.f!); })); }
  /** El botón para mandar una frase. Sale solo entre puntos, para no estorbar. */
  charla(si: boolean) { const b = $('bdice'); if (b.classList.contains('oculto') === !si) return; b.classList.toggle('oculto', !si); if (!si) this.frases(false); }
  /** Lo que dijo alguien. El nombre viene limpio y se escribe como texto. */
  dicho(quien: string, f: string) { const d = $('dicho'), b = document.createElement('b'); b.textContent = quien; d.replaceChildren(b, f); d.classList.add('on'); clearTimeout(this.tDicho); this.tDicho = window.setTimeout(() => d.classList.remove('on'), 2800); } private tDicho = 0;
  rabia(si: boolean) { $('brompe').classList.toggle('oculto', !si); }
  condicion(reloj?: number, viento?: { v: number; giro: number }) { const c = $('cond'), r = reloj !== undefined && reloj < 15 ? Math.ceil(reloj) : 0, k = r ? `r${r}` : viento ? `v${viento.v}${viento.giro.toFixed(1)}` : ''; if (c.dataset.k === k) return; c.dataset.k = k; c.className = r ? (r <= 5 ? 'on ya' : 'on') : viento ? 'on' : ''; c.innerHTML = r ? `<b>${r} s</b> para sacar` : viento ? `<i style="transform:rotate(${viento.giro}rad)">${ICONO.viento}</i>Viento <b>${viento.v} km/h</b>` : ''; }
  puedeRepetir(si: boolean) { $('brepe').classList.toggle('oculto', !si); }
  mostrar(q: 'menu' | 'pausa' | 'juego' | 'practica') {
    const c = $('ui').classList, ver = (id: string, si: boolean) => $(id).classList.toggle('oculto', !si); document.body.classList.remove('casa'); c.toggle('prac', q === 'practica'); c.toggle('enmenu', q === 'menu'); c.toggle('enpausa', q === 'pausa'); document.querySelector('.sobre')?.remove();
    ver('ejer', q === 'practica'); ver('meta', q === 'practica'); ver('menu', q === 'menu'); ver('pausa', q === 'pausa'); for (const i of ['zona', 'base', 'golpe', 'marc', 'bpausa', 'ayuda']) ver(i, q === 'juego' || q === 'practica'); if (q === 'juego') this.prac = undefined;
    if (q !== 'juego') { this.repeticion(); this.puedeRepetir(false); this.challenge(); this.rabia(false); this.condicion(); $('aviso').classList.remove('on'); $('vel').classList.remove('on'); } this.lugar();
  }
  marcador(m: Marcador, n: [string, string], ids: [string, string]) {
    const p = textoPuntos(m), sigue = m.ganador === undefined, q = llama(n);
    this.placa = [0, 1].map((i) => ({ nombre: q[i], foto: bandera(ids[i]), saca: sigue && m.sacador === i, celdas: [...m.cerrados.map((c): Celda => ({ v: `${c.games[i]}`, tipo: c.games[i] > c.games[1 - i] ? 'set' : 'perdido' })), ...(sigue ? [...(m.sinGames ? [] : [{ v: `${m.games[i]}`, tipo: 'game' } as Celda]), { v: p[i], tipo: 'punto' } as Celda] : [])] }));
    this.hud?.marcador(this.placa, sigue ? importante(m) ?? '' : ''); this.lugar();
  }
  aviso(t: string, d = '', seg = 1.9) { const a = $('aviso'); a.children[0].textContent = t; a.children[1].textContent = d; a.classList.toggle('on', !!t); this.tA = seg; }
  velocidad(k: number, tipo = '') { const b = document.createElement('b'); b.textContent = `${Math.round(k)} km/h`; $('vel').replaceChildren(`${tipo} `, b); $('vel').classList.add('on'); this.tV = 2; }
  ayuda(t: string) { if (t === this.ant) return; this.ant = t; const a = $('ayuda'); a.innerHTML = t.replace(/verde/g, '<b>verde</b>'); a.classList.toggle('on', !!t); }
  velo(on: boolean) { $('velo').classList.toggle('on', on); }
  fps(t: string) { $('fps').textContent = t; }
  tic(dt: number) { if (this.tA > 0 && (this.tA -= dt) <= 0) $('aviso').classList.remove('on'); if (this.tV > 0 && (this.tV -= dt) <= 0) $('vel').classList.remove('on'); }
}
