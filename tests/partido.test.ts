import { describe, expect, it } from 'vitest';
import type { Superficie } from '../src/sim/pelota';
import { humano } from './humano';
import { jugar } from './jugar';

describe('partido completo', () => {
  it.each(['arcilla', 'pasto', 'dura'] as Superficie[])('en %s termina con un ganador y un marcador valido', (sup) => {
    const { p, c } = jugar('alcaraz', 'sinner', sup, 'medio', 7);
    expect(p.fase).toBe('fin');
    const [x, y] = p.marcador.cerrados[0].games; expect(Math.max(x, y)).toBeGreaterThanOrEqual(4); expect(Math.max(x, y)).toBeLessThanOrEqual(5);
    expect(c.puntos).toBeGreaterThan(15);
    expect(c.salto).toBeLessThan(0.05); // nadie se teletransporta, salvo entre puntos, detras de la cortina
  });
});
describe('jugador con palanca y boton', () => {
  it('juega un set entero contra la maquina y gana puntos', () => {
    const { p, c } = humano('facil', 'media', 'dura', 3);
    expect(p.fase).toBe('fin'); expect(c.ganados).toBeGreaterThan(5); expect(c.golpes).toBeGreaterThan(10);
  });
  it('si no aprieta nunca, la pelota pasa y pierde el punto', () => {
    const { c } = humano('medio', 'media', 'dura', 3, -1);
    expect(c.golpes).toBe(0);
  });
});
