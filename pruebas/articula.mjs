/** Ángulos de las articulaciones de una figura, en grados, leídos de los huesos ya puestos. */
const G = 180 / Math.PI;
export function angulos(f, T) {
  const V = () => new T.Vector3(), W = f.W, P = f.P, s = f.a.zurdo ? -1 : 1, q = new T.Quaternion(), R = { brazo: {}, libre: {} }, ip = W.pecho.clone().invert();
  const giroY = (q) => 2 * Math.atan2(q.y, q.w), corto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (const [n, l] of [['brazo', s > 0 ? 'D' : 'I'], ['libre', s > 0 ? 'I' : 'D']]) {
    const sx = l === 'I' ? 1 : -1, u = V().set(0, -1, 0).applyQuaternion(W[`hom${l}`]), a = V().set(0, -1, 0).applyQuaternion(W[`cod${l}`]), m = V().set(0, -1, 0).applyQuaternion(W[`man${l}`]), up = u.clone().applyQuaternion(ip); up.x *= sx;
    const o = R[n]; o.codo = 180 - u.angleTo(a) * G; o.muneca = a.angleTo(m) * G; o.sube = Math.acos(Math.max(-1, Math.min(1, -up.y))) * G; o.afuera = Math.atan2(up.z, up.x) * G; o.plano = Math.hypot(up.x, up.z); o.atras = Math.asin(Math.max(-1, Math.min(1, -up.z))) * G; o.alza = Math.asin(u.y) * G;
    const r = q.copy(W[`cod${l}`]).invert().multiply(W[`man${l}`]); { const c = q.copy(W[`hom${l}`]).invert().multiply(W[`cod${l}`]); o.tuerce = corto(giroY(c)) * G; } o.tuerceMano = corto(giroY(W[`cod${l}`].clone().invert().multiply(W[`man${l}`]))) * G;
    { const CE = V().set(0.6 * sx, 0, 0.8), ab = V().set(0, -1, 0), rel = ip.clone().multiply(W[`hom${l}`]), sw0 = new T.Quaternion().setFromUnitVectors(ab, CE), sw = new T.Quaternion().setFromUnitVectors(CE, ab.clone().applyQuaternion(rel)).multiply(sw0), tw = sw.invert().multiply(rel); o.rota = corto(giroY(tw)) * G * sx; }
    { const H = f.c.h[`hom${l}`].position, r0 = T0[l]; o.corre = Math.hypot(H.x - r0[0], H.y - r0[1], H.z - r0[2]) * 100; }
  }
  const c2p = W.cadera.clone().invert().multiply(W.pecho), e = new T.Euler().setFromQuaternion(c2p, 'YXZ'); R.tronco = { gira: e.y * G, dobla: e.x * G, lado: e.z * G, cae: V().set(0, 1, 0).applyQuaternion(W.pecho).angleTo(V().set(0, 1, 0)) * G };
  const p2c = ip.clone().multiply(W.cabeza), g = new T.Euler().setFromQuaternion(p2c, 'YXZ'); R.cuello = { gira: g.y * G, dobla: g.x * G, lado: g.z * G };
  return R;
}
let T0; export const reposo = (HU) => { const p = HU.REPOSO.pecho; T0 = Object.fromEntries(['I', 'D'].map((l) => { const h = HU.REPOSO[`hom${l}`]; return [l, [h[1] - p[1], h[2] - p[2], h[3] - p[3]]]; })); };
/** Ángulo entre hacia dónde apunta la cara y la pelota. */
export function mirada(f, T, b) { const raiz = f.c.raiz, k = f.escala, ojos = f.P.cabeza.clone().add(new T.Vector3(0, 0.1, 0.06).applyQuaternion(f.W.cabeza)); raiz.localToWorld(ojos); const d = new T.Vector3(b.x, b.y, b.z).sub(ojos), fr = new T.Vector3(0, 0, 1).applyQuaternion(f.W.cabeza).applyAxisAngle(new T.Vector3(0, 1, 0), raiz.rotation.y); return { ang: fr.angleTo(d) * G, dist: d.length() }; }
