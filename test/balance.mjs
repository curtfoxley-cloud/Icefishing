// Plays the simulation with simple bots and prints catch rates.
// Run: npm run balance
import { LAKES } from '../src/data/lakes.js';
import { FishSim, DIFFICULTY } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { Fight } from '../src/sim/fight.js';
import { LURES } from '../src/data/lures.js';
import { BAITS } from '../src/data/bait.js';
import { Deadstick } from '../src/sim/deadstick.js';
import { makeRng } from '../src/sim/rng.js';

// npm run balance [lake]
const spots = (LAKES[process.argv[2]] ?? LAKES.lotw).spots, dt = 1 / 60;
const jigs = {
  // two lifts, then a pause
  good: t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; },
  frantic: t => Math.max(0, Math.sin(t * 9)),
  // someone who just picked it up: slow, uneven lifts with no plan
  clumsy: t => Math.max(0, Math.sin(t * 1.3) * Math.sin(t * 0.37)) * 0.7,
  idle: () => 0
};
let zone = spots[2];
function fight(fish, rng, bot) {
  const f = new Fight({ fish, depth: zone.depth, rng, difficulty: DIFFICULTY.normal });
  let t = 0;
  while (!f.result && t < 400) {
    const calm = bot === 'mash' || (f.state !== 'run' && f.tension < 6);
    f.update(dt, { reel: calm ? 1 : 0, lift: 0.3, drag: bot === 'mash' ? 4 : 5 });
    if (f.atHole) f.land();
    t += dt;
  }
  return { r: f.result ?? 'timeout', t };
}
function run(jig, time, minutes, seed, height = 1.2, react = 0.45, bot = 'good', kit = LURES.spoon) {
  const rng = makeRng(seed), sim = new FishSim({ zone, time, rng }), lure = new Lure(zone.depth, kit);
  const out = { nibble: 0, strike: 0, hooked: 0, landed: 0, lost: 0, by: {}, gaps: [], fights: {} };
  let last = 0, wait = -1;
  for (let t = 0; t < minutes * 60; t += dt) {
    lure.update(dt, jigs[jig](t), 0, lure.line < zone.depth - height ? 1 : 0);
    sim.update(dt, lure);
    for (const e of sim.drain()) {
      if (e.type in out) out[e.type]++;
      if (e.type === 'strike') wait = react;
    }
    if (wait > 0 && (wait -= dt) <= 0) {
      const h = sim.setHook();
      if (h.fish) {
        out.hooked++; out.gaps.push(t - last);
        const r = fight(h.fish, rng, bot);
        (out.fights[h.fish.species] ??= []).push([+h.fish.weight.toFixed(1), Math.round(r.t), r.r]);
        if (r.r === 'landed') { out.landed++; out.by[h.fish.species] = (out.by[h.fish.species] ?? 0) + 1; } else out.lost++;
        lure.reset(); last = t;
      }
    }
  }
  return out;
}
const N = 24, M = 20;
for (const time of ['morning', 'day', 'night']) for (const s of spots) {
  zone = s; const by = {}; let n = 0; for (let i = 0; i < 14; i++) { const o = run('good', time, M, 300 + i); n += o.landed; for (const k in o.by) by[k] = (by[k] ?? 0) + o.by[k]; }
  const all = Object.values(by).reduce((a, b) => a + b, 0); console.log(time.padEnd(8), s.name.padEnd(11), `${String(s.depth).padStart(2)} ft  landed ${(n / 14).toFixed(1)}  `, Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join(', '));
}
zone = spots[2];
for (const time of ['morning', 'day', 'night']) for (const jig of ['good', 'clumsy', 'frantic', 'idle']) {
  const all = Array.from({ length: N }, (_, i) => run(jig, time, M, 100 + i));
  const s = k => (all.reduce((a, o) => a + o[k], 0) / N).toFixed(1);
  const by = {}; for (const o of all) for (const k in o.by) by[k] = (by[k] ?? 0) + o.by[k];
  const gaps = all.flatMap(o => o.gaps).sort((a, b) => a - b);
  console.log(time.padEnd(8), jig.padEnd(8), `per ${M} min: nibbles ${s('nibble')} strikes ${s('strike')} hooked ${s('hooked')} landed ${s('landed')} lost ${s('lost')}  gap p50/p90 ${Math.round(gaps[gaps.length >> 1])}/${Math.round(gaps[gaps.length * 0.9 | 0])}s`, JSON.stringify(by));
}
// What each lure brings in, over every spot and time
const share = by => { const all = Object.values(by).reduce((a, b) => a + b, 0); return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join(', '); };
console.log('');
for (const [id, kit] of Object.entries(LURES)) {
  const by = {}; let n = 0, c = 0; for (const s of spots) for (const time of ['morning', 'day', 'night']) for (let i = 0; i < 4; i++) { zone = s; const o = run('good', time, M, 500 + i, 1.2, 0.45, 'good', kit); n += o.landed; c++; for (const k in o.by) by[k] = (by[k] ?? 0) + o.by[k]; }
  console.log(id.padEnd(8), `landed ${(n / c).toFixed(1)}  `, share(by));
}
// The second rod alone, picked up two seconds after every bite
for (const bait of Object.keys(BAITS)) {
  const by = {}; let n = 0, c = 0; for (const s of spots) for (const time of ['morning', 'day', 'night']) for (let i = 0; i < 6; i++) { const d = new Deadstick({ zone: s, time, rng: makeRng(700 + i), bait }); c++; for (let t = 0; t < M * 60; t += dt) { d.update(dt); if (d.striker?.strikeT > 2) { const f = d.grab(); by[f.species] = (by[f.species] ?? 0) + 1; n++; d.rebait(35); } } }
  console.log(bait.padEnd(8), `hooked ${(n / c).toFixed(1)}  `, share(by));
}
zone = spots[2];
for (const bot of ['good', 'mash']) {
  const o = {}; for (let i = 0; i < 40; i++) for (const [k, v] of Object.entries(run('good', i % 2 ? 'morning' : 'night', 20, 900 + i, 1.2, 0.45, bot).fights)) (o[k] ??= []).push(...v);
  console.log('\nfight bot:', bot);
  for (const k in o) { const v = o[k].sort((a, b) => a[0] - b[0]); console.log(k.padEnd(8), 'n', v.length, 'landed', Math.round(100 * v.filter(x => x[2] === 'landed').length / v.length) + '%', [0.05, 0.5, 0.95, 0.999].map(q => v[v.length * q | 0].join('lb ').replace(/lb (\w+)$/, 's $1')).join(' | ')); }
}
