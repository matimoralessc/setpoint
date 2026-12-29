// Anatomia en un partido de verdad: los brazos no atraviesan el tronco, la cabeza ni el otro brazo, y no se dan vuelta de golpe.
import { expect, it } from 'vitest';
import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { Partido, T_SAQUE } from '../src/juego/partido';
import { Figura } from '../src/figura/figura';
import { PASO } from '../src/sim/pelota';
import { cruces, pasos, torcion } from './cuerpo';
it.each([['sinner', 'alcaraz', 'dura', 3], ['nadal', 'djokovic', 'arcilla', 5]] as const)('%s contra %s en %s', async (a, b, sup, semilla) => {
  await pasos(); const p = new Partido(ficha(a), ficha(b), sup, { games: 4, sets: 1 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, [true, true], azar(semilla), 0), F = p.j.map((j) => new Figura(j.f)); F.forEach((f) => { (f as any).tiempo = 1; });
  let n = 0, hondo = 0, peor = 0, cabeza = 0, vueltas = 0, graves = 0; const ant: Record<string, number>[] = [{}, {}], dt = PASO * 4;
  for (let i = 0; i < 120 / PASO && p.fase !== 'fin'; i++) { p.paso(); p.sucesos.length = 0; if (i % 4) continue; const { x, y, z } = p.pelota.pos;
    p.j.forEach((j, k) => { const f = F[k], saca = p.fase === 'previo' && k === p.sacador && Math.hypot(j.vx, j.vz) < 0.9;
      f.actualizar({ x: j.x, z: j.z, vx: j.vx, vz: j.vz, frente: -p.campo(k as 0 | 1), golpe: j.golpe ?? (saca ? 'saque' : undefined), lazo: j.lazo, t: j.golpe ? j.clip : -T_SAQUE, punto: j.golpe ? j.punto : undefined, mira: { x, y, z }, animo: p.fase === 'pausa' ? 'relajo' : undefined, salto: p.t - j.salto, desl: j.desl }, dt);
      const c = cruces(f), m = Math.max(c.tronco, c.brazos); n++; if (m > 4) hondo++; if (m > 11 || c.cabeza > 1) graves++; peor = Math.max(peor, m); cabeza = Math.max(cabeza, c.cabeza);
      for (const h of ['homD', 'homI'] as const) { const t = torcion(f, h, 'pecho'), o = ant[k][h]; if (o !== undefined) { let d = Math.abs(t - o); if (d > 180) d = 360 - d; if (d / dt > 2600) vueltas++; } ant[k][h] = t; } }); }
  const dice = `${n} cuadros, ${hondo} con mas de 4 cm, peor ${peor.toFixed(1)} cm, cabeza ${cabeza.toFixed(1)}, vueltas ${vueltas}, graves ${graves}`; if (process.env.VER) process.stderr.write(dice + '\n');
  expect(hondo / n, dice).toBeLessThan(0.004); expect(peor, dice).toBeLessThan(15); expect(cabeza, dice).toBeLessThan(3); expect(graves / n, dice).toBeLessThan(0.0005); /* un choque de un cuadro suelto depende del partido que toque: medido en 12 partidos pasa en casi la mitad */ expect(vueltas / n, dice).toBeLessThan(0.002);
}, 110000);
