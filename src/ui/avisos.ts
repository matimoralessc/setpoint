import { cargarTemporada, cargarTorneo, laRonda, mio, miPartida, rival, torneo, type Temporada } from '../juego/tour';
import { ultimo } from '../juego/ultimo';
import { avisar } from '../nativo';
import { apellido, mil } from './piezas';

/** Cuantos segundos faltan para las siete y media de la tarde, de aqui a unos dias. */
const tarde = (dias: number) => { const h = new Date(); return Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate() + dias, 19, 30).getTime() - h.getTime()) / 1000); };
/** Lo que queda pendiente, dicho en un aviso. */
export function pendiente(e: Temporada | undefined, contra: string): [titulo: string, texto: string] {
  if (!e) return ['¿Un partido rápido?', `${contra} te espera en la cancha.`];
  if (miPartida(e)) { const r = laRonda(e); return [`Te ${r.startsWith('los') ? 'tocan' : 'toca'} ${r}`, `${torneo(e).nombre}, contra ${apellido(rival(e)!)}.`]; }
  if (e.s) return ['¿Otro torneo?', 'Elige uno y sortea el cuadro.']; const m = mio(e), n = torneo(e).sem;
  return [e.c ? `Semana ${n} de tu carrera` : `Semana ${n} de tu temporada`, m.puntos ? `Vas ${mil(m.puesto)} del mundo. Elige dónde jugar.` : 'Elige dónde jugar y suma tus primeros puntos.'];
}
/** Uno manana en la tarde y otro a los cuatro dias, nada mas. Se arman de nuevo cada vez que cambia algo, asi siempre hablan de como va la partida. */
export function programar(si: boolean, contra: string) {
  if (!si) { void avisar([]); return; } const u = ultimo(), L = { carrera: cargarTemporada(true), temporada: cargarTemporada(), torneo: cargarTorneo() }, vivo = (e?: Temporada) => (e && !e.fin && !(e.s && !miPartida(e)) ? e : undefined);
  const e = (u && u !== 'rapido' ? vivo(L[u]) : undefined) ?? (u === 'rapido' ? undefined : vivo(L.carrera) ?? vivo(L.temporada) ?? vivo(L.torneo)), [titulo, texto] = pendiente(e, apellido(contra));
  void avisar([{ en: tarde(1), titulo, texto }, { en: tarde(4), titulo: 'Tu raqueta te echa de menos', texto: titulo.startsWith('¿') ? texto : `${titulo}. ${texto}` }]);
}
