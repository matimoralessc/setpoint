import { describe, expect, it } from 'vitest';
import { Orden } from '../src/red/sala';
import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { SOLTAR } from '../src/juego/partido';
import { espejo, PartidoRed, type Jugada } from '../src/red/partidoRed';
import { PASO, type Superficie } from '../src/sim/pelota';

/** Alguien con palanca y boton que mira solo su propio celular. */
function dedo(p: PartidoRed, semilla: number) {
  const rnd = azar(semilla); let ap = 0, desde = 0, sol = SOLTAR;
  return () => {
    const j = p.j[0], m = p.mando, c = p.campo(0);
    if (p.fase === 'previo') { m.x = m.y = 0; m.boton = p.sacador === 0 && p.t - p.tFase > 1.4; if (m.boton) desde = p.t; ap = rnd() * 1.6 - 0.8; }
    else if (p.fase === 'saque' && p.sacador === 0) { m.x = ap; m.boton = p.t - desde < 1.25 + ap * 0.1; }
    else if (p.fase === 'juego') {
      const b = p.botePara(0), pl = j.plan, va = !!pl && pl.t - p.t < 0.45; m.boton = va && pl!.t - p.t > sol;
      if (va) m.x = ap; else if (b) { const d = (pl ? pl.x : b.x) - j.x, dz = (pl ? pl.z : c * 12.5) - j.z; m.x = Math.abs(d) < 0.3 ? 0 : Math.sign(d) * c; m.y = Math.abs(dz) < 0.4 ? 0 : -Math.sign(dz) * c * 0.7; m.correr = Math.abs(d) > 2; }
      else { m.x = Math.abs(j.x) < 0.5 ? 0 : -Math.sign(j.x) * c * 0.8; m.y = Math.abs(j.z) < 12 ? -0.8 : 0; ap = rnd() * 1.6 - 0.8; sol = SOLTAR + (rnd() + rnd() + rnd() + rnd() - 2) * 0.07; }
    } else { m.boton = false; m.x = m.y = 0; }
  };
}
/** Dos celulares con demora `red` (segundos) y algo de temblor. Los mensajes llegan en orden, como en la conexion de verdad. */
export function dos(red: number, semilla: number, sup: Superficie, corte = 0) {
  let w = 0; const rnd = azar(semilla + 7), colas: { en: number; m: string }[][] = [[], []], ult = [0, 0];
  const manda = (a: 0 | 1) => (m: Jugada) => { ult[a] = Math.max(ult[a], w + red * (0.8 + rnd() * 0.6)); colas[a].push({ en: ult[a], m: JSON.stringify(m) }); };
  const aj = { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 } as const, F = { games: 4, sets: 1 }, reloj = () => w;
  const a = new PartidoRed(ficha('alcaraz'), ficha('sinner'), sup, F, aj, 0, true, 1, manda(0), reloj, azar(semilla)), b = new PartidoRed(ficha('sinner'), ficha('alcaraz'), sup, F, aj, 1, false, 1, manda(1), reloj, azar(semilla + 1));
  const P = [a, b], D = [dedo(a, semilla + 2), dedo(b, semilla + 3)], fallos: string[][] = [[], []], c = { golpes: 0, separa: 0, muestras: 0, lejos: 0, salto: 0, cortes: 0, motivos: {} as Record<string, number> };
  let ant = P.map((p) => ({ ...p.j[1] }));
  for (let i = 0; i < 1500 / PASO && !P.every((p) => p.fase === 'fin'); i++) {
    w = i * PASO;
    if (corte && i === Math.round(corte / PASO)) { colas[0].length = colas[1].length = 0; w += 1; a.reanudar(); c.cortes++; }
    P.forEach((p, q) => {
      while (colas[1 - q][0]?.en <= w) p.recibir(JSON.parse(colas[1 - q].shift()!.m));
      D[q](); p.paso();
      const coloca = p.sucesos.some((s) => s.tipo === 'cambio' || (s.tipo === 'turno' && s.coloca)), j = p.j[1]; if (!coloca) c.salto = Math.max(c.salto, Math.hypot(j.x - ant[q].x, j.z - ant[q].z));
      ant[q] = { ...j };
      for (const s of p.sucesos.splice(0)) { if (s.tipo === 'golpe' && !q) c.golpes++; if (s.tipo === 'fallo') { const f = s.fallo; fallos[q].push(f.tipo === 'punto' ? `${f.motivo} ${q ? 1 - f.para : f.para}` : f.tipo); if (!q && f.tipo === 'punto') c.motivos[f.motivo] = (c.motivos[f.motivo] ?? 0) + 1; } }
    });
    // En vuelo, cuando los dos ya saben del ultimo golpe, la pelota tiene que estar en el mismo sitio.
    if (a.fase === 'juego' && b.fase === 'juego' && a.golpes === b.golpes && a.punto.botes === b.punto.botes) { const x = a.pelota.pos, y = b.pelota.pos, d = Math.hypot(x.x - y.x, x.y - y.y, x.z - y.z); c.muestras++; c.separa += d; if (d > 0.4) c.lejos++; }
  }
  return { a, b, c, fallos };
}

describe('partido entre dos celulares', () => {
  for (const [red, sup, semilla] of [[0.02, 'dura', 1], [0.06, 'arcilla', 2], [0.12, 'pasto', 3], [0.2, 'dura', 4]] as const) it(`con ${red * 1000} ms de demora en ${sup} los dos ven el mismo partido`, () => {
    const { a, b, c, fallos } = dos(red, semilla, sup);
    console.log(red, a.marcador.cerrados[0]?.games, c.golpes, fallos[0].length, (c.separa / c.muestras).toFixed(3), (c.lejos / c.muestras).toFixed(4), c.salto.toFixed(3), JSON.stringify(c.motivos));
    expect(a.fase).toBe('fin'); expect(b.fase).toBe('fin');
    expect(fallos[1]).toEqual(fallos[0]); // mismas llamadas, en el mismo orden
    expect(espejo(b.marcador)).toEqual(a.marcador);
    expect(c.golpes / fallos[0].length).toBeGreaterThan(1.5);
    expect(c.separa / c.muestras).toBeLessThan(0.1); expect(c.lejos / c.muestras).toBeLessThan(0.1);
  });
  it('despues de un corte se repite el punto y el marcador sigue igual', () => {
    const { a, b, c } = dos(0.06, 9, 'dura', 40); expect(c.cortes).toBe(1); expect(a.fase).toBe('fin'); expect(espejo(b.marcador)).toEqual(a.marcador);
  });
});

describe('mensajes por dos caminos', () => {
  const lee = (t: string) => JSON.parse(t) as { e: string; i: number; m: object };
  it('usa cada mensaje una vez y en orden, llegue primero por donde llegue', () => {
    const a = new Orden(), b = new Orden(), r: object[] = []; a.empezar('uno'); const m = [0, 1, 2, 3, 4].map((v) => lee(a.sale({ v })));
    for (const i of [0, 2, 3, 0, 1, 4, 1, 2, 3, 4]) r.push(...b.entra(m[i])); expect(r).toEqual([0, 1, 2, 3, 4].map((v) => ({ v })));
  });
  it('si el camino directo muere, el del servidor completa lo que falta', () => {
    const a = new Orden(), b = new Orden(); a.empezar('uno'); const m = [0, 1, 2].map((v) => lee(a.sale({ v })));
    expect(b.entra(m[0])).toHaveLength(1); expect(b.entra(m[2])).toHaveLength(0); expect(b.entra(m[1])).toEqual([{ v: 1 }, { v: 2 }]);
  });
  it('despues de un corte no usa mensajes de antes', () => {
    const a = new Orden(), b = new Orden(); a.empezar('uno'); const v = lee(a.sale({ v: 0 })), viejo = lee(a.sale({ v: 1 })); b.entra(v); a.empezar('dos');
    expect(b.entra(lee(a.sale({ v: 9 })))).toEqual([{ v: 9 }]); expect(b.entra(viejo)).toEqual([]); expect(b.entra(lee(a.sale({ v: 10 })))).toEqual([{ v: 10 }]);
  });
});
