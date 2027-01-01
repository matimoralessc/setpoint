/** Espera a que el afiche este pintado antes de armar el juego, que ocupa el telefono entero por un rato. Dentro de la app todo llega de golpe y sin esto se veria el fondo vacio. */
const listas = Promise.all([...document.querySelectorAll<HTMLImageElement>('#portal img,#afiche img')].map((i) => i.decode().catch(() => {}))).then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
await Promise.race([listas, new Promise((ok) => setTimeout(ok, 700))]);
export {};
