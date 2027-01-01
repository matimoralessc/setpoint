export type Animo = 'bien' | 'normal' | 'mal';
type Par = [forma: string, color?: string, otro?: string];
export interface Personaje {
  nombre: string; hace: string; edad?: number; fondo: string; cabeza: keyof typeof CABEZA; piel: string;
  pelo?: Par; cejas?: Par; ojos?: Par; nariz?: string; boca?: Par; barba?: Par; lentes?: Par; gorro?: Par; aros?: Par; ropa: Par; lleva?: string[];
  /** Grados que ladea la cabeza. */ ladea?: number; /** Cara que pone cuando anda mal. */ mal?: 'pena' | 'serio';
  /** Para quien no es una persona: sus propias piezas, con los colores de la ropa. */ bicho?: Record<Animo | 'antes' | 'despues', string>;
}

/* Cada pieza es un texto: letra del color, grosor si es una línea, y el camino. Se separan con ";". En el pelo, lo que va antes de "/" queda detrás de la cabeza.
   Los caminos se dibujan sobre una cabeza tipo (37 de ancho, ojos en 43.5, mentón en 67) y se acomodan solos a la de cada persona. "~" repite en espejo, O es un óvalo y N una fila de rulos.
   Si una pieza pide un color que la persona no tiene (las canas, por ejemplo), no se dibuja. */
interface Plano { f(x: number, y: number): [number, number]; a: number; b: number }
type Trozo = string | number;
const red = (v: number, p = 10) => Math.round(v * p) / p + 0;
/** Escribe el camino gastando lo menos posible: no repite letras ni separa de más. */
function escribe(t: Trozo[]) {
  let s = '', letra = '', p = 0;
  for (const x of t) {
    if (typeof x === 'number') { const n = String(x).replace(/^(-?)0\./, '$1.'); s += (p && n[0] !== '-' && !(n[0] === '.' && p > 1) ? ' ' : '') + n; p = n.includes('.') ? 2 : 1; }
    else if (x.length > 1) { s += ' ' + x; p = 0; } else if (x !== letra) { s += letra = x; p = 0; }
  }
  return s;
}
function camino(d: string, P: Plano, fino = 10, m = 0): string {
  if (d[0] === '~') return camino(d.slice(1), P, fino) + camino(d.slice(1), P, fino, 1);
  let x = 0, y = 0, X = 0, Y = 0; const t: Trozo[] = [];
  const va = (c: string, v: number[]) => {
    const r = v.map((_, i) => { const p = P.f(m ? 96 - v[i & ~1] : v[i & ~1], v[i | 1]); return i % 2 ? red(p[1] - Y, fino) : red(p[0] - X, fino); }), l = c === 'l';
    if (l && !r[0] && !r[1]) r[0] = 0.1;
    if (l && !r[1]) t.push('h', r[0]); else if (l && !r[0]) t.push('v', r[1]); else t.push(...(c ? [c] : []), ...r);
    X = red(X + r.at(-2)!); Y = red(Y + r.at(-1)!); [x, y] = v.slice(-2);
  };
  const arco = (a: number, b: number, l: number, g: number, u: number, w: number) => { t.push('a', red(a * P.a, 2), red(b * P.b, 2), `0 ${l}${g ^ m}`); va('', [u, w]); };
  for (const [, c, r] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const v = (r.match(/-?[\d.]+/g) ?? []).map(Number);
    if (c === 'Z') t.push('z');
    else if (c === 'M') { X = Y = 0; va('M', v); }
    else if (c === 'O') { X = Y = 0; va('M', [v[0] - v[2], v[1]]); t.push('a', red(v[2] * P.a, 2), red(v[3] * P.b, 2), `0 1${1 ^ m}`, 0, 0.1, 'z'); }
    else if (c === 'N') for (let i = 0; i < v.length; i += 2) { const q = Math.hypot(v[i] - x, v[i + 1] - y) * 0.56; arco(q, q, 0, 1, v[i], v[i + 1]); }
    else if (c === 'A') arco(v[0], v[1], v[3], v[4], v[5], v[6]);
    else if (c === 'H') va('l', [v[0], y]); else if (c === 'V') va('l', [x, v[0]]);
    else for (let i = 0, k = c === 'C' ? 6 : c === 'Q' ? 4 : 2; i < v.length; i += k) va(c.toLowerCase(), v.slice(i, i + k));
  }
  return escribe(t);
}
const mezcla = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** ancho, coronilla, mentón, media quijada, medio mentón, medio cuello, medio hombro, altura de los ojos. */
const CABEZA = {
  ovalada: [1, 19, 67, 15, 8, 8.4, 34, 43.5], redonda: [1.09, 20, 66.5, 17, 11.5, 9.6, 37, 43.5], cuadrada: [1.03, 19, 68, 17.4, 13.4, 11.4, 40, 43.5], larga: [0.95, 17, 70, 15.8, 10.4, 8.8, 36, 43.5], fina: [0.98, 19, 66.5, 14, 6, 7.2, 30, 43.5],
  ancha: [1.1, 20, 68.5, 19.2, 14.5, 11.8, 42, 43.5], corazon: [1.03, 19, 66, 13.4, 4.6, 7.4, 31, 43.5], pera: [1.02, 19, 68.5, 18.6, 12, 9.6, 37, 43.5], nino: [1.07, 22, 65.5, 16.4, 9, 6.4, 25, 46.8],
} satisfies Record<string, number[]>;

const FADE = '~nM66.6 45C68 39 68.2 33 66.4 27L61.4 28.6C64.4 33.6 65.2 38 65 44Z;', PEINA = 's1.2M36 26C37 20.6 41 16.4 46 14.6M43.6 22.4C45 18.6 48.4 16 52.4 15M51.6 22.4C53.6 19.4 56.6 18 60 18';
const PELO: Record<string, string> = {
  pelado: '/v2M37 26C39 23.4 42 21.8 45 21.4',
  calvo: '/~cM65.6 48N71.2 42.8 71 35.8 66.8 30.8C66.4 34 66 38 65.4 41Z;v2M37 26C39 23.4 42 21.8 45 21.4',
  rulos: '/cM28.5 47N25.5 41 24.8 33.6 28 26 33.6 19.8 40.6 15.4 48.6 14 56.6 15 63.4 19.4 68.4 25.6 71.2 33.4 70.6 41 67.6 47L65.4 45C66 37 63 30.6 57 28C52 26.4 50 29 48 29.4C46 29 43 26.4 39 28C33 30.6 30.2 37 30.6 45Z;~dM71.8 33N71.3 41.2 67.8 47.6L65.4 45C65.7 41 65.4 37.4 64 34.4C66 36 69 35.6 71.8 33Z;l1.6M34 25A7 7 0 0 1 38 21M44 19A7 7 0 0 1 50 18.6M57 20.4A7 7 0 0 1 61.6 23.6',
  entradas: '/cM29.4 47C26.4 40 26.4 28 31 21.6C35 15.6 41 13.8 48 13.8C56 13.8 62 16 65.8 22C69.6 28 69.4 40 66.6 47L65 44.6C65.4 39 64.6 35 62.8 31.4C61.4 28.4 60.6 26 58.8 23.6C55 27.2 50.4 28.2 46 27.4C42 26.8 39.6 25.4 37.4 23.4C35.6 26 35 28.6 33.4 31.4C31.4 35 30.6 39 31 44.6Z;~dM66.6 47C68.6 42 69 35.4 68 29.4L63.4 32.7C64.8 36 65.3 39.6 65 44.6Z;l1.6M38 19.6C42 17.4 49 16.6 55 18.4',
  ondas: 'sM21 70C16 64 21.5 58 19 51C16.5 43 21 37 21.5 30C22.5 16 35 9.5 48 9.5C62 9.5 74 16 75 31C75.5 39 80 45 77.5 53C75.5 59 80.5 65 75.5 71C70 79 60 78 56 74H40C36 78 26 78 21 70Z/cM39 13C55 7.5 71.5 16 72 36C72.4 44 74 51 70.5 59C66 55 64.8 48 65 43C65 36 60 31 53 29C46 27 41 23 39 13ZM42.5 11.5C31 13 24 25 24 37C24 45 22 52 25.5 59.5C30.6 56 31.6 50 31 44C30.6 36 36 29.5 41 23.5Z;l1.6M46 15.5C57 14.5 66 21 67.6 32M34 21C30 25 28 31 27.6 37',
  lado: '/cM28.6 46.6C25.4 31 31 13.4 47.6 13C62.6 12.6 70.8 26 67.6 46.6L65.4 45C65.8 38.5 64.8 34.5 62 31.4C54 33.4 43.6 31 38 25.6C36 30 31.6 33 31 45Z;s1.3M38 25.6C38 21.6 39.6 18.4 42.4 16;l1.6M48 17C54.4 17.4 60 20.6 63.2 25.6',
  afro: '/cM29.6 44N25.6 37.4 26.6 29.4 31.4 22.4 39 17.4 48 15.4 57 17.4 64.6 22.4 69.4 29.4 70.4 37.4 66.4 44L66 39.6C65.6 35.6 64 32.6 61 30.4N54.8 27.8 48 27 41.2 27.8 35 30.4C32 32.6 30.4 35.6 30 39.6Z;l1.6M33.6 25.8A10 10 0 0 1 38.4 21.6M45 19.4A10 10 0 0 1 51 19.4',
  colaAlta: 'cM50 17C51 5 66 1.5 74.5 11C84 22 79.5 38 85 53C77 56 70.5 48.5 70.5 38C70.5 28 66 20 58 19Z;l1.6M62 9C72 12 74 24 75 34/cM28.6 44C26.5 28 33 14.8 48 14.8C63 14.8 69.5 28 67.4 44C66.5 35 62.6 28 56 25.8C50.5 24.2 45.5 24.2 40 25.8C33.4 28 29.6 35 28.6 44Z;l1.6M37 21C40 18.6 44 17.6 48 17.6',
  cepillo: `/${FADE}cM30 31.6C27.6 25 27.6 17 30.4 13.6C36 11.6 60 11.6 65.6 13.6C68.4 17 68.4 25 66 31.6C63 27.6 58 26.4 48 26.4C38 26.4 33 27.6 30 31.6Z;s1.3M36 21.4V25.4M42 20.4V24.4M48 20V24M54 20.4V24.4M60 21.4V25.4;l1.6M35 16C40 15 46 14.8 52 15`,
  trenzas: '/cM29.4 50C27.4 44 27.4 37 28.8 32H67.2C68.6 37 68.6 44 66.6 50L65 45C65.2 41 64.6 38 63 35.4H33C31.4 38 30.8 41 31 45Z;~c9.6M67.6 54L69.4 62L70.8 70L71.2 76.6;~s1.3M64 58.6L69.2 61.4L73.4 58.4M66 68L70.8 70.8L75 67.4;~dM67.8 80.4H74.8V83.6H67.8Z;~cM69 83.6L67.4 90L71.6 88L76 89.4L74 83.6Z',
  alto: `/${FADE}cM30.4 33N27.6 27 27.8 20 31.4 13 38 8.6 46 7.2 54 7.4 61.4 10 67 15.6 68.6 22.6 66 32.8C64 29.4 61 27.8 57 27.4C50 26.8 42 27 38.4 27.6C35 28.2 32 30 30.4 33Z;l1.6M35 17A8 8 0 0 1 40 12.8M46.4 11.4A8 8 0 0 1 52.6 11.6`,
  tomate: 'cM40.6 17N37 12 40 6.6 46 4.4 52.6 5.2 57 9.6 56 16Z;l1.6M42.4 11.4C43 9 45.6 7.6 48.4 7.8/cM28.4 47C25.6 30 32 14.8 48 14.8C64 14.8 70.4 30 67.6 47C66.6 45 66 41 65.6 38.5C64.4 32 60 28 54 26.6C47 30 38 31.5 32.5 33C31 37 30.4 42 30.2 46Z;l1.6M40 20.4C45 17.4 52 17.4 57 20.4;c1.6M29 46C27.4 51 28.8 54 27.4 58',
  despeinado: '/cM29 47C24.8 41 24.6 31 28.6 25C28.4 17.4 37 11.6 44.4 13.4C51.6 8.6 63.6 11.4 66.4 18.8C72.2 23.4 72.6 37 67.4 47L65.4 44C66 38 64.2 34 61 31.2C57 33.8 52 33.2 49 29.6C46 33.6 40.4 34.8 36 32C33 35 30.8 39 30.6 44.6Z;l1.6M34 24C37 19.6 41 18 45 18.2M53 16C57.4 15.6 61 17.6 63 21',
  pixie: '/cM29 50C24.8 43 25 30 30 22.4C34.4 15 42 12.4 49 12.6C58 12.8 65.8 17.6 68.4 26C70.4 33 70 43 67 50L65.2 43C65.4 38.6 64.6 35 63 32C60 29.4 57.6 27.6 55.6 24C52 30 43 34.6 33 35.4C31.6 39 31.4 43 31.6 46.6Z;s1.2M55.6 24C50 28 43 30.6 35.4 31.2;l1.6M35 23.6C39 18.4 45.6 16.4 52 17',
  casquete: 'sM24.4 62C22 52 21.6 38 24.4 28C28 16 38 11.4 48 11.4C58 11.4 68 16 71.6 28C74.4 38 74 52 71.6 62C68 65.6 62 66 58 63.6H38C34 66 28 65.6 24.4 62Z/cM48 12C60 12 69.4 18 71.4 30C73 42 72.6 53 70.8 61.6C68.4 62 66.4 61 65 59.4C66.6 52 66.4 44 65.2 34.6C58 32.8 38 32.8 30.8 34.6C29.6 44 29.4 52 31 59.4C29.6 61 27.6 62 25.2 61.6C23.4 53 23 42 24.6 30C26.6 18 36 12 48 12Z;l2M32 25C35.6 19.4 41.4 17 47.6 16.8;l1M40 33V28.6M48 32.6V28M56 33V28.6',
  crespa: 'sM30 70.6N22.6 67.4 19 60.6 18.4 52 18.6 43 20.6 34 25 25.4 31.6 18 40 13.4 49.6 12 59 13.8 67 18.8 73 26.4 76.6 35.4 77.6 44.6 77.4 53.6 76 62 72 68.4 64.6 71Z/cM41 14.4N33 17.4 27 23.6 23.6 31.6 23 40 24 48 27.4 54.6L30.8 47C30.6 38 35 31.6 41.4 26.4C49 31.4 57 32.4 62.4 36C64.6 39.6 65 43 65.4 47L69 54.6N72.2 47.4 73 39.6 72.2 31.4 68.4 24 62 18 54 14.4 41 14.4Z;l1.6M31 28A9 9 0 0 1 36 22M52 18.6A9 9 0 0 1 59 21',
  raya: 'cO60 65 9.4 8.4Z;l1.6M62.4 60.4C65 61.4 66.4 63 66.6 65.4/cM48 14C33.4 14 26.2 26 28.6 46.4L30.8 43C31.4 35.6 36 29.4 48 22C60 29.4 64.6 35.6 65.2 43L67.4 46.4C69.8 26 62.6 14 48 14Z;l1.6M35 24.4C37.4 20.6 40.6 18.4 44 17.6M54 17.8C57.4 19 60 21 61.8 24;l1.1M48 14.6V21.4',
  atras: `/cM28.6 47C25.4 40 24.6 30 29 22.6C33 15.4 41 11.6 49.6 12C59 12.4 66.6 17.6 69 26.4C71 34 70.4 41 67.4 47L65.4 43.6C66 37.6 64.6 32.4 61.6 28.6C58 24 53 22 47.6 22C42 22 37.4 24 34.4 28.6C31.6 32.4 30.4 37.6 30.6 43.6Z;~dM67.4 47C69.6 42.6 70.4 37 69.8 31L63.6 31.6C65 35 65.8 39 65.4 43.6Z;${PEINA}`,
  atrasLargo: `sM26.6 38C23 48 20.4 58 23 67C27 74 34 72 37 66H59C62 72 69 74 73 67C75.6 58 73 48 69.4 38Z/cM28 52C24 42 24 30 28.6 22.6C33 15.2 41 11.6 49.6 12C59 12.4 66.6 17.6 69 26.4C71.4 35 71 44 68 52C66 49 65.4 46 65.4 43.6C66 37.6 64.6 32.4 61.6 28.6C58 24 53 22 47.6 22C42 22 37.4 24 34.4 28.6C31.6 32.4 30.4 37.6 30.6 43.6C30.6 46 30 49 28 52Z;${PEINA}`,
  bob: 'sM23.6 60L24.6 30C27 17 37 11.6 48 11.6C60 11.6 69.6 17.6 71.4 30L73 62C68 64.6 62.6 64 59 62H37C33 63.6 28 63 23.6 60Z/cM41 12.6C30 14.6 25 23 24.4 34L23.4 60.4C26.6 62 29.6 61.8 31.6 60.2C29.6 50 30.2 40 35 32.4C38 28 40.6 25 42.4 21.4C48 28 56.4 31 63 34.4C66 42 66.4 52 64.4 61.4C67.4 63.4 70.6 63.2 73.2 61.6L71.6 31C69.6 17.6 58 9.4 41 12.6Z;s1.2M42.4 21.4C41.4 18 41 15 41 12.6;l1.8M49 16C57 16 63.6 20 66.4 27',
  rapado: '/nM29.6 46C27.4 40 27.4 31 31.4 24.6L38 20.6C33.4 27 31 34 31.2 43Z;cM36.4 21.6C39 14.4 46 11.2 53 11.6C65 12.2 72.8 21 73.2 33C73.6 46 78 56 75 68C73 76.6 66 79.6 60 77C65.6 69 66.6 56 65.4 45C64 37 58.6 31 51 28.6C45 26.8 40 25 36.4 21.6Z;dM75.6 68C73.6 77.2 66 80.2 60 77.4C63.6 71.8 65.3 64.6 65.8 57C69 60 72.6 58.6 76 59C76.4 62 76.2 65 75.6 68Z;l1.6M48 16C57 15.6 65.6 21 67.6 31',
  cortina: '/cM46 12.6C33 12 25.2 22 25.6 36C25.8 42 26.8 47 28.6 51C30.6 48 31 45 31.2 42C35 39.4 41.6 33.6 46.4 21.4C51 32.4 60.6 37 65 42C65.2 45 65.6 48 67.6 51C69.4 47 70.4 42 70.6 36C71 24 63 11.8 46 12.6Z;l1.6M34 23C36.6 19.4 40 17.6 43.4 17.4M53 17C58 18 61.6 21 63.6 25.6',
  melena: 'sM23 72C19.5 62 21 50 21.6 38C22 20 33 11 48 11C63 11 74.5 20 74.8 38C75 50 77 62 73 72C68 76 60 75.5 56 72H40C36 75.5 28 76 23 72Z/cM57 13C72 17 74 32 73 44C72.5 53 74 62 71 69C66.5 64 65.8 54 65.4 46C65 37 62 31.5 56.5 26C49 32.5 37 33 32 38C30.5 44 31 56 25.5 69C21.5 60 23.6 50 23.5 40C23.5 22 36 9 57 13Z;l1.6M36 21C41 16.5 48 15 54 16.5M28 33C26.5 38 26.8 44 26.6 50',
  lacia: 'sM22 88C19 68 21 48 22.6 34C25 19 35 11.2 48 11.2C61 11.2 71 19 73.4 34C75 48 77 68 74 88Z/cM48 12C35 12 25.4 20 24.4 34C23.4 50 22.6 66 25 82C29.4 78 31.4 70 31.4 60C31.2 52 30.4 44 31 35.8C36 37 42.6 35.8 46.4 30.6C50.4 35.8 58 37.4 65 35.8C65.6 44 64.8 52 64.6 60C64.6 70 66.6 78 71 82C73.4 66 72.6 50 71.6 34C70.6 20 61 12 48 12Z;l1.8M33 23.6C36.4 19 41.6 16.8 47 16.8M28 42C27.4 50 27.2 57 27.6 64',
  colaLado: 'cM62 54C70 54 77 62 76.8 73C76.6 83 73.4 91 68.6 97C63 93 60.6 84 62.4 76C63.6 69 64 62 60 58Z/cM38.6 23.6C36 28.6 31.6 34 30.6 43L28.4 46C26 30 31.4 13.6 51 12.8C63 13.2 70 24 67.8 46L65.6 43C65 37 62 32.4 57 29.6C50 27.6 43.4 27 38.6 23.6Z;s1.2M38.6 23.6C38.4 20.4 39.6 17.6 42 15.8;l1.6M47 17C54.6 16.6 61 21 63.4 28.6',
  crespoCorto: '/cM29 49N24 42.4 23.8 34.6 27.4 26.2 34.4 18.6 43.4 14 53.4 14 62.4 18.4 69.2 26 72.6 34.4 71.8 42.6 67.4 49L65.4 44C65.8 39 64 34.4 61 32A6.4 6.4 0 0 1 48 29.4A6.4 6.4 0 0 1 34.6 32C31.6 36 30.6 40 30.8 44.6Z;l1.6M31.8 27.6A9 9 0 0 1 37 21.6',
  ralo: '/cM28.8 46.4C26 39 26.6 29 31 23C34 18.6 39 16 45 15.4C54 14.4 63.4 18 67 26.4C69.6 33 69.4 40.6 67 46.4L65.2 43C65.4 37.6 64 32.6 60.4 27.6C54 28 47 26.6 42 23C38 26.4 31.6 33.6 31 43Z;l1.6M46 19C52 18.6 57.6 20.4 61.4 24',
  esponjado: '/cM26.4 49C20.6 41 20.4 27.6 26.8 19C32.6 11.4 42 8 51 8.6C62.4 9.2 71.4 16 74 26.4C76 35 74.2 43.6 69.8 50C67.6 48 66.4 45 65.8 42C65.4 37 63 33.4 59 31C49 33.4 40 30.6 35.4 25.6C32.6 31 31 36.6 30.8 42.6C30 45.6 28.6 48 26.4 49Z;l1.8M33 20.4C38 14.6 46 12.6 53 13.6;s1.3M35.4 25.6C35 22.6 35.8 20 37.4 18M66 21C69.4 25 70.8 30 70.4 35.4M59 31C62.4 28.6 63.4 25.6 63.2 22.4',
  chascon: '/cM28 46L24.6 40L27.4 38.6L23.2 31.6L27.8 31.4L26.2 23.4L32.4 24.4L32.8 16.6L39 19L42.4 11.4L47 17L54.4 9.8L55.2 17.4L63.6 15.4L62.2 22L70.2 23.6L67.2 29.2L72.4 34.2L68.8 36.4L70.4 42.4L67.4 46L65.6 41L63 35.4L58.4 32.4L57 36.4L52 30.8L48.4 36L44 30.8L40 36.4L37.4 32.4L33 36L30.6 40.4L30 46Z;l1.6M37 25.4L41 20.6M53 18.6L56 23',
  monitos: '~cM62.6 19N61.6 10.6 67.4 5 75.4 5 81.4 10.4 81.6 18.4 76 24.4 68.4 24.6Z;~l1.6M69.6 10.6A6 6 0 0 1 75 9.8/cM28.6 46C26.4 29 34 16 48 16C62 16 69.6 29 67.4 46C66 37.6 62 31 48 26C34 31 30 37.6 28.6 46Z;l1.1M48 17V25;~d4M62.8 20.6L66 24.4',
  copete: `/${FADE}cM30.8 33.6C26.4 25 27.4 13 36.6 9C45 5.6 59.4 5 66 11.4C71 16.4 69.4 26.4 65.8 33C63.4 28.6 58 26.8 52 27.4C45 28 37.8 27.4 35.2 24.6C34.2 27.6 32.6 30.6 30.8 33.6Z;l1.8M36.6 16.4C43 10.8 54 9.6 61.6 13.4;s1.2M35.2 24.6C35 21.6 36 19.4 37.8 17.6`,
  alras: '/cM29.8 44C27.4 38 27.6 29.4 31.4 24C35 18.6 41 16.2 48 16.2C55 16.2 61 18.6 64.6 24C68.4 29.4 68.6 38 66.2 44L65 41.4C65.2 36 63.4 31.6 59.6 29.2C52 27.4 44 27.4 36.4 29.2C32.6 31.6 30.8 36 31 41.4Z;~dM66.2 44C67.6 40.4 68.2 36 67.4 31.6L62.8 32.4C64.4 35 65.1 38 65 41.4Z;l1.6M38.4 20.6C42 19 46.4 18.6 50.4 19',
  corto: `/${FADE}cM30.6 34C27.4 27 28 19.4 33 15.6C38 11.6 46 11 52 11.4C60 12 66.8 15.6 67.8 22.6C68.4 27 67 31 65.6 34C64.4 31 62 28.6 59 27.4C52 29 43 28.6 36.4 26.4C34 28 32 31 30.6 34Z;l1.6M37 18.4C42 15 50 14.6 56 16.4`,
  flequillo: '/cM28.4 45C25 36 25.6 24 32 18C38 12.4 45 11.4 52 12C62 13 69.6 20 70 31C70.2 37 69.4 41.4 67.6 45L65.6 41C65.6 38.6 65.2 36.6 64.4 34.8L60 36.4L58 33.4L52.6 36.6L49.6 33.4L44 36.4L41.4 33.2L36 35.4L33 33.6C31.4 36 30.6 38.6 30.4 41Z;l1.6M35 22.6C39.6 17.6 46 16 52.6 16.8',
  rizos: '/~cM65.6 27.6N71 32 72.8 38.8 71 45.6 66 50L65.4 44C65.4 38.6 63.8 33.6 60 31Z',
  pompon: 'cM37 18.6N31.4 14 33.4 7.4 40 3.6 47.8 2.6 55.6 3.4 62.2 7.2 64.4 14 59 18.6Z;l1.6M39.6 9.4A9 9 0 0 1 45.4 6.6/cM28.6 46C26.4 29 34 16 48 16C62 16 69.6 29 67.4 46C66 37.6 62 30 48 27C34 30 30 37.6 28.6 46Z;d2.4M38.4 17.4Q48 14.4 57.6 17.4',
  sienes: '/~cM66.8 46.4C69.8 41.6 69.8 35.6 68.2 31.4H60C63.4 34 65 38.4 65.2 43.6Z',
};

const COPA = 'cM26.5 35C25 18 36 10.5 48 10.5C60 10.5 71 18 69.5 35C58 31 38 31 26.5 35Z;s1.2M35.4 14.6C32 19 31 25 31 31.6M60.6 14.6C64 19 65 25 65 31.6', JOCKEY = `${COPA};sM26.4 35.4C40 26.6 62 27.6 76.6 35.6C79 37.4 77.6 40.2 74.8 39.4C60 34.6 42 34.2 27.6 38.8C25.4 39 24.8 36.6 26.4 35.4Z`;
const GORRO: Record<string, string> = {
  jockey: JOCKEY, gastado: `${JOCKEY};dO48 21 4.6 4.6Z;lM34.6 21.6L40 20.4L41.2 25.6L35.8 26.8Z`,
  alreves: `${COPA};pM41.4 32.4A6.8 6.6 0 0 1 54.6 32.4Q48 31.6 41.4 32.4Z;sM26.5 35C38 31 58 31 69.5 35L69.4 37.6C58 33.8 38 33.8 26.6 37.6Z`,
  boina: 'cM25 33C22 22 29 12.4 46 11C63 9.8 74.4 17 72.6 29.6C72 33 69.6 34.4 66 33.6C54 30 40 30.4 29.6 34.8C27 35.6 25.4 35 25 33Z;l1.5M32 23.6C35.4 18.6 41 16.4 47 15.8;sM27 33.4C38 26.6 57 26 70 32C73 33.6 72.4 37 69 36.6C56 32.4 41 33 31 37.2C27.4 38.2 25.6 35.2 27 33.4Z',
  lana: 'dO48 9.6 5.6 5.2Z;cM27 34C25.2 20 34.4 11 48 11C61.6 11 70.8 20 69 34Z;d1.6M31 25L36 20L41.4 25L48 20L54.6 25L60 20L65 25;dM25.4 34C25.2 30.6 26.6 28.8 29.6 28.4C42 26.4 54 26.4 66.4 28.4C69.4 28.8 70.8 30.6 70.6 34C70.4 37 69 38 66.4 37.6C54 35.4 42 35.4 29.6 37.6C27 38 25.6 37 25.4 34Z',
  cintillo: 'cM28.2 31.6C35 25.8 61 25.8 67.8 31.6V36.8C61 31 35 31 28.2 36.8Z',
  panama: 'sM15 33C24 24.4 72 24.4 81 33C83.4 36.6 78 37.4 74 35.8C58 30.4 38 30.4 22 35.8C18 37.4 12.6 36.6 15 33Z;cM30.2 30C30.4 19 32.6 9.8 40 8.4C44.6 7.8 46.4 10.4 49.6 10.2C53.6 9.8 56.6 7.6 60.6 9.4C65.8 11.8 65.8 20 66 30C56 27 40 27 30.2 30Z;dM30.2 23.8C40 20 56.6 20 65.8 23.8V30.6C56 27.4 40 27.4 30 30.6Z;cM14.4 32.4C22 25.4 40 30 48 28.6C56 30 74 25.4 81.6 32.4C82.6 34.8 78 34.8 74 33.4C58 27.6 38 27.6 22 33.4C18 34.8 13.4 34.8 14.4 32.4Z',
  piluso: 'cM32 28C32 17 36 11 48 11C60 11 64 17 64 28Z;d1.8M33 22.6C40 21 56 21 63 22.6;sM23.6 37.4C25.6 30.6 29.4 27 32 25.6H64C66.6 27 70.4 30.6 72.4 37.4C60 32 36 32 23.6 37.4Z',
  cascos: 'c2.8M27.4 43C23 0 73 0 68.6 43;~d8.4M69.2 42V48.6',
};

/** Sobre un cuerpo tipo: medio cuello 8.4 y medio hombro 34. SOMBRA es la del mentón. */
const TORSO = 'M14 97C14 86 19 81.5 32.6 78L39.6 73H56.4L63.4 78C77 81.5 82 86 82 97Z', REDONDO = 'pM39.6 56V73.4C39.6 80 43.8 81 48 81C52.2 81 56.4 80 56.4 73.4V56Z;qSOMBRA', EN_V = 'pM39.6 56V72C40 79 45 85 48 90C51 85 56 79 56.4 72V56Z;qSOMBRA', MANGA = '~s1.2M70.4 97C70.4 93 69.8 90 68.6 87.6', LAPEL = '~lM62.6 74.6L68.4 81L63.4 84.4L66 87.4L54 97H48.6Z';
const ROPA: Record<string, string> = {
  polera: `c${TORSO};${REDONDO};d3M39 73.6C39.4 84 56.6 84 57 73.6;${MANGA}`,
  polo: `c${TORSO};${REDONDO};s1.3M48 84V97;~dM55.8 69.4C56.2 76 52.6 81.6 48 84.6L53 90.4L62.8 77.6Z`,
  buzo: `c${TORSO};sM38 69.6Q48 65 58 69.6V77H38Z;${REDONDO};~sM58 69C58.6 76.6 53 82.6 48 85V90.6L62.6 80.6C61.4 77 61.4 73 58 69Z;d2.4M48 87.4V97;~d2.4M66 82.4L79.4 92.6`,
  blazer: `c${TORSO};${EN_V};~eM56.4 71L62 77L51 97H48V90C51 85 56 79 56.4 71Z;${LAPEL}`,
  saco: `c${TORSO};eM39.6 70L34 77L45 97H51L62 77L56.4 70Z;${LAPEL};eM40 63L38.6 77.6C41 84 55 84 57.4 77.6L56 63Z;s1.2M39.6 73C43 76.4 53 76.4 56.4 73`,
  tortuga: `c${TORSO};lM40 63L38.6 77.6C41 83.4 55 83.4 57.4 77.6L56 63Z;s1.2M39.2 72C43 75.4 53 75.4 56.8 72`,
  tunica: `c${TORSO};${EN_V};d3M38.6 72.6C40 79.6 45 86 48 90.6C51 86 56 79.6 57.4 72.6;${MANGA}`,
  camisa: `c${TORSO};${REDONDO};~lM55.8 69C56.2 75 52.6 80.6 48 84L54.6 91L63.4 78.4Z`,
  poleron: `cM27 80C27 70 36 66 40 68H56C60 66 69 70 69 80Z;c${TORSO};${REDONDO};~sM57 70C59 77 54 82.6 48 84.6V90C57 88 65 82.6 64.6 75.6C63 71 60 69 57 70Z;d1.6M43.6 87.6V94M52.4 87.6V94`,
  delantal: `c${TORSO};${REDONDO};s2.6M39 73.6C39.4 84 56.6 84 57 73.6;dM33 97L34.6 87H61.4L63 97Z;d2.8M35.4 88L38 74.6M60.6 88L58 74.6`,
  chaleco: `e${TORSO};${REDONDO};~cM66 79L62.4 77.6L48 89V97H72C71.6 90 70 84 66 79Z;~eM55.8 69.4C56.2 75.6 52.6 80.8 48 84L53.8 91.4L63 78.4Z;~s1.1M48 84L53.8 91.4L63 78.4`,
};
const LLEVA: Record<string, string> = {
  silbato: 'y1.7M38.4 77.6L47 86M57.6 77.6L49 86;gM43.4 85.6H55.4V89.4H51A4.8 4.8 0 1 1 43.4 86.6Z;h1.8M46.6 90.4H46.7', cronometro: 'k1.5M38.4 79L46.6 87M57.6 79L49.4 87;g11M48 91.4H48.1;w7.4M48 91.4H48.1;k1.1M48 91.6V89.2',
  credencial: 'wM41 88.6H55V97H41Z;v1.8M37.4 78L45 88.6M58.6 78L51 88.6M44 92.8H52', audifonos: 'g3M34.6 73C33 89 63 89 61.4 73;~k7M61.4 71V76;~c2.6M60 70V77',
  tirantes: '~c3.2M61.6 77.4L58.6 97', corbatin: '~cM48 82.8L57 78.6V87.4Z;s4M48 82.2V83.6', corbata: 'cM45.4 85H50.6L49.8 88.4L52.4 97H43.6L46.2 88.4Z',
  panuelo: 'cM36.4 72C36 78 38 82.6 48 82.6C58 82.6 60 78 59.6 72C62.4 73.6 63.6 77 62.6 80.6C60.6 87 55 88.4 48 88.4C41 88.4 35.4 87 33.4 80.6C32.4 77 33.6 73.6 36.4 72Z;cM52 85L62 97H51L46.6 86Z;s1.3M37 79.4C41 85 55 85 59 79.4M52 87.6L56.6 97',
  collar: '~w3.6M56.6 77.2H56.5M54 80.6H53.9M50 82.6H49.9', pin: 'o4.6M65.4 86.4H65.5', microfono: 'k4M70.4 97L67.4 85;k11M66 79.4H66.1;y3.2M63.4 86.8L70.8 84.8', cuadros: 's1.1M24 97V82M32 97V80M48 86V97M64 97V80M72 97V82M18 88H38M58 88H78',
  bufanda: 'cM54 84L64 97H50L46 86Z;cM35 69.6C40 74.4 56 74.4 61 69.6C65 73.4 65.6 79 63 82.4C56 87.6 40 87.6 33 82.4C30.4 79 31 73.4 35 69.6Z;w3.2M48 73.8V85.6M39.6 72.8L37.6 84.2M56.4 72.8L58.4 84.2M52.6 92.4L60 90.4',
};
const BARBA: Record<string, string> = {
  bigote: 'cM37.4 58.4C38 52.8 44 52.4 48 54.2C52 52.4 58 52.8 58.6 58.4C58.8 61 54 60.6 48 58.4C42 60.6 37.2 61 37.4 58.4Z', morsa: 'cM35.6 62C36.4 53.6 43 52 48 54C53 52 59.6 53.6 60.4 62C60.6 65 56.4 64 53.6 61.4C51 62.6 45 62.6 42.4 61.4C39.6 64 35.4 65 35.6 62Z',
  fino: 'c1.9M40.6 57.4C43 55.4 46 55.4 48 56.4C50 55.4 53 55.4 55.4 57.4', pera: 'cM41.2 58.6C41.6 54.8 45 54.2 48 55.4C51 54.2 54.4 54.8 54.8 58.6C53 57 50.6 56.6 48 57C45.4 56.6 43 57 41.2 58.6ZM44.6 63.4Q48 62.4 51.4 63.4C52.4 67 51 70.6 48 71.6C45 70.6 43.6 67 44.6 63.4Z',
};
const LENTES: Record<string, string> = {
  redondos: '~c1.7O56.2 43.8 6.3 6.3Z;c1.5M42.4 42.4Q48 40.6 53.6 42.4M34 42.2L29.8 41.8M62 42.2L66.2 41.8', rectos: '~c1.7M50.4 39.6H62.4V46.4A2 2 0 0 1 60.4 48.4H52.4A2 2 0 0 1 50.4 46.4ZM50.4 42Q49 41.4 48 41.4M62.4 41.6L66.2 41.2',
  gato: '~cM50 41C50 38.4 52 37.6 56 37.4C60 37.2 64 36.6 66.4 35C66.6 40 65 48.6 58 49.4C52.4 49.8 50 46 50 41ZM52.2 41.6C52.2 45 54 47.4 57.6 47.2C61.6 47 63.4 43 63.8 39.2C61 39.8 58 39.8 55.6 40C53.4 40 52.2 40.4 52.2 41.6Z;c1.8M45.8 41.6Q48 40.4 50.2 41.6',
  grandes: '~c2.1M50.2 39H63C63.2 47 61.4 50.8 57 50.8H56C52 50.8 50 47 50.2 39ZM50.2 41.6Q49 41 48 41M63 41.4L66.4 41', medios: '~c1.6M49.6 49H61.4C61.4 53.4 59 55.2 55.6 55.2C52 55.2 49.6 53.2 49.6 49Q48.6 48.6 48 48.6M61.4 49L66 43.6',
  sol: '~cM49.6 21.6C54 19.8 60 20 64 22C64.6 27 62.6 30 58.4 30.2C53.6 30.4 50.2 27.4 49.6 21.6Z;~c1.8M48 21.8L49.6 22.4M64 22.6L67.6 27;w1.1M36.6 23.6L39 23M52.6 23.4L55 22.8', lupa: 'k3M28 32C36 27.4 60 27.4 68 32;g12.4M56 26.6H56.1;h8.4M56 26.6H56.1;w1.2M53.6 25.8Q54.2 23.8 56.2 23.6',
};
const AROS: Record<string, string> = { argolla: '~c1.6O67.8 55 3.8 3.8Z', perla: '~c4M67.6 51.6H67.7', largos: '~c3.2M67.6 52H67.7;~cM65.4 55.4H69.8L67.6 62Z', bola: '~c6.4M67.8 54H67.9', uno: 'c3.4M28.6 51H28.7' };
const NARIZ: Record<string, string> = {
  recta: 'qM48.5 41C49 46 52.4 49 52.6 52C52.6 54.6 49 55 46 54.2C48.6 52 48.2 46 48.5 41Z;r1.3M45.4 53.8Q48.4 55.4 51.6 53.9', bola: 'qO48.4 51.4 5.2 4.2Z;r1.3M44.4 53.6Q48.4 57 52.6 53.6', boton: 'r1.3M45.8 51.6Q48.4 54 51 51.6',
  aguilena: 'qM49 39C48.6 42 52 44.5 53.4 49.6C54 53.6 50.5 55.6 45.6 54.2C49 52 48.5 45 49 39Z;r1.3M45 53.6Q48.6 55.8 52.6 53', ancha: 'qM42.6 53C43 49.6 46 49.6 47 46C48 44 50 44 51 46.5C52 50 54.6 50 54.6 53C54 55.4 43.4 55.4 42.6 53Z;r1.3M43.6 54Q48.5 56.4 53.6 54',
  larga: 'qM49 38C49 45 53 50 53 53C53 56 49 56.6 45.6 55.4C48.8 53 48.6 45 49 38Z;r1.3M45 55Q48.5 57 52.4 54.8', punta: 'r1.3M46.8 47.6L45.4 52.4Q47.6 54.4 51 53',
};
const OJOS: Record<string, string> = {
  normal: '~r1.3M52.8 41.3Q56 39.1 59.8 41.9;~i4.5M56 43.2V44.1;~w1.5M56.8 42.4H56.9', suaves: '~i4.5M56 43.2V44.1;~w1.5M56.8 42.4H56.9;~k1.4M52.8 41.5Q56.2 38.8 60.2 42', pestanas: '~i4.6M56 43.3V44.2;~w1.5M56.8 42.5H56.9;~k1.6M52.7 41.7Q56.4 38.7 60.3 41.7L61.6 40.9',
  caidos: '~r1.3M52.4 40.8Q57 39 60.2 43;~i4.2M56 43.4V43.9;~w1.4M56.8 42.6H56.9', nino: '~i5.8M56 42.9V44.2;~w2.2M57 42.2H57.1', chicos: '~i4M56 43.3V44',
  calmos: '~i4.5M56 43.6V44.2;~w1.4M56.8 43.2H56.9;~k1.5M52.2 42.6Q56 40 60.3 42.8', risuenos: '~r1.3M52.4 41.6Q56.2 38.8 60.2 42.2;~r1.3M53 47.6Q56.2 46.2 59.4 47.2;~i4.4M56 43.3V43.8;~w1.4M56.8 42.6H56.9',
  joven: '~r1.3M52.8 40.8Q56.2 38.6 60.2 41.4;~i5.2M56 43V44.2;~w1.9M57 42.3H57.1',
};
const CEJAS: Record<string, [grueso: number, arco: number, alto: number]> = { finas: [1.7, 3.2, 36.4], normales: [2.5, 2.8, 36.6], gruesas: [3.5, 2.2, 36.6], tupidas: [4.6, 2.4, 36.2], rectas: [2.8, 1, 36.8] };
const GESTO = { bien: [-1, -2.2, -1.4], normal: [0, 0, 0], pena: [-2.2, 0.4, 2.2], serio: [1.7, 1.2, -0.4] };

const LORO: Personaje['bicho'] = {
  antes: 'cM16 97C16 80 28 72 48 72C68 72 80 80 80 97Z;~sM66 78C75 82 79 89 79.4 97H67C69 90 69 84 66 78Z;~dM47.6 18C46 10 50 5 56 3.4C56 8 54.6 13 52 18Z;cM48 14C65 14 74 27 74 44C74 63 63 77 48 77C33 77 22 63 22 44C22 27 31 14 48 14Z;~dM54 38C64 32 73 38 73 48C72 60 64 66 54 62Z;~wO60.4 43 8 8.4Z;~k6M59.6 43V43.8;~w2M61 41.8H61.1',
  bien: 'zM39.4 56H56.6C58.4 68 55 78.6 48 78.6C41 78.6 37.6 68 39.4 56Z;eM40.6 69.6C44 75 52 75 55.4 69.6C55.4 77.6 52 82 48 82C44 82 40.6 77.6 40.6 69.6Z', normal: 'eM42.4 62H53.6C53.6 69 51.4 73.4 48 73.4C44.6 73.4 42.4 69 42.4 62Z', mal: 'eM42.4 62H53.6C53.6 69 51.4 73.4 48 73.4C44.6 73.4 42.4 69 42.4 62Z;~sM51.8 42.4C52 36 56 33.6 60.6 33.6C65 33.6 68.8 37 69 42.4Z',
  despues: 'oM38.4 52C39.6 44 56.4 44 57.6 52C58.4 60 53 66 48 70.4C43 66 37.6 60 38.4 52Z;~h1.6M50.8 50.6H51;wM24.4 32C33 23 63 23 71.6 32L73.4 38.6C63 29.6 33 29.6 22.6 38.6Z',
};

const V = { entrenador: '#b9d9bf', preparador: '#dbe892', kine: '#b4dbd4', mental: '#cbd5ea', encordador: '#ecd8ae', casa: '#f5d2ba', prensa: '#d0d8d3', hinchas: '#e4ee77' };
export const PERSONAJES: Record<string, Personaje> = {
  rolo: { nombre: 'Rolo Cárcamo', hace: 'Entrenador', edad: 52, fondo: V.entrenador, cabeza: 'ancha', piel: '#d09669', pelo: ['rulos', '#2b2422', '#9a9792'], cejas: ['gruesas'], nariz: 'bola', barba: ['bigote', '#2b2422'], ropa: ['buzo', '#0f4a32', '#ddf247'], lleva: ['silbato'], mal: 'serio' },
  mauricio: { nombre: 'Mauricio Albarrán', hace: 'Entrenador', edad: 44, fondo: V.entrenador, cabeza: 'cuadrada', piel: '#c98c60', pelo: ['entradas', '#5a3b27'], cejas: ['normales'], ojos: ['risuenos'], nariz: 'recta', barba: ['dias', '#5a3b27'], lentes: ['sol', '#1c2b2a'], ropa: ['polo', '#eceee4', '#148350'], ladea: -3, mal: 'serio' },
  giulia: { nombre: 'Giulia Ferrante', hace: 'Entrenadora', edad: 47, fondo: V.entrenador, cabeza: 'fina', piel: '#e2ad86', pelo: ['ondas', '#33231f'], cejas: ['normales'], ojos: ['pestanas'], nariz: 'aguilena', boca: ['labios', '#b4483f'], aros: ['argolla', '#dba93a'], ropa: ['buzo', '#22385c', '#ffffff'], ladea: 3, mal: 'serio' },
  henrik: { nombre: 'Henrik Solberg', hace: 'Entrenador', edad: 58, fondo: V.entrenador, cabeza: 'larga', piel: '#f2cbb0', pelo: ['lado', '#e9dcb4'], cejas: ['rectas', '#c4ae7c'], ojos: ['chicos', '#2c4f63'], nariz: 'larga', boca: ['recta'], lentes: ['rectos', '#2d3b38'], ropa: ['tortuga', '#2c4a63'], mal: 'serio' },
  amelie: { nombre: 'Amélie Desrosiers', hace: 'Entrenadora', edad: 56, fondo: V.entrenador, cabeza: 'ovalada', piel: '#7b4a30', pelo: ['afro', '#d6d7d2'], cejas: ['finas', '#33221c'], ojos: ['pestanas'], nariz: 'ancha', boca: ['labios', '#b03a4e'], aros: ['largos', '#dba93a'], ropa: ['tortuga', '#6d1f33'], ladea: -3, mal: 'serio' },
  tito: { nombre: 'Tito Lagos', hace: 'Preparador físico', edad: 31, fondo: V.preparador, cabeza: 'cuadrada', piel: '#c98c60', pelo: ['pelado', '#231d1c'], cejas: ['gruesas'], nariz: 'ancha', barba: ['completa', '#2a201d'], ropa: ['polera', '#148350', '#0f4a32'] },
  carla: { nombre: 'Carla Montoya', hace: 'Preparadora física', edad: 36, fondo: V.preparador, cabeza: 'ovalada', piel: '#a56a45', pelo: ['colaAlta', '#241a18'], cejas: ['normales'], ojos: ['pestanas'], nariz: 'ancha', boca: ['labios', '#a0483d'], gorro: ['cintillo', '#ffffff'], ropa: ['polera', '#1f7f8a', '#ddf247'], ladea: 3 },
  bruno: { nombre: 'Bruno Keller', hace: 'Preparador físico', edad: 43, fondo: V.preparador, cabeza: 'ancha', piel: '#eebc9c', pelo: ['cepillo', '#dcb969'], cejas: ['rectas', '#a98242'], ojos: ['normal', '#2c4f63'], nariz: 'recta', boca: ['recta'], ropa: ['poleron', '#4a5560', '#ffffff'], mal: 'serio' },
  ingrid: { nombre: 'Ingrid Haugen', hace: 'Preparadora física', edad: 49, fondo: V.preparador, cabeza: 'redonda', piel: '#f4cdb3', pelo: ['trenzas', '#e8c878', '#22385c'], cejas: ['normales', '#c39d50'], ojos: ['risuenos', '#2c4f63'], nariz: 'boton', gorro: ['lana', '#22385c', '#f3efe4'], ropa: ['buzo', '#4d86ab', '#ffffff'], lleva: ['rubor'] },
  marcus: { nombre: 'Marcus Adeyemi', hace: 'Preparador físico', edad: 38, fondo: V.preparador, cabeza: 'cuadrada', piel: '#5f3825', pelo: ['alto', '#191413'], cejas: ['gruesas', '#191413'], nariz: 'ancha', barba: ['corta', '#191413'], ropa: ['polera', '#ec7a35', '#ffffff'], lleva: ['cronometro'], ladea: 3, mal: 'serio' },
  paula: { nombre: 'Paula Infante', hace: 'Kinesióloga', edad: 28, fondo: V.kine, cabeza: 'corazon', piel: '#ecbd98', pelo: ['tomate', '#7a4a2e'], cejas: ['normales'], ojos: ['suaves'], nariz: 'boton', ropa: ['tunica', '#3fa98c', '#ffffff'], lleva: ['pecas', 'rubor'], ladea: -3 },
  joaquin: { nombre: 'Joaquín Barrera', hace: 'Kinesiólogo', edad: 35, fondo: V.kine, cabeza: 'ovalada', piel: '#d8a077', pelo: ['despeinado', '#3a2820'], cejas: ['gruesas'], nariz: 'recta', barba: ['corta', '#3a2820'], ropa: ['tunica', '#6fa8d6', '#2b4d78'], ladea: 3 },
  sofie: { nombre: 'Sofie Lindqvist', hace: 'Kinesióloga', edad: 41, fondo: V.kine, cabeza: 'corazon', piel: '#f5d3ba', pelo: ['pixie', '#f3e6bd'], cejas: ['finas', '#b08f55'], ojos: ['suaves', '#2c4f63'], nariz: 'punta', boca: ['labios', '#cf6b60'], aros: ['perla', '#148350'], ropa: ['tunica', '#e9efea', '#c4432a'] },
  tomasz: { nombre: 'Tomasz Wrona', hace: 'Kinesiólogo', edad: 62, fondo: V.kine, cabeza: 'pera', piel: '#efbfa2', pelo: ['calvo', '#f1efe9'], cejas: ['tupidas', '#f1efe9'], ojos: ['chicos'], nariz: 'bola', lentes: ['redondos', '#8a5a2b'], ropa: ['chaleco', '#8c3b3b', '#edf1ed'], lleva: ['arrugas', 'rubor'] },
  naomi: { nombre: 'Naomi Fujisaki', hace: 'Kinesióloga', edad: 45, fondo: V.kine, cabeza: 'ovalada', piel: '#efc7a0', pelo: ['casquete', '#1f1d24'], cejas: ['finas'], ojos: ['calmos'], nariz: 'punta', boca: ['labios', '#c0504a'], ropa: ['tunica', '#4a3b73', '#cfc3ea'], mal: 'serio' },
  andrea: { nombre: 'Andrea Pizarro', hace: 'Psicóloga', edad: 33, fondo: V.mental, cabeza: 'redonda', piel: '#e0a982', pelo: ['crespa', '#7e3b23'], cejas: ['normales', '#5c2a18'], nariz: 'boton', lentes: ['redondos', '#2d3b38'], ropa: ['tortuga', '#d99a17'], lleva: ['rubor'], ladea: 3 },
  fabian: { nombre: 'Fabián Echave', hace: 'Psicólogo', edad: 46, fondo: V.mental, cabeza: 'cuadrada', piel: '#d6a079', pelo: ['atras', '#4a352a', '#a39b94'], cejas: ['gruesas', '#4a352a'], ojos: ['calmos'], nariz: 'larga', barba: ['completa', '#4a352a'], ropa: ['saco', '#5c6b3c', '#f3efe4'], ladea: -3 },
  lucia: { nombre: 'Lucía Marchetti', hace: 'Psicóloga', edad: 39, fondo: V.mental, cabeza: 'fina', piel: '#cf9467', pelo: ['raya', '#251a19'], cejas: ['normales'], ojos: ['pestanas'], nariz: 'recta', boca: ['labios', '#a83a55'], aros: ['bola', '#ddf247'], ropa: ['polera', '#8a4f9e', '#8a4f9e'], ladea: -4 },
  oliver: { nombre: 'Oliver Bramwell', hace: 'Psicólogo', edad: 60, fondo: V.mental, cabeza: 'larga', piel: '#efc3a8', pelo: ['atras', '#c9ccc9'], cejas: ['tupidas', '#8e918e'], ojos: ['chicos', '#2c4f63'], nariz: 'larga', lentes: ['medios', '#7a5a2e'], ropa: ['blazer', '#7d6248', '#ffffff'], lleva: ['corbatin:#c4432a'], ladea: 3, mal: 'serio' },
  katrin: { nombre: 'Dra. Katrin Vogel', hace: 'Psicóloga', edad: 55, fondo: V.mental, cabeza: 'corazon', piel: '#f3cfb6', pelo: ['bob', '#9ba3a4'], cejas: ['finas', '#5f6666'], ojos: ['chicos'], nariz: 'recta', boca: ['labios', '#c0392f'], lentes: ['gato', '#b3262f'], ropa: ['blazer', '#0f4a32', '#f7f8f4'], mal: 'serio' },
  checho: { nombre: 'Don Checho', hace: 'Encordador', edad: 68, fondo: V.encordador, cabeza: 'redonda', piel: '#c98a5c', pelo: ['calvo', '#f1efe9'], cejas: ['tupidas', '#f1efe9'], ojos: ['chicos'], nariz: 'bola', barba: ['morsa', '#f1efe9'], gorro: ['boina', '#6b5744'], ropa: ['delantal', '#e9e2d0', '#8a5a34'], lleva: ['lapiz', 'arrugas'], ladea: -3 },
  nicole: { nombre: 'Nicole Araya', hace: 'Encordadora', edad: 26, fondo: V.encordador, cabeza: 'fina', piel: '#e3b08a', pelo: ['rapado', '#241d24', '#1fa39a'], cejas: ['gruesas', '#241d24'], ojos: ['pestanas'], nariz: 'boton', boca: ['labios', '#8e3a4e'], aros: ['uno', '#d8dcd9'], ropa: ['delantal', '#2a2f31', '#1fa39a'], lleva: ['naricera'], ladea: 3, mal: 'serio' },
  piotr: { nombre: 'Piotr Malik', hace: 'Encordador', edad: 50, fondo: V.encordador, cabeza: 'ancha', piel: '#f0c0a0', pelo: ['pelado', '#b5562a'], cejas: ['gruesas', '#b5562a'], ojos: ['chicos'], nariz: 'bola', barba: ['larga', '#b5562a', '#cf7a45'], lentes: ['lupa', '#2d3b38'], ropa: ['delantal', '#dfe6e2', '#22385c'], lleva: ['rubor'], mal: 'serio' },
  haruto: { nombre: 'Haruto Senda', hace: 'Encordador', edad: 37, fondo: V.encordador, cabeza: 'ovalada', piel: '#e5b48b', pelo: ['cortina', '#201c1e'], cejas: ['rectas'], ojos: ['calmos'], nariz: 'punta', lentes: ['redondos', '#8f9a95'], ropa: ['delantal', '#e8ebe2', '#2f4a78'], ladea: -3 },
  jeanluc: { nombre: 'Jean-Luc Barbier', hace: 'Encordador', edad: 63, fondo: V.encordador, cabeza: 'larga', piel: '#dba47e', pelo: ['atrasLargo', '#b9bbb6'], cejas: ['gruesas', '#6d6f6c'], ojos: ['caidos'], nariz: 'aguilena', barba: ['pera', '#c9cbc6'], ropa: ['delantal', '#23292b', '#c9b28a'], lleva: ['panuelo:#c4432a'], ladea: -3, mal: 'serio' },
  lalo: { nombre: 'Don Lalo', hace: 'El profe de siempre', edad: 71, fondo: '#f3dfb4', cabeza: 'pera', piel: '#bd7f52', pelo: ['calvo', '#f1efe9'], cejas: ['tupidas', '#f1efe9'], ojos: ['caidos'], nariz: 'bola', barba: ['dias', '#f4f1ea'], gorro: ['gastado', '#86a583', '#d3e07a'], ropa: ['buzo', '#5d7466', '#e8e6de'], lleva: ['arrugas'], ladea: 4 },
  mama: { nombre: 'Tu mamá', hace: 'Tu casa', edad: 48, fondo: V.casa, cabeza: 'ovalada', piel: '#dba57c', pelo: ['melena', '#4a2f24'], cejas: ['finas'], ojos: ['suaves'], nariz: 'boton', boca: ['labios', '#bf5548'], aros: ['perla', '#ffffff'], ropa: ['polera', '#c4583f', '#f7e3d6'], lleva: ['rubor'], ladea: -4 },
  papa: { nombre: 'Tu papá', hace: 'Tu casa', edad: 52, fondo: V.casa, cabeza: 'pera', piel: '#d39c73', pelo: ['entradas', '#4a2f24', '#a5a09a'], cejas: ['gruesas'], ojos: ['risuenos'], nariz: 'recta', barba: ['dias', '#6b5448'], ropa: ['camisa', '#6d8fb8'], lleva: ['cuadros'], ladea: 3 },
  hermana: { nombre: 'Tu hermana', hace: 'Tu casa', edad: 22, fondo: V.casa, cabeza: 'fina', piel: '#dba57c', pelo: ['lacia', '#4a2f24'], cejas: ['normales'], ojos: ['suaves'], nariz: 'boton', ropa: ['poleron', '#e6b23a', '#ffffff'], lleva: ['audifonos:#2f7f8a', 'rubor'], ladea: 4 },
  valentina: { nombre: 'Valentina Ossa', hace: 'Tu representante', edad: 38, fondo: '#a3cdb0', cabeza: 'fina', piel: '#e9b993', pelo: ['colaLado', '#5b2a22'], cejas: ['normales'], ojos: ['pestanas'], nariz: 'punta', boca: ['labios', '#b8323a'], aros: ['perla', '#dba93a'], ropa: ['blazer', '#12633f', '#ffffff'], ladea: -3, mal: 'serio' },
  marcela: { nombre: 'Marcela Quiroz', hace: 'Periodista', edad: 50, fondo: V.prensa, cabeza: 'redonda', piel: '#d9a27a', pelo: ['crespoCorto', '#b9683a'], cejas: ['normales', '#7a3f1f'], ojos: ['suaves'], nariz: 'recta', boca: ['labios', '#b8323a'], lentes: ['grandes', '#22385c'], ropa: ['camisa', '#e6ece7'], lleva: ['credencial', 'microfono'], ladea: 3, mal: 'serio' },
  ian: { nombre: 'Ian Hathersage', hace: 'Periodista extranjero', edad: 57, fondo: V.prensa, cabeza: 'pera', piel: '#f3c6ab', pelo: ['ralo', '#b9a78c'], cejas: ['gruesas', '#a57f52'], ojos: ['caidos', '#2c4f63'], nariz: 'bola', barba: ['corta', '#cf8a55'], ropa: ['blazer', '#b79a6a', '#ffffff'], lleva: ['corbata:#22385c', 'pecas', 'rubor'], ladea: -3, mal: 'serio' },
  gaston: { nombre: 'Gastón Rivera', hace: 'Organizador de torneos', edad: 54, fondo: '#e8ab88', cabeza: 'ancha', piel: '#c78a5d', pelo: ['sienes', '#2b2422'], cejas: ['gruesas'], ojos: ['risuenos'], nariz: 'recta', barba: ['fino', '#2b2422'], gorro: ['panama', '#fbf6e6', '#0f4a32'], ropa: ['blazer', '#efead9', '#7fb2d9'], ladea: 3 },
  teresa: { nombre: 'Teresa Barros', hace: 'Presidenta de la federación', edad: 64, fondo: '#5f9479', cabeza: 'pera', piel: '#ebbd99', pelo: ['esponjado', '#e4e4e0'], cejas: ['finas', '#7b7670'], ojos: ['pestanas'], nariz: 'aguilena', boca: ['labios', '#b8323a'], aros: ['perla', '#ffffff'], ropa: ['blazer', '#22385c', '#22385c'], lleva: ['collar', 'pin'], mal: 'serio' },
  benja: { nombre: 'Benja', hace: 'Recoge pelotas en el club', edad: 13, fondo: V.hinchas, cabeza: 'nino', piel: '#e8b48d', pelo: ['chascon', '#5a3b28'], cejas: ['normales'], ojos: ['nino'], nariz: 'boton', boca: ['frenillos'], ropa: ['polera', '#2463c4', '#ffffff'], lleva: ['pecas', 'rubor'], ladea: 4 },
  emilia: { nombre: 'Emilia', hace: 'Hincha', edad: 8, fondo: V.hinchas, cabeza: 'nino', piel: '#8f5838', pelo: ['monitos', '#241a18', '#f4708a'], cejas: ['finas', '#241a18'], ojos: ['nino'], nariz: 'boton', boca: ['abierta'], ropa: ['polera', '#f4708a', '#ffffff'], lleva: ['rubor'], ladea: -4 },
  vocero: { nombre: 'Renzo Olavarría', hace: 'Vocero de marcas', edad: 34, fondo: '#e3cfe6', cabeza: 'cuadrada', piel: '#dba47c', pelo: ['copete', '#2f2320'], cejas: ['gruesas'], ojos: ['risuenos'], nariz: 'recta', boca: ['lado'], ropa: ['blazer', '#e0607a', '#20262a'], ladea: -4, mal: 'serio' },
  benja16: { nombre: 'Benja, 16 años', hace: 'Ya juega torneos', edad: 16, fondo: V.hinchas, cabeza: 'corazon', piel: '#e8b48d', pelo: ['chascon', '#5a3b28'], cejas: ['normales'], ojos: ['joven'], nariz: 'boton', gorro: ['cintillo', '#ffffff'], ropa: ['polo', '#2463c4', '#ffffff'], lleva: ['pecas'], ladea: 4 },
  galeria: { nombre: 'La galería', hace: 'Tus hinchas', edad: 29, fondo: V.hinchas, cabeza: 'redonda', piel: '#c98c60', pelo: ['rizos', '#2b2422'], cejas: ['gruesas'], nariz: 'bola', boca: ['abierta'], gorro: ['piluso', '#148350', '#ddf247'], ropa: ['polera', '#e6ede3', '#148350'], lleva: ['pintura', 'bufanda:#0f4a32'], ladea: -4 },
  anselmo: { nombre: 'Don Anselmo, 80 años', hace: 'Te escribe a máquina', edad: 80, fondo: V.hinchas, cabeza: 'larga', piel: '#e6b48f', pelo: ['calvo', '#f1efe9'], cejas: ['tupidas', '#f1efe9'], ojos: ['chicos'], nariz: 'bola', barba: ['bigote', '#f1efe9'], lentes: ['grandes', '#4a3428'], gorro: ['panama', '#7d6a58', '#3b302a'], ropa: ['camisa', '#e4e0cf'], lleva: ['tirantes:#8c3b3b', 'arrugas'], ladea: 4 },
  loro: { nombre: 'La familia del loro', hace: 'Ya se sabe tu apellido', fondo: '#f5d2ba', cabeza: 'ovalada', piel: '#2fa45f', ropa: ['polera', '#2fa45f', '#ddf247'], bicho: LORO },
  ramiro: { nombre: 'Ramiro Vidaurre', hace: 'Jugador, su último año', edad: 39, fondo: '#e6c9a8', cabeza: 'larga', piel: '#c98a5c', pelo: ['atrasLargo', '#6a4c38'], cejas: ['gruesas', '#4d3527'], ojos: ['risuenos'], nariz: 'aguilena', barba: ['dias', '#4d3527'], gorro: ['cintillo', '#c4432a'], ropa: ['polo', '#f3efe4', '#c4432a'], lleva: ['arrugas'], ladea: -3 },
  integridad: { nombre: 'Unidad de Integridad', hace: 'Cuida el juego limpio', edad: 47, fondo: '#b9c6d0', cabeza: 'cuadrada', piel: '#8a5a3c', pelo: ['alras', '#221a18', '#8b8783'], cejas: ['rectas'], ojos: ['calmos'], nariz: 'ancha', boca: ['recta'], lentes: ['rectos', '#1d2a33'], ropa: ['blazer', '#2b3a48', '#ffffff'], lleva: ['corbata:#148350', 'pin'], mal: 'serio' },
  radio: { nombre: 'Radio del club', hace: 'Al aire', edad: 61, fondo: V.prensa, cabeza: 'ancha', piel: '#e3ad88', pelo: ['calvo', '#8d857c'], cejas: ['tupidas', '#8d857c'], ojos: ['risuenos'], nariz: 'bola', barba: ['bigote', '#8d857c'], gorro: ['cascos', '#1c2b2a', '#c4432a'], ropa: ['chaleco', '#3f6f8f', '#e9eeea'], lleva: ['microfono'], ladea: 3 },
  desconocido: { nombre: 'Alguien', hace: 'No dice quién es', fondo: '#93a39a', cabeza: 'ovalada', piel: '#34453e', ropa: ['blazer', '#25332d', '#34453e'] },
};

const HOLLIN: Record<string, number> = { dias: -0.2, corta: 1.2, completa: 3.8, larga: 13 }, TAPA = /ondas|casquete|crespa|bob|melena|lacia/;
export function dibujar(q: Personaje, animo: Animo = 'normal'): string {
  const [k, y0, y1, j, b, c, h, yo] = CABEZA[q.cabeza], t = ((q.ladea ?? 0) * Math.PI) / 180, C = Math.cos(t), S = Math.sin(t), sombra = !q.pelo, dx = (q.ladea ?? 1) < 0 ? -1.2 : 1.2;
  const plano = (ax = 0, ay = 0): Plano => ({ a: k, b: (y1 - y0) / 48, f: (x, y) => { const u = (x - 48) * k + ax, w = yo + (y + ay - 43.5) * (y < 43.5 ? (yo - y0) / 24.5 : (y1 - yo) / 23.5) - 74; return [48 + u * C - w * S, 74 + u * S + w * C]; } }), K = plano(), R = plano(dx);
  const B: Plano = { a: 1, b: 1, f: (x, y) => { const d = Math.abs(x - 48); return [48 + Math.sign(x - 48) * (d < 8.4 ? (d * c) / 8.4 : c + ((d - 8.4) * (h - c)) / 25.6), y]; } };
  const oscura = parseInt(q.piel.slice(1, 3), 16) < 150, som = mezcla(q.piel, sombra ? '#0a1a14' : oscura ? '#250d0a' : '#93391c', 0.26), tra = sombra ? som : mezcla(som, '#3a130c', 0.5);
  const base: Record<string, string> = { p: q.piel, q: som, r: tra, k: '#17271f', w: '#ffffff', g: '#cfd6d2', y: '#ddf247', v: '#148350', o: '#dba93a', h: '#3a4a45', f: '#8397a0', z: '#7a2b26', b: tra, i: q.ojos?.[1] ?? '#17271f' };
  let s = '', ult = '';
  const pon = (z: string, P: Plano, col: Record<string, string | undefined> = {}, fino = 10) => {
    for (const x of z.split(';')) {
      const m = x.match(/^(~?)(\w)([\d.]*)(.+)$/), tono = m && (m[2] in col ? col[m[2]] : base[m[2]]); if (!m || !tono) continue;
      const a = `${m[3] ? 'stroke' : 'fill'}="${tono.replace(/^#(.)\1(.)\2(.)\3$/, '#$1$2$3')}"${m[3] ? ` stroke-width="${+m[3]}"` : ''}`, d = camino(m[1] + m[4], P, fino);
      s = m[3] && a === ult ? `${s.slice(0, -3)}${d}"/>` : `${s}<path ${a} d="${d}"/>`; ult = m[3] ? a : '';
    }
  };
  const tonos = ([, a = '#ffffff', d]: Par) => ({ c: a, d, e: d ?? a, l: mezcla(a, '#ffffff', 0.2), s: mezcla(a, '#0a1a14', 0.26), n: mezcla(a, q.piel, 0.45) });
  const pelo = q.pelo ?? ['pelado', '#333333'], [atras, frente] = PELO[pelo[0]].split('/'), tp = { ...tonos(pelo), v: q.gorro && q.gorro[0] !== 'cascos' ? undefined : mezcla(q.piel, '#ffffff', 0.45) }, lleva = (n: string) => !!q.lleva?.includes(n), bar = q.barba, larga = !!bar && bar[0] in HOLLIN;
  const der = `C59 19 66.5 29 66.5 42C66.5 48 ${48 + j + (18.5 - j) * 0.25} 52 ${48 + j} 56.5C${48 + j - (j - b) * 0.3} 62 ${48 + b} 67 48 67`;
  if (q.bicho) { pon(`${q.bicho.antes};${q.bicho[animo]};${q.bicho.despues}`, B, { ...tonos(q.ropa), e: '#b57f22' }); return marco(q.fondo, s); }
  pon(atras, K, tp, 2);
  if (!TAPA.test(pelo[0])) pon('p7.6M28.9 43.8V47.2;q7.6M67.1 43.8V47.2;r1.3M27.2 42.8Q25.4 45.5 27.8 48M68.8 42.8Q70.6 45.5 68.2 48', K);
  pon(ROPA[q.ropa[0]].replace('SOMBRA', `M39.6 60H56.4V${y1 + 5}C54.7 ${y1 + 9} 45.5 ${y1 + 7} 39.6 ${y1 - 1}Z`), B, { ...tonos(q.ropa), d: q.ropa[2] ?? q.ropa[1] }, 2);
  pon(`pM48 19${der}C${48 - b} 67 ${48 - j + (j - b) * 0.3} 62 ${48 - j} 56.5C${48 - j - (18.5 - j) * 0.25} 52 29.5 48 29.5 42C29.5 29 37 19 48 19Z;qM48 19${der}C${48 + b * 0.9} 65.5 ${48 + j * 0.72} 60 60.6 50C62.4 42 62 32 48 19Z`, K);
  if (sombra) return marco(q.fondo, s);
  if (larga) {
    const g = HOLLIN[bar[0]], dias = bar[0] === 'dias', n = dias ? 0 : 0.6, u = bar[0] === 'corta' ? 54.6 : 53.8, a = bar[0] === 'larga' ? 0.6 : -1, z = (l: number) => 48 + l;
    const cae = (m: 1 | -1) => (dias ? [[18.5, 48, j + (18.5 - j) * 0.25, 52, j, 56.5], [j - (j - b) * 0.3, 62, b, 67, 0, 67]] : [[18.5 + n / 3, 50, j + n, 54, j + n, 57], [j + a, 64 + g, b, 67 + g, 0, 67 + g]]).map((v) => v.map((w, l) => (l % 2 ? w : z(w * m))));
    const [i1, i2] = cae(-1), [d1, d2] = cae(1);
    pon(`cM${z(-18.5 - n / 3)} ${dias ? 42 : 44}C${i1.join(' ')}C${i2.join(' ')}C${d2[2]} ${d2[3]} ${d2[0]} ${d2[1]} ${d1[4]} ${d1[5]}C${d1[2]} ${d1[3]} ${d1[0]} ${d1[1]} ${z(18.5 + n / 3)} ${dias ? 42 : 44}C64.4 49 ${46 + j} ${u} 57.5 ${u + 0.6}C54 ${u - 1.4} 51 ${u - 0.2} 48 ${u + 0.8}C45 ${u - 0.2} 42 ${u - 1.4} 38.5 ${u + 0.6}C${50 - j} ${u} 31.6 49 ${z(-18.5 - n / 3)} ${dias ? 42 : 44}Z`, K, { c: dias ? bar[1] + (parseInt(bar[1]!.slice(1, 3), 16) > 180 ? 'a0' : '66') : bar[1] });
    if (bar[2]) pon('d1.6M42 70C42.6 73 44 75.4 45.6 77M54 70C53.4 73 52 75.4 50.4 77M36 62C36.6 65 37.4 67 38.6 69M60 62C59.4 65 58.6 67 57.4 69', K, tonos(bar));
  }
  if (lleva('rubor')) pon('~u5.4M57.8 51.8H60.4', R, { u: '#e4583f40' }); if (lleva('pecas')) pon('~q1.6M53.4 50.4H53.5M56 51.8H56.1M59 50.2H59.1', R, { q: mezcla(som, tra, 0.35) }); if (lleva('pintura')) pon('~v2.3M55.2 50.4L61.2 49.4;~w2.3M55.6 53.6L60.8 52.8', R);
  const [tipo, lab = '#b4483f'] = q.boca ?? ['linea'], L = bar && /bigote|morsa/.test(bar[0]) ? plano(dx, 2.4) : R, col = { c: lab, b: larga && bar[0] !== 'dias' ? mezcla(q.piel, '#a8392b', 0.42) : tra }, ABRE = 'M40.5 58Q48 60.4 55.5 58Q54.5 66 48 66Q41.5 66 40.5 58Z', DIENTES = 'wM41.4 58.7Q48 60.9 54.6 58.7Q53.4 62.8 48 62.8Q42.6 62.8 41.4 58.7Z', RIE = 'zM42 58Q48 60 54 58Q53.4 64 48 64Q42.6 64 42 58Z;wM42.8 58.6Q48 60.4 53.2 58.6Q52.4 61.8 48 61.8Q43.6 61.8 42.8 58.6Z';
  if (animo === 'bien') pon(`z${ABRE};${DIENTES}${tipo === 'labios' ? `;c1.5${ABRE}` : tipo === 'frenillos' ? ';f1M43 60.6Q48 62 53 60.6' : ''}`, L, col);
  else if (tipo === 'labios') pon(animo === 'mal' ? 'cM42 61.5Q45 57.2 48 58.4Q51 57.2 54 61.5Q48 62.6 42 61.5Z;z1.1M42.5 61.3Q48 58.6 53.5 61.3' : 'cM41.4 58.6Q45.4 56.2 48 57.5Q50.6 56.2 54.6 58.6Q52.6 63.8 48 63.8Q43.4 63.8 41.4 58.6Z;z1.1M41 58.3Q48 61.8 55 58.3', L, col);
  else pon(animo === 'mal' ? (q.mal === 'serio' ? 'b2.1M42.8 60.6Q48 58 53.2 60.6' : 'b2.1M42.5 61Q48 56.8 53.5 61') : tipo === 'recta' ? 'b2.1M42.6 59Q48 60.8 53.4 58.8' : tipo === 'lado' ? 'b2.1M42.4 60Q48.8 62 54.4 57.4' : tipo === 'linea' ? 'b2.1M41.8 58.4Q48 62.6 54.2 58.4' : tipo === 'frenillos' ? `${RIE};f.9M44 60.3Q48 61.4 52 60.3` : RIE, L, col);
  pon(`${NARIZ[q.nariz ?? 'recta']};${lleva('arrugas') ? `~r1.3M51.8 49.8Q56 51.4 61.2 49.4M57.8 53.4Q59.2 56 58.4 59.4${q.gorro ? '' : 'M48 29.4Q51 29.4 54 30.4'};` : ''}${OJOS[q.ojos?.[0] ?? 'normal']}${lleva('naricera') ? ';g1.2M45.6 53A1.7 1.7 0 1 0 47.6 54.8' : ''}`, R);
  if (bar && BARBA[bar[0]]) pon(BARBA[bar[0]], R, tonos(bar));
  const [w, arco, alto] = CEJAS[q.cejas?.[0] ?? 'normales'], [a1, a2, a3] = GESTO[animo === 'mal' ? q.mal ?? 'pena' : animo], y = (n: number) => alto + n, r = w / 2;
  pon(`~cM52.4 ${y(a1 - r)}Q57 ${y(a2 - arco - r)} 62 ${y(a3 + 0.4)}Q57 ${y(a2 - arco + r + 0.6)} 52.4 ${y(a1 + r)}A${r} ${r} 0 0 1 52.4 ${y(a1 - r)}`, R, { c: q.cejas?.[1] ?? mezcla(pelo[1]!, '#000000', 0.12) });
  const encima = /sol|lupa/.test(q.lentes?.[0] ?? ''); if (q.lentes && !encima) pon(LENTES[q.lentes[0]], R, tonos(q.lentes)); pon(frente, K, tp, 2); if (q.lentes && encima) pon(LENTES[q.lentes[0]], K, tonos(q.lentes));
  if (q.gorro) pon(GORRO[q.gorro[0]], K, tonos(q.gorro), 2); if (q.aros) pon(AROS[q.aros[0]], K, tonos(q.aros)); if (lleva('lapiz')) pon('o2.4M66 39L74 30.6;k2M74.4 30.2L75.4 29.2', K);
  for (const x of q.lleva ?? []) { const [n, col] = x.split(':'); if (LLEVA[n]) pon(LLEVA[n], B, col ? tonos(['', col]) : n === 'cuadros' ? tonos(q.ropa) : {}); }
  return marco(q.fondo, s);
}
/** El fondo es una pelota: recortada en círculo se le ven las dos costuras. */
const marco = (fondo: string, s: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="${fondo}" d="M0 0h96v96H0z"/><path stroke="${mezcla(fondo, '#ffffff', 0.38)}" stroke-width="3" d="M-4-3c31 30 31 72 0 102M100-3c-31 30-31 72 0 102"/>${s}</svg>`;

/** Lo que hace falta del jugador para que su familia se le parezca. Sirve pasar su Ficha entera; con la edad, los papás se llenan de canas. */
export interface Sangre { piel: string; pelo: string; edad?: number; peinado?: string; cara?: { corte?: string; perilla?: number; mejillas?: number } }
const FAMILIA: Record<string, [liso: string, crespo: string]> = { mama: ['melena', 'crespa'], papa: ['entradas', 'alras'], hermana: ['lacia', 'pompon'] };
const luz = (s: Sangre): Sangre => ({ ...s, piel: mezcla(s.piel, '#ffd9b8', 0.1), pelo: mezcla(s.pelo, '#6b5146', 0.16) });
const crespo = (s: Sangre) => /afro|cresp|riz|rulo/.test(`${s.cara?.corte} ${s.peinado}`) || parseInt(s.piel.slice(1, 3), 16) < 140;
function pariente(k: string, s: Sangre): Personaje {
  const q = PERSONAJES[k], anos = s.edad ?? 24, canas = k === 'hermana' ? 0 : Math.min(0.85, Math.max(0, (anos - 24) * 0.05)), pelo = mezcla(s.pelo, '#d8d5cf', canas);
  return { ...q, piel: s.piel, pelo: [FAMILIA[k][+crespo(s)], pelo, k === 'papa' ? mezcla(s.pelo, '#d8d5cf', Math.max(0.6, canas)) : q.pelo![2]], cejas: [q.cejas![0], mezcla(pelo, '#000000', 0.15)], barba: q.barba && [q.barba[0], mezcla(pelo, '#000000', 0.1)], lleva: [...(q.lleva ?? []), ...(k !== 'hermana' && anos >= 34 ? ['arrugas'] : [])] };
}

const hechas = new Map<string, string>(), guarda = (c: string, f: () => string) => { let s = hechas.get(c); if (!s) hechas.set(c, (s = f())); return s; };
/** El retrato de alguien, listo para poner en la página. Con el jugador en "sangre", la mamá, el papá y la hermana salen parecidos a él. */
export const cara = (clave: string, animo: Animo = 'normal', sangre?: Sangre): string =>
  sangre && Object.hasOwn(FAMILIA, clave) ? guarda([clave, animo, sangre.piel, sangre.pelo, sangre.edad, crespo(sangre)].join(), () => dibujar(pariente(clave, luz(sangre)), animo)) : guarda(clave + animo, () => dibujar(PERSONAJES[Object.hasOwn(PERSONAJES, clave) ? clave : 'desconocido'], animo));

/** Un jugador sin foto, dibujado igual que los demás. Sirve pasar su Ficha. */
export interface SinFoto extends Sangre { id: string; camiseta: string; camiseta2?: string; gorro?: string; gorroAtras?: boolean; vincha?: string; polo?: boolean }
const CORTE: Record<string, string> = { ralo: 'ralo', alras: 'alras', rapado: 'alras', corto: 'corto', medio: 'despeinado', copete: 'copete', raya: 'lado', flequillo: 'flequillo', largo: 'atrasLargo', ondas: 'despeinado', rizado: 'rulos', rulos: 'crespoCorto', afro: 'afro', crespo: 'alto' };
export const caraDeJugador = (f: SinFoto, animo: Animo = 'normal'): string => guarda([f.id, animo, f.piel, f.pelo, f.camiseta].join(), () => {
  const { piel, pelo } = luz(f);
  let n = 7; for (const c of f.id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const de = <T,>(...l: T[]): T => { n = (n * 1664525 + 1013904223) >>> 0; return l[(n >>> 12) % l.length]; }, pelos = Math.max(f.cara?.perilla ?? 0, f.cara?.mejillas ?? 0), forma = CORTE[f.cara?.corte ?? f.peinado ?? 'corto'] ?? 'corto', corte = forma === 'corto' ? de('corto', 'corto', 'entradas') : forma === 'despeinado' ? de('despeinado', 'flequillo', f.vincha ? 'despeinado' : 'cortina') : forma;
  return dibujar({
    nombre: '', hace: '', fondo: de('#cfe3d3', '#d3dfea', '#ecdcc0', '#dfe8b8', '#e7d9e4'), cabeza: de('ovalada', 'cuadrada', 'larga', 'fina', 'corazon', 'pera'), piel, pelo: [f.gorro && corte !== 'atrasLargo' ? 'sienes' : corte, pelo],
    cejas: [de('gruesas', 'normales', 'rectas')], ojos: [de('normal', 'calmos', 'risuenos')], nariz: de('recta', 'larga', 'punta', 'aguilena', 'ancha', 'bola'), barba: pelos > 0.5 ? ['corta', pelo] : pelos > 0.2 ? ['dias', pelo] : undefined,
    gorro: f.gorro ? [f.gorroAtras ? 'alreves' : 'jockey', f.gorro] : f.vincha ? ['cintillo', f.vincha] : undefined, ropa: [f.polo ? 'polo' : 'polera', f.camiseta, f.camiseta2], ladea: de(-4, -3, 3, 4), mal: 'serio',
  }, animo);
});

const FIJA: Record<string, string> = { entrenador: 'lalo', casa: 'mama', agente: 'valentina', hinchas: 'galeria', preparador: 'tito', kine: 'paula', mental: 'andrea', encordador: 'checho', prensa: 'marcela', marca: 'vocero', organizador: 'gaston', federacion: 'teresa', nino: 'benja' };
const POR_NOMBRE = new Map(Object.entries(PERSONAJES).map(([k, q]) => [q.nombre, k]));
/** Qué cara va con quién habla: primero la firma, después el contratado en ese cargo y al final la persona de siempre. Para "amigo" y "rival" usa la foto del jugador o caraDeJugador. */
export const claveDe = (de: string, firma?: string, equipo: Partial<Record<string, string>> = {}): string => POR_NOMBRE.get(firma ?? '') ?? POR_NOMBRE.get(equipo[de] ?? '') ?? FIJA[de] ?? 'desconocido';
/** Todo junto para la tarjeta: cara, nombre y cargo. */
export function persona(de: string, firma?: string, equipo: Partial<Record<string, string>> = {}, animo: Animo = 'normal', sangre?: Sangre) {
  const k = claveDe(de, firma, equipo), q = PERSONAJES[k], tuyo = !firma && equipo[de] === q.nombre;
  return { cara: cara(k, animo, sangre), nombre: firma ?? equipo[de] ?? q.nombre, cargo: tuyo ? `Tu ${q.hace[0].toLowerCase()}${q.hace.slice(1)}` : q.hace };
}
