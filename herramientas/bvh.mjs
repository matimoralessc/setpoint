// Lee un BVH y entrega, por cuadro, posicion (m) y orientacion en el mundo de cada articulacion.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
export function leerBVH(ruta) {
  const l = readFileSync(ruta, 'utf8').split(/\r?\n/), J = [], pila = []; let i = 0, canales = 0;
  for (; !/^MOTION/.test(l[i]); i++) {
    const w = l[i].trim().split(/\s+/);
    if (w[0] === 'ROOT' || w[0] === 'JOINT') J.push({ n: w[1], p: pila.at(-1) ?? -1, c: [], c0: 0 }), J.pend = J.length - 1;
    else if (w[0] === 'End') J.push({ n: J[pila.at(-1)].n + 'Fin', p: pila.at(-1), c: [], c0: 0 }), J.pend = J.length - 1;
    else if (w[0] === '{') pila.push(J.pend); else if (w[0] === '}') pila.pop();
    else if (w[0] === 'OFFSET') J[pila.at(-1)].o = new THREE.Vector3(...w.slice(1, 4).map(Number)).divideScalar(100);
    else if (w[0] === 'CHANNELS') { const j = J[pila.at(-1)]; j.c = w.slice(2); j.c0 = canales; canales += j.c.length; }
  }
  const dt = +l[i + 2].split(':')[1], E = { X: new THREE.Vector3(1, 0, 0), Y: new THREE.Vector3(0, 1, 0), Z: new THREE.Vector3(0, 0, 1) }, q = new THREE.Quaternion(), cu = [];
  for (i += 3; i < l.length; i++) {
    const v = l[i].trim().split(/\s+/).map(Number); if (v.length < canales) continue; if (v.some((x) => !Number.isFinite(x))) throw new Error('dato malo en ' + i);
    const k = { P: {}, Q: {} };
    for (const j of J) { const p = j.o.clone(), g = new THREE.Quaternion(); j.c.forEach((c, m) => { const x = v[j.c0 + m]; if (c.endsWith('position')) p[c[0].toLowerCase()] = x / 100; else g.multiply(q.setFromAxisAngle(E[c[0]], x * Math.PI / 180)); });
      const pa = J[j.p]; if (pa) { p.applyQuaternion(k.Q[pa.n]).add(k.P[pa.n]); g.premultiply(k.Q[pa.n]); } k.P[j.n] = p; k.Q[j.n] = g; }
    cu.push(k);
  }
  return { J, dt, cu };
}
