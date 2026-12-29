// Conexion con el otro celular: la sala, los mensajes en orden y un reloj comun para los dos.
/** Por que no se pudo entrar. */
export type Problema = 'noexiste' | 'llena' | 'lleno' | 'mal' | 'sinred';
const PING = 1000, REINTENTA = 1200;

/** Diferencia con el reloj del otro: manda la medicion mas rapida de las ultimas, que es la que menos espero en el camino. */
export class Reloj {
  private m: { v: number; d: number }[] = [];
  /** `a` salio, `b` hora del otro al recibirla, `c` volvio; en segundos. */
  medir(a: number, b: number, c: number) { this.m.push({ v: c - a, d: b - (a + c) / 2 }); if (this.m.length > 20) this.m.shift(); }
  private get mejor() { return this.m.reduce<{ v: number; d: number } | undefined>((x, y) => (!x || y.v < x.v ? y : x), undefined); }
  olvidar() { this.m.length = 0; }
  get diferencia() { return this.mejor?.d ?? 0; }
  /** Ida y vuelta tipica, en segundos. */
  get vuelta() { const v = this.m.map((x) => x.v).sort((x, y) => x - y); return v[v.length >> 1] ?? 0; }
}

/** Cada mensaje sale por los dos caminos (servidor y directo) con su numero: aca se usa el primero que llega, una vez y en orden. */
export class Orden {
  private tanda = ''; private n = 0; private sigue = 0; private de = ''; private espera = new Map<number, object>();
  /** Al juntarse se cuenta de nuevo, con otro nombre de tanda: lo viejo que venga atrasado no se confunde. */
  empezar(tanda: string) { this.tanda = tanda; this.n = 0; }
  sale(m: object) { return JSON.stringify({ e: this.tanda, i: this.n++, m }); }
  entra(x: { e: string; i: number; m: object }): object[] {
    if (x.i === 0 && x.e !== this.de) { this.de = x.e; this.sigue = 0; this.espera.clear(); }
    if (x.e !== this.de || x.i < this.sigue) return []; this.espera.set(x.i, x.m);
    const r: object[] = []; for (let m; (m = this.espera.get(this.sigue)); this.sigue++) { this.espera.delete(this.sigue); r.push(m); } return r;
  }
}

/** Camino directo de celular a celular. Sin servidores de afuera, solo resulta en el mismo wifi; si no se puede, no pasa nada: sigue el servidor. */
class Directo {
  private pc?: RTCPeerConnection; private canal?: RTCDataChannel; private antes: RTCIceCandidateInit[] = [];
  constructor(private avisa: (m: object) => void, private alAbrir: () => void, private alLlegar: (t: string) => void) {}
  get abierto() { return this.canal?.readyState === 'open'; }
  enviar(t: string) { if (this.abierto) try { this.canal!.send(t); } catch { /* ya va por el servidor */ } }
  cerrar() { this.canal?.close(); this.pc?.close(); this.pc = this.canal = undefined; this.antes = []; }
  empezar(ofrece: boolean) {
    this.cerrar(); if (typeof RTCPeerConnection === 'undefined') return; const pc = (this.pc = new RTCPeerConnection());
    const c = (this.canal = pc.createDataChannel('juego', { negotiated: true, id: 1, ordered: false }));
    c.onopen = () => { if (this.canal === c) this.alAbrir(); }; c.onmessage = (e) => { if (this.canal === c) this.alLlegar(String(e.data)); };
    pc.onicecandidate = (e) => { if (e.candidate && this.pc === pc) this.avisa({ k: 'w', c: e.candidate.toJSON() }); };
    if (ofrece) this.describir(pc);
  }
  private async describir(pc: RTCPeerConnection) { try { await pc.setLocalDescription(); if (this.pc === pc) this.avisa({ k: 'w', d: pc.localDescription }); } catch { /* sigue el servidor */ } }
  async recibir(m: { d?: RTCSessionDescriptionInit; c?: RTCIceCandidateInit }) {
    const pc = this.pc; if (!pc) return;
    try {
      if (m.d) { await pc.setRemoteDescription(m.d); if (m.d.type === 'offer') await this.describir(pc); for (const c of this.antes.splice(0)) await pc.addIceCandidate(c); }
      else if (m.c) { if (pc.remoteDescription) await pc.addIceCandidate(m.c); else this.antes.push(m.c); }
    } catch { /* sigue el servidor */ }
  }
}

export class Sala {
  codigo = ''; lado: 0 | 1 = 0; junto = false; readonly reloj = new Reloj();
  alEntrar = () => {}; /** Estan los dos conectados: la primera vez y cada vez que alguno vuelve. */ alJuntar = () => {}; alSolo = () => {}; alProblema = (_p: Problema) => {}; alMensaje = (_m: { k: string }) => {};
  private orden = new Orden(); private directo = new Directo((m) => this.enviar(m), () => this.medir(), (t) => this.reparte(t));
  /** Los celulares se hablan sin pasar por el servidor. */ get cerca() { return this.directo.abierto; }
  private ws?: WebSocket; private fin = false; private tic = 0; private intentos = 0;
  private yo = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join(''); // sin https no hay randomUUID
  constructor(private c: string) { this.abrir(); this.tic = window.setInterval(() => this.ping(), PING); }
  /** Hora comun en segundos: la del que creo la sala. */
  ahora = () => performance.now() / 1000 + (this.lado ? this.reloj.diferencia : 0);
  enviar(m: object) { if (!this.junto) return; const t = this.orden.sale(m); if (this.ws?.readyState === 1) this.ws.send(t); this.directo.enviar(t); }
  cerrar() { this.fin = true; this.junto = false; clearInterval(this.tic); this.directo.cerrar(); this.ws?.close(); }
  private ping() { this.enviar({ k: 'p', a: performance.now() / 1000 }); }
  /** Cambio el camino: las mediciones de antes ya no sirven. */ private medir() { for (let i = 0; i < 6; i++) setTimeout(() => { if (!i) this.reloj.olvidar(); this.ping(); }, 250 + i * 90); }
  private abrir() {
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/sala?c=${this.c}&yo=${this.yo}`));
    ws.onmessage = (e) => { if (this.ws === ws && !this.fin) this.llega(String(e.data)); };
    ws.onclose = () => {
      if (this.ws !== ws || this.fin) return; const antes = this.junto; this.junto = false; this.directo.cerrar(); if (antes) this.alSolo();
      if (!this.codigo && ++this.intentos > 3) { this.cerrar(); this.alProblema('sinred'); return; } setTimeout(() => { if (!this.fin) this.abrir(); }, REINTENTA);
    };
  }
  private llega(t: string) {
    if (t[0] === '!') {
      const [q, a, b] = t.slice(1).split(' ');
      if (q === 'error') { this.cerrar(); this.alProblema(a as Problema); }
      else if (q === 'sala') { this.c = this.codigo = a; this.lado = +b as 0 | 1; this.alEntrar(); }
      else if (q === 'junto') { this.junto = true; this.orden.empezar(Math.random().toString(36).slice(2, 10)); this.directo.empezar(this.lado === 0); for (let i = 0; i < 6; i++) setTimeout(() => this.ping(), i * 90); this.alJuntar(); }
      else if (q === 'solo') { this.junto = false; this.directo.cerrar(); this.alSolo(); }
      return;
    }
    this.reparte(t);
  }
  private reparte(t: string) {
    let x: { e: string; i: number; m: object }; try { x = JSON.parse(t); } catch { return; }
    if (this.fin || !this.junto) return; for (const m of this.orden.entra(x)) this.usar(m as { k: string; a: number; b: number });
  }
  private usar(m: { k: string; a: number; b: number }) {
    if (m.k === 'w') this.directo.recibir(m as object); else if (m.k === 'p') this.enviar({ k: 'q', a: m.a, b: performance.now() / 1000 }); else if (m.k === 'q') this.reloj.medir(m.a, m.b, performance.now() / 1000); else this.alMensaje(m);
  }
}
