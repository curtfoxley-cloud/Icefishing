import { BAITS } from './bait.js';
import { clamp } from '../sim/rng.js';

// What goes on the end of the line.
//
// taste   how much each fish wants it: 1 is usual, 2 is twice as eager, missing means 1
// call    how far away fish notice it
// sink    how fast it falls on a slack line
// own     the bait it comes with, if any. takes: what else you can put on it
// pops    loud enough that hard pops call a pike in. See `callIn` in sim/fishSim.js
// pounds  big enough that pounding the bottom calls an eelpout in, after dark
// small   a pike can bite it clean off. See thief.js
// hint    44 letters at most, or it runs under the contest's buttons
// icon    a small side view for the tackle row, drawn in a 40 by 40 box
// extra   not in the box at the start. You buy it or earn it. See src/box.js
//
// The five extras are real ice lures. Their tastes are a game's numbers, and they follow these. Tungsten: FishUSA,
// "Tungsten vs. lead for ice fishing", it drops fast and stays small, and suits deep panfish. Dropper: Bass Pro 1Source
// 4127, a short chain hangs a small bait under a spoon for fish that won't hit the spoon. Tube: Ontario Out of Doors,
// "Lake trout tube tricks". Blade: FishUSA, "Blade baits for cold water", smallmouth and walleye. Lipless crankbait:
// Outdoor Canada on lipless cranks in winter, perch, walleye, pike, lake trout and eelpout, and loud from far off.
// Each one trades some fish for others, so none of them catches more than the first five do.
export const LURES = {
  spoon: {
    own: null, takes: ['head', 'waxworm', 'euro', 'cut', 'hotdog', 'crawler', 'grub'],
    name: 'Gold spoon', hint: 'Does a bit of everything', pops: true, pounds: true, call: 1, sink: 1, taste: {},
    icon: '<path d="M20 5c6 6 7 17 0 26c-7-9-6-20 0-26Z" fill="#e8b23c"/><path d="M20 31v3a3 3 0 1 1-4-2" fill="none" stroke="#dfe7ee" stroke-width="1.8"/>'
  },
  rattle: {
    own: null, takes: ['head', 'euro', 'cut', 'hotdog'],
    name: 'Rattle spoon', hint: 'Loud. Calls walleye and pike. Spooks panfish', pops: true, pounds: true, call: 1.3, sink: 1.15,
    taste: { brooktrout: 1, whitesucker: 0.15, roundwhite: 0.1, bullhead: 0.3, bass: 1, goby: 0.4, ruffe: 0.3, chinook: 1.2, browntrout: 0.9, steelhead: 0.8, walleye: 1.35, sauger: 1.1, pike: 1.3, laketrout: 1.2, eelpout: 1.1, perch: 0.7, whitefish: 0.4, crappie: 0.4, bluegill: 0.2, pumpkinseed: 0.2, rockbass: 0.6, smallmouth: 0.8, muskie: 1.3, bowfin: 1, carp: 0.2, tullibee: 0.5, sturgeon: 0.4, drum: 0.7, goldeye: 1.0, quillback: 0.1 },
    icon: '<rect x="15" y="5" width="10" height="25" rx="4" fill="#ff6a2b"/><path d="M15 13h10M15 21h10" stroke="#122233" stroke-width="2.4"/><path d="M20 30v4a3 3 0 1 1-4-2" fill="none" stroke="#dfe7ee" stroke-width="1.8"/><path d="M9 12q-3 6 0 12M31 12q3 6 0 12" fill="none" stroke="#dfe7ee" stroke-width="1.6"/>'
  },
  minnow: {
    own: 'fathead', takes: ['fathead', 'shiner', 'head', 'leech', 'cut', 'hotdog', 'crawler', 'spawn'],
    name: 'Bright jig', hint: 'Real food. Sauger, eelpout and bass', pounds: true, call: 0.8, sink: 0.9,
    taste: { brooktrout: 1, whitesucker: 0.7, roundwhite: 0.5, bullhead: 0.9, goby: 0.9, ruffe: 0.7, chinook: 0.6, browntrout: 1.2, steelhead: 0.6, sauger: 1.5, eelpout: 1.7, bass: 1.3, walleye: 1.2, whitefish: 1.1, pike: 0.9, coho: 0.6, crappie: 0.9, bluegill: 0.3, pumpkinseed: 0.3, rockbass: 1.2, smallmouth: 1.4, muskie: 0.7, bowfin: 1.5, carp: 0.7, tullibee: 0.9, sturgeon: 1.6, drum: 1.5, goldeye: 0.8, quillback: 0.5 },
    icon: '<circle cx="12" cy="13" r="6" fill="#9be04a"/><path d="M12 19q0 10 9 8" fill="none" stroke="#dfe7ee" stroke-width="1.8"/><path d="M14 22c7-6 14-4 18 0l4-4v9l-4-4c-5 5-12 5-18-1Z" fill="#b9c9d6"/>'
  },
  waxie: {
    own: 'waxworm', takes: ['waxworm', 'euro', 'leech', 'head', 'crawler', 'plastic', 'grub', 'spawn'],
    name: 'Tiny jig', hint: 'Small bite. Perch, panfish and whitefish', small: true, call: 0.7, sink: 0.75,
    taste: { brooktrout: 0.9, whitesucker: 1.4, roundwhite: 1.8, bullhead: 0.8, goby: 1.5, ruffe: 1.8, chinook: 0.05, browntrout: 0.5, steelhead: 0.7, bluegill: 2.1, pumpkinseed: 2.0, rockbass: 1.2, smallmouth: 0.5, muskie: 0.05, bowfin: 0.4, carp: 1.3, tullibee: 1.7, sturgeon: 0.9, drum: 0.8, goldeye: 1.5, quillback: 1.5, crappie: 1.8, perch: 1.6, whitefish: 1.8, bass: 0.5, walleye: 0.3, sauger: 0.35, eelpout: 0.3, coho: 0.2, laketrout: 0.1, pike: 0.08 },
    icon: '<circle cx="17" cy="14" r="4.5" fill="#ff5a9a"/><path d="M17 18q0 9 7 7" fill="none" stroke="#dfe7ee" stroke-width="1.6"/><rect x="18" y="21" width="13" height="6.5" rx="3.2" fill="#f1e2b4" transform="rotate(-14 24 24)"/>'
  },
  swimmer: {
    own: null, takes: [],
    name: 'Swimming minnow', hint: 'Darts sideways. Pike, trout and salmon', call: 1.2, sink: 1.15,
    taste: { brooktrout: 1.3, whitesucker: 0.05, roundwhite: 0.2, bullhead: 0.1, goby: 0.2, ruffe: 0.2, chinook: 1.8, browntrout: 1.5, steelhead: 1.6, pike: 2, laketrout: 1.6, coho: 1.8, bass: 1.2, walleye: 1.1, sauger: 0.6, whitefish: 0.5, eelpout: 0.5, crappie: 0.4, perch: 0.35, bluegill: 0.05, pumpkinseed: 0.05, rockbass: 0.6, smallmouth: 1.1, muskie: 1.9, bowfin: 0.7, carp: 0.05, tullibee: 0.7, sturgeon: 0.1, drum: 0.7, goldeye: 1.0, quillback: 0.05 },
    icon: '<path d="M5 20c7-9 18-8 24-2l7-5v14l-7-5c-6 6-17 7-24-2Z" fill="#58a9d8"/><path d="M5 20c7 9 18 8 24 2" fill="#eef4f8"/><circle cx="11" cy="18" r="1.8" fill="#122233"/><path d="M19 26v5a3 3 0 1 0 4-2" fill="none" stroke="#dfe7ee" stroke-width="1.8"/>'
  },
  tungsten: {
    extra: true, own: 'waxworm', takes: ['waxworm', 'euro', 'grub', 'plastic', 'head'],
    name: 'Tungsten jig', hint: 'Tiny but heavy. Deep perch and panfish', small: true, call: 0.7, sink: 1.4,
    taste: { brooktrout: 0.8, whitesucker: 1.3, roundwhite: 2.0, bullhead: 0.7, goby: 1.7, ruffe: 1.9, chinook: 0.05, browntrout: 0.5, steelhead: 0.6, bluegill: 1.8, pumpkinseed: 2.1, rockbass: 1.3, smallmouth: 0.5, muskie: 0.05, bowfin: 0.3, carp: 1.1, tullibee: 1.3, sturgeon: 0.7, drum: 0.8, goldeye: 1.2, quillback: 1.5, crappie: 1.4, perch: 1.9, whitefish: 2.0, bass: 0.4, walleye: 0.35, sauger: 0.5, eelpout: 0.3, coho: 0.15, laketrout: 0.1, pike: 0.06 },
    icon: '<path d="M13 9l9-2 6 7-4 8-9-1-5-6Z" fill="#c9b2f0"/><path d="M13 9l6 5 9 0M19 14l-4 7" fill="none" stroke="#6a4fa0" stroke-width="1.4"/><circle cx="15.500" cy="13" r="1.500" fill="#122233"/><path d="M19 21q0 10 8 8" fill="none" stroke="#dfe7ee" stroke-width="1.6"/>'
  },
  dropper: {
    extra: true, own: 'waxworm', takes: ['waxworm', 'euro', 'grub', 'plastic'],
    name: 'Dropper spoon', hint: 'Flash above, bait below. Perch and tullibee', call: 0.95, sink: 1,
    taste: { brooktrout: 1.1, whitesucker: 0.8, roundwhite: 1.3, bullhead: 0.5, goby: 1.1, ruffe: 1.4, chinook: 0.2, browntrout: 0.9, steelhead: 0.9, bluegill: 1.1, pumpkinseed: 1.1, rockbass: 1.1, smallmouth: 0.8, muskie: 0.1, bowfin: 0.4, carp: 0.5, tullibee: 2.0, sturgeon: 0.4, drum: 0.8, goldeye: 1.8, quillback: 0.6, crappie: 1.3, perch: 1.8, whitefish: 1.5, bass: 0.7, walleye: 0.55, sauger: 0.8, eelpout: 0.4, coho: 0.5, laketrout: 0.4, pike: 0.25 },
    icon: '<path d="M18 3c5 4 6 11 0 17c-6-6-5-13 0-17Z" fill="#cfd8de"/><path d="M18 3c5 4 6 11 0 17Z" fill="#e0663a"/><path d="M18 20v9" stroke="#dfe7ee" stroke-width="2" stroke-dasharray="2.200 1.500"/><path d="M18 29q0 7 6 5" fill="none" stroke="#dfe7ee" stroke-width="1.6"/><rect x="18" y="30" width="12" height="5.500" rx="2.700" fill="#f1e2b4" transform="rotate(-14 24 33)"/>'
  },
  tube: {
    extra: true, own: null, takes: ['cut', 'smelt'],
    name: 'White tube jig', hint: 'Soft and slow to glide. Lake trout and bass', call: 1, sink: 1.1,
    taste: { brooktrout: 1.5, whitesucker: 0.1, roundwhite: 0.5, bullhead: 0.4, goby: 0.6, ruffe: 0.4, chinook: 1.1, browntrout: 1.6, steelhead: 1.1, bluegill: 0.1, pumpkinseed: 0.1, rockbass: 1.4, smallmouth: 1.7, muskie: 1.1, bowfin: 1.2, carp: 0.1, tullibee: 0.6, sturgeon: 0.4, drum: 1.1, goldeye: 0.6, quillback: 0.05, crappie: 0.5, perch: 0.5, whitefish: 1.1, bass: 1.6, walleye: 0.9, sauger: 0.8, eelpout: 1.1, coho: 1.1, laketrout: 2.0, pike: 1.2 },
    icon: '<rect x="14" y="4" width="11" height="20" rx="5.500" fill="#f2f4f2"/><path d="M15 22l-3 13M18 23l-1 13M21 23l1 13M24 22l3 13" stroke="#f2f4f2" stroke-width="2.200" stroke-linecap="round"/><circle cx="17" cy="9" r="1.600" fill="#122233"/><path d="M25 12q9 1 7 8" fill="none" stroke="#dfe7ee" stroke-width="1.800"/>'
  },
  blade: {
    extra: true, own: null, takes: [],
    name: 'Blade bait', hint: 'Metal that buzzes. Smallmouth and sauger', pounds: true, call: 1.2, sink: 1.4,
    taste: { brooktrout: 0.8, whitesucker: 0.05, roundwhite: 0.1, bullhead: 0.2, goby: 0.3, ruffe: 0.3, chinook: 1.1, browntrout: 1.1, steelhead: 0.8, bluegill: 0.05, pumpkinseed: 0.05, rockbass: 1, smallmouth: 1.9, muskie: 0.8, bowfin: 0.8, carp: 0.1, tullibee: 0.5, sturgeon: 0.2, drum: 1.7, goldeye: 1, quillback: 0.05, crappie: 0.5, perch: 0.8, whitefish: 0.7, bass: 1.2, walleye: 1.3, sauger: 1.7, eelpout: 0.8, coho: 1, laketrout: 1.2, pike: 1 },
    icon: '<path d="M4 21C10 8 24 7 31 15L37 11 35 26 30 22C22 29 11 28 4 21Z" fill="#b9c6cf"/><path d="M4 21C11 28 22 29 30 22 24 27 13 26 4 21Z" fill="#5f7f95"/><circle cx="11" cy="18" r="1.800" fill="#122233"/><path d="M18 9v4M12 26v5a3 3 0 1 0 4-2M26 24v5a3 3 0 1 0 4-2" fill="none" stroke="#dfe7ee" stroke-width="1.700"/>'
  },
  lipless: {
    extra: true, own: null, takes: [],
    name: 'Lipless crankbait', hint: 'Loudest of all. Pike and walleye', pops: true, call: 1.45, sink: 1.1,
    taste: { brooktrout: 0.7, whitesucker: 0.05, roundwhite: 0.05, bullhead: 0.1, goby: 0.1, ruffe: 0.1, chinook: 1.4, browntrout: 1.1, steelhead: 1, bluegill: 0.05, pumpkinseed: 0.05, rockbass: 0.6, smallmouth: 1.1, muskie: 1.8, bowfin: 1, carp: 0.05, tullibee: 0.3, sturgeon: 0.1, drum: 0.9, goldeye: 0.7, quillback: 0.05, crappie: 0.35, perch: 0.7, whitefish: 0.3, bass: 1.3, walleye: 1.25, sauger: 0.7, eelpout: 0.9, coho: 1.2, laketrout: 1.4, pike: 1.7 },
    icon: '<path d="M4 23C8 10 22 6 31 16L37 12 36 24 31 21C24 30 10 31 4 23Z" fill="#f0b429"/><path d="M8 14C15 7 25 8 31 16 24 13 15 12 8 14Z" fill="#c43d22"/><path d="M4 23C10 31 24 30 31 21 23 25 12 26 4 23Z" fill="#fff3d6"/><circle cx="11" cy="18" r="2.300" fill="#122233"/><path d="M15 28v4a3 3 0 1 0 4-2M29 23v5a3 3 0 1 0 4-2" fill="none" stroke="#dfe7ee" stroke-width="1.700"/>'
  }
};
// The ones you have from the start. Ranks are measured with these, so no rank asks you to buy anything.
export const START = Object.fromEntries(Object.entries(LURES).filter(([, L]) => !L.extra));
// A lure with its bait, as one thing for a fish to judge. The lure's own numbers already
// count the bait it comes with, so only a change of bait moves them.
const rigs = new Map();
export function rig(lure, bait) {
  const L = LURES[lure], id = L.takes.includes(bait) ? bait : L.own; if (id === L.own) return L;
  const key = `${lure} ${id}`; let r = rigs.get(key); if (r) return r;
  const want = BAITS[id].taste, had = BAITS[L.own]?.taste, taste = {};
  for (const f in want) taste[f] = clamp((L.taste[f] ?? 1) * (want[f] / (had?.[f] ?? 1)) ** 0.6, 0.03, 2.2);
  r = { ...L, taste, call: L.call * 0.93 }; rigs.set(key, r); return r;
}
export const rigName = (lure, bait) => { const L = LURES[lure], id = L.takes.includes(bait) ? bait : L.own; return id ? `${L.name} and ${BAITS[id].word}` : L.name; };
export const LURE_IDS = Object.keys(LURES);
// The lure a species likes most out of these, for the journal.
export const favorite = (id, from = Object.keys(START)) => from.reduce((a, b) => ((LURES[b].taste[id] ?? 1) > (LURES[a].taste[id] ?? 1) ? b : a));
