// Prepara los sonidos de Matias: quita el silencio inicial (si no, el golpe suena tarde), corta la cola con ruido y empareja el volumen.
// Uso: node herramientas/sonidos.mjs <carpeta con los mp3>
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [dir] = process.argv.slice(2), sal = path.resolve(import.meta.dirname, '../src/sonido/archivos'), HZ = 44100;
// origen, nombre en el juego, segundos que dura, pico final en dB, umbral de inicio respecto del pico
const L = [['golpe-raqueta-normal', 'golpe', 0.26, -3, 0.08], ['golpe-fuerte-saque-smash', 'golpe-fuerte', 0.34, -1, 0.08], ['slice-toque-suave', 'golpe-cortado', 0.24, -5, 0.08], ['bote-arcilla', 'bote-arcilla', 0.16, -4, 0.08], ['pelota-red', 'red', 0.4, -4, 0.08], ['juez-out', 'arbitro-fuera', 0.72, -4, 0.015], ['juez-fault', 'arbitro-falta', 0.9, -4, 0.015], ['bote-pasto', 'bote-pasto', 0.16, -5, 0.2], ['aplauso-corto', 'aplauso', 2.9, -5, 0.1]];
// Pasos: cada pisada del archivo sale por separado. [segundo en que empieza, dura]
const leer = (f) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', `${HZ}`, '-f', 'f32le', '-'], { maxBuffer: 1 << 27 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const cabeza = (n) => { const w = Buffer.alloc(44 + n * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(HZ, 24); w.writeUInt32LE(HZ * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40); return w; };
if (fs.existsSync(path.join(dir, 'pasos-arcilla.mp3'))) { const x = leer(path.join(dir, 'pasos-arcilla.mp3'));
  [[0.33, 0.2], [0.73, 0.13], [1.09, 0.17], [1.49, 0.13]].forEach(([t, d], k) => { const n = Math.round(d * HZ), o = Math.round(t * HZ), max = x.subarray(o, o + n).reduce((m, v) => Math.max(m, Math.abs(v)), 0), w = cabeza(n);
    for (let i = 0; i < n; i++) { const e = Math.min(1, i / 60) * Math.min(1, (n - i) / (n * 0.5)); w.writeInt16LE(Math.round((x[o + i] / max) * 0.5 * e * 32767), 44 + i * 2); } fs.writeFileSync(path.join(sal, `paso-arcilla-${k + 1}.wav`), w); }); console.log('paso-arcilla x4'); }
// Murmullo: se usa el tramo parejo (sin las palmas), se cruza el final con el inicio y se guarda un poco de mas para que la vuelta no se note.
if (fs.existsSync(path.join(dir, 'murmullo-estadio-loop.mp3'))) { const x = leer(path.join(dir, 'murmullo-estadio-loop.mp3')), T = (a, b) => x.subarray(Math.round(a * HZ), Math.round(b * HZ)), une = [...T(7.8, 10), ...T(0, 2.9)], c = Math.round(0.6 * HZ), n = une.length - c, y = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.min(1, i / c); y[i] = i < c ? une[i] * Math.sqrt(k) + une[n + i] * Math.sqrt(1 - k) : une[i]; }
  const rms = Math.sqrt(y.reduce((s, v) => s + v * v, 0) / n), g = 10 ** (-24 / 20) / rms, m = n + Math.round(0.4 * HZ), w = cabeza(m); for (let i = 0; i < m; i++) w.writeInt16LE(Math.round(Math.max(-1, Math.min(1, y[i % n] * g)) * 32767), 44 + i * 2);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-b:a', '72k', path.join(sal, 'murmullo.mp3')], { input: w }); console.log('murmullo, vuelta de', (n / HZ).toFixed(3), 's'); }
for (const [de, a, dura, pico, umbral] of L) {
  const f = path.join(dir, `${de}.mp3`); if (!fs.existsSync(f)) { console.log('falta', de); continue; }
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', `${HZ}`, '-f', 'f32le', '-']), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const max = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), i0 = Math.max(0, x.findIndex((v) => Math.abs(v) > max * umbral) - 44), n = Math.min(x.length - i0, Math.round(dura * HZ)), g = 10 ** (pico / 20) / max, w = Buffer.alloc(44 + n * 2);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(HZ, 24); w.writeUInt32LE(HZ * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const fin = Math.min(1, (n - i) / (n * 0.55)), e = Math.min(1, i / 30) * fin * fin; w.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i0 + i] * g * e)) * 32767), 44 + i * 2); }
  if (dura < 1) fs.writeFileSync(path.join(sal, `${a}.wav`), w); // wav: el mp3 agrega silencio al inicio en algunos navegadores
  else execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-b:a', '64k', path.join(sal, `${a}.mp3`)], { input: w });
  console.log(a, 'inicio original', (i0 / HZ).toFixed(3), 's, sube', (20 * Math.log10(g)).toFixed(0), 'dB');
}
