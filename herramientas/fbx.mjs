// Lee un FBX de Mixamo en Node. Las texturas no se decodifican aqui: solo se anotan.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
globalThis.window ??= globalThis; globalThis.self ??= globalThis;
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(_) {}, style: {} }) };
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
export function leer(ruta) { const b = readFileSync(ruta); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); }
export { THREE };
