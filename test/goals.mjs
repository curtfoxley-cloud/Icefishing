// Challenges: every one can be finished, pays once, and an old save gets credit for what it shows.
import { GOALS } from '../src/data/goals.js';
import { GEAR } from '../src/data/event.js';
import { LAKES } from '../src/data/lakes.js';
import { SPECIES } from '../src/data/species.js';
import { BAITS } from '../src/data/bait.js';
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
run(...x(3, ['perch', 8, { air: 'heavy', rod: 'flag', screen: null }]), ...x(7, ['perch', 8, { screen: 'off' }]), ['crappie', 9, { rod: 'second' }], ['bass', 14]);
run(['pike', 40, { old: true, clean: true, time: 'night' }, 15], ['walleye', 29], ['perch', 13], ['sturgeon', 40], ['laketrout', 20], ['eelpout', 18, { lake: 'lotw' }]);
run(...Object.keys(LAKES).map(lake => ['perch', 8, { lake }]), ...Object.keys(SPECIES).map(id => [id, SPECIES[id].size.median]), ...Object.keys(BAITS).slice(0, 5).map(bait => ['perch', 8, { bait }]));
{ const s = tidyKeep(fresh()); for (let i = 0; i < 3; i++) { for (let k = 0; k < 4; k++) keepFish(s, 'gull', 'hump', { species: 'walleye', length: 16, weight: 1.4 }); headHome(s); newDay(s); } for (let i = 0; i < 10; i++) freeFish(s, 'gull', { species: 'walleye', length: 29, weight: 9 }); for (const g of settle(s)) won.add(g.id); }
assert.deepEqual(Object.keys(GOALS).filter(id => !won.has(id)), [], 'every challenge can be done');
for (const g of Object.values(GOALS)) assert(!g.gear || GEAR[g.gear], g.gear);
assert.deepEqual(Object.values(GEAR).filter(g => g.win?.startsWith('Challenge: ') && !Object.values(GOALS).some(q => q.name === g.win.slice(11))), []);

// A save from before the challenges
const old = tidyGoals({ journal: { eelpout: { count: 2, sizes: [true, false, false, false, false], best: { length: 18, weight: 2, lake: 'lotw', time: 'night' } }, walleye: { count: 9, sizes: [true, true, false, false, false], best: { length: 16, weight: 1.6, lake: 'gull', time: 'day', tip: 'fathead' } } }, points: 500, landed: 11 });
assert.deepEqual(settle(old).map(g => g.id).sort(), ['dark', 'lawyer', 'ten', 'walleye']); assert.equal(old.points, 725); assert.deepEqual(settle(old), []);
const back = unpack(pack(old)); assert.deepEqual(back.goals, old.goals); assert.deepEqual(back.tally, old.tally); assert(back.event.gear['auger-electric']);
const bad = tidyGoals({ journal: {}, goals: { nope: 1, walleye: 'x' }, tally: { baits: 'abc', lakes: ['moon', 'gull', 'gull'] } }); assert.deepEqual(bad.goals, {}); assert.deepEqual(bad.tally.lakes, ['gull']); assert.deepEqual(bad.tally.baits, []);
console.log(`${Object.keys(GOALS).length} challenges check out`);
