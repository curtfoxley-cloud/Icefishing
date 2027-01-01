import { LAKES, fishAt } from './lakes.js';
import { SPECIES } from './species.js';

// What you may keep in winter, lake by lake. This is the only place that decides it. The catch card,
// the day's record, the fish fry, both events and the rules page all ask `judge` or read `sheet`.
//
// Checked December 26, 2026 against the Minnesota DNR's 2026 book (March 2026 to February 2027),
// its winter notices for Upper Red (November 9) and Mille Lacs (November 23), and Minnesota Rules
// 6266 for the Duluth harbor. Vermilion, Winnibigoshish and Wild Rice were read from Minnesota Rules
// 6264 and the 2025 list, and the Mille Lacs pike, bass, tullibee and eelpout rules from pages that
// quote the DNR. Check it all again each March and each December.
//
// The book has one whitefish limit and does not name round whitefish, so both kinds share it here.
//
// Each rule covers one or more species that share a limit.
// of      the species, and `as` is what the group is called
// n       how many you may keep in a day
// most    a smaller cap on one species inside the group
// back    [low, high]: fish this long, in inches, go back. Both ends count
// over    [length, count, species]: only this many longer than this
// min     shorter fish go back        above   fish this long or shorter go back
// max     longer fish go back
// slot    [low, high]: fish between these may stay. Longer ones go back, up to the `over` length
// till    [month, day] the season ends, and `after` is what happens then, if it is not simply closed
// shut    why none may be kept        act     'turnin' when it may not go back either
// zone    { name, lakes }: the limit covers fish kept on any of these lakes
// A lake lists only what differs from the statewide rules.
//
// What counts toward a limit. A statewide limit counts every fish you kept today. A lake's own limit
// counts the fish you kept on that lake, and a pike zone's limit the pike you kept in that zone. The 2026
// book says zone limits "apply to where the fish was harvested, not where it is possessed" (page 32).
// Minnesota Rules 6262.0100 also bars having more than a lake's limit with you while you fish it. In the
// game the pail is sold before you reach another lake, so nothing from the last lake is with you.
export const CHECKED = 'December 2026';
const END = [2, 28];                                             // the inland season
const FREE = 'Catch and release until the opener';            // Minnesota Rules 6262.0200, for bass
const SHUT = { of: ['muskie'], as: 'muskie', shut: 'Season closed' };
const NORTHEAST = { name: 'Northeast pike zone', lakes: ['vermilion', 'rice', 'fish', 'pike'] }, CENTRAL = { name: 'North-central pike zone', lakes: ['leech', 'winnie', 'minnetonka'] };
const PIKE_NC = { of: ['pike'], as: 'pike', n: 10, back: [22, 26], over: [26, 2], till: END, zone: CENTRAL };
const STATE = [
  { of: ['walleye', 'sauger'], as: 'walleye and sauger', n: 6, over: [20, 1, 'walleye'], till: END },
  PIKE_NC,                                                       // the zone that most of these lakes are in
  { of: ['bass'], as: 'largemouth bass', n: 6, till: END, after: FREE }, { of: ['smallmouth'], as: 'smallmouth bass', shut: 'Catch and release in winter' },
  { of: ['crappie'], as: 'crappie', n: 10 }, { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 20 }, { of: ['rockbass'], as: 'rock bass', n: 30 },
  { of: ['perch'], as: 'perch', n: 20 }, { of: ['eelpout'], as: 'eelpout', n: 4 }, { of: ['whitefish', 'roundwhite'], as: 'whitefish', n: 15 }, { of: ['tullibee'], as: 'tullibee', n: 15 }, { of: ['bullhead'], as: 'bullhead', n: 100 },
  SHUT, { of: ['sturgeon'], as: 'sturgeon', shut: 'Catch and release in winter' },
  { of: ['ruffe', 'goby'], as: 'ruffe and goby', shut: 'Invasive. Turn it in to the DNR', act: 'turnin' }
];
// What you may keep in a day across the whole state, whatever each lake allows. Pike have no statewide
// size rule, and the bass limit covers both kinds.
const WHOLE = [...STATE.filter(r => !r.shut && !['pike', 'bass'].includes(r.of[0])), { of: ['pike'], as: 'pike', n: 10 }, { of: ['bass', 'smallmouth'], as: 'bass', n: 6 }];
const BASS_NE = { of: ['bass', 'smallmouth'], as: 'bass', n: 6, till: END, after: FREE }, PIKE_2 = { of: ['pike'], as: 'pike', n: 2, back: [30, 40], over: [40, 1], till: END }, PIKE_3 = { ...PIKE_2, n: 3 }, PIKE_NE = { ...PIKE_2, zone: NORTHEAST };
const CRAPPIE_5 = { of: ['crappie'], as: 'crappie', n: 5 }, SUNFISH_5 = { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 5 };
// The big lake has its own trout and salmon rules. What it does not list follows the inland rules.
const SUPERIOR = [
  { of: ['laketrout'], as: 'lake trout', n: 3 }, { of: ['coho', 'chinook'], as: 'salmon', n: 5, min: 10 }, { of: ['walleye'], as: 'walleye', n: 2, min: 15, till: [3, 1] }, { of: ['pike'], as: 'pike', n: 2, till: [3, 1] },
  { of: ['brooktrout'], as: 'brook trout', shut: 'Season closed' },  // it opens in April. Minnesota Rules 6262.0300
  { of: ['steelhead', 'browntrout'], as: 'trout', n: 5, most: { steelhead: 3 }, min: { steelhead: 16, browntrout: 10 }, over: [16, 1, 'browntrout'] }
];
const HERE = {
  // The lake stays open for walleye until April 14, and for pike and bass all year.
  lotw: [{ of: ['walleye', 'sauger'], as: 'walleye and sauger', n: 6, most: { walleye: 4 }, back: [19.5, 28], over: [28, 1, 'walleye'], till: [4, 14] }, { ...PIKE_3, till: null }, { ...BASS_NE, till: null }],
  red: [{ of: ['walleye'], as: 'walleye', n: 4, over: [17, 1], till: END }, PIKE_3],
  leech: [{ of: ['walleye'], as: 'walleye', n: 4, over: [20, 1], till: END }, CRAPPIE_5, SUNFISH_5],
  vermilion: [{ of: ['walleye'], as: 'walleye', n: 4, back: [20, 26], over: [26, 1], till: END }, PIKE_NE, BASS_NE],
  gull: [PIKE_2],                                                // its own rule, the same as the northeast's
  rice: [PIKE_NE, BASS_NE, CRAPPIE_5, SUNFISH_5],                // the book calls it Wild Rice Reservoir
  // Keep walleye from 13 to 17 inches, and one over 26.
  fish: [{ of: ['walleye'], as: 'walleye', n: 3, min: 13, slot: [13, 17], over: [26, 1], till: END }, PIKE_NE, BASS_NE, CRAPPIE_5, SUNFISH_5],
  pike: [PIKE_NE, BASS_NE],
  minnetonka: [],
  // Mille Lacs sets its own rules each season. These run from December 1, 2026 to February 28, 2027.
  millelacs: [{ of: ['walleye'], as: 'walleye', n: 2, above: 17, over: [20, 1], till: END }, { of: ['pike'], as: 'pike', n: 5, max: 30, till: [3, 31] }, { of: ['perch'], as: 'perch', n: 10 }, { of: ['eelpout'], as: 'eelpout', shut: 'Catch and release only' }, { of: ['tullibee'], as: 'tullibee', n: 5 }, { of: ['bass'], as: 'largemouth bass', n: 3, back: [17, 99], till: END }],
  winnie: [{ of: ['walleye', 'sauger'], as: 'walleye and sauger', n: 6, back: [18, 23], over: [23, 1, 'walleye'], till: END }, SUNFISH_5],
  superior: [...SUPERIOR, BASS_NE],
  // Inside the canal is border water, shared with Wisconsin.
  harbor: [...SUPERIOR, { of: ['smallmouth', 'bass'], as: 'bass', n: 5, min: 14, till: [3, 1] }, { of: ['perch'], as: 'perch', n: 25 }, { of: ['crappie'], as: 'crappie', n: 25 }, { of: ['rockbass'], as: 'rock bass', n: 25 }]
};
const water = place => LAKES[place === 'harbor' ? 'superior' : place], lives = Object.fromEntries([...Object.keys(LAKES), 'harbor'].map(p => [p, fishAt(water(p).fish, p === 'harbor')]));
// Whose rules hold at a spot: the lake's, or the harbor's.
export const placeOf = (lake, spot) => (LAKES[lake].spots.find(s => s.id === spot)?.inside ? 'harbor' : lake);
// Where a lake has no sauger, the shared walleye and sauger limit is just a walleye limit.
export function ruleFor(place, id) { const r = [...(HERE[place] ?? []), ...STATE].find(r => r.of.includes(id)); return r?.of.includes('sauger') && !lives[place].sauger ? { ...r, as: 'walleye' } : r; }

const quarter = n => Math.round(n * 4) / 4, plural = id => SPECIES[id].name.replace(/^(Yellow|Northern|Lake(?= W)|Largemouth|Common) /, '').toLowerCase();
const about = (r, id) => !r.over?.[2] || r.over[2] === id, minOf = (r, id) => r.min?.[id] ?? (typeof r.min === 'number' ? r.min : 0);
// A winter runs over New Year's, so December comes before January here.
const order = m => (m > 6 ? m - 12 : m), ended = (r, [m, d]) => !!r.till && (order(m) > r.till[0] || (m === r.till[0] && d > r.till[1]));
export const WINTER = [1, 15];                                   // when nobody says. months.js has the date of each month
export const isShut = (place, id, when = WINTER) => { const r = ruleFor(place, id); return !!r && (!!r.shut || ended(r, when)); };
// The fish in `group` that count toward a rule at a place. Fish with no lake on them were kept right here.
const own = (r, place) => !!HERE[place]?.some(q => q.of.includes(r.of[0]));
const counted = (r, place, group) => { const here = place === 'harbor' ? 'superior' : place; return r.zone ? group.filter(f => !f.lake || r.zone.lakes.includes(f.lake)) : own(r, place) ? group.filter(f => !f.lake || f.lake === here) : group; };
// What becomes of this fish: `act` is 'keep', 'release' or 'turnin', and `why` says so in plain words.
// `kept` holds { id, length, lake } for every fish kept today, on any lake. Lengths go to the quarter inch,
// the same as the card shows them.
export function judge(place, fish, kept, when = WINTER) {
  const id = fish.species, r = ruleFor(place, id), len = quarter(fish.length), one = plural(id), no = (why, act = 'release') => ({ act, ok: false, why }), back = why => no(`${why}. It goes back`);
  if (!r) return { act: 'keep', ok: true, why: 'No limit on these' };
  if (r.act) return no(r.shut, r.act);
  if (r.shut) return back(r.shut);
  if (ended(r, when)) return back(r.after ?? 'Season closed');
  if (fish.wild) return back('Wild, not stocked');
  const min = minOf(r, id), group = counted(r, place, kept.filter(f => r.of.includes(f.id))), same = group.filter(f => f.id === id), at = r.zone === NORTHEAST ? ' in this pike zone' : own(r, place) && !r.zone ? ' on this lake' : '';
  if (len < min) return back(`Too short. You can keep them from ${min} inches`);
  if (r.above && len <= r.above) return back(`Too short. It must be over ${r.above} inches`);
  if (r.max && len > r.max) return back(`Too long. You can keep them up to ${r.max} inches`);
  if (r.back && about(r, id) && len >= r.back[0] && len <= r.back[1]) return no(r.back[1] > 90 ? `Too long. ${r.back[0]} inches and up goes back` : `Protected size. ${r.back[0]} to ${r.back[1]} inches goes back`);
  if (r.slot && len > r.slot[1] && len <= r.over[0]) return no(`Protected size. Over ${r.slot[1]}, up to ${r.over[0]} inches goes back`);
  if (group.length >= r.n) return back(`Daily limit reached: ${r.n} ${r.as}${at}`);
  if (r.most?.[id] && same.length >= r.most[id]) return back(`Daily limit reached: ${r.most[id]} ${one}${at}`);
  if (r.over && about(r, id) && len > r.over[0] && group.filter(f => about(r, f.id) && quarter(f.length) > r.over[0]).length >= r.over[1]) return back(`You already kept ${r.over[1]} over ${r.over[0]} inches${at} today`);
  // The border limits on the harbor can be higher than the state's, and they come first there.
  const t = WHOLE.find(t => t.of.includes(id)), all = t && r.n <= t.n ? kept.filter(f => t.of.includes(f.id)) : null;
  if (all && all.length >= t.n) return back(`Daily limit reached: ${t.n} ${t.as} statewide`);
  if (all && t.over && about(t, id) && len > t.over[0] && all.filter(f => about(t, f.id) && quarter(f.length) > t.over[0]).length >= t.over[1]) return back(`You already kept ${t.over[1]} over ${t.over[0]} inches today`);
  if (all && t.n - all.length < r.n - group.length) return { act: 'keep', ok: true, why: `${all.length} of ${t.n} ${t.as} kept today, statewide` };
  return { act: 'keep', ok: true, why: r.most?.[id] ? `${same.length} of ${r.most[id]} ${one} kept${at} today` : `${group.length} of ${r.n} ${r.as} kept${at} today` };
}
const list = l => l.join(', ').replace(/, (?=[^,]*$)/, ' and '), cap = s => s[0].toUpperCase() + s.slice(1);
const MONTH = ['January', 'February', 'March', 'April'];
// The rules for a place in words, one entry for each kind of fish that lives there, straight from the
// table that `judge` reads. { name, of, lines, n, had }: `had` is how many of the `n` you kept today.
export function sheet(place, kept = [], when = WINTER) {
  const rows = new Map(), free = [];
  for (const id of Object.keys(lives[place])) { const r = ruleFor(place, id); if (!r) free.push(id); else if (!rows.has(r.of)) rows.set(r.of, r); }
  const out = [...rows.values()].map(r => {
    const here = r.of.filter(id => lives[place][id]), closed = r.shut ?? (ended(r, when) ? r.after ?? 'Season closed' : null), only = id => (here.length > 1 ? `${cap(plural(id))}: ` : ''), big = r.over && (r.over[2] ? only(r.over[2]) : '');
    const name = cap(here.length > 1 || r.as === 'largemouth bass' ? r.as : plural(here[0])); if (closed) return { name, of: here, lines: [closed], n: 0, had: 0 };
    const lines = [`${r.n} a day${r.zone === NORTHEAST ? ', from all the lakes in the northeast pike zone' : ''}${here.length > 1 ? `, counting ${list(here.map(id => (id === 'bass' ? 'largemouth' : plural(id))))} together` : ''}`];
    for (const id of here) { if (r.most?.[id]) lines.push(`No more than ${r.most[id]} ${plural(id)}`); if (typeof r.min === 'object' && r.min[id]) lines.push(`${only(id)}${r.min[id]} inches or longer`); if (SPECIES[id].clipped) lines.push(`${only(id)}only stocked fish, with a clipped fin`); }
    if (r.slot) lines.push(`Keep them from ${r.slot[0]} to ${r.slot[1]} inches`); else if (typeof r.min === 'number') lines.push(`${r.min} inches or longer`);
    if (r.above) lines.push(`Must be over ${r.above} inches`); if (r.max) lines.push(`Must be ${r.max} inches or shorter`);
    if (r.back) lines.push(r.back[1] > 90 ? `${r.back[0]} inches and up goes back` : `${big}${r.back[0]} to ${r.back[1]} inches goes back`);
    if (r.over) lines.push(`${r.slot ? 'Or' : `${big}no more than`} ${r.over[1]} over ${r.over[0]} inches`);
    if (r.till) lines.push(`Season ends ${MONTH[r.till[0] - 1]} ${r.till[1]}`);
    return { name, of: here, lines: lines.map(cap), n: r.n, had: counted(r, place, kept.filter(f => r.of.includes(f.id))).length };
  });
  if (free.length) out.push({ name: cap(list(free.map(plural))), of: free, lines: ['No limit'], n: 0, had: 0 });
  return out;
}
// Where a day stands, limit by limit: statewide first, then the pike zones, then each lake you kept
// fish on. Statewide limits count every fish. A lake's own limit counts only the fish kept there, so the
// lakes add up to the statewide number. `left` is the smaller of what the lake and the state still allow.
// [{ who, rows: [{ name, had, n, left, but }] }]: `who` is '' for statewide, and `but` is a tighter cap in words.
export function standing(kept) {
  const all = r => kept.filter(f => r.of.includes(f.id)), bigs = (r, group) => group.filter(f => about(r, f.id) && quarter(f.length) > r.over[0]).length;
  const count = (rules, own) => rules.filter(r => !r.shut).map(r => {
    const group = counted(r, own ?? '', all(r)), t = WHOLE.find(t => t.of.includes(r.of[0])), past = t && t !== r && r.n <= t.n ? t : null, left = Math.max(0, Math.min(r.n - group.length, past ? past.n - all(past).length : 99));
    const caps = Object.entries(r.most ?? {}).map(([id, m]) => [id, Math.max(0, m - group.filter(f => f.id === id).length)]).filter(([, m]) => m < left), big = r.over && bigs(r, group) >= r.over[1] ? r.over[0] : past?.over && bigs(past, all(past)) >= past.over[1] ? past.over[0] : 0;
    return { name: cap(r.as), had: group.length, n: r.n, left, but: left ? [...caps.map(([id, m]) => (m ? `at most ${m} ${plural(id)}` : `no ${plural(id)}`)), big && `none over ${big} inches`].filter(Boolean).join(', ') : '' };
  }).filter(r => r.had);
  const lakes = [...new Set(kept.map(f => f.lake).filter(Boolean))].reverse();
  return [{ who: '', rows: count(WHOLE) }, { who: NORTHEAST.name, rows: count([PIKE_NE]) }, { who: CENTRAL.name, rows: count([PIKE_NC]).filter(r => r.but) },
    ...lakes.map(l => ({ who: LAKES[l].name, rows: count((HERE[l] ?? []).filter(r => !r.zone), l) }))].filter(g => g.rows.length);
}
// One line of rules for the lake map: the fish people come for.
export function headline(lake, when = WINTER, spots = LAKES[lake].spots) {
  if (spots.every(s => s.inside)) return `Only the harbor is open. You may keep 5 salmon, 5 trout${isShut('harbor', 'walleye', when) ? '' : ' and 2 walleye'}.`;
  // After February most lakes are closed for walleye, so the line is about what is left
  if (isShut(lake, 'walleye', when)) {
    const open = (lake === 'superior' ? ['laketrout', 'coho'] : ['perch', 'crappie', 'bluegill']).filter(id => lives[lake][id] && !isShut(lake, id, when)).map(id => ruleFor(lake, id)); return `Walleye are closed. You may keep ${list(open.map(r => `${r.n} ${r.as}`))}.`;
  }
  const r = ruleFor(lake, lake === 'superior' ? 'laketrout' : 'walleye'), id = r.of[0]; if (lake === 'superior') return 'You may keep 3 lake trout and 5 salmon, and 2 walleye in the harbor.';
  return `You may keep ${r.n} ${r.as}${r.most ? `, but only ${r.most[id]} can be ${plural(id)}` : ''}. ${r.back ? `Walleye from ${r.back[0]} to ${r.back[1]} inches go back. ` : ''}${r.above ? `They must be over ${r.above} inches. ` : ''}${r.slot ? `Keep them from ${r.slot[0]} to ${r.slot[1]} inches. ` : ''}Only ${r.over[1]} can be over ${r.over[0]} inches.`;
}
export const tally = pail => Object.entries(pail.reduce((o, f) => { const k = plural(f.id); o[k] = (o[k] ?? 0) + 1; return o; }, {})).map(([k, n]) => `${n} ${k}`).join(', ');
