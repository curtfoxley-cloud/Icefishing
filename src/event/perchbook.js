import { CALENDAR } from '../data/event.js';
import { PERCH, lake } from '../data/perch.js';
import { isShut, judge } from '../data/limits.js';
import { weightFor } from '../data/species.js';
import { give } from './book.js';

// The date, the late March rules and the record of the Perch Power Hour. No graphics here.
// The last Saturday in March.
export function perchDay(year) { return 31 - (new Date(Date.UTC(year, 2, 31)).getUTCDay() + 1) % 7; }
export const nextYear = E => (E.perch?.at(-1)?.year ?? CALENDAR.first - 1) + 1;
// It is a day of its own in late March, so its pail is the day's record and the winter seasons are over.
const LATE = [3, 25];
export const closed = id => isShut(lake().id, id, LATE);
export const lawPerch = (f, pail) => judge(lake().id, f, pail, LATE);
// How the pail came out. `perch` counts, jumbos and pounds are for perch alone.
export function weighPail(pail) { const l = pail.filter(f => f.id === 'perch'), best = l.reduce((a, f) => Math.max(a, f.length), 0); return { kept: l.length, jumbo: l.filter(f => f.length >= PERCH.jumbo).length, lb: Math.round(l.reduce((a, f) => a + (f.weight ?? weightFor('perch', f.length)), 0) * 100) / 100, best }; }
// Write the day in the book. A good day earns the perch pail, once.
export function finishPerch(E, year, r) {
  const list = E.perch ??= [], top = list.reduce((a, y) => Math.max(a, y.lb), 0), good = r.kept >= PERCH.good; list.push({ year, ...r, patch: good }); if (list.length > 200) list.shift();
  return { good, record: r.lb > top && list.length > 1, gear: good && give(E, 'pail-perch') };
}
