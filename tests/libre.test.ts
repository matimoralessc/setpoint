// Ninguna mano, antebrazo ni raqueta entra al cuerpo: en ningun cuadro de ningun golpe, en la vuelta a la espera, ni en diestros ni en zurdos.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import { Figura } from '../src/figura/figura'; import { cargarPasos } from '../src/figura/marcha'; import { GOLPES, contactoMundo, type NombreGolpe } from '../src/figura/golpes'; import { hundido } from '../src/figura/torso'; import { LARGO } from '../src/figura/huesos';
const TOPE = { mano: 0.012, antebrazo: 0.02, mango: 0.012, aro: 0.02 }; // metros: la ropa cede eso
it('brazos y raqueta pasan por fuera del cuerpo', async () => { await MeshoptDecoder.ready; const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read('src/figura/jugador.glb');
  cargarPasos(d.getRoot().listAnimations().map((a) => ({ nombre: a.getName(), ...(a.getExtras() as any), canal: (h: any, c: any) => { const ac = a.listChannels().find((q) => q.getTargetNode()!.getName() === h && q.getTargetPath() === (c === 'giro' ? 'rotation' : 'translation'))!.getSampler()!.getOutput()!, o: number[] = []; for (let i = 0; i < ac.getCount(); i++) o.push(...ac.getElement(i, [])); return o; } })));
  const mal: string[] = [], V = THREE.Vector3, p = new V(), e = new V(), m = new V();
  const largo = (g: NombreGolpe) => GOLPES[g][GOLPES[g].length - 1].t;
  for (const zurdo of [false, true]) for (const vx of [0, 3]) for (const dy of [0, -0.35, 0.3]) for (const g of Object.keys(GOLPES) as NombreGolpe[]) {
    if ((g === 'saque' || g === 'smash') && (vx || dy)) continue; if (g === 'willy' && dy > 0) continue; // el juego no lo elige con la pelota alta
    const f: any = new Figura({ altura: 1.85, zurdo, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }), dt = 1 / 120, R: Record<string, [number, number]> = {}, c = contactoMundo({ altura: 1.85, zurdo }, g, 1), t0 = GOLPES[g][0].t; let x = 0;
    f.tiempo = 1; const ver = (k: string, q: THREE.Vector3, t: number, mg: number) => { const h = hundido(f, q, mg); if (h > (R[k]?.[0] ?? 0)) R[k] = [h, t]; };
    for (let t = t0 - 0.6; t < largo(g) + 0.7; t += dt) { const v = Math.max(0, Math.min(vx, -14 * (t + 0.1))); x += v * dt;
      f.actualizar({ x, z: 0, vx: v, vz: 0, frente: 1, golpe: (t >= t0 || g === 'saque') && t < largo(g) ? g : undefined, t, punto: { x: x + c.x, y: c.y + dy, z: c.z }, mira: { x: x + c.x, y: c.y, z: Math.abs(t) * 20 + c.z }, salto: -1 }, dt);
      for (const l of ['I', 'D']) { e.set(0, -LARGO.brazo, 0).applyQuaternion(f.W['hom' + l]).add(f.P['hom' + l]); m.set(0, -LARGO.antebrazo, 0).applyQuaternion(f.W['cod' + l]).add(e);
        const n = (l === 'D') === !zurdo ? 'raqueta' : 'libre'; for (const u of [0.35, 0.6, 0.85]) ver(`antebrazo ${n}`, p.copy(e).lerp(m, u), t, 0.03); ver(`mano ${n}`, p.set(0, -0.06, 0).applyQuaternion(f.W['man' + l]).add(m), t, 0.03); }
      const G = f.raqueta.grupo; for (const u of [0.1, 0.2, 0.3]) ver('mango', p.set(0, u, 0).applyQuaternion(G.quaternion).add(G.position), t, 0.01);
      for (const u of [0.32, 0.42, 0.52]) for (const s of [-1, 1]) ver('aro', p.set(s * (u === 0.42 ? 0.13 : 0.11), u, 0).applyQuaternion(G.quaternion).add(G.position), t, 0); }
    for (const [k, [h, t]] of Object.entries(R)) if (h > (TOPE as any)[k.split(' ')[0]]) mal.push(`${g}${zurdo ? ' zurdo' : ''} vx ${vx} dy ${dy}: ${k} ${(h * 100).toFixed(1)} cm en ${t.toFixed(2)}`); }
  if (process.env.LISTA) (await import('node:fs')).writeFileSync(process.env.LISTA, mal.join('\n')); expect(mal.slice(0, 12)).toEqual([]); });
