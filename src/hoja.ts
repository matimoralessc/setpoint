// Solo en desarrollo: hoja de poses en pantalla para revisar el movimiento cuadro a cuadro. Uso: ver `Fila`, desde la consola.
import type { Orden, Figura } from './figura/figura';
interface Fila { n: string; t0: number; ts: number[]; cam: number[]; previo?: number; orden(t: number): Partial<Orden> }
/* eslint-disable @typescript-eslint/no-explicit-any */
export function poner() {
  const w = window as any, sp = w.sp;
  const lienzo = (an: number, al: number) => { let c = document.getElementById('hoja') as HTMLCanvasElement | null; if (!c) { c = document.createElement('canvas'); c.id = 'hoja'; c.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#222'; document.body.append(c); } c.width = an; c.height = al; c.style.width = `${an}px`; c.style.height = `${al}px`; return c.getContext('2d')!; };
  w.hoja = (celdas: Fila[], cols: number, an = 1200, al = 640, quien = 0) => { // cada fila usa tantas celdas como tiempos tenga
    const x = lienzo(an, al), f: Figura = sp.figs()[quien], g: Figura = sp.figs()[1 - quien], esc = f.grupo.parent!, cv: HTMLCanvasElement = sp.r.domElement, total = celdas.reduce((s, q) => s + q.ts.length, 0), a = an / cols, h = al / Math.ceil(total / cols); let n = 0; g.grupo.visible = false;
    for (const q of celdas) { f.reiniciar(); const cam = sp.cam.clone(); cam.fov = 30; cam.updateProjectionMatrix(); const dt = 1 / 90; let i = 0, t = q.t0 - (q.previo ?? 0.6);
      while (i < q.ts.length) { const o = q.orden(t); f.actualizar({ x: 0, z: 9, vx: 0, vz: 0, frente: 1, t: 0, mira: { x: 0, y: 1.2, z: 15 }, salto: 99, ...o }, dt);
        if (t >= q.ts[i] - 1e-6) { const c = q.cam, px = o.x ?? 0, pz = o.z ?? 9; cam.position.set(px + c[0], c[1], pz + c[2]); cam.lookAt(px + (c[4] ?? 0), c[3], pz); cam.updateMatrixWorld(true); esc.updateMatrixWorld(true); sp.r.render(esc, cam); const sw = Math.min(cv.width, (cv.height * a) / h); x.drawImage(cv, (cv.width - sw) / 2, 0, sw, cv.height, (n % cols) * a, Math.floor(n / cols) * h, a - 2, h - 2); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(`${q.n} ${q.ts[i].toFixed(2)}`, (n % cols) * a + 4, Math.floor(n / cols) * h + 14); n++; i++; }
        t += dt; } }
    g.grupo.visible = true; f.reiniciar();
  };
  /** Tira de un partido de verdad, con la camara pegada a un jugador. Salta `antes` segundos y saca un cuadro cada `paso`. Se queda con el tramo donde mas corre. */
  w.tira = (quien: number, antes: number, paso: number, n: number, cols: number, cam = [0, 1.5, 4.6, 0.85], al = 640, busca = 3.2) => {
    const x = lienzo(1200, al), cv = sp.r.domElement as HTMLCanvasElement, a = 1200 / cols, h = al / Math.ceil(n / cols), ca = sp.cam.clone(), PA = 1 / 240; let t = 0, k = 0, activo = false, vio = 0;
    for (let i = 0; i < 90 / PA && k < n; i++) { sp.p.paso(); sp.p.sucesos.length = 0; t += PA; if (i % 4 === 0) sp.dibujar(PA * 4, PA * 4); if (t < antes) continue; const j = sp.p.j[quien]; if (!activo) { if ((busca < 0 || sp.p.fase === 'juego') && Math.hypot(j.vx, j.vz) > busca) { activo = true; vio = t; } else continue; }
      if (t - vio >= k * paso) { const c = sp.p.campo(quien); ca.fov = 30; ca.aspect = cv.width / cv.height; ca.position.set(j.x + cam[0], cam[1], j.z - c * cam[2]); ca.lookAt(j.x, cam[3], j.z); ca.updateProjectionMatrix(); ca.updateMatrixWorld(true); const esc = sp.figs()[0].grupo.parent!; sp.r.render(esc, ca); const sw = Math.min(cv.width, (cv.height * a) / h); x.drawImage(cv, (cv.width - sw) / 2, 0, sw, cv.height, (k % cols) * a, Math.floor(k / cols) * h, a - 2, h - 2); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(`${Math.hypot(j.vx, j.vz).toFixed(1)} ${j.golpe ?? ''} ${j.golpe ? j.clip.toFixed(2) : ''}`, (k % cols) * a + 5, Math.floor(k / cols) * h + 14); k++; } }
    return k; };
  /** Ojo de halcon en cuadros: usa lo ultimo jugado y lo corre para que pique a `m` metros de la linea. */
  w.verOjo = async (m: number, tiempos: number[], cols: number, eje: 'x' | 'z' = 'x', al = 640) => {
    const { lineaSingles } = await import('./sim/arbitro'), R = sp.repe, T = R.tomas as any[]; let k = -1; for (let i = 2; i < T.length - 6; i++) if (!T[i].mano && T[i].p.y < 0.5 && T[i - 1].p.y >= T[i].p.y && T[i + 1].p.y >= T[i].p.y) k = i; if (k < 0) return 'sin bote';
    let g = k; while (g > 1 && T[k].t - T[g].t < 1.3 && !T[g].mano) g--; const b = T[k].p, meta = eje === 'x' ? { x: (Math.sign(b.x) || 1) * (4.115 + 0.0201 - m), z: b.z } : { x: b.x, z: (Math.sign(b.z) || 1) * (11.885 + 0.0201 - m) }, dx = meta.x - b.x, dz = meta.z - b.z;
    R.tomas = T.map((q) => ({ ...q, p: q.p.clone().add({ x: dx, y: 0, z: dz }) })); const linea = lineaSingles(meta.x, meta.z), t = T[k].t;
    sp.revisar({ tipo: 'ojo', t, hasta: t, margen: linea.m, bote: { ...meta, t, t0: T[g].t, saque: false, linea, sup: sp.p.sup } }); const x = lienzo(1200, al), cv = sp.r.domElement as HTMLCanvasElement, a = 1200 / cols, h = al / Math.ceil(tiempos.length / cols); let s = 0, n = 0;
    while (n < tiempos.length && R.activa) { sp.dibujar(1 / 60); s += 1 / 60; if (s >= tiempos[n]) { x.drawImage(cv, (n % cols) * a, Math.floor(n / cols) * h, a - 2, h - 2); x.fillStyle = '#fff'; x.fillText(s.toFixed(2), (n % cols) * a + 4, Math.floor(n / cols) * h + 12); n++; } }
    return { m: linea.m, activa: R.activa };
  };
  w.pega = (golpe: Orden['golpe'], ts: number[], cam: number[], extra = {}): Fila => ({ n: String(golpe), t0: ts[0], ts, cam, previo: 0.5, orden: (t) => ({ golpe, t, mira: { x: 0, y: 1.2, z: 9 + Math.max(0.5, -t * 12) }, ...extra }) });
  w.corre = (n: string, vx: number, cam: number[], golpe?: Orden['golpe'], ts = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]): Fila => ({ n, t0: 0, ts, cam, previo: 1.2, orden: (t) => ({ x: vx * t * 0.3, vx, golpe, t: golpe ? Math.min(-0.42, -1.05 + t) : 0, mira: { x: 3, y: 1, z: 18 } }) });
  /** Deslizada hacia un lado (vx) o adelante (vz) y golpe al final, como la hace la simulacion. */
  w.resbala = (golpe: Orden['golpe'], vx: number, vz: number, ts: number[], cam: number[]): Fila => { const v = (t: number) => { const r = Math.hypot(vx, vz), q = t < 0 ? r : Math.max(0, r - 10 * t); return q / r; }, lug = (t: number) => { const r = Math.hypot(vx, vz), u = Math.min(t, r / 10); return t < 0 ? t : u - (5 * u * u) / r; }; let d = 0;
    return { n: `${golpe} ${vx} ${vz}`, t0: ts[0], ts, cam, previo: 0.9, orden: (t) => { d += ((t > -0.36 && v(t) > 0.18 ? 1 : 0) - d) * (1 - Math.exp(-(t > -0.36 && v(t) > 0.18 ? 13 : 7) / 90)); return { x: vx * lug(t), z: 9 + vz * lug(t), vx: vx * v(t), vz: vz * v(t), golpe: t > -0.85 && t < 0.7 ? golpe : undefined, t, desl: d, mira: { x: 0, y: 1.2, z: 9 + Math.max(0.5, -t * 12) } }; } }; };
  w.gesto = (n: string, g: Orden['gesto'] extends infer G | undefined ? G extends { n: infer C } ? C : never : never, ts: number[], cam: number[]): Fila => ({ n, t0: 0, ts, cam, previo: 0.6, orden: (t) => ({ animo: 'relajo', gesto: { n: g, t }, mira: { x: 0, y: 1.6, z: 16 } }) });
  w.quieto = (n: string, cam: number[], animo?: Orden['animo'], ts = [0]): Fila => ({ n, t0: 0, ts, cam, previo: 1, orden: () => ({ animo }) });
}
