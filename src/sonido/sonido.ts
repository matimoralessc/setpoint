import type { Nota, Partido } from '../juego/partido';
import { importante, type Lado, type Motivo } from '../sim/arbitro';
import type { Golpe, Sala, Tomas } from './fabrica';
import { arranque, dado, nivel, type Onda } from './onda';
import Taller from './taller?worker';
import { clima, reaccion } from './tribuna';

const RUTAS = import.meta.glob(['./archivos/*.{mp3,ogg,m4a,wav,webm}', '!./archivos/arbitro-*', '!./archivos/publico-gasp-2.*'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const agrupar = (rutas: Record<string, string>) => { const g: Record<string, string[]> = {}; for (const [k, u] of Object.entries(rutas)) (g[k.split('/').pop()!.replace(/\.\w+$/, '').replace(/-\d+$/, '')] ??= []).push(u); return g; };
export const elegir = (hay: Record<string, unknown>, nombres: string[]) => nombres.find((n) => n in hay);

type Bus = 'juego' | 'voz' | 'gente';
interface Toma { b: AudioBuffer; g: number; de: number; a: number }
interface Voz { f: AudioBufferSourceNode; g: GainNode; fin: number; peso: number; gente: boolean }
interface Modo { lado?: number; tono?: number; tras?: number; dura?: number; eco?: number; baja?: number; peso?: number }
const METAS: [string, number, Bus, number][] = [['juez', -19, 'voz', 0.3], ['linea', -19, 'voz', 0.25], ['presentador', -17, 'voz', 0.45], ['ojo', -21, 'voz', 0.1], ['quejido', -17, 'juego', 0.12], ['grito', -20, 'gente', 0.4], ['aplauso', -17, 'gente', 0.1], ['ovacion', -14, 'gente', 0.1], ['publico', -17, 'gente', 0.2], ['murmullo', -22, 'gente', 0.1], ['paso', -23, 'juego', 0.05], ['', -22, 'juego', 0.12]];
const meta = (n: string) => METAS.find(([x]) => n.startsWith(x))!;
const CORTES: Record<string, [number, number]> = { 'publico-ooh': [1.22, 3.7], 'publico-gasp': [0.2, 1.6], 'publico-risas': [0.05, 2.25], 'ovacion-final': [1.45, 9.95], 'aplauso-corto': [0.35, 3.15], 'aplauso-largo': [0.35, 7.9], 'murmullo-a-silencio': [3.28, 5] };
const VOL: Record<Golpe, number> = { fuerte: 1, suave: 1, efecto: 1, cortado: 0.85, volea: 1, saque: 0.95, remate: 0.85, toque: 0.7 }, PISO: Record<string, [paso: number, freno: number, desliza: number]> = { arcilla: [0.2, 0.28, 0.25], dura: [0.21, 0.18, 0.19], pasto: [0.21, 0.28, 0.24] }, SUENA_SALA: Record<Sala, number> = { patio: 0.6, club: 1.15, estadio: 0.9, techado: 1.25 };
const MATERIA = /^(golpe|marco|bote|paso|murmullo$|ovacion)/, NOTAS = [0, 2, 4, 7, 9];
const rampa = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lim = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class Sonido {
  private grupos = agrupar(RUTAS); private tomas: Record<string, Toma[]> = {}; private ctx?: AudioContext; private sal!: GainNode; private bus!: Record<Bus, GainNode>; private sala!: ConvolverNode; private vuelta!: GainNode; private voces: Voz[] = []; private ult: Record<string, number> = {}; private si = true; private tope = 12; private lugar: { sala: Sala; gente: number } = { sala: 'club', gente: 0 };
  readonly azar = dado(Date.now());
  get hay() { return Object.keys(this.grupos).length > 0; }
  tiene(n: string) { return n in this.grupos; }
  get activo() { return this.si; }
  set activo(si: boolean) {
    if (si === this.si) return; this.si = si; const c = this.ctx; if (si) { this.despertar(); if (this.ctx) this.sal.gain.setTargetAtTime(1 / 3, this.ctx.currentTime, 0.05); return; }
    this.callar(); if (!c) return; this.sal.gain.setTargetAtTime(0, c.currentTime, 0.012); this.tribuna(undefined, false); setTimeout(() => { if (this.si) return; for (const v of this.voces) try { v.f.stop(); } catch { } this.voces = []; void c.suspend().catch(() => {}); }, 90);
  }
  despertar() { if (!this.si || !this.hay) return; if (!this.ctx) this.abrir(); const c = this.ctx!; if (c.state !== 'running' && c.state !== 'closed' && !document.hidden) void c.resume().catch(() => {}); }
  private abrir() {
    if ('speechSynthesis' in globalThis) speechSynthesis.getVoices();
    const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' })), gana = (v: number, a: AudioNode) => { const n = c.createGain(); n.gain.value = v; n.connect(a); return n; }, techo = c.createWaveShaper(), curva = new Float32Array(4097), limpia = c.createBiquadFilter(), junta = c.createDynamicsCompressor();
    curva.forEach((_, i) => { const x = (i / 2048 - 1) * 3, a = Math.abs(x); curva[i] = Math.sign(x) * (a < 0.72 ? a : 0.72 + 0.24 * Math.tanh((a - 0.72) / 0.24)); }); techo.curve = curva; techo.connect(c.destination); this.sal = gana(1 / 3, techo);
    limpia.type = 'highpass'; limpia.frequency.value = 190; limpia.connect(this.sal); junta.threshold.value = -20; junta.knee.value = 10; junta.ratio.value = 3; junta.attack.value = 0.01; junta.release.value = 0.25; junta.connect(gana(0.42, this.sal));
    this.sala = c.createConvolver(); this.sala.normalize = false; this.sala.channelCount = 1; this.sala.channelCountMode = 'explicit'; this.vuelta = gana(0.8, this.sal); this.sala.connect(this.vuelta); this.bus = { juego: gana(1, this.sal), voz: gana(1, limpia), gente: gana(1, junta) };
    document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend().catch(() => {}); else this.despertar(); });
    const carga = Object.entries(this.grupos).filter(([n]) => !n.startsWith('presentador')).map(([n, us]) => [n, Promise.all(us.map((u, i) => this.traer(n, u, i)))] as const); void Promise.all(carga.filter(([n]) => MATERIA.test(n)).map(([, p]) => p)).then(() => this.fabricar(c));
  }
  private async traer(n: string, u: string, i = 0) {
    try {
      const c = this.ctx!, b = await c.decodeAudioData(await (await fetch(u)).arrayBuffer()), x = b.getChannelData(0), k = CORTES[n], fs = b.sampleRate, de = k ? k[0] : Math.max(0, arranque(x, fs, 0.06) / fs - 0.002);
      (this.tomas[n] ??= [])[i] = { b, de, a: Math.min(b.duration, k ? k[1] : 99), g: 10 ** ((meta(n)[1] - nivel(k ? x.subarray(k[0] * fs, k[1] * fs) : x, fs)) / 20) };
    } catch { console.warn('No se pudo cargar el sonido', n); }
  }
  private fabricar(c: AudioContext) {
    const tomas: Tomas = {}; for (const n of Object.keys(this.tomas)) if (MATERIA.test(n)) tomas[n] = this.tomas[n].filter(Boolean).map((t) => t.b.getChannelData(0).slice()); let w: Worker; try { w = new Taller(); } catch { return; }
    w.onerror = () => w.terminate(); w.onmessage = ({ data }: MessageEvent<[string, Onda[]] | undefined>) => { if (!data) { w.terminate(); return; } const [n, x] = data, b = c.createBuffer(x.length, x[0].length, c.sampleRate); x.forEach((d, i) => b.copyToChannel(d, i)); (this.tomas[n] ??= []).push({ b, g: 1, de: 0, a: b.duration }); if (n.startsWith('eco-')) this.ambientar(); }; w.postMessage({ fs: c.sampleRate, tomas });
  }
  simple(si: boolean) { this.tope = si ? 8 : 12; if (this.ctx) this.ambientar(); }
  sede(sala: Sala, gente: number) { this.lugar = { sala, gente }; this.racha = 0; if (this.ctx) this.ambientar(); }
  private ambientar() { const { sala, gente } = this.lugar, b = this.tomas[`eco-${this.tope < 10 ? 'corto' : sala}`]?.[0]?.b; if (!b) return; if (this.sala.buffer !== b) this.sala.buffer = b; this.vuelta.gain.setTargetAtTime(SUENA_SALA[sala] * (1.15 - 0.3 * gente), this.ctx!.currentTime, 0.1); }

  private una(n: string): Toma | undefined { const l = this.tomas[n]?.filter(Boolean); if (!l?.length) return; let i = Math.floor(this.azar() * l.length); if (l.length > 1 && i === this.ult[n]) i = (i + 1) % l.length; this.ult[n] = i; return l[i]; }
  private apagar(v: Voz, seg: number) { const t = this.ctx!.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, seg / 4); try { v.f.stop(t + seg * 1.3); } catch { } v.fin = Math.min(v.fin, t + seg); v.peso = -1; }
  private suena(x: Toma | undefined, bus: Bus, vol: number, m: Modo = {}) {
    const c = this.ctx; if (!x || !this.si || !c || c.state !== 'running' || vol < 0.003) return; const ya = c.currentTime, t = ya + (m.tras ?? 0), r = m.tono ?? 1, peso = m.peso ?? 1, largo = (x.a - x.de) / r, d = Math.min(m.dura ?? 99, largo);
    this.voces = this.voces.filter((v) => v.fin > ya); const viven = this.voces.filter((v) => v.peso >= 0); if (viven.length >= this.tope) { const v = viven.reduce((a, b) => (b.peso < a.peso || (b.peso === a.peso && b.fin < a.fin) ? b : a)); if (v.peso > peso) return; this.apagar(v, 0.02); }
    const f = c.createBufferSource(), g = c.createGain(), G = vol * x.g; f.buffer = x.b; f.playbackRate.value = r; if (bus === 'gente') { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(G, t + 0.06); } else g.gain.value = G; let n: AudioNode = f; if (m.baja && m.baja < 9000) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = m.baja; q.Q.value = 0.5; n = n.connect(q); } n = n.connect(g);
    if (m.lado) { const p = c.createStereoPanner(); p.pan.value = lim(m.lado, -1, 1) * 0.8; n = n.connect(p); } n.connect(this.bus[bus]); if (m.eco) { const e = c.createGain(); e.gain.value = m.eco; n.connect(e).connect(this.sala); }
    if (d < largo || x.a < x.b.duration - 0.01) { const cae = Math.min(0.9, d * 0.4); g.gain.setValueAtTime(G, t + d - cae); g.gain.linearRampToValueAtTime(0, t + d); } f.start(t, x.de); f.stop(t + d + 0.01); this.voces.push({ f, g, fin: t + d, peso, gente: bus === 'gente' });
  }
  private agacha(a: number, dura: number, vuelve: number, t = this.ctx!.currentTime) { const g = this.bus.gente.gain; g.cancelScheduledValues(t); g.setTargetAtTime(a, t, 0.03); g.setTargetAtTime(1, t + dura, vuelve); }
  tocar(nombres: string | string[], vol = 1, lado = 0, tono = 1, dura?: number) { const n = elegir(this.tomas, [nombres].flat()); if (!n) return; const [, , bus, eco] = meta(n); this.suena(this.una(n), bus, vol, { lado, tono: tono * (0.97 + this.azar() * 0.06), eco, dura, peso: bus === 'voz' ? 9 : bus === 'gente' ? 3 : 4 }); if (bus === 'voz' && this.ctx && this.si) this.agacha(0.6, 0.5, 0.3); }
  alguno(inicio: string, vol = 1, lado = 0) { const l = Object.keys(this.tomas).filter((n) => n.startsWith(inicio)); if (l.length) this.tocar(l[Math.floor(this.azar() * l.length)], vol, lado); }

  golpe(h: { quien: Lado; saque: boolean; fuerza: number; calidad: number }, g: string, giro: number, lado: number) {
    const c = this.ctx; if (!c || !this.si) return; const yo = h.quien === 0, f = rampa(0.5, 0.98, h.fuerza), bien = rampa(0.4, 0.92, h.calidad), azul = yo && c.currentTime - this.tAzul < 0.12, t: Golpe = h.saque ? 'saque' : g === 'smash' ? 'remate' : g.startsWith('volea') ? 'volea' : /^(dejada|globo)/.test(g) ? 'toque' : g.startsWith('cortado') ? 'cortado' : f > 0.55 ? 'fuerte' : 'suave';
    if (!this.tomas[`g-${t}`]) { this.tocar(h.calidad < 0.3 ? 'marco-raqueta' : f > 0.5 ? 'golpe-fuerte' : t === 'cortado' || t === 'toque' ? 'golpe-cortado' : 'golpe', (yo ? 1 : 0.55) * (0.5 + 0.5 * f), lado); return; }
    const vol = (yo ? 1 : 0.5) * (0.5 + 0.5 * f) * (0.5 + 0.5 * bien) * (azul ? 1.1 : 0.92 + 0.12 * this.azar()), m: Modo = { lado, tono: (yo ? 1 : 0.955) * (0.97 + 0.06 * this.azar()), baja: (1700 + 11000 * f * f) * (0.3 + 0.7 * bien) * (yo ? 1 : 0.6), eco: (yo ? 0.2 : 0.36) * (t === 'saque' || t === 'remate' ? 1.5 : 1), peso: 9 }, roce = t === 'fuerte' || t === 'suave' ? rampa(255, 430, giro) : 0;
    if (roce < 0.92) this.suena(this.una(`g-${t}`), 'juego', vol * VOL[t] * (1 - 0.55 * roce), m); if (roce > 0.08) this.suena(this.una('g-efecto'), 'juego', vol * VOL.efecto * roce, { ...m, baja: undefined });
    if (bien < 0.75) this.suena(this.una('g-marco'), 'juego', (yo ? 1 : 0.45) * (1 - bien) * 0.46, { lado, tono: 0.92 + 0.16 * this.azar(), eco: 0.1, peso: 7 }); if (azul || (yo && bien > 0.95 && f > 0.6)) this.suena(this.una('g-cuerda'), 'juego', azul ? 0.34 : 0.09, { lado, eco: 0.2, peso: 5 }); this.agacha(0.7, 0.07, 0.16);
  }
  private racha = 0; private tAzul = -9; private antes = ''; private igual = 0;
  momento(nota: Nota, lejos: boolean) {
    const falla = nota === 'temprano' || nota === 'tarde', clavo = !lejos && (nota === 'perfecto' || nota === 'justo'); this.racha = falla ? 0 : this.racha + +clavo; if (nota === 'perfecto') this.tAzul = this.ctx?.currentTime ?? -9; if (!falla && !clavo) return;
    this.igual = nota === this.antes ? this.igual + 1 : 0; this.antes = nota; const cansa = nota === 'perfecto' ? 1 : 0.84 ** Math.min(4, this.igual); this.suena(this.una(`aviso-${nota}`), 'juego', { perfecto: 0.27, justo: 0.23, temprano: 0.21, tarde: 0.24 }[nota as 'justo'] * cansa, { tono: clavo ? 2 ** (NOTAS[Math.min(4, this.racha - 1)] / 12) : 1, tras: { perfecto: 0.035, justo: 0.035, temprano: 0.045, tarde: 0.07 }[nota as 'justo'], peso: 8 });
  }
  bote(sup: string, fuerza: number, cerca: boolean, lado: number) { const k = Math.min(1, fuerza / 9), x = this.una(`b-${sup}`), vol = (cerca ? 0.52 : 0.28) * (0.25 + 0.75 * k); if (!x) { this.tocar([`bote-${sup}`, 'bote-arcilla'], vol, lado); return; } this.suena(x, 'juego', vol, { lado, tono: 0.95 + 0.1 * this.azar(), baja: (1300 + 9000 * k) * (cerca ? 1 : 0.5), eco: cerca ? 0.07 : 0.14, peso: 5 }); }
  red(cinta: boolean, fuerza: number, lado: number) { this.tocar(cinta ? ['cinta-red', 'red'] : 'red', lim(0.04 + fuerza / 24, 0, 1), lado); }
  private pisa = [{ v: 0, t: -9 }, { v: 0, t: -9 }];
  pisar(i: number, sup: string, v: number, lado: number) {
    const c = this.ctx; if (!c || !this.si) return; const q = this.pisa[i], frena = c.currentTime - q.t < 0.9 ? q.v - v : 0, lejos = i ? 0.38 : 1, [paso, freno] = PISO[sup] ?? PISO.dura, x = this.una(`p-${sup}`); q.v = v; q.t = c.currentTime;
    if (x) this.suena(x, 'juego', paso * lejos * (0.4 + 0.6 * Math.min(1, v / 5)), { lado, tono: 0.92 + 0.16 * this.azar(), eco: 0.04, peso: 0 }); else this.tocar('paso-arcilla', 0.2 * lejos, lado); if (frena > 1.1 && this.azar() < 0.35 + 0.3 * frena) this.suena(this.una(`r-${sup}`), 'juego', freno * lejos * lim(0.35 + frena * 0.2, 0, 1), { lado, tono: 0.9 + 0.2 * this.azar(), eco: 0.06, peso: 1 });
  }
  resbalar(sup: string, i: number, lado: number) { this.suena(this.una(`f-${sup}`), 'juego', (PISO[sup] ?? PISO.dura)[2] * (i ? 0.4 : 1), { lado, tono: 0.92 + 0.16 * this.azar(), eco: 0.08, peso: 2 }); }

  private fondo?: { g: GainNode[]; fs: AudioBufferSourceNode[] }; private fase = ''; private desde = 0; private tic = 0; private toques = 0; private ante = { games: 0, sets: 0, saca: 0 as Lado, tb: false, clave: false };
  tribuna(p: Partido | undefined, animada: boolean) {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    if (!p || !this.si) { if (this.fondo) { const { g, fs } = this.fondo; this.fondo = undefined; g.forEach((x) => x.gain.setTargetAtTime(0, t, 0.12)); fs.forEach((f) => f.stop(t + 0.8)); } if (this.fase) for (const v of this.voces) if (v.gente && v.peso >= 0) this.apagar(v, 0.4); this.fase = ''; return; }
    if (p.fase !== this.fase) { this.fase = p.fase; this.desde = t; const m = p.marcador; if (p.fase === 'previo') this.ante = { games: m.games[0] + m.games[1], sets: m.cerrados.length, saca: p.sacador, tb: m.tiebreak, clave: !!importante(m) }; if (p.fase === 'saque') for (const v of this.voces) if (v.gente && v.peso >= 0) this.apagar(v, 0.7); }
    if (p.golpes !== this.toques) { const g = (this.toques = p.golpes); if (p.fase === 'juego' && g > 8 && this.azar() < 0.4) this.tocar('publico-gasp', lim(0.12 + 0.025 * (g - 8), 0, 0.3), this.azar() * 1.6 - 0.8, 0.95 + 0.2 * this.azar(), 1.1); }
    if (t < this.tic) return; this.tic = t + 0.1; const a = this.tomas.calma?.[0] ?? this.tomas.murmullo?.[0], b = this.tomas.ansias?.[0]; if (!a || c.state !== 'running') return;
    if (!this.fondo || (b && this.fondo.g.length < 2)) { const g = this.fondo?.g ?? [], fs = this.fondo?.fs ?? []; for (const x of g.length ? [b!] : b ? [a, b] : [a]) { const n = c.createGain(); n.gain.value = 0; n.connect(this.bus.gente); g.push(n); for (const [r, l] of [[1, -0.6], [0.91, 0.6]]) { const f = c.createBufferSource(), q = c.createStereoPanner(); f.buffer = x.b; f.loop = true; f.playbackRate.value = r; q.pan.value = l; f.connect(q).connect(n); f.start(t, l > 0 ? x.b.duration * 0.45 : 0); fs.push(f); } } this.fondo = { g, fs }; }
    const k = clima(animada ? { fase: 'pausa', golpes: 0, tension: 0, clave: false, desde: 0 } : { fase: p.fase, golpes: p.golpes, tension: p.tension, clave: this.ante.clave, desde: t - this.desde }), lleno = this.lugar.gente ? (0.35 + 0.65 * this.lugar.gente) * (p.segundo ? 0.55 : 1) : 0; this.fondo.g[0].gain.setTargetAtTime(0.125 * k.calma * lleno, t, k.tarda); this.fondo.g[1]?.gain.setTargetAtTime(0.13 * k.ansias * lleno, t, k.tarda);
  }
  punto(p: Partido, motivo: Motivo, para: Lado) {
    const c = this.ctx, m = p.marcador, a = this.ante, set = m.cerrados.length > a.sets, juego = set || m.games[0] + m.games[1] !== a.games, fin = m.ganador !== undefined, lleno = 0.35 + 0.65 * this.lugar.gente; if (!c) return;
    for (const { n, vol, tras, dura, tono, baja } of reaccion({ motivo, golpes: p.golpes, clave: a.clave, gane: para === 0, quiebre: juego && !a.tb && para !== a.saca, set, fin }, this.azar)) this.suena(this.una(n), 'gente', vol * lleno, { tras, dura, tono, baja, eco: 0.12, peso: fin ? 6 : 3 });
  }

  private esperas: ReturnType<typeof setTimeout>[] = []; private finVoz = 0; private hablando: AudioBufferSourceNode[] = [];
  callar() { this.esperas.forEach(clearTimeout); this.esperas = []; this.finVoz = 0; for (const f of this.hablando) try { f.stop(); } catch { } this.hablando = []; if ('speechSynthesis' in globalThis) speechSynthesis.cancel(); }
  private habla(n: string, t: number) { const c = this.ctx!, x = this.tomas[n][0], f = c.createBufferSource(), g = c.createGain(), e = c.createGain(), d = x.b.duration - x.de; f.buffer = x.b; g.gain.value = x.g; e.gain.value = meta(n)[3]; f.connect(g).connect(this.bus.voz); g.connect(e).connect(this.sala); f.start(t, x.de); this.hablando.push(f); this.agacha(0.55, d, 0.3, t); return d; }
  decir(l: { partes: string[]; texto: string }, demora = 0) {
    if (!this.si) return; if (!demora) this.callar();
    this.esperas.push(setTimeout(() => {
      const n = l.partes.map((p) => `juez-${p}`).filter((x) => !x.startsWith('juez-nombre-') || this.tiene(x)), ctx = this.ctx;
      if (n.every((x) => this.tiene(x))) {
        if (!ctx || ctx.state !== 'running' || !n.every((x) => this.tomas[x]?.[0])) return; let t = Math.max(ctx.currentTime + 0.02, this.finVoz + 0.25);
        for (const x of n) t += this.habla(x, t) + (x === 'juez-quiet-please' ? 0.9 : 0.1); this.finVoz = t; return;
      }
      if (!('speechSynthesis' in globalThis)) return; const v = speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang)), u = new SpeechSynthesisUtterance(l.texto);
      u.voice = v.find((x) => /en[-_]GB/i.test(x.lang)) ?? v[0] ?? null; u.lang = u.voice?.lang ?? 'en-GB'; u.rate = 0.95; u.pitch = 0.8; u.volume = 0.6; speechSynthesis.speak(u);
    }, demora));
  }
  ojo(que: 'vuela' | 'marca') { if (que === 'vuela') this.tocar('ojo-de-halcon'); }
  async presentar(frases: string[][], alPartir: (i: number) => void, sigue: () => boolean, esperar = false): Promise<number> {
    const c = this.ctx; if (!this.si || !c) return 0; const plan = frases.map((f) => f.map((x) => `presentador-${x}`).filter((x) => this.tiene(x)));
    const carga = Promise.all(plan.flat().filter((n) => !this.tomas[n]).map((n) => this.traer(n, this.grupos[n][0])));
    try { await Promise.race([carga, new Promise((_, no) => setTimeout(no, 3500))]); } catch { return 0; }
    if (!sigue() || !this.si || c.state !== 'running' || !plan.flat().every((n) => this.tomas[n]?.[0])) return 0; if (!esperar) this.callar(); let t = Math.max(c.currentTime + 0.25, esperar ? this.finVoz + 0.6 : 0); const t0 = c.currentTime;
    plan.forEach((f, i) => { this.esperas.push(setTimeout(() => alPartir(i), (t - t0) * 1000)); for (const n of f) t += this.habla(n, t) + 0.12; if (this.lugar.gente && f.some((n) => n.includes('jugador-'))) this.esperas.push(setTimeout(() => this.tocar('aplauso-corto', 0.45, 0, 1, 2.6), (t - t0 - 0.35) * 1000)); t += 0.35; });
    this.finVoz = t; return t - t0;
  }
}
