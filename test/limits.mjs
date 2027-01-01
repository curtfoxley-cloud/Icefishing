// The keep-or-release rules against cases worked out by hand from the DNR's 2026 rules.
// Run: npm run limits
import assert from 'node:assert/strict';
import { headline, isShut, judge, placeOf, ruleFor, sheet } from '../src/data/limits.js';
import { MONTHS } from '../src/data/months.js';
import { OPEN, lakeIn } from '../src/data/season.js';
import { population } from '../src/data/species.js';
import { LAKES, fishAt } from '../src/data/lakes.js';
import { SPECIES } from '../src/data/species.js';
import { LURES } from '../src/data/lures.js';
import { BAITS } from '../src/data/bait.js';

const f = (id, length, more) => ({ species: id, length, ...more }), kept = (...l) => l.map(([id, length]) => ({ id, length })), many = (n, id, length) => Array.from({ length: n }, () => ({ id, length }));
const cases = [
  // lake, fish, inches, pail, may keep
  ['vermilion', 'walleye', 19.75, [], true], ['vermilion', 'walleye', 20, [], false], ['vermilion', 'walleye', 26, [], false], ['vermilion', 'walleye', 26.25, [], true], ['vermilion', 'walleye', 27, kept(['walleye', 28]), false], ['vermilion', 'walleye', 15, many(4, 'walleye', 15), false],
  ['red', 'walleye', 17, [], true], ['red', 'walleye', 18, [], true], ['red', 'walleye', 18, kept(['walleye', 19]), false], ['red', 'walleye', 14, kept(['walleye', 19]), true], ['red', 'pike', 35, [], false], ['red', 'pike', 24, many(3, 'pike', 24), false], ['red', 'sturgeon', 40, [], false],
  ['leech', 'walleye', 23, [], true], ['leech', 'walleye', 23, kept(['walleye', 21]), false], ['leech', 'bluegill', 8, [...many(3, 'bluegill', 7), ...many(2, 'pumpkinseed', 6)], false], ['leech', 'crappie', 9, many(5, 'crappie', 9), false], ['leech', 'pike', 24, [], false], ['leech', 'smallmouth', 15, [], false],
  ['lotw', 'walleye', 19.25, [], true], ['lotw', 'walleye', 19.5, [], false], ['lotw', 'walleye', 28, [], false], ['lotw', 'walleye', 29, [], true], ['lotw', 'walleye', 15, many(4, 'walleye', 15), false], ['lotw', 'sauger', 13, many(4, 'walleye', 15), true], ['lotw', 'sauger', 13, many(6, 'sauger', 13), false], ['lotw', 'sauger', 19.5, [], true], ['lotw', 'smallmouth', 14, [], true],
  ['gull', 'walleye', 21, kept(['walleye', 22]), false], ['gull', 'walleye', 16, many(5, 'walleye', 15), true], ['gull', 'pike', 41, [], true], ['gull', 'muskie', 52, [], false],
  ['minnetonka', 'pike', 24, [], false], ['minnetonka', 'pike', 28, many(2, 'pike', 28), false], ['minnetonka', 'pike', 21, many(9, 'pike', 20), true], ['minnetonka', 'carp', 25, [], true],
  ['millelacs', 'walleye', 16.75, [], false], ['millelacs', 'walleye', 17, [], false], ['millelacs', 'walleye', 17.25, [], true], ['millelacs', 'walleye', 22, kept(['walleye', 18]), true], ['millelacs', 'walleye', 22, kept(['walleye', 21]), false], ['millelacs', 'walleye', 18, many(2, 'walleye', 18), false], ['millelacs', 'pike', 29, [], true], ['millelacs', 'pike', 30, [], true], ['millelacs', 'pike', 30.25, [], false], ['millelacs', 'bass', 16.75, [], true], ['millelacs', 'bass', 17, [], false], ['millelacs', 'bass', 14, many(3, 'bass', 14), false], ['millelacs', 'smallmouth', 14, [], false], ['millelacs', 'eelpout', 20, [], false], ['millelacs', 'perch', 11, many(10, 'perch', 10), false], ['millelacs', 'tullibee', 12, many(5, 'tullibee', 11), false],
  ['winnie', 'walleye', 17, [], true], ['winnie', 'walleye', 18.5, [], false], ['winnie', 'walleye', 24, [], true], ['winnie', 'walleye', 24, kept(['walleye', 25]), false], ['winnie', 'walleye', 16, many(6, 'walleye', 15), false], ['winnie', 'pike', 24, [], false], ['winnie', 'pike', 30, many(2, 'pike', 28), false], ['winnie', 'perch', 11, many(19, 'perch', 10), true], ['winnie', 'perch', 11, many(20, 'perch', 10), false], ['winnie', 'bluegill', 7, many(5, 'bluegill', 7), false], ['winnie', 'muskie', 55, [], false],
  ['rice', 'crappie', 9, many(4, 'crappie', 9), true], ['rice', 'crappie', 9, many(5, 'crappie', 9), false], ['rice', 'bluegill', 7, many(5, 'bluegill', 7), false], ['rice', 'pike', 33, [], false],
  ['fish', 'walleye', 12.75, [], false], ['fish', 'walleye', 13, [], true], ['fish', 'walleye', 17, [], true], ['fish', 'walleye', 17.25, [], false], ['fish', 'walleye', 26, [], false], ['fish', 'walleye', 26.5, [], true], ['fish', 'walleye', 27, kept(['walleye', 26.5]), false], ['fish', 'walleye', 15, many(3, 'walleye', 15), false], ['fish', 'crappie', 10, many(5, 'crappie', 10), false], ['fish', 'pike', 32, [], false],
  ['pike', 'walleye', 22, [], true], ['pike', 'walleye', 22, kept(['walleye', 21]), false], ['pike', 'pike', 25, many(2, 'pike', 24), false], ['pike', 'eelpout', 22, many(4, 'eelpout', 20), false],
  ['superior', 'walleye', 14.75, [], false], ['superior', 'walleye', 15, [], true], ['superior', 'walleye', 18, many(2, 'walleye', 17), false], ['superior', 'laketrout', 30, many(3, 'laketrout', 20), false], ['superior', 'chinook', 25, many(5, 'coho', 17), false], ['superior', 'browntrout', 18, kept(['browntrout', 17]), false], ['superior', 'browntrout', 18, kept(['steelhead', 24]), true], ['harbor', 'smallmouth', 13, [], false], ['harbor', 'smallmouth', 14, [], true], ['superior', 'smallmouth', 13, [], true], ['harbor', 'perch', 9, many(24, 'perch', 9), true], ['superior', 'perch', 9, many(20, 'perch', 9), false], ['harbor', 'walleye', 14, [], false], ['superior', 'coho', 9.75, [], false], ['superior', 'steelhead', 15.75, [], false], ['superior', 'goby', 5, [], false]
];
for (const [lake, id, len, pail, ok] of cases) assert.equal(judge(lake, f(id, len), pail).ok, ok, `${lake} ${id} ${len}, ${pail.length} in the pail`);
assert.equal(judge('superior', f('steelhead', 24, { wild: true }), []).ok, false); assert.equal(judge('superior', f('steelhead', 24, { wild: false }), []).ok, true);
// Which lakes count toward which limit
{ const on = (lake, n, id, length) => many(n, id, length).map(k => ({ ...k, lake })), ok = (lake, id, len, pail) => judge(lake, f(id, len), pail).ok;
  assert(ok('vermilion', 'pike', 24, on('lotw', 2, 'pike', 24)), 'two pike from Lake of the Woods leave Vermilion whole'); assert(!ok('vermilion', 'pike', 24, on('fish', 2, 'pike', 24)), 'one limit for the northeast zone'); assert(ok('gull', 'pike', 24, on('fish', 2, 'pike', 24)), 'Gull has its own'); assert(!ok('gull', 'pike', 24, on('gull', 2, 'pike', 24)));
  assert.equal(judge('gull', f('pike', 24), [...on('minnetonka', 7, 'pike', 20), ...on('red', 3, 'pike', 24)]).why, 'Daily limit reached: 10 pike statewide. It goes back'); assert(ok('leech', 'pike', 28, on('millelacs', 2, 'pike', 28)), 'size caps stay in their zone');
  assert(ok('millelacs', 'perch', 9, on('gull', 15, 'perch', 9))); assert(!ok('millelacs', 'perch', 9, on('gull', 20, 'perch', 9))); assert(!ok('gull', 'perch', 9, on('superior', 21, 'perch', 9))); assert(!ok('vermilion', 'walleye', 27, on('gull', 1, 'walleye', 22)), 'one over 20 across the state');
  assert(!ok('gull', 'walleye', 15, [...on('red', 4, 'walleye', 15), ...on('vermilion', 2, 'walleye', 15)])); assert.equal(judge('vermilion', f('walleye', 15), on('gull', 5, 'walleye', 15)).why, '5 of 6 walleye and sauger kept today, statewide'); }
// Both ends of every size rule, to the quarter inch the card shows, on every lake
const livesAt = place => Object.keys(fishAt(LAKES[place === 'harbor' ? 'superior' : place].fish, place === 'harbor'));
for (const place of [...Object.keys(LAKES), 'harbor']) for (const id of livesAt(place)) {
  const r = ruleFor(place, id), ok = len => judge(place, f(id, len), []).ok, is = (len, want) => assert.equal(ok(len), want, `${place} ${id} at ${len}`); if (!r || r.shut) continue;
  const min = r.min?.[id] ?? (r.min > 0 ? r.min : 0), sized = !r.over?.[2] || r.over[2] === id;
  if (min) { is(min, true); is(min - 0.25, false); is(min - 0.1, true); is(min - 0.2, false); } if (r.above) { is(r.above, false); is(r.above + 0.25, true); } if (r.max) { is(r.max, true); is(r.max + 0.25, false); }
  if (r.back && sized) { is(r.back[0] - 0.25, true); is(r.back[0], false); is(r.back[1], false); if (r.back[1] < 90) is(r.back[1] + 0.25, true); } if (r.slot) { is(r.slot[1], true); is(r.slot[1] + 0.25, false); is(r.over[0], false); is(r.over[0] + 0.25, true); }
  // The last fish of the limit stays, and the next one goes back
  const good = r.above ? r.above + 1 : min || (r.back ? r.back[0] - 2 : 10); const n = r.most?.[id] ?? r.n; assert.ok(judge(place, f(id, good), many(n - 1, id, good)).ok, `${place} ${id} ${n - 1}`); assert.ok(/^Daily limit reached/.test(judge(place, f(id, good), many(n, id, good)).why));
}
// Every answer names what becomes of the fish
assert.equal(judge('harbor', f('goby', 5), []).act, 'turnin'); assert.equal(judge('gull', f('walleye', 15), []).act, 'keep'); assert.equal(judge('gull', f('muskie', 50), []).act, 'release');
// Seasons: what is open in January and shut in late March
assert.deepEqual(['walleye', 'pike', 'perch', 'muskie'].map(id => [isShut('gull', id), isShut('gull', id, [2, 28]), isShut('gull', id, [3, 1])]), [[false, false, true], [false, false, true], [false, false, false], [true, true, true]]); assert.ok(!isShut('lotw', 'walleye', [4, 14]) && isShut('lotw', 'walleye', [4, 15]) && !isShut('lotw', 'pike', [4, 30]));
assert.equal(placeOf('superior', 'harbor'), 'harbor'); assert.equal(placeOf('superior', 'ledge'), 'superior'); assert.equal(placeOf('gull', 'extravaganza'), 'gull');
// The rules page covers every fish once, and says the numbers that judge() uses
for (const place of [...Object.keys(LAKES), 'harbor']) {
  const rows = sheet(place), fish = livesAt(place); assert.deepEqual(rows.flatMap(r => r.of).sort(), [...fish].sort(), place);
  for (const row of rows) { const r = ruleFor(place, row.of[0]), words = row.lines.join('. '); assert.ok(!/undefined|NaN|null/.test(words + row.name), words); if (!r || r.shut) { assert.equal(row.n, 0); continue; } for (const v of [r.n, r.above, r.max, ...(r.slot ?? []), ...(r.over && (!r.over[2] || row.of.includes(r.over[2])) ? r.over.slice(0, 2) : []), ...(r.back ?? []).filter(b => b < 90), ...row.of.map(id => r.most?.[id] ?? 0), ...row.of.map(id => r.min?.[id] ?? 0)].filter(v => v > 0)) assert.ok(new RegExp(`\\b${String(v).replace('.', '\\.')}\\b`).test(words), `${place} ${row.name} says ${v}: ${words}`); }
  if (process.argv[2]) for (const r of rows) console.log(`  ${place} | ${r.name} | ${r.lines.join('. ')}`);
}
// Every fish in every lake gets a plain answer, and every lure and bait knows every fish.
for (const l of Object.values(LAKES)) { console.log(`${l.name}: ${headline(l.id)}`); for (const id of Object.keys(l.fish)) { const j = judge(l.id, f(id, SPECIES[id].size.median), []); assert.ok(j.why && !/undefined|NaN/.test(j.why)); if (process.argv[2]) console.log('  ', id, j.ok ? 'keep:' : 'back:', j.why); } }
for (const id of Object.keys(SPECIES)) for (const k of [...Object.values(LURES), ...Object.values(BAITS)]) if (k.taste && Object.keys(k.taste).length) if (!(id in k.taste)) console.log('no taste set:', id, k.name);
// Every fish on a rules page can bite there, in every month, and every fish that can bite is on the page.
for (const id of Object.keys(LAKES)) for (const m of OPEN) {
  const spots = lakeIn(id, m).spots;
  for (const place of [id, ...(id === 'superior' ? ['harbor'] : [])]) {
    const here = spots.filter(s => placeOf(id, s.id) === place); if (!here.length) continue;
    const best = {}; for (const s of here) for (const t of ['morning', 'day', 'night']) { const o = population(s, t, 'clear'), all = Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) best[k] = Math.max(best[k] ?? 0, o[k] / all); }
    const page = sheet(place, [], MONTHS[m].when).flatMap(r => r.of); assert.deepEqual([...page].sort(), Object.keys(best).sort(), `${place} in ${m}`);
    for (const k of page) assert.ok(best[k] > 0.0025, `${k} is on the ${place} page in ${m}, but it is ${(best[k] * 100).toFixed(2)}% of the fish at its best`);
  }
}
assert.match(headline('superior', MONTHS.dec.when, lakeIn('superior', 'dec').spots), /^Only the harbor is open/); assert.ok(!lakeIn('superior', 'dec').fish.laketrout && lakeIn('superior', 'jan').fish.laketrout);
for (const id of ['brooktrout', 'muskie']) assert.equal(judge('superior', f(id, 30), []).act, 'release');
console.log(`${cases.length + 2} cases right`);
