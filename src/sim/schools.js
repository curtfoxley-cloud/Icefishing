import { clamp } from './rng.js';

// Perch schools that go from hole to hole. A school sits under one hole for about a minute,
// then swims to a hole nearby. Two schools never share a hole. No graphics here.
export class Schools {
  constructor({ holes, rng, count, stay, swim, avoid }) {
    this.holes = holes; this.rng = rng; this.stay = stay; this.swim = swim; this.events = []; const free = holes.filter(h => h !== avoid);
    this.list = Array.from({ length: count }, () => { const i = rng.int(0, free.length - 1), at = free.splice(i, 1)[0]; return { at, to: null, left: rng.range(...stay) }; });
  }
  under(h) { return this.list.find(s => s.at === h && !s.to); }
  update(dt) {
    const { rng } = this;
    for (const s of this.list) {
      if ((s.left -= dt) > 0) continue;
      if (s.to) { s.at = s.to; s.to = null; s.left = rng.range(...this.stay); this.events.push({ type: 'came', hole: s.at }); continue; }
      // Nearer holes are likelier. It never goes straight back where it came from.
      const taken = this.list.flatMap(o => [o.at, o.to]), open = this.holes.filter(h => !taken.includes(h) && h !== s.was), w = open.map(h => 1 / clamp(Math.hypot(h.x - s.at.x, h.z - s.at.z), 8, 60) ** 2); let r = rng.next() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < open.length - 1) i++;
      s.was = s.at; s.to = open[i]; s.left = rng.range(...this.swim); this.events.push({ type: 'left', hole: s.at });
    }
  }
  drain() { return this.events.splice(0); }
}
