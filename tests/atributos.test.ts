import { expect, it } from 'vitest';
import { ATR, enPiso, HABILIDAD, PISO_REAL } from '../src/juego/atributos';
import { JUGADORES } from '../src/juego/jugadores';
import { usadas } from '../src/juego/partido';
import { chance } from '../src/juego/tour';
import { alturaRed, RADIO_PELOTA } from '../src/sim/medidas';
import { avanzar } from '../src/sim/pelota';

it('todos tienen notas y habilidad, y todos los profesionales sus datos por superficie', () => {
  for (const j of JUGADORES) { expect(ATR[j.id], j.id).toBeTruthy(); expect(HABILIDAD[j.id], j.id).toBeTruthy(); if (j.id !== 'matias') expect(PISO_REAL[j.id], j.id).toBeTruthy(); for (const v of Object.values(ATR[j.id])) { expect(v).toBeGreaterThanOrEqual(50); expect(v).toBeLessThanOrEqual(100); } }
  expect(new Set(Object.values(HABILIDAD).map((h) => h.nombre)).size).toBe(JUGADORES.length);
});
it('Nadal manda en arcilla; Federer y Djokovic, en pasto', () => {
  expect(enPiso('nadal', 'arcilla')).toBe(1); for (const r of ['federer', 'djokovic', 'alcaraz', 'ruud']) expect(chance('nadal', r, 'arcilla'), r).toBeGreaterThan(0.5);
  expect(chance('federer', 'nadal', 'pasto')).toBeGreaterThan(0.5); expect(chance('djokovic', 'nadal', 'pasto')).toBeGreaterThan(0.5);
});
it('pelotas nuevas a los 7 games y despues cada 9', () => { expect([0, 6, 7, 15, 16, 25].map(usadas)).toEqual([0, 6, 0, 8, 0, 0]); });
it('la cinta: si apenas roza sigue, y si toca de lleno cae muerta cerca de la red', () => {
  const cae = (sobre: number) => { const p = { pos: { x: 0, y: alturaRed(0)! + sobre * RADIO_PELOTA, z: 0.05 }, vel: { x: 0, y: 0, z: -22 }, giro: { x: 0, y: 0, z: 0 } }; for (let i = 0; i < 2000; i++) { const h = avanzar(p, 'dura').find((x) => x.tipo === 'bote'); if (h) return -(h as { z: number }).z; } return 99; };
  expect(cae(0.95)).toBeGreaterThan(cae(0.2) + 2); expect(cae(0.2)).toBeGreaterThan(0); expect(cae(0.2)).toBeLessThan(5);
});
