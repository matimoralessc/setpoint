// Solo desarrollo: juega solo con palanca y boton, y congela un instante para mirarlo.
import type { Partido } from './juego/partido';
type SP = { p: Partido; parar(): void; seguir(): void; camLibre(f?: (c: import('three').PerspectiveCamera) => void): void; ui: { o: Record<string, unknown>; alCambiar(): void; alJugar(): void } };
export function poner() {
  const w = window as unknown as { sp: SP; bot(): number; foto(q: number, golpe: string, clip: number, lado?: number): Promise<string>; seguir(): void };
  const K = (c: string, d: boolean) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c }));
  const pon = (x: number, b: boolean, r = false) => { K('ArrowRight', x > 0.3); K('ArrowLeft', x < -0.3); K('Space', b); K('ShiftLeft', r); };
  let ap = 0, desde = 0;
  w.bot = () => { w.sp.ui.alJugar(); return +setInterval(() => {
    const p = w.sp.p, j = p.j[0], c = p.campo(0);
    if (p.fase === 'previo') { const b = p.sacador === 0 && p.t - p.tFase > 1.8; if (b) desde = p.t; pon(0, b); ap = Math.random() * 2 - 1; }
    else if (p.fase === 'saque' && p.sacador === 0) pon(ap, p.t - desde < 1.2);
    else if (p.fase === 'juego') { const b = p.botePara(0), pl = j.plan; if (pl && pl.t - p.t < 0.6) pon(ap, pl.t - p.t > 0.1); else if (b) { const d = (pl ? pl.x : b.x) - j.x; pon(Math.abs(d) < 0.3 ? 0 : Math.sign(d) * c, false, Math.abs(d) > 2); } else { pon(Math.abs(j.x) < 0.6 ? 0 : -Math.sign(j.x) * c, false); ap = Math.random() * 2 - 1; } }
    else pon(0, false);
  }, 12); };
  w.foto = async (q, golpe, clip, lado) => {
    w.sp.seguir(); document.getElementById('ui')!.style.visibility = 'hidden';
    const j = await new Promise<Partido['j'][0]>((ok) => { const i = setInterval(() => { const x = w.sp.p.j[q]; if (x.golpe?.startsWith(golpe) && Math.abs(x.clip - clip) < 0.035 && (golpe === 'saque' || w.sp.p.fase === 'juego')) { clearInterval(i); w.sp.parar(); ok(x); } }, 1); });
    if (lado !== undefined) w.sp.camLibre((c) => { c.fov = 30; const s = Math.sign(j.z); c.position.set(j.x + Math.sin(lado) * 5.5, 1.7, j.z + Math.cos(lado) * 5.5 * s); c.lookAt(j.x, 1.05, j.z); }); else w.sp.camLibre();
    await new Promise((r) => setTimeout(r, 120)); return `${j.golpe} ${j.clip.toFixed(3)}`;
  };
  w.seguir = () => { document.getElementById('ui')!.style.visibility = ''; w.sp.camLibre(); w.sp.seguir(); };
}
