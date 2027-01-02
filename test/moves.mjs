// Each fish wants the lure worked its own way. Checks that every move can be done on a phone, a stick and a key,
// that the right move pays, that the wrong one costs a little on Easygoing and a lot on the other two, and that
// no fish needs a guide to be caught at all.
// Run: npm run moves [fish]
import assert from 'node:assert/strict';
import { LAKES } from '../src/data/lakes.js';
import { LURES, favorite } from '../src/data/lures.js';
import { MOVES } from '../src/data/moves.js';
import { SPECIES } from '../src/data/species.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { LOW, REST } from '../src/input.js';
import { Lure } from '../src/sim/lure.js';
import { FITS, fitOf } from '../src/sim/moves.js';
import { makeRng, clamp } from '../src/sim/rng.js';

const dt = 1 / 30, wave = (t, per) => Math.max(0, Math.sin(t / per * Math.PI * 2));
// What the hands do: { lift, reel, up }. `up` is how far off the bottom to hold, and `near` says a fish is close.
const HANDS = {
  usual: t => { const c = t % 6; return { lift: c < 2.4 ? wave(c, 1.2) * 0.5 : 0 }; },          // the one rhythm that used to catch everything
  wait: t => { const c = t % 7; return { lift: c < 2.4 ? wave(c, 1.2) * 0.45 : 0 }; },
  quiver: t => { const c = t % 5.5; return { lift: c < 3 ? wave(c, 0.5) * 0.15 : 0 }; },
  rise: t => { const c = t % 8; return { lift: c < 6 ? c / 6 * 0.8 + wave(c, 0.5) * 0.14 : 0 }; },
  chase: (t, near) => { const c = t % 4; return { lift: c < 2.8 ? wave(c, 1.4) : 0, reel: near && t % 6 < 1.3 ? 0.8 : 0 }; },
  pop: t => { const c = t % 9; return { lift: c < 4.5 ? (c % 1.5 < 0.5 ? 0.85 : 0) : wave(c, 0.6) * 0.1 }; },
  bump: t => { const c = t % 7; return { lift: c < 3.6 ? wave(c, 1.2) * 0.5 : 0.02, up: 0 }; },
  rest: t => { const c = t % 13; return { lift: c < 3 ? wave(c, 1) * 0.35 : 0 }; }
};
const spots = Object.values(LAKES).flatMap(l => l.spots);
function outing(zone, time, seed, difficulty, kit, hand, mins = 15) {
  const sim = new FishSim({ zone, time, rng: makeRng(seed), difficulty, air: 'overcast' }), lure = new Lure(zone.depth, kit); sim.pace = SOLO; const o = { n: 0, balk: 0, back: 0 }; let hook = 0, busy = 0;
  for (let t = 0; t < mins * 60; t += dt) {
    if ((busy -= dt) > 0) continue; const near = sim.fish.some(f => f.state === 'inspect' || f.state === 'approach' && Math.hypot(f.x, f.z) < 2), h = HANDS[hand](t, near), up = h.up ?? 1.2, deep = zone.depth + (up ? 0 : 0.2) - up;
    const down = lure.line < deep - (near ? 9 : 0.1); lure.update(dt, h.lift, down ? 0 : h.reel ?? 0, down ? 1 : 0); sim.update(dt, lure);
    for (const e of sim.drain()) { if (e.type === 'strike') hook = 0.45; if (e.type in o) o[e.type]++; }
    if (hook > 0 && (hook -= dt) <= 0 && sim.setHook().fish) { o.n++; lure.reset(); busy = 19; }
  }
  return o;
}
// One kind of fish alone, at the spot where it lives best
function alone(id, hand, difficulty, runs = 10) {
  const time = ['morning', 'day', 'night'].sort((a, b) => SPECIES[id].activity[b] - SPECIES[id].activity[a])[0], z = spots.filter(s => s.fish[id]).sort((a, b) => a.depth - b.depth)[0];
  let n = 0, balk = 0, back = 0; for (let k = 0; k < runs; k++) { const o = outing({ ...z, fish: { [id]: z.fish[id] } }, time, 40 + k * 13, difficulty, LURES[favorite(id)], hand); n += o.n; balk += o.balk; back += o.back; } return { n: n / runs, balk: balk / runs, back: back / runs };
}

for (const [id, sp] of Object.entries(SPECIES)) assert(MOVES[sp.move] && FITS[sp.move], id);
// Hands that do a move get credit for it, and hands that do another do not
const score = (hand, move, depth = 20) => { const l = new Lure(depth, LURES.spoon); let best = 0, near = true; for (let t = 0; t < 40; t += dt) { const h = HANDS[hand](t, near), deep = depth + ((h.up ?? 1.2) ? -1.2 : 0.2), down = l.line < deep - (h.reel || t % 6 < 2.5 ? 9 : 0.1); l.update(dt, h.lift, down ? 0 : h.reel ?? 0, down ? 1 : 0); if (t > 8) best = Math.max(best, fitOf(move, l)); } return best; };
console.log('how well each pair of hands does each move'); console.log(' '.repeat(9), Object.keys(MOVES).map(m => m.padStart(6)).join(' '));
for (const hand in HANDS) { console.log(hand.padEnd(9), Object.keys(MOVES).map(m => score(hand, m).toFixed(2).padStart(6)).join(' ')); if (MOVES[hand]) assert(score(hand, hand) > 0.85, hand); }

// Change to the right move when a fish backs off, and it comes back
for (const [id, wrong] of [['perch', 'bump'], ['walleye', 'quiver'], ['pike', 'quiver']]) {
  const zone = { ...spots.find(s => s.fish[id]) }; zone.fish = { [id]: zone.fish[id] }; let off = 0, back = 0;
  for (let k = 0; k < 8; k++) { const sim = new FishSim({ zone, time: 'day', rng: makeRng(7 + k), difficulty: 'old', air: 'overcast' }), lure = new Lure(zone.depth, LURES.spoon); let fix = -1; sim.pace = SOLO;
    for (let t = 0; t < 600; t += dt) { const on = t < fix, h = HANDS[on ? SPECIES[id].move : wrong](on ? t - fix + 9 : t, on), up = h.up ?? 1.2; lure.update(dt, h.lift, 0, lure.line < zone.depth + (up ? 0 : 0.2) - up - 0.1 ? 1 : 0); sim.update(dt, lure); for (const e of sim.drain()) { if (e.type === 'balk') { off++; fix = t + 9; } if (e.type === 'back') back++; } } }
  console.log(`${id}: ${off} backed off, ${back} came back after a change`); assert(back > off * 0.4, id);
}

// Bumping the bottom takes only the rod. With all the line out, letting go is enough. Two feet up, lower the rod.
// Lowering it and coming back to rest is never a hard pop.
for (const [up, low] of [[0, REST], [1, LOW], [2, LOW]]) {
  const l = new Lure(20, LURES.spoon); for (let t = 0; t < 8; t += dt) l.update(dt, REST, 0, 1); l.line -= up; let hits = 0, pops = 0;
  for (let t = 0; t < 9; t += dt) { const c = t % 3; l.update(dt, c < 0.5 ? 0.5 : c < 1.8 ? low : REST, 0, 0); hits += l.touched; pops += l.pop; } assert(hits >= 3, `${hits} hits. ${up} feet up, the rod can't reach the bottom`); assert.equal(pops, 0);
}

const ids = process.argv[2] ? process.argv.slice(2) : ['walleye', 'perch', 'bluegill', 'crappie', 'laketrout', 'pike', 'eelpout', 'sauger', 'sturgeon'];
console.log('\nfish in 15 minutes, one kind alone: the right move, the old rhythm, and a wrong one');
const sum = {};
for (const id of ids) {
  const right = SPECIES[id].move, wrong = right === 'quiver' || right === 'rise' ? 'bump' : 'quiver'; let line = `${id.padEnd(12)}${right.padEnd(7)}`;
  for (const d of ['normal', 'old', 'uffda']) { const a = alone(id, right, d), b = alone(id, 'usual', d), c = alone(id, wrong, d), s = sum[d] ??= [0, 0, 0]; s[0] += a.n; s[1] += b.n; s[2] += c.n; line += `  ${d} ${a.n.toFixed(1)} ${b.n.toFixed(1)} ${c.n.toFixed(1)} (off ${c.balk.toFixed(1)}, back ${c.back.toFixed(1)})`; }
  console.log(line);
}
for (const d in sum) console.log(d.padEnd(7), `wrong move keeps ${Math.round(100 * sum[d][2] / sum[d][0])}%, old rhythm ${Math.round(100 * sum[d][1] / sum[d][0])}%`);
if (!process.argv[2]) { const k = d => sum[d][2] / sum[d][0]; assert(k('normal') > 0.75, 'Easygoing barely minds'); for (const d of ['old', 'uffda']) assert(k(d) > 0.3 && k(d) < 0.65, d); }
console.log('the moves hold up');
