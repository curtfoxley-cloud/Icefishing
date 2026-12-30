// Uff Da: clearly fewer fish than Old Timer, and still fish to catch at every lake.
// Run: npm run hardness
import assert from 'node:assert/strict';
import { HARDNESS, nextHardness } from '../src/data/hardness.js';
import { LURES } from '../src/data/lures.js';
import { LAKES } from '../src/data/lakes.js';
import { LAKE } from '../src/data/supper.js';
import { FishSim, SOLO, DIFFICULTY } from '../src/sim/fishSim.js';
import { FlagLine } from '../src/sim/flags.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';

for (const id of Object.keys(HARDNESS)) assert(DIFFICULTY[id] && LAKE.slow[id], id);
assert.deepEqual([nextHardness('normal'), nextHardness('old'), nextHardness('uffda')], ['old', 'uffda', 'normal']);
assert.equal(DIFFICULTY.old.rate, 1); assert(DIFFICULTY.uffda.old, 'Uff Da fish fight like Old Timer fish');

const dt = 1 / 30, M = 20, jig = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; };
function rod(zone, time, seed, difficulty) {
  const sim = new FishSim({ zone, time, rng: makeRng(seed), difficulty, air: 'overcast' }), lure = new Lure(zone.depth, LURES.spoon); sim.pace = SOLO; let n = 0, hook = 0, busy = 0;
  for (let t = 0; t < M * 60; t += dt) { if ((busy -= dt) > 0) continue; lure.update(dt, jig(t), 0, lure.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, lure); if (sim.drain().some(e => e.type === 'strike')) hook = 0.45; if (hook > 0 && (hook -= dt) <= 0 && sim.setHook().fish) { n++; lure.reset(); busy = 19; } }
  return n;
}
function flags(zone, time, seed, difficulty) {
  const rng = makeRng(seed), sim = new FishSim({ zone, time, rng, difficulty, air: 'overcast' }), F = new FlagLine({ sim, spot: zone, rng, places: [0, 1, 2, 3].map(x => ({ x: x * 9, z: -25 })) }); let n = 0;
  for (let t = 0; t < M * 60; t += 0.1) n += F.update(0.1, true).filter(e => e.type === 'pop').length; return n;
}
for (const [what, play, least] of [['fish on one rod', rod, 2], ['flags', flags, 5]]) {
  const sum = { old: 0, uffda: 0 }; let low = 99, n = 0;
  for (const lake of Object.values(LAKES)) for (const spot of lake.spots) { let here = 0; for (const time of ['morning', 'night']) for (let seed = 1; seed <= 3; seed++) { sum.old += play(spot, time, seed * 31, 'old'); const u = play(spot, time, seed * 31, 'uffda'); sum.uffda += u; here += u / 6; n++; } low = Math.min(low, here); }
  const k = sum.uffda / sum.old; console.log(`${what} in ${M} minutes: Old Timer ${(sum.old / n).toFixed(1)}, Uff Da ${(sum.uffda / n).toFixed(1)} (${Math.round(k * 100)}%), slowest spot ${low.toFixed(1)}`);
  assert(k > 0.35 && k < 0.7, `${what}: ${k}`); assert(low >= least, `${what}: a spot went dead`);
}
