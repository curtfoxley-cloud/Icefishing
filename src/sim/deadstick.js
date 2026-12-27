import { FishSim } from './fishSim.js';
import { gear } from './lure.js';
import { BAITS } from '../data/bait.js';

// The second rod. Live bait hangs a foot off the bottom and does its own work, so it
// draws fewer fish than a jig. A fish holds real food longer, so you have time to get there.
export class Deadstick {
  constructor({ zone, time, rng, difficulty, bait, air }) {
    this.sim = new FishSim({ zone, time, rng, difficulty, air }); this.sim.patience = 4; this.sim.pace = 0.5;
    this.goal = zone.depth - 1; this.drop = 6 * gear(zone.depth);
    this.lure = { live: true, kit: BAITS[bait], depth: 0, line: 0, flash: 0.55, energy: 1, still: 1 }; this.rest = 1.5;
  }
  get striker() { return this.sim.striker; }
  get tug() { return this.sim.tug; }
  update(dt) {
    if (this.rest > 0) { this.rest -= dt; const F = this.thief; if (F) { F.x += Math.cos(F.dir) * F.speed * 2 * dt; F.z += Math.sin(F.dir) * F.speed * 2 * dt; } return []; }
    this.thief = null;
    this.lure.depth = this.lure.line = Math.min(this.goal, this.lure.depth + this.drop * dt);
    this.sim.update(dt, this.lure); return this.sim.drain();
  }
  // Take the rod. Returns the fish, if it is still there.
  grab() { const f = this.sim.striker; if (f) { f.hold = FishSim.hold(f); this.sim.striker = null; this.sim.take(f); } return f; }
  // A fish got the bait. It swims off with it while you put on another.
  get robbed() { return !!this.thief && this.rest > 2.5; }
  rob(f) { this.sim.leave(f, 8); this.rebait(); this.thief = f; }
  rebait(secs = 5) { this.rest = secs; this.lure.depth = this.lure.line = 0; this.sim.pulse.length = 0; this.sim.tug = 0; }
}
