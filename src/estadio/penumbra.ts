import * as THREE from 'three';
import { MURO_X, MURO_Z } from '../cancha/suelo';

/** Oscurece y tine lo que esta lejos de la cancha: de noche y bajo techo la luz cae en el juego y las gradas quedan en penumbra. uFuera apaga ademas lo que mira hacia afuera, fachada y techo, y uPasillo enciende los pasillos. */
export const PENUMBRA = { uTinte: { value: new THREE.Color(1, 1, 1) }, uAf: { value: new THREE.Vector2(0.5, 8) }, uRebote: { value: 0.3 }, uFuera: { value: new THREE.Color(1, 1, 1) }, uPasillo: { value: 0 } };
export function enPenumbra<T extends THREE.Material>(m: T, clave: string, instancia = false, tinte = true, afuera: '' | 'muro' | 'techo' = ''): T {
  const antes = m.onBeforeCompile; m.customProgramCacheKey = () => `penumbra ${clave}`;
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r); Object.assign(s.uniforms, PENUMBRA);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAf; varying vec2 vLu; uniform vec2 uAf;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec3 w = ${instancia ? 'instanceMatrix[3].xyz' : '(modelMatrix * vec4(transformed, 1.)).xyz'}; vLu = w.xz; vAf = smoothstep(uAf.x, uAf.y, max(abs(w.x) - ${MURO_X.toFixed(2)}, abs(w.z) - ${MURO_Z.toFixed(2)})); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAf; varying vec2 vLu; uniform vec3 uTinte; uniform vec3 uFuera; uniform float uRebote; uniform float uPasillo;').replace('#include <opaque_fragment>', `${tinte ? 'outgoingLight *= mix(vec3(1.), uTinte, vAf);' : ''}
// La luz que rebota en la cancha aclara lo que mira hacia abajo, aleros y cielos, y le quita el verde del pasto.
{ vec3 nM = inverseTransformDirection(normal, viewMatrix); float ab = max(0., -nM.y); outgoingLight = mix(outgoingLight, diffuseColor.rgb * dot(outgoingLight, vec3(.3, .55, .15)) * 1.15, ab * .85) + diffuseColor.rgb * uRebote * ab;
${afuera ? `  float fu = smoothstep(.1, .55, dot(nM.xz, normalize(vLu)));${afuera === 'techo' ? ' fu = max(fu, smoothstep(.15, .6, nM.y));' : ''} outgoingLight *= mix(vec3(1.), uFuera, fu);
#ifdef USE_COLOR_ALPHA
  outgoingLight += (1. - vColor.a) * uPasillo * vec3(1., .7, .4) * smoothstep(.0, .1, vColor.g);
#endif` : ''}
}
#include <opaque_fragment>`);
  };
  return m;
}
