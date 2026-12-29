import { describe, expect, it } from 'vitest';
import { humano } from './humano';
import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { SAQUES, SOLTAR, type Gesto, type TipoSaque } from '../src/juego/partido';
import { lanzar, resolverCurva, resolverDejada } from '../src/juego/tiro';
import { Practica, type Ejercicio } from '../src/juego/practica';
import { dentroSaque, dentroSingles, margenSaque, margenSingles } from '../src/sim/arbitro';
import { avanzar, PASO, type Pelota } from '../src/sim/pelota';
import { agrupar, elegir } from '../src/sonido/sonido';
import { jugar } from './jugar';

/** Practica deslizando el boton hacia un golpe, manteniendolo o con un toque rapido. */
function desliza(e: Ejercicio, gesto: Gesto | undefined, corto = false, seg = 90) {
  const p = new Practica(ficha('matias'), 'arcilla', { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, e, azar(7)), textos: Record<string, number> = {}, golpes = new Set<string>(); let ini = -1;
  for (let i = 0; i < seg / PASO; i++) {
    const j = p.j[0], pl = j.plan, listo = p.fase === 'juego' && !j.pegado && !j.dejar; if (!listo) ini = -1; else if (ini < 0 && pl && pl.t - p.t < 0.5) ini = p.t;
    p.mando.boton = ini >= 0 && (corto ? p.t - ini < 0.1 : !pl || pl.t - p.t > SOLTAR); if (ini < 0) p.mando.gesto = undefined; else if (p.t - ini > 0.05) p.mando.gesto = gesto; p.paso();
    for (const s of p.sucesos.splice(0)) { if (s.tipo === 'practica') textos[s.texto] = (textos[s.texto] ?? 0) + 1; if (s.tipo === 'golpe' && s.quien === 0) golpes.add(j.golpe!); }
  }
  return { textos, golpes: [...golpes], c: p.cuenta };
}
describe('un golpe por cada lado hacia donde se desliza', () => {
  it.each([['cortado', 'cortado', 'cortado'], ['dejada', 'dejada', 'dejada'], ['globo', 'globo', 'globo'], ['smash', undefined, 'smash']] as const)('%s', (e, gesto, nombre) => {
    for (const corto of e === 'smash' ? [false] : [false, true]) { const r = desliza(e, gesto, corto), d = JSON.stringify([corto, r]); expect(r.golpes.length, d).toBeGreaterThan(0); expect(r.golpes.every((g) => g.startsWith(nombre)), d).toBe(true); expect(r.c.tiros, d).toBeGreaterThan(9); expect(r.c.adentro / r.c.tiros, d).toBeGreaterThan(0.5); }
  });
  it('topspin', () => { const r = desliza('topspin', 'topspin'), d = JSON.stringify(r); expect(r.golpes.every((g) => /^(drive|reves)/.test(g)), d).toBe(true); expect(r.c.adentro / r.c.tiros, d).toBeGreaterThan(0.6); });
  it('sin deslizar no cuenta como cortado, tampoco con un toque', () => { for (const corto of [false, true]) { const r = desliza('cortado', undefined, corto); expect(r.c.adentro).toBe(0); expect(r.textos['Desliza a la izquierda']).toBeGreaterThan(5); } });
  it('el topspin pasa mas alto y con mas vuelta que el normal', () => {
    const alto = (g?: Gesto) => { const p = new Practica(ficha('matias'), 'dura', { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, 'drive', azar(7)); let ini = -1, suma = 0, n = 0, max = 0;
      for (let i = 0; i < 60 / PASO; i++) { const j = p.j[0], pl = j.plan, listo = p.fase === 'juego' && !j.pegado && !j.dejar; if (!listo) ini = -1; else if (ini < 0 && pl && pl.t - p.t < 0.5) ini = p.t; p.mando.boton = ini >= 0 && (!pl || pl.t - p.t > SOLTAR); p.mando.gesto = g; const z0 = p.pelota.pos.z; p.paso(); if (p.fase === 'juego' && z0 > 0 && p.pelota.pos.z <= 0) { suma += p.pelota.pos.y; n++; max = Math.max(max, Math.hypot(p.pelota.giro.x, p.pelota.giro.y, p.pelota.giro.z)); } p.sucesos.length = 0; } expect(n).toBeGreaterThan(5); return [suma / n, max]; };
    const [n, vn] = alto(), [t, vt] = alto('topspin'); expect(t).toBeGreaterThan(n + 0.15); expect(vt).toBeGreaterThan(vn + 80);
  });
});
describe('dejada y saques', () => {
  it.each([[-1, 1, 2], [0, 1.9, 3.3], [1, 5, 7.5]])('con Federer desde el fondo, palanca %s, pica entre %s y %s m de la red', (y, a, b) => {
    const t: { z: number; de: number; pasa: boolean }[] = [], cs = [8, 9, 10].map((s) => humano('medio', 'media', 'dura', s, 0.45, 0.04, 'dejada', {}, 'federer', y, t).c), red = cs.reduce((q, c) => q + (c.motivosEnContra['A la red'] ?? 0) + (c.motivosEnContra['No pasó la red'] ?? 0), 0), z = t.filter((x) => x.pasa).map((x) => x.z).sort((p, q) => p - q), m = z[z.length >> 1];
    expect(z.length).toBeGreaterThan(45); expect(m).toBeGreaterThan(a); expect(m).toBeLessThan(b); expect(red / t.length).toBeLessThan(0.15);
  });
  it('la dejada cruza y pica corta desde cualquier parte de la cancha', () => {
    for (const z of [9, 12.8, 15]) for (const y of [0.45, 1, 1.3]) for (const zz of [1.7, 2.5, 6]) {
      const p = { x: 1, y, z }, r = resolverDejada(p, { x: -2.5, z: -zz, rapidez: 12, efecto: -290, margen: 0.5 }), o = lanzar(r.dir, r.rapidez, r.elev, -290), b: Pelota = { pos: { ...p }, vel: o.vel, giro: o.giro }; let pica = 9, red = false;
      for (let i = 0; i < 4 / PASO && pica === 9; i++) for (const h of avanzar(b, 'arcilla')) if (h.tipo === 'red') red = true; else pica = h.z;
      expect(red).toBe(false); expect(Math.abs(pica + zz), `${z} ${y} ${zz}: ${pica}`).toBeLessThan(0.3);
    }
  });
  it('cada saque pica donde se apunta: el cortado se abre y el liftado salta al otro lado', () => {
    const saca = (n: TipoSaque, mano: number) => { const S = SAQUES[n], p = { x: 0.95, y: 2.8, z: 12.2 }, cu = { lado: S.lado * mano, riel: S.riel * mano }, r = resolverCurva(p, { x: -2, z: -5.5, rapidez: 50 * S.rap, efecto: S.efecto, margen: S.margen }, cu, 'dura'), o = lanzar(r.dir, r.rapidez, r.elev, S.efecto, cu), b: Pelota = { pos: { ...p }, vel: o.vel, giro: o.giro };
      let x = 0, z = 0, alto = 0, botes = 0, fin = 0; for (let i = 0; i < 3 / PASO && !botes || b.pos.z > -12 && i < 900; i++) { for (const h of avanzar(b, 'dura')) if (h.tipo === 'bote' && !botes++) { x = h.x; z = h.z; } if (botes) { alto = Math.max(alto, b.pos.y); fin = b.pos.x; } } return { x, z, alto, fin, v: r.rapidez }; };
    const pl = saca('plano', 1), co = saca('cortado', 1), li = saca('liftado', 1), zu = saca('cortado', -1);
    for (const s of [pl, co, li, zu]) { expect(Math.abs(s.x + 2)).toBeLessThan(0.1); expect(Math.abs(s.z + 5.5)).toBeLessThan(0.15); }
    expect(co.fin).toBeLessThan(pl.fin - 0.4); expect(zu.fin).toBeGreaterThan(co.fin + 0.8); expect(li.fin).toBeGreaterThan(pl.fin + 0.6); expect(li.alto).toBeGreaterThan(pl.alto + 0.1); expect(pl.v).toBeGreaterThan(co.v); expect(co.v).toBeGreaterThan(li.v);
  });
});
describe('ojo de halcon', () => {
  it('el margen dice lo mismo que el arbitro', () => { const a = azar(3); for (let i = 0; i < 4000; i++) { const x = (a() - 0.5) * 10, z = a() * 13, sx = a() < 0.5 ? -1 : 1; expect(margenSingles(x, z) >= 0).toBe(dentroSingles(x, z)); expect(margenSaque(x, z, sx) >= 0).toBe(dentroSaque(x, z, sx, 1)); } });
});
describe('rival variado', () => {
  it('casi nunca hace tres veces seguidas lo mismo', () => {
    const cuenta: Record<string, number> = {}; let tres = 0, n = 0;
    for (let k = 0; k < 18; k++) { const { ideas } = jugar('djokovic', 'garin', 'dura', 'medio', 11 + k * 7); ideas.forEach((x, i) => { cuenta[x] = (cuenta[x] ?? 0) + 1; n++; if (i > 1 && ideas[i - 1] === x && ideas[i - 2] === x) tres++; }); }
    expect(Object.keys(cuenta).length, JSON.stringify(cuenta)).toBeGreaterThanOrEqual(7); expect(Math.max(...Object.values(cuenta)) / n, JSON.stringify(cuenta)).toBeLessThan(0.5); expect(tres / n).toBeLessThan(0.1);
  });
});
describe('sonidos', () => {
  it('agrupa versiones y usa el general si falta el especifico', () => { const g = agrupar({ './archivos/golpe-1.mp3': 'a', './archivos/golpe-2.mp3': 'b', './archivos/bote-dura.ogg': 'c' }); expect(g).toEqual({ golpe: ['a', 'b'], 'bote-dura': ['c'] }); expect(elegir(g, ['golpe-fuerte', 'golpe'])).toBe('golpe'); expect(elegir(g, ['red'])).toBeUndefined(); });
});
