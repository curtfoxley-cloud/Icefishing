import { GOALS } from './data/goals.js';
import { LAKES } from './data/lakes.js';
import { BAITS } from './data/bait.js';
import { book, give } from './event/book.js';

export const newTrip = () => ({ kind: {}, storm: 0, blind: 0, jig: 0, second: 0, flags: 0 });
// What the challenges remember between trips. A save from before them starts with what its journal shows.
export function tidyGoals(s) {
  const T = s.tally ?? {}, list = (v, table) => [...new Set(Array.isArray(v) ? v : [])].filter(k => Object.hasOwn(table, k)), one = v => +!!v, best = Object.values(s.journal ?? {}).map(e => e.best).filter(Boolean);
  const pout = s.journal?.eelpout?.best;
  s.tally = { night: one(T.night || best.some(b => b.time === 'night')), clean: one(T.clean), old: one(T.old), pout: one(T.pout || pout?.lake === 'lotw'), baits: list([...(T.baits ?? []), ...best.map(b => b.tip)], BAITS), lakes: list([...(T.lakes ?? []), ...best.map(b => b.lake)], LAKES) };
  s.goals = Object.fromEntries(Object.entries(s.goals ?? {}).filter(([k, v]) => Object.hasOwn(GOALS, k) && Number.isFinite(v))); return s;
}
// Count one landed fish. c: { lake, time, air, screen, rod: 'jig' | 'second' | 'flag', bait, clean, old }
export function note(s, t, f, c) {
  const T = s.tally, add = (l, k) => { if (k && !l.includes(k)) l.push(k); };
  t.kind[f.species] = (t.kind[f.species] ?? 0) + 1; if (c.air === 'heavy' || c.air === 'windy') t.storm++; if (c.screen === 'off') t.blind++;
  if (c.rod === 'flag') t.flags++; else t[c.rod] = 1; if (c.time === 'night') T.night = 1; if (c.lake === 'lotw' && f.species === 'eelpout') T.pout = 1;
  if (f.weight > 5) { if (c.clean) T.clean = 1; if (c.old) T.old = 1; } add(T.baits, c.bait); add(T.lakes, c.lake);
}
export const progress = (id, s, t) => { const g = GOALS[id], of = g.of ?? 1; return { of, n: s.goals[id] ? of : Math.min(of, g.at(s, t)) }; };
// Pay out every challenge that is finished and not paid yet.
export function settle(s, t = newTrip()) {
  const E = book(s), out = [];
  for (const id of Object.keys(GOALS)) if (!s.goals[id]) { const p = progress(id, s, t), g = GOALS[id]; if (p.n >= p.of) { s.goals[id] = Date.now(); s.points += g.pts; if (g.gear) give(E, g.gear); out.push({ id, ...g }); } }
  return out;
}
