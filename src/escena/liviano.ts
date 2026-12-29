import * as THREE from 'three';
// Version de pocos triangulos de una malla, para lo que se ve chico: el rival al fondo y las sombras. Los puntos que caen en el mismo
// cubito, del mismo lado y de la misma prenda se juntan en uno. Usa los mismos datos de la malla entera (huesos, colores, zonas), solo cambia que puntos se unen.
// Para la sombra basta la silueta: ahi se juntan aunque sean de prendas distintas.
export function resumir(g: THREE.BufferGeometry, celda: number, silueta = false) {
  const p = g.attributes.position, n = p.count, nor = silueta ? undefined : g.attributes.normal, de = new Int32Array(n), vistos = new Map<string, number>(), ix = g.index, zo = silueta ? undefined : g.attributes.zona, uv = silueta ? undefined : g.attributes.uv;
  for (let i = 0; i < n; i++) {
    const lado = nor ? (nor.getZ(i) > 0 ? 1 : 0) + (nor.getX(i) > 0 ? 2 : 0) : 0, k = `${Math.round(p.getX(i) / celda)},${Math.round(p.getY(i) / celda)},${Math.round(p.getZ(i) / celda)},${lado}${zo ? `,${zo.getX(i)},${Math.round(zo.getY(i) * 2)}` : ''}${uv ? `,${Math.floor(uv.getX(i) * 4)},${Math.floor(uv.getY(i) * 4)}` : ''}`, v = vistos.get(k);
    if (v === undefined) vistos.set(k, (de[i] = i)); else de[i] = v;
  }
  const sale: number[] = [], ya = new Set<string>(), m = ix ? ix.count : n;
  for (let i = 0; i < m; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => de[ix ? ix.getX(i + j) : i + j]); if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((x, y) => x - y).join(); if (!ya.has(k)) { ya.add(k); sale.push(a, b, c); }
  }
  const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(sale);
  q.boundingSphere = g.boundingSphere; return q;
}
