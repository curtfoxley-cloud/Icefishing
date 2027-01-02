import { population } from '../data/species.js';
import { BAITS } from '../data/bait.js';

// Which fish take a shiner hanging still under a tip-up.
const LIKES = { pike: 3.5, walleye: 1.3, eelpout: 1.3, sauger: 0.9, perch: 0.3, whitefish: 0.35, roundwhite: 0.05, bullhead: 0.3, laketrout: 2, coho: 0.8, crappie: 0.5, bluegill: 0.12, bass: 1.6, pumpkinseed: 0.12, rockbass: 0.5, smallmouth: 0.7, muskie: 2.5, bowfin: 1.2, carp: 0.1, tullibee: 0.4, sturgeon: 1.5, drum: 0.9, goldeye: 0.5, quillback: 0.05, steelhead: 0.7, browntrout: 1.2, brooktrout: 0.8, whitesucker: 0.1, chinook: 0.8, ruffe: 0.1, goby: 0.08 };
export const REST = 9;              // seconds an empty flag stays up before your buddy sets it again
export const HOLD = [17, 30];      // seconds a fish hangs on after the flag pops

// Four tip-ups spread around the bucket. Each flag is its own small story:
// set, up with a fish running, or up with nobody home.
export class FlagLine {
  constructor({ sim, spot, rng, places, bait = 'shiner' }) {
    this.bait = bait;
    this.sim = sim; this.spot = spot; this.rng = rng;
    this.tips = places.map((p, k) => ({ k, ...p, up: false, fish: null, t: 0, empty: 0, ice: Math.round(rng.range(...spot.ice)) }));
    this.next = rng.range(7, 12);
  }
  pick() {
    const { sim, rng } = this, odds = population(this.spot, sim.time, sim.air), ids = Object.keys(odds), { taste } = BAITS[this.bait], usual = BAITS.shiner.taste, w = ids.map(id => odds[id] * LIKES[id] * (taste[id] / usual[id]) ** 0.8);
    if (sim.thief && !this.tips.some(t => t.fish?.thief) && rng.chance(sim.time === 'night' ? 0.04 : 0.15)) return { ...sim.makeFish('pike'), ...sim.thief, thief: true };
    let r = rng.next() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < w.length - 1) i++;
    return sim.makeFish(ids[i]);
  }
  // calm: the angler is seated or running, so a new flag may pop
  update(dt, calm) {
    const out = [], { rng } = this; this.sim.clock += dt;
    for (const t of this.tips) if (t.up) { t.t += dt; if (t.busy) t.empty = 0; else if (!t.fish) { if ((t.empty += dt) > REST) { this.reset(t); out.push({ type: 'set', tip: t }); } } else if (t.t > t.hold) { t.fish = null; t.empty = 0; out.push({ type: 'gone', tip: t }); } }
    const up = this.tips.filter(t => t.up && t.fish).length;      // an empty flag holds nothing up
    if (calm && up < 2) this.next -= dt * this.sim.activity * this.sim.slow * this.sim.diff.rate * (up ? 0.4 : 1);
    if (this.next <= 0) {
      const set = this.tips.filter(t => !t.up); if (!set.length) return out; const t = set[rng.int(0, set.length - 1)];
      t.up = true; t.t = 0; t.fish = this.pick(); t.hold = rng.range(...HOLD) * (0.55 + 0.45 * this.sim.diff.window); this.next = 8 - Math.log(1 - rng.next()) * 13;
      out.push({ type: 'pop', tip: t });
    }
    return out;
  }
  reset(t) { t.up = false; t.fish = null; t.busy = false; t.t = t.empty = 0; t.ice = Math.round(this.rng.range(...this.spot.ice)); this.next = Math.max(this.next, 4); }
}

// Nothing stands between you at the bucket and this spot on the lake.
export const clearTo = (p, things) => { const d2 = p.x * p.x + p.z * p.z; return things.every(h => { const k = Math.min(1, Math.max(0, (h.x * p.x + h.z * p.z) / d2)); return Math.hypot(h.x - p.x * k, h.z - p.z * k) > h.r; }); };
// The raised flag you are looking at: the one nearest the middle of the view, or null if none is close to it.
// at: where you stand on the lake. yaw: where you look. half: half the width of the view, in radians.
export function lookedAt(tips, at, yaw, half) {
  let best = null, least = half * 0.6; for (const t of tips) if (t.up) { const off = Math.abs(wrap(Math.atan2(at.x - t.x, at.z - t.z) - yaw)); if (off < least) { least = off; best = t; } } return best;
}

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Running on snow grips. Running on glare ice does not: you keep going the way
// you were going.
export class Runner {
  constructor() { this.x = this.z = this.vx = this.vz = 0; this.stride = 0; this.slide = 0; }
  update(dt, yaw, push, onIce, boost = 1) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), top = (onIce ? 7.4 : 6) * boost, grip = onIce ? (push ? 1.5 : 0.5) : 6.5;
    this.vx += (fx * top * push - this.vx) * Math.min(1, dt * grip); this.vz += (fz * top * push - this.vz) * Math.min(1, dt * grip);
    this.x += this.vx * dt; this.z += this.vz * dt; const v = this.speed = Math.hypot(this.vx, this.vz);
    this.slide = v > 0.5 && onIce ? wrap(Math.atan2(-this.vx, -this.vz) - yaw) : 0;
    const was = Math.floor(this.stride); this.stride += dt * (v > 0.6 ? 1.4 + v * 0.32 : 0); return Math.floor(this.stride) !== was;
  }
}
