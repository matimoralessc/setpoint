import { ficha, partir } from '../juego/jugadores';
import { type Temporada, type Torneo } from '../juego/tour';
import { COLOR, EMBLEMA, NADA } from './emblemas';
import './modos.css';

export const PISO = { arcilla: 'Arcilla', pasto: 'Pasto', dura: 'Cancha dura' } as const;
export const apellido = (id: string) => partir(ficha(id).nombre)[1];
export const mil = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export const tinte = (id: string) => `--c1:${COLOR[id][0]};--c2:${COLOR[id][1]}`, img = (id: string) => `<img alt="" data-em="${id}" src="${EMBLEMA[id] ?? NADA}">`, corto = (x: Pick<Torneo, 'nombre'>) => x.nombre.replace('Abierto de ', '');
export const del = (x: Pick<Torneo, 'nombre' | 'cat'>) => (x.cat === 'finales' ? 'de las Finales ATP' : /^(Futuro|Challenger|US)/.test(corto(x)) ? `del ${corto(x)}` : `de ${corto(x)}`);
export interface Con { bandera(id: string): string; cara(id: string): string; volver(): void; jugar(): void; nueva(): void; paises?(): void; barrer(f: () => void): void }
export function retrato(id: string, con: Pick<Con, 'cara'>) {
  const s = con.cara(id); if (s) return `<img class="foto" alt="" src="${s}">`; const [n, a] = partir(ficha(id).nombre), num = a.match(/\d+$/)?.[0];
  return `<span class="foto letras" aria-hidden="true" style="--t:${ficha(id).camiseta}">${num ?? ((n[0] ?? '') + a[0]).toUpperCase()}</span>`;
}
export const tres = (n: number) => `<i class="est" style="--e:${n}" role="img" aria-label="${n} de 3 estrellas"></i>`;
export const elPuesto = (n: number, puntos: number) => (puntos ? mil(n) : 'Sin ranking');
export const vasEn = (n: number, puntos: number) => (puntos ? `Vas ${mil(n)} del mundo` : 'Aún no tienes ranking');
export const cuando = (e: Temporada, sem: number) => `Semana ${sem} de ${e.ano}`;
export function dosToques(b: HTMLElement, aviso: string, hace: () => void) {
  const t = b.querySelector('strong') ?? b, antes = t.innerHTML; b.onclick = () => { if (b.dataset.si) { hace(); return; } b.dataset.si = '1'; b.classList.add('seguro'); t.textContent = aviso; setTimeout(() => { if (b.isConnected) { delete b.dataset.si; b.classList.remove('seguro'); t.innerHTML = antes; } }, 3000); };
}
export const cabeza = (titulo: string, boton: string) => `<header><div class="cab"><button id="gvol" class="vol">Volver</button><h2>${titulo}</h2></div><button id="gjug" class="pl lima"><strong>${boton}</strong></button></header>`;
export function caber(h: HTMLElement) {
  const ve = () => { h.className = ''; for (const c of ['e1', 'e2', 'e3', 'e4']) { if (h.lastElementChild!.getBoundingClientRect().right <= h.getBoundingClientRect().right - parseFloat(getComputedStyle(h).paddingRight) + 1) return; h.classList.add(c); } };
  ve(); new ResizeObserver(ve).observe(h); return ve;
}
