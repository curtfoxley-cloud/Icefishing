import { SUPPER, LAKE } from './data/supper.js';
import { SPECIES, weightFor } from './data/species.js';
import { LAKES } from './data/lakes.js';
import { stars } from './progress.js';
import { tally } from './data/limits.js';
import { clamp } from './sim/rng.js';

// Keep or release. A pail of good eaters is supper, and supper pays on the next trip.
// Big fish that go back make the lake better. No graphics here.
//   care   how well you have treated each lake, 0 to 1       tired  how hard each spot was fished
//   fed    a good supper is paying on this trip              open   the trip under way, so that a
//   suppers, freed   counts for the challenges                      closed app does not lose the pail
const num = (v, max) => (Number.isFinite(v) ? clamp(v, 0, max) : 0), at = (lake, spot) => `${lake}.${spot}`;
const spots = new Set(Object.values(LAKES).flatMap(l => l.spots.map(s => at(l.id, s.id)))), start = lake => ({ lake, pail: [], freed: 0, gain: 0 });
export function tidyKeep(s) {
  const K = s.keep ?? {}, pick = (o, ok, max) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => ok(k) && num(v, max) > 0).map(([k, v]) => [k, num(v, max)])), O = K.open;
  s.keep = { care: pick(K.care, k => Object.hasOwn(LAKES, k), 1), tired: pick(K.tired, k => spots.has(k), LAKE.most), fed: !!K.fed, suppers: Math.round(num(K.suppers, 1e6)), freed: Math.round(num(K.freed, 1e6)), open: null };
  if (O && Object.hasOwn(LAKES, O.lake)) s.keep.open = { lake: O.lake, freed: Math.round(num(O.freed, 1e4)), gain: num(O.gain, LAKE.trip), pail: (Array.isArray(O.pail) ? O.pail : []).filter(f => f && Object.hasOwn(SPECIES, f.id) && num(f.length, 99)).slice(0, 200).map(f => ({ id: f.id, length: num(f.length, 99), weight: num(f.weight, 199) || weightFor(f.id, f.length), spot: f.spot })) };
  return s;
}
// The first fish of a trip opens it. Later calls do nothing.
export const setOut = (s, lake) => (s.keep.open ??= start(lake));
export function keepFish(s, lake, spot, f) { const e = { id: f.species, length: f.length, weight: f.weight, spot }; setOut(s, lake).pail.push(e); return e; }
// Let one go that you could have kept. Returns true if the lake will thank you for it.
export function freeFish(s, lake, f) {
  const n = stars(f.species, f.length), O = setOut(s, lake); if (n < 4) return false;
  O.gain = Math.min(LAKE.trip, O.gain + (n > 4 ? LAKE.trophy : LAKE.great)); O.freed++; s.keep.freed++; return true;
}
// Pounds of good eating. Big old fish are tough, so no single fish makes a supper.
export const plate = f => { const q = SPECIES[f.id].size, k = clamp((f.length - q.median * 1.15) / Math.max(1, q.trophy - q.median * 1.15)); return Math.min(SUPPER.one, f.weight * SUPPER.fillet * (SUPPER.eat[f.id] ?? 0.5)) * (1 - 0.5 * k); };
export const supper = pail => pail.reduce((a, f) => a + plate(f), 0);

// The end of a trip: cook the pail and let the lake rest. Returns what to say, or null.
export function headHome(s) {
  const K = s.keep, O = K.open; if (!O) return null; K.open = null; const rich = O.pail.filter(f => stars(f.id, f.length) > 4).length, was = K.care[O.lake] ?? 0, now = clamp(was + O.gain - rich * LAKE.trophy), lb = supper(O.pail), good = lb >= SUPPER.good;
  if (now) K.care[O.lake] = now; else delete K.care[O.lake];
  for (const k of Object.keys(K.tired)) if ((K.tired[k] -= LAKE.rest) < 0.01) delete K.tired[k];
  const from = {}; for (const f of O.pail) from[f.spot] = (from[f.spot] ?? 0) + 1;
  for (const [spot, n] of Object.entries(from)) if (n > LAKE.free && spots.has(at(O.lake, spot))) K.tired[at(O.lake, spot)] = Math.min(LAKE.most, (K.tired[at(O.lake, spot)] ?? 0) + (n - LAKE.free) * LAKE.each);
  K.fed = good; if (good) K.suppers++;
  const say = [O.pail.length && `${lb >= SUPPER.feast ? 'Fish fry for the neighbors' : good ? 'A good supper' : 'A small supper'}: ${tally(O.pail)}.${good ? ` Your next trip pays ${SUPPER.bonus * 100}% more.` : ''}`, now > was && `Big fish went back. ${LAKES[O.lake].name} is better for it.`].filter(Boolean).join(' ');
  return say ? { say, good, lb } : null;
}
// What the water is like after all that: `slow` for the pace of a spot, `big` for its fish.
export const waterAt = (s, lake, spot, hard) => ({ slow: 1 - (s.keep.tired[at(lake, spot)] ?? 0) * (LAKE.slow[hard] ?? LAKE.slow.normal), big: (s.keep.care[lake] ?? 0) * LAKE.luck });
export const isTired = (s, lake, spot) => (s.keep.tired[at(lake, spot)] ?? 0) >= 0.1;
export const wellKept = (s, lake) => (s.keep.care[lake] ?? 0) >= 0.3;
export const fedBonus = (s, points) => (s.keep.fed ? Math.round(points * SUPPER.bonus) : 0);
