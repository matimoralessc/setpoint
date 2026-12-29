import { describe, expect, it } from 'vitest';
import { importancia, mental, nervio } from '../src/juego/presion';
import { nuevoMarcador } from '../src/sim/arbitro';
import { JUGADORES } from '../src/juego/jugadores';

const m = (puntos: [number, number], games: [number, number], sets: [number, number] = [0, 0], tiebreak = false) => ({ ...nuevoMarcador({ games: 6, sets: 2 }), puntos, games, sets, tiebreak });
describe('presion', () => {
  it('un 30-40 al final del ultimo set pesa mucho mas que un 15-0 al partir', () => { expect(importancia(m([2, 3], [4, 4], [1, 1]))).toBeGreaterThan(8 * importancia(m([1, 0], [0, 0]))); });
  it('el punto de quiebre pesa mas que el 40-0 del mismo game', () => { expect(importancia(m([2, 3], [3, 3]))).toBeGreaterThan(3 * importancia(m([3, 0], [3, 3]))); });
  it('siempre queda entre 0 y 1, tambien en iguales y en el tie-break', () => {
    for (let a = 0; a < 9; a++) for (let b = Math.max(0, a - 1); b < a + 2; b++) for (const tb of [false, true]) { const v = importancia(m([a, b], tb ? [6, 6] : [5, 5], [1, 1], tb)); expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); }
  });
  it('el efecto es chico: de 0,95 a 1,15', () => {
    expect(nervio(1, 5)).toBeCloseTo(1.15); expect(nervio(1, 10)).toBeCloseTo(0.95); expect(nervio(0, 5)).toBe(1);
    for (const f of JUGADORES) { const n = nervio(1, mental(f.id)); expect(n).toBeGreaterThanOrEqual(0.949); expect(n).toBeLessThanOrEqual(1.151); }
  });
});
