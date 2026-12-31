import { CLASES } from '../juego/carrera';
import { ficha, partir } from '../juego/jugadores';
import { premioMayor, usd } from '../juego/plata';
import { programa, type Turno } from '../juego/programa';
import { FECHA } from '../juego/puntos';
import { acomodar, adelantar, CALENDARIO, CATEGORIA, clasifica, elegir, empezar, grupo, guardarTemporada, mio, miPartida, nombreRonda, opciones, pasar, POR, puesto, PUNTOS, ranking, rival, SEMANAS, semana, simular, sinPlata, SLAMS, torneo, turin, ultimoCampeon, type Partida, type Temporada, type Torneo } from '../juego/tour';
import { abrirGolpes, avisos, pintarVida } from './carrera';
import { pintarCierre } from './cierre';
import { avanzar, botonHoy, pintarCierreSemana, pintarPendiente, pintarSemana, quedo, saltar, simularAhora, type Canchas, type ConHoy } from './conectar';
import { estudio, retratar } from './emblemas';
import { apellido, caber, corto, cuando, cuantos, del, dosToques, elPuesto, img, mil, PISO, retrato, tinte, vasEn, type Con } from './piezas';

type Hoja = 'hoy' | 'anio' | 'cuadro' | 'rk' | 'yo' | 'todos' | 'paises';
let hoja: Hoja = 'anio', ve = '', de = '', celebrada = '', cuadro = 0, tabla = 'rk', cabe = () => {};

export function animar(caja: HTMLElement, pinta: (t: number, w: number, h: number) => void) {
  const l = estudio().lienzo; caja.prepend(l); const ini = performance.now(), yo = ++cuadro, w = l.clientWidth, h = l.clientHeight;
  void retratar().then(() => { if (yo !== cuadro) return; const t0 = Math.max(ini, performance.now() - 50); const sigue = (t: number) => { if (yo !== cuadro || !l.isConnected || !caja.contains(l)) return; if (l.clientWidth) pinta(Math.max(0, t - t0) / 1000, l.clientWidth || w, l.clientHeight || h); requestAnimationFrame(sigue); }; requestAnimationFrame(sigue); });
  return l;
}

const claveDe = (e: Temporada) => `${e.s ? 's' : ''}${e.c ? 'c' : ''}${e.ano}-${e.n}-${e.cuadro?.length ?? 0}${e.listo ?? ''}`, gano = (e: Temporada) => !!e.listo && e.cuadro!.at(-1)![0].g === e.yo;
export function pintarTemporada(m: HTMLElement, e: Temporada, con: Con & Canchas) {
  const otra = () => pintarTemporada(m, e, con), hacer = (f: () => void) => () => { f(); guardarTemporada(e); otra(); };
  const hoy: ConHoy | undefined = e.c && { ...con, otra, ir: (h) => { if (h === 'yo') abrirGolpes(); acomodar(e); de = claveDe(e); ve = torneo(e).id; hoja = h; otra(); } };
  if (hoy && !(gano(e) && celebrada !== claveDe(e)) && pintarPendiente(m, e, hoy)) { cuadro++; return; }
  if (e.fin) { cuadro++; pintarCierre(m, e, con, hacer(() => { e.fin = false; hoja = 'anio'; })); return; }
  if (hoy && e.c?.parte && !e.cuadro && pintarCierreSemana(m, e, hoy)) { cuadro++; return; }
  if (e.c) acomodar(e); const to = torneo(e), mia = miPartida(e), c = e.cuadro, clave = claveDe(e); if (de !== clave) { de = clave; ve = to.id; hoja = hoy ? 'hoy' : c ? 'cuadro' : 'anio'; }
  const gane = gano(e), va = !c && clasifica(e), herido = e.c?.lesion, pobre = !c && sinPlata(e), el = rival(e), va2 = mia && hoy && quedo(e) ? 'Seguir' : 'Jugar', juega = `${va2} con ${el && apellido(el)}`, boton = mia ? `${va2}<span> con ${el && apellido(el)}</span>` : e.s ? 'Otro torneo' : e.listo ? (e.n + 1 < SEMANAS.length ? 'Seguir' : 'Cerrar el año') : va ? 'Entrar' : e.c ? (herido ? 'Recuperarte' : pobre ? 'Dar clases' : 'Entrenar') : 'Ver quién gana';
  m.className = 'gira'; const T: [Hoja, string][] = e.s ? [['cuadro', e.grupos ? 'Grupos' : 'Cuadro'], ['todos', `Los ${c![0].flatMap((p) => [p.a, p.b]).filter(Boolean).length}`], ['paises', 'Copa Davis']] : [...(hoy ? [['hoy', 'Hoy'] as [Hoja, string]] : []), ['anio', 'Calendario'], ...(c ? [['cuadro', e.grupos ? 'Grupos' : 'Cuadro'] as [Hoja, string]] : []), ['rk', 'Ranking'], ...(e.c ? [['yo', `Carrera${avisos(e)}`] as [Hoja, string]] : [])];
  m.innerHTML = `<header><button id="gvol" class="vol">Volver</button><div role="tablist">${T.map(([k, n]) => `<button role="tab" data-h="${k}" aria-selected="${hoja === k}">${n}</button>`).join('')}</div>${hoja === 'hoy' && hoy ? botonHoy(e, con) : `${va && !hoy ? '<button id="gsal">Descansar</button>' : ''}${e.s && mia ? '<button id="gdej">Abandonar</button>' : ''}${mia ? '<button id="gsim">Simular</button>' : ''}<button id="gjug" class="pl lima" aria-label="${mia ? juega : boton}"><strong>${boton}</strong></button>`}</header><main></main>`;
  const $ = (q: string) => m.querySelector<HTMLElement>(q), caja = $('main')!; cabe = caber($('header')!);
  $('#gvol')!.onclick = con.volver; if ($('#gsal')) $('#gsal')!.onclick = () => con.barrer(hacer(() => empezar(e, false))); if ($('#gsim')) dosToques($('#gsim')!, '¿Seguro?', hacer(() => (hoy ? simularAhora(e, true) : simular(e)))); if ($('#gdej')) dosToques($('#gdej')!, 'Toca otra vez', con.nueva);
  if ($('#gjug')) $('#gjug')!.onclick = hoy ? () => avanzar(m, e, hoy) : e.s && !mia ? () => con.barrer(con.nueva) : e.listo ? () => con.barrer(hacer(() => pasar(e))) : mia ? con.jugar : () => con.barrer(hacer(() => empezar(e, va, herido ? 'descansa' : pobre ? 'clases' : 'entrena')));
  m.querySelectorAll<HTMLElement>('[data-h]').forEach((b) => (b.onclick = () => { if (b.dataset.h === 'paises') { con.paises!(); return; } hoja = b.dataset.h as Hoja; if (hoja === 'anio') ve = to.id; otra(); }));
  if (hoja === 'hoy' && hoy) { cuadro++; pintarSemana(m, caja, e, hoy); } else if (hoja === 'anio') calendario(caja, e, otra, (n, id) => con.barrer(hacer(() => { (hoy ? saltar : adelantar)(e, n); const o = opciones(e).find((q) => !q.menor && q.donde === id && q.va); if (o) { elegir(e, o); ve = id; } }))); else if (hoja === 'cuadro') (e.grupos ? grupos : llave)(caja, e, con); else if (hoja === 'todos') todos(caja, e, con); else if (hoja === 'yo') pintarVida(caja, e, con, otra); else posiciones(caja, e, con, otra);
  if (gane && celebrada !== clave) copa(m, e, () => { celebrada = clave; otra(); });
}

function todos(caja: HTMLElement, e: Temporada, con: Con) {
  const s = e.sello ?? {}, van = [...new Set((e.grupos ? e.grupos.flat() : e.cuadro![0].flatMap((p) => [p.a, p.b])).filter(Boolean))].sort((a, b) => (+s[a] || (s[a] ? 200 : 100)) - (+s[b] || (s[b] ? 200 : 100)) || ficha(a).nombre.localeCompare(ficha(b).nombre)), sigue = new Set(e.listo ? [e.cuadro!.at(-1)![0].g!] : e.grupos && e.cuadro!.length < 4 ? van : e.cuadro!.at(-1)!.flatMap((p) => (p.g ? [p.g] : [p.a, p.b])));
  caja.innerHTML = `<div class="lista"><p>${sigue.size === 1 ? 'Queda el campeón' : `Quedan ${sigue.size} de ${van.length}`}. Con número: cabezas de serie. WC: invitado. Q: viene de la clasificación.${Object.values(s).includes('PR') ? ' PR: ranking protegido.' : ''}</p><ol>${van.map((id) => `<li class="${id === e.yo ? 'yo' : ''}${sigue.has(id) ? '' : ' x'}"><i>${s[id] ?? ''}</i><img alt="" src="${con.bandera(id)}"><span>${ficha(id).nombre}</span></li>`).join('')}</ol></div>`;
}

const frase = (t: string, tope = 15) => `<span${t.length > tope ? ' class="largo"' : ''}>${t}</span>`;
function calendario(caja: HTMLElement, e: Temporada, otra: () => void, salta: (n: number, id: string) => void) {
  const to = torneo(e), yo = mio(e); let sem = 1; const tiras: string[] = [];
  SEMANAS.forEach((l, i) => {
    const s = l[0]; for (; sem < s.sem; sem++) tiras.push(`<u>${sem}</u>`); sem = s.sem + s.dura; const pasado = i < e.n || (i === e.n && !!e.listo), otro = e.hice[`ch${i}`];
    for (const x of l) { const r = e.hice[x.id], g = pasado && !r ? ultimoCampeon(e, x) : '', def = pasado ? 0 : e.antes[x.id]?.[e.yo] ?? 0; tiras.push(`<button data-id="${x.id}" class="${[x.dura > 1 ? 'dos' : '', pasado ? 'ya' : '', r === 'Campeón' ? 'oro' : '', i === e.n ? 'on' : ''].join(' ')}" style="${tinte(x.id)}" aria-label="Semana ${x.sem}: ${x.nombre}, ${CATEGORIA[x.cat]}"><em>${x.dura > 1 ? `${x.sem} y ${x.sem + 1}` : x.sem}</em>${img(x.id)}<b>${corto(x)}</b>${frase(r || (g ? `Ganó ${apellido(g)}` : def ? `Defiendes ${mil(def)}` : x.mes[0].toUpperCase() + x.mes.slice(1)))}</button>`); }
    if (otro) tiras.push(`<button data-id="${s.id}" class="ya chico${otro === 'Campeón' ? ' oro' : ''}" style="${tinte(s.id)}" aria-label="Semana ${s.sem}: ${e.ahora[`ch${i}`]?.[e.yo] ?? 0} puntos en un torneo menor"><b>Torneo menor</b><span>${otro}</span><span>${mil(e.ahora[`ch${i}`]?.[e.yo] ?? 0)} puntos</span></button>`);
  });
  for (; sem <= 52; sem++) tiras.push(`<u>${sem}</u>`);
  caja.innerHTML = `<div class="anio"><section class="hoy" aria-live="polite"></section><div class="sem">${tiras.join('')}</div></div>`;
  const hoy = caja.querySelector<HTMLElement>('.hoy')!, lista = caja.querySelector<HTMLElement>('.sem')!; let giro = 0, vel = 0, x0 = 0;
  const muestra = (suave: boolean) => {
    const turno = SEMANAS.findIndex((s) => s.some((q) => q.id === ve)), ahora = turno === e.n && !e.cuadro, x: Torneo = ahora ? to : POR[ve] ?? to, base = POR[x.id], ya = turno < e.n || (turno === e.n && !!e.listo), g = ultimoCampeon(e, base), def = e.menor && ahora ? 0 : ya ? 0 : e.antes[x.id]?.[e.yo] ?? 0; giro = vel = 0; hoy.style.cssText = tinte(x.id);
    const ops = ahora ? opciones(e) : []; while (ops.length > 4) { const i = ops.map((o) => !o.va && !o.menor).lastIndexOf(true); ops.splice(i < 0 ? ops.length - 1 : i, 1); }
    const elige = ops.length > 1 ? `<div class="nivel${ops.length > 3 ? ' cuatro' : ''}" role="group" aria-label="Qué juegas esta semana">${ops.map((o, i) => `<button data-o="${i}" aria-pressed="${o.menor === e.menor && (!!o.menor || o.donde === to.id)}"${o.va ? '' : ' disabled'}><b>${o.menor ? CATEGORIA[o.menor] : corto(o.x)}${o.viaje ? `<em>${usd(premioMayor(o.x))}</em>` : ''}</b><span>${o.viaje && o.va ? `<i>${o.por}. </i>Viaje: ${usd(o.viaje.plata)}` : `${o.por}.${o.viaje ? '' : ` ${mil(PUNTOS(o.x))} puntos`}`}</span></button>`).join('')}</div>` : '';
    const menor = !!e.c && !!e.menor && ahora, lugar = menor ? `La misma semana de ${corto(base)}` : x.estadio && !e.c ? `${x.estadio}, ${x.lugar === x.nombre ? x.mes : x.lugar}` : x.lugar === x.nombre ? x.mes[0].toUpperCase() + x.mes.slice(1) : x.lugar, datos = menor ? '' : [def ? `Defiendes ${mil(def)} puntos` : '', !e.menor || !ahora ? (g ? (ya ? `Ganó ${apellido(g)}` : `Último campeón: ${apellido(g)}`) : '') : `La misma semana de ${corto(base)}`].filter(Boolean).join('. ');
    const c = e.c, solo = ahora ? opciones(e).find((o) => o.donde === e.donde && o.menor === e.menor) : undefined, puede = ahora && c?.lesion ? `<p class="voy">Lesionado: ${c.lesion.nombre.toLowerCase()}. Vuelves en ${cuantos(c.lesion.semanas, 'semana', 'semanas')}.</p>` : ahora && c && x.cat !== 'finales' ? `<p class="voy">${sinPlata(e) ? `No te alcanza para viajar. Dando clases ganas ${usd(CLASES)}.` : `Energía ${Math.round(c.energia)}. ${c.plata < 0 ? 'Debes' : 'Tienes'} ${usd(Math.abs(c.plata))}.`}</p>` : ahora && !clasifica(e) ? `<p class="voy">${x.cat === 'finales' ? `Entran los ocho mejores del año. Vas en el lugar ${turin(e).findIndex((f) => f.id === e.yo) + 1 || 'último'}.` : 'Esta semana no te alcanza el ranking.'}</p>` : ahora ? `<p class="voy">${vasEn(yo.puesto, yo.puntos)}</p>` : '';
    hoy.innerHTML = `<div><h2>${corto(x)}</h2><p>${menor ? PISO[x.sup] : `${CATEGORIA[x.cat]}, ${PISO[x.sup].toLowerCase()}`}. ${lugar}${menor ? '.' : ''}</p>${datos ? `<p class="dato">${datos}.</p>` : ''}${puede}${turno > e.n && !e.cuadro ? '<button id="gade" class="pl">Adelantar hasta aquí</button>' : ''}</div>${elige || `<dl><div><dt>Puntos al campeón</dt><dd>${mil(PUNTOS(x))}</dd></div>${c ? `<div><dt>Premio al campeón</dt><dd>${usd(premioMayor(x))}</dd></div>${solo?.viaje ? `<div><dt>Viaje y hotel</dt><dd>${usd(solo.viaje.plata)}</dd></div>` : ''}` : `<div><dt>Jugadores</dt><dd>${x.tam}</dd></div>`}</dl>`}`;
    const bot = caja.parentElement!.querySelector('#gjug strong')!; if (!e.cuadro && clasifica(e)) { bot.innerHTML = turno === e.n ? 'Entrar' : `Entrar<span> a ${corto(to)}</span>`; cabe(); } hoy.classList.toggle('con', !!elige); hoy.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => (b.onclick = () => { elegir(e, ops[+b.dataset.o!]); guardarTemporada(e); ve = torneo(e).id; otra(); })); const ade = hoy.querySelector<HTMLElement>('#gade'); if (ade) dosToques(ade, 'Toca otra vez: la computadora juega por ti', () => salta(turno, base.id));
    const l = animar(hoy, (t, w, h) => { giro += vel; vel *= 0.95; if (Math.abs(vel) < 0.004) giro *= 0.97; estudio().girar(x, w, h, t, giro); });
    l.onpointerdown = (v) => { l.setPointerCapture(v.pointerId); x0 = v.clientX; }; l.onpointermove = (v) => { if (l.hasPointerCapture(v.pointerId)) { vel = (v.clientX - x0) * 0.02; x0 = v.clientX; } };
    lista.querySelectorAll('button').forEach((b) => { const si = b.dataset.id === x.id && !b.classList.contains('chico'); b.classList.toggle('ve', si); b.setAttribute('aria-pressed', `${si}`); if (si) lista.scrollTo({ left: b.offsetLeft - lista.offsetLeft - lista.clientWidth / 2 + b.offsetWidth / 2 - (suave ? 0 : lista.clientWidth * 0.2), behavior: suave ? 'smooth' : 'auto' }); });
  };
  lista.querySelectorAll('button').forEach((b) => (b.onclick = () => { ve = b.dataset.id!; const i = SEMANAS.findIndex((s) => s.some((q) => q.id === ve)), o = i === e.n && !e.cuadro ? opciones(e).find((q) => !q.menor && q.donde === ve && q.va) : undefined; if (o && (e.menor || o.donde !== e.donde)) { elegir(e, o); guardarTemporada(e); otra(); return; } muestra(true); })); muestra(false);
}

const lado = (e: Temporada, con: Con, p: Partida | undefined, id?: string) => {
  if (!p || id === undefined) return '<div><i></i><span class="nadie">Por definir</span></div>'; if (!id) return '<div><i></i><span class="nadie">Pasa directo</span></div>'; const gana = p.g === id, i = gana ? 0 : 1, s = e.sello?.[id];
  return `<div class="${p.g && p.b ? (gana ? 'g' : 'x') : ''}${id === e.yo ? ' yo' : ''}"><img alt="" src="${con.bandera(id)}"><span${`${apellido(id)}${s ?? ''}`.length > 10 ? ' class="largo"' : ''}>${apellido(id)}${s ? `<small>${s}</small>` : ''}</span><em>${p.marcador?.split(', ').map((m) => m.split('-')[i]).join(' ') ?? ''}</em></div>`;
};
const cruce = (e: Temporada, con: Con, p?: Partida, t?: Turno) => `<div class="cruce${p && (p.a === e.yo || p.b === e.yo) ? ' mio' : ''}"><div class="juego">${lado(e, con, p, p?.a)}${lado(e, con, p, p?.b)}</div>${t ? `<p>${t.nombre}${t.noche ? ', de noche' : ''}</p>` : ''}</div>`;

function llave(caja: HTMLElement, e: Temporada, con: Con) {
  const c = e.cuadro!, to = torneo(e), n = c[0].length, cols = Math.log2(n) + 1, campeon = e.listo ? c.at(-1)![0].g! : '', largo = n > 8, van = e.listo ? undefined : programa(e);
  caja.innerHTML = `<div class="cuadro" style="--alto:${(Math.max(n * 5.2, (van?.size ?? 0) * 7.6) + 3.5).toFixed(1)}rem">${Array.from({ length: cols }, (_, k) => { const q = n >> k; return `<section class="col"><h3${largo ? ` role="button" tabindex="0" data-r="${k}"` : ''}>${nombreRonda(q, k).replace(' de final', '')}</h3><div>${Array.from({ length: q }, (_, i) => cruce(e, con, c[k]?.[i], c[k]?.[i] && van?.get(c[k][i]))).join('')}</div></section>`; }).join('')}<section class="gano">${e.menor ? '' : img(to.id)}<b>${campeon ? ficha(campeon).nombre : corto(to)}</b><span>${campeon ? `Campeón ${del(to)}` : e.s ? `${cols} partidos para ganarlo` : `${mil(PUNTOS(to))} puntos al campeón`}</span></section></div>`;
  const caj = caja.querySelector<HTMLElement>('.cuadro')!, mios = caj.querySelectorAll<HTMLElement>('.mio'), u = e.listo ? caj.querySelector<HTMLElement>('.gano')! : mios[mios.length - 1];
  const centrar = (q: HTMLElement, suave = false) => { const a = q.getBoundingClientRect(), b = caj.getBoundingClientRect(); caj.scrollTo({ left: caj.scrollLeft + a.left - b.left - b.width / 2 + a.width / 2, top: caj.scrollTop + a.top - b.top - b.height / 2 + a.height / 2, behavior: suave ? 'smooth' : 'auto' }); };
  if (u) centrar(u); const sitio = Math.max(0, c[0].findIndex((p) => p.a === e.yo || p.b === e.yo));
  caj.querySelectorAll<HTMLElement>('[data-r]').forEach((b) => { const va = () => { const k = +b.dataset.r!; centrar(caj.querySelectorAll('.col')[k].querySelectorAll<HTMLElement>('.cruce')[sitio >> k], !matchMedia('(prefers-reduced-motion: reduce)').matches); }; b.onclick = va; b.onkeydown = (v) => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); va(); } }; });
}

function grupos(caja: HTMLElement, e: Temporada, con: Con) {
  const c = e.cuadro!, to = torneo(e), campeon = e.listo ? c.at(-1)![0].g! : '';
  const uno = (g: string[], k: number) => `<section class="grupo"><h3>Grupo ${'AB'[k]}</h3><ol>${grupo(e, g).map((f, i) => `<li class="${f.id === e.yo ? 'yo' : ''}${i < 2 && c.length > 3 ? ' pasa' : ''}"><img alt="" src="${con.bandera(f.id)}"><span>${apellido(f.id)}<small>${e.sello?.[f.id] ?? ''}</small></span><b>${f.gano}-${f.jugo - f.gano}</b></li>`).join('')}</ol>${c.slice(0, 3).map((r, i) => `<p>Fecha ${i + 1}</p>${r.filter((p) => g.includes(p.a)).map((p) => cruce(e, con, p)).join('')}`).reverse().join('')}</section>`;
  caja.innerHTML = `<div class="cuadro grupos">${e.grupos!.map(uno).join('')}<section class="grupo fin"><h3>Semifinales</h3>${[0, 1].map((i) => cruce(e, con, c[3]?.[i])).join('')}<h3>Final</h3>${cruce(e, con, c[4]?.[0])}<p>${campeon ? `Campeón: ${ficha(campeon).nombre}` : 'Pasan los dos primeros de cada grupo.'}</p></section><section class="gano">${img(to.id)}<b>${campeon ? ficha(campeon).nombre : 'Turín'}</b><span>${campeon ? 'Campeón de las Finales' : e.s ? 'Los ocho mejores del mundo' : '200 puntos por cada victoria en el grupo'}</span></section></div>`;
}

const entero = (id: string) => { const n = ficha(id).nombre, [p, a] = partir(n); return n.length > 14 && p ? `<small>${p} </small>${a}` : n; };
function posiciones(caja: HTMLElement, e: Temporada, con: Con, otra: () => void) {
  const f = mio(e), todos = ranking(e), r = tabla === 'rk' ? todos : turin(e), k = r.findIndex((x) => x.id === e.yo), ver = r.slice(0, tabla === 'rk' ? 100 : 40); if (k >= ver.length) ver.push(r[k]); const sem = semana(e)[0].sem, parte = e.ano === 2027 && !e.n && !e.listo;
  caja.innerHTML = `<div class="rk"><aside>${retrato(e.yo, con)}<b class="${f.puesto > 999 || !f.puntos ? 'largo' : ''}">${elPuesto(f.puesto, f.puntos)}</b><strong>${ficha(e.yo).nombre}</strong><p>${e.c ? `${e.c.edad} años. ` : ''}${mil(f.puntos)} puntos. ${e.mejor < 2400 ? `Mejor puesto: ${mil(e.mejor)}.` : ''}<br>${cuantos(e.ganados, 'partido ganado', 'ganados')}, ${cuantos(e.perdidos, 'perdido', 'perdidos')}, ${cuantos(e.titulos.length, 'título', 'títulos')}.</p><button id="gnue">Empezar de nuevo</button></aside><div class="puestos"><div class="elige"><div class="seg" role="group" aria-label="Qué tabla ver"><button data-t="rk" aria-pressed="${tabla === 'rk'}">Ranking</button><button data-t="turin" aria-pressed="${tabla !== 'rk'}">Camino a Turín</button></div><p>${tabla !== 'rk' ? `Puntos de ${e.ano}. Los 8 primeros van a las Finales` : parte ? `Ranking ATP del ${FECHA}` : cuando(e, sem)}</p></div>${ver.length ? `<ol>${ver.map((x) => `<li class="${x.id === e.yo ? 'yo' : ''}${tabla !== 'rk' && x.puesto === 8 ? ' corte' : ''}"><b${x.puesto > 999 ? ' class="largo"' : ''}>${x.puntos ? mil(x.puesto) : ''}</b>${retrato(x.id, con)}<img class="ban" alt="" src="${con.bandera(x.id)}"><span>${entero(x.id)}</span>${x.sube && x.puntos && x.puesto + x.sube < 2400 && tabla === 'rk' ? `<i class="${x.sube > 0 ? 'mas' : 'menos'}" aria-label="${x.sube > 0 ? 'Sube' : 'Baja'} ${Math.abs(x.sube)}">${Math.abs(x.sube)}</i>` : '<s></s>'}<u>${mil(x.puntos)}</u></li>`).join('')}</ol>` : '<p class="vacio">Todavía no se juega ningún torneo este año.</p>'}</div></div>`;
  const l = caja.querySelector<HTMLElement>('ol'), yo = l?.querySelector<HTMLElement>('.yo'); if (l && yo) l.scrollTop = yo.offsetTop - l.offsetTop - (l.clientHeight - yo.offsetHeight) / 2;
  caja.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => (b.onclick = () => { tabla = b.dataset.t!; otra(); })); caja.querySelector<HTMLElement>('#gnue')!.onclick = con.nueva;
}

export function festejar(m: HTMLElement, to: Torneo, texto: string, sigue: () => void) {
  const d = document.createElement('section'); d.className = 'copa'; d.style.cssText = tinte(to.id); d.innerHTML = `<div><h2>Campeón</h2><p>${texto}</p><button class="pl lima"><strong>Seguir</strong></button></div>`; m.append(d);
  const l = animar(d, (t, w, h) => estudio().premio(to, w, h, t)); l.onpointerdown = l.onpointermove = null; d.querySelector('button')!.onclick = () => { cuadro++; estudio().finPremio(to); sigue(); };
}
function copa(m: HTMLElement, e: Temporada, sigue: () => void) {
  const to = torneo(e), n = e.grupos ? 5 : e.cuadro!.filter((r) => r.some((p) => p.b && p.g === e.yo)).length;
  festejar(m, to, e.s ? `${to.nombre}. ${ficha(e.yo).nombre} ganó ${e.grupos ? 'las Finales entre los 8 mejores' : `${n} partidos seguidos entre ${to.tam} jugadores`}.` : `${to.nombre}, ${e.ano}. Sumas ${mil(PUNTOS(to))} puntos${e.c && to.cat !== 'finales' ? `, ganas ${usd(premioMayor(to))}` : ''} y quedas en el puesto ${mil(puesto(e))}.`, sigue);
}

export const SUELTOS = [...SLAMS, ...CALENDARIO.filter((x) => x.cat === 'mil').map((x) => x.id), 'finales'];
export function elegirTorneo(m: HTMLElement, cual: string, fichas: string, con: { volver(): void; paises(): void; slam(id: string): void; armar(): void }) {
  m.className = 'gira torneo'; m.innerHTML = `<header><button id="gvol" class="vol">Volver</button><div role="tablist"><button role="tab" aria-selected="true">Torneos</button><button role="tab" id="gpai" aria-selected="false">Copa Davis</button></div></header><main><div class="slams muchos" role="group" aria-label="Torneo">${SUELTOS.map((id) => { const x = POR[id]; return `<button data-id="${id}" aria-pressed="${id === cual}" style="${tinte(id)}">${img(id)}<b>${corto(x)}</b><span>${x.cat === 'finales' ? 'Los 8 mejores' : `${PISO[x.sup].replace('Cancha d', 'D')}, ${x.tam}`}</span></button>`; }).join('')}</div><div class="barra-b">${fichas}<button id="armar" class="pl lima"><strong>Sortear</strong></button></div></main>`;
  void retratar(); m.querySelector<HTMLElement>('#gvol')!.onclick = con.volver; m.querySelector<HTMLElement>('#gpai')!.onclick = con.paises; m.querySelector<HTMLElement>('#armar')!.onclick = con.armar; m.querySelectorAll<HTMLElement>('[data-id]').forEach((b) => (b.onclick = () => con.slam(b.dataset.id!)));
}
