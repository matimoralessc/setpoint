import { describe, expect, it } from 'vitest';
import { ATR } from '../src/juego/atributos';
import { CIEN, FILAS, PROTEGIDOS, QUALY, RETIRADOS } from '../src/juego/inscritos';
import { ficha, INSCRITOS, JUGADORES, partir } from '../src/juego/jugadores';
import { anotar, crearTorneo, empezar, inscritos, marca, miPartida, nombreRonda, SLAMS, type Temporada } from '../src/juego/tour';
const nuevo = (yo: string, s: number, id = 'australia') => { const e = crearTorneo(yo, id, 4, 1, s); empezar(e, true); return e; };
const donde = (e: Temporada, id: string) => e.cuadro![0].flatMap((p) => [p.a, p.b]).indexOf(id);
describe('torneo de 128', () => {
  it('son 100 por ranking, 4 protegidos, 8 retirados y 16 de la qualy, todos con ficha y notas', () => {
    expect([CIEN.length, PROTEGIDOS.length, RETIRADOS.length, QUALY.length]).toEqual([100, 4, 8, 16]); expect(new Set(inscritos('rios')).size).toBe(128); expect(FILAS).toHaveLength(104); expect(new Set([...JUGADORES, ...INSCRITOS].map((x) => x.id)).size).toBe(129);
    for (const id of inscritos('matias')) { expect(ficha(id).id).toBe(id); expect(partir(ficha(id).nombre)[1].length, id).toBeGreaterThan(id === 'matias' ? 0 : 1); for (const v of Object.values(ATR[id])) { expect(v, id).toBeGreaterThanOrEqual(48); expect(v, id).toBeLessThanOrEqual(100); } }
  });
  it('se puede jugar con cualquiera del menu', () => { for (const j of JUGADORES) { const e = nuevo(j.id, 3); expect(new Set(e.cuadro![0].flatMap((p) => [p.a, p.b])).size).toBe(128); expect(miPartida(e), j.id).toBeDefined(); } });
  it('los cabezas de serie no se topan antes de tiempo', () => {
    for (let s = 1; s < 60; s++) { const e = nuevo('rios', s), p = CIEN.slice(0, 32).map((id) => donde(e, id)); expect(p[0]).toBe(0); expect(p[1]).toBe(127);
      for (const [n, tam] of [[2, 64], [4, 32], [8, 16], [16, 8], [32, 4]]) expect(new Set(p.slice(0, n).map((x) => Math.floor(x / tam))).size, `${n} en ${s}`).toBe(n);
      const rival = (i: number, tam: number) => p.findIndex((x, k) => k !== i && Math.floor(x / tam) === Math.floor(p[i] / tam)); for (let i = 0; i < 8; i++) expect(rival(i, 8)).toBeGreaterThanOrEqual(24); }
  });
  it('ganarlo son siete partidos; si pierdo, sigue solo hasta el campeon', () => {
    for (const id of SLAMS) { const e = nuevo('rios', 8, id), r: string[] = []; while (miPartida(e)) { r.push(nombreRonda(e.cuadro!.at(-1)!.length)); anotar(e, true, '4-2'); } expect(r).toEqual(['Primera ronda', 'Segunda ronda', 'Tercera ronda', 'Octavos de final', 'Cuartos de final', 'Semifinal', 'Final']); expect(e.titulos).toEqual([{ id, ano: 1 }]); expect(e.listo).toBe(true); }
    const e = nuevo('matias', 4); anotar(e, false, '2-4'); expect(e.listo).toBe(true); expect(e.cuadro!.map((x) => x.length)).toEqual([64, 32, 16, 8, 4, 2, 1]); expect(e.cuadro!.at(-1)![0].g).toBeTruthy(); expect(e.titulos).toHaveLength(0);
  });
  it('se guarda a medias y sigue igual', () => { const e = nuevo('nadal', 6), c = JSON.parse(JSON.stringify(e)) as Temporada; anotar(e, true, '4-1'); anotar(c, true, '4-1'); expect(c).toEqual(e); });
  it('ganan casi siempre los mejores, pero hay sorpresas', () => {
    const g: Record<string, number> = {}; let cab = 0; const N = 300; for (let s = 0; s < N; s++) { const e = nuevo('matias', s * 7 + 1); anotar(e, false, '0-4'); const w = e.cuadro!.at(-1)![0].g!; g[w] = (g[w] ?? 0) + 1; cab += e.cuadro![4].flatMap((p) => [p.a, p.b]).filter((x) => /^\d/.test(marca(x)) || marca(x) === 'WC').length / 8; }
    const l = Object.entries(g).sort((a, b) => b[1] - a[1]); if (process.env.VER) process.stderr.write(l.map((x) => x.join(' ')).join(', ') + ` | cuartos ${cab / N}\n`);
    expect(cab / N).toBeGreaterThan(0.75); expect(cab / N).toBeLessThan(0.99); expect(l.length).toBeGreaterThan(5); expect(l[0][1] / N).toBeLessThan(0.5);
  });
});
