// Lo que pasa entre la escena y la pantalla: sombra de contacto, brillo de lo muy claro, desenfoque de lentes y color.
// La escena se dibuja en alto rango y aqui se revela, como una foto. Con la nitidez en "Baja" se salta todo esto.
import * as THREE from 'three';

const VER = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/** Cuanto hay entre la camara y el punto, en metros. */
const HONDO = `uniform sampler2D tZ; uniform mat4 uInv; uniform float uCerca, uLejos;
float lejos(float z){ return uCerca*uLejos/(uLejos - z*(uLejos-uCerca)); }
vec3 lugar(vec2 p){ vec2 n = vec2(textureSize(tZ, 0)); p = (floor(p*n)+.5)/n; float z = texture2D(tZ, p).x; vec4 q = uInv*vec4(p*2.-1., z*2.-1., 1.); return q.xyz/q.w; }`;
const NIVELES = 5;

export class Cine {
  /** Falso: se dibuja directo, sin efectos. */
  activo = true;
  /** En el partido manda la fluidez: sin sombra de contacto ni desenfoque, un solo pase de brillo y color. */
  juego = false;
  /** Desenfoque: todo lo que esta mas lejos que foco (m) se pone borroso en rango metros. fuerza 0 lo apaga. */
  foco = { d: 0, rango: 1, fuerza: 0 };
  /** Oscurece y enfria la imagen cuando hay un menu encima (0 a 1). */
  velo = 0;
  private esc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private a!: THREE.WebGLRenderTarget; private ao!: THREE.WebGLRenderTarget; private baja: THREE.WebGLRenderTarget[] = []; private sube: THREE.WebGLRenderTarget[] = [];
  private W = 0; private H = 0; private rapida?: THREE.WebGLRenderTarget; private chicas: THREE.WebGLRenderTarget[] = []; private Wr = 0; private Hr = 0; private v = new THREE.Vector2(); private f = 0; private ve = 0;
  private z = { tZ: { value: null as THREE.Texture | null }, uInv: { value: new THREE.Matrix4() }, uCerca: { value: 0.1 }, uLejos: { value: 900 } };
  private mAo = this.mat({ ...this.z, uPro: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } }, `varying vec2 u; ${HONDO} uniform mat4 uPro; uniform vec2 uPx;
void main(){
  float z0 = texture2D(tZ, u).x; if (z0 >= .99999) { gl_FragColor = vec4(1.); return; }
  vec3 p = lugar(u), r = lugar(u+vec2(uPx.x,0.))-p, l = p-lugar(u-vec2(uPx.x,0.)), t = lugar(u+vec2(0.,uPx.y))-p, b = p-lugar(u-vec2(0.,uPx.y));
  vec3 n = normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(t.z)<abs(b.z)?t:b));
  float R = mix(.32, 1.3, smoothstep(6., 34., -p.z)), rp = min(.09, R*uPro[1][1]*.5/-p.z), g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2832, o = 0.;
  float asp = uPx.x/uPx.y;
  for (int i=0;i<12;i++){ float k = (float(i)+.5)/12., an = g+float(i)*2.39996; vec3 d = lugar(u+vec2(cos(an)*asp, sin(an))*rp*k)-p; float q = dot(d,d); o += max(0., dot(d,n)-.012*-p.z*.12-.008)/(q+.02*R)*smoothstep(R*R*1.6, 0., q); }
  gl_FragColor = vec4(vec3(clamp(1.-o*R*.3, 0., 1.)), 1.);
}`);
  private mBaja = this.mat({ ...this.z, t: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2() }, uUno: { value: 0 }, uFoco: { value: new THREE.Vector3() } }, `varying vec2 u; ${HONDO} uniform sampler2D t; uniform vec2 uPx; uniform float uUno; uniform vec3 uFoco;
vec4 c(vec2 p){ vec4 q = texture2D(t, p); if (uUno > .5) { q.rgb = min(q.rgb, vec3(24.)); float l = dot(q.rgb, vec3(.25,.6,.15)); q.rgb *= 1.+2.2*smoothstep(1.1, 3.2, l); float w = mix(1., smoothstep(uFoco.x, uFoco.x+uFoco.y, lejos(texture2D(tZ, p).x)), step(.01, uFoco.z)); q = vec4(q.rgb*w, w); } return q; }
void main(){ gl_FragColor = (c(u)*4.+c(u+uPx*vec2(1.,1.))+c(u+uPx*vec2(-1.,1.))+c(u+uPx*vec2(1.,-1.))+c(u-uPx))/8.; }`);
  private mSube = this.mat({ t: { value: null as THREE.Texture | null }, t2: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2() } }, `varying vec2 u; uniform sampler2D t, t2; uniform vec2 uPx;
void main(){ vec4 s = vec4(0.); for (int x=-1;x<2;x++) for (int y=-1;y<2;y++) s += texture2D(t, u+uPx*vec2(x,y))*float((2-abs(x))*(2-abs(y))); gl_FragColor = mix(texture2D(t2, u), s/16., .62); }`);
  private mFin = this.mat({ ...this.z, tA: { value: null as THREE.Texture | null }, tAo: { value: null as THREE.Texture | null }, tB: { value: null as THREE.Texture | null }, tC: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2() }, uFoco: { value: new THREE.Vector3() }, uVelo: { value: 0 }, uT: { value: 0 } }, `varying vec2 u; ${HONDO} uniform sampler2D tA, tAo, tB, tC; uniform vec2 uPx; uniform vec3 uFoco; uniform float uVelo, uT;
void main(){
#ifdef RAPIDO
  vec3 c = texture2D(tA, u).rgb; vec4 b = texture2D(tB, u); c = mix(c, b.rgb/max(b.a, .02), .075);
#else
  vec3 c = texture2D(tA, u).rgb; float d = lejos(texture2D(tZ, u).x), s = 0., w = 0.;
  for (int x=-1;x<2;x++) for (int y=-1;y<2;y++) { vec2 q = u+uPx*vec2(x,y)*1.3; float k = 1./(.02*d+abs(lejos(texture2D(tZ, q).x)-d)); s += texture2D(tAo, q).x*k; w += k; }
  float ao = mix(s/w, 1., smoothstep(70., 130., d)); c *= mix(vec3(.26,.24,.32), vec3(1.), ao);
  vec4 b = texture2D(tB, u); vec3 bb = b.rgb/max(b.a, .02);
  if (uFoco.z > .01) { vec4 m = texture2D(tC, u)*.55 + b*.45; c = mix(c, m.rgb/max(m.a, .02), smoothstep(uFoco.x, uFoco.x+uFoco.y, d)*uFoco.z); }
  c = mix(c, bb, .075*min(1., b.a));
#endif
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 k = gl_FragColor.rgb; float l = dot(k, vec3(.299,.587,.114));
  k = mix(vec3(l), k, 1.16); k = mix(k, k*k*(3.-2.*k), .32); // mas color y mas contraste
  k += (vec3(.012,.004,-.016)*smoothstep(.45, 1., l) + vec3(-.012,-.002,.02)*(1.-smoothstep(0., .45, l))); // luces tibias, sombras frias
  vec2 v = (u-.5)*vec2(1.05, .95); k *= 1.-.5*pow(dot(v,v), 1.3)*1.5; k = pow(k, vec3(.93));
  k = mix(k, mix(vec3(l), k, .7)*vec3(.26,.36,.58), uVelo);
  k += (fract(52.98*fract(dot(gl_FragCoord.xy+uT, vec2(.0671,.00584))))-.5)/190.;
  gl_FragColor = vec4(k, 1.);
}`, true);

  private mRap = this.mat(this.mFin.uniforms, `#define RAPIDO\n${this.mFin.fragmentShader}`, true);

  constructor(private r: THREE.WebGLRenderer) { this.quad.frustumCulled = false; this.esc.add(this.quad); }
  private mat(uniforms: Record<string, THREE.IUniform>, fragmentShader: string, revela = false) { return new THREE.ShaderMaterial({ uniforms, vertexShader: VER, fragmentShader, depthTest: false, depthWrite: false, toneMapped: revela }); }
  private armar(W: number, H: number) {
    this.W = W; this.H = H; for (const t of [this.a, this.ao, ...this.baja, ...this.sube]) { t?.depthTexture?.dispose(); t?.dispose(); }
    const z = new THREE.DepthTexture(W, H, THREE.UnsignedInt248Type); z.format = THREE.DepthStencilFormat;
    this.a = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true, depthTexture: z });
    const c = (k: number) => new THREE.WebGLRenderTarget(Math.max(2, W >> k), Math.max(2, H >> k), { type: THREE.HalfFloatType, depthBuffer: false });
    this.ao = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); this.baja = []; this.sube = []; for (let i = 1; i <= NIVELES; i++) { this.baja.push(c(i)); if (i < NIVELES) this.sube.push(c(i)); }
  }
  private pasa(m: THREE.ShaderMaterial, a: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(a); this.r.render(this.esc, this.cam); }
  /** Un tercio de la memoria por cuadro: color de 32 bits, sin guardar la profundidad, y el brillo se calcula en chico. */
  private enJuego(escena: THREE.Scene, cam: THREE.Camera) {
    const r = this.r, { x: W, y: H } = this.v;
    if (!this.rapida || W !== this.Wr || H !== this.Hr) {
      this.Wr = W; this.Hr = H; this.rapida?.dispose(); this.chicas.forEach((t) => t.dispose());
      this.rapida = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples: 4, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false });
      this.chicas = [2, 3, 4].map((k) => new THREE.WebGLRenderTarget(Math.max(2, W >> k), Math.max(2, H >> k), { type: THREE.HalfFloatType, depthBuffer: false }));
    }
    r.setRenderTarget(this.rapida); r.clear(); r.render(escena, cam);
    const b = this.mBaja.uniforms; b.tZ.value = null; (b.uFoco.value as THREE.Vector3).set(0, 1, 0);
    this.chicas.forEach((t, i) => { const s = i ? this.chicas[i - 1] : this.rapida!; b.t.value = s.texture; b.uUno.value = i ? 0 : 1; b.uPx.value.set(1 / s.width, 1 / s.height); this.pasa(this.mBaja, t); });
    const f = this.mRap.uniforms; f.tA.value = this.rapida.texture; f.tB.value = this.chicas[2].texture; f.uVelo.value = 0; f.uT.value = (f.uT.value + 7.3) % 512; this.pasa(this.mRap, null);
  }
  dibujar(escena: THREE.Scene, cam: THREE.PerspectiveCamera, dt = 0) {
    const r = this.r; if (!this.activo) { r.render(escena, cam); return; }
    r.getDrawingBufferSize(this.v); if (this.juego && this.f < 0.02 && this.ve < 0.02) { this.f = this.ve = 0; this.enJuego(escena, cam); return; }
    if (this.v.x !== this.W || this.v.y !== this.H) this.armar(this.v.x, this.v.y);
    const q = 1 - Math.exp(-7 * dt); this.f += (this.foco.fuerza - this.f) * q; this.ve += (this.velo - this.ve) * q; if (this.f < 0.012 && !this.foco.fuerza) this.f = 0;
    r.setRenderTarget(this.a); r.clear(); r.render(escena, cam);
    const z = this.z; z.tZ.value = this.a.depthTexture; z.uInv.value.copy(cam.projectionMatrixInverse); z.uCerca.value = cam.near; z.uLejos.value = cam.far;
    this.mAo.uniforms.uPro.value.copy(cam.projectionMatrix); this.mAo.uniforms.uPx.value.set(2 / this.W, 2 / this.H); this.pasa(this.mAo, this.ao);
    const b = this.mBaja.uniforms; (b.uFoco.value as THREE.Vector3).set(this.foco.d, this.foco.rango, this.f);
    this.baja.forEach((t, i) => { const s = i ? this.baja[i - 1] : this.a; b.t.value = s.texture; b.uUno.value = i ? 0 : 1; b.uPx.value.set(1 / s.width, 1 / s.height); this.pasa(this.mBaja, t); });
    const s = this.mSube.uniforms; for (let i = NIVELES - 2; i >= 0; i--) { const t = i === NIVELES - 2 ? this.baja[i + 1] : this.sube[i + 1]; s.t.value = t.texture; s.t2.value = this.baja[i].texture; s.uPx.value.set(1 / t.width, 1 / t.height); this.pasa(this.mSube, this.sube[i]); }
    const f = this.mFin.uniforms; f.tA.value = this.a.texture; f.tAo.value = this.ao.texture; f.tB.value = this.sube[0].texture; f.tC.value = this.sube[1].texture; f.uPx.value.set(2 / this.W, 2 / this.H); f.uFoco.value.copy(b.uFoco.value); f.uVelo.value = this.ve; f.uT.value = (f.uT.value + 7.3) % 512; this.pasa(this.mFin, null);
  }
}
