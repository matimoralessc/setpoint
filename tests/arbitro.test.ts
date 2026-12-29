import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { JUGADORES } from '../src/juego/jugadores';
import * as A from '../src/sim/arbitro';
import { ANCHO_SINGLES, LARGO_MEDIO, LINEA_SAQUE } from '../src/sim/medidas';
import { avanzar, PASO, type Pelota } from '../src/sim/pelota';

const F = { games: 6, sets: 2 };
const sumar = (m: A.Marcador, s: string) => { let e: A.Suceso = {}; for (const c of s) e = A.sumarPunto(m, c === 'a' ? 0 : 1); return e; };
const game = (m: A.Marcador, l: 'a' | 'b') => sumar(m, l.repeat(4));
/** Saca el jugador 0 desde z>0, a la derecha: debe caer en x<0, z<0. */
const punto = (segundo = false) => A.nuevoPunto(0, segundo, 1, true);
const jugar = (p: A.Punto, ...h: A.HechoJuego[]) => { let f: A.Fallo = { tipo: 'sigue' }; for (const x of h) { f = A.juzgar(p, x); if (f.tipo !== 'sigue') break; } return f; };
const S: A.HechoJuego = { tipo: 'saque' }, bueno: A.HechoJuego = { tipo: 'bote', x: -2, z: -5 };
const golpe = (quien: A.Lado, z?: number): A.HechoJuego => ({ tipo: 'golpe', quien, z });
const bote = (x: number, z: number): A.HechoJuego => ({ tipo: 'bote', x, z });
const red: A.HechoJuego = { tipo: 'red' };

describe('conteo del game', () => {
  it('15, 30, 40 y game', () => {
    const m = A.nuevoMarcador(F);
    expect(A.textoPuntos(m)).toEqual(['0', '0']);
    sumar(m, 'a'); expect(A.textoPuntos(m)).toEqual(['15', '0']);
    sumar(m, 'a'); expect(A.textoPuntos(m)).toEqual(['30', '0']);
    sumar(m, 'a'); expect(A.textoPuntos(m)).toEqual(['40', '0']);
    expect(sumar(m, 'a').game).toBe(0); expect(m.games).toEqual([1, 0]);
  });
  it('iguales, ventaja y vuelta a iguales', () => {
    const m = A.nuevoMarcador(F);
    sumar(m, 'aaabbb'); expect(A.cantar(m)).toBe('Iguales');
    sumar(m, 'a'); expect(A.textoPuntos(m)).toEqual(['V', '40']);
    sumar(m, 'b'); expect(A.cantar(m)).toBe('Iguales');
    sumar(m, 'b'); expect(sumar(m, 'b').game).toBe(1);
  });
  it('canta primero el puntaje del que saca', () => {
    const m = A.nuevoMarcador(F, 1); sumar(m, 'a'); expect(A.cantar(m)).toBe('0 - 15');
  });
});
describe('sets y tie-break', () => {
  it('se gana 6-4 y no 6-5', () => {
    const m = A.nuevoMarcador(F);
    for (const l of 'ababababab') game(m, l as 'a'); // 5-5
    expect(game(m, 'a').set).toBeUndefined(); // 6-5
    expect(game(m, 'a').set).toBe(0); // 7-5
    expect(m.cerrados[0].games).toEqual([7, 5]);
  });
  const seisIguales = () => { const m = A.nuevoMarcador(F); for (const l of 'abababababab') game(m, l as 'a'); return m; };
  it('6-6 va a tie-break, a 7 con diferencia de 2', () => {
    const m = seisIguales(); expect(m.tiebreak).toBe(true);
    sumar(m, 'ababababababa'); expect(m.ganador ?? m.sets[0]).toBe(0); // 7-6 no basta
    expect(sumar(m, 'a').set).toBe(0);
    expect(m.cerrados[0]).toEqual({ games: [7, 6], tb: [8, 6] });
  });
  it('en el tie-break se saca 1 y luego de a 2, y se cambia de lado cada 6', () => {
    const m = seisIguales(), s: number[] = []; const c = m.campo0;
    for (const l of 'ababab') { s.push(m.sacador); sumar(m, l); }
    expect(s).toEqual([0, 1, 1, 0, 0, 1]); expect(m.campo0).toBe(-c);
  });
  it('tras el tie-break saca el que recibio primero en el', () => {
    const m = seisIguales(), p = m.primeroTB; sumar(m, 'aaaaaaa'); expect(m.sacador).toBe(A.otro(p));
  });
  it('gana el partido el que llega a los sets', () => {
    const m = A.nuevoMarcador(F); let e: A.Suceso = {};
    for (let i = 0; i < 12; i++) e = game(m, 'a');
    expect(e.partido).toBe(0); expect(m.ganador).toBe(0);
    sumar(m, 'bbbb'); expect(m.sets).toEqual([2, 0]);
  });
});
describe('turnos', () => {
  it('el saque alterna cada game', () => { const m = A.nuevoMarcador(F); game(m, 'a'); expect(m.sacador).toBe(1); game(m, 'a'); expect(m.sacador).toBe(0); });
  it('se cambia de lado en games impares', () => {
    const m = A.nuevoMarcador(F); game(m, 'a'); expect(m.campo0).toBe(-1); game(m, 'a'); expect(m.campo0).toBe(-1); game(m, 'a'); expect(m.campo0).toBe(1);
  });
  it('tras un set 6-0 se cambia despues del primer game del siguiente', () => {
    const m = A.nuevoMarcador(F); for (let i = 0; i < 6; i++) game(m, 'a');
    const c = m.campo0; game(m, 'a'); expect(m.campo0).toBe(-c);
  });
  it('se alterna derecha e izquierda', () => { const m = A.nuevoMarcador(F); expect(A.sacaDesdeDerecha(m)).toBe(true); sumar(m, 'a'); expect(A.sacaDesdeDerecha(m)).toBe(false); });
});
describe('saque', () => {
  it('bueno en el cuadro cruzado; falta en el otro cuadro', () => {
    expect(jugar(punto(), S, bueno).tipo).toBe('sigue');
    expect(jugar(punto(), S, bote(2, -5)).tipo).toBe('falta');
  });
  it('la linea de saque cuenta como dentro; pasada es falta', () => {
    expect(jugar(punto(), S, bote(-2, -LINEA_SAQUE)).tipo).toBe('sigue');
    expect(jugar(punto(), S, bote(-2, -LINEA_SAQUE - 0.06)).tipo).toBe('falta');
  });
  it('segunda falta es doble falta y punto del rival', () => expect(jugar(punto(true), S, bote(-2, -9))).toMatchObject({ tipo: 'punto', para: 1, motivo: 'Doble falta' }));
  it('toca la red y entra: let', () => expect(jugar(punto(), S, red, bueno).tipo).toBe('let'));
  it('let en el segundo saque tampoco es falta', () => expect(jugar(punto(true), S, red, bueno).tipo).toBe('let'));
  it('toca la red y sale: falta', () => expect(jugar(punto(), S, red, bote(-2, -9)).tipo).toBe('falta'));
  it('se queda en la red: falta', () => expect(jugar(punto(), S, red, bote(0, 0.3))).toMatchObject({ tipo: 'falta', motivo: 'Red' }));
  it('falta de pie', () => expect(jugar(punto(), { tipo: 'saque', falta: 'pie' }).tipo).toBe('falta'));
  it('no se puede devolver sin que bote', () => expect(jugar(punto(), S, golpe(1))).toMatchObject({ para: 0 }));
  it('segundo bote sin toque: ace', () => expect(jugar(punto(), S, bueno, bote(-3, -14))).toMatchObject({ para: 0, motivo: 'Ace' }));
});
describe('pelota en juego', () => {
  const devuelta = [S, bueno, golpe(1)];
  it('fuera: punto para el que no la tiro', () => {
    expect(jugar(punto(), ...devuelta, bote(5, 8))).toMatchObject({ para: 0, motivo: 'Fuera' });
    expect(jugar(punto(), ...devuelta, bote(0, 13))).toMatchObject({ para: 0, motivo: 'Fuera' });
  });
  it('la linea cuenta como dentro', () => {
    expect(jugar(punto(), ...devuelta, bote(ANCHO_SINGLES, LARGO_MEDIO)).tipo).toBe('sigue');
    expect(jugar(punto(), ...devuelta, bote(ANCHO_SINGLES + 0.06, 5)).tipo).toBe('punto');
  });
  it('a la red: punto para el rival', () => expect(jugar(punto(), ...devuelta, red, bote(0, -0.4))).toMatchObject({ para: 0, motivo: 'A la red' }));
  it('toca la red y pasa: sigue en juego', () => expect(jugar(punto(), ...devuelta, red, bote(0, 3)).tipo).toBe('sigue'));
  it('dos botes: punto para el que golpeo', () => expect(jugar(punto(), ...devuelta, bote(0, 8), bote(0, 14))).toMatchObject({ para: 1, motivo: 'Winner' }));
  it('la volea en juego vale; pasar la red para pegar, no', () => {
    expect(jugar(punto(), ...devuelta, golpe(0, 2)).tipo).toBe('sigue');
    expect(jugar(punto(), ...devuelta, golpe(0, -0.5))).toMatchObject({ para: 1 });
  });
  it('tocar la red o que la pelota toque el cuerpo pierde el punto', () => {
    expect(jugar(punto(), ...devuelta, { tipo: 'jugadorRed', quien: 1 })).toMatchObject({ para: 0 });
    expect(jugar(punto(), ...devuelta, { tipo: 'cuerpo', quien: 0 })).toMatchObject({ para: 1 });
  });
  it('no se puede pegar dos veces seguidas', () => expect(jugar(punto(), ...devuelta, golpe(1))).toMatchObject({ para: 0 }));
});
describe('de la fisica al cobro', () => {
  const tirar = (vx: number, vy: number, vz: number) => {
    const p = punto(), b: Pelota = { pos: { x: 0.6, y: 2.8, z: 11.8 }, vel: { x: vx, y: vy, z: vz }, giro: { x: 0, y: 0, z: 0 } };
    let f = A.juzgar(p, S);
    for (let i = 0; i < 4 / PASO && f.tipo === 'sigue'; i++) for (const h of avanzar(b, 'dura', i * PASO)) { f = A.juzgar(p, h); if (f.tipo !== 'sigue') break; }
    return f;
  };
  it('saque a la T: ace', () => expect(tirar(-4, -5.5, -48)).toMatchObject({ motivo: 'Ace' }));
  it('saque largo: falta', () => expect(tirar(-4, 1, -45)).toMatchObject({ tipo: 'falta', motivo: 'Falta' }));
  it('saque a la malla: falta', () => expect(tirar(-4, -9, -45)).toMatchObject({ tipo: 'falta', motivo: 'Red' }));
});

it('el juez canta primero al sacador, y en el tie-break al que va ganando', () => {
  const N = [{ id: 'matias', nombre: 'Matías' }, { id: 'sinner', nombre: 'Sinner' }] as [{ id: string; nombre: string }, { id: string; nombre: string }], m = A.nuevoMarcador(F, 1);
  const di = (q: string) => { let r = ''; for (const c of q) { const e = A.sumarPunto(m, c === 'a' ? 0 : 1); r = A.enVoz(m, e, N).partes.join(' '); } return r; };
  expect(di('a')).toBe('love-fifteen'); expect(di('b')).toBe('fifteen-all'); expect(di('aa')).toBe('fifteen-forty'); expect(di('bb')).toBe('deuce'); expect(di('b')).toBe('advantage nombre-sinner'); expect(di('a')).toBe('deuce'); expect(di('aa')).toBe('game nombre-matias');
  m.tiebreak = true; m.puntos = [3, 5]; expect(A.enVoz(m, {}, N).texto).toBe('five, three, Sinner'); m.puntos = [6, 6]; expect(A.enVoz(m, {}, N).texto).toBe('six all'); expect(A.enVoz(m, { game: 0, set: 0, partido: 0 }, N).partes).toEqual(['game-set-match', 'nombre-matias']);
});
it('hay grabacion para todos los puntajes, las llamadas y los nombres de los jugadores', () => {
  const hay = new Set(readdirSync('src/sonido/archivos').map((f) => f.replace(/\.\w+$/, ''))), N = JUGADORES.map((j) => ({ id: j.id, nombre: j.nombre })), falta = new Set<string>();
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { if ((!a && !b) || ((a === 4 || b === 4) && Math.min(a, b) < 3)) continue; const m = A.nuevoMarcador(F, 0); m.puntos = [a, b]; for (const p of A.enVoz(m, {}, [N[0], N[1]]).partes) if (!hay.has(`juez-${p}`)) falta.add(p); }
  for (const n of N) if (!hay.has(`juez-nombre-${n.id}`)) falta.add(n.id);
  for (const p of ['out', 'fault', 'double-fault', 'let-first-service', 'let-second-service', 'correction', 'time', 'quiet-please', 'thank-you', 'game', 'game-set', 'game-set-match', 'tiebreak']) if (!hay.has(`juez-${p}`)) falta.add(p);
  for (let a = 0; a <= 20; a++) { const m = A.nuevoMarcador(F, 0); m.tiebreak = true; m.puntos = [a, Math.max(0, a - 2)]; for (const x of [m, { ...m, puntos: [a, a] as [number, number] }]) for (const p of A.enVoz(x, {}, [N[0], N[1]]).partes) if (!hay.has(`juez-${p}`)) falta.add(p); }
  for (const p of ['match-point', 'set-point', 'break-point']) if (!hay.has(`juez-${p}`)) falta.add(p);
  for (const n of N) if (!hay.has(`presentador-jugador-${n.id}`)) falta.add(`presentador ${n.id}`);
  expect([...falta]).toEqual([]);
});
