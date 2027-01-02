// Checks that fish of one kind and one size fight differently, in every mode, and that no trick is a sure thing.
// Run: npm run fightmix
import { SPECIES } from '../src/data/species.js';
import { DIFFICULTY } from '../src/sim/fishSim.js';
import { Fight } from '../src/sim/fight.js';
import { MOODS } from '../src/sim/moods.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 60, N = 400;
let bad = 0;
const ok = (name, yes, more = '') => { console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}${more && `   ${more}`}`); bad += !yes; };
const pc = v => `${Math.round(v * 100)}%`, share = (l, f) => l.filter(f).length / l.length;
const spread = l => { const m = l.reduce((a, b) => a + b, 0) / l.length; return Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length) / m; };
// The angler lets go of the reel for a run or a nod, and thumbs nothing
function fight(id, weight, mode, seed, drag = 3.5) {
  const rng = makeRng(seed), F = new Fight({ fish: { sp: SPECIES[id], species: id, weight, hold: 0.9 }, depth: 28, rng, difficulty: DIFFICULTY[mode] }), o = { mood: F.mood, runs: 1, row: 1, most: 1, charge: 0, dive: 0, wake: 0, secs: [], nods: 0, bluffs: 0 }; let was = true, len = 0, t = 0, next = null;
  while (!F.result && t < 240) {
    t += dt; F.update(dt, { reel: F.state === 'run' || F.warned && F.next !== 'charge' || F.strain > 0.15 ? 0 : 1, lift: 0.3, drag });
    for (const e of F.drain()) { if (e.type === 'run') { o.runs++; o.row = 1; } if (e.type === 'again') { o.runs++; o.most = Math.max(o.most, ++o.row); } if (e.type in o && typeof o[e.type] === 'number') o[e.type]++; if (e.type === 'nod') { o.nods++; o.bluffs += F.next === 'feint'; } }
    const run = F.state === 'run'; if (run) len += dt; else if (was) { o.secs.push(len); len = 0; } was = run; if (F.atHole && !run) F.land();
  }
  return { ...o, result: F.result, t };
}
for (const mode of ['normal', 'old', 'uffda']) for (const [id, w, drag] of [['walleye', 4, 3.5], ['laketrout', 8, 5], ['eelpout', 5, 3.5]]) {
  const all = Array.from({ length: N }, (_, i) => fight(id, w, mode, 100 + i, drag)), by = {}; for (const o of all) by[o.runs] = (by[o.runs] ?? 0) + 1;
  const top = Math.max(...Object.values(by)) / N, secs = all.flatMap(o => o.secs), who = `${w} lb ${id}, ${mode}`;
  ok(`no number of runs is the rule: ${who}`, top < 0.4 && Object.keys(by).length >= 5, `most common ${pc(top)}, ${Object.keys(by).length} different counts`);
  ok(`runs differ in length: ${who}`, spread(secs) > 0.4, `spread ${spread(secs).toFixed(2)}`);
  ok(`every mood turns up: ${who}`, Object.keys(MOODS).every(m => share(all, o => o.mood === m) > 0.04));
  const two = share(all, o => o.most === 2), row = share(all, o => o.most >= 3), dive = share(all, o => o.dive), charge = share(all, o => o.charge);
  if (mode === 'normal') ok(`a few tricks: ${who}`, dive > 0.05 && dive < 0.35 && charge < 0.5 && row < 0.3, `dives ${pc(dive)}, swims at you ${pc(charge)}, three in a row ${pc(row)}`);
  else ok(`every trick is a maybe: ${who}`, two < 0.6 && row > 0.05 && row < 0.6 && dive > 0.5 && dive < 0.9 && charge > 0.1 && charge < 0.8, `two in a row ${pc(two)}, three or more ${pc(row)}, dives ${pc(dive)}, swims at you ${pc(charge)}`);
  const nods = all.reduce((a, o) => a + o.nods, 0), bluffs = all.reduce((a, o) => a + o.bluffs, 0); if (mode !== 'normal') ok(`a nod nearly always means a run: ${who}`, bluffs / nods > 0.01 && bluffs / nods < 0.15, `${pc(bluffs / nods)} are bluffs`); else ok(`no nods in Easygoing: ${who}`, !nods);
}
{ const all = Array.from({ length: N }, (_, i) => fight('perch', 0.5, 'old', i, 3)); ok('a perch never dives or wakes up, and nearly always comes up', all.every(o => !o.dive && !o.wake) && share(all, o => o.result === 'landed') > 0.97, pc(share(all, o => o.result === 'landed'))); }
if (bad) { console.log(`${bad} failed`); process.exit(1); }
