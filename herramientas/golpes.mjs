// Convierte los golpes de Tennis-MoCap (CC BY-SA 3.0) en cuadros clave: node herramientas/golpes.mjs -> src/figura/golpesReales.ts
// De la captura salen cadera, hombros, inclinacion, altura, manos y pies. La raqueta no fue grabada: su direccion sigue saliendo de golpes.ts.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { leerBVH } from './bvh.mjs';
import { REPOSO } from '../src/figura/huesos.ts';
const V = THREE.Vector3, RAD = Math.PI / 180, K = 1.087; // K: largo de brazos y piernas del modelo sobre los de la captura
const r = (n) => new V(...REPOSO[n].slice(1)), YA = new V(0, 1, 0);
const corto = (a) => ((a % 360) + 540) % 360 - 180, yaw = (q) => { const z = new V(0, 0, 1).applyQuaternion(q); return Math.atan2(z.x, z.z) / RAD; };
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// medio: hacia donde queda el centro del giro; impacto: segundos entre la mano mas rapida y el golpe; hunde: flexion extra, para que juegue bajo
const PLAN = { drive: { f: 'jgacosta_Derecha', medio: 60, vmin: 5, impacto: 0.08, hunde: 0.14, a: -0.8, b: 0.6 }, reves2: { f: 'jgacosta_Reves', medio: -60, vmin: 5, impacto: -0.03, hunde: 0.115, a: -0.8, b: 0.6 }, saque: { f: 'jgacosta_Servicio', medio: 60, vmin: 5.5, impacto: 0.05, hunde: 0.045, a: -1.2, b: 0.6 },
  smash: { f: 'jduribe_Remate', medio: 60, vmin: 6, impacto: 0.03, hunde: 0.045, a: -0.75, b: 0.6 },
  voleaD: { f: 'lvargas_VDerecha', medio: 60, vmin: 3, impacto: 0.02, hunde: 0.12, a: -0.5, b: 0.45 }, voleaR: { f: 'jarua_VReves', medio: -60, vmin: 3.5, impacto: 0.02, hunde: 0.12, a: -0.5, b: 0.45 } };
const sal = {};
for (const [g, c] of Object.entries(PLAN)) {
  const { cu, dt } = leerBVH(new URL(`../Referencias/Tennis-MoCap/${c.f}.bvh`, import.meta.url).pathname), W = Math.round(1 / dt);
  const v = cu.map((_, i) => { const a = cu[Math.max(0, i - 2)], b = cu[Math.min(cu.length - 1, i + 2)]; return b.P.RightWrist.clone().sub(b.P.Chest).sub(a.P.RightWrist).add(a.P.Chest).length() / (4 * dt); });
  const pk = []; for (let i = 130; i < v.length - 80; i++) if (v[i] > c.vmin && v[i] === Math.max(...v.slice(i - 90, i + 90))) pk.push(i);
  const piso = cu.map((k) => Math.min(k.P.LeftAnkle.y, k.P.RightAnkle.y)).sort((a, b) => a - b)[Math.floor(cu.length / 10)];
  const medir = (k) => {
    const giro = (q) => corto(-yaw(q) - c.medio) + c.medio, cad = giro(k.Q.Hips), hom = giro(k.Q.Chest), up = new V(0, 1, 0).applyQuaternion(k.Q.Chest);
    const incl = Math.atan2(up.z, up.y) / RAD, lado = Math.atan2(up.x, Math.hypot(up.y, up.z)) / RAD, alto = (k.P.Hips.y - piso) * K + 0.18 - c.hunde;
    // Hombros del modelo con esa misma postura, y de ahi las manos: asi el codo se dobla lo mismo que el del jugador real.
    const q = (f, y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(incl * RAD * f, 0, -lado * RAD * f)).multiply(new THREE.Quaternion().setFromAxisAngle(YA, -y * RAD));
    const cadera = new V(0, alto, 0), col = r('columna').sub(r('cadera')).applyQuaternion(q(0.5, cad)).add(cadera), pe = r('pecho').sub(r('columna')).applyQuaternion(q(0.78, cad * 0.55 + hom * 0.45)).add(col);
    const mano = (l, h) => { const o = r(h).sub(r('pecho')).applyQuaternion(q(1, hom)).add(pe), m = k.P[l + 'Wrist'], f = m.clone().sub(k.P[l + 'Elbow']).normalize(); const p = m.clone().sub(k.P[l + 'Shoulder']).multiplyScalar(K).add(o).addScaledVector(f, 0.078); return [-p.x, p.y, p.z]; };
    const pie = (l) => { const p = k.P[l + 'Ankle'].clone().sub(k.P.Hips).multiplyScalar(K); return [-p.x, p.z]; };
    // Lo que amarra el cuerpo: hacia donde sale el codo (visto desde el pecho), cuanto se corre cada hombro y donde va la cadera sobre los pies.
    const yq = new THREE.Quaternion().setFromAxisAngle(YA, hom * RAD), iq = k.Q.Chest.clone().invert();
    const codo = (l) => { const h = k.P[l + 'Shoulder'], e = k.P[l + 'Elbow'].clone().sub(h), m = k.P[l + 'Wrist'].clone().sub(h).normalize(); e.addScaledVector(m, -e.dot(m)).applyQuaternion(yq); return [-e.x, e.y, e.z]; };
    const clav = (l) => { const e = k.P[l + 'Shoulder'].clone().sub(k.P.Neck).applyQuaternion(iq).multiplyScalar(K); return [-e.x, e.y, e.z]; };
    const peso = k.P.RightAnkle.clone().add(k.P.LeftAnkle).multiplyScalar(-0.5).add(k.P.Hips).multiplyScalar(K);
    return [cad, hom, r('cadera').y - alto, incl, lado, ...mano('Right', 'homD'), ...mano('Left', 'homI'), ...pie('Right'), ...pie('Left'), ...codo('Right'), ...codo('Left'), ...clav('Right'), ...clav('Left'), -peso.x, peso.z];
  };
  const todo = pk.map((i) => { const m = []; for (let j = -130; j <= 75; j++) m.push(medir(cu[Math.min(cu.length - 1, i + j)])); return m; });
  // Se usa un golpe de verdad, el mas parecido a todos los demas; promediarlos apaga el gesto.
  const D = todo.map((a) => todo.reduce((s, b) => s + a.reduce((t, x, j) => t + x.slice(0, 15).reduce((u, y, n) => u + (y - b[j][n]) ** 2 * (n < 2 || n === 3 || n === 4 ? 1e-4 : 1), 0), 0), 0)), el = D.indexOf(Math.min(...D)), M = todo[el];
  const en = (t) => { const o = new Array(29).fill(0); let s = 0; for (let j = 0; j < M.length; j++) { const d = ((j - 130) * dt - t - c.impacto) / 0.014, w = Math.exp(-d * d / 2); if (w > 1e-4) { s += w; for (let n = 0; n < 29; n++) o[n] += M[j][n] * w; } } return o.map((x) => x / s); };
  const F = []; for (let t = c.a; t < c.b + 1e-6; t += Math.abs(t) < 0.199 ? 0.025 : 0.05) { t = Math.round(t * 1000) / 1000; F.push([t, ...en(t)].map((x) => +x.toFixed(x > 5 || x < -5 ? 1 : 3))); }
  // Hombros y peso: diferencia con el impacto, para que el punto de contacto no cambie.
  const c0 = F.find((x) => x[0] === 0).slice(); for (let n = 22; n < 28; n++) { F.forEach((x) => { x[n] = +(x[n] - c0[n]).toFixed(3); }); } F.forEach((x) => { x[28] = +(x[28] - c0[28]).toFixed(3); x[29] = +(x[29] - c0[29]).toFixed(3); });
  sal[g] = F; const z = F.find((x) => x[0] === 0); console.log(g, pk.length, 'golpes, elegido el de', (pk[el] * dt).toFixed(1), 's; impacto', z.join(' '));
}
writeFileSync(new URL('../src/figura/golpesReales.ts', import.meta.url), `// GENERADO por herramientas/golpes.mjs. Adaptado de Tennis-MoCap, CC BY-SA 3.0 (este archivo queda con la misma licencia).
// Pulgarin-Giraldo y otros, 2017, https://doi.org/10.1007/978-3-319-52277-7_38 - https://github.com/jdpulgarin/Tennis-MoCap
/** t, cadera, hombros, baja, inclinacion, lado, mano xyz, mano libre xyz, pie derecho xz, pie izquierdo xz, codo derecho xyz, codo izquierdo xyz, hombro derecho xyz, hombro izquierdo xyz, peso xz. */
export const REALES: Record<'drive' | 'reves2' | 'saque' | 'smash' | 'voleaD' | 'voleaR', number[][]> = {\n${Object.entries(sal).map(([g, F]) => `  ${g}: [\n${F.map((x) => `    [${x.join(', ')}],`).join('\n')}\n  ],`).join('\n')}\n};\n`);
