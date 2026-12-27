// Keep or release: suppers, lakes that get better, spots that get tired, and that none of it can ruin a lake.
import assert from 'node:assert/strict';
import { decide, keptToday, newDay, tidyKeep, keepFish, freeFish, headHome, supper, waterAt, setOut } from '../src/keep.js';
import { SUPPER, LAKE } from '../src/data/supper.js';
import { SPECIES, weightFor } from '../src/data/species.js';
import { LAKES } from '../src/data/lakes.js';
import { FishSim } from '../src/sim/fishSim.js';
import { makeRng } from '../src/sim/rng.js';
import { pack, unpack } from '../src/carry.js';
import { tidyGoals } from '../src/goals.js';

const fresh = () => tidyKeep(tidyGoals({ journal: {}, points: 0, landed: 0 })), fish = (species, length) => ({ species, length, weight: weightFor(species, length) }), spot = LAKES.gull.spots[1].id;
const cook = (id, len, n) => { const s = fresh(); for (let i = 0; i < n; i++) keepFish(s, 'gull', spot, fish(id, len)); return supper(s.keep.open.pail); };
for (const [id, len, n] of [['walleye', 16, 1], ['walleye', 16, 2], ['walleye', 29, 1], ['perch', 9, 4], ['perch', 9, 8], ['bluegill', 7.5, 8], ['crappie', 10, 5], ['carp', 25, 1], ['pike', 24, 1]]) console.log(`${n} ${id} at ${len}: ${cook(id, len, n).toFixed(2)} lb of good eating${cook(id, len, n) >= SUPPER.good ? ', a good supper' : ''}`);
for (const id of Object.keys(SUPPER.eat)) assert(SPECIES[id], id);
assert(cook('walleye', 29, 1) < cook('walleye', 16, 1), 'an eater beats a trophy at the table');

{ const s = fresh(); assert.equal(headHome(s), null, 'no trip, nothing to say'); setOut(s, 'gull'); assert.equal(headHome(s), null, 'an empty pail and nothing freed says nothing'); }
{ const s = fresh(); for (let i = 0; i < 4; i++) keepFish(s, 'gull', spot, fish('walleye', 16)); assert(headHome(s).good && s.keep.fed && s.keep.suppers === 1); setOut(s, 'gull'); headHome(s); assert(!s.keep.fed, 'supper pays for one trip'); }
{ const s = fresh(); assert(!freeFish(s, 'gull', fish('walleye', 14)), 'a small one is just let go'); let trips = 0; while ((s.keep.care.gull ?? 0) < 0.99 && trips < 50) { for (let i = 0; i < 6; i++) freeFish(s, 'gull', fish('walleye', 29)); headHome(s); trips++; } console.log(`${trips} trips of letting trophies go to bring a lake to its best`); assert(trips >= 3 && trips <= 6); keepFish(s, 'gull', spot, fish('walleye', 29)); headHome(s); assert(s.keep.care.gull > 0.8 && s.keep.care.gull < 1); }
{ const s = fresh(); for (let t = 0; t < 30; t++) { for (let i = 0; i < 40; i++) keepFish(s, 'gull', spot, fish('perch', 9)); assert.equal(s.keep.open.pail.length, 20); headHome(s); newDay(s); } const w = waterAt(s, 'gull', spot, 'normal'), o = waterAt(s, 'gull', spot, 'old'); console.log(`worst spot anyone can make: ${Math.round(w.slow * 100)}% of its pace on Easygoing, ${Math.round(o.slow * 100)}% on Old Timer`); assert(w.slow > 0.75 && o.slow > 0.6 && w.big === 0); let rest = 0; while (Object.keys(s.keep.tired).length) { setOut(s, 'rice'); headHome(s); rest++; } console.log(`${rest} trips to recover`); assert(rest <= 4); }
{ const s = fresh(); keepFish(s, 'gull', spot, fish('perch', 9)); const b = tidyKeep(JSON.parse(JSON.stringify(s))); assert.equal(b.keep.open.pail.length, 1, 'a closed app keeps the pail'); s.keep.care.gull = 0.5; const c = unpack(pack(s)); assert.equal(c.keep.care.gull, 0.5); assert.equal(c.keep.open, null); }
{ const b = tidyKeep({ keep: { care: { moon: 1, gull: 9, rice: 'x' }, tired: { 'gull.nope': 1, constructor: 1 }, open: { lake: 'gull', pail: [{ id: 'moonfish', length: 4 }, null, { id: 'perch', length: 9 }] } } }).keep; assert.deepEqual(b.care, { gull: 1 }); assert.deepEqual(b.tired, {}); assert.equal(b.open.pail.length, 1); }

// The day's record: selling, cooking, leaving, closing the app and moving the journal all leave it alone
{
  const again = s => tidyKeep(JSON.parse(JSON.stringify(s))); let s = fresh(); const may = (lake, id, len) => decide(s, lake, LAKES[lake].spots[1].id, fish(id, len)).ok;
  for (let i = 0; i < 4; i++) { assert(keepFish(s, 'gull', spot, fish('walleye', 15))); headHome(s); s = again(s); assert.equal(s.keep.open, null); assert.equal(keptToday(s).length, i + 1); }
  assert(may('vermilion', 'walleye', 15), 'four from Gull do not fill the limit on Vermilion'); assert(may('gull', 'walleye', 15)); assert(may('vermilion', 'perch', 9), 'other fish have their own limit');
  s.keep.day = unpack(pack(s)).keep.day; keepFish(s, 'gull', spot, fish('walleye', 15)); keepFish(s, 'gull', spot, fish('walleye', 15)); headHome(s); assert.equal(keepFish(s, 'gull', spot, fish('walleye', 15)), null, 'a seventh can not go in the pail'); assert.equal(s.keep.open, null, 'and so can not reach the fry'); assert(!may('vermilion', 'walleye', 15), 'six is the limit across the state');
  const n = keptToday(s).length; freeFish(s, 'gull', fish('perch', 13)); assert.equal(keptToday(s).length, n, 'a fish let go does not count'); assert(may('gull', 'perch', 9));
  assert.equal(newDay(s), 2); assert(may('vermilion', 'walleye', 15)); assert.equal(again(s).keep.day.n, 2);
  assert.equal(keepFish(s, 'gull', spot, fish('muskie', 50)), null); assert.equal(keepFish(s, 'superior', 'harbor', fish('goby', 5)), null); assert.equal(keepFish(s, 'superior', 'harbor', { ...fish('steelhead', 24), wild: true }), null); assert.equal(keptToday(s).length, 0);
  keepFish(s, 'gull', spot, fish('walleye', 21)); assert(!may('leech', 'walleye', 22), 'one over 20 inches, on any lake');
}
// A save from before the record counts the pail it left on the ice, and junk is dropped
{ const old = tidyKeep({ keep: { open: { lake: 'gull', pail: [{ id: 'walleye', length: 15 }, { id: 'walleye', length: 16 }] } } }); assert.equal(keptToday(old).length, 2); assert.equal(keptToday(old)[0].lake, 'gull'); assert.deepEqual(tidyKeep({}).keep.day, { n: 1, kept: [] }); assert.deepEqual(tidyKeep({ keep: { day: { n: 'x', kept: [null, { id: 'perch' }, { id: 'perch', length: 9, lake: 'moon' }, { id: 'perch', length: 9, lake: 'red', extra: 1 }] } } }).keep.day, { n: 1, kept: [{ id: 'perch', length: 9, lake: 'red' }] }); }

// What it does to the fish: trophies per hundred, and fish per hour past a tired hole
for (const id of ['walleye', 'pike']) { const at = big => { const z = LAKES.gull.spots.find(s => s.fish[id]) ?? LAKES.gull.spots[1], sim = new FishSim({ zone: z, time: 'day', rng: makeRng(5), air: 'clear' }); sim.big = big; let n = 0; for (let i = 0; i < 60000; i++) n += sim.sizeFor(id).trophy; return n / 600; }; const a = at(0), b = at(LAKE.luck); console.log(`${id}: ${a.toFixed(2)} trophies in 100 usually, ${b.toFixed(2)} on a lake at its best`); assert(b > a * 1.3); }
