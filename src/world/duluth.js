import * as THREE from 'three';
import { makeRng } from '../sim/rng.js';
import { CHARTS } from '../data/charts.js';
import { wire } from './festive.js';

// Duluth and the west end of Lake Superior, laid out as they really are and then painted as
// they look from one spot. The spot comes from the lake chart, so a spot that moves on the map
// moves here too. Bearings are true: 0 is north, and they grow clockwise.
//
// Places are chart units, 599 by 640 with north up. The world is in metres, east and north of
// the Lift Bridge. UP draws far hills taller than life, because a wide view makes them look low.
const C = CHARTS.superior, UNIT = C.mile[0] * 1609 / C.mile[1], [BX, BY] = C.marks.find(m => m[1] === 'Lift Bridge').slice(2);
const at = ([x, y]) => [(x - BX) * UNIT, (BY - y) * UNIT], line = pts => pts.map(at);
// The ship canal runs out to the lake on this bearing, and its piers end this far from the bridge.
const AXIS = THREE.MathUtils.degToRad(58.5), PIER = 428, AX = [Math.sin(AXIS), Math.cos(AXIS)];
const R = 900, PX = 8192, K = PX / (Math.PI * 2), PY = 288, FOOT = 6;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => { const p = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), q = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// The foot of the hill, from the far southwest, past the harbor and the canal, and up the North Shore.
const HILL = line([[-70, 650], [0, 604], [36, 572], [52, 520], [50, 480], [72, 440], [105, 418], [135, 397], [160, 370], [188, 336], [210, 306], [228, 292], [243, 283], [247, 260], [250, 248], [268, 239], [287, 227], [301, 207], [324, 186], [336, 182], [353, 171], [372, 150], [404, 136], [427, 109], [458, 90], [484, 65], [550, 23], [640, -55], [780, -170]]);
// The Wisconsin side is low and wooded. East of the point it ends in banks of red clay.
// These run the other way, since land is always to the left.
const WOODS = line([[860, 400], [720, 465], [599, 507], [507, 532], [473, 529], [437, 510], [409, 489], [387, 468], [374, 468]]), BAY = line([[353, 474], [333, 470], [316, 456], [293, 431], [281, 416], [271, 397], [258, 385], [243, 382], [227, 368]]), SOUTH = line([[227, 368], [227, 400], [200, 470], [150, 530], [100, 550], [60, 575]]);
const POINT = line([[250, 298], [257, 312], [271, 335], [290, 366], [309, 394], [332, 425], [356, 454], [368, 463]]), RICE = line([[214, 312], [226, 328], [237, 343], [241, 349]]);

// What the hill is like along its foot: [metres from the canal, height, how far back the top is, how built up it is]
const SLOPE = [[-40000, 150, 1700, 0], [-17000, 170, 1500, 0.05], [-12000, 185, 1600, 0.45], [-4000, 190, 1600, 0.75], [0, 178, 1650, 0.95], [3500, 172, 2000, 0.85], [8000, 150, 3000, 0.6], [13000, 125, 3600, 0.16], [40000, 120, 4000, 0.03]];
const slopeAt = u => { let i = 1; while (i < SLOPE.length - 1 && SLOPE[i][0] < u) i++; const a = SLOPE[i - 1], b = SLOPE[i], t = clamp((u - a[0]) / (b[0] - a[0])); return a.map((v, k) => lerp(v, b[k], t)); };

// Walk a line in even steps. Each step knows its place, and which way inland is (to the left).
function walk(pts, step) {
  const out = []; let u = 0;
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / step)); for (let k = 0; k < n; k++) out.push({ x: lerp(a[0], b[0], k / n), y: lerp(a[1], b[1], k / n), u: u + len * k / n }); u += len; }
  out.push({ x: pts.at(-1)[0], y: pts.at(-1)[1], u }); const reach = Math.max(1, Math.round(1300 / step));
  out.forEach((p, i) => { const a = out[Math.max(0, i - reach)], b = out[Math.min(out.length - 1, i + reach)], l = Math.hypot(b.x - a.x, b.y - a.y); p.nx = -(b.y - a.y) / l; p.ny = (b.x - a.x) / l; }); return out;
}

// Where a spot is, and how the bridge lies from it.
export function station(id) {
  const [sx, sy] = at(C.spots[id] ?? C.spots.canal), far = Math.hypot(sx, sy);
  return { sx, sy, far, bridge: Math.atan2(-sx, -sy), up: lerp(1.05, 1.6, clamp((far - 700) / 4000)), span: lerp(1, 2.4, clamp((far - 700) / 5000)) };
}

// Paint everything on shore, all the way round. Whatever is farthest goes down first.
export function paintShore({ sx, sy, up }) {
  const [cv, g] = canvas(PX, PY), [lc, l] = canvas(PX / 2, PY / 2), rng = makeRng(1905), jobs = []; l.scale(0.5, 0.5);
  // The picture is seen from inside a drum, so bearings run right to left.
  const see = (x, y) => { const e = x - sx, n = y - sy, d = Math.max(60, Math.hypot(e, n)); return { d, x: PX * (0.5 - Math.atan2(e, n) / (Math.PI * 2)), p: up * K / d }; };
  const job = (d, f) => jobs.push([d, f]), fade = d => clamp(0.03 + 0.62 * (1 - Math.exp(-d / 7500))), far = (c, d) => mix(c, '#93a3b4', fade(d)), base = PY - FOOT;
  const glow = (x, y, r, c) => { const q = l.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(0.25, c.replace(/[\d.]+\)$/, '.35)')); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); l.fillStyle = q; l.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const lamp = (x, y, p, c = 'rgba(255,206,136,.95)') => { l.fillStyle = c; const k = Math.max(1.9, 1.5 * p); l.fillRect(x, y, k, k); };
  // One storey of windows is 3.6 m. Windows are cut in dark and lit in the other picture.
  const panes = (x, y, w, h, p, on) => {
    if (p < 0.5) { for (let i = 0; i < w * h * on * 0.07; i++) lamp(x + rng.next() * w, y + rng.next() * h, 0.5, `rgba(255,210,146,${rng.range(0.4, 0.95).toFixed(2)})`); return; }
    const sx = 3.4 * p, sy = 3.6 * p, nx = Math.max(1, Math.floor(w / sx)), ny = Math.max(1, Math.floor(h / sy)), ox = (w - nx * sx) / 2; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = x + ox + (i + 0.24) * sx, b = y + (j + 0.28) * sy; g.fillStyle = 'rgba(38,48,60,.62)'; g.fillRect(a, b, sx * 0.5, sy * 0.52); if (rng.chance(on)) { l.fillStyle = rng.chance(0.8) ? `rgba(255,${196 + rng.int(0, 30)},${124 + rng.int(0, 40)},${rng.range(0.55, 1).toFixed(2)})` : 'rgba(214,228,255,.8)'; l.fillRect(a, b, Math.max(1.6, sx * 0.55), Math.max(1.6, sy * 0.55)); } }
  };
  const house = (x, y, p, d, xmas) => {
    const w = rng.range(7, 11) * p, h = rng.range(4.6, 6.4) * p, k = rng.range(2.6, 4) * p, c = far(['#e6e6e2', '#d9dcdd', '#b39a82', '#8a5a4b', '#eceae4', '#a9b4bb', '#dcd6c8', '#cdbd9c'][rng.int(0, 7)], d);
    g.fillStyle = c; g.fillRect(x, y - h, w, h); g.fillStyle = far('#eef3f8', d); g.beginPath(); g.moveTo(x - 0.5 * p, y - h); g.lineTo(x + w / 2, y - h - k); g.lineTo(x + w + 0.5 * p, y - h); g.fill();
    if (p > 0.6) { g.fillStyle = c; g.beginPath(); g.moveTo(x + 0.6 * p, y - h); g.lineTo(x + w / 2, y - h - k + 1.1 * p); g.lineTo(x + w - 0.6 * p, y - h); g.fill(); g.fillStyle = 'rgba(24,32,44,.2)'; g.fillRect(x + w * 0.72, y - h, w * 0.28, h); }
    if (xmas && p > 1) wire(l, [[x - 0.5 * p, y - h], [x + w / 2, y - h - k], [x + w + 0.5 * p, y - h]]);
    for (let i = 0; i < (p > 0.6 ? 3 : 1); i++) { const a = x + w * (0.14 + i * 0.29), b = y - h * 0.76; if (p > 0.6) { g.fillStyle = 'rgba(36,44,56,.7)'; g.fillRect(a, b, 1.3 * p, 1.7 * p); } if (rng.chance(0.4 * clamp(p * 5, 0.16, 1))) lamp(a, b, p, `rgba(255,${190 + rng.int(0, 36)},118,${rng.range(0.5, 1).toFixed(2)})`); }
  };
  const tree = (x, y, h, d, dark) => {
    if (h < 5) { g.fillStyle = far(dark ? '#3a4a50' : '#77706e', d); g.fillRect(x, y - h, Math.max(1, h * 0.3), h); return; }
    if (dark) { g.fillStyle = far('#34444a', d); g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * 0.17, y - h * 0.3); g.lineTo(x + h * 0.12, y - h * 0.32); g.lineTo(x + h * 0.22, y); g.lineTo(x - h * 0.22, y); g.lineTo(x - h * 0.12, y - h * 0.32); g.lineTo(x - h * 0.17, y - h * 0.3); g.fill(); return; }
    g.strokeStyle = far('#6a625f', d); g.globalAlpha = 0.75; g.lineWidth = Math.max(0.8, h * 0.05); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.55); for (const a of [-0.42, -0.2, 0.03, 0.24, 0.45]) { g.moveTo(x, y - h * rng.range(0.28, 0.5)); g.lineTo(x + a * h * rng.range(0.8, 1.15), y - h * rng.range(0.78, 1)); } g.stroke(); g.globalAlpha = 1;
  };
  // A patch of ground between two steps of a line and two distances inland, and what grows or stands on it.
  const patch = (A, B, v0, v1, h0, h1, tone, plant) => {
    const q = [[A, v0, h0], [B, v0, h0], [B, v1, h1], [A, v1, h1]].map(([s, v, h]) => { const e = see(s.x + s.nx * v, s.y + s.ny * v); return [e.x, base - h * e.p, e.d, e.p]; }), xs = q.map(e => e[0]), a = Math.min(...xs), b = Math.max(...xs); if (b - a > PX / 2) return;          // it straddles the seam, due south
    const d = (q[0][2] + q[1][2]) / 2; job(d, () => {
      g.fillStyle = far(tone, d); g.beginPath(); g.moveTo(q[3][0], q[3][1]); g.lineTo(q[2][0], q[2][1]); g.lineTo(q[1][0], q[1][1] + 1.5); g.lineTo(q[0][0], q[0][1] + 1.5); g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke();
      plant?.(b - a, () => { const t = rng.next(), w = rng.next(), mixq = k => lerp(lerp(q[0][k], q[1][k], t), lerp(q[3][k], q[2][k], t), w); return [mixq(0), mixq(1), mixq(3), mixq(2)]; });
    });
  };

  // The hill, in steps from its foot to its top
  const near = Math.min(...HILL.map(([x, y]) => Math.hypot(x - sx, y - sy))), steps = walk(HILL, 190), zero = steps.reduce((a, p) => (Math.hypot(p.x, p.y) < Math.hypot(a.x, a.y) ? p : a)).u, rows = 15;
  const rise = t => t * 0.6 + 0.4 * smooth(t), up1 = (u, v) => { const [, h, back] = slopeAt(u), t = v / back; return (h + 9 * Math.sin(u / 900) + 5 * Math.sin(u / 370)) * rise(clamp(t)); };
  for (let i = 1; i < steps.length; i++) {
    const A = steps[i - 1], B = steps[i], u = (A.u + B.u) / 2 - zero, [, , back, built] = slopeAt(u);
    for (let r = 0; r < rows; r++) {
      const v0 = back * r / rows, v1 = back * (r + 1) / rows, t = r / rows;
      patch(A, B, v0, v1, up1(u, v0), up1(u, v1), mix('#c3ccd5', '#8f99a3', t), (w, spot) => {
        const dense = built * (1 - t * 0.55) * (Math.sin(u / 800 + r) > -0.75 ? 1 : 0.35), top = r === rows - 1; let left = w * (top ? 0.6 : 0.42) + rng.next();
        for (; left > 1; left--) { const [x, y, p, d] = spot(); if (rng.chance(dense * 0.62)) { house(x, y, p, d, r < 2); left -= 5 * p; } else { tree(x, y + 1, rng.range(8, 15) * p, d, rng.chance(built > 0.5 ? 0.18 : 0.5)); left -= 2 * p; } if (dense > 0.4 && rng.chance(0.22 * clamp(p * 5, 0.2, 1))) lamp(x, y - 5 * p, 0.6, `rgba(255,206,136,${rng.range(0.3, 0.95).toFixed(2)})`); }
      });
    }
  }
  // Low woods, sand and red clay
  const low = (pts, step, deep, o) => { const s = walk(pts, step); for (let i = 1; i < s.length; i++) for (let r = 0; r < deep.length - 1; r++) { const k = (i - 0.5) / s.length, h = r ? o.h : 0, H = o.h + r * (o.climb ?? 0); patch(s[i - 1], s[i], deep[r], deep[r + 1], h, H, r ? o.top : typeof o.face === 'function' ? o.face(k) : o.face, (w, spot) => {
    if (!r && o.bare) return; for (let left = w * (o.thick ?? 0.5) + rng.next(); left > 1; left--) { const [x, y, p, d] = spot(); if (rng.chance(o.homes?.(k) ?? 0)) { house(x, y, p, d, true); left -= 5 * p; } else { tree(x, y + 1, rng.range(...(o.tall ?? [10, 19])) * p, d, rng.chance(o.dark ?? 0.5)); left -= 1.6 * p; } } }); } };
  low(WOODS, 260, [0, 60, 420, 1100], { h: 9, climb: 3, face: k => (k < 0.76 ? '#a9634a' : '#cbb48c'), top: '#c9d2da', bare: true, dark: 0.6 });
  low(BAY, 200, [0, 40, 400, 1000, 1900], { h: 3, climb: 2, face: '#dbe4ec', top: '#c9d2da', bare: true, thick: 0.3, dark: 0.2, tall: [7, 13], homes: () => 0.4 }); low(SOUTH, 260, [0, 60, 600, 1500], { h: 6, climb: 5, face: '#dbe4ec', top: '#bfc9d2', bare: true, homes: () => 0.12 });
  low(POINT, 90, [0, 60, 150], { h: 4, face: '#cbb890', top: '#dbe4ec', bare: true, thick: 0.62, dark: 0.75, tall: [9, 21], homes: k => (k < 0.62 ? 0.3 : 0.02) }); low(RICE, 90, [0, 60, 300], { h: 3, face: '#cdd7e0', top: '#cdd7e0', bare: true, thick: 0.1, tall: [5, 9] });

  // A block of a building: [east, north] of the bridge, width, height, color
  const block = (e, n, w, h, color, o = {}) => { const { d, x, p } = see(e, n), z = o.z ?? 0, W = w * p, H = h * p, c = far(color, d); job(d, () => {
    const y = base - z * p + 2; g.fillStyle = c; g.fillRect(x, y - H, W, H + 3); g.fillStyle = far(mix(color, '#1d2733', 0.42), d); g.fillRect(x + W, y - H + 1, Math.min(W * 0.25, 6 * p), H + 2); if (!o.blank) panes(x, y - H + 1.4 * p, W, H - 3 * p, p * (o.pane ?? 1), o.on ?? 0.45); g.fillStyle = far('#edf2f7', d); g.fillRect(x - 1, y - H - 1.6, W + Math.min(W * 0.25, 6 * p), 2.2); o.more?.(x, y - H, p, W, d); }); };
  const beacon = (x, y) => glow(x, y, 7, 'rgba(255,58,40,1)');
  // Downtown runs northeast along the foot of the hill. `a` goes from the arena, 0, to the hospital, 1. `v` is metres uphill.
  const town = (a, v, w, h, color, o) => { const e = lerp(-1010, 190, a) - 0.72 * v, n = lerp(360, 1560, a) + 0.69 * v; block(e, n, w, h, color, { z: v * 0.075, ...o }); };
  for (let i = 0; i < 64; i++) town(rng.range(0.02, 1.05), rng.range(20, 520), rng.range(14, 36), rng.range(9, 20), ['#8c5f50', '#a59a8a', '#7e868e', '#c9bda6', '#93705c', '#d6d4cc'][i % 6]);
  town(0.2, 230, 24, 34, '#7f9fb8', { on: 0.5 }); town(0.27, 260, 25, 50, '#d0cbc0', { more: (x, y, p, w, d) => { g.fillStyle = far('#8f8f8c', d); g.fillRect(x - 1.4 * p, y - 5 * p, w + 2.8 * p, 5 * p); l.fillStyle = 'rgba(255,214,150,.9)'; l.fillRect(x - p, y - 3.6 * p, w + 2 * p, Math.max(1.4, 1.8 * p)); } });          // the round hotel, with its restaurant on top
  town(0.32, 230, 44, 32, '#aab2b6', { on: 0.5 }); town(0.36, 240, 48, 44, '#dedfda', { on: 0.5 }); town(0.42, 260, 24, 56, '#d3c7ae'); town(0.45, 200, 26, 38, '#c4a27c'); town(0.48, 230, 16, 66, '#d8cdb4'); town(0.52, 200, 26, 41, '#8f6353'); town(0.56, 210, 34, 40, '#9aa6b0', { on: 0.55 }); town(0.6, 190, 26, 30, '#a78468');
  town(0.62, 430, 66, 20, '#8a5f4e', { on: 0.15 }); town(0.63, 425, 9, 52, '#8a5f4e', { blank: true, more: (x, y, p, w) => { g.fillStyle = '#6d5a58'; g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + w / 2, y - 18 * p); g.lineTo(x + w + 2, y); g.fill(); g.fillStyle = '#f0ead8'; g.beginPath(); g.arc(x + w / 2, y + 6 * p, Math.max(1, 3 * p), 0, 7); g.fill(); glow(x + w / 2, y + 6 * p, Math.max(4, 5 * p), 'rgba(255,236,190,1)'); } });          // Old Central, with its clock tower
  town(0.76, 180, 32, 50, '#93604e'); town(0.8, 150, 24, 38, '#d9dbd8', { on: 0.55 }); town(0.93, 190, 56, 54, '#9db4c4', { on: 0.7 }); town(0.97, 160, 44, 34, '#c2b7a4', { on: 0.65 });
  town(0.55, 30, 7, 66, '#d9c5a6', { blank: true, more: beacon });                                          // the pale smokestack
  block(-700, 240, 74, 15, '#cfc6b3', { on: 0.4 }); block(-590, 215, 66, 21, '#d9d8d0', { on: 0.6 }); block(-480, 230, 80, 14, '#d3cab6', { on: 0.5 });                                          // the arena
  for (const [e, n, w, h, c] of [[-120, 110, 30, 9, '#c8a24a'], [-60, 190, 58, 17, '#6f3a31'], [40, 160, 60, 12, '#d9d8d2'], [-90, 300, 34, 22, '#7c332c'], [60, 330, 70, 13, '#a8583f'], [-40, 420, 40, 19, '#8a4a3a'], [70, 520, 80, 12, '#d9d8d2'], [30, 680, 54, 12, '#c9c4b8']]) block(e, n, w, h, c, { on: 0.6 });          // Canal Park
  // Antennas stand on the ridge over downtown.
  for (let i = 0; i < 10; i++) { const h = [70, 58, 112, 60, 66, 98, 156, 92, 112, 62][i], s = steps.find(p => p.u - zero > -1900 + i * 190), v = 1640; const { d, x, p } = see(s.x + s.nx * v, s.y + s.ny * v), y = base - up1(s.u - zero, v) * p; job(d - 40, () => { for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#8f99a4' : '#857f84'; g.fillRect(x, y - h * p * (k + 1) / 6, Math.max(1, 1.6 * p), h * p / 6 + 0.5); } for (const t of [1, 0.6]) beacon(x, y - h * p * t); }); }
  // Grain elevators on both sides of the harbor
  const silos = (c, n, r, h, color) => { const [e, m] = at(c); block(e, m, n * r * 2, h, color, { blank: true, more: (x, y, p, w, d) => { g.fillStyle = 'rgba(40,50,62,.2)'; for (let i = 1; i < n; i++) g.fillRect(x + i * w / n, y, Math.max(0.7, p * 0.8), h * p); g.fillStyle = far(mix(color, '#7c8895', 0.45), d); g.fillRect(x + w * 0.1, y - 16 * p, w * 0.14, 16 * p); g.fillRect(x, y - 4 * p, w, 4 * p); for (let i = 0; i < 5; i++) lamp(x + w * (0.08 + i * 0.2), y + h * p * rng.range(0.2, 0.9), p); beacon(x + w * 0.16, y - 17 * p); } }); };
  silos([223, 327], 12, 5.5, 44, '#8f949a'); silos([231, 337], 10, 5.5, 50, '#cfcabd'); silos([218, 318], 9, 6, 42, '#a9a9a6'); silos([240, 381], 14, 5.5, 52, '#d4cec0'); silos([262, 390], 12, 6, 58, '#c6c6c2'); silos([286, 424], 9, 6, 46, '#bdb8ac');
  // The high bridge over the harbor, and the ore docks at Allouez
  const beam = (pts, w, c, lit) => { const q = pts.map(([e, n, h]) => { const k = see(e, n); return [k.x, base - h * k.p, k.p, k.d]; }), d = q.reduce((a, k) => a + k[3], 0) / q.length; job(d - 30, () => { g.strokeStyle = far(c, d); g.lineWidth = Math.max(1, w * q[0][2]); g.beginPath(); q.forEach((k, i) => (i ? g.lineTo(k[0], k[1]) : g.moveTo(k[0], k[1]))); g.stroke(); if (lit) for (const k of q) glow(k[0], k[1] - 1, 6, 'rgba(255,214,150,1)'); }); };
  { const a = at([222, 344]), b = at([231, 378]), on = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], n = 22; beam(Array.from({ length: n + 1 }, (_, i) => [...on(i / n), 6 + 31 * smooth(clamp(Math.min(i, n - i) / 7))]), 3, '#74828f', true); beam(Array.from({ length: 13 }, (_, i) => [...on(0.36 + 0.28 * i / 12), 37 + 42 * (1 - (i / 6 - 1) ** 2)]), 3, '#74828f'); for (let i = 2; i < n - 1; i += 2) { const [e, m] = on(i / n); beam([[e, m, 0], [e, m, 6 + 31 * smooth(clamp(Math.min(i, n - i) / 7))]], 2.4, '#74828f'); } }
  for (const k of [0, 7]) { const [e, n] = at([346 + k, 474]); block(e, n, 40, 24, '#6b5a55', { on: 0.2 }); }
  // Superior Entry, the gap between the two points, has its own lighthouse.
  { const [e, n] = at([373, 460]); block(e, n, 12, 9, '#eceae4', { on: 0.3, more: (x, y, p, w) => { g.fillStyle = '#b5352a'; g.fillRect(x - p, y - 2.5 * p, w + 2 * p, 2.5 * p); g.fillStyle = '#f1efe8'; g.fillRect(x + w * 0.35, y - 9 * p, Math.max(1, 3.4 * p), 9 * p); glow(x + w * 0.45, y - 10 * p, 8, 'rgba(70,255,150,1)'); } }); }

  for (const [, f] of jobs.sort((a, b) => b[0] - a[0])) f();
  // Ice and boulders thrown up along the nearest shores
  for (const pts of [HILL, POINT, WOODS]) for (const s of walk(pts, 28)) { const e = see(s.x, s.y); if (e.d > 2600 || rng.chance(0.3)) continue; const h = rng.range(0.6, 3) * e.p / up, x = e.x; g.fillStyle = far(rng.chance(pts === HILL ? 0.55 : 0.12) ? ['#5f5a58', '#6d6a6a', '#544f50'][rng.int(0, 2)] : rng.chance(0.5) ? '#f2f6fa' : '#cdd9e4', e.d); g.beginPath(); g.moveTo(x - h * 1.6, base + 1); g.lineTo(x - h * 0.4, base - h); g.lineTo(x + h, base - h * 0.7); g.lineTo(x + h * 1.6, base + 1); g.fill(); }
  // Wherever there is land there is a little snow at the foot of it, down to the edge of the picture.
  const row = g.getImageData(0, base - 1, PX, 1).data; g.fillStyle = '#dde6ee'; for (let x = 0; x < PX; x++) if (row[x * 4 + 3] > 120) g.fillRect(x, base, 1, FOOT);
  return [cv, lc];
}

// The Aerial Lift Bridge, seen square on from the lake. Units are metres, 12.4 pixels each.
// `bold` is for a bridge miles off: fewer, thicker, darker bars, or it would melt into the hill behind it.
const SPAN_W = 164, SPAN_H = 80, LAMPS = [-46, -33, -21, 5, 20, 34, 47];
export function paintBridge(bold = 1) {
  const res = bold > 1 ? 0.25 : 1, [cv, g] = canvas(2048 * res, 1000 * res), [lc, l] = canvas(1024 * res, 500 * res), P = 2048 / SPAN_W, X = x => 1024 + x * P, Y = y => 990 - y * P, dark = c => (bold > 1 ? mix(c, '#33404c', clamp(bold - 1.1, 0.5, 0.85)) : c); g.scale(res, res); l.scale(res / 2, res / 2);
  const half = 58.8, low = 52.4;
  const steel = (dx, dy, tone, lit) => {
    const bar = (a, b, c, d, w) => { if (bold > 1 && w < 0.4) return; g.strokeStyle = tone; g.lineWidth = w * P * bold; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy)); g.lineTo(X(c + dx), Y(d + dy)); g.stroke(); if (lit && w > 0.4) { g.strokeStyle = lit; g.lineWidth = w * P * 0.3; g.beginPath(); g.moveTo(X(a + dx) - w * P * 0.28, Y(b + dy) - w * P * 0.28); g.lineTo(X(c + dx) - w * P * 0.28, Y(d + dy) - w * P * 0.28); g.stroke(); } };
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
  g.lineCap = 'round'; steel(1.7, 0.7, dark('#5b6772'));
  for (const s of [-1, 1]) { g.fillStyle = '#6a747d'; g.fillRect(X(s * (half + 1.35)) - 1.2 * P, Y(50), 2.4 * P, 11 * P); }     // counterweights ride high while the span is down
  steel(0, 0, dark('#8b969f'), bold > 1 ? null : '#d3dae0');
  // The lift span, down at the road.
  const span = (dx, dy, tone, lit) => { const bar = (a, b, c, d, w) => { if (bold > 1 && w < 0.4) return; g.strokeStyle = tone; g.lineWidth = w * P * bold; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy)); g.lineTo(X(c + dx), Y(d + dy)); g.stroke(); if (lit) { g.strokeStyle = lit; g.lineWidth = w * P * 0.28; g.beginPath(); g.moveTo(X(a + dx), Y(b + dy) - w * P * 0.3); g.lineTo(X(c + dx), Y(d + dy) - w * P * 0.3); g.stroke(); } }, n = 16, w = half - 1.4, h = t => 4.4 + 8.4 * (1 - t * t); for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = -w + 2 * w * (i + 1) / n, ha = 5 + h(Math.abs(a) / w), hb = 5 + h(Math.abs(b) / w); bar(a, ha, b, hb, 0.75); bar(a, 5, a, ha, 0.3); bar(a, i % 2 ? ha : 5, b, i % 2 ? 5 : hb, 0.45); } bar(w, 5, w, 5 + h(1), 0.5); bar(-w, 5, w, 5, 1.5); };
  span(1.2, 0.5, dark('#5b6772')); span(0, 0, dark('#828e98'), bold > 1 ? null : '#c9d1d7');
  g.fillStyle = '#4b5560'; g.fillRect(X(-half), Y(4.6), 2 * half * P, 0.7 * P);
  // The operator's house hangs in the middle of the truss, a band of windows under a small cupola.
  g.fillStyle = '#c3c9cc'; g.fillRect(X(-4.6), Y(13.6), 9.2 * P, 4.4 * P); g.fillStyle = '#2f3b47'; g.fillRect(X(-4.3), Y(12.9), 8.6 * P, 1.9 * P); g.fillStyle = '#c3c9cc'; for (let i = 1; i < 6; i++) g.fillRect(X(-4.3 + i * 1.43) - 1, Y(12.9), 2, 1.9 * P); g.fillStyle = '#eef2f5'; g.fillRect(X(-5), Y(14.3), 10 * P, 0.7 * P); g.fillStyle = '#b4bbc0'; g.fillRect(X(-1.5), Y(18), 3 * P, 3.8 * P); g.fillStyle = '#e9edf0'; g.beginPath(); g.moveTo(X(-1.9), Y(18)); g.quadraticCurveTo(X(0), Y(20.6), X(1.9), Y(18)); g.fill();
  // Concrete feet, and the road coming in on both sides
  for (const s of [-1, 1]) { g.fillStyle = '#aab2b8'; g.fillRect(X(s * (half + 8)) - 9.6 * P, Y(3.4), 19.2 * P, 5 * P); g.fillStyle = '#edf2f6'; g.fillRect(X(s * (half + 8)) - 9.6 * P, Y(3.7), 19.2 * P, 0.5 * P); g.fillStyle = '#8f989f'; g.fillRect(s > 0 ? X(half + 17) : 0, Y(5), X(-half - 17), 6 * P); }
  // After dark floodlights turn all of the steel amber. The picture of the steel is dyed, so bars in
  // front stay brighter than bars behind. The lamps at the feet are strongest, and concrete stays dark.
  l.drawImage(cv, 0, 0, 2048, 1000); if (bold > 1) { l.globalCompositeOperation = 'source-atop'; l.fillStyle = '#d8d8d8'; l.fillRect(0, 0, 2048, 1000); } l.globalCompositeOperation = 'multiply'; const q = l.createLinearGradient(0, Y(72), 0, Y(0)); [[0, '#ee8526'], [0.35, '#f68d2a'], [0.8, '#ff9c34'], [0.94, '#ffa53c'], [0.955, '#4a3216'], [1, '#2a1c0e']].forEach(([a, c]) => q.addColorStop(a, c)); l.fillStyle = q; l.fillRect(0, 0, 2048, 1000);
  l.globalCompositeOperation = 'destination-in'; l.drawImage(cv, 0, 0, 2048, 1000); l.globalCompositeOperation = 'lighter';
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

// Everything on shore from one spot. `o` carries the scene's own helpers.
export function buildDuluth(id, { group, tex, backdropMat, lights, atmo, addGlow, wires }) {
  const S = station(id), drum = PY / K * R, [cv, lc] = paintShore(S), geo = new THREE.CylinderGeometry(R, R, drum, 96, 1, true), town = new THREE.Mesh(geo, backdropMat(tex(cv), 1, 0.2)); town.position.y = drum / 2 - FOOT / K * R; town.renderOrder = -9; group.add(town); lights(geo, lc, town); wires(lc, town);
  const pier = Math.hypot(S.sx - PIER * AX[0], S.sy - PIER * AX[1]), close = pier < 1200;
  // The bridge stands across the canal. It is square on from out in the lake, and thin from along the shore.
  { const D = Math.min(S.far, 860), k = D / S.far * S.span, face = Math.abs(Math.cos(S.bridge - AXIS)), x = Math.sin(S.bridge) * D, z = -Math.cos(S.bridge) * D, [cv, lc] = paintBridge(S.far > 1000 ? lerp(1.7, 2.8, clamp(S.far / 8000)) : 1), geo = new THREE.PlaneGeometry(SPAN_W * k, SPAN_H * k), m = new THREE.Mesh(geo, backdropMat(tex(cv), 1, S.far > 1000 ? 0.12 : 0.3)); m.position.set(x, SPAN_H * k / 2 - 1.2 * k, z); m.rotation.y = -AXIS - (Math.cos(S.bridge - AXIS) < 0 ? Math.PI : 0); m.renderOrder = -8; group.add(m); lights(geo, lc, m);
    // A reflection points at whoever sees it, so the glow narrows toward the angler and stops short of them.
    // The angler walks about, so it turns and stretches to reach them each time it is drawn.
    if (S.far < 3000) {
      const p = [], uv = [], ix = [], n = 24, w = Math.max(0.3, face); for (let i = 0; i <= n; i++) { const t = i / n, d = 1 / ((1 - t) / (D - 3) + t / 11); for (const e of [-1, 1]) { p.push(e * 98 * k * w * d / D, 0.5 - 0.28 * t, D - d); uv.push((e + 1) / 2, 1 - t); } if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const ice = new THREE.BufferGeometry(); ice.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ice.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ice.setIndex(ix); const m = lights(ice, paintIceGlow(), { position: new THREE.Vector3(x, 0, z), rotation: new THREE.Euler(0, -S.bridge, 0), renderOrder: -7.99 }), eye = new THREE.Vector3(); m.userData.night = true; m.frustumCulled = false;
      m.onBeforeRender = (r, s, cam) => { group.worldToLocal(eye.setFromMatrixPosition(cam.matrixWorld)); const ex = eye.x - x, ez = eye.z - z; m.rotation.y = Math.atan2(ex, ez); m.scale.z = Math.hypot(ex, ez) / D; m.updateMatrixWorld(); };
    }
    for (const e of close ? [-1, 0, 1] : [0]) addGlow(group, x * 1.005 + e * 56 * Math.cos(S.bridge), (e ? 26 : 48) * k, z * 1.005 + e * 56 * Math.sin(S.bridge), 190 * k, '#46280c').userData.night = true; }
  // From far off, the piers are only the lamps on their ends.
  if (!close) { for (const [s, c] of [[-1, '#12e060'], [1, '#ff2a18']]) { const e = PIER * AX[0] - s * 51 * AX[1] - S.sx, n = PIER * AX[1] + s * 51 * AX[0] - S.sy, d = Math.hypot(e, n), D = Math.min(d, 850); if (S.bridge > -0.4 && S.bridge < 0.9) continue; addGlow(group, e / d * D, 14 * D / d * S.up, -n / d * D, 11, c); } return null; }
  // Two concrete piers run out from the bridge into the lake, with a light on the end of each. Here
  // -z runs up the canal to the bridge, and the outer end of the piers is at 0.
  const canal = new THREE.Group(); canal.rotation.y = -AXIS - Math.PI; canal.position.set(PIER * AX[0] - S.sx, 0, -(PIER * AX[1] - S.sy)); group.add(canal);
  const mat = (color, more) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...more })), wall = mat('#a89f90'), snow = mat('#eef3f8'), white = mat('#f1f0ea'), red = mat('#c0271d'), black = mat('#262b31'), glass = mat('#5b6a70');
  const put = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; canal.add(o); return o; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
  const near = 0, far = PIER - 4, X = 51;
  for (const s of [-1, 1]) { put(box(7, 3, far - near), wall, s * X, 1.4, -(near + far) / 2); put(box(7.3, 0.35, far - near), snow, s * X, 3.05, -(near + far) / 2); put(box(0.5, 1, far - near), wall, s * (X - 3.2), 3.6, -(near + far) / 2); for (let z = near + 14; z < far; z += 42) { put(tube(0.1, 0.13, 5, 6), black, s * X, 5.6, -z); addGlow(canal, s * X, 8.2, -z, 3.4, '#ffd79a'); } }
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
  { const x = -X - 1, z = 70 - PIER, H = 17.5, y = 3.2; put(tube(0.75, 0.75, H, 10), black, x, y + H / 2, z); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = put(tube(0.17, 0.22, H + 0.4, 6), black, x + a * 1.9, y + H / 2, z + b * 1.9); q.rotation.set(-b * 0.1, 0, a * 0.1); } for (let i = 0; i < 4; i++) { const w = 5.2 - i * 1.05; put(box(w, 0.2, w), black, x, y + 1 + i * 4.6, z); } put(tube(1.5, 1.5, 2.2, 10), white, x, y + H + 1.3, z); put(tube(0.1, 1.8, 1.3, 10), black, x, y + H + 3, z); addGlow(canal, x, y + H + 1.4, z + 2, 8, '#ffe9c0'); }
  return canal;
}
