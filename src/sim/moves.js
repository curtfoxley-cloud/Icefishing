import { clamp } from './rng.js';

// How well the rod is doing what a fish wants, from 0 to 1. See MOVES in data/moves.js.
//
// A Strokes watches the lure. `bout` is the last stretch of movement: how far a usual stroke went, how many
// there were, and the recent climb. A short stop does not end a bout, and a long one leaves it to be judged.
const TURN = 0.06;      // ft the lure must come back before that counts as the end of a stroke
const GAP = 1.2;        // seconds of rest that end a bout
const ramp = (x, a, b) => clamp((x - a) / (b - a));
export class Strokes {
  constructor() { this.clear(); }
  clear() { this.size = 0; this.n = 0; this.dir = 0; this.from = this.peak = null; this.clock = 0; this.hits = []; this.pops = []; this.path = []; this.rest = 99; this.pathAt = 0; }
  update(dt, lure, paying) {
    this.clock += dt; const d = lure.depth, now = this.clock;
    if (paying) { this.n = 0; this.size = 0; this.dir = 0; this.from = this.peak = d; this.path.length = 0; this.rest = 0; return; }      // letting line out is not jigging
    this.peak ??= d; this.from ??= d;
    if (lure.pop) this.pops = [...this.pops.filter(t => now - t < 14), now];
    if (lure.touched) this.hits = [...this.hits.filter(t => now - t < 12), now];
    if ((this.pathAt -= dt) <= 0) { this.pathAt = 0.25; this.path.push(d); if (this.path.length > 17) this.path.shift(); }      // four seconds
    if (Math.abs(lure.vel) > 0.12) { if (this.rest > GAP) { this.n = 0; this.size = 0; } this.rest = 0; } else this.rest += dt;
    const on = d - this.peak; if (this.dir * on > 0 || !this.dir) { if (!this.dir && Math.abs(on) > TURN) this.dir = Math.sign(on); if (this.dir) this.peak = d; }
    else if (Math.abs(on) > TURN) { this.stroke(Math.abs(this.peak - this.from)); this.from = this.peak; this.peak = d; this.dir = -this.dir; }
  }
  stroke(ft) { this.n++; this.size += (ft - this.size) * (this.n === 1 ? 1 : 0.3); }
  // The usual stroke, with the one under way if it is already longer.
  get reach() { return Math.max(this.size, this.rest < GAP && this.peak != null ? Math.abs(this.peak - this.from) * (this.n ? 0.5 : 1) : 0); }
  get climb() { const p = this.path; return p.length > 4 ? (p[0] + p[1] + p[2] - p.at(-1) - p.at(-2) - p.at(-3)) / 3 : 0; }
  since(list, secs) { return list.filter(t => this.clock - t < secs).length; }
}
const small = S => (S.n >= 3 ? 1 - ramp(S.reach, 0.65, 1.15) : 0);
export const FITS = {
  wait: (S, L) => ramp(S.reach, 0.3, 0.6) * (1 - ramp(S.reach, 2.3, 2.9)) * (0.4 + 0.6 * ramp(L.still, 0.5, 2)),
  quiver: S => small(S),
  rise: S => small(S) * (0.25 + 0.75 * ramp(S.climb, 0.2, 0.6)),
  chase: S => Math.max(0.35 * ramp(S.reach, 0.9, 1.6), ramp(S.climb, 0.9, 1.8)),
  pop: S => ramp(S.since(S.pops, 12), 0.5, 2) * (S.since(S.pops, 0.8) ? 0.5 : 1),
  bump: S => ramp(S.since(S.hits, 10), 0.4, 2),
  rest: (S, L) => ramp(L.still, 2, 5)
};
export const fitOf = (move, lure) => (lure.live || !move ? 1 : FITS[move](lure.strokes, lure));
