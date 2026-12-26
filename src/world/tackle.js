import * as THREE from 'three';
import { atmo } from './atmo.js';
import { clamp } from '../sim/rng.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// A tube whose centre line can move every frame.
class Tube {
  constructor(n, sides, mat) {
    this.n = n; this.k = sides;
    const g = this.geo = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array((n + 1) * sides * 3); this.nm = new Float32Array(this.p.length);
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nm, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.t = V(); this.u = V(); this.w = V();
  }
  set(pts, rad) {
    for (let i = 0; i <= this.n; i++) {
      this.t.subVectors(pts[Math.min(this.n, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      this.u.set(1, 0, 0).cross(this.t).normalize(); this.w.crossVectors(this.t, this.u);
      const r = typeof rad === 'function' ? rad(i / this.n) : rad;
      for (let j = 0; j < this.k; j++) {
        const a = j / this.k * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = (i * this.k + j) * 3;
        for (const [q, ax] of ['x', 'y', 'z'].entries()) { const nv = this.u[ax] * c + this.w[ax] * s; this.nm[o + q] = nv; this.p[o + q] = pts[i][ax] + nv * r; }
      }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

const std = (color, o = {}) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }));

// Deerskin chopper mitt with a knit cuff and a wool sleeve.
// Points on the skin of a mitten, for keeping it out of whatever it holds.
export const MITT_SKIN = (() => {
  const out = [], ball = (p, s, r = [0, 0, 0]) => { const e = new THREE.Euler(...r); for (let i = 0; i <= 8; i++) for (let j = 0; j < 12; j++) { const a = i / 8 * Math.PI, b = j / 6 * Math.PI; out.push(new THREE.Vector3(Math.sin(a) * Math.cos(b) * s[0], Math.cos(a) * s[1], Math.sin(a) * Math.sin(b) * s[2]).applyEuler(e).add(new THREE.Vector3(...p))); } };
  ball([0, 0, -0.03], [0.047, 0.041, 0.066]); ball([0, -0.004, 0.025], [0.045, 0.039, 0.055]); ball([-0.036, 0.02, -0.022], [0.0185, 0.0185, 0.044], [0.25, 0.5, 0]); ball([0.036, 0.02, -0.022], [0.0185, 0.0185, 0.044], [0.25, -0.5, 0]);
  for (const [z, r] of [[0.075, 0.045], [0.1, 0.05], [0.14, 0.048]]) for (let j = 0; j < 12; j++) out.push(new THREE.Vector3(Math.cos(j / 6 * Math.PI) * r, Math.sin(j / 6 * Math.PI) * r, z));
  return out;
})();
export const SLEEVE_SKIN = [0, 0.06, 0.12, 0.2, 0.3, 0.42, 0.56, 0.72, 0.9].flatMap(z => Array.from({ length: 12 }, (_, j) => new THREE.Vector3(Math.cos(j / 6 * Math.PI) * (0.046 + z * 0.012), Math.sin(j / 6 * Math.PI) * (0.046 + z * 0.012), z)));
// Colors the angler can change: see GEAR in data/event.js.
const skins = { mitts: [], rod: [] };
export function dress(slot, color) { for (const m of skins[slot] ?? []) m.color.set(color); }
const skin = (slot, m) => { skins[slot].push(m); if (skins[slot][0]) m.color.copy(skins[slot][0].color); return m; };
export function makeMitt(flip = 1, reach = 0) {      // reach: a sleeve this long that bends at the wrist
  const g = new THREE.Group(), hide = skin('mitts', std('#b07a3e', { roughness: 0.85 })), knit = std('#7d2a22', { roughness: 1 }), wool = std('#26323f', { roughness: 1 });
  const add = (geo, m, p, s, r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; g.add(o); return o; };
  const ball = new THREE.SphereGeometry(1, 24, 18);
  add(ball, hide, [0, 0, -0.03], [0.047, 0.041, 0.066]); add(ball, hide, [0, -0.004, 0.025], [0.045, 0.039, 0.055]);
  add(ball, hide, [-0.036 * flip, 0.02, -0.022], [0.0185, 0.0185, 0.044], [0.25, 0.5 * flip, 0]);
  add(new THREE.TorusGeometry(0.041, 0.0035, 6, 30), std('#8a5b2b'), [0, 0, 0.062], [1, 0.9, 1]);
  for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.0375 + i * 0.001, 0.0065, 8, 26), knit, [0, 0, 0.072 + i * 0.011], [1, 0.92, 1]);
  if (!reach) { add(new THREE.CylinderGeometry(0.055, 0.078, 0.55, 22), wool, [0, 0, 0.41], [1, 1, 1], [Math.PI / 2, 0, 0]); return g; }
  const arm = g.userData.arm = new THREE.Group(); arm.position.z = 0.135; g.add(arm); arm.add(add(new THREE.CylinderGeometry(0.046, 0.046 + reach * 0.012, reach, 22), wool, [0, 0, reach / 2 - 0.02], [1, 1, 1], [Math.PI / 2, 0, 0]), add(ball, wool, [0, 0, -0.012], [0.046, 0.046, 0.036]));
  return g;
}

// A mitten closed around a mug that stands at the origin. Every part starts
// outside `r`, the mug's radius, so the hand can never cut into the cup.
export function makeGrip(r = 0.043) {
  const g = new THREE.Group(), hide = skin('mitts', std('#b07a3e', { roughness: 0.85 })), knit = std('#7d2a22', { roughness: 1 }), wool = std('#26323f', { roughness: 1 });
  const wrap = (tube, tall, y, from, to) => {
    const R = r + tube + 0.001, m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 14, 30, Math.abs(to - from)).rotateX(-Math.PI / 2).rotateY(Math.min(from, to)), hide); m.scale.y = tall; m.position.y = y; m.castShadow = true; g.add(m);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(tube, 18, 14), hide); tip.position.set(Math.cos(to) * R, y, -Math.sin(to) * R); tip.scale.y = tall; g.add(tip);
  };
  wrap(0.0165, 1.9, -0.009, -0.35, 2.55); wrap(0.0135, 1.15, 0.004, 0.2, -1.35);          // fingers around the back, thumb across the front
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), hide); palm.scale.set(0.03, 0.037, 0.044); palm.position.set(r + 0.033, -0.012, 0.012); palm.castShadow = true; g.add(palm);
  const arm = new THREE.Group(); arm.position.set(r + 0.042, -0.022, 0.03); arm.lookAt(r + 0.36, -0.3, 0.75); g.add(arm);
  const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), hide); heel.scale.set(0.034, 0.034, 0.045); heel.position.z = 0.016; arm.add(heel);
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.0335 + i * 0.001, 0.0065, 8, 26), knit); c.position.z = 0.05 + i * 0.011; arm.add(c); }
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.072, 0.5, 22).rotateX(-Math.PI / 2).rotateY(Math.PI), wool); sleeve.position.z = 0.35; arm.add(sleeve);
  return g;
}

export class Rod {
  constructor(holeZ) {
    this.group = new THREE.Group(); this.holeZ = holeZ;
    this.base = V(0.31, 0.62, -0.62); this.len = 0.92;
    this.lift = 0.1; this.vel = 0; this.bend = 0; this.bendV = 0; this.spring = 0; this.springV = 0;
    this.blank = new Tube(18, 7, skin('rod', std('#1c2b33', { roughness: 0.28, metalness: 0.2 }))); this.group.add(this.blank.mesh);
    this.wire = new Tube(8, 5, std('#dfe5e8', { roughness: 0.3, metalness: 0.6 })); this.group.add(this.wire.mesh);
    this.lineMat = new THREE.MeshBasicMaterial({ color: '#2a3238', transparent: true, opacity: 0.8 });
    this.wet = new Tube(6, 4, new THREE.MeshBasicMaterial({ color: '#d5e6ea', transparent: true, opacity: 0.85 })); this.wet.mesh.castShadow = false; this.group.add(this.wet.mesh); this.qp = Array.from({ length: 7 }, () => V()); this.spun = 0; this.sag = 0; this.hang = 0.27;
    this.line = new Tube(12, 4, this.lineMat); this.line.mesh.castShadow = false; this.group.add(this.line.mesh);
    this.bead = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 16, 12), std('#ff4d12', { roughness: 0.4, emissive: '#ff3d00', emissiveIntensity: 0.35 })); this.bead.castShadow = true; this.group.add(this.bead);
    this.guides = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.0085 - i * 0.001, 0.0011, 6, 16), std('#b9c2c8', { metalness: 0.7, roughness: 0.3 })); this.group.add(m); return m; });
    const h = this.handle = new THREE.Group(); this.group.add(h);
    const cork = std('#b98a55', { roughness: 0.95 }), blk = std('#15181b', { roughness: 0.4 }), al = std('#9fa9b0', { metalness: 0.7, roughness: 0.3 }), red = std('#a8321f', { metalness: 0.4, roughness: 0.35 });
    const cyl = (r1, r2, l, m, z, x = 0, y = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 20), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; h.add(o); return o; };
    cyl(0.0125, 0.0145, 0.24, cork, 0.1); cyl(0.0145, 0.0125, 0.03, blk, 0.225); cyl(0.008, 0.0125, 0.05, cork, -0.045); cyl(0.0132, 0.0132, 0.012, red, -0.018);
    const reel = this.reel = new THREE.Group(); reel.position.set(0, -0.052, -0.012); h.add(reel);
    const disc = (r, w, m, x) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), m); o.rotation.z = Math.PI / 2; o.position.x = x; o.castShadow = true; reel.add(o); return o; };
    disc(0.04, 0.006, blk, 0.012); disc(0.03, 0.02, std('#d8dfe0'), 0); disc(0.04, 0.006, red, -0.012);
    for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0075, 10), blk); o.rotation.z = Math.PI / 2; const a = i / 6 * 6.283; o.position.set(-0.0125, Math.cos(a) * 0.026, Math.sin(a) * 0.026); reel.add(o); }
    const crank = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.062), al); crank.position.set(-0.02, 0, 0.012); reel.add(crank); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 12, 10), blk); knob.position.set(-0.03, 0, 0.038); reel.add(knob);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.042, 0.02), blk); foot.position.set(0, -0.027, -0.012); h.add(foot);
    this.mitt = makeMitt(1); this.mitt.position.set(0.004, 0.0, 0.1); this.mitt.rotation.set(0.1, 0.15, 0.1); h.add(this.mitt);
    this.pts = Array.from({ length: 19 }, () => V()); this.wp = Array.from({ length: 9 }, () => V()); this.lp = Array.from({ length: 13 }, () => V());
    this.rodParts = [...this.group.children]; this.hands = [makeMitt(1), makeMitt(-1)]; for (const m of this.hands) { m.visible = false; this.group.add(m); } this.byHand = false; this.haul = 0;
    this.tip = V(); this.dir = V(); this.end = V(0, -0.05, holeZ); this.crank = 0;
  }
  // Tip-up fish come in hand over hand, with no rod.
  setHand(on) { if (on === this.byHand) return; this.byHand = on; for (const o of this.rodParts) if (o !== this.line.mesh && o !== this.wet.mesh) o.visible = !on; for (const m of this.hands) m.visible = on; }
  hand(dt, { lift, load }) {
    this.haul += this.spun * dt * 0.42; const strain = clamp(load / 9, 0, 1), w = Math.sin(this.haul * 2) * 0.012;
    this.tip.set(0.03 + w, 0.66 + this.lift * 0.16 - strain * 0.07, -0.98 + strain * 0.05);
    const dir = this.tmp ??= V(); dir.subVectors(this.end, this.tip).normalize();
    this.hands.forEach((m, i) => { const u = (((this.haul / 6.283 + i * 0.5) % 1) + 1) % 1, s = u < 0.62 ? 1 - u / 0.62 : (u - 0.62) / 0.38, off = u < 0.62 ? 0 : Math.sin((u - 0.62) / 0.38 * Math.PI) * 0.06; m.position.copy(this.tip).addScaledVector(dir, 0.02 + s * 0.27); m.position.x += (i ? -1 : 1) * (0.012 + off); m.rotation.set(0.55, (i ? -1 : 1) * 0.62, 0); });
  }
  // load: pounds on the line. wiggle: signed push on the spring bobber.
  update(dt, { lift, load, spring, slack, reel }) {
    const st = Math.min(dt, 0.033);
    this.vel += ((lift - this.lift) * 190 - this.vel * 19) * st; this.lift = clamp(this.lift + this.vel * st, -0.25, 1.3);
    this.hang += (spring.still - this.hang) * Math.min(1, st * 11); const push = this.hang + spring.tug;
    const wantB = clamp(load / 8.5, 0, 1);
    this.bendV += ((wantB - this.bend) * 260 - this.bendV * 17) * st; this.bend += this.bendV * st;
    for (let i = 0; i < 2; i++) { this.springV += ((push - this.spring) * 620 - this.springV * 12.5) * st / 2; this.spring += this.springV * st / 2; }
    this.spring = clamp(this.spring, -0.35, 1.6);
    const up = -0.13 + this.lift * 0.66;
    const aim = V(0 - this.base.x, 0, this.holeZ + 0.05 - this.base.z).normalize();
    this.dir.set(aim.x * Math.cos(up), Math.sin(up), aim.z * Math.cos(up)).normalize();
    this.base.y = 0.62 + this.lift * 0.05;
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), this.dir);
    this.handle.position.copy(this.base).addScaledVector(this.dir, -0.12); this.handle.quaternion.copy(q);
    this.spun += ((reel || 0) - this.spun) * Math.min(1, dt * 9); this.crank += this.spun * dt; this.reel.rotation.x = this.crank;
    // The blank bends toward the hole, mostly near the tip.
    const seg = this.len / 18; let ang = 0; const d = this.dir.clone(), down = V(0, -1, 0), axis = V().crossVectors(this.dir, down).normalize();
    this.pts[0].copy(this.base).addScaledVector(this.dir, -0.05);
    for (let i = 1; i <= 18; i++) {
      const s = i / 18; ang = this.bend * 1.75 * Math.pow(s, 1.7) * 0.145 + 0.0022 * s * s;
      const rem = Math.acos(clamp(d.dot(down), -1, 1)); d.applyAxisAngle(axis, Math.min(ang, Math.max(0, rem - 0.06)));
      this.pts[i].copy(this.pts[i - 1]).addScaledVector(d, seg);
    }
    this.blank.set(this.pts, t => 0.0062 - 0.0048 * t);
    this.guides.forEach((g, i) => { const k = 4 + Math.round(i * 3.4); g.position.copy(this.pts[Math.min(18, k)]); g.position.y -= 0.009 - i * 0.0013; g.quaternion.copy(q); });
    // Spring bobber: a wire off the tip that droops with any weight at all.
    const w = d.clone(), droop = clamp(0.18 + this.spring * 1.05, -0.35, 1.5); this.wp[0].copy(this.pts[18]);
    for (let i = 1; i <= 8; i++) { const rem = Math.acos(clamp(w.dot(down), -1, 1)); w.applyAxisAngle(axis, Math.min(droop * i / 36, Math.max(-1, rem - 0.03))); this.wp[i].copy(this.wp[i - 1]).addScaledVector(w, 0.016); }
    this.wire.set(this.wp, 0.0013);
    if (this.byHand) this.hand(dt, { lift, load }); else this.tip.copy(this.wp[8]); this.bead.position.copy(this.tip);
    this.sag += (clamp(slack, 0, 1.2) * 0.05 - this.sag) * Math.min(1, dt * 6);
  }
  // Run the line from the tip to `to`: the lure or a fish's mouth. Below the ice
  // it has to pass through the hole, so it bends at the water.
  string(to, holeR, iceLen) {
    const wet = to.y < -0.06;
    if (wet) {
      const k = clamp((this.tip.y + 0.05) / (this.tip.y - to.y), 0, 1); this.end.lerpVectors(this.tip, to, k); this.end.y = -0.05;
      const dx = this.end.x, dz = this.end.z - this.holeZ, d = Math.hypot(dx, dz), lim = holeR - 0.012; if (d > lim) { this.end.x = dx / d * lim; this.end.z = this.holeZ + dz / d * lim; }
      // Under the water it runs down the hole, around the bottom lip, and out to the fish.
      const lip = this.lip ??= V(); lip.set(to.x, Math.max(-iceLen - 0.004, to.y), to.z); const lx = lip.x, lz = lip.z - this.holeZ, m = Math.hypot(lx, lz); if (m > lim) { lip.x = lx / m * lim; lip.z = this.holeZ + lz / m * lim; }
      for (let i = 0; i <= 6; i++) i < 3 ? this.qp[i].lerpVectors(this.end, lip, i / 3) : this.qp[i].lerpVectors(lip, to, (i - 3) / 3);
      this.wet.set(this.qp, 0.0011);
    } else this.end.copy(to);
    this.wet.mesh.visible = wet;
    for (let i = 0; i <= 12; i++) { const t = i / 12; this.lp[i].lerpVectors(this.tip, this.end, t); this.lp[i].x += Math.sin(t * Math.PI) * this.sag; }
    this.line.set(this.lp, 0.00115);
  }
}

// One small model for each lure. All of them hang from the origin.
export function makeLure() {
  const g = new THREE.Group(), kinds = {};
  const m = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.3, ...o }), wireM = m('#333', { metalness: 0.7 });
  const gold = m('#e0a934', { metalness: 0.55, roughness: 0.22, emissive: '#6b4300', emissiveIntensity: 0.35 }), red = m('#d8391b'), ball = new THREE.SphereGeometry(1, 16, 12);
  const kind = id => { const k = kinds[id] = new THREE.Group(); k.visible = false; g.add(k); return (geo, mat, p, s = [1, 1, 1], r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); k.add(o); }; };
  const hook = (add, y, x = 0) => add(new THREE.TorusGeometry(0.007, 0.0011, 6, 14, 3.9), wireM, [x, y, 0], [1, 1, 1], [0, 0, 2.2]);
  let a = kind('spoon'); a(ball, gold, [0, 0, 0], [0.009, 0.026, 0.0045]); a(ball, red, [0, -0.031, 0], [0.005, 0.005, 0.005]); hook(a, -0.041);
  a = kind('rattle'); a(new THREE.CapsuleGeometry(0.0085, 0.036, 6, 14), m('#ff6a2b', { emissive: '#6b1c00', emissiveIntensity: 0.4 }), [0, 0, 0]); for (const y of [-0.008, 0.01]) a(new THREE.CylinderGeometry(0.0089, 0.0089, 0.005, 14), m('#17202a'), [0, y, 0]); hook(a, -0.037);
  a = kind('minnow'); a(ball, m('#9be04a', { emissive: '#2c4a08', emissiveIntensity: 0.4 }), [0, 0.01, 0], [0.01, 0.01, 0.01]); a(ball, m('#aebfcc', { metalness: 0.4 }), [0.012, -0.012, 0], [0.026, 0.0075, 0.005], [0, 0, -0.35]); a(new THREE.ConeGeometry(0.008, 0.014, 10), m('#8fa2b0'), [0.041, -0.022, 0], [1, 1, 0.3], [0, 0, 1.2]); hook(a, -0.014, -0.004);
  a = kind('waxie'); a(ball, m('#ff5a9a', { emissive: '#5a0f2c', emissiveIntensity: 0.4 }), [0, 0.012, 0], [0.007, 0.007, 0.007]); a(ball, m('#f1e2b4'), [0.007, -0.005, 0], [0.0045, 0.012, 0.0045], [0, 0, 0.6]); hook(a, -0.004, -0.002);
  a = kind('swimmer'); a(ball, m('#58a9d8', { metalness: 0.3 }), [0, 0.003, 0], [0.034, 0.0095, 0.008]); a(ball, m('#eef4f8'), [0, -0.0015, 0], [0.032, 0.0075, 0.0072]); a(new THREE.ConeGeometry(0.011, 0.016, 10), m('#d9ecf5', { transparent: true, opacity: 0.8 }), [0.037, 0.003, 0], [1, 1, 0.25], [0, 0, 1.57]); hook(a, -0.018);
  g.userData.pick = id => { for (const k in kinds) kinds[k].visible = k === id; }; g.userData.pick('spoon');
  return g;
}

export class Auger {
  constructor(holeZ) {
    const g = this.group = new THREE.Group(); g.position.set(0, 0, holeZ);
    const steel = std('#c23a22', { metalness: 0.3, roughness: 0.4 }), blk = std('#1b1e21', { roughness: 0.55 }), red = std('#b9331d', { roughness: 0.4 }), gr = std('#8f999f', { metalness: 0.6, roughness: 0.35 });
    this.bit = new THREE.Group(); g.add(this.bit);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 1.0, 14), gr); shaft.position.y = 0.5; shaft.castShadow = true; this.bit.add(shaft);
    const pos = [], idx = [], T = 5.5, N = 170, R = 0.137, L = 0.86;
    for (let i = 0; i <= N; i++) { const a = i / N * T * 6.283, y = i / N * L; pos.push(Math.cos(a) * 0.016, y + 0.012, Math.sin(a) * 0.016, Math.cos(a) * R, y, Math.sin(a) * R); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    const fl = new THREE.Mesh(fg, std('#cf4326', { side: THREE.DoubleSide, metalness: 0.25, roughness: 0.38 })); fl.castShadow = true; this.bit.add(fl);
    const head = this.head = new THREE.Group(); head.position.y = 1.0; g.add(head);
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; head.add(o); return o; };
    add(new THREE.CylinderGeometry(0.036, 0.05, 0.08, 20), blk, 0, 0.02, 0); add(new THREE.BoxGeometry(0.16, 0.13, 0.17), red, 0, 0.12, -0.01); add(new THREE.BoxGeometry(0.17, 0.035, 0.18), blk, 0, 0.2, -0.01); add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), blk, 0, 0.13, 0.085, Math.PI / 2);
    add(new THREE.BoxGeometry(0.05, 0.05, 0.07), std('#d9dcd8'), 0.05, 0.235, -0.03); add(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12), gr, -0.1, 0.1, -0.04, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 10), blk, s * 0.17, 0.09, 0.02, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 14), blk, s * 0.29, 0.09, 0.02, 0, 0, Math.PI / 2); const m = makeMitt(-s); m.position.set(s * 0.29, 0.095, 0.045); m.rotation.set(0.75, s * 0.75, 0); head.add(m); }
    this.spin = 0;
  }
  set(depth, rpm, dt, shake) { this.spin -= rpm * dt; this.bit.rotation.y = this.spin; this.group.position.y = -depth + 0.01; this.head.position.x = Math.sin(this.spin * 3.1) * shake * 0.004; this.head.rotation.z = Math.sin(this.spin * 2.3) * shake * 0.012; }
}
