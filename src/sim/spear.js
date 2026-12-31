import { clamp, lerp, makeRng } from './rng.js';
import { weightFor } from '../data/species.js';
import { DECOYS, SPEAR, DAY, VISIT, PTS } from '../data/spear.js';

// Spearing from a dark house, with no graphics, so it runs in Node. One unit is one foot.
// The water's surface is y = 0 and the floor is y = -depth. x runs to the right of the seat and z toward it.
//
// The spear flies along your line of sight. `eye` is where you look from, so whatever sits under the tines on
// the screen is what they hit, if it is still there when they arrive. Deep fish give it longer to leave.
const hyp = Math.hypot, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const pikeOnly = kind => kind === 'pike';

export class Spearing {
  constructor({ seed, decoy = 'perch', depth = 10, hole = { w: 5, d: 3 }, eye = { x: 0, y: 4.4, z: 0.9 }, minutes = DAY.minutes } = {}) {
    this.rng = makeRng(seed); this.kind = decoy; this.lure = DECOYS[decoy]; this.depth = depth; this.hole = hole; this.eye = eye;
    this.left = minutes * 60; this.length = this.left; this.mode = 'watch'; this.clock = 0; this.fish = []; this.kept = []; this.fines = []; this.points = 0; this.throws = 0; this.passed = 0; this.id = 0; this.visits = 0;
    this.aim = { x: 0.9, z: 0.5 }; this.hand = 0; this.decoy = { y: -4.6, want: -4.6, a: 0, v: 0, life: 0, still: 9, x: 0.3, z: 0, turn: 0, knock: 0 };
    this.next = 7; this.events = [];
  }
  say(type, more) { this.events.push({ type, ...more }); }
  // Where the line of sight through the aim is, at height y.
  sight(y, a = this.aim) { const k = -y / this.eye.y; return { x: a.x + (a.x - this.eye.x) * k, y, z: a.z + (a.z - this.eye.z) * k }; }

  // inp: { aim: {x, z} where the hand should go, work: a tug on the decoy, depth: -1 to 1, throw, pull }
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
    const a = this.aim, w = this.hole.w / 2 - 0.15, d = this.hole.d / 2 - 0.15, t = inp.aim ?? a, x = clamp(t.x, -w, w), z = clamp(t.z, -d, d); if (this.mode !== 'watch') { this.hand = 0; return; }
    let dx = (x - a.x) * (1 - Math.exp(-dt * 13)), dz = (z - a.z) * (1 - Math.exp(-dt * 13)); const go = hyp(dx, dz), cap = SPEAR.hand * dt; if (go > cap) { dx *= cap / go; dz *= cap / go; }
    a.x += dx; a.z += dz; this.hand = lerp(this.hand, Math.min(go, cap) / dt, 1 - Math.exp(-dt * 12));
  }
  moveDecoy(dt, inp) {
    const D = this.decoy; if (inp.work && this.mode === 'watch') { D.v = Math.min(3.4, D.v + 1.7); D.still = 0; D.y += 0.12; this.say('work'); }
    D.still += dt; D.v *= Math.exp(-dt * 0.95); D.want = clamp(D.want + (inp.depth ?? 0) * dt * 2.2, 1.2 - this.depth, -2.2); D.y += (D.want - D.y) * (1 - Math.exp(-dt * 1.8));
    const live = clamp(D.v / 2.6); D.life += (live - D.life) * (1 - Math.exp(-dt * (live > D.life ? 1.6 : 0.5)));
    // It swims a ring under its line. The faster it goes, the wider the ring.
    const r = 0.22 + 0.36 * Math.min(2.2, D.v), w = D.v / Math.max(0.45, r); D.a += w * dt; const x = r * Math.cos(D.a), z = r * Math.sin(D.a); D.x += (x - D.x) * (1 - Math.exp(-dt * 5)); D.z += (z - D.z) * (1 - Math.exp(-dt * 5)); D.turn = D.a + Math.PI / 2; D.knock = Math.max(0, D.knock - dt * 1.4);
  }
  // Who comes by. A working decoy brings them sooner.
  visit(dt) {
    const big = this.fish.filter(f => f.kind !== 'perch').length; if (big > 1) return; this.next -= dt * (VISIT.idle + this.decoy.life * VISIT.call * this.lure.call); if (this.next > 0) return;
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
    if (this.mode === 'watch') { const s = this.sight(SPEAR.rest), close = clamp(1.6 - hyp(s.x - f.x, s.z - f.z) / 3) * clamp(1.5 + f.y / 9); if (this.hand > SPEAR.quiet) f.wary += (this.hand - SPEAR.quiet) * SPEAR.stir * close * f.shy * dt; }
    f.wary = Math.max(0, f.wary - dt * 0.05); if (f.wary >= 1 && !['bolt', 'pinned'].includes(f.state)) this.bolt(f, 'spook');
    if (f.react !== undefined && (f.react -= dt) <= 0) { f.react = undefined; if (f.state !== 'pinned') this.bolt(f, 'throw'); }
    let to = f.to, speed = 1.7, turn = 1.5, y = f.y;
    if (f.state === 'pass') {
      speed = game ? 1.9 : 1.4; if (!game) { y = D.y + f.ride; if (r < 6 && f.lag !== null && R.chance(dt * D.life)) f.to = { x: R.range(-14, 14), z: R.range(-14, 14) }; }
      else if (r < 8.5 && f.keen > 0 && R.chance(dt * (0.3 + D.life * 1.7 + (r < 4 ? 0.7 : 0)))) { f.state = 'come'; f.t = 0; }
      if (f.t > 4 && r > 11.5 + (f.lag ?? 0)) f.gone = true;
    } else if (f.state === 'come') {
      to = { x: 0, z: 0 }; y = this.level(f); speed = lerp(0.6, 2.3, clamp((r - 2) / 5)); f.keen -= dt * (D.life < 0.12 ? 0.07 : 0.005); if (r < 1.5 + f.L / 2) { f.state = 'look'; f.t = 0; f.at = Math.atan2(f.z, f.x); this.say('look', { fish: f }); } if (f.keen <= 0) this.leave(f);
    } else if (f.state === 'look') {
      // It hangs just off the decoy and stares. Small tugs hold it. Hard ones wear on it, and so does a dead decoy.
      f.near += dt; f.at += f.spin * dt * 0.09; const stand = 0.95 + f.L / 2; to = null; y = this.level(f); const tx = Math.cos(f.at) * stand, tz = Math.sin(f.at) * stand, e = 1 - Math.exp(-dt * 0.9); f.x += (tx - f.x) * e; f.z += (tz - f.z) * e;
      f.dir += clamp(turnTo(f.dir, Math.atan2(D.z * 0.4 - f.z, D.x * 0.4 - f.x)), -1, 1) * dt * 1.6; f.v = lerp(f.v, 0.25, 1 - Math.exp(-dt * 3));
      if (D.life > 0.72) f.wary += dt * 0.24 * f.shy; f.keen -= dt * (D.still > 3.5 ? 0.15 : D.life > 0.72 ? 0.07 : 0.035) / this.lure.hold;
      if (f.t > f.wait && D.life > 0.1 && f.kind !== 'walleye') { f.t = 0; f.wait = R.range(6, 12); if (R.chance(0.35 + f.bold * 0.5)) { f.state = 'rush'; f.t = 0; } } if (f.keen <= 0) this.leave(f);
    } else if (f.state === 'rush') {
      to = { x: D.x, z: D.z }; y = D.y; speed = 7; turn = 9; const n = this.nose(f); if (hyp(n.x - D.x, n.z - D.z) < 0.35 || f.t > 0.9) { if (f.t <= 0.9) { D.knock = 1; D.v = Math.max(D.v, 2.6); D.y -= 0.2; this.say('bump', { fish: f }); } f.state = 'think'; f.t = 0; f.v = 0.4; }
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
    if (f.kind === 'perch' || f.near < 2.5 || f.told) return; f.told = true; const no = f.kind !== 'pike' || f.length > SPEAR.max; if (no && how === 'leave' && !f.shot) { this.passed++; this.points += PTS.pass; } this.say('gone', { fish: f, how, good: no && how === 'leave' && !f.shot });
  }
  bolt(f, why) { f.state = 'bolt'; f.t = 0; f.v = Math.max(f.v, 2.5); const a = f.dir + this.rng.range(-0.5, 0.5); f.to = { x: f.x + Math.cos(a) * 30, z: f.z + Math.sin(a) * 30 }; if (f.kind !== 'perch') { this.judged(f, why); if (why === 'spook') this.say('spook', { fish: f }); } }
  // Every fish hears a throw. How soon it goes depends on how jumpy it already was.
  startle() { for (const f of this.fish) { if (hyp(f.x, f.z) > 9) continue; f.shot = true; f.react = Math.max(0.12, lerp(...SPEAR.react, clamp(f.wary + (f.shy - 0.8) * 0.35)) + (['rush', 'think'].includes(f.state) ? 0.2 : 0) + this.rng.range(-0.04, 0.06)); } }
  fly(dt) {
    const S = this.spear, was = S.y; S.v = SPEAR.slow + (S.v - SPEAR.slow) * Math.exp(-dt * SPEAR.drag); S.y -= S.v * dt; const floor = -this.depth;
    for (const f of this.fish) {
      if (f.kind === 'perch' || f.y > was || f.y < S.y) continue; const p = this.sight(f.y, S.aim), c = Math.cos(f.dir), s = Math.sin(f.dir), dx = p.x - f.x, dz = p.z - f.z, along = (dx * c + dz * s) / f.L, side = Math.abs(dz * c - dx * s);
      if (Math.abs(along) > 0.52 || side > SPEAR.reach + f.L * 0.045) { if (Math.abs(along) < 0.75 && side < 1.3) S.near = f; continue; }
      const t = 0.5 - along; if (t > 0.84) { S.tail = f; this.say('tail', { fish: f }); continue; }        // it slides off the tail
      S.hit = f; f.state = 'pinned'; f.react = undefined; f.pin = along; S.y = f.y; S.clean = t > 0.1 && t < 0.42; this.mode = 'haul'; this.pull = 0; this.say('hit', { fish: f, clean: S.clean }); return;
    }
    if (S.y <= floor + 0.05) { S.y = floor + 0.05; this.mode = 'haul'; this.pull = 0; const at = this.sight(floor, S.aim); this.next = Math.max(this.next, 5); this.say('miss', { at, near: S.tail ? 'tail' : S.near ? 'near' : null, fish: S.tail ?? S.near }); }
  }
  haul(dt, inp) {
    const S = this.spear, f = S.hit, from = (S.from ??= S.y); S.t = (S.t ?? 0) + dt;
    if (!f) { if (S.t > 0.5) this.pull += dt * 0.75; } else { f.fight = clamp(1.3 - this.pull); this.pull = clamp(this.pull + dt * (inp.pull ? 0.5 / (0.8 + f.length / 60) : -0.04)); }
    S.y = lerp(from, SPEAR.rest, clamp(this.pull)); if (f) { const p = this.sight(S.y, S.aim); f.x = p.x - Math.cos(f.dir) * f.pin * f.L; f.z = p.z - Math.sin(f.dir) * f.pin * f.L; f.y = S.y; }
    if (this.pull < 1) return; this.spear = null; if (!f) { this.mode = 'watch'; this.say('ready'); return; } this.land(f, S.clean);
  }
  // A speared fish can't go back, so every one of them counts for something.
  land(f, clean) {
    f.gone = true; this.fish = this.fish.filter(x => x !== f); const weight = weightFor(f.kind, f.length), rows = []; let ok = true, why = '';
    if (f.kind !== 'pike') { ok = false; why = f.kind === 'muskie' ? 'That was a muskie. The season is closed, and you may never spear one.' : 'That was a walleye. You may only spear pike here.'; rows.push(['Fine', -(f.kind === 'muskie' ? PTS.muskie : PTS.fine)]); }
    else if (f.length > SPEAR.max) { ok = false; why = `Too long. Mille Lacs pike over ${SPEAR.max} inches must go back, and a speared pike can't.`; rows.push(['Fine', -PTS.fine]); }
    else { rows.push([`${weight.toFixed(1)} lb pike`, PTS.fish + Math.round(weight * PTS.pound)]); if (clean) rows.push(['Hit behind the head', PTS.clean]); }
    const total = rows.reduce((a, r) => a + r[1], 0); this.points += total; const c = { species: f.kind, length: f.length, weight, ok, why, clean, rows, total }; (ok ? this.kept : this.fines).push(c); this.mode = 'card'; this.card = c; this.next = Math.max(this.next, 6); this.say('land', { catch: c }); return c;
  }
  // Put the catch away and go back to the hole.
  carryOn() { if (this.mode !== 'card') return; this.card = null; const why = this.kept.length >= SPEAR.limit ? 'limit' : this.fines.length >= SPEAR.strikes ? 'fined' : this.left <= 0 ? 'time' : null; this.mode = why ? 'over' : 'watch'; if (why) this.why = why; return why; }
}
