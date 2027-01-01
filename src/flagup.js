import { FlagLine, Runner, clearTo, lookedAt } from './sim/flags.js';
import { clamp } from './sim/rng.js';
import { COFFEE } from './data/coffee.js';
import { DOES } from './data/shop.js';
import { HARDNESS } from './data/hardness.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = id => document.getElementById(id);
const HOLE = -1.62, CALL = 'Nobody calls the flags on Uff Da. Keep looking around';

// Flag up: sit with your coffee, watch four tip-ups, and run when one pops.
// These methods are mixed into Game. The fight and the landing are shared.
export const FlagUp = {
  // How hard the coffee is working, 0 to 1. Half when poured, all of it as you drink.
  buzzed() { return 0.5 + 0.5 * (this.drunk ?? 0); },
  // On Uff Da nobody calls a flag, so nothing but the flag itself may give it away. It changes as soon as you pick another setting.
  hunting() { return !!HARDNESS[this.hardness()]?.hunt; },
  // The raised flag in the middle of your view
  flagAhead() { const o = this.world.yard.origin; return lookedAt(this.flags.tips, { x: this.run.x + o.x, z: this.run.z + o.z }, this.world.look.x, this.world.halfWidth()); },
  // Whether the button may say Run. On Uff Da you have to be looking at the flag.
  flagSeen() { return !!this.flags && (this.hunting() ? !!this.flagAhead() : this.flags.tips.some(t => t.up)); },
  startFlags() {
    this.drunk = 0; this.world.yard.brew(COFFEE[this.store.coffee].color);
    const W = this.world, places = [], houses = W.obstacles(), hunt = this.hunting();
    for (const base of [-1.25, -0.4, 0.45, 1.5]) for (let i = 0; i < 60; i++) {
      const w = hunt ? 0.22 + i * 0.008 : 0.22, a = base + this.rng.range(-w, w), d = this.rng.range(20, 33), p = { x: Math.sin(a) * d, z: -Math.cos(a) * d };
      if (i === 59 || houses.every(h => Math.hypot(h.x - p.x, h.z - p.z) > 6) && (!hunt || clearTo(p, houses))) { places.push(p); break; }
    }
    this.stock(); if (this.store.fry.fresh) this.sim.slow *= DOES.fresh.taste; this.flags = new FlagLine({ sim: this.sim, spot: this.spot, rng: this.rng, places, bait: this.store.under }); this.active = 0; this.spills = 0; this.run = new Runner();
    W.openYard(true, this.flags.tips, 0); W.ground.setDrilled(true); W.ground.setSlush(0.7); W.ground.setFloat(0); W.ground.setIce(this.flags.tips[0].ice); this.flags.tips.forEach((t, i) => W.yard.aside(i, false));
    this.home(true); const call = hunt && !this.knows('call') ? CALL : ''; if (call) this.learn('call'); if (!this.knows('flags')) { this.learn('flags'); this.ui.say('Four flags out. Two are yours, two are your buddy’s', 5, '', call); } else this.ui.say(COFFEE[this.store.coffee].hint, 4, '', call);
  },
  home(quiet) {
    const o = this.world.yard.origin; this.run.x = -o.x; this.run.z = -o.z; this.run.vx = this.run.vz = 0; this.cup = { level: 1, sip: false }; this.world.yard.tidy(); this.world.faceHole(); if (!quiet) { const n = this.flags.tips.filter(t => !t.up).length; this.ui.say('Fresh cup', 3, '', this.hunting() ? '' : n === 4 ? 'All four flags are set' : `${n} of 4 flags are set`); } this.go('sit');
  },
  fade(fn) { const f = $('fade'); f.classList.add('on'); this.fading = 0.34; this.fadeFn = fn; },
  tickFade(dt) { if (this.fading > 0 && (this.fading -= dt) <= 0) { this.fading = 0; this.fadeFn(); $('fade').classList.remove('on'); } },
  // The detailed hole moves to whichever tip-up is in play. The player never sees the swap.
  rebase(k) {
    if (k === this.active) return; const o = this.world.yard.origin, ox = o.x, oz = o.z; this.active = k; this.world.openYard(true, this.flags.tips, k); const dx = ox - o.x, dz = oz - o.z;
    this.run.x += dx; this.run.z += dz; this.world.yard.shift(dx, dz); this.flags.tips.forEach((t, i) => this.world.yard.aside(i, false)); this.world.ground.setIce(this.flags.tips[k].ice);
  },
  flagEvents(dt, calm) {
    for (const e of this.flags.update(dt, calm)) {
      if (e.type === 'pop' && !this.hunting()) { this.audio.flag(); this.input.buzz([80, 40, 80], 1, this.set.haptics); this.ui.say('Flag up!', 2.6, 'big'); if (this.state === 'sit') { this.prompt(); } }
      if (e.type === 'set' && this.state === 'sit') { this.ui.say('Your buddy reset a flag', 2.4); this.prompt(); }
      if (e.type === 'gone' && this.state === 'sit') { this.flags.reset(e.tip); this.ui.say('It dropped the bait. Your buddy reset the flag', 2.6); this.prompt(); }
    }
  },
  // One little flag for each tip-up, so you can see at a glance which are set
  pips() {
    const F = this.hunting() ? null : this.flags, key = F ? F.tips.map(t => +t.up).join('') : ''; if (key === this.pipKey) return; this.pipKey = key; const el = document.getElementById('pips'); el.hidden = !F; if (!F) return;
    [...el.querySelectorAll('i')].forEach((e, i) => e.classList.toggle('up', key[i] === '1')); el.lastChild.textContent = `${key.split('0').length - 1} set`;
  },
  mark(dt) {
    const hunt = this.hunting(); for (const t of this.flags.tips) t.face = hunt;
    const up = this.flags.tips.filter(t => t.up), o = this.world.yard.origin, el = $('mark'); if (!up.length || hunt || !this.set.assist || !['sit', 'run'].includes(this.state)) { el.hidden = true; return; }
    const near = up.map(t => ({ t, dx: t.x - o.x - this.run.x, dz: t.z - o.z - this.run.z })).map(q => ({ ...q, d: Math.hypot(q.dx, q.dz) })).sort((a, b) => a.d - b.d)[0];
    const off = wrap(Math.atan2(-near.dx, -near.dz) - this.world.look.x), half = this.world.halfWidth(), x = clamp(0.5 - 0.5 * Math.tan(clamp(off, -1.4, 1.4)) / Math.tan(half), 0.06, 0.94), side = Math.abs(off) > half * 0.92;
    el.hidden = near.t.t < 0.7; el.style.left = (side ? (off > 0 ? 6 : 94) : x * 100) + '%'; const txt = side ? (off > 0 ? '‹ Flag' : 'Flag ›') : `${Math.round(near.d * 3.28)} ft`; this.ui.text('mark', txt);
  },
  spill() {
    if (!this.cup) return; const W = this.world, full = this.cup.level; if (full > 0.05) { W.tossMug(this.run); this.spills++; this.ui.say(full > 0.6 ? 'There goes the coffee' : 'There goes the last of the coffee', 1.8); this.input.buzz(40, 0.6, this.set.haptics); this.ui.text('count', `${this.count} landed, ${this.spills} spilled`); this.audio.mug(); } this.cup = null;
  },
  on_sit(dt, inp, act, g) {
    this.flagEvents(dt, this.t > 0.5); const hunt = this.hunting(), up = this.flagSeen(), c = this.cup; if (up !== this.sawFlag) { this.sawFlag = up; this.prompt(); }
    if (up && (act || inp.act && !hunt || inp.fwd > 0.4) && !this.fading) { this.chase = this.flagAhead(); this.spill(); this.popT = 0; return this.go('run'), this.on_run(dt, inp, false, g); }
    c.sip = (!up || hunt) && inp.act && c.level > 0; if (c.sip) { const was = c.level; c.level = Math.max(0, c.level - dt * 0.16); this.drunk = Math.min(1, this.drunk + dt * 0.16); if (act) this.audio.sip(); if (was > 0 && c.level === 0) { this.ui.say('Good coffee', 2); c.sip = false; } }
    if (!up && c.level === 0 && (this.pour = (this.pour ?? 0) + dt) > 5) { c.level = 1; this.pour = 0; this.audio.pour(); this.ui.say('Poured another', 1.8); }
    this.drunk = Math.max(0, this.drunk - dt / 150);
    if (!up && this.t > 5) this.tip('sip', COFFEE[this.store.coffee].hint, 5); if (!up && this.t > 11) this.tip('sit', 'Look around. Watch for an orange flag', 5);
    Object.assign(g, { player: this.run, far: true, cup: c });
  },
  on_run(dt, inp, act, g) {
    this.flagEvents(dt, true); const R = this.run, W = this.world, push = Math.max(inp.act ? 1 : 0, inp.fwd) * clamp(this.t * 2.2), o = W.yard.origin, ice = W.yard.onIce(R.x, R.z);
    const brew = COFFEE[this.store.coffee], b = this.buzzed(), weave = brew.sway * b * (Math.sin(W.clock * 1.35) + 0.5 * Math.sin(W.clock * 2.1 + 1));
    if (R.update(dt, W.look.x + weave, push, ice, 1 + brew.run * b)) { if (ice) this.audio.hiss({ f: 2400, q: 1.5, dur: 0.07, gain: 0.12 }); else this.audio.crunch(0, 0.2); this.input.buzz(12, 0.15, this.set.haptics); }
    if (ice && !this.onIce && R.speed > 3) { this.audio.hiss({ f: 1500, f2: 3400, q: 1.2, dur: 0.5, gain: 0.16, attack: 0.06 }); if (!this.knows('slick')) { this.learn('slick'); this.ui.say('Glare ice. Steer early', 2.4); } } this.onIce = ice;
    for (const h of W.obstacles()) { const dx = R.x + o.x - h.x, dz = R.z + o.z - h.z, d = Math.hypot(dx, dz); if (d < h.r) { R.x += dx / d * (h.r - d); R.z += dz / d * (h.r - d); } }
    const far = Math.hypot(R.x + o.x, R.z + o.z); const edge = W.lake.look.edge ?? 70; if (far > edge) { R.x -= (R.x + o.x) * (1 - edge / far); R.z -= (R.z + o.z) * (1 - edge / far); }
    let best = null, bd = 1e9; for (const t of this.flags.tips) if (t.up) { const d = Math.hypot(t.x - o.x - R.x, t.z - o.z - R.z); if (d < bd) { bd = d; best = t; } }
    // On Uff Da you run for the flag you saw. If it drops, nothing tells you that another one is up.
    const goal = this.hunting() ? (this.chase = this.flagAhead() ?? this.chase)?.up ? this.chase : null : best;
    if (best && best.k !== this.active && bd < 14) this.rebase(best.k);
    if (best && bd < 2.1) { best.busy = true; this.from = { x: R.x, z: R.z }; W.look.x = wrap(W.look.x); W.aim.x = W.look.x; this.go('kneel'); this.audio.crunch(0, 0.3); this.audio.hiss({ f: 1200, f2: 500, q: 0.8, dur: 0.35, gain: 0.2 }); }
    else if (!goal && !this.fading && Math.hypot(R.x + o.x, R.z + o.z) < 2) this.fade(() => this.home());
    else if (!goal && !this.fading && this.t > 1 && (this.lost = (this.lost ?? 0) + dt) > 0.8) { this.lost = 0; this.gotAway('Too slow. It dropped the bait'); this.flags.tips.forEach(t => t.up && !t.fish && this.flags.reset(t)); this.fade(() => this.home()); }
    if (goal) this.lost = 0;
    Object.assign(g, { player: R, far: true, running: true, stride: R.stride, speed: R.speed, slide: R.slide, woozy: brew.sway * b * Math.min(1, R.speed / 4) });
  },
  on_kneel(dt, inp, act, g) {
    this.flagEvents(dt, false); const T = this.flags.tips[this.active], k = clamp(this.t / 0.55), e = k * k * (3 - 2 * k), R = this.run; R.x = this.from.x * (1 - e); R.z = this.from.z * (1 - e); R.vx = R.vz = 0;
    Object.assign(g, { player: R, kneel: true, face: true });
    if (k < 1) return; if (!this.asked) { this.asked = true; if (T.fish) { this.ui.say(`It is still on. ${this.ui.name(this.input.device, 'act')} to set the hook`, 6); this.audio.zing(); } }
    if (T.fish && Math.random() < dt * 12) this.audio.zing();
    if (!T.fish) { this.asked = false; this.ui.say('Nobody home. You reset the flag', 2.4); this.flags.reset(T); return this.leaveTip(); }
    const swipe = inp.dragging && inp.liftVel > 3.2;
    if (act || swipe) {
      this.asked = false; this.audio.setHook(); const f = T.fish, secs = T.t; T.fish = null; this.world.yard.aside(this.active, true); this.iceIn = T.ice; this.caughtBonus = secs < 6.5 ? ['Fast feet', 40] : secs < 11 ? ['Good hustle', 20] : null;
      if (this.rng.chance(0.04)) { this.gotAway('Missed it', T.weight); this.flags.reset(T); return this.leaveTip(); }
      this.lure.depth = this.lure.line = Math.max(6, this.spot.depth - 1.5); this.hooked(f, g); this.fight.line += Math.min(14, secs * 0.6); Object.assign(g, { hand: true, player: R });
    }
  },
  leaveTip() {
    if (!this.hunting() && this.flags.tips.some(t => t.up && t.fish)) { this.world.yard.aside(this.active, false); this.go('run'); this.ui.say('Another flag!', 2, 'big'); } else { this.t = 0; this.state = 'back'; this.prompt(); }
  },
  on_back(dt, inp, act, g) { this.flagEvents(dt, false); Object.assign(g, { player: this.run, kneel: true }); if (this.t > 1.1 && !(this.fading > 0)) { this.t = -9; this.fade(() => { this.world.yard.aside(this.active, false); this.home(); }); } }
};
