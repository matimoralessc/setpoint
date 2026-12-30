export interface Celda { v: string; tipo: 'set' | 'perdido' | 'game' | 'punto' }
export interface Fila { nombre: string; foto?: string; saca?: boolean; celdas: Celda[] }
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), valor = (v: string) => (v === 'V' || v === 'AD' ? 50 : +v || 0), animo = (a: number) => (a > 0.6 ? '' : a > 0.35 ? 'medio' : 'bajo');

export class Tablero {
  private caja = document.getElementById('marc')!; private gran = document.getElementById('gran')!; private filas: Fila[] = []; private aire: number[] = [];
  vestir(acento: string) { this.caja.style.setProperty('--acento', acento); }
  poner(filas: Fila[], aviso: string) {
    const antes = this.filas, igual = antes.length === filas.length && filas.every((f, i) => f.nombre === antes[i].nombre && f.foto === antes[i].foto && f.celdas.length === antes[i].celdas.length); this.filas = filas;
    if (!igual) { this.aire = []; this.caja.style.gridTemplateColumns = `auto auto repeat(${filas[0].celdas.length},auto)`; this.caja.innerHTML = filas.map((f) => `<div><span>${f.foto ? `<img alt="" src="${f.foto}">` : ''}${f.nombre}${f.foto ? '<s></s>' : ''}</span><i></i>${f.celdas.map(() => '<b><u></u></b>').join('')}</div>`).join(''); }
    filas.forEach((f, i) => {
      const r = this.caja.children[i]; r.children[1].className = f.saca ? 'on' : '';
      f.celdas.forEach((c, j) => {
        const b = r.children[j + 2], u = b.firstElementChild as HTMLElement; if (b.className !== c.tipo) b.className = c.tipo; if (u.textContent === c.v) return; const sube = c.tipo === 'game' || valor(c.v) > valor(u.textContent!); u.textContent = c.v;
        if (igual && !quieto.matches) { u.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); if (sube && /game|punto/.test(c.tipo)) r.firstElementChild!.animate([{ backgroundColor: '#dff27a' }, { backgroundColor: '#ffffff' }], { duration: 900, easing: 'ease-out' }); }
      });
    });
    if (aviso) this.gran.textContent = aviso; this.gran.classList.toggle('on', !!aviso);
    this.caja.setAttribute('aria-label', filas.map((f) => `${f.nombre}${f.saca ? ' saca' : ''}: ${f.celdas.map((c) => c.v).join(', ')}`).join('. ') + (aviso ? `. ${aviso}` : ''));
  }
  aliento(...a: number[]) {
    a.forEach((v, i) => { if (Math.abs(v - (this.aire[i] ?? -1)) < 0.008) return; const s = this.caja.children[i]?.querySelector('s'); if (!s) return; this.aire[i] = v; s.style.transform = `scaleX(${Math.max(0.03, Math.min(1, v)).toFixed(3)})`; const c = animo(v); if (s.className !== c) s.className = c; });
  }
}
