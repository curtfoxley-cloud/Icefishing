import { feel, mood } from './weather.js';

// Species are pure data. The simulation, the fight and the fish art all read from here.
//
// size       length in inches: log-normal around `median`, clipped to [min, max]
// weight     lb = 10^(a + b * log10(inches)), published standard-weight curves
// water      lake depths the fish lives in, ft. `habitat` favours a kind of bottom
// band       feet off the bottom where the fish travels
// activity   multiplier by time of day
// sky        how it takes to dim light, wind and cold: above 0 it likes more of it, below 0 it likes less.
//            Keep them within 0.3. See `mood` in weather.js
// cruise     share of them that swim just under the ice, where the water is deep enough for it
// move       how it wants the lure worked, from MOVES in moves.js. The guesses are listed in that file
// energy     jigging energy the fish likes, in feet of lure travel per second [low, high]
// pause      seconds the lure must sit still before the fish commits [min, max]
// strike     how the bite feels on the spring bobber
// teeth      how fast it chews through a tight line. Only counts in Old Timer and Uff Da
export const SPECIES = {
  walleye: {
    water: [13, 27], habitat: { reef: 1.5, sand: 1.1 },
    clue: 'A gold fish with glass eyes. It likes rock and low light.',
    name: 'Walleye', size: { median: 16.5, spread: 0.24, min: 9, max: 31, trophy: 27 },
    weight: { a: -3.642, b: 3.180 }, band: [0.5, 5], school: [1, 3], rate: 1.0,
    activity: { morning: 1.25, day: 0.55, night: 1.0 },
    sky: { dim: 0.26, wind: 0.14, cold: 0 },
    move: 'wait', energy: [0.55, 1.9], pause: [0.9, 5], wary: 0.55, nibbleRate: 0.42,
    strike: { kind: 'thump', window: 1.7, selfHook: 0.05 },
    fight: { strength: 1.0, stamina: 1.0, runSpeed: 2.6, runEvery: [2.6, 5.5], runFor: [0.7, 1.6], shake: 0.9, shakeHz: 3.2, style: 'bulldog' },
    note: 'They feed best in low light.'
  },
  sauger: {
    water: [22, 36], habitat: { mud: 1.4 },
    clue: 'A dark-saddled cousin of the walleye. It stays deeper.',
    name: 'Sauger', size: { median: 12.5, spread: 0.17, min: 8, max: 19.5, trophy: 17 },
    weight: { a: -3.669, b: 3.187 }, band: [0.1, 2], school: [1, 4], rate: 1.0,
    activity: { morning: 0.9, day: 1.15, night: 0.8 },
    sky: { dim: 0.12, wind: 0.05, cold: 0 },
    move: 'bump', energy: [0.7, 2.4], pause: [0.5, 4], wary: 0.35, nibbleRate: 0.5,
    strike: { kind: 'rap', window: 1.4, selfHook: 0.06 },
    fight: { strength: 0.95, stamina: 0.7, runSpeed: 2.2, runEvery: [2.2, 4.5], runFor: [0.4, 0.9], shake: 1.0, shakeHz: 4.4, style: 'bulldog' },
    note: 'Keep it within two feet of the mud.'
  },
  perch: {
    water: [7, 24], habitat: { mud: 1.2, sand: 1.2, weeds: 1.2 },
    clue: 'Striped, and never alone. Try the shallower spots.',
    name: 'Yellow Perch', deep: true, size: { median: 8.6, spread: 0.18, min: 5, max: 14.5, trophy: 12.5 },
    weight: { a: -3.506, b: 3.230 }, band: [0.2, 3.5], school: [3, 6], rate: 0.75,
    activity: { morning: 0.9, day: 1.35, night: 0.08 },
    sky: { dim: -0.16, wind: -0.05, cold: -0.12 },
    move: 'quiver', energy: [0.2, 1.2], pause: [0.25, 3], wary: 0.25, nibbleRate: 1.5,
    strike: { kind: 'taps', window: 1.5, selfHook: 0.08 },
    fight: { strength: 0.8, stamina: 0.4, runSpeed: 1.5, runEvery: [1.4, 3], runFor: [0.25, 0.6], shake: 0.7, shakeHz: 7.5, style: 'flutter' },
    note: 'Wait through the taps for the real pull.'
  },
  pike: {
    water: [4, 15], habitat: { weeds: 3.4, sand: 1.5 },
    clue: 'Something long hunts the shallow weeds.',
    name: 'Northern Pike', size: { median: 25, spread: 0.24, min: 15, max: 45, trophy: 38 },
    weight: { a: -3.745, b: 3.096 }, band: [1.5, 12], cruise: 0.2, school: [1, 1], rate: 0.24,
    activity: { morning: 1.1, day: 1.1, night: 0.12 },
    sky: { dim: 0.06, wind: 0.16, cold: 0.08 },
    move: 'pop', energy: [1.4, 4.5], pause: [0, 3], wary: 0.2, nibbleRate: 0.08,
    strike: { kind: 'slam', window: 1.6, selfHook: 0.4 },
    teeth: 0.012,
    fight: { strength: 1.1, stamina: 1.35, runSpeed: 7.5, runEvery: [2.6, 6], runFor: [1.0, 2.6], shake: 0.6, shakeHz: 2.2, style: 'runner' },
    note: 'Four hard pops can call one in.'
  },
  eelpout: {
    water: [20, 40], habitat: { reef: 1.2, mud: 1.1 },
    clue: 'Ugly, and proud of it. Deep water, after dark.',
    name: 'Eelpout', size: { median: 21, spread: 0.18, min: 13, max: 34, trophy: 29 },
    weight: { a: -3.454, b: 2.898 }, band: [0, 0.8], school: [1, 2], rate: 0.8,
    activity: { morning: 0.15, day: 0.04, night: 1.15 },
    sky: { dim: 0.28, wind: 0, cold: 0.15 },
    move: 'bump', energy: [0.5, 4.5], pause: [0, 9], wary: 0.12, nibbleRate: 0.3,
    strike: { kind: 'load', window: 2.6, selfHook: 0.15 },
    fight: { strength: 1.05, stamina: 0.8, runSpeed: 1.3, runEvery: [3.5, 7], runFor: [1.2, 2.4], shake: 0.35, shakeHz: 1.1, style: 'anchor' },
    note: 'They feed after dark.'
  },
  whitefish: {
    water: [29, 42], habitat: { mud: 1.1 },
    clue: 'Bright silver. It lives in the deepest water on the lake.',
    name: 'Lake Whitefish', size: { median: 18, spread: 0.15, min: 11, max: 28, trophy: 24 },
    weight: { a: -3.688, b: 3.224 }, band: [0.5, 6], school: [2, 4], rate: 0.9,
    activity: { morning: 1.1, day: 1.1, night: 0.45 },
    sky: { dim: -0.1, wind: 0, cold: 0.08 },
    move: 'bump', energy: [0.25, 1.3], pause: [0.5, 3.5], wary: 0.6, nibbleRate: 0.8,
    strike: { kind: 'rap', window: 1.4, selfHook: 0.04 },
    fight: { strength: 1.0, stamina: 1.1, runSpeed: 4.6, runEvery: [2, 4.5], runFor: [0.6, 1.4], shake: 0.5, shakeHz: 3.8, style: 'runner' },
    note: 'It feeds close to the bottom.'
  },
  roundwhite: {
    water: [28, 90], habitat: { reef: 1.3, sand: 1.1 },
    clue: 'A slim, bronze whitefish with a tiny mouth. Few people ever see one in Superior.',
    name: 'Round Whitefish', size: { median: 15.5, spread: 0.11, min: 10, max: 21, trophy: 19 },
    weight: { a: -3.86, b: 3.224 }, band: [0, 2], school: [1, 2], rate: 0.035,
    activity: { morning: 1.1, day: 1.0, night: 0.4 },
    sky: { dim: -0.1, wind: 0, cold: 0.08 },
    move: 'bump', energy: [0.1, 1.0], pause: [0.6, 5], wary: 0.55, nibbleRate: 0.9,
    strike: { kind: 'taps', window: 1.5, selfHook: 0.04 },
    fight: { strength: 0.95, stamina: 0.8, runSpeed: 4, runEvery: [2, 4.2], runFor: [0.5, 1.1], shake: 0.5, shakeHz: 4.2, style: 'runner' },
    note: 'Tiny bait, right on the bottom. You got lucky.'
  },
  laketrout: {
    water: [52, 200], habitat: { reef: 1.3 },
    clue: 'A gray ghost with pale spots. It lives far down in Superior.',
    name: 'Lake Trout', size: { median: 22, spread: 0.23, min: 13, max: 42, trophy: 34 },
    weight: { a: -3.778, b: 3.246 }, band: [0.5, 14], school: [1, 2], rate: 1.0,
    activity: { morning: 1.25, day: 1.0, night: 0.25 },
    sky: { dim: -0.12, wind: 0, cold: 0.06 },
    move: 'chase', energy: [0.9, 3.8], pause: [0.3, 3], wary: 0.3, nibbleRate: 0.15,
    strike: { kind: 'slam', window: 1.6, selfHook: 0.2 },
    fight: { strength: 1.1, stamina: 1.4, runSpeed: 6, runEvery: [2.4, 5], runFor: [0.9, 2.2], shake: 1.0, shakeHz: 2.6, style: 'bulldog' },
    note: 'Watch for a mark that rises with your lure.'
  },
  coho: {
    water: [22, 75], habitat: { sand: 1.2 },
    clue: 'A silver salmon. It cruises well above the bottom of Superior.',
    name: 'Coho Salmon', size: { median: 17.5, spread: 0.16, min: 12, max: 28, trophy: 24 },
    weight: { a: -3.465, b: 3.0 }, band: [5, 20], school: [2, 4], rate: 0.8,
    activity: { morning: 1.35, day: 0.9, night: 0.1 },
    sky: { dim: 0.12, wind: 0.1, cold: 0 },
    move: 'chase', energy: [0.8, 3.6], pause: [0.2, 2.2], wary: 0.35, nibbleRate: 0.2,
    strike: { kind: 'slam', window: 1.4, selfHook: 0.25 },
    fight: { strength: 1.05, stamina: 1.2, runSpeed: 7, runEvery: [1.6, 3.6], runFor: [0.7, 1.6], shake: 0.8, shakeHz: 4.2, style: 'runner' },
    note: 'Fish 5 to 20 feet off the bottom.'
  },
  crappie: {
    water: [13, 40], habitat: { mud: 1.3, sand: 1.1 },
    clue: 'Paper mouth, black specks. It hangs above deep mud at dusk.',
    name: 'Crappie', deep: true, size: { median: 9.6, spread: 0.17, min: 5.5, max: 16.5, trophy: 14 },
    weight: { a: -3.576, b: 3.345 }, band: [2, 10], school: [3, 6], rate: 0.85,
    activity: { morning: 1.0, day: 0.6, night: 1.2 },
    sky: { dim: 0.24, wind: -0.12, cold: -0.1 },
    move: 'rise', energy: [0.15, 0.95], pause: [0.6, 5], wary: 0.45, nibbleRate: 0.7,
    strike: { kind: 'load', window: 1.9, selfHook: 0.05 },
    fight: { strength: 0.75, stamina: 0.45, runSpeed: 1.8, runEvery: [1.8, 3.6], runFor: [0.3, 0.7], shake: 0.5, shakeHz: 5, style: 'flutter' },
    note: 'Fish above them. The bite is only a little extra weight.'
  },
  bluegill: {
    water: [4, 17], habitat: { weeds: 2.2 },
    clue: 'Round as a saucer. Look in green weeds by day.',
    name: 'Bluegill', deep: true, size: { median: 6.9, spread: 0.16, min: 4, max: 11.5, trophy: 9.6 },
    weight: { a: -3.372, b: 3.316 }, band: [0.4, 3.5], school: [3, 6], rate: 0.85,
    activity: { morning: 1.0, day: 1.3, night: 0.08 },
    sky: { dim: -0.18, wind: -0.1, cold: -0.2 },
    move: 'quiver', energy: [0.1, 0.8], pause: [0.4, 4], wary: 0.35, nibbleRate: 1.6,
    strike: { kind: 'taps', window: 1.6, selfHook: 0.06 },
    fight: { strength: 0.95, stamina: 0.45, runSpeed: 1.8, runEvery: [1.2, 2.6], runFor: [0.3, 0.7], shake: 0.6, shakeHz: 6.5, style: 'flutter' },
    note: 'They fight in circles.'
  },
  bass: {
    water: [6, 19], habitat: { weeds: 1.8 },
    clue: 'A green bucket mouth. It sulks along green weed edges.',
    name: 'Largemouth Bass', size: { median: 13.5, spread: 0.2, min: 8, max: 23, trophy: 19.5 },
    weight: { a: -3.587, b: 3.273 }, band: [0.5, 4], school: [1, 2], rate: 0.42,
    activity: { morning: 0.9, day: 1.15, night: 0.3 },
    sky: { dim: -0.1, wind: 0, cold: -0.2 },
    move: 'wait', energy: [0.3, 1.5], pause: [1, 6], wary: 0.45, nibbleRate: 0.3,
    strike: { kind: 'thump', window: 1.7, selfHook: 0.08 },
    fight: { strength: 1.1, stamina: 0.9, runSpeed: 4.2, runEvery: [2, 4.2], runFor: [0.6, 1.4], shake: 0.9, shakeHz: 2.8, style: 'bulldog' },
    note: 'It may look for a while before it bites.'
  },
  pumpkinseed: {
    water: [3, 9], habitat: { weeds: 2, reef: 1.2 },
    clue: 'A sunfish painted like a sunset. Look in green weeds by day.',
    name: 'Pumpkinseed', deep: true, size: { median: 5.9, spread: 0.15, min: 3.5, max: 9.5, trophy: 8 },
    weight: { a: -3.288, b: 3.237 }, band: [0.2, 2.5], school: [2, 4], rate: 0.4,
    activity: { morning: 1.0, day: 1.3, night: 0.08 },
    sky: { dim: -0.18, wind: -0.08, cold: -0.2 },
    move: 'quiver', energy: [0.1, 0.8], pause: [0.4, 4], wary: 0.3, nibbleRate: 1.6,
    strike: { kind: 'taps', window: 1.6, selfHook: 0.06 },
    fight: { strength: 0.95, stamina: 0.4, runSpeed: 1.8, runEvery: [1.2, 2.6], runFor: [0.3, 0.7], shake: 0.6, shakeHz: 7, style: 'flutter' },
    note: 'Small bait, near the bottom.'
  },
  rockbass: {
    water: [6, 13], habitat: { reef: 2.4, weeds: 0.6 },
    clue: 'Red eyes among rocks and drowned wood.',
    name: 'Rock Bass', deep: true, size: { median: 7.2, spread: 0.16, min: 4, max: 11.5, trophy: 10 },
    weight: { a: -3.165, b: 3.074 }, band: [0.2, 2], school: [1, 3], rate: 0.4,
    activity: { morning: 1.0, day: 0.8, night: 0.6 },
    sky: { dim: 0.1, wind: 0, cold: -0.1 },
    move: 'quiver', energy: [0.2, 1.4], pause: [0.4, 5], wary: 0.2, nibbleRate: 0.6,
    strike: { kind: 'thump', window: 1.7, selfHook: 0.1 },
    fight: { strength: 0.9, stamina: 0.4, runSpeed: 2, runEvery: [1.4, 3], runFor: [0.3, 0.7], shake: 0.6, shakeHz: 5, style: 'flutter' },
    note: 'It hits hard, then gives up fast.'
  },
  smallmouth: {
    water: [14, 34], habitat: { reef: 2.4, sand: 0.5 },
    clue: 'A bronze bass with bars on its side. It holds on rock.',
    name: 'Smallmouth Bass', size: { median: 13.5, spread: 0.16, min: 8, max: 20, trophy: 17 },
    weight: { a: -3.490, b: 3.200 }, band: [0.3, 3], school: [1, 3], rate: 0.15,
    activity: { morning: 1.0, day: 1.0, night: 0.15 },
    sky: { dim: -0.08, wind: 0.08, cold: -0.15 },
    move: 'rise', energy: [0.4, 1.8], pause: [0.8, 5], wary: 0.5, nibbleRate: 0.4,
    strike: { kind: 'thump', window: 1.6, selfHook: 0.08 },
    fight: { strength: 1.25, stamina: 1.2, runSpeed: 5, runEvery: [1.6, 3.6], runFor: [0.6, 1.4], shake: 1.0, shakeHz: 3.4, style: 'bulldog' },
    note: 'Pound for pound, nothing in the lake pulls harder.'
  },
  muskie: {
    water: [10, 32], habitat: { weeds: 1.4, reef: 1.3 },
    clue: 'A long shadow with bars on its side. Most people never see one.',
    name: 'Muskie', size: { median: 38, spread: 0.14, min: 28, max: 54, trophy: 47 },
    weight: { a: -4.052, b: 3.325 }, band: [2, 12], school: [1, 1], rate: 0.022,
    activity: { morning: 1.1, day: 1.0, night: 0.7 },
    sky: { dim: 0.15, wind: 0.18, cold: 0 },
    move: 'pop', energy: [1.2, 4.5], pause: [0, 2], wary: 0.45, nibbleRate: 0.05,
    strike: { kind: 'slam', window: 1.8, selfHook: 0.4 },
    teeth: 0.009,
    fight: { strength: 0.85, stamina: 0.75, runSpeed: 8, runEvery: [3, 6.5], runFor: [1.0, 2.6], shake: 0.8, shakeHz: 1.8, style: 'runner' },
    note: 'Loosen the drag and take your time.'
  },
  bowfin: {
    water: [4, 15], habitat: { weeds: 1.6 },
    clue: 'Older than the dinosaurs, with a fin like a ribbon. It hides in shallow weeds.',
    name: 'Bowfin', size: { median: 22, spread: 0.13, min: 14, max: 29, trophy: 27 },
    weight: { a: -3.442, b: 3.0 }, band: [0, 2], school: [1, 1], rate: 0.04,
    activity: { morning: 0.8, day: 0.6, night: 1.4 },
    sky: { dim: 0.15, wind: 0, cold: -0.2 },
    move: 'rest', energy: [0.2, 1.4], pause: [1, 9], wary: 0.2, nibbleRate: 0.3,
    strike: { kind: 'load', window: 2.4, selfHook: 0.2 },
    fight: { strength: 1.3, stamina: 1.2, runSpeed: 4, runEvery: [1.8, 4], runFor: [0.8, 1.8], shake: 1.2, shakeHz: 2.4, style: 'bulldog' },
    note: 'It rolls and thrashes. Mind the teeth.'
  },
  carp: {
    water: [12, 34], habitat: { mud: 1.4 },
    clue: 'Big gold scales and whiskers. It noses along the mud.',
    name: 'Common Carp', size: { median: 24, spread: 0.15, min: 14, max: 33, trophy: 30.5 },
    weight: { a: -3.194, b: 2.920 }, band: [0, 1], school: [1, 2], rate: 0.09,
    activity: { morning: 0.9, day: 1.1, night: 0.6 },
    sky: { dim: -0.1, wind: 0, cold: -0.2 },
    move: 'rest', energy: [0.05, 1.1], pause: [1.2, 12], wary: 0.45, nibbleRate: 0.8,
    strike: { kind: 'load', window: 2.2, selfHook: 0.05 },
    fight: { strength: 1.0, stamina: 1.0, runSpeed: 5, runEvery: [3, 6], runFor: [1.4, 3], shake: 0.25, shakeHz: 1.2, style: 'anchor' },
    note: 'Once it runs, hold on.'
  },
  bullhead: {
    water: [6, 24], habitat: { mud: 1.4, weeds: 1.2 },
    clue: 'Whiskers, a wide head and no scales. It mostly naps until spring.',
    name: 'Bullhead', size: { median: 10.5, spread: 0.14, min: 6.5, max: 17, trophy: 14.5 },
    weight: { a: -3.374, b: 3.13 }, band: [0, 0.6], school: [1, 2], rate: 0.045,
    activity: { morning: 0.5, day: 0.4, night: 0.7 },
    sky: { dim: 0.15, wind: 0, cold: -0.25 },
    move: 'rest', energy: [0.05, 0.9], pause: [1.5, 12], wary: 0.15, nibbleRate: 0.6,
    strike: { kind: 'load', window: 2.4, selfHook: 0.15 },
    fight: { strength: 0.9, stamina: 0.5, runSpeed: 1.6, runEvery: [2.4, 5], runFor: [0.5, 1.2], shake: 0.6, shakeHz: 2.4, style: 'bulldog' },
    note: 'Cold water makes it slow. Mind the spines on its fins.'
  },
  tullibee: {
    water: [28, 60], habitat: { mud: 1.1 },
    clue: 'A slim silver school fish. It lives in cold, deep water.',
    name: 'Tullibee', size: { median: 12.5, spread: 0.16, min: 7, max: 20, trophy: 17 },
    weight: { a: -3.644, b: 3.224 }, band: [4, 18], school: [3, 6], rate: 0.6,
    activity: { morning: 1.1, day: 1.2, night: 0.5 },
    sky: { dim: -0.12, wind: 0.05, cold: 0.1 },
    move: 'pop', energy: [0.3, 1.8], pause: [0.2, 2.6], wary: 0.4, nibbleRate: 0.9,
    strike: { kind: 'rap', window: 1.4, selfHook: 0.05 },
    fight: { strength: 0.85, stamina: 0.7, runSpeed: 4.2, runEvery: [1.4, 3], runFor: [0.4, 0.9], shake: 0.7, shakeHz: 5.5, style: 'flutter' },
    note: 'They ride high off the bottom. Watch the flasher.'
  },
  sturgeon: {
    water: [5, 30], habitat: { mud: 1.4, sand: 1.1 },
    clue: 'Armor plates and whiskers. Old, slow and huge. It lives up north.',
    name: 'Lake Sturgeon', size: { median: 34, spread: 0.18, min: 20, max: 56, trophy: 46 },
    weight: { a: -4.526, b: 3.55 }, band: [0, 0.6], school: [1, 1], rate: 0.03,
    activity: { morning: 0.9, day: 0.8, night: 1.3 },
    sky: { dim: 0.12, wind: 0, cold: 0 },
    move: 'rest', energy: [0.05, 1.2], pause: [1.2, 14], wary: 0.25, nibbleRate: 0.5,
    strike: { kind: 'load', window: 2.6, selfHook: 0.15 },
    fight: { strength: 0.85, stamina: 0.65, runSpeed: 6, runEvery: [3, 6.5], runFor: [1.4, 3.2], shake: 0.3, shakeHz: 0.9, style: 'anchor' },
    note: 'Loosen the drag.'
  },
  drum: {
    water: [5, 25], habitat: { mud: 1.2, reef: 1.2, sand: 1.1 },
    clue: 'A silver humpback that grunts at you.',
    name: 'Freshwater Drum', size: { median: 14.5, spread: 0.13, min: 9, max: 22, trophy: 18 },
    weight: { a: -3.575, b: 3.204 }, band: [0, 1.5], school: [1, 3], rate: 0.12,
    activity: { morning: 0.9, day: 0.9, night: 0.9 },
    sky: { dim: 0.08, wind: 0, cold: -0.08 },
    move: 'bump', energy: [0.2, 1.8], pause: [0.6, 7], wary: 0.25, nibbleRate: 0.4,
    strike: { kind: 'thump', window: 1.8, selfHook: 0.1 },
    fight: { strength: 1.1, stamina: 0.9, runSpeed: 3, runEvery: [2.2, 4.6], runFor: [0.7, 1.5], shake: 0.7, shakeHz: 2.2, style: 'bulldog' },
    note: 'It croaks when you lift it out.'
  },
  goldeye: {
    water: [5, 16], habitat: { sand: 1.2, weeds: 0.8 },
    clue: 'Bright silver, with a big gold eye.',
    name: 'Goldeye', size: { median: 12.5, spread: 0.12, min: 8, max: 18, trophy: 15.5 },
    weight: { a: -3.599, b: 3.1 }, band: [2, 7], school: [2, 4], rate: 0.05,
    activity: { morning: 1.1, day: 0.8, night: 1.1 },
    sky: { dim: 0.2, wind: 0, cold: 0 },
    move: 'chase', energy: [0.4, 2.2], pause: [0.2, 2.2], wary: 0.4, nibbleRate: 0.8,
    strike: { kind: 'rap', window: 1.4, selfHook: 0.06 },
    fight: { strength: 0.95, stamina: 0.7, runSpeed: 4.8, runEvery: [1.4, 3], runFor: [0.4, 0.9], shake: 0.8, shakeHz: 5, style: 'flutter' },
    note: 'Fish a few feet up. It feeds above the others.'
  },
  whitesucker: {
    water: [6, 45], habitat: { sand: 1.3, mud: 1.1 },
    clue: 'A long, bronze fish with a soft mouth on the underside. It lives in nearly every lake.',
    name: 'White Sucker', size: { median: 16, spread: 0.16, min: 8, max: 23, trophy: 20 },
    weight: { a: -3.282, b: 2.94 }, band: [0, 0.5], school: [1, 3], rate: 0.1,
    activity: { morning: 0.9, day: 0.8, night: 0.8 },
    sky: { dim: 0, wind: 0, cold: -0.05 },
    move: 'rest', energy: [0.05, 0.9], pause: [1.2, 9], wary: 0.35, nibbleRate: 0.7,
    strike: { kind: 'load', window: 2, selfHook: 0.06 },
    fight: { strength: 1, stamina: 0.9, runSpeed: 3.2, runEvery: [2.2, 4.8], runFor: [0.6, 1.5], shake: 0.4, shakeHz: 2.4, style: 'runner' },
    note: 'It feeds off the bottom. Use small bait.'
  },
  quillback: {
    water: [5, 18], habitat: { mud: 1.4 },
    clue: 'A deep silver sucker with one long quill on its back.',
    name: 'Quillback', size: { median: 16, spread: 0.13, min: 10, max: 23, trophy: 20 },
    weight: { a: -3.362, b: 3.07 }, band: [0, 0.8], school: [1, 3], rate: 0.045,
    activity: { morning: 0.9, day: 1.0, night: 0.7 },
    sky: { dim: -0.05, wind: 0, cold: -0.1 },
    move: 'rest', energy: [0.05, 1.0], pause: [1, 9], wary: 0.45, nibbleRate: 0.7,
    strike: { kind: 'load', window: 1.9, selfHook: 0.05 },
    fight: { strength: 0.95, stamina: 0.9, runSpeed: 3.4, runEvery: [2.4, 5], runFor: [0.7, 1.6], shake: 0.4, shakeHz: 1.6, style: 'anchor' },
    note: 'Tiny bait, right on the mud.'
  },
  steelhead: {
    water: [16, 60], habitat: { reef: 1.3 },
    clue: 'A chrome rainbow. It noses around Superior river mouths.',
    name: 'Steelhead', size: { median: 23, spread: 0.16, min: 13, max: 33, trophy: 29 },
    weight: { a: -3.432, b: 3.0 }, band: [4, 18], school: [1, 2], rate: 0.14, clipped: 0.4,
    activity: { morning: 1.3, day: 0.9, night: 0.2 },
    sky: { dim: 0.12, wind: 0.12, cold: 0 },
    move: 'chase', energy: [0.6, 3.2], pause: [0.2, 2.6], wary: 0.45, nibbleRate: 0.3,
    strike: { kind: 'slam', window: 1.5, selfHook: 0.2 },
    fight: { strength: 1.1, stamina: 1.25, runSpeed: 8, runEvery: [1.6, 3.6], runFor: [0.8, 1.9], shake: 1.0, shakeHz: 3.6, style: 'runner' },
    note: 'Check the small fin near the tail. A clipped one was stocked.'
  },
  brooktrout: {
    water: [8, 36], habitat: { reef: 1.3, sand: 1.2 },
    clue: 'Pale worm tracks on a dark back, and red spots with blue rings. A rare native of Superior.',
    name: 'Brook Trout', size: { median: 15.5, spread: 0.17, min: 8, max: 25, trophy: 21 },
    weight: { a: -3.483, b: 3.103 }, band: [0.5, 8], school: [1, 2], rate: 0.045,
    activity: { morning: 1.2, day: 0.8, night: 0.4 },
    sky: { dim: 0.2, wind: 0.08, cold: 0 },
    move: 'wait', energy: [0.4, 2.4], pause: [0.5, 4], wary: 0.5, nibbleRate: 0.4,
    strike: { kind: 'thump', window: 1.6, selfHook: 0.1 },
    fight: { strength: 1.05, stamina: 1, runSpeed: 5, runEvery: [2, 4.2], runFor: [0.6, 1.4], shake: 1.1, shakeHz: 3.6, style: 'bulldog' },
    note: 'Look at it, then let it go. The season is closed all winter.'
  },
  browntrout: {
    water: [15, 48], habitat: { reef: 1.2, sand: 1.2 },
    clue: 'Butter gold, with black and red spots. It stays near shore in Superior.',
    name: 'Brown Trout', size: { median: 20, spread: 0.2, min: 11, max: 31, trophy: 27 },
    weight: { a: -3.422, b: 3.044 }, band: [0.5, 9], school: [1, 2], rate: 0.14,
    activity: { morning: 1.2, day: 0.7, night: 0.7 },
    sky: { dim: 0.28, wind: 0.12, cold: 0 },
    move: 'wait', energy: [0.5, 2.6], pause: [0.5, 4], wary: 0.55, nibbleRate: 0.3,
    strike: { kind: 'thump', window: 1.6, selfHook: 0.1 },
    fight: { strength: 1.1, stamina: 1.15, runSpeed: 5.5, runEvery: [2, 4.4], runFor: [0.7, 1.7], shake: 1.0, shakeHz: 3, style: 'bulldog' },
    note: 'They are shy.'
  },
  chinook: {
    water: [45, 140], habitat: {},
    clue: 'The king of the salmon. A winter one is pure luck.',
    name: 'Chinook Salmon', size: { median: 27, spread: 0.15, min: 17, max: 39, trophy: 35 },
    weight: { a: -3.243, b: 2.901 }, band: [8, 30], school: [1, 2], rate: 0.05,
    activity: { morning: 1.2, day: 0.9, night: 0.4 },
    sky: { dim: 0.15, wind: 0.1, cold: 0 },
    move: 'chase', energy: [1.0, 4.0], pause: [0.1, 2], wary: 0.35, nibbleRate: 0.1,
    strike: { kind: 'slam', window: 1.6, selfHook: 0.3 },
    fight: { strength: 0.95, stamina: 1.0, runSpeed: 8.5, runEvery: [2.4, 5], runFor: [1.0, 2.4], shake: 0.7, shakeHz: 2.6, style: 'runner' },
    note: 'Loosen the drag before it runs.'
  },
  ruffe: {
    water: [12, 27], habitat: { mud: 1.4 },
    clue: 'A small, spiny stowaway. It came to the Duluth harbor in a ship.',
    name: 'Ruffe', deep: true, size: { median: 5.2, spread: 0.14, min: 3, max: 8.5, trophy: 7.2 },
    weight: { a: -3.35, b: 3.1 }, band: [0, 1.2], school: [2, 5], rate: 0.12,
    activity: { morning: 0.8, day: 0.5, night: 1.3 },
    sky: { dim: 0.2, wind: 0, cold: 0 },
    move: 'quiver', energy: [0.05, 1.1], pause: [0.4, 5], wary: 0.15, nibbleRate: 1.6,
    strike: { kind: 'taps', window: 1.7, selfHook: 0.1 },
    fight: { strength: 0.8, stamina: 0.3, runSpeed: 1.3, runEvery: [1.4, 3], runFor: [0.2, 0.5], shake: 0.6, shakeHz: 8, style: 'flutter' },
    note: 'An invader. Its two back fins are joined, with no notch.'
  },
  goby: {
    water: [10, 27], habitat: { reef: 1.8, sand: 1.1 },
    clue: 'Frog eyes and a fat lip. Another harbor stowaway.',
    name: 'Round Goby', deep: true, size: { median: 4.6, spread: 0.16, min: 2.8, max: 8, trophy: 6.7 },
    weight: { a: -3.25, b: 3.1 }, band: [0, 0.4], school: [1, 3], rate: 0.09,
    activity: { morning: 0.9, day: 1.0, night: 0.8 },
    sky: { dim: 0, wind: 0, cold: -0.1 },
    move: 'quiver', energy: [0.05, 1.4], pause: [0.3, 6], wary: 0.1, nibbleRate: 1.4,
    strike: { kind: 'taps', window: 1.7, selfHook: 0.12 },
    fight: { strength: 0.75, stamina: 0.3, runSpeed: 1.1, runEvery: [1.6, 3.2], runFor: [0.2, 0.5], shake: 0.5, shakeHz: 7, style: 'flutter' },
    note: 'An invader. It sits right on the bottom.'
  }
};

// The weather can be a name, or what fish feel of it, from feel() in weather.js.
const felt = (time, air) => typeof air === 'string' ? feel(time, air) : air;
export const taken = (id, time, air) => mood(SPECIES[id].sky, felt(time, air));

// How well a depth and bottom suit a species, 0 to about 1.6. Walleye slide shallower in low
// light, the way they do on the real lake: at dawn, after dark, and part of the way on a gray day.
export function fits(id, spot, time, air) {
  const low = time !== 'day' ? 1 : Math.max(0, felt(time, air)?.dim ?? 0) * 0.7;
  const s = { ...SPECIES[id], ...spot.fish[id] }, up = id === 'walleye' ? 2.5 * low : 0, lo = s.water[0] - up, hi = s.water[1] - up / 2;
  const off = spot.depth < lo ? lo - spot.depth : spot.depth > hi ? spot.depth - hi : 0;
  return Math.exp(-((off / 3.2) ** 2)) * (s.habitat[spot.bottom] ?? 1);
}
export const population = (spot, time, air) => Object.fromEntries(Object.keys(spot.fish).map(id => [id, fits(id, spot, time, air) * SPECIES[id].rate * (spot.fish[id].rate ?? 1) * SPECIES[id].activity[time] * taken(id, time, air)]));

// A fish's name without the parts nobody says out loud.
export const shortName = id => SPECIES[id].name.replace(/^(Yellow|Northern|Lake|Largemouth|Freshwater|Common) (?!Trout)| Salmon$|(?<=mouth) Bass$/, '');
// One line on who likes this sky here and who does not, from the fish you `know`. Null if no fish stands out.
export function skyWord(spot, time, air, know) {
  const odds = population(spot, time, air), sum = Object.values(odds).reduce((a, b) => a + b, 0), l = Object.keys(odds).filter(id => know(id) && odds[id] / sum > 0.07).map(id => ({ id, k: taken(id, time, air) })).sort((a, b) => b.k - a.k), up = l[0], low = l.at(-1);
  const good = up?.k > 1.1 && `${shortName(up.id)} are ${SPECIES[up.id].band[1] > 2.4 ? 'up off the bottom and feeding' : 'feeding hard'}`, slow = low?.k < 0.9 && `${shortName(low.id)} are slow and sitting low`;
  return [good, slow].filter(Boolean).join('. ') || null;
}

export const weightFor = (id, inches) => {
  const { a, b } = SPECIES[id].weight;
  return Math.pow(10, a + b * Math.log10(inches));
};
