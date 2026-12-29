import type { Ficha } from './jugadores';
/** Ropa y raqueta que se eligen. Las marcas son inventadas. */
export interface Marco { fuerza: number; error: number; efecto: number; volea: number }
export const ROPA: { id: string; nombre: string; c?: { camiseta: string; camiseta2: string; short: string; toque: string } }[] = [
  { id: 'propia', nombre: 'La suya' },
  { id: 'noche', nombre: 'Noche', c: { camiseta: '#14224a', camiseta2: '#d9f032', short: '#0c1734', toque: '#d9f032' } },
  { id: 'coral', nombre: 'Coral', c: { camiseta: '#f0644a', camiseta2: '#ffd9c7', short: '#3a1f3d', toque: '#ffd9c7' } },
  { id: 'menta', nombre: 'Menta', c: { camiseta: '#8fe0c0', camiseta2: '#0f4a4a', short: '#0f4a4a', toque: '#f5f5f3' } },
  { id: 'roja', nombre: 'Roja', c: { camiseta: '#c9202e', camiseta2: '#f5f5f3', short: '#1b2a63', toque: '#f5f5f3' } },
  { id: 'blanca', nombre: 'Blanca', c: { camiseta: '#f5f5f3', camiseta2: '#dfe3ea', short: '#f5f5f3', toque: '#f5f5f3' } },
  { id: 'negra', nombre: 'Negra', c: { camiseta: '#1b1c20', camiseta2: '#e0457b', short: '#1b1c20', toque: '#e0457b' } },
];
export const RAQUETA: { id: string; nombre: string; texto: string; color?: string; m?: Marco }[] = [
  { id: 'propia', nombre: 'La suya', texto: 'Pareja en todo' },
  { id: 'fuerza', nombre: 'Korvanta Trueno', texto: 'Más fuerza, menos control', color: '#e2571e', m: { fuerza: 1.035, error: 1.1, efecto: 1, volea: 1 } },
  { id: 'control', nombre: 'Névora Línea', texto: 'Más control, menos fuerza', color: '#1f6fd1', m: { fuerza: 0.97, error: 0.91, efecto: 1, volea: 1 } },
  { id: 'efecto', nombre: 'Orvélis Giro', texto: 'Más efecto, plano más débil', color: '#b8d820', m: { fuerza: 0.985, error: 1, efecto: 1.14, volea: 1 } },
  { id: 'red', nombre: 'Brisalto Pluma', texto: 'Mejor en la red, menos fuerza', color: '#eceff2', m: { fuerza: 0.98, error: 1, efecto: 1, volea: 0.85 } },
];
export function equipar(f: Ficha, ropa: string, raqueta: string): Ficha {
  const c = ROPA.find((x) => x.id === ropa)?.c, q = RAQUETA.find((x) => x.id === raqueta); if (!c && !q?.m) return f;
  return { ...f, ...(c ? { camiseta: c.camiseta, camiseta2: c.camiseta2, camiseta3: c.camiseta2, cuello: c.camiseta2, short: c.short, short2: c.toque, zapatilla2: c.toque, munequera: c.toque, ...(f.vincha ? { vincha: c.toque } : {}), ...(f.gorro ? { gorro: c.camiseta } : {}) } : {}), ...(q?.m ? { raqueta: q.color!, marco: q.m } : {}) };
}
