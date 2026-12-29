import LOGO from './logo/setpoint.webp';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-600-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './estilo.css';
import { importante, textoPuntos, type Formato, type Marcador } from '../sim/arbitro';
import type { tabla } from '../juego/stats';
import { ATR, HABILIDAD, NOMBRE_ATR, PISO_REAL, type Atributos } from '../juego/atributos';
import { ARMA, ficha, JUGADORES, partir, type Arma } from '../juego/jugadores';
import type { Ayuda, Nivel, Nota } from '../juego/partido';
import { EJERCICIOS, type Ejercicio, type Practica } from '../juego/practica';
import type { Superficie } from '../sim/pelota';
import type { Luz } from '../escena/ambiente';
import { borrarTemporada, borrarTorneo, cargarTemporada, cargarTorneo, crear, crearCarrera, crearTorneo, empezar, mundo, guardarTemporada, miPartida, nombreRonda, torneo, type Temporada } from '../juego/tour';
import type { Hud } from '../hud/hud';
import type { Celda } from '../hud/tablero';
import { RAQUETA, ROPA } from '../juego/equipo';
import { elegirTorneo, pintarTemporada } from './temporada';
import { EMBLEMA, NADA, retratar } from './emblemas';
import { pintarLinea, type EstadoLinea } from './linea';

export type Camara = 'tv' | 'cerca' | 'alta';
export interface Opciones { yo: string; rival: string; sup: Superficie; luz: Luz | 'auto'; nivel: Nivel; formato: string; ayuda: Ayuda; camara: Camara; ritmo: number; rapidez: number; carrera: number; calidad: string; fps: boolean; ejercicio: Ejercicio; repe: string; revision: string; viento: string; ropa: string; raqueta: string; tam: string; medidor: boolean; sonido: boolean; quejidos: boolean; presenta: boolean; juez: boolean; publico: boolean }
const BASE: Opciones = { yo: 'matias', rival: 'alcaraz', sup: 'arcilla', luz: 'auto', nivel: 'medio', formato: '4x1', ayuda: 'media', camara: 'tv', ritmo: 0.9, rapidez: 1, carrera: 1, calidad: 'auto', fps: true, ejercicio: 'drive', repe: 'auto', revision: 'pedir', viento: 'no', ropa: 'propia', raqueta: 'propia', tam: 'medio', medidor: true, sonido: true, quejidos: true, presenta: true, juez: true, publico: true };
export const formato = (o: Opciones): Formato => { const [g, s] = o.formato.split('x').map(Number); return { games: g, sets: s }; };
const LL = 'setpoint-opciones';
export function cargar(): Opciones { try { const g = JSON.parse(localStorage.getItem(LL) ?? '{}'); const o = { ...BASE }; for (const k in BASE) if (typeof g[k] === typeof (BASE as never)[k]) (o as Record<string, unknown>)[k] = g[k]; return o; } catch { return { ...BASE }; } }
const guardar = (o: Opciones) => { try { localStorage.setItem(LL, JSON.stringify(o)); } catch { /* sin memoria: se usa igual */ } };

type Op = [clave: keyof Opciones, titulo: string, ops: [string | number | boolean, string][]];
const MENU: Op[] = [
  ['sup', 'Cancha', [['arcilla', 'Arcilla'], ['pasto', 'Pasto'], ['dura', 'Dura']]],
  ['luz', 'Luz', [['auto', 'Automática'], ['dia', 'Día'], ['atardecer', 'Atardecer'], ['noche', 'Noche']]],
  ['nivel', 'Dificultad', [['facil', 'Fácil'], ['medio', 'Media'], ['dificil', 'Difícil']]],
  ['formato', 'Partido', [['4x1', 'Set corto'], ['6x1', 'Un set'], ['6x2', 'Mejor de 3']]],
];
const SI: Op[2] = [[true, 'Sí'], [false, 'No']];
/** Configuracion, por secciones. Es la misma desde la portada y desde la pausa. */
const AJUSTES: [string, Op[]][] = [
  ['Juego', [
    ['nivel', 'Rival', [['facil', 'Fácil'], ['medio', 'Medio'], ['dificil', 'Difícil']]],
    ['ayuda', 'Ayuda al moverte y apuntar', [['baja', 'Poca'], ['media', 'Media'], ['alta', 'Mucha']]],
    ['ritmo', 'Ritmo del juego', [[0.75, 'Lento'], [0.9, 'Medio'], [1, 'Real']]],
    ['rapidez', 'Velocidad de la pelota', [[0.88, 'Baja'], [1, 'Normal'], [1.1, 'Alta']]],
    ['revision', 'Pelotas dudosas', [['pedir', 'Pides la revisión'], ['auto', 'Se revisan solas']]],
    ['viento', 'Viento en partido rápido', [['no', 'No'], ['suave', 'Suave'], ['fuerte', 'Fuerte']]],
    ['carrera', 'Velocidad al correr', [[0.9, 'Baja'], [1, 'Normal'], [1.15, 'Alta']]],
  ]],
  ['Cámara y controles', [
    ['camara', 'Cámara', [['tv', 'TV'], ['cerca', 'Cerca'], ['alta', 'Alta']]],
    ['tam', 'Tamaño de los controles', [['chico', 'Chicos'], ['medio', 'Medianos'], ['grande', 'Grandes']]],
    ['medidor', 'Medidor junto al jugador', SI],
    ['repe', 'Repeticiones', [['auto', 'Automáticas'], ['boton', 'Con botón'], ['no', 'No']]],
  ]],
  ['Imagen', [
    ['calidad', 'Calidad', [['auto', 'Automática'], ['alta', 'Alta'], ['baja', 'Baja'], ['rapida', 'Rápida']]],
    ['publico', 'Público en la tribuna', SI],
    ['fps', 'Mostrar cuadros por segundo', SI],
  ]],
  ['Sonido', [['sonido', 'Sonido', SI], ['juez', 'Voz del juez', SI], ['quejidos', 'Quejidos al pegar', SI], ['presenta', 'Presentación del partido', SI]]],
];
const MAQ: Op = ['nivel', 'Pelotas de la máquina', [['facil', 'Lentas'], ['medio', 'Medias'], ['dificil', 'Rápidas']]];
const NOTA: Record<Nota, string> = { perfecto: 'Perfecto', temprano: 'Temprano', justo: 'Muy bien', bien: 'Bien', tarde: 'Tarde', nada: 'Aprieta Golpe' };
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pct = (x: number) => `${(x * 100).toFixed(x < 0.2 ? 1 : 0).replace('.', ',')} %`;

export const PAIS: Record<string, string> = { CHI: 'Chile', ESP: 'España', ITA: 'Italia', SRB: 'Serbia', GER: 'Alemania', RUS: 'Rusia', USA: 'Estados Unidos', GRE: 'Grecia', SUI: 'Suiza', BRA: 'Brasil', AUS: 'Australia', ARG: 'Argentina', GBR: 'Reino Unido', NOR: 'Noruega', AUT: 'Austria', BEL: 'Bélgica', BIH: 'Bosnia y Herzegovina', BUL: 'Bulgaria', CAN: 'Canadá', CHN: 'China', CRO: 'Croacia', CZE: 'Chequia', DEN: 'Dinamarca', FIN: 'Finlandia', FRA: 'Francia', GEO: 'Georgia', HKG: 'Hong Kong', HUN: 'Hungría', JPN: 'Japón', KAZ: 'Kazajistán', MON: 'Mónaco', NED: 'Países Bajos', PAR: 'Paraguay', PER: 'Perú', POL: 'Polonia', POR: 'Portugal', RSA: 'Sudáfrica', SVK: 'Eslovaquia' };

/** Fotos de la tira: salen del mismo modelo que juega (ver src/figura/caras/LEEME.md). */
const FOTOS = import.meta.glob('./caras/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

/** Banderas de flag-icons (MIT, ver banderas/LEEME.md). */
const BANDERAS = import.meta.glob('./banderas/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

export class UI {
  o = cargar();
  alJugar = () => {}; alCambiar = () => {}; alSeguir = () => {}; alSalir = () => {}; alPausar = () => {}; alPracticar = () => {}; alGira = () => {}; alEjercicio = () => {}; alRepetir = () => {}; alSaltar = () => {}; alChallenge = () => {}; alRomper = () => {}; alStats = (): string => ''; alTocar = () => {}; alSala = (_c: string) => {}; alDejarSala = () => {}; alRevancha = () => {}; alGirar = (_px: number) => {}; haySonido = false;
  /** Dibuja marcador, medidor y controles. El texto de #marc queda para lectores de pantalla. */ hud?: Hud;
  private tA = 0; private tV = 0; private ant = '-';
  constructor(version: string) {
    $('ui').innerHTML = `<div id="zona"></div><div id="base"></div>
<button id="golpe" aria-label="Golpe. Desliza: arriba globo, abajo dejada, izquierda slice, derecha topspin"></button>
<div id="marc"></div><div id="ejer"></div><div id="aviso" role="status"><strong></strong><span></span></div><div id="ayuda"></div><div id="vel"></div><div id="fps"></div>
<button id="bpausa" aria-label="Pausa"></button>
<button id="brepe" class="oculto" data-b3="brepe" data-t="oscuro">Repetición</button><button id="brompe" class="vol oculto">Romper raqueta</button><div id="cond" aria-live="polite"></div><button id="bchal" class="pl lima oculto"><strong>Challenge</strong><span></span></button><div id="repe" class="oculto"><div id="rtit">Repetición</div><div id="ojo"><strong></strong><span></span></div><p>Toca para seguir</p></div>
<div id="velo"></div><div id="menu"></div><div id="pausa" class="oculto"></div><div id="paso" aria-hidden="true"><i></i><i></i><i></i></div><div id="gira">Gira el teléfono para jugar</div>`;
    this.version = version; $('bpausa').onclick = () => this.alPausar(); $('brepe').onclick = () => this.alRepetir(); $('brompe').onclick = () => this.alRomper(); $('bchal').onpointerdown = (e) => { e.stopPropagation(); this.alChallenge(); }; $('repe').onpointerdown = () => this.alSaltar(); this.medida();
    this.inicio();
  }
  private version: string;
  /** Una opcion por ficha: cada toque pasa a la siguiente. */
  private fichas(lista: Op[]) { return lista.map(([k, t, ops]) => { const n = Math.max(0, ops.findIndex((x) => x[0] === this.o[k])); return `<button class="giro" data-k="${k}" aria-label="${t}: ${ops[n][1]}. Toca para cambiar"><span>${t}</span><b>${ops[n][1]}</b><i>${ops.map((_, q) => `<u class="${q === n ? 'on' : ''}"></u>`).join('')}</i></button>`; }).join(''); }
  private atar(raiz: HTMLElement, lista: Op[], tras: () => void) {
    raiz.querySelectorAll<HTMLElement>('.giro').forEach((b) => (b.onclick = () => { const [k, , ops] = lista.find((x) => x[0] === b.dataset.k)!, n = ops.findIndex((x) => x[0] === this.o[k]); (this.o as unknown as Record<string, unknown>)[k] = ops[(n + 1) % ops.length][0]; guardar(this.o); this.medida(); this.alCambiar(); tras(); (raiz.querySelector(`.giro[data-k="${k}"]`) as HTMLElement).focus({ preventScroll: true }); }));
  }
  /** Que se esta mirando en el menu: los dos jugadores, o uno de cerca para cambiarlo. */
  vista: 'duo' | 'yo' | 'rival' = 'duo';
  /** Se ve la cara de cerca (true) o el cuerpo entero. */
  cerca = false; private espera = 0;
  primerPlano(si: boolean) { this.cerca = si; clearTimeout(this.espera); const b = document.getElementById('plano'); if (b) b.textContent = si ? 'Ver cuerpo' : 'Ver cara'; }
  /** Al elegir: primero la cara, y a los dos segundos el cuerpo entero. */
  private presentar() { this.primerPlano(true); this.espera = window.setTimeout(() => this.primerPlano(false), 2400); }
  /** Tamano de la pelota de golpe y del joystick. */
  private medida() { document.body.style.setProperty('--k', `${{ chico: 0.66, medio: 0.82, grande: 1 }[this.o.tam] ?? 0.82}`); }
  /** En que pantalla del menu esta: main.ts decide con esto que se ve detras. */
  sitio: 'inicio' | 'partido' | 'temporada' = 'inicio';
  alPortada = () => {};
  /** Cambio de pantalla: tres franjas cruzan como un golpe, tapan todo, y recien ahi cambia lo de atras. */
  private pasando = false;
  barrer(cambia: () => void, atras = false) {
    if (this.pasando) return false; const p = $('paso'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; this.pasando = true; p.className = 'on';
    const f = [...p.children] as HTMLElement[], d = atras ? -1 : 1, x = (n: number) => ({ transform: `translateX(${n * d}%) skewX(-12deg)` });
    const mueve = (a: number, b: number, dur: number, e: string) => Promise.race([new Promise((ok) => setTimeout(ok, dur + 500)), Promise.all((b ? [...f].reverse() : f).map((k, i) => (quieto ? k.animate([{ opacity: a ? 0 : 1, transform: 'none' }, { opacity: b ? 0 : 1, transform: 'none' }], { duration: 120, fill: 'forwards' }) : k.animate([x(a), x(b)], { duration: dur, delay: i * 55, easing: e, fill: 'both' })).finished))]); // con tope: si la pantalla no esta dibujando, la animacion no termina nunca
    void mueve(-125, 0, 260, 'cubic-bezier(.5,0,.2,1)').then(async () => { try { cambia(); } finally { await new Promise((ok) => setTimeout(ok, 90)); await mueve(0, 125, 300, 'cubic-bezier(.6,0,.3,1)'); f.forEach((k) => k.getAnimations().forEach((a) => a.cancel())); p.className = ''; this.pasando = false; } });
    return true;
  }
  /** Portada: los modos de juego sobre la foto. */
  inicio() {
    this.sitio = 'inicio'; this.vista = 'duo'; this.gira = undefined; const m = $('menu'), e = cargarTemporada(), ca = cargarTemporada(true), suelto = cargarTorneo(); this.mostrar('menu'); m.className = 'ini'; this.alPortada();
    const rival = e && miPartida(e), sigue = e ? rival ? `Te toca ${partir(ficha(rival.a === e.yo ? rival.b : rival.a).nombre)[1]}` : `Año ${e.ano}, semana ${torneo(e).sem}` : 'El circuito completo';
    m.innerHTML = `<h1><img src="${LOGO}" alt="SetPoint" width="1200" height="248"></h1><nav><div class="modos"><button id="ijug" class="pl lima"><strong>Partido rápido</strong><span>${partir(ficha(this.o.yo).nombre)[1]} contra ${partir(ficha(this.o.rival).nombre)[1]}</span></button><button id="itor" class="pl azul"><strong>Torneo</strong><span>${suelto ? `${torneo(suelto).nombre.replace('Abierto de ', '')}, ${nombreRonda(suelto.cuadro!.at(-1)!.length).toLowerCase()}` : 'Un Grand Slam de 128'}</span></button></div><div class="modos"><button id="item" class="pl azul"><strong>Temporada</strong><span>${sigue}</span>${e ? `<img alt="" data-em="${torneo(e).id}" src="${EMBLEMA[torneo(e).id] ?? NADA}">` : ''}</button><button id="icar" class="pl azul"><strong>Carrera</strong><span>${ca ? `Vas ${mundo(ca)} del mundo` : 'De los futuros al número uno'}</span></button></div><div><button id="ilin" class="pl">En línea</button><button id="ipra" class="pl">Práctica</button><button id="ijus" class="pl">Jugadores</button><button id="icon" class="pl">Configuración</button></div></nav>`;
    setTimeout(() => void retratar(), 900); // los emblemas se arman mientras se mira la portada
    const va = (id: string, f: () => void) => ($(id).onclick = () => this.barrer(f));
    va('ijug', () => { this.sitio = 'partido'; this.vista = 'duo'; this.alCambiar(); this.menu(); }); va('item', () => this.temporada()); va('icar', () => this.temporada(true)); va('itor', () => this.torneo()); va('ilin', () => this.linea()); va('ipra', () => this.alPracticar());
    va('ijus', () => { this.sitio = 'partido'; this.mirando = true; this.vuelve = () => this.inicio(); this.alCambiar(); this.ver('yo'); }); $('icon').onclick = () => this.config();
  }
  /** Jugar contra otra persona. `invita`: codigo que venia en el link. */
  linea(e: EstadoLinea = {}) {
    this.sitio = 'partido'; this.vista = 'yo'; this.mostrar('menu'); this.primerPlano(false); this.alCambiar(); const L = MENU.filter(([k]) => k !== 'nivel'), f = ficha(this.o.yo);
    pintarLinea($('menu'), e, `${f.nombre}`, this.fichas(L), {
      volver: () => { this.alDejarSala(); if (e.codigo || e.invita || e.entrando) this.linea(); else this.barrer(() => this.inicio(), true); }, crear: () => this.alSala('nueva'), entrar: (c) => this.alSala(c),
      quien: () => { this.mirando = true; this.vuelve = () => this.linea(e.invita ? { invita: e.invita } : {}); this.ver('yo'); } });
    this.atar($('menu'), L, () => this.linea());
  }
  /** Hay partido contra otra persona: cambian los botones de la pausa. */ red = false;
  /** Panel mientras se espera al otro. Solo se puede salir. */
  espera2(titulo: string, detalle: string) { const p = $('pausa'); this.mostrar('pausa'); p.className = 'final'; p.innerHTML = `<h2 class="corto">${titulo}</h2><p class="det">${detalle}</p><div><button id="bsal" class="vol">Salir del partido</button></div>`; $('bsal').onclick = () => this.barrer(() => this.alSalir(), true); }
  /** Llego a los jugadores desde la portada: al terminar vuelve a ella. */
  private mirando = false; private vuelve = () => {};
  private slam = 'australia';
  /** Modo torneo: un Grand Slam de 128 con el jugador que quieras. Si hay uno a medias, sigue ese. */
  torneo() {
    const e = cargarTorneo(), m = $('menu'), f = formato(this.o); this.sitio = 'temporada'; this.mostrar('menu');
    if (e) { this.gira = e; this.pintarGira(e, () => { borrarTorneo(); this.torneo(); }); return; }
    this.gira = crearTorneo(this.o.yo, this.slam, f.games, f.sets); const L = MENU.filter(([k]) => k === 'formato' || k === 'nivel');
    elegirTorneo(m, this.slam, `<button id="quien" class="giro quien"><span>Juegas con</span><b>${ficha(this.o.yo).nombre}</b><em>Cambiar</em></button>${this.fichas(L)}`, {
      volver: () => this.barrer(() => this.inicio(), true), slam: (id) => { this.slam = id; this.torneo(); m.querySelector<HTMLElement>(`[data-id="${id}"]`)!.focus({ preventScroll: true }); },
      armar: () => this.barrer(() => { const g = this.gira!; empezar(g, true); guardarTemporada(g); this.torneo(); }) });
    this.atar(m, L, () => this.torneo());
    $('quien').onclick = () => this.barrer(() => { this.gira = undefined; this.sitio = 'partido'; this.mirando = true; this.vuelve = () => this.torneo(); this.alCambiar(); this.ver('yo'); });
  }
  private pintarGira(e: Temporada, nueva: () => void) {
    pintarTemporada($('menu'), e, { bandera: (id) => BANDERAS[`./banderas/${ficha(id).pais}.webp`] ?? '', cara: (id) => FOTOS[`./caras/${id}.webp`] ?? '', volver: () => this.barrer(() => this.inicio(), true), jugar: () => this.barrer(() => this.alGira()), nueva, barrer: (f) => this.barrer(f) });
  }
  private seccion = 0;
  private filas(l: Op[]) { return l.map(([k, t, ops]) => `<div class="fila" role="group" aria-label="${t}"><span>${t}</span><div>${ops.map(([v, n], i) => `<button data-k="${k}" data-i="${i}" aria-pressed="${v === this.o[k]}">${n}</button>`).join('')}</div></div>`).join(''); }
  private secciones(practica: boolean) { return AJUSTES.filter(([t]) => (t !== 'Sonido' || this.haySonido) && (t !== 'Juego' || !this.red)).map(([t, l]): [string, Op[]] => [t, this.red ? l.filter((x) => x[0] !== 'repe') : practica ? l.filter((x) => x[0] !== 'repe').map((x) => (x[0] === 'nivel' ? MAQ : x)) : l]); }
  /** Tabla de numeros del partido, con una barra que se inclina hacia el que va mejor. */
  tablaStats(filas: ReturnType<typeof tabla>, n: [string, string]) { return `<div class="stats"><div class="cab"><b>${partir(n[0])[1]}</b><span></span><b>${partir(n[1])[1]}</b></div>${filas.map((f) => { const s = f.n[0] + f.n[1], a = s ? (f.n[0] / s) * 100 : 50; return `<div><b>${f.v[0]}</b><span>${f.t}<i><u style="width:${a}%"></u></i></span><b>${f.v[1]}</b></div>`; }).join('')}</div>`; }
  /** Arma la hoja de ajustes en un elemento: secciones a la izquierda, opciones a la derecha. */
  private hoja(raiz: HTMLElement, clase: string, arriba: string, abajo: string, practica = false) {
    const s = this.secciones(practica); this.seccion = Math.min(this.seccion, s.length - 1); raiz.className = clase;
    raiz.innerHTML = `<aside>${arriba}<div role="tablist">${s.map(([t], i) => `<button role="tab" data-s="${i}">${t}</button>`).join('')}</div>${abajo}</aside><section role="tabpanel"></section>`;
    const panel = raiz.querySelector('section')!, pinta = () => {
      raiz.querySelectorAll<HTMLElement>('[data-s]').forEach((b, i) => b.setAttribute('aria-selected', `${i === this.seccion}`)); const l = s[this.seccion][1]; panel.innerHTML = this.filas(l) + (clase === 'conf' && s[this.seccion][0] === 'Imagen' ? `<p class="cred">Datos ATP: TML-Database. Victorias por superficie: tennis-db.com. Las notas de cada golpe son una estimación. Golpes adaptados de Tennis-MoCap, Pulgarin-Giraldo y otros, CC BY-SA 3.0. Banderas: flag-icons, MIT. Versión ${this.version}.</p>` : ''); panel.scrollTop = 0;
      panel.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => (b.onclick = () => { const [k, , ops] = l.find((x) => x[0] === b.dataset.k)!; (this.o as unknown as Record<string, unknown>)[k] = ops[+b.dataset.i!][0]; guardar(this.o); this.medida(); b.parentElement!.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', `${q === b}`)); this.alCambiar(); }));
    };
    raiz.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => (b.onclick = () => { this.seccion = +b.dataset.s!; pinta(); })); pinta();
  }
  config() { this.hoja($('menu'), 'conf', '<button id="cvol" class="vol">Volver</button><h2>Configuración</h2>', ''); $('cvol').onclick = () => this.inicio(); }
  menu() {
    const m = $('menu'), v = this.vista; this.mostrar('menu'); document.body.dataset.sup = this.o.sup;
    if (v !== 'duo') { this.elegir(v); return; }
    const lado = (k: 'yo' | 'rival') => { const f = ficha(this.o[k]), [n, a] = partir(f.nombre);
      return `<button class="lado ${k}" data-k="${k}" aria-label="Cambiar ${k === 'yo' ? 'tu jugador' : 'rival'}: ${f.nombre}"><span class="n">${n}</span><strong>${a}</strong><span class="p">${PAIS[f.pais] ?? f.pais}</span><span class="c">Cambiar</span></button>`; };
    m.className = 'duo';
    m.innerHTML = `<button id="dvol" class="vol">Volver</button>${lado('yo')}${lado('rival')}<div class="barra-b">${this.fichas(MENU)}<button id="jugar" class="pl lima"><strong>Jugar</strong></button></div>`;
    m.querySelectorAll<HTMLElement>('.lado').forEach((b) => (b.onclick = () => this.ver(b.dataset.k as 'yo' | 'rival')));
    this.atar(m, MENU, () => this.menu());
    $('jugar').onclick = () => this.barrer(() => this.alJugar()); $('dvol').onclick = () => this.barrer(() => this.inicio(), true);
  }
  gira?: Temporada;
  /** Pantalla de la temporada: el torneo que toca, el ranking y el calendario. La lleva el jugador elegido al empezarla. */
  temporada(carrera = false) {
    let e = (this.gira = cargarTemporada(carrera)); if (!e) { const f = formato(this.o); e = this.gira = carrera ? crearCarrera(f.games, f.sets) : crear(this.o.yo, f.games, f.sets); guardarTemporada(e); }
    this.sitio = 'temporada'; this.mostrar('menu'); this.pintarGira(e, () => { borrarTemporada(carrera); this.temporada(carrera); });
  }
  private ver(v: 'duo' | 'yo' | 'rival') { this.vista = v; this.primerPlano(false); this.menu(); }
  /** Pantalla de un jugador: a la izquierda el modelo (lo dibuja main.ts), a la derecha sus datos, abajo todos. */
  private elegir(k: 'yo' | 'rival') {
    const m = $('menu'), otro = k === 'yo' ? 'rival' : 'yo'; m.className = 'uno';
    m.innerHTML = `<div id="toma" aria-hidden="true"></div><button id="listo" class="pl lima"><strong>Listo</strong></button><p class="rot">${k === 'yo' ? 'Elige tu jugador' : 'Elige a tu rival'}</p><button id="plano" class="pl">Ver cuerpo</button>${k === 'yo' ? '<button id="equipo" class="pl">Ropa y raqueta</button>' : ''}<div id="datos"></div><div id="tira">${JUGADORES.map((f) => `<button data-id="${f.id}" aria-label="${f.nombre}"${f.id === this.o[otro] && !this.mirando ? ' disabled' : ''}><img alt="" src="${FOTOS[`./caras/${f.id}.webp`] ?? ''}"><span>${partir(f.nombre)[1]}</span></button>`).join('')}</div>`;
    const marcar = (suave: boolean) => { this.datos(k); m.querySelectorAll<HTMLElement>('#tira button').forEach((b) => { const si = b.dataset.id === this.o[k]; b.classList.toggle('on', si); b.setAttribute('aria-pressed', `${si}`); if (si) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: suave ? 'smooth' : 'auto' }); }); };
    m.querySelectorAll<HTMLElement>('#tira button').forEach((b) => (b.onclick = () => { if (this.o[k] === b.dataset.id) { this.alTocar(); return; } if (b.dataset.id === this.o[otro]) this.o[otro] = this.o[k]; this.o[k] = b.dataset.id!; guardar(this.o); this.alCambiar(); marcar(true); this.presentar(); }));
    $('listo').onclick = () => { if (this.mirando) { this.mirando = false; this.barrer(() => this.vuelve(), true); } else this.ver('duo'); }; $('plano').onclick = () => this.primerPlano(!this.cerca); this.vistiendo = false; if ($('equipo')) $('equipo').onclick = () => { this.vistiendo = !this.vistiendo; $('equipo').textContent = this.vistiendo ? 'Ver sus datos' : 'Ropa y raqueta'; if (this.vistiendo && this.cerca) this.primerPlano(false); this.datos(k); }; marcar(false); this.presentar();
    const t = $('toma'); let x = 0, mov = 0; // arrastrar da la vuelta; un toque lo hace pegar
    t.onpointerdown = (e) => { t.setPointerCapture(e.pointerId); x = e.clientX; mov = 0; };
    t.onpointermove = (e) => { if (!t.hasPointerCapture(e.pointerId)) return; const d = e.clientX - x; x = e.clientX; mov += Math.abs(d); this.alGirar(d); };
    t.onpointerup = () => { if (mov < 8) this.alTocar(); };
  }
  private vistiendo = false;
  /** Ropa y raqueta del jugador que llevas; se ve al tiro en el modelo. */
  private equipo() {
    const o = this.o, d = $('datos'); d.innerHTML = `<h2>Ropa y raqueta</h2><div class="ropa" role="group" aria-label="Ropa">${ROPA.map((x) => `<button data-r="${x.id}" aria-pressed="${x.id === o.ropa}"><i style="${x.c ? `--a:${x.c.camiseta};--z:${x.c.short}` : '--a:#ffffff33;--z:#ffffff1a'}"></i>${x.nombre}</button>`).join('')}</div><div class="raqs" role="group" aria-label="Raqueta">${RAQUETA.map((x) => `<button data-q="${x.id}" aria-pressed="${x.id === o.raqueta}" style="--a:${x.color ?? '#a9c6ff'}"><i></i><b>${x.nombre}</b><span>${x.texto}</span></button>`).join('')}</div>`;
    d.querySelectorAll<HTMLElement>('button').forEach((b) => (b.onclick = () => { if (b.dataset.r) o.ropa = b.dataset.r; else o.raqueta = b.dataset.q!; guardar(o); this.alCambiar(); const y = d.scrollTop; this.equipo(); d.scrollTop = y; }));
  }
  private datos(k: 'yo' | 'rival') {
    if (k === 'yo' && this.vistiendo) { this.equipo(); return; }
    const f = ficha(this.o[k]), g = ficha(this.o[k === 'yo' ? 'rival' : 'yo']), [n, a] = partir(f.nombre), e = ATR[f.id], h = ATR[g.id], hab = HABILIDAD[f.id], ps = PISO_REAL[f.id];
    const b = (t: string, v: number, w: number) => `<span>${t}</span><b>${v}</b><div class="barra"><i style="width:${v}%"></i><u style="left:${w}%"></u></div>`;
    const c = (v: number, t: string) => `<div><b>${pct(v)}</b><span>${t}</span></div>`;
    $('datos').innerHTML = `<h2><span>${n}</span>${a}</h2><p class="q">${PAIS[f.pais] ?? f.pais}, ${f.altura.toFixed(2).replace('.', ',')} m. ${f.zurdo ? 'Zurdo' : 'Diestro'}, revés a ${f.reves === 1 ? 'una mano' : 'dos manos'}.</p>
<p class="hab"><b>${hab.nombre}</b>${hab.texto}<span class="ley"><u></u>${partir(g.nombre)[1]}</span></p>
${ps ? `<div class="pis">${(['Arcilla', 'Dura', 'Pasto'] as const).map((t, i) => `<div class="p${i}"><b>${Math.round(ps[i] as number)} %</b><span>${t}</span></div>`).join('')}</div>` : ''}
<div class="es">${(Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).map((x) => b(NOMBRE_ATR[x], e[x], h[x])).join('')}</div>
<div class="nu">${c(f.ace, 'aces')}${c(f.primero, 'primeros saques')}${c(f.gana1, 'gana con el primero')}${c(f.gana2, 'gana con el segundo')}</div>`;
  }
  pausa(titulo = 'Pausa', fin = false, practica = false, gira = false) {
    const p = $('pausa'), otra = fin ? (gira ? 'Ver el cuadro' : this.red ? 'Revancha' : 'Jugar otra vez') : 'Seguir', sale = gira ? 'Salir al cuadro' : this.red ? 'Salir del partido' : 'Volver al menú', seg = `<button id="bseg" class="pl lima"><strong>${otra}</strong></button>`, sal = gira && fin ? '' : `<button id="bsal" class="vol">${sale}</button>`; this.mostrar('pausa');
    if (fin) { const [a, b] = titulo.split(': '); p.className = 'final'; p.innerHTML = `<h2>${a}</h2><p>${b ?? ''}</p><div>${seg}${sal}</div>${this.alStats()}`; }
    else this.hoja(p, 'conf', `<h2>${titulo}</h2>${seg}`, `${practica ? '' : '<button id="bstat" class="vol">Estadísticas</button>'}${sal}${gira ? '<p class="nota">Si sales, este partido parte de cero.</p>' : ''}`, practica);
    if ($('bstat')) $('bstat').onclick = () => { p.className = 'final numeros'; p.innerHTML = `<h2>Estadísticas</h2><div><button id="bvol" class="vol">Volver</button></div>${this.alStats()}`; $('bvol').onclick = () => this.pausa(titulo, fin, practica, gira); };
    $('bseg').onclick = () => (fin && this.red ? this.alRevancha() : fin ? this.barrer(() => (gira ? this.alSalir() : this.alJugar())) : this.alSeguir()); if ($('bsal')) $('bsal').onclick = () => this.barrer(() => this.alSalir(), true);
  }
  /** Botones para cambiar de golpe y la cuenta de la practica. */
  cuenta(p: Practica) {
    const c = p.cuenta, e = $('ejer');
$('marc').textContent = `Adentro ${c.adentro} de ${c.tiros}. A tiempo ${c.justos}`;
    this.hud?.marcador([{ nombre: 'Adentro', celdas: [{ v: `${c.adentro} de ${c.tiros}`, tipo: 'punto' }] }, { nombre: 'A tiempo', celdas: [{ v: `${c.justos}`, tipo: 'game' }] }]);
    e.innerHTML = EJERCICIOS.map(([k, n]) => `<button data-e="${k}" data-b3="e-${k}" data-t="opcion" class="${p.ejercicio === k ? 'on' : ''}" aria-pressed="${p.ejercicio === k}">${n}</button>`).join('');
    e.querySelectorAll('button').forEach((b) => (b.onclick = () => { this.o.ejercicio = b.dataset.e as Ejercicio; guardar(this.o); this.alEjercicio(); }));
  }
  tiempo(n: Nota, lejos: boolean, arma?: Arma) {
    this.hud?.nota(n === 'nada' ? (lejos ? 'Muy lejos' : NOTA.nada) : lejos ? (n === 'tarde' ? 'Tarde y lejos' : `${NOTA[n]}, pero lejos`) : arma && (n === 'justo' || n === 'perfecto') ? `${NOTA[n]}, ${ARMA[arma].toLowerCase()}` : NOTA[n], lejos && (n === 'justo' || n === 'bien') ? 'lejos' : n);
  }
  /** Pantalla de repeticion: esconde los controles y, en el ojo de halcon, muestra el fallo. */
  repeticion(tipo?: 'punto' | 'ojo') {
    $('repe').classList.toggle('oculto', !tipo); if (tipo) this.challenge(); $('ui').classList.toggle('viendo', !!tipo); $('rtit').textContent = tipo === 'ojo' ? 'Ojo de halcón' : 'Repetición'; $('ojo').className = '';
    if (tipo) $('brepe').classList.add('oculto');
  }
  fallo(margen: number, marca = false) { const o = $('ojo'); if (marca) { $('rtit').textContent = 'El juez mira la marca'; o.children[0].textContent = margen >= 0 ? 'Buena' : 'Mala'; o.children[1].textContent = ''; o.className = margen >= 0 ? 'on si' : 'on'; return; } const d = `${Math.max(0.1, Math.abs(margen) * 100).toFixed(1).replace('.', ',')} cm`; o.children[0].textContent = margen >= 0 ? 'IN' : 'OUT'; o.children[1].textContent = d; o.className = margen >= 0 ? 'on si' : 'on'; }
  /** Boton para reclamar. `n`: cuantos quedan, o sin numero en arcilla, donde se pide mirar la marca. */
  challenge(n?: number, marca = false) { const b = $('bchal'), k = n === undefined ? '' : marca ? 'Ver la marca' : 'Challenge'; if (b.dataset.k !== k + n) { b.dataset.k = k + n; b.children[0].textContent = k; b.children[1].textContent = n === undefined || marca ? '' : `Te ${n === 1 ? 'queda 1' : `quedan ${n}`}`; } b.classList.toggle('oculto', !k); $('ui').classList.toggle('reclama', !!k); }
  rabia(si: boolean) { $('brompe').classList.toggle('oculto', !si); }
  /** Debajo del marcador: reloj de saque o viento. `giro`: hacia donde sopla en la pantalla, en radianes. */
  condicion(reloj?: number, viento?: { v: number; giro: number }) { const c = $('cond'), r = reloj !== undefined && reloj < 15 ? Math.ceil(reloj) : 0, k = r ? `r${r}` : viento ? `v${viento.v}${viento.giro.toFixed(1)}` : ''; if (c.dataset.k === k) return; c.dataset.k = k; c.className = r ? (r <= 5 ? 'on ya' : 'on') : viento ? 'on' : ''; c.innerHTML = r ? `<b>${r}</b><span>para sacar</span>` : viento ? `<i style="transform:rotate(${viento.giro}rad)"></i><b>${viento.v}</b><span>km/h</span>` : ''; }
  puedeRepetir(si: boolean) { $('brepe').classList.toggle('oculto', !si); }
  mostrar(q: 'menu' | 'pausa' | 'juego' | 'practica') {
    $('ejer').classList.toggle('oculto', q !== 'practica'); $('ui').classList.toggle('prac', q === 'practica'); $('ui').classList.toggle('enmenu', q === 'menu');
    $('menu').classList.toggle('oculto', q !== 'menu'); $('pausa').classList.toggle('oculto', q !== 'pausa');
    for (const i of ['zona', 'base', 'golpe', 'marc', 'bpausa', 'ayuda']) $(i).classList.toggle('oculto', q === 'menu' || (q === 'pausa' && i !== 'marc'));
    if (q !== 'juego') { this.repeticion(); this.puedeRepetir(false); this.challenge(); this.rabia(false); this.condicion(); $('aviso').classList.remove('on'); $('vel').classList.remove('on'); }
  }
  marcador(m: Marcador, n: [string, string], ids: [string, string]) {
    const p = textoPuntos(m), corto = (s: string) => partir(s)[1], sigue = m.ganador === undefined, gran = sigue ? importante(m) ?? '' : '';
    const filas = [0, 1].map((i) => ({ nombre: corto(n[i]), foto: BANDERAS[`./banderas/${ficha(ids[i]).pais}.webp`], saca: sigue && m.sacador === i, celdas: [...m.cerrados.map((c): Celda => ({ v: `${c.games[i]}`, tipo: c.games[i] > c.games[1 - i] ? 'set' : 'perdido' })), ...(sigue ? [{ v: `${m.games[i]}`, tipo: 'game' } as Celda, { v: p[i], tipo: 'punto' } as Celda] : [])] }));
    this.hud?.marcador(filas, gran); $('marc').textContent = filas.map((f) => `${f.nombre}${f.saca ? ' saca' : ''}: ${f.celdas.map((c) => c.v).join(', ')}`).join('. ') + (gran ? `. ${gran}` : '');
  }
  aviso(t: string, d = '', seg = 1.9) { const a = $('aviso'); a.children[0].textContent = t; a.children[1].textContent = d; (a.children[1] as HTMLElement).style.display = d ? '' : 'none'; a.classList.add('on'); this.tA = seg; }
  velocidad(k: number, tipo = '') { $('vel').textContent = `${tipo ? `${tipo}, ` : ''}${k} km/h`; $('vel').classList.add('on'); this.tV = 2; }
  ayuda(t: string) { if (t === this.ant) return; this.ant = t; const a = $('ayuda'); a.textContent = t; a.style.visibility = t ? '' : 'hidden'; }
  velo(on: boolean) { $('velo').classList.toggle('on', on); }
  fps(t: string) { $('fps').textContent = t; }
  tic(dt: number) { if (this.tA > 0 && (this.tA -= dt) <= 0) $('aviso').classList.remove('on'); if (this.tV > 0 && (this.tV -= dt) <= 0) $('vel').classList.remove('on'); }
}
