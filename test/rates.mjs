// How many fish a decent angler lands in 20 minutes, with a jig in hand and a second rod
// out, for every lake, spot, time and kind of weather.
// Run: npm run rates [lake]
import { LAKES } from '../src/data/lakes.js';
import { WEATHER_IDS } from '../src/data/weather.js';
import { LURES } from '../src/data/lures.js';
import { FishSim } from '../src/sim/fishSim.js';
import { Deadstick } from '../src/sim/deadstick.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 30, M = 20, N = 8, FIGHT = 14, REST = 5, lakes = process.argv[2] ? [process.argv[2]] : Object.keys(LAKES);
const jig = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; };
function outing(zone, time, air, seed) {
  const rng = makeRng(seed), sim = new FishSim({ zone, time, air, rng }), two = new Deadstick({ zone, time, air, rng, bait: 'shiner' }), lure = new Lure(zone.depth, LURES.spoon);
  const at = []; let hook = -1, busy = 0;
  for (let t = 0; t < M * 60; t += dt) {
    if ((busy -= dt) > 0) continue;
    lure.update(dt, jig(t), 0, lure.line < zone.depth - 1.2 ? 1 : 0); sim.update(dt, lure); two.update(dt);
    for (const e of sim.drain()) if (e.type === 'strike') hook = 0.45;
    if (hook > 0 && (hook -= dt) <= 0 && sim.setHook().fish) { at.push(t); lure.reset(); busy = FIGHT + REST; }
    else if (two.striker?.strikeT > 1.5) { two.grab(); two.rebait(); at.push(t); busy = FIGHT + REST; }
  }
  return at;
}
const cells = [], gaps = [];
for (const id of lakes) for (const s of LAKES[id].spots) for (const time of ['morning', 'day', 'night']) for (const air of WEATHER_IDS) {
  let n = 0; for (let i = 0; i < N; i++) { const at = outing(s, time, air, 40 + i); n += at.length; at.forEach((t, k) => gaps.push(t - (at[k - 1] ?? 0))); }
  cells.push({ id, spot: s.id, time, air, n: n / N });
}
const mean = l => (l.reduce((a, c) => a + c.n, 0) / l.length).toFixed(1), by = k => [...new Set(cells.map(c => c[k]))].map(v => `${v} ${mean(cells.filter(c => c[k] === v))}`).join(', ');
console.log(`fish per ${M} minutes: average ${mean(cells)}`); for (const k of ['id', 'time', 'air']) console.log(by(k));
cells.sort((a, b) => b.n - a.n); const show = c => `${c.n.toFixed(1)} ${c.id} ${c.spot} ${c.time} ${c.air}`; console.log('best ', cells.slice(0, 6).map(show).join(' | ')); console.log('worst', cells.slice(-6).map(show).join(' | '));
gaps.sort((a, b) => a - b); console.log('seconds between fish:', [0.1, 0.25, 0.5, 0.75, 0.9, 0.98].map(q => `${q * 100 | 0}% ${gaps[gaps.length * q | 0].toFixed(0)}`).join(', '));
