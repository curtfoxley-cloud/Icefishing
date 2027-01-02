// How often each kind of angler loses a fish, in every mode.
// Run: npm run fights
import { LAKES } from '../src/data/lakes.js';
import { SPECIES, population } from '../src/data/species.js';
import { stars } from '../src/progress.js';
import { FishSim, DIFFICULTY } from '../src/sim/fishSim.js';
import { Fight } from '../src/sim/fight.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 60;
// see: seconds to notice a change. slip: how often the angler misses the cue altogether.
// set: how much of the strike goes by before the hook set.
const BOTS = {
  careful: { see: [0.3, 0.75], slip: 0.1, set: [0.2, 0.7], drag: 4.5 },
  careless: { see: [0.6, 1.3], slip: 0.2, set: [0.3, 0.95], drag: 5.5 },
  masher: { see: [99, 99], slip: 1, set: [0.1, 0.9], drag: 4 }
};
function play(fish, depth, rng, mode, bot) {
  const at = rng.range(...bot.set); fish.strikeT = at; fish.window = 1 - at; fish.hold = FishSim.hold(fish);
  const F = new Fight({ fish, depth, rng, difficulty: DIFFICULTY[mode] }); let reel = 1, plan = null, due = 0, t = 0;
  while (!F.result && t < 600) {
    t += dt; const danger = F.state === 'run' || F.warned && F.next !== 'charge' || F.strain > 0.15;
    const want = bot.see[0] > 90 ? 1 : danger ? 0 : 1;
    if (want !== reel && want !== plan) { plan = want; due = t + rng.range(...bot.see) + (want === 0 && rng.chance(bot.slip) ? 1.2 : 0); } if (want === reel) plan = null;
    if (plan !== null && t >= due) { reel = plan; plan = null; }
    F.update(dt, { reel, lift: 0.3, drag: Math.min(bot.drag, bot.see[0] > 90 ? 9 : F.test * 0.6) }); F.drain(); if (F.atHole && (F.state !== 'run')) F.land();
  }
  return { r: F.result ?? 'timeout', t };
}
for (const mode of ['normal', 'old', 'uffda']) for (const [name, bot] of Object.entries(BOTS)) {
  const rng = makeRng(11), all = { n: 0, lost: 0 }, top = { n: 0, lost: 0 }, good = { n: 0, lost: 0 }, by = {}, why = {}, secs = [];
  const go = (sim, id, depth) => { const f = sim.makeFish(id), { r, t } = play(f, depth, rng, mode, bot), lost = r !== 'landed', big = stars(id, f.length) === 5 && f.weight > 3; return { f, r, t, lost, big }; };
  for (const lake of Object.values(LAKES)) for (const s of lake.spots) for (const time of ['morning', 'night']) {
    const sim = new FishSim({ zone: s, time, rng }), odds = population(s, time, 'overcast'), ids = Object.keys(odds), sum = ids.reduce((a, k) => a + odds[k], 0);
    for (let i = 0; i < 40; i++) { let q = rng.next() * sum, k = 0; while ((q -= odds[ids[k]]) > 0 && k < ids.length - 1) k++; const o = go(sim, ids[k], s.depth); all.n++; secs.push(o.t); if (o.lost) { all.lost++; why[o.r] = (why[o.r] ?? 0) + 1; } const b = by[ids[k]] ??= [0, 0]; b[0]++; b[1] += o.lost; if (o.f.weight > 1.25) { good.n++; good.lost += o.lost; } if (o.big) { top.n++; top.lost += o.lost; } }
  }
  const pc = o => `${Math.round(100 * o.lost / Math.max(1, o.n))}%`; secs.sort((a, b) => a - b);
  console.log(`${mode.padEnd(7)}${name.padEnd(9)} lost ${pc(all).padEnd(5)} over 1¼ lb ${pc(good).padEnd(5)} trophies ${pc(top)} of ${top.n}   secs ${secs[secs.length >> 1].toFixed(0)}/${secs[secs.length * 0.95 | 0].toFixed(0)}  `, JSON.stringify(why));
  if (mode !== 'normal') console.log('   ', Object.entries(by).filter(([, b]) => b[0] > 15).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).map(([k, b]) => `${k} ${Math.round(100 * b[1] / b[0])}`).join(', '));
}
