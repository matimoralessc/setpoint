import { describe, expect, it } from 'vitest';
import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { contactoMundo } from '../src/figura/golpes';
import { armaDe, juzgar, SOLTAR, type Nivel } from '../src/juego/partido';
import { Practica, type Ejercicio } from '../src/juego/practica';
import { PASO } from '../src/sim/pelota';

function practicar(e: Ejercicio, prep = 0.45, quien = 'matias', nivel: Nivel = 'medio', seg = 90, sol = SOLTAR) {
  const p = new Practica(ficha(quien), 'dura', { ayuda: 'media', nivel, rapidez: 1, carrera: 1 }, e, azar(5)), notas: Record<string, number> = {}, textos: Record<string, number> = {}, golpes = new Set<string>(), cal: number[] = [];
  let desde = 0, ya = false; // una vez apretado no suelta hasta pegar, como una mano real
  for (let i = 0; i < seg / PASO; i++) {
    const m = p.mando, pl = p.j[0].plan;
    if (e === 'saque') { if (p.fase === 'previo') { m.boton = p.t - p.tFase > 1.4; desde = p.t; } else m.boton = p.fase === 'saque' && p.t - desde < prep; }
    else { ya = p.fase === 'juego' && !p.j[0].pegado && !p.j[0].dejar && (ya || (!!pl && pl.t - p.t < prep)); m.boton = ya && !(pl && pl.t - p.t <= sol); }
    p.paso();
    for (const s of p.sucesos.splice(0)) { if (s.tipo === 'tiempo') notas[s.nota] = (notas[s.nota] ?? 0) + 1; if (s.tipo === 'practica') textos[s.texto] = (textos[s.texto] ?? 0) + 1; if (s.tipo === 'golpe' && s.quien === 0) { golpes.add(p.j[0].golpe!); cal.push(s.calidad); } }
  }
  return { p, textos, notas, golpes, c: p.cuenta, cal: cal.reduce((a, b) => a + b, 0) / (cal.length || 1) };
}
describe('aviso de tiempo', () => {
  it('distingue tarde, justo y temprano', () => { expect([-0.2, -0.06, 0.02, 0.06, 0.2].map((d) => juzgar(d).nota)).toEqual(['temprano', 'bien', 'justo', 'bien', 'tarde']); });
  it('mientras peor el tiempo, menos fuerza y mas error; temprano baja la pelota y tarde la alarga', () => {
    const r = [0, 0.06, 0.12, 0.2, 0.3].map((d) => juzgar(d)); for (let i = 1; i < r.length; i++) { expect(r[i].vel).toBeLessThan(r[i - 1].vel); expect(r[i].error).toBeGreaterThan(r[i - 1].error); }
    const t = juzgar(-0.2), l = juzgar(0.2); expect(t.alto).toBeLessThan(0); expect(l.alto).toBeGreaterThan(0); expect(Math.sign(t.lado)).toBe(-Math.sign(l.lado)); expect(juzgar(0.02).lado).toBe(0); expect(juzgar(0.2, 2).nota).not.toBe('justo');
  });
  it('soltar mal mete menos pelotas que soltar bien', () => {
    const b = practicar('drive', 0.6), t = practicar('drive', 0.9, 'matias', 'medio', 90, 0.45); const q = (r: typeof b) => r.c.adentro / r.c.tiros, d = JSON.stringify([b.c, b.notas, t.c, t.notas]);
    expect(b.notas.justo, d).toBeGreaterThan(10); expect(t.notas.temprano, d).toBeGreaterThan(10); expect(q(t), d).toBeLessThan(q(b) - 0.15); expect(q(t), d).toBeGreaterThan(0.1);
  });
  it('la nota coincide con la calidad real del golpe', () => {
    const j = practicar('drive', 0.5), t = practicar('drive', 0.12), a = practicar('drive', 0.9, 'matias', 'medio', 90, 0.4);
    expect(j.notas.justo, JSON.stringify([j.notas, t.notas, a.notas, j.cal, t.cal, a.cal])).toBeGreaterThan(10); expect(t.notas.tarde).toBeGreaterThan(10); expect(a.notas.temprano).toBeGreaterThan(5);
    expect(t.cal).toBeLessThan(j.cal - 0.1); expect(a.cal).toBeLessThan(j.cal - 0.02);
  });
  it('avisa si no se aprieta', () => { const r = practicar('drive', -1); expect(r.notas.nada).toBeGreaterThan(10); expect(r.c.adentro).toBe(0); expect(r.c.tiros).toBeGreaterThan(10); });
});
describe('practica', () => {
  it.each([['drive', 'matias', ['drive']], ['reves', 'matias', ['reves2']], ['reves', 'federer', ['reves1']], ['drive', 'nadal', ['drive']]] as const)('%s con %s usa solo ese golpe y entra', (e, q, g) => {
    const r = practicar(e, 0.45, q); expect([...r.golpes]).toEqual(g); expect(r.c.tiros).toBeGreaterThan(12); expect(r.c.adentro / r.c.tiros).toBeGreaterThan(0.55);
  });
  it.each(['facil', 'dificil'] as Nivel[])('la maquina llega con pelotas en nivel %s', (n) => { const r = practicar('drive', 0.5, 'matias', n); expect(r.c.tiros).toBeGreaterThan(12); expect(r.c.adentro / r.c.tiros).toBeGreaterThan(0.55); });
  it.each(['facil', 'medio', 'dificil'] as Nivel[])('la volea se pega en el aire, nivel %s', (n) => {
    const r = practicar('volea', 0.4, 'matias', n); expect([...r.golpes].every((x) => x.startsWith('volea'))).toBe(true); expect(r.c.adentro / r.c.tiros, JSON.stringify([r.textos, r.notas, r.cal, [...r.golpes]])).toBeGreaterThan(0.5);
  });
  it('el saque alterna de lado y se cuenta', () => { const r = practicar('saque', 1.3); expect(r.c.tiros).toBeGreaterThan(10); expect(r.c.adentro / r.c.tiros).toBeGreaterThan(0.4); expect(r.notas.perfecto).toBeGreaterThan(10); });
});
describe('armas', () => {
  const m = ficha('matias'), n = ficha('nadal');
  it('reconoce el drive cruzado de un diestro y de un zurdo', () => {
    const ld = Math.sign(contactoMundo(m, 'drive', -1).x);
    expect(armaDe(m, 'drive', 'normal', 1, 12, ld * 2, -ld * 3)).toBe('driveCruzado');
    expect(armaDe(n, 'drive', 'normal', 1, 12, -ld * 2, ld * 3)).toBe('driveCruzado');
    expect(armaDe(m, 'drive', 'normal', -1, -12, -ld * 2, ld * 3)).toBe('driveCruzado');
    expect(armaDe(m, 'drive', 'normal', 1, 12, ld * 2, ld * 3)).toBeUndefined();
  });
  it('definir solo vale dentro de la cancha y para quien lo tiene', () => {
    expect(armaDe(m, 'reves2', 'normal', 1, 9, 0, 0)).toBe('definir'); expect(armaDe(m, 'reves2', 'normal', 1, 12, 0, 0)).toBeUndefined();
    expect(armaDe(n, 'reves2', 'normal', 1, 9, 0, 0)).toBeUndefined();
  });
});
