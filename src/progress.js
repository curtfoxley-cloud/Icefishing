import { SPECIES } from './data/species.js';

// Size classes, from a species' own size curve. The fifth is the trophy mark.
export const CLASSES = ['Small', 'Fair', 'Good', 'Great', 'Trophy'];
export const classMarks = id => { const { median: m, spread: s, trophy } = SPECIES[id].size; return [0, m * Math.exp(-0.7 * s), m, m * Math.exp(0.9 * s), trophy]; };
export const stars = (id, len) => classMarks(id).filter(x => len >= x).length;
// `usual` is the size of that fish on this lake.
export function biggerThan(usual, len) {
  const { median, spread } = usual, z = Math.log(len / median) / spread, t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = 0.3989423 * Math.exp(-z * z / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.821256 + t * 1.3302744))));
  return Math.min(0.99, Math.max(0.01, z > 0 ? 1 - tail : tail));
}
const RANKS = ['Greenhorn', 'Bucket Sitter', 'Hole Hopper', 'Line Watcher', 'Ice Regular', 'Spot Finder', 'Night Owl', 'Old Hand', 'Lake Legend'];
const need = n => Math.round(150 * n ** 1.6 / 10) * 10;          // points to reach rank n
export function rank(points) { let n = 0; while (n < RANKS.length - 1 && points >= need(n + 1)) n++; const top = n === RANKS.length - 1; return { n, name: RANKS[n], next: top ? null : need(n + 1), k: top ? 1 : (points - need(n)) / (need(n + 1) - need(n)) }; }

export const emptyEntry = () => ({ count: 0, sizes: [false, false, false, false, false], best: null, shallow: null, deep: null });
export const collected = j => Object.values(j).reduce((a, e) => a + e.sizes.filter(Boolean).length, 0);
export const TOTAL = Object.keys(SPECIES).length * CLASSES.length;

// Writes the catch in the journal and says what it was worth.
export function record(store, fish, where, clean, extra) {
  const id = fish.species, e = (store.journal[id] ??= emptyEntry()), n = stars(id, fish.length), rows = [[`${CLASSES[n - 1]} size`, [10, 20, 35, 70, 200][n - 1]]];
  const first = !e.count, fresh = !e.sizes[n - 1], best = !e.best || fish.weight > e.best.weight, before = rank(store.points);
  if (first) rows.push(['New species', 100]); else if (fresh) rows.push(['New size for the journal', 50]);
  if (best && !first) rows.push(['Personal best', 30]);
  if (clean) rows.push(['Clean fight', 15]);
  if (extra) rows.push(extra);
  e.count++; e.sizes[n - 1] = true; if (best) e.best = { length: fish.length, weight: fish.weight, ...where };
  e.shallow = Math.min(e.shallow ?? 99, where.depth); e.deep = Math.max(e.deep ?? 0, where.depth);
  const total = rows.reduce((a, r) => a + r[1], 0); store.points += total; store.landed++;
  const after = rank(store.points); return { stars: n, rows, total, first, fresh, best, after, up: after.n > before.n };
}
