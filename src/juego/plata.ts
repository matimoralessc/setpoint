import type { Torneo } from './calendario';

export type Zona = 'S' | 'N' | 'E' | 'A' | 'O';
const PAISES: Record<Zona, string> = { S: 'ARG BRA CHI COL PAR PER URU', N: 'USA CAN MEX', E: '', A: 'CHN HKG JPN KAZ QAT UAE', O: 'AUS NZL' };
export const zonaDe = (pais: string): Zona => (Object.keys(PAISES) as Zona[]).find((z) => PAISES[z].split(' ').includes(pais)) ?? 'E';
export const CIUDADES: Record<Zona, string[]> = {
  S: ['Temuco', 'Concepción', 'Santa Cruz', 'Montevideo', 'Rosario', 'Lima', 'Bogotá', 'Asunción', 'Villa María', 'Campinas', 'Guayaquil', 'Antofagasta', 'Tucumán', 'Florianópolis', 'Cali', 'Viña del Mar'],
  N: ['Phoenix', 'Monterrey', 'Tallahassee', 'Charlottesville', 'Granby', 'Lexington', 'Vancouver', 'Tulsa', 'Cary', 'Harlingen', 'Cancún', 'Champaign'],
  E: ['Tenerife', 'Nápoles', 'Girona', 'Perugia', 'Burdeos', 'Oeiras', 'Heilbronn', 'Nottingham', 'Ilkley', 'Salzburgo', 'Zug', 'Como', 'Génova', 'Sevilla', 'Bratislava', 'Amberes'],
  A: ['Busan', 'Shenzhen', 'Bengaluru', 'Manama', 'Chennai', 'Yokkaichi', 'Seúl', 'Bangkok', 'Kobe', 'Taipéi'], O: ['Burnie', 'Canberra', 'Numea', 'Traralgon', 'Launceston', 'Playford'],
};
const PREMIO: Record<string, number[]> = {
  australia: [2780, 1440, 838, 503, 322, 220, 151, 100.5], rolandgarros: [3276, 1638, 878, 550, 333, 219, 152, 101.8], wimbledon: [4788, 2394, 1197, 638, 399, 246, 168, 106.4], usopen: [5500, 2800, 1450, 780, 480, 290, 190, 140],
  mil: [1151.38, 612.34, 340.19, 193.645, 105.72, 61.865, 36.11, 24.335], mil56: [1137.7, 621.3, 339.7, 185.3, 99.1, 53.2, 29.5], quinientos: [637.99, 340.3, 176.49, 92.18, 48.56, 26.59], doscientos: [106.46, 62.115, 36.52, 21.155, 12.285, 7.51, 4.9],
  challenger: [26.5, 15.6, 9.25, 5.4, 1.9], futuro: [4.612, 2.701, 1.55, 0.495],
};
export const FINALES = { llegar: 338000, grupo: 405000, semi: 1206000, final: 2412000 };
const tabla = (x: Pick<Torneo, 'id' | 'cat' | 'tam'>) => PREMIO[x.cat === 'slam' ? x.id : x.cat + x.tam] ?? PREMIO[x.cat];
export const premio = (x: Pick<Torneo, 'id' | 'cat' | 'tam'>, faltan: number) => Math.round((tabla(x)[faltan] ?? 0) * 1000);
export const premioMinimo = (x: Pick<Torneo, 'id' | 'cat' | 'tam'>) => (x.cat === 'finales' ? FINALES.llegar : premio(x, Math.ceil(Math.log2(x.tam))));
export const premioMayor = (x: Pick<Torneo, 'id' | 'cat' | 'tam'>) => (x.cat === 'finales' ? FINALES.llegar + 3 * FINALES.grupo + FINALES.semi + FINALES.final : premio(x, 0));
const CERCA = ['SN', 'NE', 'EA', 'AO'];
export const distancia = (a: Zona, b: Zona): 0 | 1 | 2 => (a === b ? 0 : CERCA.some((q) => q.includes(a) && q.includes(b)) ? 1 : 2);
const PASAJE = [420, 1050, 1750], CANSA = [2, 5, 9];
export interface Viaje { plata: number; energia: number; gente: number }
export function viaje(x: Pick<Torneo, 'cat'>, de: Zona, a: Zona, gente: number, semanas: number, ejecutiva: boolean): Viaje {
  const d = distancia(de, a), s = Math.min(2, semanas), pasajes = PASAJE[d] * (1 + gente) * (ejecutiva ? 3 : 1), mio = x.cat === 'futuro' ? 610 : x.cat === 'challenger' ? 180 : 0, suyos = gente * 7 * (x.cat === 'slam' ? 170 : 115) * (s > 1 ? 1.6 : 1);
  return { plata: Math.round((pasajes + mio + suyos) / 10) * 10, energia: Math.round(CANSA[d] * (ejecutiva ? 0.45 : 1)), gente };
}
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export const usd = (n: number) => { const a = Math.abs(Math.round(n)), s = n < 0 && a ? '−' : ''; return a >= 1e6 ? `${s}US$\u00a0${(a / 1e6).toFixed(a < 1e7 ? 2 : 1).replace('.', ',')}\u00a0M` : `${s}US$\u00a0${miles(a)}`; };
