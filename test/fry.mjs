// The fry, the bank, the pull tabs and the shop: that the odds are the ones on the rack, that only money on the
// bar is at risk, that nothing goes below zero, and that the bank lasts through trips, closed apps and moved journals.
import assert from 'node:assert/strict';
import { tidyFry, banked, plates, sellPail, take, cashIn, print, winner, wins, worth, buyTab, openTab, has, buy, tuned, price } from '../src/fry.js';
import { cheapest, DESIGNS, onRack, sold } from '../src/data/tabs.js';
import { LAKES } from '../src/data/lakes.js';
import { monthOf, MONTHS } from '../src/data/months.js';
import { COLORS, SHOP } from '../src/data/shop.js';
import { DECOR } from '../src/data/decor.js';
import { hang } from '../src/fry.js';
import { GEAR } from '../src/data/event.js';
import { rig } from '../src/data/lures.js';
import { tidyKeep, keepFish, headHome, supper } from '../src/keep.js';
import { tidyGoals } from '../src/goals.js';
import { book, borrow, finish, payBack } from '../src/event/book.js';
import { pack, unpack } from '../src/carry.js';
import { weightFor } from '../src/data/species.js';
import { makeRng } from '../src/sim/rng.js';

const load = s => tidyFry(tidyKeep(tidyGoals(s))), copy = s => JSON.parse(JSON.stringify(s));
const fresh = (cash = 0) => { const s = load({ journal: {}, points: 0, landed: 0 }); book(s).cash = cash; return s; };
const rng = makeRng(11), rand = () => rng.next();

// The odds, for every game
const pics = Object.values(DESIGNS).flatMap(d => d.pics); assert.equal(new Set(pics).size, pics.length, 'no picture is in two games');
for (const [id, d] of Object.entries(DESIGNS)) {
  const N = 250000, seen = d.prizes.map(() => 0); let sum = 0;
  for (let i = 0; i < N; i++) {
    const t = print(id, rand), won = t.rows.filter(r => wins(d, r) >= 0); assert(t.rows.length === d.tabs && won.length <= 1); if (!won.length) continue;
    sum += worth(t); seen[wins(d, won[0])]++; assert.equal(worth(t), d.prizes[wins(d, t.rows[winner(t)])].pay);
  }
  d.prizes.forEach((q, i) => assert(Math.abs(seen[i] / N * d.box - q.n) < 5 * Math.sqrt(q.n * d.box / N) + 0.2, `${id} $${q.pay}: ${seen[i]}`));
  assert(d.back < d.price * 0.95 && d.back > d.price * 0.85, `${id} pays back ${d.back}`); assert.equal(d.art.length, d.pics.length); assert(d.art.every(Boolean), id);
  console.log(`${d.name}: $${d.price}, 1 in ${(1 / d.winners).toFixed(1)} wins, top $${d.top}. Pays back $${d.back.toFixed(2)}, ${Math.round(100 * d.back / d.price)}%. Printed $${(sum / N).toFixed(2)}`);
}
// The seasonal games: each one only in its own place and dates, never two at a bar, and the four regular ones always
{
  const four = ['potluck', 'loon', 'walleye', 'eelpout'], days = Array.from({ length: 365 }, (_, i) => { const t = new Date(2027, 0, 1 + i); return [t.getMonth() + 1, t.getDate()]; }), seen = {};
  for (const lake in LAKES) for (const when of days) { const r = onRack(lake, when), extra = r.filter(id => DESIGNS[id].season); assert.deepEqual(r.slice(extra.length), four); assert(extra.length < 2); if (extra[0]) ((seen[extra[0]] ??= {})[lake] ??= []).push(when.join('/')); }
  for (const [id, d] of Object.entries(DESIGNS)) { assert.equal(!!d.season, !four.includes(id)); if (!d.season) continue; const at = seen[id]; assert.deepEqual(Object.keys(at).sort(), [...(d.lakes ?? Object.keys(LAKES))].sort(), id); for (const l in at) assert.deepEqual([at[l][0], at[l].at(-1)], d.season.map(q => q.join('/'))); assert(d.lines.length === 4 && d.talk.length > 3); console.log(`${d.name}: ${sold(d)}`); }
  const now = (lake, month) => onRack(lake, MONTHS[monthOf({ month })].when)[0]; assert.deepEqual([now('gull', 'dec'), now('gull'), now('superior'), now('red', 'feb'), now('gull', 'feb'), now('vermilion', 'mar')], ['santa', 'potluck', 'mush', 'sven', 'potluck', 'urho'], 'every season has a month to be sold in');
  // The first four keep the odds they shipped with
  assert.deepEqual(four.map(id => [DESIGNS[id].price, ...DESIGNS[id].prizes.map(p => p.n)]), [[1, 200, 100, 46, 15, 5], [2, 140, 70, 38, 12, 5], [3, 100, 60, 36, 12, 4], [5, 70, 40, 28, 10, 4]]); assert.equal(cheapest, 1);
  // Sven and Lena: they win together with a prize, in any order. A losing tab never has them both
  const d = DESIGNS.sven, S = 5, L = 6; for (let k = 0; k < 5; k++) for (const q of [[S, L, k], [L, k, S], [k, L, S]]) assert.equal(wins(d, q), k); for (const q of [[S, L, S], [S, S, 1], [0, 0, 0], [L, 4, 4]]) assert.equal(wins(d, q), -1);
  for (let i = 0; i < 20000; i++) for (const r of print('sven', rand).rows) assert(wins(d, r) >= 0 || !(r.includes(S) && r.includes(L)));
  // A ticket bought in season can still be finished after it
  const s = fresh(20); take(s, 20); assert(buyTab(s, 'santa', rand)); const b = load(copy(s)); assert.deepEqual(b.fry.ticket, s.fry.ticket); [0, 1, 2].forEach(i => openTab(b, i)); assert.equal(b.fry.ticket, null);
}
// The bar: only what is on it can go
{
  const s = fresh(77); assert.equal(take(s, 20), 20); let n = 0;
  while (n < 5000 && buyTab(s, 'walleye', rand)) { n++; assert(!buyTab(s, 'loon', rand), 'one at a time'); for (const i of [2, 0, 1]) openTab(s, i); assert(s.fry.hand >= 0 && s.fry.ticket === null); }
  assert.equal(banked(s), 57, 'the bank is not touched'); console.log(`$20 at the bar lasted ${n} tabs`);
  assert.equal(take(s, 500), 57, 'no more than there is'); cashIn(s); assert.equal(s.fry.hand, 0); assert(banked(s) >= 57); assert.equal(take(fresh(0), 10), 0);
}
{
  const ends = Array.from({ length: 4000 }, () => { const s = fresh(20); take(s, 20); for (let i = 0; i < 10 && buyTab(s, 'loon', rand); i++) for (const k of [0, 1, 2, 3, 4]) openTab(s, k); return s.fry.hand; });
  console.log(`$20 and ten tabs: ahead ${Math.round(ends.filter(w => w > 20).length / 40)}% of the time, broke ${Math.round(ends.filter(w => w < 2).length / 40)}%`);
}
// A closed app: money on the bar and a half torn ticket both keep
{
  const s = fresh(50); take(s, 10); buyTab(s, 'eelpout', rand); openTab(s, 1); const b = tidyFry(copy(s)); assert.deepEqual(b.fry, s.fry);
  cashIn(b); assert.equal(banked(b), 45, 'what you did not spend goes back'); for (const i of [0, 2, 3]) assert.equal(openTab(b, i), null); assert.equal(openTab(b, 4), worth(s.fry.ticket));
  const bad = tidyFry({ fry: { hand: -5, own: { line: 1, fresh: 1, nope: 1, constructor: 1 }, ticket: { v: 2, design: 'moon', rows: [] } } }).fry;
  assert.deepEqual(bad, { hand: 0, fresh: false, own: { line: true }, up: {}, ticket: null });
  assert.equal(tidyFry({ fry: { ticket: { v: 2, design: 'walleye', rows: [[0, 1, 9], [0, 0, 0], [0, 0, 0]] } } }).fry.ticket, null);
  // A ticket from 0.11.15 that was still open: a winner pays, and a loser gives the $2 back. It happens once.
  for (const [rows, pays] of [[[[0, 1, 2], [4, 4, 4], [1, 2, 3]], 50], [[[0, 1, 2], [4, 3, 4], [1, 2, 3]], 2]]) { const o = tidyFry({ fry: { hand: 6, ticket: { design: 'loon', rows, open: [true, false, false] } } }); assert.deepEqual([o.fry.hand, o.fry.ticket, tidyFry(copy(o)).fry.hand], [6 + pays, null, 6 + pays]); }
}
// The fry
{
  const fish = (id, len, n) => { const s = fresh(); for (let i = 0; i < n; i++) keepFish(s, 'gull', 'x', { species: id, length: len, weight: weightFor(id, len) }); const lb = supper(s.keep.open.pail), r = headHome(s); assert.equal(r.lb, lb); return sellPail(s, lb).cash; };
  for (const [id, len, n] of [['perch', 9, 4], ['perch', 9, 8], ['perch', 10, 20], ['walleye', 16, 2], ['walleye', 16, 6], ['walleye', 29, 1], ['bluegill', 7.5, 10], ['pike', 24, 3], ['carp', 25, 1]]) console.log(`${n} ${id} at ${len}: $${fish(id, len, n)}`);
  assert(fish('walleye', 16, 2) > fish('walleye', 29, 2), 'and only one of those may stay'); assert(fish('walleye', 16, 4) / weightFor('walleye', 16) > 2 * fish('carp', 25, 4) / weightFor('carp', 25), 'better eating pays more by the pound'); assert.equal(plates(0), 0); assert.equal(plates(0.01), 1);
}
// The bank lasts: sixty trips, saved and loaded each time, then moved to another phone
{
  let s = fresh(0), sum = 0; for (let t = 0; t < 60; t++) { sum += sellPail(s, rng.range(0, 3)).cash; s = load(copy(s)); } assert.equal(banked(s), sum);
  buy(s, 'line'); take(s, 20); buyTab(s, 'loon', rand); const j = unpack(pack(s));
  assert.equal(j.event.cash, sum - SHOP.line.cost - DESIGNS.loon.price, 'money on the bar moves as money in the bank'); assert.equal(j.fry.hand, 0); assert(j.fry.own.line); assert.deepEqual(j.fry.ticket, s.fry.ticket);
  const old = copy(s), was = old.event.cash; delete old.fry; assert.equal(tidyFry(copy(old)).event.cash, was, 'an old save keeps its money'); assert(!('fry' in unpack(pack(old))), 'an older code leaves your shop gear alone');
}
// The shop
{
  const s = fresh(1000); for (const id of [...Object.keys(SHOP), ...Object.keys(COLORS)]) { const was = banked(s); assert(!has(s, id) && buy(s, id) && has(s, id) && !buy(s, id)); assert.equal(banked(s), was - price(id)); }
  for (const id in COLORS) assert(GEAR[id]); assert(!buy(fresh(7), 'fresh')); console.log(`everything to keep costs $${1000 - banked(s) - SHOP.fresh.cost}`);
}
{
  const s = fresh(100), k = rig('spoon', 'head'); assert.equal(tuned(s, k, { baited: true, night: true }), k); buy(s, 'fresh'); const t = tuned(s, k, { baited: true });
  assert(t.taste.walleye > k.taste.walleye && t === tuned(s, k, { baited: true })); assert.equal(tuned(s, k, { baited: true, fair: true }), k, 'not at the contest'); assert.equal(tuned(s, k, {}), k);
}
// The neighbor's loan never fills your bank
{
  const s = fresh(5), E = s.event; for (let i = 0; i < 5; i++) { borrow(E); assert.equal(E.cash, 120); E.cash -= 20; payBack(E); assert.equal(E.cash, 0); }
  E.cash = 500; borrow(E); E.cash -= 20; payBack(E); assert.equal(E.cash, 480);
  E.cash = 0; borrow(E); E.cash -= 20; finish(E, { year: 2027, rank: 5, of: 300, prize: { cash: 300, name: 'x' }, landed: 1, weighed: 1 }); assert.equal(E.cash, 300, 'you keep the whole prize');
}
console.log('fry, bank, pull tabs and shop hold up');
// Decorations: one thing in each place, kept with the journal, and a bad save can't break a house
{
  const s = fresh(1000); for (const id in DECOR) if (DECOR[id].prize) assert(!buy(s, id) && !has(s, id), 'a prize is not for sale'); else { const was = banked(s); assert(buy(s, id) && !buy(s, id)); assert.equal(banked(s), was - DECOR[id].cost); assert.equal(s.fry.up[DECOR[id].place], id, 'a new one goes right up'); }
  assert(hang(s, 'flag-navy')); assert.equal(s.fry.up.flag, 'flag-navy'); assert(!hang(s, 'flag-navy')); assert.equal(s.fry.up.flag, undefined); hang(s, 'flag-maroon');
  const j = unpack(pack(s)); assert.deepEqual(j.fry.up, s.fry.up); assert.deepEqual(j.fry.own, s.fry.own);
  const bad = fresh(5); assert(!hang(bad, 'loon')); bad.fry = { up: { flag: 'loon', wall: 'nope', shelf: 'loon', junk: 1 }, own: { loon: true, nope: true } }; tidyFry(bad); assert.deepEqual(bad.fry.up, { shelf: 'loon' }); bad.fry = { own: { line: true } }; tidyFry(bad); assert.deepEqual(bad.fry.up, {});
  console.log(`${Object.keys(DECOR).length} decorations cost $${1000 - banked(s)}`);
}
