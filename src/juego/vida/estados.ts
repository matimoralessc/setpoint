import type { Atributos } from '../atributos';

/** Estados que duran unos partidos. Cambian los golpes de verdad, en la cancha y al simular. */
export interface Estado { nombre: string; texto: string; /** Lo que se lee al entrar a la cancha. */ cancha: string; da: Partial<Atributos>; malo?: true; /** Una zona sentida: mientras dura te lesionas mas facil. */ duele?: true; /** Se acaba apenas pierdes. */ racha?: true }
export const ESTADOS: Record<string, Estado> = {
  racha: { nombre: 'En racha', texto: 'Todo te sale. Dura hasta que pierdas', cancha: 'Hoy los puntos grandes te pesan menos', da: { mente: 4, derecha: 1, saque: 1 }, racha: true },
  confianza: { nombre: 'Con confianza', texto: 'Los puntos grandes no te pesan', cancha: 'Los puntos grandes casi no te pesan', da: { mente: 5 } },
  dudas: { nombre: 'Con dudas', texto: 'Los puntos grandes te pesan más', cancha: 'Los puntos grandes te van a pesar', da: { mente: -5 }, malo: true },
  presion: { nombre: 'Con presión', texto: 'Todos esperan que ganes', cancha: 'Los puntos grandes te van a pesar', da: { mente: -4 }, malo: true },
  fresco: { nombre: 'Piernas frescas', texto: 'Llegas antes a la pelota', cancha: 'Llegas antes y te dura el aire', da: { piernas: 3, fondo: 2 } },
  maldormido: { nombre: 'Dormiste mal', texto: 'Andas lento y distraído', cancha: 'Llegas tarde y te cuesta pensar', da: { mente: -3, piernas: -3 }, malo: true },
  muneca: { nombre: 'Muñeca sentida', texto: 'El revés y la volea te duelen', cancha: 'Protege el revés y la volea', da: { reves: -6, volea: -3, slice: -3 }, malo: true, duele: true },
  hombro: { nombre: 'Hombro cargado', texto: 'Sacas con menos fuerza', cancha: 'Tu saque sale más lento', da: { saque: -6 }, malo: true, duele: true },
  rodilla: { nombre: 'Rodilla hinchada', texto: 'Te cuesta llegar', cancha: 'Llegas tarde a los lados', da: { piernas: -6, fondo: -2 }, malo: true, duele: true },
  espalda: { nombre: 'Espalda cargada', texto: 'Te cuesta girar', cancha: 'Pegas y sacas con menos fuerza', da: { derecha: -4, saque: -4 }, malo: true, duele: true },
  obra: { nombre: 'Saque en obras', texto: 'Estás aprendiendo un saque nuevo', cancha: 'Va a fallar más. Dale tiempo', da: { saque: -5 }, malo: true },
  obrareves: { nombre: 'Revés en obras', texto: 'Estás aprendiendo un revés nuevo', cancha: 'Va a fallar más. Dale tiempo', da: { reves: -5 }, malo: true },
  raquetanueva: { nombre: 'Raqueta nueva', texto: 'Todavía no le tomas la mano', cancha: 'Todavía se te escapa la pelota', da: { derecha: -2, reves: -2, saque: -1, volea: -1 }, malo: true },
  derecha: { nombre: 'Derecha afinada', texto: 'La trabajaste esta semana', cancha: 'Más zona verde y sale más fuerte', da: { derecha: 3 } },
  reves: { nombre: 'Revés afinado', texto: 'Lo trabajaste esta semana', cancha: 'Más zona verde y sale más fuerte', da: { reves: 3 } },
  saque: { nombre: 'Saque afinado', texto: 'Lo trabajaste esta semana', cancha: 'Más zona verde y sale más rápido', da: { saque: 3 } },
  resto: { nombre: 'Resto afinado', texto: 'Lo trabajaste esta semana', cancha: 'Devuelves mejor y lo incomodas', da: { resto: 3 } },
  volea: { nombre: 'Volea afinada', texto: 'La trabajaste esta semana', cancha: 'Más firme cuando subes a la red', da: { volea: 4 } },
  slice: { nombre: 'Slice afinado', texto: 'Lo trabajaste esta semana', cancha: 'La cortada sale firme y falla menos', da: { slice: 4 } },
  toque: { nombre: 'Buena mano', texto: 'Las dejadas y los globos salen finos', cancha: 'Tus dejadas y globos salen finos', da: { toque: 4 } },
  piernas: { nombre: 'Piernas livianas', texto: 'Las trabajaste esta semana', cancha: 'Llegas antes y más cómodo', da: { piernas: 3 } },
  fondo: { nombre: 'Buen aire', texto: 'Aguantas más los puntos largos', cancha: 'Te dura más el aire', da: { fondo: 3 } },
  mente: { nombre: 'Cabeza fría', texto: 'Practicaste los puntos grandes', cancha: 'Los puntos grandes te pesan menos', da: { mente: 3 } },
};
