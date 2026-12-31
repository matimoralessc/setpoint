import { ANCHO_SINGLES, LARGO_MEDIO, LINEA_SAQUE, RADIO_PELOTA } from './medidas';

export type Lado = 0 | 1;
export const otro = (l: Lado): Lado => (l ? 0 : 1);
export interface Formato { games: number; sets: number }

export type Motivo =
  | 'Ace' | 'Winner' | 'Doble bote' | 'Fuera' | 'A la red' | 'Doble falta' | 'Volea antes de la red'
  | 'Tocó la red' | 'Tocó al jugador' | 'Falta de pie' | 'No pasó la red' | 'Devolvió sin bote' | 'Castigo';
export type Fallo =
  | { tipo: 'sigue' }
  | { tipo: 'falta'; motivo: 'Falta' | 'Red' | 'Falta de pie'; x?: number; z?: number }
  | { tipo: 'let' }
  | { tipo: 'punto'; para: Lado; motivo: Motivo; x?: number; z?: number };

export type HechoJuego =
  | { tipo: 'saque'; falta?: 'pie' }
  | { tipo: 'golpe'; quien: Lado; z?: number }
  | { tipo: 'red' }
  | { tipo: 'bote'; x: number; z: number }
  | { tipo: 'cuerpo'; quien: Lado }
  | { tipo: 'jugadorRed'; quien: Lado };

export const HUELLA = RADIO_PELOTA * 0.6;
export const dentroSingles = (x: number, z: number) =>
  Math.abs(x) <= ANCHO_SINGLES + HUELLA && Math.abs(z) <= LARGO_MEDIO + HUELLA;
export const dentroSaque = (x: number, z: number, signoX: number, dirZ: number) =>
  z * dirZ >= 0 && z * dirZ <= LINEA_SAQUE + HUELLA && x * signoX >= -0.025 - HUELLA && x * signoX <= ANCHO_SINGLES + HUELLA;

export interface Margen { m: number; nx: number; nz: number }
const menor = (l: Margen[]) => l.reduce((a, b) => (b.m < a.m ? b : a));
const signo = (x: number) => (x < 0 ? -1 : 1);
export const lineaSingles = (x: number, z: number) => menor([{ m: ANCHO_SINGLES + HUELLA - Math.abs(x), nx: signo(x), nz: 0 }, { m: LARGO_MEDIO + HUELLA - Math.abs(z), nx: 0, nz: signo(z) }]);
export const lineaSaque = (x: number, z: number, signoX: number) => menor([{ m: LINEA_SAQUE + HUELLA - Math.abs(z), nx: 0, nz: signo(z) }, { m: ANCHO_SINGLES + HUELLA - x * signoX, nx: signoX, nz: 0 }, { m: x * signoX + 0.025 + HUELLA, nx: -signoX, nz: 0 }]);
export const margenSingles = (x: number, z: number) => lineaSingles(x, z).m;
export const margenSaque = (x: number, z: number, signoX: number) => lineaSaque(x, z, signoX).m;

export interface Punto {
  sacador: Lado; segundo: boolean;
  campo: [number, number];
  signoX: number;
  fase: 'espera' | 'saque' | 'juego' | 'fin';
  ultimo: Lado; botes: number; toques: number; red: boolean;
}
export const nuevoPunto = (sacador: Lado, segundo: boolean, campo0: number, derecha: boolean): Punto => {
  const campo: [number, number] = [campo0, -campo0];
  return { sacador, segundo, campo, signoX: campo[sacador] * (derecha ? -1 : 1), fase: 'espera', ultimo: sacador, botes: 0, toques: 0, red: false };
};

export function juzgar(p: Punto, h: HechoJuego): Fallo {
  if (p.fase === 'fin') return { tipo: 'sigue' };
  const fin = (para: Lado, motivo: Motivo, x?: number, z?: number): Fallo => { p.fase = 'fin'; return { tipo: 'punto', para, motivo, x, z }; };
  const falta = (motivo: 'Falta' | 'Red' | 'Falta de pie', x?: number, z?: number): Fallo => {
    if (p.segundo) return fin(otro(p.sacador), 'Doble falta', x, z);
    p.fase = 'fin';
    return { tipo: 'falta', motivo, x, z };
  };
  const rival = otro(p.ultimo);
  switch (h.tipo) {
    case 'saque':
      p.fase = 'saque'; p.ultimo = p.sacador; p.botes = 0; p.toques = 1; p.red = false;
      return h.falta ? falta('Falta de pie') : { tipo: 'sigue' };
    case 'red':
      p.red = true;
      return { tipo: 'sigue' };
    case 'jugadorRed':
      return fin(otro(h.quien), 'Tocó la red');
    case 'cuerpo':
      if (p.fase === 'saque' && p.botes === 0 && h.quien !== p.sacador) {
        if (p.red) { p.fase = 'fin'; return { tipo: 'let' }; }
        return fin(p.sacador, 'Tocó al jugador');
      }
      return fin(otro(h.quien), 'Tocó al jugador');
    case 'golpe':
      if (h.quien === p.ultimo) return fin(rival, 'Doble bote');
      if (p.fase === 'saque' && p.botes === 0) return fin(p.sacador, 'Devolvió sin bote');
      if (h.z !== undefined && h.z * p.campo[h.quien] < 0 && p.botes === 0) return fin(p.ultimo, 'Volea antes de la red');
      p.fase = 'juego'; p.ultimo = h.quien; p.botes = 0; p.toques++; p.red = false;
      return { tipo: 'sigue' };
    case 'bote': {
      const { x, z } = h;
      if (p.fase === 'espera') return { tipo: 'sigue' };
      if (p.botes >= 1) return fin(p.ultimo, p.toques === 1 ? 'Ace' : p.toques > 1 && p.botes === 1 ? 'Winner' : 'Doble bote', x, z);
      if (p.fase === 'saque') {
        if (!dentroSaque(x, z, p.signoX, p.campo[rival])) return falta(p.red && z * p.campo[p.sacador] > 0 ? 'Red' : 'Falta', x, z);
        if (p.red) { p.fase = 'fin'; return { tipo: 'let' }; }
        p.botes = 1;
        return { tipo: 'sigue' };
      }
      if (z * p.campo[p.ultimo] > 0) return fin(rival, p.red ? 'A la red' : 'No pasó la red', x, z);
      if (!dentroSingles(x, z)) return fin(rival, 'Fuera', x, z);
      p.botes = 1;
      return { tipo: 'sigue' };
    }
  }
}

export interface Marcador {
  formato: Formato;
  puntos: [number, number]; games: [number, number]; sets: [number, number];
  cerrados: { games: [number, number]; tb?: [number, number] }[];
  sacador: Lado; tiebreak: boolean; primeroTB: Lado;
  campo0: 1 | -1;
  ganador?: Lado;
  /** Se juega a puntos, sin games: el marcador no los muestra. */ sinGames?: true;
}
export const nuevoMarcador = (formato: Formato, sacador: Lado = 0): Marcador => ({
  formato, puntos: [0, 0], games: [0, 0], sets: [0, 0], cerrados: [], sacador, tiebreak: false, primeroTB: sacador, campo0: 1,
});

export interface Suceso { game?: Lado; set?: Lado; partido?: Lado; cambioLado?: boolean; tiebreak?: boolean }

export function sumarPunto(m: Marcador, para: Lado): Suceso {
  const e: Suceso = {};
  if (m.ganador !== undefined) return e;
  const r = otro(para);
  m.puntos[para]++;
  const [a, b] = [m.puntos[para], m.puntos[r]];
  if (m.tiebreak) {
    if (a >= 7 && a - b >= 2) {
      const tb: [number, number] = [...m.puntos];
      m.games[para]++;
      m.sacador = otro(m.primeroTB);
      e.cambioLado = true;
      cerrarSet(m, para, e, tb);
      return e;
    }
    const n = a + b;
    if (n % 2 === 1) m.sacador = otro(m.sacador);
    if (n % 6 === 0) { m.campo0 = -m.campo0 as 1; e.cambioLado = true; }
    return e;
  }
  if (a < 4 || a - b < 2) return e;
  m.puntos = [0, 0]; m.games[para]++; e.game = para;
  m.sacador = otro(m.sacador);
  const [ga, gb] = [m.games[para], m.games[r]], G = m.formato.games;
  if ((ga + gb) % 2 === 1) e.cambioLado = true;
  if (ga >= G && ga - gb >= 2) { cerrarSet(m, para, e); return e; }
  if (e.cambioLado) m.campo0 = -m.campo0 as 1;
  if (ga === G && gb === G) { m.tiebreak = true; m.primeroTB = m.sacador; e.tiebreak = true; }
  return e;
}

function cerrarSet(m: Marcador, para: Lado, e: Suceso, tb?: [number, number]) {
  if ((m.games[0] + m.games[1]) % 2 === 1) { m.campo0 = -m.campo0 as 1; e.cambioLado = true; } else e.cambioLado = false;
  m.cerrados.push({ games: [...m.games], tb });
  m.sets[para]++; m.puntos = [0, 0]; m.games = [0, 0]; m.tiebreak = false; e.set = para; e.game = para;
  if (m.sets[para] >= m.formato.sets) { m.ganador = para; e.partido = para; }
}

export const sacaDesdeDerecha = (m: Marcador) => (m.puntos[0] + m.puntos[1]) % 2 === 0;

const N = ['0', '15', '30', '40'];
export function textoPuntos(m: Marcador): [string, string] {
  const [a, b] = m.puntos;
  if (m.tiebreak) return [`${a}`, `${b}`];
  if (a >= 3 && b >= 3) return a === b ? ['40', '40'] : a > b ? ['V', '40'] : ['40', 'V'];
  return [N[a], N[b]];
}
export function cantar(m: Marcador): string {
  const s = m.sacador, [a, b] = [m.puntos[s], m.puntos[otro(s)]];
  if (m.tiebreak) return a === b ? `${a} iguales` : `${a} - ${b}`;
  if (a >= 3 && b >= 3) return a === b ? 'Iguales' : `Ventaja ${a > b ? 'saque' : 'resto'}`;
  return a === b ? `${N[a]} iguales` : `${N[a]} - ${N[b]}`;
}
export interface Llamada { partes: string[]; texto: string }
const NV = ['love', 'fifteen', 'thirty', 'forty'], NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], num = (n: number) => NUM[n] ?? `${n}`;
export function enVoz(m: Marcador, e: Suceso, quien: [{ id: string; nombre: string }, { id: string; nombre: string }]): Llamada {
  const di = (texto: string, partes: string[], l?: Lado): Llamada => (l === undefined ? { texto, partes } : { texto: `${texto}, ${quien[l].nombre}`, partes: [...partes, `nombre-${quien[l].id}`] });
  if (e.partido !== undefined) return di('Game, set and match', ['game-set-match'], e.partido);
  if (e.set !== undefined) return di('Game, set', ['game-set'], e.set);
  if (e.game !== undefined) { const g = di('Game', ['game'], e.game); return e.tiebreak ? { texto: `${g.texto}. Tiebreak`, partes: [...g.partes, 'tiebreak'] } : g; }
  const s = m.sacador, [a, b] = [m.puntos[s], m.puntos[otro(s)]], va = a > b ? s : otro(s);
  if (m.tiebreak) return a === b ? di(`${num(a)} all`, [num(a), 'all']) : di(`${num(Math.max(a, b))}, ${num(Math.min(a, b))}`, [num(Math.max(a, b)), num(Math.min(a, b))], va);
  if (a >= 3 && b >= 3) return a === b ? di('Deuce', ['deuce']) : di('Advantage', ['advantage'], va);
  return a === b ? di(`${NV[a]} all`, [`${NV[a]}-all`]) : di(`${NV[a]}, ${NV[b]}`, [`${NV[a]}-${NV[b]}`]);
}
export function importante(m: Marcador): string | undefined {
  for (const l of [m.sacador, otro(m.sacador)] as Lado[]) {
    const c: Marcador = structuredClone(m), e = sumarPunto(c, l);
    if (e.partido !== undefined) return 'Punto de partido';
    if (e.set !== undefined) return 'Punto de set';
    if (e.game !== undefined && l !== m.sacador) return 'Punto de quiebre';
  }
}
