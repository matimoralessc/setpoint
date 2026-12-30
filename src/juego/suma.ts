export const CUENTAN = 18;
export const sumar = (l: number[], finales = 0, ajuste = 0) => l.sort((a, b) => b - a).slice(0, CUENTAN).reduce((s, x) => s + x, 0) + finales + ajuste;
