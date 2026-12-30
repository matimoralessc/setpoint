export type Ramo = 'ropa' | 'raqueta' | 'marca';
export const RAMO: Record<Ramo, string> = { ropa: 'Ropa', raqueta: 'Raqueta', marca: 'Marca' };
type Meta = { tipo: 'puesto' | 'titulos' | 'torneos'; n: number };
export interface Contrato { ramo: Ramo; marca: string; semana: number; bono: number; meta: Meta; ano: number }
const MARCAS: Record<Ramo, string[]> = { ropa: ['Veltrax', 'Andesur', 'Tairiku', 'Norrvik'], raqueta: ['Korvanta', 'Névora', 'Brisalto', 'Orvélis'], marca: ['Banco Névora', 'Relojes Orvélis', 'Vuela Tramontana', 'Café Quillay'] }, REPARTE: Record<Ramo, number> = { ropa: 0.45, raqueta: 0.25, marca: 0.3 };
export const anual = (puesto: number, edad: number) => (14e6 / Math.max(1, puesto) ** 1.15) * (edad < 23 ? 1.35 : edad > 32 ? 0.8 : 1);
export const metaTexto = (m: Meta) => (m.tipo === 'puesto' ? `Terminar el año entre los ${m.n} primeros` : m.tipo === 'titulos' ? (m.n > 1 ? `Ganar ${m.n} títulos en el año` : 'Ganar un título en el año') : `Jugar ${m.n} torneos en el año`);
const redondo = (n: number) => (n < 12 ? Math.max(1, Math.round(n)) : n < 60 ? Math.round(n / 5) * 5 : n < 300 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50), plata = (n: number) => { const k = n < 1000 ? 10 : n < 10000 ? 100 : 1000; return Math.max(10, Math.round(n / k) * k); };
export function ofertas(ramo: Ramo, puesto: number, edad: number, ano: number, azar: () => number, fama = 1): Contrato[] {
  const base = (anual(puesto, edad) * REPARTE[ramo] * fama) / 52, m = [...MARCAS[ramo]].sort(() => azar() - 0.5); if (puesto > 1200) return [];
  const segura: Meta = azar() < 0.5 ? { tipo: 'torneos', n: 18 } : { tipo: 'puesto', n: redondo(puesto * 1.15) }, dura: Meta = azar() < 0.45 ? { tipo: 'titulos', n: puesto <= 5 ? 3 : 1 } : { tipo: 'puesto', n: redondo(puesto * 0.62) };
  return [{ ramo, marca: m[0], semana: plata(base * (0.8 + azar() * 0.15)), bono: plata(base * 6), meta: segura, ano }, { ramo, marca: m[1], semana: plata(base * (1.05 + azar() * 0.2)), bono: plata(base * 18), meta: dura, ano }];
}
export const cumplio = (m: Meta, puesto: number, titulos: number, torneos: number) => (m.tipo === 'puesto' ? puesto <= m.n : m.tipo === 'titulos' ? titulos >= m.n : torneos >= m.n);
