import { SPECIES } from './data/species.js';
import { LAKES } from './data/lakes.js';
import { TIMES } from './data/times.js';
import { clamp } from './sim/rng.js';

// The log: every fish you land, written down by itself, one page for each day. No graphics here.
// It only remembers. What may stay is decided in data/limits.js, and what counts today is keep.day.
//
// pages   oldest first. The last page a fish went on is not always today's, because events have their own
//   day   the day number, for an ordinary day       on    the real date it began
//   event 'gull', 'practice' or 'perch', and its year
//   sky   [{ time, says }]: the weather, each time it was new when you landed a fish
//   fish  { id, length, weight, lake, spot, time, down, fate, why }. `why` is the reason in plain
//         words, saved here so that a later change to the rules can't rewrite an old page
//   more  { lake: { n, kept, best: [id, length] } }: fish from this page that are now only counted
// cut     true once whole pages had to go
//
// fate    back: it swam off        kept: in the pail         fry: sold at the fish fry
//         turnin: to the DNR       scale: on its way to the weigh-in, then weighed or died
export const FATES = ['back', 'kept', 'fry', 'turnin', 'scale', 'weighed', 'died'];
const KEPT = ['kept', 'fry'], EVENTS = ['gull', 'practice', 'perch'];
// How much to hold, in the save and in the code that moves a journal
export const HOLD = { fish: 2000, pages: 1000 }, CARRY = { fish: 60, pages: 40 };

const num = (v, max) => (Number.isFinite(v) ? clamp(v, 0, max) : 0), str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), list = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object'), known = (table, k) => typeof k === 'string' && Object.hasOwn(table, k), cents = v => Math.round(v * 100) / 100;
function tidyFish(f) {
  if (!known(SPECIES, f.id) || !known(LAKES, f.lake) || !num(f.length, 99)) return null;
  const o = { id: f.id, length: num(f.length, 99), weight: num(f.weight, 199), lake: f.lake, time: known(TIMES, f.time) ? f.time : 'day', fate: FATES.includes(f.fate) ? f.fate : 'back' };
  if (f.spot) o.spot = str(f.spot, 20); if (num(f.down, 999)) o.down = num(f.down, 999); if (f.why) o.why = str(f.why, 90); return o;
}
export function tidyLog(s) {
  const L = s.log ?? {}; s.log = { pages: [] }; if (L.cut) s.log.cut = true;
  for (const p of list(L.pages)) {
    const o = EVENTS.includes(p.event) ? { event: p.event, year: Math.round(num(p.year, 9999)) } : { day: Math.max(1, Math.round(num(p.day, 1e6))) }; if (num(p.on, 1e14)) o.on = p.on;
    o.sky = list(p.sky).filter(w => known(TIMES, w.time) && str(w.says, 40)).slice(-12).map(w => ({ time: w.time, says: str(w.says, 40) })); o.fish = list(p.fish).map(tidyFish).filter(Boolean);
    for (const [lake, m] of Object.entries(p.more ?? {})) if (known(LAKES, lake) && m && num(m.n, 1e5) && known(SPECIES, m.best?.[0]) && num(m.best[1], 99)) (o.more ??= {})[lake] = { n: Math.round(num(m.n, 1e5)), kept: Math.round(num(m.kept, 1e5)), best: [m.best[0], num(m.best[1], 99)] };
    if (o.fish.length || o.more) s.log.pages.push(o);
  }
  return s;
}
// Make a log fit. The oldest fish go first, and leave a count and the longest one behind on their page.
export function fold(log, max = HOLD) {
  let over = log.pages.reduce((a, p) => a + p.fish.length, 0) - max.fish;
  for (const p of log.pages) {
    if (over <= 0) break;
    for (const f of p.fish.splice(0, over)) { over--; const m = ((p.more ??= {})[f.lake] ??= { n: 0, kept: 0, best: [f.id, 0] }); m.n++; if (KEPT.includes(f.fate)) m.kept++; if (f.length > m.best[1]) m.best = [f.id, f.length]; }
  }
  if (log.pages.length > max.pages) { log.pages.splice(0, log.pages.length - max.pages); log.cut = true; }
  return log;
}
export const carried = log => fold(structuredClone(log), CARRY);

const isPage = (p, w) => (w.event ? p.event === w.event && p.year === w.year : !p.event && p.day === w.day);
export const pageOf = (log, w) => log.pages.findLast(p => isPage(p, w));
// Write down a fish. `w` says which page: { day } or { event, year }. Returns the line, so that what
// happens to the fish next can be added to it. Until then it went back, which is what becomes of a
// fish that nobody decides about.
export function write(s, w, f, { lake, spot, time, says, down, act, why }) {
  const L = s.log; let p = pageOf(L, w); if (!p) L.pages.push(p = { ...w, on: Date.now(), sky: [], fish: [] });
  const last = p.sky.at(-1); if (last?.time !== time || last.says !== says) { p.sky.push({ time, says }); if (p.sky.length > 12) p.sky.shift(); }
  const e = { id: f.species, length: cents(f.length), weight: cents(f.weight), lake, time, fate: act === 'turnin' ? 'turnin' : 'back' };
  if (LAKES[lake].spots.some(q => q.id === spot)) e.spot = spot; if (down) e.down = down; if (why) e.why = why.replace(/(\. It)? goes back$/, '').replace(/\. Turn it in.*$/, '');
  p.fish.push(e); fold(L); return e;
}
// The pail was sold. Only ordinary days sell at the fry, and the pail always goes whole.
export function sold(s) { for (const p of s.log.pages) if (!p.event) for (const f of p.fish) if (f.fate === 'kept') f.fate = 'fry'; }
export const logged = log => log.pages.reduce((a, p) => a + p.fish.length + Object.values(p.more ?? {}).reduce((b, m) => b + m.n, 0), 0);
export const lakesIn = log => Object.keys(LAKES).filter(id => log.pages.some(p => p.more?.[id] || p.fish.some(f => f.lake === id)));

// What to read on a page
export const FATE = { back: 'Went back', kept: 'Kept', fry: 'Kept. Went to the fish fry', turnin: 'Turned in to the DNR', scale: 'Off to the scale', weighed: 'Weighed in, then let go', died: 'Died before the weigh-in' };
export const fateOf = f => (f.fate === 'weighed' && f.why ? `Weighed in at ${f.why}, then let go` : f.why ? `${FATE[f.fate]}. ${f.why}` : f.fate === 'back' ? 'You let it go' : FATE[f.fate]);
export const titleOf = p => ({ gull: `Extravaganza, ${p.year}`, practice: `Extravaganza practice, ${p.year}`, perch: `Perch Power Hour, ${p.year}` })[p.event] ?? `Day ${p.day}`;
// "Morning: overcast, 8°F, then light snow, 6°F. Night: clear, −20°F."
export function skyOf(p) {
  const by = [], kind = t => t.split(',')[0]; for (const w of p.sky) { const says = w.says[0].toLowerCase() + w.says.slice(1), last = by.at(-1); if (last?.time === w.time) { if (kind(last.says.at(-1)) !== kind(says)) last.says.push(says); } else by.push({ time: w.time, says: [says] }); }
  return by.map(b => `${TIMES[b.time].label}: ${b.says.join(', then ')}.`).join(' ');
}
