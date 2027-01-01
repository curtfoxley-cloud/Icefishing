import { clamp, lerp, makeRng } from './rng.js';
import { weightFor } from '../data/species.js';
import { judge } from '../data/limits.js';
import { TRIPS } from '../data/survival.js';
import { DECOYS, SPEAR, DAY, VISIT, FINE, TEMPER, THRASH, TUG, HOUSE } from '../data/spear.js';

// Spearing from a dark house, with no graphics, so it runs in Node. One unit is one foot.
// The water's surface is y = 0 and the floor is y = -depth. x runs to the right of the seat and z toward it.
//
// The spear flies along your line of sight. `eye` is where you look from, so whatever sits under the tines on
// the screen is what they hit, if it is still there when they arrive. Deep fish give it longer to leave.
const hyp = Math.hypot, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Win a Survival day on two lakes and the dark house is yours. Your first win on a lake gives you its gear and
// nothing else does, so the gear says which lakes you have won. That also counts wins from before spearing.
export const NEED = 2;
export const wonOn = s => Object.keys(TRIPS).filter(id => s.event?.gear?.[TRIPS[id].gear]);
export const isOpen = s => wonOn(s).length >= NEED;
// The save. `store.spear` is { owe: dollars of fines still to pay, n: mornings, kept, passed: good calls, best: [length, weight] or null, decoy, knows: lessons read }
const whole = (v, max) => (Number.isFinite(v) ? Math.round(clamp(v, 0, max)) : 0);
export function tidySpear(s) {
  const V = s.spear && typeof s.spear === 'object' ? s.spear : {}, b = Array.isArray(V.best) && V.best.every(Number.isFinite) && V.best[0] > 0 ? [clamp(V.best[0], 0, 99), clamp(V.best[1] ?? 0, 0, 199)] : null;
  s.spear = { owe: whole(V.owe, 1e4), n: whole(V.n, 1e6), kept: whole(V.kept, 1e6), passed: whole(V.passed, 1e6), best: b, decoy: typeof V.decoy === 'string' && Object.hasOwn(DECOYS, V.decoy) ? V.decoy : 'perch', knows: !!V.knows }; return s;
}

// Fines come out of the bank. E is the record book, which holds the bank. Returns { paid, owe }.
export function charge(s, E, n) { const paid = Math.min(E.cash, n); E.cash -= paid; s.spear.owe += n - paid; return { paid, owe: s.spear.owe }; }
export function settleUp(s, E) { const n = Math.min(E.cash, s.spear.owe); E.cash -= n; s.spear.owe -= n; return s.spear.owe; }

export class Spearing {
  constructor({ seed, decoy = 'perch', depth = 10, hole = { w: 5, d: 3 }, eye = { x: 0, y: 4.4, z: 0.9 }, minutes = DAY.minutes, hard = 'normal', kept = [], when } = {}) {
    this.rng = makeRng(seed); this.kind = decoy; this.lure = DECOYS[decoy]; this.depth = depth; this.hard = hard; this.today = [...kept]; this.when = when; this.hole = hole; this.eye = eye;
    this.left = minutes * 60; this.length = this.left; this.mode = 'watch'; this.clock = 0; this.fish = []; this.kept = []; this.fines = []; this.throws = 0; this.passed = 0; this.id = 0; this.visits = 0;
    this.aim = { x: 0.9, z: 0.5 }; this.hand = 0; this.decoy = { y: -4.6, want: -4.6, v: 0, dash: 0, go: 0, e: 0, life: 0, still: 9, x: 0.1, z: 0, turn: 0.4, knock: 0, pop: 0, nose: 0.4 };
    this.next = 7; this.events = [];
  }
  say(type, more) { this.events.push({ type, ...more }); }
  // Where the line of sight through the aim is, at height y.
  sight(y, a = this.aim) { const k = -y / this.eye.y; return { x: a.x + (a.x - this.eye.x) * k, y, z: a.z + (a.z - this.eye.z) * k }; }

  // The nearest place the spear can go. The ice is thick, so a spear aimed at the very edge would go through the wall.
  fit(t) { const k = 1 - SPEAR.rest / this.eye.y, one = (v, half, e) => clamp(v, (-half - e * (1 - k)) / k, (half - e * (1 - k)) / k); return { x: one(t.x, this.hole.w / 2 - 0.44, this.eye.x), z: one(t.z, this.hole.d / 2 - 0.34, this.eye.z) }; }

  get temper() { return TEMPER[this.hard] ?? TEMPER.normal; }
  // inp: { aim: {x, z} where the hand should go, work: one small tug on the decoy, swim: { x, z } up to 1 long, the way to swim it, depth: -1 to 1, throw, pull }
  step(dt, inp = {}) {
    this.events = []; this.clock += dt; if (this.mode === 'card' || this.mode === 'over') return this.events;
    this.left -= dt; this.moveHand(dt, inp); this.moveDecoy(dt, inp);
    if (this.mode === 'watch') {
      if (inp.throw) { this.mode = 'throw'; this.throws++; this.spear = { y: SPEAR.rest, v: SPEAR.fast, aim: { ...this.aim }, hit: null }; this.startle(); this.say('throw'); }
      else if (this.left <= 0) { this.mode = 'over'; this.say('over', { why: 'time' }); return this.events; }
    } else if (this.mode === 'throw') this.fly(dt); else if (this.mode === 'haul') this.haul(dt, inp);
    this.visit(dt); for (const f of this.fish) this.swim(f, dt); this.fish = this.fish.filter(f => !f.gone); return this.events;
  }
  moveHand(dt, inp) {
    const a = this.aim, { x, z } = this.fit(inp.aim ?? a); if (this.mode !== 'watch') { this.hand = 0; return; }
    let dx = (x - a.x) * (1 - Math.exp(-dt * 13)), dz = (z - a.z) * (1 - Math.exp(-dt * 13)); const go = hyp(dx, dz), cap = SPEAR.hand * dt; if (go > cap) { dx *= cap / go; dz *= cap / go; }
    a.x += dx; a.z += dz; this.hand = lerp(this.hand, Math.min(go, cap) / dt, 1 - Math.exp(-dt * 12));
  }
  moveDecoy(dt, inp) {
    const D = this.decoy, up = this.mode === 'watch', P = up && inp.swim, push = P ? Math.min(1, hyp(P.x, P.z)) : 0, r = hyp(D.x, D.z), home = Math.atan2(-D.z, -D.x);
    if (inp.work && up) { D.dash = TUG.dart; D.y += TUG.hop; D.pop = 1; D.still = 0; D.e += TUG.stir; if (r > 0.75 && Math.abs(turnTo(D.nose, home)) > 1.6) D.nose = home + this.rng.range(-0.5, 0.5); else D.nose = D.turn + this.rng.range(-0.3, 0.3); this.say('work'); }
    if (push > 0.08) { D.nose = Math.atan2(P.z, P.x); D.go = push; D.still = 0; D.e += dt * TUG.push * push; } else { D.go = 0; D.still += dt; }
    const aim = turnTo(D.turn, D.nose); D.turn += clamp(aim * TUG.spin * dt, -9 * dt, 9 * dt); D.dash = D.dash * Math.exp(-dt * TUG.stop);
    const speed = Math.max(D.dash, D.go * TUG.swim) * Math.max(0.15, Math.cos(clamp(Math.abs(aim), 0, 1.5))); D.v += (speed - D.v) * (1 - Math.exp(-dt * (speed > D.v ? 22 : TUG.quick))); D.pop = Math.max(0, D.pop - dt * 3.2);
    // It goes where its nose points until the line comes tight, then hangs back under the stick when you stop.
    D.x += Math.cos(D.turn) * D.v * dt; D.z += Math.sin(D.turn) * D.v * dt; const far = hyp(D.x, D.z), most = Math.min(TUG.reach, this.hole.w / 2 - 0.35, this.hole.d / 2 + 0.2); if (far > most) { const k = 1 - (1 - most / far) * (1 - Math.exp(-dt * 14)); D.x *= k; D.z *= k; } if (!D.go) { const k = Math.exp(-dt * 0.35); D.x *= k; D.z *= k; }
    D.want = clamp(D.want + (inp.depth ?? 0) * dt * 2.4, 1.2 - this.depth, -2.2); D.y += (D.want - D.y) * (1 - Math.exp(-dt * (inp.depth ? 6 : 1.8))); D.knock = Math.max(0, D.knock - dt * 1.4);
    D.e = Math.min(1.15, D.e * Math.exp(-dt * TUG.rest)); D.life += (Math.min(1, D.e) - D.life) * (1 - Math.exp(-dt * 4));
  }
  // Who comes by. A working decoy brings them sooner.
  visit(dt) {
    const big = this.fish.filter(f => f.kind !== 'perch').length; if (big > 1) return; this.next -= dt * (VISIT.idle + this.decoy.life * VISIT.call * this.lure.call) * this.temper.call; if (this.next > 0) return;
    this.next = this.rng.range(...VISIT.every); this.visits++; let kind = 'pike'; if (this.visits > 2) { let r = this.rng.next(); for (const [k, p] of VISIT.who) if ((r -= p) < 0) { kind = k; break; } }
    if (kind === 'perch') { const n = this.rng.int(4, 8), a = this.rng.range(0, 6.28); for (let i = 0; i < n; i++) this.add('perch', this.rng.range(6, 9.5), a + this.rng.range(-0.12, 0.12), i * 0.5); return; }
    // The first is a keeper and the second may not be, so a new player meets both.
    const S = VISIT.size[kind], len = this.visits === 1 ? this.rng.range(24, 27.5) : this.visits === 2 ? this.rng.range(33, 37) : clamp(S.median * (kind === 'pike' ? this.lure.size : 1) * Math.exp(S.spread * this.rng.normal()), S.min, S.max); this.add(kind, Math.round(len * 4) / 4, this.rng.range(0, 6.28));
  }
  add(kind, length, a, lag = 0) {
    const r = 10.5 + lag, R = this.rng, off = R.range(-2.6, 2.6), y = clamp(this.decoy.y - R.range(-1.2, 1.6), 0.7 - this.depth, -2), big = (length - 27) / 40;
    const f = { id: ++this.id, kind, length, L: length / 12, x: Math.cos(a) * r, z: Math.sin(a) * r, y, dir: a + Math.PI, v: 1.6, state: 'pass', t: 0, keen: R.range(0.8, 1.25), wary: 0, shy: kind === 'pike' ? clamp(0.75 + big + R.range(-0.2, 0.3) + this.lure.scare, 0.45, 1.7) : 0.9, bold: R.next(), lag, ride: R.range(-0.7, 0.45), near: 0, wait: R.range(3, 7), curl: 0, phase: R.range(0, 6), spin: R.chance(0.5) ? 1 : -1 };
    if (this.visits === 1) { f.shy = 0.55; f.keen = 1.4; } f.to = { x: -Math.cos(a) * 14 + Math.sin(a) * off, z: -Math.sin(a) * 14 - Math.cos(a) * off }; f.at = Math.atan2(f.z, f.x); this.fish.push(f); this.say('enter', { fish: f }); return f;
  }
  swim(f, dt) {
    const D = this.decoy, R = this.rng; f.t += dt; const was = f.dir, r = hyp(f.x, f.z), game = f.kind !== 'perch';
    // The tines are in the water. Swing them fast near a fish and it knows.
    if (this.mode === 'watch') { const s = this.sight(SPEAR.rest), close = clamp(1.6 - hyp(s.x - f.x, s.z - f.z) / 3) * clamp(1.5 + f.y / 9); if (this.hand > SPEAR.quiet) f.wary += (this.hand - SPEAR.quiet) * SPEAR.stir * close * f.shy * this.temper.shy * dt; }
    f.wary = Math.max(0, f.wary - dt * 0.05); if (f.wary >= 1 && !['bolt', 'pinned'].includes(f.state)) this.bolt(f, 'spook');
    if (f.react !== undefined && (f.react -= dt) <= 0) { f.react = undefined; if (f.state !== 'pinned') this.bolt(f, 'throw'); }
    let to = f.to, speed = 1.7, turn = 1.5, y = f.y;
    if (f.state === 'pass') {
      speed = game ? 1.9 : 1.4; if (!game) { y = D.y + f.ride; if (r < 6 && f.lag !== null && R.chance(dt * D.life)) f.to = { x: R.range(-14, 14), z: R.range(-14, 14) }; }
      else if (r < 8.5 && f.keen > 0 && R.chance(dt * (0.3 + D.life * 1.7 + (r < 4 ? 0.7 : 0)))) { f.state = 'come'; f.t = 0; }
      if (f.t > 4 && r > 11.5 + (f.lag ?? 0)) f.gone = true;
    } else if (f.state === 'come') {
      to = { x: 0, z: 0 }; y = this.level(f); speed = lerp(0.6, 2.3, clamp((r - 2) / 5)); f.keen -= dt * (D.life < TUG.quiet ? 0.07 : 0.005); if (r < 1.5 + f.L / 2) { f.state = 'look'; f.t = 0; f.at = Math.atan2(f.z, f.x); this.say('look', { fish: f }); } if (f.keen <= 0) this.leave(f);
    } else if (f.state === 'look') {
      // It hangs just off the decoy and stares. Small tugs hold it. Hard ones wear on it, and so does a dead decoy.
      f.near += dt; f.at += f.spin * dt * 0.09; const stand = 0.95 + f.L / 2; to = null; y = this.level(f); const tx = Math.cos(f.at) * stand, tz = Math.sin(f.at) * stand, e = 1 - Math.exp(-dt * 0.9); f.x += (tx - f.x) * e; f.z += (tz - f.z) * e;
      f.dir += clamp(turnTo(f.dir, Math.atan2(D.z * 0.4 - f.z, D.x * 0.4 - f.x)), -1, 1) * dt * 1.6; f.v = lerp(f.v, 0.25, 1 - Math.exp(-dt * 3));
      if (D.life > TUG.hard) f.wary += dt * 0.24 * f.shy * this.temper.shy; f.keen -= dt * (D.life < TUG.quiet ? 0.15 : D.life > TUG.hard ? 0.07 : 0.035) / this.lure.hold / this.temper.hold;
      if (f.t > f.wait && D.life > 0.1 && f.kind !== 'walleye') { f.t = 0; f.wait = R.range(6, 12); if (R.chance(0.35 + f.bold * 0.5)) { f.state = 'rush'; f.t = 0; } } if (f.keen <= 0) this.leave(f);
    } else if (f.state === 'rush') {
      to = { x: D.x, z: D.z }; y = D.y; speed = 7; turn = 9; const n = this.nose(f); if (hyp(n.x - D.x, n.z - D.z) < 0.35 || f.t > 0.9) { if (f.t <= 0.9) { D.knock = 1; D.dash = 2; D.y -= 0.2; this.say('bump', { fish: f }); } f.state = 'think'; f.t = 0; f.v = 0.4; }
    } else if (f.state === 'think') {      // it stops, not sure what it bit
      to = null; f.v = lerp(f.v, 0.1, 1 - Math.exp(-dt * 4)); f.near += dt; if (f.t > 1.7) { f.keen -= 0.3; f.wary = Math.max(0, f.wary - 0.2); if (f.keen <= 0) this.leave(f); else { f.state = 'swing'; f.t = 0; f.to = { x: Math.cos(f.dir + f.spin * 0.5) * 5.5, z: Math.sin(f.dir + f.spin * 0.5) * 5.5 }; } }
    } else if (f.state === 'swing') { speed = 2.4; y = this.level(f); if (hyp(f.x - f.to.x, f.z - f.to.z) < 1.2 || f.t > 5) { f.state = 'come'; f.t = 0; } }
    else if (f.state === 'leave') { speed = 2.2; if (r > 11.5) f.gone = true; } else if (f.state === 'bolt') { speed = 11; turn = 5; if (r > 12) f.gone = true; }
    else if (f.state === 'pinned') { f.phase += dt * 6; f.curl = Math.sin(this.clock * 13) * 0.5 * (f.fight ?? 1); return; }
    if (to) { const d = turnTo(f.dir, Math.atan2(to.z - f.z, to.x - f.x)); f.dir += clamp(d, -turn * dt, turn * dt); const slow = Math.abs(d) > 1 && f.state !== 'bolt' ? 0.55 : 1; f.v += (speed * slow - f.v) * (1 - Math.exp(-dt * (f.state === 'bolt' ? 7 : f.state === 'rush' ? 6 : 1.6))); f.x += Math.cos(f.dir) * f.v * dt; f.z += Math.sin(f.dir) * f.v * dt; }
    f.y += (clamp(y, 0.45 - this.depth, -1.5) - f.y) * (1 - Math.exp(-dt * (f.state === 'rush' ? 6 : 0.8))); f.curl = lerp(f.curl, clamp(turnTo(was, f.dir) / Math.max(dt, 1e-3) * 0.32, -0.7, 0.7), 1 - Math.exp(-dt * 6)); f.phase += dt * (3 + f.v * 2.4);
  }
  level(f) { return this.decoy.y + f.ride; }
  nose(f) { return { x: f.x + Math.cos(f.dir) * f.L / 2, z: f.z + Math.sin(f.dir) * f.L / 2 }; }
  leave(f) {
    f.state = 'leave'; f.t = 0; const a = f.dir + f.spin * this.rng.range(0.7, 1.6); f.to = { x: Math.cos(a) * 16, z: Math.sin(a) * 16 }; this.judged(f, 'leave');
  }
  // A fish that had a good look and went away. This is how you learn what 30 inches looks like.
  judged(f, how) {
    if (f.kind === 'perch' || f.near < 2.5 || f.told) return; f.told = true; const no = f.kind !== 'pike' || f.length > SPEAR.max; if (no && how === 'leave' && !f.shot) { this.passed++; } this.say('gone', { fish: f, how, good: no && how === 'leave' && !f.shot });
  }
  bolt(f, why) { f.state = 'bolt'; f.t = 0; f.v = Math.max(f.v, 2.5); const a = f.dir + this.rng.range(-0.5, 0.5); f.to = { x: f.x + Math.cos(a) * 30, z: f.z + Math.sin(a) * 30 }; if (f.kind !== 'perch') { this.judged(f, why); if (why === 'spook') this.say('spook', { fish: f }); } }
  // Every fish hears a throw. How soon it goes depends on how jumpy it already was.
  startle() { for (const f of this.fish) { if (hyp(f.x, f.z) > 9) continue; f.shot = true; f.react = Math.max(0.12, lerp(...SPEAR.react, clamp(f.wary + (f.shy - 0.8) * 0.35)) + (['rush', 'think'].includes(f.state) ? 0.2 : 0) + this.rng.range(-0.04, 0.06)) * this.temper.react; } }
  fly(dt) {
    const S = this.spear, was = S.y; S.v = SPEAR.slow + (S.v - SPEAR.slow) * Math.exp(-dt * SPEAR.drag); S.y -= S.v * dt; const floor = -this.depth;
    for (const f of this.fish) {
      if (f.kind === 'perch' || f.y > was || f.y < S.y) continue; const p = this.sight(f.y, S.aim), c = Math.cos(f.dir), s = Math.sin(f.dir), dx = p.x - f.x, dz = p.z - f.z, along = (dx * c + dz * s) / f.L, side = Math.abs(dz * c - dx * s);
      if (Math.abs(along) > 0.52 || side > SPEAR.reach + f.L * 0.045) { if (Math.abs(along) < 0.75 && side < 1.3) S.near = f; continue; }
      const t = 0.5 - along; if (t > 0.84) { S.tail = f; this.say('tail', { fish: f }); continue; }        // it slides off the tail
      S.hit = f; f.state = 'pinned'; f.react = undefined; f.pin = along; S.y = f.y; S.clean = t > 0.1 && t < 0.42; S.tear = 0; S.next = THRASH.first; S.from0 = { ...S.aim }; this.mode = 'haul'; this.pull = 0; this.say('hit', { fish: f, clean: S.clean }); return;
    }
    if (S.y <= floor + 0.05) { S.y = floor + 0.05; this.mode = 'haul'; this.pull = 0; const at = this.sight(floor, S.aim); this.next = Math.max(this.next, 5); this.say('miss', { at, near: S.tail ? 'tail' : S.near ? 'near' : null, fish: S.tail ?? S.near }); }
  }
  haul(dt, inp) {
    const S = this.spear, f = S.hit, from = (S.from ??= S.y); S.t = (S.t ?? 0) + dt;
    if (!f) { if (S.t > 0.5) this.pull += dt * 0.75; } else {
      // Above Easygoing it thrashes when you pull. Let up and it quits at once. Hold on and the tines slip out, sooner
      // if you hit it far back.
      const T = this.temper.tear, H = THRASH; f.fight = clamp(1.3 - this.pull);
      if (T) {
        S.slack = inp.pull ? 0 : (S.slack ?? 0) + dt;
        if (!S.wild) { S.tear = Math.max(0, S.tear - dt * H.heal); if (inp.pull && (S.next -= dt) <= 0) { S.wild = true; S.wildFor = 0; this.say('thrash', { fish: f }); } }
        else { S.wildFor += dt; if (inp.pull && S.wildFor > H.grace) S.tear += dt * T * (S.clean ? 0.8 : 1.5); if (S.slack >= H.calm || S.wildFor > H.most) { const eased = S.slack >= H.calm; S.wild = false; S.next = this.rng.range(...H.gap); this.say('calm', { fish: f, good: eased }); } }
        f.fight = S.wild ? (inp.pull ? 1.8 : 0.9) : 0.3;
      }
      if (S.tear >= 1) { f.shot = true; f.react = undefined; this.spear.hit = null; this.bolt(f, 'tore'); this.pull = 0; S.from = S.y; S.t = 0; this.say('tore', { fish: f }); return; }
      this.pull = clamp(this.pull + dt * (S.wild ? (inp.pull ? -THRASH.slip : 0) : inp.pull ? 0.5 / (0.8 + f.length / 60) : -0.04));
      // It comes up toward the middle of the hole, so a long fish does not scrape the ice.
      const k = clamp(this.pull) * 0.8; S.aim.x = lerp(S.from0.x, 0, k); S.aim.z = lerp(S.from0.z, 0.1, k);
    }
    S.y = lerp(from, SPEAR.rest, clamp(this.pull)); if (f) { const p = this.sight(S.y, S.aim); f.x = p.x - Math.cos(f.dir) * f.pin * f.L; f.z = p.z - Math.sin(f.dir) * f.pin * f.L; f.y = S.y; }
    if (this.pull < 1) return; this.spear = null; if (!f) { this.mode = 'watch'; this.say('ready'); return; } this.land(f, S.clean);
  }
  // A speared fish can't go back, so every one of them counts for something. The limits are the lake's own.
  land(f, clean) {
    f.gone = true; this.fish = this.fish.filter(x => x !== f); const weight = weightFor(f.kind, f.length), v = judge(HOUSE, { species: f.kind, length: f.length }, this.today, this.when), ok = f.kind === 'pike' && v.ok;
    const why = ok ? '' : f.kind === 'muskie' ? 'That is a muskie. The season is closed, and you may never spear one' : f.kind !== 'pike' ? 'That is a walleye. You may only spear pike here' : f.length > SPEAR.max ? `Too long. Pike over ${SPEAR.max} inches must go back here, and a speared pike can’t` : v.why;
    const c = { species: f.kind, length: f.length, weight, ok, why, clean, down: -f.y, fine: ok ? 0 : FINE.steps[Math.min(this.fines.length, FINE.steps.length - 1)] * (f.kind === 'muskie' ? FINE.muskie : 1) }; if (ok) this.today.push({ id: 'pike', length: f.length, lake: HOUSE }); (ok ? this.kept : this.fines).push(c); this.mode = 'card'; this.card = c; this.next = Math.max(this.next, 6); this.say('land', { catch: c }); return c;
  }
  // How many more pike the day allows
  get room() { let n = 0; const l = [...this.today]; while (n < SPEAR.limit && judge(HOUSE, { species: 'pike', length: 20 }, l, this.when).ok) { l.push({ id: 'pike', length: 20, lake: HOUSE }); n++; } return n; }
  // Put the catch away and go back to the hole.
  carryOn() { if (this.mode !== 'card') return; this.card = null; const why = !this.room ? 'limit' : this.fines.length >= SPEAR.strikes ? 'fined' : this.left <= 0 ? 'time' : null; this.mode = why ? 'over' : 'watch'; if (why) this.why = why; return why; }
}
