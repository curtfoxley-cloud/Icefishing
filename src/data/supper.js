// What a kept fish is worth at the table, and what a freed one does for the lake.
//
// eat     how good each kind tastes, 0 to 1. Anything left out is fair, at 0.5.
// fillet  the share of a fish that ends up in the pan
// good    pounds of fillets that make a good supper. feast: enough for the neighbors
// one     the most that one fish can add, in the same pounds. A trophy adds half of that
// bonus   what a good supper adds to the points of every fish on the next trip
export const SUPPER = {
  eat: { walleye: 1, sauger: 1, perch: 1, crappie: 1, bluegill: 1, pumpkinseed: 1, rockbass: 0.8, eelpout: 0.9, whitefish: 0.9, roundwhite: 0.9, bullhead: 0.7, laketrout: 0.8, coho: 0.9, chinook: 0.8, steelhead: 0.8, browntrout: 0.7, whitesucker: 0.4, tullibee: 0.7, pike: 0.7, bass: 0.5, smallmouth: 0.5, carp: 0.2, bowfin: 0.1, goldeye: 0.3, quillback: 0.2, ruffe: 0.1, goby: 0.1 },
  fillet: 0.4, good: 0.8, one: 0.7, feast: 2.5, bonus: 0.25
};
// care    how a lake answers when you let big fish go, 0 to 1. A trophy counts more than a great
//         fish. `trip` is the most one trip can add. Keeping a trophy takes one trophy's worth back.
// luck    the chance, at full care, that a fish is the bigger of two rolls
// free    how many fish you can keep from one spot before it notices. Each one past that tires the
//         spot by `each`, up to `most`, and every trip gives back `rest`.
// slow    how much a tired spot slows down, by difficulty
export const LAKE = { great: 0.05, trophy: 0.12, trip: 0.25, luck: 0.6, free: 5, each: 0.08, most: 0.6, rest: 0.2, slow: { normal: 0.35, old: 0.6, uffda: 0.6 } };
