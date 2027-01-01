/** El comienzo del juego. El afiche esta en index.html para verse al instante: aca la pelota sube con la carga de verdad, el jugador salta cuando esta todo listo y se espera un toque, que ademas deja sonar el juego. */
const raiz = document.documentElement, cuerpo = document.body, portal = document.getElementById('portal')!, dice = portal.querySelector('p')!;
export const quieto = matchMedia('(prefers-reduced-motion: reduce)'), SALE = 'cubic-bezier(.16,1,.3,1)';
let entra: (() => void) | undefined, apurado = 'ya' in portal.dataset;
cuerpo.classList.add('antesala'); dice.textContent = 'Cargando';
const toca = () => { if (entra) entra(); else apurado = true; };
portal.addEventListener('click', toca); portal.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toca(); } });

/** Cuanto va cargado, de 0 a 1. */
export const carga = (u: number) => raiz.style.setProperty('--sube', u.toFixed(3));
export function falla() { avisar('No se pudo cargar el juego. Revisa tu conexión y toca para reintentar.'); }
/** Lo mismo que hace index.html cuando algo se cae antes de que esto exista. */
function avisar(t: string) { if (portal.className === 'fallo') return; portal.className = 'fallo'; dice.textContent = t; portal.onclick = () => location.reload(); }
/** Avisa que esta todo y espera el toque. Si ya tocaron, entra apenas aterriza el salto. */
export function listo(alEntrar: () => void) {
  carga(1); cuerpo.classList.remove('cargando'); portal.classList.add('pronta'); dice.textContent = 'Toca para empezar';
  entra = () => { entra = undefined; alEntrar(); abrir(); }; if (apurado) setTimeout(() => entra?.(), quieto.matches ? 0 : 520);
}
/** El logo vuela a su lugar del menu y entran los botones. */
function abrir() {
  const logo = portal.querySelector('img')!, meta = document.querySelector<HTMLElement>('.casa .ini h1 img'), a = logo.getBoundingClientRect(); portal.className = 'sale'; cuerpo.classList.remove('antesala');
  const b = meta?.getBoundingClientRect(), dur = quieto.matches ? 1 : 460; if (!meta || !b) { portal.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur / 2 }).finished.finally(() => portal.remove()); return; }
  meta.style.visibility = 'hidden'; const fin = () => { meta.style.visibility = ''; portal.remove(); }; setTimeout(fin, dur + 200); void logo.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }], { duration: dur, easing: SALE, fill: 'forwards' }).finished.then(fin, () => {});
}
