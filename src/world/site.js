import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmo } from './atmo.js';
import { kit, box, glowTexture } from './scenery.js';
import { makeRng, clamp } from '../sim/rng.js';
import { Crowd, FLOOR, mood, wear } from './crowd.js';
import { GRID, SECTIONS, VENDORS } from '../data/event.js';

// The Extravaganza on Hole-in-the-Day Bay, in site metres: Center Ice is at 0, 0, north is
// -z, and the shuttle lot is to the south. It is built the first time you go, and taken
// down when you leave.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const FONT = '"National Park",sans-serif';

// Places you can walk up to. `face` is where the thing itself stands.
export const PLACES = {
  gate: { x: 0, z: 128, name: 'Gate', act: 'Check in' }, scale: { x: -11.4, z: -5, name: 'Weigh-in tent', act: 'Weigh-in' }, info: { x: 13.2, z: -4, name: 'Information', act: 'Information' }, stage: { x: 0, z: -7.5, name: 'Main stage', act: 'Leaderboard' }, prizes: { x: -13.5, z: -14.2, name: 'Prize display', act: 'See the prizes' },
  grill: { x: -20, z: 10.6, name: VENDORS[0].name, act: 'Order' }, coffee: { x: -11.5, z: 10.6, name: VENDORS[1].name, act: 'Order' }, bait: { x: 11.5, z: 10.6, name: VENDORS[2].name, act: 'Shop' }, outfit: { x: 20, z: 10.6, name: VENDORS[3].name, act: 'Shop' }, bags: { x: 19.5, z: 2.2, name: 'Beanbag toss', act: 'Play' }
};
export const LOT = { x: 1.5, z: 153 }, CANNON = { x: 8.2, z: -10.5 };
const WALLS = [[-17.6, -5, 4.4, 3.4], [16.6, -4, 2.2, 2.6], [0, -15.5, 6, 3], [11.4, -15.6, 3, 0.7], [-20, 14, 2.7, 1.8], [-11.5, 14, 2.7, 1.8], [11.5, 14, 2.7, 1.8], [20, 14, 2.7, 1.8], [-11.2, -17.2, 1.7, 2.9], [-17, -17.4, 1.6, 2.2], [8.2, -10.5, 0.9, 1.3], [-5.4, 124.4, 1.2, 0.8], [5.4, 124.4, 1.2, 0.8], [0, 3.4, 0.5, 0.5]];

// Where to head next to get from a to b: b itself, or the first corner on the shortest way
// around the tents.
const G = 0.5, solid = (x, z, g) => WALLS.some(w => Math.abs(x - w[0]) < w[2] + g && Math.abs(z - w[1]) < w[3] + g);
function clear(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  return !WALLS.some(([cx, cz, w, d]) => { let t0 = 0, t1 = 1; for (const [p, v, c, r] of [[a.x, dx, cx, w + G], [a.z, dz, cz, d + G]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p - c) >= r) return false; continue; } const i = (c - r - p) / v, j = (c + r - p) / v; t0 = Math.max(t0, Math.min(i, j)); t1 = Math.min(t1, Math.max(i, j)); } return t0 < t1 - 1e-6; });
}
let nodes;
export function wayTo(a, b) {
  // The snow fence only opens at the gate, so go to the opening first and then through it.
  const gz = 124.4, side = Math.sign(a.z - gz) || 1; if ((b.z - gz) * side < 0 && Math.abs(a.x + (b.x - a.x) * (gz - a.z) / (b.z - a.z)) > 3.2) { if (Math.abs(a.x) < 3) return { x: a.x, z: gz - side * 1.8 }; b = { x: 0, z: gz + side * 2 }; }
  if (clear(a, b)) return b; const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  if (!nodes) { nodes = WALLS.flatMap(([x, z, w, d]) => [-1, 1].flatMap(i => [-1, 1].map(j => ({ x: x + i * (w + 0.85), z: z + j * (d + 0.85) })))).filter(n => !solid(n.x, n.z, 0.6)); for (const n of nodes) n.to = nodes.filter(m => m !== n && clear(n, m)); }
  // Work back from b, so every corner knows how far it still is.
  for (const n of nodes) { n.left = clear(n, b) ? far(n, b) : Infinity; n.done = false; }
  for (;;) { let n = null; for (const m of nodes) if (!m.done && m.left < (n?.left ?? Infinity)) n = m; if (!n) break; n.done = true; for (const m of n.to) m.left = Math.min(m.left, n.left + far(n, m)); }
  let best = b, bd = Infinity; for (const n of nodes) { const d = far(a, n) + n.left; if (d < bd && far(a, n) > 0.4 && clear(a, n)) { bd = d; best = n; } } return best;
}

// All lettering goes on one sheet, so every sign on the site is one draw.
function signs() {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), parts = []; let x = 0, y = 0, row = 0;
  return {
    add(w, h, paint, at, ry = 0, { px = 64, both = true, rx = 0 } = {}) {
      const W = Math.min(S, Math.round(w * px)), H = Math.round(h * px); if (x + W > S) { x = 0; y += row + 2; row = 0; } if (y + H > S) throw new Error('The sign sheet is full'); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; paint(g, W, H); g.restore();
      const u0 = (x + 1) / S, u1 = (x + W - 1) / S, v1 = 1 - (y + 1) / S, v0 = 1 - (y + H - 1) / S; x += W + 2; row = Math.max(row, H);
      const put = (at, ry) => { for (const back of both ? [0, 1] : [0]) { const p = new THREE.PlaneGeometry(w, h), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); p.translate(0, 0, 0.012); if (back) p.rotateY(Math.PI); p.rotateX(rx); p.rotateY(ry); p.translate(...at); parts.push(p); } };
      put(at, ry); return put;                                     // hang the same sign again somewhere else
    },
    build() { return new THREE.Mesh(mergeGeometries(parts), atmo(new THREE.MeshLambertMaterial({ map: tex(cv) }))); }
  };
}
const words = (g, text, x, y, size, color, weight = 800, max) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.fillText(text, x, y, max); };
const plate = (bg, fg, lines, edge) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(4, h * 0.05); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); } const n = lines.reduce((a, l) => a + l[1], 0); let y = (h - n * h) / 2; for (const [t, k, c] of lines) { words(g, t, w / 2, y + k * h / 2, k * h * 0.82, c ?? fg, 800, w * 0.92); y += k * h; } };

// A drilled hole seen from above: dark water, a wet rim, and the slush the auger threw up.
export function holeTexture() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), rng = makeRng(8), dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const q = g.createRadialGradient(64, 64, 14, 64, 64, 62); q.addColorStop(0, 'rgba(150,186,206,.95)'); q.addColorStop(0.5, 'rgba(186,208,222,.6)'); q.addColorStop(1, 'rgba(205,222,234,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) { const a = rng.next() * 7, d = 21 + Math.abs(rng.normal()) * 13; dot(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, rng.range(1, 3.4), rng.chance(0.6) ? 'rgba(236,244,250,.9)' : 'rgba(150,182,202,.8)'); } dot(64, 64, 21, '#7fb0c4'); dot(64, 65, 19, '#0a2c3c'); dot(64, 67, 17, '#041722'); return tex(cv);
}
// One small sign on a lath behind every hole, with its number. It stays clear of a second hole and of what you see from there.
function stakes(list) {
  const cv = document.createElement('canvas'); cv.width = 704; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#ff7a1c'; g.fillRect(0, 0, 640, 64); g.fillStyle = '#cda56a'; g.fillRect(640, 0, 64, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) words(g, String(i), i * 64 + 32, 35, 60, '#1b0a02', 850);
  const parts = [], tag = (p, cell) => { p.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count).fill(cell), 1)); parts.push(p); };
  tag(new THREE.BoxGeometry(0.03, 0.62, 0.014).translate(0, 0.31, 0), -1); for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const p = new THREE.PlaneGeometry(0.075, 0.13).translate((k - 1.5) * 0.075, 0.56, 0.009); if (s < 0) p.rotateY(Math.PI); tag(p, k); }
  const base = mergeGeometries(parts), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k]); const max = 420, at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); geo.setAttribute('aAt', at); geo.instanceCount = 0;
  const m = new THREE.Mesh(geo, atmo(new THREE.MeshLambertMaterial({ map: tex(cv) }), sh => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aCell;attribute vec4 aAt;\nvoid main() {').replace('#include <uv_vertex>', '#include <uv_vertex>\nfloat dg=aCell<0.?10.:floor(mod(floor(aAt.w+.5)/pow(10.,3.-aCell)+.0001,10.));vMapUv=vec2((dg+uv.x)/11.,uv.y);')
      .replace('#include <beginnormal_vertex>', 'float yc=cos(aAt.z),ys=sin(aAt.z);vec3 objectNormal=vec3(normal.x*yc+normal.z*ys,normal.y,-normal.x*ys+normal.z*yc);').replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x*yc+position.z*ys+aAt.x,position.y,-position.x*ys+position.z*yc+aAt.y);');
  })); m.frustumCulled = false; m.position.y = FLOOR;
  return { mesh: m, sort(eye, reach) { let n = 0; for (const h of list) { const d = Math.abs(h.x - eye.x) + Math.abs(h.z - eye.z); if (d < reach && n < max) at.array.set([h.x + 0.55, h.z - 0.85, (h.n * 7 % 10 - 5) * 0.03, h.n], n++ * 4); } geo.instanceCount = n; at.needsUpdate = true; } };
}
function flagTexture() {
  const cv = document.createElement('canvas'); cv.width = 380; cv.height = 200; const g = cv.getContext('2d'); for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#b22234'; g.fillRect(0, i * 200 / 13, 380, 200 / 13 + 1); } g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, 152, 200 * 7 / 13); g.fillStyle = '#fff';
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { const x = 152 / 12 * (1 + c * 2 + (r % 2)), y = 107.7 / 10 * (r + 1); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, d = k % 2 ? 1.9 : 4.8; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); } return tex(cv);
}

export function makeSite({ holes, people, year, phone, busy = 1 }) {
  const root = new THREE.Group(), glow = glowTexture(), rng = makeRng(year.seed + 3), S = signs(), win = new THREE.MeshLambertMaterial({ color: '#24323e' });
  const hub = kit(), far = kit(), at = (k, x, z, ry = 0) => { k.at.makeRotationY(ry).setPosition(x, FLOOR - 0.03, z); }, cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
  const here = busy > 0.5, name = `${year.year} ICE FISHING EXTRAVAGANZA`;
  const tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals(); return g; };
  const cone = (w, d, h) => { const g = new THREE.CylinderGeometry(0.02, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4); return g.scale(w, h, d); };

  // Main stage, its roof and its backdrop
  at(hub, 0, -15.5); hub.add(box(11, 1, 5), '#4a5058', 0, 0.5, 0); hub.add(box(11.1, 0.08, 5.1), '#a98a5e', 0, 1.03, 0); for (const s of [-1, 1]) { for (const z of [-2.2, 2.2]) hub.add(box(0.22, 4.4, 0.22), '#9aa3aa', s * 5.2, 3.1, z); hub.add(box(1.1, 2.4, 0.9), '#2b3036', s * 6.4, 1.3, 2); hub.add(box(0.9, 1, 0.03), '#4b545c', s * 6.4, 1.9, 2.46); } hub.add(box(11.6, 0.3, 5.6), '#d9442f', 0, 5.4, 0); hub.add(box(11.2, 0.05, 5.2), '#eef3f9', 0, 5.58, 0); hub.add(box(10.4, 3.9, 0.08), '#20425e', 0, 3.1, -2.2);
  for (let i = 0; i < 3; i++) hub.add(box(1.4, 0.33 * (i + 1), 0.35), '#5b626a', -4, 0.165 * (i + 1), 3.6 - i * 0.35); hub.add(box(0.5, 1.1, 0.4), '#8a5c34', 1.5, 1.6, 1.4);
  S.add(9.8, 3.3, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#173a56'); q.addColorStop(1, '#3f86b4'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#eaf3fa'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.86 + 5 * Math.sin(x * 0.03)); g.lineTo(w, h); g.fill(); words(g, 'BRAINERD JAYCEES', w / 2, h * 0.16, h * 0.13, '#ffd27a'); words(g, 'ICE FISHING', w / 2, h * 0.38, h * 0.24, '#fff', 850); words(g, 'EXTRAVAGANZA', w / 2, h * 0.61, h * 0.24, '#fff', 850); words(g, `HOLE-IN-THE-DAY BAY  •  GULL LAKE  •  ${year.year}`, w / 2, h * 0.79, h * 0.085, '#ffd27a'); }, [0, 3.2, -17.62], 0, { both: false, px: 80 });
  S.add(11.4, 0.62, plate('#d9442f', '#fff', [[`${year.nth} ANNUAL  •  A DAY FOR GOOD CAUSES`, 0.72]]), [0, 5.4, -12.66], 0, { both: false, px: 60 });

  // Weigh-in tent: open on the side that faces Center Ice
  const peak = (x, z, w, d, h, wall, top) => { at(hub, x, z); for (const a of [-1, 1]) for (const b of [-1, 1]) hub.add(cyl(0.05, 0.05, h, 6), '#9aa3aa', a * w / 2, h / 2, b * d / 2); hub.add(cone(w + 0.5, d + 0.5, 1.5), top, 0, h + 0.72, 0); hub.add(box(w + 0.35, 0.34, d + 0.35), wall, 0, h - 0.14, 0); };
  peak(-17, -5, 8.4, 7.2, 2.7, '#f4f6f8', '#ffffff'); at(hub, -17, -5); hub.add(box(0.05, 2.6, 7.2), '#dfe7ee', -4.2, 1.3, 0); for (const s of [-1, 1]) hub.add(box(8.4, 2.6, 0.05), '#dfe7ee', 0, 1.3, s * 3.6); hub.add(box(0.9, 0.86, 5), '#8f7450', 3.3, 0.45, 0); hub.add(box(1.02, 0.05, 5.1), '#c9ab7c', 3.3, 0.9, 0);
  hub.add(box(0.5, 0.16, 0.5), '#cfd6dc', 3.3, 1.02, -0.9); hub.add(box(0.1, 0.5, 0.1), '#8d969d', 3.05, 1.3, -0.9); hub.add(box(0.1, 0.4, 0.6), '#1e2a33', 3.09, 1.62, -0.9); hub.add(cyl(0.7, 0.7, 0.75, 20), '#2f6f9a', 1.2, 0.4, 1.9); hub.add(cyl(0.64, 0.64, 0.04, 20), '#7cc0dc', 1.2, 0.76, 1.9); hub.add(cyl(0.7, 0.7, 0.75, 20), '#2f6f9a', -0.4, 0.4, 1.9); hub.add(cyl(0.64, 0.64, 0.04, 20), '#7cc0dc', -0.4, 0.76, 1.9);
  for (const z of [-2.2, 2.2]) for (let i = 0; i < 4; i++) { at(hub, -11.8 + i * 1.6, -5 + z * 1.05); hub.add(cyl(0.035, 0.035, 0.95, 6), '#d9442f', 0, 0.48, 0); if (i < 3) hub.add(box(1.6, 0.05, 0.015), '#f0c23c', 0.8, 0.9, 0); }
  S.add(6.6, 0.8, plate('#b8301f', '#fff', [['WEIGH-IN', 0.8]]), [-12.5, 2.9, -5], Math.PI / 2, { px: 60 });

  // Information, registration help and raffle
  peak(16.6, -4, 4.4, 5.2, 2.5, '#2f73b8', '#dfe9f3'); at(hub, 16.6, -4); hub.add(box(0.8, 1, 5), '#dfe7ee', -1.7, 0.5, 0); hub.add(box(0.95, 0.05, 5.1), '#8f7450', -1.7, 1.02, 0); hub.add(cyl(0.3, 0.3, 0.62, 14).rotateX(Math.PI / 2), '#c9a24b', -1.7, 1.42, 1.6);
  S.add(4.8, 0.72, plate('#2f73b8', '#fff', [['INFORMATION  •  RAFFLE', 0.62]]), [14.05, 2.45, -4], -Math.PI / 2, { px: 56 }); S.add(1.5, 2, (g, w, h) => { plate('#fbf7ea', '#1b2a38', [])(g, w, h); words(g, 'CONTEST RULES', w / 2, h * 0.1, h * 0.085, '#b8301f'); ['NOON TO 3 PM', 'OUR HOLES ONLY', 'NO AUGERS', 'NO SHELTERS', 'BAIT 4 IN. OR LESS', 'ONE POLE PER HOLE', 'FISH IN ALIVE', 'HEAVIEST ONE COUNTS'].forEach((t, i) => words(g, t, w / 2, h * (0.21 + i * 0.095), h * 0.06, '#1b2a38', 700)); }, [14.1, 1.3, 0.2], -1.2, { px: 90 });

  // Vendors along the south side
  VENDORS.forEach((v, i) => {
    const x = [-20, -11.5, 11.5, 20][i], z = 14; at(hub, x, z); hub.add(box(5, 2.5, 3), v.color, 0, 1.25, 0.2); hub.add(box(4.5, 1.15, 0.06), '#2b2620', 0, 1.65, -1.33); hub.add(box(4.8, 0.08, 0.6), '#d8c49a', 0, 1.04, -1.55); hub.add(box(5.2, 0.12, 3.3), '#eef3f9', 0, 2.58, 0.2); for (let k = 0; k < 10; k++) hub.add(box(0.5, 0.05, 1.2), k % 2 ? '#f6f1e4' : v.color, -2.25 + k * 0.5, 2.32, -1.85, 0, -0.38);
    for (let k = 0; k < 6; k++) hub.add(k % 2 ? cyl(0.07, 0.06, 0.18, 8) : box(0.22, 0.15, 0.2), ['#e6d9b8', '#c8472b', '#f0f0ea', '#e0a126', '#5a8f5f', '#d8d3c6'][(k + i) % 6], -1.9 + k * 0.75, 1.17, -1.5);
    S.add(4.7, 0.78, plate(v.color, '#fff7e4', [[v.name.toUpperCase(), 0.62]], '#fff7e4'), [x, 3.05, z - 1.35], Math.PI, { px: 58 }); S.add(1.1, 0.9, (g, w, h) => { g.fillStyle = '#2b2f2c'; g.fillRect(0, 0, w, h); v.sells.forEach((s, k) => { g.textAlign = 'left'; words(g, s.name.slice(0, 18), 5, 12 + k * 14, 11, '#f2efe2', 600, w - 30); g.textAlign = 'right'; words(g, `$${s.cost}`, w - 4, 12 + k * 14, 11, '#ffd27a', 700); }); }, [x + 1.55, 1.75, z - 1.37], Math.PI, { px: 80, both: false });
  });

  // Grand prizes, on show with bows on
  at(hub, -11.2, -17.2, 0.35); const truck = (k, c) => { k.add(box(1.95, 0.64, 5.3), c, 0, 0.92, 0); k.add(box(1.8, 0.68, 2.3), c, 0, 1.55, 0.2); k.add(box(1.82, 0.42, 1.95), '#2b3a47', 0, 1.6, 0.2); k.add(box(1.62, 0.42, 2.34), '#2b3a47', 0, 1.6, 0.2); k.add(box(1.97, 0.18, 0.1), '#c3cad0', 0, 0.74, 2.66); for (const s of [-1, 1]) for (const q of [-1.65, 1.7]) k.add(cyl(0.41, 0.41, 0.27, 14), '#22262a', s * 0.88, 0.45, q, 0, 0, Math.PI / 2); };
  truck(hub, '#b3201a'); hub.add(box(0.26, 0.03, 5.32), '#ffd23f', 0, 1.25, 0); hub.add(box(0.26, 0.03, 2.32), '#ffd23f', 0, 1.905, 0.2); for (const s of [-1, 1]) hub.add(new THREE.TorusGeometry(0.26, 0.07, 5, 12), '#ffd23f', s * 0.27, 2.12, 0.2, 0, 0, s * 0.5);
  at(hub, -17, -17.4, -0.3); hub.add(box(2.8, 0.5, 4), '#5a646d', 0, 0.25, 0); hub.add(box(0.46, 0.26, 2), '#24282c', 0, 0.74, -0.4); hub.add(box(0.38, 0.2, 1.2), '#2d3237', 0, 1.08, -0.5); hub.add(box(0.66, 0.36, 1.05), '#2f73b8', 0, 1.04, 0.8, 0, 0.16); hub.add(box(0.48, 0.32, 0.03), '#9fc0d6', 0, 1.5, 0.5, 0, -0.5); for (const s of [-0.48, 0.48]) hub.add(box(0.14, 0.05, 1.2), '#24282c', s, 0.56, 1);
  S.add(3.4, 0.8, plate('#ffd23f', '#1b2a38', [['WIN THESE TODAY', 0.6]]), [-13.8, 0.75, -13.9], 0.1, { px: 50 });

  // The cannon, on its own square of plywood
  at(hub, CANNON.x, CANNON.z, 0.5); hub.add(box(1.7, 0.1, 2.4), '#b08c58', 0, 0.06, 0); hub.add(cyl(0.13, 0.19, 1.7, 16), '#4a4438', 0, 0.86, 0.25, 0, Math.PI / 2 - 0.35); hub.add(new THREE.TorusGeometry(0.15, 0.03, 8, 18), '#8c7440', 0, 1.13, 1.03, 0, -0.35); for (const s of [-1, 1]) { hub.add(cyl(0.45, 0.45, 0.09, 18), '#7c3a28', s * 0.42, 0.55, 0, 0, 0, Math.PI / 2); hub.add(box(0.1, 0.16, 1.4), '#7c3a28', s * 0.2, 0.55, -0.5, 0, 0.3); }
  for (const [x, z] of [[-1.5, -1.8], [1.5, -1.8], [-1.5, 1.8], [1.5, 1.8]]) { hub.add(cyl(0.03, 0.03, 0.9, 6), '#f0c23c', x, 0.45, z); } for (const s of [-1, 1]) { hub.add(box(3, 0.03, 0.02), '#c8472b', 0, 0.82, s * 1.8); hub.add(box(0.02, 0.03, 3.6), '#c8472b', s * 1.5, 0.82, 0); }

  // Fire barrel, beanbag boards, the flagpole and speakers
  at(hub, 0, 3.4); hub.add(cyl(0.34, 0.32, 0.9, 14), '#7a4a34', 0, 0.45, 0); hub.add(cyl(0.3, 0.3, 0.03, 14), '#ff8a2a', 0, 0.89, 0); at(hub, 22.5, 2.2, 0); hub.add(box(0.75, 0.05, 1.35), '#2f73b8', 0, 0.22, 0, Math.PI / 2, 0.25); hub.add(cyl(0.1, 0.1, 0.02, 14), '#12202c', 0.34, 0.33, 0, 0, 0, 0.25); hub.add(box(0.75, 0.05, 1.35), '#d9442f', -7.2, 0.22, 3.4, Math.PI / 2, -0.25);
  at(hub, -7.6, -18.6); hub.add(cyl(0.05, 0.08, 10.4, 8), '#c9d0d6', 0, 5.2, 0); hub.add(new THREE.SphereGeometry(0.11, 10, 8), '#e0b23c', 0, 10.45, 0);
  const speaker = (k, x, z) => { at(k, x, z); k.add(cyl(0.05, 0.06, 4.2, 6), '#8a939b', 0, 2.1, 0); for (const r of [0, Math.PI]) k.add(cyl(0.1, 0.3, 0.45, 10), '#d8dde1', 0, 4.1, r ? -0.3 : 0.3, 0, r ? 1.35 : -1.35); };
  for (const [x, z] of [[-26, -21], [26, -21], [-26, 21], [26, 21]]) speaker(hub, x, z); for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { speaker(far, 5.4 * (i % 2 ? 1 : -1), s * (22 + i * 28)); speaker(far, s * (26 + i * 28), 5.4 * (i % 2 ? 1 : -1)); }

  // Section flags and strings of pennants down the aisles
  const outX = GRID.aisle + GRID.cols * GRID.gap, outZ = GRID.aisle + GRID.rows * GRID.gap;
  for (const s of SECTIONS) {
    const [a, b] = s.side, hang = S.add(1.1, 3, (g, w, h) => { g.fillStyle = s.color; g.fillRect(0, 0, w, h); words(g, 'SECTION', w / 2, h * 0.12, w * 0.23, '#fff'); words(g, String(s.id), w / 2, h * 0.42, w * 1.15, '#fff', 850); words(g, s.name.toUpperCase(), w / 2, h * 0.78, w * 0.17, '#fff', 750, w * 0.94); }, [a * 5.7, 3.1, b * 25], 0, { px: 56 });
    const flagAt = (x, z) => { at(far, x, z); far.add(cyl(0.035, 0.045, 4.8, 6), '#c3cad0', 0, 2.4, 0); }; flagAt(a * 6.3, b * 25); for (const [x, z, ry] of [[a * 29, b * 5.6, 0], [a * 5.7, b * 60, 0], [a * 66, b * 5.6, 0], [a * 5.7, b * 100, 0], [a * 108, b * 5.6, 0], [a * outX * 0.62, b * outZ * 0.6, 0]]) { flagAt(x + a * 0.6, z); hang([x, 3.1, z], ry); }
  }
  const PEN = ['#d9442f', '#ffd23f', '#2f73b8', '#f4f6f8', '#3d9a5b'];
  const string = (k, x0, z0, x1, z1, h = 3.5) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.75), ry = Math.atan2(-(z1 - z0), x1 - x0); at(k, x0, z0, ry); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, y = h - 0.55 * Math.sin(u * Math.PI); k.add(tri([-0.2, y, 0], [0.2, y, 0], [0, y - 0.42, 0]), PEN[i % 5], u * L, 0, 0); } };
  const post = (k, x, z, h = 3.6) => { at(k, x, z); k.add(cyl(0.035, 0.04, h, 6), '#c3cad0', 0, h / 2, 0); };
  for (const s of [-1, 1]) { for (let z = 24; z < 118; z += 15.5) { post(far, s * 5.6, z); if (z + 15.5 < 122) string(far, s * 5.6, z, s * 5.6, z + 15.5); post(far, s * 5.6, -z); if (z < 80) string(far, s * 5.6, -z, s * 5.6, -z - 15.5); } string(hub, s * 26, -21, s * 26, 21, 4); string(hub, s * 26, 21, s * 6.5, 21, 4); string(hub, s * 26, -21, s * 8, -21, 4); }

  // The gate, its tables, the snow fence, and the shuttle lot past it
  const gz = 124.4; for (const s of [-1, 1]) { at(far, s * 7.6, gz); far.add(box(0.5, 5.2, 0.5), '#d9442f', 0, 2.6, 0); far.add(box(0.56, 0.3, 0.56), '#eef3f9', 0, 5.3, 0); at(far, s * 5.4, gz); far.add(box(2.3, 0.05, 0.8), '#c9ab7c', 0, 0.86, 0); for (const x of [-1, 1]) far.add(box(0.06, 0.86, 0.7), '#5b626a', x, 0.43, 0); far.add(box(0.4, 0.16, 0.3), '#f4f6f8', -0.5, 0.97, 0); far.add(box(0.5, 0.36, 0.36), '#3d9a5b', 0.5, 1.07, 0); far.add(box(2.4, 0.5, 0.03), '#2f73b8', 0, 0.62, 0.42); }
  S.add(14.6, 1.5, (g, w, h) => { g.fillStyle = '#173a56'; g.fillRect(0, 0, w, h); words(g, 'WELCOME TO THE EXTRAVAGANZA', w / 2, h * 0.42, h * 0.5, '#fff', 850, w * 0.95); words(g, 'HAVE YOUR TICKET OUT  •  AUGERS STAY HOME', w / 2, h * 0.8, h * 0.22, '#ffd27a', 800); }, [0, 4.6, gz], 0, { px: 80 });
  for (const s of [-1, 1]) for (let x = 9; x < outX + 6; x += 3) { at(far, s * x, gz); far.add(box(0.06, 1.25, 0.06), '#8a7a5c', 0, 0.62, 0); far.add(box(3, 0.08, 0.02), '#ff7a1c', s * 1.5, 1.05, 0); far.add(box(3, 0.08, 0.02), '#ff7a1c', s * 1.5, 0.8, 0); far.add(box(3, 0.08, 0.02), '#ff7a1c', s * 1.5, 0.55, 0); far.add(box(3, 0.08, 0.02), '#ff7a1c', s * 1.5, 0.3, 0); }
  const paint = ['#7c2620', '#2c4a68', '#8b9299', '#e4e6e4', '#3f5a4a', '#59616a', '#b88a2e', '#a3342a']; let n = 0;
  for (const z of [142, 151, 167, 176]) for (let x = -66; x <= 66; x += 4.4) { if (Math.abs(x) < 7 || !rng.chance(here ? 0.86 : 0.2)) continue; at(far, x, z, (z === 142 || z === 167 ? 0 : Math.PI) + rng.range(-0.05, 0.05)); const c = paint[rng.int(0, 7)]; if (rng.chance(0.6)) { far.add(box(1.9, 0.62, 5.1), c, 0, 0.9, 0); far.add(box(1.72, 0.66, 1.9), c, 0, 1.5, 0.4); far.add(box(1.76, 0.4, 1.55), '#2b3a47', 0, 1.53, 0.4); far.add(box(1.6, 0.05, 1.75), '#eef3f9', 0, 1.24, -1.5); } else { far.add(box(1.84, 0.7, 4.5), c, 0, 0.82, 0); far.add(box(1.66, 0.62, 2.9), '#2b3a47', 0, 1.42, -0.3); far.add(box(1.62, 0.1, 2.8), c, 0, 1.77, -0.3); far.add(box(1.5, 0.04, 2.6), '#eef3f9', 0, 1.84, -0.3); } for (const s of [-1, 1]) for (const q of [-1.5, 1.6]) far.add(cyl(0.38, 0.38, 0.24, 8), '#22262a', s * 0.84, 0.42, q, 0, 0, Math.PI / 2); n++; }
  for (const [x, z, r] of [[-11, 133, 1.4], [14, 132, 1.65]]) { at(far, x, z, r); far.add(box(2.4, 2.1, 9), '#e8b322', 0, 1.65, 0); far.add(box(2.44, 0.6, 7.6), '#2b3a47', 0, 2, -0.3); far.add(box(2.3, 0.08, 8.8), '#eef3f9', 0, 2.73, 0); for (const s of [-1, 1]) for (const q of [-2.8, 3]) far.add(cyl(0.5, 0.5, 0.3, 12), '#22262a', s * 1.1, 0.5, q, 0, 0, Math.PI / 2); }
  for (let i = 0; i < 9; i++) { at(far, 18 + i * 2.3, 131 + (i % 2) * 0.6, 0.2 + rng.range(-0.2, 0.2)); const c = PEN[i % 5]; far.add(box(0.44, 0.24, 1.9), '#22262a', 0, 0.24, -0.45); far.add(box(0.36, 0.2, 1.15), '#2d3237', 0, 0.56, -0.55); far.add(box(0.62, 0.34, 1), c, 0, 0.54, 0.75, 0, 0.16); far.add(box(0.46, 0.3, 0.03), '#9fc0d6', 0, 0.98, 0.5, 0, -0.5); for (const s of [-0.46, 0.46]) far.add(box(0.13, 0.04, 1.15), '#22262a', s, 0.06, 0.95); }
  S.add(3.6, 1, plate('#f4f6f8', '#173a56', [['SHUTTLE STOP', 0.4], ['NO SLEDS PAST HERE', 0.3, '#b8301f']]), [-4.6, 2.2, 133], 0.2, { px: 50 }); post(far, -4.6, 132.9, 2.7);
  // Made-up sponsors on the fence
  ['LOON LAKE HARDWARE', 'TWO PINES TRUCK & TRAILER', 'BIG AL’S BAIT', 'NORTH SHORE KNITS', 'GUNFLINT PROPANE', 'THE FROZEN BOBBER CAFE'].forEach((t, i) => { const c = [['#24563f', '#fff'], ['#f4f6f8', '#96382f'], ['#ffd23f', '#1b2a38'], ['#33527a', '#fff'], ['#d9442f', '#fff'], ['#f4f6f8', '#24563f']][i]; S.add(5.4, 0.95, plate(c[0], c[1], [[t, 0.46]], c[1]), [(i < 3 ? -1 : 1) * (13 + (i % 3) * 8), 0.8, gz - 0.09], 0, { px: 46 }); });

  hub.build(root, win); far.build(root, win); root.children[0].castShadow = true; root.children[0].receiveShadow = true; root.add(S.build());

  // Packed trails, darker than the snow, and every hole
  const path = document.createElement('canvas'); path.width = 128; path.height = 512; { const g = path.getContext('2d'); for (let i = 0; i < 1500; i++) { const x = 64 + rng.normal() * 27, y = rng.next() * 512; g.fillStyle = `rgba(${rng.chance(0.5) ? '122,150,180' : '170,190,212'},${rng.range(0.12, 0.42)})`; g.beginPath(); g.ellipse(x, y, rng.range(1.2, 2.6), rng.range(2.5, 5.5), rng.range(-0.5, 0.5), 0, 7); g.fill(); } }
  const pt = tex(path), trails = new THREE.Group(), pm = atmo(new THREE.MeshLambertMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
  { const strips = [[0, 72, 11.5, 170, 0], [0, -70, 11.5, 96, 0], [78, 0, 11.5, 106, 1], [-78, 0, 11.5, 106, 1], [-15, -4, 26, 34, 0], [15, -4, 26, 34, 0], [0, 6, 30, 32, 1]].map(([x, z, w, l, turn]) => { const g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(w / 12)), uv.getY(i) * l / 20); if (turn) g.rotateY(Math.PI / 2); return g.translate(x, 0, z); }); const m = new THREE.Mesh(mergeGeometries(strips), pm); m.position.y = FLOOR + 0.004; m.renderOrder = 1; trails.add(m); } root.add(trails);
  const hg = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2), atmo(new THREE.MeshLambertMaterial({ map: holeTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), holes.list.length), M = new THREE.Matrix4();
  hg.frustumCulled = false; hg.position.y = FLOOR + 0.008; hg.renderOrder = 1; holes.list.forEach((h, i) => { M.makeRotationY(h.n).setPosition(h.x, 0, h.z); hg.setMatrixAt(i, M); }); root.add(hg);
  const st = stakes(holes.list); root.add(st.mesh);

  // The leaderboard is a real board: it is painted again when the standings move.
  const bc = document.createElement('canvas'); bc.width = 768; bc.height = 560; const bt = tex(bc), board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.08), new THREE.MeshBasicMaterial({ map: bt })); board.position.set(11.4, 3.1, -15.2); root.add(board);
  { const k = kit(); k.at.makeTranslation(11.4, 0, -15.3); k.add(box(5.9, 4.4, 0.12), '#1b2630', 0, 3.1, 0); for (const s of [-1, 1]) k.add(box(0.16, 5.2, 0.16), '#8a939b', s * 2.6, 2.6, -0.1); k.build(root, win); }
  // The digits on the scale, and one beanbag.
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160; const sct = tex(sc), dial = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: sct })), sack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), new THREE.MeshLambertMaterial({ color: '#d9442f' })); dial.position.set(-13.85, 1.62, -5.9); sack.visible = false; root.add(dial, sack);
  const read = s => { const g = sc.getContext('2d'); g.fillStyle = '#0c1614'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#ff5a3c'; g.textAlign = 'center'; g.font = `800 104px ${FONT}`; g.fillText(s, 128, 106); g.font = `700 28px ${FONT}`; g.fillStyle = '#c3d3e0'; g.fillText('POUNDS', 128, 144); sct.needsUpdate = true; }; read('0.00');
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.9, 14, 4).translate(1.8, 0, 0), atmo(new THREE.MeshLambertMaterial({ map: flagTexture(), side: THREE.DoubleSide }), sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float fw=position.x/3.6;transformed.z+=sin(position.x*2.2-uTime*4.6)*.24*fw;transformed.y-=fw*fw*.35;transformed.x*=.94;'); })); flag.position.set(-7.5, 9.2, -18.6); root.add(flag);
  const puff = Array.from({ length: 9 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#dfe6ec', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; root.add(s); return s; }), fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffa040', transparent: true, depthWrite: false, opacity: 0.85 })); fire.position.set(0, 1.15, 3.4); root.add(fire); let shot = -1;

  // ---- people ----
  const crowd = new Crowd(glow, phone), pick = l => l[rng.int(0, l.length - 1)]; root.add(crowd.group);
  const person = (x, z, yaw, o = {}) => ({ x, z, yaw, size: rng.range(0.94, 1.07), coat: pick(wear.coats), hat: pick(wear.hats), phase: rng.range(0, 6), rank: rng.next(), ...o });
  const vest = { coat: wear.vest, hat: wear.cap, stands: true, idle: true, rank: 0 }, facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const seats = [];
  for (const c of people) { const h = c.hole, a = rng.range(-0.7, 0.7) + (rng.chance(0.75) ? 0 : Math.PI), x = h.x + Math.sin(a) * 0.95, z = h.z + Math.cos(a) * 0.95, p = person(x, z, facing(x, z, h.x, h.z), { stands: rng.chance(0.24), who: c.id, size: c.kind === 'family' && rng.chance(0.45) ? rng.range(0.62, 0.78) : rng.range(0.94, 1.07), due: 600 + rng.range(0, 1) ** 0.7 * 108 }); if (p.stands) p.idle = rng.chance(0.4); seats.push(p); if (c.kind === 'family') seats.push(person(x + rng.range(0.7, 1), z + rng.range(-0.4, 0.4), p.yaw, { idle: true, stands: rng.chance(0.6), size: rng.range(0.6, 1), due: p.due, rank: Math.max(p.rank, 0.2) })); }
  const stand = [], add = (x, z, tx, tz, o) => { if (rng.chance(busy) || o?.coat === wear.vest) stand.push(person(x, z, facing(x, z, tx, tz), { idle: true, stands: true, ...o })); };
  for (let i = 0; i < 74; i++) add(rng.range(-8, 8), rng.range(-10.6, -1.2), 0, -15, {}); for (let i = 0; i < 26; i++) { const a = rng.range(0, 6.3), r = rng.range(1.3, 2.4); add(Math.cos(a) * r, 3.4 + Math.sin(a) * r, 0, 3.4, {}); }
  for (const [x, z] of [[-20, 11.6], [-11.5, 11.6], [11.5, 11.6], [20, 11.6]]) for (let i = 0; i < 7; i++) add(x + (i < 5 ? 1.35 + rng.range(-0.15, 0.15) : -1.6 + rng.range(-0.3, 0.3)), z - 0.2 - i * 0.85, x, 14, {}); for (let i = 0; i < 9; i++) add(-10.2 + rng.range(-0.8, 1.6), rng.range(-9.5, -7), -17, -5, {}); for (let i = 0; i < 10; i++) add(rng.range(-17, -9), rng.range(-13, -11.8), -14, -17, {}); for (let i = 0; i < 6; i++) add(12.4 + rng.range(-0.8, 0.4), -6.2 - i * 0.7, 16, -4, {});
  for (const [x, z, tx, tz] of [[-14.6, -5.9, -11, -5], [-14.6, -4, -11, -5], [-15.6, -2.4, -16, -3.2], [15.9, -5.2, 12, -5], [15.9, -2.6, 12, -3], [-4, -14, -2, 0], [6.6, -8.7, 0, 0], [9.9, -12.6, 8, -10], [-6.7, 126.6, 0, 130], [6.7, 126.6, 0, 130], [-5.2, 123, -5, 128], [5.2, 123, 5, 128], [-3.4, 136, 0, 145], [4.5, 143, 0, 150], [-6.2, 26, 0, 30], [6.2, -27, 0, -20], [30, 5.2, 20, 0], [-31, -5.2, -20, 0]]) add(x, z, tx, tz, { ...vest }); [[-20, 13], [-11.5, 13], [11.5, 13], [20, 13]].forEach(([x, z], i) => { for (const s of [-0.8, 0.9]) add(x + s, z + 0.15, x + s, 5, { coat: new THREE.Color(VENDORS[i].color), hat: wear.hats[4], rank: 0 }); }); add(1.5, -14.6, 1.5, 0, { coat: wear.coats[0], hat: wear.hats[2], rank: 0 });
  if (here) for (let i = 0; i < 40; i++) add(rng.range(-60, 60), rng.chance(0.5) ? 145.6 : 170.4, rng.range(-60, 60), 130, {});
  crowd.people = [...seats, ...stand];

  // Walkers keep to the aisles. Runners take a fish from their hole to the tent.
  const lane = () => { const a = rng.int(0, 3), o = rng.range(-4.6, 4.6), d = rng.range(-1, 1); return [[[o, 22], [o + d, 122]], [[o, -22], [o + d, -112]], [[27, o], [124, o + d]], [[-27, o], [-124, o + d]]][a]; };
  const walkers = Array.from({ length: Math.round((phone ? 26 : 46) * (here ? 1 : 0.2)) }, (_, i) => { const L = i % 4 === 0 ? [[rng.range(-9, 9), 7.6], [rng.range(-24, 24), rng.range(5.5, 8.4)]] : i % 4 === 1 && here ? [[rng.range(-4, 4), 150], [rng.range(-4, 4), 30]] : lane(); return person(0, 0, 0, { idle: true, stands: true, walk: rng.range(0.85, 1.25), a: L[0], b: L[1], s: rng.next(), dir: rng.chance(0.5) ? 1 : -1, rank: 0 }); }), runners = [];
  const moved = [], eye = { x: 0, z: 0 }, off = { x: 0, z: 0 }; let sorted = 0, present = -1;
  mood.uCheer.value = mood.uStand.value = mood.uJig.value = 0;
  return {
    root, board, crowd, off, walls: WALLS, seats,
    // Everything is drawn from the hole in play, which stays at the origin.
    place(x, z) { off.x = x; off.z = z; root.position.set(-x, 0, -z); crowd.at = null; },
    // The real hole is drawn in full, so its flat picture has to go.
    hideHoles(list) { for (const p of seats) p.gone = list.some(h => Math.hypot(p.x - h.x, p.z - h.z) < 2.7); present = -1; holes.list.forEach((h, i) => { if (h.hid !== list.includes(h)) { h.hid = list.includes(h); M.makeRotationY(h.n); if (h.hid) M.makeScale(0, 0, 0); M.setPosition(h.x, 0, h.z); hg.setMatrixAt(i, M); hg.instanceMatrix.needsUpdate = true; } }); },
    set share(v) { crowd.share = v; crowd.at = null; }, get share() { return crowd.share; },
    // Anglers arrive through the morning.
    arrive(t) { const k = Math.floor(t / 4); if (k === present) return; present = k; for (const p of seats) p.away = p.gone || (busy < 0.5 ? p.rank > busy * 0.35 : p.due > t); crowd.at = null; },
    runner(hole, tent) { if (runners.length > (phone ? 4 : 8)) return; const p = person(hole.x, hole.z, 0, { idle: true, stands: true, walk: 1.9, rank: 0 }); const side = hole.x < 0 ? -1 : 1; p.path = [[hole.x, hole.z + 1.6], [side * 3.5, hole.z + 1.6], [side * 3, Math.sign(hole.z) * 6], [PLACES.scale.x + 1, PLACES.scale.z]]; if (Math.abs(hole.z) > 24 || hole.x > 0) { runners.push(p); } },
    get cheer() { return mood.uCheer.value; }, set cheer(v) { mood.uCheer.value = Math.max(mood.uCheer.value, v); }, set stand(v) { mood.uStand.value = v; }, set jig(v) { mood.uJig.value = v; },
    fire() { shot = 0; }, read, bag(p) { sack.visible = !!p; if (p) { sack.position.set(p[0], p[1] + 0.03, p[2]); sack.rotation.y = p[0] * 3; } },
    paint(draw) { draw(bc.getContext('2d'), 768, 560); bt.needsUpdate = true; },
    // Keep a walker out of tables and tents, and out of laps.
    block(P) {
      const near = 0.8; let nx = P.x + off.x, nz = P.z + off.z;
      for (const [cx, cz, w, d] of WALLS) { const dx = nx - cx, dz = nz - cz, ox = w + 0.45 - Math.abs(dx), oz = d + 0.45 - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) { nx += Math.sign(dx || 1) * ox; nz += Math.sign(dz || 1) * 0.022; } else { nz += Math.sign(dz || 1) * oz; nx += Math.sign(dx || 1) * 0.022; } } }
      for (const p of crowd.people) { if (p.away || p.rank > crowd.share) continue; const r = p.stands ? near : 0.56, dx = nx - p.x, dz = nz - p.z; if (Math.abs(dx) < r && Math.abs(dz) < r) { const d = Math.hypot(dx, dz) || 0.01; if (d < r && (p.stands || !p.who)) { if (!p.home) { p.home = { x: p.x, z: p.z }; moved.push(p); } const k = (r - d) / d; p.x -= (dx - dz * 0.5) * k; p.z -= (dz + dx * 0.5) * k; crowd.at = null; }      // ope, let me squeeze past ya
        else if (d < r) { const k = (r - d) / d; nx += (dx - dz * 0.6) * k; nz += (dz + dx * 0.6) * k; } } }
      const fence = 124.4; if (Math.abs(nx) > 7.2 && Math.abs(nz - fence) < 0.7) nz = fence + Math.sign(nz - fence || 1) * 0.7; nx = clamp(nx, -outX - 8, outX + 8); nz = clamp(nz, -outZ - 8, 182); P.x = nx - off.x; P.z = nz - off.z;
    },
    update(dt, t, cam, half) {
      mood.uCheer.value *= Math.exp(-dt * 0.55); if (mood.uCheer.value < 0.02) mood.uCheer.value = 0;
      eye.x = cam.position.x + off.x; eye.z = cam.position.z + off.z; const yaw = cam.rotation.y; if (crowd.stale(eye, yaw) && t - sorted > 0.12) { sorted = t; crowd.sort(eye, yaw, half); st.sort(eye, phone ? 16 : 30); }
      for (const w of walkers) { const [ax, az] = w.a, [bx, bz] = w.b, L = Math.hypot(bx - ax, bz - az), go = mood.uStand.value > 0.5 ? 0 : 1; w.walk = go ? (w.pace ??= w.walk) : 0; w.s += w.dir * dt * (w.pace ?? 1) * 1.3 * go / L; if (w.s > 1 || w.s < 0) { w.s = clamp(w.s); w.dir *= -1; } w.x = ax + (bx - ax) * w.s; w.z = az + (bz - az) * w.s; w.yaw = Math.atan2((bx - ax) * w.dir, (bz - az) * w.dir); }
      for (const r of runners) { const q = r.path[0]; if (!q) { r.done = true; continue; } const dx = q[0] - r.x, dz = q[1] - r.z, d = Math.hypot(dx, dz), s = 3.6 * dt; if (d < s + 0.1) { r.path.shift(); continue; } r.x += dx / d * s; r.z += dz / d * s; r.yaw = Math.atan2(dx, dz); } for (let i = runners.length; i--;) if (runners[i].done) runners.splice(i, 1);
      for (let i = moved.length; i--;) { const p = moved[i], dx = p.home.x - p.x, dz = p.home.z - p.z, d = Math.hypot(dx, dz); if (Math.hypot(eye.x - p.home.x, eye.z - p.home.z) < 1.8) continue; if (d < 0.04) { p.x = p.home.x; p.z = p.home.z; p.home = null; moved.splice(i, 1); } else { p.x += dx / d * Math.min(d, dt * 0.9); p.z += dz / d * Math.min(d, dt * 0.9); } crowd.at = null; }
      crowd.move([...walkers, ...runners], eye);
      fire.scale.setScalar(0.75 + 0.12 * Math.sin(t * 13) * Math.sin(t * 5.1));
      if (shot >= 0) { shot += dt; puff.forEach((s, i) => { const k = clamp(shot / (2.6 + i * 0.35)); s.visible = k < 1; const r = 1.1 + i * 0.42 + k * 3.4; s.position.set(CANNON.x + Math.sin(0.5) * r, 1.3 + k * (0.9 + i * 0.16), CANNON.z + Math.cos(0.5) * r); s.scale.setScalar(0.7 + k * (3.4 + i * 0.3)); s.material.opacity = 0.8 * (1 - k) * Math.min(1, shot * 9); s.material.color.set(shot < 0.09 ? '#ffd9a0' : '#dfe6ec'); }); if (shot > 7) { shot = -1; puff.forEach(s => (s.visible = false)); } }
    },
    dispose() { root.removeFromParent(); root.traverse(o => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); }
  };
}
