import { BAITS } from './data/bait.js';
import { SPECIES } from './data/species.js';
import { LAKES } from './data/lakes.js';
import { TIMES } from './data/times.js';
import { WEATHER } from './data/weather.js';
import { monthOf } from './data/months.js';
import { tidy } from './event/book.js';
import { tidyGoals } from './goals.js';
import { tidyRanks } from './ranks.js';
import { tidyKeep } from './keep.js';
import { tidyFry } from './fry.js';
import { carried, tidyLog } from './log.js';
import { tidyThief } from './thief.js';
import { tidySurvival } from './sim/survival.js';
import { tidySpear } from './sim/spear.js';
import { LURES } from './data/lures.js';

// Moves a journal between copies of the game as a line of text. Each copy keeps its own
// save, so this is the only way from the browser to the app. The log is trimmed to keep the code
// short enough to paste: the newest fish go in full, and older days as a count.
const MARK = 'ICEBOUND1:';
const text = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), plain = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
export const pack = s => MARK + text(JSON.stringify({ journal: s.journal, points: s.points, landed: s.landed, month: monthOf(s), goals: s.goals, tally: s.tally, ...(s.ranks && { ranks: s.ranks }), keep: { ...s.keep, open: null }, ...(s.log && { log: carried(s.log) }), ...(s.thief && { thief: s.thief }), ...(s.survival && { survival: { ...s.survival, open: null } }), ...(s.spear && { spear: s.spear }), ...(s.fry && { fry: { ...s.fry, hand: 0 } }), ...(s.event && { event: tidy({ ...s.event, cash: s.event.cash + (s.fry?.hand ?? 0) }) }) }));

const num = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0), pick = (table, k) => (Object.hasOwn(table, k ?? '') ? k : undefined);
// Reads a code and returns only what the game knows how to use, or null.
export function unpack(code) {
  const m = /ICEBOUND1:([A-Za-z0-9+/=\s]+)/.exec(code); if (!m) return null;
  let d; try { d = JSON.parse(plain(m[1].replace(/\s/g, ''))); } catch { return null; }
  if (!d || typeof d.journal !== 'object' || !d.journal) return null;
  const journal = {};
  for (const id of Object.keys(SPECIES)) {
    const e = d.journal[id], b = e?.best; if (!e || !Array.isArray(e.sizes) || !b || !num(b.length, 99) || !num(b.weight, 199)) continue;
    const best = { length: num(b.length, 99), weight: num(b.weight, 199) };
    for (const [k, t] of [['lake', LAKES], ['time', TIMES], ['lure', LURES], ['air', WEATHER]]) if (pick(t, b[k])) best[k] = b[k];
    if (typeof b.spot === 'string') best.spot = b.spot.slice(0, 20); if (BAITS[b.tip]) best.tip = b.tip; if (typeof b.on2 === 'string') best.on2 = b.on2.slice(0, 40);
    for (const k of ['depth', 'down', 'ice']) if (Number.isFinite(b[k])) best[k] = num(b[k], 999); if (Number.isFinite(b.on)) best.on = b.on;
    journal[id] = { count: Math.max(1, Math.round(num(e.count, 1e6))), sizes: [0, 1, 2, 3, 4].map(i => !!e.sizes[i]), best, shallow: Number.isFinite(e.shallow) ? num(e.shallow, 999) : null, deep: Number.isFinite(e.deep) ? num(e.deep, 999) : null };
  }
  const { goals, tally } = tidyGoals({ journal, goals: d.goals, tally: d.tally });
  const { keep } = tidyKeep({ keep: { ...d.keep, open: null } });
  const { log } = tidyLog({ log: d.log }), { ranks } = tidyRanks({ journal, log, ranks: d.ranks });
  return { journal, goals, tally, ranks, keep, month: monthOf(d), log, points: Math.round(num(d.points, 1e7)), landed: Math.round(num(d.landed, 1e7)), ...(d.fry && tidyFry({ fry: d.fry })), ...(d.thief && tidyThief({ thief: d.thief })), ...(d.survival && tidySurvival({ survival: { ...d.survival, open: null } })), ...(d.spear && tidySpear({ spear: d.spear })), ...(d.event && { event: tidy(d.event) }) };
}
