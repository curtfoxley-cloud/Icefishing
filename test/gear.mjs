// The Gear screen says what you own, what you don't, and how to get it. Hot dogs fit the main rod.
// Run: npm run gear
import assert from 'node:assert/strict';
import { GEAR, SLOTS } from '../src/data/event.js';
import { COLORS, SHOP } from '../src/data/shop.js';
import { GOALS } from '../src/data/goals.js';
import { LONG } from '../src/data/bait.js';
import { LURES, rig, rigName } from '../src/data/lures.js';
import { book, give } from '../src/event/book.js';
import { newTrip, tidyGoals } from '../src/goals.js';
import { buy, tidyFry } from '../src/fry.js';

globalThis.window = {}; const { sortGear, wayTo } = await import('../src/gear.js');       // the save looks for the Android app

const fresh = () => { const s = tidyFry(tidyGoals({ journal: {}, points: 0, landed: 0 })); book(s); return s; }, ids = l => l.map(g => g.id), kit = Object.keys(SHOP).filter(id => !SHOP[id].trip), all = [...Object.keys(GEAR), ...kit].sort();
const s = fresh(), t = newTrip(), a = sortGear(s);
assert.deepEqual([...ids(a.own), ...ids(a.need)].sort(), all, 'every thing is on one page and only one');
assert.deepEqual(ids(a.own).sort(), Object.keys(GEAR).filter(id => GEAR[id].free).sort(), 'a new player owns the free things');
for (const slot in SLOTS) assert.equal(a.own.filter(g => g.slot === slot && g.on).length, 1, `one ${slot} in use`);

for (const { id } of a.need) { const w = wayTo(id, s, t); assert(w.where && w.text, id); assert(!/undefined|NaN/.test(w.where + w.text), id); }
for (const [k, g] of Object.entries(GOALS)) if (g.gear) { const w = wayTo(g.gear, s, t); assert.equal(w.where, `Challenge: ${g.name}`); assert.equal(w.text, g.text); assert(w.n < w.of, k); }
s.landed = 4; assert.equal(wayTo('auger-electric', s, t).n, 4);
for (const id in COLORS) assert.match(wayTo(id, s, t).where, /^Bait shop, \$/); assert.match(wayTo('mitts-blaze', s, t).where, /^Extravaganza, \$28/); assert.equal(wayTo('pail-perch', s, t).where, 'Perch Power Hour');

give(book(s), 'rod-gold'); s.event.wear.rod = 'rod-gold'; s.event.cash = 1000; assert(buy(s, 'leader')); const b = sortGear(s);
assert(b.own.find(g => g.id === 'rod-gold').on && !b.own.find(g => g.id === 'rod-plain').on); assert(ids(b.own).includes('leader')); assert.equal(b.need.length, a.need.length - 2);
for (const id of Object.keys(GEAR)) give(book(s), id); for (const id of kit) buy(s, id); assert.equal(sortGear(s).need.length, 0);

for (const l of ['spoon', 'rattle', 'minnow']) { assert(LURES[l].takes.includes('hotdog')); assert.match(rigName(l, 'hotdog'), /hot dog/); const was = rig(l, LURES[l].own), now = rig(l, 'hotdog'); assert((now.taste.pike ?? 1) > (was.taste.pike ?? 1) && now.taste.perch < (was.taste.perch ?? 1), l); }
assert(!LURES.waxie.takes.includes('hotdog') && LONG.includes('hotdog'));
console.log(`${a.own.length} things to start with, ${a.need.length} to get. Hot dogs fit the spoon, the rattle spoon and the bright jig`);
