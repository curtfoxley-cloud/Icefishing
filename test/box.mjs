// New lures and baits: each one can be had, kept, moved and picked, and nobody is left holding one they do not own.
// Run: npm run box
import assert from 'node:assert/strict';
import { BAITS, BAIT_IDS, FLAG, LONG, MINNOWS, TWO } from '../src/data/bait.js';
import { LURES, START, favorite, rig } from '../src/data/lures.js';
import { DECOR } from '../src/data/decor.js';
import { GOALS } from '../src/data/goals.js';
import { LAKES } from '../src/data/lakes.js';
import { SPECIES } from '../src/data/species.js';
import { SHOP, TACKLE } from '../src/data/shop.js';
import { goalFor, hasItem, ITEMS, kindOf, ownLures, prizes, tidyPicks } from '../src/box.js';
import { book } from '../src/event/book.js';
import { buy, tidyFry } from '../src/fry.js';
import { tidyGoals } from '../src/goals.js';
import { pack, unpack } from '../src/carry.js';

const store = new Map(); globalThis.window = {}; globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const { load } = await import('../src/save.js'), open = o => { store.set('icebound.v1', JSON.stringify(o)); return load(); };
const fresh = (cash = 0) => { const s = tidyFry(tidyGoals({ journal: {}, points: 0, landed: 0 })); book(s).cash = cash; return s; }, extra = Object.keys(ITEMS).filter(id => ITEMS[id].extra);

// The same five lures and nine baits as ever, and one way to get each of the others
assert.deepEqual(Object.keys(START), ['spoon', 'rattle', 'minnow', 'waxie', 'swimmer']); assert.equal(BAIT_IDS.filter(id => !BAITS[id].extra).length, 9); assert.equal(extra.length, 10);
for (const id of extra) { assert.equal(+!!goalFor(id) + +(id in TACKLE), 1, id); assert(!(id in SHOP) && !(id in DECOR), id); }
for (const g of Object.values(GOALS)) if (g.wins) assert(ITEMS[g.wins]?.extra && !g.gear, g.name);
for (const id in TACKLE) assert(ITEMS[id]?.extra, id);
for (const f in SPECIES) for (const id of extra) assert(ITEMS[id].taste[f] >= 0 && ITEMS[id].taste[f] <= 2.3, `${id}, ${f}`);
for (const [id, L] of Object.entries(LURES)) for (const b of [L.own, ...L.takes].filter(Boolean)) { assert(BAITS[b], b); for (const v of Object.values(rig(id, b).taste)) assert(Number.isFinite(v)); }
// Every new one is the best for some fish, or close to it, and poor for others
for (const id of extra) {
  const all = Object.values(kindOf(id) === 'lure' ? LURES : BAITS), taste = ITEMS[id].taste, top = Object.keys(SPECIES).filter(f => all.every(k => (k.taste[f] ?? 1) <= taste[f] + 0.15));
  assert(top.length, `${id} is good for something`); assert(Object.values(taste).some(v => v < 0.3), id);
  console.log(`${ITEMS[id].name.padEnd(18)} ${(id in TACKLE ? `$${TACKLE[id]}` : GOALS[goalFor(id)].name).padEnd(22)} best for ${top.join(', ')}`);
}

// Buy, save, load, move
{
  const s = fresh(60); assert.deepEqual(ownLures(s), Object.keys(START)); assert(buy(s, 'tungsten') && !buy(s, 'tungsten') && !buy(s, 'tube') && buy(s, 'smelt')); assert.equal(s.event.cash, 15);
  const rich = fresh(999); for (const id of extra) assert.equal(buy(rich, id), id in TACKLE, `${id}: an earned one is not for sale`);
  const m = unpack(pack(s)); assert(hasItem(m, 'tungsten') && hasItem(m, 'smelt') && !hasItem(m, 'tube')); assert(hasItem(open(s), 'tungsten'));
}
// Earned ones come from the challenge, also one done long ago
{ const s = open({ journal: {}, goals: { hat: 5, deep: 6 }, tally: {}, lure: 'lipless', tips: { waxie: 'spawn' } }); assert.equal(s.lure, 'lipless'); assert.equal(s.tips.waxie, 'spawn'); assert(!hasItem(s, 'blade')); assert(hasItem(unpack(pack(s)), 'lipless')); }
// Picks that are not yours go back. What you had before stays
{ const s = open({ journal: {}, lure: 'tube', bait: 'crawler', under: 'smelt', tips: { waxie: 'grub', spoon: 'head', rattle: null, junk: 'head' } }); assert.deepEqual([s.lure, s.bait, s.under, s.tips], ['spoon', 'shiner', 'shiner', { spoon: 'head', rattle: null }]); }
{ const s = open({ journal: {}, lure: 'swimmer', bait: 'off', under: 'hotdog', tips: { minnow: 'leech' } }); assert.deepEqual([s.lure, s.bait, s.under, s.tips], ['swimmer', 'off', 'hotdog', { minnow: 'leech' }]); }
assert.equal(open({ journal: {}, lure: 'constructor' }).lure, 'spoon');
{ const s = fresh(99); buy(s, 'tube'); s.lure = 'tube'; Object.assign(s, unpack(pack(fresh()))); tidyPicks(s); assert.equal(s.lure, 'spoon', 'a moved journal without it'); }
// Where they may be used
assert(LAKES[BAITS.spawn.lake]); assert(LONG.includes('smelt') && MINNOWS.includes('smelt') && !TWO.includes('plastic') && FLAG.includes('smelt'));
for (const id in SPECIES) assert(START[favorite(id)], 'without a list, it goes by the first five');
assert.equal(prizes([{}]), null); assert.equal(prizes([{ wins: 'blade' }]).title, 'New lure'); assert.equal(prizes([{ wins: 'grub' }]).title, 'New bait'); assert.equal(prizes([{ wins: 'grub' }, { gear: 'box-tan' }]).title, 'New gear');
console.log(`${extra.length} extras check out. The shop ones cost $${Object.values(TACKLE).reduce((a, b) => a + b)}`);
