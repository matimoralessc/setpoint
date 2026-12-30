import { sede, type Sede } from '../cancha/sedes';
import type { Luz } from '../escena/ambiente';
import { casaDe, TECHADOS } from '../juego/calendario';
import { suerteDe } from '../juego/nivel';
import { miTurno, type Turno } from '../juego/programa';
import { torneo, type Temporada } from '../juego/tour';
import type { Superficie } from '../sim/pelota';
import type { Plano } from './plano';
import { planoComun, planoDe, planoMenor } from './planos';

/** Donde se juega: el estadio con sus colores, la luz de la hora y la cancha que toco. id es la sede, para la silla del juez. */
export interface Lugar { clave: string; id?: string; plano: Plano; sede: Sede; techo: boolean; luz?: Luz; turno?: Turno }
const LLUVIA = ['GBR', 'GER', 'NED', 'FRA', 'SUI', 'AUT', 'SWE', 'BEL'];
const DURAS: [dentro: string, fuera: string, muro: string][] = [['#1c5398', '#28694a', '#1f5b43'], ['#2560b0', '#3f8fc6', '#1f4a80'], ['#3b4fa4', '#3c8a54', '#234f3c'], ['#1f6f8c', '#5d7386', '#1c3f5f'], ['#2f7a52', '#8c4a3a', '#1f5b43']];
/** Los torneos chicos cambian de color segun la ciudad. */
function sedeMenor(ciudad: string, sup: Superficie, futuro: boolean): Sede {
  const u = suerteDe(ciudad), s = sede(sup), letra = futuro ? undefined : ciudad.toLocaleUpperCase('es'); if (sup === 'dura') { const [dentro, fuera, muro] = DURAS[Math.floor(u * DURAS.length)]; return { ...s, dentro, fuera, muro, letra }; }
  return { ...s, letra, muro: DURAS[Math.floor(u * DURAS.length)][2], tierra: sup === 'arcilla' ? [0.9 + 0.2 * u, 0.88 + 0.26 * u, 0.86 + 0.3 * suerteDe(`${ciudad} tierra`)] : undefined };
}
export function lugarDe(sup: Superficie, e?: Temporada): Lugar {
  if (!e) return { clave: 'comun', plano: planoComun(sup), sede: sede(sup), techo: false };
  const x = torneo(e), turno = miTurno(e), k = turno?.cancha ?? 0, u = suerteDe(`${e.suerte}|${e.ano}|${x.id}|${x.lugar}|${e.cuadro?.length}|${k}|hora`);
  if (e.menor) return { clave: `${e.menor} ${x.lugar} ${k}`, plano: planoMenor(x.lugar, e.menor === 'futuro', k), sede: sedeMenor(x.lugar, sup, e.menor === 'futuro'), techo: false, luz: u < 0.2 ? 'nublado' : u > 0.78 ? 'atardecer' : 'dia', turno };
  const casa = e.copa && x.pais ? casaDe(x.pais, sup)?.id : x.id;
  if (!casa) { const arena = sup !== 'pasto'; return { clave: `copa ${x.pais} ${arena}`, id: arena ? 'paises' : undefined, plano: arena ? planoDe('paises', sup) : planoMenor(x.pais, false), sede: { ...sede(sup), muro: '#14304c' }, techo: arena, luz: 'dia', turno }; }
  const se = sede(sup, casa), dia = se.luz === 'dia' && turno && !e.copa ? (u < 0.22 && LLUVIA.includes(x.pais) ? 'nublado' : u > (k ? 0.8 : 0.9) ? 'atardecer' : 'dia') : se.luz;
  return { clave: `${casa} ${k}`, id: casa, plano: planoDe(casa, sup, k, se.muro), sede: se, techo: TECHADOS.includes(casa), luz: turno?.noche ? se.estrella : dia, turno };
}
