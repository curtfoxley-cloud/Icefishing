import { clamp } from './rng.js';

export const LIFT_FT = 2.6;      // how far a full rod lift moves the lure
const SINK = 3.1;                // ft/s, flutter fall on a slack line
const DROP = 7.5;                // ft/s, open bail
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
  }
  update(dt, lift, reel, out) {
    if (reel) this.line = Math.max(0, this.line - REEL * this.gear * reel * dt);
    if (out) this.line = Math.min(this.bottom + 0.25, this.line + DROP * this.gear * out * dt);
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
    const speed = Math.abs(this.vel);
    this.energy += (Math.min(speed, 9) - this.energy) * (1 - Math.exp(-dt / 1.6));
    this.flash += (Math.min(speed, 6) - this.flash) * (1 - Math.exp(-dt / 6));
    this.still = speed > 0.3 ? 0 : this.still + dt;
  }
}
