// Tips: a tip you have had stays had, old saves do not start over, and a damaged save does no harm.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL, known, knows, tidyTips } from '../src/tips.js';
import { pack } from '../src/carry.js';

const of = s => tidyTips(s).taught, read = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
assert.deepEqual(of({ landed: 0, mode: 'jig' }), {}, 'a new player has had none');
const old = of({ landed: 200, mode: 'jig' });
for (const id of ['jig', 'pause', 'reel', 'thumb', 'turned', 'nod', 'nib', 'run']) assert(knows(old, id), `200 fish, and still told about ${id}`);
assert(!knows(old, 'camp') && !knows(old, 'gate') && !knows(old, 'flags'), 'places you have not been still get their tips');
assert(knows(of({ landed: 9, mode: 'flag' }), 'sit') && knows(of({ landed: 0, survival: { n: 1 } }), 'camp') && knows(of({ landed: 0, event: { years: [1] } }), 'gate'));
assert.deepEqual(of({ landed: 200, taught: {} }), {}, 'after tips are turned on again, a restart does not take them away');
assert.deepEqual(of({ landed: 200, taught: { jig: 1, nib: 3.5, bad: 'x', neg: -1, ['x'.repeat(40)]: 1, later: 1 } }), { jig: 1, nib: 3, later: 1 });
assert.deepEqual(of({ landed: 0, taught: [1] }), {}); assert(!knows({ nib: 5 }, 'nib') && knows({ nib: 6 }, 'nib'));
// Every id the save credits is one the game still uses
const src = ['main.js', 'flagup.js', 'ride.js', 'survive.js', 'event/play.js', 'event/perch.js'].map(read).join(''), every = of({ landed: 9, mode: 'flag', survival: { n: 1 }, event: { years: [1] }, thief: { caught: 1 } });
for (const id of Object.keys(every)) assert(src.includes(`'${id}'`) || id.startsWith('see-'), `no tip is called ${id}`);
// Every tip in the code is in the count, and is there once
for (const [, id] of src.matchAll(/this\.(?:tip|learn)\('([\w-]+)'/g)) assert(ALL.includes(id), `${id} is not in ALL`);
assert.equal(new Set(ALL).size, ALL.length); assert.equal(known({}), 0); assert.equal(known(Object.fromEntries(ALL.map(id => [id, 9]))), ALL.length);
assert(!atob(pack({ journal: {}, taught: { jig: 1 } }).split(':')[1]).includes('taught'), 'the journal code leaves the tips out');
console.log(`An old save has had ${Object.keys(every).length} tips. A new one has had none.`);
