import * as THREE from 'three';
import { atmo } from './atmo.js';

// The angler's hands: a deerskin chopper mitt sculpted around whatever it holds,
// a knit cuff, and a wool sleeve that runs back over the elbow to the shoulder.
//
// A hand lives in its own space. The held thing lies along x and rests at the
// origin. The palm is under it (+y points out of the palm), the fingers go away
// (-z) and curl up the far side, and the wrist comes back toward the angler (+z).

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// How a hand sits on what it holds. thumb: points [along, around] on the held thing, where
// around runs from the palm (0) up the near side (below zero). wrist and dir: where the arm leaves.
const HOLDS = {
  // Palm up under a fish: fingers under the belly, thumb up the near side.
  cup: { curl: 9, thumb: [[0.036, -0.6], [0.043, -1.05], [0.046, -1.5]], wrist: [0, -0.024, 0.088], dir: [0, -0.42, 0.9] },
  // A fist on a bar: fingers over, thumb closing from the other side.
  fist: { curl: 3.4, thumb: [[0.037, -0.9], [0.044, -1.8], [0.036, -2.7]], wrist: [0, -0.02, 0.086], dir: [0, -0.2, 0.98] },
  // A rod handle in line with the arm: fingers wrap under, thumb lies forward along the top.
  rod: { curl: 3.6, thumb: [[0.022, -1.25], [0.05, -1.5], [0.078, -1.55]], wrist: [-0.092, -0.022, 0.012], dir: [-0.95, -0.24, 0.02], along: true }
};

// The bones of the hand, as capsules: [a, b, radius, softness].
// w, h: half width and half height of the held shape. top: how high the fingers and thumb may reach.
function bones({ w, h, hold, top = [9, 9], big = 0 }) {
  const P = HOLDS[hold], out = [], on = (x, phi, r) => V(x, h - (h + r) * Math.cos(phi), -(w + r) * Math.sin(phi));
  const walk = (x, from, long, r, n, stop) => {            // lay a finger around the held shape by its own length
    let phi = from, left = long; while (left > 0 && phi < stop) { const a = on(x, phi, r); phi += 0.03; left -= a.distanceTo(on(x, phi, r)); }
    return Array.from({ length: n + 1 }, (_, i) => on(x, from + (phi - from) * i / n, r));
  };
  const chain = (pts, r0, r1, k) => { for (let i = 1; i < pts.length; i++) out.push([pts[i - 1], pts[i], r0 + (r1 - r0) * (i - 0.5) / (pts.length - 1), k]); };
  const wrist = V(...P.wrist), dir = V(...P.dir); dir.y -= big * 0.75; wrist.y -= big * 0.01; dir.normalize();       // a big fish is held farther out, so the arm drops and leaves the thumb in sight
  for (const [x, long, r] of [[0.029, 0.08, 0.0142], [0.01, 0.089, 0.0148], [-0.009, 0.086, 0.0148], [-0.027, 0.072, 0.0138]]) {
    const f = walk(x, 0.1, long, r, 5, Math.min(P.curl, top[0])); chain(f, r, r * 0.94, 0.017);        // one mitten, not five fingers
    const back = P.along ? V(x * 0.7 - 0.03, -0.02, 0.012) : V(x * 0.9, -0.021, 0.036); out.push([f[0], back, 0.0175, 0.018], [back, P.along ? wrist.clone().add(V(0, 0, x * 0.5)) : V(x * 0.62, wrist.y, wrist.z), 0.0185, 0.018]);
  }
  if (hold === 'fist' && w < 0.03) for (const phi of [-0.6, -1.2, -1.8, -2.4, -2.9]) out.push([on(-0.026, phi, 0.015), on(0.026, phi, 0.015), 0.0155, 0.016]);          // the heel closes on the bar
  const lie = (hold === 'cup' ? 0.052 + big * 0.02 : 0.066) / ((w + h) / 2 + 0.0155), P0 = P.thumb[0][1], t = P.thumb.map(([x, phi]) => on(x, Math.max(phi, P0 - lie * (P0 - phi) / (P0 - P.thumb.at(-1)[1]), -top[1], hold === 'cup' ? -1.3 : -9), 0.0155)); out.push([P.along ? V(-0.03, -0.012, 0.022) : V(0.02, -0.016, 0.054), t[0], 0.0185, 0.014]); chain(t, 0.0165, 0.0148, 0.006);
  return { caps: out, wrist, dir, thumb: t };
}

function field(caps, solid) {
  const C = caps.map(([a, b, r, k]) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; return [a.x, a.y, a.z, x, y, z, 1 / (x * x + y * y + z * z || 1), r, k]; });
  return (x, y, z) => {
    let d = 1;
    for (let i = 0; i < C.length; i++) { const c = C[i], px = x - c[0], py = y - c[1], pz = z - c[2], t = clamp((px * c[3] + py * c[4] + pz * c[5]) * c[6]), qx = px - c[3] * t, qy = py - c[4] * t, qz = pz - c[5] * t; d = smin(d, Math.sqrt(qx * qx + qy * qy + qz * qz) - c[7], c[8]); }
    return solid ? Math.max(d, -solid(x, y, z)) : d;
  };
}

// Surface nets: one smooth skin over the field.
function skin(f, lo, hi, s = 0.0056) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), id = new Int32Array(D.length).fill(-1), pos = [], idx = [];
  // Look at blocks first. One far from the skin gets a single value.
  const B = 4, far = s * B * 0.87 + 0.006;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const m = f(lo[0] + (I + 1.5) * s, lo[1] + (J + 1.5) * s, lo[2] + (K + 1.5) * s), flat = Math.abs(m) > far;
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) D[at(i, j, k)] = flat ? m : f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = a.slice(); b[ax] = 1;
      const p = D[at(i + a[0], j + a[1], k + a[2])], q = D[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue;
      const t = p / (p - q); c++; x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t;
    }
    if (!c) continue; id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const p = D[at(i, j, k)] < 0;
    if (p !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p);
    if (p !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p);
    if (p !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p);
  }
  return { pos, idx };
}

// side: 1 right, -1 left. solid(x, y, z): distance to the held thing, below zero inside it.
export function handGeometry(side, grip) {
  const { caps, wrist, dir, thumb } = bones(grip), own = grip.solid, f = field(caps, own && ((x, y, z) => own(x * side, y, z))), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const [a, b, r] of caps) for (const p of [a, b]) ['x', 'y', 'z'].forEach((q, i) => { lo[i] = Math.min(lo[i], p[q] - r - 0.026); hi[i] = Math.max(hi[i], p[q] + r + 0.026); });
  const { pos, idx } = skin(f, lo, hi), nor = [], uv = [], e = 0.0012;
  for (let i = 0; i < pos.length; i += 3) {
    let nx, ny, nz, at;
    for (let k = 0; k < 2; k++) {                         // settle each point onto the true surface
      const x = pos[i], y = pos[i + 1], z = pos[i + 2]; at = f(x, y, z); nx = f(x + e, y, z) - at; ny = f(x, y + e, z) - at; nz = f(x, y, z + e) - at;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const d = clamp(at, -0.003, 0.003); pos[i] -= nx * d; pos[i + 1] -= ny * d; pos[i + 2] -= nz * d;
    }
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], o = 0.009, open = clamp(f(x + nx * o, y + ny * o, z + nz * o) / o), grain = 0.5 + 0.5 * Math.sin(x * 210 + Math.sin(z * 170) * 2 + y * 130);
    nor.push(nx, ny, nz); uv.push(0.02 + 0.6 * clamp(open * 1.5 - 0.35) + 0.36 * clamp((open - 0.82) * 4) * (0.35 + 0.4 * grain), 0.25);
  }
  // Hem of the mitt, then the knit cuff. Its ribs run along the arm.
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir), v = V(), J = 60;
  const lathe = (rows, rib, tone) => {
    const at = pos.length / 3;
    rows.forEach(([s, r], i) => { const [s0, r0] = rows[Math.max(0, i - 1)], [s1, r1] = rows[Math.min(rows.length - 1, i + 1)], len = Math.hypot(s1 - s0, r1 - r0) || 1;
      for (let j = 0; j <= J; j++) { const a = j / J * 6.2832, w = rib ? Math.cos(a * 20) : 0, R = r + w * rib; v.set(Math.cos(a) * R * 1.1, Math.sin(a) * R * 0.9, s).applyQuaternion(q).add(wrist); pos.push(v.x, v.y, v.z); v.set(Math.cos(a + w * 0.0) * (s1 - s0) / len, Math.sin(a) * (s1 - s0) / len, -(r1 - r0) / len).applyQuaternion(q); nor.push(v.x, v.y, v.z); uv.push(tone(w, i), rib ? 0.75 : 0.25);
        if (i && j) { const b = at + i * (J + 1) + j, d = b - J - 1; idx.push(d - 1, d, b, d - 1, b, b - 1); } } });
  };
  lathe([[-0.022, 0.028], [-0.016, 0.0375], [-0.006, 0.0402], [0.004, 0.0412], [0.0095, 0.0418], [0.012, 0.0405], [0.011, 0.036]], 0, (w, i) => i === 3 ? 0.3 : i > 4 ? 0.4 : 0.6);
  const leather = idx.length;
  lathe([[0.004, 0.034], [0.012, 0.0362], [0.024, 0.0345], [0.034, 0.0325], [0.046, 0.030]], 0.0011, w => 0.5 + w * 0.42);
  if (side < 0) { for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; } for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.addGroup(0, leather, 0); g.addGroup(leather, idx.length - leather, 1);
  g.userData = { wrist: wrist.clone().addScaledVector(dir, 0.034), dir, thumb: thumb.at(-1) };
  return g;
}

// The leather and the knit. Set the color of the first to change the mitts. Their tones come
// from one small picture, dark seams to worn leather, so they use the same shader as other things
// with a picture on them. A shader of their own is a risk on some phones.
let mats; export function mittMaterials() {
  if (mats) return mats; const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d');
  [['#78706a', '#e6e6e6', '#ffffff', 4], ['#857a66', '#cfc4ab', '#e2d9c4', 0]].forEach(([a, b, d, y]) => { const q = g.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, a); q.addColorStop(0.62, b); q.addColorStop(1, d); g.fillStyle = q; g.fillRect(0, y, 64, 4); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  return (mats = ['#c08a4c', '#ffffff'].map(color => atmo(new THREE.MeshStandardMaterial({ color, map, roughness: 0.88 }))));
}
// A stand-in for a hand that is not sculpted yet. It has every part a real one has, because
// a shape without normals makes the renderer build an extra shader at start.
const blank = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(6, 2)); g.setIndex([0, 1, 2]); g.addGroup(0, 3, 0); return g; };
// A hand closed around a round bar of this radius. hold: 'fist' or 'rod'. A mug is hollow,
// so it is cut out of the mitt. Otherwise the mitt shows inside when you tip it to drink.
const bars = {};
export function makeHand(side, radius, hold = 'fist') {
  const m = new THREE.Mesh(blank(), mittMaterials()); m.castShadow = true; m.frustumCulled = false; m.userData.side = side;
  // Sculpted the first time it is seen, so the game opens no slower.
  if (radius) m.userData.sculpt = () => { m.geometry = bars[[side, radius, hold]] ??= handGeometry(side, { w: radius, h: radius, hold, solid: radius > 0.03 && ((x, y, z) => Math.hypot(y - radius, z) - radius - 0.0022) }); m.userData.sculpt = null; };
  return m;
}

// Black and red buffalo plaid, drawn once.
let wool; function woolMat() {
  if (wool) return wool; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#a32a20'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(18,14,16,.62)'; g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64);
  g.lineWidth = 1; for (let i = -128; i < 128; i += 4) { g.strokeStyle = i % 8 ? 'rgba(0,0,0,.16)' : 'rgba(255,220,200,.09)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (wool = atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 1 })));
}

// Sewn-on patches, one for each Survival lake you have won. Each is drawn the first time you wear it.
const SEWN = {
  lotw: g => { g.fillStyle = '#16324f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e9eef0'; g.fillRect(0, 78, 128, 50); g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(88, 40, 10, 0, 7); g.fill(); for (const [x, k] of [[38, 0.8], [88, 0.72], [62, 1.1]]) for (let i = 0; i < 3; i++) { g.fillStyle = '#3f8a58'; g.beginPath(); g.moveTo(x, 84 - (60 - i * 17) * k); g.lineTo(x - (11 + i * 4) * k, 84 - (34 - i * 17) * k); g.lineTo(x + (11 + i * 4) * k, 84 - (34 - i * 17) * k); g.fill(); } },
  red: g => { g.fillStyle = '#f0e6d0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d2352a'; g.beginPath(); g.arc(64, 62, 30, 0, 7); g.fill(); g.fillStyle = '#2a5d86'; g.fillRect(0, 74, 128, 54); g.strokeStyle = '#f5f8fa'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(14, 98); g.lineTo(44, 90); g.lineTo(58, 104); g.lineTo(84, 88); g.lineTo(114, 98); g.stroke(); }
};
const sewn = {}; function patchMat(id) {
  if (sewn[id]) return sewn[id]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 58, 0, 7); g.clip(); SEWN[id](g); g.lineWidth = 15; g.strokeStyle = '#e0a93a'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(90,55,10,.55)'; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832; g.beginPath(); g.moveTo(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49); g.lineTo(64 + Math.cos(a + 0.05) * 58, 64 + Math.sin(a + 0.05) * 58); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (sewn[id] = atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
}
// Where each patch sits: the middle row of the sleeve, and how wide it is
const PLACE = [[8, 0.088], [15, 0.088]], ACROSS = [1, 8], MID = 4.5;

// One arm of the jacket. It bends at the elbow and always ends at the shoulder, out of sight.
const N = 30, K = 18, TURN = Array.from({ length: K + 1 }, (_, j) => [Math.cos(j / K * 6.28319), Math.sin(j / K * 6.28319)]), UPPER = 0.31, FORE = 0.3;
export class Arm {
  constructor(side) {
    this.side = side; const g = this.geo = new THREE.BufferGeometry(), idx = [], uv = [], n = (N + 1) * (K + 1);
    this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3);
    for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) { uv.push(j / K * 3, 0); if (i && j) { const b = i * (K + 1) + j, d = b - K - 1; idx.push(d - 1, b, d, d - 1, b - 1, b); } }
    this.uv = new THREE.Float32BufferAttribute(uv, 2); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3)); g.setAttribute('uv', this.uv); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, woolMat()); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false;
    // The cloth: a rolled hem, more room toward the shoulder, and folds that bunch at the elbow.
    this.rad = Float32Array.from({ length: n }, (_, q) => {
      const i = Math.floor(q / (K + 1)), th = (q % (K + 1)) / K * 6.28319; if (i < 3) return [0.037, 0.0465, 0.0505][i]; const x = i / N, bend = Math.exp(-((x - 0.55) ** 2) / 0.03);
      return 0.05 + 0.017 * Math.min(1, x * 1.6) + Math.sin(i * 1.75 + Math.sin(th + side) * 1.7) * (0.0014 + 0.0026 * bend) + Math.sin(i * 0.9 + th * 2) * 0.0012;
    });
    this.w = V(); this.d = V(); this.e = V(); this.a = V(); this.pole = V(); this.t = V(); this.u = V(); this.v = V(); this.q = V(); this.c = Array.from({ length: 6 }, () => V()); this.line = Array.from({ length: N + 1 }, () => V());
  }
  // A patch is a piece of the sleeve's own surface with its own picture, so it bends with the cloth.
  // It borrows the sleeve's points. Let go of them before you throw a patch away, or the sleeve freezes in place.
  sew(ids) {
    const key = ids.join(); if (key === (this.sewn ?? '')) return; this.sewn = key; for (const q of this.patches ?? []) { q.geo.deleteAttribute('position').deleteAttribute('normal').dispose(); q.mesh.removeFromParent(); }
    this.patches = ids.filter(id => SEWN[id]).slice(0, PLACE.length).map((id, k) => {
      const [row, wide] = PLACE[k], from = row - 5, to = row + 5, geo = new THREE.BufferGeometry(), idx = []; for (let i = Math.max(3, from); i < to; i++) for (let j = ACROSS[0]; j < ACROSS[1]; j++) { const d = i * (K + 1) + j, b = d + K + 1; idx.push(d, b + 1, d + 1, d, b, b + 1); }
      geo.setAttribute('position', this.geo.attributes.position); geo.setAttribute('normal', this.geo.attributes.normal); const uv = new THREE.BufferAttribute(new Float32Array((N + 1) * (K + 1) * 2).fill(-1), 2); geo.setAttribute('uv', uv); geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, patchMat(id)); mesh.frustumCulled = false; this.mesh.add(mesh); return { geo, mesh, uv, row, wide, from: Math.max(3, from), to };
    });
  }
  // hand: a mesh from this file. shoulder: world position. out: which way the elbow points.
  wear(hand, shoulder, out) {
    hand.userData.sculpt?.(); const { w, d, e, a, pole, t, u, v, q, c, line, p, n } = this, I = hand.geometry.userData; this.mesh.visible = true; hand.updateWorldMatrix(true, false);
    w.copy(I.wrist); w.x *= this.side; w.applyMatrix4(hand.matrixWorld); d.copy(I.dir); d.transformDirection(hand.matrixWorld);
    a.subVectors(shoulder, w); const D = a.length(), grow = Math.max(1, D / (UPPER + FORE) / 0.985), f = FORE * grow, up = UPPER * grow; a.divideScalar(D);
    const along = clamp((f * f - up * up + D * D) / (2 * D), 0.02, f), off = Math.sqrt(Math.max(0, f * f - along * along));
    pole.copy(out).addScaledVector(d, 0.6).addScaledVector(a, -a.dot(pole)).normalize(); e.copy(w).addScaledVector(a, along).addScaledVector(pole, off);
    c[0].copy(w).addScaledVector(d, -0.001); c[1].copy(w).addScaledVector(d, 0.06); c[2].copy(c[1]).lerp(e, 0.62); c[3].copy(e); c[4].copy(e).lerp(shoulder, 0.35); c[5].copy(shoulder);
    for (let i = 0; i <= N; i++) {                        // a quadratic B-spline through the six marks
      const x = Math.min(3.9999, Math.pow(i / N, 1.12) * 4), k = Math.floor(x), s = x - k, A = k ? q.addVectors(c[k], c[k + 1]).multiplyScalar(0.5) : q.copy(c[0]), P = line[i];
      const end = k === 3 ? c[5] : v.addVectors(c[k + 1], c[k + 2]).multiplyScalar(0.5); P.copy(A).multiplyScalar((1 - s) * (1 - s)).addScaledVector(c[k + 1], 2 * s * (1 - s)).addScaledVector(end, s * s);
    }
    let run = 0; const ran = (this.ran ??= new Float32Array(N + 1)), rad = this.rad, fat = Math.pow(grow, 0.5);
    u.set(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      t.subVectors(line[Math.min(N, i + 1)], line[Math.max(0, i - 1)]).normalize(); if (i) run += line[i].distanceTo(line[i - 1]); ran[i] = run;
      v.crossVectors(t, u).normalize(); u.crossVectors(v, t).normalize(); const back = i === 0 ? 0.004 : i === 1 ? -0.004 : 0;       // a soft rolled hem
      const P = line[i], wide = 1 + (fat - 1) * i / N, gap = i ? Math.max(0.01, line[Math.min(N, i + 1)].distanceTo(line[i - 1])) : 1, tex = this.uv.array;
      for (let j = 0; j <= K; j++) {
        const [cs, sn] = TURN[j], at = i * (K + 1) + j, r = rad[at] * wide, slope = i < 1 ? 3 : (rad[Math.min(N, i + 1) * (K + 1) + j] - rad[at - K - 1]) / gap, o = at * 3, l = 1 / Math.sqrt(1 + slope * slope), x = v.x * cs + u.x * sn, y = v.y * cs + u.y * sn, z = v.z * cs + u.z * sn;
        p[o] = P.x + x * r + t.x * back; p[o + 1] = P.y + y * r + t.y * back; p[o + 2] = P.z + z * r + t.z * back; n[o] = (x - t.x * slope) * l; n[o + 1] = (y - t.y * slope) * l; n[o + 2] = (z - t.z * slope) * l; tex[at * 2 + 1] = run / 0.125;
      }
    }
    for (const q of this.patches ?? []) { const a = q.uv.array; for (let i = q.from; i <= q.to; i++) for (let j = ACROSS[0]; j <= ACROSS[1]; j++) { const o = (i * (K + 1) + j) * 2, r = rad[i * (K + 1) + j] * fat; a[o] = 0.5 + (j - MID) / K * 6.28319 * r / q.wide; a[o + 1] = 0.5 - (ran[i] - ran[q.row]) / q.wide; } q.uv.needsUpdate = true; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = this.uv.needsUpdate = true;
  }
}

// Lay a hand on something: `at` is a point on its axis, `along` the way the thumb
// side points down that axis, `palm` the way the palm faces.
const L = new THREE.Matrix4(), M = new THREE.Matrix4(), x = V(), y = V(), z = V();
export function lay(hand, at, along, palm, radius) {
  x.set(hand.userData.side, 0, 0); y.set(0, 1, 0); L.makeBasis(x, y, z.crossVectors(x, y));
  x.copy(along).normalize(); y.copy(palm).addScaledVector(x, -palm.dot(x)).normalize(); M.makeBasis(x, y, z.crossVectors(x, y)).multiply(L.transpose());
  hand.quaternion.setFromRotationMatrix(M); hand.position.copy(at).addScaledVector(y, -radius);
}

// Sculpt a pair of hands for this very fish. The fish is cut out of each mitt, so
// a mitt meets the belly and can never reach inside it, whatever the species or size.
const reachTo = (h, r, top) => Math.acos(clamp((h - top) / (h + r), -1, 1));
export function fishHold(fish, len, i) {
  const { oval } = fish.userData, two = len > 0.34, s = i ? 1 : -1; if (!two && !i) return null;
  const hx = two ? -s * Math.max(0.062 / len, Math.min(0.2, 0.25 / len)) : 0.02, o = oval(hx), h = o.h * len, w = o.w * len;
  let low = 9; for (let k = -3; k <= 3; k++) { const q = oval(hx + k * 0.01 / len); low = Math.min(low, (q.mid - q.h) * len); }
  low = Math.max(low, (o.mid - o.h) * len - 0.005);
  const gap = len < 0.13 ? 0.0055 : 0.002, solid = (px, py, pz) => { const q = oval(hx - px / len), a = q.w * len + gap, b = q.h * len + gap; return (Math.hypot(pz / a, (py + low - q.mid * len) / b) - 1) * Math.min(a, b); };
  const W = Math.max(w, 0.042), H = Math.max(h, 0.022), g = handGeometry(s, { w: W, h: H, hold: 'cup', big: clamp((len - 0.5) / 0.4) + clamp((len - 1.1) / 0.5) * 0.7, top: [reachTo(H, 0.0145, h), reachTo(H, 0.0155, h * 0.95)], solid });
  g.userData.x = hx; g.userData.low = low / len; return g;
}
