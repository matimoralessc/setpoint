export const LARGO_MEDIO = 23.77 / 2;
export const ANCHO_SINGLES = 8.23 / 2;
export const ANCHO_DOBLES = 10.97 / 2;
export const LINEA_SAQUE = 6.4;
export const POSTE_X = ANCHO_DOBLES + 0.914;
export const RED_CENTRO = 0.914;
export const RED_POSTE = 1.07;
export const RADIO_PELOTA = 0.0335;

export function alturaRed(x: number): number | undefined {
  const t = Math.abs(x) / POSTE_X;
  return t > 1 ? undefined : RED_CENTRO + (RED_POSTE - RED_CENTRO) * t;
}
