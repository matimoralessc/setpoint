import { appendFileSync } from 'node:fs';
import { it } from 'vitest';
import { jugar } from './jugar';
import { humano } from './humano';
import { PELOTEO, type Gesto, type Nivel } from '../src/juego/partido';
import type { Superficie } from '../src/sim/pelota';
// Solo para afinar: MEDIR=1 npx vitest run tests/medir
it.runIf(process.env.MEDIR)('estadisticas', { timeout: 600000 }, () => {
  {
    const [n, s] = process.env.MEDIR!.split(',') as [Nivel, Superficie], total = +(process.env.N ?? 4);
    if (process.env.AF) Object.assign(PELOTEO, JSON.parse(process.env.AF)); let pr = 0, f1 = 0, pu = 0, seg = 0; const mo: Record<string, number> = {}, la: number[] = []; let g0 = 0;
    for (let i = 0; i < total; i++) { const { p, c } = jugar(i % 2 ? 'alcaraz' : 'fritz', i % 3 ? 'nadal' : 'musetti', s, n, i * 31 + 5); pr += c.primeros; f1 += c.faltas1; pu += c.puntos; seg += c.seg; for (const k in c.motivos) mo[k] = (mo[k] ?? 0) + c.motivos[k]; la.push(...c.largos); g0 += p.marcador.ganador === 0 ? 1 : 0; }
    la.sort((a, b) => a - b);
    appendFileSync(process.env.SAL!, [process.env.AF ?? '', n, s, 'sin devolver', (la.filter((x) => x <= 2).length / la.length).toFixed(2), 'hasta 4', (la.filter((x) => x <= 4).length / la.length).toFixed(2), 'primero adentro', (1 - f1 / pr).toFixed(2), 'golpes med', la[la.length >> 1], 'prom', (la.reduce((a, b) => a + b) / la.length).toFixed(1), 'p90', la[Math.floor(la.length * 0.9)], 'min', (seg / 600).toFixed(1), Object.entries(mo).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${((v / pu) * 100).toFixed(0)}%`).join(', ')].join(' ') + '\n');
  }
});
it.runIf(process.env.HUM)('humano', { timeout: 90000 }, () => {
  if (process.env.AF) Object.assign(PELOTEO, JSON.parse(process.env.AF)); const [n, a, prep, gesto] = process.env.HUM!.split(','); let g = 0, q = 0, go = 0, ca = 0, f = 0, s = 0; const mo: Record<string, number> = {};
  for (let i = 0; i < 5; i++) { const { c } = humano(n as Nivel, a as 'media', (['arcilla', 'dura', 'pasto'] as const)[i % 3], i * 7 + 1, +prep, 0.04, (gesto || undefined) as Gesto | undefined); g += c.ganados; q += c.puntos; go += c.golpes; ca += c.calidad; f += c.faltas; s += c.saques; for (const k in c.motivosEnContra) mo[k] = (mo[k] ?? 0) + c.motivosEnContra[k]; }
  appendFileSync(process.env.SAL!, `${process.env.HUM} ${process.env.AF ?? ''} gana ${(g / q * 100).toFixed(0)}% de ${q}, calidad ${(ca / go).toFixed(2)}, faltas ${(f / s).toFixed(2)}, golpes/punto ${(go / q).toFixed(1)}, pierde por ${JSON.stringify(mo)}\n`);
});
