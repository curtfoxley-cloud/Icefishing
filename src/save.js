import { emptyEntry, stars } from './progress.js';
import { SPECIES } from './data/species.js';
import { LAKES } from './data/lakes.js';
import { LURES } from './data/lures.js';
import { HARDNESS } from './data/hardness.js';
import { tidyGoals } from './goals.js';
import { tidyRanks } from './ranks.js';
import { tidyKeep } from './keep.js';
import { tidyFry } from './fry.js';
import { mend, tidyLog } from './log.js';
import { tidyThief } from './thief.js';
import { tidySurvival } from './sim/survival.js';
import { tidySpear } from './sim/spear.js';
import { tidyTips } from './tips.js';
import { FLAG, TWO } from './data/bait.js';
import { monthOf } from './data/months.js';
const KEY = 'icebound.v1', app = window.IceApp;
// The Android app keeps the save itself. Everywhere else it is in the browser's storage.
const box = app ? { getItem: k => app.get(k), setItem: (k, v) => app.set(k, v) } : { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
const base = { settings: { assist: true, tips: true, difficulty: 'normal', text: 1, look: 1, fps: 'auto', haptics: 1, master: 0.8, ambient: 0.8, motion: true, view: 'flasher' }, journal: {}, points: 0, landed: 0, time: 'morning', mode: 'jig', lake: 'lotw', spots: {}, coffee: 'dark', lure: 'spoon', tips: {}, bait: 'shiner', under: 'shiner' };
export function load() {
  let s = {}; try { s = JSON.parse(box.getItem(KEY)) ?? {}; } catch { /* first visit, or storage is off */ }
  const out = { ...structuredClone(base), ...s, settings: { ...base.settings, ...s.settings }, journal: { ...s.journal }, spots: { ...(s.spot && { lotw: s.spot }), ...s.spots } };
  if (!Object.hasOwn(HARDNESS, out.settings.difficulty)) out.settings.difficulty = out.settings.difficulty === 'hard' ? 'old' : 'normal';
  if (out.settings.flasher === false) out.settings.view = 'off'; delete out.settings.flasher; if (!LAKES[out.lake]) out.lake = 'lotw'; if (!LURES[out.lure]) out.lure = 'spoon'; if (out.bait !== 'off' && !TWO.includes(out.bait)) out.bait = 'shiner'; if (!FLAG.includes(out.under)) out.under = 'shiner'; out.tips = { ...out.tips };
  // Saves from the first prototype held only a best fish per species.
  if (!s.journal && s.bests) for (const [id, b] of Object.entries(s.bests)) if (SPECIES[id]) { const e = out.journal[id] = emptyEntry(), n = stars(id, b.length); e.count = 1; e.sizes[n - 1] = true; e.best = { length: b.length, weight: b.weight, time: b.time }; out.points += 100; }
  out.month = monthOf(out); delete out.bests; delete out.spot; return tidyRanks(tidyTips(tidySpear(tidySurvival(tidyThief(mend(tidyLog(tidyFry(tidyKeep(tidyGoals(out))))))))));
}
// The plainest scene to open on. The app asks for it after a start that failed. The journal, points and gear stay.
export function plainTrip(s) { Object.assign(s, { lake: base.lake, time: base.time, mode: base.mode, month: 'jan', spots: {} }); s.settings.view = base.settings.view; }
let ok = true;
export const canSave = () => ok;
export function save(s) { try { box.setItem(KEY, JSON.stringify(s)); ok = true; } catch { ok = false; /* storage is off or full: play on without it, and the log says so */ } }
