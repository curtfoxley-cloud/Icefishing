import { clamp } from './rng.js';
import { gear } from './lure.js';
import { MOODS, drawMood, drawRun, runPull, uneven } from './moods.js';

export const LINE_TEST = 8;           // lb
export const DRAG = { min: 1, max: 9, step: 0.5, start: 3 };
// thumb: pounds your thumb adds to the drag. burst: extra pounds in a good fish's run.
// surge: the share a really big fish adds on top. Both come only while the reel is free. A set drag
// soaks them up, and a stiff one does not. Cranking against a run is hard enough on the line already.
// wear: how fast a run against the drag tires a fish. close: feet of line that no longer stretch.
// long: how much longer a good fish runs when the reel lets it. A thumb on the spool turns a run: the fish
// pulls `fight` times as hard, and after a second or so it gives up. `beat` is the stamina that costs it, and
// for `open` seconds it comes your way and reels in `gain` times as fast. With a thumb on, the reel only does `rub`.
export const FEEL = { thumb: 2.5, burst: 2.4, surge: 0.5, wear: 0.12, close: 9, long: 0.8, fight: 1.4, beat: 0.09, open: 2.2, gain: 1.7, rub: 0.35 };
// What a fish may do besides run. again: the chance of another run right behind the first, and it drops by `fade` each time.
// charge: the most often a fish swims at you in place of a run. Each fish has its own number under it. feint: a nod with no run behind it.
// firm evens out the pull of a run, so a mixed bag of fights costs about as many fish as the old, even ones did.
// dives: how many times a good fish dives at the hole, as the odds of 0, 1 and 2. `old` is Old Timer and Uff Da.
const TRICKS = {
  easy: { firm: 0.96, again: 0.25, fade: 0.5, charge: 0.2, rush: [0.7, 1.2], feint: 0, dives: [0.8, 0.2, 0] },
  old: { firm: 1.12, again: 0.52, fade: 0.54, charge: 0.42, rush: [1.1, 2.6], feint: 0.14, dives: [0.25, 0.53, 0.22] }
};
const RED = 0.8;                      // the share of the line's strength where it starts to give

// How a drag setting suits a line that can hold `test` pounds right now.
export const dragFit = (drag, test) => drag > test * RED ? 'over' : drag > test * 0.6 ? 'tight' : drag < test * 0.25 ? 'loose' : 'good';

// Line tension is the whole fight. The fish pulls, the reel and the rod pull
// back, and the drag gives line when the total goes over its setting.
export class Fight {
  constructor({ fish, depth, rng, difficulty, strong = 1, teeth = 1 }) {      // strong, teeth: what better line and a leader do
    this.strong = strong; this.teeth = teeth;
    this.fish = fish; this.rng = rng; this.diff = difficulty;
    const f = fish.sp.fight, w = fish.weight;
    this.power = f.strength * (0.55 + 1.32 * Math.pow(w, 0.62)) * difficulty.fight;   // lb at full burst
    this.maxStamina = this.stamina = f.stamina * (2.4 + 8.5 * Math.pow(w, 0.8)) * difficulty.fight;
    this.line = depth; this.depth = depth; this.gear = gear(depth);
    this.tension = this.power * 0.6;
    this.state = 'run'; this.stateT = 0.9;
    this.strain = 0; this.worst = 0; this.slackT = 0; this.t = 0;
    this.side = rng.range(0, Math.PI * 2); this.spin = rng.range(-1, 1);
    this.reach = 0;                   // how far off centre the fish is, ft
    this.slip = 0; this.held = DRAG.start; this.thumb = 0; this.took = 0; this.turn = 0; this.open = 0; this.atHole = false; this.lastLift = 0;
    this.result = null; this.events = [];
    // Old Timer. `grit` is how much of a fight this fish has in it: nothing for a panfish,
    // all of it at six pounds. `hold` is how well the hook is set, and `fray` is how far a
    // pike has chewed through the line. Both lower what the line can take.
    this.old = !!difficulty.old; this.hold = fish.hold ?? 0.9; this.fray = 0; this.warned = 0; this.grit = this.old ? clamp((w - 0.3) / 6) ** 0.6 : 0;
    this.flesh = LINE_TEST * (0.4 + (1 - 0.4) * clamp(w / 5)) * (0.5 + 0.55 * this.hold);      // what the hook can take before it tears out
    // Its own way to fight. See moods.js
    const T = this.tricks = TRICKS[this.old ? 'old' : 'easy'], sly = this.old ? this.grit : this.heft; this.mood = drawMood(f.style, rng); this.way = MOODS[this.mood]; this.chain = 0; this.runs = 1; this.dived = 0;
    this.charges = sly > 0.05 ? rng.range(0, T.charge) : 0; this.dives = 0; if (sly > 0.18) { const q = rng.next(); this.dives = q < T.dives[0] ? 0 : q < T.dives[0] + T.dives[1] ? 1 : 2; }
    this.wakeAt = this.mood === 'sleeper' && w > 1 ? depth * rng.range(0.25, 0.75) : 0;      // feet of line left when a sleeper wakes up
    this.leg = drawRun(rng); this.stateT = this.legT = this.wakeAt ? 0.4 : rng.range(0.5, 1.4);
    if (this.old) { this.power *= 1.45 - 0.4 * this.grit; this.maxStamina = this.stamina *= 1.1 + 0.15 * this.grit; if (this.hold < 0.45) this.events.push({ type: 'barely' }); }
  }
  // How much of a run this fish has in it: nothing for a panfish, all of it by three and a half pounds.
  get heft() { return clamp((this.fish.weight - 1) / 2.5); }
  // Little line is out, so there is no stretch left to soften a run.
  get close() { return clamp((FEEL.close - this.line) / (FEEL.close - 2)) * this.heft; }
  // How the drag suits this fish. A fish that can't pull that hard is safe on any setting.
  fit(drag) { const f = dragFit(drag, this.test); return f === 'over' && this.power + FEEL.burst * this.heft < this.test * RED ? 'tight' : f; }
  // The one thing the player most needs to hear about the line.
  call(reel) {
    const running = this.state === 'run';
    if (this.strain > 0.02) return this.locked ? 'locked' : this.thumb ? 'thumbed' : this.held > this.test * RED ? 'over' : 'hot';
    if (this.tension < 0.35 || this.state === 'charge') return 'slack';
    if (running && this.fit(this.held - FEEL.thumb * this.thumb) === 'over') return 'stiff';
    if (this.open) return 'turned';
    if (this.thumb && (running ? this.heft > 0 : reel)) return running ? 'turning' : 'rubbing';
    if (this.slip > 0.15) return running ? 'taking' : reel ? 'slipping' : 'good';
    return 'good';
  }
  // Pounds the line, or the hook, can take right now.
  get test() { return this.strong * (this.old ? Math.min(LINE_TEST * (1 - this.fray), this.flesh) : LINE_TEST); }
  get tired() { return 1 - this.stamina / this.maxStamina; }

  // thumb: a thumb pressed on the spool, 0 to 1. might: extra pull from the angler, 0 for none. shaky: how much the hands tremble.
  update(dt, { reel, lift, drag, thumb = 0, might = 0, shaky = 0 }) {
    if (this.result) return;
    const { rng, fish } = this, f = fish.sp.fight;
    const fresh = clamp(this.stamina / this.maxStamina);
    // A run lasts longer when the reel lets it go.
    this.t += dt; this.stateT -= dt / (this.state === 'run' && !reel ? 1 + FEEL.long * this.heft : 1); this.open = Math.max(0, this.open - dt);
    // Lean on the spool, and the run ends early. Let up for a moment and you keep most of what you gained.
    if (this.state !== 'run') this.turn = 0;
    else if (this.heft > 0 && !this.diving) {
      this.turn = clamp(this.turn + dt * (thumb && !reel ? thumb / (0.45 + 0.55 * this.heft * fresh + 0.02 * Math.min(30, fish.weight)) : -0.4));
      if (this.turn >= 1) { this.turn = 0; this.open = FEEL.open; this.chain = 0; this.warned = 0; this.state = 'hold'; this.stateT = FEEL.open + rng.range(...f.runEvery) * uneven(rng) * this.way.gap * (1.2 - 0.5 * fresh); this.spin *= -1; this.stamina = Math.max(0, this.stamina - this.maxStamina * FEEL.beat); this.events.push({ type: 'turned' }); }
    }
    // A sleeper has come along quietly. Now it finds out what is going on.
    if (this.wakeAt && this.line < this.wakeAt && this.state === 'hold') { this.wakeAt = 0; this.stateT = this.old ? 0.54 : 0; this.warned = 0; this.woke = true; this.events.push({ type: 'wake' }); }
    // A heartbeat before a run, the rod tip nods. That is the time to let go of the reel. Once in a while nothing comes of it.
    const strong = this.stamina > this.maxStamina * 0.06, room = this.line > 5 && this.line < this.depth - 1, rush = () => room && !this.woke && rng.chance(this.charges);
    if (this.old && this.grit > 0.05 && !this.warned && this.stateT < 0.55 && this.state === 'hold' && strong) { this.warned = 1; this.next = rush() ? 'charge' : this.runs > 2 && !this.woke && rng.chance(this.tricks.feint) ? 'feint' : 'run'; if (this.next !== 'charge') this.events.push({ type: 'nod' }); }
    if (this.stateT <= 0) {
      const next = this.warned ? this.next : strong && !this.old && this.state === 'hold' && rush() ? 'charge' : 'run'; this.warned = 0; this.next = null;
      if (this.state === 'run' && !this.diving && (this.old ? this.grit > 0.15 : this.heft > 0.2) && fresh > 0.3 && rng.chance(this.tricks.again * (this.old ? 0.45 + 0.55 * this.grit : this.heft) * this.way.more * this.tricks.fade ** this.chain)) {      // another run, right behind the last
        this.chain++; this.bolt(rng.range(...f.runFor) * 0.8); if (rng.chance(0.7)) this.spin *= -1; this.events.push({ type: 'again' });
      } else if (this.state === 'run' || this.state === 'charge') {
        this.chain = 0;
        this.state = 'hold';
        this.stateT = rng.range(...f.runEvery) * uneven(rng) * (this.wakeAt ? 2 : this.way.gap) * (1.5 - 0.5 * fresh) * (this.old ? 1 - 0.3 * this.grit : 1);
      } else if (next === 'feint') this.stateT = rng.range(0.7, 2.2);
      else if (next === 'charge') { this.state = 'charge'; this.stateT = rng.range(...this.tricks.rush); this.events.push({ type: 'charge' });
      } else if (strong) {
        this.bolt(rng.range(...f.runFor) * (0.45 + 0.55 * fresh)); this.woke = false;
        this.spin = rng.range(0.5, 1.6) * (rng.chance(0.5) ? 1 : -1);
        this.events.push({ type: 'run' });
      } else this.stateT = 3;
    }
    const running = this.state === 'run', charging = this.state === 'charge';
    const vigor = this.diving ? 1 : 0.32 + 0.68 * fresh; if (!running) this.diving = false;
    let pull = this.power * vigor * (running ? this.diving ? 1 : this.tricks.firm * this.way.hard * runPull(this.leg, 1 - this.stateT / this.legT) : (f.style === 'anchor' ? 0.62 : 0.34) * (this.wakeAt ? 0.7 : this.way.rest));
    const shake = Math.sin(this.t * f.shakeHz * Math.PI * 2) * (0.6 + 0.4 * Math.sin(this.t * 1.7));
    pull *= 1 + shake * f.shake * (running ? 0.22 : 0.4) * vigor;
    if (running && !reel) pull = (pull + (FEEL.burst * this.heft + FEEL.surge * this.power * clamp((fish.weight - 4) / 5)) * vigor) * (1 + 0.3 * this.close);

    if (running && thumb && !reel && this.heft > 0) pull *= 1 + (FEEL.fight - 1) * thumb;
    if (this.open) pull *= 0.5;

    const liftVel = clamp((lift - this.lastLift) / Math.max(dt, 1e-3), -4, 4);
    this.lastLift = lift;
    const reelPull = reel ? (0.8 + 0.5 * Math.sqrt(fish.weight)) * (running ? 1.8 : 1) : 0;
    let want = pull * (0.55 + 0.45 * lift) + reelPull + Math.max(0, liftVel) * (0.5 + 0.35 * Math.sqrt(fish.weight));
    if (!reel && !running && liftVel < -0.35) want *= 0.15;     // dropping the rod gives slack
    if (charging) want = reel ? want * 0.6 : 0.05;       // it swims at you, and only the reel keeps up
    if (shaky) want = Math.max(0, want + shaky * (0.35 + 0.4 * Math.sqrt(fish.weight)) * Math.sin(this.t * 31) * Math.max(0, Math.sin(this.t * 2.3) + 0.3));
    this.tension += (want - this.tension) * Math.min(1, dt * 9);

    // Drag slips, or the fish gives ground.
    this.slip = 0; this.thumb = thumb; const held = this.held = drag + FEEL.thumb * thumb;
    // Cranking while a fish runs locks the spool, so the drag cannot help you.
    this.locked = reel > 0 && running;
    if (this.tension > held && !this.locked) {
      this.slip = Math.min(f.runSpeed * 1.25, (this.tension - held) * 1.5 + (running ? f.runSpeed * 0.45 : 0));
      this.line += this.slip * dt;
      this.tension = Math.min(this.tension, held + (this.tension - held) * 0.55);
    }
    if (reel && this.slip < 0.5) {
      const give = clamp(1 - this.tension / (held * 1.35), 0.12, 1);
      this.line -= 3.3 * (1 + might) * this.gear * reel * give * (running ? 0.35 : 1) * (this.open ? FEEL.gain : 1) * (thumb ? FEEL.rub : 1) * dt;
    }
    if (liftVel > 0 && !running && this.slip < 0.5) this.lineLift = lift;
    this.line = clamp(this.line, 0.6, this.depth + 70);

    // Every foot a fish drags off the spool costs it, and a firmer drag makes each foot cost more.
    if (running) { if (!this.ran) this.took = 0; this.took += this.slip * dt; } this.ran = running;      // feet taken in this run
    this.stamina = Math.max(0, this.stamina - dt * (1 + might) * (0.22 * this.tension + (running ? 0.5 + FEEL.wear * this.slip * this.tension : 0.08)));

    // Too tight for too long parts the line. A loose line lets the hook fall out.
    const over = this.tension / this.test, bite = this.old || held > this.test * RED && !this.locked ? 0.75 : 0;
    this.strain = clamp(this.strain + dt * (this.t < 1.6 ? 0.35 : 1) * (over > RED ?   /* a moment to find the reel */ Math.min(0.55 + bite, 0.25 + (over - RED) * (2.2 + 2 * bite)) : -0.7), 0, 1);
    this.worst = Math.max(this.worst, this.strain);
    if (this.strain >= 1) return this.end(this.old && this.flesh < LINE_TEST * (1 - this.fray) ? 'pulled' : 'broke');
    if (this.old && fish.sp.teeth) {
      const was = this.fray; this.fray += dt * fish.sp.teeth * this.teeth * Math.max(0, this.tension - 2.2) * (running ? 1.6 : 1);
      if (was < 0.16 && this.fray >= 0.16) this.events.push({ type: 'teeth' }); if (this.fray >= 0.5) return this.end('bitten');
    }
    this.slackT = this.tension < 0.3 ? this.slackT + dt : Math.max(0, this.slackT - dt * 2);
    if (this.old ? this.slackT > 1 && rng.chance(dt * (0.6 + 1.4 * this.grit) * (1.5 - this.hold)) : this.slackT > 1.6 && rng.chance(dt * 0.6)) return this.end('spit');

    this.side += this.spin * dt * (running ? 1.4 : 0.35);
    const far = Math.max(0, this.line - this.depth);
    this.reach += ((running ? 2.2 : 0.7) + far - this.reach) * Math.min(1, dt * 1.5);

    const was = this.atHole;
    this.atHole = this.line < (was ? 3.4 : 2.2);
    if (this.atHole && !was) this.events.push({ type: 'surface' });
    // A good fish sees the light and goes back down, tired or not. Some do it twice, and some never do.
    if (this.atHole && !this.diving && this.dives > 0) { this.dives--; this.dived++; this.diving = true; this.state = 'run'; this.warned = 0; this.stateT = this.legT = rng.range(0.8, 1.9) + (this.old ? this.grit * 0.7 : 0); this.spin = rng.range(0.8, 1.6) * (rng.chance(0.5) ? 1 : -1); this.line = Math.max(this.line, 3.5); this.stamina = Math.max(this.stamina, this.maxStamina * 0.16); this.events.push({ type: 'dive' }); }
    if (this.atHole && running && this.stamina > this.maxStamina * 0.3) this.line += f.runSpeed * dt * 0.8;
  }

  // Start a run that lasts about this many seconds
  bolt(secs) { this.state = 'run'; this.runs++; this.leg = drawRun(this.rng); this.stateT = this.legT = secs * uneven(this.rng) * this.way.len; }
  // Lift the fish through the hole. A green fish of any size bolts instead.
  land() {
    if (!this.atHole || this.result) return false;
    if (this.fish.weight < 1.2 || this.stamina < this.maxStamina * 0.4) { this.end('landed'); return true; }
    this.state = 'run'; this.leg = drawRun(this.rng); this.stateT = this.legT = this.rng.range(0.9, 2); this.line += 1.5;
    this.stamina -= this.maxStamina * 0.1;
    this.events.push({ type: 'bolt' });
    return false;
  }
  end(r) { this.result = r; this.events.push({ type: r }); }
  drain() { const e = this.events; this.events = []; return e; }
}
