import { BITE, CALENDAR, PRIZES, RAFFLE, STAGES } from '../data/event.js';
import { LAKES } from '../data/lakes.js';
import { makeRng } from '../sim/rng.js';
import { rollWeather, WEATHER } from '../data/weather.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

// EventCalendar: the Saturday the event falls on, and everything that makes one year
// different from the next. The same year and seed always give the same event.
export function saturday(year) { const { month, week } = CALENDAR, first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); return 1 + (6 - first + 7) % 7 + (week - 1) * 7; }
export function edition(year, salt = 1) {
  const seed = (Math.imul(year, 2654435761) ^ Math.imul(salt, 1597334677)) >>> 0, rng = makeRng(seed), pick = l => l[rng.int(0, l.length - 1)];
  const day = saturday(year), y = {
    year, seed, date: `${MONTHS[CALENDAR.month - 1]} ${day}, ${year}`, nth: ordinal(year - 1990),
    air: rollWeather(rng, LAKES.gull, 'day'), ice: Math.round(rng.range(14, 27)), bite: rng.range(0.82, 1.2),
    swing: rng.range(-0.05, 0.05), mirror: rng.chance(0.5), offset: rng.range(-200, 200),       // small changes to the layout and the bottom
    prizes: PRIZES.map(p => ({ to: p.to, cash: p.cash, name: pick(p.of) })), raffle: pick(RAFFLE.of)
  };
  // The day's weather, on the event clock. It turns once or twice while you fish.
  let air = y.air; y.sky = [[0, air]]; for (const t of [rng.range(735, 800), rng.range(825, 880)]) if (rng.chance(0.75)) y.sky.push([t, air = pick(WEATHER[air].next)]);
  return y;
}
export const airAt = (y, t) => y.sky.findLast(s => s[0] <= t)[1];
export function biteAt(t) { const i = BITE.findIndex(b => b[0] > t); if (i < 1) return BITE.at(i).at(1); const [a, b] = [BITE[i - 1], BITE[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }

// The real time behind the event clock. Every format uses the same stages, only faster or slower.
export class Pace {
  constructor(minutes, line) { this.k = minutes / STAGES.reduce((a, s) => a + s.minutes, 0); let from = 630; this.stages = STAGES.map(s => { const to = s.to === 'line' ? line : s.to, o = { id: s.id, from, to, secs: s.minutes * 60 * this.k * (s.id === 'weigh' ? (to - from) / 15 : 1) }; from = to; return o; }); }
  stage(t) { return this.stages.find(s => t < s.to) ?? this.stages.at(-1); }
  secs(id) { return this.stages.find(s => s.id === id).secs; }
  // Contest minutes that pass in a real second at time t.
  rate(t) { const s = this.stage(t); return (s.to - s.from) / s.secs; }
  // The event clock after `secs` real seconds, and the real seconds between two times.
  after(t, secs) { while (secs > 0) { const s = this.stage(t), r = (s.to - s.from) / s.secs, left = (s.to - t) / r; if (left >= secs || s === this.stages.at(-1)) return t + secs * r; t = s.to; secs -= left; } return t; }
  between(a, b) { return this.stages.reduce((n, s) => n + Math.max(0, Math.min(b, s.to) - Math.max(a, s.from)) / (s.to - s.from) * s.secs, 0); }
}
export const clock = m => { const t = Math.floor(m + 1e-6), h = Math.floor(t / 60); return `${(h + 11) % 12 + 1}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
