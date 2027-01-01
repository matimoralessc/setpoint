/** Lo ultimo que se jugo: queda en el boton grande del inicio y es de lo que hablan los avisos. */
export type Modo = 'rapido' | 'temporada' | 'carrera' | 'torneo';
const CLAVE = 'setpoint-ultimo';
export const ultimo = (): Modo | undefined => { try { const u = localStorage.getItem(CLAVE); return u && /^(rapido|temporada|carrera|torneo)$/.test(u) ? (u as Modo) : undefined; } catch { return undefined; } };
export const recuerda = (m: Modo) => { try { localStorage.setItem(CLAVE, m); } catch { } };
