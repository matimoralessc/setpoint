// Pinta piel y ropa por pixel, a partir de la posicion en reposo: asi los bordes salen nitidos y la tela tiene pliegues.
import * as THREE from 'three';
import type { Aspecto } from './cuerpo';
import { NORMAL } from './cara';
import type { Modelo } from './modelo';

/** Alturas en reposo (m) donde termina cada prenda. */
export const BORDE = { manga: 1.285, calceta: 0.272, short: 0.635 };
const f = (x: number) => x.toFixed(4);

const COMUN = `
varying vec3 vR; varying vec2 vZ;
uniform vec3 uPiel,uPelo,uPol,uPol2,uSh,uSh2,uCal,uZap,uZap2,bCara,bMano,bPierna,bPol,bSh,bCal,bZap; uniform vec3 uOjo,uLab,uCejC,uBar; uniform vec4 uMas; uniform float uCejG,uHayD; uniform sampler2D uDib, uCara; // uBar: bigote, perilla, mejillas. uMas: patillas, pecas, rubor
uniform float uPelos,uDis,uRapado,uPolo,uDisSh,uSinM,uPirata,uEntra; uniform vec3 uPol3,uCal2,uCuello,uMangaC,uCalza; uniform vec4 uExtra; // uExtra: manga larga (lado), rodillera (lado), calza, tatuaje (lado)
float h31(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rui(vec3 x){ vec3 i = floor(x), t = fract(x); t = t*t*(3.-2.*t);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),t.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),t.x),t.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),t.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),t.x),t.y),t.z); }
float bor(float a, float x){ float w = max(fwidth(x), 1e-5); return clamp((x-a)/w+.5, 0., 1.); }
float raya(float c, float g, float x){ return bor(c-g, x)*(1.-bor(c+g, x)); }
float pli(vec3 p, float z){ // alto del pliegue en metros
  float l = abs(p.x), s = p.x/(l+.07), flojo = z < 1.5 ? mix(1., .34, smoothstep(1.06, 1.3, p.y)) : .75;
  float a = rui(vec3(p.x*9.+p.y*4.*s, p.y*17.-l*15.+p.z*5., p.z*9.)), b = rui(vec3(p.x*19., p.y*31.+p.x*13., p.z*19.)+7.);
  a = 1.-abs(a*2.-1.); return (a*a*(3.-2.*a)*.0062+b*.0022)*flojo; }
float sisa(float y, float b){ float k = smoothstep(.05, .95, b); return .15-.04*k*(1.-smoothstep(1.34, 1.46, y))-.012*smoothstep(1.34, 1.42, y)*(1.-smoothstep(1.44, 1.5, y)); } // borde sin mangas: todo lo que es brazo queda en piel
float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
`;
const COLOR = `
vec3 tx = diffuseColor.rgb, P = vR; float zo = floor(vZ.x+.5), rug = .9, tela = 0., sombraP = 1., lado = abs(P.x);
if (zo == 1. && vZ.y > .5 && P.y < ${f(BORDE.manga)}) discard;
bool hombro = false; if (zo == 1. && uSinM > .5 && P.y > mix(1.385, 1.27, smoothstep(.1, .6, vZ.y)) && lado > sisa(P.y, vZ.y)+.005) { zo = 6.; hombro = true; }
if (zo == 2. && P.y < ${f(BORDE.short)}) discard;
if (zo == 7. && P.y < ${f(BORDE.calceta)}) zo = 3.;
if (zo == 0. || zo > 5.) { // piel
  rug = .56; vec3 pi = uPiel*(.95+.1*rui(P*26.));
  if (zo == 0. && P.y > 1.53) {
    vec3 q = tx/bCara; q *= pow(max(lum(q), .02), .24); q = mix(vec3(lum(q)), q, mix(.6, 1., smoothstep(.45, .85, lum(q)))); // un poco mas de contraste: cejas, ojos y nariz se leen de lejos
    pi = uPiel*mix(vec3(lum(tx)/lum(bCara)), q, .85);
    bool ojo = vMapUv.x > .81 && vMapUv.y > .42 && vMapUv.y < .53;
    if (ojo) { pi = tx; rug = .18; float d = length(vec2(lado-.0342, P.y-1.7245)), i = 1.-smoothstep(.0052, .0061, d); // iris y pupila
      vec3 ir = uOjo*(.62+.6*smoothstep(.0055, .0022, d))*(.85+.3*rui(vec3(atan(P.y-1.7245, lado-.0342)*9., d*300., 1.)))*mix(1., .35, smoothstep(.0043, .0058, d)); ir *= smoothstep(.0017, .0023, d); pi = mix(pi*1.12, ir, i*step(.09, P.z)); rug = mix(.3, .1, i); }
    else {
      float en = uEntra*smoothstep(.03, .085, P.z)*.05*mix(.35, 1., smoothstep(.012, .045, lado)); float cu = max(smoothstep(1.788, 1.802, -en+ P.y+(rui(P*90.)-.5)*.012), smoothstep(-.012, -.026, P.z+(rui(P*80.)-.5)*.012)*smoothstep(1.655, 1.672, P.y+min(0., P.z+.03)*.35));
      pi = mix(pi, uPiel*.96, (1.-smoothstep(.7, 1., lum(tx)/lum(bCara)))*smoothstep(.046, .056, lado)*smoothstep(1.735, 1.75, P.y+smoothstep(.065, .075, lado)*.06)*(1.-step(.0795, lado)*step(P.y, 1.745)*step(-.003, P.z)*step(P.z, .033))); // sin el pelo que traia la textura
      pi = mix(pi, uPiel*.96, smoothstep(.04, .008, P.z)*.85*step(1.54, P.y)*(1.-step(.0785, lado)*step(P.y, 1.768)*step(1.66, P.y)*step(-.003, P.z))); pi = mix(pi, uPelo*.8, .85*(1.-uRapado)*cu*smoothstep(1.797, 1.812, P.y+smoothstep(.04, -.02, P.z)*.03));
      cu *= uRapado; pi = mix(pi, mix(uPelo*mix(.55, 1., uRapado), uPiel, uRapado*(.1+.16*rui(P*420.))), cu); rug = mix(rug, .8, cu);
      pi = mix(pi, uPiel*.97, step(.25, uEntra)*smoothstep(.02, .05, P.z)*smoothstep(1.768, 1.782, P.y)*(1.-cu));
            float fr = smoothstep(.05, .08, P.z);
      float cl = lum(pi)/lum(uPiel); pi = mix(pi, uPiel*mix(cl, .97, .6), .75*(1.-cu)*fr*smoothstep(.3, .62, cl+.22*smoothstep(.013, .005, abs(P.y-1.704))*smoothstep(.014, .02, lado))*(1.-smoothstep(1.733, 1.738, P.y)*smoothstep(1.756, 1.75, P.y))); // piel mas pareja: la sombra de barba la pone cada jugador
      { float oj = smoothstep(.03, .008, length(vec2((lado-.035)*.8, P.y-1.7195)))*fr; pi = mix(pi, max(pi, uPiel*vec3(.86, .82, .8)), oj*.75); } // ojeras de la textura
      // se borran las cejas de la textura; las del jugador, los labios y la barba vienen dibujados en uCara (pintura.ts)
      float lc = smoothstep(.006, .0145, lado)*smoothstep(.067, .054, lado)*fr; pi = mix(pi, max(pi, uPiel*.95), lc*smoothstep(1.7335, 1.738, P.y));
      float hl = (P.y > 1.65 ? .0095 : .0105)*(1.-lado*lado/.0009), bo = smoothstep(.0012, -.0012, abs(P.y-1.65)-hl)*fr; pi = mix(pi, uPiel*.97, bo*.9);
      vec2 qc = vec2(atan(P.x, P.z-0.03)/4.4+.5, (P.y-1.575)/0.225); vec4 di = texture2D(uCara, qc); if (qc.y > 0. && qc.y < 1. && abs(qc.x-.5) < .49) { pi = mix(pi, di.rgb*mix(1., clamp(lum(pi)/lum(uPiel), .6, 1.1), .5), di.a); rug = mix(rug, .42, bo*.6); }
      if (uHayD > .5) { vec4 dib = texture2D(uDib, vMapUv); pi = mix(pi, dib.rgb, dib.a); }
    }
    pi = mix(pi, uPiel*.95, smoothstep(1.592, 1.578, P.y)); // el cuello de la textura viene oscuro: era la sombra de la polera
    sombraP *= mix(1., .78, smoothstep(1.618, 1.592, P.y)*smoothstep(1.55, 1.585, P.y)*smoothstep(-.02, .05, P.z));
  } else if (zo == 0. && P.y > 1.3 && lado < .12) pi = uPiel*.93;
  else if (zo == 0.) { vec3 b = P.y > .7 ? bMano : bPierna; float k = lum(tx)/lum(b); pi = uPiel*mix(1., clamp(k, .45, 1.35), P.y > .7 ? .8 : .7*smoothstep(.39, .45, P.y))*(P.y > .7 ? vec3(1.03,.97,.95) : vec3(1.)); }
  else { float ro = zo == 7. ? smoothstep(.06, .0, abs(P.y-.535))*smoothstep(-.01, .05, P.z) : smoothstep(.05, .0, abs(P.y-1.2))*step(P.z, -.03); // rodillas y codos mas rojizos
    pi *= mix(vec3(1.), vec3(1.,.9,.87), ro)*mix(.93, 1.05, rui(P*vec3(60.,18.,60.)))*mix(vec3(1.), vec3(1.03,.97,.95), rui(P*14.));
    if (!hombro) { float hu = (vZ.y-.5)*(uSinM > .5 && zo == 6. ? smoothstep(1.3, 1.2, P.y) : 1.); pi *= hu < 0. ? mix(vec3(1.), vec3(.60,.47,.42), min(1., -hu*1.7)) : vec3(1.+hu*.2); rug = mix(rug, .4, max(0., hu)); } // hundido oscuro y rojizo, lomo claro
    if (zo == 6. && P.y < 1.17) { float ve = abs(rui(vec3(P.x*26., P.y*13., P.z*26.)+2.)-.5), lj = 1.-smoothstep(.0008, .0024, fwidth(P.y)); pi *= 1.-vec3(.13,.07,.04)*smoothstep(.05, .0, ve)*smoothstep(.96, 1., P.y)*lj; } // venas del antebrazo
    if (zo == 7. || P.y < 1.15) pi *= 1.-uPelos*.2*smoothstep(.45, .8, rui(P*vec3(420., 120., 420.)))*(1.-smoothstep(.0006, .002, fwidth(P.y))); }
  if (zo == 7.) sombraP *= mix(1., uPirata > .5 ? 1. : .62, smoothstep(.615, .665, P.y));
  if (zo == 6.) { if (uSinM < .5) sombraP *= mix(1., .55, smoothstep(1.24, 1.3, P.y));
    if (uExtra.x*P.x > 0.) { pi = uMangaC*(1.-.3*raya(.952, .0012, P.y))*mix(1., .86, smoothstep(.45, .8, rui(vec3(P.x*30., P.y*70., P.z*30.)))*smoothstep(.05, .0, abs(P.y-1.19))); rug = .85; }
    else if (uExtra.w*P.x > 0.) { float d = abs(rui(P*vec3(75., 48., 75.))-.5), e = rui(P*34.+3.); pi *= 1.-.62*smoothstep(.075, .02, d)*smoothstep(.36, .5, e)*smoothstep(.975, 1., P.y)*smoothstep(1.21, 1.18, P.y); } }
  if (zo == 7.) {
    if (uPirata > .5 && P.y > .405) { tela = 1.; rug = .9; pi = uSh*(1.-.3*raya(.425, .001, P.y)); }
    else if (uExtra.y*P.x > 0. && P.y > .43 && P.y < .625) { pi = vec3(.012)*(1.+.5*raya(.445, .002, P.y)); rug = .9; }
    else if (uExtra.z > .5 && P.y > .606) { pi = uCalza*(1.-.3*raya(.614, .001, P.y)); rug = .85; }
  }
  diffuseColor.rgb = pi;
} else if (zo == 1.) { // polera
  tela = 1.; vec3 c = uPol; float br = step(.5, vZ.y), t = 0.;
  float costado = bor(.128, lado)*(1.-br)*step(P.y, 1.36);
  if (uDis < .5) t = costado*step(P.z, .06)*step(-.05, P.z);
  else if (uDis < 1.5) t = raya(1.36, .035, P.y)*(1.-br);
  else if (uDis < 2.5) t = bor(1.425-lado*.18, P.y);
  else if (uDis < 3.5) t = (1.-br)*step(P.y, 1.5)*raya(.5, .07, fract(P.x*22.+.5));
  else if (uDis < 4.5) t = smoothstep(1.34, .96, P.y+(rui(P*vec3(60.,14.,60.))-.5)*.16);
  else if (uDis < 5.5) t = (1.-br)*max(raya(1.29, .016, P.y-P.x*.55), raya(1.235, .008, P.y-P.x*.55));
  else if (uDis < 6.5) t = max(br*raya(1.4, .02, P.y), (1.-br)*raya(1.455, .01, P.y)*step(.0, .2-lado));
  else if (uDis < 7.5) t = br > .5 ? .75*step(.52, rui(P*vec3(420.))) : raya(.5, mix(.13, .3, smoothstep(1.42, 1.1, P.y)), fract(P.y*17.)); // franjas
  else if (uDis < 8.5) { vec2 cu = vec2(lado > .1 ? P.z : P.x, P.y)*(P.x < 0. ? 32. : 78.); cu += (vec2(rui(P*22.), rui(P*22.+5.))-.5)*(P.x < 0. ? .55 : .15); vec2 lc = abs(fract(cu)-.5); t = bor(P.x < 0. ? .4 : .39, max(lc.x, lc.y)); } // cuadricula
  else if (uDis < 9.5) { float y = P.y+(rui(P*9.)-.5)*.05; c = mix(uPol2, uPol, smoothstep(1.12, 1.42, y)); c = mix(c, uPol3, smoothstep(.02, .2, 1.1-y-P.x*.9)); c = mix(c, vec3(.93), smoothstep(-.12, -.19, P.x)*smoothstep(1.22, 1.32, y)); } // degrade
  else if (uDis < 10.5) { float y = P.y-(1.355-(P.x+.13)*1.32); t = step(0., P.z)*raya(-.04, .034, y)*(1.-br); c = mix(c, uPol3, step(0., P.z)*raya(.0, .006, y)*(1.-br)); } // banda diagonal
  else if (uDis < 11.5) { t = (1.-bor(1.225, P.y))*(1.-br); c = mix(c, uPol3, (1.-br)*raya(1.31, .0035, P.y)); } // dos bloques
  else if (uDis < 12.5) { t = max(raya(0., .006, P.x)*step(0., P.z)*(1.-br), costado*raya(-.02, .022, P.z)); t = max(t, br*raya(1.335, .007, P.y)); t = max(t, step(P.z, 0.)*raya(1.4, .007, P.y)*(1.-br)); } // cierre y vivos
  else if (uDis < 13.5) { float rr = P.y-(1.502-(lado-.078)*1.35-(lado-.078)*(lado-.078)*4.), k = step(1.3, P.y); t = max(br, k*bor(.0, rr)*step(.07, lado)); c = mix(c, uPol3, (1.-t)*k*bor(-.04, rr)*step(.07, lado)); } // manga raglan
  else if (uDis < 14.5) t = step(0., P.z)*(1.-br)*smoothstep(.075, .0, abs(P.y-1.33-P.x*.12))*smoothstep(.17, .08, lado)*(.3+.6*step(.5, rui(P*vec3(330.)))); // niebla en el pecho
  else if (uDis < 15.5) t = (1.-br)*step(.0, .055-abs(lado-.155+(P.y-.96)*.0))*bor(0., lado-.085-(P.y-.96)*.42)*step(P.y, 1.13); // puntas en la cintura
  else if (uDis < 16.5) t = costado*(1.-bor(.075, abs(P.z+.005))); // costado completo
  else t = 0.;
  float ruedo = br*raya(${f(BORDE.manga)}+.006, .006, P.y); float cuel = step(1.5, P.y)*(1.-bor(.0, length(vec2(P.x*.92, P.z+.012))-.071)); t = max(t, uDis > 6.5 ? ruedo : max(ruedo, cuel));
  if (uDis > 6.5 && uDis != 9.) ruedo = 0.; if (uSinM > .5) t = max(t, max(br, step(1.37, P.y))*bor(sisa(P.y, vZ.y), lado));
  c = mix(c, uPol2, uDis > 8.5 && uDis < 9.5 ? 0. : t);
  c = mix(c, uCuello, uDis > 6.5 ? cuel : 0.);
  if (uDis > 6.5) c *= 1.-.3*uPolo*step(0., P.z)*step(1.455, P.y)*(raya(.014, .0009, lado)+raya(1.458, .0012, P.y)*step(lado, .014)+smoothstep(.0045, .003, min(length(vec2(P.x, P.y-1.485)), length(vec2(P.x, P.y-1.525)))));
  c *= 1.-.32*br*raya(${f(BORDE.manga)}+.016, .0009, P.y); c *= 1.-.28*(1.-br)*raya(.966, .0011, P.y);
  c *= mix(1., clamp(lum(tx)/lum(bPol), .55, 1.12), step(P.y, 1.55)*.2);
  float cl = length(vec2(P.x*.92, P.z+.012)), cu = P.y > 1.5 ? cl : 1.; // cuello acanalado
  c *= 1.-.12*step(cu, .07)*smoothstep(.2, .7, sin(atan(P.z+.012, P.x)*150.))*(1.-smoothstep(.0006, .002, fwidth(P.x))); c *= 1.-.3*raya(.0725, .0009, cu);
  float rg = (P.y-(1.502-(lado-.078)*1.35-(lado-.078)*(lado-.078)*4.))*.6, ra = step(1.335, P.y)*step(.078, lado); // costura diagonal del cuello a la axila
  c *= 1.-ra*(.3*raya(.0, .0012, rg)+.16*(raya(.0042, .0007, rg)+raya(-.0042, .0007, rg)));
  vec2 mq = vec2(P.x+P.z*.8, P.y)*vec2(230., 260.); mq.x += .5*step(1., mod(mq.y, 2.)); vec2 mf = fract(mq)-.5; float mw = max(fwidth(P.y), fwidth(P.x))*260.;
  c *= 1.-.26*(1.-smoothstep(.16, .3, length(mf)))*(1.-smoothstep(.22, .55, mw)); // malla
  sombraP *= 1.-.34*smoothstep(.115, .16, lado)*(1.-br)*smoothstep(1.16, 1.3, P.y)*smoothstep(1.45, 1.36, P.y);
  if (!gl_FrontFacing && (P.y < 1.0 || P.y > 1.27)) c *= uSinM > .5 && P.y > 1.2 ? .85 : .4;
  diffuseColor.rgb = c;
} else if (zo == 2.) { // short
  tela = 1.; float t = raya(.0, .011, P.z-.012)*step(.13, lado); vec2 q = vec2(P.x+P.z*.9, P.y);
  if (uDisSh > .5) t = 0.; if (uDisSh > 1.5 && uDisSh < 2.5) { vec2 d = vec2(q.x+q.y, q.x-q.y)*11., l = abs(fract(d)-.5); t = clamp(step(.43, l.x)+step(.43, l.y)+.35*step(l.x, .12)+.35*step(l.y, .12), 0., 1.); }
  else if (uDisSh > 2.5 && uDisSh < 3.5) t = smoothstep(.45, .56, rui(vec3((q.x+q.y)*24., (q.y-q.x)*95., 3.)));
  else if (uDisSh > 3.5 && uDisSh < 4.5) t = smoothstep(.02, -.1, P.x+(P.y-.78)*.5);
  else if (uDisSh > 4.5) t = step(0., P.z)*raya(.13, .035, P.x)*(raya(.735, .007, P.y)+raya(.705, .007, P.y));
  if (uDisSh < .5) t = max(t, raya(${f(BORDE.short)}+.005, .005, P.y));
  diffuseColor.rgb = mix(uSh, uSh2, t)*clamp(lum(tx)/lum(bSh), .5, 1.12)*(1.-.3*raya(${f(BORDE.short)}+.02, .001, P.y));
  { float bo = raya(.0, .0012, (lado-(.122+(.93-P.y)*.3))*.95)*step(.05, P.z)*step(.79, P.y); diffuseColor.rgb *= 1.-.28*bo; }
  sombraP *= 1.-.4*smoothstep(.07, .02, lado)*smoothstep(.9, .8, P.y); sombraP *= mix(1., .6, smoothstep(.925, .955, P.y));
  if (!gl_FrontFacing) diffuseColor.rgb *= .35;
} else if (zo == 3.) { // calceta
  float a = atan(P.z+.045, lado-.145); rug = .95;
  diffuseColor.rgb = mix(uCal, uCal2, max(raya(.246, .005, P.y), raya(.23, .004, P.y)*step(6.5, uDis)))*(.86+.14*smoothstep(-.5,.5,sin(a*40.)))*mix(.7, 1., smoothstep(.1, .15, P.y));
  diffuseColor.rgb *= 1.-.25*raya(${f(BORDE.calceta)}, .0025, P.y);
} else { // zapatilla
  rug = .55; float cx = lado-(.158+.09*max(0., P.z)), k = clamp(lum(tx)/lum(bZap), .7, 1.15);
  vec3 c = uZap*mix(1., k, .5); float cana = smoothstep(.09, .1, P.y);
  float pz = P.z+(P.y-.05)*.5, s = bor(-.028, pz)*(1.-bor(.062, pz))*step(.036, P.y)*step(.026, abs(cx)); c = mix(c, uZap*.88, s); // panel lateral con costura
  c = mix(c, uZap2, step(.026, abs(cx))*step(.036, P.y)*(raya(-.028, .0016, pz)+raya(.062, .0016, pz)));
  c = mix(c, uZap2, step(P.z, -.075)*step(.045, P.y));
  c = mix(c, uZap*.82, step(.118, P.z)*raya(.052, .0015, P.y));
  float cord = step(abs(cx), .02)*step(.02, P.z)*step(P.z, .1)*step(.06, P.y); c = mix(c, mix(uZap*.45, vec3(.92), raya(.5, .27, fract(P.z*68.))), cord);
  c = mix(c, vec3(.86), 1.-bor(.031, P.y)); c = mix(c, uZap2*.75, 1.-bor(.009, P.y)); c *= 1.-.4*raya(.031, .0014, P.y);
  diffuseColor.rgb = mix(c, c*.5, cana*step(.118, P.y));
}
diffuseColor.rgb *= sombraP;
`;
// La tela llega un poco despues que el cuerpo: cuelga del hombro y se mueve mas mientras mas abajo. uMueve: atraso en metros y giro en radianes.
const VUELO = `
{ float zv = floor(zona.x+.5), su = zv == 1. ? (zona.y > .5 ? (1.-uSinM)*.5*smoothstep(1.42, 1.27, position.y) : smoothstep(1.36, .98, position.y)) : zv == 2. ? .6*smoothstep(.88, .62, position.y) : 0.;
  if (su > 0.) { vec3 mv = uMueve.xyz; if (zona.y < .5) mv += uMueve.w*vec3(position.z+.01, 0., -position.x);
    mv -= .8*min(dot(mv, normal), 0.)*normal; transformed += mv*su; vR += vec3(uMueve.x, uMueve.y, uMueve.z)*su*.6; } }
`;
const PLIEGUE = `
if (zo == 1.) normal = normalize(mix(nonPerturbedNormal, normal, mix(.8, .25, smoothstep(1.05, 1.25, P.y)))); // sin los pliegues rectos que traia la polera de Mixamo
if (hombro) normal = normalize(mix(nonPerturbedNormal, normal, .1));
vec3 dPx = dFdx(P), dPy = dFdy(P), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); // fuera del if: en el borde con la piel el pixel vecino no entra y la derivada sale basura
if (tela > .5) { // pliegues: tiran en diagonal hacia la cintura y se marcan mas donde la tela sobra
  float al = pli(P, zo), hx = pli(P+dPx, zo)-al, hy = pli(P+dPy, zo)-al;
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1);
  vec3 gr = sign(de)*(hx*r1+hy*r2); normal = normalize(abs(de)*normal-gr*(gl_FrontFacing ? 1. : -1.));
  diffuseColor.rgb *= .9+.14*clamp(al/.007, 0., 1.);
}
`;
const BRILLO = `
{ float fr = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.); // borde suave: pelusa de la tela y luz que atraviesa la piel
  outgoingLight += diffuseColor.rgb*fr*(tela > .5 ? .34 : .22)*(ambientLightColor+hemisphereLights[0].skyColor)*.5; }
`;

const col = (c: THREE.ColorRepresentation) => new THREE.Color(c), v = (b: number[]) => new THREE.Vector3(...(b as [number, number, number]));
const VACIA = new THREE.DataTexture(new Uint8Array(4), 1, 1); VACIA.needsUpdate = true;
const pintadas = new Map<string, THREE.Texture>();
export const pintada = (url: string) => { const y = pintadas.get(url); if (y) return y; const x = new THREE.TextureLoader().load(url); pintadas.set(url, x); x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
export function materialCuerpo(a: Aspecto, m: Modelo, abre: THREE.Vector2, mueve: THREE.Vector4, aprieta: THREE.Vector2, cap: { a: THREE.Vector4[]; b: THREE.Vector3[] }, baja = 0, cara: THREE.Texture = VACIA) {
  const n = new THREE.MeshStandardMaterial({ map: m.piel.map, normalMap: m.piel.normalMap, side: THREE.DoubleSide, roughness: 0.8 }), B = m.base, k = a.cara ?? NORMAL;
  const u = { uPiel: col(a.piel), uPelo: col(a.pelo), uPol: col(a.camiseta), uPol2: col(a.camiseta2 ?? a.short), uSh: col(a.short), uSh2: col(a.short2 ?? a.camiseta), uCal: col(a.calceta ?? '#efefec'), uZap: col(a.zapatilla), uZap2: col(a.zapatilla2 ?? a.short), bCara: v(B.cara), bMano: v(B.mano), bPierna: v(B.pierna), bPol: v(B.camiseta), bSh: v(B.short), bCal: v(B.calceta), bZap: v(B.zapatilla), uDis: a.diseno ?? 0, uPelos: 1, uRapado: a.peinado === 'rapado' ? 1 : 0,
    uOjo: col(k.ojos || '#4a2e18'), uLab: k.labio ? col(k.labio) : col(a.piel).multiply(new THREE.Color(0.9, 0.56, 0.52)), uCejC: col(k.cejaColor || a.pelo), uBar: new THREE.Vector3(k.bigote, k.perilla, k.mejillas), uMas: new THREE.Vector4(k.patillas, k.pecas, k.rubor, baja), uCejG: k.cejaGrosor, uHayD: a.dibujo ? 1 : 0, uCara: cara, uDib: a.dibujo ? pintada(a.dibujo) : VACIA,
    uPolo: a.polo ? 1 : 0, uDisSh: a.disenoShort ?? 0, uSinM: a.sinMangas ? 1 : 0, uPirata: a.pirata ? 1 : 0, uEntra: a.entradas ?? 0, uPol3: col(a.camiseta3 ?? a.camiseta2 ?? a.short), uCal2: col(a.calceta2 ?? a.camiseta2 ?? a.short), uCuello: col(a.cuello ?? a.camiseta), uMangaC: col(a.mangaLarga ?? '#fff'), uCalza: col(a.calza ?? '#fff'),
    uExtra: new THREE.Vector4(a.mangaLarga ? -1 : 0, a.rodillera ? -1 : 0, a.calza ? 1 : 0, a.tatuaje ? 1 : 0) };
  n.onBeforeCompile = (s) => {
    for (const [k, x] of Object.entries(u)) s.uniforms[k] = { value: x };
    s.uniforms.uAbre = { value: abre }; s.uniforms.uMueve = { value: mueve }; s.uniforms.uAprieta = { value: aprieta };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 zona; attribute vec3 quieta, abre, abren; uniform vec2 uAbre, uAprieta; uniform vec4 uMueve; uniform float uSinM; varying vec3 vR; varying vec2 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = quieta; vZ = zona; { vec2 qa = zona.x > 5.5 || zona.x > .5 && zona.x < 1.5 ? uAprieta : uAbre; transformed += abre*(position.x > 0. ? qa.x : qa.y); }\n' + VUELO).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ vec2 qb = zona.x > 5.5 || zona.x > .5 && zona.x < 1.5 ? uAprieta : uAbre; objectNormal += abren*(position.x > 0. ? qb.x : qb.y); }')
      // Al girar el antebrazo, mezclar dos huesos estrangula el codo. Cada punto vuelve a la distancia que tenia del centro del brazo.
      .replace('#include <skinning_vertex>', `#ifdef USE_SKINNING
  vec3 antesB = transformed;
#endif
#include <skinning_vertex>
#ifdef USE_SKINNING
  if (zona.x > 5.5 && zona.x < 6.5) { vec4 cB = bindMatrix*vec4(sign(antesB.x)*.2007, antesB.y, -.0294, 1.); vec4 eB = boneMatX*cB*skinWeight.x+boneMatY*cB*skinWeight.y+boneMatZ*cB*skinWeight.z+boneMatW*cB*skinWeight.w; vec3 eC = (bindMatrixInverse*eB).xyz, dB = transformed-eC; transformed = eC+dB*mix(1., clamp(distance(antesB, vec3(sign(antesB.x)*.2007, antesB.y, -.0294))/max(length(dB), .004), 1., 1.8), smoothstep(.95, .99, antesB.y)*smoothstep(1.3, 1.27, antesB.y)); }
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN).replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rug;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (zo == 1. && !gl_FrontFacing && P.y > 1. && P.y < 1.27) { normal = -normal; nonPerturbedNormal = -nonPerturbedNormal; } // pliegue de la cintura que mira hacia adentro\nif (zo == 1.) normal = normalize(mix(normal, nonPerturbedNormal, .8*smoothstep(1.24, 1.14, P.y)*smoothstep(.98, 1.03, P.y))); // sin el cinturon que traia el mapa\n' + PLIEGUE).replace('#include <opaque_fragment>', BRILLO + '#include <opaque_fragment>');
  };
  { const antes = n.onBeforeCompile; n.onBeforeCompile = (s, r) => { antes.call(n, s, r); ponerCapsulas(s, cap); }; }
  n.customProgramCacheKey = () => 'jugador';
  return n;
}

/** Sombra del cuerpo sobre si mismo: cada parte es una capsula (punta a con su radio, punta b) y cada pixel mira si alguna le tapa el sol o el cielo. Cuesta mucho menos que un mapa de sombras. */
export const CAPSULAS = 10;
export const SOMBRA_V = '\nvVt = transformed;';
export const SOMBRA_C = `
varying vec3 vVt; uniform vec4 uCapA[${CAPSULAS}]; uniform vec3 uCapB[${CAPSULAS}]; uniform mat4 modelViewMatrix;
vec2 tapado(vec3 p, vec3 n, vec3 l){ float sol = 1., cie = 1.;
  for (int i = 0; i < ${CAPSULAS}; i++) { vec3 a = uCapA[i].xyz, ab = uCapB[i]-a, w = p-a; float r = uCapA[i].w, L2 = max(dot(ab, ab), 1e-5);
    float h = clamp(dot(w, ab)/L2, 0., 1.); vec3 d = ab*h-w; float q = max(length(d), 1e-3); // el punto mas cercano: tapa el cielo
    cie *= 1.-.62*max(0., dot(n, d/q))*clamp(r*r*2.1/(q*q), 0., 1.);
    float b = dot(ab, l), den = max(L2-b*b, 1e-5), s = clamp((dot(w, ab)-dot(w, l)*b)/den, 0., 1.), t = dot(ab*s-w, l), o = length(ab*s-w-l*t); // el rayo al sol
    sol *= 1.-smoothstep(r*1.12+t*.035, r*.72-t*.02, o)*smoothstep(r*.75+.01, r*1.1+.05, t); }
  return vec2(sol, cie); }
`;
export const SOMBRA_F = `
#if NUM_DIR_LIGHTS > 0
{ mat3 mv3 = mat3(modelViewMatrix); vec2 ta = tapado(vVt, normalize(normalize(normal)*mv3), normalize(directionalLights[0].direction*mv3));
  reflectedLight.directDiffuse *= ta.x; reflectedLight.directSpecular *= ta.x; reflectedLight.indirectDiffuse *= ta.y; reflectedLight.indirectSpecular *= ta.y; }
#endif
`;
type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: unknown }> };
export function ponerCapsulas(s: Shader, cap: { a: THREE.Vector4[]; b: THREE.Vector3[] }) {
  s.uniforms.uCapA = { value: cap.a }; s.uniforms.uCapB = { value: cap.b };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVt;').replace('#include <skinning_vertex>', '#include <skinning_vertex>' + SOMBRA_V);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SOMBRA_C).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + SOMBRA_F);
}

let toalla: THREE.MeshStandardMaterial | undefined;
/** Vincha, munequeras y gorro: tela afelpada. */
export function toallaMat() {
  if (toalla) return toalla; toalla = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  toalla.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; float hT(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.+(hT(floor(vR*650.))-.6)*.3*(1.-smoothstep(.0008, .003, fwidth(vR.y)+fwidth(vR.x)));');
  };
  return toalla;
}
