// El mango pasa por dentro del puno en todos los golpes, y en el saque la cabeza no se va hacia atras.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { Figura } from '../src/figura/figura'; import { GOLPES, contacto, type NombreGolpe } from '../src/figura/golpes';
const V = THREE.Vector3, G = 57.3, nueva = (): any => new Figura({ altura: 1.85, zurdo: false, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' });
it('la raqueta va en el puno', () => { const mal: string[] = [];
  // La respiracion parte en cualquier momento: se prueba con relojes fijos repartidos, no con uno al azar.
  for (const reloj of [0, 0.25, 0.5, 1, 2, 3, 4.5, 6, 7.5]) for (const g of Object.keys(GOLPES) as NombreGolpe[]) { const f: any = nueva(), c = contacto(g), t0 = GOLPES[g][0].t; f.tiempo = reloj; let suma = 0, n = 0, peor = 0, en = 0, imp = 0, tor = 0, dob = 0, vel = 0, ant: any;
    for (let t = t0 - 0.6; t < 0.55; t += 1 / 120) { f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: t >= t0 ? g : undefined, t, mira: { x: -c[0], y: c[1], z: Math.abs(t) * 20 + c[2] }, salto: -1 }, 1 / 120);
      const hueco = new V(0, -Math.sin(0.38), Math.cos(0.38)).applyQuaternion(f.W.manD), eje = new V(0, 1, 0).applyQuaternion(f.raqueta.grupo.quaternion), a = hueco.angleTo(eje) * G; if (t < t0) continue; suma += a; n++; const q = f.W.codD.clone().invert().multiply(f.W.manD), k = q.w < 0 ? -1 : 1; tor = Math.max(tor, Math.abs(f.torsion.D * G)); dob = Math.max(dob, Math.acos(Math.min(1, new V(0, 1, 0).applyQuaternion(q).y)) * G); void k; if (ant) vel = Math.max(vel, ant.angleTo(q) * G * 120); ant = q; if (a > peor) { peor = a; en = t; } if (Math.abs(t) < 0.005) imp = a; }
    const l = `${g}: medio ${(suma / n).toFixed(0)} peor ${peor.toFixed(0)} en ${en.toFixed(2)} impacto ${imp.toFixed(0)}, muneca doblada ${dob.toFixed(0)}, antebrazo girado ${tor.toFixed(0)}, rapidez ${vel.toFixed(0)}`; if (process.env.VER) console.log(l); if (suma / n > 8 || peor > 52 || imp > (g === 'saque' || g === 'smash' ? 35 : 5)) mal.push(l); }
  expect(mal).toEqual([]); });
it('en el saque el cuello no se quiebra al mirar la pelota arriba', () => { const f = nueva(), c = contacto('saque'), t0 = GOLPES.saque[0].t; let peor = 0, salto = 0, ant: THREE.Quaternion | undefined;
  for (let t = t0 - 0.6; t < 0.5; t += 1 / 120) { const y = t < -1.05 ? 1.2 : Math.max(1.2, c[1] - 4.9 * t * t - (t < 0 ? 1.9 * t : 0)); f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: t >= t0 ? 'saque' : undefined, t, mira: { x: -c[0], y, z: c[2] + Math.max(0, t) * 40 }, salto: -1 }, 1 / 120);
    const q = f.W.pecho.clone().invert().multiply(f.W.cabeza), y1 = new V(0, 1, 0).applyQuaternion(q); peor = Math.max(peor, Math.acos(Math.min(1, y1.y)) * G); if (ant && t > t0) salto = Math.max(salto, ant.angleTo(f.W.cabeza) * G * 120); ant = f.W.cabeza.clone(); }
  if (process.env.VER) console.log('cuello', peor.toFixed(0), 'rapidez', salto.toFixed(0)); expect(peor).toBeLessThan(46); expect(salto).toBeLessThan(700); });
it('la palma no resbala por el mango durante el golpe, diestro y zurdo', () => { const mal: string[] = [];
  for (const zurdo of [false, true]) for (const g of Object.keys(GOLPES) as NombreGolpe[]) { const f: any = new Figura({ altura: 1.85, zurdo, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), c = contacto(g), s = zurdo ? -1 : 1, t0 = GOLPES[g][0].t; let res = 0, ant: number | undefined;
    for (let t = t0 - 0.5; t < 0.3; t += 1 / 120) { f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: t >= t0 ? g : undefined, t, mira: { x: -c[0] * s, y: c[1], z: c[2] + Math.abs(t) * 20 }, salto: -1 }, 1 / 120); if (t < Math.max(t0, -0.3)) continue;
      const h = new V(0, -1, 0).applyQuaternion(f.W[zurdo ? 'manI' : 'manD']).applyQuaternion(f.raqueta.grupo.quaternion.clone().invert()), a = Math.atan2(h.x, h.z) * G; if (ant !== undefined) res += Math.abs(((a - ant + 990) % 180) - 90); ant = a; }
    if (process.env.VER) console.log(zurdo ? 'zurdo' : 'diestro', g, 'resbala', res.toFixed(0)); if (res > (g === 'saque' || g === 'smash' ? 400 : 60)) mal.push(`${zurdo ? 'zurdo ' : ''}${g} ${res.toFixed(0)}`); }
  expect(mal).toEqual([]); });
