import { EMBLEMA, retratar } from './emblemas';
import type { VistaDiario } from './hoy';
import LOGO from './logo/setpoint.webp';

/* La portada de El Circuito como foto, para mandarla por el chat. Se dibuja en el teléfono y no sale de ahí hasta que la persona elige a quién. */

const W = 1080, H = 1350, M = 64, A = W - 2 * M, TINTA = '#12291f', GRIS = '#3c4f44', letra = (px: number, peso = 700) => `${peso} ${px}px "Barlow Condensed", sans-serif`;
const cargar = (src: string) => new Promise<HTMLImageElement | undefined>((si) => { const i = new Image(); i.onload = () => si(i); i.onerror = () => si(undefined); i.src = src; });
/** Las caras y los emblemas llegan como <img> o como <svg>. Un emblema recién abierto el juego puede venir todavía sin dibujar. */
const figura = async (t = '') => { const em = t.match(/data-em="([^"]+)"/)?.[1]; if (em) await Promise.race([retratar(), new Promise((si) => setTimeout(si, 1200))]); const s = em ? EMBLEMA[em] : t.match(/^<img[^>]*src="([^"]+)"/)?.[1]; return s ? cargar(s) : t.startsWith('<svg') ? cargar(`data:image/svg+xml;utf8,${encodeURIComponent(t.replace('<svg', '<svg width="640" height="640"'))}`) : undefined; };
/** Corta en líneas parejas: usa las mismas que harían falta, pero sin dejar una palabra sola al final. */
function lineas(x: CanvasRenderingContext2D, t: string, ancho: number) {
  const corta = (a: number) => { const l: string[] = []; for (const p of t.split(' ')) { const s = l.length ? `${l[l.length - 1]} ${p}` : p; if (l.length && x.measureText(s).width <= a) l[l.length - 1] = s; else l.push(p); } return l; };
  const n = corta(ancho).length; let a = ancho * 0.5, b = ancho; for (let k = 0; k < 9; k++) { const c = (a + b) / 2; if (corta(c).length > n) a = c; else b = c; } return corta(b);
}

export async function portada(v: VistaDiario): Promise<Blob | undefined> {
  const c = document.createElement('canvas'), x = c.getContext('2d'); if (!x) return undefined; c.width = W; c.height = H;
  const [yo, emblema, logo] = await Promise.all([figura(v.foto), figura(v.dibujo), cargar(LOGO), document.fonts.load(letra(40)), document.fonts.load(letra(40, 600)), document.fonts.load(letra(40, 500))]);
  const pon = (t: string, px: number, y: number, o: { peso?: number; color?: string; en?: CanvasTextAlign; x?: number } = {}) => { x.font = letra(px, o.peso); x.fillStyle = o.color ?? TINTA; x.textAlign = o.en ?? 'left'; x.fillText(t, o.x ?? M, y); }, raya = (y: number, g = 2) => { x.fillStyle = TINTA; x.fillRect(M, y, A, g); };
  x.fillStyle = '#fdfcf6'; x.fillRect(0, 0, W, H);
  pon(v.fecha, 34, 92, { peso: 600, color: GRIS }); pon('Edición de deportes', 34, 92, { peso: 600, color: GRIS, en: 'right', x: W - M }); pon(v.diario ?? 'El Circuito', 168, 236, { en: 'center', x: W / 2 }); raya(266, 5); raya(276);
  // El titular va lo más grande que se pueda en cuatro líneas
  let px = 180, l: string[] = []; for (; px > 76; px -= 6) { x.font = letra(px); l = lineas(x, v.titular, A); if (l.length <= (px > 130 ? 2 : px > 100 ? 3 : 4) && l.every((t) => x.measureText(t).width <= A)) break; }
  let y = 282; for (const t of l) pon(t, px, (y += px * 0.98)); y += 26; x.font = letra(42, 500); for (const t of lineas(x, v.baja, A).slice(0, 4)) pon(t, 42, (y += 48), { peso: 500, color: GRIS });
  // La foto ocupa lo que quede
  const pie = H - 262, alto = pie - y - 72, f = y + 40, [c1, c2] = ['c1', 'c2'].map((k, i) => v.tinte?.match(new RegExp(`--${k}:([^;]+)`))?.[1] ?? ['#2fa45f', '#0f4a32'][i]), g = x.createLinearGradient(0, f, W * 0.6, f + alto);
  g.addColorStop(0, c1); g.addColorStop(1, c2); x.save(); x.beginPath(); x.rect(M, f, A, alto); x.clip(); x.fillStyle = g; x.fillRect(M, f, A, alto);
  x.strokeStyle = '#ffffff30'; x.lineWidth = 10; for (const s of [-1, 1]) { x.beginPath(); x.arc(W / 2 + s * alto * 1.02, f + alto / 2, alto * 0.72, 0, 7); x.stroke(); }
  // El fondo de la foto se estira hasta los bordes: así no queda un cuadrado pegado encima
  if (yo) { const k = Math.min(alto, 620); x.drawImage(yo, 1, 0, 1, yo.naturalHeight * 0.45, M, f, A, alto); x.drawImage(yo, W / 2 - k / 2, f + alto - k, k, k); } if (emblema) { const k = Math.min(190, alto * 0.5); x.drawImage(emblema, W - M - k - 22, f + alto - k - 22, k, k); } x.restore();
  // Abajo, los números y la firma
  raya(pie); const d = v.datos.slice(0, 4); let p = M; x.font = letra(46); const an = d.map((q) => { x.font = letra(46); const a = x.measureText(q.d).width; x.font = letra(30, 600); return Math.max(a, x.measureText(q.t).width); }), aire = Math.max(24, (A - an.reduce((s, q) => s + q, 0)) / Math.max(1, d.length - 1));
  d.forEach((q, i) => { pon(q.t, 30, pie + 48, { peso: 600, color: GRIS, x: p }); pon(q.d, 46, pie + 98, { x: p }); p += an[i] + aire; }); raya(pie + 126); if (logo) x.drawImage(logo, W / 2 - 170, H - 104, 340, 340 * 248 / 1200);
  return new Promise((si) => c.toBlob((b) => si(b ?? undefined), 'image/jpeg', 0.92));
}

/** El menú de compartir del teléfono. Donde no lo hay, muestra la foto para guardarla. */
export async function compartir(m: HTMLElement, lista: Promise<Blob | undefined>) {
  const b = await lista; if (!b) return; const d = { files: [new File([b], 'el-circuito.jpg', { type: b.type })] };
  if (navigator.canShare?.(d)) { try { await navigator.share(d); return; } catch (x) { if ((x as Error).name === 'AbortError') return; } }
  if (!m.querySelector('.h-diario') || m.querySelector('.h-foto')) return; const u = URL.createObjectURL(b), s = document.createElement('div'); s.className = 'h-foto';
  s.innerHTML = `<img alt="La portada de El Circuito" src="${u}"><div><h3>Tu portada</h3><p>Mantén apretada la foto para guardarla o mandarla.</p><a class="pl" download="el-circuito.jpg" href="${u}">Guardar la foto</a><button class="pl lima"><strong>Listo</strong></button></div>`;
  s.querySelector('img')!.oncontextmenu = (x) => x.stopPropagation(); s.querySelector('button')!.onclick = () => { s.remove(); URL.revokeObjectURL(u); }; m.append(s);
}
