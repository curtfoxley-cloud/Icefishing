// The log: every fish gets one line, the reason stays as it was, and nothing in it touches limits or money.
import assert from 'node:assert/strict';
import { CARRY, HOLD, carried, closeDay, lakesOn, today, fateOf, fold, lakesIn, logged, mend, pageOf, skyOf, sold, tidyLog, titleOf, write } from '../src/log.js';
import { decide, headHome, keepFish, keptToday, newDay, tidyKeep } from '../src/keep.js';
import { sellPail, tidyFry } from '../src/fry.js';
import { tidyGoals } from '../src/goals.js';
import { judge, standing } from '../src/data/limits.js';
import { LAKES } from '../src/data/lakes.js';
import { weightFor } from '../src/data/species.js';
import { pack, unpack } from '../src/carry.js';

const fresh = () => tidyLog(tidyFry(tidyKeep(tidyGoals({ journal: {}, points: 0, landed: 0 })))), fish = (species, length) => ({ species, length, weight: weightFor(species, length) }), again = s => tidyLog(tidyFry(tidyKeep(JSON.parse(JSON.stringify(s)))));
// Land a fish the way the game does, and keep it if `keep` is true
const land = (s, lake, id, len, keep, spot = LAKES[lake].spots[1].id, says = 'Overcast, 14°F', time = 'day') => { const f = fish(id, len), v = decide(s, lake, spot, f), e = write(s, { day: s.keep.day.n }, f, { lake, spot, time, says, down: 20, act: v.act, why: v.ok ? '' : v.why }); if (keep && keepFish(s, lake, spot, f)) e.fate = 'kept'; return e; };

{ // One line for each fish, with what became of it
  const s = fresh(), a = land(s, 'vermilion', 'walleye', 21, true), b = land(s, 'vermilion', 'walleye', 16, true), c = land(s, 'vermilion', 'walleye', 15), d = land(s, 'superior', 'goby', 5, true, 'harbor');
  assert.equal(logged(s.log), 4); assert.equal(s.log.pages.length, 1); assert.equal(fateOf(a), 'Went back. Protected size. 20 to 26 inches'); assert.equal(fateOf(b), 'Kept'); assert.equal(fateOf(c), 'You let it go'); assert.equal(fateOf(d), 'Turned in to the DNR. Invasive'); assert.equal(d.spot, 'harbor'); assert.equal(keptToday(s).length, 1);
  // Selling marks the kept fish and nothing else, and today's limit does not move
  const lb = headHome(s).lb; assert(sellPail(s, lb).cash > 0); sold(s); assert.deepEqual(s.log.pages[0].fish.map(f => f.fate), ['back', 'fry', 'back', 'turnin']); assert.equal(keptToday(s).length, 1); assert.equal(headHome(s), null, 'a pail sells once'); assert.equal(logged(s.log), 4);
  // Saving and loading changes nothing, twice over
  assert.deepEqual(again(s).log, s.log); assert.deepEqual(again(again(s)).log, s.log);
  newDay(s); land(s, 'gull', 'perch', 9, true); assert.equal(s.log.pages.length, 2); assert.equal(titleOf(s.log.pages[1]), 'Day 2'); assert.deepEqual(lakesIn(s.log), ['superior', 'vermilion', 'gull'].sort((x, y) => Object.keys(LAKES).indexOf(x) - Object.keys(LAKES).indexOf(y)));
}
{ // Events have pages of their own. The fry never touches them, and today's page is still there after
  const s = fresh(); land(s, 'gull', 'perch', 9, true); const e = write(s, { event: 'perch', year: 2027 }, fish('perch', 11), { lake: 'winnie', spot: 'ravens', time: 'day', says: 'Sunny, 43°F' }); e.fate = 'kept'; land(s, 'gull', 'perch', 9, true); sold(s);
  assert.equal(s.log.pages.length, 2); assert.equal(pageOf(s.log, { day: 1 }).fish.length, 2); assert.equal(e.fate, 'kept'); assert.equal(titleOf(s.log.pages[1]), 'Perch Power Hour, 2027'); assert.equal(keptToday(s).length, 2);
}
{ const s = fresh(); land(s, 'gull', 'perch', 9, false, undefined, 'Overcast, 8°F', 'morning'); land(s, 'gull', 'perch', 9, false, undefined, 'Overcast, 8°F', 'morning'); land(s, 'gull', 'perch', 9, false, undefined, 'Light snow, 6°F', 'morning'); land(s, 'gull', 'perch', 9, false, undefined, 'Clear, −20°F', 'night'); assert.equal(skyOf(s.log.pages[0]), 'Morning: overcast, 8°F, then light snow, 6°F. Night: clear, −20°F.'); }
{ // Old saves, junk, and saves with parts missing
  assert.deepEqual(tidyLog({}).log, { pages: [] }); assert.deepEqual(tidyLog({ log: 'x' }).log, { pages: [] });
  const t = tidyLog({ log: { pages: [null, 5, { day: 1 }, { day: 2, fish: [null, { id: 'moonfish', length: 3, lake: 'gull' }, { id: 'perch', length: 9, lake: 'moon' }, { id: 'perch', length: 9, lake: 'gull', fate: 'eaten', time: 'noon', extra: 1 }], more: { moon: { n: 1 }, gull: { n: 2, best: ['constructor', 1] } } }] } }).log;
  assert.deepEqual(t.pages, [{ day: 2, sky: [], fish: [{ id: 'perch', length: 9, weight: 0, lake: 'gull', fate: 'back' }] }]);
}
{ // A long life of fishing: the oldest fish become counts, no fish goes missing, and the save stays small
  const s = fresh(), want = HOLD.fish + 500; for (let i = 0; i < want; i++) { if (i % 25 === 0 && i) { headHome(s); newDay(s); } land(s, i % 2 ? 'gull' : 'vermilion', 'walleye', 13 + i % 16, true); }
  assert.equal(logged(s.log), want); assert.equal(s.log.pages.reduce((a, p) => a + p.fish.length, 0), HOLD.fish); assert(!s.log.cut); const t = performance.now(), size = JSON.stringify(s).length; console.log(`a full log: ${Math.round(size / 1024)} KB in the save, written in ${(performance.now() - t).toFixed(1)} ms`); assert(size < 6e5); assert.deepEqual(again(s).log, s.log);
  const code = pack(s), bare = pack({ ...s, log: undefined }), got = unpack(code).log; console.log(`the journal code: ${bare.length} letters without the log, ${code.length} with a full one`); assert(code.length < bare.length + 24000); assert.equal(got.pages.reduce((a, p) => a + p.fish.length, 0), CARRY.fish); assert.deepEqual(got.pages.at(-1), s.log.pages.at(-1)); assert.equal(got.pages.length, Math.min(CARRY.pages, s.log.pages.length)); assert.equal(logged(s.log), want, 'packing leaves your own log alone');
  // Fold in the middle of today, then go on fishing on the same page
  const c = { log: fold(structuredClone({ pages: [s.log.pages.at(-1)] }), { fish: 5, pages: 5 }), keep: s.keep }; write(c, { day: s.keep.day.n }, fish('perch', 9), { lake: 'gull', time: 'day', says: 'Clear' }); assert.equal(c.log.pages.length, 1); assert.equal(c.log.pages[0].fish.length, 6);
  const many = { pages: Array.from({ length: CARRY.pages + 3 }, (_, i) => ({ day: i + 1, sky: [], fish: [{ id: 'perch', length: 9, lake: 'gull', fate: 'back' }] })) }, k = carried(many); assert(k.cut); assert.equal(k.pages[0].day, 4);
}
assert.deepEqual(unpack(pack({ ...fresh(), log: undefined })).log, { pages: [] }, 'a code from before the log');

{ // Two lakes in one day. The day holds both, and says which limits are whose
  const s = fresh(); land(s, 'red', 'walleye', 15, true); land(s, 'red', 'walleye', 16, true); land(s, 'red', 'perch', 9); headHome(s); sold(s); land(s, 'minnetonka', 'bluegill', 7, true); land(s, 'minnetonka', 'bass', 14);
  assert.equal(s.log.pages.length, 1); assert.deepEqual(lakesOn(s.log.pages[0]), [{ lake: 'minnetonka', says: 'Kept 1 bluegill, 1 not kept' }, { lake: 'red', says: 'Kept 2 walleye, 1 not kept' }]);
  const t = today(s); assert.deepEqual(t.map(g => [g.who, g.rows.map(r => [r.name, r.had, r.n, r.left])]), [['', [['Walleye and sauger', 2, 6, 4], ['Sunfish', 1, 20, 19]]], ['Upper Red Lake', [['Walleye', 2, 4, 2]]]]);
  assert(today(s, ['leech']).some(g => g.who === 'Leech Lake'), 'the lake you are headed to');
  // An ended day keeps its limits as they were
  closeDay(s); newDay(s); assert.deepEqual(s.log.pages[0].limits[1], { who: 'Upper Red Lake', rows: [{ name: 'Walleye', had: 2, n: 4 }] }); assert.deepEqual(again(s).log, s.log); assert.deepEqual(today(s), []); assert.deepEqual(unpack(pack(s)).log, s.log);
  land(s, 'superior', 'perch', 9, true, 'harbor'); assert(today(s).some(g => g.who === 'Duluth harbor'), 'the harbor has its own rules');
}
{ // A day that began before the log did still gets its kept fish, once
  const s = fresh(); land(s, 'vermilion', 'walleye', 15.123, true); land(s, 'vermilion', 'walleye', 16, true); s.log.pages = []; land(s, 'millelacs', 'perch', 9, true); land(s, 'millelacs', 'perch', 8);
  mend(s); mend(again(s)); assert.deepEqual(lakesOn(s.log.pages[0]), [{ lake: 'millelacs', says: 'Kept 1 perch, 1 not kept' }, { lake: 'vermilion', says: 'Kept 2 walleye' }]); assert.deepEqual(mend(again(s)).log, s.log);
}
{ // What is left must agree with the judge, on every place and for every fish
  const k = (id, length) => ({ id, length }); let n = 0;
  for (const place of [...Object.keys(LAKES), 'harbor']) for (const id of Object.keys(LAKES[place === 'harbor' ? 'superior' : place].fish)) for (const len of [9, 12, 16, 20, 25, 32]) {
    const kept = []; while (kept.length < 40 && judge(place, fish(id, len), kept).ok) kept.push(k(id, len)); if (!kept.length || kept.length === 40) continue;
    const G = standing([place], kept), g = G.find(g => g.who) ?? {}, r = g.rows?.find(r => r.had === kept.length) ?? G.find(g => !g.who)?.rows[0]; assert(r && (!r.left || r.but), `${place} ${id} ${len}: ${JSON.stringify(G)}`); n++;
  }
  console.log(`${n} full limits agree with the judge`);
}
console.log('ok');
