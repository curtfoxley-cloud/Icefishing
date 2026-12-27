import { LAKES } from './data/lakes.js';
import { LURES } from './data/lures.js';
import { SPECIES, weightFor } from './data/species.js';
import { clamp } from './sim/rng.js';

// The jig thief. Now and then a big pike bites a tiny jig clean off while you fish for panfish. It stays
// around that spot, and it has your jigs until you catch it on something bigger. No graphics here.
//   at      the thief at large, or null: { lake, spot, length, jigs }. `jigs` are lure ids, oldest first.
//           'hook' is a plain hook, off the second rod or a tip-up
//   won     the last one you caught, for the mount: the same, and the day you got it
//   caught  how many so far
export const PANFISH = ['perch', 'crappie', 'bluegill', 'pumpkinseed', 'rockbass'];
const MOST = 12;          // jigs one pike can carry
const ODDS = [0.05, 0.02];      // chance for each panfish bite in the best pike water: the first thief, then later ones
const num = (v, max) => (Number.isFinite(v) ? clamp(v, 0, max) : 0);
const tidyOne = o => {
  if (!o || !Object.hasOwn(LAKES, o.lake ?? '') || !LAKES[o.lake].spots.some(s => s.id === o.spot) || !num(o.length, 60)) return null;
  const jigs = (Array.isArray(o.jigs) ? o.jigs : []).filter(k => k === 'hook' || (typeof k === 'string' && Object.hasOwn(LURES, k))).slice(0, MOST); return jigs.length ? { lake: o.lake, spot: o.spot, length: num(o.length, 60), jigs, ...(num(o.on, 1e14) && { on: o.on }) } : null;
};
export function tidyThief(s) { const T = s.thief ?? {}; s.thief = { at: tidyOne(T.at), won: tidyOne(T.won), caught: Math.round(num(T.caught, 1e6)) }; return s; }

export const thiefAt = (s, lake, spot) => { const A = s.thief.at; return A && A.lake === lake && A.spot === spot ? A : null; };
export const sizeOf = A => ({ length: A.length, weight: weightFor('pike', A.length) * 1.06 });
// Is this bite the one? `pike` is how many pike live here right now, from population().
export function strikes(s, lure, species, pike, rand) {
  return !s.thief.at && !!LURES[lure]?.small && s.landed >= 10 && PANFISH.includes(species) && rand() < ODDS[s.thief.caught ? 1 : 0] * clamp(pike * 1.5);
}
// It takes what is on the line. The first time, that makes it the thief. Returns how many it has.
export function steal(s, lake, spot, lure, rand) {
  const T = s.thief; if (!thiefAt(s, lake, spot)) { const most = LAKES[lake].fish.pike?.size?.max ?? SPECIES.pike.size.max; T.at = { lake, spot, length: most * (0.84 + 0.11 * rand()), jigs: [] }; }
  if (T.at.jigs.length < MOST) T.at.jigs.push(lure); return T.at.jigs.length;
}
// You got it. The mount goes on the fish house wall, unless something already hangs there.
export function nab(s) { const T = s.thief, A = T.at; T.at = null; T.caught++; T.won = { ...A, on: Date.now() }; s.fry.own.thief = true; const up = !s.fry.up.wall || s.fry.up.wall === 'thief'; if (up) s.fry.up.wall = 'thief'; return { jigs: A.jigs.length, points: 100 + 25 * Math.min(6, A.jigs.length), up }; }
export const count = (n, word = 'jig') => `${n} ${word}${n === 1 ? '' : 's'}`;
