// The jig thief, and the noise that calls fish in: who steals and when, that a save and a moved journal keep it,
// and that hard pops bring pike and pounding brings eelpout without filling the pail faster.
import assert from 'node:assert/strict';
import { tidyThief, thiefAt, strikes, steal, nab, sizeOf } from '../src/thief.js';
import { tidyFry } from '../src/fry.js';
import { tidyKeep } from '../src/keep.js';
import { tidyGoals } from '../src/goals.js';
import { pack, unpack } from '../src/carry.js';
import { LAKES } from '../src/data/lakes.js';
import { LURES } from '../src/data/lures.js';
import { TALK } from '../src/data/bartalk.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { FlagLine } from '../src/sim/flags.js';
import { makeRng } from '../src/sim/rng.js';

const fresh = (landed = 20) => tidyThief(tidyFry(tidyKeep(tidyGoals({ journal: {}, points: 0, landed })))), yes = () => 0, copy = s => JSON.parse(JSON.stringify(s));
{
  const s = fresh(); assert(strikes(s, 'waxie', 'perch', 1, yes)); for (const [l, f, p] of [['spoon', 'perch', 1], ['waxie', 'walleye', 1], ['waxie', 'perch', 0]]) assert(!strikes(s, l, f, p, yes), `${l} ${f} ${p}`); assert(!strikes(fresh(3), 'waxie', 'perch', 1, yes), 'not on your first fish');
  assert.equal(steal(s, 'gull', 'wilson', 'waxie', () => 0.5), 1); assert.equal(steal(s, 'gull', 'wilson', 'spoon', yes), 2); const A = thiefAt(s, 'gull', 'wilson'); assert(A.length > 30 && A.length <= 40 && sizeOf(A).weight > 7); assert(!thiefAt(s, 'gull', 'hump')); assert(!strikes(s, 'waxie', 'perch', 1, yes), 'one at a time');
  assert.deepEqual(tidyThief(copy(s)).thief, s.thief); assert.deepEqual(unpack(pack(s)).thief, s.thief, 'it moves with the journal'); for (let i = 0; i < 40; i++) steal(s, 'gull', 'wilson', 'hook', yes); assert.equal(A.jigs.length, 12);
  const won = nab(s); assert.equal(won.points, 250); assert(won.up && s.fry.up.wall === 'thief' && s.fry.own.thief && !s.thief.at && s.thief.caught === 1); assert.deepEqual(unpack(pack(s)).fry.up, { wall: 'thief' });
  const t = fresh(); t.fry.own.neon = true; t.fry.up.wall = 'neon'; steal(t, 'gull', 'wilson', 'waxie', yes); assert(!nab(t).up && t.fry.up.wall === 'neon', 'it does not take down what you hung');
  for (const bad of [null, 5, { at: { lake: 'moon', spot: 'x', length: 30, jigs: ['waxie'] } }, { at: { lake: 'gull', spot: 'wilson', length: 30, jigs: ['constructor'] } }, { won: 'x', caught: -4 }]) assert.deepEqual(tidyThief({ thief: bad }).thief, { at: null, won: null, caught: 0 });
  assert(!('thief' in unpack(pack({ ...s, thief: undefined }))), 'an older code leaves yours alone');
}
assert.equal(new Set(TALK).size, TALK.length); assert(TALK.every(l => l.length < 90 && !/[.“”—]$/.test(l)));

// One rod for 20 minutes. `move` is the rod: gentle jigging, hard pops with a rest, or pounding the bottom.
const dt = 1 / 30, tri = (t, up, down) => (t < up ? t / up : t < up + down ? 1 - (t - up) / down : 0);
const MOVES = { gentle: t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.5 : 0; }, pops: t => { const c = t % 16; return c < 6 ? tri(c % 1.5, 0.25, 0.5) : c < 11 ? 0 : Math.max(0, Math.sin(c * 5)) * 0.4; }, pound: t => tri(t % 1.8, 0.4, 0.5) * 0.6 };
function outing(zone, time, seed, move, kit, thief) {
  const rng = makeRng(seed), sim = new FishSim({ zone, time, rng, air: 'clear' }), lure = new Lure(zone.depth, kit), by = {}, up = move === 'pound' ? 0 : 1.2; sim.pace = SOLO; sim.thief = thief ?? null; let busy = 0, hook = -1, n = 0, met = 0, calls = 0;
  for (let t = 0; t < 1200; t += dt) {
    if ((busy -= dt) > 0) continue; lure.update(dt, lure.line < zone.depth - up - 0.1 ? 0 : MOVES[move](t), 0, lure.line < zone.depth - up ? 1 : 0); sim.update(dt, lure);
    for (const e of sim.drain()) { if (e.type === 'strike') hook = 0.45; if (e.type === 'called') calls++; } if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { n++; by[f.species] = (by[f.species] ?? 0) + 1; if (f.thief) { met++; sim.thief = null; } lure.reset(); busy = 19; } }
  }
  return { n, by, met, calls };
}
const N = 60, mean = (spot, time, move, id, kit, thief) => { let n = 0, k = 0, met = 0, calls = 0; for (let i = 0; i < N; i++) { const o = outing(spot, time, 100 + i, move, kit, thief); n += o.n; k += o.by[id] ?? 0; met += o.met; calls += o.calls; } return { n: n / N, k: k / N, met: met / N, calls: calls / N }; };
const spot = (lake, id) => LAKES[lake].spots.find(s => s.id === id), show = (name, o, id) => console.log(`${name.padEnd(34)} ${o.n.toFixed(1)} fish, ${o.k.toFixed(1)} ${id}, called ${o.calls.toFixed(1)}`);
for (const [lake, s] of [['gull', 'wilson'], ['lotw', 'weeds']]) {
  const a = mean(spot(lake, s), 'day', 'gentle', 'pike', LURES.spoon), b = mean(spot(lake, s), 'day', 'pops', 'pike', LURES.spoon); show(`${lake}, gentle`, a, 'pike'); show(`${lake}, hard pops`, b, 'pike'); assert(a.calls === 0 && b.k > a.k * 1.2, 'pops bring pike'); assert(b.n < a.n * 1.15, 'but not more fish');
}
for (const [lake, s] of [['lotw', 'mud'], ['leech', 'walker']]) {
  const a = mean(spot(lake, s), 'night', 'gentle', 'eelpout', LURES.rattle), b = mean(spot(lake, s), 'night', 'pound', 'eelpout', LURES.rattle), c = mean(spot(lake, s), 'day', 'pound', 'eelpout', LURES.rattle); show(`${lake} at night, gentle`, a, 'eelpout'); show(`${lake} at night, pounding`, b, 'eelpout'); show(`${lake} by day, pounding`, c, 'eelpout'); // Walker Bay is mostly eelpout after dark already, so there is less room for pounding to add to
  assert(b.k > a.k * (a.k > a.n * 0.8 ? 1.04 : 1.1), 'pounding brings eelpout'); assert(b.n < a.n * 1.15); assert(c.k < b.k / 3, 'after dark');
}
{ const o = mean(spot('gull', 'wilson'), 'day', 'gentle', 'pike', LURES.spoon, { length: 36, weight: 13 }); console.log(`the thief bites a spoon at its spot in ${Math.round(o.met * 100)}% of 20 minute trips`); assert(o.met > 0.4 && o.met < 0.98); }
{ let hit = 0; for (let i = 0; i < 40; i++) { const rng = makeRng(i + 1), sim = new FishSim({ zone: spot('gull', 'wilson'), time: 'day', rng, air: 'clear' }); sim.thief = { length: 36, weight: 13 }; const F = new FlagLine({ sim, spot: spot('gull', 'wilson'), rng, places: [{}, {}, {}, {}], bait: 'hotdog' }); hit += Array.from({ length: 10 }, () => F.pick()).some(f => f.thief); } console.log(`and one of ten flags in ${Math.round(hit / 0.4)}%`); assert(hit > 20); }
console.log('the jig thief holds up');
