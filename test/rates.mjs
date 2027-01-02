// How many fish two anglers land in 20 minutes, and how long they wait, for every lake,
// spot, time and kind of weather. The good one jigs well and has a second rod out. The
// plain one has one rod, any lure, a rough idea of the depth, and is late to one bite in three.
// The third jigs well but has one rod and a swimming minnow, which many fish do not care for.
// Run: npm run rates [lake] [normal, old or uffda]
import { LAKES } from '../src/data/lakes.js';
import { WEATHER_IDS } from '../src/data/weather.js';
import { START as LURES } from '../src/data/lures.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Deadstick } from '../src/sim/deadstick.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 30, M = 20, N = 8, FIGHT = 14, REST = 5, difficulty = process.argv[3] ?? 'normal', lakes = process.argv[2] ? [process.argv[2]] : Object.keys(LAKES), kits = Object.values(LURES);
const good = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; };
// Jigs in fits: small, big, too long, or not at all for a while.
function plain(rng) {
  let end = 0, start = 0, busy = 0, size = 0, beat = 1;
  return t => { if (t >= end) { start = t; busy = rng.range(1, 9); end = t + busy + rng.range(0.5, 12); size = rng.range(0.15, 1); beat = rng.range(0.7, 1.8); } return t - start < busy ? Math.max(0, Math.sin((t - start) / beat * Math.PI * 2)) * size : 0; };
}
function outing(zone, time, air, seed, who) {
  const skilled = who !== 'PLAIN', both = who === 'GOOD';
  const rng = makeRng(seed), own = makeRng(seed + 900), sim = new FishSim({ zone, time, air, rng, difficulty }), two = both ? new Deadstick({ zone, time, air, rng, difficulty, bait: 'shiner' }) : null; if (!two) sim.pace = SOLO;
  const lure = new Lure(zone.depth, both ? LURES.spoon : skilled ? LURES.swimmer : kits[seed % kits.length]), jig = skilled ? good : plain(own), up = skilled ? 1.2 : own.range(0.5, Math.min(9, zone.depth * 0.35));
  const at = [], kinds = [], felt = []; let hook = -1, busy = 0; const land = (f, t) => { if (skilled || own.chance(0.8)) { at.push(t); kinds.push(f.species); } busy = FIGHT + REST; };
  for (let t = 0; t < M * 60; t += dt) {
    if ((busy -= dt) > 0) continue;
    lure.update(dt, jig(t), 0, lure.line < zone.depth - up ? 1 : 0); sim.update(dt, lure); two?.update(dt);
    for (const e of sim.drain()) { if (e.type === 'nibble' || e.type === 'strike' || e.type === 'dropped') felt.push(t); if (e.type === 'strike') hook = skilled ? 0.45 : own.chance(0.67) ? own.range(0.5, 1.1) : 5; }
    if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { lure.reset(); land(f, t); } }
    else if (two?.striker?.strikeT > 1.5) { const f = two.grab(); two.rebait(); felt.push(t); land(f, t); }
  }
  return { at, kinds, felt };
}
const longest = l => Math.max(...[...l, M * 60].map((t, k) => t - (l[k - 1] ?? 0)));
const q = (l, k) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, l.length * k | 0)];
for (const who of ['GOOD', 'PLAIN', 'SWIMMER']) {
  const cells = [], gaps = [], mix = {}, waits = [], quiet = [];
  for (const id of lakes) for (const s of LAKES[id].spots) for (const time of ['morning', 'day', 'night']) for (const air of WEATHER_IDS) {
    let n = 0; const w = [], z = [];
    for (let i = 0; i < N; i++) { const { at, kinds, felt } = outing(s, time, air, 40 + i, who); n += at.length; at.forEach((t, k) => gaps.push(t - (at[k - 1] ?? 0))); for (const k of kinds) mix[k] = (mix[k] ?? 0) + 1; w.push(longest(at)); z.push(longest(felt)); }
    waits.push(...w); quiet.push(...z); cells.push({ id, spot: s.id, time, air, n: n / N, wait: w.reduce((a, b) => a + b) / N / 60 });
  }
  const mean = l => (l.reduce((a, c) => a + c.n, 0) / l.length).toFixed(1), by = k => [...new Set(cells.map(c => c[k]))].map(v => `${v} ${mean(cells.filter(c => c[k] === v))}`).join(', ');
  console.log(`\n${who} angler, fish per ${M} minutes: average ${mean(cells)}`); for (const k of ['time', 'air', 'spot']) console.log(by(k));
  const show = c => `${c.n.toFixed(1)} ${c.id} ${c.spot} ${c.time} ${c.air}`; cells.sort((a, b) => b.n - a.n); console.log('best ', cells.slice(0, 4).map(show).join(' | ')); console.log('worst', cells.slice(-4).map(show).join(' | '));
  console.log('seconds between fish:', [0.1, 0.25, 0.5, 0.75, 0.9, 0.98].map(k => `${k * 100 | 0}% ${q(gaps, k).toFixed(0)}`).join(', '));
  for (const [what, l] of [['longest wait for a fish', waits], ['longest wait for a nibble', quiet]]) console.log(`${what}, minutes: half ${(q(l, 0.5) / 60).toFixed(1)}, 90% ${(q(l, 0.9) / 60).toFixed(1)}, 98% ${(q(l, 0.98) / 60).toFixed(1)}, worst ${(Math.max(...l) / 60).toFixed(1)}`);
  cells.sort((a, b) => b.wait - a.wait); console.log('longest', cells.slice(0, 4).map(c => `${c.wait.toFixed(1)} min ${c.id} ${c.spot} ${c.time} ${c.air}`).join(' | '));
  const all = Object.values(mix).reduce((a, b) => a + b, 0); console.log('catch:', Object.entries(mix).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / all * 100).toFixed(0)}%`).join(', '));
}
