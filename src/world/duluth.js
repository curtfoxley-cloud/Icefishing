import * as THREE from 'three';
import { makeRng } from '../sim/rng.js';

// Duluth from the lake, looking up the ship canal. Everything is set out in real
// metres and then put in perspective, so the bridge, the lights and the hill keep
// their true sizes next to each other. Bearings are radians, clockwise from the
// lake's own "straight ahead"; the canal is at CANAL.
//
// Bridge: 386 ft main span, 502 ft overall, top truss at 172 ft and 51 ft deep, 227 ft
// to the peak. Outer light 35 ft, white with a red roof, green lamp. North pier light
// 37 ft, white with a black lantern, red lamp. Inner light 67 ft, a black frame tower.
export const CANAL = 0.3;
const FROM = -0.95, TO = 1.95, R = 900, TALL = 150, PX = 6144, K = PX / ((TO - FROM) * R), PY = Math.round(TALL * K);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => x * x * (3 - 2 * x);

// Two skylines, in metres on the backdrop, for any bearing. The far one is the ridge
// past the harbor, low and pale. The near one is the hill the town is built on: it
// starts behind the bridge and climbs to the right.
const ends = az => clamp((2.5 - az) / 0.4) * clamp((az + 1.75) / 0.3);
const ridge = az => ends(az) * (13 + 15 * smooth(clamp((az + 1.2) / 1.5)) + 1.8 * Math.sin(az * 4.3 + 1) + 0.8 * Math.sin(az * 11));
const hill = az => ends(az) * (70 * smooth(clamp((az - 0.08) / 0.95)) * (0.25 + 0.75 * smooth(clamp((2.5 - az) / 1.1))) + clamp((az - 0.15) / 0.4) * (1.8 * Math.sin(az * 6.1 + 1) + 0.9 * Math.sin(az * 17)));
export const crest = az => Math.max(ridge(az), hill(az));

const mix = (a, b, t) => { const p = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()})`; };

export function paintTown() {
  const [cv, g] = canvas(PX, PY), [lc, l] = canvas(PX / 2, PY / 2), rng = makeRng(1905); l.scale(0.5, 0.5);
  const X = az => (az - FROM) * R * K, AZ = x => x / (R * K) + FROM;
  // s runs 0 at the shore to 1 at the top of the hill.
  const dist = s => 820 + s * 1500, Y = (az, s) => PY - 5 - hill(az) * (0.03 + 0.97 * Math.pow(s, 0.8)) * K, size = s => R / dist(s) * K;
  const far = (c, s) => mix(c, '#93a3b4', 0.08 + s * 0.42);
  const glow = (x, y, r, c) => { const q = l.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(0.25, c.replace(/[\d.]+\)$/, '.35)')); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); l.fillStyle = q; l.fillRect(x - r, y - r, 2 * r, 2 * r); };
  // One storey of windows is 3.6 m. Windows are cut in dark and lit in the other picture.
  const panes = (x, y, w, h, p, on, dark = 'rgba(38,48,60,.62)') => { const sx = 3.4 * p, sy = 3.6 * p, nx = Math.max(1, Math.floor(w / sx)), ny = Math.max(1, Math.floor(h / sy)), ox = (w - nx * sx) / 2; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = x + ox + (i + 0.24) * sx, b = y + (j + 0.28) * sy; g.fillStyle = dark; g.fillRect(a, b, sx * 0.5, sy * 0.52); if (rng.chance(on)) { l.fillStyle = rng.chance(0.8) ? `rgba(255,${196 + rng.int(0, 30)},${124 + rng.int(0, 40)},${rng.range(0.55, 1).toFixed(2)})` : 'rgba(214,228,255,.8)'; l.fillRect(a, b, Math.max(1.6, sx * 0.55), Math.max(1.6, sy * 0.55)); } } };
  // A block seen from the front and a little from the right, with the sun side lighter and snow on the roof.
  const block = (az, s, w, h, color, o = {}) => {
    const p = size(s), x = X(az), y = Y(az, s) + 2, W = w * p, H = h * p, d = Math.min(W * 0.28, (o.deep ?? 9) * p * 0.5), c = far(color, s);
    g.fillStyle = c; g.fillRect(x, y - H, W, H + 3); g.fillStyle = far(mix(color, '#1d2733', 0.42).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, a, b, e) => '#' + [a, b, e].map(v => (+v).toString(16).padStart(2, '0')).join('')), s); g.fillRect(x + W, y - H + d * 0.12, d, H + 3);
    const q = g.createLinearGradient(0, y - H, 0, y); q.addColorStop(0, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(20,28,40,.16)'); g.fillStyle = q; g.fillRect(x, y - H, W, H);
    if (!o.blank) panes(x, y - H + p * (o.cap ?? 1.4), W, H - p * 3, p * (o.pane ?? 1), o.on ?? 0.42); g.fillStyle = far('#edf2f7', s); g.fillRect(x - 1, y - H - 1.6, W + d * 0.9, 2.4); return { x, y, W, H, p };
  };
  const house = (x, y, p, s) => {
    const w = rng.range(7, 11) * p, h = rng.range(4.6, 6.4) * p, k = rng.range(2.6, 4) * p, c = far(['#e6e6e2', '#d9dcdd', '#b39a82', '#8a5a4b', '#eceae4', '#a9b4bb', '#dcd6c8', '#cdbd9c'][rng.int(0, 7)], s), side = rng.chance(0.55);
    g.fillStyle = c; g.fillRect(x, y - h, w, h);
    if (side) { g.beginPath(); g.moveTo(x, y - h + 0.4); g.lineTo(x + w / 2, y - h - k); g.lineTo(x + w, y - h + 0.4); g.fill(); g.strokeStyle = far('#f3f6fa', s); g.lineWidth = Math.max(1.3, 0.8 * p); g.beginPath(); g.moveTo(x - 0.5 * p, y - h); g.lineTo(x + w / 2, y - h - k); g.lineTo(x + w + 0.5 * p, y - h); g.stroke(); }
    else { g.fillStyle = far('#e9eff5', s); g.beginPath(); g.moveTo(x - 0.4 * p, y - h); g.lineTo(x + w * 0.12, y - h - k * 0.85); g.lineTo(x + w * 0.88, y - h - k * 0.85); g.lineTo(x + w + 0.4 * p, y - h); g.fill(); }
    g.fillStyle = 'rgba(24,32,44,.22)'; g.fillRect(x + w * 0.72, y - h, w * 0.28, h);
    for (let i = 0; i < 3; i++) { const a = x + w * (0.14 + i * 0.29), b = y - h * (rng.chance(0.5) ? 0.8 : 0.72); g.fillStyle = 'rgba(36,44,56,.7)'; g.fillRect(a, b, 1.3 * p, 1.7 * p); if (rng.chance(0.4)) { l.fillStyle = `rgba(255,${190 + rng.int(0, 36)},118,${rng.range(0.5, 1).toFixed(2)})`; l.fillRect(a, b, Math.max(1.8, 1.5 * p), Math.max(1.8, 1.7 * p)); } }
  };
  const tree = (x, y, h, s, dark) => {
    if (dark) { g.fillStyle = far('#34444a', s); g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * 0.17, y - h * 0.3); g.lineTo(x + h * 0.12, y - h * 0.32); g.lineTo(x + h * 0.22, y); g.lineTo(x - h * 0.22, y); g.lineTo(x - h * 0.12, y - h * 0.32); g.lineTo(x - h * 0.17, y - h * 0.3); g.fill(); return; }
    g.strokeStyle = far('#6a625f', s); g.globalAlpha = 0.75; g.lineWidth = Math.max(0.8, h * 0.05); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.55); for (const a of [-0.42, -0.2, 0.03, 0.24, 0.45]) { g.moveTo(x, y - h * rng.range(0.28, 0.5)); g.lineTo(x + a * h * rng.range(0.8, 1.15), y - h * rng.range(0.78, 1)); } g.stroke(); g.globalAlpha = 1;
  };

  // The ridge, with its woods against the sky.
  const town = az => clamp((az - 0.42) / 0.3) * clamp((1.95 - az) / 0.6), land = 0.2;
  const slope = (s, top, bottom) => { g.fillStyle = top; g.beginPath(); g.moveTo(0, PY); for (let x = 0; x <= PX; x += 8) g.lineTo(x, Y(AZ(x), s)); g.lineTo(PX, PY); g.fill(); };
  { const q = g.createLinearGradient(0, PY - 32 * K, 0, PY); q.addColorStop(0, '#98a6b5'); q.addColorStop(1, '#b3c0cd'); g.fillStyle = q; g.beginPath(); g.moveTo(0, PY); for (let x = 0; x <= PX; x += 6) g.lineTo(x, PY - 5 - ridge(AZ(x)) * K - Math.abs(Math.sin(x * 0.7) + Math.sin(x * 0.31)) * 0.9); g.lineTo(PX, PY); g.fill(); g.fillStyle = 'rgba(226,234,242,.4)'; for (let i = 0; i < 900; i++) { const x = rng.next() * PX, y = PY - 5 - ridge(AZ(x)) * K * rng.range(0.3, 0.92); g.fillRect(x, y, rng.range(3, 16), 1.4); } }
  slope(1, far('#77818a', 1)); for (let i = 0; i < 2600; i++) { const x = rng.next() * PX; if (hill(AZ(x)) > ridge(AZ(x)) * 0.8) tree(x, Y(AZ(x), 1) + rng.range(1, 9), rng.range(9, 19), 1, rng.chance(0.3)); }
  // The antenna farm stands on the ridge over downtown.
  for (const [az, h, wide] of [[0.5, 70], [0.575, 58, 1], [0.63, 112], [0.665, 60], [0.72, 66], [0.775, 98], [0.8, 156], [0.835, 92, 1], [0.885, 112], [0.93, 62]]) {
    const x = X(az), y = Y(az, 1) + 4, H = h * size(1.05), w = wide ? 5 : 1.4; for (let i = 0; i < 8; i++) { g.strokeStyle = i % 2 ? '#8f99a4' : '#857f84'; g.lineWidth = wide ? 1.2 : 1.7; const a = i / 8, b = (i + 1) / 8; g.beginPath(); if (wide) for (const k of [-1, 1]) { g.moveTo(x + k * w * (1 - a), y - H * a); g.lineTo(x + k * w * (1 - b), y - H * b); g.moveTo(x + k * w * (1 - a), y - H * a); g.lineTo(x - k * w * (1 - b), y - H * b); } else { g.moveTo(x, y - H * a); g.lineTo(x, y - H * b); } g.stroke(); }
    if (!wide) { g.strokeStyle = 'rgba(96,108,122,.35)'; g.lineWidth = 0.8; for (const k of [-1, 1]) for (const t of [0.5, 0.92]) { g.beginPath(); g.moveTo(x, y - H * t); g.lineTo(x + k * H * 0.36, y); g.stroke(); } }
    for (const t of [1, 0.66, 0.33]) glow(x, y - H * t, 9, 'rgba(255,58,40,1)');
  }
  // Streets step down the hill. Each step paints its snow, then its trees and houses.
  const rows = 30;
  for (let r = 0; r < rows; r++) {
    const s = 1 - (r + 1) / (rows + 1), p = size(s);
    const q = g.createLinearGradient(0, PY - 90 * K, 0, PY); q.addColorStop(0, far('#a7b0b9', s)); q.addColorStop(1, far('#c3ccd5', s)); slope(s, q);
    for (let x = rng.range(0, 8); x < PX; x += rng.range(5, 15) * (0.6 + p * 0.22)) {
      const az = AZ(x), t = town(az), y = Y(az, s) + rng.range(0, 5); if (az < land || hill(az) < 6) continue;
      const ave = Math.abs((((az + 0.018 * Math.sin(s * 5)) * 15) % 1 + 1) % 1 - 0.5) < 0.07 && t > 0.6;                    // avenues run straight up, clear and white
      if (ave) { g.fillStyle = far('#dfe6ed', s); g.fillRect(x - 3, y - 2, 6, 18); if (rng.chance(0.5)) { l.fillStyle = 'rgba(255,206,136,.95)'; l.fillRect(x, y - 5 * p * 0.6, 2.4, 2.4); } continue; }
      if (rng.chance(t * (0.5 - s * 0.32) * (0.35 + 1.1 * Math.abs(Math.sin(az * 23 + s * 9) * Math.sin(az * 7.3 - s * 5))))) house(x, y, p, s); else tree(x, y + 2, rng.range(6, 12) * p, s, rng.chance(t > 0.5 ? 0.14 : 0.4));
    }
  }

  // Downtown, back to front. Heights are the real ones, in metres.
  const clock = (az, s) => {                                    // Old Central High School: brownstone, with a clock tower
    block(az - 0.035, s, 66, 20, '#8a5f4e', { on: 0.15, pane: 1.3 }); const b = block(az, s, 9, 52, '#8a5f4e', { blank: true, deep: 6 }), cx = b.x + b.W / 2, ty = b.y - b.H;
    g.fillStyle = '#6d5a58'; g.beginPath(); g.moveTo(b.x - 2, ty); g.lineTo(cx, ty - 18 * b.p); g.lineTo(b.x + b.W + 3, ty); g.fill(); g.fillStyle = '#f0ead8'; g.beginPath(); g.arc(cx, ty + 6 * b.p, 3 * b.p, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, ty + 4 * b.p); g.lineTo(cx, ty + 6 * b.p); g.lineTo(cx + 1.4 * b.p, ty + 6.6 * b.p); g.stroke(); glow(cx, ty + 6 * b.p, 5 * b.p, 'rgba(255,236,190,1)');
  };
  // Everything sits where the photos put it: arena by the bay, then the towers, then the
  // old school above the long brick hotels and the tall pale smokestack.
  for (let i = 0; i < 60; i++) block(0.68 + rng.next() * 0.95, 0.34 - i / 60 * 0.2, rng.range(14, 36), rng.range(9, 20), ['#8c5f50', '#a59a8a', '#7e868e', '#c9bda6', '#93705c', '#d6d4cc'][i % 6]);
  clock(1.2, 0.3); block(1.27, 0.5, 62, 15, '#96523f', { on: 0.2, pane: 1.2 });
  { const b = block(1.42, 0.78, 34, 13, '#b98f86', { on: 0.2, pane: 1.4 }); g.fillStyle = far('#55706a', 0.6); g.beginPath(); g.moveTo(b.x - 2, b.y - b.H); g.lineTo(b.x + b.W * 0.5, b.y - b.H - 16 * b.p); g.lineTo(b.x + b.W + 5, b.y - b.H); g.fill(); }
  { const s = 0.22, b = block(0.69, s, 24, 34, '#7f9fb8', { on: 0.5 }); g.fillStyle = 'rgba(190,220,240,.3)'; g.fillRect(b.x, b.y - b.H, b.W, b.H); }          // blue glass
  // The round hotel, with its restaurant on top
  { const s = 0.24, p = size(s), x = X(0.775), y = Y(0.775, s) + 2, w = 25 * p, h = 48 * p, q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, far('#c9c4b9', s)); q.addColorStop(0.4, far('#d9d5ca', s)); q.addColorStop(1, far('#7d7c7b', s)); g.fillStyle = q; g.fillRect(x, y - h, w, h); panes(x, y - h + 3, w, h - 4 * p, p * 0.92, 0.45); g.fillStyle = far('#8f8f8c', s); g.fillRect(x - 1.4 * p, y - h - 5 * p, w + 2.8 * p, 5 * p); l.fillStyle = 'rgba(255,214,150,.9)'; l.fillRect(x - 1 * p, y - h - 3.6 * p, w + 2 * p, 1.8 * p); g.fillStyle = far('#eef2f6', s); g.fillRect(x - 1.4 * p, y - h - 5.8 * p, w + 2.8 * p, 1.2 * p); }
  block(0.815, 0.2, 44, 32, '#aab2b6', { on: 0.5 }); block(0.845, 0.22, 48, 44, '#dedfda', { on: 0.5, pane: 1.25 });
  const deco = block(0.9, 0.23, 24, 50, '#d3c7ae'); g.fillStyle = far('#d3c7ae', 0.2); g.fillRect(deco.x + deco.W * 0.2, deco.y - deco.H - 8 * deco.p, deco.W * 0.6, 8 * deco.p);          // Medical Arts
  block(0.927, 0.18, 26, 38, '#c4a27c'); const al = block(0.952, 0.21, 16, 66, '#d8cdb4', { cap: 4 }); g.fillStyle = far('#b7ac96', 0.18); g.fillRect(al.x - 1.2 * al.p, al.y - al.H, al.W + 3 * al.p, 2 * al.p);        // Alworth, the tallest for a hundred years
  block(0.975, 0.18, 26, 41, '#8f6353', { cap: 3 }); block(1.0, 0.19, 34, 40, '#9aa6b0', { on: 0.55 }); block(1.035, 0.18, 26, 30, '#a78468'); block(1.06, 0.17, 24, 26, '#cfc5b2', { on: 0.55 });
  { const b = block(1.36, 0.18, 32, 48, '#93604e', { cap: 3 }); g.fillStyle = far('#5e7a72', 0.18); g.beginPath(); g.moveTo(b.x, b.y - b.H); g.lineTo(b.x + b.W * 0.12, b.y - b.H - 6 * b.p); g.lineTo(b.x + b.W * 0.88, b.y - b.H - 6 * b.p); g.lineTo(b.x + b.W, b.y - b.H); g.fill(); }          // Greysolon Plaza
  block(1.4, 0.15, 24, 38, '#d9dbd8', { on: 0.55 });
  { const b = block(1.5, 0.16, 56, 54, '#9db4c4', { on: 0.7 }); g.fillStyle = 'rgba(226,240,250,.28)'; g.fillRect(b.x, b.y - b.H, b.W * 0.36, b.H); block(1.565, 0.15, 44, 34, '#c2b7a4', { on: 0.65 }); block(1.465, 0.13, 40, 26, '#a8927c', { on: 0.6 }); }          // the hospital
  // Along the water: the arena's long pale halls, Canal Park's dark brick, and hotels with rows of gables.
  block(0.505, 0.1, 26, 21, '#d8cfbb', { on: 0.05 }); block(0.53, 0.09, 40, 15, '#d3cab6', { on: 0.3, pane: 1.6 }); block(0.57, 0.07, 74, 12, '#cfc6b3', { on: 0.4, pane: 1.7 }); block(0.645, 0.06, 66, 15, '#d9d8d0', { on: 0.7, pane: 1.9 });
  const gables = (az, w, h, c, roof, n, trim) => { const b = block(az, 0.012, w, h, c, { on: 0.6, pane: 1.15 }), step = b.W / n, y = b.y - b.H; g.fillStyle = far(roof, 0.02); g.fillRect(b.x - 2, y - 3 * b.p, b.W + 4, 3 * b.p); for (let i = 0; i < n; i++) { const x = b.x + (i + 0.5) * step, k = Math.min(step * 0.42, 5 * b.p); g.fillStyle = far(c, 0.02); g.beginPath(); g.moveTo(x - k, y + 1); g.lineTo(x, y - 4.6 * b.p); g.lineTo(x + k, y + 1); g.fill(); g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.moveTo(x - k - 1, y + 1); g.lineTo(x, y - 4.7 * b.p); g.lineTo(x + k + 1, y + 1); g.stroke(); } return b; };
  { const b = block(0.4, 0.045, 58, 17, '#6f3a31', { on: 0.5, pane: 1.2 }); g.fillStyle = far('#5e322b', 0.05); g.fillRect(b.x + b.W * 0.8, b.y - b.H - 12 * b.p, 2.6 * b.p, 12 * b.p); } block(0.468, 0.03, 26, 18, '#8d5a3e', { on: 0.55, pane: 1.2 }); block(0.435, 0.012, 30, 7, '#c8a24a', { on: 0.8 }); block(0.385, 0.012, 22, 8, '#c9c1b0', { on: 0.8 });
  block(0.735, 0.04, 34, 27, '#7c332c', { on: 0.5, pane: 1.15 }); block(0.772, 0.035, 40, 19, '#8a4a3a', { on: 0.5 });
  gables(0.6, 96, 12, '#d9d8d2', '#5d7068', 7, '#f4f7fa'); gables(0.86, 60, 12, '#b98f6c', '#59656c', 4, '#f4f7fa');
  { const p = size(0.04), x = X(1.09), y = Y(1.09, 0.04) + 2, H = 66 * p, q = g.createLinearGradient(x - 3.4 * p, 0, x + 3.4 * p, 0); q.addColorStop(0, '#e4d3b8'); q.addColorStop(0.45, '#d9c5a6'); q.addColorStop(1, '#9c8c78'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 3.5 * p, y); g.lineTo(x - 2.5 * p, y - H); g.lineTo(x + 2.5 * p, y - H); g.lineTo(x + 3.5 * p, y); g.fill(); g.fillStyle = '#a5533f'; for (let i = -2; i <= 2; i++) g.fillRect(x + i * p - 1, y - H + 3, 1.6, 6 * p); glow(x, y - H, 9, 'rgba(255,58,40,1)'); }          // the pale smokestack
  gables(1.115, 118, 13, '#a8583f', '#6b5148', 9, '#c98f72'); gables(1.265, 54, 11, '#c9c4b8', '#5b646b', 4, '#f4f7fa');
  for (let x = X(0.44); x < PX; x += rng.range(7, 26)) { const az = AZ(x); tree(x, Y(az, 0.015) + 4, rng.range(5, 11) * size(0), 0.02, rng.chance(0.3)); if (az > 1.4 && rng.chance(0.06)) block(az, 0.015, rng.range(16, 30), rng.range(8, 11), ['#8a5a49', '#c8c1b2', '#8d949a'][rng.int(0, 2)], { on: 0.6, pane: 1.2 }); }

  // Left of the canal the bay opens behind Park Point: elevators, ore docks and the high bridge.
  const flat = X(CANAL - 0.13), bay = X(0.42), haze = g.createLinearGradient(0, PY - 16 * K, 0, PY); haze.addColorStop(0, 'rgba(186,200,214,0)'); haze.addColorStop(0.5, 'rgba(192,205,218,.85)'); haze.addColorStop(1, 'rgba(206,217,228,1)'); g.fillStyle = haze; g.globalAlpha = 0.9; g.fillRect(0, PY - 16 * K, bay - 30, 16 * K); g.globalAlpha = 1;
  const by = PY - 19;
  const silos = (az, n, r, h, c) => { const p = 0.5, x0 = X(az); for (let i = 0; i < n; i++) { const x = x0 + i * r * 2 * p, w = r * 2 * p, q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, mix(c, '#93a3b4', 0.25)); q.addColorStop(0.35, mix(c, '#ffffff', 0.18)); q.addColorStop(1, mix(c, '#5b6775', 0.55)); g.fillStyle = q; g.fillRect(x, by - h * p, w + 0.6, h * p); } const w = n * r * 2 * p; g.fillStyle = mix(c, '#7c8895', 0.45); g.fillRect(x0 + w * 0.04, by - h * p - 5, w * 0.92, 5); g.fillRect(x0 + w * 0.1, by - h * p - 17, w * 0.13, 17); g.fillStyle = '#eef3f8'; g.fillRect(x0 + w * 0.04, by - h * p - 6, w * 0.92, 1.4); for (let k = 0; k < 6; k++) glow(x0 + w * (0.06 + k * 0.17), by - rng.range(4, h * 0.5), 8, 'rgba(255,214,150,1)'); glow(x0 + w * 0.16, by - h * p - 18, 7, 'rgba(255,58,40,1)'); };
  silos(-0.72, 12, 5.5, 44, '#8f949a'); silos(-0.5, 14, 5.5, 50, '#cfcabd'); silos(-0.2, 9, 6, 58, '#a9a9a6'); silos(0.02, 8, 5, 40, '#d4cec0'); silos(0.24, 7, 5, 34, '#c6c6c2');
  { const x0 = X(-0.4), x1 = X(-0.26), top = by - 14, h = (x1 - x0) * 0.16, xm = (x0 + x1) / 2; g.strokeStyle = '#74828f'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 60, top + 14); g.quadraticCurveTo(xm, top - 12, x1 + 60, top + 14); g.stroke(); g.lineWidth = 2.6; const a = xm - h * 1.5, b = xm + h * 1.5; g.beginPath(); g.moveTo(a, top + 2); g.quadraticCurveTo(xm, top - h * 1.35, b, top + 2); g.stroke(); g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 14; i++) { const t = i / 14, x = a + (b - a) * t; g.moveTo(x, top); g.lineTo(x, top + 2 - 2 * t * (1 - t) * h * 1.37); } g.stroke(); g.lineWidth = 2.4; g.beginPath(); for (let x = x0 - 40; x < x1 + 60; x += 34) { g.moveTo(x, top + 8); g.lineTo(x, by + 6); } g.stroke(); for (let x = x0 - 40; x < x1 + 60; x += 26) glow(x, top - 2, 7, 'rgba(255,214,150,1)'); }          // Blatnik Bridge
  { const x0 = X(0.12), w = 90, h = 13; g.fillStyle = '#6b5a55'; g.fillRect(x0, by - h, w, 5); g.lineWidth = 1.4; g.strokeStyle = '#6b5a55'; g.beginPath(); for (let x = x0; x <= x0 + w; x += 7) { g.moveTo(x, by); g.lineTo(x, by - h); if (x < x0 + w - 6) { g.moveTo(x, by); g.lineTo(x + 7, by - h); } } g.stroke(); for (let k = 0; k < 6; k++) glow(x0 + 10 + k * 15, by - h - 3, 6, 'rgba(255,206,136,1)'); }          // ore dock
  // Park Point: seven miles of sand, pines and small houses.
  g.fillStyle = '#dbe4ec'; g.beginPath(); g.moveTo(0, PY); for (let x = 0; x <= flat; x += 8) g.lineTo(x, PY - 9 - 2.5 * Math.sin(x * 0.011) - 1.6 * Math.sin(x * 0.037)); g.lineTo(flat, PY); g.fill();
  for (let x = 2; x < flat - 30; x += rng.range(3, 14)) { const near = 0.55 + 0.45 * x / flat; if (rng.chance(0.13 + 0.2 * (x / flat) ** 3)) house(x, PY - 8, 3 * near, 0.05); else if (rng.chance(0.85)) tree(x, PY - 6, rng.range(16, 40) * near, 0.08, rng.chance(0.42)); }
  // Ice and boulders thrown up on the shore.
  for (let i = 0; i < 2600; i++) { const x = rng.next() * PX, wall = x > X(0.6), h = rng.range(2, wall ? 11 : 6); g.fillStyle = rng.chance(wall ? 0.5 : 0.15) ? ['#5f5a58', '#6d6a6a', '#544f50'][i % 3] : rng.chance(0.5) ? '#f2f6fa' : '#cdd9e4'; g.beginPath(); g.moveTo(x - h, PY); g.lineTo(x - h * 0.3, PY - h); g.lineTo(x + h * 0.7, PY - h * 0.7); g.lineTo(x + h, PY); g.fill(); }
  // Fade both ends into the plain hills behind.
  for (const c of [g, l]) { c.globalCompositeOperation = 'destination-out'; for (const [a, b] of [[0, 420], [PX, PX - 700]]) { const q = c.createLinearGradient(a, 0, b, 0); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(Math.min(a, b), 0, Math.abs(a - b), PY); } }
  return [cv, lc];
}

// The Aerial Lift Bridge, seen square on from the lake. Units are metres, 12.4 pixels each.
const SPAN_W = 164, SPAN_H = 80, LAMPS = [-46, -33, -21, 5, 20, 34, 47];
export function paintBridge() {
  const [cv, g] = canvas(2048, 1000), [lc, l] = canvas(1024, 500), P = 2048 / SPAN_W, X = x => 1024 + x * P, Y = y => 990 - y * P; l.scale(0.5, 0.5);
  const half = 58.8, low = 52.4;
  const steel = (dx, dy, tone, lit) => {
    const bar = (a, b, c, d, w) => { g.strokeStyle = tone; g.lineWidth = w * P; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy)); g.lineTo(X(c + dx), Y(d + dy)); g.stroke(); if (lit && w > 0.4) { g.strokeStyle = lit; g.lineWidth = w * P * 0.3; g.beginPath(); g.moveTo(X(a + dx) - w * P * 0.28, Y(b + dy) - w * P * 0.28); g.lineTo(X(c + dx) - w * P * 0.28, Y(d + dy) - w * P * 0.28); g.stroke(); } };
    // Main span: a flat bottom chord, a bowed top chord, and big triangles between them.
    const n = 12, xs = Array.from({ length: n + 1 }, (_, i) => -half + 2 * half * i / n), top = xs.map(x => low + 10.4 + 7 * (1 - (x / half) ** 2)), wide = 11.6;
    for (let i = 0; i <= n; i++) { bar(xs[i], low, xs[i], top[i], 0.42); if (i === n) break; bar(xs[i], low, xs[i + 1], low, 0.95); bar(xs[i], top[i], xs[i + 1], top[i + 1], 1.05); bar(xs[i], i % 2 ? top[i] : low, xs[i + 1], i % 2 ? low : top[i + 1], 0.68); }
    for (const s of [-1, 1]) {
      // The chord runs on over the tower and drops to its outer corner. The outer leg leans; the inner one is plumb.
      const out = y => s * (half + wide + 4.6 * (1 - y / 54)), H = low + 1.6, tiers = 3; bar(s * half, top[0], out(H), H, 1.05); bar(s * half, low, out(H), H, 0.8); bar(s * (half + wide * 0.5), low + 0.8, s * (half + wide * 0.5), (top[0] + H) / 2, 0.42); bar(s * half, low, s * (half + wide * 0.5), (top[0] + H) / 2, 0.42);
      bar(s * half, 1, s * half, top[0] + 1, 1.25); bar(s * (half + 2.7), 1, s * (half + 2.7), H, 0.8); bar(out(0), 1, out(H), H, 1.15); bar(s * half, top[0], s * half, top[0] + 6.5, 0.22);
      for (let i = 0; i < tiers; i++) { const a = 3 + (H - 3) * i / tiers, b = 3 + (H - 3) * (i + 1) / tiers, m = (a + b) / 2, inn = s * (half + 2.7), mid = y => (inn + out(y)) / 2; bar(inn, a, out(a), a, 0.7); bar(inn, a, out(m), m, 0.45); bar(out(a), a, inn, m, 0.45); bar(inn, m, out(b), b, 0.45); bar(out(m), m, inn, b, 0.45); bar(inn, m, out(m), m, 0.32); bar(mid(a), a, inn, (a + m) / 2, 0.25); bar(mid(a), a, out((a + m) / 2), (a + m) / 2, 0.25); }
      for (let y = 4; y < H; y += 2.6) bar(s * half, y, s * (half + 2.7), y + 1.3, 0.22);
    }
  };
  g.lineCap = 'round'; steel(1.7, 0.7, '#5b6772');
  for (const s of [-1, 1]) { g.fillStyle = '#6a747d'; g.fillRect(X(s * (half + 1.35)) - 1.2 * P, Y(50), 2.4 * P, 11 * P); }     // counterweights ride high while the span is down
  steel(0, 0, '#8b969f', '#d3dae0');
  // The lift span, down at the road.
  const span = (dx, dy, tone, lit) => { const bar = (a, b, c, d, w) => { g.strokeStyle = tone; g.lineWidth = w * P; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy)); g.lineTo(X(c + dx), Y(d + dy)); g.stroke(); if (lit) { g.strokeStyle = lit; g.lineWidth = w * P * 0.28; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy) - w * P * 0.3); g.lineTo(X(c + dx), Y(d + dy) - w * P * 0.3); g.stroke(); } }, n = 16, w = half - 1.4, h = t => 4.4 + 8.4 * (1 - t * t); for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = -w + 2 * w * (i + 1) / n, ha = 5 + h(Math.abs(a) / w), hb = 5 + h(Math.abs(b) / w); bar(a, ha, b, hb, 0.75); bar(a, 5, a, ha, 0.3); bar(a, i % 2 ? ha : 5, b, i % 2 ? 5 : hb, 0.45); } bar(w, 5, w, 5 + h(1), 0.5); bar(-w, 5, w, 5, 1.5); };
  span(1.2, 0.5, '#5b6772'); span(0, 0, '#828e98', '#c9d1d7');
  g.fillStyle = '#4b5560'; g.fillRect(X(-half), Y(4.6), 2 * half * P, 0.7 * P);
  // The operator's house hangs in the middle of the truss, a band of windows under a small cupola.
  g.fillStyle = '#c3c9cc'; g.fillRect(X(-4.6), Y(13.6), 9.2 * P, 4.4 * P); g.fillStyle = '#2f3b47'; g.fillRect(X(-4.3), Y(12.9), 8.6 * P, 1.9 * P); g.fillStyle = '#c3c9cc'; for (let i = 1; i < 6; i++) g.fillRect(X(-4.3 + i * 1.43) - 1, Y(12.9), 2, 1.9 * P); g.fillStyle = '#eef2f5'; g.fillRect(X(-5), Y(14.3), 10 * P, 0.7 * P); g.fillStyle = '#b4bbc0'; g.fillRect(X(-1.5), Y(18), 3 * P, 3.8 * P); g.fillStyle = '#e9edf0'; g.beginPath(); g.moveTo(X(-1.9), Y(18)); g.quadraticCurveTo(X(0), Y(20.6), X(1.9), Y(18)); g.fill();
  // Concrete feet, and the road coming in on both sides
  for (const s of [-1, 1]) { g.fillStyle = '#aab2b8'; g.fillRect(X(s * (half + 8)) - 9.6 * P, Y(3.4), 19.2 * P, 5 * P); g.fillStyle = '#edf2f6'; g.fillRect(X(s * (half + 8)) - 9.6 * P, Y(3.7), 19.2 * P, 0.5 * P); g.fillStyle = '#8f989f'; g.fillRect(s > 0 ? X(half + 17) : 0, Y(5), X(-half - 17), 6 * P); }
  // After dark floodlights turn all of the steel amber. The picture of the steel is dyed, so bars in
  // front stay brighter than bars behind. The lamps at the feet are strongest, and concrete stays dark.
  l.drawImage(cv, 0, 0); l.globalCompositeOperation = 'multiply'; const q = l.createLinearGradient(0, Y(72), 0, Y(0)); [[0, '#ee8526'], [0.35, '#f68d2a'], [0.8, '#ff9c34'], [0.94, '#ffa53c'], [0.955, '#4a3216'], [1, '#2a1c0e']].forEach(([a, c]) => q.addColorStop(a, c)); l.fillStyle = q; l.fillRect(0, 0, 2048, 1000);
  l.globalCompositeOperation = 'destination-in'; l.drawImage(cv, 0, 0); l.globalCompositeOperation = 'lighter';
  const bulb = (x, y, r, c) => { const k = l.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * P); k.addColorStop(0, c); k.addColorStop(0.16, c); k.addColorStop(0.3, c.replace(/[\d.]+\)$/, '.34)')); k.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); l.fillStyle = k; l.fillRect(X(x) - r * P, Y(y) - r * P, 2 * r * P, 2 * r * P); };
  for (const s of [-1, 1]) { const k = l.createRadialGradient(X(s * (half + 6)), Y(6), 0, X(s * (half + 6)), Y(6), 17 * P); k.addColorStop(0, 'rgba(255,150,50,.3)'); k.addColorStop(1, 'rgba(255,150,50,0)'); l.fillStyle = k; l.fillRect(X(s * (half + 6)) - 17 * P, Y(23), 34 * P, 34 * P); }          // light in the cold air around the feet
  for (const x of LAMPS) bulb(x, 9.4, 3.4, 'rgba(255,214,140,1)');                                                                                          // street lamps on the road deck
  for (let i = 0; i < 4; i++) bulb(-3 + i * 2, 12, 1.2, 'rgba(255,226,170,.8)'); bulb(0, 20.6, 1.6, 'rgba(255,70,44,1)');                                   // the operator is in
  bulb(-half - 8, 5, 2.6, 'rgba(70,255,150,1)'); bulb(half + 5, 5, 4.4, 'rgba(255,240,206,1)'); bulb(half + 10, 4.4, 5, 'rgba(255,222,160,1)'); for (const s of [-1, 1]) bulb(s * half, 70, 2.4, 'rgba(255,58,40,1)');
  return [cv, lc];
}

// What the lit bridge lays on the ice: a wide amber glow, with a long streak under each tower and lamp.
// It runs from the bridge, at the top of the picture, toward the angler.
function paintIceGlow() {
  const [cv, g] = canvas(512, 256), rng = makeRng(1930), X = x => 256 + x * 2.6, streak = (x, w, len, c, a) => { g.save(); g.translate(X(x), 0); g.scale(w * 2.6, len * 256); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.5, `rgba(${c},${a * 0.42})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-1, 0, 2, 1); g.restore(); };
  g.globalCompositeOperation = 'lighter'; streak(0, 95, 1, '255,104,16', 0.5); for (const s of [-1, 1]) { streak(s * 64, 24, 1, '255,108,20', 0.8); streak(s * 60, 7, 1, '255,136,40', 0.55); } for (const x of LAMPS) streak(x, 3.4, 0.9, '255,150,56', 0.6); streak(64, 5, 0.9, '255,190,110', 0.5); streak(-67, 3, 0.5, '70,255,150', 0.4);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 150; i++) { const y = rng.next() ** 0.8 * 256; g.fillStyle = `rgba(0,0,0,${rng.range(0.06, 0.32).toFixed(2)})`; g.fillRect(rng.range(-60, 460), y, rng.range(40, 190), 1 + y * 0.018); }          // drifts and cracks break it up
  return cv;
}

// Everything that stands in front of the hill. `o` carries the scene's own helpers.
export function buildDuluth({ group, tex, backdropMat, lights, atmo, addGlow }) {
  const arc = () => { const geo = new THREE.CylinderGeometry(R, R, TALL, 72, 1, true, Math.PI - TO, TO - FROM), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); return geo; };
  { const [cv, lc] = paintTown(), geo = arc(), m = new THREE.Mesh(geo, backdropMat(tex(cv), 1, 0.2)); m.position.y = TALL / 2 - 1.5; m.renderOrder = -8.9; group.add(m); lights(geo, lc, m); }
  const canal = new THREE.Group(); canal.rotation.y = -CANAL; group.add(canal); canal.updateMatrixWorld();
  { const D = 400, [cv, lc] = paintBridge(), geo = new THREE.PlaneGeometry(SPAN_W, SPAN_H), m = new THREE.Mesh(geo, backdropMat(tex(cv), 1, 0.3)); m.position.set(Math.sin(CANAL) * D, SPAN_H / 2 - 1.2, -Math.cos(CANAL) * D); m.rotation.y = -CANAL; m.renderOrder = -8; group.add(m); lights(geo, lc, m);
    // A reflection points at whoever sees it, so the glow narrows toward the angler and stops short of the hole.
    const p = [], uv = [], ix = [], n = 24; for (let i = 0; i <= n; i++) { const t = i / n, d = 1 / ((1 - t) / (D - 3) + t / 11); for (const e of [-1, 1]) { p.push(e * 98 * d / D, 0.5 - 0.28 * t - m.position.y, D - d); uv.push((e + 1) / 2, 1 - t); } if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const ice = new THREE.BufferGeometry(); ice.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ice.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ice.setIndex(ix); lights(ice, paintIceGlow(), { position: m.position, rotation: m.rotation, renderOrder: -7.99 }).userData.night = true;
    for (const e of [-1, 0, 1]) addGlow(group, Math.sin(CANAL) * (D + 2) + e * 56 * Math.cos(CANAL), e ? 26 : 48, -Math.cos(CANAL) * (D + 2) + e * 56 * Math.sin(CANAL), 190, '#46280c').userData.night = true; }
  // Two concrete piers run out from the bridge toward you, with a light on the end of each.
  const mat = (color, more) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...more })), wall = mat('#a89f90'), snow = mat('#eef3f8'), white = mat('#f1f0ea'), red = mat('#c0271d'), black = mat('#262b31'), glass = mat('#5b6a70');
  const put = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; canal.add(o); return o; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
  const near = 150, far = 396, X = 51;
  for (const s of [-1, 1]) { put(box(7, 3, far - near), wall, s * X, 1.4, -(near + far) / 2); put(box(7.3, 0.35, far - near), snow, s * X, 3.05, -(near + far) / 2); put(box(0.5, 1, far - near), wall, s * (X - 3.2), 3.6, -(near + far) / 2); for (let z = near + 14; z < far; z += 26) { put(tube(0.1, 0.13, 5, 6), black, s * X, 5.6, -z); addGlow(canal, s * X, 8.2, -z, 3.4, '#ffd79a'); } }
  // Each pier ends in a wide footing with sloped sides.
  for (const s of [-1, 1]) { const f = put(new THREE.CylinderGeometry(7.6, 9.6, 4.6, 8).rotateY(Math.PI / 8), wall, s * X, 2, -near - 6); f.scale.z = 1.5; const c = put(new THREE.CylinderGeometry(7.3, 7.6, 0.4, 8).rotateY(Math.PI / 8), snow, s * X, 4.4, -near - 6); c.scale.z = 1.5; }
  // South breakwater outer light: a white brick fog-signal house with a square tower.
  // The house runs back along the pier under a red gable roof. The tower stands at the lake end.
  { const x = -X, z = -near - 1, y = 4.4, L = 13, w = 6, gable = new THREE.Shape([[-w / 2 - 0.5, 0], [w / 2 + 0.5, 0], [0, 3.1]].map(q => new THREE.Vector2(...q)));
    put(box(w, 3.8, L), white, x, y + 1.9, z - 2 - L / 2); put(new THREE.ExtrudeGeometry(gable, { depth: L + 0.8, bevelEnabled: false }), red, x, y + 3.75, z - 2.4 - L); for (let i = 0; i < 4; i++) put(box(0.12, 1.5, 0.9), black, x + w / 2 + 0.03, y + 2.2, z - 4 - i * 3); put(box(0.9, 1.4, 0.9), red, x, y + 7, z - 11);
    put(box(3.6, 7.6, 3.6), white, x, y + 3.8, z); put(box(4.8, 0.3, 4.8), black, x, y + 7.7, z); put(tube(1.25, 1.25, 1.9, 8), glass, x, y + 8.8, z); for (let i = 0; i < 8; i++) put(box(0.1, 1.9, 0.1), black, x + 1.27 * Math.cos(i * 0.785), y + 8.8, z + 1.27 * Math.sin(i * 0.785)); put(tube(0.15, 1.75, 1.5, 8), red, x, y + 10.4, z); put(tube(0.05, 0.05, 1.2, 5), black, x, y + 11.6, z); for (const k of [-1, 1]) { put(box(4.8, 0.08, 0.08), black, x, y + 8.6, z + k * 2.35); put(box(0.08, 0.08, 4.8), black, x + k * 2.35, y + 8.6, z); }
    put(box(0.8, 1.4, 0.1), black, x, y + 5.4, z + 1.83); put(box(0.9, 1.7, 0.1), black, x, y + 1.3, z + 1.83); put(tube(0.12, 0.25, 9, 4), black, x + 2.6, y + 8.3, z - 3); addGlow(canal, x, y + 8.8, z + 2, 11, '#12e060'); }
  // North pier light: a round white iron tower with a black lantern.
  { const x = X, z = -near - 3, y = 4.4; put(tube(2.1, 2.2, 0.7), black, x, y + 0.3, z); put(tube(1.4, 1.95, 6.8), white, x, y + 3.9, z); put(tube(1.75, 1.45, 0.9), black, x, y + 7.6, z); put(tube(2.4, 2.4, 0.25), black, x, y + 8.1, z); put(tube(1.15, 1.15, 1.9, 10), glass, x, y + 9.2, z); for (let i = 0; i < 10; i++) { const a = i * 0.628; put(box(0.1, 1.9, 0.1), black, x + 1.17 * Math.cos(a), y + 9.2, z + 1.17 * Math.sin(a)); put(box(0.07, 1, 0.07), black, x + 2.3 * Math.cos(a), y + 8.7, z + 2.3 * Math.sin(a)); } put(new THREE.TorusGeometry(2.3, 0.05, 4, 20).rotateX(Math.PI / 2), black, x, y + 9.2, z); put(tube(0.2, 1.65, 1.4, 10), black, x, y + 10.8, z); put(new THREE.SphereGeometry(0.32, 8, 6), black, x, y + 11.7, z); for (const h of [2.2, 5]) put(box(0.6, 1.1, 0.12), black, x, y + h, z + 1.8); addGlow(canal, x, y + 9.2, z + 1.6, 11, '#ff2a18'); }
  // South breakwater inner light: a black iron frame around a stair tube, back by the bridge.
  { const x = -X - 1, z = -330, H = 17.5, y = 3.2; put(tube(0.75, 0.75, H, 10), black, x, y + H / 2, z); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = put(tube(0.17, 0.22, H + 0.4, 6), black, x + a * 1.9, y + H / 2, z + b * 1.9); q.rotation.set(-b * 0.1, 0, a * 0.1); } for (let i = 0; i < 4; i++) { const w = 5.2 - i * 1.05; put(box(w, 0.2, w), black, x, y + 1 + i * 4.6, z); } put(tube(1.5, 1.5, 2.2, 10), white, x, y + H + 1.3, z); put(tube(0.1, 1.8, 1.3, 10), black, x, y + H + 3, z); addGlow(canal, x, y + H + 1.4, z + 2, 8, '#ffe9c0'); }
  return canal;
}
