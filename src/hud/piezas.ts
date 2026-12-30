import * as THREE from 'three';

export const AMARILLO = '#ddf247', CREMA = '#f4f7fb', CLARO = '#edf3ec', TINTA = '#12291f';
export const plano = (w: number, h: number, mat: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
export function lienzo(w: number, h: number, k = 3) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d')!; x.scale(k, k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x, t };
}
export const letra = (px: number, peso = 700) => `${peso} ${px}px "Barlow Condensed", sans-serif`;
const FIELTRO = `
varying vec2 v; uniform mat3 uG; uniform float uP;
float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main(){
  float r = length(v); if (r > 1.08) discard;
  vec2 b = v/max(1., r*1.002); vec3 n = vec3(b, sqrt(max(0., 1. - dot(b, b)))), o = uG*n, q = o*24. + 2.*n3(o*7.); float pel = n3(q)*.55 + n3(q*2.7)*.45;
  float a = atan(o.z, o.x), co = abs(o.y - .46*cos(2.*a)), lin = smoothstep(.052, .078, co), hue = smoothstep(.078, .15, co);
  vec3 c = mix(vec3(.97, .98, .93), vec3(.86, .95, .24)*(.8 + .34*pel)*(.76 + .24*hue), lin);
  float luz = max(0., dot(n, normalize(vec3(-.42, .62, .66)))); c *= .42 + .68*luz; c += vec3(.62, .72, .2)*pow(1. - n.z, 3.)*(.1 + .3*luz);
  float al = 1. - smoothstep(.985 - uP, 1.0 + uP + .05*(pel - .4), r);
  gl_FragColor = vec4(c*al, al);
}`;
export class Pelota {
  private giro = new THREE.Matrix3(); private q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.35, 0.5)); private paso = new THREE.Quaternion(); private eje = new THREE.Vector3(); private m4 = new THREE.Matrix4(); private uP = { value: 0.02 };
  malla = plano(2.2, 2.2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true, uniforms: { uG: { value: this.giro }, uP: this.uP }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: FIELTRO }));
  constructor() { this.rodar(0, 0); }
  poner(x: number, y: number, z: number, radio: number, nitidez: number) { this.malla.position.set(x, y, z); this.malla.scale.set(radio, radio, 1); this.uP.value = 0.9 / Math.max(1, radio * nitidez); }
  rodar(dx: number, dy: number) {
    const a = Math.hypot(dx, dy); if (a > 1e-5) this.q.premultiply(this.paso.setFromAxisAngle(this.eje.set(-dy / a, dx / a, 0), a));
    this.giro.setFromMatrix4(this.m4.makeRotationFromQuaternion(this.q)).transpose();
  }
}
