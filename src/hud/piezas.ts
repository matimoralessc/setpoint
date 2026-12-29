import * as THREE from 'three';

export const AMARILLO = '#d9f032', CREMA = '#f4f3ec', NOCHE = '#0c1713';
/** Aro torneado: perfil redondeado que gira alrededor de z. */
export function aro(r0: number, r1: number, alto: number, seg = 96) {
  const p: THREE.Vector2[] = [], m = (r0 + r1) / 2, a = (r1 - r0) / 2; for (let i = 0; i <= 20; i++) { const u = (i / 20) * Math.PI, e = 0.42; p.push(new THREE.Vector2(m + a * Math.sign(Math.cos(u)) * Math.abs(Math.cos(u)) ** e, alto * Math.sin(u) ** e)); }
  return new THREE.LatheGeometry(p, seg).rotateX(Math.PI / 2);
}
export const plano = (w: number, h: number, mat: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
/** Lienzo que se usa como textura, al triple de resolucion. */
export function lienzo(w: number, h: number, k = 3) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d')!; x.scale(k, k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x, t };
}
export const letra = (px: number, peso = 700) => `${peso} ${px}px "Barlow Condensed", sans-serif`;
/** Sombra suave de contacto, para que las piezas se apoyen en la pantalla. */
export function sombra(r: number, fuerza = 0.5) {
  const { x, t } = lienzo(64, 64, 1), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(0,0,0,${fuerza})`); g.addColorStop(0.6, `rgba(0,0,0,${fuerza * 0.75})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return plano(r * 2, r * 2, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
}
/** Fieltro de pelota: costura de verdad, grano y pelusa en el borde. */
export function fieltro(pelusa = 1) {
  const m = new THREE.MeshStandardMaterial({ color: '#cfe42c', roughness: 1, metalness: 0, envMapIntensity: 0.7 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vNv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = normalize(position); vNv = normalize(normalMatrix * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO; varying vec3 vNv;
float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `
float a = atan(vO.z, vO.x), co = abs(vO.y - .46*cos(2.*a)), lin = smoothstep(.045, .075, co), hue = smoothstep(.075, .13, co);
vec3 q = vO*26. + 2.*n3(vO*7.); float pel = n3(q)*.55 + n3(q*2.7)*.45;
diffuseColor.rgb = mix(vec3(.93,.94,.88), diffuseColor.rgb*(.72 + .5*pel)*(.72+.28*hue), lin);`)
      .replace('#include <opaque_fragment>', `float bo = pow(1.-abs(vNv.z), 2.4); outgoingLight += diffuseColor.rgb*bo*(.35+.5*pel)*${pelusa.toFixed(2)};\n#include <opaque_fragment>`);
  };
  return m;
}
