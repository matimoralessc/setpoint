import type { Atributos } from '../juego/atributos';
import { CATEGORIA, POR, tablaDe } from '../juego/calendario';
import { CLASES, cuestaSubir, enCancha, entrenar, fichaDeCarrera, porJugar, recupera, TOPE, type Hace } from '../juego/carrera';
import { ficha } from '../juego/jugadores';
import type { Nivel, Partido, Suceso } from '../juego/partido';
import { premio, premioMayor, usd } from '../juego/plata';
import { programa } from '../juego/programa';
import { REAL } from '../juego/puntos';
import type { Stats } from '../juego/stats';
import { acomodar, adelantar, anotar, chance, clasifica, elegir, empezar, faltan, guardarTemporada, mio, miPartida, opciones, pasar, principal, ranking, rival, rondaDe, SEMANAS, semanasDe, simular, sinPlata, torneo, type Temporada } from '../juego/tour';
import { Charla, type Conversacion } from '../juego/vida/charla';
import { publicar } from '../juego/vida/diario';
import { acabarSolo, dejado, dejar, olvidar, volver } from '../juego/vida/guardado';
import { EJERCICIO, logro, ofrecer, paraRepetir, premiar, tarjeta, type Entreno, type IdEjercicio } from '../juego/vida/ejercicios';
import { acomodarMano, anotarMinutos, largoMomentos, minutosDe } from '../juego/vida/escalera';
import { ESTADOS } from '../juego/vida/estados';
import { afinados, comoVienes, LUCE, sirvieron } from '../juego/vida/tacto';
import { cartaAbierta, mundo, responder, sacar, salidas, textoCarta, vivas } from '../juego/vida/mazo';
import { metaAbierta, ofrecerMetas, ponerMeta, tocaMeta, vistaMetas } from '../juego/vida/metaano';
import { Momentos, type Caso } from '../juego/vida/momentos';
import { nota, PESA, pideEntrenar, setsDe } from '../juego/vida/nota';
import { deSiempre, llegar, Meta, notasDe, proponer, type Previa, type Propuesta } from '../juego/vida/plan';
import { abrirPrensa, tocaPrensa } from '../juego/vida/prensa';
import { cerrarReto, enElClub, retoDe, type Reta } from '../juego/vida/retos';
import { alDia, climaRival, ETAPAS, etapaRival, fichaDuelo, rivalAbierto, sinQuemar } from '../juego/vida/rivales';
import { PERSONAS, type Momento, type Persona, type Quien } from '../juego/vida/tipos';
import { aplicar, azarVida, contar, cree, enCasa, invitado, metaReto, nombrePersona, ponerEstado, RAYA, unidad, type Aviso, type Cambio, type Compromiso, type Recorte } from '../juego/vida/vida';
import { caraDeJugador, persona, type Animo } from './caras';
import * as H from './hoy';
import { apellido, corto, cuando, cuantos, img, mil, PISO, tinte, type Con } from './piezas';

/* El puente entre el motor de la Carrera y las pantallas de hoy.ts. Cada vista… saca los datos; abajo está el orden de una semana. */

const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), vidaDe = (e: Temporada) => e.c!.vida!, signo = (n: number) => `${n > 0 ? '+' : '−'}${mil(Math.abs(Math.round(n)))}`;
const GRANDES = ['slam', 'mil', 'finales'];

/* ---------- Quién habla ---------- */
export const foto = (id: string, con: Pick<Con, 'cara'>, animo: Animo = 'normal') => { const s = con.cara(id); return s ? `<img alt="" src="${s}">` : caraDeJugador(ficha(id), animo); };
const lugarDe = (e: Temporada, id: string) => { const f = ranking(e).find((x) => x.id === id); return f?.puntos ? `Va ${mil(f.puesto)} del mundo` : 'Sin ranking'; };
/** Cara, nombre y cargo de quien sea. El amigo y el rival van con su foto o su dibujo. */
export function quien(e: Temporada, con: Pick<Con, 'cara'>, de: Quien, firma?: string, animo: Animo = 'normal'): H.VistaPersona {
  const v = vidaDe(e), id = firma ? undefined : de === 'amigo' ? v.amigo : de === 'rival' ? v.rival?.id : undefined;
  if (id) return { cara: foto(id, con, animo), nombre: ficha(id).nombre, cargo: de === 'amigo' ? 'Tu amigo del circuito' : 'Tu rival' };
  return persona(de, firma, mundo(e).equipo, animo, { ...ficha(e.yo), edad: e.c!.edad });
}
const breve = (id: string, si: string) => (apellido(id).length > 8 ? si : apellido(id)), deNombre = (n: string) => (/^(Tu|La|El) /.test(n) ? n[0].toLowerCase() + n.slice(1) : /^(Don|Doña) /.test(n) ? n : n.split(/[ ,]/)[0]);

/* ---------- Una carta y su respuesta ---------- */
const enSemanas = (p: Pick<Compromiso, 'hasta'>, va: number) => { const n = p.hasta - va + 1; return n < 2 ? 'Última semana' : `${n} semanas`; };
const enCorto = (e: Temporada, r: Compromiso['reto']) => { const v = vidaDe(e); return H.fraseReto(r, v.rival && apellido(v.rival.id), apellido(v.amigo)); };
export function vistaCarta(e: Temporada, con: Pick<Con, 'cara'>): H.VistaCarta {
  const k = cartaAbierta(e)!, m = mundo(e, k.dato), l = vivas(k.carta, m).map((s) => (typeof s.da === 'function' ? s.da(m) : s.da));
  return { ...quien(e, con, k.carta.de, k.carta.firma), texto: textoCarta(e), prensa: k.carta.de === 'prensa', salidas: salidas(e).map((s, i) => { const p = l[i].promete, n = (l[i].plata ?? 0) * unidad(vidaDe(e).puesto); if (n < 0 && e.c!.plata + n < 0) s = { ...s, mueve: [...s.mueve, { q: 'plata', t: Object.keys(e.c!.equipo).length ? 'Te quedas sin equipo' : 'Quedas debiendo', bien: false } as Cambio] }; return p ? { ...s, mueve: [{ q: 'estado', t: `Promesa a ${cuantos(p.semanas + 1, 'semana', 'semanas')}`, bien: true } as Cambio, ...s.mueve] } : s; }) };
}
/** Responde y devuelve lo que se muestra. Falta guardar la temporada. */
export function contestar(e: Temporada, i: number, con: Pick<Con, 'cara'>): H.VistaRespuesta {
  const { carta } = cartaAbierta(e)!, v = vidaDe(e), habia = new Set(v.promesas), creian = TE_DA.filter((x) => cree(e.c!, x[0])), riesgo = salidas(e)[i].riesgo, r = responder(e, i)!, suerte = riesgo ? (r.cae ? 'mal' : 'bien') : undefined, prensa = carta.de === 'prensa', p = v.promesas.find((x) => !habia.has(x)); if (!e.cuadro && invitado(e.c)) { const o = opciones(e).find((x) => x.va && !x.menor && x.donde === principal(e).id); if (o) elegir(e, o); }
  return { ...quien(e, con, carta.de, carta.firma, suerte ?? 'normal'), dije: prensa ? `“${r.t}”` : r.t, dice: r.dice, cambios: r.cambios, suerte, prensa, nota: p ? `Prometiste: ${H.fraseReto(p.reto, v.rival && apellido(v.rival.id), apellido(v.amigo)).replace(/^./, (x) => x.toLowerCase())}. Tienes ${enSemanas(p, v.va).toLowerCase()}.` : cambioDeRaya(e, creian) };
}
/** Lo que te da cada uno cuando su barra pasa la raya. */
const TE_DA: [keyof typeof RAYA, string][] = [['entrenador', '+1 punto en cada entrenamiento'], ['casa', '+3 de energía cada semana'], ['agente', 'Auspicios 10 % mejores'], ['amigo', 'Perder te duele la mitad'], ['hinchas', 'Te empujan en los puntos grandes']];
/** Lo que se dice cuando alguien cruza su raya: [para arriba, para abajo]. # es el apellido del amigo. */
const CRUZA: Record<keyof typeof RAYA, [string, string]> = {
  entrenador: ['Tu entrenador ya confía en ti. Ganas +1 punto en cada entrenamiento.', 'Tu entrenador ya no confía tanto en ti. Pierdes el +1 punto en cada entrenamiento.'],
  casa: ['En tu casa están contigo. Ganas +3 de energía cada semana.', 'En tu casa te sienten lejos. Pierdes el +3 de energía cada semana.'],
  agente: ['Tu representante ya se la juega por ti. Los auspicios nuevos pagan 10 % más.', 'Tu representante ya no se la juega por ti. Los auspicios nuevos ya no traen el 10 % extra.'],
  amigo: ['# ya es tu amigo de verdad. Ahora perder te duele la mitad.', '# se está alejando. Perder te vuelve a doler entero.'],
  hinchas: ['Los hinchas ya son tuyos. Te empujan en los puntos grandes.', 'Los hinchas se enfriaron. Ya no te empujan en los puntos grandes.'],
};
function cambioDeRaya(e: Temporada, antes: typeof TE_DA) { const x = TE_DA.find((q) => cree(e.c!, q[0]) !== antes.includes(q)); return x && CRUZA[x[0]][antes.includes(x) ? 1 : 0].replace('#', nombrePersona(vidaDe(e), 'amigo')); }
export const vistaAviso = (e: Temporada, a: Aviso, con: Pick<Con, 'cara'>): H.VistaRespuesta => ({ ...quien(e, con, a.de, undefined, a.bien ? 'bien' : 'mal'), dice: a.t, cambios: a.cambios });

/* ---------- Hoy ---------- */
const APUESTA: Record<string, string> = { 'Apuesta: semifinal': 'Apuesta: una semifinal', 'Apuesta en el próximo': 'Apuesta: próximo duelo' };
const DONDE_SE_VEN = ['la final', 'semifinales', 'cuartos', 'octavos', '3ª ronda', '2ª ronda'];
export function vistaAbierto(e: Temporada, con: Pick<Con, 'cara'>): H.VistaAbierto {
  const c = e.c!, v = vidaDe(e), R = v.rival, r = rivalAbierto(e), hoy = mio(e), k = R && e.cuadro && !e.listo ? DONDE_SE_VEN.findIndex((_, i) => v.marcas[`rv-en-${i}`] === v.va) : -1;
  const estados: H.VistaEstado[] = v.estados.filter((x) => ESTADOS[x.id]).map((x) => ({ t: ESTADOS[x.id].nombre, queda: ESTADOS[x.id].racha ? undefined : cuantos(x.quedan, 'partido', 'partidos'), malo: ESTADOS[x.id].malo })).sort((a, b) => +!!b.malo - +!!a.malo);
  const dice = v.va > 3 || R || v.promesas.length || e.cuadro ? undefined : !hoy.puntos ? ['Parte por el torneo chico. Con ganar uno ya entras al ranking.', 'Si un golpe te está fallando, entrena esta semana. Después se nota.', 'Mira tu energía antes de viajar. Bajo 50 te lesionas más.'][v.va % 3] : ['Elige bien los torneos. No se puede jugar todas las semanas.', 'Mira tu energía antes de viajar. Bajo 50 te lesionas más.', 'Una semana de entrenamiento también suma. No todo es viajar.'][v.va % 3];
  return {
    energia: c.energia, animo: v.va > 1 || v.ultimaCarta >= 0 || v.ultimo ? v.animo : undefined, meta: metaAbierta(e), estados,
    promesas: [...v.promesas].sort((a, b) => a.hasta - b.hasta).map((p) => { const n = metaReto(p.reto), sube = p.reto.tipo === 'puesto'; return { cara: quien(e, con, p.a).cara, a: p.a === 'amigo' ? breve(v.amigo, 'tu amigo') : p.a === 'rival' && R ? breve(R.id, 'tu rival') : deNombre(quien(e, con, p.a).nombre), t: enCorto(e, p.reto), va: sube ? (hoy.puntos ? `Vas ${mil(hoy.puesto)}` : 'Sin ranking') : n > 1 ? `${p.lleva} de ${n}` : 'Falta', queda: enSemanas(p, v.va), parte: sube ? entre((p.reto as { n: number }).n / hoy.puesto, 0, 1) : p.lleva / n, ...(p.a === 'rival' ? { apuesta: true } : {}) }; }),
    rival: R && r && { cara: foto(R.id, con), nombre: apellido(R.id), yo: r.yo, el: r.el, dice: rival(e) === R.id ? 'Tu rival, y te toca hoy' : k >= 0 ? `Se verían en ${DONDE_SE_VEN[k]}` : e.cuadro && !e.listo && v.marcas['rv-aqui'] === v.va ? 'Está en este torneo' : /^Tu rival/.test(r.dice) ? ETAPAS[etapaRival(v)] : APUESTA[r.dice] ?? r.dice },
    dice: dice ? { ...quien(e, con, 'entrenador'), t: dice } : undefined,
  };
}
const EMBLEMA = (e: Temporada) => { const to = torneo(e); return { dibujo: e.menor ? H.emblema('torneo') : img(to.id), tinte: tinte(to.id) }; }, CLUB = '--c1:#2fa45f;--c2:#0f4a32';
const corta = (r: string) => r.replace(' de final', '');
export const descansa = (e: Temporada) => Math.round(Math.min(100 - e.c!.energia, recupera(e.c!) * semanasDe(e.n) * 1.8));

export function vistaHoy(e: Temporada, con: Con): H.VistaHoy {
  const c = e.c!, v = vidaDe(e), to = torneo(e), sem = semanasDe(e.n), base = { ...vistaAbierto(e, con), cuando: v.paso ? `Semana ${principal(e).sem}. ${v.paso}` : cuando(e, principal(e).sem) }, id = rival(e), yo = mio(e), cansado = c.energia < 50 ? { t: `Estás cansado: energía ${Math.round(c.energia)}`, malo: true } : undefined;
  if (e.cuadro) {
    const q = aMedias(e)?.g.foto.marcador; if (q && id) return { ...base, cuando: `${corta(rondaDe(e))}, ${corto(to)}`, titulo: `Sigue con ${apellido(id)}`, lineas: [`Van ${[...q.cerrados.map((x) => x.games.join('-')), q.games.join('-')].join(', ')}, ${q.sacador ? `saca ${apellido(id)}` : 'sacas tú'}`, 'Vuelves al punto en que lo dejaste'], dibujo: `<span class="h-cara">${foto(id, con)}</span>`, tinte: tinte(to.id), boton: 'Seguir', otro: 'Que termine solo', opciones: [] };
    if (id && miPartida(e)) {
      const t = programa(e).get(miPartida(e)!), f = faltan(e), [a, b] = v.duelos[id] ?? [0, 0], k = climaRival(e);
      return { ...base, cuando: `${corto(to)}${t ? `, ${t.nombre[0].toLowerCase()}${t.nombre.slice(1)}${t.noche ? ' de noche' : ''}` : ''}`, titulo: `${corta(rondaDe(e))} con ${apellido(id)}`, lineas: [`${lugarDe(e, id)}. ${a + b ? `Entre ustedes: ${a}-${b}` : 'Nunca se han cruzado'}`, ...(to.cat === 'finales' ? [] : [`Si ganas aseguras ${mil(tablaDe(to)[f] ?? 0)} puntos y ${usd(premio(to, f))}`])], aviso: k ? { t: k.lazo } : cansado, dibujo: `<span class="h-cara">${foto(id, con)}</span>`, tinte: tinte(to.id), boton: 'Al partido', otro: 'Ver el cuadro', opciones: [] };
    }
    const llegue = e.hice[e.menor ? `ch${e.n}` : to.id], campeon = e.cuadro.at(-1)![0].g!, pts = e.ahora[e.menor ? `ch${e.n}` : to.id]?.[e.yo] ?? 0;
    return { ...base, ...EMBLEMA(e), titulo: !llegue ? `Ganó ${apellido(campeon)}` : campeon === e.yo ? 'Campeón' : `Llegaste a ${llegue.toLowerCase()}`, lineas: llegue ? [`${corto(to)}. Sumas ${cuantos(pts, 'punto', 'puntos')}`, `Vas ${yo.puntos ? mil(yo.puesto) : 'sin ranking'}${yo.sube ? `, ${yo.sube > 0 ? 'subes' : 'bajas'} ${mil(Math.abs(yo.sube))}` : ''}`] : [`${corto(to)} sin ti esta semana`], boton: e.n + 1 < SEMANAS.length ? 'Seguir' : 'Cerrar el año', otro: 'Ver el cuadro', opciones: [] };
  }
  const reto = retoDe(e), club = !reto && enElClub(e), clases = !c.lesion && (sinPlata(e) || c.plata < (v.va > 1 ? 25000 : 3000)), pone = clases && reto, O: Record<string, H.VistaOpcion> = {
    entrenar: { id: 'entrenar', icono: 'entrenar', t: 'Entrenar', detalle: 'Un ejercicio' }, descansar: { id: 'descansar', icono: 'descanso', t: 'Descansar', detalle: descansa(e) > 0 ? `+${descansa(e)} de energía` : 'Estás entero', segura: true },
    clases: { id: 'clases', icono: 'clases', t: 'Clases', detalle: usd(CLASES * Math.min(2, sem)), segura: true }, ...(reto ? { reto: { id: 'reto', icono: 'reto', cara: vistaReto(e, reto, con).cara, t: 'Te retan', detalle: reto.nombre.length > (pone ? 14 : 28) ? 'Mira de qué va' : reto.nombre } } : {}), ...(club ? { club: { id: 'club', icono: 'reto', t: 'Jugar', detalle: 'Un partido en el club' } } : {}),
  }, l = (...k: string[]) => k.filter((x) => O[x] && (x !== 'clases' || clases)).map((x) => O[x]);
  if (c.lesion) {
    const n = c.lesion.semanas, z = zonaDe(e); return { ...base, titulo: 'Recuperarte', lineas: [`${c.lesion.nombre}. ${n < 2 ? 'Es una semana' : `Son ${n} semanas`} y vuelves sano`, c.equipo.kine ? `${quien(e, con, 'kine').nombre} trabaja contigo todos los días` : 'Con kinesiólogo volverías antes'], dibujo: `<span class="h-cara">${quien(e, con, 'kine').cara}</span>`, tinte: CLUB, boton: n < 2 ? 'Pasar la semana' : 'Con calma', opciones: [
      ...(n > 1 && !c.lesion.apuro ? [{ id: 'apurar', icono: 'sube', t: 'Volver antes', detalle: `En ${cuantos(Math.ceil(n / 2), 'semana', 'semanas')}, con ${z.queda}`, segura: true } as H.VistaOpcion] : []), { id: 'suave', icono: 'entrenar', t: 'Practicar igual', detalle: `${EJERCICIO[z.id].nombre}, sin forzar` }] };
  }
  if (sinPlata(e)) return { ...base, titulo: 'Dar clases', lineas: ['No te alcanza para viajar a ningún torneo', `Esta semana ganas ${usd(CLASES * Math.min(2, sem))}`], aviso: { t: `${c.plata < 0 ? 'Debes' : 'Tienes'} ${usd(Math.abs(c.plata))}`, malo: true }, dibujo: H.emblema('clases'), tinte: CLUB, boton: 'Dar clases', opciones: l('entrenar', 'descansar', 'reto', 'club') };
  if (!clasifica(e)) return { ...base, titulo: enCasa(c) ? 'Te quedas en casa' : 'Semana sin torneo', lineas: enCasa(c) ? ['Lo dijiste, y se cumple'] : [`${corto(to)}: ${opciones(e).find((o) => o.donde === to.id && !o.menor)?.por.toLowerCase() ?? 'no te alcanza el ranking'}`, 'Buena semana para subir un golpe'], dibujo: H.emblema('entrenar'), tinte: CLUB, boton: 'Entrenar', opciones: l('descansar', 'clases', 'reto', 'club') };
  const o = opciones(e).find((x) => x.va && x.donde === e.donde && x.menor === e.menor), def = e.menor ? 0 : e.antes[to.id]?.[e.yo] ?? 0, varios = opciones(e).filter((x) => x.va).length > 1;
  return { ...base, ...EMBLEMA(e), titulo: corto(to), lineas: [e.menor ? `${PISO[to.sup]}. La misma semana de ${corto(POR[to.id])}` : `${CATEGORIA[to.cat]}, ${PISO[to.sup].toLowerCase()}`, ...(to.cat === 'finales' ? [] : [`${o?.viaje ? `Viaje ${usd(o.viaje.plata)}. ` : ''}Al campeón, ${usd(premioMayor(to))}`])], aviso: invitado(c) && !e.menor ? { t: 'Te invitó el torneo' } : cansado ?? (def ? { t: `Defiendes ${mil(def)} puntos` } : undefined), boton: 'Entrar', otro: varios ? 'Otros torneos' : undefined, opciones: l('entrenar', 'descansar', 'clases', 'reto', 'club') };
}
/** Según dónde te lesionaste: qué queda sentido si vuelves antes y qué se practica mientras tanto sin usar esa zona. */
const ZONA: { es: RegExp; estado: string; queda: string; id: IdEjercicio }[] = [{ es: /hombro/i, estado: 'hombro', queda: 'el hombro cargado', id: 'junta' }, { es: /muñeca/i, estado: 'muneca', queda: 'la muñeca sentida', id: 'junta' }, { es: /tobillo|rodilla|pie/i, estado: 'rodilla', queda: 'la rodilla hinchada', id: 'bolos' }, { es: /./, estado: 'espalda', queda: 'la espalda cargada', id: 'aros' }];
const zonaDe = (e: Temporada) => ZONA.find((z) => z.es.test(e.c!.lesion!.nombre))!;

/* ---------- El cierre de la semana ---------- */
/** Las puertas del ranking: lo que se abre al llegar a ese puesto. */
const PUERTAS: [hasta: number, t: string][] = [[1000, 'eres de los mil mejores'], [500, 'eres de los 500 mejores'], [320, 'entras a los Challenger'], [200, 'eres de los 200 mejores'], [104, 'entras directo a los Grand Slam'], [79, 'entras a los Masters 1000'], [55, 'entras a los ATP 500'], [32, 'eres cabeza de serie en los Grand Slam'], [20, 'eres de los 20 mejores'], [8, 'vas a las Finales de fin de año'], [1, 'eres el número uno del mundo']];
/** De todo lo que tienes a medias, lo que está más cerca de pasar. */
function leFalta(e: Temporada, a: H.VistaAbierto): H.VistaParte['falta'] {
  const yo = mio(e), l: (NonNullable<H.VistaParte['falta']> & { v: number })[] = [], quedan = (q: string) => (/^1 /.test(q) ? `Queda ${q}` : /^\d/.test(q) ? `Quedan ${q}` : q);
  if (!yo.puntos) l.push({ v: 0.9, icono: 'sube', t: 'Gana un partido y entras al ranking', d: 'Con el primero ya apareces en la lista' }); else { const p = PUERTAS.find(([n]) => n < yo.puesto); if (p) l.push({ v: p[0] / yo.puesto, icono: 'sube', t: p[0] === 1 ? 'Ser el número uno del mundo' : `Con el ${mil(p[0])} ${p[1]}`, d: yo.puesto - p[0] === 1 ? 'Te falta un puesto' : `Te faltan ${mil(yo.puesto - p[0])} puestos`, parte: p[0] / yo.puesto }); }
  if (a.meta && a.meta.parte < 1) l.push({ v: 0.12 + a.meta.parte, icono: 'meta', t: a.meta.t, d: `Tu meta del año. ${a.meta.va}`, parte: a.meta.parte }); for (const p of a.promesas ?? []) l.push({ v: /^Última/.test(p.queda) ? 2 : (p.apuesta ? 0.7 : 0.45) + p.parte / 2, icono: p.apuesta ? 'reto' : 'persona', t: p.t, d: `${p.apuesta ? `Tu apuesta con ${p.a}${/ tú \d/.test(a.rival?.dice ?? '') ? a.rival!.dice.replace('Apuesta', '') : ''}` : `Se lo prometiste a ${p.a}`}. ${quedan(p.queda)}`, parte: p.parte });
  const x = l.sort((p, q) => q.v - p.v)[0]; if (!x) return undefined; const { v: _, ...y } = x; return y;
}
const sumar = (o: Record<string, number>) => Object.values(o).reduce((s, x) => s + x, 0), enPlata = (n: number) => `${n < 0 ? '−' : '+'}${usd(Math.abs(n))}`;
export function vistaParte(e: Temporada, con: Con): H.VistaParte {
  const c = e.c!, p = c.parte!, yo = mio(e), neto = sumar(p.entra) - sumar(p.sale), en = p.energia[1] - p.energia[0], [de, a] = p.puesto ?? [yo.puesto + yo.sube, yo.puesto], hay = yo.puntos > 0, d = de - a, abre = hay ? PUERTAS.filter(([n]) => a <= n && de > n).pop() : undefined, notas = [...(abre ? [`Desde ahora ${abre[1]}.`] : []), ...p.notas.slice(abre ? -1 : -2)], h = vistaHoy({ ...e, c: { ...c, vida: { ...c.vida!, paso: undefined } } }, con), caro = Math.min(...(Object.keys(c.notas) as (keyof Atributos)[]).filter((k) => c.notas[k] < TOPE).map((k) => cuestaSubir(c, k))), fila = (t: string, o: Record<string, number>): [string, string][] => [[t, usd(sumar(o))], ...Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, n]): [string, string] => [k, usd(n)])];
  return {
    titulo: p.titulo, foto: foto(e.yo, con, d > 0 ? 'bien' : 'normal'), puesto: hay ? mil(yo.puesto) : 'Sin ranking', ...(hay ? { hasta: yo.puesto, ...(de < 2000 ? { desde: de } : {}) } : {}), sube: !hay ? undefined : de > 1999 ? { q: 'ranking', t: 'Entraste al ranking', bien: true } : d ? { q: 'ranking', t: `${d > 0 ? 'Subes' : 'Bajas'} ${mil(Math.abs(d))}`, bien: d > 0 } : { q: 'ranking', t: 'Sigues igual', bien: true },
    cambios: [...(p.xp ? [{ q: 'puntos', t: `+${cuantos(p.xp, 'punto', 'puntos')}`, bien: true } as Cambio] : []), ...(neto ? [{ q: 'plata', t: enPlata(neto), bien: neto > 0 } as Cambio] : []), ...(en ? [{ q: 'energia', t: `${signo(en)} energía`, bien: en > 0 } as Cambio] : [])], notas: notas.length || p.xp || neto || en ? notas : ['Todo sigue igual.'],
    falta: leFalta(e, h), viene: { dibujo: h.dibujo, tinte: h.tinte, cuando: `semana ${principal(e).sem}`, t: h.titulo, d: c.lesion ? `Vuelves en ${cuantos(c.lesion.semanas, 'semana', 'semanas')}` : h.aviso?.t ?? h.lineas[0], malo: h.aviso?.malo }, cuentas: { entra: fila('Entra', p.entra), sale: fila('Sale', p.sale), queda: `${c.plata < 0 ? 'Debes' : 'Te quedan'} ${usd(Math.abs(c.plata))}.` }, mejora: c.xp >= caro ? 'Mejorar un golpe' : undefined, boton: `Ir a la semana ${principal(e).sem}`,
  };
}
/** Una semana tranquila no merece pantalla: queda en una línea de Hoy. */
export function enUnaLinea(e: Temporada): string | undefined {
  const c = e.c!, p = c.parte!, [de, a] = p.puesto ?? [0, 0]; if (!p.hizo || p.hizo === 'torneo' || p.notas.length || p.semanas > 2 || c.plata < 0 || c.lesion || Math.abs(de - a) > 12 + de * 0.04) return undefined; const neto = sumar(p.entra) - sumar(p.sale), en = p.energia[1] - p.energia[0];
  return `${{ entrena: 'Entrenaste', descansa: 'Descansaste', clases: 'Diste clases' }[p.hizo]}: ${[p.hizo === 'entrena' && p.xp ? `+${cuantos(p.xp, 'punto', 'puntos')}` : p.hizo === 'descansa' && en > 0 ? `+${en} de energía` : '', neto ? enPlata(neto) : ''].filter(Boolean).join(', ') || 'todo tranquilo'}`;
}

/* ---------- Ejercicios, retos, tu gente ---------- */
export function vistaEjercicios(e: Temporada): H.VistaEjercicios & { repite?: { id: IdEjercicio; estrellas: number } } {
  const l = ofrecer(e), r = paraRepetir(l), n = entrenar(e.c!) * Math.min(2, semanasDe(e.n));
  return { ejercicios: l.map(tarjeta), sup: torneo(e).sup, equipo: { t: 'Que lo haga mi equipo', detalle: `+${cuantos(n, 'punto', 'puntos')}, sin jugar` }, ...(r ? { marca: { t: 'Repetir mi mejor marca', detalle: `${r.nombre}, ${cuantos(r.repetir, 'estrella', 'estrellas')}` }, repite: { id: r.id, estrellas: r.repetir } } : {}) };
}
export function vistaReto(e: Temporada, r: Reta, con: Pick<Con, 'cara'>): H.VistaReto {
  const p = r.de === 'nino' || r.de === 'entrenador' ? quien(e, con, r.quien, r.firma) : { cara: foto(r.rival, con), nombre: ficha(r.rival).nombre, cargo: r.de === 'amigo' ? 'Tu amigo del circuito' : r.de === 'idolo' ? 'Fue de los grandes' : lugarDe(e, r.rival) };
  return { ...p, texto: r.texto, regla: r.regla, cambios: r.cambios, ...(r.id === 'club' ? {} : { plazo: r.quedan > 1 ? 'Te espera esta semana y la próxima' : 'Es ahora o ya no', pasa: r.quedan > 1 ? undefined : 'Paso' }) };
}
export function vistaGente(e: Temporada, con: Pick<Con, 'cara'>): H.VistaGente[] {
  const v = vidaDe(e); return PERSONAS.map((p: Persona) => {
    if (p === 'rival' && !v.rival) return { id: p, conf: 50, cara: '', nombre: '', cargo: 'Tu rival', falta: 'Todavía nadie. Ya va a aparecer.' }; const q = quien(e, con, p, undefined, v.conf[p] >= 80 ? 'bien' : v.conf[p] < 40 ? 'mal' : 'normal'), r = v.recuerdos[p], n = r ? v.va - r.va : 0, [a, b] = (p === 'rival' && v.duelos[v.rival!.id]) || [0, 0];
    const d = TE_DA.find((x) => x[0] === p); return { ...q, id: p, conf: v.conf[p], ...(d ? { raya: RAYA[d[0]], da: { t: d[1], ya: cree(e.c!, d[0]) } } : {}), ...(p === 'amigo' ? { nombre: apellido(v.amigo) } : p === 'rival' ? { nombre: apellido(v.rival!.id), cargo: `Tu rival, van ${a}-${b}` } : {}), recuerdo: r && `“${r.t}” ${n ? `Hace ${cuantos(n, 'semana', 'semanas')}.` : 'Esta semana.'}` };
  });
}

/* ---------- Antes y después del partido ---------- */
/** La ficha con que sale a jugar el de hoy: si es tu rival, viene con lo que aprendió de la última vez. main.ts arma el partido con esta. */
export const enfrente = (e: Temporada) => fichaDuelo(ficha(rival(e)!), climaRival(e));
/** Cuando te toca tu rival va más gente. */
export const publicoDe = (e: Temporada, gente: number) => Math.max(gente, Math.min(0.97, gente + (climaRival(e)?.gente ?? 0)));
export type Modo = 'completo' | 'momentos' | 'simular';
/** Lo que se sabe antes de entrar. Se guarda para la nota. */
export interface Antes { id: string; chance: number; donde: string; plan?: Propuesta; modo: Modo; energia: number; animo: number; hinchas: number; xp: number; grande: boolean; /** Cuánto más largo que uno normal es el formato. */ entero?: number; /** Segundos que llevas en la cancha. */ seg?: number }
/** Lo que deja un partido jugado en la cancha. */
export interface Juego { stats: [Stats, Stats]; /** Solo los puntos que jugaste tú, sin los que pasaron solos. */ tuyos?: [Stats, Stats]; /** El golpe entrenado que más puntos te dio. */ luce?: { golpe: keyof Atributos; n: number }; /** Lo que duró en la cancha, en segundos. */ seg?: number; /** La dificultad que está elegida en Ajustes. */ nivel?: Nivel; /** Energía que costaron las elecciones entre momentos. */ gasto?: number; historia?: { caso: Caso; marca: string; cambio: number }[]; meta?: Meta; errores?: { derecha: number; reves: number } }
const planes = (e: Temporada, momentos: boolean) => { const c = e.c!, id = rival(e)!, to = torneo(e), q: Previa = { yo: fichaDeCarrera(ficha(e.yo), c), rival: enfrente(e), sup: to.sup, formato: { games: e.games, sets: e.sets }, momentos, puntos: largoMomentos(e), chance: chance(e, e.yo, id, to), mios: enCancha(c), energia: c.energia, ultimo: c.vida!.siempre }, l = proponer(q); return pensar(e) ? sinQuemar(l, climaRival(e)) : deSiempre(l, q); };
/** El plan se elige cuando el partido lo pide: tu rival, alguien que ya te ganó, uno mejor que tú o una final. En los demás sigues con el tuyo, y en el primero de todos se entra a jugar. */
const pensar = (e: Temporada) => { const id = rival(e)!; return !!vidaDe(e).ultimo && (!!climaRival(e) || (vidaDe(e).duelos[id]?.[1] ?? 0) > 0 || !faltan(e) || chance(e, e.yo, id, torneo(e)) < 0.42); };
export function antesDe(e: Temporada, modo: Modo, plan?: string): Antes {
  const c = e.c!, v = vidaDe(e), id = rival(e)!, to = torneo(e); return { id, chance: chance(e, e.yo, id, to), donde: `${corta(rondaDe(e))}, ${corto(to)}`, plan: modo === 'simular' ? undefined : planes(e, modo === 'momentos').find((x) => x.plan.id === plan), modo, energia: c.energia, animo: v.animo, hinchas: v.conf.hinchas, xp: c.xp, grande: GRANDES.includes(to.cat), entero: entero(e, modo) };
}
/** Lo que hay que cuidar del rival. Lo flojo ya lo dice el plan. Siempre es verdad: sale de sus notas. */
const PISTA: Record<Exclude<keyof Atributos, 'slice' | 'toque'>, [mucho: string, masQueTu: string]> = {
  derecha: ['Su derecha hace mucho daño', 'Su derecha es mejor que la tuya'], reves: ['El revés le sale solo', 'Su revés es mejor que el tuyo'], saque: ['Saca muy fuerte', 'Saca mejor que tú'], resto: ['Devuelve casi todos los saques', 'Devuelve mejor que tú'], volea: ['En la red casi no falla', 'En la red es mejor que tú'],
  piernas: ['Llega a todas', 'Corre más que tú'], fondo: ['Aguanta los puntos largos', 'Tiene más aire que tú'], mente: ['En los puntos grandes juega mejor', 'Tiene la cabeza más fría que tú'],
};
export function pistasDe(e: Temporada, id: string): H.VistaPista[] {
  const n = notasDe(ficha(id)), m = enCancha(e.c!), l = Object.keys(PISTA) as (keyof typeof PISTA)[], media = l.reduce((s, k) => s + n[k], 0) / l.length, va = (k: keyof typeof PISTA) => (k === 'volea' ? ficha(id).estilo.red * 1.3 : PESA[k]) * (n[k] - media + 6 + (n[k] - m[k]) * 0.5), g = l.sort((a, b) => va(b) - va(a))[0], k = climaRival(e)?.pista, en = Math.round(e.c!.energia);
  return [...(en < 50 ? [{ t: `Vienes cansado: energía ${en}`, bien: false }] : []), k ?? (n[g] > 80 ? { t: PISTA[g][0], bien: false } : n[g] - m[g] > 3 ? { t: PISTA[g][1], bien: false } : { t: 'No te supera en nada', bien: true })];
}
/** Segundos de un partido, contando pausas: 13,5 por punto. Después de jugar uno manda lo que te demoras tú. */
const POR_PUNTO = 13.5, entero = (e: Temporada, m: Modo) => (m === 'momentos' ? largoMomentos(e) / 11 : (e.games < 5 ? 1 : 1.38) * (e.sets < 2 ? 1 : 2.5)), dura = (e: Temporada, m: 'momentos' | 'completo') => cuantos(minutosDe(e, m, (m === 'momentos' ? 14 : 45) * entero(e, m) * POR_PUNTO, entero(e, m)), 'minuto', 'minutos');
export function vistaPrevia(e: Temporada, con: Con, modo: Modo): H.VistaPrevia {
  const c = e.c!, v = vidaDe(e), id = rival(e)!, f = ficha(id), to = torneo(e), fila = ranking(e).find((x) => x.id === id), A = planes(e, false), B = planes(e, true), edad = REAL[id] && REAL[id].edad + e.ano - 2027, profe = quien(e, con, 'entrenador'), q = new Meta(A[0].plan, A[0].de, true); q.cumplida = true;
  return {
    titulo: `${v.ultimo || e.historia.length ? corta(rondaDe(e)) : 'Tu primer partido'}, ${corto(to)}`, sup: to.sup, zurdo: f.zurdo, foto: foto(id, con), bandera: con.bandera(id), nombre: f.nombre, datos: [fila?.puntos ? `Va ${mil(fila.puesto)}` : 'Sin ranking', f.zurdo ? 'Zurdo' : f.reves === 1 ? 'Revés a una mano' : 'Diestro', edad ? `${edad} años` : `${f.altura.toFixed(2).replace('.', ',')} m`],
    lazo: climaRival(e)?.lazo, entre: v.duelos[id], pistas: pistasDe(e, id), planes: A.map((p) => ({ id: p.plan.id, t: p.plan.t, meta: { completo: conPunto(p.meta), momentos: conPunto(B.find((x) => x.plan.id === p.plan.id)?.meta ?? p.meta) }, dice: p.repite && !pensar(e) ? ['Sigue con lo tuyo.', 'Con tu plan de siempre alcanza.', 'Este no tiene misterio: lo de siempre.'][(v.va + e.cuadro!.length) % 3] : p.dice })), fijo: !pensar(e), plan: A[0].plan.id, de: { cara: profe.cara, nombre: profe.nombre }, premio: contar(c, q.premio(GRANDES.includes(to.cat))),
    modos: [{ id: 'momentos', t: 'Los momentos', detalle: `${dura(e, 'momentos')}, +${cuantos(porJugar(to.cat), 'punto', 'puntos')}`, boton: 'Jugar' }, { id: 'completo', t: 'Completo', detalle: `${dura(e, 'completo')}, +${porJugar(to.cat) + 1} puntos`, boton: 'Jugar' }, { id: 'simular', t: 'Simular', detalle: 'Sin jugar', boton: 'Simular', solo: true }], modo,
  };
}
/** Los números grandes, con su punto. */
const conPunto = (t: string) => t.replace(/\d{4,}/g, (n) => mil(+n));
export const vistaNota = (e: Temporada, a: Antes, con: Pick<Con, 'cara'>, j?: Juego): H.VistaNota => conVoz(e, con, laNota(e, a, j));
function laNota(e: Temporada, a: Antes, j?: Juego): Mudo<H.VistaNota> {
  const c = e.c!, v = vidaDe(e), u = v.ultimo!, tuyos = j?.tuyos ?? j?.stats, rapido = tuyos?.[0].rapido ?? 0, marca = v.hechos.rapido ?? 0, m = j?.meta, xp = c.xp - a.xp, sigue = !!miPartida(e), n = nota({ gane: u.gane, sets: setsDe(u.marcador, u.gane), chance: a.chance, rival: apellido(a.id), stats: tuyos, historia: j?.historia, errores: j?.errores, notas: c.notas, suyas: notasDe(ficha(a.id)), luce: j?.luce, record: marca && rapido > marca + 1 ? rapido : undefined, dichas: v.dichas, pedido: v.pide?.[0] });
  v.dichas = n.razones.map((r) => r.id); v.hechos.rapido = Math.max(marca, rapido); v.pide = n.entrena && [n.entrena, v.va]; const en = Math.round(c.energia - a.energia), an = Math.round(v.animo - a.animo);
  return {
    titulo: u.gane ? `Le ganaste a ${apellido(a.id)}` : `Perdiste con ${apellido(a.id)}`, marcador: setsDe(u.marcador, u.gane).map((s) => s.join('-')).join(', '), detalle: a.donde, nota: n.n, razones: n.razones.map((r) => ({ t: conPunto(r.texto), bien: r.bien })),
    meta: m && { t: conPunto(m.texto), va: `${mil(m.lleva)} de ${mil(m.de)}`, cumplida: m.cumplida, cambios: contar(c, m.premio(a.grande)) }, dice: { de: 'entrenador', animo: u.gane ? 'bien' : 'normal', t: `${n.porque}.${n.entrena ? ` ${pideEntrenar(n.entrena, sigue, v.va + e.cuadro!.length)}` : ''}` },
    cambios: [...(xp > 0 ? [{ q: 'puntos', t: `${signo(xp)} ${xp === 1 ? 'punto' : 'puntos'}`, bien: true } as Cambio] : []), ...(sigue && en ? [{ q: 'energia', t: `${signo(en)} energía`, bien: en > 0 } as Cambio] : []), ...(sigue && an ? [{ q: 'animo', t: `${signo(an)} ánimo`, bien: an > 0 } as Cambio] : [])],
  };
}
export function vistaDiario(e: Temporada, r: { ano: number; sem: number; t: string; baja: string }, con: Pick<Con, 'cara'>): H.VistaDiario {
  const to = torneo(e), k = e.menor ? `ch${e.n}` : to.id, yo = mio(e); return { titulo: `${corto(to)}, el lunes`, fecha: `Semana ${r.sem} de ${r.ano}`, titular: r.t, baja: r.baja, foto: foto(e.yo, con), ...(e.menor ? {} : { dibujo: img(to.id) }), tinte: tinte(to.id), datos: [{ t: 'Llegaste a', d: e.hice[k] ?? 'Nada' }, { t: 'Ranking', d: yo.puntos ? `${mil(yo.puesto)}${yo.sube ? `, ${yo.sube > 0 ? 'subes' : 'bajas'} ${mil(Math.abs(yo.sube))}` : ''}` : 'Sin ranking' }, { t: 'Puntos', d: `+${mil(e.ahora[k]?.[e.yo] ?? 0)}` }, { t: 'Premio', d: usd(e.c!.parte?.entra.Premios ?? 0) }] };
}

/* ---------- El orden de una semana ---------- */
/** Lo que ui.ts agrega a Con para la Carrera. */
export interface Canchas { /** Abre la cancha con new Entreno(...). Con otra se sigue con el mismo, desde cero. Al terminar: terminarEjercicio(...). */ entrenar(id: IdEjercicio, otra?: Entreno): void; /** Abre la cancha con armarReto(...). Al terminar: terminarReto(...). */ retar(r: Reta): void; /** La tabla de números del último partido. */ numeros?(): void }
export interface ConHoy extends Con, Canchas { /** Vuelve a pintar la temporada entera. */ otra(): void; /** Abre otra pestaña. */ ir(h: 'anio' | 'cuadro' | 'yo'): void }
/** Quién dice la frase de una pantalla guardada. La cara se busca al pintarla. */
interface Habla { de?: Quien; firma?: string; /** Un jugador, con su foto. */ id?: string; animo?: Animo; nombre?: string; t: string }
type Mudo<T> = Omit<T, 'dice'> & { dice?: Habla };
const conVoz = <T extends { dice?: H.VistaDicho }>(e: Temporada, con: Pick<Con, 'cara'>, { dice: d, ...v }: Mudo<T>) => { const q = d && (d.id ? { cara: foto(d.id, con, d.animo), nombre: ficha(d.id).nombre } : quien(e, con, d.de ?? 'entrenador', d.firma, d.animo)); return { ...v, ...(d && q ? { dice: { cara: q.cara, nombre: d.nombre ?? q.nombre, t: d.t } } : {}) } as T; };
/** Las pantallas que esperan después de un partido, un ejercicio o un reto. Van guardadas con la carrera: si cierras el juego, al volver siguen ahí. paga es lo que se cobra al tocar Seguir. previa lleva derecho al partido que viene. */
type Espera = { q: 'nota'; v: Mudo<H.VistaNota>; jugado: boolean } | { q: 'carta'; titulo: string } | { q: 'diario'; r: Recorte } | { q: 'logro'; v: Mudo<H.VistaLogro>; paga?: [id: IdEjercicio, estrellas: number] } | { q: 'previa' };
const cola = (e: Temporada) => (vidaDe(e).espera ??= []) as Espera[], espera = (e: Temporada, ...l: Espera[]) => { cola(e).push(...l); };
/** De que partido es lo guardado: jugador, semana, ronda, rival y el azar de la temporada, que no cambia mientras el partido espera. */
const cual = (e: Temporada) => `${e.yo} ${e.ano} ${e.n} ${e.cuadro?.length} ${rival(e)} ${e.semilla}`, aMedias = (e: Temporada) => (e.c && miPartida(e) ? dejado<Antes>(cual(e)) : undefined);
/** Si el partido de ahora quedó a medias: el botón verde dice Seguir en vez de Jugar. */
export const quedo = (e: Temporada) => !!aMedias(e);
let elegida: Antes | undefined, verGente = false;
/** Lo que se eligió en la previa, para que main.ts arme el partido. */
export const jugada = () => elegida;
/** Se propone el último modo que usaste, menos simular cuando el partido vale: una final, un torneo grande o tu rival. */
const MODO = 'setpoint-modo', ultimoModo = (e: Temporada): Modo => { let m: Modo | null = null; try { m = localStorage.getItem(MODO) as Modo | null; } catch { } return m && (m !== 'simular' || !(climaRival(e) || !faltan(e) || GRANDES.includes(torneo(e).cat))) ? m : 'momentos'; }, recuerdaModo = (m: Modo) => { try { localStorage.setItem(MODO, m); } catch { } };

/** Una carta abierta, con su respuesta, en la caja que sea. */
function conversar(e: Temporada, caja: () => HTMLElement, con: ConHoy, sigue: () => void) {
  const pasa = () => { suelta(e); guardarTemporada(e); sigue(); };
  H.pintarCarta(caja(), vistaCarta(e, con), (i) => { const r = contestar(e, i, con); guardarTemporada(e); H.pintarRespuesta(caja(), r, sigue); }, pasa);
}
/** Si hay algo esperando, lo pinta y devuelve true. Va al principio de pintarTemporada, después de la copa. */
export function pintarPendiente(m: HTMLElement, e: Temporada, con: ConHoy): boolean {
  const l = cola(e), x = l[0]; if (!x) return false; const pasa = () => { if (l[0] === x) l.shift(); guardarTemporada(e); }, sigue = () => { pasa(); con.otra(); }, a = { volver: sigue, seguir: sigue };
  if (x.q === 'nota') H.pintarNota(m, conVoz(e, con, x.v), { ...a, otro: x.jugado ? con.numeros : undefined });
  else if (x.q === 'carta') { if (!cartaAbierta(e)) { pasa(); return pintarPendiente(m, e, con); } conversar(e, () => H.enHoja(m, x.titulo, sigue), con, sigue); }
  else if (x.q === 'diario') H.pintarDiario(m, vistaDiario(e, x.r, con), a);
  else if (x.q === 'logro') {
    const p = x.paga, q = p && vuelta?.id === p[0] ? vuelta : undefined, cobra = () => { pasa(); if (p) { vuelta = undefined; premiar(e, ...p); quedarse(e, 'entrena'); } con.otra(); };
    H.pintarLogro(m, { ...conVoz(e, con, x.v), ...(q ? { otra: 'Otra vez' } : {}) }, { volver: cobra, seguir: cobra, otro: q && q.logrado.estrellas < 3 ? () => con.entrenar(q.id, q) : undefined });
  } else { pasa(); if (!miPartida(e)) return pintarPendiente(m, e, con); previa(m, e, con); }
  return true;
}
/** Si avanzas desde otra pestaña con una carta sin contestar, es lo mismo que "Ahora no". Así nadie te habla de algo que ya pasó. */
const suelta = (e: Temporada) => { vidaDe(e).carta = undefined; };
/** La semana sin torneo se juega y se cierra de una vez: lo que sigue es el parte. */
export function quedarse(e: Temporada, hace: Hace) { suelta(e); vidaDe(e).paso = undefined; empezar(e, false, hace); alDia(e); pasar(e); guardarTemporada(e); }
/** El cierre de la semana. Devuelve false si fue tan tranquila que basta una línea en Hoy. */
export function pintarCierreSemana(m: HTMLElement, e: Temporada, con: ConHoy): boolean {
  const c = e.c!, l = (alDia(e), acomodar(e), enUnaLinea(e)), listo = () => { c.parte = undefined; guardarTemporada(e); }; if (l) { vidaDe(e).paso = l; listo(); return false; }
  const sigue = () => { listo(); con.otra(); }; H.pintarParte(m, vistaParte(e, con), { volver: con.volver, seguir: sigue, mejorar: () => { listo(); con.ir('yo'); } }); return true;
}
/** Saltarse semanas desde el calendario: la carta abierta queda en "Ahora no" y lo demás corre igual que si las jugaras. Falta guardar la temporada. */
export function saltar(e: Temporada, hasta: number) { suelta(e); alDia(e); adelantar(e, hasta, (x) => { alDia(x); suelta(x); if (x.listo) publicar(x, mundo(x)); }); alDia(e); }
/** Entra al torneo elegido. Devuelve true si alguien quiere hablar al llegar. */
export function entrar(e: Temporada) { suelta(e); vidaDe(e).paso = undefined; empezar(e, true); alDia(e); const h = sacar(e, 'llegada'); guardarTemporada(e); return h; }

/** Una carrera recién creada parte en la cancha: la gente habla después del primer partido, y la meta del año viene después del primer torneo. */
const estrena = (e: Temporada) => { const v = vidaDe(e); return !e.cuadro && !v.va && !v.ultimo && !e.historia.length && !e.c!.lesion && clasifica(e); };
/** Todo lo que va dentro de la pestaña Hoy. */
export function pintarSemana(m: HTMLElement, caja: HTMLElement, e: Temporada, con: ConHoy) {
  const v = vidaDe(e), otra = () => pintarSemana(m, caja, e, con), g = m.querySelector<HTMLElement>('#hgente'); if (aMedias(e)?.g.foto.marcador.ganador !== undefined) { soltarPartido(e); con.otra(); return; } alDia(e);
  if (estrena(e)) { empezar(e, true); alDia(e); v.hechos['hoy-antes'] = v.va * 100 + e.cuadro!.length; guardarTemporada(e); if (miPartida(e)) previa(m, e, con); else con.otra(); return; }
  if (g) { g.setAttribute('aria-pressed', `${verGente}`); g.onclick = () => { verGente = !verGente; otra(); }; } if (verGente && g) { H.pintarGente(caja, vistaGente(e, con)); return; }
  const a = v.avisos[0]; if (a) { H.pintarRespuesta(caja, vistaAviso(e, a, con), () => { v.avisos.shift(); guardarTemporada(e); otra(); }); return; }
  if (!e.cuadro && tocaMeta(e)) { const l = ofrecerMetas(e); H.pintarMetas(m, vistaMetas(e, l), { volver: con.volver, alElegir: (i) => { ponerMeta(e, l[i]); guardarTemporada(e); con.otra(); }, alPasar: () => { ponerMeta(e); guardarTemporada(e); con.otra(); } }); return; }
  if (cartaAbierta(e) || (!e.cuadro && sacar(e, e.n || !e.historia.length ? 'semana' : 'pretemporada'))) { guardarTemporada(e); conversar(e, () => caja, con, con.otra); return; }
  H.pintarHoy(caja, vistaHoy(e, con), {
    alIr: () => avanzar(m, e, con), alOtro: () => { const x = aMedias(e); if (x) con.barrer(() => { soltarPartido(e); con.otra(); }); else con.ir(e.cuadro ? 'cuadro' : 'anio'); },
    alOpcion: (id) => { if (id === 'entrenar') ejercicios(m, e, con); else if (id === 'suave') con.entrenar(zonaDe(e).id); else if (id === 'apurar') sanar(e, con, true); else if (id === 'reto' || id === 'club') { const r = id === 'club' ? enElClub(e)! : retoDe(e)!; H.pintarReto(caja, vistaReto(e, r, con), { alAceptar: () => con.retar(r), alPasar: () => { if (r.quedan < 2 && id === 'reto') { cerrarReto(e, r); guardarTemporada(e); } otra(); } }); } else pasaSemana(e, id === 'clases' ? 'clases' : 'descansa', con); },
  });
}
const pasaSemana = (e: Temporada, h: Hace, con: ConHoy) => con.barrer(() => { quedarse(e, h); con.otra(); });
/** La lesión se pasa de una vez, sin tocar el botón semana por semana. Apurado es la mitad del tiempo, pero vuelves con la zona sentida. */
function sanar(e: Temporada, con: ConHoy, apurado = false) {
  const l = e.c!.lesion!; if (apurado) { ponerEstado(vidaDe(e), zonaDe(e).estado, 6); l.semanas = Math.ceil(l.semanas / 2); l.apuro = true; } con.barrer(() => { for (let k = 0; e.c!.lesion && !e.fin && k < 14; k++) quedarse(e, 'descansa'); con.otra(); });
}
/** Los tres ejercicios de la semana. */
function ejercicios(m: HTMLElement, e: Temporada, con: ConHoy) {
  con.barrer(() => { const x = vistaEjercicios(e); H.pintarEjercicios(m, x, { volver: con.otra, alElegir: (id) => con.entrenar(id as IdEjercicio), alEquipo: () => pasaSemana(e, 'entrena', con), alMarca: x.repite && (() => { const { id, estrellas } = x.repite!; con.barrer(() => { repetirMarca(e, id, estrellas); con.otra(); }); }) }); });
}
/** Lo que hace el botón verde, en Hoy y en el encabezado de las otras pestañas. */
export function avanzar(m: HTMLElement, e: Temporada, con: ConHoy) {
  if (e.cuadro) { const x = aMedias(e); if (x) { elegida = x.a; con.jugar(); } else if (miPartida(e)) abrirPrevia(m, e, con); else con.barrer(() => { suelta(e); alDia(e); pasar(e); guardarTemporada(e); con.otra(); }); return; }
  if (e.c!.lesion) sanar(e, con); else if (sinPlata(e)) pasaSemana(e, 'clases', con); else if (!clasifica(e)) ejercicios(m, e, con); else con.barrer(() => { if (entrar(e)) con.otra(); else con.ir('cuadro'); });
}
/** El botón "Tu gente" del encabezado. Aparece con la primera carta. */
export const botonHoy = (e: Temporada, con: Pick<Con, 'cara'>) => { const v = vidaDe(e); return v.ultimaCarta < 0 ? '' : H.botonGente((['entrenador', 'casa', v.rival ? 'rival' : 'amigo'] as Persona[]).map((p) => quien(e, con, p).cara)); };
/** El que quedo a medias termina solo, desde el punto en que lo dejaste. */
function soltarPartido(e: Temporada) { const { g, a } = aMedias(e)!, m = acabarSolo(g, fichaDeCarrera(ficha(e.yo), e.c!), enfrente(e), torneo(e).sup, a.chance, () => azarVida(vidaDe(e))), gane = m.ganador === 0; suelta(e); anotar(e, gane, m.cerrados.map((x) => (gane ? x.games : [...x.games].reverse()).join('-')).join(', '), true); despues(e, a); }
/** Simula el partido de ahora. callado: desde el cuadro, sin nota. */
export function simularAhora(e: Temporada, callado = false) { if (aMedias(e)) { soltarPartido(e); return; } suelta(e); const a = antesDe(e, 'simular'); vidaDe(e).plan = undefined; simular(e); despues(e, a, undefined, callado); }
/** La ficha del rival, los planes y el modo. Antes, si alguien tiene algo que decir, lo dice una sola vez. */
export const abrirPrevia = (m: HTMLElement, e: Temporada, con: ConHoy) => { con.barrer(() => previa(m, e, con)); };
function previa(m: HTMLElement, e: Temporada, con: ConHoy) {
  const v = vidaDe(e), k = v.va * 100 + e.cuadro!.length, ficha = () => H.pintarPrevia(m, vistaPrevia(e, con, ultimoModo(e)), { volver: con.otra, alJugar: (plan, q) => {
    const modo = q as Modo, a = antesDe(e, modo, plan); recuerdaModo(modo); v.plan = a.plan?.plan.id; if (a.plan) v.siempre = a.plan.plan.id; elegida = a; if (modo === 'simular') con.barrer(() => { simularAhora(e); con.otra(); }); else { guardarTemporada(e); con.jugar(); } } });
  alDia(e); if (v.hechos['hoy-antes'] !== k) { v.hechos['hoy-antes'] = k; const h = sacar(e, 'antes'); guardarTemporada(e); if (h) { conversar(e, () => H.enHoja(m, 'Antes del partido', con.otra), con, ficha); return; } } ficha();
}
/** Se llama con el partido ya anotado. Cobra el plan y deja en fila la nota, la prensa o alguien que habla y, si terminó el torneo, el diario; si sigues adentro, la ficha del próximo rival. callado es para simular desde el cuadro: solo queda el diario. */
export function despues(e: Temporada, a: Antes, j?: Juego, callado = false) {
  const c = e.c!, v = vidaDe(e), dentro = !!e.cuadro && !e.listo, u = v.ultimo; if (j && u) { acomodarMano(e, j.nivel ?? 'medio', u.gane, a.chance, setsDe(u.marcador, u.gane).reduce<[number, number]>((s, x) => [s[0] + x[0], s[1] + x[1]], [0, 0])); if (j.seg && a.modo !== 'simular') anotarMinutos(e, a.modo, j.seg, a.entero); } if (j && a.modo === 'completo') aplicar(c, { xp: 1 }, dentro); if (j?.gasto) aplicar(c, { energia: -j.gasto }, dentro); if (j?.meta?.cumplida) aplicar(c, j.meta.premio(a.grande), dentro); alDia(e); if (!callado) espera(e, { q: 'nota', v: laNota(e, a, j), jugado: !!j });
  const suyo = !callado && v.rival?.id === a.id && sacar(e, 'despues'), id = callado || suyo ? undefined : tocaPrensa(e, mundo(e)); if (id) abrirPrensa(e, id); else if (!callado && !suyo) sacar(e, 'despues');
  if (v.carta && !callado) espera(e, { q: 'carta', titulo: id ? 'Sala de prensa' : 'Después del partido' });
  const r = e.listo ? publicar(e, mundo(e)) : undefined; if (r) espera(e, { q: 'diario', r }); else if (!callado && miPartida(e)) espera(e, { q: 'previa' }); elegida = undefined; olvidar(); guardarTemporada(e);
}
/** El logro, dicho por tu entrenador. */
const delProfe = (l: ReturnType<typeof logro>): Mudo<H.VistaLogro> => ({ ...l, dice: { de: 'entrenador', animo: l.estrellas > 1 ? 'bien' : l.estrellas ? 'normal' : 'mal', ...l.dice } });
let vuelta: Entreno | undefined;
/** Terminaste una vuelta de un ejercicio. Se cobra al tocar Seguir, aunque cierres el juego entremedio. "Otra vez" no cuesta nada: vale tu mejor vuelta, y no se pierde si te sales a la mitad de la siguiente. */
export function terminarEjercicio(e: Temporada, q: Entreno) {
  const l = cola(e), i = l.findIndex((y) => y.q === 'logro' && y.paga), x: Espera = { q: 'logro', v: delProfe(logro(e, q.id, ...q.resultado)), paga: [q.id, q.logrado.estrellas] }; vuelta = q; if (i < 0) l.push(x); else l[i] = x; guardarTemporada(e);
}
/** Repite tu mejor marca sin jugar. */
function repetirMarca(e: Temporada, id: IdEjercicio, estrellas: number) { const l = logro(e, id, estrellas); premiar(e, id, estrellas, true); espera(e, { q: 'logro', v: delProfe(l) }); quedarse(e, 'entrena'); }
/** Terminó un reto. detalle: "Ganaste 7 a 4". */
export function terminarReto(e: Temporada, r: Reta, gane: boolean, detalle: string) {
  const x = cerrarReto(e, r, gane), p = vistaReto(e, r, { cara: () => '' }); espera(e, { q: 'logro', v: { titulo: r.nombre, detalle, cambios: x.cambios, dice: { ...(r.de === 'nino' || r.de === 'entrenador' ? { de: r.quien, firma: r.firma } : { id: r.rival }), nombre: deNombre(p.nombre), t: x.dice } } }); quedarse(e, 'entrena');
}

/* ---------- Dentro de la cancha ---------- */
/** main.ts la crea junto con el partido, le pasa cada suceso y la llama una vez por cuadro. */
export class EnCancha {
  readonly meta?: Meta; /** Tu entrenador te está hablando en el cambio de lado: el partido espera, máximo 6 segundos. */ espera = false;
  private de: string; private charla?: Charla; private dice?: Conversacion; private n = 0; private abierta?: unknown; private cierra?: () => void; private reloj = 0; private tapa = 0; private seg: number; private con: Pick<Con, 'cara'>; private finos: (keyof Atributos)[]; private dio: Partial<Record<keyof Atributos, number>> = {}; private mio = { golpe: '', saca: false };
  constructor(readonly e: Temporada, readonly p: Partido, readonly a: Antes, con: Pick<Con, 'cara'>) {
    this.con = con; this.seg = a.seg ?? 0; this.finos = afinados(e.c); H.limpiarCancha(); llegar(p, { energia: a.energia, estados: vidaDe(e).estados.map((x) => x.id), lesion: !!e.c!.lesion });
    if (a.plan) { this.meta = new Meta(a.plan.plan, a.plan.de, a.plan.entrenador, a.plan.por); this.charla = new Charla(p, this.meta.oido); }
    this.de = cual(e); const x = dejado(this.de); if (x) volver(p, x.g, this.meta, this.charla);
  }
  /** Devuelve [título, detalle] cuando hay algo que avisar. En un punto, va debajo de cómo terminó. */
  oye(s: Suceso): [string, string] | undefined {
    this.a.seg = this.seg; const t = this.meta?.oye(this.p, s); if (s.tipo === 'turno') { this.charla?.vencer(); dejar(this.de, this.a, this.p, false, this.meta, this.charla); } else if (s.tipo === 'fallo' && s.fallo.tipo === 'punto') dejar(this.de, this.a, this.p, true, this.meta, this.charla); if (s.tipo === 'fallo' || s.tipo === 'pide') H.callarMomento(); if (s.tipo === 'fin') H.limpiarCancha();
    if (s.tipo === 'cambio' && !(this.p instanceof Momentos) && (this.dice = this.charla?.cambio())) { this.espera = true; this.tapa = 0.8; }
    if (s.tipo === 'turno') this.mio.golpe = ''; else if (s.tipo === 'golpe' && !s.quien) this.mio = { golpe: this.p.j[0].golpe ?? '', saca: s.saque };
    const p = this.p, l = this.finos.length && s.tipo === 'fallo' && s.fallo.tipo === 'punto' && !s.fallo.para && this.mio.golpe ? sirvieron(this.finos, { ...this.mio, golpes: p.golpes, resta: p.punto.sacador === 1, grande: p.tension > 0.6 }) : [], primera = s.tipo === 'fallo' && !/^(Game|Set|Partido) /.test(s.detalle) ? l.find((k) => !this.dio[k]) : undefined; for (const k of l) if (this.dio[k] || primera === k) this.dio[k] = (this.dio[k] ?? 0) + 1;
    return t ? ['Meta cumplida', t.replace(/^Meta cumplida: ./, (x) => x.at(-1)!.toUpperCase())] : primera && [LUCE[primera], ''];
  }
  /** Lo que te dice tu entrenador, cuando ya pasó la cortina. */
  private habla(c: Conversacion) { this.dice = undefined; H.ponerEleccion({ titulo: c.dice, cara: quien(this.e, this.con, 'entrenador').cara, opciones: c.opciones, seg: c.segundos }, (id, toco) => { this.espera = false; this.charla!.responde(toco ? id : undefined); }); }
  /** ritmo es la velocidad del juego. */
  cuadro(dt: number, ritmo = 1) {
    this.seg += dt; const m = this.meta, p = this.p; if (m) H.ponerMarca({ t: m.plan.t, lleva: m.lleva, de: m.de, cumplida: m.cumplida }); if (this.dice && (this.tapa -= dt) <= 0) this.habla(this.dice); if (!(p instanceof Momentos)) { if (this.reloj < 2.6 && (this.reloj += dt) >= 2.6 && !this.a.seg) { const x = comoVienes(this.e.c); if (x) H.ponerMomento(x); } return; }
    if (p.momento.n !== this.n) { this.reloj = this.n ? p.quieta / ritmo + 0.3 : 2.6; this.n = p.momento.n; } if (this.reloj > 0 && (this.reloj -= dt) <= 0) H.ponerMomento(p.momento.n === 1 ? { ...p.momento, ...comoVienes(this.e.c) } : p.momento);
    if (p.eleccion !== this.abierta) { this.abierta = p.eleccion; this.cierra?.(); this.cierra = undefined; if (p.eleccion) this.cierra = H.ponerEleccion({ ...p.eleccion, seg: Math.max(1.5, (p.faltaPausa - 0.5) / ritmo) }, (id, toco) => { if (toco) p.escoger(id); }); }
  }
  /** Lo que pide despues(). */
  juego(): Juego { const p = this.p, dio = (Object.entries(this.dio) as [keyof Atributos, number][]).sort((a, b) => b[1] - a[1])[0]; this.meta?.cerrar(p.stats[0].puntos + p.stats[1].puntos); return { seg: this.seg, tuyos: p.stats, luce: dio && { golpe: dio[0], n: dio[1] }, gasto: p instanceof Momentos ? p.gasto : undefined, stats: p instanceof Momentos ? p.total : p.stats, historia: p instanceof Momentos ? p.historia : undefined, meta: this.meta, errores: this.meta?.oido.errores }; }
}
export type { Momento };
