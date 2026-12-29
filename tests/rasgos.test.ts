// Cada uno de los 104 inscritos tiene su propio aspecto, puesto a mano, y las caras quedan dentro de lo posible.
import { expect, it } from 'vitest';
import { INSCRITOS } from '../src/juego/jugadores';
import { ASPECTO } from '../src/juego/rasgos';
it('los 104 tienen aspecto propio y ninguno es igual a otro', () => {
  const ids = Object.keys(ASPECTO); expect(ids.length).toBeGreaterThanOrEqual(104);
  const usados = (INSCRITOS as any[]).map((f) => f.id); for (const id of usados) expect(ASPECTO[id], id).toBeTruthy();
  const vistos = new Map<string, string>(); for (const id of ids) { const k = JSON.stringify(ASPECTO[id]); expect(vistos.get(k), `${id} igual a ${vistos.get(k)}`).toBeUndefined(); vistos.set(k, id); }
});
it('Struff es castano y Nakashima tiene el pelo negro y los ojos rasgados', () => {
  const luz = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
  const f = (id: string) => (INSCRITOS as any[]).find((x) => x.id === id); expect(luz(f('struff').pelo)).toBeLessThan(0.35); expect(luz(f('nakashima').pelo)).toBeLessThan(0.15); expect(ASPECTO.nakashima[5].toLowerCase()).toContain('rasgado');
});
