// Prueba de anatomía: juega partidos simulados y falla si algún golpe pone el cuerpo en una postura que una persona no puede hacer.
// Uso: npm run anatomia   |   npm run anatomia -- [minutos por partido] [carpeta src de otra versión]
import path from 'node:path'; import fs from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { armar, cargar } from './juego.mjs'; import { casos, correr, orden } from './jugar.mjs'; import { angulos, mirada, reposo } from './articula.mjs'; import { prepara, malla, posar, estiron, alDia } from './piel.mjs';

/** Al pegar: codo mínimo (180 = recto, 173 = lo más estirado que llega la figura) en casi todos los golpes (95 %) y en el peor. */
const CODO = { saque: [167, 160], smash: [162, 155], reves1: [130, 105], cortado: [130, 105], dejadaR: [125, 105], globoR: [120, 100], drive: [125, 105], cortadoDrive: [115, 95], dejadaD: [115, 95], globoD: [115, 95], reves2: [118, 95], voleaD: [102, 88], voleaR: [102, 88] };
/** De cada golpe se perdona uno (o el 2 %) lejos de la raqueta: son pelotas a las que el jugador no alcanza a llegar. Al pegar, cuánto se puede desviar la cara de la pelota (el resto lo hacen los ojos), y cuánto puede quedar la raqueta de la pelota en centímetros. */
const CARA = 40, RAQUETA = 4;
/** Durante todo el golpe: [qué es, medida, límite en grados o centímetros, porcentaje de cuadros que se acepta fuera]. */
const LIMITES = [
  ['codo demasiado doblado', (A) => -Math.min(A.brazo.codo, A.libre.codo), -36, 0.05], ['brazo de la raqueta detrás de la espalda', (A) => A.brazo.atras, 48, 0.05], ['brazo libre detrás de la espalda', (A) => A.libre.atras, 48, 0.1],
  ['muñeca quebrada', (A) => A.brazo.muneca, 55, 1], ['antebrazo retorcido', (A) => Math.abs(A.brazo.tuerce), 130, 3], ['antebrazo libre retorcido', (A) => Math.abs(A.libre.tuerce), 130, 0.2],
  ['cintura demasiado girada', (A) => Math.abs(A.tronco.gira), 74, 0.05], ['cuello demasiado girado', (A) => Math.abs(A.cuello.gira), 78, 0.05], ['cuello demasiado doblado', (A) => Math.abs(A.cuello.dobla), 50, 0.05], ['hombro salido', (A) => Math.max(A.brazo.corre, A.libre.corre), 10, 0.3]];
/** La piel: cuántas veces su largo se estira (95 % de cada zona) o se achica, y porcentaje de cuadros que se acepta fuera. Más que esto se ve como un brazo deforme. */
const PIEL = { hombro: [0.55, 5, 1], biceps: [0.75, 1.45, 1], codo: [0.43, 2.45, 1], antebrazo: [0.82, 1.65, 1] };
/** Recién pegada la pelota (entre 0,05 y 0,1 segundos) el brazo sigue estirado: codo mínimo en la mitad de los golpes. */
const SALE = { saque: 140, smash: 140, drive: 118, reves2: 112, cortado: 125 };
/** Revés a dos manos, desde 0,12 segundos antes de pegar hasta 0,05 después: cuántos centímetros se puede separar la otra mano del mango, y porcentaje de cuadros que se acepta fuera. */
const MANGO = [1.5, 5];
const aca = import.meta.filename;

if (isMainThread) {
  const min = +(process.argv[2] ?? 1), src = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, '../src')), archivo = await armar(src), t0 = Date.now();
  const mas = [['jugador2', 'jugador15', 'dura'], ['jugador9', 'jugador12', 'arcilla'], ['jugador20', 'jugador2', 'pasto'], ['jugador7', 'jugador18', 'dura'], ['jugador23', 'jugador11', 'pasto']].map(([a, b, sup]) => ({ n: 'mas', a, b, sup, semilla: 5, minutos: min }));
  const gestos = ['globo', 'dejada', 'cortado'].flatMap((g) => [['matias', 'jugador1', 'arcilla'], ['jugador2', 'jugador10', 'dura'], ['jugador11', 'jugador7', 'pasto']].map(([a, b, sup]) => ({ n: g, a, b, sup, semilla: 5, minutos: min, auto: [false, true], gestos: [g] })));
  const cola = [...casos(min), ...mas, ...gestos], G = [], F = LIMITES.map(() => ({ n: 0, peor: -999, en: '' })), E = {}; let cuadros = 0;
  await Promise.all(Array.from({ length: 5 }, () => new Promise((ok, mal) => { const w = new Worker(aca, { workerData: { archivo, src }, execArgv: ['--no-warnings'] }); w.on('error', mal); w.on('message', (m) => { if (m) { G.push(...m.G); cuadros += m.n; for (const z in m.E) (E[z] ??= []).push(...m.E[z]); m.F.forEach((f, i) => { F[i].n += f.n; if (f.peor > F[i].peor) { F[i].peor = f.peor; F[i].en = f.en; } }); } const x = cola.shift(); if (x) w.postMessage(x); else w.terminate().then(ok); }); })));
  fs.rmSync(path.dirname(archivo), { recursive: true }); const fallas = [], P = {}; for (const g of G) (P[g.g] ??= []).push(g); const q = (L, p) => L[Math.min(L.length - 1, Math.floor(p * L.length))], T = {};
  for (const [g, [casi, peor]] of Object.entries(CODO)) { const L = P[g]; if (!L) { T[g] = { golpes: 0 }; continue; }
    const c = [...L].sort((a, b) => a.codo - b.codo), m = L.map((e) => e.mira).sort((a, b) => a - b), r = [...L].sort((a, b) => a.raq - b.raq), x = c[0], y = r[r.length - 1]; T[g] = { golpes: L.length, 'codo 5 %': Math.round(q(c, 0.05).codo), 'codo peor': Math.round(x.codo), 'codo normal': Math.round(q(c, 0.5).codo), 'cara a la pelota': Math.round(q(m, 0.5)), 'raqueta cm (99 %)': +q(r, 0.99).raq.toFixed(1) };
    if (L.length >= 10 && q(c, 0.05).codo < casi) fallas.push(`${g}: pega con el codo doblado (${Math.round(q(c, 0.05).codo)}°, mínimo ${casi}°)`); if (x.codo < peor) fallas.push(`${g}: un golpe con el codo en ${Math.round(x.codo)}°, mínimo ${peor}° → ${x.en}`);
    if (q(m, 0.5) > CARA) fallas.push(`${g}: la cara no mira la pelota (${Math.round(q(m, 0.5))}°, máximo ${CARA}°)`); const lejos = L.filter((e) => e.raq > RAQUETA).length; if (lejos > Math.max(1, 0.02 * L.length)) fallas.push(`${g}: la raqueta no toca la pelota en ${lejos} de ${L.length} golpes (${y.raq.toFixed(1)} cm) → ${y.en}`); }
  console.table(T); const U = {}; LIMITES.forEach(([n, , lim, pasa], i) => { const pc = (100 * F[i].n) / cuadros; U[n] = { limite: Math.abs(lim), peor: Math.round(Math.abs(F[i].peor)), 'fuera %': +pc.toFixed(3), 'se acepta %': pasa }; if (pc > pasa) fallas.push(`${n}: ${pc.toFixed(2)} % de los cuadros fuera del límite, se acepta ${pasa} % → ${F[i].en}`); }); console.table(U);
  for (const [g, min] of Object.entries(SALE)) { const L = (E['sale ' + g] ?? []).sort((a, b) => a - b), x = q(L, 0.5); if (L.length > 9 && x < min) fallas.push(`${g}: el brazo se encoge apenas pega (${Math.round(x)}°, mínimo ${min}°)`); }
  { const L = E.mango ?? [], mal = L.filter((e) => e[0] > MANGO[0]), pc = (100 * mal.length) / (L.length || 1); console.log(`mano fuera del mango en el revés a dos manos: ${pc.toFixed(1)} % de los cuadros, se acepta ${MANGO[1]} %`); if (pc > MANGO[1]) fallas.push(`revés a dos manos: la otra mano suelta el mango en ${pc.toFixed(1)} % de los cuadros, se acepta ${MANGO[1]} % → ${mal.sort((a, b) => b[0] - a[0])[0][1]}`); }
  const V = {}; for (const [z, [corto, largo, pasa]] of Object.entries(PIEL)) { const L = E[z], mal = L.filter((e) => e[0] < corto || e[1] > largo), pc = (100 * mal.length) / L.length, lo = L.map((e) => e[0]).sort((a, b) => a - b), hi = L.map((e) => e[1]).sort((a, b) => a - b), x = mal.sort((a, b) => b[1] - a[1])[0]; V[z] = { 'más corta': +q(lo, 0.02).toFixed(2), mínimo: corto, 'más larga': +q(hi, 0.98).toFixed(2), máximo: largo, 'fuera %': +pc.toFixed(2), 'se acepta %': pasa }; if (pc > pasa) fallas.push(`la piel se deforma en ${z}: ${pc.toFixed(1)} % de los cuadros, se acepta ${pasa} % → ${x[2]}`); }
  console.table(V); if (!process.argv[3] && !alDia(src)) fallas.push('brazoDobla cambió en fisico.ts: copia el cambio en posar() de pruebas/piel.mjs y actualiza HUELLA');
  console.log(`${G.length} golpes, ${cuadros} cuadros, ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (fallas.length) { console.error(`\nFALLA: ${fallas.length}\n- ${fallas.join('\n- ')}`); process.exit(1); } console.log('\nBien: ningún golpe se sale de lo que puede hacer una persona.');
} else {
  const M = await cargar(workerData.archivo, workerData.src); reposo(M.HU); const cuerda = await prepara(M, workerData.src);
  parentPort.on('message', (o) => {
    const figs = [o.a, o.b].map((x) => { const f = new M.FG.Figura(M.ficha(x)); f.tiempo = 1; return f; }), G = [], F = LIMITES.map(() => ({ n: 0, peor: -999, en: '' })), ant = [null, null], seg = new M.THREE.Line3(), v = new M.THREE.Vector3(), pt = new M.THREE.Vector3(), ms = figs.map((f) => malla(M, f)), gs = figs.map(() => M.FI.nuevosGiros()), E = {}; let n = 0, c = 0;
    correr(M, o, (p, S, dt) => { if (S.some((s) => (s.tipo === 'turno' && s.coloca) || s.tipo === 'cambio')) { figs.forEach((f) => f.reiniciar()); ant.fill(null); }
      for (const j of [0, 1]) { const f = figs[j], O = orden(p, j), r0 = ant[j]?.r ?? f.puntaRaqueta.clone(); f.actualizar(O, dt); const r1 = f.puntaRaqueta.clone(), e = ant[j]?.e; ant[j] = { r: r1 };
        if (e) { e.raq = Math.min(e.raq, seg.set(r0, r1).closestPointToPoint(pt.copy(e.pt), true, v).distanceTo(pt) * 100); delete e.pt; G.push(e); }
        if (!O.golpe || !CODO[O.golpe] || O.t < -0.9 || O.t > 0.6) continue; const A = angulos(f, M.THREE), en = `${O.golpe} de ${[o.a, o.b][j]} en ${o.n} ${o.a} ${o.b} ${o.sup} ${o.semilla}, segundo ${p.t.toFixed(2)}`; n++;
        LIMITES.forEach(([, mide, lim], i) => { const x = mide(A); if (x > lim) F[i].n++; if (x > F[i].peor) { F[i].peor = x; F[i].en = en; } });
        if (SALE[O.golpe] && O.t >= 0.05 && O.t <= 0.1) (E['sale ' + O.golpe] ??= []).push(A.brazo.codo);
        if (O.golpe === 'reves2' && O.t > -0.12 && O.t < 0.05) { const g = f.raqueta.grupo, e = new M.THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion), w = f.fin[f.a.zurdo ? 1 : 0].clone().sub(g.position); (E.mango ??= []).push([w.addScaledVector(e, -w.dot(e)).length() * 100, en]); }
        if (O.t > -0.6 && O.t < 0.4 && c++ % 9 === 0) { const e = estiron(ms[j], posar(M, f, ms[j], gs[j], cuerda)); for (const k in e) (E[k.slice(1)] ??= []).push([e[k][0], e[k][1], en]); }
        if (!S.some((s) => s.tipo === 'golpe' && s.quien === j)) continue; const q = O.punto ?? O.mira, d = { g: O.golpe, codo: A.brazo.codo, mira: mirada(f, M.THREE, q).ang, raq: 999, en }; if (!O.punto) { d.raq = 0; G.push(d); continue; } d.pt = new M.THREE.Vector3(q.x, q.y, q.z); d.raq = seg.set(r0, r1).closestPointToPoint(d.pt, true, v).distanceTo(d.pt) * 100; ant[j].e = d; } });
    parentPort.postMessage({ G, F, n, E });
  }); parentPort.postMessage(null);
}
