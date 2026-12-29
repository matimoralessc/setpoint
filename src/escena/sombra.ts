import * as THREE from 'three';
// Sombra de lo que se mueve: la misma malla aplastada contra el suelo segun el sol.
// Cuesta un dibujo mas y evita recalcular el mapa de sombras del estadio.
const u = { uSol: { value: new THREE.Vector3(0, 1, 0) }, uF: { value: 0.42 } };
const mat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, fog: false, side: THREE.DoubleSide });
mat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSol;').replace('#include <project_vertex>', `
vec4 wS = modelMatrix * vec4(transformed, 1.); wS.xz -= uSol.xz/uSol.y*wS.y; wS.y = .014;
vec4 mvPosition = viewMatrix * wS; gl_Position = projectionMatrix * mvPosition;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uF;').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0., 0., 0., uF);');
};
export function sombraDe(m: THREE.Mesh | THREE.SkinnedMesh) {
  let s: THREE.Mesh;
  if ((m as THREE.SkinnedMesh).isSkinnedMesh) { const k = m as THREE.SkinnedMesh, q = new THREE.SkinnedMesh((k.userData.sombra as THREE.BufferGeometry | undefined) ?? k.geometry, mat); q.bind(k.skeleton, new THREE.Matrix4()); s = q; } else s = new THREE.Mesh(m.geometry, mat);
  s.frustumCulled = false; s.renderOrder = 1; return s;
}
export function ponerSombra(sol: THREE.Vector3, fuerza: number) { u.uSol.value.copy(sol); u.uF.value = fuerza; }
