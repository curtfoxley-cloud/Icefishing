// Ranks: every one can be reached, each lake has some for every difficulty, and no rank is ever lost.
// Run: npm run ranks
import assert from 'node:assert/strict';
import { LAKES } from '../src/data/lakes.js';
import { population } from '../src/data/species.js';
import { LADDERS, MODES, PACE, lakeNeeds } from '../src/data/ranks.js';
import { bestOf, climb, fishStep, lakeStep, nextFish, nextLake, tidyRanks, title } from '../src/ranks.js';
import { pack, unpack } from '../src/carry.js';

const fresh = (o = {}) => tidyRanks({ journal: {}, log: { pages: [] }, ...o }), times = (n, f) => { let r; for (let i = 0; i < n; i++) r = f(); return r; };
const hours = [], locks = { any: 0, old: 0, uffda: 0 };
for (const lake in LAKES) {
  assert.deepEqual(Object.keys(PACE[lake]).sort(), Object.keys(LAKES[lake].fish).sort(), `${lake}: run tools/ranks.mjs and paste the new table`);
  const modes = {}, mins = [], s = fresh();
  for (const [id, L] of Object.entries(LADDERS[lake])) {
    assert(LAKES[lake].spots.some(z => ['morning', 'day', 'night'].some(t => population(z, t, 'overcast')[id] > 0)), `${lake} ${id} can't be caught`);
    L.forEach((q, i) => { assert(Number.isInteger(q.n) && q.n > 0); if (i && !q.mode) assert(q.n > L[i - 1].n, `${lake} ${id}`); });
    const top = L.at(-1), m = Math.max(0, MODES.indexOf(top.mode)); modes[top.mode ?? 'any'] = true; locks[top.mode ?? 'any']++; mins.push(top.n * PACE[lake][id][m]); assert(top.step === 2);
    assert(top.n * PACE[lake][id][m] < 150 || !top.mode, `${lake} ${id}: a locked Legend takes too long`);
    // Play it. The wrong difficulty never makes a locked Legend, and the right one does
    if (top.mode) { for (const mode of MODES) if (mode !== top.mode) { const w = fresh(); times(60, () => climb(w, lake, id, mode)); assert.equal(fishStep(w, lake, id), 1, `${lake} ${id} ${mode}`); } }
    times(top.n - 1, () => climb(s, lake, id, top.mode ?? 'normal')); assert(fishStep(s, lake, id) < 2); const r = climb(s, lake, id, top.mode ?? 'normal'); assert.deepEqual(r.at(-1), { lake, step: 2, id }); assert.equal(nextFish(s, lake, id), null);
  }
  assert(modes.any && modes.old && modes.uffda, `${lake} has no Legend for some difficulty`);
  assert.equal(lakeStep(s, lake), 2); assert.equal(nextLake(s, lake), null);
  mins.sort((a, b) => a - b); hours.push([lake, mins.slice(0, lakeNeeds(lake, 2)).reduce((a, b) => a + b, 0) / 60]);
}
console.log(`Legend ranks: ${locks.any} on any difficulty, ${locks.old} only on Old Timer, ${locks.uffda} only on Uff Da`);
console.log(`hours of good fishing for a lake's own Legend: ${hours.map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`);

assert.equal(title('millelacs', 2, 'walleye'), 'Mille Lacs Legend: Walleye'); assert.equal(title('pike', 2), 'Pike Lake Legend');
{ const s = fresh(); assert.equal(bestOf(s, 'walleye'), null); assert.deepEqual(climb(s, 'gull', 'goby', 'old'), [], 'not a fish of this lake'); times(30, () => climb(s, 'gull', 'walleye', 'hard')); assert.equal(s.ranks.gull.fish.walleye[0], 30, 'the contest counts as Easygoing'); climb(s, 'pike', 'walleye', 'normal'); assert.deepEqual(bestOf(s, 'walleye'), { lake: 'gull', step: 2, lakes: 1 }); }
// Saves. A rank stays when the count under it does not add up any more, and nonsense does no harm
{ const s = fresh({ ranks: { gull: { step: 1, fish: { walleye: [0, 0, 0, 2], boot: [9, 9, 9, 2], perch: ['x', -4, 2.7, 99] } }, moon: {}, red: null, pike: { fish: 7 } } });
  assert.deepEqual(s.ranks.gull, { step: 1, fish: { walleye: [0, 0, 0, 2], perch: [0, 0, 2, 2] } }); assert(!s.ranks.moon && !s.ranks.red); climb(s, 'gull', 'walleye', 'old'); assert.equal(fishStep(s, 'gull', 'walleye'), 2);
  assert.deepEqual(tidyRanks(structuredClone(s)).ranks, s.ranks); }
// A save from before the ranks gets credit for its log, and for a best fish the log does not have
{ const f = (id, lake) => ({ id, lake, length: 15, weight: 1, fate: 'back' }), s = tidyRanks({ journal: { walleye: { best: { lake: 'gull' } }, pike: { best: { lake: 'red' } }, perch: { best: {} } }, log: { pages: [{ day: 1, sky: [], fish: Array(12).fill(f('walleye', 'gull')), more: { leech: { n: 9, kept: 0, best: ['perch', 9] } } }] } });
  assert.deepEqual(s.ranks.gull.fish.walleye.slice(0, 3), [12, 0, 0]); assert.equal(fishStep(s, 'gull', 'walleye'), 1); assert.equal(s.ranks.red.fish.pike[0], 1); assert.equal(s.ranks.leech.fish.perch[0], 1); }
// It moves with the journal
{ const s = fresh({ points: 5, landed: 3, tally: {}, keep: {}, goals: {} }); times(6, () => climb(s, 'superior', 'laketrout', 'uffda')); assert.deepEqual(unpack(pack(s)).ranks, s.ranks); }
console.log('ranks check out');
