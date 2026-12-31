import { CARTAS } from './cartas';
import { CARTAS_META } from './metaano';
import { TITULARES } from './diario';
import { HISTORIAS } from './historias';
import { PRENSA } from './prensa';
import { RIVAL } from './rivales';
import type { Carta, Titular } from './tipos';

/** Todo lo escrito, junto. Cada archivo se puede leer y corregir por separado. */
export const CARTAS_SUELTAS: Carta[] = [...CARTAS, ...HISTORIAS, ...RIVAL, ...CARTAS_META], PREGUNTAS: Carta[] = PRENSA, PORTADAS: Titular[] = TITULARES;
