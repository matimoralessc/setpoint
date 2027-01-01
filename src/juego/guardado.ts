import { idDe } from './nombres';

const mapa = <T>(o: Record<string, T> | undefined) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [idDe(k), v]));
export function ponerIds(e: any) {
  if (!e || typeof e.yo !== 'string') return e;
  const dos = (p: Record<string, Record<string, number>> | undefined) => Object.fromEntries(Object.entries(p ?? {}).map(([t, x]) => [t, mapa(x)]));
  return { ...e, yo: idDe(e.yo), antes: dos(e.antes), ahora: dos(e.ahora), puestos: mapa(e.puestos), cuadro: e.cuadro?.map((r: any[]) => r.map((p) => ({ ...p, a: idDe(p.a), b: idDe(p.b), ...(p.g ? { g: idDe(p.g) } : {}) }))) };
}
export function leer(clave: string): any { try { return ponerIds(JSON.parse(localStorage.getItem(clave) ?? 'null')); } catch { return undefined; } }
export function respaldar(clave: string, cola = '') { try { const x = localStorage.getItem(clave); if (x && x !== 'null') localStorage.setItem(clave.replace('setpoint-', 'setpoint-respaldo-') + cola, x); } catch { } }
export function escribir(clave: string, e: unknown) { try { localStorage.setItem(clave, JSON.stringify(e)); } catch { } }
/** Las partidas guardadas que no se pudieron abrir. No se borran: se avisa y el juego sigue sin ellas. */
const rotas = new Set<string>(), VISTAS = 'setpoint-rotas', DE: Record<string, string> = { 'setpoint-temporada': 'tu Temporada', 'setpoint-carrera': 'tu Carrera', 'setpoint-torneo': 'tu torneo', 'setpoint-paises': 'tu Copa Davis', 'setpoint-pendiente': 'tu partido en línea' };
const hay = (k: string) => { try { const x = localStorage.getItem(k); return !!x && x !== 'null'; } catch { return false; } };
/** Lee una partida sin que una dañada impida abrir el juego. prueba usa lo mismo que va a pedir el menú. */
export function segura<T>(clave: string, abre: () => T | undefined, prueba?: (x: T) => unknown, falta = false): T | undefined {
  try { const x = abre(); if (x) { prueba?.(x); rotas.delete(clave); return x; } if (falta && hay(clave)) rotas.add(clave); else rotas.delete(clave); } catch { rotas.add(clave); } return undefined;
}
/** Cuáles hay que avisar, dicho en una frase. Cada una se avisa hasta que la persona lo lee. */
export function avisoRotas() { const l = [...rotas].filter((k) => DE[k]).sort(), y = l.join(); if (!l.length) { borrar(VISTAS); return ''; } try { if (localStorage.getItem(VISTAS) === y) return ''; } catch { } return l.map((k) => DE[k]).join(' ni '); }
export const rotasVistas = () => { try { localStorage.setItem(VISTAS, [...rotas].filter((k) => DE[k]).sort().join()); } catch { } };
export function borrar(clave: string) { try { localStorage.removeItem(clave); } catch { } }
