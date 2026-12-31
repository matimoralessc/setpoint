import type { Atributos } from '../atributos';

/** Estados que duran unos partidos. Cambian los golpes de verdad, en la cancha y al simular. */
export interface Estado { nombre: string; texto: string; da: Partial<Atributos>; malo?: true; /** Se acaba apenas pierdes. */ racha?: true }
export const ESTADOS: Record<string, Estado> = {
  racha: { nombre: 'En racha', texto: 'Todo te sale. Dura hasta que pierdas', da: { mente: 4, derecha: 1, saque: 1 }, racha: true },
  confianza: { nombre: 'Con confianza', texto: 'Los puntos grandes no te pesan', da: { mente: 5 } },
  dudas: { nombre: 'Con dudas', texto: 'Los puntos grandes te pesan más', da: { mente: -5 }, malo: true },
  presion: { nombre: 'Con presión', texto: 'Todos esperan que ganes', da: { mente: -4 }, malo: true },
  fresco: { nombre: 'Piernas frescas', texto: 'Llegas antes a la pelota', da: { piernas: 3, fondo: 2 } },
  maldormido: { nombre: 'Dormiste mal', texto: 'Andas lento y distraído', da: { mente: -3, piernas: -3 }, malo: true },
  muneca: { nombre: 'Muñeca sentida', texto: 'El revés y la volea te duelen', da: { reves: -6, volea: -3, slice: -3 }, malo: true },
  hombro: { nombre: 'Hombro cargado', texto: 'Sacas con menos fuerza', da: { saque: -6 }, malo: true },
  rodilla: { nombre: 'Rodilla hinchada', texto: 'Te cuesta llegar', da: { piernas: -6, fondo: -2 }, malo: true },
  obra: { nombre: 'Saque en obras', texto: 'Estás aprendiendo un saque nuevo', da: { saque: -5 }, malo: true },
  obrareves: { nombre: 'Revés en obras', texto: 'Estás aprendiendo un revés nuevo', da: { reves: -5 }, malo: true },
  raquetanueva: { nombre: 'Raqueta nueva', texto: 'Todavía no le tomas la mano', da: { derecha: -2, reves: -2, saque: -1, volea: -1 }, malo: true },
  derecha: { nombre: 'Derecha afinada', texto: 'La trabajaste esta semana', da: { derecha: 3 } },
  reves: { nombre: 'Revés afinado', texto: 'Lo trabajaste esta semana', da: { reves: 3 } },
  saque: { nombre: 'Saque afinado', texto: 'Lo trabajaste esta semana', da: { saque: 3 } },
  resto: { nombre: 'Resto afinado', texto: 'Lo trabajaste esta semana', da: { resto: 3 } },
  volea: { nombre: 'Volea afinada', texto: 'La trabajaste esta semana', da: { volea: 4 } },
  slice: { nombre: 'Slice afinado', texto: 'Lo trabajaste esta semana', da: { slice: 4 } },
  toque: { nombre: 'Buena mano', texto: 'Las dejadas y los globos salen finos', da: { toque: 4 } },
  piernas: { nombre: 'Piernas livianas', texto: 'Las trabajaste esta semana', da: { piernas: 3 } },
  fondo: { nombre: 'Buen aire', texto: 'Aguantas más los puntos largos', da: { fondo: 3 } },
  mente: { nombre: 'Cabeza fría', texto: 'Practicaste los puntos grandes', da: { mente: 3 } },
};
