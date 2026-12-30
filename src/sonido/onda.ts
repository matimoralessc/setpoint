export type Onda = Float32Array<ArrayBuffer>;
export type Azar = () => number;
export const dado = (s: number): Azar => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const nada = (seg: number, fs: number): Onda => new Float32Array(Math.max(1, Math.ceil(seg * fs)));
export const vario = (azar: Azar) => (a: number) => 1 + (azar() * 2 - 1) * a;

export function filtra(x: Onda, fs: number, tipo: 'baja' | 'alta' | 'banda' | 'pico', f: number, q = 0.707, hasta = f, dB = 0) {
  const A = 10 ** (dB / 40), k = 1 / (tipo === 'pico' ? q * A : q), n = x.length; let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0;
  for (let i = 0; i < n; i++) {
    if (!(i & 31) && (!i || hasta !== f)) { const g = Math.tan(Math.PI * Math.min(0.45, (f * (hasta / f) ** Math.min(1, i / n / 0.45)) / fs)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v = x[i], w = v - b, m = a1 * a + a2 * w, l = b + a2 * a + a3 * w; a = 2 * m - a; b = 2 * l - b;
    x[i] = tipo === 'baja' ? l : tipo === 'alta' ? v - k * m - l : tipo === 'banda' ? k * m : v + k * (A * A - 1) * m;
  }
  return x;
}
export const pico = (x: Onda) => { let p = 0; for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i])); return p; };
export function escala(x: Onda, g: number) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
export const nivela = (x: Onda, a = 1) => escala(x, a / Math.max(1e-6, pico(x)));
export function mezcla(y: Onda, x: Onda, g = 1, en = 0) { for (let i = Math.max(0, -en), n = Math.min(x.length, y.length - en); i < n; i++) y[i + en] += x[i] * g; return y; }
export function satura(x: Onda, k: number) { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); return x; }
export function cierra(x: Onda, fs: number, fin = 0.015, ini = 0.0003) { const a = Math.min(x.length, Math.ceil(ini * fs)), b = Math.min(x.length, Math.ceil(fin * fs)), n = x.length; for (let i = 0; i < a; i++) x[i] *= i / a; for (let i = 0; i < b; i++) x[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / b); return x; }
export function cambia(x: Onda, r: number): Onda { const y: Onda = new Float32Array(Math.max(1, Math.floor((x.length - 1) / r))); for (let i = 0; i < y.length; i++) { const p = i * r, k = Math.floor(p), u = p - k; y[i] = x[k] * (1 - u) + (x[k + 1] ?? 0) * u; } return y; }
export function arranque(x: Onda, fs: number, piso = 0.05) { const p = pico(x) * piso, w = Math.max(1, Math.round(fs * 0.0004)); let i = 0; while (i < x.length && Math.abs(x[i]) < p) i++; return i >= x.length ? 0 : Math.max(0, i - w); }
export const corta = (x: Onda, fs: number, de: number, a = x.length / fs): Onda => x.slice(Math.floor(de * fs), Math.ceil(a * fs));
export const limpia = (x: Onda, fs: number, piso?: number) => cierra(x.slice(arranque(x, fs, piso)), fs, 0.02, 0.0002);
export function nota(fs: number, f: number, hasta: number, cae: number, sube = 0.0004): Onda { const x = nada(sube + cae * 7, fs); let q = 0; for (let i = 0; i < x.length; i++) { const t = i / fs; q += (2 * Math.PI * (hasta + (f - hasta) * Math.exp(-t / (cae * 0.7)))) / fs; x[i] = Math.sin(q) * Math.min(1, t / sube) * Math.exp(-t / cae); } return x; }
export function soplo(fs: number, azar: Azar, f: number, hasta: number, q: number, sube: number, cae: number): Onda { const x = nada(sube + cae * 7, fs); for (let i = 0; i < x.length; i++) x[i] = azar() * 2 - 1; filtra(x, fs, 'banda', f, q, hasta); for (let i = 0; i < x.length; i++) { const t = i / fs; x[i] *= t < sube ? 0.5 - 0.5 * Math.cos((Math.PI * t) / sube) : Math.exp(-(t - sube) / cae); } return nivela(x); }
export function grava(fs: number, azar: Azar, dur: number, granos: number, f: number, hasta: number, q: number, sube: number): Onda { const x = nada(dur, fs); let e = 0; const cae = Math.exp(-1 / (fs * 0.0018)), p = granos / fs; for (let i = 0; i < x.length; i++) { const u = i / x.length; if (azar() < p) e = Math.max(e, 0.25 + 0.75 * azar() ** 2); e *= cae; x[i] = (azar() * 2 - 1) * (0.22 + e) * Math.min(1, u / sube) * Math.min(1, (1 - u) / 0.55) ** 1.4; } return nivela(filtra(x, fs, 'banda', f, q, hasta)); }
export function chirrido(fs: number, azar: Azar, dur: number, f: number, sube: number, baja: number): Onda {
  const x = nada(dur, fs); let q = 0, j = 0, a = 1, r = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; if (!(i & 63)) { j = j * 0.9 + (azar() - 0.5) * 0.024; a = a * 0.8 + (0.4 + 0.6 * azar()) * 0.2; } q += (2 * Math.PI * f * (1 + sube * Math.sin(Math.PI * Math.min(1, u * 1.4)) - baja * u) * (1 + j)) / fs; r += (2 * Math.PI * 92 * (1 + 4 * j)) / fs; x[i] = (0.35 * Math.sin(q) + 0.8 * Math.sin(2 * q + 0.4) + 0.75 * Math.sin(3 * q + 1.1) + 0.45 * Math.sin(4 * q + 2) + 0.3 * Math.sin(5 * q) + (azar() - 0.5) * 0.9) * a * (0.72 + 0.28 * Math.sin(r)) * Math.min(1, u / 0.07) * Math.min(1, (1 - u) / 0.35); }
  return nivela(filtra(filtra(x, fs, 'alta', 800), fs, 'baja', 4800));
}
export function textura(x: Onda, fs: number, azar: Azar, tramos: [number, number][], dur: number, grano: number, capas: number, tono = 1): Onda {
  const y = nada(dur, fs), n = y.length, w = Math.round(grano * fs), largo = tramos.reduce((s, [a, b]) => s + b - a, 0);
  for (let c = 0; c < capas; c++) { const pasos = Math.round((n / w) * 2), salto = n / pasos; for (let k = 0; k < pasos; k++) {
    const r = tono * (0.94 + 0.12 * azar()); let u = azar() * largo, [de, a] = tramos[0]; for (const t of tramos) { [de, a] = t; if (u < a - de) break; u -= a - de; } const ini = Math.max(de, Math.min(de + u, a - grano * r)) * fs, en = Math.round((k + c / capas) * salto);
    for (let i = 0; i < w; i++) { const p = ini + i * r, m = Math.floor(p), z = p - m; y[(en + i) % n] += ((x[m] ?? 0) * (1 - z) + (x[m + 1] ?? 0) * z) * Math.sin((Math.PI * i) / w); }
  } }
  return y;
}
export function nivel(x: Onda, fs: number) { const w = Math.round(fs * 0.05), k = 1 - Math.exp((-2 * Math.PI * 210) / fs), l: number[] = []; let b = 0; for (let i = 0; i < x.length; i += w) { let e = 0; for (let j = i, n = Math.min(x.length, i + w); j < n; j++) { b += (x[j] - b) * k; e += (x[j] - b) ** 2; } l.push(e / w); } l.sort((p, q) => q - p); let e = 0; for (let i = 0; i < 8; i++) e += l[i] ?? 0; return 10 * Math.log10(e / 8 + 1e-9) + 1.2; }
