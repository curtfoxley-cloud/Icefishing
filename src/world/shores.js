import { makeRng } from '../sim/rng.js';

// Trees, painted one at a time on a canvas for the shores, and the rice that stands in the ice.
// `l` is how light the tree is, from 0 to 255. A tree far off is lighter, because the air is in the way.
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const gray = (l, a = 1) => `rgba(${(l * 0.66) | 0},${(l * 0.74) | 0},${(l * 0.76) | 0},${a})`;

// Leafless hardwoods: a trunk that forks until it is only twigs.
export function bare(g, rng, x, y, h, l) {
  const limb = (x0, y0, a, len, w) => {
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; g.strokeStyle = gray(l, Math.min(1, 0.45 + w * 0.4)); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    if (len > h * 0.09) for (const s of rng.chance(0.4) ? [-1, 0.1, 1] : [-1, 1]) limb(x1, y1, a + s * rng.range(0.25, 0.6), len * rng.range(0.6, 0.8), w * 0.66);
  };
  limb(x, y, -Math.PI / 2 + rng.range(-0.08, 0.08), h * 0.34, Math.max(1, h * 0.035));
}
// The same tree from a mile off: a fan of twigs in one stroke. Cheap enough for thousands.
export function broom(g, rng, x, y, h, l) {
  g.strokeStyle = gray(l, 0.8); g.lineWidth = Math.max(0.7, h * 0.022); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.4);
  for (let i = -4; i <= 4; i++) { const a = i * 0.2 + rng.range(-0.08, 0.08), r = h * (0.62 - Math.abs(i) * 0.05) * rng.range(0.85, 1.05), b = y - h * rng.range(0.28, 0.42); g.moveTo(x, b); g.lineTo(x + Math.sin(a) * r * 0.8, b - Math.cos(a) * r); }
  g.stroke();
}
export function spire(g, rng, x, y, h, l, fat = 0.13) {
  g.fillStyle = gray(l); g.beginPath(); g.moveTo(x, y - h); const n = 6; for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(x + h * fat * t * rng.range(0.7, 1.15), y - h * (1 - t)); g.lineTo(x + h * fat * t * 0.55, y - h * (1 - t) - h * 0.015); } for (let i = n; i > 0; i--) { const t = i / n; g.lineTo(x - h * fat * t * 0.55, y - h * (1 - t) - h * 0.015); g.lineTo(x - h * fat * t * rng.range(0.7, 1.15), y - h * (1 - t)); } g.fill();
  if (h > 16) { g.fillStyle = 'rgba(228,236,246,.5)'; for (let i = 1; i < n; i++) { const t = i / n; g.fillRect(x - h * fat * t * 0.6, y - h * (1 - t) - 1, h * fat * t * 0.7, 1.6); } }
}
// Red pine: a tall bare orange trunk with the green held up high.
export function redpine(g, rng, x, y, h, l) {
  g.fillStyle = `rgba(${l * 1.0 | 0},${l * 0.74 | 0},${l * 0.62 | 0},1)`; const w = Math.max(1.4, h * 0.022); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.4, y - h * 0.95); g.lineTo(x + w * 0.4, y - h * 0.95); g.lineTo(x + w, y); g.fill();
  const n = 9; for (let i = 0; i < n; i++) {
    const t = i / (n - 1), cy = y - h * (0.56 + 0.4 * t), r = h * (0.13 - 0.085 * t) * rng.range(0.7, 1.2), cx = x + rng.range(-1, 1) * r * 0.75;
    g.fillStyle = gray(l * rng.range(0.7, 0.95)); g.beginPath(); g.ellipse(cx, cy, r, r * 0.42, 0, 0, 7); g.fill();
    if (rng.chance(0.75)) { g.fillStyle = 'rgba(230,237,246,.62)'; g.beginPath(); g.ellipse(cx - r * 0.1, cy - r * 0.24, r * 0.72, r * 0.17, 0, 0, 7); g.fill(); }
  }
}
// Birch and aspen: a pale trunk and a haze of twigs.
export function birch(g, rng, x, y, h, l) {
  const lean = rng.range(-0.06, 0.06) * h; g.lineCap = 'round'; g.strokeStyle = `rgba(${l},${l * 1.01 | 0},${l * 1.03 | 0},.95)`; g.lineWidth = Math.max(1, h * 0.022); g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean, y - h * 0.8); g.stroke();
  g.strokeStyle = gray(l * 0.72, 0.6); g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i < 13; i++) { const t = rng.range(0.4, 0.8), s = rng.chance(0.5) ? 1 : -1, bx = x + lean * t / 0.8, by = y - h * t, k = h * rng.range(0.1, 0.24); g.moveTo(bx, by); g.lineTo(bx + s * k * 0.45, by - k * 0.7); g.lineTo(bx + s * k * 0.5, by - k * 1.2); } g.stroke();
}
// A tuft of dead wild rice, tan and bent, standing in the snow.
export function riceTuft() {
  const [cv, g] = canvas(256, 256), rng = makeRng(74); g.lineCap = 'round';
  g.fillStyle = 'rgba(190,160,102,.012)'; g.fillRect(0, 0, 256, 256);          // keeps the edges tan when the picture shrinks
  for (let i = 0; i < 30; i++) {
    const x = 128 + rng.normal() * 40, tip = x + rng.normal() * 24 + (x - 128) * 0.35, h = rng.range(90, 236) * (1 - Math.abs(x - 128) / 330); g.strokeStyle = ['#b3945c', '#cbae74', '#9a7c48', '#dcc188'][i % 4]; g.lineWidth = rng.range(1.8, 3.2); g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x, 256 - h * 0.6, tip, 256 - h); g.stroke();
    if (rng.chance(0.55)) { g.lineWidth = 4.6; g.beginPath(); g.moveTo(tip, 256 - h); g.lineTo(tip + (tip - x) * 0.12, 256 - h - 15); g.stroke(); } else if (rng.chance(0.4)) { g.beginPath(); g.moveTo(tip, 256 - h); g.lineTo(tip + rng.range(-34, 34), 256 - h * 0.72); g.stroke(); }
  }
  return cv;
}
