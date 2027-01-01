import { quieto, SALE } from './afiche';

/** Los cambios de pantalla. Entre menus, lo viejo se corre y lo nuevo entra en cascada. Para ir a la cancha o volver, la pelota cruza y tapa todo mientras se arma el partido: esa parte la mueve el telefono solo, asi no se pega aunque el juego este ocupado. */
export class Paso {
  ocupado = false; /** La pantalla esta tapada: es el momento de armar lo pesado. */ tapado = false; suena = (_que: 'pasa' | 'pelota' | 'cae') => {};
  private caja = document.getElementById('paso')!; private hoja = this.caja.querySelector('i')!; private bola = this.caja.querySelector<HTMLElement>('div')!; private gira = this.bola.firstElementChild as HTMLElement;
  private mueve(e: Element, k: Keyframe[], duration: number, easing: string) { const a = e.animate(k, { duration, easing, fill: 'both' }); return Promise.race([a.finished.catch(() => {}), new Promise((ok) => setTimeout(ok, duration + 500))]); }
  private visto() { return document.querySelector<HTMLElement>('#pausa:not(.oculto)') ?? document.querySelector<HTMLElement>('#menu:not(.oculto)'); }

  entre(cambia: () => void, atras = false) {
    if (this.ocupado) return false; this.ocupado = true; const d = quieto.matches ? 0 : atras ? -1 : 1, sale = this.visto(), fin = () => { document.body.classList.remove('entrando', 'atras'); this.ocupado = false; }; this.suena('pasa');
    void (async () => {
      const a = sale?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-2.6 * d}rem)` }], { duration: 120, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'both' }); await Promise.race([a?.finished.catch(() => {}), new Promise((ok) => setTimeout(ok, 400))]);
      document.body.classList.remove('pintado'); document.body.classList.toggle('atras', atras); document.body.classList.add('entrando'); try { cambia(); } finally { a?.cancel(); const entra = this.visto(); if (entra) await this.mueve(entra, [{ opacity: 0, transform: `translateX(${3.4 * d}rem)` }, { opacity: 1, transform: 'none' }], 260, SALE).then(() => entra.getAnimations().forEach((x) => x instanceof CSSAnimation || x.cancel())); fin(); }
    })();
    return true;
  }
  aCancha(cambia: () => void, atras = false, texto = '') {
    if (this.ocupado) return false; this.ocupado = true; const d = atras ? -1 : 1, q = quieto.matches, vh = innerHeight / 100, lejos = innerWidth / 2 + 40 * vh, { caja, hoja, bola, gira } = this; caja.querySelector('strong')!.textContent = texto; caja.className = 'on'; this.suena('pelota');
    void (async () => {
      const tapa = q ? this.mueve(hoja, [{ opacity: 0 }, { opacity: 1 }], 140, 'linear') : this.mueve(hoja, [{ transform: `translateX(${-112 * d}%) skewX(-11deg)` }, { transform: 'translateX(0) skewX(-11deg)' }], 300, 'cubic-bezier(.3,.1,.2,1)');
      if (!q) { void this.mueve(bola, [{ transform: `translateX(${-lejos * d}px) scale(1.25)` }, { transform: 'none' }], 430, 'cubic-bezier(.2,.8,.3,1)'); void this.mueve(gira, [{ transform: `rotate(${-300 * d}deg)` }, { transform: 'rotate(0deg)' }], 520, 'cubic-bezier(.2,.8,.3,1)'); }
      await tapa; await new Promise((ok) => setTimeout(ok, q ? 0 : 140)); caja.classList.add('quieta'); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 30)));
      document.body.classList.remove('pintado'); this.tapado = true; try { cambia(); } finally {
        document.body.classList.add('pintado'); await new Promise((ok) => setTimeout(ok, 260)); caja.classList.remove('quieta'); this.tapado = false; this.suena('cae');
        if (q) await this.mueve(hoja, [{ opacity: 1 }, { opacity: 0 }], 160, 'linear'); else { void this.mueve(bola, [{ transform: 'none' }, { transform: `translateX(${lejos * 1.1 * d}px) scale(1.5)` }], 380, 'cubic-bezier(.6,-.1,.8,.5)'); void this.mueve(gira, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${330 * d}deg)` }], 380, 'cubic-bezier(.6,0,.9,.6)'); await new Promise((ok) => setTimeout(ok, 90)); await this.mueve(hoja, [{ transform: 'translateX(0) skewX(-11deg)' }, { transform: `translateX(${112 * d}%) skewX(-11deg)` }], 380, 'cubic-bezier(.6,0,.4,1)'); }
        [hoja, bola, gira].forEach((e) => e.getAnimations().forEach((x) => x.cancel())); caja.className = ''; this.ocupado = false;
      }
    })();
    return true;
  }
}
