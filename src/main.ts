import { MURO_Z } from './cancha/suelo';
import * as THREE from 'three';
import { Suelo } from './cancha/suelo';
import { sillaDe } from './cancha/silla';
import { Red } from './cancha/red';
import { resumir } from './escena/liviano';
import { Estadio } from './estadio/estadio';
import { FORMAS } from './estadio/grada';
import { lugarDe, type Lugar } from './estadio/lugar';
import { Ambiente, type Luz } from './escena/ambiente';
import { Pelota3D } from './escena/pelota3d';
import { ponerSombra, sombraDe } from './escena/sombra';
import { Figura, type Orden } from './figura/figura';
import type { NombreGolpe } from './figura/golpes';
import { cargarModelo } from './figura/modelo';
import { ficha, type Arma, type Ficha } from './juego/jugadores';
import { Partido, T_SAQUE, type Nota } from './juego/partido';
import { COMO, Practica } from './juego/practica';
import { cerrarTanda, TANDA } from './juego/metas';
import { crearMaquina } from './escena/maquina';
import { Repeticion, type Bote } from './escena/repeticion';
import { importante, lineaSaque, lineaSingles, type Lado, type Motivo } from './sim/arbitro';
import { Sonido } from './sonido/sonido'; import { salaDe } from './sonido/tribuna';
import { BOTA, CELEBRA, duraRito, FIESTA, RITO, ROMPE, ROTURA } from './figura/gestos';
import { equipar } from './juego/equipo';
import { fichaDeCarrera, ponerNotas } from './juego/carrera';
import { miTurno } from './juego/programa';
import { rivalidad } from './juego/rivalidad';
import { tabla } from './juego/stats';
import { PASO, type Superficie } from './sim/pelota';
import { Mandos } from './ui/mandos';
import { cara, formato, PAIS as PAISES, UI } from './ui/ui';
import { despues, EnCancha, enfrente, jugada, publicoDe, terminarEjercicio, terminarReto } from './ui/conectar';
import { limpiarCancha, ponerMarca, ponerTanda, saltar } from './ui/hoy';
import { ayudanteDe, Entreno, vaEn } from './juego/vida/ejercicios';
import { largoMomentos, manoDe } from './juego/vida/escalera';
import { tacto } from './juego/vida/tacto';
import { Momentos } from './juego/vida/momentos';
import { armarReto, PartidoReto, type Reta } from './juego/vida/retos';
import { Blancos } from './escena/blancos';
import { Hud } from './hud/hud';
import { Cine } from './escena/cine';
import { Portada } from './escena/portada';
import { TAPA } from './hud/cortina';
import { Encuentro, type Quien, type Trato } from './red/encuentro';
import { PartidoRed } from './red/partidoRed';
import { limpia } from './ui/linea';
import { anotar, guardarTemporada, miPartida, rondaDe, torneo, VIENTO } from './juego/tour';

declare const __VERSION__: string;
const lienzo = document.getElementById('lienzo') as HTMLCanvasElement;
const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, stencil: true, powerPreference: 'high-performance' });
r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
const cine = new Cine(r), portada = new Portada();
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
const suelo = new Suelo(), luz = new Ambiente(escena, suelo), estadio = new Estadio(), red = new Red(), bola = new Pelota3D(), maquina = crearMaquina(), repe = new Repeticion(), son = new Sonido();
const blancos = new Blancos();
escena.add(suelo.malla, red.grupo, estadio.grupo, bola.grupo, maquina, repe.grupo, blancos.grupo);
const ui = new UI(__VERSION__), $ = (id: string) => document.getElementById(id)!;
ui.haySonido = son.hay; son.activo = ui.o.sonido; for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => son.despertar(), { capture: true });
const mandos = new Mandos($('zona'), $('golpe')), hud = (ui.hud = new Hud(r));

/** cancha: el plan, la charla y los momentos de este partido. reto: el que se está jugando. */
let cancha: EnCancha | undefined, reto: Reta | undefined;
let puesto = '', enGira = false, aqui: Lugar | undefined;
/** aire son los segundos de toma aerea antes de bajar a la cancha. */
let presenta: { foco: number; t: number; aire: number; parte: () => void } | undefined;
const TORNEO: Record<string, string> = { australia: 'australian-open', santiago: 'chile-open', indianwells: 'indian-wells', miami: 'miami', montecarlo: 'montecarlo', madrid: 'madrid', roma: 'roma', rolandgarros: 'roland-garros', wimbledon: 'wimbledon', canada: 'canada', cincinnati: 'cincinnati', usopen: 'us-open', shanghai: 'shanghai', paris: 'paris', finales: 'atp-finals' };
const VOCES = ['hombre-americano', 'hombre-australiano', 'mujer-americana', 'mujer-britanica']; let voces = VOCES.slice(0, 2);
const elegido = (): typeof ui.o & { mano?: number } => {
  const e = ui.gira; if (enGira && e && reto) return { ...ui.o, yo: e.yo, rival: reto.rival, sup: torneo(e).sup }; const p = enGira && e ? miPartida(e) : undefined; if (!e || !p) return ui.o; const to = torneo(e);
  return { ...ui.o, nivel: e.menor === 'futuro' ? (ui.o.nivel === 'dificil' ? ('medio' as const) : ('facil' as const)) : ui.o.nivel, mano: e.c && manoDe(e, ui.o.nivel),
    yo: e.yo, rival: p.a === e.yo ? p.b : p.a, sup: to.sup, formato: `${e.games}x${e.sets}`, rapidez: ui.o.rapidez * (to.vel ?? 1) };
};
const enTorneo = () => (enGira || ui.sitio === 'temporada' ? ui.gira : undefined), lugar = () => { const e = enTorneo(); return e && !e.menor ? torneo(e).id : undefined; };
function ponerCancha(o: Pick<typeof ui.o, 'sup' | 'luz'> = elegido()) {
  const { clave, id, plano, sede: se, techo, luz: hora } = (aqui = lugarDe(o.sup, enTorneo())), l: Luz = techo ? 'interior' : o.luz !== 'auto' ? o.luz : hora ?? ({ arcilla: 'atardecer', pasto: 'dia', dura: 'noche' } as Record<Superficie, Luz>)[o.sup], q = `${o.sup} ${clave} ${l}`;
  hud.sede(se.acento); if (puesto === q) return; puesto = q; suelo.poner(o.sup, se, FORMAS[plano.forma].r); red.vestir(sillaDe(o.sup, id)); luz.poner(l, plano.entorno.montes || plano.entorno.casas ? 700 : 420); bola.poner(o.sup);
  estadio.poner(plano, { noche: l === 'noche', calido: l === 'atardecer', interior: l === 'interior', muro: se.muro, sol: luz.dirSol, ciudad: se.letra, avisos: se.avisos, tinta: se.tinta });
  r.toneMappingExposure = luz.exposicion; ponerSombra(luz.dirSol, l === 'noche' || l === 'interior' ? 0.34 : 0.4); blancos.luz(luz.dirSol, l === 'noche' || l === 'interior' ? 0.34 : 0.4);
}
let figs: Figura[] = [], sombras: THREE.Mesh[][] = [[], []], quienes: string[] = [];
const mia = (id: string) => { const c = enGira ? ui.gira?.c : undefined, f = ficha(id); return equipar(c ? fichaDeCarrera(f, c) : f, ui.o.ropa, c ? 'propia' : ui.o.raqueta); };
const traje = (x: Ficha) => `${x.id} ${x.camiseta}${x.short}${x.raqueta}`;
function ponerFiguras(...fs: [Ficha, Ficha]) {
  fs.forEach((x, i) => {
    if (quienes[i] === traje(x)) { figs[i].reiniciar(); return; }
    const v = figs[i]; if (v) { escena.remove(v.grupo); sencilla(v, false); v.mallas.forEach((m) => { m.geometry.dispose(); (m.userData.corta as THREE.BufferGeometry | undefined)?.dispose(); (m.userData.sombra as THREE.BufferGeometry | undefined)?.dispose(); }); v.esqueleto.dispose(); v.raqueta.marco.geometry.dispose(); sombras[i].forEach((s) => { s.removeFromParent(); (s.userData.corta as THREE.BufferGeometry | undefined)?.dispose(); }); }
    quienes[i] = traje(x); const f = (figs[i] = new Figura(x)), l: THREE.Mesh[] = (sombras[i] = []);
    escena.add(f.grupo); const t = sombraDe(f.raqueta.marco); f.raqueta.grupo.add(t); l.push(t); for (const m of f.mallas) { m.receiveShadow = true; const s = sombraDe(m); f.grupo.add(s); l.push(s); }
    if (rapido) sombraSimple(i, true);
  });
}
let rapido = false;
const corta = (m: THREE.Mesh) => (m.userData.corta ??= resumir(m.geometry, m.geometry.attributes.zona ? 0.032 : 0.016)) as THREE.BufferGeometry;
function sencilla(f: Figura, si: boolean) { if (!!f.grupo.userData.sencilla === si) return; f.grupo.userData.sencilla = si; for (const m of f.mallas) { const e = (m.userData.entera ??= m.geometry) as THREE.BufferGeometry; m.geometry = si ? corta(m) : e; } }
function sombraSimple(i: number, si: boolean) {
  const f = figs[i]; sencilla(f, false);
  sombras[i].slice(1).forEach((s, k) => { const m = f.mallas[k], e = (s.userData.entera ??= s.geometry) as THREE.BufferGeometry; s.geometry = si ? ((s.userData.corta ??= resumir(e, 0.034, true)) as THREE.BufferGeometry) : e; s.visible = !si || (m.geometry.index?.count ?? m.geometry.attributes.position.count) > 1800; });
}
function aligerar(si: boolean) { if (rapido === si) return; rapido = si; hud.rapido = si; son.simple(si); estadio.simple(si); luz.simple(si); figs.forEach((_, i) => sombraSimple(i, si)); }

let p!: Partido, practica: Practica | undefined, demo = true, corriendo = true, acum = 0, animo: Orden['animo'][] = [undefined, undefined], tAnimo = 0;
function rivalVisible() { const m = !!practica?.conMaquina; maquina.visible = m; figs[1].grupo.visible = !practica || (practica instanceof Entreno && practica.conAyudante); }
function lleno() {
  const e = enTorneo(), t = e && miTurno(e), grande = !!rivalidad(ui.o.yo, ui.o.rival), gente = !ui.o.publico || practica || reto ? 0 : t ? publicoDe(e!, t.gente) : grande ? 0.97 : 0.85;
  estadio.publico.llenar(gente); estadio.publico.callar(); son.sede(practica || reto ? 'patio' : salaDe(t && { techo: !!aqui?.techo, cabe: t.cabe }, grande), gente);
}
let enc: Encuentro | undefined, duelo: { t: Trato; el: Quien } | undefined;
const ritmo = () => duelo?.t.ritmo ?? ui.o.ritmo;
function nuevo(esDemo: boolean) {
  practica = undefined; limpiarCancha(); cancha = undefined; if (esDemo) duelo = reto = undefined; ui.hace = reto && { t: reto.nombre, dice: reto.regla }; ui.red = !!duelo;
  if (esDemo || duelo) enGira = false; const o = duelo ? { ...ui.o, ...duelo.t, rival: duelo.el.id } : elegido(); demo = esDemo; ponerNotas(enGira ? ui.gira?.c : undefined); const a = mia(o.yo), b = duelo ? equipar(ficha(o.rival), duelo.el.ropa, duelo.el.raqueta) : enGira && !reto && ui.gira?.c ? enfrente(ui.gira) : ficha(o.rival);
  ponerCancha(o); ponerFiguras(a, b);
  hud.vestir(a.raqueta, o.sup); hud.callar(); enVitrina(esDemo); const e = enc; p = duelo && e ? new PartidoRed(a, b, o.sup, formato(o), ajustes(), duelo.t.saca, e.cerca, duelo.t.ritmo, (m) => e.di(m), e.sala.ahora) : enGira && reto ? armarReto(ui.gira!, reto, a, ajustes()) : enGira && ui.gira?.c && jugada()?.modo === 'momentos' ? new Momentos(a, b, o.sup, formato(o), ajustes(), [false, true], jugada()!.chance, undefined, undefined, largoMomentos(ui.gira)) : new Partido(a, b, o.sup, formato(o), ajustes(), [esDemo, false].map((x, i) => (i ? true : x)) as [boolean, boolean]);
  if (enGira && !reto && ui.gira?.c && jugada()) cancha = new EnCancha(ui.gira, p, jugada()!, { cara });  p.jueces = !esDemo && !duelo && !reto; p.sede = lugar(); p.revisa = ui.o.revision === 'pedir'; pidio = undefined; fiesta = [undefined, undefined]; figs.forEach((f) => f.raqueta.romper(false));
  { const e = enGira ? ui.gira : undefined, m = esDemo || duelo || reto ? 0 : e ? (VIENTO[torneo(e).id] ?? 0) * (0.5 + Math.random() * 0.8) : { no: 0, suave: 3.5, fuerte: 7 }[ui.o.viento] ?? 0, a = Math.random() * 7; if (m > 1) p.viento = { x: Math.sin(a) * m, z: Math.cos(a) * m }; }
  bola.limpiar(); acum = 0; animo = ['relajo', 'relajo']; camLista = false; pend = ultimaRepe = porDecir = pidio = undefined; repe.parar(); bola.grupo.visible = true; son.callar(); repe.limpiar(); ui.marcador(p.marcador, [a.nombre, b.nombre], [a.id, b.id]); rivalVisible(); lleno();
}
function practicar() {
  ui.hace = reto = undefined; limpiarCancha(); enGira = false; const o = ui.o; demo = false; ponerCancha(); ponerNotas(); ponerFiguras(mia(o.yo), ficha(o.rival)); enVitrina(false); hud.vestir(mia(o.yo).raqueta, o.sup);
  p = practica = new Practica(mia(o.yo), o.sup, ajustes(), o.ejercicio); lleno();
  bola.limpiar(); acum = 0; animo = ['relajo', 'relajo']; camLista = false; rivalVisible();
  ui.mostrar('practica'); ui.cuenta(practica); corriendo = true; mandos.soltar(); pantalla();
}
ui.alPracticar = practicar; ui.alPortada = () => portada.entra();
ui.alEjercicio = () => { if (!practica) return; practica.sucesos.length = 0; practica.elegirEjercicio(ui.o.ejercicio); figs[0].reiniciar(); bola.limpiar(); camLista = false; rivalVisible(); ui.cuenta(practica); };
const ajustes = () => (duelo ? { ayuda: duelo.t.ayuda, nivel: 'medio' as const, rapidez: duelo.t.rapidez, carrera: duelo.t.carrera } : { ayuda: ui.o.ayuda, nivel: elegido().nivel, mano: elegido().mano, siente: enGira && !reto ? tacto(ui.gira?.c) : undefined, rapidez: elegido().rapidez, carrera: ui.o.carrera });
ui.alCambiar = () => { if (ui.o.calidad !== antesQ) nitidez(true); son.activo = ui.o.sonido; if (p) lleno(); if (!ui.o.sonido || !ui.o.juez) son.callar(); if (demo) mostrarElegidos(); else { p.aj = ajustes(); nitidez(true); } };
const empezarPartido = (detalle = '') => {
  nuevo(false); ui.mostrar('juego'); corriendo = true; mandos.soltar(); pantalla(); son.despertar(); voces = [...VOCES].sort(() => son.azar() - 0.5).slice(0, 2);
  const parte = () => { const du = rivalidad(p.j[0].f.id, p.j[1].f.id); if (du?.texto && p.marcador.puntos[0] + p.marcador.puntos[1] === 0) ui.aviso(du.titulo, du.texto, 2.6); else ui.aviso(`${p.j[p.sacador].f.nombre} saca`, detalle, detalle ? 2.4 : 1.6); if (ui.o.juez) son.decir({ partes: ['time'], texto: 'Time' }, 1500); };
  const e = enGira ? ui.gira : undefined; if (reto || !ui.o.presenta || (!ui.o.sonido && !e)) { parte(); return; }
  const yo = p.j[0].f, el = p.j[1].f, tor = e && !e.menor ? TORNEO[torneo(e).id] : undefined, ronda = e && !(e.grupos && e.cuadro!.length < 4) && { 1: 'final', 2: 'semifinal', 4: 'cuartos' }[e.cuadro!.at(-1)!.length], mio = p;
  const frases = [['intro-please-welcome', `jugador-${el.id}`], ['and-his-opponent', `jugador-${yo.id}`]]; if (tor) frases.unshift(['intro-welcome-to', `torneo-${tor}`, ...(ronda ? [`ronda-${ronda}`] : [])]);
  const duelo = rivalidad(yo.id, el.id); const x: typeof presenta = (presenta = { foco: -1, t: 0, aire: e ? 3 : 0, parte }), solo = e && !(tor && ui.o.sonido) ? 3000 : 0; document.body.classList.add('presentando');
  const llegada = () => { const to = torneo(e!), t = miTurno(e!), R = rondaDe(e!); ui.aviso(to.nombre, [R[0].toUpperCase() + R.slice(1), e!.copa ? to.lugar && `en ${to.lugar}` : t && `${t.nombre}${t.noche ? ', de noche' : ''}`].filter(Boolean).join(', '), 9); }; if (e) llegada();
  const foco = (i: number) => { if (presenta !== x) return; const k = tor ? i - 1 : i; x.foco = k; if (k >= 0) x.t = 0; const f = k === 0 ? el : k === 1 ? yo : undefined; if (f) ui.aviso(f.nombre, duelo && !k ? duelo.titulo : PAISES[f.pais] ?? '', 9); else llegada(); };
  void new Promise((ok) => setTimeout(ok, solo)).then(() => (presenta === x && ui.o.sonido ? son.presentar(frases, foco, () => presenta === x && p === mio && corriendo) : 0)).then((s) => { if (presenta !== x) return; if (!s) finPresenta(); else setTimeout(() => { if (presenta === x) finPresenta(); }, s * 1000 + 200); });
};
function finPresenta(corta = false) { const x = presenta; if (!x) return; presenta = undefined; document.body.classList.remove('presentando'); if (corta) son.callar(); camLista = false; mandos.soltar(); acum = 0; ui.aviso('', '', 0); if (corriendo) x.parte(); }
addEventListener('pointerdown', (e) => { if (presenta && presenta.t > 0.3) { e.stopPropagation(); finPresenta(true); } }, true);
ui.alJugar = () => { enGira = false; empezarPartido(); };
ui.alGira = () => { const e = ui.gira; if (!e || !miPartida(e)) return; enGira = true; empezarPartido(`${torneo(e).nombre}, ${rondaDe(e).toLowerCase()}`); };
ui.alRetar = (r) => { enGira = true; reto = r; empezarPartido(); ui.aviso(r.nombre, r.regla, 4); };
ui.alEntrenar = (id, otra) => {
  const g = ui.gira; if (!g?.c) return; enGira = true; demo = false; reto = undefined; const sup = torneo(g).sup, n = vaEn(g.c, id).nivel, yo = mia(g.yo), otro = ayudanteDe(g.yo, id, n); ponerNotas(g.c); ponerCancha({ sup, luz: 'auto' }); ponerFiguras(yo, otro); enVitrina(false); hud.vestir(yo.raqueta, sup); hud.callar();
  const q = otra ?? new Entreno(yo, sup, ajustes(), id, n, otro); if (otra) { q.sucesos.length = 0; q.empezar(); } p = practica = q; ui.hace = { t: q.d.nombre, dice: `${q.d.como}. ${q.d.premio}`, filas: () => [['Puntos', `${q.puntos}`], ['Estrellas', `${q.estrellas} de 3`]] };
  lleno(); bola.limpiar(); acum = 0; animo = ['relajo', 'relajo']; camLista = false; figs.forEach((f) => f.reiniciar()); rivalVisible(); limpiarCancha(); ui.mostrar('practica'); ponerTanda(q.tanda); corriendo = true; mandos.soltar(); pantalla();
};
const dondeCae = new THREE.Vector3();
ui.alSeguir = () => { if (duelo) { void pantalla(); enc?.pausa(false); return; } ui.mostrar(practica ? 'practica' : 'juego'); corriendo = true; mandos.soltar(); pantalla(); };
ui.alSalir = () => { if (enc) { enc.salir(); enc = undefined; } const g = enGira; corriendo = true; nuevo(true); if (g && ui.gira?.s) ui.torneo(); else if (g) ui.temporada(!!ui.gira?.c); else ui.menu(); };
const pausar = () => { if (demo) return; if (duelo) { if (p.fase === 'fin' || !corriendo) return; ui.pausa('Pausa'); corriendo = false; son.callar(); enc?.pausa(true); return; } if (presenta) { finPresenta(true); return; } if (repe.activa) { terminarRepe(); return; } if (corriendo) { corriendo = false; son.callar(); ui.pausa(practica ? 'Práctica en pausa' : 'Pausa', false, !!practica, enGira); } else if (p.fase !== 'fin') ui.alSeguir(); };
ui.alPausar = mandos.alPausar = pausar;

const PROBLEMA = { noexiste: 'Esa sala ya no existe. Pide un código nuevo.', llena: 'Esa sala ya tiene dos jugadores.', lleno: 'Hay demasiadas salas abiertas. Prueba en un rato.', mal: 'No se pudo entrar. Recarga la página.', sinred: 'No hay conexión. Revisa tu internet y prueba de nuevo.', version: 'Uno de los dos tiene una versión vieja. Recarguen la página.' };
const nombreDe = () => (duelo ? ficha(duelo.el.id).nombre : 'La otra persona');
ui.alDejarSala = () => { enc?.salir(); enc = undefined; };
ui.alRevancha = () => { ui.espera2('Revancha', `Esperando a ${nombreDe()}.`); enc?.quiereRevancha(); void pantalla(); };
ui.alSala = (c) => {
  enc?.salir(); const o = ui.o, creo = c === 'nueva'; ui.linea({ entrando: true }); void pantalla();
  const e: Encuentro = (enc = new Encuentro(c, __VERSION__, { id: o.yo, ropa: o.ropa, raqueta: o.raqueta }, () => ({ sup: o.sup, luz: o.luz, formato: o.formato, ayuda: o.ayuda, rapidez: o.rapidez, carrera: o.carrera, ritmo: o.ritmo }), {
    codigo: (k) => { if (enc === e && creo) ui.linea({ codigo: k }); },
    armar: (t, el) => new Promise((ok) => { const f = () => { if (enc === e) { duelo = { t, el }; nuevo(false); corriendo = false; ui.espera2(p.j[1].f.nombre, 'Preparando la cancha.'); } ok(); }; if (!ui.barrer(f)) f(); }),
    parte: () => { if (enc !== e) return; ui.mostrar('juego'); corriendo = true; mandos.soltar(); acum = 0; son.despertar(); void pantalla(); ui.aviso(`${p.sacador ? p.j[1].f.nombre : 'Tú'} ${p.sacador ? 'saca' : 'sacas'}`, p.sacador ? 'Tú recibes' : `Recibe ${p.j[1].f.nombre}`, 2.4); if (ui.o.juez) son.decir({ partes: ['time'], texto: 'Time' }, 1500); if (document.hidden) pausar(); },
    jugada: (j) => { if (enc === e && p instanceof PartidoRed) p.recibir(j); },
    alto: (por) => {
      if (enc !== e || !duelo || p.fase === 'fin') return; if (por) { corriendo = false; son.callar(); ui.espera2(por === 'pausa' ? 'En pausa' : 'Se cortó la conexión', por === 'pausa' ? `${nombreDe()} puso pausa.` : `Esperando que vuelva ${nombreDe()}. El punto se jugará de nuevo.`); return; }
      if (!corriendo) { ui.mostrar('juego'); corriendo = true; mandos.soltar(); acum = 0; }
    },
    vuelve: () => { if (enc === e && e.cerca && p instanceof PartidoRed) p.reanudar(); },
    revancha: () => { if (enc === e && p.fase === 'fin') { const h = document.querySelector('#pausa.final>p:not(.det)'); if (h) h.textContent = `${nombreDe()} quiere la revancha`; } },
    adios: () => { if (enc !== e) return; enc = undefined; if (duelo && p.fase === 'fin' && !document.querySelector('#pausa .det')) { const h = document.querySelector('#pausa.final>p'); if (h) h.textContent = `${nombreDe()} se fue`; document.getElementById('bseg')?.remove(); } else if (duelo) { corriendo = false; son.callar(); ui.espera2('Terminó el partido', `${nombreDe()} se fue.`); } else ui.linea({ problema: 'La otra persona se fue.' }); },
    problema: (q) => { if (enc !== e) return; enc = undefined; if (duelo) { corriendo = false; ui.espera2('Se cortó la conexión', PROBLEMA[q]); } else ui.linea({ problema: PROBLEMA[q] }); },
  }));
};
document.addEventListener('visibilitychange', () => { if (document.hidden && corriendo) { if (repe.activa) terminarRepe(); pausar(); } });
let despierta: WakeLockSentinel | undefined;
async function pantalla() {
  try { if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await (screen.orientation as unknown as { lock(o: string): Promise<void> }).lock('landscape'); } } catch { }
  try { if (!despierta || despierta.released) despierta = await navigator.wakeLock?.request('screen'); } catch { }
}

let pidio: 0 | 1 | undefined; const conJueces = () => p.jueces && p.revisa && !practica;
let fiesta: ({ n: string; t: number } | undefined)[] = [undefined, undefined], tRito = 0;
let primero: Bote | undefined, recien = false, sinRepe = 9, pend: { tipo: 'punto' | 'ojo'; t: number; hasta: number; bote?: Bote; margen: number; mal?: boolean } | undefined, ultimaRepe: typeof pend, dichoFallo = false, sonoMarca = false, tomaNueva = false, tGolpe = 0, pego = -1, porDecir: (() => void) | undefined;
function evaluar(motivo: string, esPunto: boolean) {
  sinRepe++; ultimaRepe = pend = undefined; const b = primero;
  if (b) { b.linea = b.saque ? lineaSaque(b.x, b.z, p.punto.signoX) : lineaSingles(b.x, b.z); b.sup = p.sup; } const m = b?.linea?.m ?? 9, linea = ['Fuera', 'Falta', 'Doble falta', 'Winner', 'Ace'].includes(motivo);
  if (linea && b && Math.abs(m) < 0.12 && !conJueces()) ultimaRepe = { tipo: 'ojo', t: p.t + 0.75, hasta: p.t, bote: b, margen: m };
  else if (esPunto) ultimaRepe = { tipo: 'punto', t: p.t + 0.95, hasta: p.t + 0.35, margen: 0 };
  if (demo || practica || duelo || ui.o.repe === 'no' || !ultimaRepe) { if (ui.o.repe === 'no' || demo || practica || duelo) ultimaRepe = undefined; return; }
  ui.puedeRepetir(true); if (ui.o.repe !== 'auto') return;
  if (ultimaRepe.tipo === 'ojo' ? Math.abs(m) < (motivo === 'Falta' ? 0.03 : 0.06) && sinRepe > 1 : (['Winner', 'Ace'].includes(motivo) && (p.golpes >= 5 || motivo === 'Ace') && sinRepe > 2) || (p.golpes >= 9 && sinRepe > 2) || (p.marcador.ganador !== undefined && p.golpes > 2)) pend = ultimaRepe;
}
function empezarRepe(q: NonNullable<typeof pend>) {
  const barro = pidio !== undefined && p.sup === 'arcilla'; pend = undefined; if (!repe.empezar(q.tipo, q.hasta, q.bote, barro)) { cerrar(); return; } ultimaRepe = q; sinRepe = 0; dichoFallo = sonoMarca = false; tomaNueva = true;
  figs.forEach((f) => { f.reiniciar(); f.grupo.visible = q.tipo === 'punto'; }); bola.cortar(); ui.repeticion(q.tipo); if (barro) $('rtit').textContent = 'El juez baja a mirar la marca'; if (q.tipo === 'ojo') { bola.grupo.visible = false; if (!barro) son.ojo('vuela'); }
}
function cerrar() { const f = porDecir; porDecir = undefined; f?.(); }
function terminarRepe() { repe.parar(); bola.grupo.visible = true; p.cortarPausa(porDecir ? 1.9 : 0.5); cerrar(); ui.repeticion(); figs.forEach((f) => { f.reiniciar(); f.grupo.visible = true; }); rivalVisible(); bola.cortar(); camLista = false; mandos.soltar(); acum = 0; }
ui.alRepetir = () => { if (corriendo && ultimaRepe && !repe.activa) empezarRepe(ultimaRepe); };
ui.alSaltar = () => { if (repe.activa) terminarRepe(); };
ui.alStats = () => ui.tablaStats(tabla(p instanceof Momentos ? p.total : p.stats), [p.j[0].f.nombre, p.j[1].f.nombre]);
function reclamar(l: 0 | 1) {
  const m = p.marca; if (!m || !conJueces() || repe.activa || !p.puedePedir(l)) return; pidio = l; pend = undefined; son.callar(); ui.challenge();
  const barro = p.sup === 'arcilla', n = p.j[l].f.nombre; ui.aviso(l ? n : barro ? 'Pides ver la marca' : 'Pides challenge', l ? (barro ? 'Pide ver la marca' : 'Pide challenge') : '', 1.2); if (ui.o.publico) son.tocar('publico-ooh', 0.35);
  porDecir = () => { const r = p.revisar(l), q = p.quedan[l]; pidio = undefined; const cambia = (revisado = r.acierta || p.sucesos.some((s) => s.tipo === 'fallo')); if (r.acierta) llamar(['correction']); sucesos(); revisado = false; if (!cambia) ui.aviso(m.buena ? 'Era buena' : 'Era mala', barro ? 'La marca le da la razón al juez' : l ? `A ${n.split(' ').at(-1)} le ${q === 1 ? 'queda 1' : `quedan ${q}`}` : `Te ${q === 1 ? 'queda 1' : `quedan ${q}`}`, 1.9); };
  setTimeout(() => { if (pidio === l && corriendo) empezarRepe({ tipo: 'ojo', t: p.t, hasta: p.t, bote: { x: m.x, z: m.z, t: m.t, t0: m.t0, saque: m.saque, linea: m.linea, sup: p.sup }, margen: m.linea.m }); else if (pidio === l) { pidio = undefined; cerrar(); } }, 900);
}
let revisado = false; ui.alChallenge = () => reclamar(0); ui.alRomper = () => p.romper(0);
const LLAMADA: Record<string, string> = { Fuera: 'out', Falta: 'fault', 'Falta, a la red': 'fault', 'Doble falta': 'double-fault' }, TEXTO: Record<string, string> = { out: 'Out', fault: 'Fault', 'double-fault': 'Double fault', correction: 'Correction' };
const llamar = (partes: string[], demora = 0) => son.decir({ partes, texto: partes.map((x) => TEXTO[x] ?? x).join('. ') }, demora);
function linea(que: string) {
  const b = primero, z = b ? b.z : p.pelota.pos.z, cerca = z * p.campo(0) > 0, n = `linea-${voces[cerca ? 0 : 1]}-${que === 'double-fault' ? 'fault' : que}`; if (!son.tiene(n)) { llamar([que]); return; }
  son.callar(); son.tocar(n, cerca ? 0.95 : 0.7, ((b?.x ?? 0) * p.campo(0)) / 7); if (que === 'double-fault') llamar([que], 700);
}
function reaccion(motivo: Motivo, para: Lado, fin: boolean, clave: boolean) {
  const g0 = p.golpes, bien = motivo === 'Winner' || motivo === 'Ace'; if (fin) estadio.publico.aplaudir(1, 9, 0.9); else estadio.publico.aplaudir(bien || g0 > 8 ? 0.85 : 0.35, bien || g0 > 8 ? 3.2 : 1.8, g0 > 9 || (bien && (clave || g0 > 5)) ? 0.45 : 0);
  if (!ui.o.publico || reto) return; son.punto(p, motivo, para); const g = p.golpes;
  if (!fin && son.azar() < (clave ? 0.6 : bien || g > 8 ? 0.3 : 0.1)) { const m = p.marcador; setTimeout(() => { if (corriendo && p.marcador === m && !repe.activa) son.alguno('grito-', 0.35 + son.azar() * 0.25, son.azar() * 1.6 - 0.8); }, 1300 + son.azar() * 900); }
}
const seEquivoca = (m: number) => Math.random() < 0.5 * Math.exp(-Math.abs(m) / 0.018);
function cobrar(s: Extract<(typeof p.sucesos)[number], { tipo: 'fallo' }>) {
  const f = s.fallo, m = p.marcador, dice = LLAMADA[s.texto], ojo = pend?.tipo === 'ojo' ? pend : undefined, nombres = [p.j[0].f.nombre, p.j[1].f.nombre] as [string, string], ids = [p.j[0].f.id, p.j[1].f.id] as [string, string];
  const cierre = (demora: number) => {
    ui.marcador(m, nombres, ids); if (demo) return; ui.aviso(s.texto, s.detalle);
    if (s.texto === 'Let') { linea('net'); son.decir({ partes: [p.segundo ? 'let-second-service' : 'let-first-service'], texto: `Let, ${p.segundo ? 'second' : 'first'} service` }, 750); } else if (s.voz && ui.o.juez && !practica) son.decir(s.voz, demora);
    if (f.tipo === 'punto') reaccion(f.motivo, f.para, m.ganador !== undefined, !!importante(m));
    if (f.tipo === 'punto' && m.ganador === undefined && importante(m)) setTimeout(() => { if (p.marcador !== m || !corriendo) return; const q = importante(m) ?? ''; ui.aviso(q, '', 1.4); if (!ui.o.juez) return; const k = { 'Punto de partido': ['match-point', 'Match point'], 'Punto de set': ['set-point', 'Set point'], 'Punto de quiebre': ['break-point', 'Break point'] }[q]; if (k) son.decir({ partes: [k[0]], texto: k[1] }, 1); if (ui.o.publico && son.azar() < 0.4) { son.tocar('murmullo-a-silencio', 0.35); son.decir({ partes: ['quiet-please', 'thank-you'], texto: 'Quiet, please. Thank you.' }, 500); } }, 2300 / ui.o.ritmo);
  };
  porDecir = undefined; if (demo || !ojo) { if (!demo && dice) { linea(dice); const q = primero?.linea?.m ?? -9; if (dice === 'out' && q > -0.3 && ui.o.publico) son.tocar('publico-ooh', 0.4); } cierre(dice || revisado ? 1150 : 650); return; }
  ojo.mal = seEquivoca(ojo.margen); const buena = ojo.margen >= 0, dicho = buena === !!ojo.mal ? (ojo.bote!.saque ? (p.segundo || s.texto === 'Doble falta' ? 'double-fault' : 'fault') : 'out') : '';
  if (dicho) linea(dicho); ui.aviso(dicho === 'out' ? 'Fuera' : dicho ? 'Falta' : 'Buena', 'Revisión'); if (ojo.mal) animo = ['relajo', 'relajo']; porDecir = () => cierre(250);
}

let tAzul = -9; const vibrar = (v: number | number[]) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(v); };
function efectos(s: Extract<(typeof p.sucesos)[number], { tipo: 'golpe' }>) {
  const x = (s.pos.x * p.campo(0)) / 9, azar = son.azar(), v = s.quien ? 0.28 : 0.42;
  if (ui.o.quejidos && !practica) { const apuro = 1 - s.calidad, f = s.saque ? 0.75 : s.fuerza; if (f > 0.85 ? azar < 0.55 : f > 0.6 || apuro > 0.45 ? azar < 0.35 : azar < 0.06) son.tocar([f > 0.85 ? 'quejido-fuerte' : f > 0.6 || apuro > 0.45 ? 'quejido-medio' : 'quejido-suave'], v * (0.7 + 0.3 * f), x, s.quien ? 0.94 : 1); }
  if (ui.o.publico && !practica && !s.saque && p.golpes > 4 && p.j[s.quien].desl > 0.5 && son.azar() < 0.5) son.tocar('publico-gasp', 0.4);
}
function sucesos() {
  for (const s of p.sucesos.splice(0)) {
    const dice = cancha?.oye(s); if (dice && s.tipo === 'fallo') s.detalle = dice.filter(Boolean).join(': '); else if (dice) ui.aviso(...dice, 2.6);
    if (s.tipo === 'golpe') { bola.cortar(); primero = undefined; recien = true; tGolpe = p.t; pego = s.quien;
      const g = p.j[s.quien].golpe ?? ''; if (!demo) efectos(s); if (!demo && g === 'willy') { ui.aviso('Gran Willy', p.j[s.quien].f.nombre, 1.4); if (ui.o.publico) son.tocar('publico-ooh', 0.6); } if (!demo) son.golpe(s, g, Math.hypot(p.pelota.giro.x, p.pelota.giro.y, p.pelota.giro.z), (s.pos.x * p.campo(0)) / 9);
      if (s.saque && !demo) ui.velocidad(s.kmh, s.tipoSaque && { plano: 'Plano', cortado: 'Cortado', liftado: 'Liftado', abajo: 'Por abajo' }[s.tipoSaque]); if (!demo && s.quien === 0) vibrar(p.t - tAzul < 0.05 ? [45, 25, 80] : Math.round(8 + 26 * s.fuerza)); }
    else if (s.tipo === 'bote') { bola.bote(s.x, s.z, p.pelota.vel.x, p.pelota.vel.z, s.fuerza); if (recien) { recien = false; primero = { x: s.x, z: s.z, t: p.t, t0: tGolpe, saque: p.golpes === 1 }; } if (!demo) son.bote(p.sup, s.fuerza, s.z * p.campo(0) > 0, (s.x * p.campo(0)) / 9); }
    else if (s.tipo === 'pide') reclamar(s.quien);
    else if (s.tipo === 'rompe') { fiesta[s.quien] = { n: 'rompe', t: 0 }; animo[s.quien] = 'relajo'; pend = undefined; ui.rabia(false); }
    else if (s.tipo === 'conducta') {
      const tu = s.quien === 0, por = s.por === 'tiempo' ? 'Tiempo' : 'Romper la raqueta'; ui.aviso(s.grado === 1 ? 'Advertencia' : s.por === 'tiempo' ? 'Pierdes el primer saque' : s.grado === 2 ? 'Punto de castigo' : 'Game de castigo', `${por}, ${tu ? 'para ti' : p.j[s.quien].f.nombre}`, 2);
      if (ui.o.juez) son.decir({ partes: ['violacion'], texto: `${s.por === 'tiempo' ? 'Time violation' : 'Code violation, racket abuse'}, ${s.grado === 1 ? 'warning' : s.por === 'tiempo' ? 'loss of first serve' : s.grado === 2 ? 'point penalty' : 'game penalty'}. ${p.j[s.quien].f.nombre}` }, 1);
      if (s.por === 'raqueta' && ui.o.publico) son.tocar('publico-ooh', 0.5);
    } else if (s.tipo === 'lesion') { const n = s.quien === 0 ? '' : p.j[1].f.nombre; ui.aviso(s.fisio ? 'Entra el fisio' : n ? 'Se lesionó' : 'Te lesionaste', s.fisio ? (n ? `${n} vuelve mejor` : 'Vuelves mejor, pero no al cien') : n || 'Corres menos hasta que te vea el fisio', 2.4); if (!s.fisio && ui.o.publico) son.tocar('publico-ooh', 0.5); }
    else if (s.tipo === 'red') { red.golpear(s.x, s.y, Math.min(1, s.fuerza / 30)); if (!demo) son.red(s.y > 0.86, s.fuerza, (s.x * p.campo(0)) / 9); }
    else if (s.tipo === 'fallo') {
      const f = s.fallo; if (revisado) { ultimaRepe = pend = undefined; ui.puedeRepetir(false); } else evaluar(s.texto === 'Let' ? 'Let' : 'motivo' in f ? f.motivo : '', f.tipo === 'punto'); cobrar(s);
      if ('x' in f && f.x !== undefined && f.motivo !== 'Ace' && f.motivo !== 'Winner') bola.senalar(f.x, f.z!);
      if (f.tipo === 'punto') { animo = [0, 1].map((i) => (i === f.para && (p.golpes > 5 || p.marcador.ganador !== undefined || f.motivo === 'Winner' || f.motivo === 'Ace') ? 'puno' : i !== f.para && i === p.punto.ultimo && ['Fuera', 'A la red', 'No pasó la red', 'Doble falta'].includes(f.motivo) && (p.golpes > 7 || f.motivo === 'Doble falta' || p.marcador.ganador !== undefined) ? 'lamento' : 'relajo')); tAnimo = 0; fiesta = [undefined, undefined]; { const g = f.para, gran = p.marcador.ganador !== undefined || p.duele !== undefined; if (animo[g] === 'puno' && (gran || p.golpes > 8 || Math.random() < 0.45)) { fiesta[g] = { n: p.marcador.ganador !== undefined && Math.random() < 0.6 ? 'brazos' : CELEBRA[p.j[g].f.id] ?? 'puno', t: -0.25 }; animo[g] = 'relajo'; } } if (pend?.mal) animo = ['relajo', 'relajo']; }
    } else if (s.tipo === 'turno') { if (s.coloca && !practica) { figs.forEach((f) => f.reiniciar()); camLista = false; bola.cortar(); } if (!demo && practica) ui.puedeRepetir(false); } else if (s.tipo === 'tiempo') { if (!demo) { notaEnPantalla(s.nota, s.lejos, s.arma, s.pista); son.momento(s.nota, s.lejos); if (s.nota === 'perfecto') tAzul = p.t; } if (practica && (s.nota === 'perfecto' || s.nota === 'justo' || s.nota === 'bien')) practica.cuenta.justos++; }
    else if (s.tipo === 'practica' && practica instanceof Entreno) {
      const x = practica, cae = s.x !== undefined, mas = s.texto.match(/\+\d+/)?.[0]; if (cae && !s.ok) bola.senalar(s.x!, s.z!); if (mas) { dondeCae.set(cae ? s.x! : p.j[0].x, 0.8, cae ? s.z! : p.j[0].z).project(cam); saltar(mas, ((dondeCae.x + 1) / 2) * innerWidth, ((1 - dondeCae.y) / 2) * innerHeight, !!s.ok); }
      if (x.terminado) { corriendo = false; terminarEjercicio(ui.gira!, x); ui.barrer(() => ui.alSalir()); } else ui.aviso(s.texto.replace(/, \+\d+$/, ''), '', 0.95);
    } else if (s.tipo === 'practica' && practica) { if (s.x !== undefined) bola.senalar(s.x, s.z!); const c = practica.cuenta, fin = s.ok !== undefined && c.tiros >= TANDA ? cerrarTanda(practica.ejercicio, c.adentro) : undefined; if (fin) practica.cuenta = { tiros: 0, adentro: 0, justos: 0, racha: c.racha }; ui.cuenta(practica); if (fin) ui.aviso(fin.titulo, fin.detalle, 2.6); else ui.aviso(s.texto, c.racha > 2 ? `${c.racha} seguidas` : '', 0.95); }
    else if (s.tipo === 'cambio') { figs.forEach((f) => f.reiniciar()); camLista = false; bola.cortar(); if (s.consejo && !cancha?.espera) ui.aviso('Tu equipo', s.consejo, 4.2); }
    else if (s.tipo === 'fin' && reto) { corriendo = false; const r = reto, m = p.marcador, gane = m.ganador === 0; terminarReto(ui.gira!, r, gane, `${gane ? 'Ganaste' : 'Perdiste'} ${m.cerrados.map((c) => c.games.join(' a ')).join(', ')}`); setTimeout(() => ui.barrer(() => ui.alSalir()), 1500); }
    else if (s.tipo === 'fin' && cancha) { corriendo = false; const g = ui.gira!, m = p.marcador, gane = m.ganador === 0, j = { ...cancha.juego(), nivel: ui.o.nivel }; if (ui.o.presenta && g.cuadro!.at(-1)!.length === 1) void son.presentar([['your-champion', `jugador-${p.j[gane ? 0 : 1].f.id}`]], () => {}, () => !corriendo, true); anotar(g, gane, m.cerrados.map((c) => (gane ? c.games : [...c.games].reverse()).join('-')).join(', '), false, j.stats[0]); despues(g, cancha.a, j); cancha = undefined; ui.pausa('', true, false, true); }
    else if (s.tipo === 'fin') { if (demo) nuevo(true); else { corriendo = false; const m = p.marcador, gane = m.ganador === 0, e = enGira ? ui.gira : undefined; ui.pausa(`${gane ? 'Ganaste' : 'Ganó ' + p.j[1].f.nombre}: ${m.cerrados.map((c) => c.games.join('-')).join(', ')}`, true, false, !!e);
      if (e && ui.o.presenta && e.cuadro!.at(-1)!.length === 1) void son.presentar([['your-champion', `jugador-${p.j[gane ? 0 : 1].f.id}`]], () => {}, () => !corriendo, true);
      if (e) { anotar(e, gane, m.cerrados.map((c) => (gane ? c.games : [...c.games].reverse()).join('-')).join(', ')); guardarTemporada(e); } } }
  }
}

const pn = new THREE.Vector3();
function notaEnPantalla(nota: Nota, lejos: boolean, arma?: Arma, pista?: string) {
  ui.tiempo(nota, lejos, arma, pista);
}

const CAM = { tv: [7.6, 11.6, 36, 0.72], cerca: [3.1, 5.6, 48, 0.86], alta: [11.5, 12.5, 40, 0.25] };
const RADG = Math.PI / 180; let fovS = 36;
const CERCA0 = cam.near, vCam = new THREE.Vector3(), dCam = new THREE.Vector3(); let camLista = false; const cp = new THREE.Vector3(), cm = new THREE.Vector3(), tp = new THREE.Vector3(), tm = new THREE.Vector3();
let libre: ((c: THREE.PerspectiveCamera) => void) | undefined;
function camara(dt: number) {
  const j = p.j[0], c = p.campo(0);
  if (presenta) {
    if (presenta.foco < 0 && presenta.t < presenta.aire) { estadio.vuelo(cam, presenta.t / presenta.aire); cam.near = CERCA0; cam.updateProjectionMatrix(); return; }
    const q = presenta.foco < 0 ? undefined : p.j[presenta.foco ? 0 : 1], u = Math.min(1, (presenta.foco < 0 ? presenta.t - presenta.aire : presenta.t) / 5), s = q ? p.campo(presenta.foco ? 0 : 1) : c;
    if (q) { cam.position.set(q.x + 1.5 - 0.7 * u, 1.35, q.z - s * (4.6 - 0.8 * u)); cam.lookAt(q.x + 0.8 * s, 1.08, q.z); cam.fov = 32; } else { cam.position.set(-13 + 5 * u, 8.5, c * 19); cam.lookAt(0, 0.5, -c * 2); cam.fov = 46; }
    cam.near = CERCA0; cam.updateProjectionMatrix(); return;
  }
  {
    const [y, atras, fov, seg] = CAM[ui.o.camara]; cam.fov = fov;
    const z = ui.o.camara === 'cerca' ? Math.max(9, Math.abs(j.z)) + atras : 12.2 + atras;
    tp.set(j.x * seg, y, c * z); tm.set(j.x * seg * 0.8 + p.pelota.pos.x * 0.06, ui.o.camara === 'cerca' ? 1.1 : 0.9, c * (ui.o.camara === 'cerca' ? -2 : 3.7));
    if (ui.o.camara === 'cerca') { const fondo = Math.max(0, Math.abs(j.z) - 12.4); tp.y += fondo * 0.22; tm.z += c * Math.min(13, fondo * 3.1); }
    else {
      const fondo = Math.max(0, Math.abs(j.z) - 12.4); tp.z += c * fondo * 0.45; tp.y += fondo * 0.32; tp.x += Math.sign(j.x) * Math.max(0, Math.abs(j.x) - 4.5) * 0.25;
      const pie = Math.abs(j.z) + 0.15; tp.z = c * Math.min(Math.abs(tp.z), pie + Math.max(1.6, (tp.y * (MURO_Z - pie)) / 3));
      const baja = Math.atan2(tp.y, Math.abs(tp.z) - Math.abs(j.z) - 0.35), lejos = Math.atan2(tp.y - 2.2, Math.abs(tp.z) + 12.6);
      cam.fov = THREE.MathUtils.clamp((baja - lejos + 0.12) / RADG, fov, 64);
      const normal = Math.atan2(tp.y - tm.y, Math.abs(tp.z) - Math.abs(tm.z)), pide = baja + 0.045 - (cam.fov * RADG) / 2;
      if (pide > normal) tm.z = tp.z - (c * (tp.y - tm.y)) / Math.tan(pide);
    }
    fovS += (cam.fov - fovS) * (camLista ? 1 - Math.exp(-5 * dt) : 1); cam.fov = fovS;
  }
  if (!camLista) { cp.copy(tp); cm.copy(tm); camLista = true; } else { const k = 1 - Math.exp(-4.5 * dt); cp.lerp(tp, k); cm.lerp(tm, k); }
  cam.position.copy(cp); cam.lookAt(cm); cam.near = CERCA0;
  if (!demo && !libre && ui.o.camara === 'cerca' && Math.abs(cp.z) > MURO_Z - 0.2) { const hondo = (y: number, z: number) => vCam.set(cp.x, y, c * z).sub(cp).dot(dCam); cam.getWorldDirection(dCam); cam.near = Math.max(CERCA0, Math.min(hondo(0.2, MURO_Z - 0.04), hondo(1.9, Math.abs(j.z) + 0.45))); }
  libre?.(cam); cam.updateProjectionMatrix();
}

const FOV_V = 24, TAN_V = Math.tan((FOV_V * RADG) / 2), Z_V = 6, X_V = [-0.72, 0.72], GOLPE_DE: Partial<Record<Arma, NombreGolpe>> = { driveCruzado: 'drive', driveInvertido: 'drive', definir: 'drive', saque: 'saque', dejada: 'dejadaD', red: 'voleaD', cortado: 'cortado' };
const vit = { t: [-9, -9], pega: [undefined, undefined] as (NombreGolpe | undefined)[], giro: [0, 0], suelto: [9, 9], cara: 0, listo: false, sol: 1 }, vp = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3();
function enVitrina(si: boolean) { sencilla(figs[1], false); figs.forEach((f) => { f.grupo.position.set(0, 0, 0); f.grupo.rotation.set(0, 0, 0); f.grupo.visible = true; }); bola.grupo.visible = !si; r.toneMappingExposure = luz.exposicion * (si ? brillo() : 1); vit.t = [-9, -9]; vit.pega = [undefined, undefined]; vit.giro = [0, 0]; vit.listo = false; if (si) maquina.visible = false; }
function mostrarElegidos() { const antes = [...quienes]; ponerCancha(); r.toneMappingExposure = luz.exposicion * brillo(); ponerFiguras(mia(ui.o.yo), ficha(ui.o.rival)); [0, 1].forEach((i) => { if (antes[i] !== quienes[i]) { vit.t[i] = -9; vit.pega[i] = undefined; vit.giro[i] = 0; } }); }
const brillo = () => (/ (noche|interior)$/.test(puesto) ? 2 : 1.4);
const mirado = () => (ui.vista === 'rival' ? 1 : 0);
ui.alTocar = () => { const i = mirado(), f = ficha(quienes[i].split(' ')[0]); if (vit.pega[i]) return; const a = f.armas[0]; vit.pega[i] = a === 'revesParalelo' ? (f.reves === 1 ? 'reves1' : 'reves2') : GOLPE_DE[a] ?? 'drive'; vit.t[i] = vit.pega[i] === 'saque' ? -T_SAQUE : -0.8; ui.primerPlano(false); };
ui.alGirar = (px) => { const i = mirado(); vit.giro[i] += px * 0.011; vit.suelto[i] = 0; };
function vitrina(dt: number) {
  const v = ui.vista, asp = cam.aspect, S = luz.dirSol.z < 0 ? -1 : 1; if (S !== vit.sol) { vit.sol = S; vit.listo = false; }
  const barra = (v === 'duo' ? 80 : innerHeight <= 400 ? 80 : 96) / innerHeight, util = 1 - barra;
  figs.forEach((f, i) => {
    f.grupo.visible = v === 'duo' || i === mirado(); vit.suelto[i] += dt; if (vit.suelto[i] > 4 && !vit.pega[i]) { vit.giro[i] = Math.atan2(Math.sin(vit.giro[i]), Math.cos(vit.giro[i])) * Math.exp(-3 * dt); }
    if (vit.pega[i] && (vit.t[i] += dt * 0.85) > 1.05) vit.pega[i] = undefined;
    const base = v === 'duo' ? (i ? -0.22 : 0.22) : ui.cerca ? 0.32 : 0.2, a = base + vit.giro[i]; f.grupo.position.set(X_V[i] * S, 0, Z_V * S); f.grupo.rotation.y = a + (S < 0 ? Math.PI : 0); f.grupo.updateMatrixWorld();
    if (!f.grupo.visible) return;
    va.copy(cam.position); f.grupo.worldToLocal(va); const de = Math.abs(Math.atan2(va.x, va.z)); if (de > 1.1) va.set(0, 1.6, 6);
    const g = vit.pega[i];
    f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: g, t: g ? vit.t[i] : 0, mira: { x: va.x, y: va.y, z: va.z }, animo: g ? undefined : 'relajo', salto: 99 }, Math.max(dt, 0.0005));
  });
  const alt = ficha(quienes[mirado()].split(' ')[0]).altura; let alto: number, y: number, x: number;
  if (v === 'duo') { alto = 2.12 / util; y = alto / 2 - barra * alto - 0.07; x = 0; }
  else if (ui.cerca) { alto = 0.6; y = alt * 0.925 - alto * (barra / 2); x = X_V[mirado()] + alto * asp * 0.24; }
  else { alto = 2.2 / util; y = alto / 2 - barra * alto - 0.07; x = X_V[mirado()] + alto * asp * 0.24; }
  vp.set(x * S, y, (Z_V + alto / 2 / TAN_V) * S); const k = vit.listo ? 1 - Math.exp(-6 * dt) : 1;
  cam.position.lerp(vp, k); vit.listo = true; vb.copy(cam.position); vb.z = 0; cam.lookAt(vb); cam.fov = FOV_V; cam.near = CERCA0; cam.updateProjectionMatrix(); red.avanzar(dt);
}

let pr = Math.min(devicePixelRatio, 2), media = 16, cuadros = 0, tFps = 0, peor = 0, ligero = false, alta = false, lento = 0, antesQ = '';
function medir() { r.setPixelRatio(pr); r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
const MODESTA = /Adreno \(TM\) ([345]\d\d|6[01]\d)|Mali-(4\d\d|T\d+|G31|G5[127])\b|PowerVR (Rogue|SGX)/i, GUARDA = 'setpoint-rapido';
const grafica = () => { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); };
let autoRapido = MODESTA.test(grafica()); try { autoRapido ||= localStorage.getItem(GUARDA) === 'si'; } catch { }
function nitidez(reinicia = false) {
  const q = ui.o.calidad, max = Math.min(devicePixelRatio, 2); let n = pr;
  if (q !== antesQ) { if (antesQ && q === 'auto') { autoRapido = MODESTA.test(grafica()); try { localStorage.removeItem(GUARDA); } catch { } } antesQ = q; lento = 0; reinicia = true; }
  if (!reinicia && q === 'auto' && !rapido && !import.meta.env.DEV) { lento = demo ? 0 : media > 28 || (media > 20 && ligero && pr <= 1) ? lento + 1 : 0; if (lento >= 5) { autoRapido = true; if (!alta) try { localStorage.setItem(GUARDA, 'si'); } catch { } } }
  aligerar(q === 'rapida' || (q === 'auto' && autoRapido));
  if (rapido) { if (reinicia || n > 1) { n = Math.min(1, max); media = 14; } else if (media > 17.6 && !import.meta.env.DEV) { n = Math.max(0.7, pr - 0.1); media = 14; } }
  else if (q === 'alta') n = max; else if (q === 'baja') n = Math.min(1, max); else if (reinicia) n = max;
  else if (media > (alta ? 12.5 : 18.2)) { if (!ligero && !import.meta.env.DEV) { ligero = true; media = 10; } else if (pr > 1) n = Math.max(1, pr - 0.2); }
  if (reinicia || q !== 'auto') ligero = false;
  if (Math.abs(n - pr) > 0.01) { pr = n; medir(); }
}
nitidez(true);
addEventListener('resize', medir); medir();

const pos = new THREE.Vector3(), dif = new THREE.Vector3(), mira = { x: 0, y: 1, z: 0 };
let enMano = true;
const ordenes: [Orden, Orden] = [undefined!, undefined!];
function dibujar(dt: number, dts: number) {
  if (rapido) sencilla(figs[1], !demo && !repe.activa && !presenta && corriendo && Math.hypot(cam.position.x - p.j[1].x, cam.position.z - p.j[1].z) > 15);
  if (repe.activa) {
    const k = repe.avanzar(dt); if (!k) { terminarRepe(); } else {
      const dr = Math.max(dt * repe.ritmoVisto, 0.0005); if (repe.tipo === 'punto') k.o.forEach((o, i) => figs[i].actualizar(o, dr));
      if (!sonoMarca && repe.aterrizo) { sonoMarca = true; son.ojo('marca'); }
      if (!dichoFallo && repe.veredicto) { dichoFallo = true; const q = ultimaRepe!; ui.fallo(q.margen, pidio !== undefined && p.sup === 'arcilla'); if (porDecir && q.mal) llamar(['correction', ...(q.margen < 0 ? [q.bote!.saque ? 'fault' : 'out'] : [])]); }
      repe.camara(cam, k, tomaNueva, dt); tomaNueva = false; cam.updateProjectionMatrix(); estadio.publico.avanzar(dt, k.p); bola.actualizar(k.p, k.giro, cam, dr, k.mano ? 0 : k.rap, true); red.avanzar(dr); return;
    }
  }
  const b = p.pelota, resto = acum;
  pos.set(b.pos.x + b.vel.x * resto, Math.max(0.0335, b.pos.y + b.vel.y * resto), b.pos.z + b.vel.z * resto);
  if (p instanceof PartidoRed && !p.enLaMano) pos.add(p.corrige);
  mira.x = pos.x; mira.y = pos.y; mira.z = pos.z; tAnimo += dts;
  const quietoS = p.fase === 'previo' && Math.hypot(p.j[p.sacador].vx, p.j[p.sacador].vz) < 0.9; tRito = quietoS ? tRito + dts : 0;
  p.j.forEach((j, i) => {
    const saca = p.fase === 'previo' && i === p.sacador && Math.hypot(j.vx, j.vz) < 0.9, resta = p.fase === 'previo' && i !== p.sacador && Math.hypot(j.vx, j.vz) < 1 && p.t - p.tFase > 0.8;
    const an = p.fase === 'pausa' || p.fase === 'fin' ? (animo[i] !== 'relajo' && tAnimo > 1.75 ? 'relajo' : animo[i]) : p.fase === 'previo' && !resta ? 'relajo' : undefined;
    const o = (ordenes[i] = { x: j.x + j.vx * resto, z: j.z + j.vz * resto, vx: j.vx, vz: j.vz, frente: -p.campo(i as 0 | 1), golpe: j.golpe ?? (saca ? 'saque' : undefined), lazo: j.lazo, t: j.golpe ? j.clip : -T_SAQUE, punto: j.golpe ? j.punto : undefined, falta: j.golpe ? j.tImp - p.t : undefined, vuelve: p.fase === 'juego' && !j.plan && (!duelo || !i || pego === i), va: j.plan && !j.dejar ? { x: j.plan.x, z: j.plan.z } : j.auto && j.irA ? { ...j.irA } : undefined, mira, animo: an, cansa: THREE.MathUtils.smoothstep(1 - j.aliento, 0.12, 0.6), salto: p.t - j.salto, desl: j.desl, bota: saca && !j.golpe && tRito >= rito(i) ? (tBota += dts) : undefined, botes: BOTA[j.f.id], gesto: gestoDe(i, dts, saca && !j.golpe) });
    if (i === p.sacador && !saca) tBota = 0;
    if (figs[i].grupo.visible) figs[i].actualizar(o, Math.max(dts, 0.0005));
  });
  if (p.enLaMano) {
    const f = figs[p.sacador], m = f.manoLibre; if (f.pico && !demo) son.bote(p.sup, 2.6, !p.sacador, 0);
    if (p.fase === 'saque' && faseAnt === 'previo') traida.copy(bolaAnt).sub(m); else traida.multiplyScalar(Math.exp(-10 * dts)); if (p.fase !== 'saque') traida.set(0, 0, 0);
    pos.copy(m).add(traida); bolaAnt.copy(pos); enMano = true; bola.cortar(); }
  else { if (enMano) { dif.copy(figs[p.sacador].manoLibre).sub(pos); enMano = false; } dif.multiplyScalar(Math.exp(-9 * dts)); if (p.fase !== 'saque') dif.set(0, 0, 0); pos.add(dif); }
  const rapB = p.enLaMano ? 0 : Math.hypot(b.vel.x, b.vel.z);
  bola.actualizar(pos, b.giro, cam, dts, rapB); estadio.publico.avanzar(dts, pos);
  if (!demo && !practica && !duelo && dts > 0) {
    if (p.fase === 'saque' && faseAnt !== 'saque') { repe.limpiar(); ultimaRepe = undefined; ui.puedeRepetir(false); }
    if (p.fase === 'saque' || p.fase === 'juego' || (p.fase === 'pausa' && p.t - p.tFase < 1)) repe.guardar(p.t + resto, pos, b.giro, rapB, p.enLaMano, ordenes);
    if (pend && p.t >= pend.t) empezarRepe(pend);
  }
  if (!demo) figs.forEach((f, i) => { const j = p.j[i], q = f.resbala; if (!q || j.desl < 0.35) { if (j.desl < 0.1) raya[i].set(99, 0, 99); return; } const v = Math.hypot(j.vx, j.vz); if (v < 1) return;
    if (raya[i].x > 90) son.resbalar(p.sup, i, (j.x * p.campo(0)) / 9); if (raya[i].distanceTo(q) > 0.2) { raya[i].copy(q); bola.derrape(q.x, q.z, j.vx, j.vz); } });
  if (!demo) figs.forEach((f, i) => { if (f.piso > 0.9) son.pisar(i, p.sup, f.piso, (p.j[i].x * p.campo(0)) / 9); });
  faseAnt = p.fase;
  if (repe.activa) return; red.avanzar(dts); camara(dt);
}
const rito = (i: number) => (p.segundo || demo || practica ? 0 : (p.marcador.puntos[0] + p.marcador.puntos[1] === 0 || p.tension > 0.5) ? duraRito(p.j[i].f.id) : 0);
function gestoDe(i: number, dts: number, saca: boolean): Orden['gesto'] {
  const q = fiesta[i]; if (saca && tRito < rito(i)) return { n: RITO[p.j[i].f.id], t: tRito }; if (!q) return; if (p.fase !== 'pausa' && p.fase !== 'fin') { fiesta[i] = undefined; figs[i].raqueta.romper(false); return; }
  const a = q.t; q.t += dts; if (q.t < 0) return;
  if (q.n === 'rompe') { for (const g of [ROMPE, 1.2]) if (a < g && q.t >= g) { figs[i].raqueta.romper(true); if (!demo) { son.tocar(['marco-raqueta', 'golpe-fuerte'], i ? 0.7 : 1, 0, 0.7); if (!i) vibrar([60, 30, 90]); } } return { n: ROTURA, t: q.t }; }
  return { n: FIESTA[q.n], t: q.t, puno: q.n === 'puno' || q.n === 'calma' };
}
let faseAnt = '', tBota = 0, ladoMed = -1; const raya = [new THREE.Vector3(99, 0, 99), new THREE.Vector3(99, 0, 99)], traida = new THREE.Vector3(), bolaAnt = new THREE.Vector3();
function pistas() {
  if (demo) return; const s = p.sacador === 0, j = p.j[0];
  const med = ui.o.medidor ? p.medidor() : undefined, q = p.fase === 'juego' ? j.plan : undefined, e = cam.matrixWorld.elements, d = q ? (q.p.x - q.x) * e[0] + (q.p.z - q.z) * e[2] : 0;
  if (med || !hud.ocupado) { if (Math.abs(d) > 0.3) ladoMed = -Math.sign(d); else if (q ? !hud.midiendo : p.fase !== 'juego') ladoMed = j.f.zurdo ? 1 : -1; }
  if (med || hud.ocupado) {
    const c = figs[0].centro, y0 = pn.copy(c).setY(0).project(cam).y, y1 = pn.copy(c).setY(1.85).project(cam).y; pn.copy(c).setY(1.05).project(cam);
    hud.medir(med, (pn.x + 1) / 2, (1 - pn.y) / 2, (y1 - y0) / 2, ladoMed, j.gesto && (q || j.gesto === 'cortado' || j.gesto === 'topspin') ? j.gesto : 'plano', p.tension);
  } else hud.medir(undefined, 0, 0, 0, ladoMed, 'plano', 0);
  const n = p.marcador.games[0] + p.marcador.games[1] + p.marcador.cerrados.length;
  ui.ayuda(p.fase === 'previo' && s ? (p.segundo ? '' : n < 2 && !enGira ? 'Mantén y suelta en verde' : '') : practica instanceof Entreno ? practica.ayuda : practica ? (practica.cuenta.tiros < 2 && practica.conMaquina ? COMO[practica.ejercicio] : '') : n < 1 && !enGira && p.fase === 'juego' && p.golpes < 3 ? 'Suelta en verde. Desliza para cambiar el golpe' : '');
  const pide = conJueces() && pidio === undefined && !p.j[0].auto && p.puedePedir(0); ui.challenge(pide ? p.quedan[0] : undefined, p.sup === 'arcilla');
  ui.rabia(!p.j[0].auto && pidio === undefined && p.puedeRomper(0) && p.jueces); const vi = p.viento; ui.condicion(p.reloj, vi && { v: Math.round(Math.hypot(vi.x, vi.z) * 3.6), giro: Math.atan2(vi.x * p.campo(0), -vi.z * p.campo(0)) });
  bola.guiar(ui.o.ayuda !== 'baja' && p.fase === 'juego' && !j.auto ? p.botePara(0) : undefined);
}
let tSede = 0, vista = '', deQuien: typeof ui.gira;
function sede(dt: number) {
  const e = ui.gira; if (!e) return; const k = [e.n, e.donde, e.menor, e.cuadro?.length, e.listo, puesto].join(); if (k !== vista || e !== deQuien) { deQuien = e; ponerCancha({ sup: torneo(e).sup, luz: 'auto' }); lleno(); vista = [e.n, e.donde, e.menor, e.cuadro?.length, e.listo, puesto].join(); }
  figs.forEach((f) => { f.grupo.visible = false; }); maquina.visible = false; bola.grupo.visible = false; vit.listo = false; tSede += dt; estadio.vuelo(cam, 0.5 + 0.5 * Math.sin(tSede * 0.07)); cam.near = CERCA0; cam.updateProjectionMatrix(); red.avanzar(dt);
}
function lente(dt: number) {
  const f = cine.foco, quieta = !demo && !corriendo; cine.activo = ui.o.calidad !== 'baja' && !ligero && !rapido; cine.velo = quieta ? 0.55 : demo && ui.sitio === 'temporada' ? 0.3 : 0;
  if (quieta || (demo && ui.sitio === 'temporada')) { f.d = -1; f.rango = 0.5; f.fuerza = 1; }
  else if (demo) { f.d = cam.position.distanceTo(vb.set(cam.position.x, cam.position.y, Z_V * Math.sign(cam.position.z))) + 1.2; f.rango = 7; f.fuerza = 0.9; }
  else f.fuerza = 0;
  cine.juego = !demo && !quieta; cine.dibujar(escena, cam, dt);
}
let ant = 0, pasando = false;
function cuadro(ahora: number) {
  requestAnimationFrame(cuadro);
  const ms = Math.min(100, ahora - ant); ant = ahora; if (ms <= 0) return; const dt = ms / 1000;
  media += (Math.min(ms, 50) - media) * 0.04; peor = Math.max(peor, ms); cuadros++; tFps += dt;
  if (tFps > 1) { if (cuadros / tFps > 80) alta = true; if (ui.o.fps) ui.fps(`${Math.round(cuadros / tFps)} fps, peor ${Math.round(peor)} ms, nitidez ${pr.toFixed(1)}${duelo && enc ? `, red ${Math.round(enc.sala.reloj.vuelta * 1000)}${enc.sala.cerca ? ' ms directo' : ' ms'}` : ''}`); else ui.fps(''); cuadros = 0; tFps = 0; peor = 0; if (corriendo) nitidez(); }
  son.tribuna(!demo && !practica && !reto && ui.o.publico && (corriendo || p.fase === 'fin') ? p : undefined, !!presenta || repe.activa);
  const m = mandos.leer(); document.body.classList.toggle('bt', mandos.mandoBT);
  const juega = !demo && practica instanceof Entreno ? practica : undefined; blancos.cuadro(juega?.blancos, p.t); if (juega && corriendo) ponerTanda(juega.tanda); if (!demo && p instanceof PartidoReto) ponerMarca(p.avance);
  if (demo) { ui.tic(dt); if (ui.sitio === 'inicio') portada.dibujar(r, dt); else { if (ui.sitio === 'temporada') sede(dt); else vitrina(dt); lente(dt); } hud.dibujar(mandos.ver, dt); return; }
  let dts = 0;
  if (presenta) { presenta.t += dt; dts = dt; } else if (corriendo && !repe.activa && pidio === undefined && !cancha?.espera) {
    dts = dt * ritmo(); Object.assign(p.mando, m); acum += Math.min(dts, 0.05);
    while (acum >= PASO) { acum -= PASO; p.paso(); if (p.sucesos.length) sucesos(); if (!corriendo) break; }
  }
  if (corriendo && !presenta && !practica && !repe.activa && p.recoloca && !pend && !pasando && p.faltaPausa / ritmo() < TAPA + 0.03) { pasando = true; hud.pasar(p instanceof Momentos && p.cortina ? p.cortina : p.cambiaLado ? 'Cambio de lado' : '', p instanceof Momentos && p.cortina ? p.quieta / ritmo() : 0); } if (!p.recoloca) pasando = false;
  if (corriendo && !presenta && !repe.activa) cancha?.cuadro(dt, ritmo());
  hud.aliento(p.j[0].aliento, p.j[1].aliento); mandos.ver.saque = p.sacador === 0 && (p.fase === 'previo' || p.fase === 'saque');
  if (!repe.activa) ui.tic(dt); dibujar(dt, dts); if (!presenta) pistas(); lente(dt); if (!presenta) hud.dibujar(mandos.ver, dt);
}
await cargarModelo().catch((e) => { document.getElementById('velo')!.textContent = 'No se pudo cargar el juego. Revisa la conexión y recarga la página.'; throw e; });
document.getElementById('cargando')?.remove();
nuevo(true); await portada.lista.catch(() => {}); vitrina(0); cine.dibujar(escena, cam);
addEventListener('pointerup', () => void pantalla(), { once: true });
{ const c = limpia(new URLSearchParams(location.search).get('sala') ?? ''); if (c.length === 4) { history.replaceState(null, '', '/'); ui.linea({ invita: c }); } }
requestAnimationFrame((t) => { ant = t; requestAnimationFrame(cuadro); });
