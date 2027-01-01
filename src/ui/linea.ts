import { comparte, enApp, SERVIDOR } from '../nativo';
import { ICONO, type Icono } from './iconos';

export interface EstadoLinea { codigo?: string; invita?: string; entrando?: boolean; problema?: string }
interface Con { volver(): void; crear(): void; entrar(c: string): void; quien(): void }
const direccion = (c: string) => `${SERVIDOR}/?sala=${c}`;
export const limpia = (c: string) => c.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

export function pintarLinea(m: HTMLElement, e: EstadoLinea, nombre: string, fichas: string, con: Con) {
  const q = <T extends HTMLElement>(s: string) => m.querySelector<T>(s), mal = e.problema ? `<p class="mal" role="alert">${e.problema}</p>` : '', lima = (id: string, i: Icono, t: string) => `<button id="${id}" class="pl lima"><i>${ICONO[i]}</i><strong>${t}</strong></button>`;
  const panel = e.codigo ? `<h3>Tu sala está lista</h3><p>${enApp ? 'Envía el código. La otra persona abre SetPoint, toca En línea y lo escribe.' : 'Envía el link.'} El partido parte solo cuando la otra persona entre.</p><div class="cod" aria-label="Código ${e.codigo}">${[...e.codigo].map((x) => `<b>${x}</b>`).join('')}</div>${lima('lenv', 'enviar', enApp ? 'Enviar el código' : 'Enviar el link')}<p class="esp" role="status">Esperando a la otra persona</p>`
    : e.entrando ? '<h3>Conectando</h3><p class="esp" role="status">Buscando la sala</p>'
    : e.invita ? `<h3>Te invitaron a jugar</h3><p>Elige tu jugador y entra. La cancha la eligió quien te invitó.</p>${mal}${lima('lent', 'jugar', 'Entrar al partido')}<p class="chi">Sala ${e.invita}</p>`
    : `${mal}<h3>Invita a alguien</h3>${fichas}${lima('lcre', 'enviar', 'Crear sala')}<form class="con"><label for="lcod">¿Te dieron un código?</label><input id="lcod" placeholder="ABCD" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="pl">Entrar</button></form>`;
  m.className = 'uno linea'; m.innerHTML = `<button id="dvol" class="vol">Volver</button><section><small>En línea</small>${panel}</section>${e.codigo || e.entrando ? '' : `<button id="lqui" class="pl"><i>${ICONO.jugadores}</i><span>${nombre}</span><b>Cambiar</b></button>`}`;
  q('#dvol')!.onclick = con.volver; if (q('#lqui')) q('#lqui')!.onclick = con.quien; if (q('#lcre')) q('#lcre')!.onclick = con.crear; if (q('#lent')) q('#lent')!.onclick = () => con.entrar(e.invita!);
  const f = q<HTMLFormElement>('form'), i = q<HTMLInputElement>('#lcod'); if (f && i) { i.oninput = () => { i.value = limpia(i.value); }; f.onsubmit = (x) => { x.preventDefault(); if (i.value.length === 4) { i.blur(); con.entrar(i.value); } else i.focus(); }; }
  const b = q('#lenv'); if (b) b.onclick = async () => {
    const url = direccion(e.codigo!), t = b.querySelector('strong')!; if (await comparte(enApp ? { texto: `Juega un partido de tenis conmigo en SetPoint. Toca En línea y escribe este código: ${e.codigo}` } : { texto: 'Juega un partido de tenis conmigo.', url })) return;
    try { await navigator.clipboard.writeText(url); t.textContent = 'Link copiado'; } catch { t.textContent = `Código ${e.codigo}`; }
  };
}
