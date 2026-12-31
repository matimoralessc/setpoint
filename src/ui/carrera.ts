import { NOMBRE_ATR, type Atributos } from '../juego/atributos';
import { metaTexto, RAMO, type Contrato, type Ramo } from '../juego/auspicios';
import { aprender, CLASES, comprar, contratar, costoCuerdas, cuestaSubir, enCancha, entrenar, firmar, FRESCO, marcoDe, mejorar, mejorarRaqueta, puedeGolpe, recupera, repartirSolo, techoDe, tiene, TOPE, type Cuentas } from '../juego/carrera';
import { RAQUETA } from '../juego/equipo';
import { ficha } from '../juego/jugadores';
import { COMISION, PIDE, ROL, ROLES, sueldos, type Rol } from '../juego/personal';
import { usd } from '../juego/plata';
import { CALIDAD, COSAS, CUERDAS, GOLPES, KILOS } from '../juego/tienda';
import { guardarTemporada, mio, type Temporada } from '../juego/tour';
import { quedarse } from './conectar';
import { cabeza, cuantos, elPuesto, mil, retrato, type Con } from './piezas';
import './carrera.css';

type Hoja = 'golpes' | 'equipo' | 'raqueta' | 'tienda' | 'auspicios' | 'plata';
let hoja: Hoja = 'golpes', elegido: Rol = 'entrenador';
const total = (o: Cuentas) => Object.values(o).reduce((s, x) => s + x, 0), puntos = (n: number) => cuantos(n, 'punto', 'puntos');
export const energia = (n: number) => `<span class="ener${n < 40 ? ' baja' : n < FRESCO ? ' media' : ''}" role="img" aria-label="Energía ${Math.round(n)} de 100"><i style="width:${Math.round(n)}%"></i><b><span>Energía </span>${Math.round(n)}</b></span>`;
export const avisos = (e: Temporada) => { const c = e.c!, n = (c.xp >= 3 ? 1 : 0) + (c.ofertas.length ? 1 : 0); return n ? ' •' : ''; };

export function pintarVida(caja: HTMLElement, e: Temporada, con: Con, otra: () => void) {
  const c = e.c!, T: [Hoja, string][] = [['golpes', c.xp ? `Golpes, ${c.xp}` : 'Golpes'], ['equipo', 'Equipo'], ['raqueta', 'Raqueta'], ['tienda', 'Tienda'], ['auspicios', c.ofertas.length ? `Auspicios, ${c.ofertas.length}` : 'Auspicios'], ['plata', 'Plata']];
  caja.innerHTML = `<div class="vida"><div class="vbar"><div role="tablist" aria-label="Tu carrera">${T.map(([k, n]) => `<button role="tab" data-v="${k}" aria-selected="${k === hoja}">${n}</button>`).join('')}</div>${energia(c.energia)}<strong>${usd(c.plata)}</strong></div><section class="v-${hoja}"></section></div>`;
  const s = caja.querySelector('section')!, hacer = (f: () => void) => () => { const y = s.scrollTop, q = s.querySelector('.rollo')?.scrollTop ?? 0; f(); guardarTemporada(e); otra(); const n = document.querySelector('.vida section'); if (n) { n.scrollTop = y; const r = n.querySelector('.rollo'); if (r) r.scrollTop = q; } };
  caja.querySelectorAll<HTMLElement>('[data-v]').forEach((b) => (b.onclick = () => { hoja = b.dataset.v as Hoja; otra(); })); ({ golpes, equipo, raqueta, tienda, auspicios, plata })[hoja](s, e, hacer, con);
}
type Hacer = (f: () => void) => () => void;
const ata = (s: HTMLElement, q: string, f: (b: HTMLElement) => () => void) => s.querySelectorAll<HTMLElement>(q).forEach((b) => (b.onclick = f(b)));

function golpes(s: HTMLElement, e: Temporada, hacer: Hacer) {
  const c = e.c!, hoy = enCancha(c), cansado = c.energia < FRESCO, etapa = c.edad < 24 ? 'todavía creces cada año' : c.edad < 30 ? 'estás en tu mejor edad' : 'desde ahora el físico baja cada año';
  s.innerHTML = `<div class="linea-v"><p><b>${mil(c.xp)}</b> ${c.xp === 1 ? 'punto' : 'puntos'} para repartir. ${c.edad} años: ${etapa}.${cansado ? ' <em>Estás cansado y rindes menos.</em>' : ''}</p><button id="solo"${c.xp < 3 ? ' disabled' : ''}>Repartir por mí</button></div><div class="rollo"><div class="notas">${(Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).map((k) => { const n = c.notas[k], p = cuestaSubir(c, k), t = techoDe(c, k), top = n >= TOPE; return `<button data-k="${k}"${n > t ? ' class="pasa"' : ''}${top || c.xp < p ? ' disabled' : ''} aria-label="Subir ${NOMBRE_ATR[k]}, va en ${n}, su techo natural es ${t}, cuesta ${puntos(p)}"><span>${NOMBRE_ATR[k]}</span><b>${n}${hoy[k] !== n ? `<small class="${hoy[k] < n ? 'men' : 'mas'}">${hoy[k]}</small>` : ''}</b><em>${top ? 'Al máximo' : `Sube por ${mil(p)}`}</em><div class="barra"><i style="width:${n}%"></i><u style="left:${t}%"></u></div></button>`; }).join('')}</div>
<h3>Golpes especiales</h3><div class="cartas">${GOLPES.map((g) => { const ya = c.golpes.includes(g.id), falta = c.notas[g.pide[0]] < g.pide[1]; return `<button data-g="${g.id}" class="${ya ? 'ya' : ''}"${ya || !puedeGolpe(c, g.id) ? ' disabled' : ''}><b>${g.nombre}</b><span>${g.texto}</span><em>${ya ? 'Aprendido' : falta ? `Pide ${NOMBRE_ATR[g.pide[0]].toLowerCase()} ${g.pide[1]}` : `Aprender por ${puntos(g.puntos)}`}</em></button>`; }).join('')}</div><p class="pie">La marca en cada barra es tu techo natural. Puedes pasarla, pero cada punto cuesta más. Un mejor equipo la sube.</p></div>`;
  ata(s, '[data-k]', (b) => hacer(() => mejorar(c, b.dataset.k as keyof Atributos))); ata(s, '[data-g]', (b) => hacer(() => aprender(c, b.dataset.g!))); ata(s, '#solo', () => hacer(() => repartirSolo(c)));
}

const nivel = (n: number) => `<i class="niv" role="img" aria-label="Nivel ${n} de 5">${[1, 2, 3, 4, 5].map((k) => `<u class="${k <= n ? 'on' : ''}"></u>`).join('')}</i>`;
function equipo(s: HTMLElement, e: Temporada, hacer: Hacer) {
  const c = e.c!, r = ROL[elegido], hay = c.equipo[elegido] ?? 0, q = Math.min(mio(e).puesto, e.mejor), total = sueldos(c.equipo);
  s.innerHTML = `<div class="roles" role="group" aria-label="Cuerpo técnico">${ROLES.map((x) => { const n = c.equipo[x] ?? 0; return `<button data-r="${x}" aria-pressed="${x === elegido}"><b>${ROL[x].nombre}</b><span>${n ? ROL[x].gente[n - 1] : 'Sin contratar'}</span>${nivel(n)}</button>`; }).join('')}</div><div class="gente rollo"><p>${r.hace}.</p>${r.gente.map((g, i) => { const n = i + 1, no = !!PIDE[n] && q > PIDE[n], es = hay === n, cara = !es && c.plata < (total - (hay ? r.sueldo[hay - 1] : 0) + r.sueldo[i]) * 4, com = elegido === 'entrenador' ? COMISION[n] : 0; return `<button data-n="${n}" aria-pressed="${es}"${no || es || cara ? ' disabled' : ''}>${nivel(n)}<b>${g}</b><span>${usd(r.sueldo[i])} por semana${com ? ` y ${Math.round(com * 100)} % de premios` : ''}</span><em>${es ? 'En tu equipo' : no ? `Pide top ${PIDE[n]}` : cara ? 'Te falta plata' : 'Contratar'}</em></button>`; }).join('')}<div class="linea-v"><p>Pagas ${usd(total)} por semana.${total ? ` Te alcanza para ${cuantos(Math.max(0, Math.floor(c.plata / total)), 'semana', 'semanas')}.` : ''}</p>${hay ? '<button id="fuera">Despedir</button>' : ''}</div></div>`;
  ata(s, '[data-r]', (b) => hacer(() => { elegido = b.dataset.r as Rol; })); ata(s, '[data-n]', (b) => hacer(() => contratar(c, elegido, +b.dataset.n!))); ata(s, '#fuera', () => hacer(() => contratar(c, elegido, 0)));
}

function raqueta(s: HTMLElement, e: Temporada, hacer: Hacer) {
  const c = e.c!, m = marcoDe(c), medida = (n: number, a: number, b: number) => Math.round(Math.min(100, Math.max(4, ((n - a) / (b - a)) * 100))), B: [string, number][] = [['Fuerza', medida(m.fuerza, 0.94, 1.08)], ['Control', medida(2 - m.error, 0.84, 1.2)], ['Efecto', medida(m.efecto, 0.92, 1.28)], ['Red', medida(2 - m.volea, 0.9, 1.26)]], sig = CALIDAD[c.raqueta.nivel + 1], i = KILOS.indexOf(c.cuerda.kilos);
  s.innerHTML = `<div class="col-v"><h3>Raqueta ${CALIDAD[c.raqueta.nivel].nombre.toLowerCase()}</h3>${RAQUETA.map((x) => `<button data-q="${x.id}" aria-pressed="${x.id === c.raqueta.id}"><b>${x.nombre}</b><span>${x.texto}</span></button>`).join('')}</div><div class="col-v"><h3>Cuerdas</h3>${CUERDAS.map((x) => `<button data-c="${x.id}" aria-pressed="${x.id === c.cuerda.tipo}"><b>${x.nombre}<em>${usd(x.precio)}</em></b><span>${x.texto}</span></button>`).join('')}</div><div class="col-v queda"><h3>Cómo queda</h3><div class="medidas">${B.map(([t, n]) => `<div class="med"><span>${t}</span><div class="barra"><i style="width:${n}%"></i></div></div>`).join('')}</div><div class="tens"><button data-t="-1" aria-label="Menos tensión"${i <= 0 ? ' disabled' : ''}>−</button><p><b>${c.cuerda.kilos} kilos</b>${c.cuerda.kilos < 24 ? 'Más fuerza' : c.cuerda.kilos > 24 ? 'Más control' : 'Tensión pareja'}</p><button data-t="1" aria-label="Más tensión"${i >= KILOS.length - 1 ? ' disabled' : ''}>+</button></div><button id="siempre" aria-pressed="${c.cuerda.siempre}"><b>${c.cuerda.siempre ? 'Encordar en cada partido' : 'Encordar una vez'}</b><span>${usd(costoCuerdas(c, 1))}${c.cuerda.siempre ? ' por partido' : ', pero se gastan'}</span></button>${sig ? `<button id="calidad"${c.plata < sig.precio ? ' disabled' : ''}><b>${sig.nombre}</b><span>Menos errores por ${usd(sig.precio)}</span></button>` : ''}</div>`;
  ata(s, '[data-q]', (b) => hacer(() => { c.raqueta.id = b.dataset.q!; })); ata(s, '[data-c]', (b) => hacer(() => { c.cuerda.tipo = b.dataset.c!; })); ata(s, '[data-t]', (b) => hacer(() => { c.cuerda.kilos = KILOS[i + +b.dataset.t!] ?? c.cuerda.kilos; })); ata(s, '#siempre', () => hacer(() => { c.cuerda.siempre = !c.cuerda.siempre; })); ata(s, '#calidad', () => hacer(() => mejorarRaqueta(c, c.raqueta.nivel + 1, sig.precio)));
}

function tienda(s: HTMLElement, e: Temporada, hacer: Hacer) {
  const c = e.c!; s.innerHTML = `<div class="rollo"><div class="cartas">${COSAS.map((x) => { const ya = tiene(c, x.id); return `<button data-c="${x.id}" class="${ya ? 'ya' : ''}"${ya || c.plata < x.precio ? ' disabled' : ''}><b>${x.nombre}</b><span>${x.texto}</span><em>${ya ? 'Ya es tuyo' : usd(x.precio)}</em></button>`; }).join('')}</div></div>`;
  ata(s, '[data-c]', (b) => hacer(() => { const x = COSAS.find((q) => q.id === b.dataset.c)!; comprar(c, x.id, x.precio); }));
}

function auspicios(s: HTMLElement, e: Temporada, hacer: Hacer) {
  const c = e.c!, trato = (x: Contrato, i = -1) => `<div class="trato${i < 0 ? ' ya' : ''}"><b>${x.marca}</b><span>${usd(x.semana)} por semana</span><p>${metaTexto(x.meta)}. Bono: ${usd(x.bono)}.</p>${i < 0 ? '<em>Firmado hasta fin de año</em>' : `<button data-o="${i}">Firmar</button>`}</div>`;
  s.innerHTML = `<p>${c.ofertas.length ? 'Elige bien: cada contrato dura hasta fin de año.' : c.contratos.length === 3 ? 'Tienes las tres marcas firmadas hasta fin de año.' : mio(e).puntos && mio(e).puesto <= 1200 ? 'Sin ofertas nuevas por ahora. Llegan mientras juegas.' : 'Las marcas te buscan cuando entras a los 1.200 primeros.'}</p>` + (['ropa', 'raqueta', 'marca'] as Ramo[]).map((r) => { const si = c.contratos.find((x) => x.ramo === r), l = c.ofertas.map((x, i) => [x, i] as const).filter(([x]) => x.ramo === r); return `<div class="col-v"><h3>${RAMO[r]}</h3>${si ? trato(si) : l.length ? l.map(([x, i]) => trato(x, i)).join('') : '<p class="nada">Sin contrato</p>'}</div>`; }).join('');
  ata(s, '[data-o]', (b) => hacer(() => firmar(c, c.ofertas[+b.dataset.o!])));
}

const lista = (t: string, o: Cuentas) => `<div><h3>${t}<b>${usd(total(o))}</b></h3>${Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<p>${k}<b>${usd(n)}</b></p>`).join('') || '<p>Nada todavía</p>'}</div>`;
function plata(s: HTMLElement, e: Temporada, hacer: Hacer, con: Con) {
  const c = e.c!, libre = !e.cuadro && !c.lesion;
  s.innerHTML = `<div class="caja-v"><p>Cada semana pagas ${usd(sueldos(c.equipo))} en sueldos, recibes ${usd(c.contratos.reduce((n, x) => n + x.semana, 0))} de auspicios y recuperas ${Math.round(recupera(c))} de energía. Entrenar da ${puntos(entrenar(c))}.</p><button id="eje" aria-pressed="${c.ejecutiva}"><b>${c.ejecutiva ? 'Viajas en ejecutiva' : 'Viajas en económica'}</b><span>${c.ejecutiva ? 'Pasajes al triple, llegas descansado' : 'En ejecutiva te cansas la mitad y pagas el triple'}</span></button><button id="clases"${libre ? '' : ' disabled'}><b>Dar clases esta semana</b><span>Ganas ${usd(CLASES)} y no juegas</span></button></div><div class="cuentas rollo">${lista(`Entra en ${e.ano}`, c.entra)}${lista(`Sale en ${e.ano}`, c.sale)}</div>`;
  ata(s, '#eje', () => hacer(() => { c.ejecutiva = !c.ejecutiva; })); ata(s, '#clases', () => () => con.barrer(hacer(() => quedarse(e, 'clases'))));
}

export function pintarParte(m: HTMLElement, e: Temporada, con: Con, sigue: () => void) {
  const c = e.c!, p = c.parte!, f = mio(e), neto = total(p.entra) - total(p.sale);
  m.className = 'gira'; m.innerHTML = `${cabeza(p.titulo, 'Seguir')}<main><div class="rk parte"><aside>${retrato(e.yo, con)}<strong>${ficha(e.yo).nombre}</strong><p>${c.edad} años, ${f.puntos ? `puesto ${elPuesto(f.puesto, f.puntos)}` : 'sin ranking'}</p>${energia(c.energia)}<p>${p.xp ? `Ganaste ${puntos(p.xp)} para mejorar.` : 'Sin puntos esta semana.'}${c.xp >= 3 ? ` Tienes ${mil(c.xp)}.` : ''}</p></aside><div class="resumen"><p class="neto ${neto < 0 ? 'men' : 'mas'}"><b>${neto >= 0 ? '+' : ''}${usd(neto)}</b> ${c.plata < 0 ? 'Debes' : 'Te quedan'} ${usd(Math.abs(c.plata))}.</p><div class="cuentas">${lista('Entra', p.entra)}${lista('Sale', p.sale)}</div>${p.notas.length ? `<ul>${p.notas.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}</div></div></main>`;
  m.querySelector<HTMLElement>('#gvol')!.onclick = con.volver; m.querySelector<HTMLElement>('#gjug')!.onclick = sigue;
}
