import { escribir, leer } from './guardado';
import type { Ejercicio } from './practica';

export const TANDA = 10, METAS = [6, 8, 10];
const CLAVE = 'setpoint-practica', ESTRELLAS = ['Sin estrellas', 'Una estrella', 'Dos estrellas', 'Tres estrellas'];
type Marcas = Partial<Record<Ejercicio, number>>;
let hechas: Marcas | undefined;
const marcas = () => { if (!hechas) { const x = leer(CLAVE); hechas = x && typeof x === 'object' ? (x as Marcas) : {}; } return hechas; };
export const marca = (e: Ejercicio) => (typeof marcas()[e] === 'number' ? marcas()[e] : undefined);
export const estrellas = (n = 0) => METAS.filter((x) => n >= x).length;
export function cerrarTanda(e: Ejercicio, n: number) {
  const antes = marca(e), mejor = antes === undefined || n > antes, s = estrellas(n); if (mejor) { hechas = { ...marcas(), [e]: n }; escribir(CLAVE, hechas); }
  return { titulo: `${n} de ${TANDA}`, detalle: `${ESTRELLAS[s]}. ${antes !== undefined && n > antes ? 'Nuevo récord' : antes !== undefined && antes > n ? `Tu récord es ${antes}` : s < 3 ? `La siguiente llega con ${METAS[s]}` : 'Tanda perfecta'}` };
}
export const pelotaDe = (tiros: number) => `Pelota ${Math.min(TANDA, tiros + 1)} de ${TANDA}`;
export const COMO_TANDA = `Estrellas con ${METAS[0]}, ${METAS[1]} y ${METAS[2]} adentro.`;
