import * as THREE from 'three';
import type { Gesto, Medida } from '../juego/partido';
import { AMARILLO, CREMA, letra, lienzo, plano } from './piezas';

export type Estilo = 'plano' | Gesto;
const FORMAS: Record<Estilo, { r: number; m: number; g: number; i: number; color: string; nombre: string }> = {
  plano: { r: 78, m: 0.72, g: 12, i: 0.3, color: CREMA, nombre: '' },
  topspin: { r: 58, m: 1.02, g: 12, i: 0.62, color: AMARILLO, nombre: 'Topspin' },
  cortado: { r: 150, m: 0.36, g: 11, i: -0.5, color: '#c9afff', nombre: 'Slice' },
  globo: { r: 70, m: 1.08, g: 12, i: 0.15, color: '#86e4ff', nombre: 'Globo' },
  dejada: { r: 56, m: 0.7, g: 10, i: -0.2, color: '#ffa3d8', nombre: 'Dejada' },
};
const BLANCO = new THREE.Color('#ffffff'), ORO = new THREE.Color('#ffd23f').convertLinearToSRGB(), VERDE = '#35f28d', AZUL = '#4aa8ff', NARANJA = '#ff9440';
const COLOR: Record<string, string> = { perfecto: '#7cc4ff', justo: '#6dffb0', bien: CREMA, temprano: '#ffc06a', tarde: '#ffc06a', lejos: '#ffc06a', nada: CREMA };
const LOGRO: Record<string, number> = { perfecto: 1, justo: 0.72, bien: 0.4 };
const AN = 240, AL = 52, AR = 200, TAMANO = { alto: 600, min: 0.6, max: 0.78, texto: 0.84 };
const VERT = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }';
const BARRA = `
varying vec2 vP; uniform float uF, uA, uB, uC, uV, uL, uR, uM, uG, uI, uW, uZ, uX, uK, uT, uH, uJ; uniform vec3 uCo, uEs;
float h1(vec2 p){ p = fract(p*vec2(.3183, .3679) + .1); p *= 17.; return fract(p.x*p.y*(p.x + p.y)); }
float ru(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1.)), f.x), f.y); }
float gr(float s){ return uG*mix(.4, 1., pow(smoothstep(-.05, uC, s), 1.5))*mix(1., .56, smoothstep(uC + .05, 1.06, s)); }
vec4 S; float px;
void pon(vec3 c, float a){ S = vec4(c*a, a) + S*(1. - a); }
float cu(float d){ return clamp(.5 - d/px, 0., 1.); }
void main(){
  px = fwidth(vP.y); float sg = uR*(1. - cos(uM)), la = 2.*uM*uR; vec2 q = vec2(vP.x*uL + uR - sg*.5, vP.y);
  float r0 = length(q) - uR, s0 = (atan(q.y, q.x) + uM)/(2.*uM), sq = clamp(s0, 0., 1.), tq = mix(-uM, uM, sq), gq = gr(sq), de = length(q - uR*vec2(cos(tq), sin(tq))) - gq;
  if (de > 24.) discard;
  float rd = r0, s = s0 + rd*uI/la, N = floor(la/8.8 + .5), pa = la/N, id = clamp(floor(s*N), 0., N - 1.), sc = (id + .5)/N, lc = (s - sc)*la;
  rd += uJ*sin(uT*88. + id*2.1)*(.35 + sc);
  float ola = exp(-max(uF - sc, 0.)*N*.42)*smoothstep(-.6/N, 0., uF - sc), w = gr(sc)*(1. + .24*ola), gu = mix(1.9, 3., smoothstep(0., .62, sc));
  vec2 bx = abs(vec2(rd, lc)) - vec2(w, gu) + .7; float d = length(max(bx, 0.)) + min(max(bx.x, bx.y), 0.) - .7;
  float pu = smoothstep(-.05, .07, s0)*smoothstep(1.05, .95, s0), tr = clamp(s/max(uF, .02), 0., 1.), t0 = clamp(s0/max(uF, .02), 0., 1.), lle = w*(.6 + .4*uW);
  S = vec4(0., 0., 0., .34*smoothstep(9., -5., de)*pu);
  if (uK > .01) {
    float y = s0*la, n1 = ru(vec2(y*.075 - uT*4.6, uT*1.3 + sign(rd)*4.)), n2 = ru(vec2(y*.19 - uT*8., 8. + rd*.12)), al = (3.5 + 34.*n1*n1*(.45 + n2))*smoothstep(0., .65, t0)*uK, fg = max(abs(r0) - gq*.82, (s0 - uF)*la - 7.*n2);
    float ll = smoothstep(al, al*.1 - 1., fg)*smoothstep(-.03, .12, s0); pon(mix(vec3(.96, .2, .02), mix(vec3(1., .55, .06), vec3(1., .94, .5), smoothstep(.6, 1., ll*(.6 + .6*n2))), smoothstep(.15, .7, ll)), ll*(.35 + .6*smoothstep(-6., 2., abs(r0) - gq)));
  }
  float an = uB - uA, en = cu((uA - s)*la)*cu((s - uB)*la), pasa = cu((uB - s)*la), ju = smoothstep(1.2, -1.2, (abs(s - uC) - .21875*an)*la);
  vec3 ap = mix(vec3(.15, .22, .2), vec3(.27, .36, .34), smoothstep(-w, w, rd)); ap = mix(ap, vec3(.55, .14, .09), pasa*.85); ap = mix(ap, mix(vec3(.05, .64, .35), vec3(.26, .98, .58), ju), en);
  pon(vec3(.01, .035, .03), .82*cu(d - 1.05)); pon(ap, cu(d));
  float dl = max(max(d, abs(rd) - lle), (s - uF)*la);
  vec3 lu = mix(uCo*.76, uCo, pow(tr, 1.5)); lu = mix(lu, vec3(1.), .85*smoothstep(1.8, .3, (uF - s)*N)); pon(lu, cu(dl)*mix(.78, 1., tr));
  pon(vec3(1.), .95*cu(max(abs(s - uC)*la - .8, abs(abs(rd) - uG - 4.2) - 1.9)));
  S.rgb += uEs*exp(-max(de, 0.)*.2)*(.02 + .4*uZ + .26*uX + .32*uH)*pu + mix(uCo, vec3(1.), .4)*exp(-max(max(abs(rd) - lle, abs(s - uF)*la - 2.), 0.)*.24)*.5*step(-.02, s);
  gl_FragColor = S*uV;
}`;
const ARO = `
varying vec2 vP; uniform float uQ, uV, uN, uK, uG; uniform vec3 uCo;
void main(){
  float r = length(vP), px = fwidth(vP.y), c = 0.;
  if (uV > .002) { float rr = uG + uQ*92.; c += uV*(1. - smoothstep(0., px*1.2, abs(r - rr) - .8)) + uV*.22*exp(-abs(r - rr)*.4); }
  if (uN < 1.) {
    float e = 1. - pow(1. - uN, 3.), z = 1. - uN, ro = uG + 4. + 56.*uK*e; c += z*uK*smoothstep(5.*z + 1., 0., abs(r - ro)) + z*z*uK*exp(-r*r/(2.*pow(9. + 24.*uK*e, 2.)));
    float n = 14., an = atan(vP.y, vP.x)/6.2831853 + .5, h = fract(sin(floor(an*n)*78.233 + 1.7)*43758.5453), fa = (fract(an*n) - .5)*6.2831853*r/n;
    c += z*smoothstep(.5, .7, uK)*smoothstep(1.7, .5, abs(fa))*smoothstep(12.*z*uK + .5, 0., abs(r - uG - 8. - (30. + 50.*h)*uK*e));
  }
  c = min(c, 1.6); gl_FragColor = vec4(mix(uCo, vec3(1.), clamp(c - .7, 0., .85))*c, .5*min(c, 1.));
}`;
const n = (value: number) => ({ value });
const cerca = (v: { value: number }, a: number, k: number) => { v.value += (a - v.value) * k; };

export class Medidor {
  grupo = new THREE.Group(); racha = 0;
  private u = { uF: n(0), uA: n(0.6), uB: n(0.8), uC: n(0.7), uV: n(0), uL: n(1), uR: n(78), uM: n(0.72), uG: n(12), uI: n(0), uJ: n(0), uW: n(0), uZ: n(0), uX: n(0), uK: n(0), uT: n(0), uH: n(0), uCo: { value: new THREE.Color(CREMA) }, uEs: { value: new THREE.Color(VERDE) } };
  private v = { uQ: n(0), uV: n(0), uN: n(9), uK: n(0), uG: n(10), uCo: { value: new THREE.Color(VERDE) } };
  private barra: THREE.Mesh; private aro: THREE.Mesh; private txt: THREE.Mesh; private rot: THREE.Mesh; private l = lienzo(AN, AL); private lr = lienzo(90, 22);
  private si = false; private hubo = false; private m: Medida = { f: 0, a: 0.6, b: 0.8, p: 0.7, queda: 1, fuerza: 0, suelto: false }; private estilo: Estilo = 'plano'; private escrito: Estilo = 'plano'; private lado = -1; private tension = 0;
  private res = ''; private tR = 9; private dR = 0; private tS = 9; private tA = 0; private anTxt = 0; private x = 0; private y = 0; private W = 0; private k = 1; private pop = 0; private tinta = new THREE.Color(CREMA); private meta = new THREE.Color();
  constructor() {
    const mat = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true, uniforms, vertexShader: VERT, fragmentShader });
    const pinta = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    this.barra = plano(130, 190, mat(this.u, BARRA)); this.aro = plano(AR, AR, mat(this.v, ARO)); this.txt = plano(AN, AL, pinta(this.l.t)); this.rot = plano(90, 22, pinta(this.lr.t));
    [this.barra, this.aro, this.rot, this.txt].forEach((o, i) => { o.position.z = 200 + i * 5; o.renderOrder = 5 + i; o.visible = false; this.grupo.add(o); });
  }
  get ocupado() { return this.tR < this.dR; }
  get midiendo() { return this.si; }
  private punto(s: number): [number, number] { const { uR, uM } = this.u, t = (2 * s - 1) * uM.value, sg = uR.value * (1 - Math.cos(uM.value)); return [this.lado * (uR.value * Math.cos(t) - uR.value + sg / 2), uR.value * Math.sin(t)]; }
  poner(m: Medida | undefined, x: number, y: number, alto: number, lado: number, estilo: Estilo, tension: number, W: number, H: number) {
    const nueva = !!m && !this.si; this.si = !!m; if (!m && !this.ocupado) return;
    if (m) { if (nueva) { this.res = ''; this.tR = 9; this.tS = 9; this.tA = 0; this.lado = lado; this.u.uV.value *= 0.3; this.u.uW.value = 0; } else if (lado !== this.lado && !m.suelto) { this.lado = lado; this.tA = 0; this.u.uV.value = 0; } if (m.suelto && !this.m.suelto) this.tS = 0; this.m = m; this.estilo = estilo; this.tension = tension; } else if (!this.hubo) this.lado = lado;
    const k = Math.min(TAMANO.max, Math.max(TAMANO.min, H / TAMANO.alto)), F = FORMAS[this.estilo], me = (F.r * Math.sin(F.m) + F.g) * k, sg = F.r * (1 - Math.cos(F.m)) * k, sep = Math.max(26, alto * 0.45) + sg / 2 + F.g * k; this.W = W; this.k = k; this.grupo.scale.set(k, k, 1);
    this.x = Math.min(W - 26, Math.max(26, x + this.lado * sep)); this.y = Math.min(H - me - 10, Math.max(me + 14, y + 8));
  }
  nota(texto: string, tipo: string, detalle = '') {
    const m = this.m, d = (m.f - m.p) / Math.max(0.001, (m.b - m.a) / 2), falla = tipo === 'temprano' || tipo === 'tarde', clavo = tipo === 'perfecto' || tipo === 'justo'; this.racha = falla ? 0 : this.racha + +clavo;
    if (falla && this.si) texto = `${Math.abs(d) > 1.75 ? 'Muy' : 'Un poco'} ${texto.toLowerCase()}`; if (!detalle && clavo && this.racha > 2) detalle = `Racha de ${this.racha}`;
    const { x, t } = this.l; x.clearRect(0, 0, AN, AL); x.textAlign = 'center'; x.lineJoin = 'round'; let an = 0;
    for (const [s, px, y, col] of [[texto, 25, 24, COLOR[tipo] ?? CREMA], [detalle, 15, 43, CREMA]] as const) { if (!s) continue; x.font = letra(px); an = Math.max(an, x.measureText(s).width); x.strokeStyle = 'rgba(5,14,11,.82)'; x.lineWidth = px * 0.2; x.strokeText(s, AN / 2, y); x.fillStyle = col; x.fillText(s, AN / 2, y); }
    t.needsUpdate = true; this.anTxt = an; this.res = tipo; this.tR = 0; this.dR = falla || tipo === 'lejos' || tipo === 'nada' ? 1.25 : 0.95; this.hubo = this.si; this.v.uN.value = LOGRO[tipo] && this.si ? 0 : 9; this.v.uK.value = LOGRO[tipo] ?? 0; this.v.uCo.value.set(tipo === 'perfecto' ? AZUL : VERDE).convertLinearToSRGB();
  }
  private nombre() {
    const F = FORMAS[this.estilo], { x, t } = this.lr; this.escrito = this.estilo; this.pop = 1; x.clearRect(0, 0, 90, 22); if (!F.nombre) return;
    x.font = letra(16); x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(5,14,11,.82)'; x.lineWidth = 3.4; x.strokeText(F.nombre, 45, 16); x.fillStyle = F.color; x.fillText(F.nombre, 45, 16); t.needsUpdate = true;
  }
  tic(dt: number) {
    const u = this.u, v = this.v, m = this.m, F = FORMAS[this.estilo], k = 1 - Math.exp(-15 * dt), fin = this.ocupado && !!this.res, bueno = LOGRO[this.res] ?? 0, falla = fin && !bueno;
    this.tR += dt; this.tS += dt; this.tA += dt; u.uT.value = (u.uT.value + dt) % 60; v.uN.value += dt / 0.5; this.pop *= Math.exp(-11 * dt);
    const ver = this.si || (fin && this.hubo && this.tR < (falla ? 0.75 : 0.34) && this.res !== 'nada'); cerca(u.uV, ver ? 1 : 0, 1 - Math.exp(-(ver ? 28 : 13) * dt));
    this.barra.visible = u.uV.value > 0.01; this.aro.visible = this.si || v.uN.value < 1; this.txt.visible = this.ocupado; this.rot.visible = this.barra.visible && !!F.nombre && !fin; if (!this.barra.visible && !this.aro.visible && !this.txt.visible) return;
    cerca(u.uR, F.r, k); cerca(u.uM, F.m, k); cerca(u.uG, F.g, k); cerca(u.uI, F.i, k); u.uJ.value = fin && bueno ? 4.2 * bueno * Math.exp(-this.tR * 7) : 0; u.uL.value = this.lado; u.uF.value = m.f; u.uA.value = m.a; u.uB.value = m.b; u.uC.value = m.p; cerca(u.uW, m.fuerza, 1 - Math.exp(-20 * dt));
    const antes = m.f < m.a, dentro = !antes && m.f <= m.b, mal = falla || (!antes && !dentro) || (m.suelto && antes), rapido = 1 - Math.exp(-38 * dt);
    cerca(u.uZ, dentro && !falla ? 1 : 0, rapido); cerca(u.uX, mal ? 1 : 0, rapido); this.meta.set(this.res === 'perfecto' && fin ? AZUL : mal ? NARANJA : dentro ? VERDE : F.color).convertLinearToSRGB(); if (antes && !mal && !fin) this.meta.lerp(ORO, u.uK.value); this.tinta.lerp(this.meta, rapido); u.uCo.value.copy(this.tinta); u.uEs.value.copy(this.tinta);
    cerca(u.uK, this.racha > 2 && !mal ? Math.min(1, 0.55 + (this.racha - 3) * 0.15) : 0, 1 - Math.exp(-6 * dt));
    const c = (u.uT.value * 1.55) % 1, late = this.tension > 0.3 && this.si ? Math.min(1, 0.45 + (this.tension - 0.3) * 2) * (Math.exp(-(((c - 0.1) / 0.06) ** 2)) + 0.6 * Math.exp(-(((c - 0.3) / 0.07) ** 2))) : 0; u.uH.value = late;
    const entra = 1 - Math.exp(-this.tA * 22), tiembla = falla ? Math.sin(this.tR * 62) * 4.5 * Math.exp(-this.tR * 8) : 0, golpe = 0.1 * Math.exp(-this.tS * 16) + 0.05 * late; this.barra.scale.setScalar((0.82 + 0.18 * entra) * (1 + golpe)); this.grupo.position.set(this.x + tiembla - this.lado * 10 * (1 - entra), this.y, 0);
    const [ax, ay] = this.punto(m.p); this.aro.position.x = ax; this.aro.position.y = ay; v.uG.value = Math.max(8.5, (m.b - m.a) * u.uM.value * u.uR.value); v.uQ.value = Math.max(0, m.queda); v.uV.value = this.si && !m.suelto && m.queda > -0.02 && m.queda < 0.46 ? Math.min(1, (0.46 - m.queda) * 5) * 0.9 : 0; if (this.si) v.uCo.value.copy(this.tinta).lerp(BLANCO, 0.35);
    if (this.estilo !== this.escrito) this.nombre(); const [bx, by] = this.punto(0); this.rot.position.x = bx + this.lado * 4; this.rot.position.y = by - 15; this.rot.scale.setScalar(1 + 0.45 * this.pop); (this.rot.material as THREE.MeshBasicMaterial).opacity = u.uV.value;
    if (this.txt.visible) {
      const z = this.k, an = this.anTxt * TAMANO.texto, q = Math.min(1, this.tR / 0.13), borde = (u.uR.value * (1 - Math.cos(u.uM.value)) / 2 + F.g) * z, fuera = this.lado * (an / 2 + (this.hubo ? borde + 8 : 4 - borde)), izq = this.x + fuera - an / 2, cabe = izq > 8 && izq + an < this.W - 8, me = (u.uR.value * Math.sin(u.uM.value) + F.g) * z;
      this.txt.position.x = (cabe ? fuera : Math.min(this.W - 8 - an / 2, Math.max(8 + an / 2, this.x)) - this.x) / z; this.txt.position.y = (cabe ? 2 : me + 22) / z; this.txt.scale.setScalar(((1 + 0.4 * (1 - q) ** 2) * TAMANO.texto) / z); (this.txt.material as THREE.MeshBasicMaterial).opacity = Math.min(1, q * 2, (this.dR - this.tR) * 5);
    }
  }
  callar() { this.tR = 9; this.res = ''; this.si = this.hubo = false; this.racha = 0; this.u.uV.value = 0; }
}
