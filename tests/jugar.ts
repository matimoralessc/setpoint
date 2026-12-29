import { azar } from '../src/escena/texturas';
import { ficha } from '../src/juego/jugadores';
import { Partido, type Nivel } from '../src/juego/partido';
import { PASO, type Superficie } from '../src/sim/pelota';

/** Dos rivales automaticos juegan un partido entero, sin pantalla. */
export function jugar(a: string, b: string, sup: Superficie, nivel: Nivel, semilla: number) {
  const p = new Partido(ficha(a), ficha(b), sup, { games: 4, sets: 1 }, { ayuda: 'media', nivel, rapidez: 1, carrera: 1 }, [true, true], azar(semilla), 0);
  const c = { saques: 0, primeros: 0, faltas1: 0, dobles: 0, aces: 0, puntos: 0, golpes: 0, let: 0, motivos: {} as Record<string, number>, largos: [] as number[], seg: 0, salto: 0 };
  const ideas: string[] = [];
  let ant = p.j.map((j) => [j.x, j.z]);
  for (let i = 0; i < 3600 / PASO && p.fase !== 'fin'; i++) {
    p.paso();
    if (!p.sucesos.some((s) => s.tipo === 'cambio' || (s.tipo === 'turno' && s.coloca))) p.j.forEach((j, k) => { c.salto = Math.max(c.salto, Math.hypot(j.x - ant[k][0], j.z - ant[k][1])); });
    ant = p.j.map((j) => [j.x, j.z]);
    for (const s of p.sucesos.splice(0)) {
      if (s.tipo === 'golpe' && s.saque && !p.segundo) c.primeros++;
      if (s.tipo === 'golpe' && !s.saque && s.quien === 0) ideas.push((p as unknown as { memoria: string[][] }).memoria[0][0]);
      if (s.tipo !== 'fallo') continue;
      if (s.fallo.tipo === 'falta') c.faltas1++; else if (s.fallo.tipo === 'let') c.let++;
      else if (s.fallo.tipo === 'punto') { c.puntos++; c.motivos[s.fallo.motivo] = (c.motivos[s.fallo.motivo] ?? 0) + 1; c.largos.push(p.golpes); }
    }
    c.seg = p.t;
  }
  return { p, c, ideas };
}
