// The Survival trip without any graphics: the rules, the save, and thousands of days played by simple bots.
// Run: npm run survival [trips for each bot]
import assert from 'node:assert/strict';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { tidyFry } from '../src/fry.js';
import { book } from '../src/event/book.js';
import { pack, unpack } from '../src/carry.js';
import { hardWay, hasPainted, reward } from '../src/sim/reward.js';
import { deep, heading, layWay, left, rode, toward, WAY } from '../src/sim/way.js';
import { GEAR } from '../src/data/event.js';
import { GOALS, PACK, SURVIVAL as K, TRIPS, USUAL } from '../src/data/survival.js';
import { LAKES } from '../src/data/lakes.js';
import { LURES } from '../src/data/lures.js';
import { WEATHER } from '../src/data/weather.js';
import { SPECIES } from '../src/data/species.js';
import { feel } from '../src/data/weather.js';
import { judge } from '../src/data/limits.js';
import { FishSim } from '../src/sim/fishSim.js';
import { Deadstick } from '../src/sim/deadstick.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';
import { biteOf, bored, fix, fixTime, fought, holdOf, holeGas, worn, airAt, bearing, change, drink, fry, hot, panFish, sipping, chillAt, cracked, clock, eat, goalOf, helps, midway, milesTo, newTrip, pass, plan, placeOf, plunge, radio, reserve, route, setOff, span, spend, stake, stuck, tidySurvival, timeAt } from '../src/sim/survival.js';

// ---- the rules ----
const day = plan(1, 7), S = newTrip(day), spots = LAKES.lotw.spots;
assert.deepEqual(plan(1, 7), day, 'the same seed is the same day'); assert.equal(S.gas, TRIPS.lotw.gas + 20); assert.equal(S.food, 3); assert(S.has.heater && !S.has.spud);
assert.equal(clock(8), '8:00 AM'); assert.equal(clock(12.5), '12:30 PM'); assert.equal(clock(13), '1:00 PM'); assert.equal(span(1.5), '1 h 30 min'); assert.equal(span(0.25), '15 min');
assert(milesTo('landing', 'mud', 'lotw') < milesTo('landing', 'deep', 'lotw') && milesTo('landing', 'deep', 'lotw') < milesTo('landing', 'reef', 'lotw'), 'the ladder of risk'); assert.equal(midway('mud', 'deep', 'lotw').length, 2); assert(Math.abs(bearing('landing', 'mud', 'lotw')) < 0.6, 'out is north');
for (let seed = 1; seed < 3000; seed++) {
  const d = plan(seed, seed); assert(d.sky.length > 1 && GOALS[d.goal]); d.sky.forEach((w, i) => assert(WEATHER[w.air] && (!i || w.at > d.sky[i - 1].at))); assert.notEqual(d.sky[0].air, 'heavy');
  const t = newTrip(d); let last = 0; for (; t.hour < K.dark; t.hour += 0.25) { const r = radio(t); if (r) assert(r.at >= t.hour - 1e-9 && WEATHER[r.air]); assert(chillAt(t) > 0 && chillAt(t, true) > chillAt(t)); last++; } assert(last > 30);
}
const r1 = route(S, 'mud', 'road'), r2 = route(S, 'mud', 'straight'); assert(r1.gas > r2.gas && r1.hours > r2.hours && r1.ok); setOff(S, r1); assert.equal(S.at, 'mud'); assert(!stuck(S) && reserve(S) > 4);
S.gas = 2; assert(stuck(S)); S.gas = reserve(S) + 0.5; S.heat = true; assert(pass(S, 0.5).includes('saver') && !S.heat && !stuck(S), 'the heater leaves you the gas to get home');
S.warm = 0.5; assert(eat(S) && S.warm > 0.8); S.food = 0; assert(!eat(S)); S.warm = 0.3; assert(plunge(S), 'too cold already'); S.soak = 0; const end = newTrip(day); end.at = 'mud'; assert(pass(end, 20).at(-1) === 'cold' || end.hour >= K.late); assert.equal(spend({ bait: 0 }, 'bait'), 0);
{ const G = { ...newTrip(day), goal: 'eyes' }, f = id => ({ id, length: 15, weight: 1, spot: 'mud' }); assert(helps(G, f('walleye')) && !helps(G, f('perch'))); G.pail = Array(5).fill(f('sauger')); assert(goalOf(G).done && !helps(G, f('walleye')), 'done is done'); }
for (const g of Object.values(GOALS)) assert(g.word && g.text);
const c = newTrip(day, ['lures', 'spud', 'screen']); assert.equal(c.lures, K.kit.lures + 3); assert(c.has.spud && c.has.screen && chillAt(c) < chillAt(newTrip(day)));
// ---- keeping warm ----
{ const T = newTrip(day, ['dry', 'heater', 'gas']); T.at = 'mud'; T.warm = 0.5; const cold = chillAt(T); assert.equal(T.cups, K.kit.cups); assert(drink(T) && Math.abs(T.warm - 0.6) < 1e-9 && sipping(T) && !drink(T), 'one cup at a time'); assert(chillAt(T) < cold * 0.6);
  const L = { ...newTrip(day), hour: 16.9, warm: 0.5 }; drink(L); assert(hot(L) < 0.55 && L.warm < 0.56 && L.brew - L.hour < 0.4, 'the thermos cools'); L.cups = 0; L.hour = 18; assert(!drink(L));
  pass(T, 0.8); assert(!sipping(T)); T.warm = 0.9; plunge(T); assert(T.soak === 1 && chillAt(T) > cold * 1.7, 'wet is cold'); const W = structuredClone(T); W.warm = 1; W.heat = true; assert(pass(W, 1).includes('dried') && !W.soak); assert(change(T) && !T.soak && !T.has.dry && !change(T), 'dry clothes work once');
  const f = (id, length) => ({ id, length, weight: length / 10, spot: 'mud' }), P = { ...newTrip(day), goal: 'eyes', pail: [f('walleye', 14), f('perch', 15)], ate: [], warm: 0.4 }; assert(!fry(P), 'no fire'); P.heat = true; assert.equal(panFish(P).fish.id, 'perch'); assert(!panFish(P).hurts && fry(P).id === 'perch' && P.warm > 0.79 && P.ate.length === 1); assert(panFish(P).hurts, 'the goal wants the walleye'); }
// ---- wear ----
{ const T = newTrip(day, ['heater', 'gas', 'food']); assert(biteOf(T) === 1 && holdOf(T) === 1 && holeGas(T) === K.hole && !worn(T, 'edge') && !fix(T, 'edge'), 'a new trip has good gear');
  bored(T, 30); bored(T, 30); assert(T.edge > 0 && T.edge < K.wear.note && biteOf(T) < 0.7 && holeGas(T) > K.hole + 0.5, 'two holes dull it'); assert(fix(T, 'edge') && biteOf(T) === 1); for (let i = 0; i < 9; i++) bored(T, 40); assert(T.edge === 0 && biteOf(T) === K.wear.dull, 'a dull auger still cuts');
  for (let i = 0; i < 10; i++) fought(T, { weight: 0.4 }); assert(T.line > 0.65, 'perch are easy on a line'); const was = T.line; fought(T, { weight: 9, pike: true, worst: 0.5 }); assert(was - T.line > 0.2); T.line = 0; assert(holdOf(T) === K.wear.weak); fought(T, { weight: 1, cut: true }); assert.equal(T.line, 1, 'you tied on fresh line');
  T.at = 'mud'; T.gas = 99; T.heat = true; let e = [], n = 0; while (!e.includes('clog') && n++ < 60) { T.warm = 1; T.hour = 10; e = pass(T, 0.1); } assert(n > 15 && n < 40 && !T.heat && T.burn === 0); assert(fix(T, 'burn') && T.burn === 1); T.burn = 0.5; T.heat = true; assert(fix(T, 'burn') && !T.heat, 'you put it out to clean it');
  const R = newTrip(day, ['tools', 'gas', 'food']); assert(fixTime(R, 'edge') < fixTime(T, 'edge') / 2); R.burn = 0.1; assert(!worn(R, 'burn'), 'no heater to clean'); }
// ---- the second lake ----
for (const [id, L] of Object.entries(TRIPS)) { assert(LAKES[id] && GEAR[L.gear] && L.goals.every(g => GOALS[g])); for (const s of LAKES[id].spots) assert(milesTo('landing', s.id, id) > 0); }
{ const R = newTrip({ ...plan(2, 9, 'red'), sky: [{ at: 0, air: 'clear', off: 0 }, { at: 10, air: 'windy', off: 0 }, { at: 12, air: 'clear', off: 0 }] }); R.at = 'first'; assert.equal(R.gas, TRIPS.red.gas + TRIPS.red.can);
  assert(!cracked(R, 10.5) && cracked(R, 11) && cracked(R, 13.9) && !cracked(R, 14.1), 'wind cuts the road, and it freezes again'); R.hour = 11; assert(!route(R, 'landing', 'road').ok && route(R, 'landing', 'straight').ok && !stuck(R)); assert(!cracked({ ...R, lake: 'lotw' })); R.hour = 10; const e = pass(R, 1.2); assert(e.includes('crack')); assert(pass(R, 3).includes('healed')); }
// ---- steering ----
for (const m of [1.4, 5, 9, 20]) for (const way of ['road', 'straight']) for (let i = 0; i < 30; i++) {
  const W = layWay(makeRng(i * 31 + m), { way, gas: 10, hours: 0.4 }, m, 2), step = 0.25, turn = 1.8 * step / 15; let x = 0, z = 0, yaw = W.yaw, gas = 0, hours = 0, n = 0;
  // A steady hand: aim a little way up the road, or at the mark
  while (left(W, x, z) > WAY.near && n++ < 9000) { const R = W.road, at = R.length ? R.find(q => q[1] < z - 9) ?? R.at(-1) : [0, -W.long], want = Math.atan2(x - at[0], z - at[1]); yaw += Math.max(-turn, Math.min(turn, Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)))); x -= Math.sin(yaw) * step; z -= Math.cos(yaw) * step; const c = rode(W, step, deep(W, x, z)); gas += c.gas; hours += c.hours + c.over; }
  assert(n < 9000 && gas === 0 && hours <= 0.4 + 1e-9, `a good line costs nothing extra: ${way} ${m} mi, ${gas}`);
  // Ride away from it, and you never get there. It costs what it costs
  const B = layWay(makeRng(i), { way, gas: 10, hours: 0.4 }, m); let g = 0, h = 0; for (let d = 0; d < B.best * 2; d++) { const c = rode(B, 1); g += c.gas; h += c.hours + c.over; } assert(left(B, 0, B.best) > B.long && g > 8.9 && h > 0.7);
}
assert.equal(heading(0), 'north'); assert.equal(heading(Math.PI / 2), 'east'); assert.equal(heading(-Math.PI / 2), 'west'); assert(toward({ long: 100 }, -10, 0) > 0, 'the mark is to the right when you are left of the line');
// ---- the save ----
const junk = [undefined, 'x', 4, [], { open: 'x' }, { open: { at: 'mud' } }, { open: { ...S, at: 'moon' } }, { open: { ...S, goal: 'toString' } }, { n: -4, home: 9, best: 'x', picks: ['toString', 'gas'] }]; for (const v of junk) { const s = tidySurvival({ survival: v }).survival; assert.equal(s.open, null); assert.deepEqual(s.picks, USUAL); assert(s.n >= 0 && s.home <= s.n && s.best === null); }
const t = newTrip(day); t.at = 'mud'; t.hour = 11; t.pail.push({ id: 'perch', length: 9, weight: 0.4, spot: 'mud' }); t.points = 120; t.edge = 0.4; t.line = 0.6; t.burn = 0.2; t.cups = 1; t.brew = 11.4; t.soak = 0.5; t.ate.push({ id: 'perch', length: 8, weight: 0.3, spot: 'mud' }); t.leg = { from: 'landing', to: 'mud', way: 'straight', key: 4123456789, miles: 5, gas: 5, hours: 0.2, ice: 1, x: 4, z: -60, yaw: 0.2, gone: 70, paid: 0.3, foot: false }; assert.deepEqual(tidySurvival({ survival: { n: 3, home: 2, goals: 1, best: { points: 400, fish: 4 }, picks: USUAL, open: JSON.parse(JSON.stringify(t)) } }).survival.open, t, 'a trip comes back the way it was');
for (const leg of [7, 'x', {}, { ...t.leg, from: 'moon' }, { ...t.leg, from: 'mud' }, { ...t.leg, x: NaN }, { ...t.leg, way: 'up' }, { ...t.leg, key: -1 }, { ...t.leg, key: 2 ** 33 }]) assert.equal(tidySurvival({ survival: { open: { ...t, leg } } }).survival.open.leg, null);
assert.equal(tidySurvival({ survival: { open: { ...t, hour: 19 } } }).survival.open, null);
{ { const { edge, line, burn, ...o46 } = JSON.parse(JSON.stringify(t)), o = tidySurvival({ survival: { open: o46 } }).survival.open; assert(o.edge === 1 && o.line === 1 && o.burn === 1 && o.leg && o.cups === 1, 'a trip from 0.11.46'); }
  const { cups, brew, soak, ate, leg, ...older } = JSON.parse(JSON.stringify(t)), o = tidySurvival({ survival: { open: older } }).survival.open; assert(o.cups === 0 && o.soak === 0 && o.leg === null && !o.ate.length && pass(o, 1).length >= 0 && o.warm > 0, 'a trip from 0.11.43'); }
{ const { lake, ...old } = JSON.parse(JSON.stringify(t)); assert.equal(tidySurvival({ survival: { open: old } }).survival.open.lake, 'lotw', 'a trip from 0.11.39'); assert.equal(tidySurvival({ survival: { open: { ...t, lake: 'toString' } } }).survival.open, null); }

// ---- what a win gets you ----
{ const mk = (o = {}) => tidyFry(tidySurvival({ journal: {}, points: 0, landed: 0, event: { gear: {}, cash: 0 }, ...o })), won = { 'mitts-beaver': true }; book(mk());
  const s = mk(); assert(!reward(s) && !s.fry.own.carved && !hasPainted(s)); s.event.gear = { ...won }; assert(reward(s) && s.fry.own.carved && s.fry.up.shelf === 'carved', 'a win from before counts'); assert(!reward(s), 'once'); delete s.fry.up.shelf; assert(!reward(s) && !s.fry.up.shelf, 'put away stays put away');
  const l = mk({ event: { gear: won, cash: 0 }, fry: { own: { loon: true }, up: { shelf: 'loon' } } }); assert(reward(l) && l.fry.up.shelf === 'loon', 'it does not push the loon off the shelf');
  const way = (picks, holes, hone) => { const T = newTrip(day, picks); for (let i = 0; i < holes; i++) bored(T, 28); if (hone) fix(T, 'edge'); return hardWay(tidySurvival({ survival: { open: JSON.parse(JSON.stringify({ ...T, hour: 12 })) } }).survival.open); };
  assert.equal(way(['gas', 'bait', 'spud'], 1), 'cold'); assert.equal(way(['gas', 'food', 'spud'], 1), null); assert.equal(way(USUAL, 1), null); assert.equal(way(USUAL, 2), null); assert.equal(way(USUAL, 3), 'dull'); assert.equal(way(USUAL, 3, true), null);
  const { holes, honed, bare, ...o55 } = newTrip(day, ['gas', 'bait', 'spud']), o = tidySurvival({ survival: { open: { ...o55, points: 90, pail: [{ id: 'perch', length: 9, weight: 0.4, spot: 'mud' }] } } }).survival.open; assert(o && o.holes === 0 && !o.honed && !o.bare && hardWay(o) === null, 'a trip from 0.11.55'); assert.equal(stake(o).points, stake({ ...o55, points: 90, pail: o.pail }).points);
  for (const hard of [undefined, 4, 'x', { lotw: 1, moon: true }]) assert.deepEqual(tidySurvival({ survival: { hard } }).survival.hard, {});
  const h = mk({ survival: { n: 3, goals: 2, hard: { lotw: true } } }); assert(!hasPainted(h)); h.survival.hard.red = true; assert(hasPainted(h)); assert(hasPainted(unpack(pack(h))), 'the journal code keeps it'); }

// ---- days played by bots ----
const dt = 1 / 30, jig = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; }, CARE = K.start + 7.6;
const BOTS = {
  // Goes where the bite should be near home, keeps warm, and starts back by the road with light left
  careful: { picks: USUAL, to: ['mud'], way: 'road', back: 15.6, warm: true }, mover: { picks: USUAL, to: ['deep', 'mud'], way: 'road', back: 15.6, warm: true },
  far: { picks: ['gas', 'food', 'spud'], to: ['reef'], way: 'straight', back: 14.8, warm: true, dunk: 0.1 }, bold: { picks: ['gas', 'food', 'heater'], to: ['deep', 'reef'], way: 'straight', back: 15.8, warm: true, dunk: 0.3 },
  noheat: { picks: ['bait', 'food', 'gas'], to: ['mud'], way: 'road', back: 15.6, warm: true }, careless: { picks: ['bait', 'lures', 'spud'], to: ['mud'], way: 'road', back: 17.5, warm: false },
  // The hard way: no heater and no hotdish, and three holes with blades that never see a stone
  bare: { picks: ['gas', 'bait', 'screen'], to: ['mud'], way: 'road', back: 15.6, warm: true }, dull: { picks: USUAL, to: ['deep', 'mud', 'deep'], way: 'road', back: 15.6, warm: true, dull: true },
  // Upper Red Lake: near home and careful, three spots, out on the flat, and careless
  redcare: { lake: 'red', picks: USUAL, to: ['first'], way: 'road', back: 15.6, warm: true }, redthree: { lake: 'red', picks: USUAL, to: ['first', 'reeds', 'river'], way: 'road', back: 15.6, warm: true },
  redfar: { lake: 'red', picks: ['gas', 'heater', 'spud'], to: ['flat'], way: 'road', back: 15.4, warm: true, dunk: 0.1 }, redlax: { lake: 'red', picks: ['bait', 'lures', 'spud'], to: ['flat'], way: 'road', back: 17.5, warm: false, dunk: 0.3 }
};
function play(B, seed, difficulty = 'normal') {
  const S = newTrip(plan(seed, seed * 7919, B.lake), B.picks), rng = makeRng(seed); let secs = 0; const lost = e => e.find(x => x === 'cold' || x === 'late');
  const ride = to => { let r = route(S, to, B.way); if (!r.ok) r = route(S, to, 'straight'); if (!r.ok) return 'gas'; setOff(S, r); secs += 22; const e = lost(pass(S, r.hours, true)); if (e) return e; if (r.way === 'straight' && B.way === 'road') S.forced = true; return r.way === 'straight' && B.dunk && rng.chance(B.dunk) && plunge(S) ? 'cold' : null; };
  for (const [i, id] of B.to.entries()) {
    if (i && route(S, id, 'straight').gas + milesTo(id, 'landing', S.lake) * 1.35 > S.gas) break; const no = ride(id); if (no) return { S, why: no, secs }; const zone = placeOf(id, S.lake), air = () => feel(timeAt(S.hour), airAt(S)), until = K.start + (B.back - K.start) * (i + 1) / B.to.length; const mend = k => { const w = S.heat; if (!fix(S, k)) return null; const e = lost(pass(S, fixTime(S, k))); if (k === 'burn') S.heat = w; return e; }; if (B.warm && !B.dull && S.edge < K.wear.note) mend('edge'); S.gas -= holeGas(S); bored(S, 28); secs += 28 / 4.7 / biteOf(S);
    const kit = () => ({ zone, time: timeAt(S.hour), air: air(), rng, difficulty }), sim = new FishSim(kit()), two = new Deadstick({ ...kit(), bait: 'shiner' }), lure = new Lure(zone.depth, LURES.spoon); sim.pace = K.bites; two.sim.pace *= K.bites; let hook = -1, busy = 12, T = 0;
    while (S.hour < until && !stuck(S)) {
      T += dt; secs += dt; const e = lost(pass(S, dt * K.pace / 3600)); if (e) return { S, why: e, secs };
      if (B.warm) { if (S.warm < 0.85) drink(S); if (S.warm < 0.55) eat(S); if (S.line < K.wear.note) { const e = mend('line'); if (e) return { S, why: e, secs }; } if (S.has.heater && S.burn < 0.05) { const e = mend('burn'); if (e) return { S, why: e, secs }; } if (S.has.heater) S.heat = S.burn > 0 && S.warm < 0.6 || S.heat && S.warm < 0.9; if (S.warm < 0.25) break; if (S.gas < reserve(S) * 1.25) break; }
      if (sim.time !== timeAt(S.hour)) sim.time = two.sim.time = timeAt(S.hour); if ((busy -= dt) > 0) continue; sim.air = two.sim.air = air();
      lure.update(dt, jig(T), 0, lure.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, lure); for (const e of sim.drain()) if (e.type === 'strike') hook = 0.5;
      if (S.bait > 0) two.update(dt); let f = null; if (hook > 0 && (hook -= dt) <= 0) { f = sim.setHook().fish; if (f) lure.reset(); } else if (two.striker?.strikeT > 1.5) { f = two.grab(); two.rebait(); spend(S, 'bait'); }
      if (f) { busy = 14; const lose = rng.chance(0.06 + 0.12 * (1 - S.line)); fought(S, { weight: f.weight, worst: rng.next() * 0.3, pike: f.species === 'pike', cut: lose }); if (lose) { if (!spend(S, 'lures')) break; continue; } S.landed++; if (judge(S.lake, f, S.pail, K.when).ok) S.pail.push({ id: f.species, length: f.length, weight: f.weight, spot: id }); }
    }
  }
  const no = ride('landing'); return { S, why: no, secs };
}
// Each bot plays in a thread of its own, so the whole check takes a few seconds.
const N = +(process.argv[2] ?? 40), show = {};
function tell(name, B) {
  const l = Array.from({ length: N }, (_, i) => play(B, i + 1)), mean = f => l.reduce((a, r) => a + f(r), 0) / N, home = l.filter(r => !r.why); const by = Object.fromEntries(TRIPS[B.lake ?? 'lotw'].goals.map(g => { const q = l.filter(r => r.S.goal === g); return [g, q.filter(r => !r.why && goalOf(r.S).done).length / q.length]; }));
  const won = home.filter(r => stake(r.S).done).length;
  return { name, home: home.length / N, goal: won / N, says: `${name.padEnd(9)} home ${Math.round(home.length / N * 100)}%, goal ${Math.round(won / N * 100)}%, landed ${mean(r => r.S.landed).toFixed(1)}, kept ${mean(r => r.S.pail.length).toFixed(1)}, warm at the end ${mean(r => r.S.warm).toFixed(2)}, gas left ${mean(r => r.S.gas).toFixed(0)}, meals left ${mean(r => r.S.food).toFixed(1)}, ${(mean(r => r.secs) / 60).toFixed(1)} minutes. Road cut for ${l.filter(r => r.S.forced).length}. Lost to ${JSON.stringify(l.reduce((o, r) => { if (r.why) o[r.why] = (o[r.why] ?? 0) + 1; return o; }, {}))}\n          ${Object.entries(by).map(([g, v]) => `${g} ${Math.round(v * 100)}%`).join(', ')}` };
}
if (!isMainThread) parentPort.postMessage(tell(workerData, BOTS[workerData]));
else {
for (const r of await Promise.all(Object.keys(BOTS).map(name => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: name, argv: process.argv.slice(2) }).on('message', done).on('error', fail))))) { show[r.name] = r; console.log(r.says); }
if (N < 20) { console.log('Too few trips to judge the balance'); process.exit(); }
assert(show.careful.home > 0.95, 'a careful angler gets home'); assert(show.careful.goal > 0.35 && show.careful.goal < 0.85, 'the goal is a goal'); assert(show.careless.home < 0.5, 'a careless one does not'); assert(show.redcare.home > 0.95 && show.redlax.home < 0.5); assert(show.redcare.goal + show.redthree.goal > 0.5 && show.redcare.goal < 0.9);
assert(show.bold.home > 0.5 && show.bold.home < show.careful.home + 0.001);
console.log('Survival checks out');
}
