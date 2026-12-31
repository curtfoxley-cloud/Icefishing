import * as THREE from 'three';
import { makeLure } from './tackle.js';
import { painted } from './fish.js';
import { SECOND } from './second.js';
import { clamp, lerp } from '../sim/rng.js';

// The underwater camera. It hangs beside the lure on its own cable and shows what the
// fish simulation is doing, so a fish on the screen is a fish that can bite. One unit is
// one foot here. The second rod hangs in the same water, and the camera turns to it when
// something takes an interest. Nothing uses the lights above the ice: every part has the same small
// shader, which fades into the color of that lake's water.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const water = { uDeep: { value: C('#000') }, uTop: { value: C('#000') }, uHaze: { value: 0.2 }, uSun: { value: 1 }, uLamp: { value: 0 }, uT: { value: 0 }, uLid: { value: 20 } };
const SEE = `uniform vec3 uDeep,uTop;uniform float uHaze,uSun,uLamp,uT,uLid;
vec3 wash(vec3 d){return mix(uDeep,uTop,smoothstep(-.35,.95,d.y));}`;
const VERT = `varying vec3 vW,vN;varying vec2 vU;varying vec3 vC;uniform float uT;
#ifdef FISH
uniform float uBend,uPhase;
#endif
#ifdef TINTED
attribute vec3 color;
#endif
void main(){vec3 p=position,n=normal;vU=uv;vC=vec3(1.);
#ifdef TINTED
vC=color;
#endif
#ifdef FISH
float b=.5-p.x;p.z+=uBend*(.12+b*b)*sin(uPhase-b*4.2);
#endif
#ifdef WEED
p.x+=sin(uT*.7+p.z*2.+p.x*3.)*uv.y*uv.y*.16;p.z+=sin(uT*.5+p.x*2.)*uv.y*uv.y*.12;
#endif
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `varying vec3 vW,vN;varying vec2 vU;varying vec3 vC;uniform vec3 uColor;${SEE}
#ifdef FLOOR
uniform vec3 uBed;
float bit(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bit(i),bit(i+vec2(1.,0.)),f.x),mix(bit(i+vec2(0.,1.)),bit(i+vec2(1.,1.)),f.x),f.y)-.5;}
#endif
#ifdef FISH
uniform sampler2D uMap;
#endif
void main(){vec3 col=uColor*vC;
#ifdef FISH
vec4 m=texture2D(uMap,vU);if(m.a<.4)discard;col*=pow(m.rgb,vec3(.4545));
#endif
vec3 v=vW-cameraPosition;float far=length(v);vec3 d=v/far,n=normalize(vN);if(dot(n,d)>0.)n=-n;
float up=.5+.5*n.y,lamp=uLamp*max(0.,-dot(n,d))/(1.+far*far*.035);
#ifdef FLOOR
// uBed: how much the floor is rippled like sand, how grainy it is, and how blotchy
float g=sin(vW.x*3.1+sin(vW.z*2.3)*1.7)*sin(vW.z*2.7+sin(vW.x*1.9)*1.3);col*=.86+uBed.z*g+uBed.y*(grain(vW.xz*9.)+grain(vW.xz*23.+4.))*2.*exp(-far*.14);
float rip=sin(vW.z*8.+vW.x*1.6+sin(vW.x*1.3+vW.z*.4)*1.5+sin(vW.x*3.7)*.35);col*=1.+uBed.x*(rip*abs(rip)*.5+rip*.5)*exp(-far*.12);
#endif
col*=uSun*(.42+.78*up)*(.94+.06*sin(vW.x*5.+uT)*sin(vW.z*4.-uT*.8))+lamp;
gl_FragColor=vec4(mix(wash(d),col,exp(-far*uHaze)),1.);}`;
const mat = (color, defines = {}, own = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines, uniforms: { ...water, uColor: { value: C(color).convertLinearToSRGB() }, ...own }, side: THREE.DoubleSide });

// Everything on the bottom, as one mesh. `kind` is a spot's `litter`, or else its `bottom`:
// weeds, sand, gravel, mud, rock or reef (boulders), wood (stumps and fallen logs), trees (drowned
// trees that still stand), or plain, for a spot where nobody has confirmed what is down there.
function litter(kind, rand, depth) {
  const pos = [], nor = [], uv = [], col = [], idx = [], c = C('#000');
  const add = (g, m, color, flex) => { g.applyMatrix4(m); const at = pos.length / 3, P = g.attributes.position; c.set(color).convertLinearToSRGB(); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); uv.push(0, flex ? g.attributes.uv.getY(i) : 0); col.push(c.r, c.g, c.b); } if (g.index) for (const i of g.index.array) idx.push(at + i); else for (let i = 0; i < P.count; i++) idx.push(at + i); };
  const place = (x, z, s, tilt = 0) => new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt * (rand() - 0.5), rand() * 6.28, tilt * (rand() - 0.5))), V(s, s, s));
  // Keep the ground under both lures clear, and more in back than in front.
  const at = near => { let x, z; do { x = (rand() - 0.5) * 15; z = 1.2 - rand() * 11; } while (Math.hypot(x, z) < near || (z > -0.6 && Math.abs(x) < 2.4) || Math.hypot(x - TWO.x, z - TWO.z) < near || (z > TWO.z - 0.5 && Math.abs(x - TWO.x) < 1.5)); return [x, z]; };
  // A log or a limb, left out if it would lie across either lure or its line
  const long = (g, m, color) => { const P = g.attributes.position, a = V().fromBufferAttribute(P, 0).applyMatrix4(m), b = V().fromBufferAttribute(P, P.count - 1).applyMatrix4(m), p = V(); for (let i = 0; i <= 12; i++) { p.lerpVectors(a, b, i / 12); if (Math.hypot(p.x, p.z) < 0.9 || Math.hypot(p.x - TWO.x, p.z - TWO.z) < 0.9) return; } add(g, m, color); };
  const rock = (x, z, s) => { const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, a = rand() * 9; for (let i = 0; i < P.count; i++) { const p = V().fromBufferAttribute(P, i), k = 1 + 0.17 * Math.sin(p.x * 3 + a) * Math.sin(p.y * 4 + a) + 0.12 * Math.sin(p.z * 5 + a * 2); P.setXYZ(i, p.x * k * 1.25, p.y * k * 0.72, p.z * k); } g.computeVertexNormals(); add(g, place(x, z, s, 0.5), ['#7d7a70', '#6a6b68', '#8b8371'][rand() * 3 | 0]); };
  if (kind === 'weeds') for (let i = 0; i < 46; i++) { const [x, z] = at(1.3), h = 1 + rand() * 2.6; for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(0.1 + rand() * 0.12, h, 1, 5); g.translate((rand() - 0.5) * 0.3, h / 2, 0); add(g, place(x, z, 1, 0.35), ['#5c7a34', '#6f8a3a', '#4c6a35', '#7f7f3c'][rand() * 4 | 0], true); } }
  if (kind === 'reef' || kind === 'rock') for (let i = 0; i < 26; i++) { const [x, z] = at(1.4); rock(x, z, 0.25 + rand() * rand() * 1.5); }
  const close = i => [[-2.2, -1.5], [1.5, -2.2], [-0.8, -3.6]][i].map(v => v + rand() * 0.5);          // a few that you can always make out, even in dark water
  if (kind === 'wood') for (let i = 0; i < 8; i++) { const [x, z] = i < 3 ? close(i) : at(1.9), h = 0.7 + rand() * 1.7, g = new THREE.CylinderGeometry(0.2, 0.42, h, 9, 3); g.translate(0, h / 2, 0); add(g, place(x, z, 0.8 + rand() * 0.6, 0.3), '#5b4632'); if (rand() > 0.4) { const l = new THREE.CylinderGeometry(0.1, 0.16, 3.4, 7); l.rotateZ(1.5); l.translate(0, 0.15, 0); long(l, place(x + rand(), z - 1, 1, 0.1), '#64503a'); } }
  if (kind === 'gravel') for (let i = 0; i < 230; i++) { const [x, z] = at(0.35), s = 0.05 + rand() * rand() * 0.2, g = new THREE.IcosahedronGeometry(1, s > 0.15 ? 1 : 0); g.scale(1.2, 0.6, 0.9); g.translate(0, 0.25, 0); add(g, place(x, z, s, 0.4), ['#8f8778', '#6f6c66', '#a3947b', '#7c6a58', '#b1a895'][rand() * 5 | 0]); }
  if (kind === 'trees') {
    const limb = (m, len, r) => { const l = new THREE.CylinderGeometry(r * 0.35, r, len, 6); l.translate(0, len / 2, 0); return [l, m]; };
    for (let i = 0; i < 7; i++) {          // the trunks go up through the ice when the water is shallow
      const [x, z] = i < 3 ? close(i) : at(2.1), h = Math.max(4, Math.min(depth + 2, 13)) * (0.7 + rand() * 0.4), r = 0.2 + rand() * 0.16, base = place(x, z, 1, 0.16), t = new THREE.CylinderGeometry(r * 0.55, r * 1.25, h, 9, 4); t.translate(0, h / 2, 0); add(t, base.clone(), ['#5f5243', '#6b5f50', '#544838'][i % 3]);
      for (let k = 0, n = 4 + (rand() * 4 | 0); k < n; k++) { const up = h * (0.22 + 0.7 * rand()), m = base.clone().multiply(new THREE.Matrix4().makeTranslation(0, up, 0)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, rand() * 6.28, 0.95 + rand() * 0.6, 'YXZ'))), [l, q] = limb(m, 0.7 + rand() * 1.9, 0.055 + rand() * 0.04); long(l, q, '#5c4f40'); }
    }
    for (let i = 0; i < 4; i++) { const [x, z] = at(2.2), l = new THREE.CylinderGeometry(0.09, 0.17, 3.6, 7); l.rotateZ(1.5); l.translate(0, 0.14, 0); long(l, place(x, z - 0.8, 1, 0.1), '#64503a'); }
  }
  const pebbles = { weeds: 0, mud: 2, gravel: 0 }[kind] ?? 9; for (let i = 0; i < pebbles; i++) { const [x, z] = at(0.7); rock(x, z, 0.05 + rand() * 0.13); }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g;
}

const FLOORS = { weeds: '#7c7350', sand: '#b09a70', reef: '#8d846c', rock: '#8d846c', mud: '#6b5a42', wood: '#6e5a40', gravel: '#8f836c', trees: '#66573f', plain: '#7f7560' };
const BEDS = { sand: [0.34, 0.06, 0.05], gravel: [0, 0.34, 0.08], mud: [0, 0.05, 0.1], plain: [0, 0.1, 0.08] };          // see uBed in the shader
const TIME = { morning: 0.72, day: 1, night: 0.05 };

const TWO = V(SECOND.x * 3.28, 0, (SECOND.z + 1.62) * 3.28), ZERO = V(), LID = 0.17;      // the second hole, from the first, and how high the holes are
const UP = V(0, 1, 0), KNOT = 0.15, MUD = 0.06;      // the knot is this far above the middle of a lure, and the floor this far under the deepest a lure can go
const keen = (list, ...states) => list.some(f => states.includes(f.state));

export class Below {
  // model(id) returns the game's own fish, so the two views share shapes and pictures.
  constructor(model) {
    this.model = model; const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1.5, 0.08, 60);
    const back = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: water, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;${SEE}void main(){vec3 d=normalize(vD);float a=atan(d.x,-d.z);float ray=pow(max(0.,sin(a*9.+uT*.11)*sin(a*5.3-uT*.07)),2.)*smoothstep(-.1,.9,d.y)*.1*uSun;gl_FragColor=vec4(wash(d)+uTop*ray,1.);}` })); back.renderOrder = -1; this.back = back; s.add(back);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), mat('#888', { FLOOR: 1 }, { uBed: { value: V(0, 0.07, 0.14) } })); s.add(this.floor);
    this.stuff = new THREE.Mesh(new THREE.BufferGeometry(), mat('#fff', { TINTED: 1, WEED: 1 })); s.add(this.stuff);
    // The ice overhead, and the bright hole in it.
    this.lid = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(Math.PI / 2), mat('#a9c3cc')); this.hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24).rotateX(Math.PI / 2), mat('#fff')); this.hole2 = this.hole.clone(); this.hole2.position.set(TWO.x, 0, TWO.z); s.add(this.lid, this.hole, this.hole2);
    const rig = () => { const L = makeLure(), line = new THREE.Mesh(new THREE.BoxGeometry(0.011, 1, 0.011).translate(0, 0.5, 0), mat('#c9d4d6')); L.scale.setScalar(6); L.traverse(o => { if (o.isMesh) o.material = mat('#' + o.material.color.getHexString()); }); s.add(L, line); return [L, line]; };
    [this.lure, this.line] = rig(); [this.lure2, this.line2] = rig(); this.watch = 0; this.onTwo = false; this.aim = V();
    const n = 90, p = new Float32Array(n * 3).map(() => Math.random()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.specks = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...water, uEye: { value: V() }, uPx: { value: 1 } }, vertexShader: `uniform vec3 uEye;uniform float uT,uPx;varying float vA;void main(){vec3 b=vec3(9.,6.,9.),p=position*b+vec3(uT*.05,-uT*.035,sin(uT*.2+position.x*9.)*.2);p=mod(p-uEye+b*.5,b)-b*.5+uEye;vec4 q=viewMatrix*vec4(p,1.);vA=smoothstep(.3,1.2,-q.z)*smoothstep(4.6,2.,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=uPx*(.6+position.y)/max(.3,-q.z);}`, fragmentShader: `varying float vA;${SEE}void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(uTop*1.25+uLamp*.3,vA*.55*smoothstep(.5,.15,r));}` })); this.specks.frustumCulled = false; s.add(this.specks);
    this.swimmers = new Map(); this.spare = {}; this.at = 1; this.clock = 0;
  }
  // What this spot looks like down there.
  setSpot(lake, spot, time, light = 1) {
    const w = { ...lake.water, ...spot.water }, k = TIME[time] * light, key = `${lake.id} ${spot.id} ${spot.depth}`, tint = C(w.color).convertLinearToSRGB(), deep = 1 - clamp(spot.depth / 110) * 0.45;
    water.uTop.value.copy(tint).multiplyScalar((0.13 + k) * deep * 1.35); water.uDeep.value.copy(tint).multiplyScalar((0.09 + k * 0.55) * deep); water.uSun.value = (0.1 + k) * deep * 1.35; water.uLamp.value = time === 'night' ? 2.2 : 0.65; water.uHaze.value = 1.9 / w.see;
    if (this.key === key) return; this.key = key; this.bottom = spot.depth; let q = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const rand = () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296);
    this.stuff.geometry.dispose(); const kind = spot.litter ?? spot.bottom, floor = spot.litter && spot.litter !== 'wood' ? spot.litter : spot.bottom; this.stuff.geometry = litter(kind, rand, spot.depth); this.floor.material.uniforms.uBed.value.set(...(BEDS[floor] ?? [0, 0.14, 0.12])); this.stuff.position.y = this.floor.position.y = -spot.depth - MUD; this.floor.material.uniforms.uColor.value.set(FLOORS[floor] ?? '#7a6b50').convertLinearToSRGB(); this.at = 1;
    for (const s of this.swimmers.values()) this.drop(s); this.swimmers.clear();
  }
  take(id) {
    const free = this.spare[id]?.pop(); if (free) { free.mesh.visible = true; return free; }
    const src = this.model(id), uni = { uBend: { value: 0.1 }, uPhase: { value: Math.random() * 6 }, uMap: { value: src.children[0].material.map } }, m = mat('#fff', { FISH: 1 }, uni), mesh = new THREE.Group();
    for (const c of src.children) { const o = new THREE.Mesh(c.geometry, m); o.frustumCulled = false; mesh.add(o); } this.scene.add(mesh); return { id, mesh, uni };
  }
  drop(s) { s.mesh.visible = false; s.seen = false; (this.spare[s.id] ??= []).push(s); }

  // o: { fish, clock, lure: depth, kind, bait, tug, fight, paint, two: { fish, clock, lure, bait, tug, robbed } }
  // robbed is true just after a fish took the second rod's bait. paint(id) asks for a fish's picture.
  update(dt, o) {
    this.clock += dt; water.uT.value = this.clock; const F = o.fight, D = F ? null : o.two, d = F ? Math.min(F.line, this.bottom) : o.lure;
    if (D && (!D.robbed || this.deep2 === undefined)) this.deep2 = D.lure; this.watch = D && (D.robbed || keen(D.fish, 'strike') || (keen(D.fish, 'inspect') && !keen(o.fish, 'inspect', 'strike'))) ? 2 : this.watch - dt; const two = this.onTwo = !!D && this.watch > 0 && !keen(o.fish, 'strike'), see = two ? this.deep2 : d, k = 1 - Math.exp(-dt * (2.2 + Math.abs(see - this.at) * 2)); this.at += (see - this.at) * k; const aim = this.aim.lerp(two ? TWO : ZERO, 1 - Math.exp(-dt * 6));
    const back = F ? 2.9 + Math.min(4, F.fish.length / 12) * 0.75 : 2.5; this.off = lerp(this.off ?? 2.5, back, 1 - Math.exp(-dt * 2)); const eye = this.cam.position, y = Math.max(-this.bottom + 0.75, -this.at + 0.3); const pan = this.pan = lerp(this.pan ?? 0, F ? this.swimmers.get(F.fish.id)?.mesh.position.x ?? 0 : 0, 1 - Math.exp(-dt * 3)); eye.set(aim.x + pan + Math.sin(this.clock * 0.23) * 0.16, y + Math.sin(this.clock * 0.31) * 0.05, aim.z + this.off); this.cam.lookAt(aim.x + pan, -this.at + 0.05, aim.z); this.back.position.copy(eye); this.specks.material.uniforms.uEye.value.copy(eye);
    this.lid.visible = this.hole.visible = this.at < 16; this.lid.position.y = 0.2; this.hole.position.y = this.hole2.position.y = LID; this.hole2.visible = this.lid.visible && !!o.drilled;
    const want = new Set(); let mouth = null;
    if (F) { want.add(F.fish.id); mouth = this.swim(dt, F.fish, o, F); } else mouth = this.school(dt, o.fish, o, ZERO, want);
    // Fish by the second rod that only pass by are left out until the camera is over there: the water hides them anyway.
    const jaw = D && this.school(dt, two ? D.fish : D.fish.filter(f => f.state !== 'roam'), { ...D, paint: o.paint }, TWO, want); this.lure2.visible = this.line2.visible = !!D && D.lure > 0.3;
    if (this.lure2.visible) { const L = this.lure2; L.userData.pick('hook', D.bait); L.position.set(TWO.x, -D.lure - Math.min(0.25, Math.abs(D.tug) * 0.1), TWO.z); L.rotation.set(0, Math.sin(this.clock * 0.6) * 0.8, 0); if (jaw) L.position.copy(jaw); this.rest(L); this.string(this.line2, L, TWO, 0.05); }
    for (const [id, s] of this.swimmers) if (!want.has(id)) { this.drop(s); this.swimmers.delete(id); }
    const L = this.lure, tug = Math.min(0.25, Math.abs(o.tug ?? 0) * 0.1); L.userData.pick(o.kind, o.bait); const hang = this.shank(o.kind, o.bait); L.position.set(0, Math.min(hang, d) - d - tug, 0); if (mouth) { L.position.copy(mouth); L.position.y += hang; } L.rotation.set(Math.sin(this.clock * 2.1) * 0.12, Math.sin(this.clock * 0.7) * 0.7 + clamp((d - (this.was ?? d)) / Math.max(dt, 1e-3) * 0.1, -0.5, 0.5), 0); this.was = d;
    this.rest(L); this.string(this.line, L, ZERO, KNOT);
  }
  // A lure lies on the floor and never sinks into it, whatever bait hangs below the hook
  rest(L) {
    const m = this.turned ??= new THREE.Matrix4(), v = this.point ??= V(); let low = 0; L.updateMatrixWorld(true);
    if (L.position.y > 0.65 - this.bottom) return;
    L.traverseVisible(c => { if (!c.isMesh) return; const P = c.geometry.attributes.position; m.copy(c.matrixWorld); for (let i = 0; i < P.count; i++) low = Math.min(low, v.fromBufferAttribute(P, i).applyMatrix4(m).y - L.position.y); });
    L.position.y = Math.max(L.position.y, 0.01 - this.bottom - MUD - low);
  }
  // Run a line from the knot on a lure to the middle of its hole. A fish pulls the lure off to one side,
  // so a line drawn straight up would go through the ice beside the hole.
  string(line, L, hole, knot) {
    const a = line.position.set(0, knot, 0).applyQuaternion(L.quaternion).add(L.position), to = (this.pull ??= V()).set(hole.x, Math.max(LID, a.y + 0.05), hole.z).sub(a), n = to.length();
    line.scale.set(0.8, n, 0.8); line.quaternion.setFromUnitVectors(UP, to.divideScalar(n));
  }
  // Every fish near one hole. Returns the mouth of the one that has the bait. A fish whose picture is not
  // painted yet waits for it while it is far off, and is painted on the spot once it is at the bait.
  school(dt, list, o, at, want) {
    let mouth = null;
    for (const f of list) {
      if (Math.hypot(f.x, f.z) > 18) continue; if (!painted(f.species) && !['inspect', 'strike'].includes(f.state)) { o.paint?.(f.species); continue; }
      const key = at === TWO ? `2 ${f.id}` : f.id; want.add(key); const m = this.swim(dt, f, o, null, at, key); if (f.state === 'strike') mouth = m;
    } return mouth;
  }
  // How far the hook hangs below the knot, so a fish bites the hook and not the middle of a spoon
  shank(kind, bait) {
    const key = `${kind} ${bait}`, L = this.lure; if (this.hung?.key === key) return this.hung.y;
    const turn = L.rotation.clone(); L.rotation.set(0, 0, 0); L.updateMatrixWorld(true); const box = new THREE.Box3(); L.traverseVisible(c => { if (c.isMesh) box.expandByObject(c); }); L.rotation.copy(turn);
    this.hung = { key, y: box.isEmpty() ? 0 : Math.max(0, L.position.y - box.min.y) * 0.85 }; return this.hung.y;
  }
  // Put one fish where the simulation says it is. It noses in from the side, so you see all of it.
  swim(dt, f, o, F, at = ZERO, key = f.id) {
    let s = this.swimmers.get(key); const L = f.length / 12; if (!s) { s = this.take(f.species); this.swimmers.set(key, s); s.seen = false; s.side = Math.sign(f.x ?? 1) || 1; }
    const to = this.to ??= V(), M = s.mesh; let turn, pitch = 0, beat = 5, bend = 0.09, quick = 5;
    if (F) {      // a beaten fish at the top hangs with its mouth under the hole, ready to land
      const run = F.state === 'run'; s.side = Math.sign(Math.cos(F.side)) || 1; const x = s.side * (0.2 + clamp(F.reach) * 1.6); to.set(F.atHole && !run ? s.side * 0.43 * L : x * 0.7, -Math.min(F.line, this.bottom - 0.2), -0.3); turn = run ? (s.side > 0 ? 0 : Math.PI) : (s.side > 0 ? Math.PI - 0.5 : 0.5); pitch = run ? -0.35 : 0.55; beat = run ? 17 : 9; bend = run ? 0.2 : 0.15; quick = 4;
    } else if (f.state === 'roam' || f.state === 'leave') {
      const z = -Math.sqrt(f.z * f.z + 0.6) + 0.2, sz = -f.z / Math.sqrt(f.z * f.z + 0.6); to.set(f.x, -f.depth, z); turn = Math.atan2(-Math.sin(f.dir) * sz, Math.cos(f.dir)); beat = 4 + f.speed * 2; if (Math.abs(f.x) > 1) s.side = Math.sign(f.x);
    } else {
      const r = Math.hypot(f.x, f.z), poke = Math.max(0, 1 - Math.abs(o.clock - (f.lastNibble ?? -9) - 0.12) / 0.16), gap = f.state === 'strike' ? 0 : Math.max(0, r - 0.25) + (0.22 + 0.75 * (1 - clamp(f.interest))) * (1 - poke), a = 0.42 * Math.sin(f.id * 2.4) + 0.12 * Math.sin(this.clock * 0.5 + f.id);
      const hx = s.side * Math.cos(a), hz = -Math.abs(Math.sin(a)) - 0.12; pitch = clamp((f.depth - o.lure) * 0.25, -0.5, 0.5) + 0.05 * Math.sin(this.clock * 0.9 + f.id); const reach = gap + 0.488 * L; to.set(hx * reach, -f.depth - (f.state === 'strike' ? Math.abs(o.tug ?? 0) * 0.12 : 0), hz * reach); turn = Math.atan2(hz, -hx); beat = f.state === 'strike' ? 15 : f.state === 'approach' ? 9 : 3.2; bend = f.state === 'strike' ? 0.17 : 0.07; quick = f.state === 'strike' || poke > 0 ? 14 : 4;
    }
    to.x += at.x; to.z += at.z; to.y = Math.max(-this.bottom + 0.13 * L, Math.min(-0.3, to.y)); if (!s.seen) { s.seen = true; M.position.copy(to); s.turn = turn; s.pitch = pitch; }
    const e = 1 - Math.exp(-dt * quick), da = Math.atan2(Math.sin(turn - s.turn), Math.cos(turn - s.turn)); M.position.lerp(to, e); s.turn += da * (1 - Math.exp(-dt * 4)); s.pitch += (pitch - s.pitch) * (1 - Math.exp(-dt * 4));
    M.position.y = Math.max(M.position.y, (0.13 + 0.53 * Math.abs(Math.sin(s.pitch))) * L - this.bottom - MUD);      // no part of a tipped fish goes into the floor
    M.scale.setScalar(L * 1.06); M.rotation.set(0, s.turn, s.pitch, 'YZX'); s.uni.uPhase.value += dt * beat; s.uni.uBend.value = lerp(s.uni.uBend.value, bend + Math.min(0.12, Math.abs(da) * 0.1), Math.min(1, dt * 6));
    return (s.jaw ??= V()).set(0.488, -0.02, 0).applyMatrix4((M.updateMatrix(), M.matrix));
  }
  // Draw into one corner of the picture. box: CSS pixels from the top left.
  // It stops at the inside of the frame, so no square corners show past the round ones.
  render(r, b) {
    const e = 3, box = { left: b.left + e, bottom: b.bottom - e, width: b.width - 2 * e, height: b.height - 2 * e };
    const c = this.cam, a = box.width / box.height; if (Math.abs(c.aspect - a) > 0.002) { c.aspect = a; c.updateProjectionMatrix(); } this.specks.material.uniforms.uPx.value = box.height * r.getPixelRatio() * 0.035;
    const y = innerHeight - box.bottom, auto = r.autoClear, sh = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.autoClear = false; r.setScissorTest(true); r.setScissor(box.left, y, box.width, box.height); r.setViewport(box.left, y, box.width, box.height); r.clearDepth(); r.render(this.scene, c);
    r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.autoClear = auto; r.shadowMap.needsUpdate = sh;
  }
}
