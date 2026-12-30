import { makeRng } from '../sim/rng.js';
import { crest } from './duluth.js';
import { wire } from './festive.js';

// Painted shorelines, one all the way round the lake. Each painter returns the
// picture and a second one that holds only its lights, for after dark.
// `u` runs 0 to 1 around the lake; 0.5 is straight ahead on a spot with view 0.
const W = 4096;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const gray = (l, a = 1) => `rgba(${(l * 0.66) | 0},${(l * 0.74) | 0},${(l * 0.76) | 0},${a})`;

// Leafless hardwoods: a trunk that forks until it is only twigs.
function bare(g, rng, x, y, h, l) {
  const limb = (x0, y0, a, len, w) => {
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; g.strokeStyle = gray(l, Math.min(1, 0.45 + w * 0.4)); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    if (len > h * 0.09) for (const s of rng.chance(0.4) ? [-1, 0.1, 1] : [-1, 1]) limb(x1, y1, a + s * rng.range(0.25, 0.6), len * rng.range(0.6, 0.8), w * 0.66);
  };
  limb(x, y, -Math.PI / 2 + rng.range(-0.08, 0.08), h * 0.34, Math.max(1, h * 0.035));
}
// The same tree from a mile off: a fan of twigs in one stroke. Cheap enough for thousands.
function broom(g, rng, x, y, h, l) {
  g.strokeStyle = gray(l, 0.8); g.lineWidth = Math.max(0.7, h * 0.022); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.4);
  for (let i = -4; i <= 4; i++) { const a = i * 0.2 + rng.range(-0.08, 0.08), r = h * (0.62 - Math.abs(i) * 0.05) * rng.range(0.85, 1.05), b = y - h * rng.range(0.28, 0.42); g.moveTo(x, b); g.lineTo(x + Math.sin(a) * r * 0.8, b - Math.cos(a) * r); }
  g.stroke();
}
function spire(g, rng, x, y, h, l, fat = 0.13) {
  g.fillStyle = gray(l); g.beginPath(); g.moveTo(x, y - h); const n = 6; for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(x + h * fat * t * rng.range(0.7, 1.15), y - h * (1 - t)); g.lineTo(x + h * fat * t * 0.55, y - h * (1 - t) - h * 0.015); } for (let i = n; i > 0; i--) { const t = i / n; g.lineTo(x - h * fat * t * 0.55, y - h * (1 - t) - h * 0.015); g.lineTo(x - h * fat * t * rng.range(0.7, 1.15), y - h * (1 - t)); } g.fill();
  if (h > 16) { g.fillStyle = 'rgba(228,236,246,.5)'; for (let i = 1; i < n; i++) { const t = i / n; g.fillRect(x - h * fat * t * 0.6, y - h * (1 - t) - 1, h * fat * t * 0.7, 1.6); } }
}
const wave = (u, ...k) => k.reduce((a, [f, m, p]) => a + m * Math.sin(u * Math.PI * 2 * f + p), 0);

// The plain hills behind Duluth: woods and snow. The town itself is in duluth.js.
// The hill sinks away on both sides and leaves open lake behind you.
function duluth(H) {
  const [cv, g] = canvas(W, H), rng = makeRng(41), hill = u => crest((0.5 - u) * Math.PI * 2) * H / 210 * 0.97;
  for (let layer = 0; layer < 3; layer++) {
    const k = [1, 0.7, 0.36][layer], q = g.createLinearGradient(0, H * (1 - 0.42 * k), 0, H); q.addColorStop(0, ['#838f9a', '#74818c', '#6b7984'][layer]); q.addColorStop(1, ['#a3b2be', '#98a8b4', '#b4c2cd'][layer]); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, H - hill(x / W) * k * (1 + (layer ? 0.06 * Math.sin(x * 0.013 + layer * 2) : 0))); g.lineTo(W, H); g.fill();
    for (let i = 0; i < 8000; i++) { const x = rng.next() * W, h = hill(x / W) * k; if (h < 5) continue; const y = H - h * rng.range(layer ? 0.45 : 0.6, 1) + 3; spire(g, rng, x, y, rng.range(4, 9) * (layer ? 1 : 0.8), 104 - layer * 10, 0.2); }
  }
  return [cv, null];
}

// Black spruce bog: a low, thin, ragged line with bare tamaracks in it.
function bog(H) {
  const [cv, g] = canvas(W, H), rng = makeRng(52);
  const land = u => 0.42 + wave(u, [2, 0.13, 1], [5, 0.1, 2.6], [13, 0.06, 0.4]);
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 1500; i++) {
    const x = rng.next() * W, p = land(x / W) * (1 - layer * 0.16); if (p < 0.08) continue; const h = H * p * rng.range(0.45, 1.25), l = 104 - layer * 24;
    if (rng.chance(0.24)) { g.strokeStyle = gray(l + 34, 0.8); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H - h); for (let k = 0.3; k < 0.95; k += 0.09) { const w = h * 0.16 * (1 - k); g.moveTo(x - w, H - h * k + 2); g.lineTo(x, H - h * k); g.lineTo(x + w, H - h * k + 2); } g.stroke(); } else spire(g, rng, x, H, h, l, 0.075);
  }
  const q = g.createLinearGradient(0, H * 0.84, 0, H); q.addColorStop(0, 'rgba(176,150,104,0)'); q.addColorStop(0.6, 'rgba(176,150,104,.85)'); q.addColorStop(1, 'rgba(214,206,190,1)'); g.fillStyle = q; g.fillRect(0, H * 0.84, W, H * 0.16);
  g.strokeStyle = 'rgba(150,118,70,.8)'; g.lineWidth = 1.2; for (let i = 0; i < 2400; i++) { const x = rng.next() * W; g.beginPath(); g.moveTo(x, H); g.lineTo(x + rng.range(-3, 3), H - rng.range(5, 17)); g.stroke(); }
  return [cv, null];
}

// A city lake: oaks and maples without leaves, and a big house on every lot.
function homes(H) {
  const [cv, g] = canvas(W, H), [lc, l] = canvas(W, H), rng = makeRng(63);
  const rise = u => H * (0.1 + 0.06 * (1 + wave(u, [3, 0.8, 1], [7, 0.5, 2])));
  const wood = (n, lum, lo, hi) => { for (let i = 0; i < n; i++) { const x = rng.next() * W, y = H - rise(x / W) * 0.7; rng.chance(0.13) ? spire(g, rng, x, y + 5, H * rng.range(lo, hi) * 0.95, lum - 24, 0.17) : bare(g, rng, x, y + 4, H * rng.range(lo, hi), lum); } };
  wood(620, 128, 0.42, 0.72);
  const q = g.createLinearGradient(0, H * 0.74, 0, H); q.addColorStop(0, '#d5dfea'); q.addColorStop(1, '#eaf0f6'); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H - rise(x / W)); g.lineTo(W, H); g.fill();
  const walls = ['#e4e2da', '#8f9aa3', '#a08468', '#c9c0ac', '#6f7d86', '#b9a08a', '#7c4e42'];
  for (let i = 0, x = 20; x < W - 130; i++, x += rng.range(110, 220)) {
    const w = rng.range(56, 100), h = rng.range(24, 36), y = H - rise((x + w / 2) / W) * rng.range(0.5, 0.95), wall = walls[rng.int(0, walls.length - 1)], roof = (a, b, t, k) => { g.fillStyle = '#4c535b'; g.beginPath(); g.moveTo(a - 3, t); g.lineTo(a + b * 0.22, t - k); g.lineTo(a + b * 0.78, t - k); g.lineTo(a + b + 3, t); g.fill(); g.fillStyle = '#f0f4f9'; g.beginPath(); g.moveTo(a, t - 2); g.lineTo(a + b * 0.23, t - k - 1.5); g.lineTo(a + b * 0.77, t - k - 1.5); g.lineTo(a + b, t - 2); g.fill(); };
    const lit = rng.chance(0.75), panes = (a, b, t, n, ph) => { for (let k = 0; k < n; k++) { const px = a + (k + 0.5) * b / n - 2.2; g.fillStyle = '#33414d'; g.fillRect(px, t, 4.6, ph); if (lit && rng.chance(0.7)) { l.fillStyle = `rgba(255,${190 + rng.range(0, 34) | 0},118,1)`; l.fillRect(px, t, 4.6, ph); } } };
    g.fillStyle = wall; g.fillRect(x, y - h, w, h); roof(x, w, y - h, h * 0.55); wire(l, [[x - 3, y - h], [x + w + 3, y - h]]); wire(l, [[x - 2, y - h - 1], [x + w * 0.22, y - h * 1.55], [x + w * 0.78, y - h * 1.55], [x + w + 2, y - h - 1]]); panes(x, w, y - h + 3, Math.round(w / 10), 5); panes(x, w, y - 8.5, Math.round(w / 9), 6);
    if (rng.chance(0.6)) { const ww = w * 0.4, hx = rng.chance(0.5) ? x - ww * 0.8 : x + w * 0.9; g.fillStyle = wall; g.fillRect(hx, y - h * 0.62, ww, h * 0.62); roof(hx, ww, y - h * 0.62, h * 0.4); panes(hx, ww, y - 8.5, 2, 5.5); }
    g.fillStyle = '#7a4a3e'; g.fillRect(x + w * 0.66, y - h * 1.72, 4, h * 0.5);
    if (rng.chance(0.55)) { const dx = x + w * rng.range(0.1, 0.8); g.fillStyle = '#7d6a55'; g.fillRect(dx, H - 7, 22, 2); for (const k of [1, 10, 19]) g.fillRect(dx + k, H - 7, 1.6, 6); if (lit) { l.fillStyle = 'rgba(255,222,170,1)'; l.beginPath(); l.arc(dx + 22, H - 10, 1.8, 0, 7); l.fill(); } }      // dock sections pulled up for winter
  }
  wood(105, 88, 0.36, 0.66);
  return [cv, lc];
}

// Red pine: a tall bare orange trunk with the green held up high.
function redpine(g, rng, x, y, h, l) {
  g.fillStyle = `rgba(${l * 1.0 | 0},${l * 0.74 | 0},${l * 0.62 | 0},1)`; const w = Math.max(1.4, h * 0.022); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.4, y - h * 0.95); g.lineTo(x + w * 0.4, y - h * 0.95); g.lineTo(x + w, y); g.fill();
  const n = 9; for (let i = 0; i < n; i++) {
    const t = i / (n - 1), cy = y - h * (0.56 + 0.4 * t), r = h * (0.13 - 0.085 * t) * rng.range(0.7, 1.2), cx = x + rng.range(-1, 1) * r * 0.75;
    g.fillStyle = gray(l * rng.range(0.7, 0.95)); g.beginPath(); g.ellipse(cx, cy, r, r * 0.42, 0, 0, 7); g.fill();
    if (rng.chance(0.75)) { g.fillStyle = 'rgba(230,237,246,.62)'; g.beginPath(); g.ellipse(cx - r * 0.1, cy - r * 0.24, r * 0.72, r * 0.17, 0, 0, 7); g.fill(); }
  }
}
// Birch and aspen: a pale trunk and a haze of twigs.
function birch(g, rng, x, y, h, l) {
  const lean = rng.range(-0.06, 0.06) * h; g.lineCap = 'round'; g.strokeStyle = `rgba(${l},${l * 1.01 | 0},${l * 1.03 | 0},.95)`; g.lineWidth = Math.max(1, h * 0.022); g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean, y - h * 0.8); g.stroke();
  g.strokeStyle = gray(l * 0.72, 0.6); g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i < 13; i++) { const t = rng.range(0.4, 0.8), s = rng.chance(0.5) ? 1 : -1, bx = x + lean * t / 0.8, by = y - h * t, k = h * rng.range(0.1, 0.24); g.moveTo(bx, by); g.lineTo(bx + s * k * 0.45, by - k * 0.7); g.lineTo(bx + s * k * 0.5, by - k * 1.2); } g.stroke();
}

// A strip in true proportion: x and y are the same size on the lake, and `W` is how
// wide the whole shore is at that size. The picture itself is squeezed to fit.
function strip({ r, tall, px }) { const [c, g] = canvas(W, px), wide = Math.PI * 2 * r * px / tall; g.scale(W / wide, 1); return [c, g, wide]; }

// Leech Lake: long wooded points, one behind the other, with open bays between them.
function points(H, shore) {
  const [cv, g, W] = strip(shore), rng = makeRng(85);
  const land = (u, k) => Math.max(0, [0.2, 0.08, -0.12][k] + wave(u, [2, [0.42, 0.5, 0.5][k], 0.6 + k * 2.2], [3, [0.2, 0.3, 0.46][k], 2.1 + k * 1.3], [9, 0.05, k]));
  for (let k = 0; k < 3; k++) {
    const y0 = H * [0.93, 0.965, 1][k], l = [138, 104, 70][k], tall = [0.3, 0.55, 0.92][k];
    for (let i = 0; i < W * 0.3; i++) {
      const x = rng.next() * W, p = land(x / W, k); if (p < 0.06) continue;
      const h = H * tall * Math.min(1, 0.45 + p) * Math.min(1, p * 5) * rng.range(0.55, 1), y = y0 - p * H * 0.05;
      rng.chance(0.46) ? birch(g, rng, x, y, h * 0.8, l + 96) : rng.chance(0.3) ? redpine(g, rng, x, y, h, l) : spire(g, rng, x, y, h, l, 0.15);
    }
    g.fillStyle = ['#c3cfdc', '#d3dde8', '#e4ebf3'][k]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) { const p = land(x / W, k); g.lineTo(x, p < 0.03 ? H : y0 - p * H * 0.06); } g.lineTo(W, H); g.fill();
  }
  return [cv, null];
}

// Upper Red Lake: almost nothing. A pencil line of brush, miles away.
function flats(H, shore) {
  const [cv, g, W] = strip(shore), rng = makeRng(96), land = u => Math.max(0, 0.36 + wave(u, [1, 0.3, 0.6], [4, 0.13, 2.6], [11, 0.08, 0.4]));
  for (let i = 0; i < W * 1.2; i++) { const x = rng.next() * W, p = land(x / W); if (p < 0.05) continue; const h = H * p * rng.range(0.5, 1.2); if (rng.chance(0.35)) spire(g, rng, x, H, h, 96, 0.12); else { g.strokeStyle = gray(rng.range(100, 140), 0.75); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, H); g.lineTo(x + rng.range(-2, 2), H - h * 0.8); g.stroke(); } }
  const [lc, l] = strip(shore); for (let i = 0; i < 26; i++) { const x = (0.08 + rng.normal() * 0.05 + (i % 3) * 0.31) * W; l.fillStyle = `rgba(255,${200 + rng.range(0, 40) | 0},150,1)`; l.fillRect((x + W) % W, H - rng.range(5, 10), 2.4, 2.4); }
  return [cv, lc];
}

// Lake Vermilion: ridges of bare granite with snow on the ledges, spruce and birch
// growing out of every crack.
function shield(H, shore) {
  const [cv, g, W] = strip(shore), rng = makeRng(107);
  const land = (u, k) => Math.max(0.05, [0.52, 0.36, 0.2][k] + wave(u + k * 0.21, [3, [0.12, 0.13, 0.12][k], 1 + k], [5, 0.09, 2.3 * k], [11, 0.04, 0.7]));
  for (let k = 0; k < 3; k++) {
    const l = [124, 100, 76][k], top = x => H - H * land(x / W, k), q = g.createLinearGradient(0, H * 0.3, 0, H); q.addColorStop(0, ['#8d98a5', '#848c98', '#8b8f98'][k]); q.addColorStop(1, ['#a9b5c2', '#a7aeb9', '#a7a4a6'][k]); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 5) g.lineTo(x, top(x) + 4 * Math.sin(x * 0.11)); g.lineTo(W, H); g.fill();
    // ledges: dark cracks, pink-gray faces, snow on every step
    for (let i = 0; i < W * [0.12, 0.2, 0.3][k]; i++) { const x = rng.next() * W, t = top(x), y = t + (H - t) * rng.range(0.12, 1), w = rng.range(14, 60), h = rng.range(5, 16); g.fillStyle = rng.chance(0.4) ? `rgba(92,78,78,${0.3 + k * 0.2})` : `rgba(66,70,80,${0.3 + k * 0.2})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.9, y + rng.range(-3, 3)); g.lineTo(x + w * rng.range(0.7, 1), y + h); g.lineTo(x + w * 0.1, y + h * rng.range(0.6, 1)); g.fill(); g.fillStyle = 'rgba(236,242,249,.9)'; g.beginPath(); g.moveTo(x - 4, y + 1); g.quadraticCurveTo(x + w * 0.5, y - rng.range(4, 8), x + w + 3, y + 1); g.lineTo(x + w * 0.5, y + 3); g.fill(); }
    for (let i = 0; i < W * 0.3; i++) { const x = rng.next() * W, t = top(x), y = t + (H - t) * rng.next() ** 1.7 * 0.75 + 5, h = H * rng.range(0.13, 0.27) * (0.8 + k * 0.17); rng.chance(0.2) ? birch(g, rng, x, y, h * 0.85, l + 88) : rng.chance(0.12) ? redpine(g, rng, x, y, h * 1.25, l) : spire(g, rng, x, y, h, l, 0.13); }
  }
  return [cv, null];
}

// Gull Lake: lodges, cabins and stacked docks under big red pines.
function resorts(H, shore) {
  const [cv, g, W] = strip(shore), [lc, l] = strip(shore), rng = makeRng(118), rise = u => H * (0.13 + 0.05 * wave(u, [3, 0.8, 1], [7, 0.4, 2]));
  const wood = (n, lum, lo, hi) => { for (let i = 0; i < n; i++) { const x = rng.next() * W, y = H - rise(x / W) * 0.7, h = H * rng.range(lo, hi); rng.chance(0.62) ? redpine(g, rng, x, y, h, lum) : rng.chance(0.5) ? birch(g, rng, x, y, h * 0.7, lum + 52) : spire(g, rng, x, y, h * 0.75, lum, 0.15); } };
  wood(W * 0.13, 124, 0.55, 0.9);
  const q = g.createLinearGradient(0, H * 0.74, 0, H); q.addColorStop(0, '#d2dce8'); q.addColorStop(1, '#eaf0f6'); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H - rise(x / W)); g.lineTo(W, H); g.fill();
  const pane = (x, y, w, h, on) => { g.fillStyle = '#33414d'; g.fillRect(x, y, w, h); if (on) { l.fillStyle = `rgba(255,${186 + rng.range(0, 34) | 0},112,1)`; l.fillRect(x, y, w, h); } };
  const cabin = (x, y, w, h, wall, roof, k) => {
    g.fillStyle = wall; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(0,0,0,.16)'; for (let r = 3; r < h; r += 3) g.fillRect(x, y - r, w, 0.9);
    g.fillStyle = roof; g.beginPath(); g.moveTo(x - 4, y - h + 1); g.lineTo(x + w / 2, y - h - k); g.lineTo(x + w + 4, y - h + 1); g.fill(); g.strokeStyle = '#f2f6fa'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 4, y - h); g.lineTo(x + w / 2, y - h - k - 1); g.lineTo(x + w + 4, y - h); g.stroke(); wire(l, [[x - 4, y - h + 2], [x + w / 2, y - h - k + 2], [x + w + 4, y - h + 2]]);
  };
  for (let x = 30, i = 0; x < W - 260; i++) {
    const y = H - rise(x / W) * 0.62;
    if (i % 9 === 4) {           // the big lodge: a log front, a wall of glass and two long wings
      for (const [a, b] of [[0, 78], [128, 82]]) { g.fillStyle = '#6d4a33'; g.fillRect(x + a, y - 32, b, 32); g.fillStyle = '#39423f'; g.fillRect(x + a - 3, y - 41, b + 6, 10); g.fillStyle = '#f0f4f9'; g.fillRect(x + a - 3, y - 43, b + 6, 5); for (let k = 0; k < 7; k++) for (const r of [27, 12]) pane(x + a + 5 + k * 10.5, y - r, 5.5, 7, rng.chance(0.75)); }
      cabin(x + 70, y, 66, 38, '#7d553a', '#39423f', 34); for (let k = 0; k < 5; k++) pane(x + 79 + k * 10, y - 34 - (2 - Math.abs(k - 2)) * 6, 7.5, 28 + (2 - Math.abs(k - 2)) * 6, true); g.fillStyle = '#6e6a66'; g.fillRect(x + 140, y - 72, 8, 40); x += 260;
    } else {                     // a row of matching cabins
      const n = rng.int(2, 5), wall = ['#7b3a2c', '#5e4633', '#3f5a4a', '#74553a'][i % 4]; for (let k = 0; k < n; k++) { const cx = x + k * 50, cy = H - rise(cx / W) * 0.66; cabin(cx, cy, 34, 16, wall, '#454b50', 12); pane(cx + 5, cy - 12, 7, 6, rng.chance(0.8)); pane(cx + 21, cy - 12, 7, 6, rng.chance(0.8)); g.fillStyle = '#e8e0cf'; g.fillRect(cx + 14.5, cy - 12, 5, 12); }
      x += n * 50 + rng.range(20, 90);
    }
    const dx = x - rng.range(20, 60); g.fillStyle = '#8b7760'; for (let k = 0; k < 4; k++) g.fillRect(dx + k * 1.5, H - 6 - k * 3, 26, 1.8);      // dock sections stacked for winter
    l.fillStyle = 'rgba(255,226,176,1)'; l.beginPath(); l.arc(dx + 34, H - 22, 2.2, 0, 7); l.fill(); g.fillStyle = '#4a4a4a'; g.fillRect(dx + 33.4, H - 21, 1.2, 17);
  }
  wood(W * 0.022, 88, 0.62, 0.98);
  return [cv, lc];
}

// Fish Lake: a flooded river valley. Low woods that wind in and out, gray snags where the
// water came up, and one resort with its trucks and yard lights.
function flooded(H, shore) {
  const [cv, g, W] = strip(shore), [lc, l] = strip(shore), rng = makeRng(129);
  const land = (u, k) => Math.max(0.05, [0.42, 0.34, 0.26][k] + wave(u + k * 0.13, [4, 0.16, k * 1.9], [7, 0.12, 1.1 + k], [15, 0.06, k * 0.7]));
  const base = [0.86, 0.92, 0.99];
  for (let k = 0; k < 3; k++) {
    const lum = [150, 116, 82][k], y0 = H * base[k];
    for (let i = 0; i < W * 0.24; i++) {
      const x = rng.next() * W, u = x / W, p = land(u, k); if (k === 2 && u > 0.408 && u < 0.482) continue; if (p < 0.055) continue;
      const h = H * [0.36, 0.5, 0.72][k] * Math.min(1, 0.35 + p * 1.4) * Math.min(1, p * 6) * rng.range(0.55, 1), y = y0 - p * H * 0.04; rng.chance(0.5) ? spire(g, rng, x, y, h, lum, 0.12) : rng.chance(0.85) ? birch(g, rng, x, y, h * 0.9, lum + 78) : bare(g, rng, x, y, h * 0.8, lum + 26);
    }
    g.fillStyle = ['#c6d1dd', '#d5dee9', '#e6edf4'][k]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, y0 - land(x / W, k) * H * 0.05); g.lineTo(W, H); g.fill();
  }
  // Drowned trees: silver, broken off, with a few stubs of limbs
  g.lineCap = 'round'; for (let i = 0; i < 150; i++) {
    const c = [0.06, 0.2, 0.36, 0.46, 0.71, 0.88][i % 6], x = (c + rng.normal() * 0.018) * W, h = H * rng.range(0.12, 0.42), lean = rng.range(-0.12, 0.12) * h, v = rng.range(118, 160) | 0; g.strokeStyle = `rgb(${v},${v + 2},${v + 4})`; g.lineWidth = rng.range(1.8, 3.4); g.beginPath(); g.moveTo(x, H); g.lineTo(x + lean, H - h); g.stroke();
    g.lineWidth = 1.2; g.beginPath(); for (let q = 0; q < 4; q++) { const t = rng.range(0.4, 0.95), s = rng.chance(0.5) ? 1 : -1; g.moveTo(x + lean * t, H - h * t); g.lineTo(x + lean * t + s * h * rng.range(0.06, 0.18), H - h * t - h * rng.range(0, 0.1)); } g.stroke();
  }
  // The resort
  const lit = (x, y, w, h) => { g.fillStyle = '#33414d'; g.fillRect(x, y, w, h); l.fillStyle = 'rgba(255,204,120,1)'; l.fillRect(x, y, w, h); };
  const roofed = (x, y, w, h, wall, roof, k) => { g.fillStyle = wall; g.fillRect(x, y - h, w, h); g.fillStyle = roof; g.fillRect(x - 4, y - h - k, w + 8, k); g.fillStyle = '#f1f5fa'; g.fillRect(x - 4, y - h - k - 2, w + 8, k * 0.72); wire(l, [[x - 4, y - h + 1], [x + w + 4, y - h + 1]]); };
  const s = 1.75; for (const c of [g, l]) { c.save(); c.translate(W * 0.417, H * (1 - s)); c.scale(s, s); }
  const x0 = 20, y = H * 0.965; roofed(x0, y, 118, 30, '#5d4632', '#3a403f', 13); for (let i = 0; i < 9; i++) lit(x0 + 8 + i * 12, y - 23, 7, 9); g.fillStyle = '#8a3328'; g.fillRect(x0 + 34, y - 58, 50, 13); g.fillStyle = '#f2e6c8'; for (let i = 0; i < 6; i++) g.fillRect(x0 + 39 + i * 7, y - 54, 4, 5);
  for (let i = 0; i < 5; i++) { const x = x0 + 140 + i * 44; roofed(x, y - (i % 2) * 2, 30, 15, ['#70402f', '#4c5d4a', '#6b5238'][i % 3], '#454b50', 8); lit(x + 5, y - 11 - (i % 2) * 2, 7, 6); lit(x + 18, y - 11 - (i % 2) * 2, 7, 6); }
  for (let i = 0; i < 9; i++) { const x = x0 - 20 + i * 36 + rng.range(-5, 5), c = ['#7c2620', '#2c3e52', '#8b9299', '#33373b', '#d9dce0'][i % 5]; g.fillStyle = c; g.fillRect(x, H - 9, 21, 5); g.fillRect(x + 5, H - 14, 9, 6); g.fillStyle = '#17191c'; for (const q of [4, 16]) { g.beginPath(); g.arc(x + q, H - 4, 2.6, 0, 7); g.fill(); } }
  for (const x of [x0 - 14, x0 + 130, x0 + 262]) { g.fillStyle = '#4a4a4a'; g.fillRect(x, H - 62, 2, 62); l.fillStyle = 'rgba(255,236,196,1)'; l.beginPath(); l.arc(x + 1, H - 62, 3.4, 0, 7); l.fill(); }
  g.restore(); l.restore();
  return [cv, lc];
}

// Pike Lake: small and round, with steep hardwood hills and a cabin on every lot.
function ring(H, shore) {
  const [cv, g, W] = strip(shore), [lc, l] = strip(shore), rng = makeRng(140), hill = (u, k) => H * ([0.62, 0.42, 0.2][k] + wave(u + k * 0.17, [2, [0.14, 0.1, 0.04][k], 1 + k * 2], [5, 0.05, k], [9, 0.02, 2]));
  for (let k = 0; k < 3; k++) {
    const q = g.createLinearGradient(0, H * 0.2, 0, H); q.addColorStop(0, ['#a9b5c2', '#bac6d2', '#d2dce7'][k]); q.addColorStop(1, ['#bfcad6', '#d0dae5', '#ecf1f6'][k]); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H - hill(x / W, k)); g.lineTo(W, H); g.fill();
    if (k === 2) continue; for (let i = 0; i < W * [0.3, 0.26][k]; i++) { const x = rng.next() * W, top = hill(x / W, k), y = H - top * rng.range(k ? 0.55 : 0.68, 1) + 4, h = H * rng.range(0.1, 0.2) * (1 + k * 0.45), lum = [150, 122][k]; rng.chance(0.36) ? bare(g, rng, x, y, h, lum) : rng.chance(0.66) ? birch(g, rng, x, y, h, lum + 72) : spire(g, rng, x, y, h * 1.15, lum - 22, 0.15); }
  }
  const walls = ['#5e4633', '#7b3a2c', '#46604f', '#c9c0ac', '#74553a', '#4f6577', '#d9cfae'], pane = (x, y, w, h, on) => { g.fillStyle = '#33414d'; g.fillRect(x, y, w, h); if (on) { l.fillStyle = `rgba(255,${190 + rng.range(0, 30) | 0},112,1)`; l.fillRect(x, y, w, h); } };
  for (let i = 0, x = 16; x < W - 70; i++, x += rng.range(58, 104)) {
    const u = x / W; if (u > 0.77 && u < 0.81) continue;                  // the public landing
    const w = rng.range(28, 44), h = rng.range(13, 19), y = H - hill(u, 2) * rng.range(0.55, 0.9), k = h * 0.75, on = rng.chance(0.45), wall = walls[rng.int(0, 6)];
    g.fillStyle = wall; g.fillRect(x, y - h, w, h); g.beginPath(); g.moveTo(x - 3, y - h); g.lineTo(x + w / 2, y - h - k); g.lineTo(x + w + 3, y - h); g.fill(); g.strokeStyle = '#f2f6fa'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - 4, y - h); g.lineTo(x + w / 2, y - h - k - 1); g.lineTo(x + w + 4, y - h); g.stroke(); wire(l, [[x - 4, y - h + 2], [x + w / 2, y - h - k + 2], [x + w + 4, y - h + 2]]); pane(x + 4, y - h + 4, 7, 6, on); pane(x + w - 11, y - h + 4, 7, 6, on);
    if (rng.chance(0.5)) { const sx = x + w + 8; g.fillStyle = '#8a5a34'; g.fillRect(sx, H - 11, 12, 9); g.fillStyle = '#f0f4f9'; g.fillRect(sx - 1, H - 14, 14, 3.4); if (on) pane(sx + 4, H - 9, 3.5, 3.5, true); }      // a sauna by the water
    if (rng.chance(0.5)) { g.fillStyle = '#8b7760'; for (let q = 0; q < 3; q++) g.fillRect(x - 6 + q, H - 4 - q * 2.6, 19, 1.6); }
  }
  for (let i = 0; i < W * 0.05; i++) { const x = rng.next() * W, u = x / W; if (u > 0.765 && u < 0.815) continue; const y = H - hill(u, 2) * rng.range(0.1, 0.8), h = H * rng.range(0.26, 0.44); rng.chance(0.55) ? birch(g, rng, x, y, h, 178) : rng.chance(0.5) ? spire(g, rng, x, y, h, 82, 0.15) : bare(g, rng, x, y, h, 98); }
  return [cv, lc];
}

// A shore close at hand: an island, a point or the side of a bay, in the lake's own woods.
// `rise` is how much of the height is bank, `homes` how many buildings stand on it, `tall` how
// high the trees reach, and `thick` how close they grow.
const WOODS = {          // birch, red pine, bare hardwood, and spruce for the rest; then the cabin colors
  duluth: [0.42, 0.06, 0.1], bog: [0.12, 0, 0.1], homes: [0.08, 0, 0.8, ['#e4e2da', '#8f9aa3', '#a08468', '#c9c0ac', '#6f7d86']], points: [0.46, 0.18, 0.06, ['#5e4633', '#7b3a2c', '#46604f']], flats: [0.2, 0, 0.55, ['#5e4633', '#c9c0ac']], pines: [0.14, 0.12, 0, ['#6b4a32', '#7b3a2c', '#46604f']],
  basin: [0.12, 0.02, 0.62, ['#5e4633', '#c9c0ac', '#7b3a2c', '#4f6577']], forest: [0.2, 0.34, 0, ['#5e4633']],
  resorts: [0.24, 0.6, 0.02, ['#7b3a2c', '#5e4633', '#3f5a4a', '#74553a']], flooded: [0.42, 0.02, 0.14, ['#5d4632', '#4c5d4a', '#70402f']], ring: [0.5, 0.02, 0.3, ['#5e4633', '#7b3a2c', '#46604f', '#c9c0ac', '#4f6577']], shield: [0.24, 0.1, 0]
};
export function bank(kind, w, h, seed, { rise = 0.12, homes = 0, tall = 0.8, thick = 1, clay = 0, sand = 0, flat = 0 } = {}) {
  const px = Math.min(10, 2048 / w), [cv, g] = canvas(Math.round(w * px), Math.round(h * px)), [lc, l] = homes ? canvas(cv.width, cv.height) : [null, null], W = cv.width, H = cv.height, rng = makeRng(seed), [pb, pr, pd, walls = ['#5e4633']] = WOODS[kind];
  const end = u => Math.min(1, u * 5, (1 - u) * 5) ** 0.7, land = u => H * rise * end(u) * (0.85 + 0.2 * Math.sin(u * 9 + seed) + 0.1 * Math.sin(u * 23 + seed * 2)), crown = u => end(u) * (0.8 + 0.16 * Math.sin(u * 7 + seed * 3) + 0.1 * Math.sin(u * 19 + seed));
  const wood = (n, lum, k, back) => {
    for (let i = 0; i < n; i++) {
      const x = rng.next() * W, u = x / W, t = H * tall * k * crown(u) * rng.range(0.55, 1), y = H - land(u) * (back ? rng.range(0.7, 1) : rng.range(0.15, 0.75)) + 2, q = rng.next(); if (t < 7) continue;
      if (q < pb) birch(g, rng, x, y, t * 0.82, lum + 92); else if (q < pb + pr) redpine(g, rng, x, y, t, lum + 14); else if (q < pb + pr + pd) bare(g, rng, x, y, t * 0.8, lum + 26); else spire(g, rng, x, y, t, lum, kind === 'bog' ? 0.08 : 0.14);
    }
  };
  wood(w * 0.9 * thick, 112, 0.92, true); wood(w * 0.7 * thick, 92, 1, true);
  const q = g.createLinearGradient(0, H * (1 - rise * 1.1), 0, H); (clay ? ['#c08468', '#a9634a', '#d9d5d6'] : sand ? ['#cbb48c', '#bfa67c', '#e6e4e0'] : ['#d2dce8', '#c3cfdd', '#eaf0f6']).forEach((c, i) => q.addColorStop([0, 0.5, 1][i], c)); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 5) g.lineTo(x, H - land(x / W)); g.lineTo(W, H); g.fill();
  if (clay || sand) {      // red clay or sand, too steep to hold much snow
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < w * 2; i++) { const x = rng.next() * W, t = land(x / W), y = H - t * rng.range(0.1, 1); g.strokeStyle = rng.chance(0.5) ? 'rgba(238,242,248,.5)' : sand ? 'rgba(150,126,88,.5)' : 'rgba(116,62,46,.6)'; g.lineWidth = rng.range(1.5, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng.range(-22, 22), y + t * rng.range(0.06, 0.22)); g.stroke(); } g.globalCompositeOperation = 'source-over';
  }
  for (let i = 0; i < homes; i++) {
    const u = 0.14 + 0.72 * (i + rng.range(0.25, 0.75)) / homes, big = kind === 'homes', cw = px * (big ? rng.range(11, 17) : rng.range(6, 9)), ch = px * (big ? rng.range(5, 7) : rng.range(2.6, 3.4)), x = u * W - cw / 2, y = H - land(u) * 0.55, roof = ch * 0.62;
    g.fillStyle = walls[rng.int(0, walls.length - 1)]; g.fillRect(x, y - ch, cw, ch); g.fillStyle = 'rgba(0,0,0,.14)'; for (let r = 4; r < ch; r += 4) g.fillRect(x, y - r, cw, 1);
    g.fillStyle = '#434a50'; g.beginPath(); g.moveTo(x - px * 0.6, y - ch); g.lineTo(x + cw * 0.2, y - ch - roof); g.lineTo(x + cw * 0.8, y - ch - roof); g.lineTo(x + cw + px * 0.6, y - ch); g.fill(); g.fillStyle = '#eff4f9'; g.beginPath(); g.moveTo(x - px * 0.4, y - ch - 1); g.lineTo(x + cw * 0.21, y - ch - roof - 3); g.lineTo(x + cw * 0.79, y - ch - roof - 3); g.lineTo(x + cw + px * 0.4, y - ch - 1); g.lineTo(x + cw * 0.8, y - ch - roof * 0.3); g.lineTo(x + cw * 0.2, y - ch - roof * 0.3); g.fill();
    wire(l, [[x - px * 0.6, y - ch], [x + cw + px * 0.6, y - ch]]); wire(l, [[x - px * 0.4, y - ch - 2], [x + cw * 0.2, y - ch - roof], [x + cw * 0.8, y - ch - roof], [x + cw + px * 0.4, y - ch - 2]]);
    const on = rng.chance(0.75), rows = big ? 2 : 1; for (let r = 0; r < rows; r++) for (let k = 0; k < (big ? 5 : 3); k++) { const pw = cw / (big ? 8 : 6), ph = ch / rows * 0.44, a = x + cw * (k + 0.5) / (big ? 5 : 3) - pw / 2, b = y - ch * (r + 0.78) / rows; g.fillStyle = '#e6e2d6'; g.fillRect(a - 1.5, b - 1.5, pw + 3, ph + 3); g.fillStyle = '#33414d'; g.fillRect(a, b, pw, ph); if (on && rng.chance(0.75)) { l.fillStyle = `rgba(255,${190 + rng.range(0, 30) | 0},112,1)`; l.fillRect(a, b, pw, ph); } }
    g.fillStyle = '#6e6a66'; g.fillRect(x + cw * 0.7, y - ch - roof * 1.5, px * 0.6, roof);
  }
  if (!flat) wood(w * 0.12 * thick, 72, 0.92);
  return [cv, lc];
}

// Mille Lacs: a low line of hardwoods a long way off, with resorts on it.
function basin(H, shore) {
  const [cv, g, W] = strip(shore), [lc, l] = strip(shore), rng = makeRng(127), land = u => 0.6 + wave(u, [2, 0.16, 0.5], [5, 0.12, 1.9], [13, 0.06, 0.4]);
  for (let k = 0; k < 2; k++) for (let i = 0; i < W * 0.5; i++) { const x = rng.next() * W, h = H * land(x / W) * [0.95, 0.75][k] * rng.range(0.55, 1.1); rng.chance(0.15) ? spire(g, rng, x, H, h, [112, 92][k], 0.13) : broom(g, rng, x, H, h, [134, 108][k]); }
  g.fillStyle = '#dbe4ee'; g.fillRect(0, H - 3, W, 3);
  for (let i = 0; i < 90; i++) { const x = (Math.floor(i / 7) / 13 + rng.normal() * 0.012) * W, w = rng.range(7, 15), h = rng.range(5, 8); g.fillStyle = ['#c9c0ac', '#7b3a2c', '#5e4633', '#e4e2da', '#4f6577'][i % 5]; g.fillRect(x, H - 2 - h, w, h); g.fillStyle = '#f0f4f9'; g.fillRect(x - 1, H - 4 - h, w + 2, 2.6); wire(l, [[x - 1, H - 2 - h], [x + w + 1, H - 2 - h]]); if (i % 4) { l.fillStyle = `rgba(255,${196 + rng.range(0, 40) | 0},132,1)`; l.fillRect(x + 2, H - h, 2.4, 2.6); l.fillRect(x + w - 4, H - h, 2.2, 2.6); } }
  return [cv, lc];
}

// Big Winnie: national forest over a strip of sand. Nobody lives here.
function forest(H, shore) {
  const [cv, g, W] = strip(shore), rng = makeRng(138), land = u => Math.max(0.1, 0.66 + wave(u, [2, 0.18, 2.4], [5, 0.1, 0.6], [12, 0.05, 1.4])), y0 = H * 0.92;
  for (let k = 0; k < 3; k++) for (let i = 0; i < W * 0.36; i++) { const x = rng.next() * W, h = H * land(x / W) * [0.92, 0.8, 0.62][k] * rng.range(0.6, 1.05), n = rng.next(), l = [112, 88, 68][k]; n < 0.36 ? redpine(g, rng, x, y0, h, l + 10) : n < 0.5 ? birch(g, rng, x, y0, h * 0.8, l + 92) : spire(g, rng, x, y0, h, l, 0.14); }
  const q = g.createLinearGradient(0, H * 0.88, 0, H); q.addColorStop(0, '#b59f78'); q.addColorStop(0.6, '#c9b78f'); q.addColorStop(1, '#e2e2e0'); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 5) g.lineTo(x, H * (0.895 + 0.02 * Math.sin(x * 0.021) + 0.012 * Math.sin(x * 0.073))); g.lineTo(W, H); g.fill();
  for (let i = 0; i < W * 0.12; i++) { g.fillStyle = 'rgba(238,243,249,.85)'; g.beginPath(); g.ellipse(rng.next() * W, H * rng.range(0.91, 1), rng.range(5, 22), rng.range(1, 2.6), 0, 0, 7); g.fill(); }
  return [cv, null];
}

export const SHORES = {
  basin: { r: 850, tall: 21, y: 10, px: 90, haze: 0.62, paint: basin },
  forest: { r: 600, tall: 31, y: 14.8, px: 150, haze: 0.5, paint: forest },
  flooded: { r: 310, tall: 38, y: 18.2, px: 256, haze: 0.42, paint: flooded },
  ring: { r: 215, tall: 46, y: 22.2, px: 330, haze: 0.3, paint: ring },
  duluth: { r: 900, tall: 210, y: 104, px: 512, haze: 0.42, paint: duluth },
  bog: { r: 520, tall: 27, y: 12.9, px: 112, haze: 0.5, paint: bog },
  homes: { r: 330, tall: 42, y: 20.2, px: 330, haze: 0.4, paint: homes },
  points: { r: 300, tall: 48, y: 23.2, px: 270, haze: 0.4, paint: points },
  flats: { r: 1250, tall: 15, y: 7.1, px: 64, haze: 0.8, paint: flats },
  shield: { r: 300, tall: 62, y: 30.2, px: 330, haze: 0.42, paint: shield },
  resorts: { r: 300, tall: 48, y: 23.2, px: 270, haze: 0.36, paint: resorts }
};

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
