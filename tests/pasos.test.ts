import { statSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Figura } from '../src/figura/figura';
import { HUESOS, ORIGEN as REPOSO } from '../src/figura/huesos';
import { cargarPasos } from '../src/figura/marcha';
const GLB = 'src/figura/jugador.glb';
beforeAll(async () => {
  await MeshoptDecoder.ready; const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(GLB), r = d.getRoot();
  for (const n of r.listNodes()) { const h = n.getName() as (typeof HUESOS)[number]; if (!HUESOS.includes(h)) continue; let y = 0; for (let k: typeof h | null = h; k; k = REPOSO[k][0]) y += r.listNodes().find((q) => q.getName() === k)!.getTranslation()[1]; expect(y).toBeCloseTo(REPOSO[h][2], 2); }
  cargarPasos(r.listAnimations().map((a) => ({ nombre: a.getName(), ...(a.getExtras() as { dur: number; vx: number; vz: number }), canal: (h, c) => { const ac = a.listChannels().find((q) => q.getTargetNode()!.getName() === h && q.getTargetPath() === (c === 'giro' ? 'rotation' : 'translation'))!.getSampler()!.getOutput()!, o: number[] = []; for (let i = 0; i < ac.getCount(); i++) o.push(...ac.getElement(i, [])); return o; } })));
});
function mover(v: number, grados: number, seg = 2.5) {
  const f = new Figura({ altura: 1.85, zurdo: false, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), a = (grados * Math.PI) / 180, vx = Math.sin(a) * v, vz = Math.cos(a) * v, dt = 1 / 120;
  let sep = 9, alto = 0; const l: number[] = []; const ant = [f.tobillos[0].clone(), f.tobillos[1].clone()];
  for (let i = 0; i < seg / dt; i++) {
    f.actualizar({ x: vx * i * dt, z: vz * i * dt, vx, vz, frente: 1, t: 0, mira: { x: 0, y: 1, z: 20 }, salto: -1 }, dt);
    if (i * dt > 0.8) { sep = Math.min(sep, f.tobillos[0].x - f.tobillos[1].x); f.tobillos.forEach((t, k) => { alto = Math.max(alto, t.y); if (t.y < 0.137 && ant[k].y < 0.137) l.push(Math.hypot((t.x - ant[k].x) / dt + vx, (t.z - ant[k].z) / dt + vz)); }); }
    f.tobillos.forEach((t, k) => ant[k].copy(t));
  }
  return { sep, desliza: l.sort((a, b) => a - b)[l.length >> 1] ?? 9, // mediana: al caer de lado el pie patina unos 10 cm antes de asentarse, viene en la grabacion
     corre: f.corriendo, alto };
}
describe('pasos', () => {
  it('el personaje pesa poco para el celular', () => { expect(statSync(GLB).size).toBeLessThan(900 * 1024); });
  it.each([1.5, 2.5, 3.4])('de lado a %s m/s usa el paso corto, sin cruzar los pies', (v) => { for (const g of [90, -90]) { const r = mover(v, g); expect(r.sep).toBeGreaterThan(0.115); expect(r.corre).toBeLessThan(0.05); } });
  it.each([2, 3.5])('partir, frenar y cambiar de lado a %s m/s no cruza los pies', (vm) => {
    const f = new Figura({ altura: 1.85, zurdo: false, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), dt = 1 / 120; let x = 0, v = 0, sep = 9, cuando = 0;
    for (let i = 0; i < 8 / dt; i++) { const t = i * dt, meta = [0, vm, -vm, vm, 0, -vm, 0, vm][Math.floor(t)]; v += Math.max(-14 * dt, Math.min(14 * dt, meta - v)); x += v * dt; f.actualizar({ x, z: 0, vx: v, vz: 0, frente: 1, t: 0, mira: { x: 0, y: 1, z: 20 }, salto: -1 }, dt); const s = f.tobillos[0].x - f.tobillos[1].x; if (s < sep) { sep = s; cuando = t; } }
    console.error('CAMBIO', vm, sep.toFixed(3), cuando.toFixed(2)); expect(sep).toBeGreaterThan(0.05);
  });
  it('lejos y rapido gira las caderas y corre', () => { for (const g of [90, -90]) { const r = mover(5, g); expect(r.corre).toBeGreaterThan(0.95); expect(r.sep).toBeLessThan(0); } });
  it.each([6.3, -6.3])('al salir de una deslizada a %s m/s un pie queda clavado y empuja', (v0) => {
    const f = new Figura({ altura: 1.85, zurdo: false, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), dt = 1 / 120, s = Math.sign(v0), pie = (f as any).planta.pie, ant = [pie[0].pos.clone(), pie[1].pos.clone()]; let x = 0, v = v0, desl = 0, juntos = 0, vuelta = 0, l = '';
    for (let i = 0; i < 1.4 / dt; i++) {
      const t = i * dt - 0.5, frena = t > 0 && v * s > 0; if (frena) v -= s * 17 * dt; else if (t > 0) v = -s * Math.min(3.5, Math.abs(v) + 9.5 * dt); x += v * dt;
      desl += ((t > -0.09 && v * s > 0.9 ? 1 : 0) - desl) * (1 - Math.exp(-(t > -0.09 && v * s > 0.9 ? 18 : 7) * dt));
      f.actualizar({ x, z: 0, vx: v, vz: 0, frente: 1, t: 0, mira: { x: 0, y: 1, z: 20 }, salto: -1, desl }, dt);
      const m = pie.map((p: any, k: number) => Math.hypot(p.pos.x - ant[k].x, p.pos.z - ant[k].z) / dt); pie.forEach((p: any, k: number) => ant[k].copy(p.pos));
      if (v * s < -0.2 && vuelta < 0.35) { vuelta += dt; if (Math.min(...m) > 0.6) juntos += dt; l += `${m.map((q: number) => q.toFixed(1)).join('/')} `; }
    }
    if (process.env.VER) process.stderr.write(`SALIDA ${v0} juntos ${juntos.toFixed(3)} ${l}\n`); expect(juntos).toBeLessThan(0.05);
  });
  it('el pie apoyado casi no resbala', () => { const l: Record<string, number> = {}; for (const [v, g] of [[1.5, 0], [5, 0], [5, 45], [6.2, 90], [4.7, 90], [2.5, 180], [2.5, 90]]) l[`${v}@${g}`] = +mover(v, g).desliza.toFixed(2); console.error('RESBALA', JSON.stringify(l)); for (const [k, d] of Object.entries(l)) expect(d, k).toBeLessThan(0.35 * parseFloat(k)); });
});
