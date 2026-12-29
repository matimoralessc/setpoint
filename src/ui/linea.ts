// Pantalla para jugar contra otra persona: crear una sala, enviar el link o entrar con un codigo.
export interface EstadoLinea { /** Sala creada: se espera al otro. */ codigo?: string; /** Vino por un link. */ invita?: string; entrando?: boolean; problema?: string }
interface Con { volver(): void; crear(): void; entrar(c: string): void; quien(): void }
const direccion = (c: string) => `${location.origin}/?sala=${c}`;
export const limpia = (c: string) => c.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

export function pintarLinea(m: HTMLElement, e: EstadoLinea, nombre: string, fichas: string, con: Con) {
  const q = <T extends HTMLElement>(s: string) => m.querySelector<T>(s), mal = e.problema ? `<p class="mal" role="alert">${e.problema}</p>` : '';
  const panel = e.codigo ? `<h2>Tu sala</h2><p>Envía el link. El partido parte solo cuando la otra persona entre.</p><div class="cod" aria-label="Código ${e.codigo}">${[...e.codigo].map((x) => `<b>${x}</b>`).join('')}</div><button id="lenv" class="pl lima"><strong>Enviar el link</strong></button><p class="esp" role="status">Esperando a la otra persona</p>`
    : e.entrando ? '<h2>Conectando</h2><p class="esp" role="status">Buscando la sala</p>'
    : e.invita ? `<h2>Te invitaron a jugar</h2><p>Elige tu jugador y entra. La cancha la eligió quien te invitó.</p>${mal}<button id="lent" class="pl lima"><strong>Entrar al partido</strong><span>Sala ${e.invita}</span></button>`
    : `<h2>Juega contra otra persona</h2>${mal}<button id="lcre" class="pl lima"><strong>Crear sala</strong><span>Te da un link para invitar</span></button><div class="fic">${fichas}</div><form class="con"><label for="lcod">¿Te dieron un código?</label><input id="lcod" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="pl azul">Entrar</button></form>`;
  m.className = 'uno linea'; m.innerHTML = `<button id="dvol" class="vol">Volver</button><section>${panel}</section>${e.codigo || e.entrando ? '' : `<button id="lqui" class="pl">${nombre}<span>Cambiar jugador</span></button>`}`;
  q('#dvol')!.onclick = con.volver; if (q('#lqui')) q('#lqui')!.onclick = con.quien; if (q('#lcre')) q('#lcre')!.onclick = con.crear; if (q('#lent')) q('#lent')!.onclick = () => con.entrar(e.invita!);
  const f = q<HTMLFormElement>('form'), i = q<HTMLInputElement>('#lcod'); if (f && i) { i.oninput = () => { i.value = limpia(i.value); }; f.onsubmit = (x) => { x.preventDefault(); if (i.value.length === 4) { i.blur(); con.entrar(i.value); } else i.focus(); }; }
  const b = q('#lenv'); if (b) b.onclick = async () => {
    const url = direccion(e.codigo!), t = b.querySelector('strong')!; if (navigator.share) { try { await navigator.share({ title: 'SetPoint', text: 'Juega un partido de tenis conmigo.', url }); return; } catch (x) { if ((x as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); t.textContent = 'Link copiado'; } catch { t.textContent = `Código ${e.codigo}`; }
  };
}
