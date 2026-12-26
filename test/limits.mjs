// The keep-or-release rules against cases worked out by hand from the DNR's 2026 rules.
// Run: npm run limits
import assert from 'node:assert/strict';
import { judge, ruleFor, headline } from '../src/data/limits.js';
import { LAKES } from '../src/data/lakes.js';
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
  ['millelacs', 'walleye', 16.75, [], false], ['millelacs', 'walleye', 17, [], true], ['millelacs', 'walleye', 22, kept(['walleye', 18]), true], ['millelacs', 'walleye', 22, kept(['walleye', 21]), false], ['millelacs', 'walleye', 18, many(2, 'walleye', 18), false], ['millelacs', 'pike', 29, [], true], ['millelacs', 'pike', 31, [], false], ['millelacs', 'smallmouth', 14, [], false], ['millelacs', 'eelpout', 20, [], false], ['millelacs', 'perch', 11, many(10, 'perch', 10), false], ['millelacs', 'tullibee', 12, many(5, 'tullibee', 11), false],
  ['winnie', 'walleye', 17, [], true], ['winnie', 'walleye', 18.5, [], false], ['winnie', 'walleye', 24, [], true], ['winnie', 'walleye', 24, kept(['walleye', 25]), false], ['winnie', 'walleye', 16, many(6, 'walleye', 15), false], ['winnie', 'pike', 24, [], false], ['winnie', 'pike', 30, many(2, 'pike', 28), false], ['winnie', 'perch', 11, many(19, 'perch', 10), true], ['winnie', 'perch', 11, many(20, 'perch', 10), false], ['winnie', 'bluegill', 7, many(5, 'bluegill', 7), false], ['winnie', 'muskie', 55, [], false],
  ['rice', 'bluegill', 7, many(5, 'bluegill', 7), false], ['rice', 'pike', 33, [], false],
  ['fish', 'walleye', 12.75, [], false], ['fish', 'walleye', 13, [], true], ['fish', 'walleye', 17, [], true], ['fish', 'walleye', 17.25, [], false], ['fish', 'walleye', 26, [], false], ['fish', 'walleye', 26.5, [], true], ['fish', 'walleye', 27, kept(['walleye', 26.5]), false], ['fish', 'walleye', 15, many(3, 'walleye', 15), false], ['fish', 'crappie', 10, many(5, 'crappie', 10), false], ['fish', 'pike', 32, [], false],
  ['pike', 'walleye', 22, [], true], ['pike', 'walleye', 22, kept(['walleye', 21]), false], ['pike', 'pike', 25, many(2, 'pike', 24), false], ['pike', 'eelpout', 22, many(4, 'eelpout', 20), false],
  ['superior', 'walleye', 14.75, [], false], ['superior', 'walleye', 15, [], true], ['superior', 'walleye', 18, many(2, 'walleye', 17), false], ['superior', 'laketrout', 30, many(3, 'laketrout', 20), false], ['superior', 'chinook', 25, many(5, 'coho', 17), false], ['superior', 'browntrout', 18, kept(['browntrout', 17]), false], ['superior', 'browntrout', 18, kept(['steelhead', 24]), true], ['superior', 'smallmouth', 13, [], false], ['superior', 'goby', 5, [], false]
];
for (const [lake, id, len, pail, ok] of cases) assert.equal(judge(lake, f(id, len), pail).ok, ok, `${lake} ${id} ${len}, ${pail.length} in the pail`);
assert.equal(judge('superior', f('steelhead', 24, { wild: true }), []).ok, false); assert.equal(judge('superior', f('steelhead', 24, { wild: false }), []).ok, true);
// Every fish in every lake gets a plain answer, and every lure and bait knows every fish.
for (const l of Object.values(LAKES)) { console.log(`${l.name}: ${headline(l.id)}`); for (const id of Object.keys(l.fish)) { const j = judge(l.id, f(id, SPECIES[id].size.median), []); assert.ok(j.why && !/undefined|NaN/.test(j.why)); if (process.argv[2]) console.log('  ', id, j.ok ? 'keep:' : 'back:', j.why); } }
for (const id of Object.keys(SPECIES)) for (const k of [...Object.values(LURES), ...Object.values(BAITS)]) if (k.taste && Object.keys(k.taste).length) if (!(id in k.taste)) console.log('no taste set:', id, k.name);
console.log(`${cases.length + 2} cases right`);
