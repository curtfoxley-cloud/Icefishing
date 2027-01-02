import { clamp } from './rng.js';

// How a hooked fish fights. Each fish draws one mood, and every run it makes is its own roll on top.
// So two walleye of one size don't fight the same fight.
//   len, gap   how long its runs last, and how long it rests between them, times what is usual for its kind
//   hard       how hard it pulls in a run.   rest: how hard it pulls between runs
//   more       how likely it is to run again right behind a run
//   odds       how often a fish of each style draws it. The styles are in data/species.js
// A sleeper comes up easy, and then wakes up somewhere on the way.
export const MOODS = {
  steady: { len: 1, gap: 1, hard: 1, rest: 1, more: 1, odds: { bulldog: 3, runner: 3, anchor: 3, flutter: 3 } },
  sprinter: { len: 1.4, gap: 1.3, hard: 1.04, rest: 0.9, more: 0.5, odds: { bulldog: 1, runner: 4, anchor: 1, flutter: 1 } },
  scrapper: { len: 0.6, gap: 0.6, hard: 0.96, rest: 1, more: 1.7, odds: { bulldog: 3, runner: 2, anchor: 1, flutter: 4 } },
  sulker: { len: 1.05, gap: 1.6, hard: 1.02, rest: 1.25, more: 0.7, odds: { bulldog: 2, runner: 1, anchor: 4, flutter: 1 } },
  sleeper: { len: 1, gap: 0.85, hard: 1, rest: 1, more: 1.2, odds: { bulldog: 2, runner: 2, anchor: 2, flutter: 1 } }
};
export function drawMood(style, rng) {
  const all = Object.entries(MOODS); let q = rng.next() * all.reduce((a, [, m]) => a + m.odds[style], 0);
  for (const [id, m] of all) if ((q -= m.odds[style]) < 0) return id;
  return 'steady';
}
// A length of time that is usually near 1 and now and then a half or a double
export const uneven = rng => clamp(Math.exp(rng.normal() * 0.38), 0.45, 2.1) * 0.94;
// One run: how hard it is, and whether it starts hard and fades, builds up, or holds even
export const drawRun = rng => ({ kick: rng.range(0.84, 1.1), slope: rng.range(-0.16, 0.16) });
export const runPull = (run, done) => run.kick * (1 + run.slope * (clamp(done) * 2 - 1));
