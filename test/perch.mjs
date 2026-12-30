// Checks the Perch Power Hour without any graphics: the date, the schools, the late March
// rules and the record book. Run: npm run perch
import assert from 'node:assert/strict';
import { HOLES, PERCH, lake } from '../src/data/perch.js';
import { Schools } from '../src/sim/schools.js';
import { makeRng } from '../src/sim/rng.js';
import { closed, finishPerch, lawPerch, nextYear, perchDay, weighPail } from '../src/event/perchbook.js';
import { book, tidy } from '../src/event/book.js';

for (let y = 2027; y < 2060; y++) { const d = perchDay(y); assert.ok(d >= 25 && d <= 31); assert.equal(new Date(Date.UTC(y, 2, d)).getUTCDay(), 6); }

let moves = 0, visited = new Set();
for (let seed = 1; seed <= 200; seed++) {
  const S = new Schools({ holes: HOLES, rng: makeRng(seed), count: PERCH.schools, stay: PERCH.stay, swim: PERCH.swim });
  for (let t = 0; t < PERCH.minutes * 60; t += 0.1) {
    S.update(0.1); const at = S.list.map(s => s.to ?? s.at); assert.equal(new Set(at).size, at.length, 'two schools at one hole');
    for (const e of S.drain()) if (e.type === 'came') { moves++; visited.add(e.hole.n); assert.equal(S.under(e.hole)?.at, e.hole); }
  }
}
assert.equal(visited.size, HOLES.length); console.log(`A school moves ${(moves / 200 / PERCH.schools).toFixed(1)} times in ${PERCH.minutes} minutes`);

const fish = (species, length) => ({ species, length, weight: 1 }), pail = Array.from({ length: 19 }, () => ({ id: 'perch', length: 10, weight: 0.5 }));
for (const id of ['walleye', 'sauger', 'pike', 'bass', 'smallmouth', 'muskie']) { assert.ok(closed(id)); assert.equal(lawPerch(fish(id, 24), []).ok, false); }
assert.equal(lawPerch(fish('perch', 10), pail).ok, true); assert.equal(lawPerch(fish('perch', 10), [...pail, pail[0]]).ok, false); assert.equal(lawPerch(fish('tullibee', 12), pail).ok, true); assert.ok(lake());

const store = {}, E = book(store); assert.equal(nextYear(E), 2027); const r = weighPail([...pail, { id: 'tullibee', length: 14, weight: 1 }]); assert.deepEqual([r.kept, r.jumbo, r.lb], [19, 0, 9.5]);
const a = finishPerch(E, 2027, r); assert.ok(a.good && a.gear && !a.record); const b = finishPerch(E, 2028, { ...r, lb: 11 }); assert.ok(b.record && !b.gear); assert.equal(nextYear(E), 2029);
assert.deepEqual(tidy(JSON.parse(JSON.stringify(E))).perch, E.perch); assert.deepEqual(tidy({ ...E, perch: 'junk' }).perch, []); assert.equal(tidy({ ...E, perch: undefined }).perch.length, 0);
console.log('The Perch Power Hour checks out');
