// El cuello sale del tronco en los 129: la nuca calza con el borde de la polera, no es mas ancha que la cabeza y no hace una punta atras.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, expect, test } from 'vitest';
import { abrir } from '../src/figura/cabeza';
import { armarRostro } from '../src/figura/rostro';
import { FILAS } from '../src/juego/inscritos';
import { JUGADORES, ficha } from '../src/juego/jugadores';

beforeAll(() => { const b = gunzipSync(readFileSync('src/figura/cabeza.bin')); abrir(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); });
test('cuello y nuca de cada jugador', () => {
  const malos: string[] = [];
  for (const id of [...JUGADORES.map((j) => j.id), ...FILAS.map((f) => f[0])]) {
    const A = armarRostro(ficha(id), () => 0).piel.attributes.position.array, nuca = (y: number) => { let z = 9; for (let i = 0; i < A.length; i += 3) if (Math.abs(A[i + 1] - y) < 0.02 && Math.abs(A[i]) < 0.03) z = Math.min(z, A[i + 2]); return z; };
    let ancho = 0, craneo = 0; for (let i = 0; i < A.length; i += 3) { if (Math.abs(A[i + 1] - 1.58) < 0.012 && A[i + 2] < 0) ancho = Math.max(ancho, Math.abs(A[i])); if (A[i + 1] > 1.79) craneo = Math.max(craneo, Math.abs(A[i])); }
    const z = [1.56, 1.6, 1.64, 1.7].map(nuca);
    if (z[0] < -0.108 || z[0] > -0.06 || z[3] > z[0] || z[0] - z[1] > 0.03 || z[1] - z[2] > 0.03 || ancho > craneo * 0.98 || ancho < 0.058) malos.push(`${id}: ${z.map((v) => (v * 100).toFixed(1))} ancho ${(ancho * 100).toFixed(1)} de ${(craneo * 100).toFixed(1)}`);
  }
  expect(malos).toEqual([]);
}, 60000);
