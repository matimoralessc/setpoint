import { cambia, chirrido, cierra, escala, filtra, grava, limpia, mezcla, nada, nivela, nota, satura, soplo, textura, vario, type Azar, type Onda } from './onda';

export type Golpe = 'fuerte' | 'suave' | 'efecto' | 'cortado' | 'volea' | 'saque' | 'remate' | 'toque';
export type Tomas = Record<string, Onda[] | undefined>;
type Capa = [toma: string, r: number, g: number, ms: number];
type Color = [f: number, q: number, dB: number];
type Modo = [f: number, ms: number, g: number];
type Roce = [f: number, hasta: number, q: number, sube: number, cae: number, g: number, ms: number];
interface Receta { capas: Capa[]; alta: number; baja: number; colores: Color[]; modos: Modo[]; roces: Roce[]; fondo?: Modo; k: number; dur: number }
export const RECETA: Record<Golpe, Receta> = {
  fuerte: { capas: [['golpe-fuerte', 1.03, 1, 0]], alta: 130, baja: 11000, colores: [[270, 0.9, -4], [1500, 0.8, 7], [3300, 0.8, 7]], modos: [[735, 15, 0.26], [1160, 11, 0.24], [1830, 7, 0.15]], roces: [], fondo: [135, 20, 0.2], k: 1.8, dur: 0.22 },
  suave: { capas: [['golpe', 0.98, 1, 0]], alta: 150, baja: 3400, colores: [[280, 0.9, -3], [900, 0.8, 4]], modos: [[565, 18, 0.26], [905, 11, 0.13]], roces: [], k: 1, dur: 0.18 },
  efecto: { capas: [['golpe', 0.93, 0.8, 0]], alta: 160, baja: 9000, colores: [[290, 0.9, -5], [1800, 0.8, 4]], modos: [[520, 17, 0.2], [1240, 8, 0.1]], roces: [[1700, 5400, 1, 7, 24, 0.5, 1]], k: 1.3, dur: 0.22 },
  cortado: { capas: [['golpe-cortado', 1.1, 0.75, 0]], alta: 240, baja: 9000, colores: [[300, 0.9, -5], [1700, 0.8, 3]], modos: [[890, 9, 0.16], [1650, 6, 0.1]], roces: [[4400, 1500, 1.2, 14, 46, 0.42, 0]], k: 1, dur: 0.32 },
  volea: { capas: [['golpe', 1.36, 1, 0]], alta: 300, baja: 10000, colores: [[420, 0.9, -5], [2000, 0.8, 8]], modos: [[1250, 8, 0.36], [1990, 5.5, 0.26], [3050, 3.5, 0.13]], roces: [], k: 1.4, dur: 0.11 },
  saque: { capas: [['golpe-fuerte', 0.96, 1, 0], ['golpe-fuerte', 1.5, 0.6, 0]], alta: 100, baja: 14000, colores: [[260, 0.9, -4], [2200, 0.7, 9], [4600, 0.8, 7]], modos: [[690, 19, 0.28], [1330, 13, 0.28], [2240, 8, 0.2]], roces: [[1500, 700, 0.6, 5, 42, 0.13, 3]], fondo: [118, 34, 0.24], k: 2.6, dur: 0.36 },
  remate: { capas: [['golpe-fuerte', 0.8, 1, 0], ['golpe', 0.62, 0.7, 1]], alta: 75, baja: 12000, colores: [[1300, 0.7, 8], [3000, 0.8, 7]], modos: [[430, 26, 0.34], [815, 17, 0.28], [1500, 10, 0.18]], roces: [[1000, 420, 0.5, 5, 72, 0.2, 3]], fondo: [92, 60, 0.34], k: 3, dur: 0.5 },
  toque: { capas: [['golpe-cortado', 0.86, 1, 0]], alta: 170, baja: 1900, colores: [[280, 0.9, -2]], modos: [[430, 24, 0.3], [645, 16, 0.16]], roces: [[1500, 850, 0.8, 11, 30, 0.2, 0]], k: 0.8, dur: 0.22 },
};
const muestra = (fs: number) => (ms: number) => Math.round((ms / 1000) * fs);
export function golpe(tipo: Golpe, tomas: Tomas, fs: number, azar: Azar): Onda {
  const r = RECETA[tipo], v = vario(azar), y = nada(r.dur, fs), t = v(0.055), en = muestra(fs);
  for (const [n, a, g, ms] of r.capas) { const x = tomas[n]?.[0]; mezcla(y, x ? nivela(cambia(limpia(x, fs, 0.2), a * t)) : nivela(mezcla(soplo(fs, azar, 1200, 700, 0.5, 0.0004, 0.005), nota(fs, 420, 300, 0.012))), g, en(ms)); }
  filtra(y, fs, 'alta', r.alta); const seco = y.slice(0, en(12)); for (const [f, q, dB] of r.colores) filtra(y, fs, 'pico', f * v(0.12), q, undefined, dB + (azar() - 0.5) * 6); nivela(y);
  for (const [f, ms, g] of r.modos) { const x = nada(r.dur, fs); mezcla(x, seco); const h = f * t * v(0.04); mezcla(y, nivela(filtra(x, fs, 'banda', h, (Math.PI * h * ms * v(0.2)) / 1000)), g * v(0.6)); }
  for (const [f, h, q, sube, cae, g, ms] of r.roces) mezcla(y, soplo(fs, azar, f * v(0.1), h * v(0.1), q, sube / 1000, (cae / 1000) * v(0.15)), g * v(0.15), en(ms));
  if (r.fondo) mezcla(y, nota(fs, r.fondo[0] * 1.8, r.fondo[0], r.fondo[1] / 1000), r.fondo[2]);
  return nivela(cierra(satura(filtra(nivela(y), fs, 'baja', r.baja), r.k), fs, r.dur * 0.3), 0.98);
}
export function marco(tomas: Tomas, fs: number, azar: Azar, i: number): Onda {
  const v = vario(azar), y = nada(0.2, fs), en = muestra(fs), t = v(0.08), l = tomas['marco-raqueta'], x = l?.length ? nivela(cambia(limpia(l[i % l.length], fs, 0.2), 1.12 * t)) : soplo(fs, azar, 1500, 900, 0.6, 0.0004, 0.006);
  mezcla(y, x, 0.8); for (const [f, ms, g] of [[590, 24, 0.4], [1370, 17, 0.45], [2260, 13, 0.35], [3480, 8, 0.2]]) mezcla(y, nota(fs, f * t * v(0.03) * 1.01, f * t, ms / 1000), g * v(0.3));
  const s = y.slice(); for (const [ms, g] of [[9, 0.42], [16.5, 0.27], [27, 0.15]]) mezcla(y, s, g * v(0.3), en(ms * v(0.15))); return nivela(cierra(satura(filtra(filtra(nivela(y), fs, 'alta', 260), fs, 'baja', 6500), 1.3), fs, 0.05), 0.98);
}
export function cuerda(fs: number, azar: Azar): Onda { const y = nada(0.34, fs), t = vario(azar)(0.02); for (const [m, ms, g] of [[1, 64, 0.55], [2.01, 46, 0.5], [3.04, 28, 0.22]]) mezcla(y, nota(fs, 640 * t * m * 1.015, 640 * t * m, ms / 1000, 0.0015), g); return nivela(cierra(y, fs, 0.08), 0.98); }

export function bote(sup: string, tomas: Tomas, fs: number, azar: Azar, i: number): Onda {
  const v = vario(azar), y = nada(0.2, fs), l = tomas[`bote-${sup}`] ?? tomas['bote-dura'], x = l?.length ? nivela(cambia(limpia(l[i % l.length], fs, 0.15), (sup === 'pasto' ? 0.86 : sup === 'arcilla' ? 0.96 : 1.04) * v(0.06))) : nota(fs, 420, 260, 0.014); mezcla(y, x);
  if (sup === 'pasto') { filtra(filtra(y, fs, 'pico', 620 * v(0.08), 0.8, undefined, 5), fs, 'baja', 1500); mezcla(nivela(y), soplo(fs, azar, 5200, 2600, 0.7, 0.004, 0.017), 0.07 * v(0.3)); }
  else if (sup === 'arcilla') { filtra(y, fs, 'pico', 820 * v(0.06), 0.9, undefined, 4); mezcla(nivela(y), grava(fs, azar, 0.075 * v(0.2), 900, 4200 * v(0.1), 2300, 0.7, 0.03), 0.3 * v(0.25)); }
  else { filtra(filtra(y, fs, 'pico', 1900 * v(0.08), 0.8, undefined, 7), fs, 'pico', 290, 0.9, undefined, -4); mezcla(nivela(y), nota(fs, 1130 * v(0.05), 1080, 0.007), 0.16); }
  return nivela(cierra(satura(filtra(y, fs, 'alta', 120), 1.3), fs, 0.06), 0.98);
}
export function paso(sup: string, tomas: Tomas, fs: number, azar: Azar, i: number): Onda {
  const v = vario(azar), y = nada(0.17, fs);
  if (sup === 'dura') { mezcla(y, nota(fs, 300 * v(0.12), 170, 0.011), 0.5); mezcla(y, soplo(fs, azar, 1250 * v(0.18), 800, 0.8, 0.0006, 0.007 * v(0.2)), 0.85); mezcla(y, soplo(fs, azar, 3600, 2600, 0.8, 0.0004, 0.0035), 0.3 * v(0.4)); mezcla(y, soplo(fs, azar, 2100, 1500, 0.7, 0.004, 0.014), 0.12 * v(0.5), Math.round(0.018 * fs)); }
  else if (sup === 'pasto') { mezcla(y, nota(fs, 210 * v(0.12), 120, 0.017), 0.6); mezcla(y, soplo(fs, azar, 560 * v(0.15), 360, 0.6, 0.003, 0.016), 0.85); mezcla(y, grava(fs, azar, 0.12 * v(0.2), 420, 4600 * v(0.15), 3200, 0.6, 0.15), 0.16 * v(0.3)); }
  else { const l = tomas['paso-arcilla']; if (l?.length) mezcla(y, nivela(cambia(limpia(l[i % l.length], fs, 0.12), v(0.1)))); else mezcla(y, soplo(fs, azar, 900, 600, 0.6, 0.002, 0.012)); mezcla(y, grava(fs, azar, 0.09 * v(0.2), 700, 3000 * v(0.12), 1900, 0.6, 0.08), 0.32 * v(0.3)); }
  return nivela(cierra(filtra(y, fs, 'alta', 110), fs, 0.05), 0.98);
}
export function frenada(sup: string, fs: number, azar: Azar, corta = false): Onda {
  const v = vario(azar), dur = (corta ? 0.16 : sup === 'dura' ? 0.3 : sup === 'pasto' ? 0.44 : 0.58) * v(0.14), y = nada(dur, fs);
  if (sup === 'dura') { mezcla(y, chirrido(fs, azar, dur * (corta ? 0.62 : 0.85), 940 * v(0.16), 0.1 * v(0.7), 0.12 * azar()), 0.6); mezcla(y, grava(fs, azar, dur, 500, 1500, 900, 0.6, 0.06), 0.45); }
  else if (sup === 'pasto') { mezcla(y, grava(fs, azar, dur, 380, 1100 * v(0.12), 560, 0.45, 0.12), 0.8); mezcla(y, grava(fs, azar, dur, 240, 4400, 2900, 0.7, 0.1), 0.24); }
  else { mezcla(y, filtra(grava(fs, azar, dur, 950, 2100 * v(0.1), 950, 0.7, 0.14), fs, 'baja', 4200), 0.9); mezcla(y, soplo(fs, azar, 420, 300, 0.6, dur * 0.2, dur * 0.12), 0.35); }
  return nivela(cierra(y, fs, dur * 0.2), 0.98);
}

export type Momento = 'perfecto' | 'justo' | 'temprano' | 'tarde';
export function aviso(que: Momento, fs: number): Onda {
  const y = nada(que === 'perfecto' ? 0.42 : que === 'justo' ? 0.26 : 0.2, fs), en = muestra(fs), toca = (f: number, ms: number, g: number, cae = 0.05) => { for (const [m, k, a] of [[1, 1, 1], [2, 0.6, 0.3], [3.98, 0.3, 0.16]]) mezcla(y, nota(fs, f * m, f * m, cae * k, 0.0012), g * a, en(ms)); };
  if (que === 'perfecto') { toca(1318.5, 0, 0.75, 0.045); toca(1975.5, 72, 1, 0.075); } else if (que === 'justo') toca(1318.5, 0, 1, 0.05);
  else { const t = que === 'temprano', d = t ? 0.1 : 0.15; let q = 0; for (let i = 0, n = en(d * 1000); i < n; i++) { const u = i / n; q += (2 * Math.PI * 560 * (t ? 1.6 : 0.62) ** u ** 1.3) / fs; y[i] = (Math.sin(q) + 0.42 * Math.sin(3 * q) + 0.2 * Math.sin(5 * q)) * Math.min(1, u / 0.05) * (1 - u) ** (t ? 0.7 : 1.1); } filtra(y, fs, 'baja', 3200); }
  return nivela(cierra(y, fs, 0.03), 0.98);
}
const redonda = (x: Onda, fs: number, f: (y: Onda) => Onda): Onda => { const k = Math.round(fs * 0.1), y: Onda = new Float32Array(x.length + k); y.set(x.subarray(x.length - k)); y.set(x, k); return nivela(f(y).slice(k), 0.9); };
export const calma = (x: Onda, fs: number, azar: Azar): Onda => redonda(textura(x, fs, azar, [[1.42, 2.3], [3.25, 4.75]], 9, 0.8, 2), fs, (y) => filtra(filtra(y, fs, 'alta', 190), fs, 'pico', 1100, 0.6, undefined, 5));
export const ansias = (x: Onda, o: Onda, fs: number, azar: Azar): Onda => redonda(mezcla(nivela(textura(x, fs, azar, [[1.42, 2.3], [3.25, 4.75]], 7, 0.45, 3, 1.24)), nivela(textura(o, fs, azar, [[4.4, 9]], 7, 0.6, 2, 0.96)), 0.55), fs, (y) => filtra(filtra(y, fs, 'alta', 260), fs, 'pico', 1500, 0.6, undefined, 6));

export type Sala = 'patio' | 'club' | 'estadio' | 'techado';
const SALAS: Record<Sala, { dur: number; cae: number; ecos: [ms: number, g: number][]; cola: number; baja: number }> = {
  patio: { dur: 0.36, cae: 0.07, ecos: [[36, 1], [67, 0.45]], cola: 0.3, baja: 3000 },
  club: { dur: 0.75, cae: 0.15, ecos: [[52, 1], [89, 0.7], [134, 0.4]], cola: 0.55, baja: 2900 },
  estadio: { dur: 1.05, cae: 0.24, ecos: [[86, 1], [139, 0.8], [207, 0.55], [291, 0.32]], cola: 0.8, baja: 2500 },
  techado: { dur: 1.35, cae: 0.33, ecos: [[43, 0.9], [66, 0.8], [101, 0.7], [157, 0.5], [228, 0.32]], cola: 1.1, baja: 3800 },
};
export function eco(sala: Sala, fs: number, azar: Azar): Onda[] {
  const S = SALAS[sala], v = vario(azar), lados = [0, 1].map(() => {
    const y = nada(S.dur, fs), n = y.length, ini = S.ecos[0][0] / 1000, cola = (cae: number, corte: number) => { const x = nada(S.dur, fs); for (let i = 0; i < n; i++) { const t = i / fs - ini; if (t > 0) x[i] = (azar() * 2 - 1) * Math.min(1, t / 0.03) * Math.exp(-t / cae); } return filtra(x, fs, 'baja', corte); };
    mezcla(y, cola(S.cae, S.baja * 0.6), S.cola * 0.16); mezcla(y, cola(S.cae * 0.35, S.baja * 1.7), S.cola * 0.12);
    for (const [ms, g] of S.ecos) mezcla(y, soplo(fs, azar, S.baja * 0.42, S.baja * 0.3, 0.4, 0.0015, 0.0028), g * v(0.15), Math.round(((ms * v(0.05)) / 1000) * fs)); return cierra(filtra(y, fs, 'alta', 260), fs, S.dur * 0.25);
  });
  let e = 0; for (const x of lados) for (let i = 0; i < x.length; i++) e += x[i] * x[i]; const g = 0.33 * Math.sqrt(2 / Math.max(1e-9, e)); return lados.map((x) => escala(x, g));
}

const CUANTOS: Record<Golpe, number> = { fuerte: 4, suave: 4, saque: 3, efecto: 3, cortado: 3, volea: 3, remate: 2, toque: 3 };
export function* todo(tomas: Tomas, fs: number, azar: Azar): Generator<[nombre: string, canales: Onda[]]> {
  for (const m of ['temprano', 'justo', 'perfecto', 'tarde'] as Momento[]) yield [`aviso-${m}`, [aviso(m, fs)]];
  for (const [t, n] of Object.entries(CUANTOS) as [Golpe, number][]) for (let i = 0; i < n; i++) yield [`g-${t}`, [golpe(t, tomas, fs, azar)]];
  for (let i = 0; i < 4; i++) yield ['g-marco', [marco(tomas, fs, azar, i)]];
  for (let i = 0; i < 2; i++) yield ['g-cuerda', [cuerda(fs, azar)]];
  for (const s of ['arcilla', 'dura', 'pasto']) { for (let i = 0; i < 5; i++) yield [`b-${s}`, [bote(s, tomas, fs, azar, i)]]; for (let i = 0; i < 6; i++) yield [`p-${s}`, [paso(s, tomas, fs, azar, i)]]; for (let i = 0; i < 5; i++) yield [i < 3 ? `f-${s}` : `r-${s}`, [frenada(s, fs, azar, i > 2)]]; }
  for (const s of Object.keys(SALAS) as Sala[]) yield [`eco-${s}`, eco(s, fs, azar)]; yield ['eco-corto', eco('patio', fs, azar).slice(0, 1)];
  const m = tomas.murmullo?.[0], o = tomas['ovacion-final']?.[0]; if (m) yield ['calma', [calma(m, fs, azar)]]; if (m && o) yield ['ansias', [ansias(m, o, fs, azar)]];
}
