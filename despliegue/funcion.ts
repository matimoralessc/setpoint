// Funcion de Railway (Bun): recibe el juego construido, lo guarda en el volumen y lo sirve.
// Subir exige CLAVE_SUBIR; jugar exige CLAVE_JUEGO, que queda en una cookie. Las dos se revisan aca. Con ABIERTO=si cualquiera con la direccion puede jugar.
// Tambien junta a dos celulares en una sala: solo pasa mensajes de uno al otro, no sabe nada de tenis.
import { timingSafeEqual, createHash, randomInt } from "node:crypto";
const { CLAVE_SUBIR = "", CLAVE_JUEGO = "", ABIERTO = "", CARPETA = "/data" } = Bun.env, DIR = `${CARPETA}/setpoint.json`;
const h = (s: string) => createHash("sha256").update(s).digest(), igual = (a: string, b: string) => b.length > 5 && timingSafeEqual(h(a), h(b));
type Paquete = { archivos: Record<string, { tipo: string; gz: string }> };
let sitio = new Map<string, { tipo: string; gz: Uint8Array }>();
const montar = (p: Paquete) => { sitio = new Map(Object.entries(p.archivos).map(([k, v]) => [k, { tipo: v.tipo, gz: Uint8Array.from(Buffer.from(v.gz, "base64")) }])); };
try { montar(await Bun.file(DIR).json()); } catch { console.log("Aun no hay juego subido"); }
const base = { "x-robots-tag": "noindex", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const puerta = (mal: boolean) => new Response(`<!doctype html><html lang="es"><meta name="viewport" content="width=device-width"><title>SetPoint</title><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0b1f17;color:#f4f3ec;font:20px system-ui}input,button{font:inherit;padding:12px;border:0}button{background:#d9f032}</style><form method="post" action="/entrar"><p>${mal ? "Esa clave no es." : "Escribe la clave para jugar."}</p><input name="clave" aria-label="Clave" autocomplete="off"> <button>Entrar</button></form></html>`, { status: 401, headers: { ...base, "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
const entrar = () => new Response(null, { status: 303, headers: { ...base, location: "/", "cache-control": "no-store", "set-cookie": `sp=${CLAVE_JUEGO}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
// ---------- Salas ----------
type Dato = { c: string; yo: string; lado: 0 | 1; n: number; t: number };
type Sala = { yo: [string, string]; ws: [Bun.ServerWebSocket<Dato> | undefined, Bun.ServerWebSocket<Dato> | undefined]; t: number };
const salas = new Map<string, Sala>(), LETRAS = "ABCDEFGHJKLMNPQRTUVWXY", MAX = 300, VACIA = 180e3; // sin I, O, S ni Z: se confunden con numeros
const codigo = () => { let c = ""; do c = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(""); while (salas.has(c)); return c; };
setInterval(() => { for (const [c, s] of salas) if (!s.ws[0] && !s.ws[1] && Date.now() - s.t > VACIA) salas.delete(c); }, 30e3);
const abierto = (q: Request) => ABIERTO === "si" || igual(/(?:^|;\s*)sp=([^;]+)/.exec(q.headers.get("cookie") ?? "")?.[1] ?? "", CLAVE_JUEGO);
/** Quien entra: crea una sala nueva, vuelve a la suya o toma el lugar libre. */
function lugar(c: string, yo: string): Dato | string {
  if (!/^[\w-]{12,40}$/.test(yo)) return "mal"; const d = { yo, n: 0, t: 0 };
  if (c === "nueva") { if (salas.size >= MAX) return "lleno"; c = codigo(); salas.set(c, { yo: [yo, ""], ws: [undefined, undefined], t: Date.now() }); return { ...d, c, lado: 0 }; }
  const s = salas.get(c); if (!s) return "noexiste"; const i = s.yo.indexOf(yo); if (i >= 0) return { ...d, c, lado: i as 0 | 1 };
  if (s.yo[1]) return "llena"; s.yo[1] = yo; return { ...d, c, lado: 1 };
}
Bun.serve<Dato | { error: string }>({
  port: Number(Bun.env.PORT ?? 3000), hostname: "0.0.0.0", maxRequestBodySize: 24 * 1024 * 1024,
  async fetch(q, srv) {
    const u = new URL(q.url);
    if (u.pathname === "/salud") return new Response("ok");
    if (u.pathname === "/subir" && q.method === "PUT") {
      if (!igual(q.headers.get("x-clave") ?? "", CLAVE_SUBIR)) return new Response("No", { status: 403 });
      const p = (await q.json()) as Paquete; if (!p.archivos?.["/index.html"]) return new Response("Falta index.html", { status: 400 });
      await Bun.write(DIR, JSON.stringify(p)); montar(p); return new Response(`Listo, ${sitio.size} archivos`);
    }
    if (u.pathname === "/entrar" && q.method === "POST") { const c = String((await q.formData()).get("clave") ?? "").trim(); if (igual(c, CLAVE_JUEGO)) return entrar(); await Bun.sleep(400); return puerta(true); }
    if (u.searchParams.has("k")) { if (igual(u.searchParams.get("k")!, CLAVE_JUEGO)) return entrar(); await Bun.sleep(400); return puerta(true); }
    if (u.pathname === "/sala") { // solo desde esta misma pagina
      const o = q.headers.get("origin"); if (!abierto(q) || !o || new URL(o).host !== (q.headers.get("x-forwarded-host") ?? q.headers.get("host"))) return new Response("No", { status: 403 });
      const d = lugar(u.searchParams.get("c") ?? "", u.searchParams.get("yo") ?? ""); if (d === "noexiste") await Bun.sleep(300); // que no salga gratis adivinar codigos
      return srv.upgrade(q, { data: typeof d === "string" ? { error: d } : d }) ? undefined : new Response("No", { status: 400 });
    }
    if (!abierto(q)) return puerta(false);
    const f = sitio.get(u.pathname === "/" ? "/index.html" : u.pathname); if (!f) return new Response("No existe", { status: 404 });
    const cab: Record<string, string> = { ...base, "content-type": f.tipo, vary: "accept-encoding", "cache-control": u.pathname.startsWith("/assets/") ? "private, max-age=31536000, immutable" : "no-cache" };
    if (/gzip/.test(q.headers.get("accept-encoding") ?? "")) return new Response(f.gz, { headers: { ...cab, "content-encoding": "gzip" } });
    return new Response(Bun.gunzipSync(f.gz), { headers: cab });
  },
  // Lo que dice el servidor empieza con "!"; el resto es de un celular para el otro y pasa tal cual.
  websocket: {
    maxPayloadLength: 4096, idleTimeout: 30, backpressureLimit: 256 * 1024,
    open(ws) {
      const d = ws.data; if ("error" in d) { ws.send(`!error ${d.error}`); ws.close(); return; }
      const s = salas.get(d.c); if (!s) { ws.close(); return; } const v = s.ws[d.lado]; s.ws[d.lado] = ws as never; v?.close(); const otro = s.ws[1 - d.lado];
      ws.send(`!sala ${d.c} ${d.lado}`); if (otro) { ws.send("!junto"); otro.send("!junto"); }
    },
    message(ws, m) {
      const d = ws.data; if ("error" in d) return; const a = Date.now(); if (a - d.t > 1000) { d.t = a; d.n = 0; } if (++d.n > 200 || typeof m !== "string" || m[0] === "!") return;
      const s = salas.get(d.c); if (s && s.ws[d.lado] === (ws as never)) s.ws[1 - d.lado]?.send(m);
    },
    close(ws) { const d = ws.data; if ("error" in d) return; const s = salas.get(d.c); if (!s || s.ws[d.lado] !== (ws as never)) return; s.ws[d.lado] = undefined; s.t = Date.now(); s.ws[1 - d.lado]?.send("!solo"); },
  },
});
console.log("SetPoint listo");
