import { FISH, GRID, SECTIONS } from '../data/event.js';
import { makeRng, clamp, lerp } from '../sim/rng.js';

// Smooth bumps for the lake bottom, 0 to 1.
const swell = (x, z, o) => 0.5 + 0.25 * Math.sin(x * 0.047 + o) * Math.cos(z * 0.039 - o * 0.7) + 0.25 * Math.sin((x + z) * 0.083 + o * 1.9) * Math.sin(z * 0.061 - x * 0.02 + o);

// ContestAreaManager and FishingHoleAssignment. Four blocks of holes around Center Ice,
// numbered from 1. Where to stand is easy to read. How good a hole is stays hidden.
export class Holes {
  constructor(year) {
    this.year = year; this.list = []; const { gap, cols, rows, aisle, hub } = GRID, rng = makeRng(year.seed + 11);
    this.at = new Map();
    for (const S of SECTIONS) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = S.side[0] * (aisle + c * gap), z = S.side[1] * (aisle + r * gap); if (Math.abs(x) < hub[0] && Math.abs(z) < hub[1]) continue;
      const h = { n: this.list.length + 1, k: this.list.length, section: S, x: x + rng.range(-0.18, 0.18), z: z + rng.range(-0.18, 0.18), owner: null }; this.list.push(h); this.at.set(this.key(x, z), h);
    }
    // A few warm patches in every section. Nothing on the map gives them away.
    this.warm = SECTIONS.flatMap(S => [0, 1, 2].map(() => ({ x: S.side[0] * rng.range(20, 118), z: S.side[1] * rng.range(18, 104), r: rng.range(9, 20), k: rng.range(0.25, 0.6) })));
  }
  key(x, z) { return `${Math.sign(x) * Math.round((Math.abs(x) - GRID.aisle) / GRID.gap)}${x < 0 ? 'w' : 'e'}${Math.sign(z) * Math.round((Math.abs(z) - GRID.aisle) / GRID.gap)}${z < 0 ? 'n' : 's'}`; }
  // The hole closest to a point, or undefined in an aisle or at Center Ice.
  near(x, z) { return this.at.get(this.key(x, z)); }
  depth(h) {
    const [a, b] = h.section.depth, o = this.year.offset + h.section.id * 3, k = h.section.id === 4 ? clamp((Math.abs(h.x) - 8) / 115 + (swell(h.x * 1.6, h.z * 1.6, o) - 0.5) * 0.7) : swell(h.x, h.z, o);
    return Math.round(lerp(a, b, k));
  }
  // 0.6 for dead water, 1 for usual, up to about 1.7.
  luck(h) { let v = 0.78 + 0.3 * swell(h.x * 2.3, h.z * 2.3, this.year.offset * 1.7); for (const w of this.warm) v += w.k * Math.exp(-(((h.x - w.x) ** 2 + (h.z - w.z) ** 2) / (w.r * w.r))); return v; }
  toScale(h) { return Math.hypot(h.x, h.z); }
  // The hole as a fishing spot, in the shape the rest of the game uses.
  spot(h) {
    if (h.zone) return h.zone; const d = this.depth(h), S = h.section, luck = this.luck(h) * this.year.bite, bottom = S.id === 4 && d > 25 ? 'sand' : S.bottom;
    const fish = Object.fromEntries(Object.entries(FISH).map(([id, f]) => [id, { ...f, rate: f.rate * luck }]));
    return h.zone = { id: 'extravaganza', name: `Hole ${h.n}`, depth: d, bottom, ground: `over ${{ weeds: 'weeds', sand: 'sand', mud: 'mud', reef: 'a rocky break' }[bottom]}`, ice: [this.year.ice - 1, this.year.ice + 2], view: 0, open: 1, fish };
  }
  free(section) { return this.list.filter(h => !h.owner && (!section || h.section.id === section)); }
  // The open hole nearest a point on the map.
  freeNear(x, z) { let best = null, d = 1e9; for (const h of this.list) if (!h.owner) { const q = Math.hypot(h.x - x, h.z - z); if (q < d) { d = q; best = h; } } return best; }
}
