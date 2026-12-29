// La temporada: el calendario por semanas, el cuadro del torneo, el ranking y la entrega de la copa.
import { NOMBRE_ATR, type Atributos } from '../juego/atributos';
import { CORTE, costo, mejorar, TOPE, type Menor } from '../juego/carrera';
import { CALENDARIO, CATEGORIA, clasifica, empezar, entra, inscritos, marca, mundo, guardarTemporada, miPartida, nombreRonda, pasar, PUNTOS, puesto, ranking, resultado, SLAMS, torneo, type Partida, type Temporada, type Torneo } from '../juego/tour';
import { ficha, partir } from '../juego/jugadores';
import { COLOR, EMBLEMA, estudio, NADA, retratar } from './emblemas';

const PISO = { arcilla: 'Arcilla', pasto: 'Pasto', dura: 'Cancha dura' } as const;
const apellido = (id: string) => partir(ficha(id).nombre)[1];
const mil = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const tinte = (id: string) => `--c1:${COLOR[id][0]};--c2:${COLOR[id][1]}`, img = (id: string) => `<img alt="" data-em="${id}" src="${EMBLEMA[id] ?? NADA}">`, corto = (x: Torneo) => x.nombre.replace('Abierto de ', '');
interface Con { bandera(id: string): string; cara(id: string): string; volver(): void; jugar(): void; nueva(): void; barrer(f: () => void): void }
type Hoja = 'anio' | 'cuadro' | 'rk' | 'yo' | 'todos';
/** Que se esta mirando; vuelve solo a lo importante cuando la temporada avanza. */
let hoja: Hoja = 'anio', ve = '', de = '', celebrada = '', cuadro = 0;

/** Mantiene un dibujo del estudio andando mientras su lienzo siga en la pagina. */
function animar(caja: HTMLElement, pinta: (t: number, w: number, h: number) => void) {
  const l = estudio().lienzo; caja.prepend(l); const ini = performance.now(), yo = ++cuadro, w = l.clientWidth, h = l.clientHeight;
  void retratar().then(() => { if (yo !== cuadro) return; const t0 = Math.max(ini, performance.now() - 50); const sigue = (t: number) => { if (yo !== cuadro || !l.isConnected || !caja.contains(l)) return; if (l.clientWidth) pinta(Math.max(0, t - t0) / 1000, l.clientWidth || w, l.clientHeight || h); requestAnimationFrame(sigue); }; requestAnimationFrame(sigue); });
  return l;
}

export function pintarTemporada(m: HTMLElement, e: Temporada, con: Con) {
  const otra = () => pintarTemporada(m, e, con), hacer = (f: () => void) => () => { f(); guardarTemporada(e); otra(); };
  const to = torneo(e), mia = miPartida(e), c = e.cuadro, clave = `${e.s ? 's' : ''}${e.ano}${to.id}${c?.length ?? 0}${e.listo ?? ''}`; if (de !== clave) { de = clave; ve = to.id; hoja = c ? 'cuadro' : 'anio'; }
  if (e.c && !c && !entra(e, e.menor)) e.menor = entra(e, 'challenger') ? 'challenger' : 'futuro'; // lo mejor a lo que alcanzo
  const gane = !!e.listo && c!.at(-1)![0].g === e.yo;
  const boton = e.s ? (mia ? `Jugar con ${apellido(mia.a === e.yo ? mia.b : mia.a)}` : 'Otro torneo') : e.listo ? (e.n + 1 < CALENDARIO.length ? 'Seguir' : 'Empezar otro año') : mia ? `Jugar con ${apellido(mia.a === e.yo ? mia.b : mia.a)}` : clasifica(e) ? 'Entrar' : 'Ver quién gana';
  m.className = 'gira'; const T: [Hoja, string][] = e.s ? [['cuadro', 'Cuadro'], ['todos', 'Los 128']] : [['anio', 'Calendario'], ...(c ? [['cuadro', 'Cuadro'] as [Hoja, string]] : []), ['rk', 'Ranking'], ...(e.c ? [['yo', e.c.xp ? `Mejorar, ${e.c.xp}` : 'Mejorar'] as [Hoja, string]] : [])];
  m.innerHTML = `<header><button id="gvol" class="vol">Volver</button><div role="tablist">${T.map(([k, n]) => `<button role="tab" data-h="${k}" aria-selected="${hoja === k}">${n}</button>`).join('')}</div>${!c && clasifica(e) ? '<button id="gsal">Saltar</button>' : e.s && mia ? '<button id="gdej">Abandonar</button>' : ''}<button id="gjug" class="pl lima"><strong>${boton}</strong></button></header><main></main>`;
  const $ = (q: string) => m.querySelector<HTMLElement>(q), caja = $('main')!;
  $('#gvol')!.onclick = con.volver; if ($('#gsal')) $('#gsal')!.onclick = hacer(() => empezar(e, false));
  const dej = $('#gdej'); if (dej) dej.onclick = () => { if (dej.dataset.si) con.nueva(); else { dej.dataset.si = '1'; dej.textContent = 'Toca otra vez'; setTimeout(() => { if (dej.isConnected) { delete dej.dataset.si; dej.textContent = 'Abandonar'; } }, 3000); } };
  $('#gjug')!.onclick = e.s && !mia ? () => con.barrer(con.nueva) : e.listo ? () => con.barrer(hacer(() => pasar(e))) : mia ? con.jugar : () => con.barrer(hacer(() => empezar(e, true)));
  m.querySelectorAll<HTMLElement>('[data-h]').forEach((b) => (b.onclick = () => { hoja = b.dataset.h as Hoja; if (hoja === 'anio') ve = to.id; otra(); }));
  if (hoja === 'anio') calendario(caja, e, otra); else if (hoja === 'cuadro') llave(caja, e, con); else if (hoja === 'todos') todos(caja, e, con); else if (hoja === 'yo') mejoras(caja, e, otra); else tabla(caja, e, con);
  if (gane && celebrada !== clave) copa(m, e, () => { celebrada = clave; otra(); });
}

/** Los golpes de tu jugador: cada partido da puntos para subirlos. */
function mejoras(caja: HTMLElement, e: Temporada, otra: () => void) {
  const c = e.c!; caja.innerHTML = `<div class="mejora"><p><b>${c.xp}</b>${c.xp === 1 ? 'punto' : 'puntos'} para repartir. Cada partido te da más, sobre todo si ganas.</p><div>${(Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).map((k) => { const n = c.notas[k], p = costo(n), no = n >= TOPE || c.xp < p; return `<button data-k="${k}"${no ? ' disabled' : ''} aria-label="Subir ${NOMBRE_ATR[k]}, va en ${n}, cuesta ${p}"><span>${NOMBRE_ATR[k]}</span><b>${n}</b><em>${n >= TOPE ? 'Al tope' : `Sube por ${p}`}</em><div class="barra"><i style="width:${n}%"></i></div></button>`; }).join('')}</div></div>`;
  caja.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => (b.onclick = () => { if (mejorar(c, b.dataset.k as keyof Atributos)) { guardarTemporada(e); otra(); } }));
}

/** Todos los que juegan, en orden, y hasta donde van. */
function todos(caja: HTMLElement, e: Temporada, con: Con) {
  const fuera = new Set(e.cuadro!.flat().filter((p) => p.g).map((p) => (p.g === p.a ? p.b : p.a))), quedan = 128 - fuera.size;
  caja.innerHTML = `<div class="lista"><p>${quedan === 1 ? 'Queda el campeón' : `Quedan ${quedan} de 128`}. WC: invitado. Q: viene de la clasificación. PR: ranking protegido.</p><ol>${inscritos(e.yo).map((id) => `<li class="${id === e.yo ? 'yo' : ''}${fuera.has(id) ? ' x' : ''}"><i>${marca(id)}</i><img alt="" src="${con.bandera(id)}"><span>${ficha(id).nombre}</span></li>`).join('')}</ol></div>`;
}

function calendario(caja: HTMLElement, e: Temporada, otra: () => void) {
  const to = torneo(e); let sem = 1; const tiras: string[] = [];
  for (const [i, x] of CALENDARIO.entries()) {
    for (; sem < x.sem; sem++) tiras.push(`<u>${sem}</u>`); sem = x.sem + x.dura;
    const r = resultado(e, x.id), pasado = !!e.ahora[x.id]; tiras.push(`<button data-id="${x.id}" class="${[x.dura > 1 ? 'dos' : '', pasado ? 'ya' : '', r === 'Campeón' ? 'oro' : '', i === e.n ? 'on' : ''].join(' ')}" style="${tinte(x.id)}" aria-label="Semana ${x.sem}: ${x.nombre}, ${CATEGORIA[x.cat]}"><em>${x.dura > 1 ? `${x.sem} y ${x.sem + 1}` : x.sem}</em>${img(x.id)}<b>${corto(x)}</b><span>${r || (pasado ? 'No fuiste' : x.mes[0].toUpperCase() + x.mes.slice(1))}</span></button>`);
  }
  for (; sem <= 52; sem++) tiras.push(`<u>${sem}</u>`);
  caja.innerHTML = `<div class="anio"><section class="hoy" aria-live="polite"></section><div class="sem">${tiras.join('')}</div></div>`;
  const hoy = caja.querySelector<HTMLElement>('.hoy')!, lista = caja.querySelector<HTMLElement>('.sem')!; let giro = 0, vel = 0, x0 = 0;
  const muestra = (suave: boolean) => {
    const x = CALENDARIO.find((q) => q.id === ve) ?? to, ant = e.ahora[x.id] ?? e.antes[x.id] ?? {}, campeon = Object.keys(ant).find((id) => ant[id] === PUNTOS[x.cat][0]), defiendo = e.ahora[x.id] ? 0 : e.antes[x.id]?.[e.yo] ?? 0; giro = vel = 0; hoy.style.cssText = tinte(x.id);
    const falta = !e.c && x.id === to.id && !clasifica(e) ? `<p>Solo entran los ocho primeros. Vas en el puesto ${puesto(e)}.</p>` : '';
    const aqui = x.id === CALENDARIO[e.n].id && !!e.c && !e.cuadro, ops: [Menor | undefined, string, string][] = [[undefined, CATEGORIA[x.cat], x.id === 'santiago' && mundo(e) > CORTE.doscientos ? 'Te invitan por ser local' : `Entran los ${CORTE[x.cat]} primeros`], ['challenger', 'Challenger', `Entran los ${CORTE.challenger} primeros`], ['futuro', 'Futuro', 'Entran todos']];
    const elige = aqui ? `<div class="nivel" role="group" aria-label="Qué juegas esta semana">${ops.map(([k, t, d], i) => `<button data-o="${i}" aria-pressed="${e.menor === k}"${entra(e, k) ? '' : ' disabled'}><b>${t}</b><span>${d}. ${mil(PUNTOS[k ?? x.cat][0])} puntos</span></button>`).join('')}</div>` : '';
    hoy.innerHTML = `<div><h2>${aqui ? to.nombre : x.nombre}</h2><p>${aqui && e.menor ? CATEGORIA[e.menor] : CATEGORIA[x.cat]}, ${PISO[x.sup].toLowerCase()}. ${aqui && e.menor ? `La misma semana de ${x.nombre}` : x.estadio ? `${x.estadio}, ${x.lugar === x.nombre ? x.mes : x.lugar}` : x.lugar}</p>${falta}${aqui ? `<p class="voy">Vas ${mundo(e)} del mundo</p>` : ''}</div>${elige}<dl${aqui ? ' hidden' : ''}><div><dt>Puntos al campeón</dt><dd>${mil(PUNTOS[x.cat][0])}</dd></div>${defiendo ? `<div><dt>Defiendes</dt><dd>${mil(defiendo)}</dd></div>` : ''}${campeon ? `<div><dt>Último campeón</dt><dd>${apellido(campeon)}</dd></div>` : ''}</dl>`;
    hoy.classList.toggle('con', aqui); hoy.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => (b.onclick = () => { e.menor = ops[+b.dataset.o!][0]; guardarTemporada(e); otra(); }));
    const l = animar(hoy, (t, w, h) => { giro += vel; vel *= 0.95; if (Math.abs(vel) < 0.004) giro *= 0.97; estudio().girar(x, w, h, t, giro); });
    l.onpointerdown = (v) => { l.setPointerCapture(v.pointerId); x0 = v.clientX; }; l.onpointermove = (v) => { if (l.hasPointerCapture(v.pointerId)) { vel = (v.clientX - x0) * 0.02; x0 = v.clientX; } };
    lista.querySelectorAll('button').forEach((b) => { const si = b.dataset.id === x.id; b.classList.toggle('ve', si); b.setAttribute('aria-pressed', `${si}`); if (si) lista.scrollTo({ left: b.offsetLeft - lista.offsetLeft - lista.clientWidth / 2 + b.offsetWidth / 2 - (suave ? 0 : lista.clientWidth * 0.2), behavior: suave ? 'smooth' : 'auto' }); });
  };
  lista.querySelectorAll('button').forEach((b) => (b.onclick = () => { ve = b.dataset.id!; muestra(true); })); muestra(false);
}

function llave(caja: HTMLElement, e: Temporada, con: Con) {
  const c = e.cuadro!, to = torneo(e), n = c[0].length, cols = Math.log2(n) + 1, campeon = e.listo ? c.at(-1)![0].g! : '';
  const lado = (p: Partida | undefined, id?: string) => { if (!p || !id) return '<div><i></i><span class="nadie">Por definir</span></div>'; const gana = p.g === id, i = gana ? 0 : 1; return `<div class="${p.g ? (gana ? 'g' : 'x') : ''}${id === e.yo ? ' yo' : ''}"><img alt="" src="${con.bandera(id)}"><span>${apellido(id)}${e.s && marca(id) ? `<small>${marca(id)}</small>` : ''}</span><em>${p.marcador?.split(', ').map((s) => s.split('-')[p.g === e.yo || p.a === e.yo || p.b === e.yo ? (id === e.yo ? 0 : 1) : i]).join(' ') ?? ''}</em></div>`; };
  caja.innerHTML = `<div class="cuadro" style="--alto:${n * 52 + 30}px">${Array.from({ length: cols }, (_, k) => { const q = n >> k; return `<section class="col"><h3${e.s ? ` role="button" tabindex="0" data-r="${k}"` : ''}>${nombreRonda(q).replace(' de final', '')}</h3><div>${Array.from({ length: q }, (_, i) => { const p = c[k]?.[i]; return `<div class="cruce${p && (p.a === e.yo || p.b === e.yo) ? ' mio' : ''}"><div class="juego">${lado(p, p?.a)}${lado(p, p?.b)}</div></div>`; }).join('')}</div></section>`; }).join('')}<section class="gano">${e.menor ? '' : img(to.id)}<b>${campeon ? ficha(campeon).nombre : corto(to)}</b><span>${campeon ? `Campeón de ${corto(to)}` : e.s ? 'Siete partidos para ganarlo' : `${mil(PUNTOS[to.cat][0])} puntos al campeón`}</span></section></div>`;
  const caj = caja.querySelector<HTMLElement>('.cuadro')!, mios = caj.querySelectorAll<HTMLElement>('.mio'), u = e.listo ? caj.querySelector<HTMLElement>('.gano')! : mios[mios.length - 1];
  const centrar = (q: HTMLElement, suave = false) => { const a = q.getBoundingClientRect(), b = caj.getBoundingClientRect(); caj.scrollTo({ left: caj.scrollLeft + a.left - b.left - b.width / 2 + a.width / 2, top: caj.scrollTop + a.top - b.top - b.height / 2 + a.height / 2, behavior: suave ? 'smooth' : 'auto' }); };
  if (u) centrar(u);
  // Tocar el nombre de una ronda lleva a mi lado del cuadro en esa ronda.
  const sitio = Math.max(0, c[0].findIndex((p) => p.a === e.yo || p.b === e.yo));
  caj.querySelectorAll<HTMLElement>('[data-r]').forEach((b) => { const va = () => { const k = +b.dataset.r!; centrar(caj.querySelectorAll('.col')[k].querySelectorAll<HTMLElement>('.cruce')[sitio >> k], !matchMedia('(prefers-reduced-motion: reduce)').matches); }; b.onclick = va; b.onkeydown = (v) => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); va(); } }; });
}

function tabla(caja: HTMLElement, e: Temporada, con: Con) {
  const r = ranking(e), yo = puesto(e), f = r[yo - 1];
  caja.innerHTML = `<div class="rk"><aside><img alt="" src="${con.cara(e.yo)}"><b>${e.c ? mundo(e) : yo}</b><strong>${ficha(e.yo).nombre}</strong><p>${mil(f.puntos)} puntos. Mejor puesto: ${e.c ? e.c.mejor : e.mejor}.<br>${cuantos(e.ganados, 'partido ganado', 'ganados')}, ${cuantos(e.perdidos, 'perdido', 'perdidos')}, ${cuantos(e.titulos.length, 'título', 'títulos')}.</p><button id="gnue">Empezar de nuevo</button></aside><ol>${r.map((x, i) => `<li class="${x.id === e.yo ? 'yo' : ''}${i === 7 ? ' corte' : ''}"><b>${x.id === e.yo && e.c ? mundo(e) : i + 1}</b><img alt="" src="${con.cara(x.id)}"><img alt="" src="${con.bandera(x.id)}"><span>${ficha(x.id).nombre}</span>${x.sube ? `<i class="${x.sube > 0 ? 'mas' : 'menos'}" aria-label="${x.sube > 0 ? 'Sube' : 'Baja'} ${Math.abs(x.sube)}">${Math.abs(x.sube)}</i>` : '<s></s>'}<u>${mil(x.puntos)}</u></li>`).join('')}</ol></div>`;
  const l = caja.querySelector<HTMLElement>('ol')!, mio = l.querySelector<HTMLElement>('.yo')!; l.scrollTop = mio.offsetTop - l.offsetTop - l.clientHeight / 2 + 23;
  const b = caja.querySelector<HTMLElement>('#gnue')!; b.onclick = () => { if (b.dataset.si) con.nueva(); else { b.dataset.si = '1'; b.textContent = `Toca otra vez para borrar esta ${e.c ? 'carrera' : 'temporada'}`; setTimeout(() => { if (b.isConnected) { delete b.dataset.si; b.textContent = 'Empezar de nuevo'; } }, 3000); } };
}

function copa(m: HTMLElement, e: Temporada, sigue: () => void) {
  const to = torneo(e), d = document.createElement('section'); d.className = 'copa'; d.style.cssText = tinte(to.id);
  d.innerHTML = `<div><h2>Campeón</h2><p>${e.s ? `${to.nombre}. ${ficha(e.yo).nombre} ganó siete partidos seguidos entre 128 jugadores.` : `${to.nombre}, año ${e.ano}. Sumas ${mil(PUNTOS[to.cat][0])} puntos y quedas en el puesto ${e.c ? mundo(e) : puesto(e)}.`}</p><button class="pl lima"><strong>Seguir</strong></button></div>`; m.append(d);
  const l = animar(d, (t, w, h) => estudio().premio(to, w, h, t)); l.onpointerdown = l.onpointermove = null; d.querySelector('button')!.onclick = () => { cuadro++; estudio().finPremio(to); sigue(); };
}

/** Antes del sorteo: que Grand Slam, con quien y a cuantos sets. */
export function elegirTorneo(m: HTMLElement, slam: string, fichas: string, con: { volver(): void; slam(id: string): void; armar(): void }) {
  m.className = 'gira torneo'; m.innerHTML = `<header><button id="gvol" class="vol">Volver</button><h2>Elige tu Grand Slam</h2></header><main><div class="slams" role="group" aria-label="Torneo">${SLAMS.map((id) => { const x = CALENDARIO.find((q) => q.id === id)!; return `<button data-id="${id}" aria-pressed="${id === slam}" style="${tinte(id)}">${img(id)}<b>${corto(x)}</b><span>${PISO[x.sup]}</span></button>`; }).join('')}</div><div class="barra-b">${fichas}<button id="armar" class="pl lima"><strong>Sortear</strong></button></div></main>`;
  void retratar(); m.querySelector<HTMLElement>('#gvol')!.onclick = con.volver; m.querySelector<HTMLElement>('#armar')!.onclick = con.armar;
  m.querySelectorAll<HTMLElement>('[data-id]').forEach((b) => (b.onclick = () => con.slam(b.dataset.id!)));
}
