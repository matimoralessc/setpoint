import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Aspecto } from './cuerpo';
import { mezclar, parte, puntos } from './cabeza';
import { calzar } from './calzar';
import { NORMAL, type Cara } from './cara';
import { HUESOS } from './huesos';
import { CAPSULAS, ponerCapsulas } from './tela';

const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const U = import.meta.glob('./texturas/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>, tex = new Map<string, THREE.Texture>();
const textura = (n: string, color = true) => { let t = tex.get(n); if (!t) { t = new THREE.TextureLoader().load(U[`./texturas/${n}.webp`]); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex.set(n, t); } return t; };
const PELOS_LISTOS = Object.keys(U).filter((k) => k.includes('/pelo-')).map((k) => k.slice(16, -5));
export const cargarTexturas = () => { for (const n of ['piel-clara', 'piel-oscura', 'cejas', 'ojo', 'pestanas', ...PELOS_LISTOS.map((p) => 'pelo-' + p)]) textura(n, n !== 'cejas'); };

export interface Corte { malla: string; vol: number; lados?: number; pinta: number; ralo?: number; fade?: number }
export const CORTES: Record<string, Corte> = {
  rapado: { malla: '', vol: 0, pinta: 0.62 }, alras: { malla: '', vol: 0, pinta: 0.95 }, ralo: { malla: 'short04', vol: 0.45, fade: 0.6, pinta: 0.6, ralo: 0.35 },
  corto: { malla: 'short01', vol: 0.62, fade: 0.8, lados: 0.75, pinta: 1 }, medio: { malla: 'short02', vol: 0.8, fade: 0.35, lados: 0.35, pinta: 1 }, copete: { malla: 'culturalibre_hair_02', vol: 0.95, fade: 0.9, lados: 0.7, pinta: 1 }, raya: { malla: 'culturalibre_hair_02', vol: 0.8, fade: 0.45, lados: 0.3, pinta: 1 },
  flequillo: { malla: 'short02', vol: 0.95, fade: 0.3, lados: 0.2, pinta: 1 }, atras: { malla: 'short04', vol: 1, fade: 0.4, pinta: 1 }, largo: { malla: 'short02', vol: 1.25, pinta: 1 }, mono: { malla: 'rehmanpolanski_hair_bun_brown', vol: 1, pinta: 1 }, cola: { malla: 'ponytail01', vol: 0.9, pinta: 1 },
  ondas: { malla: 'short02', vol: 1.1, fade: 0.2, lados: 0.2, pinta: 1 }, rizado: { malla: 'afro01', vol: 0.4, pinta: 1 }, rulos: { malla: 'afro01', vol: 0.75, pinta: 1 }, afro: { malla: 'afro01', vol: 0.9, lados: 0.4, pinta: 1 }, crespo: { malla: 'afro01', vol: 0.16, pinta: 1 },
};
export const corteDe = (a: Aspecto): Corte => CORTES[a.cara?.corte ?? (a.cola === 'mono' ? 'mono' : a.cola ? 'cola' : a.peinado ?? 'corto')] ?? CORTES.corto;

const GLSL = `
varying vec3 vB; uniform vec3 uPiel, uPelo, uLab, uBarC, uCejC, uMed; uniform vec4 uBar, uMas; uniform float uPinta, uRalo, uEntra; uniform vec4 uCeja; uniform sampler2D uCejas;
float h31(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rui(vec3 x){ vec3 i = floor(x), t = fract(x); t = t*t*(3.-2.*t);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),t.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),t.x),t.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),t.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),t.x),t.y),t.z); }
float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
`;
const PIEL = `
vec3 B = vB, tx = diffuseColor.rgb/uMed; float l = abs(B.x), rug = .52, lz = lum(tx), fino = 1.-smoothstep(.006, .022, fwidth(B.y));
vec3 pi = uPiel*mix(vec3(lz), tx, .85);
{ float yn = 7.12+.85*smoothstep(.45, -.1, B.z); pi = mix(pi, uPiel*mix(1., lz, .1), smoothstep(yn+.12, yn-.12, B.y+.45*max(0., B.z-.7))); }
{
  float ar = B.y-(8.8+uEntra*.12*smoothstep(.15, .45, l)*smoothstep(.75, .5, l)), zl = .98-uEntra*.2-.5*smoothstep(8.25, 8.0, B.y), yb = B.z > .45 ? 7.95 : 8.0-.05*smoothstep(-.5, .35, B.z)-.2*smoothstep(.12, -.25, B.z);
  float la = min(zl-B.z, B.y-yb), d = B.z < .3 ? la : max(min(ar, 9.), min(la, l*4.-1.6)), oreja = smoothstep(.7, .745, l)*smoothstep(.1, .22, B.z)*smoothstep(8.38, 8.3, B.y)*smoothstep(7.7, 7.76, B.y), cu = (1.-oreja)*smoothstep(-.07, .12, d+(rui(B*vec3(46., 30., 46.))-.5)*.1);
  pi = mix(pi, uPiel*clamp(lz, .9, 1.06), smoothstep(.0, .3, d)*.85*(1.-oreja));
  float gr = mix(.8, .72+.45*rui(B*110.), fino); cu *= uPinta*gr*(1.-uRalo*smoothstep(8.6, 9.1, B.y)); pi = mix(pi, uPelo*.75, clamp(cu, 0., .96)); rug = mix(rug, .8, cu); }
{ vec3 la = uLab; float yb = B.y-(7.5+.03*l), hb = .115*sqrt(max(0., 1.-l*l/.066)), m = smoothstep(.03, -.012, abs(yb+.005)-hb)*step(1.35, B.z)*smoothstep(.262, .235, l); pi = mix(pi, mix(uPiel, la, .55)*clamp(lz*1.45, .45, 1.2), m*.8); rug = mix(rug, .36, m);
  float cara = smoothstep(.5, .95, B.z)*step(6.9, B.y), hu = rui(B*vec3(95., 60., 95.)), pu = mix(.8, .55+hu*.5, fino);
  float bi = smoothstep(.34, .26, l)*smoothstep(7.55, 7.6, B.y+.04*l)*smoothstep(7.745, 7.69, B.y+.25*l*l), mo = smoothstep(.1, .05, l)*smoothstep(7.41, 7.37, B.y)*smoothstep(7.22, 7.3, B.y);
  float pe = smoothstep(.36, .24, l)*smoothstep(7.42, 7.3, B.y-.35*smoothstep(.2, .3, l))*smoothstep(6.92, 7.06, B.y+.08*smoothstep(1., .8, B.z));
  float li = 7.36+smoothstep(.22, .62, l)*.52, me = smoothstep(li+.08, li-.1, B.y)*smoothstep(.2, .32, l)*smoothstep(6.95, 7.12, B.y+.3*smoothstep(1.2, .6, B.z))*smoothstep(.36, .5, B.z);
  float pt = smoothstep(.48, .56, B.z)*smoothstep(.86, .76, B.z)*smoothstep(8.12, 8.0, B.y)*smoothstep(7.45, 7.6, B.y)*step(.5, l);
  float bb = max(max(bi*uBar.x, max(pe, mo)*uBar.y), max(me*uBar.z, pt*uMas.x*.65)); bb *= (1.-m)*smoothstep(.1, .42, B.z)*smoothstep(6.98, 7.2, B.y+.28*smoothstep(.8, 1.25, B.z)); pi = mix(pi, mix(uBarC, uPiel*uBarC*2., .25)*.9, clamp(bb*pu, 0., .88)); rug = mix(rug, .8, bb); }
{ vec2 q = (vMapUv-uCeja.xy)/(uCeja.zw-uCeja.xy); float n = uMas.y, g = 0.; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) g = texture2D(uCejas, (vec2(mod(n, 4.), 2.-floor(n/4.))+q)/vec2(4., 3.)).g;
  g = smoothstep(.0, .75-.25*uMas.w, g)*min(1., .55+.4*uMas.w); pi = mix(pi, mix(uCejC*.8, uPiel*.3, .25), clamp(g, 0., .9)); rug = mix(rug, .75, g); }
{ float mj = smoothstep(.34, .0, length(vec3((l-.42)*.9, B.y-7.86, 0.)))*step(.7, B.z), na = smoothstep(.2, .02, length(B-vec3(0., 7.8, 1.72))); pi *= mix(vec3(1.), vec3(1.05, .9, .87), clamp(uMas.z, 0., 1.)*max(mj*.8, na));
  float pc = smoothstep(.72, .8, rui(B*31.))*smoothstep(.75, .3, l)*smoothstep(7.5, 7.75, B.y)*smoothstep(8.3, 8.1, B.y)*step(.9, B.z); pi *= mix(vec3(1.), vec3(.78, .6, .48), pc*uBar.w*.75); }
pi *= mix(1., .985+.03*rui(B*70.), fino); rug += .1*(rui(B*45.)-.5);
diffuseColor.rgb = pi;
`;
export const TIBIO = `
#if NUM_DIR_LIGHTS > 0
{ float nl = dot(normal, directionalLights[0].direction), bo = smoothstep(-.35, .05, nl)*smoothstep(.45, .05, nl); reflectedLight.directDiffuse += diffuseColor.rgb*directionalLights[0].color*vec3(.03, .012, .008)*bo; }
#endif
`;
export const BORDE = `{ float fr = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb*fr*FUERZA*(ambientLightColor+hemisphereLights[0].skyColor)*.5; }\n`;
type Cap = { a: THREE.Vector4[]; b: THREE.Vector3[] };
type Uni = Record<string, unknown>;
function vestir(m: THREE.MeshStandardMaterial, clave: string, u: Uni, cap: Cap, cambia: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  m.onBeforeCompile = (s) => { for (const [k, v] of Object.entries(u)) s.uniforms[k] = { value: v }; cambia(s); ponerCapsulas(s, cap); }; m.customProgramCacheKey = () => clave + CAPSULAS; return m;
}
const col = (c: THREE.ColorRepresentation) => new THREE.Color(c), claro = (h: string) => { const c = col(h); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };
const BASE = '#include <common>\nattribute vec3 quieta; varying vec3 vB;', PASA = '#include <begin_vertex>\nvB = quieta;';
/** La piel del cuello junto a la polera se dibuja un poco mas atras: al mirar arriba la nuca no atraviesa el cuello de la polera. */
export const DETRAS = `#include <project_vertex>
{ float kc = .012*smoothstep(.045, .012, position.y-1.54+.45*(position.z-.02))*(1.-step(11., quieta.y)); if (kc > 0.) { vec4 pz = projectionMatrix*(mvPosition-vec4(0., 0., kc, 0.)); gl_Position.z = pz.z*gl_Position.w/pz.w; } }`;
/** Piel de los que no tienen foto: menos amarilla y clara, como sale la piel de las fotos con la luz del juego. */
export const natural = (h: string) => { const c = col(h), l = claro(h), k = 1 - 0.3 * S(0.05, 0.35, l); return c.setRGB(c.r * 0.95 * k, c.g * 0.98 * k, c.b * 1.28 * k); };
const CEJA = new THREE.Vector4(0.5203 - 0.0045, 0.3735, 0.5711 - 0.0045, 0.5559);
const CLARA = new THREE.Vector3(0.8351, 0.4487, 0.2674), OSCURA = new THREE.Vector3(0.0741, 0.0327, 0.0188);
export function materialPiel(a: Aspecto, k: Cara, co: Corte, cap: Cap) {
  const os = claro(a.piel) < 0.13; let h = 0; for (const x of a.piel + a.pelo + k.ojos) h = (h * 31 + x.charCodeAt(0)) >>> 0;
  const gruesa = k.cejaGrosor > 1.15 ? [8, 11, 0] : k.cejaGrosor < 0.8 ? [7, 9] : [0, 11], ce = k.cejaForma ?? gruesa[h % gruesa.length];
  const u: Uni = { uPiel: natural(a.piel), uPelo: col(a.pelo), uLab: natural(k.labio || a.piel).lerp(natural(a.piel).multiply(new THREE.Color(0.9, 0.5, 0.46)), k.labio ? 0.6 : 1), uBarC: col(k.barbaColor || a.pelo), uCejC: col(k.cejaColor || a.pelo), uMed: os ? OSCURA : CLARA, uBar: new THREE.Vector4(k.bigote, k.perilla, Math.max(k.mejillas, (k.quijada ?? 0) * 0.55), k.pecas), uMas: new THREE.Vector4(k.patillas, ce, k.rubor + 0.25, Math.min(1.2, k.cejaGrosor)), uPinta: co.pinta, uRalo: Math.max(co.ralo ?? 0, k.pelo?.ralo ?? 0), uEntra: Math.max(a.entradas ?? 0, k.pelo?.entradas ?? 0), uCeja: CEJA, uCejas: textura('cejas', false) };
  return vestir(new THREE.MeshStandardMaterial({ map: textura(os ? 'piel-oscura' : 'piel-clara'), roughness: 0.5 }), 'rostro', u, cap, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', BASE).replace('#include <begin_vertex>', PASA).replace('#include <project_vertex>', DETRAS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', PIEL).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rug, .05, 1.);').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + TIBIO).replace('#include <opaque_fragment>', BORDE.replace('FUERZA', '.2') + '#include <opaque_fragment>'); });
}
export const materialOjo = (k: Cara, cap: Cap) => vestir(new THREE.MeshStandardMaterial({ map: textura('ojo'), roughness: 0.12 }), 'ojo', { uOjo: col(k.ojos || '#4a2e18') }, cap, (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', BASE).replace('#include <begin_vertex>', PASA);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uOjo; varying vec3 vB;').replace('#include <color_fragment>', `
{ vec2 q = vMapUv-(vMapUv.x > .5 ? vec2(.707, .705) : vec2(.2925, .2975)); float d = length(q); vec3 t = diffuseColor.rgb; float i = 1.-smoothstep(.112, .12, d), pu = 1.-smoothstep(.036, .042, d);
  vec3 ir = uOjo*(.3+1.4*dot(t, vec3(.33)))*mix(1.5, .75, smoothstep(.04, .11, d)); diffuseColor.rgb = mix(mix(vec3(.44, .425, .41)*mix(vec3(1.), t*1.7, .5), ir, i), vec3(.006), pu);
  diffuseColor.rgb *= smoothstep(8.33, 8.2, vB.y)*.55+.45; }`); });
export const materialPestana = (cap: Cap) => vestir(new THREE.MeshStandardMaterial({ map: textura('pestanas'), color: '#120d0a', alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }), 'pestana', {}, cap, () => {});
export const materialPeloMalla = (a: Aspecto, k: Cara, co: Corte, cap: Cap) => vestir(new THREE.MeshStandardMaterial({ map: textura('pelo-' + co.malla), color: a.pelo, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.86 }), 'hebra', { uMec: col(k.pelo?.mechas || a.pelo), uCua: k.pelo?.mechas ? k.pelo.cuantas ?? 0.5 : 0, uFade: co.fade ?? 0 }, cap, (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', BASE).replace('#include <begin_vertex>', PASA);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uMec; uniform float uCua, uFade; varying vec3 vB;\nfloat hp(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p+34.345); return fract(p.x*p.y); }').replace('#include <color_fragment>', '')
    .replace('#include <map_fragment>', `vec4 te = texture2D(map, vMapUv); float lu = mix(te.g*4.6, 1., .25); { float me = smoothstep(.45, .85, sin(vB.x*23.+vB.y*5.)*.5+.5); diffuseColor.rgb = mix(diffuseColor.rgb, uMec, uCua*me); }
{ float az = smoothstep(.25, -.5, vB.z), bajo = mix(8.42, 8.12, az), sube = max(uFade, .55*az)*mix(.42, .75, az), hb = hp(floor(vec2(atan(vB.x, vB.z)*95., vB.y*9.)));
  float q = (vB.y-bajo)/max(sube, .12); if (q < hb*.9*smoothstep(1.02, .84, vB.z) && vB.z < 1.) discard; }
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .065, .05), .16); diffuseColor.rgb *= clamp(lu, .45, 2.2)*(gl_FrontFacing ? 1. : .55); diffuseColor.a = te.a;`)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
#if NUM_DIR_LIGHTS > 0
{ vec3 ar = normalize((viewMatrix*vec4(0., 1., 0., 0.)).xyz+.001), tg = normalize(ar-normal*dot(ar, normal)+vec3(.001)); tg = normalize(tg+normal*(te.g-.22)*1.3); vec3 H = normalize(directionalLights[0].direction+normalize(vViewPosition)); float th = dot(tg, H), ss = sqrt(max(0., 1.-th*th));
  reflectedLight.directSpecular += directionalLights[0].color*(pow(ss, 60.)*.035+pow(ss, 14.)*diffuseColor.rgb*.22)*saturate(dot(normal, directionalLights[0].direction)*1.4+.3)*smoothstep(.05, .4, te.g+.2); }
#endif`).replace('#include <opaque_fragment>', BORDE.replace('FUERZA', '.16') + '#include <opaque_fragment>'); });

export const O = new THREE.Vector3(0, 1.745, 0);
export const alaGorro = (z: number, atras: boolean) => (atras ? 1.768 + 0.03 * z : 1.76 + 0.23 * z);
export function mapa(gs: THREE.BufferGeometry[], tope: (y: number) => boolean) {
  const NA = 64, NE = 40, R = new Float32Array(NA * NE), v = new THREE.Vector3(), pon = (x: number, y: number, z: number) => { v.set(x, y, z).sub(O); if (!tope(y)) return; const r = v.length(), i = Math.floor((((Math.atan2(v.x, v.z) / Math.PI / 2) % 1) + 1) * NA) % NA, j = Math.min(NE - 1, Math.floor((Math.asin(v.y / r) / Math.PI + 0.5) * NE)); R[j * NA + i] = Math.max(R[j * NA + i], r); };
  for (const g of gs) { const P = g.attributes.position.array, I = g.index!.array; const Q = g.attributes.quieta.array, oreja = (i: number) => Math.abs(Q[i * 3]) > 0.735 && Q[i * 3 + 1] < 8.36 && Q[i * 3 + 1] > 7.6 && g !== gs[1]; for (let t = 0; t < I.length; t += 3) { if (oreja(I[t]) || oreja(I[t + 1]) || oreja(I[t + 2])) continue; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; for (const [x, y, z] of [[1, 0, 0], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33]]) pon(P[a] * x + P[b] * y + P[c] * z, P[a + 1] * x + P[b + 1] * y + P[c + 1] * z, P[a + 2] * x + P[b + 2] * y + P[c + 2] * z); } }
  for (let n = 0; n < 6; n++) for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) if (!R[j * NA + i]) { const l = [R[j * NA + ((i + 1) % NA)], R[j * NA + ((i + NA - 1) % NA)], R[Math.min(NE - 1, j + 1) * NA + i], R[Math.max(0, j - 1) * NA + i]].filter(Boolean); if (l.length) R[j * NA + i] = l.reduce((a, b) => a + b, 0) / l.length; }
  return (az: number, el: number) => { const a = (((az / Math.PI / 2) % 1) + 1) * NA - 0.5, e = Math.min(NE - 1.01, Math.max(0, (el / Math.PI + 0.5) * NE - 0.5)), i = Math.floor(a), j = Math.floor(e), g = (x: number, y: number) => R[y * NA + (((x % NA) + NA) % NA)], u = a - i, w = e - j; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w; };
}
/** Cuanto va hacia adelante la cabeza sobre el cuerpo comun, y el cuello (medio ancho, atras y adelante segun la altura) que entra en su polera. */
export const ADELANTE = 0.042;
const TRONCO = [[1.45, 0.07, -0.05, 0.03], [1.5, 0.069, -0.056, 0.036], [1.54, 0.069, -0.0605, 0.0395], [1.58, 0.0675, -0.0625, 0.037], [1.62, 0.0625, -0.068, 0.034], [1.67, 0.0615, -0.08, 0.031], [1.71, 0.064, -0.092, 0.03]].map(([y, x, a, b]) => [y, x, a - ADELANTE, b - ADELANTE]);
const tronco = (y: number) => { let i = 0; while (i < TRONCO.length - 2 && TRONCO[i + 1][0] < y) i++; const A = TRONCO[i], B = TRONCO[i + 1], u = Math.min(1, Math.max(0, (y - A[0]) / (B[0] - A[0]))); return [1, 2, 3].map((k) => A[k] + (B[k] - A[k]) * u); };
export function encuellar(p: number[], ne: number, bajo = false) {
  const [x, y, z] = p, fr = S(-0.06, 0.03, z), w = bajo ? S(1.655 - 0.05 * fr, 1.58 - 0.035 * fr, y + 0.5 * Math.max(0, z - 0.045)) : S(1.705 - 0.105 * fr, 1.63 - 0.11 * fr, y + 0.5 * Math.max(0, z - 0.045)); if (w <= 0) return p;
  const [rx, za, zd] = tronco(y), g = 1 + (ne - 0.02) * 0.9, cz = (za + zd) / 2, an = Math.atan2(x, z - cz), r = Math.hypot(x, z - cz), rz = (zd - za) / 2, m = g / Math.hypot(Math.sin(an) / rx, Math.cos(an) / rz);
  if (r > m * 1.25) p[1] -= w * Math.min(0.05, (r - m * 1.25) * 0.8); p[0] += (Math.sin(an) * m - x) * w; p[2] += (cz + Math.cos(an) * m - z) * w; return p;
}
function alisar(g: THREE.BufferGeometry) { g.computeVertexNormals(); const Q = g.attributes.quieta.array, N = g.attributes.normal.array as Float32Array, m = new Map<string, number[]>();
  for (let i = 0; i < Q.length; i += 3) { const k = `${Q[i].toFixed(4)},${Q[i + 1].toFixed(4)},${Q[i + 2].toFixed(4)}`, l = m.get(k); if (l) l.push(i); else m.set(k, [i]); }
  for (const l of m.values()) if (l.length > 1) { const s = [0, 1, 2].map((k) => l.reduce((a, i) => a + N[i + k], 0)), d = Math.hypot(...s) || 1; for (const i of l) for (let k = 0; k < 3; k++) N[i + k] = s[k] / d; } }
/** Piel bajo la polera: tapa por dentro el borde de abajo del cuello, que no es parejo. */
const ESCOTE = [[1.562, 0.064, -0.058, 0.032], [1.535, 0.0655, -0.058, 0.0355], [1.51, 0.072, -0.062, 0.043], [1.485, 0.086, -0.072, 0.052]];
function escote() {
  const n = 28, pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], [ip, iu] = (['pecho', 'cuello'] as const).map((h) => HUESOS.indexOf(h)), g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
  ESCOTE.forEach(([y, rx, a, b], j) => { for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2, p = j * n + i, q = j * n + ((i + 1) % n), x = Math.sin(an) * rx, z = (a + b) / 2 + (Math.cos(an) * (b - a)) / 2 - ADELANTE, w = pesaCuello(0, S(1.56, 1.52, y), x, y - TELA(z), TELA(z)); pos.push(x, y, z); si.push(iu, ip, 0, 0); sw.push(w[1], w[2], 0, 0); if (j < ESCOTE.length - 1) idx.push(p, p + n, q, q, p + n, q + n); } });
  const m = n * ESCOTE.length, quieta = new Float32Array(m * 3); for (let i = 1; i < m * 3; i += 3) quieta[i] = 6;
  g.setAttribute('position', new F(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('uv', new F(new Float32Array(m * 2).fill(0.5), 2)); g.setAttribute('quieta', new F(quieta, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new F(sw, 4)); return g;
}
/** Pesos de la piel del cuello [cabeza, cuello, pecho]: junto a la polera se mueve con ella y mas arriba con la cabeza. `alto` es cuanto sobresale de la polera, que ahi llega hasta `tela`. */
export function pesaCuello(wc: number, wp: number, x: number, alto: number, tela: number) { const k = S(0.002, 0.04, alto), u = 0.3 * S(0.105, 0.075, Math.abs(x)) * S(1.545, 1.585, tela); return [wc * k, Math.max(0, 1 - wc - wp) * k + u * (1 - k), wp * k + (1 - u) * (1 - k)]; }
const TELA = (z: number) => 1.54 - 0.45 * (z + ADELANTE - 0.02);
const MENTON = 3510;
export const medida = (alto: number, altura: number) => Math.min(1, Math.max(0.82, (0.247 + 0.06 * (altura - 1.8)) / (alto * (altura / 1.85))));
export interface Rostro { alto: number; piel: THREE.BufferGeometry; ojos?: THREE.BufferGeometry; pestanas?: THREE.BufferGeometry; pelo?: THREE.BufferGeometry; radio(az: number, el: number): number; corte: Corte; propio?: boolean; fija?: boolean }
function anclar(P: Float32Array, pesos: Record<string, number>) {
  if (!pesos.africano && !pesos.asiatico) return P;
  const mide = (Q: Float32Array) => { const o = parte('ojos', Q).attributes.position.array, m = [0, 0, 0]; let alto = -99; for (let i = 0; i < o.length; i++) m[i % 3] += (o[i] * 3) / o.length; for (let i = 1; i < Q.length; i += 3) alto = Math.max(alto, Q[i]); return { m, h: alto - m[1] }; };
  const a = mide(mezclar({ ...pesos, africano: 0, asiatico: 0 })), b = mide(P), k = a.h / b.h; for (let i = 0; i < P.length; i++) P[i] = (P[i] - b.m[i % 3]) * k + a.m[i % 3]; return P;
}
export function armarRostro(a: Aspecto, banda: (y: number, z: number) => number): Rostro {
  const k = a.cara ?? NORMAL, co = corteDe(a), c = calzar(k), or = (k.orejas - NORMAL.orejas) * 1.1, ne = (k.cuello ?? 1) - 1;
  const pesos = { ...c.pesos, 'ear-wing-incr': Math.min(1, Math.max(0, or)), 'ear-wing-decr': Math.min(1, Math.max(0, -or)), africano: claro(a.piel) < 0.13 && !k.puntos ? 0.55 : 0, asiatico: k.caida < -0.2 ? 0.75 : 0, fuerte: 0.35 }, P = anclar(mezclar(pesos), pesos), B = puntos();
  const poner = (g: THREE.BufferGeometry, v?: number[]) => { const p = g.attributes.position as THREE.BufferAttribute, A = p.array as Float32Array, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), [ip, iu, ic] = (['pecho', 'cuello', 'cabeza'] as const).map((h) => HUESOS.indexOf(h));
    for (let i = 0; i < n; i++) { const q = i * 3; let x = A[q] * c.s + c.x, y = A[q + 1] * c.s + c.y, z = A[q + 2] * c.s + c.z; if (z < -0.02) z = -0.02 + (z + 0.02) * 0.94;
      if (v) { const c = encuellar([x, y, z], ne); x = c[0]; y = c[1]; z = c[2]; }
      A[q] = x; A[q + 1] = y; A[q + 2] = z; const wc = v ? S(1.568, 1.622, y + 0.5 * Math.max(0, z - 0.045)) : 1, wp = v ? S(1.56, 1.52, y) * (1 - wc) : 0; si.set([ic, iu, ip, 0], i * 4); sw.set(v ? pesaCuello(wc, wp, x, y - TELA(z), TELA(z)) : [1, 0, 0], i * 4); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; };
  const base = (n: string, g: THREE.BufferGeometry) => g.setAttribute('quieta', parte(n, B).attributes.position), sola = parte('cabeza', P); base('cabeza', sola); poner(sola, []); alisar(sola); const piel = mergeGeometries([sola, escote()]);
  const ojos = parte('ojos', P); base('ojos', ojos); poner(ojos); const pestanas = poner(parte('pestanas', P));
  let pelo: THREE.BufferGeometry | undefined; const calva = mapa([piel], (y) => y > 1.62);
  if (co.malla) { pelo = parte(co.malla, P); base(co.malla, pelo); poner(pelo); const A = pelo.attributes.position.array as Float32Array, v = new THREE.Vector3();
    for (let i = 0; i < A.length; i += 3) { v.fromArray(A, i).sub(O); const r = v.length(), az = Math.atan2(v.x, v.z), el = Math.asin(v.y / r), r0 = calva(az, el), h = r - r0; if (h < 0.002 || (v.y < -0.075 && co.vol > 0.7)) continue; const y = v.y + O.y, arriba = S(0.02, 0.075, v.y); let f = co.vol * (1 - (co.lados ?? 0) * (1 - arriba)); if (a.gorro) { const ala = alaGorro(v.z, !!a.gorroAtras); f *= 1 - 0.95 * S(ala - 0.022, ala - 0.006, y); } else if (a.vincha) { f *= 1 - 0.88 * banda(y, v.z); if (v.z > 0.03 && Math.abs(v.x) < 0.062 && y < 1.777 + (v.z - 0.01) * 0.35) { v.multiplyScalar((r0 - 0.006) / r).add(O).toArray(A, i); continue; } } v.multiplyScalar((r0 + Math.max(0.0025, h * f)) / r).add(O).toArray(A, i); }
    pelo.computeVertexNormals(); }
  let cima = -9; for (const g of pelo ? [piel, pelo] : [piel]) { const A = g.attributes.position.array; for (let i = 1; i < A.length; i += 3) cima = Math.max(cima, A[i]); }
  return { alto: cima - piel.attributes.position.array[MENTON + 1], piel, ojos, pestanas, pelo, corte: co, radio: mapa(pelo && !a.gorro ? [piel, pelo] : [piel], (y) => y > 1.62) };
}
