import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { Partido, SOLTAR, type Gesto, type Ayuda, type Nivel } from '../src/juego/partido';
import { PASO, type Superficie } from '../src/sim/pelota';

/** Un jugador que solo usa palanca y boton, como en el celular. prep = segundos de anticipacion. */
export function humano(nivel: Nivel, ayuda: Ayuda, sup: Superficie, semilla: number, prep = 0.45, pulso = 0.04, gesto?: Gesto, notas: Record<string, number> = {}, quien = 'matias', apunta = 0, tiros: { z: number; de: number; pasa: boolean }[] = [], rival = 'alcaraz', sede?: string) {
  const p = new Partido(ficha(quien), ficha(rival), sup, { games: 4, sets: 1 }, { ayuda, nivel, rapidez: 1, carrera: 1 }, [false, true], azar(semilla)), rnd = azar(semilla + 99);
  p.sede = sede;
  const c = { ganados: 0, puntos: 0, motivosEnContra: {} as Record<string, number>, golpes: 0, calidad: 0, faltas: 0, saques: 0 };
  let espera: number | undefined; let ap = 0, desde = 0, sol = SOLTAR; // suelta cerca del ideal, con el error de una mano real (desviacion pulso)
  for (let i = 0; i < 2400 / PASO && p.fase !== 'fin'; i++) {
    const j = p.j[0], m = p.mando, campo = p.campo(0);
    if (p.fase === 'previo') { m.x = m.y = 0; m.boton = p.sacador === 0 && p.t - p.tFase > 1.6; if (m.boton) desde = p.t; ap = rnd() * 1.6 - 0.8; }
    else if (p.fase === 'saque' && p.sacador === 0) { m.x = ap; m.boton = p.t - desde < 1.25 + ap * 0.1; }
    else if (p.fase === 'juego') {
      const b = p.botePara(0), pl = j.plan, va = !!pl && pl.t - p.t < prep; m.boton = va && pl!.t - p.t > sol;
      m.gesto = va ? gesto : undefined; if (va) { m.x = ap; if (gesto === 'dejada') m.y = apunta; } else if (b) { const d = (pl ? pl.x : b.x) - j.x, dz = (pl ? pl.z : campo * 12.5) - j.z; m.x = Math.abs(d) < 0.3 ? 0 : Math.sign(d) * campo; m.y = Math.abs(dz) < 0.4 ? 0 : -Math.sign(dz) * campo * 0.7; m.correr = Math.abs(d) > 2; }
      else { const d = -j.x; m.x = Math.abs(d) < 0.5 ? 0 : Math.sign(d) * campo * 0.8; m.y = Math.abs(j.z) < 12 ? -0.8 : 0; ap = rnd() * 1.6 - 0.8; sol = SOLTAR + (rnd() + rnd() + rnd() + rnd() - 2) * 1.73 * pulso; }
    } else { m.boton = false; m.x = m.y = 0; }
    p.paso();
    // Donde pica la dejada propia: el primer bote despues de pegar.
    if (gesto === 'dejada' && p.fase === 'juego' && espera !== undefined && p.punto.botes > 0 && (p as unknown as { ultimo: number }).ultimo === 0) { tiros.push({ z: -p.pelota.pos.z * campo, de: espera, pasa: p.pelota.pos.z * campo < 0 }); espera = undefined; }
    if (p.fase === 'pausa' && espera !== undefined) { tiros.push({ z: 0, de: espera, pasa: false }); espera = undefined; }
    for (const s of p.sucesos.splice(0)) {
      if (s.tipo === 'tiempo') notas[s.nota] = (notas[s.nota] ?? 0) + 1;
      if (s.tipo === 'golpe' && s.quien === 0) { if (s.saque) c.saques++; else { if (j.golpe?.startsWith('dejada')) espera = Math.abs(j.z); c.golpes++; c.calidad += s.calidad; } }
      if (s.tipo === 'fallo' && s.fallo.tipo === 'falta' && p.sacador === 0) c.faltas++;
      if (s.tipo === 'fallo' && s.fallo.tipo === 'punto') { c.puntos++; if (s.fallo.para === 0) c.ganados++; else c.motivosEnContra[s.fallo.motivo] = (c.motivosEnContra[s.fallo.motivo] ?? 0) + 1; }
    }
  }
  return { p, c };
}
