import { RETIRADOS } from '../juego/inscritos';
import { ficha, JUGADORES } from '../juego/jugadores';
import { nuevaCarrera } from '../juego/carrera';
import { usd } from '../juego/plata';
import { FECHA, ORDEN, puestoPorPuntos, REAL } from '../juego/puntos';
import { crear, mio } from '../juego/tour';
import { cabeza, dosToques, mil, retrato } from './piezas';

type Filtro = 'todos' | 'chile' | 'cara' | 'retirados';
const FILTROS: [Filtro, string][] = [['todos', 'Todos'], ['chile', 'Chile'], ['cara', 'Con cara'], ['retirados', 'Retirados']];
export interface Partir { carrera: boolean; hay: boolean; quien: string; paises: Record<string, string>; fichas: string; bandera(id: string): string; cara(id: string): string; volver(): void; elegir(id: string): void; empezar(id: string): void }
let filtro: Filtro = 'todos', propio: { puesto: number; puntos: number } | undefined;
const deMatias = () => (propio ??= mio(crear('matias', 4, 1, false, 1)));
function datos(id: string, carrera: boolean) {
  if (REAL[id]) { const i = ORDEN.indexOf(id), p = REAL[id].puntos; return { puesto: i < 100 ? i + 1 : Math.max(i + 1, puestoPorPuntos(p)), puntos: p }; }
  if (id === 'matias' && !carrera) { const m = deMatias(); return { puesto: m.puesto, puntos: m.puntos }; } return { puesto: 0, puntos: 0 };
}
const SUELO = { arcilla: 'arcilla', dura: 'cancha dura', pasto: 'pasto' } as const;
function presenta(id: string, carrera: boolean, paises: Record<string, string>) {
  const f = ficha(id), r = REAL[id], d = datos(id, carrera), pais = paises[f.pais] ?? f.pais, mejor = r && (Object.entries(r.piso) as [keyof typeof SUELO, number][]).sort((a, b) => b[1] - a[1])[0], quien = [`${pais}${r && !carrera ? `, ${r.edad} años` : ''}.`, mejor && mejor[1] > 0.05 ? `Rinde más en ${SUELO[mejor[0]]}.` : ''].join(' ');
  const nueva = carrera ? nuevaCarrera(id, d.puesto || 2400) : undefined, como = r ? `Parte en su puesto real, el ${mil(d.puesto)}, con ${mil(d.puntos)} puntos.` : id === 'matias' ? (carrera ? 'Parte desde cero: sin ranking, en los futuros y con golpes de novato.' : `Parte en el puesto ${d.puesto} con ${mil(d.puntos)} puntos inventados.`) : carrera ? 'Vuelve a tener 18 años: sin ranking, con golpes de juvenil y su techo de campeón.' : 'Ya está retirado: vuelve sin ranking y lo invitan a los torneos hasta que sume puntos.';
  return { quien, como: `${como}${nueva ? ` Tiene ${r || id === 'matias' ? `${nueva.edad} años y ` : ''}${usd(nueva.plata)}.` : ''}` };
}
export function pintarPartir(m: HTMLElement, con: Partir) {
  const caras = JUGADORES.map((j) => j.id), chile = (id: string) => ficha(id).pais === 'CHI', viejos = RETIRADOS.filter((id) => ficha(id)), todos = ['matias', ...viejos, ...ORDEN];
  const lista = { todos, chile: todos.filter(chile), cara: todos.filter((id) => caras.includes(id)), retirados: viejos }[filtro], titulo = (q: string) => (filtro !== 'todos' ? '' : q === viejos[0] ? 'Vuelven del retiro' : q === ORDEN[0] ? 'Ranking' : ''), id = todos.includes(con.quien) ? con.quien : 'matias', p = presenta(id, con.carrera, con.paises);
  m.className = 'gira partir'; m.innerHTML = `${cabeza(con.carrera ? 'Nueva carrera' : 'Nueva temporada', 'Empezar')}
<main><section class="elegido" aria-live="polite">${retrato(id, con)}<strong>${ficha(id).nombre}</strong><p>${p.quien} ${p.como}</p>${con.fichas}</section><div class="puestos"><div class="elige"><div class="seg" role="group" aria-label="Qué jugadores ver">${FILTROS.map(([k, t]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${t}</button>`).join('')}</div><p>${filtro === 'retirados' ? 'Fuera del ranking' : `ATP al ${FECHA}`}${con.hay ? `<em>Reemplaza ${con.carrera ? 'tu carrera' : 'tu temporada'}</em>` : ''}</p></div><ol>${lista.map((q) => { const d = datos(q, con.carrera), t = titulo(q); return `${t ? `<li class="titulo">${t}</li>` : ''}<li><button data-id="${q}" aria-pressed="${q === id}"${q === id ? ' class="yo"' : ''}><b>${d.puesto ? mil(d.puesto) : ''}</b>${retrato(q, con)}<img class="ban" alt="" src="${con.bandera(q)}"><span>${ficha(q).nombre}</span><u>${d.puntos ? mil(d.puntos) : q === 'matias' ? 'Desde cero' : 'Retirado'}</u></button></li>`; }).join('')}</ol></div></main>`;
  const l = m.querySelector<HTMLElement>('ol')!, yo = l.querySelector<HTMLElement>('.yo'); if (yo) l.scrollTop = yo.offsetTop - l.offsetTop - (l.clientHeight - yo.offsetHeight) / 2;
  m.querySelector<HTMLElement>('#gvol')!.onclick = con.volver; const va = m.querySelector<HTMLElement>('#gjug')!, parte = () => con.empezar(id); if (con.hay) dosToques(va, '¿Reemplazar?', parte); else va.onclick = parte;
  m.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => (b.onclick = () => { filtro = b.dataset.f as Filtro; pintarPartir(m, con); m.querySelector<HTMLElement>(`[data-f="${filtro}"]`)!.focus({ preventScroll: true }); }));
  m.querySelectorAll<HTMLElement>('[data-id]').forEach((b) => (b.onclick = () => { const y = l.scrollTop; con.elegir(b.dataset.id!); const n = m.querySelector<HTMLElement>('ol')!; n.scrollTop = y; n.querySelector<HTMLElement>('.yo')?.focus({ preventScroll: true }); }));
}
