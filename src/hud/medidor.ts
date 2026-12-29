import * as THREE from 'three';
import { AMARILLO, CREMA, letra, lienzo, plano } from './piezas';

const T = 150, ANCHO = 190;
const COLOR: Record<string, string> = { perfecto: '#5cb8ff', justo: AMARILLO, bien: CREMA, temprano: '#ffb45c', tarde: '#ffb45c', lejos: '#ffb45c', nada: CREMA };
/** Medidor de tiempo: un arco de luz al lado del jugador. Una pelotita sube y hay que soltar cuando entra en el tramo verde. */
export class Medidor {
  grupo = new THREE.Group(); private u = { uF: { value: 0 }, uA: { value: 0.6 }, uB: { value: 0.8 }, uV: { value: 0 }, uL: { value: 1 }, uY: { value: 0 }, uP: { value: 9 }, uC: { value: 0.7 }, uZ: { value: 0 } }; private si = false; private lado = 1; private tN = 0; private dur = 0.85; private l = lienzo(ANCHO, 30); private txt: THREE.Mesh; private ant = false;
  constructor() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `
varying vec2 vP; uniform float uF, uA, uB, uV, uL, uY, uP, uC, uZ;
const float R = 50., M = .98;
float seg(float a, float b, vec2 p, float g){ float an = clamp(atan(p.y, p.x), mix(-M, M, a), mix(-M, M, b)); return length(p - R*vec2(cos(an), sin(an))) - g; }
float li(float d){ return clamp(.5 - d, 0., 1.); }
void main(){
  vec2 p = vec2(vP.x*uL, vP.y); vec4 c = vec4(0.); float d = seg(0., 1., p, 7.5), radio = length(p) - R;
  c = vec4(0., 0., 0., .34*smoothstep(9., -2., d));                                   // sombra
  float cu = li(d); vec3 vid = mix(vec3(.03,.07,.055), vec3(.12,.19,.16), smoothstep(-7., 7., radio + p.y*.05)); c = mix(c, vec4(vid, .86), cu);
  c.rgb += cu*.55*smoothstep(1.1, 0., abs(d + 1.1))*smoothstep(-40., 50., p.y + p.x*.3);  // filo de luz del vidrio
  float z = seg(uA, uB, p, 5.), bz = li(z); vec3 ver = mix(vec3(.05,.62,.3), vec3(.35,1.,.6), .5 + .5*smoothstep(-5., 5., radio)); ver += uY*.35;
  c = mix(c, vec4(ver, 1.), bz); c.rgb += vec3(.1,.9,.45)*exp(-max(z,0.)*.28)*.35*(1.-bz)*(1. + uY); c.a = max(c.a, exp(-max(z,0.)*.3)*.35);
  float k = seg(uC - .012, uC + .012, p, 5.5), bk = li(k); c = mix(c, vec4(vec3(.16,.5,1.) + .3*smoothstep(-5., 5., radio), 1.), bk); c.rgb += vec3(.1,.4,1.)*exp(-max(k,0.)*.35)*.5*(1.-bk);  // el punto azul: golpe perfecto
  float f = seg(0., max(uF, .001), p, 2.1), an = (atan(p.y, p.x) + M)/(2.*M); c = mix(c, vec4(mix(vec3(.6,.72,.66), vec3(1.), smoothstep(uF - .5, uF, an)), 1.), li(f)*smoothstep(-.02, .06, uF)*(1. - bz*.35));
  vec2 q = R*vec2(cos(mix(-M, M, uF)), sin(mix(-M, M, uF))); vec2 e = (p - q)/7.2; float b = length(p - q) - 7.2; vec3 lu = mix(vec3(.96), vec3(.85,.95,.2), 1.); float som = clamp(.62 + .5*dot(normalize(vec3(e, sqrt(max(0., 1. - dot(e,e))))), normalize(vec3(-.4,.7,.7))), 0., 1.15); float co = abs(e.y*.8 + .55*e.x*e.x - .35);
  c.rgb += vec3(.8,.95,.25)*exp(-max(b,0.)*.22)*(.25 + .55*uY); c.a = max(c.a, exp(-max(b,0.)*.25)*(.25 + .5*uY)); c = mix(c, vec4(mix(vec3(.97), lu, smoothstep(.05,.16,co))*som, 1.), li(b));
  float on = length(p - q) - 8. - uP*60.; c = mix(c, vec4(mix(vec3(.9, 1., .45), vec3(.3, .7, 1.), uZ), 1.), smoothstep(2.2 + 2.5*uZ, 0., abs(on))*max(0., 1. - uP*2.4));
  gl_FragColor = vec4(c.rgb, c.a*uV); }` });
    const a = plano(T, T, m); a.position.z = 200; a.renderOrder = 5; this.txt = plano(ANCHO, 30, new THREE.MeshBasicMaterial({ map: this.l.t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); this.txt.renderOrder = 6; this.txt.visible = false; this.grupo.add(a, this.txt);
  }
  get ocupado() { return this.tN > 0; }
  poner(m: { f: number; a: number; b: number; p: number } | undefined, x: number, y: number, lado: number) {
    this.si = !!m; if (m || this.tN > 0) { this.lado = lado; this.u.uL.value = lado; this.grupo.position.set(Math.round(x), Math.round(y), 0); this.txt.position.set(lado * (66 + ANCHO / 2), 0, 210); } if (!m) return;
    this.u.uF.value = m.f; this.u.uA.value = m.a; this.u.uB.value = m.b; this.u.uC.value = m.p; const ya = m.f >= m.a && m.f <= m.b; if (ya !== this.ant) this.ant = ya; this.u.uY.value = ya ? 1 : 0;
  }
  nota(s: string, tipo: string) {
    const { x, t } = this.l; x.clearRect(0, 0, ANCHO, 30); x.font = letra(21); x.textAlign = this.lado > 0 ? 'left' : 'right'; x.lineJoin = 'round'; const u = this.lado > 0 ? 4 : ANCHO - 4; x.strokeStyle = 'rgba(6,16,12,.75)'; x.lineWidth = 4; x.strokeText(s, u, 22); x.fillStyle = COLOR[tipo] ?? CREMA; x.fillText(s, u, 22); t.needsUpdate = true;
    this.tN = this.dur; this.txt.visible = true; this.u.uZ.value = tipo === 'perfecto' ? 1 : 0; if (tipo === 'perfecto' || tipo === 'justo' || tipo === 'bien') this.u.uP.value = 0;
  }
  tic(dt: number) {
    const v = this.u.uV; v.value += ((this.si ? 1 : 0) - v.value) * (1 - Math.exp(-(this.si ? 26 : 9) * dt)); this.u.uP.value += dt;
    if (this.tN > 0) { this.tN -= dt; const q = 1 - this.tN / this.dur; (this.txt.material as THREE.MeshBasicMaterial).opacity = Math.min(1, this.tN * 6); this.txt.scale.setScalar(q < 0.18 ? 1.25 - (0.25 * q) / 0.18 : 1); if (this.tN <= 0) this.txt.visible = false; }
  }
  callar() { this.tN = 0; this.txt.visible = false; this.si = false; }
}
