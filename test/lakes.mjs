// The four waters around Duluth against the facts in Curt's lake spec and the state's surveys.
// Run: npm run lakes
import assert from 'node:assert/strict';
import { LAKES, spotOf } from '../src/data/lakes.js';
import { CHARTS } from '../src/data/charts.js';
import { chartOf } from '../src/map.js';
import { lakeIn } from '../src/data/season.js';
import { judge, sheet } from '../src/data/limits.js';
import { population } from '../src/data/species.js';

const FACTS = {                                                  // state number, deepest water, kinds that must live there, kinds that must not
  fish: ['69049100', 36, ['walleye', 'perch', 'pike', 'crappie', 'bluegill', 'bass', 'pumpkinseed', 'rockbass'], ['muskie', 'sauger', 'laketrout']],
  rice: ['69037100', 8, ['walleye', 'perch', 'pike', 'crappie', 'bluegill', 'bass'], ['muskie', 'eelpout', 'sauger', 'laketrout']],
  pike: ['69049000', 60, ['walleye', 'perch', 'pike', 'crappie', 'bluegill', 'bass', 'pumpkinseed', 'rockbass'], ['muskie', 'eelpout', 'sauger', 'laketrout']],
  superior: ['16000100', 1333, ['laketrout', 'coho', 'chinook', 'steelhead', 'browntrout'], ['bluegill', 'pumpkinseed', 'bass']]
};
const share = (spot, id, time = 'day') => { const o = population(spot, time); return (o[id] ?? 0) / Object.values(o).reduce((a, b) => a + b, 0); };
for (const [id, [dow, deep, has, not]] of Object.entries(FACTS)) {
  const l = LAKES[id]; assert.equal(l.dow, dow); assert.ok(l.spots.at(-1).depth <= deep, `${id} is no deeper than ${deep}`);
  for (const f of has) assert.ok(l.fish[f], `${id} has ${f}`); for (const f of not) assert.ok(!l.fish[f], `${id} has no ${f}`);
  assert.ok(sheet(id).length);
}
for (const [id, l] of Object.entries(LAKES)) {                   // "See the lake": every lake has a true chart with every spot on it
  const c = CHARTS[id]; assert.ok(c?.water && chartOf(l).includes('</svg>'), `${id} has a chart`);
  assert.deepEqual(Object.keys(c.spots).sort(), l.spots.map(s => s.id).sort(), `the ${id} chart shows every spot`);
  for (const [x, y] of Object.values(c.spots)) assert.ok(x > 0 && x < 599 && y > 0 && y < 640);
}
for (const s of LAKES.red.spots) assert.ok(CHARTS.red.spots[s.id][0] > CHARTS.red.edge[0], `${s.id} is outside the Red Lake Nation water`);
assert.equal(spotOf('superior', 'lester').name, 'River mouth', 'old journals keep the name'); assert.equal(spotOf('superior', 'point').name, 'Minnesota Point');
const spot = (lake, id) => LAKES[lake].spots.find(s => s.id === id);
assert.ok(spot('pike', 'basin').depth >= 55); assert.ok(LAKES.pike.fish.walleye.rate > LAKES.pike.fish.pike.rate, 'Pike Lake is a walleye lake');
for (const s of LAKES.superior.spots.filter(s => s.depth > 40)) { const o = population(s, 'day'); assert.equal(Object.keys(o).sort((a, b) => o[b] - o[a])[0], 'laketrout', `lake trout come first at ${s.name}`); assert.ok(share(s, 'walleye') + share(s, 'pike') + share(s, 'perch') < 0.03, `no inland fish at ${s.name}`); }
for (const s of LAKES.fish.spots) assert.ok(share(s, 'bass') < 0.1);
// No lake borrows another lake's rule.
const keep = (lake, species, length, kept = []) => judge(lake, { species, length }, kept).ok, some = (n, id, length) => Array.from({ length: n }, () => ({ id, length }));
for (const [len, ok] of [[12.75, false], [13, true], [13.25, true], [16.75, true], [17, true], [17.25, false], [25.75, false], [26, false], [26.25, true]]) { assert.equal(keep('fish', 'walleye', len), ok, `Fish Lake walleye at ${len}`); for (const l of ['rice', 'pike']) assert.equal(keep(l, 'walleye', len), true, `${l} walleye at ${len}`); }
assert.ok(!keep('fish', 'walleye', 27, some(3, 'walleye', 15)), 'the big one is not a fourth walleye');
for (const id of ['crappie', 'bluegill']) { assert.ok(!keep('fish', id, 8, some(5, id, 8))); assert.ok(!keep('rice', id, 8, some(5, id, 8))); assert.ok(keep('pike', id, 8, some(5, id, 8))); }
for (const l of ['fish', 'rice', 'pike']) for (const [len, ok] of [[29.75, true], [30, false], [40, false], [40.25, true]]) assert.equal(keep(l, 'pike', len), ok);
// Typical ice in inches from tools/ice.py: the least and most a hole should show, by month
for (const [m, lo, hi] of [['dec', 6, 16], ['jan', 9, 21], ['feb', 12, 29], ['mar', 13, 32]]) for (const id of ['fish', 'rice', 'pike']) for (const s of lakeIn(id, m).spots) assert.ok(s.ice[0] >= lo && s.ice[1] <= hi, `${id} ${s.id} in ${m}: ${s.ice}`);
console.log('the four Duluth waters match');
for (const l of Object.values(LAKES)) for (const s of l.spots) {
  assert.equal(l.spots.filter(o => o.name === s.name).length, 1, `${l.name}: one spot called ${s.name}`);
  if (/^\d/.test(s.name)) { assert.equal(s.name, `${s.depth} feet`, `${l.name}: a spot with no name goes by its depth`); assert.equal(s.litter, 'plain', `${l.name}, ${s.name}: nothing guessed on the bottom`); }
}
