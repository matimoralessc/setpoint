// La piel de los brazos ya doblada, calculada igual que en la tarjeta gráfica (brazoDobla de fisico.ts), para medir si se estira o se aplasta.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Huella de brazoDobla: si cambia en fisico.ts, hay que copiar el cambio en posar() y poner aquí la huella nueva. */
const HUELLA = '807aace6';
export function huella(src) { const t = fs.readFileSync(path.join(src, 'figura/fisico.ts'), 'utf8'), i = t.indexOf('void brazoDobla('), c = t.slice(i, t.indexOf('void piernaDobla(', i)).replace(/\/\/.*$/gm, '').replace(/\s+/g, ''); return crypto.createHash('md5').update(c).digest('hex').slice(0, 8); }
export const alDia = (src) => huella(src) === HUELLA;
/** Carga los cuerpos. Devuelve si la versión dobla el hombro a medio camino entre el arco y la cuerda (las de antes, solo por el arco). */
export async function prepara(M, src) { const b = fs.readFileSync(path.join(src, 'figura/fisicos.bin')), f0 = globalThis.fetch; globalThis.fetch = async () => new Response(b); await M.FI.cargarFisicos(); globalThis.fetch = f0; return /mix\(pa, pf, w\)/.test(fs.readFileSync(path.join(src, 'figura/fisico.ts'), 'utf8')); }
const cero = new Float64Array(400000);
export function malla(M, f) { const id = M.FI.fisicoDe(f.a), g = M.FI.armarFisico(id, { pos: cero, nor: cero, abre: cero, abren: cero, si: cero, sw: cero }, M.CU.musculoBrazo ?? (() => 0)), A = (k) => g.getAttribute(k).array, p = A('position'), z = A('zona'), gi = A('giro'), ab = A('abre'), idx = g.index.array, V = new Map(), L = [];
  const sirve = (i) => gi[i * 2] > 0.02 && p[i * 3 + 1] > 0.965 && p[i * 3 + 1] < 1.47 && (z[i * 2] < 1.5 || z[i * 2] > 5.5) && z[i * 2] > 0.5;
  const mete = (i) => { let k = V.get(i); if (k === undefined) { k = L.length; V.set(i, k); L.push({ x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2], w: gi[i * 2], ab: [ab[i * 3], ab[i * 3 + 2]], piel: z[i * 2] > 5.5 }); } return k; }, E = new Map();
  for (let t = 0; t < idx.length; t += 3) { const q = [idx[t], idx[t + 1], idx[t + 2]]; if (!q.every(sirve)) continue; const r = q.map(mete); for (let e = 0; e < 3; e++) { const a = Math.min(r[e], r[(e + 1) % 3]), b = Math.max(r[e], r[(e + 1) % 3]), c = a * 1e5 + b; if (!E.has(c)) { const u = L[a], v = L[b], l = Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z); if (l > 0.004) E.set(c, [a, b, l]); } } }
  return { L, E: [...E.values()], id }; }
const gira = (q, p) => { const cx = q.y * p[2] - q.z * p[1] + q.w * p[0], cy = q.z * p[0] - q.x * p[2] + q.w * p[1], cz = q.x * p[1] - q.y * p[0] + q.w * p[2]; return [p[0] + 2 * (q.y * cz - q.z * cy), p[1] + 2 * (q.z * cx - q.x * cz), p[2] + 2 * (q.x * cy - q.y * cx)]; };
const dobla = (q, w, c, p) => { const s = Math.hypot(q.x, q.y, q.z); if (w < 0.002 || s < 1e-4) return p; const a = Math.atan2(s, q.w) * w, n = Math.sin(a) / s, r = gira({ x: q.x * n, y: q.y * n, z: q.z * n, w: Math.cos(a) }, [p[0] - c[0], p[1] - c[1], p[2] - c[2]]); return [r[0] + c[0], r[1] + c[1], r[2] + c[2]]; };
/** Puntos de la malla con los huesos de ahora. nueva: con la axila por la cuerda. */
export function posar(M, f, m, G, nueva) { M.FI.articular(f.c.h, G); const g = G.uG.value, co = G.uCo.value, R = M.HU.REPOSO, ce = new M.THREE.Quaternion().setFromUnitVectors(new M.THREE.Vector3(0, -1, 0), new M.THREE.Vector3(0.6, 0, 0.8)), ap = f.c.aprieta;
  return m.L.map((v) => { const la = v.x < 0 ? -1 : 1, k = la > 0 ? 0 : 6, l = la > 0 ? 'I' : 'D', c3 = (n) => { const [, x, y, z] = R[n + l]; return [x, y, z]; }, h = c3('hom'), c = c3('cod'), mm = c3('man'), u = ss(0.3, 1, v.w), ka = ss(1.2, 0.955, v.y) * u, cu = la > 0 ? ap.x : ap.y, su = v.piel ? 1 : 0.4 + 0.45 * ss(1.41, 1.31, v.y), q0 = { x: ce.x, y: ce.y * la, z: ce.z * la, w: ce.w };
    let p = [v.x + v.ab[0] * cu, v.y, v.z + v.ab[1] * cu]; p = dobla(g[k + 5], ka, mm, p); p = dobla(g[k + 4], ss(0.997, 0.917, v.y) * u, mm, p); p = dobla(g[k + 3], ka, c, p); p = dobla(g[k + 2], ss(1.2436, 1.1506, v.y) * u, c, p); p = dobla(g[k + 1], ss(1.47, 1.24, v.y) * su * u, h, p);
    const pa = p; p = dobla(g[k], v.w, h, dobla(q0, v.w, h, p)); if (nueva && v.w > 0.002 && v.w < 0.998) { const ax = 0.5 * ss(h[1] + 0.03, h[1] - 0.04, v.y) * ss(Math.abs(h[0]) + 0.015, Math.abs(h[0]) - 0.05, Math.abs(v.x)), pf = dobla(g[k], 1, h, dobla(q0, 1, h, pa)); p = p.map((x, i) => x + (pa[i] + (pf[i] - pa[i]) * v.w - x) * ax); }
    const o = co[la > 0 ? 0 : 1]; return [p[0] + o.x * v.w, p[1] + o.y * v.w, p[2] + o.z * v.w]; }); }
const ZONAS = { hombro: (v) => v.w < 0.98 || v.y > 1.4, biceps: (v) => v.y > 1.262, codo: (v) => v.y > 1.14, antebrazo: () => true };
export const zonaDe = (v) => Object.keys(ZONAS).find((k) => ZONAS[k](v));
/** Cuánto cambia cada arista (1 = igual) por zona y brazo: [5 % más corto, 5 % más largo, peor corto, peor largo] */
export function estiron(m, P) { const o = {}; for (const [a, b, l] of m.E) { const u = m.L[a], v = m.L[b], k = (u.x < 0 ? 'D' : 'I') + zonaDe(u), p = P[a], q = P[b]; (o[k] ??= []).push(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / l); } for (const k in o) { const x = o[k].sort((a, b) => a - b); o[k] = [x[Math.floor(x.length * 0.05)], x[Math.floor(x.length * 0.95)], x[0], x[x.length - 1]]; } return o; }
