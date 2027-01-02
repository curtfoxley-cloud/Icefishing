import { BAITS, FLAG, TWO } from './data/bait.js';
import { GEAR } from './data/event.js';
import { GOALS } from './data/goals.js';
import { LURES } from './data/lures.js';

// The lures and baits you have. Five lures and nine baits are there from the start. The rest are extras: some are
// for sale at the bait shop, at the prices in TACKLE in data/shop.js, and the save keeps those with the other shop
// things. The others come from a challenge with `wins` in data/goals.js. Those are not saved: a challenge you have
// done is the proof, so one you did before the lure was in the game counts too. No graphics here.
export const ITEMS = { ...LURES, ...BAITS };
export const kindOf = id => (Object.hasOwn(LURES, id) ? 'lure' : 'bait');
export const goalFor = id => Object.keys(GOALS).find(k => GOALS[k].wins === id);
export const hasItem = (s, id) => { if (!ITEMS[id].extra) return true; const g = goalFor(id); return g ? !!s.goals?.[g] : !!s.fry?.own?.[id]; };
export const ownLures = s => Object.keys(LURES).filter(id => hasItem(s, id));
// Anything picked that is not yours goes back to what everybody has. An old save or a moved journal can hold that.
export function tidyPicks(s) {
  if (!Object.hasOwn(LURES, s.lure ?? '') || !hasItem(s, s.lure)) s.lure = 'spoon';
  const mine = id => Object.hasOwn(BAITS, id ?? '') && hasItem(s, id);
  if (s.bait !== 'off' && !(mine(s.bait) && TWO.includes(s.bait))) s.bait = 'shiner'; if (!(mine(s.under) && FLAG.includes(s.under))) s.under = 'shiner';
  s.tips = Object.fromEntries(Object.entries(s.tips ?? {}).filter(([k, id]) => Object.hasOwn(LURES, k) && (id === null || mine(id)))); return s;
}
// What these challenges won, and where to find it. `won` is a list from settle in goals.js
export function prizes(won) {
  const gear = won.filter(g => g.gear).map(g => GEAR[g.gear].name), ids = won.filter(g => g.wins).map(g => g.wins), names = [...gear, ...ids.map(id => ITEMS[id].name)];
  if (!names.length) return null; const lure = ids.some(id => kindOf(id) === 'lure'), bait = ids.some(id => kindOf(id) === 'bait');
  const kind = gear.length || (lure && bait) ? 'gear' : lure ? 'lure' : 'bait';
  return { text: names.join(', '), title: `New ${kind}`, where: kind === 'gear' ? 'Tap Menu, then Gear, to see it' : kind === 'lure' ? 'Reel up to tie it on' : 'It is in your bait box' };
}
export const wonBy = g => (g.gear ? GEAR[g.gear].name : g.wins && `the ${ITEMS[g.wins].name.toLowerCase()}`);
