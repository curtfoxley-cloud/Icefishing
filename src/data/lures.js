// What goes on the end of the line.
//
// taste   how much each fish wants it: 1 is usual, 2 is twice as eager, missing means 1
// call    how far away fish notice it
// sink    how fast it falls on a slack line
// icon    a small side view for the tackle row, drawn in a 40 by 40 box
export const LURES = {
  spoon: {
    name: 'Gold spoon', hint: 'Does a bit of everything', call: 1, sink: 1, taste: {},
    icon: '<path d="M20 5c6 6 7 17 0 26c-7-9-6-20 0-26Z" fill="#e8b23c"/><path d="M20 31v3a3 3 0 1 1-4-2" fill="none" stroke="#dfe7ee" stroke-width="1.8"/>'
  },
  rattle: {
    name: 'Rattle spoon', hint: 'Loud. Calls walleye and pike. Spooks panfish', call: 1.3, sink: 1.15,
    taste: { goby: 0.4, ruffe: 0.3, chinook: 1.2, browntrout: 0.9, steelhead: 0.8, walleye: 1.35, sauger: 1.1, pike: 1.3, laketrout: 1.2, eelpout: 1.1, perch: 0.7, whitefish: 0.4, crappie: 0.4, bluegill: 0.2, pumpkinseed: 0.2, rockbass: 0.6, smallmouth: 0.8, muskie: 1.3, bowfin: 1, carp: 0.2, tullibee: 0.5, sturgeon: 0.4, drum: 0.7, goldeye: 1.0, quillback: 0.1 },
    icon: '<rect x="15" y="5" width="10" height="25" rx="4" fill="#ff6a2b"/><path d="M15 13h10M15 21h10" stroke="#122233" stroke-width="2.4"/><path d="M20 30v4a3 3 0 1 1-4-2" fill="none" stroke="#dfe7ee" stroke-width="1.8"/><path d="M9 12q-3 6 0 12M31 12q3 6 0 12" fill="none" stroke="#dfe7ee" stroke-width="1.6"/>'
  },
  minnow: {
    name: 'Jig and minnow', hint: 'Real food. Sauger, eelpout and bass', call: 0.8, sink: 0.9,
    taste: { goby: 0.9, ruffe: 0.7, chinook: 0.6, browntrout: 1.2, steelhead: 0.6, sauger: 1.5, eelpout: 1.7, bass: 1.3, walleye: 1.2, whitefish: 1.1, pike: 0.9, coho: 0.6, crappie: 0.9, bluegill: 0.3, pumpkinseed: 0.3, rockbass: 1.2, smallmouth: 1.4, muskie: 0.7, bowfin: 1.5, carp: 0.7, tullibee: 0.9, sturgeon: 1.6, drum: 1.5, goldeye: 0.8, quillback: 0.5 },
    icon: '<circle cx="12" cy="13" r="6" fill="#9be04a"/><path d="M12 19q0 10 9 8" fill="none" stroke="#dfe7ee" stroke-width="1.8"/><path d="M14 22c7-6 14-4 18 0l4-4v9l-4-4c-5 5-12 5-18-1Z" fill="#b9c9d6"/>'
  },
  waxie: {
    name: 'Tiny jig and waxworm', hint: 'Small bite. Perch, panfish and whitefish', call: 0.7, sink: 0.75,
    taste: { goby: 1.5, ruffe: 1.8, chinook: 0.05, browntrout: 0.5, steelhead: 0.7, bluegill: 2.1, pumpkinseed: 2.0, rockbass: 1.2, smallmouth: 0.5, muskie: 0.05, bowfin: 0.4, carp: 1.3, tullibee: 1.7, sturgeon: 0.9, drum: 0.8, goldeye: 1.5, quillback: 1.5, crappie: 1.8, perch: 1.6, whitefish: 1.8, bass: 0.5, walleye: 0.3, sauger: 0.35, eelpout: 0.3, coho: 0.2, laketrout: 0.1, pike: 0.08 },
    icon: '<circle cx="17" cy="14" r="4.5" fill="#ff5a9a"/><path d="M17 18q0 9 7 7" fill="none" stroke="#dfe7ee" stroke-width="1.6"/><rect x="18" y="21" width="13" height="6.5" rx="3.2" fill="#f1e2b4" transform="rotate(-14 24 24)"/>'
  },
  swimmer: {
    name: 'Swimming minnow', hint: 'Darts sideways. Pike, trout and salmon', call: 1.2, sink: 1.15,
    taste: { goby: 0.2, ruffe: 0.2, chinook: 1.8, browntrout: 1.5, steelhead: 1.6, pike: 2, laketrout: 1.6, coho: 1.8, bass: 1.2, walleye: 1.1, sauger: 0.6, whitefish: 0.5, eelpout: 0.5, crappie: 0.4, perch: 0.35, bluegill: 0.05, pumpkinseed: 0.05, rockbass: 0.6, smallmouth: 1.1, muskie: 1.9, bowfin: 0.7, carp: 0.05, tullibee: 0.7, sturgeon: 0.1, drum: 0.7, goldeye: 1.0, quillback: 0.05 },
    icon: '<path d="M5 20c7-9 18-8 24-2l7-5v14l-7-5c-6 6-17 7-24-2Z" fill="#58a9d8"/><path d="M5 20c7 9 18 8 24 2" fill="#eef4f8"/><circle cx="11" cy="18" r="1.8" fill="#122233"/><path d="M19 26v5a3 3 0 1 0 4-2" fill="none" stroke="#dfe7ee" stroke-width="1.8"/>'
  }
};
// What the second rod soaks while you jig.
export const BAITS = {
  off: { name: 'Put away' },
  shiner: { name: 'Shiner', taste: { goby: 0.4, ruffe: 0.3, chinook: 1.3, browntrout: 1.4, steelhead: 0.9, walleye: 1.2, sauger: 1.1, pike: 1.7, eelpout: 1.8, perch: 0.7, whitefish: 0.4, laketrout: 1.4, coho: 0.8, crappie: 0.8, bluegill: 0.1, pumpkinseed: 0.1, rockbass: 0.9, smallmouth: 1.2, muskie: 1.6, bowfin: 1.7, carp: 0.2, tullibee: 0.5, sturgeon: 1.7, drum: 1.4, goldeye: 0.7, quillback: 0.2, bass: 1 } },
  waxworm: { name: 'Waxworm', taste: { goby: 1.4, ruffe: 1.7, chinook: 0.05, browntrout: 0.6, steelhead: 0.7, walleye: 0.25, sauger: 0.3, pike: 0.05, eelpout: 0.2, perch: 1.3, whitefish: 1.6, laketrout: 0.1, coho: 0.2, crappie: 1.3, bluegill: 1.7, pumpkinseed: 1.6, rockbass: 1.0, smallmouth: 0.4, muskie: 0.05, bowfin: 0.5, carp: 1.5, tullibee: 1.5, sturgeon: 1.2, drum: 0.8, goldeye: 1.4, quillback: 1.6, bass: 0.3 } }
};
export const LURE_IDS = Object.keys(LURES), BAIT_IDS = Object.keys(BAITS);
// The lure a species likes most, for the journal.
export const favorite = id => LURE_IDS.reduce((a, b) => ((LURES[b].taste[id] ?? 1) > (LURES[a].taste[id] ?? 1) ? b : a));
