import * as THREE from 'three';
import * as M from '../sim/medidas';
import type { Superficie } from '../sim/pelota';
import type { Sede } from './sedes';
import { marcasArcilla, ruidoGrande } from '../escena/texturas';
import cA from './pisos/arcilla-color.webp?url'; import dA from './pisos/arcilla-datos.webp?url';
import cP from './pisos/pasto-color.webp?url'; import dP from './pisos/pasto-datos.webp?url';
import cD from './pisos/dura-color.webp?url'; import dD from './pisos/dura-datos.webp?url';

const LETRA_W = 1024, LETRA_H = 128;
/** Nombre de la sede en blanco, ancho e inclinado, para pintarlo en el suelo. */
function rotulo(s: string) {
  const c = document.createElement('canvas'); c.width = LETRA_W; c.height = LETRA_H; const x = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.anisotropy = 16;
  const pinta = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, LETRA_W, LETRA_H); x.font = 'italic 800 118px "Barlow Condensed", sans-serif'; (x as unknown as { letterSpacing: string }).letterSpacing = '7px'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    const w = x.measureText(s).width, k = Math.min(2.1, (LETRA_W - 40) / w); x.setTransform(k, 0, 0, 1, (LETRA_W - w * k) / 2, 0); x.fillText(s, 0, 106); t.needsUpdate = true; };
  pinta(); void document.fonts.load('italic 800 40px "Barlow Condensed"').then(pinta); return t;
}

export const INDICE: Record<Superficie, number> = { arcilla: 0, pasto: 1, dura: 2 };
// Fotos CC0 de cada piso (ver pisos/LICENCIAS.md). Mientras llegan, el suelo sale liso.
const PISO: Record<Superficie, [string, string]> = { arcilla: [cA, dA], pasto: [cP, dP], dura: [cD, dD] };
const liso = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const MURO_X = 10.5, MURO_Z = 18.5, MURO_R = 4;

// Lineas como rectangulos [x0, x1, z0, z1] en el cuarto positivo (hay simetria).
// Se miden hasta el borde exterior, como pide la ITF.
const L = 0.05;
export const LINEAS: [number, number, number, number][] = [
  [-1, M.ANCHO_DOBLES, M.LARGO_MEDIO - 0.1, M.LARGO_MEDIO],
  [M.ANCHO_DOBLES - L, M.ANCHO_DOBLES, -1, M.LARGO_MEDIO],
  [M.ANCHO_SINGLES - L, M.ANCHO_SINGLES, -1, M.LARGO_MEDIO],
  [-1, M.ANCHO_SINGLES, M.LINEA_SAQUE - L, M.LINEA_SAQUE],
  [-1, L / 2, -1, M.LINEA_SAQUE],
  [-1, L / 2, M.LARGO_MEDIO - 0.2, M.LARGO_MEDIO - 0.1],
];
const f = (n: number) => n.toFixed(4);

export const GLSL_RED = /* glsl */ `
float tren(float x, float paso, float ancho, float w){ // rejilla filtrada segun el tamano del pixel
  float a = x - w*.5, b = x + w*.5;
  float ia = floor(a/paso)*ancho + min(mod(a,paso), ancho);
  float ib = floor(b/paso)*ancho + min(mod(b,paso), ancho);
  return clamp((ib-ia)/w, 0., 1.);
}
float altoRed(float x){ return ${f(M.RED_CENTRO)} + ${f(M.RED_POSTE - M.RED_CENTRO)}*min(abs(x)/${f(M.POSTE_X)},1.); }
float malla(vec2 q, vec2 w){
  float a = tren(q.x, .045, .0055, w.x), b = tren(q.y, .045, .0055, w.y);
  return a + b - a*b;
}`;

export class Suelo {
  readonly malla: THREE.Mesh;
  private pisos = new Map<Superficie, [THREE.Texture, THREE.Texture]>();
  private marcas?: THREE.Texture;
  readonly u = {
    uSup: { value: 0 }, uCol: { value: liso(102, 102, 102) as THREE.Texture }, uDat: { value: liso(128, 128, 200) as THREE.Texture }, uEsc: { value: 1 },
    uRuido: { value: ruidoGrande() }, uMarcas: { value: null as THREE.Texture | null },
    uSol: { value: new THREE.Vector3(0, 1, 0) }, uNoche: { value: 0 }, uCielo: { value: new THREE.Color() },
    uDentro: { value: new THREE.Color() }, uFuera: { value: new THREE.Color() }, uLetra: { value: liso(0, 0, 0) as THREE.Texture }, uHayLetra: { value: 0 },
  };

  constructor() {
    const g = new THREE.PlaneGeometry(2 * MURO_X + 0.4, 2 * MURO_Z + 0.4).rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vM;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvM = (modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vM;
uniform int uSup; uniform sampler2D uCol, uDat, uRuido, uMarcas; uniform float uEsc, uNoche; uniform vec3 uSol, uCielo, uDentro, uFuera; uniform sampler2D uLetra; uniform float uHayLetra;
vec2 gInc; float gRug, gBrillo;
${GLSL_RED}
// Ruido que no se repite a la vista: dos lecturas giradas y de tamanos que no calzan entre si.
vec3 azar3(vec2 p, float f){
  vec3 a = texture2D(uRuido, p*f).rgb, b = texture2D(uRuido, mat2(.766,.643,-.643,.766)*p*f*.617 + .37).gbr;
  return clamp((a + b - 1.)*.75 + .5, 0., 1.);
}
float caja(vec2 p, vec4 r, vec2 w){
  vec2 c = clamp((min(p+w*.5, r.yw) - max(p-w*.5, r.xz))/w, 0., 1.); return c.x*c.y;
}
float lineas(vec2 p, vec2 w){
  p = abs(p); float s = 0.;
  ${LINEAS.map((r) => `s = max(s, caja(p, vec4(${r.map(f).join(',')}), w));`).join('\n  ')}
  return s;
}
float sombraRed(vec3 P, vec3 S, vec2 w){
  if (abs(S.z) < .02) return 0.;
  float t = -P.z/S.z; if (t <= 0. || t > 9.) return 0.;
  vec2 h = P.xy + S.xy*t; float al = altoRed(h.x); float pen = .004 + t*.012;
  float dentro = (1.-smoothstep(al-pen, al+pen, h.y)) * (1.-smoothstep(${f(M.POSTE_X)}-pen, ${f(M.POSTE_X)}+pen, abs(h.x)));
  float c = malla(h, w*(1.+abs(S.xy)/abs(S.z)) + pen);
  c = max(c, smoothstep(al-.06-pen, al-.06+pen, h.y));
  c = max(c, 1.-smoothstep(.025, .025+pen, abs(h.x)));
  return c*dentro;
}
float muro(vec2 p){
  vec2 q = abs(p) - vec2(${f(MURO_X - MURO_R)}, ${f(MURO_Z - MURO_R)});
  return ${f(MURO_R)} - (length(max(q,0.)) + min(max(q.x,q.y),0.));
}`)
        .replace('#include <map_fragment>', `
vec2 p = vM.xz;
vec2 w = max(vec2(length(vec2(dFdx(p.x),dFdy(p.x))), length(vec2(dFdx(p.y),dFdy(p.y)))), vec2(.002));
vec3 r1 = azar3(p, .043), r2 = azar3(p, .19);
// La foto se lee corrida segun la zona y se funde entre dos corridas: asi no se ve el azulejo.
vec2 uv = p/uEsc, gx = dFdx(uv), gy = dFdy(uv);
float zona = texture2D(uRuido, p*.021 + .13).r*9. , iz = floor(zona), fz = zona - iz;
vec2 oa = sin(vec2(3.1,7.3)*iz)*vec2(.71,.93), ob = sin(vec2(3.1,7.3)*(iz+1.))*vec2(.71,.93);
vec3 ca = textureGrad(uCol, uv+oa, gx, gy).rgb, cb = textureGrad(uCol, uv+ob, gx, gy).rgb;
float me = smoothstep(.2, .8, fz - .25*(ca.g - cb.g)/.4);
vec3 foto = mix(ca, cb, me)*2.5, dat = mix(textureGrad(uDat, uv+oa, gx, gy).rgb, textureGrad(uDat, uv+ob, gx, gy).rgb, me);
float lin = lineas(p, w);
vec3 col; gInc = (dat.rg - .502)*2.; gBrillo = 0.;
float al = dot(foto, vec3(.3,.5,.2)), grano = clamp(al*.5, 0., 1.);
if (uSup == 0) {
  vec3 mk = texture2D(uMarcas, vec2((p.x+11.)/22., (p.y+19.)/38.)).rgb;
  col = mix(vec3(.37,.082,.02), vec3(.50,.135,.038), clamp(r1.r*.9+r2.g*.5-.2, 0., 1.));
  col *= mix(vec3(1.), foto, .85); col *= .55 + mk.b*.9;
  gInc = gInc*.8 + (mk.rg-.5)*2.2; gRug = .78 + dat.b*.22;
  lin *= smoothstep(.12, .42, r2.b*.55 + grano*.45 + .08);
  col = mix(col, vec3(.80,.74,.68)*(.75+al*.25), lin*.93);
} else if (uSup == 1) {
  float fr = sin(p.x*3.14159/1.35 + 1.5708); fr = smoothstep(-.12, .12, fr);
  col = mix(vec3(.036,.118,.008), vec3(.076,.19,.014), fr);
  col *= .8 + r1.r*.4; col = mix(col, col*vec3(1.35,1.1,.8), r2.g*.6);
  vec2 q = vec2(p.x/4.6, (abs(p.y)-12.35)/1.05);
  float des = exp(-dot(q,q)) * 1.25 + exp(-(p.x*p.x*1.5 + pow(abs(p.y)-6.6,2.)*.5)) * .22;
  des = smoothstep(.42, .95, des*(.45 + r2.r*.95) + (grano-.5)*.5);
  des = max(des, .16*smoothstep(.62, .95, r1.b*.5 + r2.b*.5)); // zonas algo mas secas, grandes y sin orden
  col = mix(col, vec3(.40,.29,.135), des*.8);
  col *= mix(vec3(al), foto, .6); gInc *= .7; gRug = .55 + dat.b*.4; gBrillo = .08;
  col = mix(col, vec3(.86,.88,.82)*(.6+al*.4), lin*(.96-des*.35));
} else {
  float az = caja(abs(p), vec4(-1., ${f(M.ANCHO_DOBLES)}, -1., ${f(M.LARGO_MEDIO)}), w);
  col = mix(uFuera, uDentro, az);
  col *= .86 + r1.g*.3; col *= vec3(al);
  vec2 q = vec2(p.x/5., (abs(p.y)-12.1)/1.);
  col = mix(col, col*1.22+.006, exp(-dot(q,q))*r2.r);
  gInc *= .5; gRug = .42 + r2.g*.12 + dat.b*.2; gBrillo = .22;
  col = mix(col, vec3(.84), lin*.97);
  // En los dos fondos, derecho para quien mira. Letra alta, como las marcas de las calles: la camara la ve muy de lado.
  float sz = cameraPosition.z < 0. ? -1. : 1., dz = p.y*sz; vec2 LT = vec2(10.4, 2.1), lu = vec2(p.x*sz/LT.x + .5, .5 - (dz - sign(dz)*15.)/LT.y), lx = dFdx(p.xy)*sz/LT, ly = dFdy(p.xy)*sz/LT;
  float le = textureGrad(uLetra, lu, vec2(lx.x, -lx.y), vec2(ly.x, -ly.y)).r * step(abs(lu.x-.5), .5) * step(abs(lu.y-.5), .5) * uHayLetra;
  col = mix(col, vec3(.82)*(.8+al*.2), le*.94);
}
float dm = muro(p);
col *= 1. - .5*exp(-max(dm,0.)*1.3) - .16*exp(-abs(p.y)*5.)*step(abs(p.x), ${f(M.POSTE_X)});
diffuseColor.rgb = col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRug;')
        .replace('#include <normal_fragment_maps>', `
{ float lej = 1./(1.+ length(vViewPosition)*.02);
  normal = normalize((viewMatrix*vec4(normalize(vec3(gInc.x*lej, 1., gInc.y*lej)),0.)).xyz); }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float s = sombraRed(vM, uSol, w);
  if (uNoche > .5) s = .5*s + .5*sombraRed(vM, uSol*vec3(1.,1.,-1.), w);
  s = 1. - s*.85; reflectedLight.directDiffuse *= s; reflectedLight.directSpecular *= s;
  float fre = pow(1.-clamp(dot(normalize(vViewPosition), normal),0.,1.), 3.);
  reflectedLight.indirectSpecular += uCielo*fre*gBrillo; }`);
    };
    this.malla = new THREE.Mesh(g, m);
    this.malla.receiveShadow = true;
  }

  private letras = new Map<string, THREE.Texture>();
  poner(sup: Superficie, sede: Sede) {
    this.u.uDentro.value.set(sede.dentro); this.u.uFuera.value.set(sede.fuera); this.u.uHayLetra.value = sede.letra && sup === 'dura' ? 1 : 0;
    if (sede.letra) { let t = this.letras.get(sede.letra); if (!t) this.letras.set(sede.letra, (t = rotulo(sede.letra))); this.u.uLetra.value = t; }
    let q = this.pisos.get(sup);
    if (!q) {
      const c = new THREE.TextureLoader(), una = (u: string, i: 0 | 1) => { const x = c.load(u, () => { if (this.u.uSup.value === INDICE[sup]) (i ? this.u.uDat : this.u.uCol).value = x; }, undefined, () => console.warn('No se pudo cargar el piso', sup)); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (!i) x.colorSpace = THREE.SRGBColorSpace; return x; };
      this.pisos.set(sup, (q = [una(PISO[sup][0], 0), una(PISO[sup][1], 1)]));
    }
    if (sup === 'arcilla') this.marcas ??= marcasArcilla();
    this.u.uSup.value = INDICE[sup];
    if (q[0].image) this.u.uCol.value = q[0]; if (q[1].image) this.u.uDat.value = q[1];
    this.u.uEsc.value = { arcilla: 2.6, pasto: 1.9, dura: 1.5 }[sup];
    this.u.uMarcas.value = this.marcas ?? this.u.uRuido.value;
  }
}
