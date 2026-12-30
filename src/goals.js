import { GOALS } from './data/goals.js';
import { LAKES } from './data/lakes.js';
import { BAITS } from './data/bait.js';
import { LURES } from './data/lures.js';
import { SPECIES, shortName } from './data/species.js';
import { TIMES } from './data/times.js';
import { WEATHER } from './data/weather.js';
import { MONTHS } from './data/months.js';
import { book, give } from './event/book.js';

const SPOTS = Object.fromEntries(Object.entries(LAKES).flatMap(([id, l]) => l.spots.map(s => [`${id}:${s.id}`, true])));
export const newTrip = () => ({ kind: {}, storm: 0, blind: 0, jig: 0, second: 0, flags: 0 });
// What the challenges remember between trips. A save from before them starts with what its journal shows.
export function tidyGoals(s) {
  const T = s.tally ?? {}, list = (v, table) => [...new Set(Array.isArray(v) ? v : [])].filter(k => Object.hasOwn(table, k)), one = v => +!!v, best = Object.values(s.journal ?? {}).map(e => e.best).filter(Boolean);
  const pout = s.journal?.eelpout?.best;
  s.tally = { night: one(T.night || best.some(b => b.time === 'night')), clean: one(T.clean), old: one(T.old), pout: one(T.pout || pout?.lake === 'lotw'), baits: list([...(T.baits ?? []), ...best.map(b => b.tip)], BAITS), lakes: list([...(T.lakes ?? []), ...best.map(b => b.lake)], LAKES),
    jumbo: one(T.jumbo || s.journal?.perch?.best?.length >= 12), times: list([...(T.times ?? []), ...best.map(b => b.time)], TIMES), airs: list([...(T.airs ?? []), ...best.map(b => b.air)], WEATHER), lures: list([...(T.lures ?? []), ...best.map(b => b.lure)], LURES), spots: list([...(T.spots ?? []), ...best.map(b => `${b.lake}:${b.spot}`)], SPOTS),
    months: list(T.months, MONTHS),
    runs: Object.fromEntries(Object.entries(T.runs ?? {}).filter(([k, r]) => Object.hasOwn(LAKES, k) && Object.hasOwn(SPECIES, r?.fish ?? '') && r.n >= 1).map(([k, r]) => [k, { fish: r.fish, n: Math.min(999, Math.floor(r.n)) }])) };
  s.goals = Object.fromEntries(Object.entries(s.goals ?? {}).filter(([k, v]) => Object.hasOwn(GOALS, k) && Number.isFinite(v))); return s;
}
// Count one landed fish. c: { lake, month, time, air, screen, rod: 'jig' | 'second' | 'flag', bait, clean, old, lure, spot, event }
// A streak is the last fish you landed on a lake and how many of it came in a row. Each lake keeps its
// own, from one trip to the next, and the two events leave it alone. Returns a word about the streak for the card.
export function note(s, t, f, c) {
  const T = s.tally, add = (l, k) => { if (k && !l.includes(k)) l.push(k); };
  t.kind[f.species] = (t.kind[f.species] ?? 0) + 1; if (c.air === 'heavy' || c.air === 'windy') t.storm++; if (c.screen === 'off') t.blind++;
  if (c.rod === 'flag') t.flags++; else t[c.rod] = 1; if (c.time === 'night') T.night = 1; if (c.lake === 'lotw' && f.species === 'eelpout') T.pout = 1;
  if (f.weight > 5) { if (c.clean) T.clean = 1; if (c.old) T.old = 1; } add(T.baits, c.bait); add(T.lakes, c.lake);
  t.month = c.month; add(T.months, c.month); add(T.times, c.time); add(T.airs, c.air); add(T.lures, c.lure); add(T.spots, c.spot && `${c.lake}:${c.spot}`); if (f.species === 'perch' && f.length >= 12) T.jumbo = 1;
  if (c.event) return '';
  const was = T.runs[c.lake], same = was?.fish === f.species, n = same ? was.n + 1 : 1; T.runs[c.lake] = { fish: f.species, n };
  const g = Object.entries(GOALS).find(([k, q]) => q.run?.lake === c.lake && !s.goals[k])?.[1], word = g && shortName(g.run.fish).toLowerCase(); if (!g) return '';
  if (f.species === g.run.fish) return n > 1 && n < g.of ? `${n} ${word} in a row. ${g.of - n} to go` : '';
  return was?.fish === g.run.fish && was.n > 1 ? `Streak over at ${was.n} ${word}` : '';
}
export const progress = (id, s, t) => { const g = GOALS[id], of = g.of ?? 1; return { of, n: s.goals[id] ? of : Math.min(of, g.at(s, t)) }; };
// Pay out every challenge that is finished and not paid yet.
export function settle(s, t = newTrip()) {
  const E = book(s), out = [];
  for (const id of Object.keys(GOALS)) if (!s.goals[id]) { const p = progress(id, s, t), g = GOALS[id]; if (p.n >= p.of) { s.goals[id] = Date.now(); s.points += g.pts; if (g.gear) give(E, g.gear); out.push({ id, ...g }); } }
  return out;
}
