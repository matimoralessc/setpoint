import * as THREE from 'three';
import { expect, test } from 'vitest';
import { resumir } from '../src/escena/liviano';

test('la version liviana tiene muchos menos triangulos, casi el mismo tamano y los mismos datos', () => {
  const g = new THREE.SphereGeometry(1, 64, 48), q = resumir(g, 0.25);
  expect(q.index!.count).toBeLessThan(g.index!.count / 4); expect(q.index!.count).toBeGreaterThan(100);
  expect(q.attributes.position).toBe(g.attributes.position);
  const caja = new THREE.Box3(); for (let i = 0; i < q.index!.count; i++) caja.expandByPoint(new THREE.Vector3().fromBufferAttribute(q.attributes.position as THREE.BufferAttribute, q.index!.getX(i)));
  const t = caja.getSize(new THREE.Vector3()); for (const v of t.toArray()) expect(v).toBeGreaterThan(1.75);
});
test('no une puntos de prendas distintas: la piel no se mezcla con la polera', () => {
  const g = new THREE.SphereGeometry(1, 64, 48), n = g.attributes.position.count, z = new Float32Array(n * 2); for (let i = 0; i < n; i++) z[i * 2] = i % 2; g.setAttribute('zona', new THREE.BufferAttribute(z, 2));
  const caso = new THREE.BufferGeometry(); for (const k in g.attributes) caso.setAttribute(k, g.attributes[k]);
  const ix: number[] = []; for (let i = 0; i + 4 < n; i += 2) ix.push(i, i + 2, i + 4); caso.setIndex(ix); // triangulos de una sola prenda
  const q = resumir(caso, 0.3); for (let i = 0; i < q.index!.count; i++) expect(z[q.index!.getX(i) * 2]).toBe(0);
});
