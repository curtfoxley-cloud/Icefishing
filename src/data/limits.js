import { LAKES } from './lakes.js';
import { SPECIES } from './species.js';

// What you may keep in winter, lake by lake. From the Minnesota DNR's 2026 rules:
// the statewide book, the special rules for single waters, and the border water rules.
//
// Each rule covers one or more species that share a limit.
// of      the species, and `as` is what the group is called
// n       how many you may have
// most    a smaller cap on one species inside the group
// back    [low, high]: fish this long, in inches, go back
// over    [length, count]: only this many longer than this
// min     shorter fish go back
// slot    [low, high]: fish between these may stay. Longer ones go back, up to the `over` length
// shut    why none may be kept
// A lake lists only what differs from the statewide rules.
const SHUT = { of: ['muskie'], as: 'muskie', shut: 'Season closed. It goes back' };
const STATE = [
  { of: ['walleye', 'sauger'], as: 'walleye and sauger', n: 6, over: [20, 1, 'walleye'] },
  { of: ['pike'], as: 'pike', n: 10, back: [22, 26], over: [26, 2] },            // north-central zone
  { of: ['bass'], as: 'largemouth bass', n: 6 }, { of: ['smallmouth'], as: 'smallmouth bass', shut: 'Catch and release in winter' },
  { of: ['crappie'], as: 'crappie', n: 10 }, { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 20 }, { of: ['rockbass'], as: 'rock bass', n: 30 },
  { of: ['perch'], as: 'perch', n: 20 }, { of: ['eelpout'], as: 'eelpout', n: 4 }, { of: ['whitefish'], as: 'whitefish', n: 15 }, { of: ['tullibee'], as: 'tullibee', n: 15 },
  SHUT, { of: ['sturgeon'], as: 'sturgeon', shut: 'Catch and release in winter' },
  { of: ['ruffe', 'goby'], as: 'invaders', shut: 'Invasive. Turn it in to the DNR', turnIn: true }
];
const BASS_NE = { of: ['bass', 'smallmouth'], as: 'bass', n: 6 }, PIKE_NE = { of: ['pike'], as: 'pike', n: 2, back: [30, 40], over: [40, 1] }, PIKE_3 = { ...PIKE_NE, n: 3 };
const HERE = {
  lotw: [{ of: ['walleye', 'sauger'], as: 'walleye and sauger', n: 6, most: { walleye: 4 }, back: [19.5, 28], over: [28, 1, 'walleye'] }, PIKE_3, BASS_NE],
  red: [{ of: ['walleye'], as: 'walleye', n: 4, over: [17, 1] }, PIKE_3],
  leech: [{ of: ['walleye'], as: 'walleye', n: 4, over: [20, 1] }, { of: ['crappie'], as: 'crappie', n: 5 }, { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 5 }],
  vermilion: [{ of: ['walleye'], as: 'walleye', n: 4, back: [20, 26], over: [26, 1] }, PIKE_NE, BASS_NE],
  gull: [PIKE_NE],
  rice: [PIKE_NE, BASS_NE, { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 5 }],
  // Keep walleye from 13 to 17 inches, and one over 26.
  fish: [{ of: ['walleye'], as: 'walleye', n: 3, min: 13, slot: [13, 17], over: [26, 1] }, PIKE_NE, BASS_NE, { of: ['crappie'], as: 'crappie', n: 5 }, { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 5 }],
  pike: [PIKE_NE, BASS_NE],
  minnetonka: [],
  // Mille Lacs sets its own rules each season. These run from December 1, 2026 to February 28, 2027.
  millelacs: [{ of: ['walleye'], as: 'walleye', n: 2, min: 17, over: [20, 1] }, { of: ['pike'], as: 'pike', n: 5, back: [30, 99] }, { of: ['perch'], as: 'perch', n: 10 }, { of: ['eelpout'], as: 'eelpout', shut: 'Catch and release only on Mille Lacs' }, { of: ['tullibee'], as: 'tullibee', n: 5 }, { of: ['bass'], as: 'largemouth bass', n: 3 }],
  winnie: [{ of: ['walleye', 'sauger'], as: 'walleye and sauger', n: 6, back: [18, 23], over: [23, 1, 'walleye'] }, { of: ['bluegill', 'pumpkinseed'], as: 'sunfish', n: 5 }],
  // The harbor is border water, shared with Wisconsin. The big lake has its own trout and salmon rules.
  superior: [
    { of: ['laketrout'], as: 'lake trout', n: 3 }, { of: ['coho', 'chinook'], as: 'salmon', n: 5, min: 10 }, { of: ['walleye'], as: 'walleye', n: 2, min: 15 }, { of: ['pike'], as: 'pike', n: 2 },
    { of: ['steelhead', 'browntrout'], as: 'trout', n: 5, most: { steelhead: 3 }, min: { steelhead: 16, browntrout: 10 }, over: [16, 1, 'browntrout'] },
    { of: ['smallmouth', 'bass'], as: 'bass', n: 5, min: 14 }, { of: ['perch'], as: 'perch', n: 25 }, { of: ['crappie'], as: 'crappie', n: 25 }, { of: ['rockbass'], as: 'rock bass', n: 25 }
  ]
};
// Where a lake has no sauger, the shared walleye and sauger limit is just a walleye limit.
export function ruleFor(lake, id) { const r = [...(HERE[lake] ?? []), ...STATE].find(r => r.of.includes(id)); return r?.of.includes('sauger') && !LAKES[lake].fish.sauger ? { ...r, as: 'walleye' } : r; }

const quarter = n => Math.round(n * 4) / 4, plural = id => SPECIES[id].name.replace(/^(Yellow|Northern|Lake(?= W)|Largemouth|Common) /, '').toLowerCase();
const about = (r, id) => !r.over?.[2] || r.over[2] === id;
// May this fish go in the pail? `pail` holds { id, length } for every fish kept today.
export function judge(lake, fish, pail) {
  const id = fish.species, r = ruleFor(lake, id), len = quarter(fish.length), one = plural(id);
  if (!r) return { ok: true, why: 'No limit on these' };
  if (r.shut) return { ok: false, why: r.shut, turnIn: r.turnIn };
  if (fish.wild) return { ok: false, why: 'Wild, not stocked. It goes back' };
  const min = r.min?.[id] ?? (typeof r.min === 'number' ? r.min : 0), group = pail.filter(f => r.of.includes(f.id)), same = group.filter(f => f.id === id);
  if (len < min) return { ok: false, why: `Under ${min} inches. It goes back` };
  if (r.back && about(r, id) && len >= r.back[0] && len <= r.back[1]) return { ok: false, why: r.back[1] > 90 ? `${r.back[0]} inches and up goes back here` : `${r.back[0]} to ${r.back[1]} inches goes back here` };
  if (r.slot && len > r.slot[1] && len <= r.over[0]) return { ok: false, why: `Over ${r.slot[1]}, up to ${r.over[0]} inches goes back` };
  if (group.length >= r.n) return { ok: false, why: `Full limit: ${r.n} ${r.as}` };
  if (r.most?.[id] && same.length >= r.most[id]) return { ok: false, why: `Full limit: ${r.most[id]} ${one}` };
  if (r.over && about(r, id) && len > r.over[0] && group.filter(f => about(r, f.id) && quarter(f.length) > r.over[0]).length >= r.over[1]) return { ok: false, why: `You have your ${r.over[1]} over ${r.over[0]} inches` };
  return { ok: true, why: r.most?.[id] ? `${same.length} of ${r.most[id]} ${one} kept` : `${group.length} of ${r.n} ${r.as} kept` };
}
// One line of rules for the lake map: the fish people come for.
export function headline(lake) {
  const r = ruleFor(lake, lake === 'superior' ? 'laketrout' : 'walleye'), id = r.of[0]; if (lake === 'superior') return 'You may keep 3 lake trout, 5 salmon and 2 walleye.';
  return `You may keep ${r.n} ${r.as}${r.most ? `, but only ${r.most[id]} can be ${plural(id)}` : ''}. ${r.back ? `Walleye from ${r.back[0]} to ${r.back[1]} inches go back. ` : ''}${r.min && !r.slot && !r.back ? `They must be ${r.min} inches or longer. ` : ''}${r.slot ? `Keep them from ${r.slot[0]} to ${r.slot[1]} inches. ` : ''}Only ${r.over[1]} can be over ${r.over[0]} inches.`;
}
export const tally = pail => Object.entries(pail.reduce((o, f) => { const k = plural(f.id); o[k] = (o[k] ?? 0) + 1; return o; }, {})).map(([k, n]) => `${n} ${k}`).join(', ');
