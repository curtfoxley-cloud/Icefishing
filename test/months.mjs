// The months: January is untouched, the other three are different in the right ways, and the date reaches the rules, the log and the save.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MONTHS, monthOf } from '../src/data/months.js';
import { OPEN, SEASON, lakeIn } from '../src/data/season.js';
import { LAKES } from '../src/data/lakes.js';
import { WINTER, headline, isShut, judge, placeOf, sheet } from '../src/data/limits.js';
import { WEATHER, reading } from '../src/data/weather.js';
import { SPECIES } from '../src/data/species.js';
import { LURES } from '../src/data/lures.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';
import { decide, tidyKeep } from '../src/keep.js';
import { newTrip, note, progress, tidyGoals } from '../src/goals.js';
import { tidyLog, titleOf, write } from '../src/log.js';
import { dateOf } from '../src/logtext.js';
import { pack, unpack } from '../src/carry.js';

const lakes = Object.keys(LAKES);
{ // January is the game as it was
  assert.equal(monthOf({}), 'jan'); assert.equal(monthOf({ month: 'toString' }), 'jan'); assert.deepEqual(MONTHS.jan.when, WINTER); assert(OPEN.includes('jan') && OPEN.every(m => MONTHS[m]));
  const was = JSON.stringify(LAKES); for (const id of lakes) { assert.equal(lakeIn(id, 'jan'), LAKES[id]); assert.equal(lakeIn(id, 'dec'), lakeIn(id, 'dec')); assert.notEqual(lakeIn(id, 'dec'), LAKES[id]); } assert.equal(JSON.stringify(LAKES), was);
}
const NEW = OPEN.filter(m => m !== 'jan'); assert.deepEqual(NEW, ['dec', 'feb', 'mar']);
for (const m of NEW) for (const id of lakes) { // Every other month, lake by lake
  const S = SEASON[m], J = LAKES[id], D = lakeIn(id, m); assert(D.spots.length); assert.equal(D.id, id); assert.equal(D.look.month, m); assert.deepEqual(Object.keys(D.fish), Object.keys(id === 'superior' && m === 'dec' ? J.spots.find(s => s.inside).fish : J.fish)); assert(Object.keys(D.air).every(k => WEATHER[k]));
  if (S.roads && !S.roads.includes(id)) assert(!D.look.road && !D.look.city && D.spots.every(s => !s.scene?.road && !s.scene?.city), `${id} has a road or a town in ${m}`); else assert.equal(D.look.road, J.look.road);
  for (const s of D.spots) {
    const j = J.spots.find(o => o.id === s.id), p = placeOf(id, s.id); assert.equal(s.depth, j.depth); assert(s.ice[0] >= (S.least ?? 0) && s.ice[0] < s.ice[1] && (m === 'dec' ? s.ice[1] < j.ice[1] : s.ice[1] > j.ice[1]), `${id} ${s.id} ice ${s.ice}`);
    for (const [k, f] of Object.entries(s.fish)) {
      const w = f.water ?? SPECIES[k].water; assert(w[0] < w[1], `${id} ${k}`); const shut = isShut(p, k, MONTHS[m].when), was = isShut(p, k, WINTER), usual = (J.fish[k].rate ?? 1) * (S.fish[k]?.[1] ?? 1);
      if (m === 'mar') { assert(shut || !was); assert(Math.abs((f.rate ?? 1) - usual * (shut && !was ? S.closed : 1)) < 1e-9, `${id} ${k}`); } else assert.equal(shut, was, `${id} ${k} is closed in only one of ${m} and January`);
    }
  }
}
assert(lakeIn('superior', 'dec').spots.every(s => s.inside)); assert.equal(lakeIn('superior', 'feb').spots.length, LAKES.superior.spots.length);
{ // The scenery draws every group of neighbors that a month asks for, and no name is left over from a lake that changed
  const drawn = readFileSync(new URL('../src/world/scenery.js', import.meta.url), 'utf8'), kinds = new Set(lakes.map(id => LAKES[id].look.houses));
  for (const m of NEW) { for (const id of lakes) { const k = lakeIn(id, m).look.houses; assert(k === 'village' || drawn.includes(`look.houses === '${k}'`), `${id}: nothing draws ${k}`); } for (const k of Object.keys(SEASON[m].houses ?? {})) assert(kinds.has(k), `no lake has ${k}`); }
}
{ // Every spot says how many houses and tents it can hold. Small lakes stay quiet, even in February
  const homes = (id, m) => lakeIn(id, m).spots.map(s => s.scene?.homes), small = { rice: 3, pike: 3, winnie: 2, fish: 8 };
  for (const id of lakes) { const jan = homes(id, 'jan'), feb = homes(id, 'feb'), dec = homes(id, 'dec'); assert(jan.every(Number.isInteger), `${id}: a spot has no homes`); jan.forEach((n, i) => { assert(feb[i] >= n, id); assert.equal(feb[i] === 0, n === 0, `${id}: an empty spot stays empty`); }); if (dec.length === jan.length) dec.forEach((n, i) => assert(n <= jan[i], id)); if (small[id]) assert(Math.max(...feb) <= small[id], id); }
  // Only a busy spot on a busy lake has houses in the view you start with
  for (const id of lakes) for (const s of LAKES[id].spots) if (s.scene.ahead) assert(s.scene.homes >= 6 && !small[id], `${id}: ${s.id} is not busy`);
  for (const id of ['rice', 'pike', 'winnie']) assert(homes(id, 'jan').includes(0), `${id} has a spot to yourself`);
}
{ // March closes walleye everywhere but Lake of the Woods, and the lake map says so
  const mar = MONTHS.mar.when; for (const id of lakes) assert.equal(isShut(id, 'walleye', mar), id !== 'lotw', id);
  assert.match(headline('gull', mar), /^Walleye are closed\. You may keep 20 perch, 10 crappie and 20 sunfish\.$/); assert.match(headline('superior', mar), /3 lake trout and 5 salmon/); assert.equal(headline('gull'), headline('gull', MONTHS.feb.when)); assert.equal(headline('lotw', mar), headline('lotw'));
  assert.match(judge('gull', { species: 'bass', length: 14 }, [], mar).why, /^Catch and release/); assert.match(judge('gull', { species: 'walleye', length: 16 }, [], mar).why, /^Season closed/); assert(!isShut('lotw', 'pike', mar) && !isShut('millelacs', 'pike', mar));
}
{ // The words for the weather never put snow in warm air, and January reads as it did
  const top = 8 + SEASON.mar.warm; for (const t of ['morning', 'day', 'night']) for (const a of Object.keys(WEATHER)) { const n = +reading(t, a, top).match(/(−?\d+)°/)[1].replace('−', '-'); if (['snow', 'heavy'].includes(a)) assert(n <= 34); if (a === 'fog') assert(n < 32); }
}
{ // The challenges for the months count only in their month
  const s = tidyGoals({ journal: {}, points: 0, landed: 0 }), t = newTrip(), land = (month, species) => note(s, t, { species, length: 10, weight: 1 }, { lake: 'leech', month, time: 'night', air: 'clear', rod: 'jig', event: false });
  for (let i = 0; i < 3; i++) land('jan', 'eelpout'); assert.equal(progress('run', s, t).n, 0); const u = newTrip(); for (let i = 0; i < 4; i++) note(s, u, { species: 'eelpout', length: 20, weight: 2 }, { lake: 'leech', month: 'feb', time: 'night', air: 'clear', rod: 'jig' }); assert.equal(progress('run', s, u).n, 4);
  note(s, u, { species: 'perch', length: 8, weight: 0.3 }, { lake: 'winnie', month: null, time: 'day', air: 'clear', event: true }); assert.deepEqual(s.tally.months, ['jan', 'feb']); assert.deepEqual(tidyGoals(JSON.parse(JSON.stringify(s))).tally.months, ['jan', 'feb']);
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
{ // Twenty minutes on every spot, four times. A month changes which fish bite more than how many
  const good = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.5 : 0; }, per = {}, share = {};
  for (const m of OPEN) {
    let n = 0, trips = 0, shut = 0; const by = {};
    for (const id of lakes) for (const zone of lakeIn(id, m).spots) for (const time of ['morning', 'day', 'night']) for (let seed = 1; seed < 5; seed++) {
      const sim = new FishSim({ zone, time, air: 'overcast', rng: makeRng(seed) }), lure = new Lure(zone.depth, LURES.spoon), dt = 0.05; sim.pace = SOLO; trips++; let hook = 0, busy = 0;
      for (let t = 0; t < 1200; t += dt) {
        if ((busy -= dt) > 0) continue; lure.update(dt, good(t), 0, lure.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, lure); for (const e of sim.drain()) if (e.type === 'strike') hook = 0.45;
        if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { n++; if (isShut(placeOf(id, zone.id), f.species, MONTHS[m].when) && !isShut(placeOf(id, zone.id), f.species)) shut++; by[f.species] = (by[f.species] ?? 0) + 1; lure.reset(); busy = 19; } }
      }
    }
    per[m] = n / trips; share[m] = id => (by[id] ?? 0) / n; console.log(`${MONTHS[m].label}: ${per[m].toFixed(1)} fish in 20 minutes. Walleye ${(share[m]('walleye') * 100).toFixed(0)}%, pike ${(share[m]('pike') * 100).toFixed(0)}%, eelpout ${(share[m]('eelpout') * 100).toFixed(1)}%, perch ${(share[m]('perch') * 100).toFixed(0)}%, crappie ${(share[m]('crappie') * 100).toFixed(0)}%. Closed since January: ${(shut / n * 100).toFixed(0)}%`); assert(shut / n < 0.12);
  }
  for (const m of NEW) assert(Math.abs(per[m] / per.jan - 1) < 0.12, `${m} should fish about as fast as January`); assert(share.dec('eelpout') < share.jan('eelpout') && share.jan('eelpout') < share.feb('eelpout')); assert(share.mar('perch') > share.jan('perch') && share.mar('crappie') > share.jan('crappie'));
}
console.log('The months check out');
