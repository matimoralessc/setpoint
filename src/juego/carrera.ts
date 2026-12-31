import { ATR, HABILIDAD, NOMBRE_ATR, type Atributos, type Habilidad } from './atributos';
import { cumplio, ofertas, type Contrato, type Ramo } from './auspicios';
import type { Torneo } from './calendario';
import { RAQUETA } from './equipo';
import { RETIRADOS } from './inscritos';
import { ficha, type Ficha } from './jugadores';
import { nivelBase } from './nivel';
import { COMISION, PARTIDA, ROL, ROLES, sueldos, viajan, type Equipo, type Rol } from './personal';
import { premioMinimo, usd, viaje, zonaDe, type Zona } from './plata';
import { REAL } from './puntos';
import { armarRaqueta, cuerdaDe, GOLPES, MANO, RAQUETAS } from './tienda';
import { ESTADOS } from './vida/estados';
import { anoVida, cree, enCasa, golpesVida, nuevaVida, semanaVida, type Vida } from './vida/vida';

export type Hace = 'entrena' | 'descansa' | 'clases';
export type Cuentas = Record<string, number>;
export interface Parte { titulo: string; semanas: number; entra: Cuentas; sale: Cuentas; energia: [antes: number, ahora: number]; xp: number; notas: string[]; /** Tu puesto antes y ahora. */ puesto?: [antes: number, ahora: number]; /** Sin esto fueron semanas de cosas distintas. */ hizo?: Hace | 'torneo' }
export interface Carrera {
  quien: string; notas: Atributos; xp: number; edad: number; base: Atributos; techo: Atributos; energia: number; plata: number; zona: Zona; equipo: Equipo;
  raqueta: { id: string; nivel: number }; cuerda: { tipo: string; kilos: number; siempre: boolean }; compras: string[]; golpes: string[]; ejecutiva: boolean;
  contratos: Contrato[]; ofertas: Contrato[]; fama: number; peso: number; torneos: number; partidos: number; lesion?: { nombre: string; semanas: number; /** Vuelve antes de tiempo. */ apuro?: true }; hace?: Hace; viaje?: number; salio?: number; gano?: number;
  parte?: Parte; entra: Cuentas; sale: Cuentas;
  /** La gente, las decisiones y lo que recuerdan. Las carreras guardadas antes de esto la reciben al abrirse. */
  vida?: Vida;
}
export const INICIO: Atributos = { derecha: 62, reves: 54, saque: 60, resto: 54, volea: 54, slice: 50, toque: 52, piernas: 60, fondo: 56, mente: 55 };
export const TOPE = 99, GANA: Record<string, number> = { futuro: 3, challenger: 4, doscientos: 5, quinientos: 5, mil: 6, slam: 8, finales: 8 };
const BASE: Record<string, Atributos> = Object.fromEntries(Object.entries(ATR).map(([id, n]) => [id, { ...n }])), CLAVES = Object.keys(NOMBRE_ATR) as (keyof Atributos)[];
const PESO: Atributos = { derecha: 1.3, reves: 1.1, saque: 1.5, resto: 1.2, volea: 0.5, slice: 0.4, toque: 0.5, piernas: 1.2, fondo: 1, mente: 1.1 }, TOTAL = CLAVES.reduce((s, k) => s + PESO[k], 0);
const media = (n: Atributos) => CLAVES.reduce((s, k) => s + n[k] * PESO[k], 0) / TOTAL, cada = (f: (k: keyof Atributos) => number) => Object.fromEntries(CLAVES.map((k) => [k, f(k)])) as unknown as Atributos, entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const MARGEN = [16, 14, 12, 10, 9, 8, 7, 6], margen = (edad: number) => (edad <= 18 ? 18 : MARGEN[edad - 19] ?? 5), JUVENIL = 22;
export const edadDe = (id: string) => REAL[id]?.edad ?? 18;
export const tiene = (c: Carrera, id: string) => c.compras.includes(id), rol = (c: Carrera, r: Rol) => c.equipo[r] ?? 0;
export function nuevaCarrera(quien: string, puesto = 2400, semilla?: number): Carrera {
  const viejo = RETIRADOS.includes(quien), edad = edadDe(quien), b = BASE[quien], base = quien === 'matias' ? { ...INICIO } : viejo ? cada((k) => Math.max(40, b[k] - JUVENIL)) : { ...b }, cero = !REAL[quien];
  const c: Carrera = { quien, notas: { ...base }, xp: 6, edad, base, techo: cada((k) => Math.min(TOPE, quien === 'matias' ? b[k] + 11 : viejo ? b[k] + 2 : b[k] + margen(edad))), energia: 100, plata: cero ? 9000 : Math.max(9000, Math.round(9e6 / puesto ** 1.05 / 1000) * 1000), zona: zonaDe(ficha(quien).pais), equipo: PARTIDA(cero ? 9999 : puesto),
    raqueta: { id: 'propia', nivel: cero || puesto > 100 ? 0 : 1 }, cuerda: { tipo: cero || puesto > 100 ? 'sintetica' : 'poliester', kilos: 24, siempre: !cero && puesto <= 100 }, compras: [], golpes: [], ejecutiva: false, contratos: [], ofertas: [], fama: 1, peso: 0, torneos: 0, partidos: 0, entra: {}, sale: {}, vida: nuevaVida(quien, puesto, semilla) };
  return c;
}
export function completar(c: Carrera, puesto: number, ano: number, semana = 0) {
  const va = (ano - 2027) * 52 + semana; if (c.techo) { const w = nuevaVida(c.quien, puesto), x = c.vida; c.vida = { ...w, va, ...x, conf: { ...w.conf, ...x?.conf }, caja: { ...w.caja, ...x?.caja } }; return; } const n = nuevaCarrera(c.quien, puesto), notas = c.notas, xp = c.xp; Object.assign(c, n, { notas, xp, edad: n.edad + ano - 2027, techo: cada((k) => Math.max(n.techo[k], notas[k])), equipo: PARTIDA(puesto), plata: Math.max(n.plata, Math.round(9e6 / puesto ** 1.05 / 1000) * 1000) }); c.vida!.va = va;
}

const PRECIO: [hasta: number, puntos: number][] = [[60, 3], [68, 4], [75, 6], [80, 8], [84, 11], [88, 14], [92, 18], [95, 24], [97, 32], [100, 42]], AFECTA = (edad: number) => (edad <= 21 ? 0.8 : edad <= 26 ? 1 : edad <= 30 ? 1.1 : edad <= 33 ? 1.25 : edad <= 36 ? 1.5 : 1.8);
export const costo = (n: number, edad = 24) => Math.ceil(PRECIO.find((x) => n < x[0])![1] * AFECTA(edad));
const DE_ROL: Partial<Record<keyof Atributos, Rol>> = { piernas: 'preparador', fondo: 'preparador', mente: 'mental' };
export const techoDe = (c: Carrera, k: keyof Atributos) => Math.min(TOPE, c.techo[k] + Math.floor(rol(c, DE_ROL[k] ?? 'entrenador') / 2) + (tiene(c, 'centro') ? 1 : 0));
const PASADO = 0.3;
export const cuestaSubir = (c: Carrera, k: keyof Atributos) => Math.ceil(costo(c.notas[k], c.edad) * (1 + PASADO * Math.max(0, c.notas[k] - techoDe(c, k) + 1)));
export function mejorar(c: Carrera, k: keyof Atributos) { const p = cuestaSubir(c, k); if (c.notas[k] >= TOPE || c.xp < p) return false; c.xp -= p; c.notas[k]++; return true; }
export function repartirSolo(c: Carrera) { for (let i = 0; i < 400; i++) { const l = CLAVES.filter((k) => c.notas[k] < TOPE && cuestaSubir(c, k) <= c.xp).sort((a, b) => PESO[b] / cuestaSubir(c, b) - PESO[a] / cuestaSubir(c, a)); if (!l.length) return; mejorar(c, l[0]); } }
export const puedeGolpe = (c: Carrera, id: string) => { const g = GOLPES.find((x) => x.id === id)!; return !c.golpes.includes(id) && c.notas[g.pide[0]] >= g.pide[1] && c.xp >= g.puntos; };
export function aprender(c: Carrera, id: string) { if (!puedeGolpe(c, id)) return false; c.xp -= GOLPES.find((x) => x.id === id)!.puntos; c.golpes.push(id); return true; }

export const FRESCO = 70;
export function enCancha(c: Carrera): Atributos {
  const falta = Math.max(0, FRESCO - c.energia), S: Partial<Atributos> = { piernas: (tiene(c, 'zapatillas') ? 1 : 0) - falta * 0.28, fondo: rol(c, 'preparador') + (tiene(c, 'gimnasio') ? 1 : 0) - falta * 0.32, mente: rol(c, 'mental') - falta * 0.12, saque: -falta * 0.12, derecha: -falta * 0.1, reves: -falta * 0.1, resto: -falta * 0.08 }, V = golpesVida(c.vida);
  return cada((k) => Math.round(entre(c.notas[k] + (S[k] ?? 0) + (V[k] ?? 0), 20, TOPE)));
}
export const marcoDe = (c: Carrera, gastada = false) => armarRaqueta(c.raqueta.id, c.raqueta.nivel, c.cuerda.tipo, c.cuerda.kilos, rol(c, 'encordador'), gastada);
const vale = (m: ReturnType<typeof marcoDe>) => (1 - m.error) * 2.2 + (m.fuerza - 1) * 2.5 + (m.efecto - 1) * 0.5 + (1 - m.volea) * 0.3, NORMAL = vale(armarRaqueta('propia', 1, 'poliester', 24, 1, false));
const crecio = (n: number) => n * (n > 0 ? 0.066 : 0.115), gastadas = (c: Carrera) => !c.cuerda.siempre && c.partidos > 0;
export const nivelCarrera = (c: Carrera) => nivelBase(c.quien) - c.peso + crecio(media(enCancha(c)) - media(BASE[c.quien])) + (vale(marcoDe(c, gastadas(c))) - NORMAL) * 0.6 + 0.02 * c.golpes.length;

let puesto = '', propia: Habilidad | undefined;
export function ponerNotas(c?: Carrera) {
  if (puesto) { Object.assign(ATR[puesto], BASE[puesto]); if (propia) HABILIDAD[puesto] = propia; else delete HABILIDAD[puesto]; } puesto = c?.quien ?? ''; if (!c) return; Object.assign(ATR[c.quien], enCancha(c)); propia = HABILIDAD[c.quien];
  const m = { ...propia?.mejora }; for (const g of GOLPES) if (c.golpes.includes(g.id)) for (const [k, v] of Object.entries(g.mejora) as [keyof typeof m, number][]) m[k] = k === 'fuerza' ? Math.max(m[k] ?? 1, v) : Math.min(m[k] ?? 1, v); HABILIDAD[c.quien] = { nombre: propia?.nombre ?? '', texto: propia?.texto ?? '', mejora: m };
}
export function fichaDeCarrera(f: Ficha, c: Carrera): Ficha {
  const n = enCancha(c), b = BASE[c.quien], d = (k: keyof Atributos) => (n[k] - b[k]) / 100, lim = (x: number) => Math.min(1, Math.max(0.2, x)), s = f.estilo, q = RAQUETA.find((x) => x.id === c.raqueta.id);
  return { ...f, ace: Math.max(0.02, f.ace + 0.2 * d('saque')), primero: f.primero + 0.25 * d('saque'), gana1: f.gana1 + 0.3 * d('saque'), gana2: f.gana2 + 0.3 * d('saque'), marco: marcoDe(c, gastadas(c)), ...(q?.color ? { raqueta: q.color } : {}),
    estilo: { potencia: lim(s.potencia + 0.9 * d('derecha')), efecto: lim(s.efecto + 0.5 * d('derecha')), seguridad: lim(s.seguridad + 0.5 * (d('derecha') + d('reves'))), red: s.red, cortado: s.cortado, piernas: lim(s.piernas + 1.1 * d('piernas')) } };
}

const suma = (o: Cuentas, k: string, n: number) => { if (n) o[k] = (o[k] ?? 0) + Math.round(n); };
export const zonaDeTorneo = (c: Carrera, x: Pick<Torneo, 'pais'>): Zona => zonaDe(x.pais || ficha(c.quien).pais);
export const irA = (c: Carrera, x: Pick<Torneo, 'pais' | 'cat'>, semanas: number) => { const v = viaje(x, c.zona, zonaDeTorneo(c, x), viajan(c.equipo), semanas, c.ejecutiva); return tiene(c, 'avion') ? { ...v, energia: Math.round(v.energia / 2) } : v; };
export const frena = (c: Carrera, x: Pick<Torneo, 'id' | 'pais' | 'cat' | 'tam'>, semanas: number) => { if (c.lesion) return 'Estás lesionado'; if (enCasa(c)) return 'Esta semana te quedas'; const v = irA(c, x, semanas); return v.plata > c.plata + premioMinimo(x) * 0.9 ? `Viaje: ${usd(v.plata)}. No te alcanza` : ''; };
export function salir(c: Carrera, x: Torneo, semanas: number) { const v = irA(c, x, semanas); c.salio = c.energia; c.plata -= v.plata; c.viaje = v.plata; c.energia = Math.max(0, c.energia - v.energia); c.zona = zonaDeTorneo(c, x); c.partidos = c.gano = 0; c.hace = undefined; }
export function quedarse(c: Carrera, hace: Hace) { c.salio = c.energia; c.viaje = undefined; c.partidos = c.gano = 0; c.hace = c.lesion ? 'descansa' : hace; }
export const cansaPartido = (c: Carrera, cat: string, semanas: number) => ((cat === 'slam' ? 11.5 : 9.5) - (semanas > 1 ? 2 : 0)) * (1 - 0.03 * rol(c, 'preparador')) * (tiene(c, 'hielo') ? 0.92 : 1) * (c.edad > 29 ? 1 + 0.03 * (c.edad - 29) : 1) * (1.25 - 0.4 * (c.notas.fondo / 100));
/** Simular paga lo normal. Jugarlo tu da esto encima. */
export const porJugar = (cat: string) => (cat === 'slam' || cat === 'mil' || cat === 'finales' ? 2 : 1);
export function partidoJugado(c: Carrera, cat: string, gane: boolean, final: boolean, solo: boolean, semanas: number) {
  const x = Math.max(1, (gane ? GANA[cat] : 2) + (final ? GANA[cat] : 0) - porJugar(cat)), n = Math.round(x * (1 + 0.08 * rol(c, 'entrenador')) + (tiene(c, 'video') ? 1 : 0)) + (solo ? 0 : porJugar(cat)); c.xp += n; c.gano = (c.gano ?? 0) + n; c.partidos++; c.energia = Math.max(0, c.energia - cansaPartido(c, cat, semanas));
}
export const costoCuerdas = (c: Carrera, partidos: number) => Math.round((cuerdaDe(c.cuerda.tipo).precio + (rol(c, 'encordador') ? 0 : MANO)) * RAQUETAS * (c.cuerda.siempre ? partidos : Math.min(1, partidos)));
export const entrenar = (c: Carrera) => Math.round((2 + 1.2 * rol(c, 'entrenador') + (tiene(c, 'maquina') ? 1 : 0) + (tiene(c, 'gimnasio') ? 1 : 0) + (tiene(c, 'cancha') ? 2 : 0) + (tiene(c, 'laboratorio') ? 3 : 0)) * (c.edad < 22 ? 1.2 : 1)) + (cree(c, 'entrenador') ? 1 : 0);
export const recupera = (c: Carrera) => 10 + 1.3 * rol(c, 'kine') + (tiene(c, 'bandas') ? 1 : 0) + (tiene(c, 'botas') ? 2 : 0) + (tiene(c, 'frio') ? 3 : 0) - (c.edad > 31 ? c.edad - 31 : 0) + (cree(c, 'casa') ? 3 : 0), CLASES = 1100, DEUDA = -1500, ACADEMIA = 30000;
const LESIONES: [nombre: string, semanas: number, gasto: number, hasta: number][] = [['Molestia en el hombro', 1, 600, 0.3], ['Esguince de tobillo', 2, 1200, 0.5], ['Contractura en la espalda', 2, 900, 0.7], ['Desgarro abdominal', 4, 3500, 0.85], ['Tendinitis en la muñeca', 5, 4200, 0.95], ['Lesión en la rodilla', 9, 18000, 1]];
export const riesgo = (c: Carrera, energia = c.energia) => (0.012 + (energia < 50 ? ((50 - energia) / 100) * 0.9 : 0)) * (1 - 0.1 * rol(c, 'kine')) * (tiene(c, 'reloj') ? 0.8 : 1) * (c.edad > 30 ? 1 + 0.04 * (c.edad - 30) : 1) * (c.vida?.estados.some((x) => ESTADOS[x.id]?.duele) ? 1.6 : 1);
export interface Semana { nombre: string; jugue: boolean; premio: number; semanas: number; puesto: number; /** Tu puesto antes de esta semana. */ antes?: number; ano: number; azar: () => number }
export function cerrarSemana(c: Carrera, d: Semana) {
  const entra: Cuentas = {}, sale: Cuentas = {}, notas: string[] = [], antes = c.salio ?? c.energia, corta = Math.min(2, d.semanas); let xp = c.gano ?? 0;
  if (d.jugue) { c.torneos++; suma(entra, 'Premios', d.premio); suma(sale, 'Viaje y hotel', c.viaje ?? 0); suma(sale, 'Comisión del entrenador', d.premio * COMISION[rol(c, 'entrenador')]); suma(sale, 'Cuerdas', costoCuerdas(c, c.partidos)); const p = d.azar(); if (p < riesgo(c)) { const q = d.azar(), l = LESIONES.find((z) => q < z[3])!, s = Math.max(1, Math.round(l[1] * (1 - 0.08 * rol(c, 'kine')))); c.lesion = { nombre: l[0], semanas: s + d.semanas }; suma(sale, 'Médico', Math.min(l[2], Math.max(200, Math.round(c.plata / 30) * 10))); notas.push(`${l[0]}: ${s === 1 ? 'una semana' : `${s} semanas`} sin jugar.`); } }
  else if (c.hace === 'entrena') { const n = entrenar(c) * corta; c.xp += n; xp += n; c.energia = Math.max(0, c.energia - 6 * corta); } else if (c.hace === 'clases') { suma(entra, 'Clases', CLASES * corta); c.energia = Math.max(0, c.energia - 5 * corta); }
  const caja = semanaVida(c, { jugue: d.jugue, entreno: c.hace === 'entrena', descanso: c.hace === 'descansa', semanas: d.semanas, puesto: d.puesto }); for (const k in caja.entra) suma(entra, k, caja.entra[k]); for (const k in caja.sale) suma(sale, k, caja.sale[k]); xp += caja.xp;
  if (tiene(c, 'academia')) suma(entra, 'Academia', ACADEMIA * d.semanas); suma(entra, 'Auspicios', c.contratos.reduce((s, x) => s + x.semana, 0) * d.semanas); suma(sale, 'Sueldos', sueldos(c.equipo) * d.semanas); c.energia = entre(c.energia + recupera(c) * d.semanas * (!d.jugue && c.hace !== 'entrena' && c.hace !== 'clases' ? 1.8 : 1), 0, 100);
  if (c.lesion && (c.lesion.semanas -= d.semanas) <= 0) { notas.push(c.lesion.apuro ? 'Volviste antes de tiempo, y todavía duele.' : 'Ya estás recuperado de la lesión.'); c.lesion = undefined; }
  const total = (o: Cuentas) => Object.values(o).reduce((s, x) => s + x, 0), ya = (d.jugue ? c.viaje ?? 0 : 0) - total(caja.entra) + total(caja.sale), queda = c.plata + total(entra) - total(sale) + ya;
  if (queda < 0) { const pago = (r: Rol) => ROL[r].sueldo[rol(c, r) - 1], r = ROLES.filter((x) => rol(c, x)).sort((x, y) => pago(y) - pago(x))[0]; if (r) { notas.push(`No alcanzó para el sueldo de ${ROL[r].gente[rol(c, r) - 1]} y se fue.`); delete c.equipo[r]; } if (queda < DEUDA) { suma(entra, 'Ayuda recibida', DEUDA - queda); notas.push('La federación pagó parte de tu deuda.'); } }
  c.plata += total(entra) - total(sale) + ya; for (const [de, a] of [[entra, c.entra], [sale, c.sale]]) for (const k in de) suma(a, k, de[k]);
  if (ofrecer(c, d.puesto, d.ano, d.azar, 0.14)) notas.push('Llegó una oferta de auspicio.');
  const parte: Parte = { titulo: d.jugue ? d.nombre : c.hace === 'entrena' ? 'Semana de entrenamiento' : c.hace === 'clases' ? 'Semana de clases' : 'Semana de descanso', semanas: d.semanas, entra, sale, energia: [Math.round(antes), Math.round(c.energia)], xp, notas, puesto: [d.antes ?? d.puesto, d.puesto], hizo: d.jugue ? 'torneo' : c.hace ?? 'descansa' }, p = c.parte;
  c.parte = p ? { titulo: `${p.semanas + parte.semanas} semanas`, semanas: p.semanas + parte.semanas, entra: juntar(p.entra, entra), sale: juntar(p.sale, sale), energia: [p.energia[0], parte.energia[1]], xp: p.xp + xp, notas: [...p.notas, ...notas].slice(-4), puesto: [p.puesto?.[0] ?? parte.puesto![0], d.puesto], hizo: p.hizo === parte.hizo ? p.hizo : undefined } : parte; c.viaje = c.hace = c.salio = c.gano = undefined; c.partidos = 0;
}
const juntar = (a: Cuentas, b: Cuentas) => { const o = { ...a }; for (const k in b) suma(o, k, b[k]); return o; };
const RAMOS: Ramo[] = ['ropa', 'raqueta', 'marca'];
export function ofrecer(c: Carrera, puesto: number, ano: number, azar: () => number, chance: number) { let hay = false; for (const r of RAMOS) if (!c.contratos.some((x) => x.ramo === r) && !c.ofertas.some((x) => x.ramo === r) && azar() < chance) { const o = ofertas(r, puesto, c.edad, ano, azar, c.fama * (cree(c, 'agente') ? 1.1 : 1)); if (o.length) { c.ofertas.push(...o); hay = true; } } return hay; }
export function firmar(c: Carrera, o: Contrato) { if (c.contratos.some((x) => x.ramo === o.ramo)) return; c.contratos.push(o); c.ofertas = c.ofertas.filter((x) => x.ramo !== o.ramo); if (o.ramo === 'raqueta') c.raqueta.nivel = Math.max(1, c.raqueta.nivel); }
export function contratar(c: Carrera, r: Rol, n: number) { if (n) c.equipo[r] = n; else delete c.equipo[r]; }
export function comprar(c: Carrera, id: string, precio: number) { if (c.plata < precio || tiene(c, id)) return false; c.plata -= precio; suma(c.sale, 'Tienda', precio); c.compras.push(id); return true; }
export function mejorarRaqueta(c: Carrera, n: number, precio: number) { if (c.plata < precio || n <= c.raqueta.nivel) return false; c.plata -= precio; suma(c.sale, 'Tienda', precio); c.raqueta.nivel = n; return true; }

const unir = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '');
export interface AnoDeCarrera { edad: number; entra: Cuentas; sale: Cuentas; plata: number; notas: string[] }
const PRETEMPORADA = 6;
export function cerrarAnoCarrera(c: Carrera, d: { puesto: number; titulos: number; ano: number; azar: () => number }): AnoDeCarrera {
  const notas: string[] = [], bien = c.contratos.filter((x) => cumplio(x.meta, d.puesto, d.titulos, c.torneos)), mal = c.contratos.filter((x) => !bien.includes(x)), bono = bien.reduce((s, x) => s + x.bono, 0), marcas = (l: Contrato[]) => unir(l.map((x) => x.marca)); c.plata += bono; suma(c.entra, 'Auspicios', bono);
  for (const x of c.contratos) c.fama = entre(c.fama * (bien.includes(x) ? 1.08 : 0.86), 0.55, 1.6); if (bien.length) notas.push(`Cumpliste con ${marcas(bien)}: ${usd(bono)} de bono.`); if (mal.length) notas.push(`No cumpliste con ${marcas(mal)}.`);
  const s = sueldos(c.equipo) * PRETEMPORADA; c.plata -= s; suma(c.sale, 'Sueldos', s); c.xp += entrenar(c) * 2; c.energia = 100; if (c.lesion && (c.lesion.semanas -= PRETEMPORADA) <= 0) c.lesion = undefined; c.edad++; notas.unshift(cumplirAnos(c, d.azar)); notas.push(...anoVida(c, { puesto: d.puesto, titulos: d.titulos, semanas: PRETEMPORADA }));
  const r: AnoDeCarrera = { edad: c.edad, entra: c.entra, sale: c.sale, plata: c.plata, notas }; c.entra = {}; c.sale = {}; c.torneos = 0; c.contratos = []; c.ofertas = []; c.parte = undefined; ofrecer(c, d.puesto, d.ano + 1, d.azar, 1); return r;
}
function cumplirAnos(c: Carrera, azar: () => number) {
  const e = c.edad, sube: string[] = [], baja: string[] = [], mueve = (k: keyof Atributos, n: number) => { const a = c.notas[k]; if (n > 0) c.notas[k] = Math.max(a, Math.min(techoDe(c, k), a + n)); else { c.notas[k] = Math.max(35, a + n); c.techo[k] = Math.max(35, c.techo[k] + n); } const d = c.notas[k] - a; if (d) (d > 0 ? sube : baja).push(NOMBRE_ATR[k].toLowerCase()); };
  if (e < 24) for (const k of ['piernas', 'fondo', 'saque', 'derecha'] as const) mueve(k, e < 21 ? 2 : 1); if (e < 34) mueve('mente', 1);
  if (e > 29) c.peso = Math.min(3, c.peso + (e > 36 ? 0.38 : e > 34 ? 0.3 : e > 31 ? 0.18 : 0.07) * (1 - 0.06 * rol(c, 'preparador')));
  const cae = (n: number) => { let q = n; for (let i = 0; i < n; i++) if (azar() < 0.12 * rol(c, 'preparador')) q--; return -q; }; if (e > 29) { const n = e > 35 ? 3 : e > 32 ? 2 : 1; for (const k of ['piernas', 'fondo'] as const) mueve(k, cae(n)); if (e > 32) for (const k of ['saque', 'derecha', 'resto'] as const) mueve(k, cae(e > 35 ? 2 : 1)); }
  return `Cumpliste ${e} años.${sube.length ? ` Mejoran: ${unir(sube)}.` : ''}${baja.length ? ` Bajan: ${unir(baja)}.` : ''}`;
}
