import { describe, expect, it } from 'vitest';
import { anotar, CALENDARIO, clasifica, crear, empezar, miPartida, pasar, puesto, PUNTOS, ranking, resultado, torneo, type Temporada } from '../src/juego/tour';
const jugar = (e: Temporada, gano: () => boolean) => { empezar(e, true); let n = 0; while (miPartida(e) && n++ < 9) anotar(e, gano(), '4-2'); return n; };
describe('temporada', () => {
  it('parto ultimo y sin puntos; el resto tiene los del ano anterior', () => {
    const e = crear('matias', 4, 1, 5), r = ranking(e); expect(puesto(e)).toBe(25); expect(r[24].puntos).toBe(0); expect(r[0].puntos).toBeGreaterThan(3000); expect(e.ano).toBe(1); expect(e.n).toBe(0);
    if (process.env.VER) for (const s of [1, 2, 3]) console.log(ranking(crear('matias', 4, 1, s)).map((x) => `${x.id} ${x.puntos}`).join(', '));
  });
  it('cada cuadro tiene 16 u 8 jugadores distintos y termina con un campeon', () => {
    const e = crear('matias', 6, 2, 8);
    for (let i = 0; i < CALENDARIO.length; i++) {
      const to = torneo(e), n = to.cat === 'doscientos' || to.cat === 'finales' ? 8 : 16; jugar(e, () => false);
      const todos = e.cuadro![0].flatMap((p) => [p.a, p.b]); expect(new Set(todos).size, to.id).toBe(n); expect(e.cuadro!.at(-1)).toHaveLength(1); expect(e.cuadro!.flat().every((p) => p.g === p.a || p.g === p.b)).toBe(true); expect(e.listo).toBe(true);
      const pts = Object.values(e.ahora[to.id]).sort((a, b) => b - a); expect(pts).toHaveLength(n); expect(pts[0]).toBe(PUNTOS[to.cat][0]); expect(pts[1]).toBe(PUNTOS[to.cat][1]); expect(pts[n - 1]).toBe(PUNTOS[to.cat][Math.log2(n)]);
      pasar(e);
    }
    expect(e.ano).toBe(2); expect(e.n).toBe(0); expect(e.ganados).toBe(0);
  });
  it('ganando todo llego al numero uno y con un titulo por torneo', () => {
    const e = crear('rios', 4, 1, 3); for (let i = 0; i < CALENDARIO.length; i++) { expect(clasifica(e), torneo(e).id).toBe(true); const n = jugar(e, () => true); expect(n).toBe(Math.log2(e.cuadro![0].length * 2)); expect(resultado(e, torneo(e).id)).toBe('Campeón'); pasar(e); }
    expect(puesto(e)).toBe(1); expect(e.titulos).toHaveLength(CALENDARIO.length); expect(e.mejor).toBe(1);
  });
  it('los puntos del ano anterior se pierden al jugar de nuevo el torneo', () => {
    const e = crear('matias', 4, 1, 4); jugar(e, () => true); pasar(e); expect(ranking(e).find((x) => x.id === 'matias')!.puntos).toBe(250);
    while (!(e.ano === 2 && e.n === 0)) { empezar(e, false); pasar(e); } expect(ranking(e).find((x) => x.id === 'matias')!.puntos).toBe(250); empezar(e, false); expect(ranking(e).find((x) => x.id === 'matias')!.puntos).toBe(0);
  });
  it('a las Finales no entro si no estoy entre los ocho primeros', () => { const e = crear('matias', 4, 1, 6); while (torneo(e).cat !== 'finales') { empezar(e, false); pasar(e); } expect(clasifica(e)).toBe(false); empezar(e, true); expect(e.listo).toBe(true); expect(e.ahora.finales.matias).toBeUndefined(); });
  it('se guarda y se recupera igual', () => { const e = crear('matias', 4, 1, 9); empezar(e, true); const c = JSON.parse(JSON.stringify(e)) as Temporada; anotar(e, true, '4-1'); anotar(c, true, '4-1'); expect(c).toEqual(e); });
});
