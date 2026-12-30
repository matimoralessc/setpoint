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
export function borrar(clave: string) { try { localStorage.removeItem(clave); } catch { } }
