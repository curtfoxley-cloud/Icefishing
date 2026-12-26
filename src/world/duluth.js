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
const FROM = -1.12, TO = 1.72, R = 900, TALL = 176, PX = 6144, K = PX / ((TO - FROM) * R), PY = Math.round(TALL * K);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => x * x * (3 - 2 * x);

// Height of the skyline in metres on the backdrop, for any bearing.
export function crest(az) {
  const e = smooth(clamp((1.62 - Math.abs(az - 0.42)) / 1.25)), end = clamp((2.05 - az) / 0.2) * clamp((az + 1.75) / 0.25);
  return end * (9 + 80 * e + e * (5 * Math.sin(az * 5.1 + 1) + 2.6 * Math.sin(az * 13 + 2) + 1.2 * Math.sin(az * 31)));
}

const mix = (a, b, t) => { const p = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()})`; };

export function paintTown() {
  const [cv, g] = canvas(PX, PY), [lc, l] = canvas(PX / 2, PY / 2), rng = makeRng(1905); l.scale(0.5, 0.5);
  const X = az => (az - FROM) * R * K, AZ = x => x / (R * K) + FROM;
  // s runs 0 at the shore to 1 at the top of the hill.
  const dist = s => 820 + s * 1500, Y = (az, s) => PY - 5 - crest(az) * (0.03 + 0.97 * Math.pow(s, 0.8)) * K, size = s => R / dist(s) * K;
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
    const w = rng.range(7, 11) * p, h = rng.range(4.6, 6.4) * p, k = rng.range(2.6, 4) * p, c = far(['#b9b4a8', '#8c9299', '#a88f78', '#7f5a4d', '#d5d6d2', '#6d7f8a', '#9aa28c', '#c7b48f'][rng.int(0, 7)], s), side = rng.chance(0.55);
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
  const town = az => clamp((az + 0.62) / 0.25) * clamp((1.62 - az) / 0.5), low = az => az < CANAL - 0.02 ? 0.34 : 0.0;
  const slope = (s, top, bottom) => { g.fillStyle = top; g.beginPath(); g.moveTo(0, PY); for (let x = 0; x <= PX; x += 8) g.lineTo(x, Y(AZ(x), s)); g.lineTo(PX, PY); g.fill(); };
  slope(1, far('#77818a', 1)); for (let i = 0; i < 2600; i++) { const x = rng.next() * PX; tree(x, Y(AZ(x), 1) + rng.range(1, 9), rng.range(9, 19), 1, rng.chance(0.3)); }
  // The antenna farm stands on the ridge over downtown.
  for (const [az, h, wide] of [[0.33, 74], [0.39, 128], [0.44, 92, 1], [0.485, 150], [0.55, 108], [0.585, 66, 1], [0.64, 138], [0.7, 84]]) {
    const x = X(az), y = Y(az, 1) + 4, H = h * size(1.05), w = wide ? 5 : 1.4; for (let i = 0; i < 8; i++) { g.strokeStyle = i % 2 ? '#c9ced4' : '#a4574c'; g.lineWidth = wide ? 1.3 : 2.4; const a = i / 8, b = (i + 1) / 8; g.beginPath(); if (wide) for (const k of [-1, 1]) { g.moveTo(x + k * w * (1 - a), y - H * a); g.lineTo(x + k * w * (1 - b), y - H * b); g.moveTo(x + k * w * (1 - a), y - H * a); g.lineTo(x - k * w * (1 - b), y - H * b); } else { g.moveTo(x, y - H * a); g.lineTo(x, y - H * b); } g.stroke(); }
    if (!wide) { g.strokeStyle = 'rgba(96,108,122,.35)'; g.lineWidth = 0.8; for (const k of [-1, 1]) for (const t of [0.5, 0.92]) { g.beginPath(); g.moveTo(x, y - H * t); g.lineTo(x + k * H * 0.36, y); g.stroke(); } }
    for (const t of [1, 0.66, 0.33]) glow(x, y - H * t, 9, 'rgba(255,58,40,1)');
  }
  // Enger Tower: five storeys of blue stone, eight sides, a green lamp on top.
  { const az = 0.02, x = X(az), y = Y(az, 1) + 3, w = 10, h = 36; g.fillStyle = '#6b7480'; g.fillRect(x - w, y - h, w * 2, h); g.fillStyle = '#848e99'; g.fillRect(x - w, y - h, w * 0.8, h); g.fillStyle = '#535c68'; g.fillRect(x + w * 0.45, y - h, w * 0.55, h); g.fillStyle = '#2f3945'; for (let j = 0; j < 5; j++) for (const k of [-0.62, 0.02, 0.6]) g.fillRect(x + k * w - 1.5, y - h + 4 + j * 6.6, 3, 4); g.fillStyle = '#79838e'; g.fillRect(x - w - 1.5, y - h - 2, w * 2 + 3, 3); g.fillRect(x - 2.5, y - h - 7, 5, 6); glow(x, y - h - 7, 26, 'rgba(70,255,120,1)'); }

  // Streets step down the hill. Each step paints its snow, then its trees and houses.
  const rows = 30;
  for (let r = 0; r < rows; r++) {
    const s = 1 - (r + 1) / (rows + 1), p = size(s);
    const q = g.createLinearGradient(0, PY - 90 * K, 0, PY); q.addColorStop(0, far('#a7b0b9', s)); q.addColorStop(1, far('#c3ccd5', s)); slope(s, q);
    for (let x = rng.range(0, 8); x < PX; x += rng.range(5, 15) * (0.6 + p * 0.22)) {
      const az = AZ(x), t = town(az), y = Y(az, s) + rng.range(0, 5); if (s < low(az)) continue;
      const ave = Math.abs((((az + 0.018 * Math.sin(s * 5)) * 15) % 1 + 1) % 1 - 0.5) < 0.07 && t > 0.6;                    // avenues run straight up, clear and white
      if (ave) { g.fillStyle = far('#f1f5f9', s * 0.6); g.fillRect(x - 5, y - 2, 11, 22); if (rng.chance(0.5)) { l.fillStyle = 'rgba(255,206,136,.95)'; l.fillRect(x, y - 5 * p * 0.6, 2.4, 2.4); } continue; }
      if (rng.chance(t * (0.62 - s * 0.38))) house(x, y, p, s); else tree(x, y + 2, rng.range(6, 12) * p, s, rng.chance(t > 0.5 ? 0.14 : 0.4));
    }
  }

  // Downtown, back to front. Heights are the real ones, in metres.
  const clock = (az, s) => {                                    // Old Central High School: brownstone, with a clock tower
    block(az - 0.035, s, 66, 20, '#8a5f4e', { on: 0.15, pane: 1.3 }); const b = block(az, s, 9, 52, '#8a5f4e', { blank: true, deep: 6 }), cx = b.x + b.W / 2, ty = b.y - b.H;
    g.fillStyle = '#6d5a58'; g.beginPath(); g.moveTo(b.x - 2, ty); g.lineTo(cx, ty - 18 * b.p); g.lineTo(b.x + b.W + 3, ty); g.fill(); g.fillStyle = '#f0ead8'; g.beginPath(); g.arc(cx, ty + 6 * b.p, 3 * b.p, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, ty + 4 * b.p); g.lineTo(cx, ty + 6 * b.p); g.lineTo(cx + 1.4 * b.p, ty + 6.6 * b.p); g.stroke(); glow(cx, ty + 6 * b.p, 5 * b.p, 'rgba(255,236,190,1)');
  };
  clock(0.6, 0.42);
  for (const [az, s, w, h, c] of [[0.5, 0.36, 26, 40, '#b3aa9c'], [0.72, 0.34, 34, 42, '#a08a78'], [0.8, 0.36, 30, 40, '#b9b6ae'], [0.44, 0.34, 40, 24, '#c9c4b6'], [0.415, 0.3, 34, 22, '#cdc8bb'], [0.66, 0.33, 24, 34, '#8f8578']]) block(az, s, w, h, c);
  for (let i = 0; i < 46; i++) block(0.4 + rng.next() * 0.55, 0.3 - i / 46 * 0.16, rng.range(14, 34), rng.range(9, 22), ['#8c5f50', '#a59a8a', '#7e868e', '#b7ab96', '#93705c', '#c4c4be'][i % 6]);
  // The round hotel, with its restaurant on top
  { const s = 0.2, p = size(s), x = X(0.425), y = Y(0.425, s) + 2, w = 25 * p, h = 48 * p, q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, far('#c9c4b9', s)); q.addColorStop(0.4, far('#d9d5ca', s)); q.addColorStop(1, far('#7d7c7b', s)); g.fillStyle = q; g.fillRect(x, y - h, w, h); panes(x, y - h + 3, w, h - 4 * p, p * 0.92, 0.45); g.fillStyle = far('#5d6670', s); g.fillRect(x - 2 * p, y - h - 5 * p, w + 4 * p, 5 * p); l.fillStyle = 'rgba(255,214,150,.9)'; l.fillRect(x - 1.5 * p, y - h - 3.6 * p, w + 3 * p, 1.8 * p); g.fillStyle = far('#eef2f6', s); g.fillRect(x - 2 * p, y - h - 5.8 * p, w + 4 * p, 1.2 * p); }
  const deco = block(0.492, 0.2, 24, 50, '#c8beaa'); g.fillStyle = far('#c8beaa', 0.2); g.fillRect(deco.x + deco.W * 0.2, deco.y - deco.H - 8 * deco.p, deco.W * 0.6, 8 * deco.p);          // Medical Arts
  const al = block(0.545, 0.18, 16, 75, '#d8d0bd', { cap: 4 }); g.fillStyle = far('#b7ac96', 0.18); g.fillRect(al.x - 1.2 * al.p, al.y - al.H, al.W + 3 * al.p, 2 * al.p);        // Alworth, the tallest for a hundred years
  block(0.57, 0.15, 26, 41, '#8f6353', { cap: 3 }); block(0.522, 0.16, 28, 49, '#6f7d8a', { on: 0.55 }); block(0.605, 0.17, 26, 49, '#a7a296'); block(0.64, 0.13, 24, 48, '#bcb4a5', { on: 0.55 });
  { const b = block(0.69, 0.18, 34, 52, '#93604e', { cap: 3 }); g.fillStyle = far('#5e7a72', 0.18); g.beginPath(); g.moveTo(b.x, b.y - b.H); g.lineTo(b.x + b.W * 0.12, b.y - b.H - 6 * b.p); g.lineTo(b.x + b.W * 0.88, b.y - b.H - 6 * b.p); g.lineTo(b.x + b.W, b.y - b.H); g.fill(); }          // Greysolon Plaza
  block(0.735, 0.15, 24, 42, '#9aa7b1', { on: 0.55 });
  { const b = block(0.83, 0.16, 62, 62, '#9db4c4', { on: 0.7 }); g.fillStyle = 'rgba(226,240,250,.28)'; g.fillRect(b.x, b.y - b.H, b.W * 0.36, b.H); block(0.905, 0.15, 44, 34, '#c2b7a4', { on: 0.65 }); block(0.795, 0.13, 40, 28, '#a8927c', { on: 0.6 }); }          // the hospital
  // Along the water: Canal Park's brick warehouses, the old brewery, then the big lakeshore houses.
  for (let i = 0, az = CANAL + 0.085; az < 0.66; i++) { const w = rng.range(20, 44); block(az, 0.02, w, rng.range(9, 19), ['#8a4f3f', '#96604c', '#7d4a3e', '#b9ab95', '#8f5a48'][i % 5], { on: 0.6, pane: 1.15 }); az += (w + rng.range(1, 9)) / dist(0.02); }
  { const b = block(0.97, 0.03, 70, 17, '#87503f', { on: 0.55, pane: 1.2 }); g.fillStyle = far('#7b4638', 0.03); g.fillRect(b.x + b.W * 0.62, b.y - 46 * b.p, 3.4 * b.p, 46 * b.p); }
  for (let x = X(0.68); x < PX; x += rng.range(5, 13)) { const az = AZ(x); tree(x, Y(az, 0.015) + 4, rng.range(9, 15) * size(0), 0.02, rng.chance(0.25 + 0.4 * clamp(az - 0.9))); if (rng.chance(0.035)) block(az, 0.015, rng.range(16, 30), rng.range(8, 11), ['#8a5a49', '#c8c1b2', '#8d949a'][rng.int(0, 2)], { on: 0.6, pane: 1.2 }); }

  // Left of the canal the bay opens behind Park Point: elevators, ore docks and the high bridge.
  const flat = X(CANAL - 0.02), haze = g.createLinearGradient(0, PY - 34 * K * 0.9, 0, PY); haze.addColorStop(0, 'rgba(186,200,214,0)'); haze.addColorStop(0.5, 'rgba(192,205,218,.85)'); haze.addColorStop(1, 'rgba(206,217,228,1)'); g.fillStyle = haze; g.fillRect(0, PY - 34 * K, flat, 34 * K);
  const by = PY - 13;
  const silos = (az, n, r, h, c) => { const p = 0.98, x0 = X(az); for (let i = 0; i < n; i++) { const x = x0 + i * r * 2 * p, w = r * 2 * p, q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, mix(c, '#93a3b4', 0.25)); q.addColorStop(0.35, mix(c, '#ffffff', 0.18)); q.addColorStop(1, mix(c, '#5b6775', 0.55)); g.fillStyle = q; g.fillRect(x, by - h * p, w + 0.6, h * p); } const w = n * r * 2 * p; g.fillStyle = mix(c, '#7c8895', 0.45); g.fillRect(x0 + w * 0.04, by - h * p - 9, w * 0.92, 9); g.fillRect(x0 + w * 0.1, by - h * p - 34, w * 0.13, 34); g.fillStyle = '#eef3f8'; g.fillRect(x0 + w * 0.04, by - h * p - 10.5, w * 0.92, 2); for (let k = 0; k < 6; k++) glow(x0 + w * (0.06 + k * 0.17), by - rng.range(4, h * 0.5), 8, 'rgba(255,214,150,1)'); glow(x0 + w * 0.16, by - h * p - 36, 9, 'rgba(255,58,40,1)'); };
  silos(-0.56, 14, 5.5, 50, '#cfcabd'); silos(-0.27, 10, 6, 58, '#c6c6c2'); silos(-0.13, 8, 5, 44, '#d4cec0');
  { const x0 = X(-0.98), x1 = X(-0.66), top = by - 30, h = (x1 - x0) * 0.16, xm = (x0 + x1) / 2; g.strokeStyle = '#74828f'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 60, top + 14); g.quadraticCurveTo(xm, top - 12, x1 + 60, top + 14); g.stroke(); g.lineWidth = 2.6; const a = xm - h * 1.5, b = xm + h * 1.5; g.beginPath(); g.moveTo(a, top + 2); g.quadraticCurveTo(xm, top - h * 1.35, b, top + 2); g.stroke(); g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 14; i++) { const t = i / 14, x = a + (b - a) * t; g.moveTo(x, top); g.lineTo(x, top + 2 - 2 * t * (1 - t) * h * 1.37); } g.stroke(); g.lineWidth = 2.4; g.beginPath(); for (let x = x0 - 40; x < x1 + 60; x += 34) { g.moveTo(x, top + 8); g.lineTo(x, by + 6); } g.stroke(); for (let x = x0 - 40; x < x1 + 60; x += 26) glow(x, top - 2, 7, 'rgba(255,214,150,1)'); }          // Blatnik Bridge
  { const x0 = X(0.0), w = 150, h = 25; g.fillStyle = '#6b5a55'; g.fillRect(x0, by - h, w, 5); g.lineWidth = 1.4; g.strokeStyle = '#6b5a55'; g.beginPath(); for (let x = x0; x <= x0 + w; x += 7) { g.moveTo(x, by); g.lineTo(x, by - h); if (x < x0 + w - 6) { g.moveTo(x, by); g.lineTo(x + 7, by - h); } } g.stroke(); for (let k = 0; k < 6; k++) glow(x0 + 10 + k * 26, by - h - 3, 8, 'rgba(255,206,136,1)'); }          // ore dock
  // Park Point: seven miles of sand, pines and small houses.
  g.fillStyle = '#dbe4ec'; g.beginPath(); g.moveTo(0, PY); for (let x = 0; x <= flat; x += 8) g.lineTo(x, PY - 9 - 2.5 * Math.sin(x * 0.011) - 1.6 * Math.sin(x * 0.037)); g.lineTo(flat, PY); g.fill();
  for (let x = 2; x < flat - 30; x += rng.range(3, 14)) { const near = 0.55 + 0.45 * x / flat; if (rng.chance(0.13 + 0.2 * (x / flat) ** 3)) house(x, PY - 8, 2.6 * near, 0.05); else if (rng.chance(0.72)) tree(x, PY - 6, rng.range(12, 28) * near, 0.08, rng.chance(0.62)); }
  // Ice and boulders thrown up on the shore.
  for (let i = 0; i < 1500; i++) { const x = rng.next() * PX, h = rng.range(2, 8); g.fillStyle = rng.chance(0.2) ? '#79838d' : rng.chance(0.5) ? '#f2f6fa' : '#cdd9e4'; g.beginPath(); g.moveTo(x - h, PY); g.lineTo(x - h * 0.3, PY - h); g.lineTo(x + h * 0.7, PY - h * 0.7); g.lineTo(x + h, PY); g.fill(); }
  // Fade both ends into the plain hills behind.
  g.globalCompositeOperation = 'destination-out'; for (const [a, b] of [[0, 420], [PX, PX - 420]]) { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(Math.min(a, b), 0, 420, PY); }
  return [cv, lc];
}

// The Aerial Lift Bridge, seen square on from the lake. Units are metres, 12.4 pixels each.
const SPAN_W = 164, SPAN_H = 80;
export function paintBridge() {
  const [cv, g] = canvas(2048, 1000), [lc, l] = canvas(1024, 500), P = 2048 / SPAN_W, X = x => 1024 + x * P, Y = y => 990 - y * P; l.scale(0.5, 0.5);
  const half = 58.8, low = 52.4;
  const steel = (dx, dy, tone, lit) => {
    const bar = (a, b, c, d, w) => { g.strokeStyle = tone; g.lineWidth = w * P; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy)); g.lineTo(X(c + dx), Y(d + dy)); g.stroke(); if (lit && w > 0.4) { g.strokeStyle = lit; g.lineWidth = w * P * 0.3; g.beginPath(); g.moveTo(X(a + dx) - w * P * 0.28, Y(b + dy) - w * P * 0.28); g.lineTo(X(c + dx) - w * P * 0.28, Y(d + dy) - w * P * 0.28); g.stroke(); } };
    // A truss with a bowed top chord. Every panel has a post and a diagonal that falls toward the middle.
    const truss = (x0, x1, base, n, depth, w) => { const xs = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n), top = xs.map(x => base + depth(Math.abs(x) / x1)); for (let i = 0; i <= n; i++) { bar(xs[i], base, xs[i], top[i], w * 0.55); if (i === n) break; bar(xs[i], base, xs[i + 1], base, w); bar(xs[i], top[i], xs[i + 1], top[i + 1], w); const left = i < n / 2; bar(xs[i + (left ? 0 : 1)], top[i + (left ? 0 : 1)], xs[i + (left ? 1 : 0)], base, w * 0.6); if (n > 12) { const m = (xs[i] + xs[i + 1]) / 2, t = (top[i] + top[i + 1]) / 2; bar(xs[i + (left ? 1 : 0)], (top[i + (left ? 1 : 0)] + base) / 2 + 0.4, m, (t + base) / 2, w * 0.35); } } };
    truss(-half, half, low, 16, t => 8.2 + 8.6 * (1 - t * t), 0.95);
    for (const s of [-1, 1]) {
      const out = y => s * (half + 9.6 - 3.6 * y / 58), H = 58.5, n = 9; bar(s * half, 1, s * half, H, 1.15); bar(out(0), 1, out(H), H, 1.15);
      for (let i = 0; i < n; i++) { const a = 3 + (H - 3) * i / n, b = 3 + (H - 3) * (i + 1) / n; bar(s * half, a, out(a), a, 0.55); bar(s * half, a, out(b), b, 0.42); bar(out(a), a, s * half, b, 0.42); } bar(s * half, H, out(H), H, 1);
      bar(s * (half + 3.2), 3, s * (half + 3.2), H, 0.45);                                          // the newer steel inside, for the counterweights
    }
  };
  g.lineCap = 'round'; steel(1.5, 0.9, '#5d6975'); 
  for (const s of [-1, 1]) { g.fillStyle = '#7b858d'; g.fillRect(X(s * (half + 3.4)) - 1.9 * P, Y(52), 3.8 * P, 9 * P); }     // counterweights ride high while the span is down
  steel(0, 0, '#7f8b96', '#c6ced5');
  // The lift span, down at the road.
  const span = (dx, dy, tone, lit) => { const bar = (a, b, c, d, w) => { g.strokeStyle = tone; g.lineWidth = w * P; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy)); g.lineTo(X(c + dx), Y(d + dy)); g.stroke(); if (lit) { g.strokeStyle = lit; g.lineWidth = w * P * 0.28; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy) - w * P * 0.3); g.lineTo(X(c + dx), Y(d + dy) - w * P * 0.3); g.stroke(); } }, n = 14, w = half - 1, h = t => 6.4 + 4.6 * (1 - t * t); for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = -w + 2 * w * (i + 1) / n, ha = 5 + h(Math.abs(a) / w), hb = 5 + h(Math.abs(b) / w); bar(a, ha, b, hb, 0.85); bar(a, 5, a, ha, 0.5); bar(i < n / 2 ? a : b, i < n / 2 ? ha : hb, i < n / 2 ? b : a, 5, 0.5); } bar(w, 5, w, 5 + h(1), 0.5); bar(-w, 5, w, 5, 1.5); };
  span(1.2, 0.6, '#57636f'); span(0, 0, '#75818d', '#bcc5cd');
  g.fillStyle = '#4b5560'; g.fillRect(X(-half), Y(4.6), 2 * half * P, 0.7 * P);
  for (const s of [-1, 1]) { g.fillStyle = '#8d979f'; g.fillRect(X(s * 51) - 3 * P, Y(15.6), 6 * P, 3.4 * P); g.fillStyle = '#eef2f6'; g.fillRect(X(s * 51) - 3.2 * P, Y(15.9), 6.4 * P, 0.4 * P); }          // machine rooms
  // The operator's house, in the middle of the span
  g.fillStyle = '#a9b1b6'; g.fillRect(X(-3.6), Y(16.6), 7.2 * P, 5.2 * P); g.fillStyle = '#2f3b47'; for (let i = 0; i < 4; i++) g.fillRect(X(-3 + i * 1.6), Y(15.6), 1.15 * P, 1.7 * P); g.fillStyle = '#56616b'; g.beginPath(); g.moveTo(X(-4.3), Y(16.5)); g.lineTo(X(0), Y(19.4)); g.lineTo(X(4.3), Y(16.5)); g.fill(); g.strokeStyle = '#f0f4f8'; g.lineWidth = 0.45 * P; g.beginPath(); g.moveTo(X(-4.3), Y(16.6)); g.lineTo(X(0), Y(19.5)); g.lineTo(X(4.3), Y(16.6)); g.stroke();
  // Concrete feet, and the road coming in on both sides
  for (const s of [-1, 1]) { g.fillStyle = '#aab2b8'; g.fillRect(X(s * (half + 4.8)) - 7.4 * P, Y(3.4), 14.8 * P, 5 * P); g.fillStyle = '#edf2f6'; g.fillRect(X(s * (half + 4.8)) - 7.4 * P, Y(3.7), 14.8 * P, 0.5 * P); g.fillStyle = '#8f989f'; g.fillRect(s > 0 ? X(half + 12) : 0, Y(5), X(-half - 12), 6 * P); }
  // After dark the steel is lit from below, and beads of light follow the chords.
  l.drawImage(cv, 0, 0); l.globalCompositeOperation = 'source-in'; const q = l.createLinearGradient(0, Y(70), 0, Y(0)); q.addColorStop(0, '#5c6680'); q.addColorStop(0.5, '#6d6a66'); q.addColorStop(1, '#7a6a52'); l.fillStyle = q; l.fillRect(0, 0, 2048, 1000); l.globalCompositeOperation = 'lighter';
  const bulb = (x, y, r, c) => { const k = l.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * P); k.addColorStop(0, c); k.addColorStop(0.3, c.replace(/[\d.]+\)$/, '.3)')); k.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); l.fillStyle = k; l.fillRect(X(x) - r * P, Y(y) - r * P, 2 * r * P, 2 * r * P); };
  for (let i = 0; i <= 16; i++) { const t = i / 8 - 1; bulb(t * half, low + 8.2 + 8.6 * (1 - t * t), 1.5, 'rgba(255,226,178,1)'); if (i % 2) bulb(t * half, 6.4, 2.6, 'rgba(255,210,146,1)'); } for (const s of [-1, 1]) for (let y = 8; y < 58; y += 7) bulb(s * half, y, 1.4, 'rgba(255,226,178,1)'); for (let i = 0; i < 4; i++) bulb(-2.4 + i * 1.6, 14.8, 1.3, 'rgba(255,214,140,1)'); for (const s of [-1, 1]) bulb(s * (half + 3), 60.5, 3, 'rgba(255,58,40,1)');
  return [cv, lc];
}

// Everything that stands in front of the hill. `o` carries the scene's own helpers.
export function buildDuluth({ group, tex, backdropMat, lights, atmo, addGlow }) {
  const arc = () => { const geo = new THREE.CylinderGeometry(R, R, TALL, 72, 1, true, Math.PI - TO, TO - FROM), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); return geo; };
  { const [cv, lc] = paintTown(), geo = arc(), m = new THREE.Mesh(geo, backdropMat(tex(cv), 1, 0.2)); m.position.y = TALL / 2 - 1.5; m.renderOrder = -8.9; group.add(m); lights(geo, lc, m); }
  const canal = new THREE.Group(); canal.rotation.y = -CANAL; group.add(canal); canal.updateMatrixWorld();
  { const D = 400, [cv, lc] = paintBridge(), geo = new THREE.PlaneGeometry(SPAN_W, SPAN_H), m = new THREE.Mesh(geo, backdropMat(tex(cv), 1, 0.3)); m.position.set(Math.sin(CANAL) * D, SPAN_H / 2 - 1.2, -Math.cos(CANAL) * D); m.rotation.y = -CANAL; m.renderOrder = -8; group.add(m); lights(geo, lc, m); }
  // Two concrete piers run out from the bridge toward you, with a light on the end of each.
  const mat = (color, more) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...more })), wall = mat('#a9adae'), snow = mat('#eef3f8'), white = mat('#e9e7e0'), red = mat('#9c3429'), black = mat('#262b31'), glass = mat('#5b6a70');
  const put = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; canal.add(o); return o; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
  const near = 150, far = 396, X = 51;
  for (const s of [-1, 1]) { put(box(7, 3, far - near), wall, s * X, 1.4, -(near + far) / 2); put(box(7.3, 0.35, far - near), snow, s * X, 3.05, -(near + far) / 2); put(box(0.5, 1, far - near), wall, s * (X - 3.2), 3.6, -(near + far) / 2); for (let z = near + 14; z < far; z += 26) { put(tube(0.1, 0.13, 5, 6), black, s * X, 5.6, -z); addGlow(canal, s * X, 8.2, -z, 3.4, '#ffd79a'); } }
  // South breakwater outer light: a white brick fog-signal house with a square tower.
  { const x = -X, z = -near - 7, y = 3.2; put(box(8.4, 4.6, 6.4), white, x - 4.6, y + 2.3, z); const roof = put(new THREE.CylinderGeometry(0.6, 6.6, 3.2, 4, 1).rotateY(Math.PI / 4), red, x - 4.6, y + 6.1, z); roof.scale.set(1.08, 1, 0.84); put(box(1, 2.6, 1), red, x - 7.4, y + 7.6, z); put(box(3.6, 8.2, 3.6), white, x, y + 4.1, z + 2.6); put(box(4.3, 0.3, 4.3), black, x, y + 8.3, z + 2.6); put(tube(1.15, 1.15, 1.7, 8), glass, x, y + 9.2, z + 2.6); put(tube(0.1, 1.55, 1.2, 8), red, x, y + 10.6, z + 2.6); for (const k of [-1, 1]) put(box(0.9, 1.6, 0.1), black, x - 5 + k * 2, y + 2.4, z + 3.24); put(box(0.8, 1.3, 0.1), black, x, y + 5.6, z + 4.33); addGlow(canal, x, y + 9.2, z + 4.2, 11, '#12e060'); }
  // North pier light: a round white iron tower with a black lantern.
  { const x = X, z = -near - 4, y = 3.2; put(tube(1.35, 1.95, 7.6), white, x, y + 3.8, z); put(tube(2.1, 2.1, 0.3), black, x, y + 7.7, z); put(tube(1.05, 1.05, 1.7, 10), glass, x, y + 8.7, z); put(tube(0.1, 1.5, 1.3, 10), black, x, y + 10.2, z); for (const h of [2.4, 5]) put(box(0.6, 1.1, 0.12), black, x, y + h, z + 1.75); addGlow(canal, x, y + 8.7, z + 1.6, 11, '#ff2a18'); }
  // South breakwater inner light: a black iron frame around a stair tube, back by the bridge.
  { const x = -X - 1, z = -330, H = 17.5, y = 3.2; put(tube(0.75, 0.75, H, 10), black, x, y + H / 2, z); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = put(tube(0.17, 0.22, H + 0.4, 6), black, x + a * 1.9, y + H / 2, z + b * 1.9); q.rotation.set(-b * 0.1, 0, a * 0.1); } for (let i = 0; i < 4; i++) { const w = 5.2 - i * 1.05; put(box(w, 0.2, w), black, x, y + 1 + i * 4.6, z); } put(tube(1.5, 1.5, 2.2, 10), white, x, y + H + 1.3, z); put(tube(0.1, 1.8, 1.3, 10), black, x, y + H + 3, z); addGlow(canal, x, y + H + 1.4, z + 2, 8, '#ffe9c0'); }
  return canal;
}
