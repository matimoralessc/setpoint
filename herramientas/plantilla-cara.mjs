// Dibuja el mapa de la cabeza para pintar caras: src/figura/caras/plantilla/cabeza.png. Uso: node herramientas/plantilla-cara.mjs
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp';
await MeshoptDecoder.ready; const L = 2048, d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read('src/figura/jugador.glb');
const nodo = d.getRoot().listNodes().find((n) => n.getMesh() && n.getName() === 'cuerpo'), pr = nodo.getMesh().listPrimitives()[0], P = pr.getAttribute('POSITION'), U = pr.getAttribute('TEXCOORD_0'), Z = pr.getAttribute('_ZONA'), I = pr.getIndices(), M = nodo.getWorldMatrix();
const pos = (i) => { const [x, y, z] = P.getElement(i, []); return [0, 1, 2].map((k) => M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k]); };
const base = await sharp(pr.getMaterial().getBaseColorTexture().getImage()).resize(L, L).removeAlpha().raw().toBuffer(), out = Buffer.alloc(L * L * 4), zona = ([x0, y, z]) => { const x = Math.abs(x0), f = z > 0.06; // mismas zonas que pinta tela.ts
  const yb = 1.7435 - (x < 0.038 ? 5 : 13) * (x - 0.038) ** 2;
  if (f && x > 0.01 && x < 0.062 && Math.abs(y - yb) < 0.0045) return [60, 90, 255];
  if (f && x < 0.026 && Math.abs(y - 1.652) < 0.0083 * (1 - (x * x) / 0.00068)) return [255, 60, 110];
  if (f && x < 0.029 && y > 1.661 && y < 1.673 - x * 0.12) return [255, 170, 0];
  if (f && Math.hypot(x / 0.026, (1.62 - y) / 0.026) < 1 && y < 1.64) return [255, 220, 0];
  if (z > 0.015 && y > 1.598 && y < 1.678 + Math.max(0, Math.min(1, (x - 0.05) / 0.035)) * 0.05 && !(x < 0.032 && f)) return [70, 200, 90];
  if (y > 1.795 || (z < -0.02 && y > 1.665)) return [150, 110, 220]; return null; };
let caja = [L, L, 0, 0];
for (let t = 0; t < I.getCount(); t += 3) { const k = [0, 1, 2].map((j) => I.getScalar(t + j)), p = k.map(pos); if (!k.every((i, j) => Math.round(Z.getElement(i, [])[0]) === 0 && p[j][1] > 1.55)) continue;
  const u = k.map((i) => U.getElement(i, []).map((v) => v * L)), a = (u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1]); if (!a) continue;
  const lim = [0, 1].map((e) => [Math.max(0, Math.floor(Math.min(...u.map((v) => v[e])))), Math.min(L - 1, Math.ceil(Math.max(...u.map((v) => v[e]))))]); caja = [Math.min(caja[0], lim[0][0]), Math.min(caja[1], lim[1][0]), Math.max(caja[2], lim[0][1]), Math.max(caja[3], lim[1][1])];
  for (let y = lim[1][0]; y <= lim[1][1]; y++) for (let x = lim[0][0]; x <= lim[0][1]; x++) { const w1 = ((x - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (y - u[0][1])) / a, w2 = ((u[1][0] - u[0][0]) * (y - u[0][1]) - (x - u[0][0]) * (u[1][1] - u[0][1])) / a, w0 = 1 - w1 - w2; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
    const c = zona([0, 1, 2].map((e) => w0 * p[0][e] + w1 * p[1][e] + w2 * p[2][e])), o = (y * L + x) * 4, b = (y * L + x) * 3; for (let e = 0; e < 3; e++) out[o + e] = c ? base[b + e] * 0.5 + c[e] * 0.5 : base[b + e]; out[o + 3] = 255; } }
await sharp(out, { raw: { width: L, height: L, channels: 4 } }).png({ palette: true, colours: 128 }).toFile('src/figura/caras/plantilla/cabeza.png'); console.log('zona de la cabeza en pixeles (izq, arriba, der, abajo):', caja.join(', '));
