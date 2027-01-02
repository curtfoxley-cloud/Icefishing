import * as THREE from 'three';
import { makeFish } from './fish.js';
import { makeRng, clamp, lerp } from '../sim/rng.js';
import { SPEAR } from '../data/spear.js';

// The dark house, looking down the hole. One unit is one foot and the water's surface is y = 0, the same as in
// src/sim/spear.js. It is drawn in two passes: everything under the water goes into a picture, and then the room
// is drawn with that picture on the water, bent by the ripples. Nothing here uses three's lights.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), C = h => new THREE.Color(h).convertLinearToSRGB(), LIP = 0.36, SEAT = 4.4, RIM = LIP + 0.14, UNDER = -0.66, SHAFT = 5.65;
const sea = { uT: { value: 0 }, uDeep: { value: C('#2a7560') }, uHaze: { value: 0.07 }, uGlow: { value: 1 }, uHalf: { value: new THREE.Vector2(2.5, 1.5) } };
const FISHY = `
#ifdef FISH
uniform float uBend,uPhase,uCurl;
#endif`;
const VERT = `varying vec3 vW,vN;varying vec2 vU;varying vec3 vC;uniform float uT;${FISHY}
#ifdef TINTED
attribute vec3 color;
#endif
void main(){vec3 p=position,n=normal;vU=uv;vC=vec3(1.);
#ifdef TINTED
vC=color;
#endif
#ifdef FISH
float b=.5-p.x;p.z+=uBend*(.12+b*b)*sin(uPhase-b*4.2)-uCurl*b*b;
#endif
#ifdef WEED
p.x+=sin(uT*.7+p.z*2.+p.x*3.)*uv.y*uv.y*.2;p.z+=sin(uT*.5+p.x*2.)*uv.y*uv.y*.16;
#endif
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
// Under the water: daylight comes down through the ice all around, so the floor is bright and the deep is green.
const WET = `varying vec3 vW,vN;varying vec2 vU;varying vec3 vC;uniform vec3 uColor,uDeep;uniform float uHaze,uT;
#ifdef FISH
uniform sampler2D uMap;
#endif
float bit(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bit(i),bit(i+vec2(1.,0.)),f.x),mix(bit(i+vec2(0.,1.)),bit(i+vec2(1.,1.)),f.x),f.y);}
void main(){if(vW.y>.02)discard;vec3 col=uColor*vC;
#ifdef FISH
vec4 m=texture2D(uMap,vU);if(m.a<.4)discard;col*=pow(m.rgb,vec3(.4545));col*=mix(1.,.62,smoothstep(.1,.9,abs(vN.y))*step(0.,vN.y));
#endif
vec3 v=vW-cameraPosition;float far=length(v)*clamp(-vW.y/(cameraPosition.y-vW.y),0.,1.);vec3 d=normalize(v),n=normalize(vN);if(dot(n,d)>0.)n=-n;float up=.5+.5*n.y;
#ifdef FLOOR
float g=grain(vW.xz*.55+3.)*.6+grain(vW.xz*1.7)*.4,rip=sin(vW.z*5.+vW.x*1.3+sin(vW.x*1.1+vW.z*.4)*1.6);col*=.72+.42*g+.05*rip+.16*(grain(vW.xz*11.)-.5)+.12*(grain(vW.xz*27.)-.5);col=mix(col,col*vec3(.55,.68,.5),smoothstep(.52,.75,grain(vW.xz*.38+9.)));
#endif
float net=sin(vW.x*2.3+uT*.5+sin(vW.z*1.7-uT*.3)*1.4)*sin(vW.z*2.6-uT*.42+sin(vW.x*1.9+uT*.2)*1.3);
col*=.34+.74*up+.09*net*up;
#ifdef WALL
col=uColor*vC*(.62+.06*sin(vW.y*22.+sin(vW.x*3.+vW.z*3.)*1.6));
#endif
#ifdef FISH
col+=vec3(.5,.62,.5)*pow(max(0.,n.y),9.)*.13;
#endif
float fog=1.-exp(-far*uHaze);gl_FragColor=vec4(mix(col*mix(vec3(1.),vec3(.62,.98,.86),fog),uDeep*(1.+.05*net),fog),1.);}`;
// In the room the only light is what comes up out of the hole, and a little from the stove on the right.
const DRY = `varying vec3 vW,vN;varying vec3 vC;uniform vec3 uColor;uniform float uT,uGlow;uniform vec2 uHalf;varying vec2 vU;
float bit(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
void main(){if(vW.y<-.02)discard;vec3 n=normalize(vN),d=normalize(vW-cameraPosition);if(dot(n,d)>0.)n=-n;vec2 e=abs(vW.xz)-uHalf;float gap=length(max(e,0.))+max(0.,vW.y)*.35;vec3 c=uColor*vC;
#ifdef ICE
float s=.5+.5*sin(vW.y*30.+sin(vW.x*3.+vW.z*3.)*1.6);c=mix(vec3(.2,.5,.45),vec3(.42,.7,.64),smoothstep(-.05,.34,vW.y))*(.93+.07*s);c*=.9+.1*bit(floor(vec2(vW.x+vW.z,vW.y*6.)*9.));gl_FragColor=vec4(c*uGlow,1.);return;
#endif
#ifdef WOOD
float b=floor(vW.z*1.9),x=vW.x+bit(vec2(b,3.))*7.,q=fract(vW.z*1.9);c*=(.8+.35*bit(vec2(b,1.)))*(.92+.1*sin(x*2.+sin(vW.z*40.)*.6)+.05*sin(vW.z*90.+sin(x*1.5)*3.))*smoothstep(0.,.05,q)*smoothstep(1.,.96,q);
#endif
vec3 to=normalize(vec3(clamp(vW.x,-uHalf.x*.7,uHalf.x*.7),-1.,clamp(vW.z,-uHalf.y*.7,uHalf.y*.7))-vW);float lit=max(0.,dot(n,to)*.75+.25)*exp(-gap*1.15);
#ifdef TINTED
lit=max(lit,.5*exp(-gap*.7));
#endif
#ifdef WOOD
lit=max(lit,exp(-gap*2.1)*.62);
#endif
float fire=(.82+.1*sin(uT*7.3)+.08*sin(uT*11.7+1.))*max(0.,dot(n,normalize(vec3(6.,1.5,2.)-vW))*.7+.3)*smoothstep(-3.,6.,vW.x);
gl_FragColor=vec4(c*(vec3(.035,.04,.045)+vec3(.55,.95,.82)*lit*uGlow+vec3(1.,.42,.14)*fire*.13),1.);}`;
const make = (frag, color, defines = {}, own = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, defines, uniforms: { ...sea, uColor: { value: C(color) }, ...own }, side: THREE.DoubleSide });
const wet = (c, d, o) => make(WET, c, d, o), dry = (c, d, o) => make(DRY, c, d, o);

// Many small shapes as one mesh, each with its own color
function heap() {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  return { add(g, m, color, flex, tint) { g.applyMatrix4(m); const at = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, c = typeof color === 'string' ? C(color) : null; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(0, flex && U ? U.getY(i) : 0); const k = c ?? color(P.getX(i), P.getY(i), P.getZ(i)); const j = tint ? tint(i) : 1; col.push(k.r * j, k.g * j, k.b * j); } if (g.index) for (const i of g.index.array) idx.push(at + i); else for (let i = 0; i < P.count; i++) idx.push(at + i); return this; },
    done() { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g; } };
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));

function bottom(depth) {
  const H = heap(), R = makeRng(41), spot = near => { let x, z; do { x = R.range(-12, 12); z = R.range(-10, 9); } while (Math.hypot(x / 1.5, z) < near); return [x, z]; };
  for (let i = 0; i < 90; i++) { const [x, z] = spot(3.1), h = R.range(1, 3.6); for (let k = 0; k < 4; k++) { const g = new THREE.PlaneGeometry(R.range(0.1, 0.22), h, 1, 6); g.translate(0, h / 2, 0); H.add(g, at(x + R.range(-0.4, 0.4), 0, z + R.range(-0.4, 0.4), 1, 1, 1, R.range(-0.5, 0.5), R.range(0, 6), R.range(-0.5, 0.5)), ['#5d8038', '#76953f', '#4b7038', '#8b8f45'][R.int(0, 3)], true, null); } }
  for (let i = 0; i < 26; i++) { const [x, z] = spot(1.5), s = R.range(0.1, 0.55), g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, a = R.range(0, 9); for (let j = 0; j < P.count; j++) { const k = 1 + 0.15 * Math.sin(P.getX(j) * 3 + a) * Math.sin(P.getZ(j) * 4 + a); P.setXYZ(j, P.getX(j) * k * 1.2, P.getY(j) * k * 0.6, P.getZ(j) * k); } g.computeVertexNormals(); H.add(g, at(x, 0, z, s, s, s, 0, R.range(0, 6)), ['#8d8a7c', '#76776f', '#9c927c'][R.int(0, 2)]); }
  // Broken shells under the hole. Spearers drop pale things there so a dark back shows against them.
  for (let i = 0; i < 95; i++) { const a = R.range(0, 6.28), r = Math.sqrt(R.next()) * 4.2, s = R.range(0.045, 0.12), g = new THREE.SphereGeometry(1, 7, 4, 0, 6.3, 0, 1.3); H.add(g, at(Math.cos(a) * r * 1.35, 0.01, Math.sin(a) * r, s, s * 0.35, s * 0.75, 0, R.range(0, 6)), ['#f1eee0', '#e4dfca', '#d9d6c4'][R.int(0, 2)]); }
  const g = H.done(), m = new THREE.Mesh(g, wet('#fff', { TINTED: 1, WEED: 1 })); m.position.y = -depth; return m;
}
// The working decoy: a carved fish ten inches long with tin fins and a bent tin tail. No hook.
const PAINT = {
  perch: { body: (x, y) => (y < -0.028 ? C('#f0d9a0') : Math.sin(x * 46) > 0.35 && x < 0.3 && x > -0.36 ? C('#2f4a1c') : y > 0.05 ? C('#5f7a2a') : C('#d2ae34')), fin: '#f0772a' },
  redwhite: { body: x => (x > 0.2 ? C('#e02a1c') : C('#f8f4e8')), fin: '#e02a1c' },
  sucker: { body: (x, y) => (y < -0.02 ? C('#f2e6cc') : Math.sin(x * 15 + 1) > 0.55 ? C('#5b4427') : C('#b48a55')), fin: '#d9a066' },
  // The rare one: a night blue back, gold spots, a white belly and a red throat
  painted: { body: (x, y, z = 0) => (x > 0.15 && x < 0.27 && y < 0.03 ? C('#d8281f') : x > 0.36 ? C('#f3c340') : y < -0.035 ? C('#f6efdc') : Math.sin(x * 40) * Math.cos(z * 46) > 0.45 ? C('#f7cf4e') : C('#1f3f9c')), fin: '#f0b52c' }
};
function carve(kind) {
  const P = PAINT[kind], H = heap(), pts = [[0, 0.5], [0.05, 0.47], [0.085, 0.4], [0.11, 0.28], [0.12, 0.12], [0.11, -0.06], [0.085, -0.24], [0.05, -0.38], [0.03, -0.44]].map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const body = new THREE.LatheGeometry(pts.reverse(), 14); body.rotateZ(-Math.PI / 2); body.scale(1, 1, 0.85); H.add(body, at(0, 0, 0), P.body);
  const fin = (p, m) => { const s = new THREE.Shape(p.map(q => new THREE.Vector2(...q))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); H.add(g, m, P.fin); };
  for (const s of [-1, 1]) { fin([[0.12, 0.07 * s], [-0.02, 0.32 * s], [-0.1, 0.28 * s], [-0.03, 0.07 * s]], at(0.1, -0.02, 0, 1, 1, 1, 0.18 * s)); fin([[0.05, 0.05 * s], [-0.05, 0.19 * s], [-0.1, 0.16 * s], [-0.04, 0.05 * s]], at(-0.2, -0.02, 0)); }
  fin([[0, 0.03], [-0.17, 0.12], [-0.12, 0], [-0.17, -0.12], [0, -0.03]], at(-0.42, 0, 0, 1, 1, 1, 0.5, 0.35)); for (const s of [-1, 1]) H.add(new THREE.SphereGeometry(0.02, 8, 6), at(0.38, 0.03, 0.062 * s), '#15130d'); H.add(new THREE.TorusGeometry(0.022, 0.007, 5, 9), at(0.06, 0.13, 0), '#e8e8e0');
  const m = new THREE.Mesh(H.done(), wet('#fff', { TINTED: 1 })); m.scale.setScalar(10 / 12 / 1.09); return m;
}
// Seven barbed tines on a bar, and a long iron handle. The points are at the origin and it stands up the y axis.
function forge(mat) {
  const H = heap(), rod = (r, h, x, y, c, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, 8); H.add(g, at(x, y + h / 2, 0), c); };
  for (let i = -3; i <= 3; i++) { const x = i * 0.092; rod(0.013, 0.5, x, 0.07, '#c9d2d2'); H.add(new THREE.ConeGeometry(0.026, 0.1, 6), at(x, 0.05, 0, 1, 1, 1, 0, 0, Math.PI), '#eef3f0'); H.add(new THREE.ConeGeometry(0.02, 0.06, 5), at(x + 0.018, 0.14, 0), '#dfe6e2'); }
  H.add(new THREE.BoxGeometry(0.62, 0.075, 0.075), at(0, 0.6, 0), '#8d989a'); rod(0.045, 0.6, 0, 0.62, '#7d888b', 0.032); rod(0.03, 4.4, 0, 1.2, '#6d777b'); H.add(new THREE.CylinderGeometry(0.041, 0.041, 0.5, 9), at(0, 3.2, 0), '#c9512a'); H.add(new THREE.TorusGeometry(0.06, 0.016, 6, 12), at(0, 5.65, 0), '#aab4b5'); return new THREE.Mesh(H.done(), mat);
}
const post = (r, mat) => { const g = new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return new THREE.Mesh(g, mat); };
const span = (m, a, b) => { const d = b.clone().sub(a), n = d.length(); m.position.copy(a); m.scale.set(1, Math.max(0.01, n), 1); m.quaternion.setFromUnitVectors(UP, d.divideScalar(n || 1)); };

export class DarkHouse {
  // It draws with the game's own renderer, because a phone may not give the game a second one.
  constructor(r, depth, plain) {
    this.r = r; this.depth = depth; this.clock = 0; this.size = new THREE.Vector2();
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 80); this.wetS = new THREE.Scene(); this.dryS = new THREE.Scene(); this.wetS.background = null;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), wet('#f0dca8', { FLOOR: 1 })); floor.position.y = -depth; this.wetS.add(floor, bottom(depth));
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: plain ? 0 : 4, type: THREE.UnsignedByteType }); this.rings = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 99, 0)); this.ring = 0;
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...sea, uPic: { value: this.rt.texture }, uSize: { value: new THREE.Vector2() }, uRing: { value: this.rings } }, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vW;uniform sampler2D uPic;uniform vec2 uSize,uHalf;uniform float uT,uGlow;uniform vec4 uRing[5];
void main(){vec2 p=vW.xz,s=.05*vec2(cos(p.x*4.1+p.y*2.+uT*.9)+.6*cos(p.x*9.-uT*1.3+p.y*3.),cos(p.y*4.7-p.x*1.6+uT*.8)+.6*cos(p.y*8.+uT*1.5));
for(int i=0;i<5;i++){vec4 q=uRing[i];vec2 d=p-q.xy;float r=length(d)+.001,w=q.z*3.2,a=q.w*exp(-q.z*1.5)*exp(-pow((r-w)*1.6,2.));a+=q.w*.55*exp(-q.z*1.1)*exp(-r*.5);s+=d/r*a*sin((r-w)*13.);}
vec2 uv=gl_FragCoord.xy/uSize+s*.021;vec3 c=texture2D(uPic,uv).rgb;float sheen=pow(max(0.,s.x*.7+s.y*.7),2.)*.9;vec2 e=uHalf-abs(p);float edge=min(e.x,e.y);
c=c*mix(.55,1.,smoothstep(0.,.5,edge))*uGlow+vec3(.75,.95,.9)*sheen*uGlow;c=mix(c*.35,c,smoothstep(0.,.03,edge));gl_FragColor=vec4(c,1.);}` })); this.dryS.add(this.water);
    this.steel = forge(wet('#fff', { TINTED: 1 })); this.steelUp = forge(dry('#fff', { TINTED: 1 })); this.wetS.add(this.steel); this.dryS.add(this.steelUp); this.rope = post(0.022, wet('#e8dcc0')); this.ropeUp = post(0.022, dry('#e8dcc0', { TINTED: 1 })); this.ropeTop = post(0.022, dry('#e8dcc0', { TINTED: 1 })); this.wetS.add(this.rope); this.dryS.add(this.ropeUp, this.ropeTop);
    this.line = post(0.009, wet('#eef2ea')); this.lineUp = post(0.009, dry('#eef2ea', { TINTED: 1 })); this.wetS.add(this.line); this.dryS.add(this.lineUp); this.stick = post(0.045, dry('#d79a58', { TINTED: 1 })); this.dryS.add(this.stick);
    this.pool = {}; this.shapes = new Map(); this.dirt = this.puffs(); this.wetS.add(this.dirt); this.tip = V(0, SPEAR.rest, 0); this.lean = UP.clone(); this.eye = { x: 0, y: SEAT, z: 0.9 }; this.fit();
  }
  puffs() {
    const n = 160, g = new THREE.BufferGeometry(); this.bits = Array.from({ length: n }, () => ({ p: V(0, -50, 0), v: V(), t: 9, life: 1, k: 0 })); this.bit = 0; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: this.px = { value: 1 } }, vertexShader: 'attribute vec3 look;uniform float uPx;varying vec3 vL;void main(){vL=look;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=uPx*look.x/max(.5,-q.z);}', fragmentShader: 'varying vec3 vL;void main(){float r=length(gl_PointCoord-.5);vec3 c=vL.z<.5?vec3(.62,.6,.42):vL.z<1.5?vec3(.85,1.,.95):vec3(.95,.93,.7);gl_FragColor=vec4(c,vL.y*(vL.z>.5&&vL.z<1.5?smoothstep(.5,.42,r)*smoothstep(.1,.45,r):smoothstep(.5,.05,r)));}' })); m.frustumCulled = false; return m;
  }
  // kind 0 is silt off the floor, 1 is bubbles and 2 is loose scales
  puff(p, n, kind, spread = 1) { for (let i = 0; i < n; i++) { const b = this.bits[this.bit++ % this.bits.length], a = Math.random() * 6.28, s = Math.random() * spread; b.p.set(p.x + Math.cos(a) * s * 0.3, p.y + Math.random() * 0.2, p.z + Math.sin(a) * s * 0.3); b.v.set(Math.cos(a) * s * 0.7, kind === 1 ? 1.6 + Math.random() : kind ? -0.15 : 0.35 * Math.random(), Math.sin(a) * s * 0.7); b.t = 0; b.life = kind === 1 ? 2.4 : 2.6 + Math.random() * 2; b.k = kind; b.s = kind === 1 ? 0.05 + Math.random() * 0.08 : kind ? 0.05 : 0.5 + Math.random() * 0.7; } }
  splash(x, z, k) { this.rings[this.ring++ % 5].set(x, z, 0, k); }
  // The hole turns with the phone: long way across when it lies down, long way up when it stands.
  // Returns true when the screen changed.
  fit() {
    const w = innerWidth, h = innerHeight, tall = h > w, b = this.r.getDrawingBufferSize(this.now ??= new THREE.Vector2()); if (b.equals(this.size) && this.wide === w / h) return false; this.size.copy(b); this.wide = w / h; this.rt.setSize(b.x, b.y); this.water.material.uniforms.uSize.value.copy(b); this.cam.aspect = w / h;
    const H = this.hole = tall ? { w: 3, d: 4.7 } : { w: 5, d: 3 }; this.tall = tall; sea.uHalf.value.set(H.w / 2, H.d / 2); this.water.scale.set(H.w, 1, H.d); this.eye.z = tall ? 0.55 : 0.75; this.eye.y = SEAT;
    const need = Math.max(2 * Math.atan((H.d / 2 + (tall ? 0.7 : 0.42)) / SEAT), 2 * Math.atan((H.w / 2 + 0.2) / SEAT / this.cam.aspect)); this.cam.fov = Math.min(110, need * 180 / Math.PI); this.cam.updateProjectionMatrix(); this.px.value = b.y / 2 / Math.tan(this.cam.fov * Math.PI / 360); if (this.shell && this.shape === tall) return true; this.shape = tall; this.room(H, tall); return true;
  }
  room(H, tall) {
    if (this.shell) { this.dryS.remove(this.shell); this.shell.traverse(o => o.geometry?.dispose()); this.wetS.remove(this.under); this.under.geometry.dispose(); }
    const g = this.shell = new THREE.Group(), w = H.w / 2, d = H.d / 2, box = (mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); g.add(m); return m; };
    const s = new THREE.Shape([[-14, -14], [14, -14], [14, 14], [-14, 14]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[-w - 0.13, -d - 0.13], [-w - 0.13, d + 0.13], [w + 0.13, d + 0.13], [w + 0.13, -d - 0.13]].map(p => new THREE.Vector2(...p)))); const boards = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), dry('#6d4d33', { WOOD: 1 })); boards.position.y = LIP; g.add(boards);
    const ice = dry('#fff', { ICE: 1 }), trim = dry('#8a6239'); for (const k of [-1, 1]) { box(ice, k * (w + 0.1), LIP / 2 - 0.1, 0, 0.2, LIP, H.d + 0.4); box(ice, 0, LIP / 2 - 0.1, k * (d + 0.1), H.w + 0.4, LIP, 0.2); box(trim, k * (w + 0.14), LIP, 0, 0.12, 0.09, H.d + 0.4); box(trim, 0, LIP, k * (d + 0.14), H.w + 0.4, 0.09, 0.12); }
    // Your boots on the near edge, a thermos, and the coiled rope
    const boot = heap(); for (const k of [-1, 1]) { const toe = new THREE.SphereGeometry(1, 16, 10); boot.add(toe, at(k * 0.42, 0.2, 0, 0.21, 0.2, 0.34, 0, k * -0.16), '#5b4632'); boot.add(new THREE.CapsuleGeometry(0.2, 0.5, 6, 14), at(k * 0.46, 0.22, 0.42, 1, 1, 1, Math.PI / 2, k * -0.16), '#39424a'); boot.add(new THREE.BoxGeometry(0.42, 0.07, 1), at(k * 0.43, 0.04, 0.15, 1, 1, 1, 0, k * -0.16), '#201c18'); for (let i = 0; i < 4; i++) boot.add(new THREE.BoxGeometry(0.2, 0.025, 0.03), at(k * (0.43 + i * 0.012), 0.42, 0.1 + i * 0.11, 1, 1, 1, 0, k * -0.16), '#d8c69a'); }
    const B = new THREE.Mesh(boot.done(), dry('#fff', { TINTED: 1 })); B.position.set(tall ? 0 : -0.5, LIP, d + 0.52); g.add(B);
    const kit = heap(), tx = tall ? w - 0.15 : w + 0.75, tz = tall ? d + 0.85 : -0.4; kit.add(new THREE.CylinderGeometry(0.17, 0.17, 0.75, 16), at(tx, 0.37, tz), '#2f6b46'); kit.add(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 16), at(tx, 0.85, tz), '#c8d0d0'); const cx = tall ? -w + 0.1 : -w - 0.8, cz = tall ? -d - 0.75 : -0.6; for (let i = 0; i < 5; i++) kit.add(new THREE.TorusGeometry(0.34 - i * 0.03, 0.028, 6, 26), at(cx + 0.02 * i, 0.04 + i * 0.035, cz, 1, 1, 1, Math.PI / 2 + 0.05 * (i % 2)), '#d9caa2'); const K = new THREE.Mesh(kit.done(), dry('#fff', { TINTED: 1 })); K.position.y = LIP; g.add(K); this.dryS.add(g);
    const U = heap(), wall = (x, z, sx, sz) => U.add(new THREE.BoxGeometry(sx, 0.62, sz, 1, 3, 1), at(x, -0.31, z), (_, y) => C('#6fc4b0').lerp(C('#a4ead6'), clamp(1 + y / 0.62))); for (const k of [-1, 1]) { wall(k * (w + 0.1), 0, 0.2, H.d + 0.4); wall(0, k * (d + 0.1), H.w + 0.4, 0.2); } this.under = new THREE.Mesh(U.done(), wet('#fff', { TINTED: 1, WALL: 1 })); this.wetS.add(this.under);
  }
  // Turn the spear so that the handle comes up through the hole, clear of the ice and the boards. Returns where it
  // crosses the top edge. The tip may be far out under the ice, so the bottom edge of the ice counts too.
  gate(tip) {
    const L = this.lean, k = (RIM - tip.y), t = clamp((RIM - UNDER) / k, 0, 0.9), g = V(0, RIM, 0); for (const [a, half] of [['x', this.hole.w / 2 - 0.09], ['z', this.hole.d / 2 - 0.09]]) { const low = tip.y < UNDER ? [(-half - t * tip[a]) / (1 - t), (half - t * tip[a]) / (1 - t)] : [-half, half]; g[a] = clamp(tip[a] + L[a] / Math.max(0.05, L.y) * k, Math.max(-half, low[0]), Math.min(half, low[1])); }
    L.copy(g).sub(tip).normalize(); return g;
  }
  setDecoy(kind) { if (this.kind === kind) return; this.kind = kind; if (this.fake) this.wetS.remove(this.fake); this.fake = (this.fakes ??= {})[kind] ??= carve(kind); this.wetS.add(this.fake); }
  // Where a point on the screen meets the water, and back again. Both use the still eye that the sim aims from.
  steady() { this.cam.position.set(this.eye.x, this.eye.y, this.eye.z); this.cam.lookAt(0, 0, this.tall ? 0.12 : 0.03); this.cam.updateMatrixWorld(); }
  toWater(px, py) { this.steady(); const v = V(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(this.cam).sub(this.cam.position), k = -this.cam.position.y / v.y; return { x: this.cam.position.x + v.x * k, z: this.cam.position.z + v.z * k }; }
  toScreen(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  body(f) {
    let s = this.shapes.get(f.id); if (s) return s; s = this.pool[f.kind]?.pop(); if (!s) {
      const src = makeFish(f.kind), uni = { uBend: { value: 0.1 }, uPhase: { value: 0 }, uCurl: { value: 0 }, uMap: { value: src.children[0].material.map } }, m = wet('#fff', { FISH: 1 }, uni), g = new THREE.Group(); for (const c of src.children) g.add(new THREE.Mesh(c.geometry, m));
      // From above you see the paired fins, which the side picture leaves flat against the body
      const pale = { perch: '#d9772e', walleye: '#b9a55c', muskie: '#a08050' }[f.kind] ?? '#a0823f', fins = heap(), long = f.kind === 'perch' ? 0.42 : 0.24; for (const k of [-1, 1]) for (const [x, n] of [[0.5 - long, 1], [f.kind === 'perch' ? 0.18 : -0.02, 0.8]]) { const q = new THREE.ShapeGeometry(new THREE.Shape([[0.02, 0.025], [-0.025, 0.1], [-0.065, 0.095], [-0.04, 0.025]].map(([a, b]) => new THREE.Vector2(a * n, b * n * k)))); q.rotateX(-Math.PI / 2); fins.add(q, at(x, -0.045, 0, 1, 1, 1, 0.25 * k), pale); } const F = new THREE.Mesh(fins.done(), wet('#fff', { TINTED: 1 })); g.add(F);
      for (const c of g.children) c.frustumCulled = false; const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.42).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0.4 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uA;void main(){vec2 p=(vU-.5)*2.;gl_FragColor=vec4(.03,.1,.08,uA*smoothstep(1.,.1,length(p)));}' })); s = { kind: f.kind, g, uni, F, shade };
    } this.wetS.add(s.g, s.shade); this.shapes.set(f.id, s); return s;
  }
  update(dt, S) {
    this.clock += dt; sea.uT.value = this.clock; for (const q of this.rings) q.z += dt; this.setDecoy(S.kind); const T = this.clock, seen = new Set();
    for (const f of S.fish) { seen.add(f.id); const s = this.body(f), u = s.uni; s.g.position.set(f.x, f.y, f.z); s.g.scale.setScalar(f.L); s.g.rotation.set(0, -f.dir, 0); u.uPhase.value = f.phase * 1.6; u.uBend.value = 0.09 + Math.min(0.2, f.v * 0.018); u.uCurl.value = f.curl; s.F.rotation.x = 0.06 * Math.sin(T * 3 + f.id); const up = clamp(1 + f.y / this.depth, 0, 1); s.shade.position.set(f.x, 0.03 - this.depth, f.z); s.shade.rotation.y = -f.dir; s.shade.scale.setScalar(f.L * (1 + up * 0.5)); s.shade.material.uniforms.uA.value = 0.62 - up * 0.42; }
    for (const [id, s] of this.shapes) if (!seen.has(id)) { this.wetS.remove(s.g, s.shade); this.shapes.delete(id); (this.pool[s.kind] ??= []).push(s); }
    // Decoy, its line and the stick
    const D = S.decoy, top = V(0, 0, 0), F = this.fake; F.position.set(D.x + D.knock * 0.3 * Math.sin(T * 30), D.y, D.z); F.rotation.set(0, -D.turn, 0.05 * Math.sin(T * 2) + D.pop * 0.45, 'YXZ'); F.rotateX(0.3 * D.pop * Math.sin(T * 26) + 0.06 * Math.sin(T * 9) * Math.min(1, D.v)); const eye = V(0.05, 0.12, 0).applyMatrix4((F.updateMatrix(), F.matrix)), hang = V(this.tall ? 0 : -0.05, 1.35 + 0.5 * D.pop, this.tall ? -0.2 : -0.25); hang.x += D.x * 0.35; hang.z += D.z * 0.3; span(this.line, eye, hang); span(this.lineUp, top.set(lerp(eye.x, hang.x, -eye.y / (hang.y - eye.y)), 0, lerp(eye.z, hang.z, -eye.y / (hang.y - eye.y))), hang); span(this.stick, hang, V(-this.hole.w / 2 - 2.6, 1.7, this.tall ? -this.hole.d / 2 + 0.6 : -1));
    // The spear. It rests on a slant toward your right hand, and straightens along your eye as it flies.
    const P = S.spear, p = P ? S.sight(P.y, P.aim) : S.sight(SPEAR.rest + 0.03 * Math.sin(T * 1.3)), hand = V(this.tall ? 1.7 : 2.7, 3.6, this.tall ? 2.6 : 2), tip = V(p.x, p.y, p.z), lean = (P && !P.from ? V(this.eye.x + 0.7, this.eye.y, this.eye.z + 0.5) : hand).clone().sub(tip).normalize(); this.lean.lerp(lean, 1 - Math.exp(-dt * (P ? 12 : 7))).normalize(); const gate = this.gate(tip); this.tip.copy(tip);
    for (const m of [this.steel, this.steelUp]) { m.position.copy(tip); m.quaternion.setFromUnitVectors(UP, this.lean); m.rotateY(0.5); }
    // A slanted head would push its end tines into the lake floor, so it rides up by that much
    const side = V(0.3, 0, 0).applyQuaternion(this.steel.quaternion), lift = Math.max(0, 0.02 - this.depth - (tip.y - Math.abs(side.y))); if (lift) for (const m of [this.steel, this.steelUp]) m.position.y += lift;
    // The rope follows the handle. When the handle is all under water, the rope bends over the edge of the hole.
    const end = tip.clone().addScaledVector(this.lean, SHAFT), grip = V(hand.x + 0.4, 4, hand.z), deep = end.y < RIM; end.y += lift; for (const m of [this.rope, this.ropeUp]) span(m, end, deep ? gate : grip); this.ropeTop.visible = deep; if (deep) span(this.ropeTop, gate, grip); if (P && P.y < -1 && !P.from && Math.random() < dt * 60) this.puff(tip, 1, 1, 0.3);
    const A = this.dirt.geometry.attributes; this.bits.forEach((b, i) => { b.t += dt; b.v.multiplyScalar(Math.exp(-dt * (b.k === 1 ? 0.2 : 1.1))); b.p.addScaledVector(b.v, dt); const k = b.t / b.life, on = k < 1 && b.p.y < 0; A.position.setXYZ(i, b.p.x, b.p.y, b.p.z); A.look.setXYZ(i, on ? b.s * (b.k ? 1 : 0.6 + k * 1.6) : 0, on ? (b.k === 0 ? 0.34 : 0.8) * (1 - k) : 0, b.k); }); A.position.needsUpdate = A.look.needsUpdate = true;
    this.steady(); const c = this.cam; c.position.x += Math.sin(T * 0.7) * 0.012; c.position.y += Math.sin(T * 1.1) * 0.014; c.updateMatrixWorld();
  }
  render() {
    const r = this.r, was = r.getClearColor(this.wasC ??= new THREE.Color()).clone(), alpha = r.getClearAlpha(), space = r.outputColorSpace, sh = r.shadowMap.needsUpdate; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.rt); r.setClearColor(sea.uDeep.value, 1); r.clear(); r.render(this.wetS, this.cam); r.setRenderTarget(null); r.setClearColor(0x050607, 1); r.clear(); r.render(this.dryS, this.cam);
    r.outputColorSpace = space; r.shadowMap.needsUpdate = sh; r.setClearColor(was, alpha);
  }
  // Build every fish and shader while the screen is dark, so the first pike does not make the game stumble
  async prime(kinds) { const made = kinds.map((kind, i) => this.body({ id: `p${i}`, kind })), r = this.r, space = r.outputColorSpace; r.outputColorSpace = THREE.LinearSRGBColorSpace; const built = Promise.all([[this.wetS, this.cam], [this.dryS, this.cam]].map(([s, c]) => r.compileAsync(s, c).catch(() => {}))); r.outputColorSpace = space; await Promise.race([built, new Promise(done => setTimeout(done, 3000))]); this.steady(); this.render(); return made.length; }
}
