import * as THREE from 'three';
const PINTA = new Set(['uv', 'zona', 'color']);
/** Malla liviana: junta los puntos parecidos de cada celda. Los pedazos que se tocan quedan en el mismo punto, asi no se abren hoyos en las costuras de la lamina. */
export function resumir(g: THREE.BufferGeometry, celda: number, silueta = false) {
  const A = g.attributes, n = A.position.count, ix = g.index, m = ix ? ix.count : n, X = A.position.array, N = silueta ? undefined : A.normal?.array, Z = silueta ? undefined : A.zona?.array, U = silueta ? undefined : A.uv?.array;
  const junta = (a: number, b: number, c: number, k: number) => (a * k + b) * k + c, fino = (x: number) => Math.round(x * 5000) + 65536, grueso = (x: number) => Math.round(x / celda) + 512, lejos = (a: number, b: number) => Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]);
  const igual = (a: number, b: number) => (!Z || (Z[a * 2] === Z[b * 2] && Z[a * 2 + 1] === Z[b * 2 + 1])) && (!U || Math.abs(U[a * 2] - U[b * 2]) + Math.abs(U[a * 2 + 1] - U[b * 2 + 1]) < 0.12) && (!N || N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2] > 0.1);
  const sitios = new Map<number, number>(), celdas = new Map<number, number>(), de = new Int32Array(n), ref: number[] = [], sigue: number[] = [], raiz: number[] = [], sube = (c: number) => { while (raiz[c] !== c) c = raiz[c] = raiz[raiz[c]]; return c; };
  for (let i = 0; i < n; i++) {
    const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], q = junta(grueso(x), grueso(y), grueso(z), 1024), k = junta(fino(x), fino(y), fino(z), 131072), hay = celdas.get(q) ?? -1, s = sitios.get(k); let c = hay;
    while (c >= 0 && !igual(ref[c], i)) c = sigue[c];
    if (c < 0) { c = ref.length; ref.push(i); sigue.push(hay); raiz.push(c); celdas.set(q, c); }
    de[i] = c; if (s === undefined) sitios.set(k, c); else raiz[sube(c)] = sube(s);
  }
  const t = ref.length, suma = new Float64Array(t * 4), punto = new Int32Array(t).fill(-1), pinta = new Int32Array(t).fill(-1), corto = new Float64Array(t).fill(1e9), cerca = new Float64Array(t).fill(1e9); for (let c = 0; c < t; c++) raiz[c] = sube(c);
  for (let i = 0; i < n; i++) { const c = raiz[de[i]] * 4; suma[c] += X[i * 3]; suma[c + 1] += X[i * 3 + 1]; suma[c + 2] += X[i * 3 + 2]; suma[c + 3]++; }
  for (let i = 0; i < n; i++) { const r = raiz[de[i]], c = r * 4, w = suma[c + 3], d = Math.hypot(X[i * 3] - suma[c] / w, X[i * 3 + 1] - suma[c + 1] / w, X[i * 3 + 2] - suma[c + 2] / w); if (d < corto[r]) { corto[r] = d; punto[r] = i; } }
  for (let i = 0; i < n; i++) { const c = de[i], d = lejos(i, punto[raiz[c]]); if (d < cerca[c]) { cerca[c] = d; pinta[c] = i; } }
  const vuelta = (a: number, b: number, c: number) => { if (!N) return false; const e = X[b] - X[a], f = X[b + 1] - X[a + 1], h = X[b + 2] - X[a + 2], u = X[c] - X[a], v = X[c + 1] - X[a + 1], w = X[c + 2] - X[a + 2]; return (f * w - h * v) * (N[a] + N[b] + N[c]) + (h * u - e * w) * (N[a + 1] + N[b + 1] + N[c + 1]) + (e * v - f * u) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0; };
  const sale: number[] = [], ya = new Set<number>();
  for (let i = 0; i < m; i += 3) {
    const a = de[ix ? ix.getX(i) : i], b = de[ix ? ix.getX(i + 1) : i + 1], c = de[ix ? ix.getX(i + 2) : i + 2], x = raiz[a], y = raiz[b], z = raiz[c]; if (x === y || y === z || x === z || vuelta(punto[x] * 3, punto[y] * 3, punto[z] * 3)) continue;
    const k = x < y && x < z ? junta(x, y, z, 65536) : y < z ? junta(y, z, x, 65536) : junta(z, x, y, 65536); if (!ya.has(k)) { ya.add(k); sale.push(a, b, c); }
  }
  const q = new THREE.BufferGeometry(); for (const k in A) { const a = A[k] as THREE.BufferAttribute, w = a.itemSize, x = new (a.array.constructor as Float32ArrayConstructor)(t * w); for (let c = 0; c < t; c++) { const s = (PINTA.has(k) ? pinta[c] : punto[raiz[c]]) * w; for (let j = 0; j < w; j++) x[c * w + j] = a.array[s + j]; } q.setAttribute(k, new THREE.BufferAttribute(x, w, a.normalized)); }
  q.setIndex(sale); q.boundingSphere = g.boundingSphere; return q;
}
