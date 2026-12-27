// Checks the Extravaganza without any graphics: the calendar, the holes, the rules, the
// leaderboard and the crowd. Run: npm run event
import assert from 'node:assert/strict';
import { airAt, biteAt, edition, saturday, clock, Pace } from '../src/event/calendar.js';
import { Holes } from '../src/event/holes.js';
import { Contest, Leaderboard, Rules, PLAYER, crowdDay, people } from '../src/event/contest.js';
import { book, finish, records, tidy } from '../src/event/book.js';
import { RULES, SECTIONS, FISH, FORMATS, KIT } from '../src/data/event.js';
import { SPECIES } from '../src/data/species.js';
import { FishSim, SOLO } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { LURES } from '../src/data/lures.js';
import { makeRng } from '../src/sim/rng.js';

assert.equal(saturday(2027), 6); assert.equal(edition(2027).date, 'February 6, 2027'); assert.equal(clock(720), '12:00 PM'); assert.equal(clock(885), '2:45 PM');
assert.deepEqual(edition(2028, 9), edition(2028, 9)); assert.notEqual(edition(2028, 9).seed, edition(2029, 9).seed);

const make = (y, level, run) => { const year = edition(y, 7), holes = new Holes(year); return new Contest({ year, holes, level, run }); };
const C = make(2027), H = C.holes; assert.ok(H.list.length > 4500); assert.equal(new Set(H.list.map(h => h.n)).size, H.list.length);
for (const h of H.list) { assert.equal(H.near(h.x, h.z), h, `hole ${h.n}`); const d = H.depth(h); assert.ok(d >= h.section.depth[0] && d <= h.section.depth[1]); }
assert.equal(H.near(0, 0), undefined); for (const S of SECTIONS) assert.ok(H.free(S.id).length > 30); for (const id in FISH) assert.ok(SPECIES[id], id);

// Heaviest only, and the first of two equal fish stays ahead.
const B = new Leaderboard(), f = (w, species = 'perch') => ({ weight: w, species, length: 8 });
B.add('a', f(2), 10); B.add('b', f(2.004), 11); assert.equal(B.rank('a'), 1); assert.equal(B.rank('b'), 2); assert.equal(B.add('b', f(1), 12).better, false); assert.equal(B.by.get('b').w, 2); assert.equal(B.add('b', f(2.01), 13).rank, 1); assert.equal(B.rows.length, 2);
for (let i = 0; i < 10; i++) B.add('c', f(0.3), 20 + i); assert.equal(B.rank('c'), 3);

assert.equal(Rules.drop(719.9, 0).level, 'warn'); assert.ok(Rules.drop(720, 0).ok); assert.ok(!Rules.drop(900, 0).ok); assert.ok(!Rules.drop(722, 725).ok); assert.ok(!Rules.bait(7).ok); assert.ok(!Rules.holes(3).ok); assert.ok(!Rules.weigh(f(3), 800, 0, 915).ok); assert.ok(!Rules.weigh(f(3), 916, 1, 915).ok); assert.ok(!Rules.weigh(f(9, 'muskie'), 800, 1, 915).ok); assert.ok(KIT.filter(k => !k.ok).length >= 5);
// Gull's own rules hold at the scale: a pike from 30 to 40 inches has to go right back.
for (const [id, length, ok] of [['pike', 29.75, true], ['pike', 30, false], ['pike', 40, false], ['pike', 40.25, true], ['smallmouth', 15, false], ['walleye', 24, true]]) assert.equal(Rules.counts({ species: id, length, weight: 5 }).ok, ok, `${id} ${length}`);
for (const q of make(2031).queue) assert.ok(Rules.counts(q.fish).ok, 'the crowd follows them too');
assert.deepEqual([C.warn(), C.warn(), C.warn()], ['warn', 'warn', 'held']); const R = make(2027, 'normal', true); assert.deepEqual([R.warn(), R.warn()], ['warn', 'out']); assert.ok(R.out);

// The board must not care what you do.
const A = make(2030), D = make(2030); A.to(800); A.weigh(f(20, 'pike'), 1, 790); A.to(999); D.to(999); assert.deepEqual(A.board.rows.filter(r => r.who !== PLAYER).map(r => r.w), D.board.rows.map(r => r.w)); assert.equal(A.rank, 1);

// The record book.
const E = book({}); const n = finish(E, { year: 2027, rank: 1, of: 300, best: { species: 'pike', length: 30, w: 6.2 }, bestAt: 890, prize: { name: 'a truck', cash: 0 }, landed: 4, weighed: 2, personal: true }); assert.ok(['first', 'board', 'nice', 'big', 'wait', 'legend', 'king', 'journal'].every(k => n.feats.includes(k)));
assert.ok(finish(E, { year: 2028, rank: 1, of: 300, best: { species: 'pike', length: 30, w: 6.2 }, bestAt: 800, landed: 4, weighed: 2 }).feats.includes('again')); assert.equal(records(E).streak, 2); assert.deepEqual(tidy(JSON.parse(JSON.stringify(E))).years, E.years); assert.equal(tidy({ gear: { nope: 1 }, wear: { rod: 'constructor' } }).wear.rod, undefined);

// Every format keeps the same shares of its time, and the clock runs the same way through each.
for (const [id, setup, ceremony, fishing, weigh, awards] of [['standard', 5, 2, 18, 3, 2], ['quick', 10 / 3, 4 / 3, 12, 2, 4 / 3], ['championship', 7.5, 3, 27, 4.5, 3]]) {
  const P = new Pace(FORMATS[id].minutes, RULES.line.casual), near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-6, `${id} ${why}: ${a}`);
  Object.entries({ setup, ceremony, fishing, weigh, awards }).forEach(([k, m]) => near(P.secs(k) / 60, m, k)); near(P.between(630, 930) / 60, FORMATS[id].minutes, 'total'); near(P.after(720, fishing * 30), 810, 'half way'); near(P.after(890, P.between(890, 910)), 910, 'across 3 PM');
}
for (let y = 2027; y < 2067; y++) { const e = edition(y, 7); assert.equal(airAt(e, 630), e.air); for (let t = 720; t <= 900; t += 5) assert.ok(biteAt(t) > 0.5 && biteAt(t) < 1.6 && airAt(e, t)); }

console.log('The rules all hold. Now the results, over 40 years.\n');
const q = (l, k) => [...l].sort((a, b) => a - b)[l.length * k | 0], years = Array.from({ length: 40 }, (_, i) => 2027 + i);
for (const level of ['easy', 'normal', 'hard']) {
  const at = { 1: [], 2: [], 10: [], 50: [], 150: [] }, fish = [], turns = [], win = {}, late = [];
  for (const y of years) { const c = make(y, level); let lead = 0; for (let t = 720; t < 915; t++) { c.to(t); lead += c.drain().filter(e => e.type === 'lead').length; } c.to(915); fish.push(c.board.weighed); turns.push(lead); win[c.leader.species] = (win[c.leader.species] ?? 0) + 1; late.push(c.leader.t); for (const r in at) at[r].push(c.board.rows[r - 1]?.w ?? 0); }
  console.log(level, 'fish weighed', q(fish, 0.5), '| lead changes', q(turns, 0.5), '| pounds:', Object.entries(at).map(([r, l]) => `${r}: ${q(l, 0.1)} ${q(l, 0.5)} ${q(l, 0.9)}`).join(' | '), '| winners', JSON.stringify(win), '| won after 2 PM', late.filter(t => t > 840).length);
}
// How a real player might place in each format: fair jigging, every better fish walked to the scale.
const jig = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.6 : 0; };
for (const format of Object.keys(FORMATS)) for (const [who, kit, sec] of [['any lure', null, 0], ['minnow on the flats', 'minnow', 2], ['swimmer in the shallows', 'swimmer', 1], ['minnow in the deep', 'minnow', 3]]) {
  const P = new Pace(FORMATS[format].minutes, RULES.line.casual), end = P.secs('fishing'), ranks = [], counts = [], gaps = []; let blanks = 0;
  for (const y of years) for (let s = 0; s < 4; s++) {
    const c = make(y), own = makeRng(y * 7 + s), l = c.holes.free(sec), h = l[own.int(0, l.length - 1)], z = c.holes.spot(h), sim = new FishSim({ zone: z, time: 'day', rng: own, air: c.year.air }), lure = new Lure(z.depth, LURES[kit ?? Object.keys(LURES)[own.int(0, 4)]]); let hook = -1, busy = 0, count = 0, last = 0, gap = 0;
    for (let t = 0; t < end; t += 1 / 30) {
      if ((busy -= 1 / 30) > 0) continue; const now = P.after(720, t); sim.air = airAt(c.year, now); sim.wake = Math.max(1, 1 / P.k); sim.pace = SOLO * biteAt(now) * P.k ** -0.5; lure.update(1 / 30, jig(t), 0, lure.line < z.depth - 1.2 ? 1 : 0); sim.update(1 / 30, lure);
      for (const e of sim.drain()) if (e.type === 'strike') hook = own.chance(0.8) ? 0.5 : 9;
      if (hook > 0 && (hook -= 1 / 30) <= 0) { const f = sim.setHook().fish; if (f) { lure.reset(); busy = 20; count++; gap = Math.max(gap, t - last); last = t; c.to(now); if (Rules.counts(f).ok && (!c.best || f.weight > c.best.w * 1.05)) { busy += 30 + c.holes.toScale(h) / 5 * 2; c.to(P.after(now, busy / 2)); c.weigh(f, 1, now); } } }
    }
    c.to(915); if (c.rank) ranks.push(c.rank); else blanks++; counts.push(count); gaps.push(Math.max(gap, end - last) / 60);
  }
  console.log(`${format}, ${who}: fish landed ${q(counts, 0.1)} ${q(counts, 0.5)} ${q(counts, 0.9)} | longest wait, minutes ${q(gaps, 0.5).toFixed(1)} ${q(gaps, 0.9).toFixed(1)} ${Math.max(...gaps).toFixed(1)} | place ${[0.1, 0.25, 0.5, 0.75, 0.9].map(k => q(ranks, k)).join(' ')} | won ${(ranks.filter(r => r === 1).length / counts.length * 100).toFixed(1)}% top ten ${(ranks.filter(r => r <= 10).length / counts.length * 100).toFixed(0)}% | nothing counted ${blanks} of ${counts.length}`);
}
