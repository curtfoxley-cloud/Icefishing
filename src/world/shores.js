import { makeRng } from '../sim/rng.js';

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
function spire(g, rng, x, y, h, l, fat = 0.13) {
  g.fillStyle = gray(l); g.beginPath(); g.moveTo(x, y - h); const n = 6; for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(x + h * fat * t * rng.range(0.7, 1.15), y - h * (1 - t)); g.lineTo(x + h * fat * t * 0.55, y - h * (1 - t) - h * 0.015); } for (let i = n; i > 0; i--) { const t = i / n; g.lineTo(x - h * fat * t * 0.55, y - h * (1 - t) - h * 0.015); g.lineTo(x - h * fat * t * rng.range(0.7, 1.15), y - h * (1 - t)); } g.fill();
  if (h > 16) { g.fillStyle = 'rgba(228,236,246,.5)'; for (let i = 1; i < n; i++) { const t = i / n; g.fillRect(x - h * fat * t * 0.6, y - h * (1 - t) - 1, h * fat * t * 0.7, 1.6); } }
}
const wave = (u, ...k) => k.reduce((a, [f, m, p]) => a + m * Math.sin(u * Math.PI * 2 * f + p), 0);

// The long hill behind Duluth: woods on top with the antenna farm, streets below.
// The hill sinks away on both sides and leaves open lake behind you.
function duluth(H) {
  const [cv, g] = canvas(W, H), [lc, l] = canvas(W, H), rng = makeRng(41);
  const hill = u => { const d = Math.abs(u - 0.5) * 360, e = Math.max(0, Math.min(1, (104 - d) / 62)); return H * (0.05 + 0.56 * e * e * (3 - 2 * e) + (d < 104 ? 1 : 0) * wave(u, [9, 0.03, 1], [23, 0.017, 2], [51, 0.008, 0])) * (d < 104 ? 1 : 0); };
  for (let layer = 0; layer < 3; layer++) {
    const k = [1, 0.7, 0.36][layer], q = g.createLinearGradient(0, H * (1 - 0.62 * k), 0, H); q.addColorStop(0, ['#73838f', '#61717c', '#566670'][layer]); q.addColorStop(1, ['#a3b2be', '#98a8b4', '#b4c2cd'][layer]); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, H - hill(x / W) * k * (1 + 0.06 * Math.sin(x * 0.013 + layer * 2))); g.lineTo(W, H); g.fill();
    for (let i = 0; i < 2600; i++) { const x = rng.next() * W, h = hill(x / W) * k; if (h < 5) continue; const y = H - h * rng.range(layer ? 0.45 : 0.6, 1) + 3; spire(g, rng, x, y, rng.range(5, 12) * (layer ? 1 : 0.8), 105 - layer * 14, 0.2); }
  }
  // Streets climb the hill, so houses sit in rows. Bigger buildings crowd the shore.
  for (let i = 0; i < 1500; i++) {
    const near = rng.next() ** 1.6, x = W * (0.5 + (rng.next() - 0.5) * 0.46), h = hill(x / W); if (h < H * 0.14) continue; const row = Math.round(rng.next() * 15) / 15, y = H - 3 - row * h * 0.62, s = rng.range(3, 7) * (1.2 - row * 0.5);
    g.fillStyle = ['#8d5a4c', '#c9ccd0', '#7e8c97', '#a59a88', '#6d5a50'][i % 5]; g.fillRect(x, y - s, s * 1.3, s); g.fillStyle = '#eef3f8'; g.fillRect(x - 1, y - s - 1.6, s * 1.3 + 2, 2);
    if (rng.chance(0.85)) { l.fillStyle = rng.chance(0.8) ? `rgba(255,${190 + near * 40 | 0},120,${rng.range(0.4, 1)})` : 'rgba(220,235,255,.8)'; l.fillRect(x + s * 0.4, y - s * 0.7, 1.8, 1.8); }
  }
  for (let i = 0; i < 46; i++) {
    const x = W * (0.455 + rng.next() * 0.075), w = rng.range(9, 22), h = rng.range(9, 30) * (1 - Math.abs(x / W - 0.49) * 9), y = H - 3 - rng.next() * H * 0.1; if (h < 6) continue; g.fillStyle = ['#8a5e50', '#a9adb2', '#75828d', '#b7aa94'][i % 4]; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(30,40,52,.4)';
    for (let a = 2; a < w - 2; a += 3.4) for (let b = 3; b < h - 2; b += 4) { g.fillRect(x + a, y - h + b, 1.6, 2); if (rng.chance(0.55)) { l.fillStyle = 'rgba(255,206,140,.95)'; l.fillRect(x + a, y - h + b, 1.7, 2); } }
  }
  for (const [u, h] of [[0.532, 46], [0.541, 66], [0.55, 42], [0.558, 72], [0.569, 52]]) { const x = u * W, y = H - hill(u) + 3; g.strokeStyle = '#6b7782'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y + 40); g.lineTo(x, Math.max(4, y - h)); g.stroke(); for (const k of [1, 0.62, 0.3]) { l.fillStyle = 'rgba(255,60,40,1)'; l.beginPath(); l.arc(x, Math.max(4, y - h * k), 2, 0, 7); l.fill(); } }
  return [cv, lc];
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
    g.fillStyle = wall; g.fillRect(x, y - h, w, h); roof(x, w, y - h, h * 0.55); panes(x, w, y - h + 3, Math.round(w / 10), 5); panes(x, w, y - 8.5, Math.round(w / 9), 6);
    if (rng.chance(0.6)) { const ww = w * 0.4, hx = rng.chance(0.5) ? x - ww * 0.8 : x + w * 0.9; g.fillStyle = wall; g.fillRect(hx, y - h * 0.62, ww, h * 0.62); roof(hx, ww, y - h * 0.62, h * 0.4); panes(hx, ww, y - 8.5, 2, 5.5); }
    g.fillStyle = '#7a4a3e'; g.fillRect(x + w * 0.66, y - h * 1.72, 4, h * 0.5);
    if (rng.chance(0.55)) { const dx = x + w * rng.range(0.1, 0.8); g.fillStyle = '#7d6a55'; g.fillRect(dx, H - 7, 22, 2); for (const k of [1, 10, 19]) g.fillRect(dx + k, H - 7, 1.6, 6); if (lit) { l.fillStyle = 'rgba(255,222,170,1)'; l.beginPath(); l.arc(dx + 22, H - 10, 1.8, 0, 7); l.fill(); } }      // dock sections pulled up for winter
  }
  wood(105, 88, 0.36, 0.66);
  return [cv, lc];
}

// The Aerial Lift Bridge and the canal light. 24 px across for every 10 ft or so.
export function liftBridge() {
  const [cv, g] = canvas(1024, 512), [lc, l] = canvas(1024, 512), steel = '#8b97a1', base = 498, L = 300, R = 700, top = 78;
  const line = (a, b, c, d, w = 4, s = steel) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  const lattice = (x0, y0, x1, y1, n, tall) => { for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; if (tall) { const a = y0 + (y1 - y0) * t0, b = y0 + (y1 - y0) * t1; line(x0, a, x1, b, 3); line(x1, a, x0, b, 3); line(x0, b, x1, b, 3); } else { const a = x0 + (x1 - x0) * t0, b = x0 + (x1 - x0) * t1, m = (a + b) / 2; line(a, y1, m, y0, 3.4); line(m, y0, b, y1, 3.4); line(m, y0, m, y1, 2.4); } } };
  for (const x of [L, R]) { line(x - 24, base, x - 20, top, 8); line(x + 24, base, x + 20, top, 8); lattice(x - 22, top, x + 22, base - 8, 10, true); g.fillStyle = '#747f89'; g.fillRect(x - 30, top - 14, 60, 16); g.fillRect(x - 34, base - 10, 68, 24); }
  line(L, top + 6, R, top + 6, 5); line(L, top + 44, R, top + 44, 5); lattice(L, top + 8, R, top + 44, 12);                          // the fixed span across the top
  const d = base - 78; line(L - 6, d, R + 6, d, 6); line(L - 6, d + 48, R + 6, d + 48, 10); lattice(L, d, R, d + 48, 12); g.fillStyle = '#5f6a74'; g.fillRect(488, d - 30, 26, 28);     // the lift span, down
  g.fillStyle = '#cdd6de'; g.fillRect(0, base - 6, 270, 20); g.fillRect(730, base - 6, 294, 20);                                             // canal piers
  g.fillStyle = '#e8e4da'; g.beginPath(); g.moveTo(930, base - 6); g.lineTo(936, base - 82); g.lineTo(958, base - 82); g.lineTo(964, base - 6); g.fill(); g.fillStyle = '#a8382c'; g.fillRect(932, base - 104, 30, 24); g.beginPath(); g.moveTo(930, base - 104); g.lineTo(947, base - 120); g.lineTo(964, base - 104); g.fill();
  const lamp = (x, y, r, c) => { const q = l.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = q; l.fillRect(x - r, y - r, 2 * r, 2 * r); };
  for (let x = L; x <= R; x += 25) { lamp(x, d + 44, 12, 'rgba(255,214,150,1)'); lamp(x, top + 6, 9, 'rgba(255,214,150,.9)'); } for (const x of [L, R]) { for (let y = top + 20; y < base; y += 44) { lamp(x - 22, y, 10, 'rgba(255,206,140,.9)'); lamp(x + 22, y, 10, 'rgba(255,206,140,.9)'); } lamp(x, top - 16, 16, 'rgba(255,60,40,1)'); }
  lamp(947, base - 92, 40, 'rgba(255,70,40,1)');
  return [cv, lc];
}

export const SHORES = {
  duluth: { r: 900, tall: 210, y: 104, px: 512, haze: 0.42, paint: duluth },
  bog: { r: 520, tall: 27, y: 12.9, px: 112, haze: 0.5, paint: bog },
  homes: { r: 330, tall: 42, y: 20.2, px: 330, haze: 0.4, paint: homes }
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
