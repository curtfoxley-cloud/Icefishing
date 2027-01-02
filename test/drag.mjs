// Checks that the drag matters, that it is fair, and that small fish stay easy.
// Run: npm run drag
import { SPECIES } from '../src/data/species.js';
import { DIFFICULTY } from '../src/sim/fishSim.js';
import { DRAG, FEEL, Fight, dragFit } from '../src/sim/fight.js';
import { makeRng } from '../src/sim/rng.js';

const dt = 1 / 60, N = 60;
let bad = 0;
const ok = (name, yes, more = '') => { console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}${more && `   ${more}`}`); bad += !yes; };
// An angler who sees a run, and lets go of the reel a moment later.
function fight(id, weight, drag, { mode = 'normal', thumb = false, mash = false, depth = 28 } = {}) {
  const rng = makeRng(5), sum = { lost: 0, secs: 0, feet: 0 };
  for (let i = 0; i < N; i++) {
    const F = new Fight({ fish: { sp: SPECIES[id], species: id, weight, hold: 0.4 + 0.5 * rng.next() }, depth, rng, difficulty: DIFFICULTY[mode] }); let t = 0, reel = 1, want = 1, due = 0;
    while (!F.result && t < 180) {
      t += dt; const w = mash || !(F.state === 'run' || F.warned && F.next !== 'charge' || F.strain > 0.15) ? 1 : 0; if (w !== want) { want = w; due = t + rng.range(0.3, 0.75); } if (t >= due) reel = want;
      F.update(dt, { reel, lift: 0.3, drag, thumb: thumb && F.state === 'run' && !reel && F.strain < 0.1 ? 1 : 0 }); F.drain(); sum.feet += F.slip * dt; if (F.atHole && F.state !== 'run') F.land();
    }
    sum.secs += t; sum.lost += F.result !== 'landed';
  }
  return { lost: sum.lost / N, secs: sum.secs / N, feet: sum.feet / N };
}
const show = r => `lost ${Math.round(r.lost * 100)}%, ${r.secs.toFixed(0)} s, ${r.feet.toFixed(0)} ft`;

for (const [id, w] of [['perch', 0.5], ['crappie', 0.9], ['bluegill', 0.4]]) for (const mode of ['normal', 'old']) { const all = [2, DRAG.start, 5, DRAG.max].map(d => fight(id, w, d, { mode })); ok(`${id} is easy on any drag, ${mode}`, all.every(r => r.lost < 0.05 && r.secs < 30), `${Math.max(...all.map(r => r.secs)).toFixed(0)} s at most`); }
{ const r = fight('perch', 0.5, DRAG.start, { mash: true }); ok('you can just reel a perch in', r.lost === 0 && r.secs < 20, show(r)); }
{ const r = fight('walleye', 4, DRAG.start); ok('the starting drag lands a 4 lb walleye', r.lost === 0 && r.secs < 40, show(r)); }
{ const loose = fight('pike', 10, 2), good = fight('pike', 10, 5), tight = fight('pike', 10, DRAG.max); ok('a loose drag never tires a 10 lb pike', loose.lost > 0.9, show(loose)); ok('a good drag lands it', good.lost < 0.05 && good.secs < 60, show(good)); ok('a tight drag breaks it off', tight.lost > 0.4, show(tight)); }
{ const good = fight('walleye', 4, 3.5, { mode: 'old' }), tight = fight('walleye', 4, 7, { mode: 'old' }); ok('Old Timer lands a walleye on a good drag', good.lost < 0.05, show(good)); ok('Old Timer tears the hook out on a tight one', tight.lost > 0.2, show(tight)); }
{ const no = fight('pike', 10, 4), yes = fight('pike', 10, 4, { thumb: true }); ok('a thumb on the spool shortens the run and the fight', yes.lost < 0.05 && yes.feet < no.feet * 0.7 && yes.secs < no.secs, `${show(no)}, then ${show(yes)}`); }
for (const [id, w, d] of [['walleye', 2, 3], ['walleye', 4, 3], ['pike', 6, 3], ['laketrout', 10, 4]]) for (const mode of ['normal', 'old']) { const no = fight(id, w, d, { mode }), yes = fight(id, w, d, { mode, thumb: true }); ok(`the thumb matters on a ${w} lb ${id}, ${mode}`, yes.secs < no.secs * 0.87 && yes.lost <= no.lost + 0.05, `${show(no)}, then ${show(yes)}`); }
{ // A thumb held through everything is worse than one used for the runs.
  const reel = thumb => { const F = new Fight({ fish: { sp: SPECIES.walleye, species: 'walleye', weight: 3 }, depth: 28, rng: makeRng(2), difficulty: DIFFICULTY.normal }); F.state = 'hold'; F.stateT = 9; for (let i = 0; i < 180; i++) F.update(dt, { reel: 1, lift: 0.3, drag: 4, thumb }); return 28 - F.line; }; ok('a thumb left on slows the reel', reel(1) < reel(0) * 0.6, `${reel(0).toFixed(1)} ft, then ${reel(1).toFixed(1)} ft`);
}
{ // A run near the hole pulls harder than the same run with line out.
  const pull = line => { const F = new Fight({ fish: { sp: SPECIES.pike, species: 'pike', weight: 8 }, depth: 30, rng: makeRng(2), difficulty: DIFFICULTY.normal }); F.line = line; F.state = 'run'; F.stateT = 5; let top = 0; for (let i = 0; i < 20; i++) { F.update(dt, { reel: 0, lift: 0.3, drag: 9 }); top = Math.max(top, F.tension); } return top; };
  const far = pull(25), near = pull(3); ok('a short line pulls harder', near > far * 1.1, `${far.toFixed(1)} lb, then ${near.toFixed(1)} lb`);
}
ok('the words match the line', dragFit(1.5, 8) === 'loose' && dragFit(DRAG.start, 8) === 'good' && dragFit(5.5, 8) === 'tight' && dragFit(7, 8) === 'over' && FEEL.thumb > 0);
if (bad) { console.log(`${bad} failed`); process.exit(1); }
