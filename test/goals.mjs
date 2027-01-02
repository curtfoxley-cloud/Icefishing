// Challenges: every one can be finished, pays once, and an old save gets credit for what it shows.
import { GOALS } from '../src/data/goals.js';
import { GEAR } from '../src/data/event.js';
import { LAKES } from '../src/data/lakes.js';
import { SPECIES } from '../src/data/species.js';
import { BAITS } from '../src/data/bait.js';
import { LURES, START } from '../src/data/lures.js';
import { TIMES } from '../src/data/times.js';
import { WEATHER } from '../src/data/weather.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';
import { newTrip, note, settle, tidyGoals } from '../src/goals.js';
import { tidyKeep, newDay, keepFish, freeFish, headHome } from '../src/keep.js';
import { record } from '../src/progress.js';
import { pack, unpack } from '../src/carry.js';
import assert from 'node:assert/strict';

const fresh = (o = {}) => tidyGoals({ journal: {}, points: 0, landed: 0, ...o }), C = { lake: 'gull', time: 'day', air: 'clear', screen: 'flasher', rod: 'jig', bait: null, clean: false, old: false };
const land = (s, t, species, length, o = {}, weight = 1) => { const c = { ...C, ...o }, f = { species, length, weight }; record(s, f, { lake: c.lake, spot: 'hump', time: c.time, depth: 20 }, false); note(s, t, f, c); return settle(s, t).map(g => g.id); };
const won = new Set(), run = (...steps) => { const s = fresh(), t = newTrip(); for (const q of steps) for (const id of land(s, t, ...q)) won.add(id); return s; };
const x = (n, q) => Array(n).fill(q);

assert.deepEqual(land(fresh(), newTrip(), 'walleye', 15), ['walleye']);
{ const s = fresh(), t = newTrip(); let last; for (let i = 0; i < 4; i++) last = land(s, t, 'perch', 8); assert.deepEqual(last, []); assert.deepEqual(land(s, newTrip(), 'perch', 8), [], 'a new trip starts over'); assert.deepEqual(land(s, t, 'perch', 8), ['perch']); assert.deepEqual(land(s, t, 'perch', 8), [], 'paid once'); }
{ const s = fresh(), t = newTrip(), p = s.points; land(s, t, 'eelpout', 18, { lake: 'gull', time: 'night' }); assert(!s.goals.lawyer && s.goals.dark && s.points > p); land(s, t, 'eelpout', 18, { lake: 'lotw' }); assert(s.goals.lawyer); assert(s.event.gear['mitts-night']); }
{ const s = fresh(), t = newTrip(); land(s, t, 'pike', 34, { old: true }, 4.9); assert(!s.goals.old); land(s, t, 'pike', 34, { clean: true, screen: null }, 9); assert(s.goals.clean && !s.goals.old && t.blind === 0); }
// Streaks: another fish on that lake ends one. Another lake, an event or a new trip does not.
const say = (s, species, o = {}) => note(s, newTrip(), { species, length: 12, weight: 1 }, { ...C, ...o }), runs = Object.entries(GOALS).filter(([, g]) => g.run);
assert.deepEqual(runs.map(([, g]) => g.run.lake).sort(), Object.keys(LAKES).sort(), 'a streak for every lake');
{ const s = fresh(), o = { lake: 'lotw' }, n = () => s.tally.runs.lotw.n; assert.equal(say(s, 'sauger', o), ''); assert.equal(say(s, 'sauger', o), '2 sauger in a row. 2 to go'); say(s, 'perch', { lake: 'gull' }); say(s, 'perch', { ...o, event: true }); assert.equal(n(), 2); say(s, 'sauger', o); assert.equal(say(s, 'walleye', o), 'Streak over at 3 sauger'); assert.equal(n(), 1);
  for (let i = 0; i < 3; i++) say(s, 'sauger', o); assert(!settle(s).some(g => g.run)); assert.equal(say(s, 'sauger', o), ''); assert(settle(s).some(g => g.run?.lake === 'lotw')); say(s, 'sauger', o); assert.equal(say(s, 'walleye', o), '', 'quiet once it is done'); assert(s.goals.rowlotw); }
for (const [, g] of runs) run(...x(g.of, [g.run.fish, SPECIES[g.run.fish].size.median, { lake: g.run.lake }]));
{ const s = fresh(), t = newTrip(); for (const [, g] of runs.slice(0, 6)) for (let i = 0; i < g.of; i++) for (const id of land(s, t, g.run.fish, 12, { lake: g.run.lake })) won.add(id); assert(s.goals.hot && s.event.gear['mitts-hot']); }
run(...Object.keys(TIMES).map(time => ['perch', 12, { time }]), ...Object.keys(WEATHER).map(air => ['perch', 8, { air }]), ...Object.keys(LURES).map(lure => ['pike', 20, { lure }]), ...LAKES.gull.spots.map(q => ['walleye', 15, { spot: q.id }]));
run(...x(100, ['perch', 8]));
// The months, each in a trip of its own
run(...x(3, ['walleye', 15, { month: 'dec' }])); run(...['walleye', 'perch', 'pike', 'crappie'].map(id => [id, 12, { month: 'jan' }])); run(...x(4, ['eelpout', 18, { month: 'feb' }])); run(...x(4, ['perch', 8, { month: 'mar' }]), ...x(4, ['crappie', 9, { month: 'mar' }]));
{ const s = fresh(); for (const month of ['dec', 'jan', 'feb']) land(s, newTrip(), 'perch', 8, { month }); assert(!s.goals.winter); if (land(s, newTrip(), 'perch', 8, { month: 'mar' }).includes('winter')) won.add('winter'); }
run(...x(3, ['perch', 8, { air: 'heavy', rod: 'flag', screen: null }]), ...x(7, ['perch', 8, { screen: 'off' }]), ['crappie', 9, { rod: 'second' }], ['bass', 14]);
run(['pike', 40, { old: true, clean: true, time: 'night' }, 15], ['walleye', 29], ['perch', 13], ['sturgeon', 40], ['laketrout', 20], ['eelpout', 18, { lake: 'lotw' }]);
run(...Object.keys(LAKES).map(lake => ['perch', 8, { lake }]), ...Object.keys(SPECIES).map(id => [id, SPECIES[id].size.median]), ...Object.keys(BAITS).slice(0, 5).map(bait => ['perch', 8, { bait }]));
{ const s = tidyKeep(fresh()); for (let i = 0; i < 3; i++) { for (let k = 0; k < 4; k++) keepFish(s, 'gull', 'hump', { species: 'walleye', length: 16, weight: 1.4 }); headHome(s); newDay(s); } for (let i = 0; i < 10; i++) freeFish(s, 'gull', { species: 'walleye', length: 29, weight: 9 }); for (const g of settle(s)) won.add(g.id); }
assert.deepEqual(Object.keys(GOALS).filter(id => !won.has(id)), [], 'every challenge can be done');
for (const g of Object.values(GOALS)) assert(!g.gear || GEAR[g.gear], g.gear);
assert.deepEqual(Object.values(GEAR).filter(g => g.win?.startsWith('Challenge: ') && !Object.values(GOALS).some(q => q.name === g.win.slice(11))), []);

// A save from before the challenges
const old = tidyGoals({ journal: { eelpout: { count: 2, sizes: [true, false, false, false, false], best: { length: 18, weight: 2, lake: 'lotw', time: 'night' } }, walleye: { count: 9, sizes: [true, true, false, false, false], best: { length: 16, weight: 1.6, lake: 'gull', time: 'day', tip: 'fathead' } } }, points: 500, landed: 11 });
assert.deepEqual(settle(old).map(g => g.id).sort(), ['dark', 'lawyer', 'ten', 'walleye']); assert.equal(old.points, 725); assert.deepEqual(old.tally.times, ['night', 'day']); old.tally.runs.lotw = { fish: 'sauger', n: 3 }; assert.deepEqual(settle(old), []);
const back = unpack(pack(old)); assert.deepEqual(back.goals, old.goals); assert.deepEqual(back.tally, old.tally); assert(back.event.gear['auger-electric']);
const bad = tidyGoals({ journal: {}, goals: { nope: 1, walleye: 'x' }, tally: { baits: 'abc', lakes: ['moon', 'gull', 'gull'] } }); assert.deepEqual(bad.goals, {}); assert.deepEqual(bad.tally.lakes, ['gull']); assert.deepEqual(bad.tally.baits, []);
assert.deepEqual(tidyGoals({ journal: {}, tally: { spots: ['gull:hump', 'gull:moon'], runs: { moon: { fish: 'perch', n: 2 }, gull: { fish: 'boot', n: 2 }, red: { fish: 'walleye', n: 2.5 }, lotw: null, rice: { fish: 'perch', n: 'x' } } } }).tally, { ...fresh().tally, spots: ['gull:hump'], runs: { red: { fish: 'walleye', n: 2 } } });
// Fish each streak the way a player would, at the best spot, time and lure for it. One rod, clear sky.
const dt = 1 / 30, lift = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; };
function share(zone, time, kit, fish) {
  let n = 0, k = 0; for (let i = 0; i < 3; i++) {
    const rng = makeRng(70 + i), sim = new FishSim({ zone, time, air: 'clear', rng }), l = new Lure(zone.depth, kit); sim.pace = SOLO; let hook = 0, busy = 0;
    for (let t = 0; t < 1200; t += dt) { if ((busy -= dt) > 0) continue; l.update(dt, lift(t), 0, l.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, l); if (sim.drain().some(e => e.type === 'strike')) hook = 0.45; if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { l.reset(); n++; if (f.species === fish) k++; busy = 19; } } }
  } return { p: k / n, pace: 60 / n };
}
for (const [, g] of runs) {
  let top = { need: Infinity }; for (const zone of LAKES[g.run.lake].spots) for (const time of Object.keys(TIMES)) for (const lure of Object.keys(START)) { const { p, pace } = share(zone, time, LURES[lure], g.run.fish), need = p === 1 ? g.of : (1 - p ** g.of) / ((1 - p) * p ** g.of); if (need < top.need) top = { need, p, pace, at: `${zone.name}, ${time}, ${lure}` }; }
  console.log(`${g.text}: about ${Math.round(top.need)} fish, ${Math.round(top.need * top.pace)} minutes (${Math.round(top.p * 100)}% at ${top.at})`); assert(top.need * top.pace < 45, g.text);
}
console.log(`${Object.keys(GOALS).length} challenges check out`);
