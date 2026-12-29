import { describe, expect, it } from 'vitest';
import { ficha } from '../src/juego/jugadores';
import { Partido, RELOJ } from '../src/juego/partido';
import { PASO } from '../src/sim/pelota';

const azar = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const crear = (n: number, auto: [boolean, boolean] = [true, true], a = 'federer', b = 'nadal', saca?: 0 | 1) => { const p = new Partido(ficha(a), ficha(b), 'dura', { games: 4, sets: 1 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, auto, azar(n), saca); p.jueces = true; p.revisa = false; return p; };
const corre = (p: Partido, seg: number, hasta: () => boolean) => { for (let i = 0; i < seg / PASO; i++) { if (hasta()) return true; p.sucesos.length = 0; p.paso(); } return hasta(); };

describe('conducta', () => {
  it('romper la raqueta: advertencia, despues punto y despues game; solo tras perder un game', () => {
    const p = crear(4); expect(p.puedeRomper(0)).toBe(false); p.romper(0); expect(p.conducta[0]).toBe(0);
    let veces = 0, l: 0 | 1 | undefined;
    for (let k = 0; k < 9 && veces < 3; k++) {
      if (!corre(p, 400, () => p.fase === 'fin' || (p.duele !== undefined && p.fase === 'pausa' && (l === undefined || p.duele === l) && p.puedeRomper(p.duele)))) break; if (p.fase === 'fin') break;
      l = p.duele!; const q = l === 0 ? 1 : 0, antes = [...p.marcador.puntos], games = p.marcador.games[q]; p.romper(l); expect(p.puedeRomper(l)).toBe(false); corre(p, 2.5, () => p.conducta[l!] === veces + 1); veces++;
      expect(p.conducta[l]).toBe(veces); if (veces === 1) expect(p.marcador.puntos).toEqual(antes); if (veces === 2) expect(p.marcador.puntos[q]).toBe(antes[q] + 1); if (veces === 3) expect(p.marcador.games[q] === games + 1 || p.marcador.ganador !== undefined || p.marcador.games[q] === 0).toBe(true);
      corre(p, 8, () => p.fase !== 'pausa'); expect(['previo', 'saque', 'fin']).toContain(p.fase);
    }
    expect(veces).toBeGreaterThan(1);
  });
  it('el reloj avisa una vez, despues quita el primer saque, y el partido sigue', () => {
    const p = crear(2, [false, true], 'federer', 'nadal', 0); expect(p.reloj).toBeGreaterThan(RELOJ - 1);
    expect(corre(p, RELOJ + 2, () => p.tiempos[0] === 1)).toBe(true); expect(p.fase).toBe('previo'); expect(p.reloj).toBeGreaterThan(5); expect(p.segundo).toBe(false);
    expect(corre(p, 20, () => p.tiempos[0] === 2)).toBe(true); expect(corre(p, 6, () => p.fase === 'previo')).toBe(true); expect(p.segundo).toBe(true); expect(p.reloj).toBeUndefined(); expect(p.marcador.puntos).toEqual([0, 0]);
  });
  it('sin jueces no hay reloj ni lesiones', () => { const p = crear(2, [false, true], 'federer', 'nadal', 0); p.jueces = false; corre(p, 40, () => false); expect(p.fase).toBe('previo'); expect(p.tiempos).toEqual([0, 0]); });
});

describe('viento y lesiones', () => {
  it('con viento fuerte se falla mas, pero el partido se juega igual', () => {
    const mide = (v?: { x: number; z: number }) => { let golpes = 0, puntos = 0; for (let n = 0; n < 4; n++) { const p = crear(n * 13 + 1); p.viento = v; for (let i = 0; i < 260 / PASO && p.fase !== 'fin'; i++) { p.sucesos.length = 0; p.paso(); for (const s of p.sucesos) { if (s.tipo === 'golpe') golpes++; if (s.tipo === 'fallo') puntos++; } } } return golpes / puntos; };
    const calma = mide(), sopla = mide({ x: 6, z: 3 }); expect(sopla, `${calma} ${sopla}`).toBeGreaterThan(1.6); expect(sopla).toBeLessThan(calma * 1.15);
  });
  it('la lesion pide estar agotado y pasa a lo mas una vez', () => {
    let fresco = 0, agotado = 0, max = 0;
    for (const cansado of [false, true]) for (let n = 0; n < 5; n++) { const p = crear(n * 7 + 2); let c = 0; for (let i = 0; i < 260 / PASO && p.fase !== 'fin'; i++) { p.sucesos.length = 0; if (cansado) p.j[0].aliento = Math.min(p.j[0].aliento, 0.1); else for (const j of p.j) j.aliento = Math.max(j.aliento, 0.5); p.paso(); for (const s of p.sucesos) if (s.tipo === 'lesion' && !s.fisio) c++; } max = Math.max(max, c); if (cansado) agotado += c; else fresco += c; }
    expect(fresco).toBe(0); expect(max).toBeLessThanOrEqual(1); expect(agotado).toBeLessThan(5);
  });
});
it('el Gran Willy sale cuando se atreve, desde el fondo, y casi siempre pasa la red', () => {
  let hechos = 0, red = 0; for (let n = 0; n < 6; n++) { const p = crear(n, [true, true], 'federer', 'kyrgios'); let ultimo = false; for (let i = 0; i < 260 / PASO && p.fase !== 'fin'; i++) { p.j[1].willy = p.fase === 'juego'; p.sucesos.length = 0; p.paso(); for (const s of p.sucesos) { if (s.tipo === 'golpe') { ultimo = s.quien === 1 && p.j[1].golpe === 'willy'; if (ultimo) { hechos++; expect(Math.abs(p.j[1].z)).toBeGreaterThan(9.5); } } else if (s.tipo === 'fallo' && s.fallo.tipo === 'punto' && ultimo) { if (s.fallo.motivo === 'A la red') red++; ultimo = false; } } } }
  expect(hechos).toBeGreaterThan(3); expect(red / hechos).toBeLessThan(0.35);
});
