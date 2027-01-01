import { comparte, enApp, SERVIDOR } from '../nativo';
import { comoVa, limpiaNombre, llamarme, pendiente, rivales, yo } from '../red/amigos';
import { ICONO, type Icono } from './iconos';

export interface EstadoLinea { codigo?: string; invita?: string; entrando?: boolean; /** Volvió a un partido a medias y todavía no llega esta persona. */ vuelve?: string; problema?: string }
interface Con { volver(): void; crear(): void; entrar(c: string): void; quien(): void; seguir(): void; dejar(): void }
const direccion = (c: string) => `${SERVIDOR}/?sala=${c}`;
export const limpia = (c: string) => c.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const fecha = (t: number) => new Date(t).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
/** Cómo van contra cada persona, con los últimos partidos. Los nombres ya vienen limpios. */
function historial(m: HTMLElement) {
  const d = document.createElement('div'), mio = yo().n || 'Tú'; d.className = 'encima hist';
  d.innerHTML = `<header class="cab"><button class="vol">Volver</button><h2>Historial</h2></header><div class="duelos">${rivales().map((r) => `<article><h3><span>${mio}</span><b>${r.g}</b><i></i><b>${r.p}</b><span>${r.n || 'Sin nombre'}</span></h3>${r.u.slice(0, 5).map((x) => `<p><time>${fecha(x.cu)}</time><strong class="${x.gane ? 'si' : ''}">${x.gane ? 'Ganaste' : 'Perdiste'}</strong><span>${x.sets.map((s) => s.join('-')).join(', ')}</span></p>`).join('')}</article>`).join('')}</div>`;
  d.querySelector<HTMLElement>('.vol')!.onclick = () => d.remove(); m.append(d);
}

export function pintarLinea(m: HTMLElement, e: EstadoLinea, nombre: string, fichas: string, con: Con) {
  const q = <T extends HTMLElement>(s: string) => m.querySelector<T>(s), mal = e.problema ? `<p class="mal" role="alert">${e.problema}</p>` : '', libre = !e.codigo && !e.entrando && !e.vuelve, x = libre && !e.invita && !e.problema ? pendiente() : undefined, lima = (id: string, i: Icono, t: string) => `<button id="${id}" class="pl lima"><i>${ICONO[i]}</i><strong>${t}</strong></button>`;
  const panel = e.codigo ? `<h3>Tu sala está lista</h3><p>${enApp ? 'Envía el código. La otra persona abre SetPoint, toca En línea y lo escribe.' : 'Envía el link.'} El partido parte solo cuando la otra persona entre.</p><div class="cod" aria-label="Código ${e.codigo}">${[...e.codigo].map((x) => `<b>${x}</b>`).join('')}</div>${lima('lenv', 'enviar', enApp ? 'Enviar el código' : 'Enviar el link')}<p class="esp" role="status">Esperando a la otra persona</p>`
    : e.vuelve ? `<h3>Partido a medias</h3><p>El partido sigue solo cuando ${e.vuelve} también vuelva.</p><p class="esp" role="status">Esperando a ${e.vuelve}</p>`
    : x ? `<h3>Partido a medias</h3><p>Contra ${x.el.n || 'otra persona'}. ${comoVa(x.m)}.</p>${lima('lseg', 'jugar', 'Seguir el partido')}<button id="ldej" class="pl">Dejarlo y crear otra sala</button>`
    : e.entrando ? '<h3>Conectando</h3><p class="esp" role="status">Buscando la sala</p>'
    : e.invita ? `<h3>Te invitaron a jugar</h3><p>Elige tu jugador y entra. La cancha la eligió quien te invitó.</p>${mal}${lima('lent', 'jugar', 'Entrar al partido')}<p class="chi">Sala ${e.invita}</p>`
    : `${mal}<h3>Invita a alguien</h3>${fichas}${lima('lcre', 'enviar', 'Crear sala')}<form class="con"><label for="lcod">¿Te dieron un código?</label><input id="lcod" placeholder="ABCD" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="pl">Entrar</button></form>`;
  m.className = 'uno linea'; m.innerHTML = `<button id="dvol" class="vol">Volver</button><section><small>En línea</small>${panel}</section>${libre ? `<div class="soy"><label for="lnom">Tu nombre</label><input id="lnom" maxlength="12" placeholder="Escríbelo" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${yo().n}"></div>${rivales().length ? `<button id="lhis" class="pl"><i>${ICONO.numeros}</i>Historial</button>` : ''}<button id="lqui" class="pl"><i>${ICONO.jugadores}</i><span>${nombre}</span><b>Cambiar</b></button>` : ''}`;
  q('#dvol')!.onclick = con.volver; if (q('#lqui')) q('#lqui')!.onclick = con.quien; if (q('#lhis')) q('#lhis')!.onclick = () => historial(m); if (q('#lseg')) q('#lseg')!.onclick = con.seguir; if (q('#ldej')) q('#ldej')!.onclick = con.dejar;
  const n = q<HTMLInputElement>('#lnom'); if (n) { n.oninput = () => { const t = limpiaNombre(n.value); if (t !== n.value) n.value = t; n.classList.remove('falta'); llamarme(t); }; n.onkeydown = (k) => { if (k.key === 'Enter') n.blur(); }; }
  /** Sin nombre no se entra: es lo que ve la otra persona en el marcador. */
  const con1 = (f: () => void) => () => { if (!n || n.value.trim()) { n?.blur(); f(); return; } n.classList.add('falta'); n.placeholder = 'Falta tu nombre'; n.focus(); };
  if (q('#lcre')) q('#lcre')!.onclick = con1(con.crear); if (q('#lent')) q('#lent')!.onclick = con1(() => con.entrar(e.invita!));
  const f = q<HTMLFormElement>('form'), i = q<HTMLInputElement>('#lcod'); if (f && i) { i.oninput = () => { i.value = limpia(i.value); }; f.onsubmit = (x) => { x.preventDefault(); if (i.value.length === 4) { i.blur(); con1(() => con.entrar(i.value))(); } else i.focus(); }; }
  const b = q('#lenv'); if (b) b.onclick = async () => {
    const url = direccion(e.codigo!), t = b.querySelector('strong')!; if (await comparte(enApp ? { texto: `Juega un partido de tenis conmigo en SetPoint. Toca En línea y escribe este código: ${e.codigo}` } : { texto: 'Juega un partido de tenis conmigo.', url })) return;
    try { await navigator.clipboard.writeText(url); t.textContent = 'Link copiado'; } catch { t.textContent = `Código ${e.codigo}`; }
  };
}
