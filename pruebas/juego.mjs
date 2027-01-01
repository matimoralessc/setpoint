// Junta el juego sin gráficos en un archivo temporal y lo carga en Node con las animaciones de jugador.glb.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { rolldown } from 'rolldown';
const raiz = path.resolve(import.meta.dirname, '..'), tres = path.join(raiz, 'node_modules/three');
const ENTRADA = `export { Partido } from '@src/juego/partido'; export { ficha } from '@src/juego/jugadores'; export { PASO } from '@src/sim/pelota'; export * as FG from '@src/figura/figura'; export * as MA from '@src/figura/marcha'; export * as GO from '@src/figura/golpes'; export * as HU from '@src/figura/huesos'; export * as FI from '@src/figura/fisico'; export * as CU from '@src/figura/cuerpo'; export * as THREE from 'three'; export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; export { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';`;
/** Lo que en la web resuelve Vite: listas de archivos, direcciones de imágenes y three. */
const vite = { name: 'vite', resolveId(s) { if (s === 'entrada') return '\0entrada'; if (s === 'three') return path.join(tres, 'build/three.module.js'); if (s.startsWith('three/')) return path.join(tres, s.slice(6)); if (/\?(url|raw)$/.test(s) || /\.(bin|glb|webp|png|jpg|css|woff2)$/.test(s)) return { id: '\0url:' + s }; },
  load(id) { if (id === '\0entrada') return ENTRADA; if (id.startsWith('\0url:')) return 'export default ' + JSON.stringify(id.slice(5)); },
  transform(c, id) { if (!c.includes('import.meta.glob')) return; return c.replace(/import\.meta\.glob(?:<[^(]*>)?\(\s*(['"])(.+?)\1\s*(?:,\s*\{[^)]*\})?\s*\)/g, (t, q, p) => { const d = path.join(path.dirname(id), path.dirname(p)), o = {}; if (p.endsWith('.json') && fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (f.endsWith('.json')) { const v = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); o[path.dirname(p) + '/' + f] = /import:\s*['"]default['"]/.test(t) ? v : { default: v, ...v }; } return JSON.stringify(o); }); } };
export async function armar(src = path.join(raiz, 'src')) {
  const sale = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'setpoint-')), 'juego.mjs'), b = await rolldown({ input: 'entrada', platform: 'node', plugins: [vite], resolve: { alias: { '@src': path.resolve(src) } }, logLevel: 'silent' });
  await b.write({ file: sale, format: 'esm', codeSplitting: false }); return sale;
}
export async function cargar(archivo, src = path.join(raiz, 'src')) {
  globalThis.self ??= globalThis; globalThis.window ??= globalThis; const M = await import(pathToFileURL(archivo).href);
  const b = fs.readFileSync(path.join(src, 'figura/jugador.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8')), bin = b.subarray(20 + n + 8), meshopt = (x) => /meshopt/.test(x);
  for (const k of ['meshes', 'skins', 'materials', 'textures', 'images', 'samplers']) delete j[k]; for (const o of j.nodes) { delete o.mesh; delete o.skin; } j.extensionsRequired = (j.extensionsRequired ?? []).filter(meshopt); j.extensionsUsed = (j.extensionsUsed ?? []).filter(meshopt);
  let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc((4 - (s.length % 4)) % 4, ' ')]); const h = Buffer.alloc(20), hb = Buffer.alloc(8); [0x46546c67, 2, 28 + s.length + bin.length, s.length, 0x4e4f534a].forEach((x, i) => h.writeUInt32LE(x, i * 4)); hb.writeUInt32LE(bin.length, 0); hb.writeUInt32LE(0x004e4942, 4);
  const t = Buffer.concat([h, s, hb, bin]), g = await new M.GLTFLoader().setMeshoptDecoder(M.MeshoptDecoder).parseAsync(t.buffer.slice(t.byteOffset, t.byteOffset + t.length), '');
  M.MA.cargarPasos(g.animations.map((a) => ({ nombre: a.name, ...a.userData, canal: (h, r) => a.tracks.find((q) => q.name === `${h}.${r === 'giro' ? 'quaternion' : 'position'}`).values }))); return M;
}
