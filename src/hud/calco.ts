import * as THREE from 'three';
/** Una imagen de lo que casi no cambia: dibujarla entera cuesta unos treinta objetos; pegarla, uno solo. */
export class Calco {
  private rt?: THREE.WebGLRenderTarget; private antes = new Float64Array(0); private lee: number[] = []; private salta = false; private tam = new THREE.Vector2(); private color = new THREE.Color(); private sucio = false;
  private u = { t: { value: null as THREE.Texture | null } }; private escena = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  constructor() {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = texture2D(t, v); }' }));
    q.frustumCulled = false; this.escena.add(q);
  }
  /** Todo lo que puede cambiar a la vista: donde esta cada pieza, su color, su transparencia y su dibujo. */
  private cambio(escena: THREE.Object3D) {
    const l = this.lee; l.length = 0;
    escena.traverseVisible((o) => {
      const { position: p, quaternion: q, scale: s } = o; l.push(o.id, p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y); const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (m) l.push(m.opacity, m.color?.r ?? 0, m.color?.g ?? 0, m.color?.b ?? 0, m.map?.version ?? 0);
    });
    if (l.length !== this.antes.length) { this.antes = Float64Array.from(l); return true; }
    let si = false; for (let i = 0; i < l.length; i++) if (Math.abs(l[i] - this.antes[i]) > 0.002) { si = true; break; } if (si) this.antes.set(l); return si;
  }
  actualizar(r: THREE.WebGLRenderer, escena: THREE.Scene, cam: THREE.Camera) {
    const { x: w, y: h } = r.getDrawingBufferSize(this.tam); let rt = this.rt;
    if (!rt || rt.width !== w || rt.height !== h) {
      rt?.dispose(); rt = this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthBuffer: true, generateMipmaps: false }); rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.internalFormat = 'RGBA8'; /* el mismo formato en las muestras y en la imagen: si no, no se puede traspasar */ this.u.t.value = rt.texture; this.sucio = true; this.salta = false;
      (rt as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; // asi three le da los mismos colores que a la pantalla
    }
    if (this.cambio(escena)) this.sucio = true;
    if (this.sucio && !this.salta) { // si algo se mueve se redibuja un cuadro si y otro no
      const a = r.getClearAlpha(); r.getClearColor(this.color); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(escena, cam); r.setRenderTarget(null); r.setClearColor(this.color, a); this.sucio = false; this.salta = true;
    } else this.salta = false;

  }
  pegar(r: THREE.WebGLRenderer) { r.render(this.escena, this.cam); }
}
