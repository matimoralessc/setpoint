// Lo que cada equipo va aprendiendo de ti durante el partido. El rival lo usa para esperarte y buscarte; tu equipo te lo dice al cambiar de lado.
import type { Lado } from '../sim/arbitro';
import type { Stats } from './stats';

/** `saque`: segundos que gana (o pierde) el que resta cuando adivina hacia donde sacas. `busca`: cuanto mas te tira al golpe que mas fallas. `uno`: cuanto mas ataca su primer tiro despues de sacar. */
export const LECTURA = { saque: 0.1, olvida: 0.3, busca: 1.1, uno: 0.4, arma: 0.6 };
type Golpe = 'derecha' | 'reves';
export class Lectura {
  /** Hacia donde sacas en cada cuadro: -1 siempre a la T, 1 siempre abierto. */ private habito: [number, number] = [0, 0];
  private mios: [number[], number[]] = [[], []]; private suyos: number[] = [];
  private golpes = { derecha: [0, 0], reves: [0, 0] }; private dichos: string[] = [];
  /** Sacaste. Devuelve cuanto lo esperaba el otro, de -1 (sorpresa) a 1 (cantado). */
  saco(cuadro: 0 | 1, abierto: number) {
    const d = Math.max(-1, Math.min(1, abierto)), h = this.habito[cuadro], r = h * d; this.habito[cuadro] += (d - h) * LECTURA.olvida; this.mios[cuadro].push(d); return r;
  }
  /** Te sacaron: si la pelota fue a tu reves (1) o a tu derecha (-1). */
  resto(alReves: number) { this.suyos.push(alReves); }
  pego(g: Golpe) { this.golpes[g][1]++; }
  fallo(g: Golpe) { this.golpes[g][0]++; }
  /** Que golpe tuyo falla mas: de 0 a 1 si es el reves, negativo si es la derecha. Con pocos golpes todavia no sabe nada. */
  debil() {
    const { derecha: d, reves: r } = this.golpes, t = (x: number[]) => (x[0] + 1.5) / (x[1] + 12); // parte suponiendo lo mismo de los dos
    return Math.max(-1, Math.min(1, (t(r) - t(d)) * 7)) * Math.min(1, (d[1] + r[1]) / 30);
  }
  /** Una frase para el cambio de lado, solo si los numeros dicen algo. No repite la misma idea dos veces seguidas. */
  consejo(s: [Stats, Stats], yo: Lado = 0): string | undefined {
    const o: [string, number, string][] = [], m = s[yo], el = s[yo ? 0 : 1], v = this.debil(), { derecha: d, reves: r } = this.golpes;
    for (const c of [0, 1] as const) { const u = this.mios[c].slice(-6), a = u.filter((x) => x > 0.25).length, t = u.filter((x) => x < -0.25).length; if (u.length >= 5 && Math.max(a, t) >= u.length - 1) o.push([`saque${c}`, 0.9, `Desde la ${c ? 'izquierda' : 'derecha'} siempre sacas ${a > t ? 'abierto' : 'a la T'}. Ya te espera ahí: cámbiale.`]); }
    if (v > 0.35) o.push(['reves', 0.5 + v, `Te busca el revés: ${r[0]} ${r[0] === 1 ? 'error' : 'errores'} por ese lado. Cúbrelo con la derecha.`]); if (v < -0.35) o.push(['derecha', 0.5 - v, `Te busca la derecha: ${d[0]} ${d[0] === 1 ? 'error' : 'errores'} por ahí. Dale más altura.`]);
    const u = this.suyos.slice(-9), n = u.filter((x) => x > 0).length; if (u.length >= 7) { if (n >= u.length - 2) o.push(['resto', 0.8, `Te saca al revés ${n} de ${u.length} veces. Párate un paso hacia allá.`]); else if (n <= 2) o.push(['resto', 0.8, `Te saca a la derecha ${u.length - n} de ${u.length} veces. Espérala ahí.`]); }
    const largos = m.largos + el.largos, cortos = m.cortos + el.cortos;
    if (largos >= 5) { const k = m.largos / largos; if (k < 0.36) o.push(['largos', 0.75, `Perdiste ${el.largos} de ${largos} peloteos largos. Ataca antes o sube a la red.`]); else if (k > 0.64) o.push(['largos', 0.6, `Ganas los peloteos largos: ${m.largos} de ${largos}. Ten paciencia y muévelo.`]); }
    if (cortos >= 10 && m.cortos / cortos < 0.4) o.push(['cortos', 0.65, `Pierdes los puntos cortos. Asegura el primer saque y el resto al centro.`]);
    if (m.saques >= 14 && m.primeros / m.saques < 0.48) o.push(['primero', 0.85, `Entra solo el ${Math.round((m.primeros / m.saques) * 100)} % de tu primer saque. Sácale un poco de fuerza.`]);
    const x = o.filter((q) => !this.dichos.slice(-2).includes(q[0])).sort((a, b) => b[1] - a[1])[0]; if (x) this.dichos.push(x[0]); return x?.[2];
  }
}
