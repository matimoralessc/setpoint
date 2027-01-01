// Juega partidos con el código real y anota cada cuadro de los pies. Las órdenes se arman igual que en main.ts.
export const azar = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function mando(p, o) {
  const j = p.j[0], c = p.campo(0), m = { x: 0, y: 0, correr: false, boton: false, gesto: undefined }, bot = o.bot ?? 'normal';
  if (p.fase === 'previo' && p.sacador === 0) m.boton = p.t - p.tFase > 1.2;
  else if (p.fase === 'saque' && p.sacador === 0) m.boton = p.t - p.saque.ini < (o.saca ?? 1.3);
  else if (p.fase === 'juego') {
    const pl = j.plan, antes = { normal: 0.5, apura: 0.9, tarde: 0.36 }[bot], reac = { normal: 0.25, apura: 0.2, tarde: 0.4 }[bot];
    let gx = 0, gz = c * 12.3; if (pl && p.ultimo !== 0 && p.t - p.tUlt > reac) { gx = pl.x; gz = pl.z; }
    const ex = gx - j.x, ez = gz - j.z, d = Math.hypot(ex, ez); if (d > 0.35 && p.t - p.tUlt > reac) { m.x = (ex / d) * c; m.y = (-ez / d) * c; m.correr = d > 1.5; if (bot === 'tarde') { m.x *= 0.8; m.y *= 0.8; } }
    if (pl && !j.dejar && p.ultimo !== 0) { const T = pl.t - p.t; m.boton = T < antes && T > (o.suelta ?? 0.1); if (o.gestos) m.gesto = o.gestos[p.golpes % o.gestos.length]; }
  }
  return m;
}
export const orden = (p, i, resto = 0) => { const j = p.j[i], saca = p.fase === 'previo' && i === p.sacador && Math.hypot(j.vx, j.vz) < 0.9, resta = p.fase === 'previo' && i !== p.sacador && Math.hypot(j.vx, j.vz) < 1 && p.t - p.tFase > 0.8, an = p.fase === 'pausa' || p.fase === 'fin' ? 'relajo' : p.fase === 'previo' && !resta ? 'relajo' : undefined, b = p.pelota.pos;
  return { x: j.x + j.vx * resto, z: j.z + j.vz * resto, vx: j.vx, vz: j.vz, frente: -p.campo(i), golpe: j.golpe ?? (saca ? 'saque' : undefined), lazo: j.lazo, t: j.golpe ? j.clip : -1.7, punto: j.golpe ? j.punto : undefined, falta: j.golpe ? j.tImp - p.t : undefined, vuelve: p.fase === 'juego' && !j.plan, va: j.plan && !j.dejar ? { x: j.plan.x, z: j.plan.z } : j.auto && j.irA ? { ...j.irA } : undefined, mira: { x: b.x, y: b.y, z: b.z }, animo: an, cansa: 0, salto: p.t - j.salto, desl: j.desl }; };
/** Corre un partido y llama alCuadro(p, i, orden, dt, imp) por jugador y cuadro. */
export function correr(M, o, alCuadro, alPaso) {
  const PASO = M.PASO, auto = o.auto ?? [true, true], p = new M.Partido(M.ficha(o.a), M.ficha(o.b), o.sup, { games: 4, sets: 1 }, { ayuda: o.ayuda ?? 'media', nivel: o.nivel ?? 'medio', rapidez: 1, carrera: 1 }, auto, azar(o.semilla ?? 1));
  p.jueces = false; const pasos = Math.round(((o.minutos ?? 2) * 60) / PASO), cada = Math.round(240 / (o.fps ?? 60)); let pend = 0, ac = [];
  for (let n = 0; n < pasos && p.fase !== 'fin'; n++) { if (!auto[0]) Object.assign(p.mando, mando(p, o)); p.paso(); const S = p.sucesos.splice(0); ac.push(...S); pend += PASO; alPaso?.(p, S); if ((n + 1) % cada) continue; if (alCuadro(p, ac, pend) === false) break; ac = []; pend = 0; }
  return p;
}
const letra = (s) => (s ? [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) : 0);
export function huella(M, o) {
  let h = 0x811c9dc5, golpes = 0; const f = new Float64Array(1), u = new Uint32Array(f.buffer), mete = (x) => { f[0] = x; h = Math.imul(h ^ u[0], 0x01000193) >>> 0; h = Math.imul(h ^ u[1], 0x01000193) >>> 0; };
  const p = correr(M, o, () => {}, (p, S) => { for (const j of p.j) { mete(j.x); mete(j.z); mete(j.vx); mete(j.vz); mete(j.clip); mete(j.tImp); mete(letra(j.golpe)); if (j.punto) { mete(j.punto.x); mete(j.punto.y); mete(j.punto.z); } } const b = p.pelota.pos; mete(b.x); mete(b.y); mete(b.z); for (const s of S) { mete(letra(s.tipo)); if (s.tipo === 'golpe') golpes++; } });
  return `${h.toString(16)}/${golpes}/${p.t.toFixed(3)}`;
}
export const IA = [['jugador1', 'jugador3', 'arcilla'], ['jugador2', 'jugador4', 'dura'], ['jugador10', 'jugador5', 'pasto'], ['matias', 'jugador1', 'arcilla']], HU = [['matias', 'jugador1', 'arcilla'], ['jugador2', 'jugador10', 'dura'], ['jugador1', 'jugador7', 'pasto']];
export const casos = (min = 5) => [...[7, 21].flatMap((semilla) => IA.map(([a, b, sup]) => ({ n: 'ia', a, b, sup, semilla, minutos: min }))), ...['normal', 'apura', 'tarde'].flatMap((bot) => HU.map(([a, b, sup]) => ({ n: bot, a, b, sup, semilla: 11, minutos: min, auto: [false, true], bot })))];
