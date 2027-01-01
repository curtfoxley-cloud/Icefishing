import { LAKES } from './lakes.js';
import { HARDNESS } from './hardness.js';

// Ranks. Every fish on every lake has three, and so does every lake. The top one is the Legend.
//
// A rank for a fish takes a number of that fish landed on that lake. A rank for a lake takes that rank, or a
// better one, for a share of the fish that live there. Any fish you land counts, kept or not, in any mode.
//
// The Legend of a fish can be locked to one difficulty. On each lake, the easiest third of its fish count on any
// difficulty, the middle third count only on Old Timer, and the hardest third count only on Uff Da. "Easy" is how
// long one fish takes on Old Timer, lost fights and all, so the same fish can be open on one lake and locked on the
// next. Where one fish would take longer than LONG, the lock steps down, so that no Legend is out of reach.
export const STEPS = ['Regular', 'Guide', 'Legend'];
export const MODES = Object.keys(HARDNESS);                    // the order of the numbers in PACE and in the save
const AIM = [[10, 10, 10], [30, 30, 30], [60, 75, 90]];        // minutes of good fishing for each step, in each mode
const TOP = [5, 15, 25], NICE = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25], LONG = 150;
const RARE = 45;                                               // one fish takes this long: it has no Regular, and the first is a Guide
export const SHARE = [1 / 3, 1 / 2, 1 / 2];                    // of the kinds in a lake, for the lake's own ranks

const nice = v => NICE.reduce((a, n) => (Math.abs(Math.log(n / v)) < Math.abs(Math.log(a / v)) ? n : a));
// Minutes for a good angler to land one, at the best spot, hour, lure and jigging: [Easygoing, Old Timer, Uff Da].
// Measured by tools/ranks.mjs.
export const PACE = {
  lotw: { walleye: [3, 3.1, 5.8], sauger: [2.3, 2.4, 4.4], perch: [2.8, 2.8, 5.4], pike: [2.8, 4.4, 8.4], eelpout: [2.7, 2.7, 5.1], whitefish: [3.5, 3.6, 6.8], tullibee: [4.8, 4.9, 9.3], crappie: [4.6, 4.6, 8.7], smallmouth: [18, 19, 35], sturgeon: [124, 134, 234], rockbass: [45, 46, 86], pumpkinseed: [9.7, 9.8, 19], muskie: [190, 2384, 7202], whitesucker: [32, 32, 61], bullhead: [188, 191, 360] },
  superior: { laketrout: [2.8, 2.9, 5.5], whitefish: [3.4, 3.5, 6.6], walleye: [5, 5.1, 9.6], coho: [3.8, 3.8, 7.2], eelpout: [2.5, 2.5, 4.8], perch: [6.6, 6.7, 13], pike: [10, 16, 27], smallmouth: [60, 61, 115], browntrout: [22, 22, 42], steelhead: [33, 34, 63], tullibee: [7, 7.1, 13], crappie: [10, 10, 20], rockbass: [64, 65, 123], ruffe: [11, 11, 20], goby: [30, 31, 58], drum: [48, 49, 92], chinook: [231, 235, 443], sturgeon: [120, 125, 231], muskie: [96, 976, 2048], roundwhite: [77, 78, 148], brooktrout: [66, 67, 127], whitesucker: [71, 72, 136] },
  rice: { walleye: [2.9, 2.9, 5.6], crappie: [1.9, 2, 3.7], bluegill: [3, 3, 5.8], perch: [4.5, 4.6, 8.7], pike: [3.9, 4.6, 9.4], bass: [18, 18, 35], pumpkinseed: [12, 12, 23], rockbass: [15, 16, 30], whitesucker: [43, 43, 82] },
  minnetonka: { bluegill: [2.2, 2.2, 4.2], pike: [3, 3.4, 6.5], crappie: [2.3, 2.3, 4.3], walleye: [3.2, 3.2, 6.1], perch: [5.3, 5.4, 10], bass: [16, 16, 31], pumpkinseed: [40, 41, 77], rockbass: [16, 16, 31], smallmouth: [7.8, 7.9, 15], muskie: [36, 158, 404], bowfin: [13, 13, 25], carp: [63, 64, 121], bullhead: [49, 50, 94], whitesucker: [47, 48, 91] },
  leech: { perch: [2.6, 2.7, 5.1], walleye: [2.7, 2.8, 5.2], tullibee: [3.8, 3.8, 7.2], pike: [2.6, 3.6, 7.4], crappie: [2.6, 2.6, 4.9], bluegill: [4.2, 4.2, 8], bass: [17, 18, 33], smallmouth: [23, 24, 45], muskie: [93, 788, 2975], eelpout: [3.3, 3.4, 6.4], whitefish: [6.6, 6.7, 13], rockbass: [18, 18, 35], pumpkinseed: [36, 36, 68], bowfin: [188, 191, 360], bullhead: [143, 145, 274], whitesucker: [44, 45, 85] },
  red: { walleye: [2.2, 2.2, 4.2], perch: [2.9, 2.9, 5.6], crappie: [5, 5.1, 9.6], pike: [6, 9.4, 18], drum: [36, 36, 69], whitefish: [32, 33, 61], goldeye: [11, 11, 22], quillback: [72, 73, 138], sturgeon: [107, 109, 208], eelpout: [15, 15, 28], bluegill: [38, 39, 73], rockbass: [32, 32, 61], bass: [84, 85, 161], muskie: [334, 1356, 5333], whitesucker: [40, 41, 77] },
  vermilion: { walleye: [2.3, 2.4, 4.4], perch: [2.4, 2.5, 4.7], smallmouth: [5.8, 5.9, 11], pike: [3.8, 4.1, 8.9], crappie: [2.8, 2.9, 5.4], bluegill: [3.5, 3.6, 6.8], tullibee: [4.3, 4.4, 8.2], whitefish: [6, 6.1, 12], muskie: [43, 230, 688], eelpout: [2.7, 2.8, 5.2], bass: [24, 24, 46], rockbass: [25, 25, 48], pumpkinseed: [20, 21, 39], whitesucker: [22, 22, 42] },
  gull: { perch: [3.8, 3.8, 7.2], bluegill: [3.9, 3.9, 7.4], walleye: [2.6, 2.7, 5.1], pike: [2.9, 3.3, 6.6], crappie: [2.7, 2.8, 5.3], tullibee: [3.9, 3.9, 7.4], bass: [16, 16, 31], smallmouth: [13, 13, 24], muskie: [93, 236, 616], eelpout: [3.4, 3.5, 6.6], rockbass: [24, 25, 47], pumpkinseed: [34, 35, 65], bullhead: [72, 73, 138], whitesucker: [22, 22, 42], bowfin: [41, 42, 79] },
  fish: { walleye: [2.4, 2.4, 4.5], crappie: [2, 2, 3.9], perch: [2.2, 2.2, 4.2], bluegill: [4.3, 4.4, 8.2], pike: [5, 6.3, 13], bass: [21, 22, 41], eelpout: [8, 8.1, 15], pumpkinseed: [17, 17, 33], rockbass: [17, 17, 32], whitesucker: [25, 26, 48] },
  pike: { walleye: [2.4, 2.5, 4.7], pike: [3.9, 5.5, 12], perch: [4.2, 4.2, 8], crappie: [2, 2, 3.9], bluegill: [2.6, 2.6, 4.9], bass: [11, 11, 22], rockbass: [11, 11, 21], pumpkinseed: [31, 32, 60], whitesucker: [29, 30, 56] },
  millelacs: { walleye: [2.7, 2.8, 5.2], perch: [2.9, 3, 5.6], tullibee: [2.8, 2.9, 5.4], pike: [3.2, 4.9, 10], smallmouth: [6.2, 6.3, 12], eelpout: [2.4, 2.5, 4.7], muskie: [138, 1386, 5236], crappie: [3.9, 3.9, 7.4], rockbass: [9.4, 9.5, 18], bluegill: [11, 11, 21], bass: [28, 28, 54], pumpkinseed: [136, 139, 262], whitesucker: [35, 36, 67], bullhead: [188, 191, 360], bowfin: [79, 80, 152] },
  winnie: { perch: [2.4, 2.4, 4.5], walleye: [2.4, 2.5, 4.7], pike: [3.2, 5.1, 10], eelpout: [3, 3.1, 5.8], crappie: [2.6, 2.6, 4.9], tullibee: [3.6, 3.7, 7], whitefish: [6.6, 6.7, 13], muskie: [103, 956, 3308], bluegill: [11, 12, 22], rockbass: [35, 36, 67], sauger: [30, 31, 58], pumpkinseed: [25, 25, 48], bass: [23, 24, 45], whitesucker: [23, 23, 43], bullhead: [107, 109, 206] }
};

// { lake: { fish: [{ step, n, mode }] } }, with the easiest fish first. `mode` is null when any difficulty counts.
export const LADDERS = Object.fromEntries(Object.entries(LAKES).map(([lake, L]) => {
  const ids = Object.keys(L.fish).filter(id => PACE[lake]?.[id]).sort((a, b) => PACE[lake][a][1] - PACE[lake][b][1]);
  return [lake, Object.fromEntries(ids.map((id, i) => {
    const p = PACE[lake][id], many = (step, m) => Math.min(TOP[step], nice(AIM[step][m] / p[m])), rare = p[0] >= RARE;
    let m = Math.floor(i / ids.length * 3); while (m && p[m] > LONG) m--;
    const a = rare ? 0 : many(0, 0), b = rare ? 1 : Math.max(a + 1, many(1, 0)), c = m ? many(2, m) : Math.max(b + 1, many(2, 0));
    return [id, [...(rare ? [] : [{ step: 0, n: a, mode: null }]), { step: 1, n: b, mode: null }, { step: 2, n: c, mode: m ? MODES[m] : null }]];
  }))];
}));
export const lakeNeeds = (lake, step) => Math.ceil(Object.keys(LADDERS[lake]).length * SHARE[step]);
