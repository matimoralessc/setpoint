// Prepara las texturas de las canchas: node herramientas/pisos.mjs NOMBRE color.jpg normalGL.jpg rugosidad.jpg
// Sale NOMBRE-color.webp (foto dividida por su color medio, para tenirla en el juego) y NOMBRE-datos.webp (RG normal, B rugosidad).
import sharp from 'sharp';
const [, , nombre, color, normal, rug] = process.argv, N = 1024, dir = new URL('../src/cancha/pisos/', import.meta.url).pathname;
const crudo = (f) => sharp(f).resize(N, N).removeAlpha().toColourspace('srgb').raw().toBuffer();
const [c, n, r] = await Promise.all([crudo(color), crudo(normal), crudo(rug)]), n2 = N * N;
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const L = Float32Array.from({ length: n2 * 3 }, (_, i) => lin(c[i] / 255));
// Se quitan las manchas grandes de la foto: son las que delatan la repeticion.
const suave = await sharp(c, { raw: { width: N, height: N, channels: 3 } }).resize(8, 8, { fit: 'fill' }).raw().toBuffer(), G = Float32Array.from(suave, (v) => lin(v / 255));
const grande = (x, y, k) => { const fx = (x / N) * 8 - 0.5, fy = (y / N) * 8 - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, g = (a, b) => G[(((b + 8) % 8) * 8 + ((a + 8) % 8)) * 3 + k]; return (g(ix, iy) * (1 - tx) + g(ix + 1, iy) * tx) * (1 - ty) + (g(ix, iy + 1) * (1 - tx) + g(ix + 1, iy + 1) * tx) * ty; };
const oc = Buffer.alloc(n2 * 3), od = Buffer.alloc(n2 * 3);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 3;
  for (let k = 0; k < 3; k++) oc[i + k] = Math.min(255, Math.round(srgb(Math.min(1, (L[i + k] / grande(x, y, k)) * 0.4)) * 255));
  od[i] = n[i]; od[i + 1] = n[i + 1]; od[i + 2] = r[i]; }
const guardar = (b, f, q) => sharp(b, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: q, smartSubsample: true }).toFile(dir + f);
console.log(nombre, (await guardar(oc, `${nombre}-color.webp`, 74)).size, (await guardar(od, `${nombre}-datos.webp`, 76)).size);
