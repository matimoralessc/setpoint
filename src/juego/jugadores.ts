import { cara, dibujo } from '../figura/cara';
import type { Aspecto } from '../figura/cuerpo';
import type { Marco } from './equipo';
import { rasgos } from './rasgos';
import { FILAS, notas } from './inscritos';
import { CORTO, nombreDe } from './nombres';

export type Arma = 'driveCruzado' | 'driveInvertido' | 'revesParalelo' | 'definir' | 'saque' | 'dejada' | 'red' | 'cortado';
export const ARMA: Record<Arma, string> = { driveCruzado: 'Drive cruzado', driveInvertido: 'Drive invertido', revesParalelo: 'Revés paralelo', definir: 'Definir adentro', saque: 'Saque', dejada: 'Dejada', red: 'Volea', cortado: 'Cortado' };
export const DESLIZA: Record<string, number> = { jugador3: 1, jugador1: 1, jugador2: 0.9, jugador13: 0.85, jugador5: 0.6, jugador17: 0.6, jugador10: 0.5, jugador4: 0.5, matias: 0.8, jugador12: 0.5, jugador6: 0.5, jugador18: 0.4, jugador24: 0.4, jugador22: 0.4, jugador19: 0.4, jugador20: 0.4 };
export interface Juego { lazo?: number; invierte?: number; reves?: number; atras?: number; saqueRed?: number; sube?: number; alto?: number; angulo?: number; paralelo?: number; centro?: number; contrapie?: number; dejada?: number; globo?: number }
export const JUEGO: Record<string, Juego> = {
  jugador10: { lazo: 0.8, invierte: 0.9, reves: 1, atras: 1.8, alto: 2.4, angulo: 1.4 },
  jugador11: { invierte: 0.7, reves: 0.3, atras: -0.4, saqueRed: 0.22, sube: 0.2, paralelo: 1.2, contrapie: 1.3 },
  jugador3: { atras: -0.1, dejada: 1.4, paralelo: 1.4, centro: 1.2, angulo: 1.2, globo: 1.4 },
  jugador1: { lazo: 0.2, invierte: 0.7, atras: 0.6, saqueRed: 0.1, sube: 0.15, dejada: 1.7 },
  jugador2: { atras: 0.2, paralelo: 1.3, alto: 0.5 },
  jugador5: { atras: 2.8, centro: 1.9, alto: 0.6, sube: -0.1 },
  jugador4: { atras: 1.6, centro: 1.4, sube: -0.05 },
  jugador6: { invierte: 0.4, atras: 1.6, alto: 1.4, dejada: 1.7 },
  jugador7: { lazo: 0.15, invierte: 0.7, saqueRed: 0.14, sube: 0.12 },
  jugador8: { invierte: 0.5, atras: 0.2, alto: 0.6 },
  jugador9: { invierte: 0.9, saqueRed: 0.12, sube: 0.18, atras: 0.8 },
  jugador12: { invierte: 0.8, contrapie: 1.3, alto: 0.7 },
  jugador13: { atras: -0.4, sube: 0.12, contrapie: 1.4, alto: 0.6 },
  jugador14: { invierte: 0.6, atras: 0.8, alto: 0.4, sube: -0.1 },
  jugador15: { invierte: 1, atras: 0.8, alto: 0.7 },
  jugador16: { saqueRed: 0.12, dejada: 1.8, angulo: 1.3 },
  jugador17: { atras: 0.3, globo: 2, dejada: 1.4, centro: 1.3 },
  jugador18: { atras: -0.5, angulo: 2, contrapie: 1.8, dejada: 1.5 },
  jugador19: { invierte: 1, reves: 0.6, atras: 1.6, alto: 1.9 },
  jugador20: { lazo: 0.12, invierte: 0.6, atras: 2, alto: 1.5, paralelo: 1.4 },
  jugador21: { atras: 1.2, paralelo: 1.7, invierte: 0.2 },
  jugador22: { dejada: 1.9, saqueRed: 0.08, angulo: 1.4 },
  jugador23: { invierte: 0.5, atras: 0.5, saqueRed: 0.06 },
  jugador24: { invierte: 0.9, reves: 0.5, atras: 1.2, alto: 1.6 },
  matias: { invierte: 0.4, sube: 0.1 },
};
export interface Ficha extends Aspecto {
  id: string; nombre: string; pais: string; reves: 1 | 2; ano: number;
  ace: number; doble: number; primero: number; gana1: number; gana2: number;
  armas: Arma[]; marco?: Marco;
  estilo: { potencia: number; efecto: number; seguridad: number; red: number; cortado: number; piernas: number };
}
const B = '#f5f5f3', P = { claro: '#e3b18f', medio: '#d39b75', moreno: '#b87d58', oscuro: '#7d5238' };
type Dat = [id: string, nombre: string, pais: string, zurdo: 0 | 1, reves: 1 | 2, cm: number, ano: number, ace: number, df: number, in1: number, g1: number, g2: number];
const tono = (h: string) => '#' + [0.95, 0.89, 0.84].map((k, i) => Math.round(parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) * k).toString(16).padStart(2, '0')).join('');
const j = (d: Dat, e: number[], armas: Arma[], a: Partial<Aspecto> & { piel: string; pelo: string; camiseta: string; short: string }): Ficha => ({
  id: d[0], nombre: nombreDe(d[0], d[1]), pais: d[2], zurdo: !!d[3], reves: d[4], altura: d[5] / 100, ano: d[6], ace: d[7], doble: d[8], primero: d[9], gana1: d[10], gana2: d[11], armas,
  estilo: { potencia: e[0], efecto: e[1], seguridad: e[2], red: e[3], cortado: e[4], piernas: e[5] }, zapatilla: '#f7f7f5', raqueta: '#22262e', cara: cara(d[0]), dibujo: dibujo(d[0]), ...a, ...(cara(d[0]).piel ? { piel: tono(cara(d[0]).piel!) } : {}),
});
export const JUGADORES: Ficha[] = [
  j(['matias', 'Matías', 'CHI', 0, 2, 180, 0, 0.09, 0.03, 0.64, 0.75, 0.55], [0.78, 0.55, 0.65, 0.55, 0.2, 0.8], ['driveCruzado', 'definir', 'saque'], { piel: P.medio, pelo: '#33231a', camiseta: '#f4f4f0', short: '#16213d', vincha: '#19b3a6', raqueta: '#223052', diseno: 0, camiseta2: '#19b3a6', munequera: '#19b3a6', zapatilla2: '#19b3a6', peinado: 'medio' }),
  j(['jugador1', 'Jugador 1', 'ESP', 0, 2, 183, 2025, 0.074, 0.035, 0.64, 0.74, 0.57], [0.92, 0.75, 0.72, 0.55, 0.25, 1], ['driveInvertido', 'dejada', 'definir'], { piel: '#c98f68', pelo: '#1d1511', camiseta: '#1f7f8a', camiseta2: B, diseno: 16, sinMangas: true, cuello: '#1f7f8a', short: '#1f7f8a', disenoShort: 1, zapatilla: '#d6f21f', zapatilla2: '#1b2a2e', munequera: B, munequera2: '', calceta2: B, peinado: 'corto', contextura: 1.07, raqueta: '#e9e9e9' }),
  j(['jugador2', 'Jugador 2', 'ITA', 0, 2, 191, 2025, 0.089, 0.02, 0.62, 0.79, 0.59], [0.95, 0.6, 0.85, 0.3, 0.15, 0.92], ['driveCruzado', 'revesParalelo'], { piel: '#dea988', pelo: '#a8522a', camiseta: '#d3ea8f', camiseta2: '#c2da7c', diseno: 17, short: B, disenoShort: 1, gorro: '#d8ee95', zapatilla2: '#3a4148', munequera: B, munequera2: '', calceta2: B, peinado: 'rizado', contextura: 0.92, raqueta: '#c9362e' }),
  j(['jugador3', 'Jugador 3', 'SRB', 0, 2, 188, 2025, 0.101, 0.024, 0.67, 0.77, 0.55], [0.8, 0.6, 0.9, 0.35, 0.25, 0.88], ['revesParalelo', 'driveCruzado'], { piel: '#cf9871', pelo: '#241b16', camiseta: '#25a368', camiseta2: '#0f5a40', diseno: 14, polo: true, cuello: '#25a368', short: '#0d4a34', disenoShort: 1, zapatilla2: '#1d3560', munequera: B, munequera2: '#1f9a55', calceta2: B, peinado: 'corto', contextura: 0.95, raqueta: '#1f3a68' }),
  j(['jugador4', 'Jugador 4', 'GER', 0, 2, 198, 2025, 0.099, 0.025, 0.72, 0.74, 0.54], [0.84, 0.55, 0.78, 0.25, 0.2, 0.8], ['saque', 'revesParalelo'], { piel: '#dba784', pelo: '#7d5c36', camiseta: '#123a52', camiseta2: '#1c97a8', diseno: 7, polo: true, cuello: '#22b3c4', short: B, short2: '#16304c', disenoShort: 5, calza: '#eeeeec', zapatilla: '#14919c', zapatilla2: '#e6ee2c', munequera: '#1b2c4e', munequera2: '', calceta2: B, vincha: '#e5127d', cola: 'mono', peinado: 'medio', contextura: 0.97, raqueta: '#d8b23a' }),
  j(['jugador5', 'Jugador 5', 'RUS', 0, 2, 198, 2025, 0.111, 0.057, 0.61, 0.76, 0.49], [0.66, 0.35, 0.85, 0.2, 0.25, 0.85], ['saque', 'revesParalelo'], { piel: '#e0ab8a', pelo: '#503826', camiseta: '#b4dc4a', camiseta2: '#1f5a2c', diseno: 8, polo: true, cuello: '#a5d052', short: B, disenoShort: 1, zapatilla: '#25282a', zapatilla2: '#c8f032', munequera: B, munequera2: '', calceta2: B, peinado: 'corto', entradas: 0.6, contextura: 0.88, raqueta: '#b52e36' }),
  j(['jugador6', 'Jugador 6', 'ITA', 0, 1, 185, 2025, 0.059, 0.025, 0.66, 0.72, 0.56], [0.7, 0.75, 0.68, 0.5, 0.5, 0.84], ['cortado', 'dejada'], { piel: '#cd956c', pelo: '#33241a', camiseta: B, camiseta2: B, diseno: 17, polo: true, cuello: B, mangaLarga: '#f0f0ee', short: B, disenoShort: 1, calza: '#eeeeec', zapatilla2: '#dcdcda', munequera: '', munequera2: B, calceta2: B, vincha: B, nudo: true, peinado: 'largo', raqueta: '#2f6fc0' }),
  j(['jugador7', 'Jugador 7', 'USA', 1, 2, 193, 2025, 0.116, 0.038, 0.64, 0.75, 0.55], [0.95, 0.6, 0.55, 0.6, 0.2, 0.8], ['saque', 'driveInvertido'], { piel: '#c78d6b', pelo: '#1f1713', camiseta: '#0f5b50', camiseta2: '#0c4a42', diseno: 17, short: '#0f5b50', disenoShort: 1, zapatilla: '#cfdcdb', zapatilla2: '#3aa79a', munequera: B, munequera2: B, calceta2: B, vincha: B, peinado: 'rizado', contextura: 1.1, raqueta: '#e8d23a' }),
  j(['jugador8', 'Jugador 8', 'USA', 0, 2, 196, 2025, 0.145, 0.025, 0.64, 0.79, 0.54], [0.9, 0.5, 0.75, 0.3, 0.15, 0.7], ['saque', 'driveInvertido'], { piel: '#cf966f', pelo: '#3f2d1f', camiseta: B, camiseta2: '#e4e4ea', diseno: 17, short: B, disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, vincha: B, nudo: true, peinado: 'largo' }),
  j(['jugador9', 'Jugador 9', 'GRE', 0, 1, 193, 2024, 0.084, 0.038, 0.61, 0.74, 0.55], [0.84, 0.7, 0.62, 0.6, 0.35, 0.8], ['driveInvertido', 'red'], { piel: '#c98f6b', pelo: '#5c4028', camiseta: '#1d1d20', camiseta2: '#1d1d20', diseno: 17, short: '#1d1d20', disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, vincha: '#1d1d20', nudo: true, peinado: 'largo' }),
  j(['jugador10', 'Jugador 10', 'ESP', 1, 2, 185, 2017, 0.051, 0.023, 0.68, 0.74, 0.61], [0.85, 1, 0.92, 0.4, 0.25, 0.95], ['driveCruzado', 'driveInvertido'], { piel: '#b9794f', pelo: '#33241a', camiseta: '#b79ad6', camiseta2: '#ff5f4f', diseno: 17, sinMangas: true, cuello: '#ff5f4f', short: '#7447a0', disenoShort: 1, pirata: true, zapatilla2: '#ff5f4f', munequera: '#ff6354', munequera2: '#ff6354', calceta2: B, vincha: '#ff5f4f', nudo: true, peinado: 'largo', contextura: 1.12, raqueta: '#e8c832' }),
  j(['jugador11', 'Jugador 11', 'SUI', 0, 1, 185, 2017, 0.125, 0.023, 0.62, 0.8, 0.59], [0.88, 0.6, 0.78, 0.75, 0.5, 0.88], ['driveInvertido', 'red', 'cortado'], { piel: '#d3a079', pelo: '#3f2a1c', camiseta: B, camiseta2: B, diseno: 17, polo: true, cuello: B, short: B, disenoShort: 1, zapatilla2: '#e2e2df', munequera: B, munequera2: B, calceta2: B, vincha: B, nudo: true, peinado: 'largo', raqueta: '#1b1b1d' }),
  j(['jugador12', 'Jugador 12', 'BRA', 0, 2, 188, 2025, 0.075, 0.027, 0.671, 0.726, 0.519], [0.94, 0.65, 0.58, 0.4, 0.15, 0.82], ['driveCruzado', 'driveInvertido'], { piel: '#dca482', pelo: '#3d291c', camiseta: '#6f8ee0', camiseta2: '#dd7fae', camiseta3: '#e2f520', diseno: 9, cuello: '#6f8ee0', short: '#f1ece4', short2: '#d987b4', disenoShort: 4, gorro: '#bfa3e6', zapatilla: '#dcf41c', zapatilla2: '#b9d010', munequera: '#9c80d6', munequera2: '', calceta: '#dff526', calceta2: '#dff526', peinado: 'medio', contextura: 1.03, raqueta: '#23252b' }),
  j(['jugador13', 'Jugador 13', 'AUS', 0, 2, 183, 2025, 0.056, 0.033, 0.554, 0.724, 0.569], [0.62, 0.45, 0.82, 0.55, 0.3, 1], ['red', 'revesParalelo'], { piel: '#d9a483', pelo: '#3b271c', camiseta: '#1c2fae', camiseta2: '#a4cf3a', diseno: 14, cuello: '#1c2fae', short: B, disenoShort: 1, gorro: B, zapatilla: '#2039b8', zapatilla2: '#e6e8ee', munequera: '#dcf63c', munequera2: '#dcf63c', calceta2: B, peinado: 'largo', contextura: 0.92, raqueta: '#22262e' }),
  j(['jugador14', 'Jugador 14', 'ARG', 0, 2, 198, 2009, 0.098, 0.034, 0.62, 0.74, 0.528], [1, 0.4, 0.7, 0.35, 0.25, 0.68], ['driveCruzado', 'driveInvertido', 'saque'], { piel: '#d29c76', pelo: '#33241a', camiseta: '#bfe0ee', camiseta2: '#17213f', camiseta3: '#1f9a44', diseno: 13, polo: true, cuello: '#c9e6f2', short: '#1f46b8', disenoShort: 1, rodillera: true, zapatilla: '#8fe3c4', zapatilla2: '#f0524d', munequera: '#17213f', munequera2: '#17213f', calceta: '#17213f', calceta2: B, vincha: B, nudo: true, peinado: 'medio', contextura: 1.03, raqueta: '#22262e' }),
  j(['jugador15', 'Jugador 15', 'CHI', 0, 1, 183, 2007, 0.077, 0.029, 0.635, 0.724, 0.524], [1, 0.55, 0.55, 0.35, 0.45, 0.78], ['driveInvertido', 'driveCruzado', 'cortado'], { piel: '#c18a63', pelo: '#2c1f18', camiseta: '#1b3fae', camiseta2: B, diseno: 15, polo: true, cuello: '#1b3fae', short: '#4b4d52', short2: B, zapatilla2: '#26365c', munequera: B, munequera2: B, calceta2: B, vincha: B, nudo: true, peinado: 'largo', contextura: 1.06, raqueta: '#2a2a2e' }),
  j(['jugador16', 'Jugador 16', 'AUS', 0, 2, 193, 2022, 0.196, 0.042, 0.68, 0.788, 0.559], [0.93, 0.5, 0.5, 0.65, 0.3, 0.7], ['saque', 'dejada', 'red'], { piel: '#b47a52', pelo: '#1a1310', camiseta: B, camiseta2: B, diseno: 17, polo: true, cuello: B, mangaLarga: '#efefed', tatuaje: true, short: B, disenoShort: 1, calza: '#eeeeec', zapatilla2: '#dcdcda', munequera: '', munequera2: '', calceta2: '#1d1d1f', peinado: 'copete', contextura: 1.0, raqueta: '#e3e6e8' }),
  j(['jugador17', 'Jugador 17', 'GBR', 0, 2, 191, 2016, 0.086, 0.032, 0.595, 0.763, 0.534], [0.72, 0.55, 0.88, 0.5, 0.45, 0.93], ['revesParalelo', 'dejada', 'cortado'], { piel: '#e2ae90', pelo: '#5a3a26', camiseta: B, camiseta2: '#0f5145', camiseta3: '#c6e838', diseno: 10, cuello: B, short: '#0f5145', disenoShort: 1, zapatilla2: '#dcdcda', munequera: B, munequera2: B, calceta2: B, peinado: 'medio', entradas: 0.3, contextura: 1.02, raqueta: '#22262e' }),
  j(['jugador18', 'Jugador 18', 'CHI', 1, 2, 175, 1998, 0.072, 0.033, 0.592, 0.745, 0.555], [0.76, 0.6, 0.78, 0.5, 0.25, 0.88], ['revesParalelo', 'dejada', 'driveCruzado'], { piel: '#cb946c', pelo: '#17110e', camiseta: '#f3f2ee', camiseta2: '#1a1a1c', diseno: 12, polo: true, cuello: '#f3f2ee', short: '#f3f2ee', disenoShort: 1, zapatilla2: '#7d8187', munequera: '', munequera2: '', calceta2: B, cola: 'larga', peinado: 'corto', contextura: 0.98, raqueta: '#c33a34' }),
  j(['jugador19', 'Jugador 19', 'NOR', 0, 2, 183, 2022, 0.075, 0.026, 0.651, 0.748, 0.554], [0.82, 0.85, 0.76, 0.3, 0.2, 0.84], ['driveInvertido', 'driveCruzado'], { piel: '#dca582', pelo: '#5b3d28', camiseta: '#d8201f', camiseta2: '#b81a1a', diseno: 17, cuello: '#d8201f', short: B, disenoShort: 1, zapatilla2: '#3c4046', munequera: B, munequera2: B, calceta2: B, vincha: B, nudo: true, peinado: 'rizado', contextura: 1.02, raqueta: '#e4c62e' }),
  j(['jugador20', 'Jugador 20', 'AUT', 0, 1, 185, 2020, 0.071, 0.029, 0.634, 0.743, 0.514], [0.94, 0.88, 0.66, 0.35, 0.45, 0.88], ['revesParalelo', 'driveInvertido', 'cortado'], { piel: '#dba684', pelo: '#6a4a30', camiseta: '#d6184a', camiseta2: '#b31240', diseno: 17, cuello: '#d6184a', short: '#6b6f7c', short2: '#3f434f', disenoShort: 3, zapatilla2: '#ee5450', munequera: '#d6184a', munequera2: '', calceta2: B, vincha: '#b9bcc4', peinado: 'medio', contextura: 1.03, raqueta: '#22262e' }),
  j(['jugador21', 'Jugador 21', 'SUI', 0, 1, 183, 2015, 0.092, 0.029, 0.564, 0.764, 0.556], [0.98, 0.65, 0.6, 0.35, 0.45, 0.72], ['revesParalelo', 'driveCruzado', 'cortado'], { piel: '#d79d7a', pelo: '#3a281c', camiseta: '#d5d6d8', camiseta2: '#54565c', camiseta3: '#cf1f38', diseno: 11, polo: true, cuello: '#cf1f38', short: '#a8324a', short2: '#e4e2e4', disenoShort: 2, zapatilla: '#a81f33', zapatilla2: '#d8d8d8', munequera: B, munequera2: '', calceta2: B, peinado: 'medio', contextura: 1.12, raqueta: '#e4c62e' }),
  j(['jugador22', 'Jugador 22', 'CHI', 1, 2, 188, 2024, 0.1, 0.031, 0.64, 0.75, 0.49], [0.74, 0.6, 0.6, 0.5, 0.35, 0.78], ['dejada', 'saque'], { piel: '#cf9e83', pelo: '#1f1713', camiseta: B, camiseta2: '#2d5a9c', camiseta3: '#2fb0b8', diseno: 2, polo: true, cuello: '#2d5a9c', short: B, disenoShort: 1, zapatilla: '#2f50b4', zapatilla2: '#dcdcda', calceta2: B, munequera: B, munequera2: B, gorro: B, gorroAtras: true }),
  j(['jugador23', 'Jugador 23', 'CHI', 0, 2, 201, 2024, 0.107, 0.028, 0.63, 0.74, 0.5], [0.93, 0.5, 0.48, 0.45, 0.2, 0.62], ['saque', 'definir'], { piel: '#c99580', pelo: '#3f2c1d', camiseta: '#24506a', camiseta2: '#b9dcec', diseno: 3, short: B, short2: '#24506a', disenoShort: 2, zapatilla2: '#3d6f8a', calceta2: B, munequera: B, munequera2: B, gorro: '#363a58', peinado: 'corto', contextura: 1.08 }),
  j(['jugador24', 'Jugador 24', 'CHI', 0, 2, 185, 2024, 0.056, 0.046, 0.63, 0.72, 0.49], [0.7, 0.72, 0.68, 0.25, 0.2, 0.8], ['driveCruzado', 'driveInvertido'], { piel: '#d89d7c', pelo: '#2a1e17', camiseta: B, camiseta2: '#e4e4ea', cuello: '#cf2f38', diseno: 17, short: B, disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, munequera: B, munequera2: B, peinado: 'corto' }),
];
const TELAS = ['#d8483c', '#2f7d5b', '#f0b429', '#3b5bb5', '#7a3f8f', '#e9e9e4', '#1d8a99', '#c65f2a'], PELOS = ['#1d1511', '#33241a', '#7d5c36', '#a8522a', '#c9a86a'], PIELES = [P.claro, P.medio, P.moreno, P.oscuro], CORTES = ['corto', 'medio', 'rizado', 'copete'] as const;
export const calidad = (i: number) => (i < 16 ? i / 15 : ((i * 7) % 32) / 31);
export const INVENTADOS: Ficha[] = ([['Iván Retamales', 'CHI'], ['Bruno Salvatierra', 'ARG'], ['Caio Montenegro', 'BRA'], ['Pietro Lombardi', 'ITA'], ['Jonas Brandt', 'GER'], ['Tyler Brennan', 'USA'], ['Alexis Karras', 'GRE'], ['Harry Whitcombe', 'GBR'], ['Mateo Quiroga', 'ARG'],
  ['Marko Jelavić', 'SRB'], ['Felix Hohenberg', 'AUT'], ['Kasper Nygaard', 'NOR'], ['Unai Berasategi', 'ESP'], ['Dmitri Volkonski', 'RUS'], ['Lachlan Moore', 'AUS'], ['Loris Zurbriggen', 'SUI'], ['Nahuel Echeverri', 'ARG'], ['Thibault Marchandeau', 'FRA'],
  ['Enzo Carpentras', 'FRA'], ['Guilherme Prates', 'BRA'], ['Hiroki Tanemura', 'JPN'], ['Kenta Morisaki', 'JPN'], ['Owen Fairbairn', 'GBR'], ['Callum Ridgeway', 'AUS'], ['Derek Hollins', 'USA'], ['Marcus Whitfield', 'USA'], ['Zsombor Halmágyi', 'HUN'],
  ['Vojtěch Drahota', 'CZE'], ['Krzysztof Walicki', 'POL'], ['Andrei Melnikov', 'RUS'], ['Luka Tomašek', 'CRO'], ['Nikola Radenković', 'SRB'], ['Sander Vermeiren', 'BEL'], ['Joost Dijkhuizen', 'NED'], ['Tobias Rauscher', 'AUT'], ['Lennart Vossberg', 'GER'],
  ['Gianmarco Belforte', 'ITA'], ['Davide Ronchetti', 'ITA'], ['Iker Arrizabala', 'ESP'], ['Hugo Casanueva', 'ESP'], ['Tiago Bragança', 'POR'], ['Stelian Petkov', 'BUL'], ['Aleksi Rantanen', 'FIN'], ['Mikkel Thorsen', 'DEN'], ['Étienne Boisclair', 'CAN'],
  ['Wei Lingfeng', 'CHN'], ['Thabo Nkosana', 'RSA'], ['Benjamín Arriagada', 'CHI']] as const).map(([n, pais], i) => {
  const q = calidad(i), v = (k: number) => ((i * k) % 7) / 7, e = (a: number, k: number) => Math.min(1, a + 0.16 * q + 0.18 * v(k));
  return j([`inv${i}`, n, pais, i % 6 === 4 ? 1 : 0, i % 5 === 2 ? 1 : 2, 178 + ((i * 5) % 18), 0, 0.03 + 0.04 * v(3), 0.05, 0.58 + 0.03 * q, 0.64 + 0.06 * q, 0.47 + 0.04 * q], [e(0.5, 3), e(0.45, 2), e(0.42, 5), e(0.2, 4), e(0.15, 6), e(0.45, 5)], [(['driveCruzado', 'revesParalelo', 'saque', 'cortado'] as Arma[])[i % 4]],
    { piel: PIELES[(i * 3) % 4], pelo: PELOS[(i * 2) % 5], camiseta: TELAS[i % 8], camiseta2: B, short: i % 3 ? '#1b2233' : B, diseno: i % 5, peinado: CORTES[i % 4], raqueta: TELAS[(i + 3) % 8], ...(i % 4 === 1 ? { gorro: TELAS[(i + 5) % 8] } : i % 4 === 3 ? { vincha: B } : {}) });
});
const DE_ARMA: Record<string, Arma> = { D: 'driveInvertido', R: 'revesParalelo', S: 'saque', V: 'red', C: 'cortado', T: 'dejada', P: 'driveCruzado' };
/** Ropa de los inscritos que tienen su lamina. */
const ROPA: Record<string, Partial<Aspecto>> = {
  jugador113: { pelo: '#6b4a30', camiseta: '#1d1d20', camiseta2: '#1d1d20', diseno: 17, short: '#3cc4c0', short2: '#3cc4c0', disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, munequera: B, munequera2: B, gorro: B, gorroAtras: true, raqueta: '#22262e' },
  jugador25: { pelo: '#17110f', camiseta: '#ef6a2a', camiseta2: '#ef6a2a', diseno: 17, short: '#6d2430', short2: '#ef6a2a', disenoShort: 1, zapatilla: '#2a2f45', zapatilla2: '#d8e83a', calceta2: B, munequera: B, munequera2: B, peinado: 'rizado', gorro: undefined, vincha: undefined },
  jugador26: { pelo: '#5a3f2a', camiseta: '#d9382e', camiseta2: '#ee7a3c', diseno: 7, short: '#232327', short2: '#232327', disenoShort: 1, zapatilla: '#26262a', zapatilla2: '#e8e8e6', calceta2: B, peinado: 'copete', gorro: undefined, vincha: undefined, munequera: undefined },
  jugador27: { pelo: '#17110f', camiseta: '#bcd9ee', camiseta2: '#ec7a35', camiseta3: '#7a2436', diseno: 7, short: '#ec7a35', short2: '#ec7a35', disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, munequera: B, munequera2: B, vincha: B, peinado: 'rapado', gorro: undefined },
  jugador28: { pelo: '#2a1f19', camiseta: B, camiseta2: '#2b3355', diseno: 17, short: '#2b3355', disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, munequera: '#2b3355', munequera2: '#2b3355', gorro: '#2b3252', peinado: 'corto', vincha: undefined },
  jugador29: { pelo: '#3c2c22', camiseta: '#d8494c', camiseta2: '#5e2438', cuello: '#5e2438', diseno: 17, short: '#5e2438', short2: B, disenoShort: 2, zapatilla: '#b32a30', zapatilla2: '#e8e8e6', calceta2: B, gorro: '#642a3d', peinado: 'corto', vincha: undefined, munequera: undefined },
  jugador30: { pelo: '#6b4a30', camiseta: B, camiseta2: '#4fb2ea', diseno: 7, short: '#1f2026', disenoShort: 1, zapatilla: '#2f7fd6', zapatilla2: '#24262c', calceta2: '#4fb2ea', munequera: B, munequera2: B, peinado: 'copete', gorro: undefined, vincha: undefined },
  jugador31: { pelo: '#4b3424', camiseta: B, camiseta2: '#e4e4ea', diseno: 17, short: '#dfe3ea', short2: '#3f8fa8', disenoShort: 5, zapatilla: '#1f6f78', zapatilla2: '#26343c', calceta2: B, munequera: B, munequera2: '', gorro: B, gorroAtras: true, vincha: undefined },
  jugador33: { pelo: '#1a1412', camiseta: '#8fd8d6', camiseta2: '#1f7c86', diseno: 7, short: '#2f5c68', disenoShort: 1, zapatilla2: '#dcdcda', calceta2: B, munequera: '#23232c', munequera2: '#23232c', peinado: 'rizado', gorro: undefined, vincha: undefined },
  jugador32: { pelo: '#b0905e', camiseta: '#cde63a', camiseta2: '#2b2c30', diseno: 7, short: B, short2: '#2b2c30', disenoShort: 2, zapatilla2: '#26272b', calceta2: B, munequera: B, munequera2: '', vincha: B, nudo: true, cola: 'mono', peinado: 'medio', gorro: undefined },
};
export const INSCRITOS: Ficha[] = FILAS.map((f, i) => {
  const [id, nombre, pais, zurdo, reves, cm, , ace, df, p1, g1, g2, , arcilla, , , ar] = f, r = rasgos(id, cara(id))!, n = notas(f), u = (x: number, a: number, k: number) => Math.min(1, Math.max(0.15, a + (x - 60) * k)), tela = TELAS[(i * 5) % 8], osc = i % 3 ? '#1b2233' : B;
  JUEGO[id] = { ...(ar.includes('T') ? { dejada: 1.6, angulo: 1.3 } : {}), ...(ar.includes('V') ? { saqueRed: 0.1, sube: 0.12 } : {}), ...(ar.includes('D') ? { invierte: 0.7 } : {}), ...(arcilla > 4 ? { atras: 1.3, alto: 1.4 } : {}) };
  const x = j([id, nombre, pais, zurdo, reves, cm, 0, ace, df, p1, g1, g2], [u(Math.max(n.derecha, n.saque), 0.52, 0.0125), Math.min(0.9, 0.58 + Math.max(0, arcilla) * 0.02), u((n.reves + n.resto) / 2, 0.52, 0.012), u(n.volea, 0.25, 0.018), u(n.slice, 0.15, 0.012), u(n.piernas, 0.55, 0.012)], [...ar].map((k) => DE_ARMA[k]),
    { piel: tono(r.piel), pelo: r.pelo, peinado: 'medio', cara: r.cara, camiseta: tela, camiseta2: osc === B ? '#1b2233' : B, short: osc, diseno: i % 5, munequera: B, zapatilla2: tela, raqueta: TELAS[(i * 3 + 1) % 8], ...(r.cabeza === 'g' || r.cabeza === 'a' ? { gorro: B, gorroAtras: r.cabeza === 'a' } : r.cabeza === 'v' ? { vincha: B } : {}), ...ROPA[id] });
  return x;
});
export const partir = (s: string): [string, string] => { const c = CORTO[s], p = s.split(' '); return c ? [s.replace(s.includes(c) ? c : c.split(' ').at(-1)!, '').trim(), c] : p.length === 1 || /^Jugador \d+$/.test(s) ? ['', s] : [p[0], p.slice(1).join(' ')]; };
const TODOS = new Map([...JUGADORES, ...INVENTADOS, ...INSCRITOS].map((x) => [x.id, x]));
export const ficha = (id: string) => TODOS.get(id) ?? JUGADORES[0];
