// Sonidos del juego. Se cargan solos: basta dejar los archivos en src/sonido/archivos con los nombres de LEEME.md.
// Varias versiones de un mismo sonido (golpe-1, golpe-2...) se turnan para que no suene repetido.
const RUTAS = import.meta.glob('./archivos/*.{mp3,ogg,m4a,wav,webm}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const agrupar = (rutas: Record<string, string>) => { const g: Record<string, string[]> = {}; for (const [k, u] of Object.entries(rutas)) (g[k.split('/').pop()!.replace(/\.\w+$/, '').replace(/-\d+$/, '')] ??= []).push(u); return g; };
/** Primer nombre de la lista que exista: asi un sonido general sirve mientras falte el especifico. */
export const elegir = (hay: Record<string, unknown>, nombres: string[]) => nombres.find((n) => n in hay);

export class Sonido {
  private grupos = agrupar(RUTAS); private listos: Record<string, AudioBuffer[]> = {}; private ctx?: AudioContext; private sal?: GainNode; private ult: Record<string, number> = {};
  activo = true;
  get hay() { return Object.keys(this.grupos).length > 0; }
  tiene(n: string) { return n in this.grupos; }
  /** Los navegadores solo dejan sonar despues de un toque. */
  despertar() {
    if ('speechSynthesis' in globalThis) speechSynthesis.getVoices(); // las voces tardan en cargar la primera vez
    if (!this.hay) return;
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' }); this.sal = this.ctx.createGain(); this.sal.connect(this.ctx.destination);
      for (const [n, us] of Object.entries(this.grupos)) if (!n.startsWith('presentador')) for (const u of us) fetch(u).then((r) => r.arrayBuffer()).then((b) => this.ctx!.decodeAudioData(b)).then((b) => (this.listos[n] ??= []).push(b)).catch(() => console.warn('No se pudo cargar el sonido', n));
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }
  private fondo?: { g: GainNode; fs: AudioBufferSourceNode[] };
  /** Murmullo del publico: dos copias a distinta velocidad para que la vuelta no se reconozca. `vuelta` es el largo que se repite. */
  murmullo(vol: number, vuelta = 4.5) {
    const b = this.listos.murmullo?.[0]; if (!this.ctx || !this.sal || !b) return; if (!this.activo) vol = 0;
    if (!this.fondo) { if (!vol) return; const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.sal); this.fondo = { g, fs: [1, 0.87].map((v, i) => { const f = this.ctx!.createBufferSource(), p = this.ctx!.createStereoPanner(); f.buffer = b; f.loop = true; f.loopStart = 0.1; f.loopEnd = Math.min(b.duration, 0.1 + vuelta); f.playbackRate.value = v; p.pan.value = i ? 0.5 : -0.5; f.connect(p).connect(g); f.start(0, i * 1.7); return f; }) }; }
    this.fondo.g.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.5);
  }
  private esperas: ReturnType<typeof setTimeout>[] = []; private finVoz = 0; private hablando: AudioBufferSourceNode[] = [];
  callar() { this.esperas.forEach(clearTimeout); this.esperas = []; this.finVoz = 0; for (const f of this.hablando) try { f.stop(); } catch { /* ya termino */ } this.hablando = []; if ('speechSynthesis' in globalThis) speechSynthesis.cancel(); }
  /** Voz del juez: junta las grabaciones `juez-<parte>` en una frase. Si falta una, dice el texto con la voz en ingles del telefono. Sin demora interrumpe lo anterior; con demora hace fila. */
  decir(l: { partes: string[]; texto: string }, demora = 0) {
    if (!this.activo) return; if (!demora) this.callar();
    this.esperas.push(setTimeout(() => {
      const n = l.partes.map((p) => `juez-${p}`), ctx = this.ctx;
      if (n.every((x) => this.tiene(x))) {
        if (!ctx || ctx.state !== 'running' || !n.every((x) => x in this.listos)) return; let t = Math.max(ctx.currentTime + 0.02, this.finVoz + 0.25);
        for (const x of n) { const f = ctx.createBufferSource(), b = this.listos[x][0]; f.buffer = b; f.connect(this.sal!); f.start(t); t += b.duration + (x === 'juez-quiet-please' ? 0.9 : 0.1); this.hablando.push(f); }
        this.finVoz = t; return;
      }
      if (!('speechSynthesis' in globalThis)) return; const v = speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang)), u = new SpeechSynthesisUtterance(l.texto);
      u.voice = v.find((x) => /en[-_]GB/i.test(x.lang)) ?? v[0] ?? null; u.lang = u.voice?.lang ?? 'en-GB'; u.rate = 0.95; u.pitch = 0.8; speechSynthesis.speak(u);
    }, demora));
  }
  /** Ojo de halcon: un soplido que sube con la camara y, al llegar a la marca, un golpe grave y corto. Se fabrica aqui; si hay un archivo `ojo-de-halcon`, manda ese. */
  ojo(que: 'vuela' | 'marca') {
    if (!this.activo || !this.ctx || this.ctx.state !== 'running') return; if (this.tiene('ojo-de-halcon')) { if (que === 'vuela') this.tocar('ojo-de-halcon'); return; }
    const c = this.ctx, t = c.currentTime, g = c.createGain(); g.connect(this.sal!);
    if (que === 'vuela') {
      const n = c.createBuffer(1, c.sampleRate * 0.9, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const f = c.createBufferSource(), q = c.createBiquadFilter(); f.buffer = n; q.type = 'bandpass'; q.Q.value = 1.6; q.frequency.setValueAtTime(260, t); q.frequency.exponentialRampToValueAtTime(1900, t + 0.6); q.frequency.exponentialRampToValueAtTime(500, t + 0.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); f.connect(q).connect(g); f.start(t);
    } else for (const [h, v, dur] of [[70, 0.5, 0.35], [880, 0.07, 0.5], [1318, 0.05, 0.6]]) {
      const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(h, t); if (h < 100) o.frequency.exponentialRampToValueAtTime(42, t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e).connect(g); o.start(t); o.stop(t + dur + 0.02);
    }
  }
  /** Presentacion del estadio. Los archivos `presentador-*` se bajan recien aqui. Avisa cuando parte cada frase; devuelve los segundos que dura, o 0 si no se pudo. */
  async presentar(frases: string[][], alPartir: (i: number) => void, sigue: () => boolean, esperar = false): Promise<number> {
    const c = this.ctx; if (!this.activo || !c || !this.sal) return 0; const plan = frases.map((f) => f.map((x) => `presentador-${x}`).filter((x) => this.tiene(x)));
    const carga = Promise.all(plan.flat().filter((n) => !this.listos[n]).map(async (n) => { this.listos[n] = [await c.decodeAudioData(await (await fetch(this.grupos[n][0])).arrayBuffer())]; }));
    try { await Promise.race([carga, new Promise((_, no) => setTimeout(no, 3500))]); } catch { return 0; }
    if (!sigue() || c.state !== 'running') return 0; if (!esperar) this.callar(); let t = Math.max(c.currentTime + 0.25, esperar ? this.finVoz + 0.6 : 0); const t0 = c.currentTime;
    plan.forEach((f, i) => { this.esperas.push(setTimeout(() => alPartir(i), (t - t0) * 1000)); for (const n of f) { const s = c.createBufferSource(), b = this.listos[n][0]; s.buffer = b; s.connect(this.sal!); s.start(t); t += b.duration + 0.12; this.hablando.push(s); } t += 0.35; });
    this.finVoz = t; return t - t0;
  }
  /** Suena una al azar de todas las que empiezan asi. */
  alguno(inicio: string, vol = 1, lado = 0) { const l = Object.keys(this.listos).filter((n) => n.startsWith(inicio)); if (l.length) this.tocar(l[Math.floor(Math.random() * l.length)], vol, lado); }
  /** Zapatilla que resbala: roce de arena en arcilla, chirrido en dura, roce apagado en pasto. Un archivo `desliza-<cancha>` lo reemplaza. */
  resbalar(sup: string, vol: number, lado: number) {
    if (!this.activo || !this.ctx || this.ctx.state !== 'running') return; if (this.tiene(`desliza-${sup}`)) { this.tocar(`desliza-${sup}`, vol, lado); return; }
    const c = this.ctx, t = c.currentTime, dur = 0.55, n = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.7 + 0.3 * Math.sin(i * 0.013));
    const f = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), dura = sup === 'dura'; f.buffer = n; q.type = 'bandpass'; q.Q.value = dura ? 14 : 0.9; p.pan.value = Math.min(1, Math.max(-1, lado));
    q.frequency.setValueAtTime(dura ? 1500 : sup === 'pasto' ? 700 : 2300, t); q.frequency.exponentialRampToValueAtTime(dura ? 2100 : sup === 'pasto' ? 380 : 1100, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * (dura ? 0.7 : 0.32), t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); f.connect(q).connect(g).connect(p).connect(this.sal!); f.start(t);
  }
  tocar(nombres: string | string[], vol = 1, lado = 0, tono = 1) {
    if (!this.activo || !this.ctx || this.ctx.state !== 'running') return;
    const n = elegir(this.listos, [nombres].flat()); if (!n) return;
    const l = this.listos[n]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.ult[n]) i = (i + 1) % l.length; this.ult[n] = i;
    const f = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner(); f.buffer = l[i]; f.playbackRate.value = tono * (0.97 + Math.random() * 0.06); g.gain.value = Math.min(1, Math.max(0, vol)); p.pan.value = Math.min(1, Math.max(-1, lado));
    f.connect(g).connect(p).connect(this.sal!); f.start();
  }
}
