// El rival aprende de ti y tu equipo te lo cuenta: solo con datos suficientes y sin repetirse.
import { describe, expect, it } from 'vitest';
import { Lectura } from '../src/juego/lectura';
import { anotarPunto, nuevasStats } from '../src/juego/stats';
import { nuevoMarcador } from '../src/sim/arbitro';
describe('lectura', () => {
  it('sacar siempre igual se nota; cambiar sorprende', () => {
    const l = new Lectura(); expect(l.saco(0, 1)).toBe(0); for (let i = 0; i < 8; i++) l.saco(0, 1); expect(l.saco(0, 1)).toBeGreaterThan(0.8); expect(l.saco(0, -1)).toBeLessThan(-0.8);
    expect(l.saco(1, 1), 'cada cuadro se aprende por separado').toBe(0);
    const m = new Lectura(); let s = 0; for (let i = 0; i < 40; i++) s += m.saco(0, i % 2 ? 1 : -1); expect(s, 'variar nunca le regala nada').toBeLessThan(0);
  });
  it('busca el golpe que mas falla, y con pocos golpes no concluye nada', () => {
    const l = new Lectura(); l.pego('reves'); l.fallo('reves'); expect(Math.abs(l.debil())).toBeLessThan(0.05);
    for (let i = 0; i < 25; i++) { l.pego('reves'); l.pego('derecha'); if (i % 3 === 0) l.fallo('reves'); } expect(l.debil()).toBeGreaterThan(0.5);
    const d = new Lectura(); for (let i = 0; i < 25; i++) { d.pego('reves'); d.pego('derecha'); if (i % 3 === 0) d.fallo('derecha'); } expect(d.debil()).toBeLessThan(-0.5);
  });
  it('el consejo sale de los numeros, dice el lado correcto y no se repite seguido', () => {
    const s = [nuevasStats(), nuevasStats()] as [ReturnType<typeof nuevasStats>, ReturnType<typeof nuevasStats>], l = new Lectura(); expect(l.consejo(s)).toBeUndefined();
    for (let i = 0; i < 6; i++) l.saco(1, 1); expect(l.consejo(s)).toContain('izquierda siempre sacas abierto'); expect(l.consejo(s)).toBeUndefined();
    s[0].largos = 1; s[1].largos = 7; expect(l.consejo(s)).toContain('7 de 8 peloteos largos');
  });
  it('los puntos se cuentan por largo: hasta 4 golpes, de 5 a 8 y de 9 en adelante', () => {
    const s = [nuevasStats(), nuevasStats()] as [ReturnType<typeof nuevasStats>, ReturnType<typeof nuevasStats>], m = nuevoMarcador({ games: 4, sets: 1 } as any);
    for (const g of [1, 4, 5, 8, 9, 20]) anotarPunto(s, m, { tipo: 'punto', para: 0, motivo: 'Winner' } as any, { segundo: false, ultimo: 0, golpes: g, limpio: true, red: [false, false] });
    expect([s[0].cortos, s[0].medios, s[0].largos]).toEqual([2, 2, 2]);
  });
});
