import { SPECIES, weightFor, population, taken } from '../data/species.js';
import { clamp, lerp } from './rng.js';
import { fitOf } from './moves.js';

const SIGHT = 16;       // ft
const CALL = 120;       // seconds before noise can call in another fish, whether or not one came
export const SOLO = 1.3; // pace for one rod alone, which has every fish to itself
let nextId = 1;

// jig: how often a fish that came to the lure backs off when it is worked all wrong for that kind. See moves.js
export const DIFFICULTY = {
  easy: { window: 1.5, rate: 1.25, wary: 0.7, fight: 0.8, jig: 0 },
  normal: { window: 1.0, rate: 1.0, wary: 1.0, fight: 1.0, jig: 0.13 },
  hard: { window: 0.72, rate: 0.8, wary: 1.35, fight: 1.2, jig: 0.9 },
  // Old Timer: fish bite as often as ever, but they know how to get off. See `old` in fight.js
  old: { window: 0.85, rate: 1.0, wary: 1.0, fight: 1.0, jig: 0.9, old: true },
  // Uff Da: a bit over half the fish of Old Timer, and the same dirty fights a bit stronger. `wait` stretches
  // how long a dry spell runs before luck steps in, so it is slow but never dead
  uffda: { window: 0.72, rate: 0.4, wary: 1.3, fight: 1.1, wait: 2, jig: 0.9, old: true }
};

// Fish swim past the hole. Each one decides for itself whether to notice the
// lure, come over, nose it, or eat it. Nothing here is on a catch timer.
export class FishSim {
  constructor({ zone, time, rng, difficulty = 'normal', air }) {
    this.zone = zone; this.air = air; this.time = time; this.rng = rng;
    this.diff = DIFFICULTY[difficulty];
    this.fish = [];
    this.events = [];
    this.clock = 0;
    this.quiet = 0;          // seconds since a fish so much as touched the lure
    this.sky = 1;            // how well this sky suits what lives here
    this.wake = 1;           // how fast a dry spell runs out. More than 1 for a short contest
    this.calm = 0;           // seconds the big fish stay close after a quiet auger
    this.dry = 45;           // seconds since one was hooked
    this.phase = rng.range(0, 100);
    this.tug = 0;            // load the fish adds to the spring bobber, signed
    this.striker = null;
    this.pulse = [];
    this.patience = 1;       // stretches how long a fish holds on
    this.give = 1;           // a soft rod tip: also stretches it, on any rig
    this.crowd = null;       // a school that has moved in or out, by species. See roam.js
    this.pace = 1;           // how often fish come by
    this.slow = 1;           // less than 1 on a spot that was fished hard
    this.big = 0;            // chance of a bigger fish, on a lake where you let them go. See keep.js
    this.spawnAt = rng.range(4, 10);
    this.callAt = 0;
    this.thief = null;       // { length, weight }: the pike that has your jigs, if this is its spot. See thief.js
  }

  // What lives down there right now, and how much of it.
  count(air) { const o = population(this.zone, this.time, air); for (const id in this.crowd) if (o[id]) o[id] *= this.crowd[id]; return o; }
  get odds() { return this.count(this.air); }
  setCrowd(c) { this.crowd = c; this.richAt = null; }
  // How good this water is right now. A spot full of fish that like the hour sends more of them
  // past the hole than one that does not. The sky then moves that up or down, by what lives here:
  // a bright day slows a walleye reef and wakes up a perch flat.
  get richness() {
    const k = this.richAt; if (!k || k.time !== this.time || k.air !== this.air) {
      const sum = o => Object.values(o).reduce((a, b) => a + b, 0), plain = sum(this.count()); this.richAt = { time: this.time, air: this.air };
      this.sky = plain ? (sum(this.odds) / plain) ** 1.4 : 1;
      this.rich = clamp((plain / 3.2) ** 0.7, 0.62, 1.2) * this.sky;
    }
    return this.rich;
  }
  // Slow swell between quiet water and a hot bite. Two periods that never line up.
  get activity() {
    const t = this.clock + this.phase;
    return clamp(0.8 + 0.5 * Math.sin(t / 41) + 0.5 * Math.sin(t / 97 + 1.3), 0.12, 1.8) * this.richness;
  }

  // Luck evens out. After two quiet minutes, a bit more under a poor sky, the water starts to wake up, and by four
  // the next fish past is hungry, comes in at the lure's depth and will take whatever is down there.
  get luck() { return clamp((this.dry - 110 * (this.diff.wait ?? 1) / this.sky) / 110); }

  // A lake can grow its own size of fish.
  sizeFor(id) {
    const s = { ...SPECIES[id].size, ...this.zone.fish[id]?.size };
    const roll = () => s.median * Math.exp(this.rng.normal() * s.spread); let len = this.clock < this.calm || (this.big && this.rng.chance(this.big)) ? Math.max(roll(), roll()) : roll();
    if (len > s.max || len < s.min) len = this.rng.range(s.min, s.median);
    const weight = weightFor(id, len) * this.rng.range(0.9, 1.12);
    return { length: len, weight, trophy: len >= s.trophy, usual: s };
  }

  makeFish(id) { const sp = SPECIES[id]; return { id: nextId++, species: id, sp, ...this.sizeFor(id), ...(sp.clipped && { wild: !this.rng.chance(sp.clipped) }) }; }

  // The lure decides who turns toward the hole, so taste weighs on what swims by.
  spawnGroup(lure) {
    const { rng, luck, odds } = this, kit = lure.kit; if (this.thiefComes()) return this.swimIn('pike', lure, luck, this.thief);
    const ids = Object.keys(odds), w = ids.map(id => odds[id] * clamp(kit?.taste[id] ?? 1, 0.3, 2));
    let r = rng.next() * w.reduce((a, b) => a + b, 0), i = 0;
    while ((r -= w[i]) > 0 && i < w.length - 1) i++;
    this.swimIn(ids[i], lure, luck);
  }

  // The jig thief stays near its spot, and comes by often enough to meet.
  thiefComes() { return !!this.thief && !this.fish.some(f => f.thief) && this.rng.chance(this.time === 'night' ? 0.08 : 0.25); }

  // Four hard pops of a loud lure can bring a pike, and pounding the bottom can bring an eelpout, if any are
  // about at this hour. It takes the place of the next
  // fish that was going to come, so noise changes what you meet and not how much.
  callIn(id, lure) {
    const { rng } = this; if (this.clock < this.callAt || this.spawnAt > 150 || this.fish.length > 8) return false;
    const here = this.odds[id] ?? 0; this.callAt = this.clock + CALL; if (!rng.chance(clamp(here * 0.7, 0, 0.5))) return false;
    this.swimIn(id, lure, 0.6, id === 'pike' && this.thiefComes() ? this.thief : null); this.spawnAt = Math.max(0, this.spawnAt) - Math.log(1 - rng.next()) * 115 + 30;
    this.events.push({ type: 'called', fish: this.fish.at(-1) }); return true;
  }

  swimIn(id, lure, luck, thief) {
    const { rng, zone } = this, sp = SPECIES[id], keen = taken(id, this.time, this.air);
    const n = rng.int(...sp.school);
    const dir = rng.range(0, Math.PI * 2), off = rng.range(-7, 7) * (1 - 0.7 * luck);
    // A fish that likes this weather rides higher and feeds harder. One that does not sits low and looks.
    let above = Math.min(rng.range(...sp.band) * keen ** 1.6, zone.depth * 0.6); const up = zone.depth - lure.depth;
    const high = sp.cruise && zone.depth >= 8 && rng.chance(sp.cruise); if (high) above = zone.depth - rng.range(2.5, 4);
    if (lure.depth > zone.depth * 0.4 && !high) above = lerp(above, clamp(above, up - 2, up + 2), luck);
    for (let k = 0; k < n; k++) {
      this.fish.push({
        id: nextId++, species: id, sp, ...this.sizeFor(id), ...(thief && { ...thief, thief: true, trophy: thief.length >= sp.size.trophy }), high,
        x: Math.cos(dir) * SIGHT - Math.sin(dir) * off + rng.range(-2, 2),
        z: Math.sin(dir) * SIGHT + Math.cos(dir) * off + rng.range(-2, 2),
        dir: dir + Math.PI + rng.range(-0.15, 0.15), speed: rng.range(0.9, 1.7),
        depth: clamp(zone.depth - above + rng.range(-0.4, 0.4), 1, zone.depth),
        state: 'roam', interest: 0, mood: rng.range(0.55, 1.25) * Math.sqrt(keen), left: 0, t: 0
      });
    }
  }

  update(dt, lure) {
    const { rng } = this;
    this.clock += dt;
    this.quiet += dt; this.dry += dt * this.wake;
    if (lure.pop) this.turnBack(lure); if (lure.called && lure.kit?.pops) this.callIn('pike', lure); if (lure.pounded && lure.kit?.pounds) this.callIn('eelpout', lure);
    this.spawnAt -= dt * Math.max(this.activity, 0.9 * this.luck) * this.pace * this.slow * this.diff.rate * (1 + 2.2 * this.luck + clamp((this.quiet - 150 * (this.diff.wait ?? 1)) / 90));
    if (this.spawnAt <= 0) {
      if (this.fish.length < 9) this.spawnGroup(lure);
      this.spawnAt = -Math.log(1 - rng.next()) * 115 + 30;
    }
    for (const f of this.fish) this.think(f, dt, lure);
    this.fish = this.fish.filter(f => f.state !== 'gone');
    this.updateTug(dt);
  }

  // A pike that had a look and turned away may come back for one more, if you start jigging again.
  turnBack(lure) {
    if (this.striker || !lure.kit?.pops) return;
    for (const f of this.fish) if (f.species === 'pike' && f.state === 'leave' && f.looked && !f.turned && Math.hypot(f.x, f.z) < 12) { f.turned = true; if (this.rng.chance(0.6)) { f.state = 'approach'; f.interest = 0.45; f.t = 0; } }
  }

  think(f, dt, lure) {
    const { rng, sp } = { rng: this.rng, sp: f.sp };
    f.t += dt;
    const luck = this.luck, likes = Math.max(lure.kit?.taste[f.species] ?? 1, f.thief ? 0.9 : 0), taste = Math.max(likes, lerp(likes, 0.9, luck)), call = lure.kit?.call ?? 1;
    const r = Math.hypot(f.x, f.z), dz = lure.depth - f.depth;
    if (f.state === 'roam' || f.state === 'leave') {
      f.x += Math.cos(f.dir) * f.speed * dt;
      f.z += Math.sin(f.dir) * f.speed * dt;
      f.left -= dt;
      if (r > SIGHT + 5) { f.state = 'gone'; return; }
      if (f.left > 0 || lure.depth < 2) return;
      const range = 6 + lure.flash * 5 * call;
      const see = clamp(1 - Math.hypot(r, dz * 1.5) / range);
      const p = see * (0.12 + Math.min(lure.flash, 2.2) * 0.75) * f.mood * taste * call * (this.striker ? 0.3 : 1);
      if (rng.chance(p * dt * 1.15)) {
        // A fish that does not care for this lure looks once and swims on.
        if (f.no && f.no === lure.kit && luck < 1) return;
        if (!rng.chance(taste)) { f.no = lure.kit; return; }
        f.state = 'approach'; f.interest = 0.25 + 0.2 * rng.next(); f.t = 0; }
      return;
    }
    // Swim toward the lure. The far edge of a school hangs back.
    // One that backed off hangs a few feet out and a little lower, and watches what you do next.
    f.fit = Math.max(fitOf(sp.move, lure), (f.fit ?? 0) - dt / 3);
    const goal = f.shy ? 2.2 : f.state === 'approach' ? 0.5 : 0.25;
    if (r > goal) {
      const s = Math.min(r - goal, (sp.fight.runSpeed * 0.5 + 1) * dt);
      f.x -= f.x / r * s; f.z -= f.z / r * s;
    }
    else if (f.shy && r > 0.01) { f.x += f.x / r * 1.4 * dt; f.z += f.z / r * 1.4 * dt; }
    const swims = sp.move === 'chase' ? 4.5 : 2.2; f.depth = Math.min(this.zone.depth, f.depth + clamp(dz + (f.shy ? 1.5 : 0), -swims * dt, swims * dt));
    const near = r < 1 && Math.abs(dz) < 1.6;

    if (f.state === 'strike') {
      f.window -= dt;
      if (f.window <= 0) {
        this.striker = null;
        this.events.push({ type: 'dropped', fish: f });
        if (rng.chance(0.55)) { f.state = 'inspect'; f.interest = 0.5; } else this.leave(f, 8);
      }
      return;
    }

    if (f.shy) {
      f.shy -= dt; if (fitOf(sp.move, lure) > 0.7) { f.shy = 0; f.sure = true; f.interest = Math.max(f.interest, 0.85); this.events.push({ type: 'back', fish: f }); }
      else if (f.shy <= 0) { f.shy = 0; f.no = lure.kit; this.events.push({ type: 'turned', fish: f }); this.leave(f, 20); }
      return;
    }
    if (Math.abs(dz) > 7) { this.leave(f, 5); return; }
    const [lo, hi] = sp.energy, e = lure.energy;
    let gain;
    if (lure.live) gain = 0.16;
    else if (e > hi) gain = -0.35 * Math.min(3, (e - hi) / hi) * (0.5 + sp.wary) * this.diff.wary;
    else if (e >= lo) gain = 0.3;
    else gain = lerp(-0.09 * (0.6 + sp.wary), 0.3, e / lo);
    // Going still after good movement is what turns a looker into an eater.
    const [pa, pb] = sp.pause;
    const paused = lure.live || lure.still >= pa && (sp.move === 'rest' || lure.still <= pb * (1 + luck) && lure.flash > lo * 0.3);
    // Some fish take it on the move, if it moves the way they like
    const follows = (sp.move === 'chase' || sp.move === 'rise') && !lure.live && f.fit > 0.6; if (follows) gain = 0.34;
    if (paused && near) gain = lure.live ? 0.17 : 0.34;
    if (gain > 0) gain *= clamp(Math.sqrt(taste), 0.5, 1.3);
    gain *= gain > 0 ? 1 + 0.5 * luck : 1 - 0.7 * luck;
    f.interest += gain * f.mood * dt;
    if (f.interest <= 0) { if (f.looked) this.events.push({ type: 'turned', fish: f }); this.leave(f, 10); return; }
    if (!near) return;
    if (f.state === 'approach') { f.state = 'inspect'; f.t = 0; f.looked = true; this.events.push({ type: 'look', fish: f }); }
    if (this.striker) return;

    if (f.interest > 0.45 && rng.chance(sp.nibbleRate * dt * f.interest)) {
      f.lastNibble = this.clock;
      this.events.push({ type: 'nibble', fish: f });
      this.nibblePulse(sp);
      this.quiet = Math.min(this.quiet, 20);
    }
    if (f.interest > 0.8 && (paused || follows) && rng.chance(dt * 1.5 * f.interest)) this.commit(f);
    else if (f.interest > 0.8 && pa < 0.1 && e > lo && rng.chance(dt * 1.1)) this.commit(f);
    if (f.t > 26) this.leave(f, 12);
  }

  leave(f, secs) {
    f.state = 'leave'; f.left = secs;
    f.dir = this.rng.range(0, Math.PI * 2);
    if (this.striker === f) this.striker = null;
  }

  // It is right there and ready. If the lure is worked wrong for its kind it may back off for a few seconds,
  // and come back if you change what you do. After a long dry spell it is less fussy.
  commit(f) {
    if (!f.sure && this.rng.chance(this.diff.jig * (1 - f.fit) * (1 - 0.4 * this.luck))) { f.shy = this.rng.range(5, 8); this.events.push({ type: 'balk', fish: f }); return; }
    f.sure = true; this.strike(f);
  }

  strike(f) {
    f.state = 'strike';
    f.window = f.sp.strike.window * this.diff.window * this.patience * this.give * (1 + 0.3 * this.luck);
    f.strikeT = 0;
    this.striker = f;
    this.quiet = 0;
    this.events.push({ type: 'strike', fish: f });
  }

  nibblePulse(sp) {
    const { rng } = this, k = sp.strike.kind;
    const taps = k === 'taps' ? rng.int(2, 4) : k === 'rap' ? 2 : 1;
    for (let i = 0; i < taps; i++)
      this.pulse.push({ at: i * rng.range(0.1, 0.17), dur: k === 'load' ? 0.7 : 0.13, amp: (k === 'load' ? 0.25 : 0.34) * rng.range(0.7, 1.2) * (rng.chance(0.25) ? -0.7 : 1) });
  }

  updateTug(dt) {
    let t = 0;
    for (const p of this.pulse) {
      p.at -= dt;
      if (p.at <= 0 && p.at > -p.dur) t += p.amp * Math.sin(Math.PI * -p.at / p.dur);
    }
    this.pulse = this.pulse.filter(p => p.at > -p.dur);
    const f = this.striker;
    if (f) {
      f.strikeT += dt;
      const s = f.strikeT, big = clamp(0.6 + f.weight * 0.16, 0.6, 1.7);
      switch (f.sp.strike.kind) {
        case 'thump': t += big * (s < 0.12 ? s / 0.12 * 1.25 : 0.72 + 0.12 * Math.sin(s * 9)); break;
        case 'rap': t += big * (0.65 + 0.4 * Math.max(0, Math.sin(s * 17)) * Math.exp(-s)); break;
        case 'taps': t += big * (0.55 + 0.35 * Math.sin(s * 26)); break;
        case 'slam': t += 1.7 * Math.min(1, s / 0.08); break;
        case 'load': t += big * Math.min(1, s / 0.9); break;
      }
    }
    this.tug = t;
  }

  // How well the hook went in, 0 to 1. Quick hands bury it. A late set barely catches the lip.
  static hold(f) { return 1 - clamp((f.strikeT / (f.strikeT + Math.max(0, f.window)) - 0.4) / 0.6); }

  // Returns the hooked fish, or null with a reason.
  setHook() {
    const { rng } = this;
    const f = this.striker;
    if (f) {
      this.striker = null;
      if (rng.chance(0.94)) { f.hold = FishSim.hold(f); this.take(f); return { fish: f }; }
      this.leave(f, 6);
      return { fish: null, reason: 'missed' };
    }
    const nosing = this.fish.filter(x => x.state === 'inspect' && x.interest > 0.45 && this.clock - (x.lastNibble ?? -9) < 0.7);
    if (nosing.length) {
      if (rng.chance(0.2)) { nosing[0].hold = 0.35; this.take(nosing[0]); return { fish: nosing[0] }; }
      if (rng.chance(0.5)) this.leave(nosing[0], 9); else nosing[0].interest = 0.3;
      return { fish: null, reason: 'early' };
    }
    return { fish: null, reason: 'nothing' };
  }

  take(f) {
    f.state = 'gone';
    this.fish = this.fish.filter(x => x !== f);
    for (const o of this.fish) if (o.species !== f.species || this.rng.chance(0.75)) this.leave(o, 14);
    this.pulse.length = 0; this.tug = 0; this.quiet = 0; this.dry = 0;
  }
  drain() { const e = this.events; this.events = []; return e; }
}
