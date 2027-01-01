import type { Superficie } from '../../sim/pelota';
import type { Atributos } from '../atributos';
import type { Categoria } from '../calendario';
import type { Rol } from '../personal';

/** Los que te acompanan toda la carrera. Su confianza va de 0 a 100 y parte en 50. En el rival, 0 es guerra y 100 es amistad. */
export type Persona = 'entrenador' | 'casa' | 'agente' | 'amigo' | 'rival' | 'hinchas';
export const PERSONAS: Persona[] = ['entrenador', 'casa', 'agente', 'amigo', 'rival', 'hinchas'];
/** Quien habla en una carta. Los que no son Persona no guardan confianza. */
export type Quien = Persona | Exclude<Rol, 'entrenador'> | 'prensa' | 'marca' | 'organizador' | 'federacion' | 'nino' | 'desconocido';
/** semana: se abre una semana libre. llegada: entraste a un torneo y ya hay cuadro. antes: justo antes de un partido. despues: recien terminado un partido. pretemporada: entre un ano y otro. */
export type Momento = 'semana' | 'llegada' | 'antes' | 'despues' | 'pretemporada';

/** Lo que se promete con plazo. falta: 0 es ganar el torneo, 1 la final, 2 semifinal, 3 cuartos. mejor es cualquiera con mejor ranking. */
export type Reto =
  | { tipo: 'ganar' | 'seguidos' | 'puesto' | 'entrenar'; n: number }
  | { tipo: 'ronda'; falta: number; grande?: boolean }
  | { tipo: 'vencer'; a: 'rival' | 'amigo' | 'mejor' };
export interface Promesa { id: string; a: Persona; texto: string; reto: Reto; semanas: number; bien: Efecto; mal: Efecto; diceBien: string; diceMal: string }

/** Todo es opcional y tiene que poder guardarse como JSON. */
export interface Efecto {
  /** Unidades de plata: 1 es mas o menos lo que cuesta una semana de torneo con tu ranking. */
  plata?: number;
  xp?: number; energia?: number; animo?: number;
  conf?: Partial<Record<Persona, number>>;
  /** Estado que dura unos partidos. Ver estados.ts. */
  estado?: [id: string, partidos: number]; quita?: string;
  /** Suma permanente a un golpe. Solo como premio de una historia larga, de 1 a 3. */
  sube?: Partial<Atributos>;
  /** Palabra que queda guardada y otras cartas pueden preguntar con m.hizo(...). */
  marca?: string; borra?: string;
  /** La carta que vuelve despues de tantas semanas, con lo que haya que recordar. */
  vuelve?: { carta: string; entre: [number, number]; dato?: Record<string, string> };
  promete?: Promesa;
  lesion?: [nombre: string, semanas: number];
  /** Esta semana no juegas torneo. */
  casa?: true;
  /** Te invitan al torneo grande de esta semana aunque no te alcance el ranking. */
  invita?: true;
  /** Lo que ganas de auspicios, por ejemplo 0.05 sube 5 %. */
  fama?: number;
}
export type Da = Efecto | ((m: Mundo) => Efecto);
/** t va en el boton, hasta 34 letras. dice es lo que pasa apenas eliges, hasta 130 letras. azar es un riesgo que se avisa antes de elegir. */
export interface Salida { t: string; da: Da; dice: string | ((m: Mundo) => string); azar?: { p: number; da: Da; dice: string; avisa: string }; si?: (m: Mundo) => boolean }
export interface Carta {
  id: string; de: Quien;
  /** Quien firma, si no es la persona fija de ese cargo. Por ejemplo "Tu hermana". */
  firma?: string;
  texto: string | ((m: Mundo) => string);
  cuando: Momento; si?: (m: Mundo) => boolean;
  /** Cuanto llama. Lo normal es 1. Las que calzan justo con lo que acaba de pasar van de 3 a 10. */
  peso?: number;
  /** Sale una sola vez en la carrera. Si no, vuelve como minimo despues de cada semanas, 52 si no se dice. */
  una?: true; cada?: number;
  /** No sale por azar: solo cuando otra carta la cita con vuelve. */
  citada?: true;
  /** Pasa una sola vez en la vida: sale aunque esta semana ya te haya hablado alguien. */
  noEspera?: true;
  salidas: Salida[];
}

export interface Ultimo {
  id: string; apellido: string; puesto: number; gane: boolean; marcador: string; ronda: string; falta: number; torneo: string; cat: Categoria;
  /** Semanas que pasaron desde ese partido. */
  hace: number;
  /** Lo jugaste en la cancha. Si es false fue simulado y los datos del partido vienen en 0. */
  jugado: boolean;
  /** De -1 a 1. Mas de 0.3: ganaste uno que casi nadie esperaba. Menos de -0.3: perdiste uno que tenias que ganar. */
  sorpresa: number; remontada: boolean; paliza: boolean;
  aces: number; dobles: number; winners: number; errores: number; larga: number; quiebres: number; chances: number;
}
export interface Cita { nombre: string; lugar: string; pais: string; cat: Categoria; sup: Superficie; /** El ranking te alcanza para entrar. */ entras: boolean; /** Es en tu pais. */ local: boolean }
export interface Contra { id: string; apellido: string; puesto: number; ronda: string; falta: number; /** Partidos entre ustedes en esta carrera, primero los tuyos. */ h2h: [number, number]; esRival: boolean; esAmigo: boolean; favorito: boolean }

/** Lo que una carta puede mirar y nombrar. */
export interface Mundo {
  nombre: string; apellido: string; edad: number; pais: string; zurdo: boolean; reves: 1 | 2;
  puesto: number; mejor: number; ano: number; /** Semana del ano, de 1 a 52. */ sem: number; /** Semanas desde que partio la carrera. */ va: number;
  energia: number; animo: number; plata: number; /** No te alcanza para tres semanas de torneo. */ pobre: boolean; lesion?: string;
  /** Victorias seguidas si es positiva, derrotas seguidas si es negativa. */
  racha: number; ganados: number; perdidos: number; titulos: number; titulosAno: number; torneosAno: number; /** Semanas seguidas sin jugar un torneo. */ sinJugar: number;
  ultimo?: Ultimo; /** El torneo principal de esta semana. */ torneo: Cita; /** Donde estas jugando, si ya entraste a uno. */ juegas?: Cita; contra?: Contra;
  /** Nombres del equipo contratado. */
  equipo: Partial<Record<Rol, string>>; contratos: string[];
  amigo: string; rival?: string; contraRival: [number, number];
  conf(p: Persona): number;
  hizo(marca: string): boolean; /** Semanas desde esa marca, 999 si no esta. */ hace(marca: string): number;
  /** Escribe tantas unidades de plata en dolares. */
  us(n: number): string;
  /** Nombre en minuscula de tu golpe mas alto y del mas bajo, por ejemplo "derecha" y "volea". */
  fuerte: string; flojo: string;
  /** Lo que guardo la carta que cito a esta. */
  dato: Record<string, string>;
}

export interface Titular { id: string; si: (m: Mundo) => boolean; peso: number; t: (m: Mundo) => string; baja: (m: Mundo) => string }
