// Does bait change what bites, and not how often? One rod, a good jigger, 20 minutes a try.
// Run: npm run baits [lake]
import { LAKES } from '../src/data/lakes.js';
import { LURES, rig, rigName } from '../src/data/lures.js';
import { BAITS, TWO } from '../src/data/bait.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Deadstick } from '../src/sim/deadstick.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 30, SECS = 1200, REST = 19, lakes = (process.argv[2] ? [process.argv[2]] : Object.keys(LAKES)).map(l => LAKES[l]);
const jig = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.5 : 0; };
function outing(zone, time, seed, kit, bait) {
  const rng = makeRng(seed), out = []; let busy = 0, hook = -1; const two = bait && new Deadstick({ zone, time, rng, bait }), sim = two ? two.sim : new FishSim({ zone, time, rng }), lure = kit && new Lure(zone.depth, kit); if (!two) sim.pace = SOLO;
  for (let t = 0; t < SECS; t += dt) {
    if ((busy -= dt) > 0) continue;
    if (two) { two.update(dt); if (two.striker?.strikeT > 1.5) { out.push(two.grab().species); two.rebait(); busy = REST; } continue; }
    lure.update(dt, jig(t), 0, lure.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, lure); for (const e of sim.drain()) if (e.type === 'strike') hook = 0.45;
    if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { out.push(f.species); lure.reset(); busy = REST; } }
  }
  return out;
}
const row = (name, kit, bait) => {
  const by = {}; let n = 0, c = 0; for (const l of lakes) for (const s of l.spots) for (const time of ['morning', 'day', 'night']) for (let i = 0; i < (lakes.length > 1 ? 1 : 5); i++) { c++; for (const id of outing(s, time, 60 + i * 7 + c, kit, bait)) { by[id] = (by[id] ?? 0) + 1; n++; } }
  console.log(name.padEnd(28), (n / c).toFixed(1).padStart(5), ' ', Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${(v / n * 100).toFixed(0)}%`).join(', '));
};
console.log('On the jig, fish per 20 minutes'); for (const id in LURES) for (const b of new Set([LURES[id].own, ...LURES[id].takes])) row(rigName(id, b), rig(id, b));
console.log('On the second rod alone'); for (const b of TWO) row(BAITS[b].name, null, b);
