import * as THREE from 'three';
import { makeRng } from '../sim/rng.js';
import { CHARTS } from '../data/charts.js';
import { spire, birch, redpine, bare, broom } from './shores.js';
import { wire } from './festive.js';

// The shore of a real lake, as it looks from one spot. The outline comes from the lake's chart:
// from the spot, a line runs out on every bearing, and each stretch of land it crosses is painted
// at its true distance, the farthest first. So points, islands and open horizons fall where the map
// has them, and a spot that moves on the chart takes its view along.
//
// Bearings are true, with 0 for north, and grow clockwise. The world is in metres, east and north of
// the spot. Land within NEAR hangs on its own sheet that follows the shoreline, so it slides past as
// you walk. The rest hangs on a drum far away.
const PX = 6144, N = PX / 2, TAU = Math.PI * 2, K = PX / TAU, FOOT = 5, NEAR = 450, FAR = 900, CLOSE = 84;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), AIR = rgb('#93a3b4'), fade = d => clamp(0.02 + 0.66 * (1 - Math.exp(-d / 6500)));
const specks = [], speck = l => specks[l] ??= `rgba(${l * 0.66 | 0},${l * 0.74 | 0},${l * 0.77 | 0},.8)`;
const hazed = (c, d) => { const f = fade(d); return `rgb(${c.map((v, i) => Math.round(lerp(v, AIR[i], f))).join()})`; };
// Beyond three miles the lake itself starts to hide the shore.
const sunk = d => Math.max(0, d - 4600) ** 2 / 1.48e7;

// The land by kind of lake. `mix` is the odds of birch, red pine and bare hardwood, and the rest are
// spruce. `tall` is how high trees grow and `thick` how close, `hill` how high the land climbs behind
// the shore, `bank` the step at the water's edge and its colors, `gap` the metres between buildings.
const LAND = {
  pines: { mix: [0.16, 0.12, 0.05], tall: [9, 18], thick: 1, hill: 3, bank: [1, '#dbe4ec'], gap: 420, walls: ['#6b4a32', '#7b3a2c', '#46604f'] },
  bog: { mix: [0.12, 0, 0.1], tall: [6, 13], thick: 0.8, hill: 1.5, bank: [0.8, '#c2ab7d'], reeds: true, gap: 1500, walls: ['#6b4a32'], slim: 0.08 },
  homes: { mix: [0.08, 0.02, 0.78], tall: [12, 21], thick: 0.6, hill: 9, bank: [1.6, '#e2e9f0'], gap: 42, big: true, walls: ['#e4e2da', '#8f9aa3', '#a08468', '#c9c0ac', '#6f7d86', '#b9a08a', '#7c4e42'] },
  points: { mix: [0.46, 0.18, 0.06], tall: [12, 21], thick: 1, hill: 9, bank: [1.6, '#dde5ed'], gap: 260, walls: ['#5e4633', '#7b3a2c', '#46604f'] },
  flats: { mix: [0.2, 0, 0.5], tall: [5, 11], thick: 0.8, hill: 1.5, bank: [0.7, '#c9b78f'], reeds: true, gap: 520, walls: ['#5e4633', '#c9c0ac'] },
  shield: { mix: [0.24, 0.1, 0], tall: [10, 18], thick: 1, hill: 24, bank: [4.5, '#d6cacc'], rock: true, gap: 480, walls: ['#6b4a32', '#7b3a2c', '#3f5a4a'] },
  resorts: { mix: [0.24, 0.58, 0.04], tall: [15, 25], thick: 0.75, hill: 8, bank: [1.6, '#e0e8ef'], gap: 72, walls: ['#7b3a2c', '#5e4633', '#3f5a4a', '#74553a'] },
  flooded: { mix: [0.42, 0.02, 0.14], tall: [9, 16], thick: 1, hill: 6, bank: [1, '#d7e0e8'], gap: 300, walls: ['#5d4632', '#4c5d4a', '#70402f'] },
  ring: { mix: [0.46, 0.04, 0.32], tall: [10, 18], thick: 0.9, hill: 42, bank: [1.6, '#e2e9f0'], gap: 48, walls: ['#5e4633', '#7b3a2c', '#46604f', '#c9c0ac', '#74553a', '#4f6577', '#d9cfae'] },
  basin: { mix: [0.12, 0.02, 0.7], tall: [9, 17], thick: 1, hill: 4, bank: [1.2, '#dbe4ec'], gap: 110, walls: ['#c9c0ac', '#7b3a2c', '#5e4633', '#e4e2da', '#4f6577'] },
  forest: { mix: [0.16, 0.36, 0.02], tall: [14, 25], thick: 1, hill: 5, bank: [2.2, '#c3ae84'], gap: 4000, walls: ['#5e4633'] }
};

const cache = {};
function outline(id) {
  const C = CHARTS[id]; return cache[id] ??= { unit: C.mile[0] * 1609 / C.mile[1], rings: C.water.split('M').filter(Boolean).map(r => r.replace(/Z/g, '').split('L').map(p => p.trim().split(/[ ,]+/).map(Number))) };
}
// An event stands in the middle of its bay, which is not one of the spots.
const BAYS = { gull: [427, 173] }, stand = (id, spot) => Array.isArray(spot) ? spot : CHARTS[id].spots[spot] ?? BAYS[id] ?? Object.values(CHARTS[id].spots)[0];
// From the spot, what land lies on every bearing: a sorted list of [where it starts, where it ends].
export function survey(id, spot) {
  const { unit, rings } = outline(id), [sx, sy] = stand(id, spot), hits = Array.from({ length: N }, () => []), rim = v => v < 0.6 || v > 598.4, brim = v => v < 0.6 || v > 639.4;
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], e0 = (ax - sx) * unit, n0 = (sy - ay) * unit, e1 = (bx - sx) * unit, n1 = (sy - by) * unit, a0 = Math.atan2(e0, n0); let da = Math.atan2(e1, n1) - a0; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; if (!da) continue;
    const cut = (rim(ax) && rim(bx) && Math.abs(ax - bx) < 1) || (brim(ay) && brim(by) && Math.abs(ay - by) < 1);          // the edge of the map is not a shore
    const c0 = a0 / TAU * N, c1 = (a0 + da) / TAU * N, lo = Math.min(c0, c1), hi = Math.max(c0, c1), cross = e0 * n1 - e1 * n0;
    for (let c = Math.ceil(lo - 0.5); c + 0.5 < hi; c++) { const a = (c + 0.5) / N * TAU, d = cross / (Math.sin(a) * (n1 - n0) - Math.cos(a) * (e1 - e0)); if (d > 0) hits[(c % N + N) % N].push([d, cut]); }
  }
  return hits.map(h => { h.sort((a, b) => a[0] - b[0]); const out = []; for (let i = 0; i < h.length; i += 2) if (!h[i][1]) out.push([h[i][0], h[i + 1]?.[0] ?? 1e6]); return out; });
}

// A far shore has thousands of trees. Each kind is painted a few times at a few sizes and shades on one
// sheet, and those are stamped along the shore. The sheet is kept from spot to spot.
const KINDS = { birch: [birch, 0.9], redpine: [redpine, 0.7], broom: [broom, 1.05], spire: [spire, 0.5] }, SHEET = 1024;
let forest = null;
function stamp(kind, h, l, slim, pick) {
  if (forest?.slim !== slim) forest = { slim, sheet: canvas(SHEET, SHEET), all: new Map(), x: 0, y: 0, row: 0, rng: makeRng(77) };
  const F = forest, i = Math.ceil(Math.log2(h / 7) * 2), key = `${kind}${i},${Math.round(l / 8)},${pick * 3 | 0}`; let s = F.all.get(key); if (s !== undefined) return s;
  const [paint, wide] = KINDS[kind], H = 7 * 2 ** (i / 2), w = Math.ceil(H * wide) + 2, t = Math.ceil(H) + 3; if (F.x + w > SHEET) { F.x = 0; F.y += F.row; F.row = 0; }
  if (F.y + t > SHEET) s = null; else { s = { x: F.x, y: F.y, w, t, H }; F.x += w; F.row = Math.max(F.row, t); paint(F.sheet[1], F.rng, s.x + w / 2, s.y + t - 1, H, Math.round(l / 8) * 8, slim); }
  F.all.set(key, s); return s;
}

export function paintChart(id, spot, kind) {
  const land = LAND[kind], C = CHARTS[id], { unit, rings } = outline(id), [sx, sy] = stand(id, spot), view = survey(id, spot), rng = makeRng(1931), ex = sx * unit, no = -sy * unit;
  const near = view.map(v => (v.length && v[0][0] < NEAR ? v[0][0] : 0)), up = d => lerp(1, 1.6, clamp((d - 400) / 4000)), size = d => up(d) * K / Math.max(66, d);
  const at = (e, n) => { const d = Math.hypot(e, n); return { d, x: PX * (((0.5 - Math.atan2(e, n) / TAU) % 1 + 1) % 1), p: size(d) }; };
  // How high the land is, `v` metres in from a shore on land that is `deep` metres across
  const roll = (x, y) => 0.72 + 0.26 * Math.sin(x / 390 + 1.3) * Math.sin(y / 460 + id.length) + 0.18 * Math.sin(x / 170 + y / 230), bankAt = (x, y) => land.bank[0] * (0.75 + 0.35 * Math.sin(x / 31 + y / 47) + (land.rock ? 0.4 * Math.sin(x / 13 - y / 11) : 0));
  const rise = (v, deep, x, y) => bankAt(x, y) + land.hill * roll(x, y) * smooth(clamp(v / 420)) * clamp(deep / 300, 0.12, 1);
  const jobs = [], STEP = [0, 22, 60, 130, 240, 420], tones = STEP.map((v, i) => rgb(['#ebf1f7', '#e2eaf2', '#d3dde7', '#c3ced9', '#b5c0cc', '#a9b5c1'][i])), bankTone = rgb(land.bank[1]); let hiNear = 40, hiFar = 24;
  view.forEach((list, c) => {
    const a = (c + 0.5) / N * TAU, s = Math.sin(a), k = Math.cos(a), x = PX * (((0.5 - a / TAU) % 1 + 1) % 1) - 1;
    let hid = 0;                                        // how high the woods in front already reach, in pixels
    for (const [d0, d1] of list) {
      if (d0 > 19000) break; if (c % 2 && d0 > 1200) continue;                              // far strips are twice as wide, and every other one is enough
      let cover = 0; const fat = c % 2 || d0 < 1000 ? 1 : 2, deep = Math.min(d1 - d0, 3000), close = d0 < NEAR, low = sunk(d0);
      for (let r = 0; r < STEP.length; r++) {
        const v = STEP[r]; if (r && v > deep) break; const d = d0 + v, p = size(d), px = ex + s * d, py = no + k * d, h = rise(v, Math.max(deep, 1), px, py) - low; if (h + land.tall[1] < 0) continue; if (r > 1 && land.hill * p < 1.2) break; const top = (h + land.tall[1]) * p; if (top < hid) continue; if (r) cover = Math.max(cover, (h + land.tall[0] * 0.75) * p);
        jobs.push({ d, x: x + 2 - 2 * fat, h, p, r, close, fat, wide: d * TAU / N * fat, px, py }); if (close) hiNear = Math.max(hiNear, top); else hiFar = Math.max(hiFar, top);
      }
      hid = Math.max(hid, cover);
    }
  });
  const sheet = h => { const H = Math.ceil(Math.min(440, h)) + FOOT + 8, [cv, g] = canvas(PX, H), [lc, l] = canvas(PX / 2, H / 2 | 0); l.scale(0.5, 0.5); return { cv, g, lc, l, H, base: H - FOOT, foot: new Uint8Array(PX) }; };
  const A = near.some(Boolean) ? sheet(hiNear) : null, B = sheet(hiFar), warm = (a = 1) => `rgba(255,${190 + rng.int(0, 34)},${112 + rng.int(0, 34)},${a.toFixed(2)})`;

  // Buildings, along the shore and in the towns
  const homes = [], add = (e, n, w, h, o = {}) => { const q = at(e, n); if (q.d < 14000 && w * q.p > 0.7) homes.push({ ...q, w, h, home: true, close: q.d < NEAR, ...o }); };
  for (const r of rings) {
    if (r.length < 12 && Math.hypot(r[0][0] - r[5]?.[0], r[0][1] - r[5]?.[1]) * unit < 150) continue;          // nobody lives on an islet
    let left = land.gap * rng.next();          // outlines run clockwise around water and the other way around islands, so land is always to the left
    for (let i = 0; i < r.length; i++) {
      const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], len = Math.hypot(bx - ax, by - ay) * unit; if (!len) continue; const nx = (by - ay) * unit / len, ny = (bx - ax) * unit / len;
      for (; left < len; left += land.gap * rng.range(0.55, 1.6)) { const t = left / len, e = (lerp(ax, bx, t) - sx) * unit, n = (sy - lerp(ay, by, t)) * unit; if (e * nx + n * ny > 0) add(e + nx * 20, n + ny * 20, land.big ? rng.range(12, 20) : rng.range(8, 12), land.big ? rng.range(5.4, 7.4) : rng.range(3, 4.2)); }
      left -= len;
    }
  }
  for (const [what, , x, y] of C.marks) if (what === 'town') {
    const e = (x - sx) * unit, n = (sy - y) * unit, q = at(e, n); if (q.d > 16000) continue;
    for (let i = 0; i < 46; i++) { const a = rng.range(0, 7), k = 700 * Math.sqrt(rng.next()); add(e + Math.sin(a) * k, n + Math.cos(a) * k, rng.range(10, 26), rng.range(4, 8), { town: true }); }
    if (q.d > 500) homes.push({ ...q, home: true, tower: true, close: q.d < NEAR });
  }
  const spots = homes.filter(h => h.close).map(h => h.x), clear = (x, w) => spots.some(q => x > q - w * 0.5 && x < q + w * 1.1);

  function cabin({ d, x, p, w: W, h: H, tower, town }, { g, l, base }) {
    const low = sunk(d), v = land.bank[0] * 0.8 + land.hill * 0.012, y = base - (v - low) * p, w = W * p, h = H * p, tint = c => hazed(rgb(c), d);
    if (tower) { const t = y - 40 * p, r = Math.max(1.6, 5.4 * p); g.fillStyle = tint('#aebcc7'); g.fillRect(x - Math.max(0.5, 0.8 * p), t, Math.max(1, 1.6 * p), y - t); g.beginPath(); g.ellipse(x, t, r, r * 0.8, 0, 0, 7); g.fill(); g.fillStyle = tint('#eef3f8'); g.beginPath(); g.ellipse(x, t - r * 0.3, r * 0.8, r * 0.45, 0, 0, 7); g.fill(); l.fillStyle = 'rgba(255,60,40,1)'; l.fillRect(x - 1.5, t - r - 2, 3, 3); return; }
    if (y - h > base) return; const wall = land.walls[rng.int(0, land.walls.length - 1)], roof = h * 0.55; g.fillStyle = tint(wall); g.fillRect(x, y - h, w, h + 1);
    l.clearRect(x, y - h, w, h); if (l.canvas.wires) l.canvas.wires = l.canvas.wires.filter(q => { const u = (q[0][0] + q[q.length - 1][0]), v = q[0][1] * 2; return u < x || u > x + w || v < y - h - roof || v > y; });          // no lights from a house behind this one
    if (w < 6) { g.fillStyle = tint('#eef3f8'); g.fillRect(x - 0.5, y - h - Math.max(0.8, roof * 0.6), w + 1, Math.max(0.8, roof * 0.6)); if (rng.chance(town ? 0.75 : 0.5)) { l.fillStyle = warm(rng.range(0.45, 1)); l.fillRect(x + w * 0.3, y - h * 0.8, 2.1, 2.1); } return; }
    g.fillStyle = tint('#434a50'); g.beginPath(); g.moveTo(x - 0.6 * p, y - h); g.lineTo(x + w * 0.2, y - h - roof); g.lineTo(x + w * 0.8, y - h - roof); g.lineTo(x + w + 0.6 * p, y - h); g.fill();
    g.fillStyle = tint('#eff4f9'); g.beginPath(); g.moveTo(x - 0.4 * p, y - h - 0.15 * p); g.lineTo(x + w * 0.21, y - h - roof - 0.3 * p); g.lineTo(x + w * 0.79, y - h - roof - 0.3 * p); g.lineTo(x + w + 0.4 * p, y - h - 0.15 * p); g.lineTo(x + w * 0.8, y - h - roof * 0.3); g.lineTo(x + w * 0.2, y - h - roof * 0.3); g.fill();
    if (w > 14) { wire(l, [[x - 0.6 * p, y - h], [x + w + 0.6 * p, y - h]]); g.fillStyle = tint('#6e6a66'); g.fillRect(x + w * 0.7, y - h - roof * 1.5, 0.6 * p, roof); }
    const on = rng.chance(0.62), rows = land.big ? 2 : 1, n = land.big ? 5 : 3; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const pw = w / (n * 1.9), ph = h / rows * 0.46, a = x + w * (i + 0.5) / n - pw / 2, b = y - h * (r + 0.8) / rows; g.fillStyle = tint('#33414d'); g.fillRect(a, b, pw, ph); if (on && rng.chance(0.7)) { l.fillStyle = warm(); l.fillRect(a, b, Math.max(1.8, pw), Math.max(1.8, ph)); } }
  }
  const [pb, pr, pd] = land.mix;
  // Works out one tree and returns how to paint it
  function tree(x, y, h, d, dark) {
    const f = fade(d), q = rng.next();
    if (h < 7) { const l = lerp(q < pb ? 140 : q < pb + pr + pd ? 112 : 84, 215, f); return { x, y, w: Math.max(1, h * (q < pb + pd ? 0.42 : 0.3)), h, tint: speck(l | 0) }; }
    const l = lerp(dark, 215, f), slim = land.slim ?? 0.14; let kind = 'spire', k = h, v = l;
    if (q < pb) { kind = 'birch'; k = h * 0.85; v = Math.min(228, l + 78 * (1 - f)); } else if (q < pb + pr) { kind = 'redpine'; v = l + 12; } else if (q < pb + pr + pd) { kind = 'broom'; k = h * 0.85; v = l + 26; }
    const s = h < 60 && k >= 5 ? stamp(kind, k, v, slim, rng.next()) : null; return { x, y, h: k, s, v, slim, paint: kind === 'broom' && h > 60 ? bare : KINDS[kind][0] };
  }
  function plant(g, { x, y, w, h, tint, s, v, slim, paint }) {
    if (tint) { g.fillStyle = tint; g.fillRect(x, y - h, w, h); } else if (s) { const k = h / s.H; g.drawImage(forest.sheet[0], s.x, s.y, s.w, s.t, x - s.w * k / 2, y - (s.t - 1) * k, s.w * k, s.t * k); } else paint(g, rng, x, y, h, v, slim);
  }
  const shades = {}, ground = (r, d) => { const f = Math.round(fade(d) * 160); return shades[r * 200 + f] ??= `rgb(${tones[r].map((v, i) => Math.round(lerp(v, AIR[i], f / 160))).join()})`; };
  const all = jobs.concat(homes.map(h => ({ ...h, d: h.d + 4 }))).sort((a, b) => b.d - a.d);
  // First decide on every tree, so that the sheet of stamps is done before the first is used
  for (const j of all) if (!j.home && (j.close ? A : B)) {
    const { base } = j.close ? A : B, { d, x, h, p, r } = j, y = base - h * p, face = r === 0; j.trees = [];
    // A clump here, a gap there. Far off, a few strokes stand for the whole woods.
    const lush = land.thick * clamp(1.05 + 0.6 * Math.sin(j.px / 83 + 2) * Math.sin(j.py / 71) - (face ? 0.2 : 0), 0.15, 1.3), big = land.tall[1] * p, odds = Math.min(j.wide / [3.6, 2.6, 3.2, 5, 7, 8][r] * lush, 2.6 * j.fat / Math.max(2, big * 0.13));
    for (let n = odds; n > 0; n--) if (rng.chance(Math.min(1, n))) { const t = rng.range(...land.tall) * (face ? 0.85 : 1); if (face && j.close && clear(x, 11 * p)) continue; j.trees.push(tree(x + rng.next() * 2 * j.fat, Math.min(base, y + 0.4 * p + 1), t * p, d, face ? 112 : 122 + r * 6)); }
  }
  for (const j of all) {
    const S = j.close ? A : B; if (!S) continue; if (j.home) { cabin(j, S); continue; }
    const { g, base } = S, { d, x, h, p, r } = j, W = 2 * j.fat, y = base - h * p, face = r === 0;
    if (h > 0) {
      g.fillStyle = ground(r, d); g.fillRect(x, y, W, base - y + 1); if (h * p > 0.5) S.foot.fill(1, Math.max(0, Math.round(x)), Math.round(x) + W);
      if (face) { const b = Math.min(1, land.bank[0] / h), w = j.px * 0.8 + j.py * 0.6, t = land.rock ? 0.84 + 0.2 * Math.sin(Math.floor(w / 5.3) * 12.9) + 0.06 * Math.sin(w * 2.1) : 1; g.fillStyle = hazed(bankTone.map(v => Math.min(255, v * t)), d); g.fillRect(x, base - h * b * p * 0.86, W, h * b * p * 0.86 + 1);
        if (land.rock && d < 2500) for (const q of [0.26, 0.5, 0.74]) { const k = Math.sin(Math.floor(w / 3.7 + q * 5) * 78.2 + q * 40); if (k > -0.1) { const v = base - h * p * (q + 0.07 * Math.sin(w / 2.3 + q * 9)); g.fillStyle = ground(0, d); g.fillRect(x, v, W, Math.max(1, (0.25 + 0.4 * k) * p)); g.fillStyle = hazed(bankTone.map(c => c * 0.62), d); g.fillRect(x, v + Math.max(1, (0.25 + 0.4 * k) * p), W, Math.max(0.6, 0.18 * p)); } } }
    }
    for (const t of j.trees) plant(g, t);
    if (land.reeds && face && d < 1500 && rng.chance(0.8)) { g.fillStyle = hazed(rgb('#a5854f'), d); g.fillRect(x + rng.next() * 2, base - rng.range(0.8, 1.9) * p, Math.max(0.8, 0.05 * p), 2 * p); }
  }
  for (const S of [A, B]) if (S) { S.g.fillStyle = '#dde6ee'; for (let x = 0; x < PX; x++) if (S.foot[x]) { const from = x; while (x < PX && S.foot[x]) x++; S.g.fillRect(from, S.base, x - from, FOOT); } }
  return { near: A, far: B, reach: near };
}
// Hang the pictures. Returns `rim`, which says how near the shore is on a bearing in radians.
export function buildChart(look, { group, tex, backdropMat, lights, wires }) {
  const { near, far, reach } = paintChart(look.lake, look.spot, look.shore), hang = ({ cv, lc }, geo, order, haze, at) => { const m = new THREE.Mesh(geo, backdropMat(tex(cv), 1, haze)); m.renderOrder = order; group.add(m); lights(geo, lc, m); wires(lc, at, order > -9); return m; };
  { const tall = far.H / K * FAR, geo = new THREE.CylinderGeometry(FAR, FAR, tall, 96, 1, true).translate(0, tall / 2 - FOOT / K * FAR, 0); const m = hang(far, geo, -9, 0.2, ([x, y]) => { const a = (0.5 - x / far.lc.width) * TAU; return [Math.sin(a) * FAR * 0.995, (far.base - y * 2) / K * FAR, -Math.cos(a) * FAR * 0.995, FAR]; }); m.frustumCulled = false; }
  if (!near) return () => Infinity;
  const n = 288, r = Array.from({ length: n }, (_, i) => { let m = 0; for (let k = -N / n | 0; k <= N / n; k++) { const v = reach[((i * N / n + k | 0) % N + N) % N]; if (v && (!m || v < m)) m = v; } return m; });
  for (let i = 0; i < n; i++) if (!r[i]) { let a = 1, b = 1; while (!(r[(i - a + n) % n] > 0)) a++; while (!(r[(i + b) % n] > 0)) b++; r[i] = -lerp(r[(i - a + n) % n], r[(i + b) % n], a / (a + b)); }
  const R = r.map(v => clamp(Math.abs(v), CLOSE, NEAR)), at = a => { const f = ((a / TAU * n) % n + n) % n, i = Math.floor(f) % n; return R[i] * (R[(i + 1) % n] / R[i]) ** (f - i); };
  // Where the shore jumps from near to far, one wide panel would skew the trees painted on it, so it gets many narrow ones.
  const cuts = []; for (let i = 0; i < n; i++) { const m = Math.ceil(Math.abs(Math.log(R[(n * 1.5 - i - 1) % n] / R[(n * 1.5 - i) % n])) / 0.04) || 1; for (let k = 0; k < m; k++) cuts.push((i + k / m) / n); } cuts.push(1);
  const p = [], uv = [], ix = []; cuts.forEach((u, i) => { const a = (0.5 - u) * TAU, d = at(a), s = Math.sin(a) * d, c = -Math.cos(a) * d; p.push(s, -FOOT / K * d, c, s, near.base / K * d, c); uv.push(u, 0, u, 1); if (u < 1) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  hang(near, geo, -8, 0.16, ([x, y]) => { const a = (0.5 - x / near.lc.width) * TAU, d = at(a) * 0.995; return [Math.sin(a) * d, (near.base - y * 2) / K * d, -Math.cos(a) * d, d]; }).frustumCulled = false;
  return a => { const v = reach[((a / TAU * N | 0) % N + N) % N]; return v ? Math.max(CLOSE, v) : Infinity; };
}
// The landmarks on the chart that you could make out from a spot, as [name, bearing in radians, how far
// off to put it, scale]. `more` is what the chart does not have, as [name, x, y].
// Far ones are drawn larger than life so they can be found. Garrison's walleye would be a speck otherwise.
export function sights(id, spot, more = [], rim) {
  const { unit } = outline(id), [sx, sy] = stand(id, spot), out = [];
  for (const [name, x, y] of [...CHARTS[id].marks.filter(m => m[0] !== 'town' && !more.some(q => q[0] === m[0])).map(m => [m[0], m[2], m[3]]), ...more]) {
    const e = (x - sx) * unit, n = (sy - y) * unit, d = Math.max(CLOSE, Math.hypot(e, n)), a = Math.atan2(e, n), wall = rim(a); if (d > 3200 || d > wall + 160) continue;
    const D = Math.min(d, 300, wall) - 4; out.push([name, a, D, D / d * lerp(1, name === 'bigfish' ? 10 : 1.6, clamp((d - 400) / 2000))]);
  }
  return out;
}
