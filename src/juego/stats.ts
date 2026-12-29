import { otro, sumarPunto, type Fallo, type Lado, type Marcador } from '../sim/arbitro';

/** Numeros del partido de un jugador, los mismos que muestra la television. */
export interface Stats { puntos: number; aces: number; dobles: number; saques: number; primeros: number; gana1: number; gana2: number; winners: number; errores: number; quiebres: number; chances: number; red: number; redGana: number; rapido: number; metros: number; larga: number; /** Puntos ganados segun cuantos golpes tuvieron: hasta 4, de 5 a 8 y de 9 en adelante. */ cortos: number; medios: number; largos: number }
export const nuevasStats = (): Stats => ({ puntos: 0, aces: 0, dobles: 0, saques: 0, primeros: 0, gana1: 0, gana2: 0, winners: 0, errores: 0, quiebres: 0, chances: 0, red: 0, redGana: 0, rapido: 0, metros: 0, larga: 0, cortos: 0, medios: 0, largos: 0 });

const FALLA = ['Fuera', 'A la red', 'No pasó la red'];
/** Suma un punto. Se llama antes de mover el marcador. `limpio`: el ultimo golpe se pego comodo, asi que errarlo es no forzado. */
export function anotarPunto(s: [Stats, Stats], m: Marcador, f: Extract<Fallo, { tipo: 'punto' }>, d: { segundo: boolean; ultimo: Lado; golpes: number; limpio: boolean; red: [boolean, boolean] }) {
  const sa = m.sacador, re = otro(sa), g = f.para, S = s[sa]; s[g].puntos++; S.saques++;
  if (!d.segundo) { S.primeros++; if (g === sa) S.gana1++; } else if (g === sa) S.gana2++;
  if (f.motivo === 'Ace') { S.aces++; s[g].winners++; } else if (f.motivo === 'Doble falta') S.dobles++;
  else if (f.motivo === 'Winner') s[g].winners++; else if (FALLA.includes(f.motivo) && d.limpio) s[d.ultimo].errores++;
  if (!m.tiebreak && sumarPunto(structuredClone(m), re).game !== undefined) { s[re].chances++; if (g === re) s[re].quiebres++; }
  if (d.golpes > 1) for (const l of [0, 1] as Lado[]) if (d.red[l]) { s[l].red++; if (g === l) s[l].redGana++; }
  s[g][d.golpes < 5 ? 'cortos' : d.golpes < 9 ? 'medios' : 'largos']++;
  for (const x of s) x.larga = Math.max(x.larga, d.golpes);
}
const pc = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '0 %');
/** Filas de la tabla: nombre, lo que se lee de cada uno y cuanto mide la barra. */
export function tabla(s: [Stats, Stats]): { t: string; v: [string, string]; n: [number, number] }[] {
  const f = (t: string, k: (x: Stats) => number, w: (x: Stats) => string = (x) => `${k(x)}`) => ({ t, v: [w(s[0]), w(s[1])] as [string, string], n: [k(s[0]), k(s[1])] as [number, number] });
  const r = (a: number, b: number) => (b ? a / b : 0);
  return [
    f('Aces', (x) => x.aces), f('Dobles faltas', (x) => x.dobles), f('Primer saque adentro', (x) => r(x.primeros, x.saques), (x) => pc(x.primeros, x.saques)),
    f('Gana con el primero', (x) => r(x.gana1, x.primeros), (x) => pc(x.gana1, x.primeros)), f('Gana con el segundo', (x) => r(x.gana2, x.saques - x.primeros), (x) => pc(x.gana2, x.saques - x.primeros)),
    f('Saque más rápido', (x) => x.rapido, (x) => (x.rapido ? `${x.rapido} km/h` : 'Sin saques')), f('Winners', (x) => x.winners), f('Errores no forzados', (x) => x.errores),
    f('Quiebres', (x) => x.quiebres, (x) => `${x.quiebres} de ${x.chances}`), f('Puntos en la red', (x) => x.redGana, (x) => `${x.redGana} de ${x.red}`),
    f('Puntos cortos, hasta 4 golpes', (x) => x.cortos), f('Puntos medios, de 5 a 8', (x) => x.medios), f('Puntos largos, 9 o más', (x) => x.largos), f('Distancia corrida', (x) => x.metros, (x) => (x.metros > 999 ? `${(x.metros / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(x.metros)} m`)), f('Puntos ganados', (x) => x.puntos),
  ];
}
