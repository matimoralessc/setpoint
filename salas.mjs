// Salas para jugar en línea: junta a dos teléfonos con un código de 4 letras y le pasa a cada uno lo que manda el otro. No guarda nada.
import { createHash, randomInt } from 'node:crypto';
const LETRAS = 'ABCDEFGHJKLMNPQRTUVWXY', MAX = 300, VACIA = 180e3, LARGO = 4096, POR_SEGUNDO = 200, CALLADO = 30e3, PRUEBAS = 20, CONEXIONES = 20;
/** Desde dónde se puede entrar, además de la misma dirección del servidor: la app de Android y la de iPhone. */
const APPS = new Set(['https://appassets.androidplatform.net', 'setpoint://localhost']);
const salas = new Map(), gente = new Map();

function trama(tipo, datos) {
  const n = datos.length, c = n < 126 ? Buffer.from([0x80 | tipo, n]) : Buffer.from([0x80 | tipo, 126, n >> 8, n & 255]);
  return Buffer.concat([c, datos]);
}

/** Un teléfono conectado. Lee y escribe mensajes de WebSocket, que es lo único que hace falta para esto. */
class Linea {
  vivo = true; visto = Date.now(); n = 0; t = 0; alTexto = () => {}; alCerrar = () => {}; resto = Buffer.alloc(0); partes = [];
  constructor(s) { this.s = s; s.setNoDelay(true); s.setTimeout(0); s.on('data', (d) => this.llega(d)); s.on('close', () => this.fin()); s.on('end', () => this.cerrar()); s.on('error', () => this.fin()); }
  enviar(t) { if (this.vivo && this.s.writableLength < 262144) this.s.write(trama(1, Buffer.from(t))); }
  ping() { if (this.vivo) this.s.write(trama(9, Buffer.alloc(0))); }
  cerrar(codigo = 1000) { if (this.vivo) { this.s.end(trama(8, Buffer.from([codigo >> 8, codigo & 255]))); setTimeout(() => this.s.destroy(), 2000).unref(); this.fin(); } }
  fin() { if (!this.vivo) return; this.vivo = false; this.alCerrar(); }
  llega(d) {
    if (!this.vivo) return; this.visto = Date.now(); let b = this.resto.length ? Buffer.concat([this.resto, d]) : d;
    while (b.length >= 2) {
      const fin = b[0] & 0x80, tipo = b[0] & 15; let n = b[1] & 127, i = 2; if (!(b[1] & 0x80) || n === 127 || b[0] & 0x70) return this.cerrar(1002);
      if (n === 126) { if (b.length < 4) break; n = b.readUInt16BE(2); i = 4; } if (n > LARGO) return this.cerrar(1009); if (b.length < i + 4 + n) break;
      const clave = b.subarray(i, i + 4), datos = Buffer.from(b.subarray(i + 4, i + 4 + n)); for (let k = 0; k < n; k++) datos[k] ^= clave[k & 3]; b = b.subarray(i + 4 + n);
      if (tipo === 8) return this.cerrar(); if (tipo === 9) { this.s.write(trama(10, datos)); continue; } if (tipo === 10) continue; if (tipo > 1) return this.cerrar(1003);
      this.partes.push(datos); if (this.partes.reduce((x, y) => x + y.length, 0) > LARGO) return this.cerrar(1009); if (fin) { const t = Buffer.concat(this.partes).toString(); this.partes = []; this.alTexto(t); if (!this.vivo) return; }
    }
    this.resto = Buffer.from(b);
  }
}

const codigo = () => { let c; do c = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(c)); return c; };
function lugar(c, yo) {
  if (!/^[\w-]{12,40}$/.test(yo)) return 'mal';
  if (c === 'nueva') { if (salas.size >= MAX) return 'lleno'; c = codigo(); salas.set(c, { yo: [yo, ''], en: [undefined, undefined], t: Date.now() }); return { c, lado: 0 }; }
  const s = salas.get(c); if (!s) return 'noexiste'; const i = s.yo.indexOf(yo); if (i >= 0) return { c, lado: i }; if (s.yo[1]) return 'llena'; s.yo[1] = yo; return { c, lado: 1 };
}

function sentar(l, c, lado) {
  const s = salas.get(c), antes = s.en[lado]; s.en[lado] = l; antes?.cerrar(); const otro = s.en[1 - lado];
  l.alTexto = (t) => { const a = Date.now(); if (a - l.t > 1000) { l.t = a; l.n = 0; } if (++l.n > POR_SEGUNDO || t[0] === '!') return; if (s.en[lado] === l) s.en[1 - lado]?.enviar(t); };
  l.alCerrar = () => { if (s.en[lado] !== l) return; s.en[lado] = undefined; s.t = Date.now(); s.en[1 - lado]?.enviar('!solo'); };
  l.enviar(`!sala ${c} ${lado}`); if (otro) { l.enviar('!junto'); otro.enviar('!junto'); }
}

/** Conecta las salas a un servidor de Node. */
export function conSalas(servidor) {
  const lineas = new Set();
  servidor.on('upgrade', (q, s) => {
    s.on('error', () => {}); const no = (n, t) => s.end(`HTTP/1.1 ${n} ${t}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    let u, o; try { u = new URL(q.url, 'http://x'); o = new URL(q.headers.origin); } catch { return no(403, 'Forbidden'); }
    const clave = q.headers['sec-websocket-key']; if (u.pathname !== '/sala' || !clave || q.headers['sec-websocket-version'] !== '13') return no(400, 'Bad Request');
    if (!APPS.has(q.headers.origin) && o.host !== (q.headers['x-forwarded-host'] ?? q.headers.host)) return no(403, 'Forbidden');
    // Detrás de un proxy como el de Railway, la última dirección de la lista la pone el proxy y no se puede inventar.
    const ip = String(q.headers['x-forwarded-for'] ?? '').split(',').pop().trim() || s.remoteAddress, g = gente.get(ip) ?? { abiertas: 0, malas: 0, t: Date.now() }; gente.set(ip, g); if (Date.now() - g.t > 60e3) { g.t = Date.now(); g.malas = 0; }
    if (g.abiertas >= CONEXIONES || g.malas >= PRUEBAS) return no(429, 'Too Many Requests');
    s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(clave + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    g.abiertas++; s.once('close', () => g.abiertas--); const l = new Linea(s), d = lugar((u.searchParams.get('c') ?? '').slice(0, 8), u.searchParams.get('yo') ?? '');
    if (typeof d === 'string') { if (d === 'noexiste') g.malas++; l.enviar(`!error ${d}`); l.cerrar(); return; }
    lineas.add(l); s.once('close', () => lineas.delete(l)); sentar(l, d.c, d.lado);
  });
  setInterval(() => {
    const a = Date.now(); for (const l of lineas) { if (a - l.visto > CALLADO) { l.fin(); l.s.destroy(); } else l.ping(); }
    for (const [c, s] of salas) if (!s.en[0] && !s.en[1] && a - s.t > VACIA) salas.delete(c); for (const [ip, g] of gente) if (!g.abiertas && a - g.t > 120e3) gente.delete(ip);
  }, 10e3).unref();
}
