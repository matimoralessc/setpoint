// En el saque se pega en el aire: los dos pies despegan antes del impacto, el de adelante no avanza mientras pisa (seria falta de pie) y cae primero.
import { expect, it } from 'vitest'; import * as THREE from 'three';
import { Figura } from '../src/figura/figura'; import { LARGO } from '../src/figura/huesos'; import { azar } from '../src/escena/texturas'; import { ficha } from '../src/juego/jugadores'; import { Partido, T_SAQUE } from '../src/juego/partido'; import { PASO } from '../src/sim/pelota'; import { pasos } from './cuerpo'; import { GOLPES, contacto } from '../src/figura/golpes';
it.each([false, true])('salta al sacar (zurdo: %s)', (zurdo) => {
  const f: any = new Figura({ altura: 1.85, zurdo, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), c = contacto('saque'), s = zurdo ? -1 : 1, t0 = GOLPES.saque[0].t, ade = zurdo ? 'D' : 'I', atr = zurdo ? 'I' : 'D';
  const punta = (n: string) => new THREE.Vector3(0, -LARGO.tobillo, 0.12).applyQuaternion(f.W['pie' + n]).add(f.P['pie' + n]); const l: { t: number; a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  for (let t = t0 - 0.6; t < 0.7; t += 1 / 120) { f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: t >= t0 ? 'saque' : undefined, t, mira: { x: -c[0] * s, y: c[1], z: Math.abs(t) * 20 + c[2] }, salto: -1 }, 1 / 120); l.push({ t, a: punta(ade), b: punta(atr) }); }
  const en = (t: number) => l.reduce((p, q) => (Math.abs(q.t - t) < Math.abs(p.t - t) ? q : p)), piso = en(-0.5), imp = en(0), cae = en(0.3);
  expect(imp.a.y - piso.a.y).toBeGreaterThan(0.08); expect(imp.b.y - piso.b.y).toBeGreaterThan(0.08); // en el aire al pegar
  for (const q of l) if (q.t > -0.6 && q.t < 0 && q.a.y - piso.a.y < 0.05) expect(q.a.z - piso.a.z, `pie de adelante en ${q.t.toFixed(2)}`).toBeLessThan(0.04); // hasta pegar, apoyado no pisa la raya; despues puede caer adentro
  expect(cae.a.y - piso.a.y).toBeLessThan(0.02); expect(cae.a.z - piso.a.z).toBeGreaterThan(0.12); expect(cae.b.y - piso.b.y).toBeGreaterThan(0.2); // cae adelante, sobre un pie
});
const RAYA = 11.885;
it.each([['nadal', 'djokovic'], ['shelton', 'alcaraz'], ['delpotro', 'baez']])('%s y %s pegan sin pisar la raya y caen dentro de la cancha', async (a, b) => {
  await pasos(); const p = new Partido(ficha(a), ficha(b), 'dura', { games: 4, sets: 1 }, { ayuda: 'media', nivel: 'medio', rapidez: 1, carrera: 1 }, [true, true], azar(7), 0), F: any[] = p.j.map((j) => new Figura(j.f)), dt = PASO * 4, cae: number[] = []; let falta = -9, visto = false;
  for (let i = 0; i < 90 / PASO && p.fase !== 'fin'; i++) { p.paso(); p.sucesos.length = 0; if (i % 4) continue; const { x, y, z } = p.pelota.pos;
    p.j.forEach((j, k) => { const f = F[k], c = p.campo(k as 0 | 1), saca = p.fase === 'previo' && k === p.sacador && Math.hypot(j.vx, j.vz) < 0.9; f.actualizar({ x: j.x, z: j.z, vx: j.vx, vz: j.vz, frente: -c, golpe: j.golpe ?? (saca ? 'saque' : undefined), t: j.golpe ? j.clip : -T_SAQUE, punto: j.golpe ? j.punto : undefined, mira: { x, y, z }, salto: p.t - j.salto, desl: j.desl }, dt);
      if (k !== p.sacador || j.golpe !== 'saque') return; const n = j.f.zurdo ? 'D' : 'I', q = new THREE.Vector3(0, -LARGO.tobillo, 0.12).applyQuaternion(f.W['pie' + n]).add(f.P['pie' + n]).applyMatrix4(f.c.raiz.matrixWorld), pasa = RAYA - q.z * c;
      if (j.clip < 0) { visto = false; if (q.y < 0.05) falta = Math.max(falta, pasa); } else if (!visto && j.clip > 0.3) { visto = true; cae.push(pasa); } }); }
  const d = `punta antes de pegar ${falta.toFixed(2)}, cae ${cae.map((v) => v.toFixed(2)).join(' ')}`; if (process.env.VER) process.stderr.write(d + '\n');
  expect(cae.length).toBeGreaterThan(3); expect(falta, d).toBeLessThan(-0.02); expect(Math.min(...cae), d).toBeGreaterThan(0.08); expect(Math.max(...cae), d).toBeLessThan(0.6);
}, 60000);
