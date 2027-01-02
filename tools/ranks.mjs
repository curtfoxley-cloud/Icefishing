// Measures how long a good angler takes to land each fish on each lake, in every difficulty, and prints
// PACE, the table at the end of src/data/ranks.js. The angler picks the best spot, hour, lure and jigging for that fish,
// fishes one rod, and sometimes loses a fight. Run it again when bites, fights or what lives in a lake change.
// Paste it there, then run npm run ranks. Nobody loses a rank they have.
// Run: node tools/ranks.mjs      It takes about a minute and a half on four cores.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { LAKES } from '../src/data/lakes.js';
import { START as LURES } from '../src/data/lures.js';
import { SPECIES, population } from '../src/data/species.js';
import { DIFFICULTY, FishSim, SOLO } from '../src/sim/fishSim.js';
import { Fight } from '../src/sim/fight.js';
import { Lure } from '../src/sim/lure.js';
import { makeRng } from '../src/sim/rng.js';

const MODES = ['normal', 'old', 'uffda'], TRIP = 30, dt = 1 / 30, step = 1 / 60, BUSY = 24, FIGHTS = 100;
const wave = (t, per) => Math.max(0, Math.sin(t / per * Math.PI * 2));
// What the hands do for each kind of fish, as in test/moves.mjs
const HANDS = {
  wait: t => { const c = t % 7; return { lift: c < 2.4 ? wave(c, 1.2) * 0.45 : 0 }; },
  quiver: t => { const c = t % 5.5; return { lift: c < 3 ? wave(c, 0.5) * 0.15 : 0 }; },
  rise: t => { const c = t % 8; return { lift: c < 6 ? c / 6 * 0.8 + wave(c, 0.5) * 0.14 : 0 }; },
  chase: (t, near) => { const c = t % 4; return { lift: c < 2.8 ? wave(c, 1.4) : 0, reel: near && t % 6 < 1.3 ? 0.8 : 0 }; },
  pop: t => { const c = t % 9; return { lift: c < 4.5 ? (c % 1.5 < 0.5 ? 0.85 : 0) : wave(c, 0.6) * 0.1 }; },
  bump: t => { const c = t % 7; return { lift: c < 3.6 ? wave(c, 1.2) * 0.5 : 0.02, up: 0 }; },
  rest: t => { const c = t % 13; return { lift: c < 3 ? wave(c, 1) * 0.35 : 0 }; }
};
function work(sim, lure, zone, hand, t) {
  const near = sim.fish.some(f => f.state === 'inspect' || f.state === 'approach' && Math.hypot(f.x, f.z) < 2), h = hand(t, near), deep = zone.depth + (h.up === 0 ? 0.2 : -1.2), down = lure.line < deep - (near ? 9 : 0.1);
  lure.update(dt, h.lift, down ? 0 : h.reel ?? 0, down ? 1 : 0); sim.update(dt, lure);
}
// The three best places for a fish, by its share of what comes to the lure there
function places(lake, id) {
  const all = []; for (const zone of LAKES[lake].spots) for (const time of ['morning', 'day', 'night']) { const o = population(zone, time, 'overcast'); if (!o[id]) continue; for (const [lure, kit] of Object.entries(LURES)) { const w = Object.keys(o).map(k => o[k] * Math.min(2, Math.max(0.3, kit.taste[k] ?? 1)) * Math.min(1, kit.taste[k] ?? 1)), mine = o[id] * Math.min(2, Math.max(0.3, kit.taste[id] ?? 1)) * Math.min(1, kit.taste[id] ?? 1); all.push({ zone, time, lure, p: mine / w.reduce((a, b) => a + b, 0) }); } }
  return all.sort((a, b) => b.p - a.p).slice(0, 3);
}
// The share of fights an angler wins who lets go of the reel when a fish runs, thumbs the spool, and knows the best drag for it
function wins(zone, time, id, mode) {
  let top = 0; for (const drag of [2.5, 3.5, 4.5]) {
    const rng = makeRng(77), sim = new FishSim({ zone, time, air: 'overcast', rng, difficulty: mode }); let won = 0;
    for (let i = 0; i < FIGHTS; i++) {
      const at = rng.range(0.2, 0.6), fish = sim.makeFish(id); fish.strikeT = at; fish.window = 1 - at; fish.hold = FishSim.hold(fish);
      const F = new Fight({ fish, depth: zone.depth, rng, difficulty: DIFFICULTY[mode] }); let reel = 1, want = 1, due = 0, t = 0;
      while (!F.result && t < 300) { t += step; const w = F.state === 'run' || F.warned && F.next !== 'charge' || F.strain > 0.15 ? 0 : 1; if (w !== want) { want = w; due = t + rng.range(0.3, 0.75); } if (t >= due) reel = want; F.update(step, { reel, lift: 0.3, drag, thumb: F.state === 'run' && !reel && F.strain < 0.1 ? 1 : 0 }); F.drain(); if (F.atHole && F.state !== 'run') F.land(); }
      won += F.result === 'landed';
    }
    top = Math.max(top, won / FIGHTS);
  }
  return top;
}
// Minutes between hooked fish of one kind. Every hooked fish takes BUSY seconds off the clock. Stops once it has seen enough of them
function hooks({ zone, time, lure: kind }, id, mode, hours, seed, enough = Infinity) {
  let got = 0, spent = 0;
  for (let k = 0; spent < hours * 3600 && got < enough; k++) {
    const rng = makeRng(seed + k), sim = new FishSim({ zone, time, air: 'overcast', rng, difficulty: mode }), lure = new Lure(zone.depth, LURES[kind]); sim.pace = SOLO; let hook = 0;
    for (let t = 0; t < TRIP * 60;) { t += dt; spent += dt; work(sim, lure, zone, HANDS[SPECIES[id].move], t); if (sim.drain().some(e => e.type === 'strike')) hook = 0.45; if (hook > 0 && (hook -= dt) <= 0) { const f = sim.setHook().fish; if (f) { lure.reset(); t += BUSY; spent += BUSY; got += f.species === id; } } }
  }
  return { got, mins: spent / 60 / Math.max(got, 0.5) };
}
if (isMainThread) {
  const jobs = Object.entries(LAKES).flatMap(([lake, l]) => Object.keys(l.fish).map(id => ({ lake, id }))), out = {}, n = availableParallelism(); let left = n;
  const mid = l => l.sort((a, b) => a - b)[l.length >> 1];
  for (let i = 0; i < n; i++) new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, k) => k % n === i) }).on('message', r => { (out[r.lake] ??= {})[r.id] = r; }).on('exit', () => {
    if (--left) return; const all = Object.values(out).flatMap(l => Object.values(l)), slow = [1, mid(all.filter(r => r.slow).map(r => r.slow[0])), mid(all.filter(r => r.slow).map(r => r.slow[1]))]; console.error('bites come this many times slower:', slow.map(v => v.toFixed(2)).join(' '));
    const row = r => slow.map((v, k) => { const m = r.mins * v / Math.max(0.02, r.win[k]); return m < 10 ? +m.toFixed(1) : Math.min(9999, Math.round(m)); });
    console.log('export const PACE = {'); for (const lake in LAKES) console.log(`  ${lake}: { ${Object.keys(LAKES[lake].fish).map(id => `${id}: [${row(out[lake][id]).join(', ')}]`).join(', ')} }${lake === Object.keys(LAKES).at(-1) ? '' : ','}`); console.log('};');
  });
} else for (const { lake, id } of workerData) {
  const best = places(lake, id).map(p => ({ p, r: hooks(p, id, 'normal', 2, 5) })).sort((a, b) => a.r.mins - b.r.mins)[0].p, r = hooks(best, id, 'normal', 50, 900, 30);
  const slow = r.mins < 4 && MODES.slice(1).map(m => hooks(best, id, m, 4, 900).mins / r.mins);
  parentPort.postMessage({ lake, id, mins: r.mins, got: r.got, slow, win: MODES.map(m => wins(best.zone, best.time, id, m)), at: `${best.zone.id},${best.time},${best.lure}` });
}
