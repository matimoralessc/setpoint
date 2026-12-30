import { ficha } from '../juego/jugadores';
import { usd } from '../juego/plata';
import { CATEGORIA, POR, SLAMS, type Temporada } from '../juego/tour';
import { apellido, corto, cuantos, elPuesto, img, mil, retrato, tinte, type Con } from './piezas';

const juntar = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${/^h?i/i.test(l.at(-1)!) ? 'e' : 'y'} ${l.at(-1)}` : l[0] ?? '');
const suma = (o: Record<string, number>) => Object.values(o).reduce((s, x) => s + x, 0);
export function titulares(t: string[]) {
  const n = new Map<string, number>(); for (const x of t) n.set(x, (n.get(x) ?? 0) + 1);
  return juntar([...n].map(([x, k]) => (x === 'challenger' || x === 'futuro' ? cuantos(k, CATEGORIA[x].toLowerCase(), `${CATEGORIA[x].toLowerCase()}s`) : x === 'finales' ? 'las Finales' : corto(POR[x]))));
}
export function pintarCierre(m: HTMLElement, e: Temporada, con: Con, sigue: () => void) {
  const a = e.historia.at(-1)!, d = a.desde && a.puntos ? a.desde - a.puesto : 0, camino = !a.puntos ? 'Terminas el año sin ranking.' : !a.desde || !d ? '' : d > 0 ? `Subiste ${cuantos(d, 'puesto', 'puestos')} en el año.` : `Bajaste ${cuantos(-d, 'puesto', 'puestos')} en el año.`;
  m.className = 'gira'; m.innerHTML = `<header><button id="gvol" class="vol">Volver</button><h2 class="rotulo">Así terminó ${a.ano}</h2><button id="gjug" class="pl lima"><strong>Empezar ${e.ano}</strong></button></header><main><div class="rk"><aside>${retrato(e.yo, con)}<b class="${a.puesto > 999 || !a.puntos ? 'largo' : ''}">${elPuesto(a.puesto, a.puntos)}</b><strong>${ficha(e.yo).nombre}</strong><p>${mil(a.puntos)} puntos. ${camino}<br>${cuantos(a.ganados, 'partido ganado', 'ganados')}, ${cuantos(a.perdidos, 'perdido', 'perdidos')}.</p></aside>
<div class="resumen"><p>${a.titulos.length ? `Ganaste ${titulares(a.titulos)}.` : 'Este año no ganaste títulos.'} Número uno del mundo: ${a.uno === e.yo ? 'tú' : ficha(a.uno).nombre}.${a.fuera ? ` Se ${a.fuera.length > 1 ? 'retiran' : 'retira'} ${juntar(a.fuera.slice(0, 4).map(apellido).concat(a.fuera.length > 4 ? [`${a.fuera.length - 4} más`] : []))}.` : ''}</p>${a.carrera ? `<ul class="vida-ano">${[...a.carrera.notas, `Ganaste ${usd(suma(a.carrera.entra))}, gastaste ${usd(suma(a.carrera.sale))} y tienes ${usd(a.carrera.plata)}.`].map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}<div class="ganaron">${[...SLAMS, 'finales'].map((t) => { const g = t === 'finales' ? a.turin : a.grandes[t]; return `<div style="${tinte(t)}">${img(t)}<b>${corto(POR[t])}</b><span${g === e.yo ? ' class="yo"' : ''}>${g ? apellido(g) : ''}</span></div>`; }).join('')}</div>
<ol>${[...e.historia].reverse().map((h) => `<li><b>${h.ano}</b><span>${h.puntos ? `Puesto ${mil(h.puesto)}, ${mil(h.puntos)} puntos` : 'Sin ranking'}</span><span>${h.titulos.length ? cuantos(h.titulos.length, 'título', 'títulos') : 'Sin títulos'}</span></li>`).join('')}</ol></div></div></main>`;
  m.querySelector<HTMLElement>('#gvol')!.onclick = con.volver; m.querySelector<HTMLElement>('#gjug')!.onclick = () => con.barrer(sigue);
}
