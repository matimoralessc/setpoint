import type { Entorno } from './entorno';
import type { Tinta } from './grada';
import type { NombreForma, Techo } from './techo';

/** Un piso de graderia. f filas, s color de asiento (dos colores se mezclan), h fondo y a alto de cada fila, sube el frente hasta la primera fila y entra cuanto vuela sobre el piso de abajo. */
export interface Piso { f: number; s: string | [string, string]; h?: number; a?: number; sube?: number; entra?: number; borde?: string; palco?: { y: number; c?: string; borde?: string } }
/** Una graderia pareja en los lados l (e s o n, y 1 a 4 para esquinas sueltas). d y y son donde parte la primera fila. */
export interface Grada { l?: string; ab?: boolean; d?: number; y?: number; p: Piso[]; fondo?: Tinta; remate?: string; piso?: [canto: string, huella: string]; pasillo?: number; corona?: { y: number; c?: string; borde?: string }; alto?: number }
export interface Plano {
  forma: NombreForma; gradas: Grada[]; techos?: Techo[]; entorno: Entorno;
  torres?: { n: 4 | 6 | 8; d: number; alto: number; c?: string; incl?: number; z?: number }; pantallas?: { n: 2 | 4; d: number; y: number; w: number; h: number; mira?: number };
  /** Cancha chica: lona de este color y reja en vez de muro. */
  lona?: string; reja?: string; banderas?: { c: string[]; n: number; d: number; y: number }; vivas?: number;
  /** Penumbra de las gradas: tinte de noche o bajo techo, y techado de dia cuando el techo las tapa. */
  tinte?: string; techado?: string; vuelo?: { r: number; y: number; de?: number; mira?: number; fov?: number };
}
