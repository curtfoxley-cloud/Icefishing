// The months: January is untouched, December is different in the right ways, and the date reaches the rules, the log and the save.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MONTHS, monthOf } from '../src/data/months.js';
import { OPEN, SEASON, lakeIn } from '../src/data/season.js';
import { LAKES } from '../src/data/lakes.js';
import { WINTER, isShut, placeOf, sheet } from '../src/data/limits.js';
import { WEATHER } from '../src/data/weather.js';
import { SPECIES } from '../src/data/species.js';
import { LURES } from '../src/data/lures.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';
import { decide, tidyKeep } from '../src/keep.js';
import { tidyGoals } from '../src/goals.js';
import { tidyLog, titleOf, write } from '../src/log.js';
import { dateOf } from '../src/logtext.js';
import { pack, unpack } from '../src/carry.js';

const lakes = Object.keys(LAKES);
{ // January is the game as it was
  assert.equal(monthOf({}), 'jan'); assert.equal(monthOf({ month: 'toString' }), 'jan'); assert.deepEqual(MONTHS.jan.when, WINTER); assert(OPEN.includes('jan') && OPEN.every(m => MONTHS[m]));
  const was = JSON.stringify(LAKES); for (const id of lakes) { assert.equal(lakeIn(id, 'jan'), LAKES[id]); assert.equal(lakeIn(id, 'dec'), lakeIn(id, 'dec')); assert.notEqual(lakeIn(id, 'dec'), LAKES[id]); } assert.equal(JSON.stringify(LAKES), was);
}
for (const id of lakes) { // December, lake by lake
  const J = LAKES[id], D = lakeIn(id, 'dec'); assert(D.spots.length); assert.equal(D.id, id); assert.equal(D.look.month, 'dec'); assert.deepEqual(Object.keys(D.fish), Object.keys(J.fish)); assert(Object.keys(D.air).every(k => WEATHER[k]));
  if (id !== 'lotw') assert(!D.look.road && !D.look.city && D.spots.every(s => !s.scene?.road && !s.scene?.city), `${id} has a road or a town in December`);
  for (const s of D.spots) {
    const j = J.spots.find(o => o.id === s.id); assert.equal(s.depth, j.depth); assert(s.ice[0] >= SEASON.dec.least && s.ice[0] < s.ice[1] && s.ice[1] < j.ice[1], `${id} ${s.id} ice ${s.ice}`);
    for (const [k, f] of Object.entries(s.fish)) { const w = f.water ?? SPECIES[k].water; assert(w[0] < w[1], `${id} ${k}`); }
    for (const k of Object.keys(s.fish)) assert.equal(isShut(placeOf(id, s.id), k, MONTHS.dec.when), isShut(placeOf(id, s.id), k, WINTER), `${id} ${k} is closed in only one of December and January`);
  }
}
assert(lakeIn('superior', 'dec').spots.every(s => s.inside));
{ // The scenery draws every group of neighbors that December asks for, and no name is left over from a lake that changed
  const drawn = readFileSync(new URL('../src/world/scenery.js', import.meta.url), 'utf8'), kinds = new Set(lakes.map(id => LAKES[id].look.houses));
  for (const id of lakes) assert(lakeIn(id, 'dec').look.houses === 'village' || drawn.includes(`look.houses === '${lakeIn(id, 'dec').look.houses}'`), `${id}: nothing draws ${lakeIn(id, 'dec').look.houses}`);
  for (const k of Object.keys(SEASON.dec.houses)) assert(kinds.has(k), `no lake has ${k}`);
}
{ // The rules, by date
  const p = placeOf('gull', LAKES.gull.spots[0].id); assert(!isShut(p, 'walleye', [12, 23])); assert(!isShut(p, 'walleye', [1, 15])); assert(isShut(p, 'walleye', [3, 13])); assert(sheet('gull', [], [12, 23]).length);
  const s = tidyLog(tidyKeep(tidyGoals({ journal: {}, points: 0, landed: 0, month: 'dec' }))), f = { species: 'walleye', length: 16, weight: 1.4 }, spot = LAKES.gull.spots[0].id;
  assert(decide(s, 'gull', spot, f).ok); assert.equal(decide({ ...s, month: 'mar' }, 'gull', spot, f).ok, false);
  // The log
  write(s, { day: 1, month: 'dec' }, f, { lake: 'gull', spot, time: 'day', says: 'Overcast, 20°F' }); const page = tidyLog(JSON.parse(JSON.stringify(s))).log.pages[0]; assert.equal(page.month, 'dec'); assert.equal(titleOf(page), 'Day 1, late December'); assert.match(dateOf(page), /^played /);
  assert.equal(titleOf({ day: 2 }), 'Day 2'); assert.equal(tidyLog({ log: { pages: [{ ...page, month: 'july' }] } }).log.pages[0].month, undefined);
  // The journal code
  assert.equal(unpack(pack(s)).month, 'dec'); assert.equal(unpack(pack({ ...s, month: undefined })).month, 'jan');
}
{ // Twenty minutes on every spot, four times. December changes which fish bite more than how many
  const good = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.5 : 0; }, per = {}, share = {};
  for (const m of OPEN) {
    let n = 0, trips = 0; const by = {};
    for (const id of lakes) for (const zone of lakeIn(id, m).spots) for (const time of ['morning', 'day', 'night']) for (let seed = 1; seed < 5; seed++) {
      const sim = new FishSim({ zone, time, air: 'overcast', rng: makeRng(seed) }), lure = new Lure(zone.depth, LURES.spoon), dt = 0.05; sim.pace = SOLO; trips++; let hook = 0, busy = 0;
      for (let t = 0; t < 1200; t += dt) {
        if ((busy -= dt) > 0) continue; lure.update(dt, good(t), 0, lure.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, lure); for (const e of sim.drain()) if (e.type === 'strike') hook = 0.45;
        if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { n++; by[f.species] = (by[f.species] ?? 0) + 1; lure.reset(); busy = 19; } }
      }
    }
    per[m] = n / trips; share[m] = id => (by[id] ?? 0) / n; console.log(`${MONTHS[m].label}: ${per[m].toFixed(1)} fish in 20 minutes. Walleye ${(share[m]('walleye') * 100).toFixed(0)}%, pike ${(share[m]('pike') * 100).toFixed(0)}%, eelpout ${(share[m]('eelpout') * 100).toFixed(1)}%`);
  }
  assert(Math.abs(per.dec / per.jan - 1) < 0.12, 'December should fish about as fast as January'); assert(share.dec('eelpout') < share.jan('eelpout'));
}
console.log('The months check out');
