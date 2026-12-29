import { describe, expect, it } from 'vitest';
import { ATR } from '../src/juego/atributos';
import { costo, fichaDeCarrera, INICIO, mejorar, nuevaCarrera, ponerNotas, puestoDelMundo } from '../src/juego/carrera';
import { equipar, RAQUETA, ROPA } from '../src/juego/equipo';
import { ficha, INVENTADOS, JUGADORES } from '../src/juego/jugadores';
import { anotar, CALENDARIO, clasifica, crearCarrera, empezar, entra, miPartida, mundo, pasar, ranking, resultado, torneo, type Temporada } from '../src/juego/tour';

const elegir = (e: Temporada) => { e.menor = entra(e) ? undefined : entra(e, 'challenger') ? 'challenger' : 'futuro'; };
const semana = (e: Temporada, gano: () => boolean) => { elegir(e); empezar(e, true); let n = 0; while (miPartida(e) && n++ < 9) anotar(e, gano(), '4-2'); expect(e.listo).toBe(true); };

describe('modo carrera', () => {
  it('parte abajo, solo entra a los futuros y, por ser chileno, a Santiago con invitacion', () => {
    const e = crearCarrera(4, 1, 5); expect(mundo(e)).toBeGreaterThan(800); expect(entra(e)).toBe(false); expect(entra(e, 'challenger')).toBe(false); expect(entra(e, 'futuro')).toBe(true);
    for (const p of [0, 40, 120]) { e.antes.brisbane = { ...e.antes.brisbane, matias: p }; e.n = CALENDARIO.findIndex((x) => x.id === 'santiago'); expect(entra(e)).toBe(p === 120); }
  });
  it('el futuro da sus puntos y el torneo grande de esa semana se juega igual', () => {
    const e = crearCarrera(4, 1, 7), id = torneo(e).id; e.menor = 'futuro'; empezar(e, true); expect(e.cuadro![0]).toHaveLength(4); expect(e.cuadro![0].flatMap((p) => [p.a, p.b]).filter((x) => x.startsWith('inv'))).toHaveLength(7); expect(torneo(e).nombre).toMatch(/^Futuro de /);
    while (miPartida(e)) anotar(e, true, '4-1'); expect(e.ahora[id].matias).toBe(25); expect(Object.keys(e.ahora[id])).toHaveLength(9); expect(Math.max(...Object.values(e.ahora[id]))).toBe(250); expect(resultado(e, id)).toBe('Campeón'); expect(e.titulos).toHaveLength(1);
    expect(e.c!.xp).toBe(4 + 2 * 3 + 2); expect(ranking(e)).toHaveLength(25); expect(mundo(e)).toBeLessThan(620); pasar(e); expect(e.menor).toBeUndefined();
  });
  it('ganando siempre se llega arriba; ganando la mitad se sube de a poco', () => {
    const e = crearCarrera(4, 1, 3); const vi = new Set<string>(); for (let i = 0; i < 72; i++) { elegir(e); vi.add(e.menor ?? 'tour'); expect(e.menor !== undefined || clasifica(e)).toBe(true); semana(e, () => true); pasar(e); } expect(mundo(e)).toBe(1); expect([...vi]).toEqual(['futuro', 'challenger', 'tour']);
const fin: number[] = [], un: number[] = []; for (const q of [4, 11, 23, 42, 57]) { const m = crearCarrera(4, 1, q); let r = q; const dado = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 48; i++) { semana(m, () => dado() < (m.menor === 'futuro' ? 0.75 : m.menor ? 0.6 : 0.4)); pasar(m); if (i === 23) un.push(mundo(m)); } fin.push(mundo(m)); }
    const d = (l: number[]) => [...l].sort((a, b) => a - b)[2]; expect(d(un), `${un} / ${fin}`).toBeGreaterThan(40); expect(d(un), `${un} / ${fin}`).toBeLessThan(350); expect(d(fin), `${un} / ${fin}`).toBeLessThan(d(un) + 40);
  });
  it('el puesto del mundo baja con los puntos y nunca pasa a uno de los 25 que tiene mas', () => { let a = 999; for (let p = 0; p < 11000; p += 7) { const x = puestoDelMundo(p, 2); expect(x).toBeLessThanOrEqual(a); a = x; } expect(puestoDelMundo(9999, 5)).toBe(5); });
  it('mejorar gasta lo que cuesta y las notas vuelven al salir', () => {
    const antes = ATR.matias.reves, c = nuevaCarrera(); c.xp = 1; expect(mejorar(c, 'reves')).toBe(true); expect(c.notas.reves).toBe(INICIO.reves + 1); expect(mejorar(c, 'reves')).toBe(false); expect(costo(85)).toBeGreaterThan(costo(60));
    ponerNotas(c); expect(ATR.matias.reves).toBe(INICIO.reves + 1); const f = fichaDeCarrera(ficha('matias'), c); expect(f.estilo.piernas).toBeLessThan(ficha('matias').estilo.piernas); expect(f.gana1).toBeLessThan(ficha('matias').gana1); ponerNotas(); expect(ATR.matias.reves).toBe(antes);
    c.notas = { ...ATR.matias }; expect(fichaDeCarrera(ficha('matias'), c).estilo).toEqual(ficha('matias').estilo);
  });
  it('los inventados no se eligen y estan completos', () => { expect(INVENTADOS).toHaveLength(16); for (const f of INVENTADOS) { expect(JUGADORES).not.toContain(f); expect(ficha(f.id)).toBe(f); expect(Object.values(ATR[f.id]).every((x) => x >= 50 && x <= 72)).toBe(true); } });
  it('la ropa y la raqueta no cambian al jugador original', () => { const f = ficha('nadal'), g = equipar(f, 'coral', 'fuerza'); expect(g.camiseta).toBe(ROPA[2].c!.camiseta); expect(g.marco).toBe(RAQUETA[1].m); expect(f.marco).toBeUndefined(); expect(equipar(f, 'propia', 'propia')).toBe(f); });
});
