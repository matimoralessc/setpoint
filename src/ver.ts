// Hoja de contactos de los golpes, para revisar las poses. Solo en desarrollo: /ver.html?g=drive&z=0
import * as THREE from 'three';
import { Figura } from './figura/figura';
import { cargarModelo } from './figura/modelo';
import { GOLPES, type NombreGolpe } from './figura/golpes';
const q = new URLSearchParams(location.search), g = (q.get('g') ?? 'drive') as NombreGolpe, cam0 = q.get('c') ?? 'lado', corre = +(q.get('v') ?? 0);
const r = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: true, alpha: false, stencil: true });
document.body.style.margin = '0'; const AN = +(q.get('an') ?? innerWidth), AL = +(q.get('al') ?? innerHeight); r.setSize(AN, AL); r.toneMapping = THREE.ACESFilmicToneMapping;
const e = new THREE.Scene(); e.background = new THREE.Color('#8a9aa5');
e.add(new THREE.HemisphereLight('#fff', '#665', 2)); const s = new THREE.DirectionalLight('#fff', 3); s.position.set(2, 4, 3); e.add(s);
const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f6fae' })); e.add(piso);
await cargarModelo();
const dirX = +(q.get('d') ?? 0) * Math.PI / 180;
const ani = q.get('animo') as 'puno' | 'lamento' | null, T = ani ? [0.1, 0.35, 0.6, 0.8, 1, 1.25, 1.5, 1.9] : q.get('t') ? q.get('t')!.split(',').map(Number) : q.has('lista') ? [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2] : corre ? [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56] : (GOLPES[g].length < 15 ? GOLPES[g].map((k) => k.t) : g === 'saque' ? [-1.25, -0.9, -0.6, -0.4, -0.2, -0.1, 0, 0.1, 0.25, 0.5] : [-0.75, -0.5, -0.35, -0.2, -0.1, 0, 0.1, 0.25, 0.45]), n = T.length, sep = 1.75;
const cerca = q.get('cerca'); // ?cerca=mano|cabeza&g=saque: varios instantes de un golpe, de cerca, con la pelota donde iria
if (cerca) {
  const { contacto } = await import('./figura/golpes'), { JUGADORES } = await import('./juego/jugadores'), ts = q.get('t') ? q.get('t')!.split(',').map(Number) : g === 'saque' ? [-1, -0.7, -0.5, -0.3, -0.15, -0.05, 0, 0.1] : [-0.6, -0.4, -0.25, -0.1, 0, 0.1, 0.25, 0.4], W = innerWidth / 4, H = innerHeight / 2, c0 = contacto(g), jug = JUGADORES.find((j) => j.id === (q.get('j') ?? 'matias'))!, a = (+(q.get('a') ?? 0) * Math.PI) / 180;
  r.setScissorTest(true);
  ts.forEach((t, i) => {
    const f = new Figura({ ...jug, altura: 1.85 }); e.add(f.grupo);
    for (let u = -2; u <= t; u += 1 / 120) { const y = g === 'saque' ? c0[1] - 4.9 * u * u + (u < 0 ? -1.9 * u : 0) : 1; f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, golpe: u > GOLPES[g][0].t ? g : undefined, t: u, mira: g === 'saque' ? { x: -c0[0], y: Math.max(1.2, u < -1 ? 1.2 : y), z: c0[2] + Math.max(0, u) * 40 } : { x: -c0[0], y: c0[1], z: c0[2] + Math.abs(u) * 20 }, salto: -1 }, 1 / 120); }
    e.updateMatrixWorld(true); const mano = cerca === 'mano', p = mano ? f.raqueta.grupo.getWorldPosition(new THREE.Vector3()) : f.grupo.localToWorld(new THREE.Vector3(0, 1.45, 0)), cam = new THREE.PerspectiveCamera(20, W / H, 0.05, 50), D = mano ? 1.5 : 3.6;
    cam.position.set(p.x + Math.sin(a) * D, p.y + D * 0.12, p.z + Math.cos(a) * D); cam.lookAt(p); const X = (i % 4) * W, Y = (1 - Math.floor(i / 4)) * H; r.setViewport(X, Y, W, H); r.setScissor(X, Y, W, H); r.render(e, cam); r.render(e, cam); e.remove(f.grupo);
  });
  throw new Error('listo'); // el resto de la pagina es para las otras vistas
}
const retrato = q.get('retrato'); // ?retrato=alcaraz,djokovic: cara de frente, de perfil y a tres cuartos. &sin: sin gorro ni vincha. &regla: una linea por centimetro. &base: cabeza sin rasgos
if (retrato !== null) {
  const { ficha } = await import('./juego/jugadores'), js = retrato.split(',').map(ficha), vistas = (q.get('v') ?? '0,90,40').split(',').map(Number), n = js.length * vistas.length, col = +(q.get('col') ?? n), fil = Math.ceil(n / col), W = AN / col, H = AL / fil, alto = 0.172;
  for (const j of js) if (j.dibujo) { const { pintada } = await import('./figura/tela'), x = pintada(j.dibujo); while (!x.image) await new Promise((k) => setTimeout(k, 50)); }
  s.intensity = 2.4; s.position.set(1.2, 3, 4); piso.visible = false; e.background = new THREE.Color(q.get('fondo') ? '#' + q.get('fondo') : '#f2f2f2'); r.setScissorTest(true);
  if (q.has('regla')) for (let y = 156; y < 190; y++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2, y % 5 ? 0.0003 : 0.0009, 0.0001), new THREE.MeshBasicMaterial({ color: y % 5 ? '#08f' : '#f00', depthTest: false, transparent: true, opacity: 0.7 })); l.position.set(0, y / 100, 0); l.renderOrder = 9; l.onBeforeRender = (_r, _s, c) => { l.quaternion.copy(c.quaternion); l.updateMatrixWorld(); }; e.add(l); }
  js.forEach((j, i) => { const f = new Figura({ ...j, altura: 1.85, ...(q.has('sin') ? { gorro: undefined, vincha: undefined, nudo: false } : {}), ...(q.has('base') ? { cara: undefined } : {}) }); e.add(f.grupo);
    for (let u = 0; u < 1; u += 1 / 120) f.actualizar({ x: 0, z: 0, vx: 0, vz: 0, frente: 1, t: 0, mira: { x: 0, y: 1.72, z: 40 }, salto: -1, animo: 'relajo' }, 1 / 120);
    const b = (f as unknown as { c: { h: Record<string, THREE.Object3D> } }).c.h.cabeza; e.updateMatrixWorld(true); const P = new THREE.Vector3(0, 1.72 - 1.61, 0).applyMatrix4(b.matrixWorld);
    vistas.forEach((g, k) => { const lejos = +(q.get('pers') ?? 0), cam = lejos ? new THREE.PerspectiveCamera((Math.atan(alto / lejos) * 360) / Math.PI, W / H, 0.1, 10) : new THREE.OrthographicCamera((-alto * W) / H, (alto * W) / H, alto, -alto, 0.1, 10), a = (g * Math.PI) / 180, m = i * vistas.length + k, X = (m % col) * W, Y = (fil - 1 - Math.floor(m / col)) * H; cam.position.set(P.x + Math.sin(a) * 3, P.y, P.z + Math.cos(a) * 3); cam.lookAt(P); r.setViewport(X, Y, W, H); r.setScissor(X, Y, W, H); r.render(e, cam); r.render(e, cam); });
    e.remove(f.grupo); });
  if (q.get('guarda')) await fetch(`http://127.0.0.1:9444/${q.get('guarda')}`, { method: 'POST', body: r.domElement.toDataURL('image/png') });
  throw new Error('listo');
}
const { NORMAL } = await import('./figura/cara');
/** &guarda=nombre: manda la foto a un recibidor local (herramientas), para compararla con la lamina. */
const guardar = async () => { const n = q.get('guarda'); if (n) await fetch(`http://127.0.0.1:9444/${n}`, { method: 'POST', body: r.domElement.toDataURL('image/png') + (document.querySelector('#malla') ? '\n' + document.querySelector('#malla')!.textContent : '') }); document.title = 'listo'; };
const cabeza = q.get('cabeza'); // ?cabeza=ids&v=0,90,40&col=n&sin&base: solo la cabeza, quieta y de frente. Con &base&malla deja la malla escrita en la pagina, para herramientas/cara.mjs
if (cabeza !== null) {
  const { JUGADORES } = await import('./juego/jugadores'), { crearCuerpo } = await import('./figura/cuerpo'), js = cabeza.split(',').map((id) => JUGADORES.find((j) => j.id === id)!), vistas = (q.get('v') ?? '0,90,40').split(',').map(Number), n = js.length * vistas.length, col = +(q.get('col') ?? n), fil = Math.ceil(n / col), W = AN / col, H = AL / fil, alto = +(q.get('alto') ?? 0.172);
  s.intensity = 2.4; s.position.set(1.2, 3, 4); piso.visible = false; e.background = new THREE.Color(q.get('fondo') ? '#' + q.get('fondo') : '#f2f2f2'); r.setScissorTest(true);
  js.forEach((j, i) => { const c = crearCuerpo({ ...j, altura: 1.85, ...(q.has('sin') ? { gorro: undefined, vincha: undefined, nudo: false } : {}), ...(q.has('base') ? { cara: { ...NORMAL, puntos: [] } } : {}) }); e.add(c.raiz, ...c.mallas); e.updateMatrixWorld(true);
    if (q.has('malla')) { const g = c.mallas[0].geometry, P = g.attributes.quieta, I = g.index!, z = g.attributes.zona, ps: number[] = [], id: number[] = [], t: number[] = [], m = new Map<number, number>(); for (let k = 0; k < I.count; k += 3) { const v = [I.getX(k), I.getX(k + 1), I.getX(k + 2)]; if (!v.every((x) => z.getX(x) === 0 && P.getY(x) > 1.53)) continue; for (const x of v) { if (!m.has(x)) { m.set(x, id.length); id.push(x); ps.push(...[P.getX(x), P.getY(x), P.getZ(x)].map((w) => +w.toFixed(5))); } t.push(m.get(x)!); } }
      const d = document.createElement('pre'); d.id = 'malla'; d.textContent = JSON.stringify({ alto, W: AN, H: AL, p: ps, t }); document.body.append(d); }
    vistas.forEach((g, k) => { const lejos = +(q.get('pers') ?? 0), cam = lejos ? new THREE.PerspectiveCamera((Math.atan(alto / lejos) * 360) / Math.PI, W / H, 0.1, 10) : new THREE.OrthographicCamera((-alto * W) / H, (alto * W) / H, alto, -alto, 0.1, 10), a = (g * Math.PI) / 180, m = i * vistas.length + k, X = (m % col) * W, Y = (fil - 1 - Math.floor(m / col)) * H; const cz = 0.02 * Math.abs(Math.sin(a)), cy = +(q.get('y') ?? 1.72); const dc = lejos ? lejos + 0.06 : 3; cam.position.set(Math.sin(a) * dc, cy, cz + Math.cos(a) * dc); cam.lookAt(0, cy, cz); r.setViewport(X, Y, W, H); r.setScissor(X, Y, W, H); r.render(e, cam); r.render(e, cam); });
    e.remove(c.raiz, ...c.mallas); });
  await guardar(); throw new Error('listo');
}
const plantel = q.get('plantel'); // ?plantel=matias,nadal&z=cara|cuerpo&a=grados&luz=: retratos con la luz del partido
if (plantel !== null) {
  const { JUGADORES } = await import('./juego/jugadores'), js = plantel ? JUGADORES.filter((j) => plantel.split(',').includes(j.id)) : JUGADORES, cara = q.get('z') === 'cara', a = (+(q.get('a') ?? 20) * Math.PI) / 180, sp = cara ? 0.42 : 0.95, w = js.length * sp;
  s.color.set('#fff1d6'); s.intensity = 4; s.castShadow = true; s.position.set(3, 5, 3.5); e.children.forEach((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) { const h = o as THREE.HemisphereLight; h.color.set('#cfe2ff'); h.groundColor.set('#7f8a58'); h.intensity = 1.7; } });
  js.forEach((j, i) => { const f = new Figura(j), k = (i - (js.length - 1) / 2) * sp, X = k * Math.cos(a), Z = -k * Math.sin(a); for (let u = 0; u < 1; u += 1 / 120) f.actualizar({ x: X, z: Z, vx: 0, vz: 0, frente: 1, t: 0, mira: { x: X, y: 1.6, z: 20 }, salto: -1, animo: q.has('lista') ? undefined : 'relajo' }, 1 / 120); if (cara) f.grupo.position.y = (1.85 - j.altura) * 0.93; e.add(f.grupo); });
  const cam = new THREE.PerspectiveCamera(12, innerWidth / innerHeight, 0.1, 100), D = Math.max(w / cam.aspect, cara ? 0.5 : 2.3) / 2 / Math.tan((6 * Math.PI) / 180), y = cara ? 1.68 : 1.0; cam.position.set(Math.sin(a) * D, y + 0.03, Math.cos(a) * D); cam.lookAt(0, y, 0); e.updateMatrixWorld(true); r.render(e, cam); r.render(e, cam);
} else { T.forEach((t, i) => {
  const f = new Figura({ altura: 1.85, zurdo: q.has('zurdo'), piel: '#d9a07c', pelo: '#3a2618', camiseta: '#f3f3ef', short: '#1d2b4a', zapatilla: '#fbfbfb', raqueta: '#c33', vincha: q.has('gorro') ? undefined : '#ffffff', gorro: q.has('gorro') ? '#fff' : undefined });
  e.add(f.grupo);
  const X = (i - (n - 1) / 2) * sep, dt = 1 / 120, L = cam0 === 'lado', t0 = ani ? 0 : corre || q.has('lista') ? -2 : GOLPES[g][0].t - 0.4;
  const [ux, uz] = [Math.sin(dirX) * corre, Math.cos(dirX) * corre];
  for (let u = t0; u <= t + 1e-6; u += dt) f.actualizar({ x: (L ? 0 : X) + ux * (u - t), z: (L ? X : 0) + uz * (u - t), vx: ux, vz: uz, frente: 1, golpe: corre || ani || q.has('lista') || (g !== 'saque' && u < GOLPES[g][0].t) || u > GOLPES[g][GOLPES[g].length - 1].t ? undefined : g, t: u, mira: { x: L ? 0 : X, y: 1, z: 20 }, salto: -1, animo: ani ?? (q.has('relajo') ? 'relajo' : undefined) }, dt);
});
const cam = new THREE.PerspectiveCamera(20, innerWidth / innerHeight, 0.1, 100), D = (n * sep) / 2 / Math.tan((10 * Math.PI) / 180) / cam.aspect;
cam.position.set(cam0 === 'lado' ? -D : 0, 1.5, cam0 === 'lado' ? 0 : cam0 === 'atras' ? -D : D);
cam.lookAt(0, 1.15, 0); e.updateMatrixWorld(true); r.render(e, cam);
}
