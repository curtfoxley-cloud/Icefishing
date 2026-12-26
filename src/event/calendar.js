import { CALENDAR, PRIZES, RAFFLE } from '../data/event.js';
import { LAKES } from '../data/lakes.js';
import { makeRng } from '../sim/rng.js';
import { rollWeather } from '../data/weather.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

// EventCalendar: the Saturday the event falls on, and everything that makes one year
// different from the next. The same year and seed always give the same event.
export function saturday(year) { const { month, week } = CALENDAR, first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); return 1 + (6 - first + 7) % 7 + (week - 1) * 7; }
export function edition(year, salt = 1) {
  const seed = (Math.imul(year, 2654435761) ^ Math.imul(salt, 1597334677)) >>> 0, rng = makeRng(seed), pick = l => l[rng.int(0, l.length - 1)];
  const day = saturday(year);
  return {
    year, seed, date: `${MONTHS[CALENDAR.month - 1]} ${day}, ${year}`, nth: ordinal(year - 1990),
    air: rollWeather(rng, LAKES.gull, 'day'), ice: Math.round(rng.range(14, 27)), bite: rng.range(0.82, 1.2),
    swing: rng.range(-0.05, 0.05), mirror: rng.chance(0.5), offset: rng.range(-200, 200),       // small changes to the layout and the bottom
    prizes: PRIZES.map(p => ({ to: p.to, cash: p.cash, name: pick(p.of) })), raffle: pick(RAFFLE.of)
  };
}
export const clock = m => { const t = Math.floor(m + 1e-6), h = Math.floor(t / 60); return `${(h + 11) % 12 + 1}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
