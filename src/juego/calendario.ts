import type { Superficie } from '../sim/pelota';

export type Menor = 'challenger' | 'futuro';
export type Categoria = 'slam' | 'mil' | 'quinientos' | 'doscientos' | 'finales' | Menor;
export interface Torneo { id: string; nombre: string; lugar: string; pais: string; mes: string; sem: number; dura: number; cat: Categoria; sup: Superficie; tam: number; estadio?: string; vel?: number }
export const CATEGORIA: Record<Categoria, string> = { slam: 'Grand Slam', mil: 'Masters 1000', quinientos: 'ATP 500', doscientos: 'ATP 250', finales: 'Finales', challenger: 'Challenger', futuro: 'Futuro' };
const TABLA: Record<string, number[]> = {
  slam: [2000, 1300, 800, 400, 200, 100, 50, 10], mil: [1000, 650, 400, 200, 100, 50, 30, 10], mil56: [1000, 650, 400, 200, 100, 50, 10], quinientos: [500, 330, 200, 100, 50, 0],
  doscientos: [250, 165, 100, 50, 25, 0], doscientos48: [250, 165, 100, 50, 25, 13, 0], finales: [1500, 1000, 600, 200], challenger: [100, 50, 25, 14, 7], futuro: [25, 14, 7, 3],
};
export const tablaDe = (x: Pick<Torneo, 'cat' | 'tam'>) => TABLA[x.cat + x.tam] ?? TABLA[x.cat];
export const EXTRA = (x: Pick<Torneo, 'cat' | 'tam'>) => ({ slam: 30, mil: x.tam === 56 ? 30 : 20, quinientos: 25, doscientos: x.tam === 48 ? 8 : 13 } as Record<string, number>)[x.cat] ?? 0;
export const PUNTOS = (x: Pick<Torneo, 'cat' | 'tam'>) => tablaDe(x)[0];
const LARGOS = ['australia', 'indianwells', 'miami', 'madrid', 'roma', 'rolandgarros', 'wimbledon', 'usopen', 'shanghai', 'canada'], TAM: Record<string, number> = { slam: 128, mil: 96, quinientos: 32, doscientos: 28, finales: 8, brisbane: 32, winston: 48, montecarlo: 56, paris: 56 };
const t = (id: string, nombre: string, lugar: string, pais: string, sem: number, mes: string, cat: Categoria, sup: Superficie, estadio?: string, vel?: number): Torneo => ({ id, nombre, lugar, pais, mes, sem, dura: LARGOS.includes(id) ? 2 : 1, cat, sup, tam: TAM[id] ?? TAM[cat], estadio, vel });
export const CALENDARIO: Torneo[] = [
  t('brisbane', 'Brisbane', 'Australia', 'AUS', 1, 'enero', 'doscientos', 'dura'),
  t('hongkong', 'Hong Kong', 'China', 'HKG', 1, 'enero', 'doscientos', 'dura'),
  t('adelaida', 'Adelaida', 'Australia', 'AUS', 2, 'enero', 'doscientos', 'dura'),
  t('auckland', 'Auckland', 'Nueva Zelanda', 'NZL', 2, 'enero', 'doscientos', 'dura'),
  t('australia', 'Abierto de Australia', 'Melbourne', 'AUS', 3, 'enero', 'slam', 'dura', 'Estadio de Melbourne', 1.02),
  t('montpellier', 'Montpellier', 'Francia', 'FRA', 5, 'febrero', 'doscientos', 'dura', undefined, 1.02),
  t('roterdam', 'Róterdam', 'Países Bajos', 'NED', 6, 'febrero', 'quinientos', 'dura'),
  t('dallas', 'Dallas', 'Estados Unidos', 'USA', 6, 'febrero', 'quinientos', 'dura', undefined, 1.02),
  t('buenosaires', 'Buenos Aires', 'Argentina', 'ARG', 6, 'febrero', 'doscientos', 'arcilla'),
  t('rio', 'Río de Janeiro', 'Brasil', 'BRA', 7, 'febrero', 'quinientos', 'arcilla'),
  t('doha', 'Doha', 'Catar', 'QAT', 7, 'febrero', 'quinientos', 'dura'),
  t('delray', 'Delray Beach', 'Estados Unidos', 'USA', 7, 'febrero', 'doscientos', 'dura'),
  t('dubai', 'Dubái', 'Emiratos Árabes', 'UAE', 8, 'febrero', 'quinientos', 'dura'),
  t('acapulco', 'Acapulco', 'México', 'MEX', 8, 'febrero', 'quinientos', 'dura'),
  t('santiago', 'Santiago', 'Chile', 'CHI', 8, 'febrero', 'doscientos', 'arcilla'),
  t('indianwells', 'Indian Wells', 'Estados Unidos', 'USA', 9, 'marzo', 'mil', 'dura', 'Stadium 1', 0.98),
  t('miami', 'Miami', 'Estados Unidos', 'USA', 11, 'marzo', 'mil', 'dura', 'Hard Rock Stadium', 0.98),
  t('houston', 'Houston', 'Estados Unidos', 'USA', 13, 'abril', 'doscientos', 'arcilla'),
  t('bucarest', 'Bucarest', 'Rumania', 'ROU', 13, 'abril', 'doscientos', 'arcilla'),
  t('marrakech', 'Marrakech', 'Marruecos', 'MAR', 13, 'abril', 'doscientos', 'arcilla'),
  t('montecarlo', 'Montecarlo', 'Mónaco', 'MON', 14, 'abril', 'mil', 'arcilla', 'Court Rainier III', 0.98),
  t('barcelona', 'Barcelona', 'España', 'ESP', 15, 'abril', 'quinientos', 'arcilla', 'Pista central de Barcelona'),
  t('munich', 'Múnich', 'Alemania', 'GER', 15, 'abril', 'quinientos', 'arcilla'),
  t('madrid', 'Madrid', 'España', 'ESP', 16, 'abril', 'mil', 'arcilla', 'Estadio de Madrid', 1.05),
  t('roma', 'Roma', 'Italia', 'ITA', 18, 'mayo', 'mil', 'arcilla', 'Campo Centrale', 0.97),
  t('hamburgo', 'Hamburgo', 'Alemania', 'GER', 20, 'mayo', 'quinientos', 'arcilla'),
  t('ginebra', 'Ginebra', 'Suiza', 'SUI', 20, 'mayo', 'doscientos', 'arcilla'),
  t('rolandgarros', 'Roland Garros', 'París', 'FRA', 21, 'mayo', 'slam', 'arcilla', 'Estadio de París'),
  t('stuttgart', 'Stuttgart', 'Alemania', 'GER', 23, 'junio', 'doscientos', 'pasto'),
  t('hertogenbosch', 'Hertogenbosch', 'Países Bajos', 'NED', 23, 'junio', 'doscientos', 'pasto'),
  t('queens', "Queen's", 'Londres', 'GBR', 24, 'junio', 'quinientos', 'pasto'),
  t('halle', 'Halle', 'Alemania', 'GER', 24, 'junio', 'quinientos', 'pasto'),
  t('mallorca', 'Mallorca', 'España', 'ESP', 25, 'junio', 'doscientos', 'pasto'),
  t('eastbourne', 'Eastbourne', 'Reino Unido', 'GBR', 25, 'junio', 'doscientos', 'pasto'),
  t('wimbledon', 'Wimbledon', 'Londres', 'GBR', 26, 'julio', 'slam', 'pasto', 'Centre Court'),
  t('gstaad', 'Gstaad', 'Suiza', 'SUI', 28, 'julio', 'doscientos', 'arcilla', undefined, 1.04),
  t('bastad', 'Båstad', 'Suecia', 'SWE', 28, 'julio', 'doscientos', 'arcilla'),
  t('umag', 'Umag', 'Croacia', 'CRO', 28, 'julio', 'doscientos', 'arcilla'),
  t('kitzbuhel', 'Kitzbühel', 'Austria', 'AUT', 29, 'julio', 'doscientos', 'arcilla', undefined, 1.03),
  t('estoril', 'Estoril', 'Portugal', 'POR', 29, 'julio', 'doscientos', 'arcilla'),
  t('washington', 'Washington', 'Estados Unidos', 'USA', 30, 'julio', 'quinientos', 'dura'),
  t('loscabos', 'Los Cabos', 'México', 'MEX', 30, 'julio', 'doscientos', 'dura'),
  t('canada', 'Canadá', 'Montreal', 'CAN', 31, 'agosto', 'mil', 'dura', 'Stade IGA'),
  t('cincinnati', 'Cincinnati', 'Estados Unidos', 'USA', 33, 'agosto', 'mil', 'dura', 'Center Court'),
  t('winston', 'Winston-Salem', 'Estados Unidos', 'USA', 34, 'agosto', 'doscientos', 'dura'),
  t('usopen', 'US Open', 'Nueva York', 'USA', 35, 'septiembre', 'slam', 'dura', 'Estadio de Nueva York', 0.99),
  t('chengdu', 'Chengdú', 'China', 'CHN', 38, 'septiembre', 'doscientos', 'dura'),
  t('hangzhou', 'Hangzhou', 'China', 'CHN', 38, 'septiembre', 'doscientos', 'dura'),
  t('tokio', 'Tokio', 'Japón', 'JPN', 39, 'octubre', 'quinientos', 'dura'),
  t('pekin', 'Pekín', 'China', 'CHN', 39, 'octubre', 'quinientos', 'dura'),
  t('shanghai', 'Shanghái', 'China', 'CHN', 40, 'octubre', 'mil', 'dura', 'Qizhong Arena', 1.02),
  t('estocolmo', 'Estocolmo', 'Suecia', 'SWE', 42, 'octubre', 'doscientos', 'dura', undefined, 1.02),
  t('lyon', 'Lyon', 'Francia', 'FRA', 42, 'octubre', 'doscientos', 'dura', undefined, 1.02),
  t('almaty', 'Almaty', 'Kazajistán', 'KAZ', 42, 'octubre', 'doscientos', 'dura', undefined, 1.02),
  t('viena', 'Viena', 'Austria', 'AUT', 43, 'octubre', 'quinientos', 'dura', undefined, 1.02),
  t('basilea', 'Basilea', 'Suiza', 'SUI', 43, 'octubre', 'quinientos', 'dura', undefined, 1.02),
  t('paris', 'París', 'Francia', 'FRA', 44, 'noviembre', 'mil', 'dura', 'La Défense Arena', 1.05),
  t('bruselas', 'Bruselas', 'Bélgica', 'BEL', 45, 'noviembre', 'doscientos', 'dura', undefined, 1.02),
  t('finales', 'Finales ATP', 'Turín', 'ITA', 46, 'noviembre', 'finales', 'dura', 'Inalpi Arena', 1.04),
];
export const COPA: Torneo = { id: 'paises', nombre: 'Copa Davis', lugar: '', pais: '', mes: 'noviembre', sem: 47, dura: 1, cat: 'finales', sup: 'dura', tam: 8 };
export const POR: Record<string, Torneo> = Object.fromEntries(CALENDARIO.map((x) => [x.id, x]));
export const SEMANAS: Torneo[][] = [...new Set(CALENDARIO.map((x) => x.sem))].map((s) => CALENDARIO.filter((x) => x.sem === s));
/** Donde recibe cada pais en la Copa: su torneo en ese piso, o nada si no tiene. */
export const casaDe = (pais: string, sup: Superficie) => CALENDARIO.filter((x) => x.pais === pais && x.sup === sup).sort((a, b) => Math.abs(AFORO[a.id][0] - 8000) - Math.abs(AFORO[b.id][0] - 8000))[0];
export const ciudadDe = (x: Torneo) => (x.cat === 'slam' || ['queens', 'canada', 'finales'].includes(x.id) ? x.lugar : x.nombre);
export const turnoDe = (id: string) => SEMANAS.findIndex((s) => s.some((x) => x.id === id));
export const CERCA = ['Burnie', 'Numea', 'Canberra', 'Tenerife', 'Amberes', 'Concepción', 'Temuco', 'Phoenix', 'Monterrey', 'Nápoles', 'Niza', 'Tarragona', 'Valencia', 'Perugia', 'Burdeos', 'Oeiras', 'Heilbronn', 'Nottingham', 'Ilkley', 'Surbiton', 'Salzburgo', 'Zug', 'Lexington', 'Granby', 'Vancouver', 'Como', 'Génova', 'Sevilla', 'Busan', 'Shenzhen', 'Antofagasta', 'Lima', 'Bratislava', 'Montevideo', 'Villa María'];
export const SLAMS = ['australia', 'rolandgarros', 'wimbledon', 'usopen'], MILES = CALENDARIO.filter((x) => x.cat === 'mil').map((x) => x.id);
/** Los que se juegan bajo techo. */
export const TECHADOS = ['montpellier', 'roterdam', 'dallas', 'estocolmo', 'lyon', 'almaty', 'viena', 'basilea', 'paris', 'bruselas', 'finales', 'paises'];
/** Cuanta gente cabe, mas o menos, en cada cancha con estadio, de la central hacia abajo. Las que siguen son las numeradas. */
export const AFORO: Record<string, number[]> = {
  brisbane: [5500], hongkong: [3600], adelaida: [6000], auckland: [3500], australia: [15000, 10000, 7500], montpellier: [7500], roterdam: [10500], dallas: [6000], buenosaires: [5500], rio: [6200], doha: [7000], delray: [8200], dubai: [5000], acapulco: [10000], santiago: [5300],
  indianwells: [16100, 8000], miami: [13800, 5000], houston: [3000], bucarest: [5000], marrakech: [3500], montecarlo: [10200, 2000], barcelona: [7800], munich: [6500], madrid: [12400, 2900], roma: [10400, 7000], hamburgo: [10000], ginebra: [3700], rolandgarros: [15000, 10000, 5000],
  stuttgart: [6500], hertogenbosch: [5000], queens: [10000], halle: [11500], mallorca: [4000], eastbourne: [8000], wimbledon: [15000, 12300, 4000], gstaad: [4500], bastad: [4300], umag: [4000], kitzbuhel: [5400], estoril: [3500],
  washington: [7500], loscabos: [3500], canada: [11700, 4300], cincinnati: [12000, 5000], winston: [3500], usopen: [23800, 14000, 8100], chengdu: [6000], hangzhou: [8000], tokio: [10000], pekin: [15000, 10000], shanghai: [15000, 5000],
  estocolmo: [5000], lyon: [11000], almaty: [5900], viena: [9000], basilea: [9000], paris: [17500, 4000], bruselas: [12000], finales: [13500], paises: [11000],
};
export const VIENTO: Record<string, number> = { indianwells: 4.5, miami: 4, usopen: 3.5, australia: 3, santiago: 3, loscabos: 3, eastbourne: 4.5, estoril: 4 };
