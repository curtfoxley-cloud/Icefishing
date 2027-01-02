import * as THREE from 'three';
import { atmo } from './atmo.js';
import { makeHand, lay, mittMaterials } from './hands.js';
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

export const std = (color, o = {}) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }));

// Colors the angler can change: see GEAR in data/event.js.
const skins = { mitts: [mittMaterials()[0]], rod: [] };
export function dress(slot, color) { for (const m of skins[slot] ?? []) m.color.set(color); }
const skin = (slot, m) => { skins[slot].push(m); if (skins[slot][0]) m.color.copy(skins[slot][0].color); return m; };

// The bent pole keeps this far off the ice, in meters. The last SOFT of the way down it eases off.
const CLEAR = 0.2, SOFT = 0.06, BLANK = 18, WIRE = 8, RIM = 0.012;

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
    this.frets = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.006, 12).rotateX(Math.PI / 2), std('#ffd466', { metalness: 0.5, roughness: 0.25, emissive: '#5a3c00', emissiveIntensity: 0.5 })); m.visible = false; this.group.add(m); return m; });
    const h = this.handle = new THREE.Group(); this.group.add(h);
    const cork = std('#b98a55', { roughness: 0.95 }), blk = std('#15181b', { roughness: 0.4 }), al = std('#9fa9b0', { metalness: 0.7, roughness: 0.3 }), red = std('#a8321f', { metalness: 0.4, roughness: 0.35 });
    const cyl = (r1, r2, l, m, z, x = 0, y = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 20), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; h.add(o); return o; };
    this.parts = { metal: this.guides.map(m => m.material), reel: [red], grip: [cork] }; cyl(0.0125, 0.0145, 0.24, cork, 0.1); cyl(0.0145, 0.0125, 0.03, blk, 0.225); cyl(0.008, 0.0125, 0.05, cork, -0.045); cyl(0.0132, 0.0132, 0.012, red, -0.018);
    const reel = this.reel = new THREE.Group(); reel.position.set(0, -0.052, -0.012); h.add(reel);
    const disc = (r, w, m, x) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), m); o.rotation.z = Math.PI / 2; o.position.x = x; o.castShadow = true; reel.add(o); return o; };
    disc(0.04, 0.006, blk, 0.012); disc(0.03, 0.02, std('#d8dfe0'), 0); disc(0.04, 0.006, red, -0.012);
    for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0075, 10), blk); o.rotation.z = Math.PI / 2; const a = i / 6 * 6.283; o.position.set(-0.0125, Math.cos(a) * 0.026, Math.sin(a) * 0.026); reel.add(o); }
    const crank = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.062), al); crank.position.set(-0.02, 0, 0.012); reel.add(crank); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 12, 10), blk); knob.position.set(-0.03, 0, 0.038); reel.add(knob);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.042, 0.02), blk); foot.position.set(0, -0.027, -0.012); h.add(foot);
    this.mitt = makeHand(1, 0.0145, 'rod'); lay(this.mitt, V(0, 0, 0.115), V(0, 0, -1), V(-1, -0.35, 0), 0.0145); h.add(this.mitt);
    this.pts = Array.from({ length: 19 }, () => V()); this.wp = Array.from({ length: 9 }, () => V()); this.lp = Array.from({ length: 13 }, () => V()); this.out = new Float32Array(BLANK + WIRE + 1); this.high = new Float32Array(BLANK + WIRE + 1); this.rim = V();
    this.rodParts = [...this.group.children]; this.hands = [makeHand(1, 0.005), makeHand(-1, 0.005)]; for (const m of this.hands) { m.visible = false; this.group.add(m); } this.byHand = false; this.haul = 0;
    this.tip = V(); this.dir = V(); this.end = V(0, -0.05, holeZ); this.crank = 0;
  }
  // The colors a special rod adds to its blank. `frets` puts gold bands up the pole.
  trim({ metal = '#b9c2c8', reel = '#a8321f', grip = '#b98a55', frets } = {}) { for (const [k, c] of Object.entries({ metal, reel, grip })) for (const m of this.parts[k]) m.color.set(c); this.fretted = !!frets; for (const f of this.frets) { f.visible = this.fretted && !this.byHand; if (frets) f.material.color.set(frets); } }
  // Tip-up fish come in hand over hand, with no rod.
  setHand(on) { if (on === this.byHand) return; this.byHand = on; for (const o of this.rodParts) if (o !== this.line.mesh && o !== this.wet.mesh) o.visible = !on; for (const f of this.frets) f.visible = !on && this.fretted; for (const m of this.hands) m.visible = on; }
  hand(dt, { lift, load }) {
    this.haul += this.spun * dt * 0.42; const strain = clamp(load / 9, 0, 1), w = Math.sin(this.haul * 2) * 0.012;
    this.tip.set(0.03 + w, 0.66 + this.lift * 0.16 - strain * 0.07, -0.98 + strain * 0.05);
    const dir = this.tmp ??= V(); dir.subVectors(this.end, this.tip).normalize();
    this.hands.forEach((m, i) => { const u = (((this.haul / 6.283 + i * 0.5) % 1) + 1) % 1, s = u < 0.62 ? 1 - u / 0.62 : (u - 0.62) / 0.38, off = u < 0.62 ? 0 : Math.sin((u - 0.62) / 0.38 * Math.PI) * 0.06; const sd = i ? -1 : 1, at = this.at ??= V(); at.copy(this.tip).addScaledVector(dir, 0.02 + s * 0.27); at.x += sd * off; lay(m, at, this.up ??= V(0, 1, 0.25), (this.palm ??= V()).set(-sd, -0.1, 0.45), 0.005); });
  }
  // Bend the pole for a butt angle of `up`, in the upright plane through the hole. Fills `out` and
  // `high`, the reach and height of each point past the grip, and returns the lowest height.
  curve(up) {
    const seg = this.len / BLANK, droop = clamp(0.18 + this.spring * 1.05, -0.35, 1.5), R = this.out, H = this.high;
    let a = Math.PI / 2 + up, low = 9;                               // a: the angle from straight down
    R[0] = -0.05 * Math.sin(a); H[0] = this.base.y + 0.05 * Math.cos(a);
    for (let i = 1; i <= BLANK + WIRE; i++) {
      const s = i / BLANK, j = i - BLANK, step = j > 0 ? 0.016 : seg;
      // The blank bends toward the hole, mostly near the tip. The spring bobber is a wire off the tip that droops with any weight at all.
      a -= j > 0 ? Math.min(droop * j / 36, Math.max(-1, a - 0.03)) : Math.min(this.bend * 1.75 * Math.pow(s, 1.7) * 0.145 + 0.0022 * s * s, Math.max(0, a - 0.06));
      R[i] = R[i - 1] + Math.sin(a) * step; H[i] = H[i - 1] - Math.cos(a) * step; low = Math.min(low, H[i]);
    }
    return low;
  }
  // A big fish can bend the pole down past the ice. The hands come up just enough to stop that.
  brace(up) {
    const x = (this.curve(up) - CLEAR) / SOFT; if (x > 5) return up;
    const want = CLEAR + SOFT * Math.log1p(Math.exp(x)); let lo = up, hi = up + 1.4;
    for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (this.curve(mid) < want) lo = mid; else hi = mid; }
    this.curve(hi); return hi;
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
    const aim = V(0 - this.base.x, 0, this.holeZ + 0.05 - this.base.z).normalize();
    this.base.y = 0.62 + this.lift * 0.05; const up = this.brace(-0.13 + this.lift * 0.66);
    this.dir.set(aim.x * Math.cos(up), Math.sin(up), aim.z * Math.cos(up)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), this.dir);
    this.handle.position.copy(this.base).addScaledVector(this.dir, -0.12); this.handle.quaternion.copy(q);
    this.spun += ((reel || 0) - this.spun) * Math.min(1, dt * 9); this.crank += this.spun * dt; this.reel.rotation.x = this.crank;
    const put = (p, i) => p.set(this.base.x + aim.x * this.out[i], this.high[i], this.base.z + aim.z * this.out[i]);
    this.pts.forEach(put); this.wp.forEach((p, i) => put(p, BLANK + i));
    this.blank.set(this.pts, t => 0.0062 - 0.0048 * t);
    this.guides.forEach((g, i) => { const k = 4 + Math.round(i * 3.4); g.position.copy(this.pts[Math.min(18, k)]); g.position.y -= 0.009 - i * 0.0013; g.quaternion.copy(q); });
    if (this.fretted) this.frets.forEach((f, i) => { const k = [2, 5, 6, 8, 10, 13][i], r = 0.0062 - 0.0048 * k / 18 + 0.0013; f.position.copy(this.pts[k]); f.quaternion.setFromUnitVectors(this.fwd ??= V(0, 0, 1), (this.lay ??= V()).subVectors(this.pts[k + 1], this.pts[k - 1]).normalize()); f.scale.set(r, r, 1); });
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
    // A tip that is not over the hole would drag the line through the ice, so it bends at the top lip too.
    const rim = this.rim.copy(this.end); let last = 12;
    if (wet && this.tip.y > RIM) {
      rim.lerpVectors(this.tip, this.end, (this.tip.y - RIM) / (this.tip.y - this.end.y)); const dx = rim.x, dz = rim.z - this.holeZ, d = Math.hypot(dx, dz), lim = holeR - 0.006;
      if (d > lim) { rim.x = dx / d * lim; rim.z = this.holeZ + dz / d * lim; last = 11; } else rim.copy(this.end);
    }
    this.lp[12].copy(this.end);
    for (let i = 0; i <= last; i++) { const t = i / last; this.lp[i].lerpVectors(this.tip, rim, t); this.lp[i].x += Math.sin(t * Math.PI) * this.sag; }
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
  a = kind('minnow'); a(ball, m('#9be04a', { emissive: '#2c4a08', emissiveIntensity: 0.4 }), [0, 0.01, 0], [0.01, 0.01, 0.01]); hook(a, -0.014, -0.004);
  a = kind('waxie'); a(ball, m('#ff5a9a', { emissive: '#5a0f2c', emissiveIntensity: 0.4 }), [0, 0.012, 0], [0.007, 0.007, 0.007]); hook(a, -0.004, -0.002);
  a = kind('hook'); hook(a, 0);
  a = kind('swimmer'); a(ball, m('#58a9d8', { metalness: 0.3 }), [0, 0.003, 0], [0.034, 0.0095, 0.008]); a(ball, m('#eef4f8'), [0, -0.0015, 0], [0.032, 0.0075, 0.0072]); a(new THREE.ConeGeometry(0.011, 0.016, 10), m('#d9ecf5', { transparent: true, opacity: 0.8 }), [0.037, 0.003, 0], [1, 1, 0.25], [0, 0, 1.57]); hook(a, -0.018);
  a = kind('tungsten'); a(new THREE.OctahedronGeometry(1, 0), m('#c9b2f0', { metalness: 0.4, emissive: '#3a2468', emissiveIntensity: 0.4 }), [0, 0.011, 0], [0.0068, 0.0076, 0.0058], [0.3, 0.5, 0.3]); hook(a, -0.004, -0.002);
  a = kind('dropper'); a(ball, m('#cfd8de', { metalness: 0.55, roughness: 0.22 }), [0, 0.008, 0], [0.008, 0.021, 0.004]); a(ball, m('#e0663a'), [0.003, 0.008, 0.001], [0.005, 0.018, 0.004]); for (let i = 0; i < 6; i++) a(ball, wireM, [0, -0.016 - i * 0.0042, 0], [0.0016, 0.0016, 0.0016]); hook(a, -0.046);
  a = kind('tube'); const white = m('#f2f4f2', { roughness: 0.5 }); a(new THREE.CapsuleGeometry(0.0078, 0.026, 6, 14), white, [0, 0.006, 0]); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; a(new THREE.CylinderGeometry(0.0013, 0.0009, 0.026, 5), white, [Math.cos(t) * 0.0068, -0.026, Math.sin(t) * 0.0068], [1, 1, 1], [Math.sin(t) * -0.25, 0, Math.cos(t) * 0.25]); } hook(a, 0.004, 0.009);
  a = kind('blade'); a(ball, m('#b9c6cf', { metalness: 0.65, roughness: 0.2 }), [0, 0, 0], [0.027, 0.0115, 0.0016]); a(ball, m('#5f7f95', { metalness: 0.5 }), [0, -0.006, 0], [0.022, 0.0052, 0.0034]); a(new THREE.ConeGeometry(0.009, 0.014, 10), m('#b9c6cf', { metalness: 0.5 }), [0.03, 0.002, 0], [1, 1, 0.16], [0, 0, 1.57]); hook(a, -0.018, -0.012); hook(a, -0.013, 0.02);
  a = kind('lipless'); a(ball, m('#f0b429', { emissive: '#5a3a00', emissiveIntensity: 0.3 }), [0, 0, 0], [0.029, 0.0125, 0.0068]); a(ball, m('#c43d22'), [0.002, 0.0045, 0], [0.025, 0.0086, 0.0058]); a(new THREE.ConeGeometry(0.0095, 0.014, 10), m('#f0b429'), [0.033, 0.002, 0], [1, 1, 0.22], [0, 0, 1.57]); for (const z of [-0.006, 0.006]) a(ball, m('#122233'), [-0.018, 0.002, z], [0.0024, 0.0024, 0.0016]); hook(a, -0.018, -0.009); hook(a, -0.012, 0.022);
// Bait, built around the bend of a hook at the origin
  const lures = { ...kinds }, small = (id, c, belly, k) => { const b = kind(`b-${id}`); b(ball, m(c, { metalness: 0.4 }), [0.016 * k, 0, 0], [0.026 * k, 0.0078 * k, 0.0052 * k], [0, 0, -0.35]); b(ball, m(belly), [0.015 * k, -0.0022 * k, 0], [0.022 * k, 0.0062 * k, 0.0048 * k], [0, 0, -0.35]); b(new THREE.ConeGeometry(0.008 * k, 0.014 * k, 10), m(c), [0.045 * k, -0.01 * k, 0], [1, 1, 0.3], [0, 0, 1.2]); };
  small('fathead', '#8a7a52', '#d8c999', 0.9); small('shiner', '#aebfcc', '#eef4f8', 1.15); small('sucker', '#9a6f4a', '#ead9c2', 1.8); small('smelt', '#a9b8a8', '#f4f7f8', 1.6);
  a = kind('b-head'); a(ball, m('#8fa9bb', { metalness: 0.4 }), [0.004, 0, 0], [0.013, 0.0085, 0.006]); a(ball, m('#c4473a'), [0.0135, 0, 0], [0.004, 0.0065, 0.005]);
  a = kind('b-leech'); a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.004, 0.003, 0), V(0.006, -0.005, 0), V(0.018, 0.002, 0.002), V(0.028, -0.009, 0), V(0.04, -0.006, 0)]), 20, 0.0038, 8), m('#7a5a48'), [0, 0, 0], [1, 1, 0.7]);
  a = kind('b-waxworm'); a(ball, m('#f1e2b4'), [0.009, -0.001, 0], [0.0045, 0.012, 0.0045], [0, 0, 0.6]);
  a = kind('b-euro'); [['#f0e6d2', 0.004, 0.5], ['#e8707a', 0.009, 1.1], ['#f0e6d2', 0.002, -0.4]].forEach(([c, x, t]) => a(ball, m(c), [x, -0.003, 0], [0.0022, 0.0072, 0.0022], [0, 0, t]));
  a = kind('b-cut'); a(new THREE.BoxGeometry(0.022, 0.012, 0.006), m('#e7b9a8'), [0.007, -0.002, 0], [1, 1, 1], [0, 0, -0.2]); a(new THREE.BoxGeometry(0.022, 0.0035, 0.0064), m('#8fa3b0'), [0.0085, 0.0045, 0], [1, 1, 1], [0, 0, -0.2]);
  a = kind('b-plastic'); a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.002, 0.003, 0), V(0.006, -0.004, 0), V(0.015, -0.005, 0.001), V(0.025, -0.012, 0)]), 14, 0.0017, 6), m('#b6ff5c', { emissive: '#3a5f10', emissiveIntensity: 0.5 }), [0, 0, 0]); a(ball, m('#b6ff5c'), [0, 0.001, 0], [0.0036, 0.0036, 0.0034]);
  a = kind('b-crawler'); a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.008, -0.008, 0), V(-0.002, 0.004, 0.002), V(0.008, -0.006, 0), V(0.018, 0.001, -0.002), V(0.03, -0.012, 0.002), V(0.036, -0.026, 0)]), 26, 0.0027, 8), m('#a8604f'), [0, 0, 0]);
  a = kind('b-grub'); [[0.003, 0.3], [0.01, 1]].forEach(([x, t]) => a(ball, m('#f6efd8'), [x, -0.002, 0], [0.0036, 0.0058, 0.0036], [0, 0, t]));
  a = kind('b-spawn'); a(ball, m('#f7a58c', { transparent: true, opacity: 0.55 }), [0.004, -0.003, 0], [0.0105, 0.0105, 0.0105]); for (let i = 0; i < 9; i++) { const y = 1 - (i + 0.5) / 4.5, r = Math.sqrt(1 - y * y), t = i * 2.4; a(ball, m('#ff7d3b'), [0.004 + Math.cos(t) * r * 0.007, -0.003 + y * 0.007, Math.sin(t) * r * 0.007], [0.0042, 0.0042, 0.0042]); }
  // Hooked through the middle, so it hangs level
  a = kind('b-hotdog'); a(new THREE.CapsuleGeometry(0.0105, 0.062, 8, 16), m('#c4553a', { roughness: 0.35 }), [0.002, -0.004, 0], [1, 1, 1], [0, 0, 1.5]); for (const x of [-0.02, 0.002, 0.024]) a(new THREE.TorusGeometry(0.0104, 0.0011, 6, 18), m('#6e2416'), [x, -0.004 + (x - 0.002) * -0.07, 0], [1, 1, 1], [0, 1.25, 0]);
  const bend = { spoon: [0, -0.043], rattle: [0, -0.039], minnow: [-0.004, -0.015], waxie: [-0.002, -0.005], tungsten: [-0.002, -0.005], dropper: [0, -0.047], tube: [0.009, 0.003], hook: [0, 0] };
  g.userData.pick = (id, bait) => { for (const k in kinds) kinds[k].visible = k in lures ? k === id : k === `b-${bait}`; const b = kinds[`b-${bait}`], at = bend[id]; if (b && at) b.position.set(at[0], at[1], 0); }; g.userData.pick('spoon');
  return g;
}

const CRANK = 0.18, UP = V(0, 1, 0);                              // how far the crank swings, in meters
export class Auger {
  at = V(); palm = V();
  constructor(holeZ) {
    const g = this.group = new THREE.Group(); g.position.set(0, 0, holeZ);
    const steel = std('#c23a22', { metalness: 0.3, roughness: 0.4 }), blk = std('#1b1e21', { roughness: 0.55 }), red = std('#b9331d', { roughness: 0.4 }), gr = std('#8f999f', { metalness: 0.6, roughness: 0.35 });
    this.bit = new THREE.Group(); g.add(this.bit); this.turn = 34;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 1.0, 14), gr); shaft.position.y = 0.5; shaft.castShadow = true; this.bit.add(shaft);
    const pos = [], idx = [], T = 5.5, N = 170, R = 0.137, L = 0.86;
    for (let i = 0; i <= N; i++) { const a = i / N * T * 6.283, y = i / N * L; pos.push(Math.cos(a) * 0.016, y + 0.012, Math.sin(a) * 0.016, Math.cos(a) * R, y, Math.sin(a) * R); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    const fl = new THREE.Mesh(fg, std('#cf4326', { side: THREE.DoubleSide, metalness: 0.25, roughness: 0.38 })); fl.castShadow = true; this.bit.add(fl);
    const head = this.head = new THREE.Group(); head.position.y = 1.0; g.add(head);
    const into = to => (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; to.add(o); return o; };
    this.into = into; this.blk = blk; this.steel = gr; const bars = [], motor = new THREE.Group(); head.add(motor); this.tops = { plain: motor }; this.grips = { plain: bars, electric: bars }; let add = into(motor);
    add(new THREE.CylinderGeometry(0.036, 0.05, 0.08, 20), blk, 0, 0.02, 0); add(new THREE.BoxGeometry(0.16, 0.13, 0.17), red, 0, 0.12, -0.01); add(new THREE.BoxGeometry(0.17, 0.035, 0.18), blk, 0, 0.2, -0.01); add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), blk, 0, 0.13, 0.085, Math.PI / 2);
    add(new THREE.BoxGeometry(0.05, 0.05, 0.07), std('#d9dcd8'), 0.05, 0.235, -0.03); add(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12), gr, -0.1, 0.1, -0.04, 0, 0, Math.PI / 2);
    this.bars = new THREE.Group(); head.add(this.bars); add = into(this.bars);
    for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 10), blk, s * 0.17, 0.09, 0.02, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 14), blk, s * 0.29, 0.09, 0.02, 0, 0, Math.PI / 2); const m = makeHand(s, 0.018); lay(m, V(s * 0.29, 0.09, 0.02), V(-s, 0, 0), V(0, -1, -0.45), 0.018); this.bars.add(m); bars.push(m); }
    this.kind = 'plain'; this.spin = 0;
  }
  get hands() { return this.grips[this.kind]; }
  // Swap the top end. The other two are built the first time you pick them up.
  pick(kind, turn) {
    this.turn = turn; if (!this.tops[kind]) this[kind](); this.kind = kind; for (const [k, o] of Object.entries(this.tops)) o.visible = k === kind; this.bars.visible = kind !== 'hand';
  }
  // A drill motor with a battery on top
  electric() {
    const top = this.tops.electric = new THREE.Group(), add = this.into(top), shell = std('#d9a21f', { roughness: 0.45 }), blk = this.blk; this.head.add(top);
    add(new THREE.CylinderGeometry(0.036, 0.046, 0.07, 20), blk, 0, 0.015, 0); add(new THREE.CylinderGeometry(0.066, 0.058, 0.11, 24), shell, 0, 0.1, 0); add(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 24), blk, 0, 0.16, 0);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.13), blk, 0, 0.196, 0); add(new THREE.BoxGeometry(0.102, 0.014, 0.132), shell, 0, 0.206, 0); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.012, 0.006, 0.004), std('#9fe08a'), -0.02 + i * 0.02, 0.182, 0.067);
  }
  // A crank. The left hand leans on the knob, and the right hand goes around with the grip.
  hand() {
    const top = this.tops.hand = new THREE.Group(), C = this.crank = new THREE.Group(), add = this.into(C), blk = this.blk, bar = this.steel, r = 0.012, q = Math.PI / 2; this.head.add(top); top.add(C); top.position.y = -0.05;
    add(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 16), bar, 0, 0.0, 0); add(new THREE.CylinderGeometry(r, r, CRANK, 10), bar, CRANK / 2, 0.03, 0, 0, 0, q); add(new THREE.CylinderGeometry(r, r, 0.17, 10), bar, CRANK, 0.115, 0); add(new THREE.CylinderGeometry(0.019, 0.019, 0.13, 14), blk, CRANK, 0.115, 0); add(new THREE.CylinderGeometry(r, r, CRANK, 10), bar, CRANK / 2, 0.2, 0, 0, 0, q); add(new THREE.CylinderGeometry(r, r, 0.07, 10), bar, 0, 0.235, 0);
    for (const y of [0.03, 0.2]) add(new THREE.SphereGeometry(r, 10, 8), bar, CRANK, y, 0); this.into(top)(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 16), blk, 0, 0.27, 0, 0, 0, q);
    const L = makeHand(-1, 0.026), R = this.cranker = makeHand(1, 0.019); lay(L, V(0, 0.27, 0), V(1, 0, 0), V(0, -1, -0.35), 0.026); top.add(L, R); this.grips.hand = [L, R];
  }
  set(depth, rpm, dt, still) {
    const hand = this.kind === 'hand', shake = hand ? 0 : this.kind === 'electric' ? still * 0.4 : still; this.spin -= rpm * this.turn * dt; if (hand) { this.crank.rotation.y = this.spin; const x = Math.cos(this.spin) * CRANK, z = -Math.sin(this.spin) * CRANK; lay(this.cranker, this.at.set(x, 0.115, z), UP, this.palm.set(-0.8, 0, -0.6), 0.019); }
    this.bit.rotation.y = this.spin; this.group.position.y = -depth + 0.01; this.head.position.x = Math.sin(this.spin * 3.1) * shake * 0.004; this.head.rotation.z = Math.sin(this.spin * 2.3) * shake * 0.012; }
}
