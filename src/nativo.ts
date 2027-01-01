/** El puente con la app del telefono, que vive en la carpeta app/. En el navegador no hace nada: el juego anda igual sin el. */
export interface Aviso { en: number; titulo: string; texto: string }
type Mensaje = { q: 'vibra'; v: number[] } | { q: 'despierta'; si: boolean } | { q: 'guarda'; todo: Record<string, string> } | { q: 'avisos'; lista: Aviso[] } | { q: 'permiso' } | { q: 'comparte'; texto?: string; url?: string; foto?: string; nombre?: string };
interface Puente { postMessage(m: Mensaje): Promise<unknown> }
interface Ventana { webkit?: { messageHandlers?: { setpoint?: Puente } }; SetPointApp?: { envia(numero: number, mensaje: string): void }; setpointContesta?: (numero: number, valor: unknown) => void; setpointAtras?: () => boolean }
const ventana = window as unknown as Ventana;
/** En Android el puente solo lleva texto y no espera: cada mensaje va con un numero y la app contesta a ese numero. */
function deAndroid(): Puente | undefined {
  const app = ventana.SetPointApp; if (!app) return undefined; const espera = new Map<number, (x: unknown) => void>(); let n = 0;
  ventana.setpointContesta = (i, x) => { espera.get(i)?.(x); espera.delete(i); }; return { postMessage: (m) => new Promise((si) => { espera.set(++n, si); app.envia(n, JSON.stringify(m)); }) };
}
const puente = ventana.webkit?.messageHandlers?.setpoint ?? deAndroid();
export const enApp = !!puente;
const pide = async (m: Mensaje) => { try { return await puente?.postMessage(m); } catch { return undefined; } };

/** Donde esta el servidor de los partidos en linea. Dentro de la app no hay ninguno, salvo que se arme con VITE_SERVIDOR=https://... */
export const SERVIDOR = (import.meta.env.VITE_SERVIDOR as string | undefined) || (enApp ? '' : location.origin);
export const vibrar = (v: number | number[]) => { if (enApp) void pide({ q: 'vibra', v: [v].flat() }); else if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(v); };
let prendida = false;
/** Que la pantalla no se apague mientras se juega. */
export const despierto = (si: boolean) => { if (si !== prendida) { prendida = si; void pide({ q: 'despierta', si }); } };
/** Que hace el boton o el gesto de volver de Android. Devuelve false cuando ya no queda a donde volver, y ahi la app se guarda. */
export const alVolver = (f: () => boolean) => { ventana.setpointAtras = f; };
/** Pide permiso para mandar avisos. Si ya lo contestaron, responde lo mismo sin preguntar. */
export const permiso = async () => (await pide({ q: 'permiso' })) === true;
export const avisar = (lista: Aviso[]) => pide({ q: 'avisos', lista });
/** Una copia de las partidas fuera del navegador, que entra en el respaldo del telefono. La app la devuelve sola si algun dia faltan. */
export function respaldar() { if (!enApp) return; const todo: Record<string, string> = {}; try { for (const k of Object.keys(localStorage)) if (k.startsWith('setpoint')) todo[k] = localStorage.getItem(k)!; } catch { return; } if (Object.keys(todo).length) void pide({ q: 'guarda', todo }); }
/** El menu de compartir del telefono. Devuelve false si aqui no hay. */
export async function comparte(x: { texto?: string; url?: string; foto?: Blob; nombre?: string }): Promise<boolean> {
  if (enApp) { const foto = x.foto && await new Promise<string>((si) => { const f = new FileReader(); f.onload = () => si(String(f.result).split(',')[1]); f.readAsDataURL(x.foto!); }); return (await pide({ q: 'comparte', texto: x.texto, url: x.url, foto, nombre: x.nombre })) !== undefined; }
  const d: ShareData = x.foto ? { files: [new File([x.foto], x.nombre!, { type: x.foto.type })] } : { title: 'SetPoint', text: x.texto, url: x.url };
  if (!navigator.share || (x.foto && !navigator.canShare?.(d))) return false; try { await navigator.share(d); return true; } catch (e) { return (e as Error).name === 'AbortError'; }
}
