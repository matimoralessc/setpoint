// La portada: la foto del menu con vida. Los focos respiran, la bruma cruza sus haces y en la tribuna saltan flashes.
import * as THREE from 'three';
import foto from '../ui/fotos/portada.webp';

export class Portada {
  private esc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private u = { t: { value: null as THREE.Texture | null }, uAsp: { value: 2 }, uT: { value: 0 }, uIn: { value: 0 }, uQuieto: { value: 0 } };
  readonly lista: Promise<unknown>;
  constructor() {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)'); this.u.uQuieto.value = quieto.matches ? 1 : 0;
    this.lista = new THREE.TextureLoader().loadAsync(foto).then((t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.u.t.value = t; });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float uAsp, uT, uIn, uQuieto;
const float A = 1672./941.;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float nb(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15; }
void main(){
  float T = uT*(1.-uQuieto);
  // La foto va pegada a la derecha y a toda la altura; lo que sobra a la izquierda sigue en su mismo azul de noche.
  float zo = 1.02 + .018*sin(T*.16) + .09*(1.-uIn)*(1.-uQuieto); vec2 p = vec2((u.x-1.)*uAsp/A+1., u.y); p = (p-vec2(.74,.46))/zo+vec2(.74,.46); p.x = min(p.x, .9995);
  vec3 c = texture2D(t, vec2(max(p.x, .004), clamp(p.y, .002, .998))).rgb; c = mix(vec3(.004,.032,.09)+vec3(0.,.012,.03)*u.y, c, smoothstep(-.05, .16, p.x));
  vec2 q = vec2(p.x*A, p.y);
  float br = nb(q*2.6+vec2(-T*.05, T*.02)), luz = 0.; vec2 F[3]; F[0] = vec2(.951,.943); F[1] = vec2(.877,.882); F[2] = vec2(.643,.740);
  for (int i=0;i<3;i++){ vec2 d = q-vec2(F[i].x*A, F[i].y); float r = length(d), k = i==2?.55:1.; luz += k*(.010/(r*r+.012))*(.9+.1*sin(T*(1.1+float(i)*.37)+float(i)*2.)); }
  float jug = smoothstep(.115, .075, abs(p.x-.755))*smoothstep(.96,.9,p.y); // el jugador tapa la bruma
  c += vec3(.42,.62,1.)*luz*(.12+.5*br*br)*(1.-.8*jug)*.55;
  vec2 g = floor(q*vec2(46.,58.)); float ti = floor(T*2.4+h(g)*9.), fl = step(.9965, h(g+ti*1.7))*smoothstep(1., 0., fract(T*2.4+h(g)*9.)); // flashes en la tribuna
  float gente = smoothstep(.40,.44,p.y)*smoothstep(.72,.60,p.y)*smoothstep(.45,.6,p.x)*(1.-smoothstep(.13,.1,abs(p.x-.755)));
  c += vec3(.8,.9,1.)*fl*gente*smoothstep(.5,.05,length(fract(q*vec2(46.,58.))-.5));
  for (int i=0;i<3;i++){ float s = 9.+float(i)*7.; vec2 e = q*s+vec2(-T*(.10+.05*float(i)), T*(.07+.04*float(i))), ce = floor(e); vec2 o = fract(e)-.5-.32*(vec2(h(ce),h(ce+9.))-.5); c += vec3(.6,.78,1.)*smoothstep(.055,.0,length(o))*step(.86,h(ce+3.))*(.10+.45*min(1.,luz))*(.5+.5*sin(T*1.3+h(ce)*20.)); }
  c *= mix(0., 1., uIn); c *= 1.-.25*smoothstep(.35, 0., u.y)*smoothstep(.6, 0., u.x);
  c += (h(gl_FragCoord.xy+fract(uT))-.5)/200.; gl_FragColor = vec4(c, 1.);
}` })); m.frustumCulled = false; this.esc.add(m);
  }
  entra() { this.u.uIn.value = this.u.uQuieto.value; }
  dibujar(r: THREE.WebGLRenderer, dt: number) { const i = this.u.uIn; i.value += (1 - i.value) * (1 - Math.exp(-2.6 * dt)); this.u.uT.value += dt; this.u.uAsp.value = innerWidth / innerHeight; if (this.u.t.value) r.render(this.esc, this.cam); else r.clear(); }
}
