import { ficha, partir } from './jugadores';

const R: [a: string, b: string, titulo: string, texto: string][] = [
  ['jugador3', 'jugador10', 'El duelo más repetido', '@3 ganó 31 y @10 ganó 29'], ['jugador10', 'jugador11', 'El clásico de siempre', '@10 ganó 24 y @11 ganó 16'], ['jugador3', 'jugador11', 'Cincuenta veces frente a frente', '@3 ganó 27 y @11 ganó 23'], ['jugador3', 'jugador17', 'Se conocen desde niños', '@3 ganó 25 y @17 ganó 11'],
  ['jugador1', 'jugador2', 'La rivalidad de esta era', 'Los dos dominan el circuito'], ['jugador18', 'jugador15', 'Duelo chileno', 'El talento contra la derecha de piedra'], ['jugador24', 'jugador22', 'Duelo chileno', ''], ['jugador24', 'jugador23', 'Duelo chileno', ''], ['jugador23', 'jugador22', 'Duelo chileno', ''], ['jugador14', 'jugador15', 'Las dos derechas más duras', ''],
  ['jugador16', 'jugador3', 'Chispas aseguradas', ''], ['jugador16', 'jugador10', 'Agua y aceite', ''], ['jugador16', 'jugador9', 'Ninguno se calla', ''], ['jugador5', 'jugador4', 'No se regalan nada', ''], ['jugador19', 'jugador10', 'Alumno contra maestro', ''], ['jugador21', 'jugador3', 'El que lo sabe hacer sufrir', ''], ['jugador7', 'jugador8', 'Duelo de saques', 'Estados Unidos contra Estados Unidos'], ['jugador2', 'jugador6', 'Duelo italiano', ''],
];
export const rivalidad = (a: string, b: string) => { const r = R.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)); return r && { titulo: r[2], texto: r[3].replace(/@(\d+)/g, (_, n) => partir(ficha(`jugador${n}`).nombre)[1]) }; };
