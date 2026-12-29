import * as THREE from 'three';

// Texturas generadas al cargar. Las fotos de los pisos estan en src/cancha/pisos.
export function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruido de valor que se repite sin costura: n pixeles, f celdas por lado. */
function sumarRuido(out: Float32Array, n: number, f: number, amp: number, semilla: number) {
  const r = azar(semilla);
  const g = Float32Array.from({ length: f * f }, () => r() * 2 - 1);
  for (let y = 0; y < n; y++) {
    const fy = (y / n) * f, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
    const a = iy * f, b = ((iy + 1) % f) * f;
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * f, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx);
      const jx = (ix + 1) % f;
      const p = g[a + ix] + (g[a + jx] - g[a + ix]) * sx;
      const q = g[b + ix] + (g[b + jx] - g[b + ix]) * sx;
      out[y * n + x] += (p + (q - p) * sy) * amp;
    }
  }
}

function lienzo(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, w, h);
  return g;
}

function alturas(g: CanvasRenderingContext2D) {
  const { width: w, height: h } = g.canvas;
  const d = g.getImageData(0, 0, w, h).data;
  const o = new Float32Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 127.5 - 1;
  return o;
}

/** Empaqueta alturas: RG = pendiente, B = altura, A = 255. */
function empaquetar(a: Float32Array, w: number, h: number, fuerza: number, repetir: boolean) {
  const d = new Uint8Array(w * h * 4);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * 127.5 + 127.5)));
  for (let y = 0; y < h; y++) {
    const y0 = ((y - 1 + h) % h) * w, y1 = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      d[i * 4] = c((a[y * w + ((x - 1 + w) % w)] - a[y * w + ((x + 1) % w)]) * fuerza);
      d[i * 4 + 1] = c((a[y0 + x] - a[y1 + x]) * fuerza);
      d[i * 4 + 2] = c(a[i]);
      d[i * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function ruidoGrande() {
  const n = 256;
  const canal = (s: number) => {
    const a = new Float32Array(n * n);
    [4, 8, 16, 32, 64].forEach((f, i) => sumarRuido(a, n, f, 0.6 / 2 ** (i * 0.8), s + i));
    return a;
  };
  const [p, q, u] = [canal(11), canal(31), canal(51)];
  const d = new Uint8Array(n * n * 4);
  const c = (v: number) => Math.max(0, Math.min(255, v * 127.5 + 127.5));
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = c(p[i]); d[i * 4 + 1] = c(q[i]); d[i * 4 + 2] = c(u[i]); d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Huellas, deslizadas y barrido de la arcilla sobre toda la cancha (22 x 38 m). */
export function marcasArcilla() {
  const W = 1024, H = 2048, e = W / 22;
  const g = lienzo(W, H);
  const r = azar(99);
  const X = (x: number) => (x + 11) * e, Z = (z: number) => (z + 19) * e;
  // Barrido con la malla: vueltas largas y muy suaves.
  for (let i = 0; i < 46; i++) {
    const k = i * 0.24;
    g.strokeStyle = i % 2 ? 'rgba(150,150,150,.16)' : 'rgba(104,104,104,.16)';
    g.lineWidth = 0.2 * e;
    g.beginPath();
    g.roundRect(X(-10.8 + k), Z(-18.8 + k), (21.6 - 2 * k) * e, (37.6 - 2 * k) * e, 3 * e);
    g.stroke();
  }
  const huella = (x: number, z: number, a: number) => {
    g.save(); g.translate(X(x), Z(z)); g.rotate(a);
    for (let j = -4; j <= 4; j++) {
      g.strokeStyle = j % 2 ? 'rgba(80,80,80,.5)' : 'rgba(165,165,165,.45)';
      g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(-2.3, j * 1.5); g.lineTo(0, j * 1.5 + 1.2); g.lineTo(2.3, j * 1.5); g.stroke();
    }
    g.restore();
  };
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const x = (r() + r() + r() - 1.5) * 5.2, z = lado * (12.3 + (r() - 0.4) * 2);
      const l = 0.4 + r() * 1.3, a = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.7, c = (r() - 0.5) * 0.5;
      const x2 = x + Math.cos(a) * l, z2 = z + Math.sin(a) * l;
      for (const [an, col] of [[0.2, 'rgba(178,178,178,.35)'], [0.13, 'rgba(84,84,84,.5)'], [0.04, 'rgba(130,130,130,.5)']] as const) {
        g.strokeStyle = col; g.lineWidth = an * e; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X(x), Z(z)); g.quadraticCurveTo(X((x + x2) / 2), Z((z + z2) / 2 + c), X(x2), Z(z2)); g.stroke();
      }
    }
    for (let i = 0; i < 260; i++)
      huella((r() + r() + r() - 1.5) * 5.5, lado * (12.4 + (r() + r() - 1) * 2.6), r() * 6.3);
    for (let i = 0; i < 60; i++) huella((r() - 0.5) * 9, lado * r() * 11, r() * 6.3);
    for (let i = 0; i < 28; i++) {
      g.fillStyle = 'rgba(85,85,85,.55)';
      g.beginPath();
      g.ellipse(X((r() - 0.5) * 7.6), Z(lado * (4 + r() * 7.5)), 0.045 * e, 0.09 * e, (r() - 0.5) * 0.6, 0, 7);
      g.fill();
    }
  }
  return empaquetar(alturas(g), W, H, 1.1, false);
}
