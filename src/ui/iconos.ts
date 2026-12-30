const linea = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const lleno = (d: string) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const golpe = (d: string) => `<svg viewBox="0 0 30 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONO = {
  jugar: lleno('<path d="M7 4.6v14.8c0 .8.9 1.3 1.6.9l12-7.4c.7-.4.7-1.4 0-1.8l-12-7.4c-.7-.4-1.6.1-1.6.9z"/>'),
  pausa: lleno('<rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/>'),
  temporada: linea('<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10.5h16M8.2 3v4.4M15.8 3v4.4"/>'),
  carrera: linea('<path d="M2.8 20l6.4-9.2 4 5.2 2.6-3.4L21.2 20z"/><path d="M9.2 10.8V3.6l4.6 1.8-4.6 1.9"/>'),
  torneo: linea('<path d="M7.8 4h8.4v5.4a4.2 4.2 0 0 1-8.4 0z"/><path d="M7.8 5.8H4.4c0 3 1.4 4.7 3.6 5M16.2 5.8h3.4c0 3-1.4 4.7-3.6 5M12 13.6v3.2M8.2 20.2h7.6M9.4 20c0-2 1-3.2 2.6-3.2s2.6 1.2 2.6 3.2"/>'),
  practica: linea('<ellipse cx="14.6" cy="8.8" rx="4.9" ry="6.4" transform="rotate(40 14.6 8.8)"/><path d="M10.4 13.8L4.2 20.6M11.6 6.2l6 5.2M14.6 3.6l-2.6 9.6"/>'),
  jugadores: linea('<circle cx="9" cy="8" r="3.4"/><path d="M3 19.6c0-3.6 2.5-5.6 6-5.6s6 2 6 5.6M15.6 4.9a3.2 3.2 0 0 1 0 6.2M17.4 14.5c2.4.6 3.8 2.4 3.8 5.1"/>'),
  ajustes: linea('<path d="M3.6 7.4h8.2M17 7.4h3.4M3.6 16.6H7M12.2 16.6h8.2"/><circle cx="14.4" cy="7.4" r="2.6"/><circle cx="9.6" cy="16.6" r="2.6"/>'),
  red: linea('<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.6 2.4 3.8 5.3 3.8 8.6s-1.2 6.2-3.8 8.6c-2.6-2.4-3.8-5.3-3.8-8.6s1.2-6.2 3.8-8.6z"/>'),
  numeros: linea('<path d="M5.2 19.2v-5.4M12 19.2V5M18.8 19.2V10" stroke-width="3.2"/>'),
  salir: linea('<path d="M13.6 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h7.1M10 12h10.6M16.8 8l4 4-4 4"/>'),
  ayuda: linea('<circle cx="12" cy="12" r="8.8"/><path d="M9.5 9.7c.1-1.7 1.2-2.6 2.6-2.6s2.6.9 2.6 2.3c0 2-2.5 2-2.5 4M12.2 16.7v.1"/>'),
  control: linea('<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M12 5.6v.1M12 18.3v.1M5.6 12h.1M18.3 12h.1"/>'),
  velocidad: linea('<path d="M4.4 17.8a8.8 8.8 0 1 1 15.2 0M12 13.2l4-4.6"/><circle cx="12" cy="13.4" r="1.4" fill="currentColor" stroke="none"/>'),
  viento: lleno('<path d="M12 2.6l6.6 17.2c.2.6-.4 1.2-1 .9L12 18l-5.6 2.7c-.6.3-1.2-.3-1-.9z"/>'),
  imagen: linea('<rect x="3.6" y="5" width="16.8" height="14" rx="2"/><path d="M3.8 16.2l4.6-4.4 3.6 3.4 3-2.6 5.2 4.2"/><circle cx="15.4" cy="9.2" r="1.3" fill="currentColor" stroke="none"/>'),
  sonido: linea('<path d="M4 9.6v4.8h3.6L12.4 18.4V5.6L7.6 9.6zM15.8 9.2a4 4 0 0 1 0 5.6M18.4 6.8a7.4 7.4 0 0 1 0 10.4"/>'),
  repetir: linea('<path d="M5.2 9.2A7.6 7.6 0 1 1 4.4 13M5 4.4v5h5"/>'),
  cara: linea('<circle cx="12" cy="8.4" r="4.2"/><path d="M4.6 20c.4-4.2 3.2-6.4 7.4-6.4s7 2.2 7.4 6.4"/>'),
  enviar: linea('<path d="M12 14.6V3.8M8 7.4l4-3.9 4 3.9M6.2 11H5v9h14v-9h-1.2"/>'),
  telefono: linea('<rect x="2.6" y="9.4" width="18.8" height="10.2" rx="2.2"/><path d="M6 14.5v.1M8.2 5.6c2.4-1.5 5.4-1.5 7.8 0M16.3 2.9l-.1 2.9-2.9.1"/>'),
  globo: golpe('<path d="M4 17C7-1 20-1 24 13"/><circle cx="24.4" cy="15.6" r="2.4" fill="currentColor" stroke="none"/>'),
  topspin: golpe('<path d="M3 15C8 3 18 3 25 14M25.6 8.4v6.2h-6.2"/>'),
  dejada: golpe('<path d="M6 13C8 4 15 4 17 13"/><path d="M23 4v13" stroke-dasharray=".1 4"/><circle cx="17.4" cy="15.6" r="2.4" fill="currentColor" stroke="none"/>'),
  cortado: golpe('<path d="M3 5c6 9 14 9 23 7M21.6 8l4.8 4-5 3.8"/>'),
  va: linea('<path d="M9.5 5.5l6.5 6.5-6.5 6.5" stroke-width="2.4"/>'),
  abre: linea('<path d="M5.5 9l6.5 6.5L18.5 9" stroke-width="2.6"/>'),
  si: linea('<path d="M4.8 12.8l4.8 4.6L19.4 7" stroke-width="2.8"/>'),
};
export type Icono = keyof typeof ICONO;
