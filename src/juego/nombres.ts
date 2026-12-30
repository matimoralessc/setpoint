interface Local { nombres?: Record<string, string>; cortos?: Record<string, string>; antiguos?: Record<string, string> }
const L = (Object.values(import.meta.glob('./nombres.local.json', { eager: true, import: 'default' }))[0] ?? {}) as Local;
export const hayNombres = !!L.nombres;
export const nombreDe = (id: string, base: string) => L.nombres?.[id] ?? base;
export const CORTO: Record<string, string> = Object.fromEntries(Object.entries(L.cortos ?? {}).filter(([id]) => L.nombres?.[id]).map(([id, c]) => [L.nombres![id], c]));
export const idDe = (id: string) => L.antiguos?.[id] ?? id;
