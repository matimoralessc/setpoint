// Cada cara es un archivo que cualquiera puede cambiar: esto avisa si quedo mal escrita o si dobla la cabeza.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { NORMAL, cara, conCara, molde, type Cara } from '../src/figura/cara';
import { PELO } from '../src/figura/pelo'; import { CORTES } from '../src/figura/rostro';
import cabeza from '../src/figura/cabeza.json';
import { JUGADORES } from '../src/juego/jugadores';
const DATOS = import.meta.glob('../src/figura/caras/*.json', { eager: true, import: 'default' }) as Record<string, Partial<Cara>>;
/** Lo que admite la cabeza sin deformarse. Es la misma tabla de caras/LEEME.md. */
const RANGO: Partial<Record<keyof Cara, [number, number]>> = { cuello: [0.9, 1.1], nariz: [0.5, 0.9], boca: [0.88, 1.35], menton: [1.6, 2.3], ceja: [0.12, 0.4], frente: [0.75, 1.3], narizAncho: [0.45, 0.75], bocaAncho: [0.65, 1.1], labios: [0.12, 0.5], ancho: [1.95, 2.5], mandibula: [1.6, 2.25], mentonAncho: [0.55, 1.1], orejas: [2.4, 3.4], narizSale: [0.25, 0.6], labioSale: [0, 0.35], mentonSale: [-0.1, 0.3], puente: [-0.05, 0.08], apertura: [0.6, 1.15], caida: [-0.6, 0.6], cejaGrosor: [0, 1.6], bigote: [0, 1], perilla: [0, 1], mejillas: [0, 1], patillas: [0, 1], pecas: [0, 1], rubor: [0, 1], quijada: [0, 1] };
describe('caras', () => {
  it('cada archivo pertenece a un jugador y usa solo nombres y valores validos', () => {
    const ids = new Set(JUGADORES.map((j) => j.id)); expect(conCara().length).toBeGreaterThanOrEqual(19);
    for (const id of conCara()) expect(ids.has(id), `${id}.json no es el id de ningun jugador`).toBe(true);
    for (const [f, d] of Object.entries(DATOS)) for (const [k, v] of Object.entries(d)) {
      if (k === 'puntos') { expect((v as number[]).length, `${f}: puntos`).toBe(cabeza.puntos.length); expect((v as number[]).every((x) => Number.isFinite(x) && Math.abs(x) < 400), `${f}: un punto se mueve mas de 4 cm`).toBe(true); continue; }
      if (k === 'volumen') { for (const l of ['lado', 'adelante', 'atras'] as const) { const q = (v as NonNullable<Cara['volumen']>)[l]; expect(q.length, `${f}: volumen.${l}`).toBe(15); expect(q.every((x) => x > 60 && x < 260), `${f}: volumen.${l} fuera de rango`).toBe(true); } continue; }
      if (k === 'pelo') { for (const q of Object.keys(v as object)) expect(q in PELO, `${f}: pelo.${q} no existe`).toBe(true); continue; }
      if (k === 'corte') { expect(Object.keys(CORTES), `${f}: corte`).toContain(v); continue; }
      expect(k in NORMAL || ['quijada', 'piel', 'barbaColor', 'cuello'].includes(k), `${f}: "${k}" no existe`).toBe(true); const r = RANGO[k as keyof Cara];
      if (r) expect(typeof v === 'number' && v >= r[0] && v <= r[1], `${f}: ${k} = ${v}, va entre ${r[0]} y ${r[1]}`).toBe(true); else expect(v, `${f}: ${k} es un color #rrggbb`).toMatch(/^(#[0-9a-f]{6})?$/i);
    }
  });
  it('estirar la cabeza nunca la da vuelta: el orden de los puntos se mantiene', () => {
    const p = new THREE.Vector3();
    for (const id of conCara()) { const m = molde(cara(id));
      for (const z of [-0.05, 0.03, 0.12]) { for (let x = 0; x <= 0.07; x += 0.01) { let y0 = -1; for (let y = 1.56; y < 1.87; y += 0.002) { const r = m.mover(p.set(x, y, z)).y; expect(r, `${id} alto en ${y.toFixed(3)}`).toBeGreaterThan(y0); y0 = r; } }
        for (let y = 1.56; y < 1.87; y += 0.006) { let x0 = -1; for (let x = 0; x <= 0.096; x += 0.004) { const r = m.mover(p.set(x, y, z)).x; expect(r, `${id} ancho en ${y.toFixed(3)}, ${x.toFixed(3)}`).toBeGreaterThan(x0); x0 = r; } } } }
  });
  it('las caras medidas en las laminas ponen cada punto donde se midio', () => {
    const p = new THREE.Vector3(), B = cabeza.puntos; let n = 0;
    for (const id of conCara()) { const c = cara(id), P = c.puntos; if (!P?.length) continue; n++; const m = molde(c);
      for (const i of [1, 13, 33, 61, 105, 152, 263, 291, 334]) { m.mover(p.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2])); const e = Math.hypot(p.x - B[i * 3] - P[i * 3] / 1e4, p.y - B[i * 3 + 1] - P[i * 3 + 1] / 1e4, p.z - B[i * 3 + 2] - P[i * 3 + 2] / 1e4); expect(e, `${id} punto ${i}`).toBeLessThan(0.003); } }
    expect(n).toBeGreaterThanOrEqual(19);
  });
  it('las medidas del archivo son las de la cara: ojos, boca y menton caen donde dicen', () => {
    for (const id of conCara()) { const c = cara(id); if (c.puntos) continue; const m = molde(c), p = new THREE.Vector3(), ojo = m.mover(p.set(0.0342, 1.7245, 0.1)).clone(), u = ojo.x * 2;
      expect((ojo.y - m.mover(p.set(0, 1.652, 0.12)).y) / u, `${id} boca`).toBeCloseTo(c.boca, 1); expect((ojo.y - m.mover(p.set(0, 1.597, 0.12)).y) / u, `${id} menton`).toBeCloseTo(c.menton, 1); }
  });
});
