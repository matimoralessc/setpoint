import type { Superficie } from '../sim/pelota';
import type { Persona, Reto } from '../juego/vida/tipos';
import type { Cambio } from '../juego/vida/vida';
import { compartir, portada } from './compartir';
import { ICONO } from './iconos';
import { mil, tres } from './piezas';
import './carrera.css';
import './hoy.css';

/** HTML listo de una cara: el SVG de cara(clave) o la foto de retrato(id, con). */
export type Cara = string;
export interface VistaPersona { cara: Cara; nombre: string; cargo: string }
/** Alguien que dice una frase corta. */
export interface VistaDicho { cara: Cara; nombre: string; t: string }
/** Es justo lo que devuelve salidas(e) de mazo.ts. */
export interface VistaSalida { t: string; mueve: Cambio[]; riesgo?: string }
export interface VistaCarta extends VistaPersona { texto: string; salidas: VistaSalida[]; /** Pregunta de la prensa: cambia el fondo y las respuestas van entre comillas. */ prensa?: boolean }
export interface VistaRespuesta extends VistaPersona { /** Lo que elegiste. No va cuando es un aviso, por ejemplo una promesa cumplida. */ dije?: string; dice: string; cambios: Cambio[]; /** Solo si la salida tenía riesgo. */ suerte?: 'bien' | 'mal'; /** Por ejemplo "Se va a acordar". */ nota?: string; prensa?: boolean; boton?: string }
/** Alguien te reta a un mini partido con una regla rara. */
export interface VistaReto extends VistaPersona { texto: string; regla: string; /** Lo que ganas si ganas. */ cambios: Cambio[]; /** "Te espera esta semana y la próxima". */ plazo?: string; /** El botón para no aceptar. Sin esto dice "Otro día". */ pasa?: string }

export interface VistaOpcion { id: string; icono: IconoHoy; cara?: Cara; t: string; /** Hasta 28 letras. Con cuatro opciones, hasta 14. */ detalle: string; /** Se ve pero no se puede tocar. detalle dice por qué. */ no?: boolean; /** Pide un segundo toque, porque pasa la semana al tiro. */ segura?: boolean }
export interface VistaPromesa { cara: Cara; a: string; /** fraseReto(p.reto) */ t: string; va: string; /** "3 semanas" */ queda: string; parte: number; /** Es una apuesta con tu rival, no una promesa. */ apuesta?: boolean }
export interface VistaRival { cara: Cara; nombre: string; yo: number; el: number; dice: string }
export interface VistaEstado { t: string; queda?: string; malo?: boolean }
export interface VistaAbierto { energia: number; animo?: number; meta?: { t: string; va: string; parte: number }; promesas?: VistaPromesa[]; rival?: VistaRival; estados?: VistaEstado[]; /** Un consejo corto, para las primeras semanas. Solo se ve si sobra espacio. */ dice?: VistaDicho }
export interface VistaHoy extends VistaAbierto {
  /** Línea chica de arriba: "Semana 3 de 2027". */ cuando: string; titulo: string; lineas: string[]; aviso?: { t: string; malo?: boolean };
  /** img(torneo), una cara o emblema('torneo'). */ dibujo: string; /** tinte(torneo) */ tinte?: string; boton: string; /** Botón blanco al lado del verde: "Otros torneos". */ otro?: string; opciones: VistaOpcion[];
}

export interface VistaEjercicio { id: string; t: string; golpe: string; porque: string; estrellas: 0 | 1 | 2 | 3; premio: string; dura: string; /** Blancos en metros, como en la cancha: z negativa es el lado de allá. */ blancos?: { x: number; z: number; r: number }[] }
export interface VistaEjercicios { ejercicios: VistaEjercicio[]; sup: Superficie; equipo: { t: string; detalle: string }; marca?: { t: string; detalle: string } }

export interface VistaPista { t: string; /** true: es algo que puedes aprovechar. */ bien: boolean }
/** dice es la frase de quien te aconseja ese plan. */
export interface VistaPlan { id: string; t: string; /** Una sola, o una por modo, porque en los momentos se pide menos: { completo, momentos }. */ meta: string | Record<string, string>; dice?: string }
export interface VistaModo { id: string; t: string; /** Hasta 20 letras: "Unos 3 minutos". */ detalle: string; /** Con este modo no se cuenta el plan. */ solo?: boolean; boton: string }
export interface VistaPrevia { titulo: string; /** El piso y la mano del rival, para la pizarra. */ sup: Superficie; zurdo?: boolean; foto: Cara; bandera?: string; nombre: string; /** Hasta tres datos cortos: "Va 121", "Zurdo", "24 años". */ datos: string[]; lazo?: string; entre?: [number, number]; pistas: VistaPista[]; planes: VistaPlan[]; plan: string; /** El partido no pide pensarlo: se muestra solo ese plan, y los otros al tocar Cambiar. */ fijo?: boolean; /** Quién aconseja. */ de?: { cara: Cara; nombre: string }; /** Lo que ganas si cumples la meta: contar(c, meta.premio()). */ premio?: Cambio[]; modos: VistaModo[]; modo: string }

/** El cierre de la semana: qué cambió, qué falta y qué viene. */
export interface VistaParte {
  titulo: string; foto: Cara; /** "408" o "Sin ranking". */ puesto: string; /** De qué puesto vienes, para que el número suba o baje a la vista. */ desde?: number; hasta?: number; sube?: Cambio; cambios: Cambio[]; notas: string[];
  falta?: { icono: IconoHoy; t: string; d: string; /** De 0 a 1. */ parte?: number }; viene: { dibujo: string; tinte?: string; cuando: string; t: string; d: string; malo?: boolean };
  /** Filas ya escritas. La primera de cada lado es el total. */ cuentas: { entra: [string, string][]; sale: [string, string][]; queda: string }; /** Solo si te alcanza para subir un golpe. */ mejora?: string; boton: string;
}

export interface VistaRazon { t: string; bien: boolean; vale?: string }
export interface VistaNota { titulo: string; marcador: string; detalle?: string; /** De 1 a 10. */ nota: number; razones: VistaRazon[]; meta?: { t: string; va: string; cumplida: boolean; cambios: Cambio[] }; dice?: VistaDicho; cambios?: Cambio[] }

export interface VistaGente extends VistaPersona { id: Persona; conf: number; /** Solo si quieres otra palabra que palabraDe(id, conf). */ palabra?: string; recuerdo?: string; /** Desde dónde te da lo suyo, de 0 a 100, y qué es. */ raya?: number; da?: { t: string; ya: boolean }; /** Todavía no existe, por ejemplo sin rival. */ falta?: string }
export interface VistaMetaAno { id: string; nivel: 0 | 1 | 2; t: string; hoy: string; premio: string }
export interface VistaMetas { titulo: string; detalle: string; metas: VistaMetaAno[]; elegida: number }
export interface VistaDiario { titulo: string; diario?: string; fecha: string; titular: string; baja: string; foto: Cara; dibujo?: string; tinte?: string; datos: { t: string; d: string }[] }
export interface VistaLogro { titulo: string; detalle: string; estrellas?: 0 | 1 | 2 | 3; marca?: boolean; puntos?: string; cambios: Cambio[]; dice?: VistaDicho; otra?: string; boton?: string }

const trazo = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, lleno = (d: string) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const CARITA = '<circle cx="12" cy="12" r="8.8"/><path d="M9 9.6v.2M15 9.6v.2"/>', ESTRELLA = lleno('<path d="M12 2.4l2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.7 6.8-.8z"/>');
const DIBUJO = {
  plata: trazo('<circle cx="12" cy="12" r="8.8"/><path d="M14.9 9.4c-.5-1-1.6-1.6-2.9-1.6-1.7 0-2.9.8-2.9 2.1 0 3 5.9 1.4 5.9 4.3 0 1.3-1.3 2.1-3 2.1-1.4 0-2.6-.6-3.1-1.7M12 6v1.8M12 16.3V18"/>'),
  puntos: trazo('<path d="M12 20V6.4M5.8 12L12 5.6l6.2 6.4" stroke-width="3"/>'), energia: lleno('<path d="M13.8 2.4L5 13.6h5.6L9.4 21.6 19 10h-6z"/>'), animo: trazo(`${CARITA}<path d="M8.2 13.8c.9 1.6 2.2 2.4 3.8 2.4s2.9-.8 3.8-2.4"/>`), bajon: trazo(`${CARITA}<path d="M8.4 16.2c.9-1.5 2.1-2.2 3.6-2.2s2.7.7 3.6 2.2"/>`), comun: trazo(`${CARITA}<path d="M8.6 14.8h6.8"/>`),
  persona: lleno('<path d="M12 20.4C6 16.3 3.2 13 3.2 9.3 3.2 6.6 5.3 4.6 7.8 4.6c1.7 0 3.2.9 4.2 2.4 1-1.5 2.5-2.4 4.2-2.4 2.5 0 4.6 2 4.6 4.7 0 3.7-2.8 7-8.8 11.1z"/>'), estado: trazo('<circle cx="12" cy="12" r="8.8"/><path d="M12 7v5.2l3.4 2"/>'),
  lesion: trazo('<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="3.8" transform="rotate(-42 12 12)"/><path d="M12 10.4v.1M10.5 12h.1M13.5 12h.1M12 13.6v.1"/>'), golpe: ICONO.practica, torneo: ICONO.torneo, fama: trazo('<path d="M4 9.8v4.4h3.2l8.2 4.4V5.4L7.2 9.8zM18.4 9a4.4 4.4 0 0 1 0 6"/>'),
  riesgo: trazo('<path d="M12 4.2L21 19.6H3zM12 10v4.2M12 16.9v.1"/>'), descanso: trazo('<path d="M19.4 14.6A8 8 0 0 1 9.4 4.6a8 8 0 1 0 10 10z"/>'), entrenar: ICONO.practica, clases: trazo('<path d="M2.6 9.4L12 5l9.4 4.4L12 13.8zM6.6 11.6v4.2c1.4 1.4 3.2 2.1 5.4 2.1s4-.7 5.4-2.1v-4.2M21.4 9.6v5"/>'), reto: trazo('<path d="M5 4.6l9.4 9.4M4.6 5v3.4l8 8M8.4 4.6H5M19 4.6l-9.4 9.4M19.4 5v3.4l-8 8M15.6 4.6H19M4.8 15.2l4 4M3.8 20.2l2.6-2.6M19.2 15.2l-4 4M20.2 20.2l-2.6-2.6"/>'),
  meta: trazo('<path d="M6 21V3.8M6 4.6h11.6l-2.6 4 2.6 4H6"/>'), reloj: trazo('<circle cx="12" cy="13" r="7.8"/><path d="M12 8.8V13l2.8 1.8M9.6 2.8h4.8"/>'), sube: trazo('<path d="M4 16.6l5.4-5.4 3.6 3.6 7-7.2M14.6 7.4H20v5.4" stroke-width="2.6"/>'), baja: trazo('<path d="M4 7.4l5.4 5.4 3.6-3.6 7 7.2M14.6 16.6H20v-5.4" stroke-width="2.6"/>'), ojo: trazo('<path d="M12 7.4v6M12 17v.2" stroke-width="3"/>'), si: ICONO.si, equis: trazo('<path d="M6.4 6.4l11.2 11.2M17.6 6.4L6.4 17.6" stroke-width="2.8"/>'), numeros: ICONO.numeros, gente: ICONO.jugadores,
  mandar: trazo('<path d="M12 14.6V3.8M8 7.4l4-4 4 4M7.4 10.8H5.2v9.4h13.6v-9.4h-2.2"/>'),
};
export type IconoHoy = keyof typeof DIBUJO;

const LISTO = 320, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Ata los botones y no escucha el primer instante: un doble toque en la pantalla anterior no aprieta nada en esta. */
function ata(m: HTMLElement, q: string, f: (b: HTMLElement) => void) { const t0 = performance.now(); m.querySelectorAll<HTMLElement>(q).forEach((b) => (b.onclick = () => { if (performance.now() - t0 > LISTO) f(b); })); }
const marca = (m: HTMLElement, q: string, b: HTMLElement) => m.querySelectorAll(q).forEach((x) => x.setAttribute('aria-pressed', `${x === b}`));

/* Lo que no cabe se achica de a poco. Las cajas con data-aj reciben ap1, ap2, ap3 y ap4 hasta que todo entra; el valor de data-aj dice qué cajas de adentro también se miran. Las reglas están en hoy.css. */
const NIVELES = ['ap1', 'ap2', 'ap3', 'ap4'], cabe = (e: HTMLElement) => { const s = getComputedStyle(e), a = parseFloat(s.paddingTop) - 1.5, z = e.clientHeight - parseFloat(s.paddingBottom) + 1.5; return [...e.children].every((x) => !(x instanceof HTMLElement) || !x.offsetParent || (x.offsetTop >= a && x.offsetTop + x.offsetHeight <= z && x.scrollWidth <= x.clientWidth + (x.querySelector('[aria-pressed]') ? 12 : 1) && x.offsetLeft + x.offsetWidth <= e.clientWidth + 1.5)); };
function achica(e: HTMLElement) { const l = [e, ...(e.dataset.aj ? e.querySelectorAll<HTMLElement>(e.dataset.aj) : [])]; e.classList.remove(...NIVELES); for (const n of NIVELES) { if (l.every(cabe)) return; e.classList.add(n); } }
const vigia = new ResizeObserver((l) => l.forEach(({ target: e }) => (e.isConnected ? achica(e as HTMLElement) : vigia.unobserve(e))));
function ajusta(m: HTMLElement) { const l = [...m.querySelectorAll<HTMLElement>('[data-aj]')]; for (const e of l) { achica(e); vigia.observe(e); } if (document.fonts.status !== 'loaded') void document.fonts.ready.then(() => l.forEach(achica)); }

/** Que "US$ 12.000" no se parta en dos líneas. */
const junto = (t: string) => t.replace(/US\$ /g, 'US$\u00a0').replace(/([+−]\d+) (?=\p{L})/gu, '$1\u00a0').replace(/(\p{L}) (?=[+−]\d)/gu, '$1\u00a0');
const cara = (c: Cara, clase = '') => `<span class="h-cara ${clase}">${c}</span>`;
const largo = (t: string, a: number, b = 999) => (t.length > b ? ' class="mas-largo"' : t.length > a ? ' class="largo"' : ''), barra = (p: number) => `<span class="barra"><i style="width:${Math.round(entre(p, 0.02, 1) * 100)}%"></i></span>`;
const dibujo = (c: Cambio) => (c.q === 'ranking' ? DIBUJO[c.bien ? 'sube' : 'baja'] : c.q === 'animo' && !c.bien ? DIBUJO.bajon : DIBUJO[c.q]);
/** Lo que mueve una decisión, en fichas cortas. */
export const mueve = (l: Cambio[]) => (l.length ? `<span class="h-mueve">${l.map((c) => `<i class="${c.bien ? 'mas' : 'men'}">${dibujo(c)}${c.t}</i>`).join('')}</span>` : '');
/** Un emblema dibujado, para VistaHoy.dibujo cuando no hay emblema de torneo ni cara: un torneo chico, dar clases, entrenar. */
export const emblema = (i: IconoHoy) => `<i class="h-disco">${DIBUJO[i]}</i>`;
const dicho = (v?: VistaDicho) => (v ? `<div class="h-dice">${cara(v.cara)}<p><b>${v.nombre}:</b> ${v.t}</p></div>` : '');
/** Los personajes dibujados llenan la columna con su propio fondo. Las fotos y las iniciales van en un círculo. */
const retrato = (c: Cara) => { const f = c.startsWith('<svg') && c.match(/fill="(#[\da-f]{3,6})"/i)?.[1]; return `<div class="h-retrato${f ? '' : ' redondo'}"${f ? ` style="background:${f}"` : ''}>${c}</div>`; };
const quien = (v: VistaPersona) => `${retrato(v.cara)}<div class="h-nom"><strong${largo(v.nombre, 13, 18)}>${v.nombre}</strong><small>${v.cargo}</small></div>`;
const cabeza = (titulo: string, o: { boton?: string; otro?: string; icono?: string }) => `<header data-aj=".cab"><div class="cab"><button id="gvol" class="vol" aria-label="Volver">Volver</button><h2>${titulo}</h2></div>${o.otro ? `<button id="gotro" class="pl" aria-label="${o.otro}">${o.icono ? `<i>${o.icono}</i>` : ''}<span>${o.otro}</span></button>` : ''}${o.boton ? `<button id="gjug" class="pl lima"><strong>${o.boton}</strong></button>` : ''}</header>`;
function hoja(m: HTMLElement, titulo: string, o: { boton?: string; otro?: string; icono?: string }, dentro: string, con: { volver(): void; seguir?(): void; otro?(): void }) {
  m.className = 'gira h-hoja'; m.innerHTML = `${cabeza(titulo, o)}<main>${dentro}</main>`; ata(m, '#gvol', con.volver); if (con.seguir) ata(m, '#gjug', con.seguir); if (con.otro) ata(m, '#gotro', con.otro); ajusta(m); return m.querySelector<HTMLElement>('main')!;
}
/** Una pantalla completa y vacía, con su título. Devuelve dónde pintar una carta, una respuesta o un reto fuera de la pestaña Hoy: la sala de prensa, por ejemplo. */
export const enHoja = (m: HTMLElement, titulo: string, volver: () => void) => hoja(m, titulo, {}, '', { volver });

export const palabraAnimo = (n: number) => (n >= 78 ? 'Volando' : n >= 62 ? 'Con ganas' : n >= 46 ? 'Ánimo normal' : n >= 30 ? 'Con bajón' : 'Sin ganas');
const FRIO: Record<'todos' | 'rival' | 'hinchas', string[]> = { todos: ['Muy lejos', 'Con dudas', 'Normal', 'Cerca', 'A muerte contigo'], rival: ['Guerra', 'Tensión', 'Distancia', 'Respeto', 'Amistad'], hinchas: ['No te conocen', 'Te miran', 'Te siguen', 'Te quieren', 'Te adoran'] };
/** La palabra que resume la confianza de alguien. */
export const palabraDe = (p: Persona, n: number) => FRIO[p === 'rival' || p === 'hinchas' ? p : 'todos'][entre(Math.floor(n / 20), 0, 4)];
/** Una promesa en pocas palabras, para que quepa en Hoy. */
export function fraseReto(r: Reto, rival = 'tu rival', amigo = 'tu amigo') {
  switch (r.tipo) {
    case 'ganar': return r.n === 1 ? 'Ganar un partido' : `Ganar ${r.n} partidos`; case 'seguidos': return `Ganar ${r.n} seguidos`; case 'entrenar': return r.n === 1 ? 'Entrenar una semana' : `Entrenar ${r.n} semanas`; case 'puesto': return `Llegar al puesto ${r.n}`;
    case 'vencer': return `Ganarle a ${{ rival, amigo, mejor: 'uno mejor que tú' }[r.a]}`; default: return `${r.falta ? `Llegar a ${['', 'una final', 'semifinales', 'cuartos', 'octavos'][r.falta] ?? 'tercera ronda'}` : 'Ganar un torneo'}${r.grande ? ' grande' : ''}`;
  }
}

/* ---------- Hoy: una carta, la respuesta, un reto y la semana. Van dentro de <main>, bajo las pestañas ---------- */

/** alSaltar agrega "Hoy no respondo". Úsalo solo si saltarse la pregunta no cuesta nada. */
export function pintarCarta(caja: HTMLElement, v: VistaCarta, alElegir: (i: number) => void, alSaltar?: () => void) {
  caja.innerHTML = `<div class="h-dos h-carta${v.prensa ? ' h-prensa' : ''}"><section class="h-habla">${quien(v)}<div class="h-voz" data-aj><p${largo(v.texto, 95, 150)}>${v.texto}</p></div></section><div class="h-salidas" role="group" aria-label="Qué respondes" data-aj="button">${v.salidas.map((s, i) => `<button data-i="${i}"><b${largo(s.t, 26)}>${v.prensa ? `“${s.t}”` : s.t}</b>${mueve(s.mueve)}${s.riesgo ? `<em>${DIBUJO.riesgo}${s.riesgo}</em>` : ''}</button>`).join('')}${alSaltar ? `<button class="h-paso">${v.prensa ? 'Hoy no respondo' : 'Ahora no'}</button>` : ''}</div></div>`;
  let ya = false; const una = (b: HTMLElement, f: () => void) => { if (ya) return; ya = true; b.parentElement!.classList.add('va'); b.classList.add('elegida'); if (quieto()) f(); else setTimeout(f, 260); };
  ajusta(caja); ata(caja, '[data-i]', (b) => una(b, () => alElegir(+b.dataset.i!))); if (alSaltar) ata(caja, '.h-paso', (b) => una(b, alSaltar));
}
export function pintarRespuesta(caja: HTMLElement, v: VistaRespuesta, alSeguir: () => void) {
  const titulo = v.suerte === 'mal' ? 'Salió mal' : v.suerte === 'bien' ? 'Te salió bien' : v.cambios.length ? 'Lo que cambió' : 'Quedó conversado';
  caja.innerHTML = `<div class="h-dos h-carta h-resp${v.prensa ? ' h-prensa' : ''}"><section class="h-habla">${quien(v)}<div class="h-voz" data-aj>${v.dije ? `<p class="h-dije">${v.dije}</p>` : ''}<p${largo(v.dice, 70, 120)}>${v.dice}</p></div></section><section class="h-queda" data-aj><h3 class="${v.suerte ?? ''}">${titulo}</h3><ul>${v.cambios.map((c) => `<li class="${c.bien ? 'mas' : 'men'}"><i>${dibujo(c)}</i>${c.t}</li>`).join('')}</ul>${v.nota ? `<p>${v.nota}</p>` : ''}<button class="pl lima" data-ir><strong>${v.boton ?? 'Seguir'}</strong></button></section></div>`;
  ajusta(caja); ata(caja, '[data-ir]', alSeguir);
}
export function pintarReto(caja: HTMLElement, v: VistaReto, con: { alAceptar(): void; alPasar(): void }) {
  caja.innerHTML = `<div class="h-dos h-carta h-resp"><section class="h-habla">${quien(v)}<div class="h-voz" data-aj><p${largo(v.texto, 95, 150)}>${v.texto}</p></div></section><section class="h-queda h-regla" data-aj><small>La regla</small><b>${v.regla}</b><small>Si ganas</small>${mueve(v.cambios)}<p>${v.plazo ?? 'Si pierdes, no pasa nada'}.</p><div class="h-bot"><button class="pl" data-no>${v.pasa ?? 'Otro día'}</button><button class="pl lima" data-ir><strong>Acepto</strong></button></div></section></div>`;
  ajusta(caja); ata(caja, '[data-ir]', con.alAceptar); ata(caja, '[data-no]', con.alPasar);
}

const medidor = (icono: string, t: string, n: number, dice: string, clase: string) => `<span class="h-med ${clase}" role="img" aria-label="${t} ${Math.round(n)} de 100"><i style="width:${entre(n, 3, 100)}%"></i>${icono}<b>${dice}</b></span>`;
/** El lado derecho de Hoy: lo que queda abierto. Sirve también suelto, por ejemplo en el parte de la semana. */
export function abierto(v: VistaAbierto) {
  const l = [
    v.meta ? `<li class="h-lameta" aria-label="Tu meta del año"><i class="h-ico">${DIBUJO.meta}</i><div><b${largo(v.meta.t, 24)}>${v.meta.t}</b>${barra(v.meta.parte)}<small>${v.meta.va}</small></div></li>` : '',
    ...(v.promesas ?? []).slice(0, 2).map((p) => `<li class="h-prom">${cara(p.cara)}<div><small><span${largo(p.a, 8)}>Promesa a ${p.a}</span><u>${p.queda}</u></small><b${largo(p.t, 24)}>${p.t}</b><span class="h-lleva">${barra(p.parte)}<u>${p.va}</u></span></div></li>`),
    v.rival ? `<li class="h-elrival">${cara(v.rival.cara)}<div><small><span>${v.rival.dice}</span></small><b${largo(v.rival.nombre, 13)}>${v.rival.nombre}</b></div><u class="h-duelo" aria-label="Entre ustedes: tú ${v.rival.yo}, él ${v.rival.el}"><s>${v.rival.yo}</s>${v.rival.el}</u></li>` : ''].filter(Boolean);
  return `<div class="h-meds">${medidor(DIBUJO.energia, 'Energía', v.energia, `Energía ${Math.round(v.energia)}`, v.energia < 40 ? 'baja' : v.energia < 70 ? 'media' : '')}${v.animo === undefined ? '' : medidor(v.animo < 46 ? DIBUJO.bajon : v.animo < 62 ? DIBUJO.comun : DIBUJO.animo, 'Ánimo', v.animo, palabraAnimo(v.animo), v.animo < 30 ? 'baja' : v.animo < 46 ? 'media' : '')}</div>${l.length ? `<ul class="h-lista">${l.join('')}</ul>` : ''}${v.estados?.length ? `<p class="h-estados">${v.estados.slice(0, 3).map((x) => `<i class="${x.malo ? 'men' : 'mas'}">${x.t}${x.queda ? `<s>${x.queda}</s>` : ''}</i>`).join('')}</p>` : ''}${dicho(v.dice)}`;
}
export function pintarHoy(caja: HTMLElement, v: VistaHoy, con: { alIr(): void; alOtro?(): void; alOpcion(id: string): void }) {
  caja.innerHTML = `<div class="h-hoy"><div class="h-izq"><section class="h-gran${v.aviso ? ' h-con' : ''}" style="${v.tinte ?? ''}" data-aj><span class="h-emb">${v.dibujo}</span><div class="h-txt"><small>${v.cuando}</small><h2${largo(v.titulo, 17, 26)}>${v.titulo}</h2>${v.lineas.map((x) => `<p>${junto(x)}</p>`).join('')}${v.aviso ? `<p class="h-av${v.aviso.malo ? ' malo' : ''}">${v.aviso.t}</p>` : ''}</div><div class="h-bot"><button class="pl lima" data-ir><strong>${v.boton}</strong></button>${v.otro ? `<button class="pl" data-otro>${v.otro}</button>` : ''}</div></section>
${v.opciones.length ? `<div class="h-ops" role="group" aria-label="Otra cosa esta semana" data-aj="button">${v.opciones.map((o) => `<button data-o="${o.id}"${o.no ? ' disabled' : ''}${o.cara ? ' class="reto"' : ''}>${o.cara ? cara(o.cara) : `<i>${DIBUJO[o.icono]}</i>`}<b>${o.t}</b><span>${o.detalle}</span></button>`).join('')}</div>` : ''}</div>
<aside class="h-abre" data-aj><h3>Lo que tienes abierto</h3>${abierto(v)}</aside></div>`;
  ajusta(caja); ata(caja, '[data-ir]', con.alIr); ata(caja, '[data-otro]', () => con.alOtro?.());
  ata(caja, '[data-o]', (b) => { const o = v.opciones.find((x) => x.id === b.dataset.o)!; if (o.segura && !b.dataset.si) { const s = b.lastElementChild!; b.dataset.si = '1'; b.classList.add('h-ya'); s.textContent = 'Toca otra vez'; setTimeout(() => { if (b.isConnected) { delete b.dataset.si; b.classList.remove('h-ya'); s.textContent = o.detalle; } }, 3000); } else con.alOpcion(o.id); });
}

/** Botón con las caras, para el lado derecho del encabezado de Hoy. Se ata por #hgente. */
export const botonGente = (l: Cara[]) => `<button id="hgente" class="pl" aria-label="Tu gente"><span>${l.slice(0, 6).map((c) => cara(c)).join('')}</span><b>Tu gente</b></button>`;
export function pintarGente(caja: HTMLElement, l: VistaGente[]) {
  const una = (g: VistaGente) => { const r = g.id === 'rival', t = g.palabra ?? palabraDe(g.id, g.conf); return `<div>${cara(g.cara)}<b${largo(g.nombre, 14)}>${g.nombre}</b><small>${g.cargo}</small><span class="barra ${r ? 'duelo' : g.conf < 40 ? 'fria' : ''}" role="img" aria-label="${t}, ${Math.round(g.conf)} de 100"><i style="${r ? 'left' : 'width'}:${entre(g.conf, 4, r ? 96 : 100)}%"></i>${g.raya ? `<s style="left:${g.raya}%"></s>` : ''}</span>${g.da ? `<q class="${g.da.ya ? 'ya' : ''}">${g.da.ya ? DIBUJO.si : ''}${g.da.ya ? g.da.t : `Al pasar la raya: ${g.da.t[0].toLowerCase()}${g.da.t.slice(1)}`}</q>` : ''}<p><em class="${g.conf < 20 ? 'mal' : g.conf < 40 ? 'fria' : ''}">${t}.</em> ${g.recuerdo ?? 'Todavía no han pasado por nada juntos.'}</p></div>`; };
  caja.innerHTML = `<div class="h-gente" data-aj="div">${l.map((g) => (g.falta ? `<div class="falta"><b>${g.cargo}</b><p>${g.falta}</p></div>` : una(g))).join('')}</div>`; ajusta(caja);
}

/* ---------- Pantallas completas, con su encabezado ---------- */

const SUELO: Record<Superficie, string> = { arcilla: '#cf7647', pasto: '#5c9a4c', dura: '#2f6fc2' };
type XZ = [x: number, z: number];
const k = (z: number) => 1 / (11.5 - z), x = (a: number, z: number) => (130 + a * 212 * k(z)).toFixed(1), y = (z: number) => (-52 + 1690 * k(z)).toFixed(1);
/** El lado del rival visto desde el tuyo, con los blancos donde van de verdad. */
function canchita(sup: Superficie, l: { x: number; z: number; r: number }[] = [], encima = '') {
  const li = (...p: XZ[]) => `M${p.map(([a, z]) => `${x(a, z)} ${y(z)}`).join('L')}`;
  return `<svg class="h-cancha" viewBox="30 -5 200 101" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M-300-300h860v600h-860z" fill="${SUELO[sup]}"/><path d="M-300-300h860V13h-860z" fill="#0f4a32"/><path d="${li([-5.485, 0], [-5.485, -11.885], [5.485, -11.885], [5.485, 0])}${li([-4.115, 0], [-4.115, -11.885])}${li([4.115, 0], [4.115, -11.885])}${li([-4.115, -6.4], [4.115, -6.4])}${li([0, 0], [0, -6.4])}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.7"/>${l.map((b) => { const q = 212 * k(b.z) * Math.max(b.r, 0.55); return `<ellipse cx="${x(b.x, b.z)}" cy="${y(b.z)}" rx="${q.toFixed(1)}" ry="${(q * 0.42).toFixed(1)}" fill="#ddf247" stroke="#0a3323" stroke-opacity=".45" stroke-width="1.4"/><ellipse cx="${x(b.x, b.z)}" cy="${y(b.z)}" rx="${(q * 0.45).toFixed(1)}" ry="${(q * 0.19).toFixed(1)}" fill="#fff"/>`; }).join('')}<path d="M-300 86h860v20h-860z" fill="#0a3323" fill-opacity=".45"/><path d="M-300 84h860v3.4h-860z" fill="#fff"/>${encima}</svg>`;
}
/** La pizarra de un plan. va: tus tiros, de dónde a dónde. el: dónde está él, y corre: para dónde lo mandas. yo: si subes a la red. s vale 1 si su revés te queda a la derecha. */
interface Idea { va: [XZ, XZ][]; sube?: number; el: XZ; corre?: XZ; yo?: XZ; blanco?: XZ; suyo?: [XZ, XZ] }
const IDEA: Record<string, (s: number) => Idea> = {
  reves: (s) => ({ va: [[[-1.4 * s, 0], [3.3 * s, -9.4]]], el: [-0.8 * s, -12.2], corre: [2.2 * s, -12.2] }), derecha: (s) => ({ va: [[[1.4 * s, 0], [-3.3 * s, -9.4]]], el: [0.8 * s, -12.2], corre: [-2.2 * s, -12.2] }),
  alargar: () => ({ va: [[[-3, 0], [-2.4, -9.6]], [[0, 0], [0, -10]], [[3, 0], [2.4, -9.6]]], sube: 10, el: [0, -12.6] }), cortos: () => ({ va: [[[-1, 0], [3.6, -10.6]]], sube: 2, el: [-1.6, -12.4] }), mover: () => ({ va: [[[-0.7, 0], [-3.4, -9.4]], [[0.7, 0], [3.4, -9.4]]], el: [-2.4, -12.4], corre: [2.6, -12.4] }),
  red: () => ({ va: [[[0.4, -0.6], [-3.4, -5]]], sube: 6, el: [1.8, -12.4], yo: [0.9, 0.1] }), pasar: () => ({ va: [[[-2.4, 0], [-3.6, -9.8]]], sube: 4, el: [0.6, -3.2] }), dejada: () => ({ va: [[[-1.2, 0], [1.6, -2]]], sube: 44, el: [0, -13], corre: [0.9, -7] }),
  primero: () => ({ va: [[[1.3, 0], [-1.8, -5]]], sube: 8, el: [-2.4, -12.8], blanco: [-1.8, -5] }), abierto: () => ({ va: [[[1.3, 0], [-3.5, -5]]], sube: 8, el: [-1.8, -12.8], corre: [-4.6, -11.4], blanco: [-3.5, -5] }), segundo: () => ({ va: [[[2.6, 0], [0.9, -10.6]]], sube: 6, el: [-0.2, -12.6], suyo: [[-0.4, -12], [1.7, -4.4]] }),
  cortado: (s) => ({ va: [[[-1.2 * s, 0], [3 * s, -8.2]]], sube: -5, el: [1.6 * s, -12.4] }), solido: () => ({ va: [[[-2.6, 0], [-0.7, -9.8]], [[2.6, 0], [0.7, -9.8]]], sube: 8, el: [0, -12.6] }),
};
function pizarra(id: string, sup: Superficie, zurdo = false) {
  const i = IDEA[id]?.(zurdo ? -1 : 1); if (!i) return ''; const en = ([a, z]: XZ) => [+x(a, z), +y(z)], peon = (p: XZ, c: string) => { const [a, b] = en(p), t = 26 * k(p[1]); return `<g transform="translate(${a} ${b}) scale(${t.toFixed(2)})" fill="${c}" stroke="#0a3323" stroke-width="1.2"><path d="M-7 0c0-8 3-11.5 7-11.5S7-8 7 0z"/><circle cy="-15" r="4.8"/></g>`; };
  const flecha = (p: XZ, q: XZ, sube: number, clase: string) => { const [a, b] = en(p), [c, d] = en(q), m = (a + c) / 2, n = (b + d) / 2 - sube, g = Math.atan2(d - n, c - m), u = (t: number) => `${(c - 11 * Math.cos(g + t)).toFixed(1)} ${(d - 11 * Math.sin(g + t)).toFixed(1)}`, r = `M${a} ${b}Q${m.toFixed(1)} ${n.toFixed(1)} ${c} ${d}`, h = `M${u(0.55)}L${c} ${d}L${u(-0.55)}`; return `<path class="${clase}" d="${r}"/><path class="${clase} pta" d="${h}"/>`; };
  return canchita(sup, i.blanco && [{ x: i.blanco[0], z: i.blanco[1], r: 1.1 }], `${i.suyo ? flecha(...i.suyo, 6, 'suyo') : ''}${i.corre ? flecha(i.el, i.corre, 0, 'suyo') : ''}${peon(i.el, '#fff')}${i.va.map((v) => flecha(...v, i.sube ?? 14, 'tuyo')).join('')}${i.yo ? peon(i.yo, '#ddf247') : ''}`);
}
export function pintarEjercicios(m: HTMLElement, v: VistaEjercicios, con: { volver(): void; alElegir(id: string): void; alEquipo(): void; alMarca?(): void }) {
  hoja(m, '¿Qué entrenas?', {}, `<div class="h-ejes" data-aj="button"><div class="h-tres" role="group" aria-label="Ejercicios de esta semana">${v.ejercicios.map((x) => `<button data-id="${x.id}" aria-label="${x.t}, ${x.golpe}. ${x.porque}. ${x.estrellas} de 3 estrellas. ${x.premio}"><span class="h-dib">${canchita(v.sup, x.blancos)}<small>${DIBUJO.reloj}${x.dura}</small></span><em>${x.golpe}${tres(x.estrellas)}</em><b${largo(x.t, 17)}>${x.t}</b><p>${x.porque}</p><strong>${junto(x.premio)}</strong></button>`).join('')}</div><div class="h-abajo"><button data-eq><i>${DIBUJO.gente}</i><b>${v.equipo.t}</b><span>${v.equipo.detalle}</span></button>${v.marca && con.alMarca ? `<button data-ma><i>${DIBUJO.numeros}</i><b>${v.marca.t}</b><span>${v.marca.detalle}</span></button>` : ''}</div></div>`, con);
  ata(m, '[data-id]', (b) => con.alElegir(b.dataset.id!)); ata(m, '[data-eq]', con.alEquipo); if (con.alMarca) ata(m, '[data-ma]', con.alMarca);
}

export function pintarPrevia(m: HTMLElement, v: VistaPrevia, con: { volver(): void; alJugar(plan: string, modo: string): void }) {
  let plan = v.planes.some((p) => p.id === v.plan) ? v.plan : v.planes[0].id, modo = v.modos.some((x) => x.id === v.modo) ? v.modo : v.modos[0].id; const M = () => v.modos.find((x) => x.id === modo)!, pide = (p: VistaPlan) => (typeof p.meta === 'string' ? p.meta : p.meta[modo] ?? Object.values(p.meta)[0]), ancha = Math.max(...v.nombre.split(' ').map((x) => x.length));
  hoja(m, v.titulo, { boton: M().boton }, `<div class="h-previa"><section class="h-contra" data-aj><strong${ancha > 13 ? ' class="mas-largo"' : ancha > 9 ? ' class="largo"' : ''}>${v.nombre}</strong><div class="h-ficha">${cara(v.foto)}<ul>${v.lazo ? `<li><em>${v.lazo}</em></li>` : ''}${v.datos.map((d, i) => `<li>${!i && v.bandera ? `<img alt="" src="${v.bandera}">` : ''}${d}</li>`).join('')}</ul></div>${v.entre && v.entre[0] + v.entre[1] ? `<p class="h-entre"><b>${v.entre[0]}</b><span>Entre ustedes</span><b>${v.entre[1]}</b></p>` : '<p class="h-entre"><span>Es la primera vez que se cruzan</span></p>'}<ul class="h-pistas">${v.pistas.map((p) => `<li class="${p.bien ? 'mas' : 'ojo'}"><i>${p.bien ? DIBUJO.sube : DIBUJO.ojo}</i><span>${p.t}</span></li>`).join('')}</ul></section>
<section class="h-plan" data-aj="button"><div class="h-dice">${v.de ? cara(v.de.cara) : ''}<p aria-live="polite"></p>${v.fijo && v.planes.length > 1 ? '<button class="h-cambia">Cambiar plan</button>' : v.premio ? mueve(v.premio.slice(0, 1)) : ''}</div><div class="h-planes${v.fijo ? ' uno' : ''}" role="group" aria-label="Tu plan">${v.planes.map((p) => `<button data-p="${p.id}" aria-pressed="${p.id === plan}"><i class="h-dib">${pizarra(p.id, v.sup, v.zurdo)}</i><div><b>${p.t}</b><span>${pide(p)}</span></div></button>`).join('')}</div><div class="h-modos" role="group" aria-label="Cómo lo juegas">${v.modos.map((x) => `<button data-m="${x.id}" aria-pressed="${x.id === modo}"><b>${x.t}</b><span>${x.detalle}</span></button>`).join('')}</div></section></div>`, { ...con, seguir: () => con.alJugar(plan, modo) });
  const pone = () => { const p = v.planes.find((x) => x.id === plan)!, solo = !!M().solo; m.querySelector('#gjug strong')!.textContent = M().boton; m.querySelector('.h-planes')!.classList.toggle('no', solo); if (!solo) m.querySelectorAll<HTMLElement>('[data-p] span').forEach((x, i) => { x.textContent = pide(v.planes[i]); }); m.querySelector('.h-dice p')!.innerHTML = solo ? '<b>Si simulas,</b> el plan no se cuenta.' : p.dice ? `${v.de ? `<b>${v.de.nombre}:</b> ` : ''}${p.dice}` : '<b>Elige tu plan.</b>'; }; pone(); ajusta(m);
  ata(m, '.h-cambia', (b) => { m.querySelector('.h-planes')!.classList.remove('uno'); b.remove(); ajusta(m); }); ata(m, '[data-p]', (b) => { plan = b.dataset.p!; marca(m, '[data-p]', b); pone(); }); ata(m, '[data-m]', (b) => { modo = b.dataset.m!; marca(m, '[data-m]', b); pone(); });
}

const coma = (n: number) => (n >= 10 ? '10' : n.toFixed(1).replace('.', ','));
export function pintarNota(m: HTMLElement, v: VistaNota, con: { volver(): void; seguir(): void; otro?(): void }) {
  const n = entre(v.nota, 1, 10), clase = n >= 7 ? 'buena' : n >= 5 ? 'media' : 'mala';
  hoja(m, v.titulo, { boton: 'Seguir', otro: con.otro ? 'Estadísticas' : undefined, icono: DIBUJO.numeros }, `<div class="h-nota"><section class="h-aro ${clase}" data-aj><div role="img" aria-label="Nota ${coma(n)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" pathLength="100"/><circle cx="60" cy="60" r="52" pathLength="100" style="--n:${n * 10}"/></svg><b>${coma(n)}</b></div><strong${largo(v.marcador, 14)}>${v.marcador}</strong>${v.detalle ? `<p>${v.detalle}</p>` : ''}</section>
<section class="h-porque" data-aj><h3>Por qué</h3><ul>${v.razones.slice(0, 3).map((r) => `<li class="${r.bien ? 'mas' : 'men'}"><i>${r.bien ? DIBUJO.si : DIBUJO.equis}</i><span>${r.t}</span>${r.vale ? `<b>${r.vale}</b>` : ''}</li>`).join('')}</ul>${v.meta ? `<div class="h-cumple ${v.meta.cumplida ? 'si' : 'no'}"><i>${DIBUJO.meta}</i><div><b>${v.meta.t}</b><span>${v.meta.cumplida ? 'Cumplida' : 'No alcanzó'}: ${v.meta.va}</span></div>${mueve(v.meta.cambios)}</div>` : ''}${dicho(v.dice)}${v.cambios?.length ? mueve(v.cambios) : ''}</section></div>`, con);
  const b = m.querySelector('.h-aro b')!; if (quieto()) return; const t0 = performance.now(), sube = (t: number) => { if (!b.isConnected) return; const u = entre((t - t0 - 150) / 750, 0, 1); b.textContent = coma(1 + (n - 1) * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(sube); }; b.textContent = '1,0'; requestAnimationFrame(sube);
}

const NIVEL = ['Segura', 'Exigente', 'Una locura'], CERRO = ['M0 60V47C40 45 74 31 108 26c12-2 24 3 36 9 26 12 58 13 96 13v12z', 'M0 60V50c30-3 58-20 84-34 12-6 20-4 30 4 22 18 62 26 126 29v11z', 'M0 60V52c34-3 66-14 92-33L112 3l18 15c22 18 58 30 110 34v8z'], CIMA = [[116, 25.6], [98, 13.2], [112, 3]];
/** El cerro que toca subir: más alto mientras más loca la meta. */
const cerro = (n: number) => `<svg class="h-cerro" viewBox="0 -30 240 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V44c50 6 70-14 120-10 44 4 70-14 120-8v34z" opacity=".35"/><path d="${CERRO[n]}"/></svg><svg class="h-bandera" viewBox="0 0 14 20" style="left:${(CIMA[n][0] / 2.4).toFixed(1)}%;bottom:${(((60 - CIMA[n][1]) / 90) * 100).toFixed(1)}%" aria-hidden="true"><path d="M1.6 20V1.4" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M1.6 1.4h11l-3 4 3 4h-11z"/></svg>`;
/** alPasar pone el botón "Sin meta": el año sigue igual, sin premio ni costo. */
export function pintarMetas(m: HTMLElement, v: VistaMetas, con: { volver(): void; alElegir(i: number): void; alPasar?(): void }) {
  let i = v.elegida; hoja(m, v.titulo, { boton: 'Esta es mi meta', otro: con.alPasar && 'Sin meta' }, `<div class="h-metas" data-aj="button"><p>${v.detalle}</p><div class="h-tres" role="group" aria-label="Tu meta del año">${v.metas.map((x, k) => `<button data-i="${k}" class="nv${x.nivel}" aria-pressed="${k === i}"><em>${NIVEL[x.nivel]}${'<i></i>'.repeat(x.nivel + 1)}</em><b>${x.t}</b><p>${x.hoy}</p><div class="h-subida">${cerro(x.nivel)}</div><span>${DIBUJO.si}${junto(x.premio)}</span></button>`).join('')}</div></div>`, { ...con, seguir: () => con.alElegir(i), otro: con.alPasar });
  ata(m, '[data-i]', (b) => { i = +b.dataset.i!; marca(m, '[data-i]', b); });
}

export function pintarDiario(m: HTMLElement, v: VistaDiario, con: { volver(): void; seguir(): void }) {
  // La foto se deja lista apenas se ve el diario: el menú del teléfono solo se abre si el toque es reciente
  let lista: Promise<Blob | undefined> | undefined; const hazla = () => (lista ??= portada(v)); setTimeout(() => { if (m.querySelector('.h-diario')) void hazla(); }, 600);
  hoja(m, v.titulo, { boton: 'Seguir', otro: 'Compartir', icono: DIBUJO.mandar }, `<article class="h-diario" style="${v.tinte ?? ''}" data-aj=".h-tapa"><div class="h-mast"><span>${v.fecha}</span><b>${v.diario ?? 'El Circuito'}</b><span>Edición de deportes</span></div><div class="h-tapa"><div><h2${largo(v.titular, 30, 44)}>${v.titular}</h2><p>${v.baja}</p></div><figure>${cara(v.foto)}${v.dibujo ? `<span>${v.dibujo}</span>` : ''}</figure></div><dl>${v.datos.slice(0, 4).map((d) => `<div><dt>${d.t}</dt><dd>${d.d}</dd></div>`).join('')}</dl></article>`, { ...con, otro: () => void compartir(m, hazla()) });
}

/** Las cuentas quedan a un toque, en el mismo lugar. */
export function pintarParte(m: HTMLElement, v: VistaParte, con: { volver(): void; seguir(): void; mejorar?(): void }) {
  const col = (l: [string, string][]) => `<div>${l.map(([t, n], i) => (i ? `<p>${t}<b>${n}</b></p>` : `<h3>${t}<b>${n}</b></h3>`)).join('')}</div>`, f = v.falta;
  hoja(m, v.titulo, { boton: v.boton, otro: 'Las cuentas', icono: DIBUJO.plata }, `<div class="h-cierre"><section class="h-lugar" data-aj>${cara(v.foto)}<small>${v.hasta ? 'Vas' : 'Todavía'}</small><strong${largo(v.puesto, 5)}>${v.puesto}</strong>${v.sube ? mueve([v.sube]) : ''}</section>
<div class="h-pasos"><section data-aj><i class="h-ico">${DIBUJO.numeros}</i><div><small>Lo que cambió</small>${mueve(v.cambios)}${v.notas.map((n) => `<p>${n}</p>`).join('')}</div>${v.mejora && con.mejorar ? `<button class="pl" data-mej>${v.mejora}</button>` : ''}</section>
${f ? `<section data-aj><i class="h-ico">${DIBUJO[f.icono]}</i><div><small>Lo que falta</small><b${largo(f.t, 34)}>${f.t}</b>${f.parte === undefined ? '' : barra(f.parte)}<span>${f.d}</span></div></section>` : ''}<section data-aj style="${v.viene.tinte ?? ''}"><span class="h-emb">${v.viene.dibujo}</span><div><small>Lo que viene, ${v.viene.cuando}</small><b${largo(v.viene.t, 30)}>${v.viene.t}</b><span${v.viene.malo ? ' class="malo"' : ''}>${v.viene.d}</span></div></section></div>
<section class="h-cuentas" data-aj><div class="cuentas">${col(v.cuentas.entra)}${col(v.cuentas.sale)}</div><p>${v.cuentas.queda}</p></section></div>`, { ...con, otro: () => { const c = m.querySelector('.h-cierre')!, si = c.classList.toggle('ver'); m.querySelector('#gotro span')!.textContent = si ? 'Lo que pasó' : 'Las cuentas'; ajusta(m); } });
  if (con.mejorar) ata(m, '[data-mej]', con.mejorar); const b = m.querySelector('.h-lugar strong')!, a = v.desde, z = v.hasta; if (quieto() || !a || !z || a === z) return; const t0 = performance.now(), va = (t: number) => { if (!b.isConnected) return; const u = entre((t - t0 - 250) / 900, 0, 1); b.textContent = mil(Math.round(a + (z - a) * (1 - (1 - u) ** 3))); if (u < 1) requestAnimationFrame(va); }; b.textContent = mil(a); requestAnimationFrame(va);
}

/** Cómo te fue en un ejercicio o en un reto. */
export function pintarLogro(m: HTMLElement, v: VistaLogro, con: { volver(): void; seguir(): void; otro?(): void }) {
  hoja(m, v.titulo, { boton: v.boton ?? 'Seguir', otro: con.otro && v.otra ? v.otra : undefined, icono: ICONO.repetir }, `<div class="h-logro" data-aj>${v.estrellas === undefined ? '' : `<div class="h-estrellas" role="img" aria-label="${v.estrellas} de 3 estrellas">${[1, 2, 3].map((k) => `<i class="${k <= v.estrellas! ? 'on' : ''}">${ESTRELLA}</i>`).join('')}</div>`}<h3>${v.puntos ? `${v.puntos}${v.marca ? '<em>Tu mejor marca</em>' : ''}` : v.detalle}</h3>${v.puntos ? `<p>${v.detalle}</p>` : ''}${mueve(v.cambios)}${dicho(v.dice)}</div>`, con);
}

/* ---------- Piezas en la cancha. Se agregan solas dentro de #ui y se esconden con el menú, la pausa y las repeticiones ---------- */

export interface VistaMarca { t: string; lleva: number; de: number; cumplida: boolean }
export interface VistaMomento { /** Sin número no queda la ficha chica. */ n?: number; titulo: string; detalle: string }
export interface VistaEleccion { titulo: string; opciones: { id: string; t: string; detalle?: string }[]; /** La que va si nadie toca. Sin ella el reloj corre bajo el título y al final no pasa nada. */ defecto?: string; /** Segundos para elegir. */ seg?: number; cara?: Cara }
export interface VistaTanda { t: string; puntos: number; /** Puntos para una, dos y tres estrellas. */ cortes: [number, number, number]; /** Listo para leer: "Quedan 5 pelotas" o "12 segundos". */ queda: string }

const el = (id: string) => document.getElementById(id);
function pieza(id: string, donde: string, antes?: string) { let d = el(id); if (!d) { d = document.createElement('div'); d.id = id; const p = el(donde)!; p.insertBefore(d, antes ? el(antes) : null); } return d; }
/** La meta del plan, chica, bajo el marcador. Sin datos, la saca. */
export function ponerMarca(v?: VistaMarca) {
  if (!v) { el('hmarca')?.remove(); return; } const d = pieza('hmarca', 'chips'), k = `${v.t}|${v.lleva}|${v.de}|${v.cumplida}`; if (d.dataset.k === k) return; const sube = d.dataset.k !== undefined && +d.dataset.n! < v.lleva; d.dataset.k = k; d.dataset.n = `${v.lleva}`; d.className = v.cumplida ? 'si' : '';
  d.innerHTML = `<i style="width:${entre((v.lleva / v.de) * 100, 0, 100)}%"></i><span>${v.t}</span><b>${v.cumplida ? DIBUJO.si : ''}${mil(v.lleva)} de ${mil(v.de)}</b>`; if (sube && !quieto()) d.animate([{ transform: 'scale(1.09)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
let tM = 0;
/** Parte un momento. Se queda seg segundos arriba al centro y después se guarda como ficha chica. */
export function ponerMomento(v?: VistaMomento, seg = 2.4) {
  clearTimeout(tM); if (!v) { el('hmomento')?.remove(); el('hcuantos')?.remove(); return; } const d = pieza('hmomento', 'centro'); if (v.n) pieza('hcuantos', 'chips', 'hmarca').textContent = `Momento ${v.n}`;
  d.innerHTML = `<strong>${v.titulo}</strong>${v.detalle ? `<span>${v.detalle}</span>` : ''}`; d.classList.add('on'); tM = window.setTimeout(() => d.classList.remove('on'), seg * 1000);
}
/** Guarda el aviso antes de tiempo: pasó algo que hay que anunciar en ese mismo lugar. */
export const callarMomento = () => el('hmomento')?.classList.remove('on');
/** Elegir en la cancha, con reloj, entre el joystick y el botón. El reloj se detiene en pausa. toco es false si se acabó el tiempo. Devuelve cómo cerrarla sin elegir. */
export function ponerEleccion(v: VistaEleccion, alElegir: (id: string, toco: boolean) => void) {
  el('helige')?.remove(); const d = pieza('helige', 'ui'), seg = v.seg ?? 6; d.setAttribute('role', 'group'); d.setAttribute('aria-label', v.titulo);
  d.innerHTML = `<div class="h-tit">${v.cara ? cara(v.cara) : ''}<strong>${v.titulo}</strong></div>${v.defecto ? '' : '<u><i></i></u>'}<div class="h-res n${v.opciones.length}">${v.opciones.map((o) => `<button data-id="${o.id}"><b>${o.t}</b>${o.detalle ? `<span>${o.detalle}</span>` : ''}${o.id === v.defecto ? '<u><i></i></u>' : ''}</button>`).join('')}</div>`;
  let t = 0, ant = performance.now(), listo = false; const nace = ant, u = d.querySelector<HTMLElement>('u i'), sale = () => { listo = true; d.classList.add('fuera'); setTimeout(() => d.remove(), 200); }, va = (id: string, toco: boolean) => { if (listo) return; sale(); alElegir(id, toco); };
  d.querySelectorAll<HTMLElement>('button').forEach((b) => (b.onpointerdown = (e) => { e.stopPropagation(); if (performance.now() - nace < LISTO) return; b.classList.add('elegida'); va(b.dataset.id!, true); }));
  const sigue = (n: number) => { if (listo || !d.isConnected) return; if (!el('ui')!.matches('.enpausa,.enmenu,.viendo') && !document.hidden) t += Math.min(n - ant, 100) / 1000; ant = n; if (u) u.style.transform = `scaleX(${entre(1 - t / seg, 0, 1).toFixed(3)})`; if (t >= seg) va(v.defecto ?? '', false); else requestAnimationFrame(sigue); }; requestAnimationFrame(sigue);
  return sale;
}
/** El puntaje de un ejercicio. Ocupa el lugar del marcador. */
export function ponerTanda(v?: VistaTanda) {
  el('ui')?.classList.toggle('entanda', !!v); if (!v) { el('htanda')?.remove(); return; } const d = pieza('htanda', 'ui'), [a, b, c] = v.cortes, p = v.puntos, k = `${p}|${v.queda}`; if (d.dataset.k === k) return; const e = p >= c ? 3 : p >= b ? 2 : p >= a ? 1 : 0, parte = p >= c ? 100 : p >= b ? 66.7 + (33.3 * (p - b)) / (c - b) : p >= a ? 33.3 + (33.4 * (p - a)) / (b - a) : (33.3 * p) / a, antes = +(d.dataset.p ?? p); d.dataset.k = k; d.dataset.p = `${p}`;
  d.innerHTML = `<b>${p}</b><div><strong>${v.t}</strong><span class="h-tira"><i style="width:${entre(parte, 0, 100).toFixed(1)}%"></i>${[33.3, 66.7, 100].map((x, i) => `<s class="${i < e ? 'on' : ''}" style="left:${x}%">${ESTRELLA}</s>`).join('')}</span><small>${v.queda}</small></div>`;
  if (p > antes && !quieto()) d.querySelector('b')!.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
/** Un número que salta donde pegaste: x e y en píxeles de la pantalla. */
export function saltar(t: string, x: number, y: number, bien = true) {
  const d = document.createElement('div'); d.className = `h-salta${bien ? '' : ' men'}`; d.textContent = t; d.style.left = `${x}px`; d.style.top = `${y}px`; el('ui')!.append(d); const q = quieto();
  void d.animate(q ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translate(-50%,-30%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.15)', opacity: 1, offset: 0.22 }, { transform: 'translate(-50%,-90%)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-140%)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).finished.then(() => d.remove(), () => d.remove());
}
/** Saca de la cancha todo lo de la Carrera: al terminar, al salir y antes de partir otro partido. */
export function limpiarCancha() { ponerMarca(); ponerMomento(); ponerTanda(); el('helige')?.remove(); document.querySelectorAll('.h-salta').forEach((x) => x.remove()); }
