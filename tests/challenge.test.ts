import { describe, expect, it } from 'vitest';
import { ficha } from '../src/juego/jugadores';
import { CHALLENGES, Partido } from '../src/juego/partido';
import { PASO, type Superficie } from '../src/sim/pelota';

const azar = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const crear = (n: number, sup: Superficie = 'dura', a = 'federer', b = 'nadal') => { const p = new Partido(ficha(a), ficha(b), sup, { games: 4, sets: 1 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, [true, true], azar(n)); p.jueces = true; return p; };
const total = (p: Partido) => p.stats[0].puntos + p.stats[1].puntos;

describe('jueces y challenge', () => {
  it('el juez se equivoca poco: no en todos los partidos y nunca seguido', () => {
    const por: number[] = [];
    for (let n = 0; n < 10; n++) { const p = crear(n * 31 + 3); let malos = 0, ultimo = -99, vista: unknown; for (let i = 0; i < 900 / PASO && p.fase !== 'fin'; i++) { p.paso(); p.sucesos.length = 0; const m = p.marca; if (m && m !== vista) { vista = m; if (m.buena !== m.cantada) { malos++; expect(Math.abs(m.linea.m)).toBeLessThan(0.03); expect(total(p) - ultimo).toBeGreaterThan(10); ultimo = total(p); } } } por.push(malos); }
    expect(por.filter((x) => x === 0).length, por.join()).toBeGreaterThan(2); expect(Math.max(...por)).toBeLessThanOrEqual(1);
  });
  it('reclamar corrige cuando tiene razon y cuesta un challenge cuando no', () => {
    let bien = 0, mal = 0, repite = 0, jugando = 0;
    for (let n = 0; n < 14; n++) {
      const p = crear(n * 17 + 5, n % 2 ? 'dura' : 'pasto'); let vista: unknown;
      for (let i = 0; i < 900 / PASO && p.fase !== 'fin'; i++) {
        p.errores = 9; p.puntoError = -99; p.paso(); p.sucesos.length = 0; const m = p.marca; if (!m || m === vista) continue; vista = m;
        const l = m.cantada ? (m.pego ? 0 : 1) : m.pego; if (!p.puedePedir(l) || Math.abs(m.linea.m) > 0.08) continue;
        const enJuego = p.fase === "juego", base1 = total(p) - (p.fase === "juego" ? 0 : 1), antes = p.quedan[l], base = p.foto!.marcador.puntos.join(), tot = total(p), r = p.revisar(l); if (enJuego) jugando++;
        expect(r.acierta).toBe(m.buena !== m.cantada); expect(p.fase).toBe('pausa'); expect(p.sucesos.some((s) => s.tipo === 'fallo')).toBe(r.acierta || enJuego);
        if (r.acierta) { bien++; if (r.repite) { repite++; expect(p.marcador.puntos.join()).toBe(base); expect(p.segundo).toBe(false); } else expect(total(p) - base1).toBeLessThanOrEqual(1); }
        else { mal++; expect(p.quedan[l]).toBeLessThan(CHALLENGES + 1); if (!enJuego) expect(total(p)).toBe(tot); else expect(antes).toBeGreaterThan(0); }
        const j = p.marcador; expect(j.puntos.every((x) => x >= 0)).toBe(true); p.quedan = [3, 3];
      }
    }
    expect(bien).toBeGreaterThan(4); expect(mal).toBeGreaterThan(4); expect(repite).toBeGreaterThan(0); expect(jugando).toBeGreaterThan(2);
  }, 90000);
  it('en arcilla mirar la marca no se gasta, y sin challenges no se puede pedir en dura', () => {
    for (const sup of ['arcilla', 'dura'] as const) { const p = crear(9, sup); p.quedan = [0, 0]; let pudo = false; for (let i = 0; i < 500 / PASO && p.fase !== 'fin'; i++) { p.paso(); p.sucesos.length = 0; if (p.marca && (p.puedePedir(0) || p.puedePedir(1))) pudo = true; } expect(pudo).toBe(sup === 'arcilla'); }
  });
  it('los numeros del partido cuadran con el marcador', () => {
    const p = crear(21, 'dura', 'kyrgios', 'djokovic'); let ptos = 0, abajo = 0; p.jueces = false;
    for (let i = 0; i < 2500 / PASO && p.fase !== 'fin'; i++) { p.paso(); for (const s of p.sucesos) { if (s.tipo === 'fallo' && s.fallo.tipo === 'punto') ptos++; if (s.tipo === 'golpe' && s.tipoSaque === 'abajo') abajo++; } p.sucesos.length = 0; }
    expect(p.fase).toBe('fin'); const [a, b] = p.stats; expect(total(p)).toBe(ptos); expect(a.saques + b.saques).toBe(ptos); for (const s of p.stats) { expect(s.primeros).toBeLessThanOrEqual(s.saques); expect(s.quiebres).toBeLessThanOrEqual(s.chances); expect(s.rapido).toBeGreaterThan(120); expect(s.rapido).toBeLessThan(250); }
  });
  it('Kyrgios saca por abajo de vez en cuando y le resulta', () => {
    let abajo = 0, saques = 0, adentro = 0;
    for (let n = 0; n < 12; n++) { const p = crear(n * 7 + 2, 'dura', 'kyrgios', 'medvedev'); let ult = ''; for (let i = 0; i < 1500 / PASO && p.fase !== 'fin'; i++) { p.paso(); for (const s of p.sucesos) { if (s.tipo === 'golpe' && s.saque && s.quien === 0) { saques++; ult = s.tipoSaque ?? ''; if (ult === 'abajo') abajo++; } else if (ult === 'abajo' && (s.tipo === 'fallo' || s.tipo === 'golpe')) { if (!(s.tipo === 'fallo' && s.fallo.tipo === 'falta')) adentro++; ult = ''; } } p.sucesos.length = 0; } }
    expect(abajo / saques, `${abajo} de ${saques}`).toBeGreaterThan(0.01); expect(abajo / saques).toBeLessThan(0.15); expect(adentro / abajo, `${adentro} de ${abajo}`).toBeGreaterThan(0.6);
  });
});
