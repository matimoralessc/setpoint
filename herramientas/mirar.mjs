// Mide un FBX de Mixamo: avance, cierre del ciclo, separacion de los pies y giro de la cadera.
// Uso: node herramientas/mirar.mjs "Goalkeeper Idle" ...
import { leer, THREE } from './fbx.mjs';
const D = new URL('../Referencias/Animaciones/', import.meta.url).pathname, V = THREE.Vector3;
for (const f of process.argv.slice(2)) {
  const G = leer(D + f + '.fbx'), mix = new THREE.AnimationMixer(G), c = G.animations.find((x) => x.duration > 0.1), b = {}; mix.clipAction(c).play(); G.traverse((o) => { if (o.isBone) b[o.name.replace(/^mixamorig\d*/, '')] ??= o; });
  const n = Math.round(c.duration * 30), r = []; for (let i = 0; i <= n; i++) { mix.setTime(Math.min(i / 30, c.duration - 1e-4)); G.updateMatrixWorld(true); const P = (k) => b[k].getWorldPosition(new V()).divideScalar(100), q = b.Hips.getWorldQuaternion(new THREE.Quaternion()), z = new V(0, 0, 1).applyQuaternion(q); r.push({ h: P('Hips'), i: P('LeftFoot'), d: P('RightFoot'), mi: P('LeftHand'), md: P('RightHand'), y: Math.atan2(z.x, z.z) * 57.3 }); }
  const a = r[0], e = r[n], sep = r.map((k) => k.i.x - k.d.x), y = r.map((k) => k.y);
  console.log(`\n${f}: ${c.duration.toFixed(2)} s, avance x ${(e.h.x - a.h.x).toFixed(2)} z ${(e.h.z - a.h.z).toFixed(2)}, separacion ${Math.min(...sep).toFixed(2)}..${Math.max(...sep).toFixed(2)}, giro ${Math.min(...y).toFixed(0)}..${Math.max(...y).toFixed(0)}, cadera ${Math.min(...r.map((k) => k.h.y)).toFixed(2)}..${Math.max(...r.map((k) => k.h.y)).toFixed(2)}`);
  const paso = Math.max(1, Math.round(n / 14)); for (let i = 0; i <= n; i += paso) { const k = r[i]; console.log(`  ${(i / 30).toFixed(2)} cad ${k.h.x.toFixed(2)},${k.h.y.toFixed(2)},${k.h.z.toFixed(2)} giro ${k.y.toFixed(0)} | izq ${(k.i.x - k.h.x).toFixed(2)},${k.i.y.toFixed(2)},${(k.i.z - k.h.z).toFixed(2)} der ${(k.d.x - k.h.x).toFixed(2)},${k.d.y.toFixed(2)},${(k.d.z - k.h.z).toFixed(2)} | manoD ${(k.md.y).toFixed(2)}`); }
}
