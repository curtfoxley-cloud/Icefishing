// Does it pay to follow the school? One angler moves when the fish leave. One sits tight.
// Counts bites from the school's kind in 20 minutes. Run: npm run roam
import { LAKES } from '../src/data/lakes.js';
import { LURES } from '../src/data/lures.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { Roam } from '../src/sim/roam.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 30, WALK = 25, N = 60;
const jig = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.4 : 0; };
function outing(lake, time, seed, follow) {
  const plan = lake.roam, rng = makeRng(seed), roam = new Roam(plan, rng); let k = seed % plan.spots.length, sim, lure, busy = 0, n = 0, all = 0, moves = 0;
  const sit = () => { const zone = lake.spots.find(s => s.id === plan.spots[k]); roam.arrive(zone.id); sim = new FishSim({ zone, time, rng }); sim.pace = SOLO; sim.setCrowd(roam.crowd(zone.id)); lure = new Lure(zone.depth, LURES.waxie ?? LURES.spoon); };
  sit();
  for (let t = 0; t < 1200; t += dt) {
    if ((busy -= dt) > 0) continue;
    const id = plan.spots[k], what = roam.update(dt, id);
    if (what) { sim.setCrowd(roam.crowd(id)); if (what === 'gone' && follow) { k = (k + 1) % plan.spots.length; moves++; sit(); busy = WALK; continue; } }
    lure.update(dt, jig(t), 0, lure.line < lure.bottom - 1 ? 1 : 0); sim.update(dt, lure); sim.drain();
    if (sim.striker?.strikeT > 0.4) { const f = sim.setHook().fish; if (f) { all++; n += f.species === plan.fish; lure.reset(); busy = 15; } }
  }
  return [n, all, moves];
}
let bad = 0;
for (const lake of Object.values(LAKES).filter(l => l.roam)) for (const time of ['morning', 'day']) {
  const run = follow => { const s = [0, 0, 0]; for (let i = 0; i < N; i++) outing(lake, time, 100 + i, follow).forEach((v, j) => s[j] += v / N); return s; };
  const a = run(true), b = run(false); if (a[0] < b[0] * 1.15) bad++;
  console.log(`${lake.name}, ${time}: follow ${a[0].toFixed(1)} ${lake.roam.word} of ${a[1].toFixed(1)} fish, ${a[2].toFixed(1)} moves. Sit tight ${b[0].toFixed(1)} of ${b[1].toFixed(1)}`);
}
if (bad) { console.log('It does not pay to move'); process.exit(1); }
