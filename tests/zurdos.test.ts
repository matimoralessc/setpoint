// Un zurdo se mueve y pega como el reflejo exacto de un diestro: pasos, giros, brazos, raqueta y gestos.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import { Figura } from '../src/figura/figura'; import { cargarPasos } from '../src/figura/marcha'; import { GOLPES, contacto, type NombreGolpe } from '../src/figura/golpes'; import { HUESOS } from '../src/figura/huesos';
const G = 57.3, otro = (h: string) => (/[ID]$/.test(h) ? h.slice(0, -1) + (h.endsWith('I') ? 'D' : 'I') : h);
it('el zurdo es el espejo del diestro', async () => {
  await MeshoptDecoder.ready; const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read('src/figura/jugador.glb');
  cargarPasos(d.getRoot().listAnimations().map((a) => ({ nombre: a.getName(), ...(a.getExtras() as any), canal: (h: any, c: any) => { const ac = a.listChannels().find((q) => q.getTargetNode()!.getName() === h && q.getTargetPath() === (c === 'giro' ? 'rotation' : 'translation'))!.getSampler()!.getOutput()!, o: number[] = []; for (let i = 0; i < ac.getCount(); i++) o.push(...ac.getElement(i, [])); return o; } })));
  const mal: string[] = [], q = new THREE.Quaternion(), dt = 1 / 120;
  const compara = (nombre: string, orden: (t: number) => any, desde: number, hasta: number) => {
    const [D, Z] = [false, true].map((zurdo) => { const f: any = new Figura({ altura: 1.85, zurdo, piel: '#ccc', pelo: '#111', camiseta: '#fff', short: '#000', zapatilla: '#fff', raqueta: '#111' }); f.tiempo = 3; return f; });
    let peor = 0, donde = '', pie = 0, pasa = false, piernas = 0, cuenta = 0; // manos y antebrazos: un paso breve de hasta 30 grados. Piernas: cada pie decide cuando dar el paso y un milimetro lo adelanta unos cuadros, asi que se compara el promedio
    for (let t = desde; t < hasta; t += dt) { const o = orden(t); D.actualizar(o, dt); Z.actualizar({ ...o, x: -o.x, vx: -o.vx, mira: { ...o.mira, x: -o.mira.x }, punto: o.punto && { ...o.punto, x: -o.punto.x } }, dt);
      const ver = (n: string, a: THREE.Quaternion, b: THREE.Quaternion) => { q.set(b.x, -b.y, -b.z, b.w); const g = 2 * Math.acos(Math.min(1, Math.abs(a.dot(q)))) * G; if (/^(mus|rod|pie)/.test(n)) { piernas += g; cuenta++; return; } if (g > (/^(man|cod)/.test(n) ? 30 : /^hom/.test(n) ? 8 : 5)) pasa = true; if (g > peor) { peor = g; donde = `${n} en ${t.toFixed(2)}`; } };
      for (const h of HUESOS) ver(h, D.W[h], Z.W[otro(h)]);
      pie = Math.max(pie, Math.abs(D.puntaRaqueta.x + Z.puntaRaqueta.x), Math.abs(D.puntaRaqueta.y - Z.puntaRaqueta.y), Math.abs(D.puntaRaqueta.z - Z.puntaRaqueta.z)); }
    if (process.env.VER) process.stderr.write(`${nombre}: ${peor.toFixed(2)} grados, ${donde}; raqueta ${(pie * 100).toFixed(2)} cm\n`);
    if (piernas / cuenta > 8) mal.push(`${nombre}: piernas ${(piernas / cuenta).toFixed(1)} grados en promedio`);
    if (pasa || pie > 0.025) mal.push(`${nombre}: ${peor.toFixed(1)} grados, ${donde}, raqueta ${(pie * 100).toFixed(1)} cm`); };
  for (const frente of [1, -1]) {
    for (const [n, vx, vz] of [['quieto', 0, 0], ['lado corto', 1.8, 0], ['lado', -3.2, 0], ['corre de lado', 6.2, 0], ['adelante', 0, 4], ['camina', 0.3, 1.2], ['atras', 0.5, -2.5], ['diagonal', 3, 3]] as [string, number, number][])
      compara(`${n} ${frente}`, (t) => ({ x: vx * Math.max(0, t - 0.3), z: vz * Math.max(0, t - 0.3), vx: t > 0.3 ? vx : 0, vz: t > 0.3 ? vz : 0, frente, t, mira: { x: 1, y: 1.4, z: 12 * frente }, salto: t < 0.3 ? t : -1 }), 0, 2);
    for (const animo of ['relajo', 'puno', 'lamento']) compara(`${animo} ${frente}`, (t) => ({ x: 0, z: 0, vx: 0, vz: 0, frente, t, animo, mira: { x: 0.5, y: 1, z: 10 * frente }, salto: -1 }), 0, 1.6);
  }
  for (const g of Object.keys(GOLPES) as NombreGolpe[]) { const c = contacto(g), t0 = GOLPES[g][0].t;
    for (const v of g === 'saque' || g === 'smash' ? [0] : [0, 3.5]) compara(`${g} ${v}`, (t) => { const vx = Math.max(0, Math.min(v, -14 * (t + 0.1))); return { x: 0, z: 0, vx, vz: 0, frente: 1, golpe: t >= t0 && t < 0.62 ? g : undefined, t, punto: t > t0 ? { x: -c[0], y: c[1] - 0.15, z: c[2] } : undefined, mira: { x: -c[0], y: c[1], z: c[2] + Math.abs(t) * 20 }, salto: -1 }; }, t0 - 0.6, 0.8); }
  expect(mal).toEqual([]);
});
