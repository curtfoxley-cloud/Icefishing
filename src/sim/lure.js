import { clamp } from './rng.js';
import { Strokes } from './moves.js';

export const LIFT_FT = 2.6;      // how far a full rod lift moves the lure
export const SPARE = 0.45;       // ft of line past the bottom, so that a rod at rest lets the lure lie on it
const SINK = 3.1;                // ft/s, flutter fall on a slack line
const DROP = 7.5;                // ft/s, open bail
const POP = { lift: 0.55, over: 0.3, floor: -0.35, creep: 0.5, count: 4, secs: 10 };   // a hard pop: more than half a rod lift, done fast, and over its rest. Coming up from low to rest is not one. Four of them carry
const POUND = { fall: 0.7, count: 4, secs: 12 };              // the same for hitting the bottom, after a fall of this many feet
const REEL = 3.4;                // ft/s
// Deep water gets a heavier lure and a faster reel, so the trip down stays short.
export const gear = bottom => Math.max(1, bottom / 34);

// The lure hangs from the rod tip. It is dragged up by a tight line and
// falls on its own when the line goes slack.
export class Lure {
  constructor(bottom, kit) {
    this.kit = kit;
    this.bottom = bottom; this.gear = gear(bottom);
    this.reset();
  }
  reset() {
    this.line = 0;          // depth of the lure with the rod at rest, ft
    this.depth = 0;
    this.vel = 0;
    this.energy = 0;        // smoothed travel, ft/s
    this.flash = 0;         // slower memory of movement: what calls fish in
    this.still = 0;         // seconds since it last moved
    this.slack = 0;
    this.onBottom = false;
    this.low = this.high = 0; this.raised = false; this.clock = 0; this.pops = [];
    this.pop = false;       // true on the step of a hard pop, or of a smack on the bottom after one
    this.top = 0; this.hits = [];       // the highest it has been since it last hit bottom
    this.pounded = false;   // true on the step when the last few hits on the bottom made enough noise
    (this.strokes ??= new Strokes()).clear();      // what the rod has been doing, for a fish to judge
    this.called = false;    // true on the step when the last few made enough noise to carry
  }
  update(dt, lift, reel, out) {
    if (reel) this.line = Math.max(0, this.line - REEL * this.gear * reel * dt);
    if (out) this.line = Math.min(this.bottom + SPARE, this.line + DROP * this.gear * out * dt);
    const want = this.line - lift * LIFT_FT;
    const prev = this.depth;
    if (want < this.depth) this.depth += (want - this.depth) * Math.min(1, dt * 22);
    else this.depth = Math.min(want, this.depth + (out ? DROP * this.gear : SINK * (this.kit?.sink ?? 1)) * dt);
    this.depth = clamp(this.depth, 0, this.bottom);
    this.slack = Math.max(0, want - this.depth);
    const hit = this.depth >= this.bottom - 0.001;
    this.touched = hit && !this.onBottom && this.line > 1;
    this.onBottom = hit;
    this.vel = (this.depth - prev) / Math.max(dt, 1e-4);
    this.listen(dt, Math.max(POP.floor, lift), reel || out);
    const speed = Math.abs(this.vel);
    this.energy += (Math.min(speed, 9) - this.energy) * (1 - Math.exp(-dt / 1.6));
    this.flash += (Math.min(speed, 6) - this.flash) * (1 - Math.exp(-dt / 6));
    this.still = speed > 0.3 ? 0 : this.still + dt;
    this.strokes.update(dt, this, out);
  }
  // Hard pops and smacks on the bottom make noise. A slow lift does not, and neither does the reel.
  listen(dt, lift, busy) {
    this.pop = this.called = this.pounded = false; this.clock += dt;
    if (busy) this.top = this.depth; else this.top = Math.min(this.top, this.depth);
    if (this.touched) {
      if (this.bottom - this.top > POUND.fall) { this.hits = this.hits.filter(t => this.clock - t < POUND.secs); this.hits.push(this.clock); if (this.hits.length >= POUND.count) { this.pounded = true; this.hits = []; } }
      this.top = this.bottom;
    }
    if (busy || this.line < 2) { this.low = lift; this.raised = false; return; }
    this.low = Math.min(lift, this.low + POP.creep * dt);
    if (this.raised) { this.high = Math.max(this.high, lift); if (lift < this.high - 0.3) { this.raised = false; this.low = lift; } }
    else if (lift - this.low > POP.lift && lift > POP.over) { this.pop = this.raised = true; this.high = lift; }
    if (this.touched && lift < 0.1 && this.pops.length && this.clock - this.pops.at(-1) < 2.5) this.pop = true;
    if (!this.pop) return;
    this.pops = this.pops.filter(t => this.clock - t < POP.secs); this.pops.push(this.clock);
    if (this.pops.length >= POP.count) { this.called = true; this.pops = []; }
  }
}
