import COPA from './afiche/copa.webp';
import ESPIRAL from './afiche/espiral.webp';
import FUENTE from './afiche/fuente.webp';
import PLATO from './afiche/plato.webp';
import type { Torneo } from '../juego/calendario';
import { quieto } from './afiche';
import { del, img } from './piezas';

/** Los carteles sobre la cancha: la llegada al torneo, los dos jugadores frente a frente y la celebracion del que gana. Solo dibujan encima; la camara y los jugadores los mueve main.ts. */
export interface Placa { nombre: [string, string]; bandera: string; pais: string; dato: string }
const caja = () => document.getElementById('cartel')!, poner = (clase: string, html: string) => { const c = caja(); c.className = clase; c.innerHTML = html; c.querySelectorAll<HTMLElement>('[data-cabe]').forEach(cabe); };
/** Achica la letra hasta que el nombre entre en su placa. */
function cabe(e: HTMLElement) { const hay = e.clientWidth, pide = e.scrollWidth; if (pide > hay + 1) e.style.fontSize = `${(parseFloat(getComputedStyle(e).fontSize) * Math.max(0.45, (hay / pide) * 0.98)).toFixed(1)}px`; }
const TROFEO: Partial<Record<Torneo['cat'], string>> = { slam: FUENTE, finales: COPA, mil: ESPIRAL }, trofeo = (to: Torneo) => (to.id === 'wimbledon' ? COPA : TROFEO[to.cat] ?? PLATO);

export function llegada(to: Torneo, detalle: string) { poner('llega', `<div class="placa ancha"><div>${img(to.id)}<span><strong data-cabe>${to.nombre}</strong><em>${detalle}</em></span></div></div>`); }
export function careo(yo: Placa, el: Placa, sobre: string, to?: Torneo) {
  const placa = (p: Placa, c: string) => `<div class="placa ${c}"><div><span><small><img alt="" src="${p.bandera}">${p.nombre[0] || p.pais}</small><strong data-cabe>${p.nombre[1]}</strong><em>${p.dato}</em></span></div></div>`;
  poner('careo', `${sobre ? `<header>${to ? img(to.id) : ''}<b>${sobre}</b></header>` : ''}${placa(yo, 'yo')}${placa(el, 'el')}<b class="vs">VS</b>`);
}
export const resalta = (i: 0 | 1) => { const l = caja().querySelectorAll('.placa'); l.forEach((x, k) => x.classList.toggle('luz', k === i)); };
export function gana(si: boolean, titulo: string, sobre: string, sets: [number, number][], campeon?: Torneo) {
  const papel = campeon && !quieto.matches ? `<div class="papel">${Array.from({ length: 44 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--c:${['#ddf247', '#fff', '#1fae68', '#f5c542'][i % 4]};--g:${(i * 83) % 360}deg;animation-delay:${(-((i * 53) % 34) / 10).toFixed(1)}s;animation-duration:${(2.6 + ((i * 29) % 17) / 10).toFixed(1)}s"></i>`).join('')}</div>` : '';
  poner(`gana ${si ? 'tuya' : 'ajena'}${campeon && si ? ' oro' : ''}`, `${papel}<section>${sobre ? `<small>${sobre}</small>` : ''}<h2 data-cabe>${titulo}</h2><div class="sets">${sets.map(([a, b]) => `<b class="${a > b ? 'tuyo' : ''}">${a}-${b}</b>`).join('')}</div>${campeon ? `<p>${si ? 'Campeón' : 'Se queda con la copa'} ${del(campeon)}</p>` : ''}</section>${campeon && si ? `<img class="trofeo" alt="" src="${trofeo(campeon)}">` : ''}<em class="sigue">Toca para seguir</em>`);
}
export const quitar = () => { const c = caja(); c.className = ''; c.innerHTML = ''; };

/** Una franja cruza la pantalla y, justo cuando la tapa entera, cambia lo de atras. */
export function corte(cambia: () => void) {
  const f = document.getElementById('franja')!; if (quieto.matches) { cambia(); return; }
  f.classList.add('on'); const a = f.animate([{ transform: 'translateX(-135%) skewX(-14deg)' }, { transform: 'translateX(0) skewX(-14deg)', offset: 0.44 }, { transform: 'translateX(0) skewX(-14deg)', offset: 0.56 }, { transform: 'translateX(135%) skewX(-14deg)' }], { duration: 520, easing: 'cubic-bezier(.45,.1,.55,.9)' }), fin = () => f.classList.remove('on');
  setTimeout(cambia, 255); a.finished.then(fin, fin); setTimeout(fin, 900);
}
