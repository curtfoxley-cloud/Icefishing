import { clamp } from './rng.js';
import { gear } from './lure.js';

export const LINE_TEST = 8;           // lb
export const DRAG = { min: 1, max: 9, step: 0.5, start: 4 };

// Line tension is the whole fight. The fish pulls, the reel and the rod pull
// back, and the drag gives line when the total goes over its setting.
export class Fight {
  constructor({ fish, depth, rng, difficulty }) {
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
    this.slip = 0; this.atHole = false; this.lastLift = 0;
    this.result = null; this.events = [];
  }
  get tired() { return 1 - this.stamina / this.maxStamina; }

  // might: extra pull from the angler, 0 for none. shaky: how much the hands tremble.
  update(dt, { reel, lift, drag, might = 0, shaky = 0 }) {
    if (this.result) return;
    const { rng, fish } = this, f = fish.sp.fight;
    this.t += dt; this.stateT -= dt;
    const fresh = clamp(this.stamina / this.maxStamina);
    if (this.stateT <= 0) {
      if (this.state === 'run') {
        this.state = 'hold';
        this.stateT = rng.range(...f.runEvery) * (1.5 - 0.5 * fresh);
      } else if (this.stamina > this.maxStamina * 0.06) {
        this.state = 'run';
        this.stateT = rng.range(...f.runFor) * (0.45 + 0.55 * fresh);
        this.spin = rng.range(0.5, 1.6) * (rng.chance(0.5) ? 1 : -1);
        this.events.push({ type: 'run' });
      } else this.stateT = 3;
    }
    const running = this.state === 'run';
    const vigor = 0.32 + 0.68 * fresh;
    let pull = this.power * vigor * (running ? 1 : f.style === 'anchor' ? 0.62 : 0.34);
    const shake = Math.sin(this.t * f.shakeHz * Math.PI * 2) * (0.6 + 0.4 * Math.sin(this.t * 1.7));
    pull *= 1 + shake * f.shake * (running ? 0.22 : 0.4) * vigor;

    const liftVel = clamp((lift - this.lastLift) / Math.max(dt, 1e-3), -4, 4);
    this.lastLift = lift;
    const reelPull = reel ? (0.8 + 0.5 * Math.sqrt(fish.weight)) * (running ? 1.8 : 1) : 0;
    let want = pull * (0.55 + 0.45 * lift) + reelPull + Math.max(0, liftVel) * (0.5 + 0.35 * Math.sqrt(fish.weight));
    if (!reel && !running && liftVel < -0.35) want *= 0.15;     // dropping the rod gives slack
    if (shaky) want = Math.max(0, want + shaky * (0.35 + 0.4 * Math.sqrt(fish.weight)) * Math.sin(this.t * 31) * Math.max(0, Math.sin(this.t * 2.3) + 0.3));
    this.tension += (want - this.tension) * Math.min(1, dt * 9);

    // Drag slips, or the fish gives ground.
    this.slip = 0;
    // Cranking while a fish runs locks the spool, so the drag cannot help you.
    this.locked = reel > 0 && running;
    if (this.tension > drag && !this.locked) {
      this.slip = Math.min(f.runSpeed * 1.25, (this.tension - drag) * 1.5 + (running ? f.runSpeed * 0.45 : 0));
      this.line += this.slip * dt;
      this.tension = Math.min(this.tension, drag + (this.tension - drag) * 0.55);
    }
    if (reel && this.slip < 0.5) {
      const give = clamp(1 - this.tension / (drag * 1.35), 0.12, 1);
      this.line -= 3.3 * (1 + might) * this.gear * reel * give * (running ? 0.35 : 1) * dt;
    }
    if (liftVel > 0 && !running && this.slip < 0.5) this.lineLift = lift;
    this.line = clamp(this.line, 0.6, this.depth + 70);

    this.stamina = Math.max(0, this.stamina - dt * (1 + might) * (0.22 * this.tension + (running ? 0.5 : 0.08)));

    // Too tight for too long parts the line. A loose line lets the hook fall out.
    const over = this.tension / LINE_TEST;
    this.strain = clamp(this.strain + dt * (over > 0.8 ? Math.min(0.55, 0.25 + (over - 0.8) * 2.2) : -0.7), 0, 1);
    this.worst = Math.max(this.worst, this.strain);
    if (this.strain >= 1) return this.end('broke');
    this.slackT = this.tension < 0.3 ? this.slackT + dt : Math.max(0, this.slackT - dt * 2);
    if (this.slackT > 1.6 && rng.chance(dt * 0.6)) return this.end('spit');

    this.side += this.spin * dt * (running ? 1.4 : 0.35);
    const far = Math.max(0, this.line - this.depth);
    this.reach += ((running ? 2.2 : 0.7) + far - this.reach) * Math.min(1, dt * 1.5);

    const was = this.atHole;
    this.atHole = this.line < (was ? 3.4 : 2.2);
    if (this.atHole && !was) this.events.push({ type: 'surface' });
    if (this.atHole && running && this.stamina > this.maxStamina * 0.3) this.line += f.runSpeed * dt * 0.8;
  }

  // Lift the fish through the hole. A green fish of any size bolts instead.
  land() {
    if (!this.atHole || this.result) return false;
    if (this.fish.weight < 1.2 || this.stamina < this.maxStamina * 0.4) { this.end('landed'); return true; }
    this.state = 'run'; this.stateT = 1.4; this.line += 1.5;
    this.stamina -= this.maxStamina * 0.1;
    this.events.push({ type: 'bolt' });
    return false;
  }
  end(r) { this.result = r; this.events.push({ type: r }); }
  drain() { const e = this.events; this.events = []; return e; }
}
