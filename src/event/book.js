import { ENTRY, FEATS, FORMATS, GEAR } from '../data/event.js';
import { CALENDAR } from '../data/event.js';
import { SPECIES } from '../data/species.js';

// EventProgressionManager: the record book, the badges and the gear you keep. It lives in
// the save beside the journal, and saves from before the event simply have none.
export function book(store) {
  const E = store.event = (store.event && typeof store.event === 'object' ? store.event : {});
  E.year ??= CALENDAR.first; E.salt ??= 1 + Math.floor(Math.random() * 1e6); E.cash ??= ENTRY.pocket; E.years ??= []; E.runs ??= []; E.feats ??= {}; E.gear ??= {}; E.wear ??= {}; E.raffles ??= []; E.met ??= false;
  E.set = { length: 'standard', level: 'normal', porter: false, crowd: 'auto', holes: 1, full: true, ...E.set }; if (!FORMATS[E.set.length]) E.set.length = 'standard'; return E;
}
// A neighbor lends you what you are short on the way in. Whatever is left of it goes back
// before any prize money, so a loan never fills your bank.
export function borrow(E) { payBack(E); E.lent = Math.max(0, ENTRY.pocket - E.cash); E.cash += E.lent; return E.cash; }
export function payBack(E) { if (E.lent) E.cash = Math.max(0, E.cash - E.lent); E.lent = 0; }
export const owns = (E, id) => !!GEAR[id]?.free || !!E.gear[id];
export function give(E, id) { if (owns(E, id)) return false; E.gear[id] = true; return true; }
// What you have in hand on this lake. Something made for one lake stays home on the others, and `wear.away`
// says what goes with you in its place.
export function worn(E, slot, lake) { const ok = id => GEAR[id]?.slot === slot && owns(E, id) && (!GEAR[id].lake || GEAR[id].lake === lake), W = E?.wear ?? {}; return [W[slot], W.away].find(ok) ?? `${slot}-plain`; }
export function putOn(E, id, lake) {
  const { slot, lake: only } = GEAR[id], W = E.wear, was = W[slot]; if (was === id) return;
  if (only) { if (was && !GEAR[was]?.lake) W.away = was; W[slot] = id; } else if (GEAR[was]?.lake && GEAR[was].lake !== lake) W.away = id; else W[slot] = id;
}

// Write one finished event in the book. Returns what was new.
export function finish(E, { year, run, rank, of, best, bestAt, prize, landed, weighed, personal }) {
  payBack(E);
  const list = run ? E.runs : E.years, before = E.years.find(y => y.year === year - 1), news = { feats: [], gear: [], cash: prize?.cash ?? 0, record: !!best && !records(E).best.some(b => b.w >= best.w) };
  const row = { year, rank: rank ?? null, of, landed, weighed, prize: prize?.name ?? null, ...(best && { species: best.species, length: best.length, w: best.w }) };
  const i = list.findIndex(y => y.year === year); i < 0 ? list.push(row) : list.splice(i, 1, row); E.cash += news.cash;
  const got = id => { if (!E.feats[id]) { E.feats[id] = year; news.feats.push(id); } }, win = id => give(E, id) && news.gear.push(id);
  got('first'); win('mitts-jaycee'); if (best) { got('board'); win('rod-red'); if (best.w > 5) got('big'); if (bestAt >= 885) got('wait'); }
  if (rank && rank <= 150) got('nice'); if (rank && rank <= 50) win('rod-blue'); if (rank && rank <= 10) { got('legend'); win('box-legend'); }
  if (rank === 1) { got('king'); win('rod-gold'); if (!run && before?.rank === 1) got('again'); }
  if (new Set(E.years.map(y => y.year)).size >= 3) win('box-event'); if (new Set([...E.years, ...E.runs].map(y => y.year)).size >= 5) got('annual'); if (personal) got('journal'); if (run && rank && rank <= 150) { got('run'); win('pail-run'); }
  return news;
}
export function records(E) {
  const all = [...E.years, ...E.runs], fish = all.filter(y => y.w), ranks = all.filter(y => y.rank).map(y => y.rank); let streak = 0, top = 0;
  for (const y of [...E.years].sort((a, b) => a.year - b.year)) { streak = y.rank === 1 ? streak + 1 : 0; top = Math.max(top, streak); }
  return { entered: all.length, finish: ranks.length ? Math.min(...ranks) : null, best: fish.sort((a, b) => b.w - a.w), weighed: all.reduce((a, y) => a + (y.weighed ?? 0), 0), prizes: all.filter(y => y.prize), wins: all.filter(y => y.rank === 1).length, streak: top };
}

// Perch Power Hour days, one row a year.
export function tidyPerch(l) {
  const n = (v, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : 0);
  return (Array.isArray(l) ? l.slice(-200) : []).filter(y => y && Number.isFinite(y.year)).map(y => ({ year: Math.round(Math.max(CALENDAR.first, n(y.year, 9999))), kept: Math.round(n(y.kept, 20)), jumbo: Math.round(n(y.jumbo, 20)), lb: n(y.lb, 99), best: n(y.best, 30), patch: !!y.patch }));
}
// For moving a journal between copies: keep only what the game knows.
export function tidy(d) {
  if (!d || typeof d !== 'object') return undefined; const n = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo), yr = v => Math.round(n(v, CALENDAR.first, 9999));
  const rows = l => (Array.isArray(l) ? l.slice(0, 500) : []).filter(y => y && Number.isFinite(y.year)).map(y => ({ year: yr(y.year), rank: Number.isFinite(y.rank) ? Math.round(n(y.rank, 1, 9999)) : null, of: Math.round(n(y.of, 0, 9999)), landed: Math.round(n(y.landed, 0, 999)), weighed: Math.round(n(y.weighed, 0, 999)), prize: typeof y.prize === 'string' ? y.prize.slice(0, 60) : null, ...(Object.hasOwn(SPECIES, y.species ?? '') && { species: y.species, length: n(y.length, 0, 99), w: n(y.w, 0, 199) }) }));
  const keys = (o, table) => Object.fromEntries(Object.keys(o ?? {}).filter(k => Object.hasOwn(table, k)).map(k => [k, table === FEATS ? yr(o[k]) : true]));
  return { year: yr(d.year), salt: Math.round(n(d.salt, 1, 1e6)), cash: Math.round(n(d.cash, 0, 1e7)), lent: Math.round(n(d.lent, 0, ENTRY.pocket)), years: rows(d.years), runs: rows(d.runs), feats: keys(d.feats, FEATS), gear: keys(d.gear, GEAR), perch: tidyPerch(d.perch), wear: Object.fromEntries(Object.entries(d.wear ?? {}).filter(([, v]) => Object.hasOwn(GEAR, v ?? ''))), met: !!d.met };
}
