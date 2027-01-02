import { LAKES } from './data/lakes.js';
import { SPECIES } from './data/species.js';
import { LADDERS, MODES, STEPS, lakeNeeds } from './data/ranks.js';

// Ranks for each fish on each lake, and for each lake. No graphics here. The page is in rankpage.js.
//
// The save holds { lake: { step, fish: { id: [n, n, n, step] } } }. The three numbers are how many you landed on
// Easygoing, Old Timer and Uff Da. A step is the best rank you got, from 0, and -1 is none yet. It only ever
// goes up, so a later change to what a rank takes can't take one away.
const NONE = -1, TOP = STEPS.length - 1, whole = v => (Number.isFinite(v) ? Math.min(1e6, Math.max(0, Math.floor(v))) : 0), step = v => (Number.isInteger(v) ? Math.min(TOP, Math.max(NONE, v)) : NONE);
const shortLake = id => LAKES[id].short ?? LAKES[id].name.replace(/^Mille Lacs Lake$/, 'Mille Lacs');
export const title = (lake, k, id) => `${shortLake(lake)} ${STEPS[k]}${id ? `: ${SPECIES[id].name}` : ''}`;

const entry = (s, lake, id) => ((s.ranks[lake] ??= { step: NONE, fish: {} }).fish[id] ??= [0, 0, 0, NONE]);
export const fishStep = (s, lake, id) => s.ranks[lake]?.fish[id]?.[3] ?? NONE;
export const lakeStep = (s, lake) => s.ranks[lake]?.step ?? NONE;
const counted = (e, mode) => (!e ? 0 : mode ? e[MODES.indexOf(mode)] : e[0] + e[1] + e[2]);
const reached = (s, lake, k) => Object.keys(LADDERS[lake]).filter(id => fishStep(s, lake, id) >= k).length;

// Give every rank this fish and this lake have earned. Returns the best new ones: { lake, step, id }, with no id for the lake's own.
function award(s, lake, id) {
  const e = entry(s, lake, id), L = s.ranks[lake], out = [], best = Math.max(NONE, ...(LADDERS[lake][id] ?? []).filter(q => counted(e, q.mode) >= q.n).map(q => q.step));
  if (best > e[3]) { e[3] = best; out.push({ lake, step: best, id }); }
  let top = NONE; for (let k = 0; k <= TOP; k++) if (reached(s, lake, k) >= lakeNeeds(lake, k)) top = k;
  if (top > L.step) { L.step = top; out.unshift({ lake, step: top }); } return out;
}
// Count one landed fish. `mode` is the difficulty. The Extravaganza has one of its own, which counts as Easygoing.
export function climb(s, lake, id, mode) { if (!LADDERS[lake]?.[id]) return []; entry(s, lake, id)[Math.max(0, MODES.indexOf(mode))]++; return award(s, lake, id); }

// The rank to go for next, and how far along it is, or null at the top.
export function nextFish(s, lake, id) { const q = LADDERS[lake][id].find(q => q.step > fishStep(s, lake, id)); return q ? { ...q, had: Math.min(q.n, counted(s.ranks[lake]?.fish[id], q.mode)) } : null; }
// The Legend, and how far along it is. Its fish count from the first one you land
export function topFish(s, lake, id) { const q = LADDERS[lake][id].at(-1); return { ...q, had: Math.min(q.n, counted(s.ranks[lake]?.fish[id], q.mode)) }; }
export function nextLake(s, lake) { const k = lakeStep(s, lake) + 1, n = k <= TOP && lakeNeeds(lake, k); return n ? { step: k, n, had: Math.min(n, reached(s, lake, k)) } : null; }
export const legends = (s, lake) => reached(s, lake, TOP);
// The best rank you hold for one fish, over every lake, and on how many lakes you hold one.
export function bestOf(s, id) { const l = Object.keys(LADDERS).map(lake => ({ lake, step: fishStep(s, lake, id) })).filter(q => q.step > NONE).sort((a, b) => b.step - a.step); return l.length ? { ...l[0], lakes: l.length } : null; }

// A save from before the ranks starts with the fish its log and journal show. Nobody wrote down the difficulty
// then, so those fish count where any difficulty does.
export function tidyRanks(s) {
  const had = s.ranks && typeof s.ranks === 'object' ? s.ranks : null; s.ranks = {};
  if (had) for (const lake in LADDERS) { const L = Object.hasOwn(had, lake) && had[lake]; if (!L || typeof L !== 'object') continue; s.ranks[lake] = { step: step(L.step), fish: {} }; for (const id in LADDERS[lake]) { const e = L.fish && Object.hasOwn(L.fish, id) && L.fish[id]; if (Array.isArray(e)) s.ranks[lake].fish[id] = [whole(e[0]), whole(e[1]), whole(e[2]), step(e[3])]; } }
  else {
    const add = (lake, id, n = 1) => { if (LADDERS[lake]?.[id]) entry(s, lake, id)[0] += n; };
    for (const p of s.log?.pages ?? []) { for (const f of p.fish) add(f.lake, f.id); for (const [lake, m] of Object.entries(p.more ?? {})) add(lake, m.best[0]); }
    for (const [id, e] of Object.entries(s.journal ?? {})) if (e.best?.lake && !s.ranks[e.best.lake]?.fish[id]) add(e.best.lake, id);
  }
  for (const lake in s.ranks) for (const id in s.ranks[lake].fish) award(s, lake, id); return s;
}
