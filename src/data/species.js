// Species are pure data. The simulation, the fight and the fish art all read from here.
//
// size       length in inches: log-normal around `median`, clipped to [min, max]
// weight     lb = 10^(a + b * log10(inches)), published standard-weight curves
// water      lake depths the fish lives in, ft. `habitat` favours a kind of bottom
// band       feet off the bottom where the fish travels
// activity   multiplier by time of day
// energy     jigging energy the fish likes, in feet of lure travel per second [low, high]
// pause      seconds the lure must sit still before the fish commits [min, max]
// strike     how the bite feels on the spring bobber
export const SPECIES = {
  walleye: {
    water: [13, 27], habitat: { reef: 1.5, sand: 1.1 },
    clue: 'A gold fish with glass eyes. It likes rock and low light.',
    name: 'Walleye', size: { median: 16.5, spread: 0.24, min: 9, max: 31, trophy: 27 },
    weight: { a: -3.642, b: 3.180 }, band: [0.5, 5], school: [1, 3], rate: 1.0,
    activity: { morning: 1.25, day: 0.55, night: 1.0 },
    energy: [0.55, 1.9], pause: [0.9, 5], wary: 0.55, nibbleRate: 0.42,
    strike: { kind: 'thump', window: 1.7, selfHook: 0.05 },
    fight: { strength: 1.0, stamina: 1.0, runSpeed: 2.6, runEvery: [2.6, 5.5], runFor: [0.7, 1.6], shake: 0.9, shakeHz: 3.2, style: 'bulldog' },
    note: 'Lift, drop, then hold still. They hit on the pause.'
  },
  sauger: {
    water: [22, 36], habitat: { mud: 1.4 },
    clue: 'A dark-saddled cousin of the walleye. It stays deeper.',
    name: 'Sauger', size: { median: 12.5, spread: 0.17, min: 8, max: 19.5, trophy: 17 },
    weight: { a: -3.669, b: 3.187 }, band: [0.1, 2], school: [1, 4], rate: 1.0,
    activity: { morning: 0.9, day: 1.15, night: 0.8 },
    energy: [0.7, 2.4], pause: [0.5, 4], wary: 0.35, nibbleRate: 0.5,
    strike: { kind: 'rap', window: 1.4, selfHook: 0.06 },
    fight: { strength: 0.95, stamina: 0.7, runSpeed: 2.2, runEvery: [2.2, 4.5], runFor: [0.4, 0.9], shake: 1.0, shakeHz: 4.4, style: 'bulldog' },
    note: 'Keep it within two feet of the mud.'
  },
  perch: {
    water: [7, 24], habitat: { mud: 1.2, sand: 1.2, weeds: 1.2 },
    clue: 'Striped, and never alone. Try the shallower spots.',
    name: 'Yellow Perch', size: { median: 8.6, spread: 0.18, min: 5, max: 14.5, trophy: 12.5 },
    weight: { a: -3.506, b: 3.230 }, band: [0.2, 3.5], school: [3, 6], rate: 0.75,
    activity: { morning: 0.9, day: 1.35, night: 0.08 },
    energy: [0.2, 1.2], pause: [0.25, 3], wary: 0.25, nibbleRate: 1.5,
    strike: { kind: 'taps', window: 1.5, selfHook: 0.08 },
    fight: { strength: 0.8, stamina: 0.4, runSpeed: 1.5, runEvery: [1.4, 3], runFor: [0.25, 0.6], shake: 0.7, shakeHz: 7.5, style: 'flutter' },
    note: 'Small quivers. Wait through the taps for the real pull.'
  },
  pike: {
    water: [4, 15], habitat: { weeds: 3.4, sand: 1.5 },
    clue: 'Something long hunts the shallow weeds.',
    name: 'Northern Pike', size: { median: 25, spread: 0.24, min: 15, max: 45, trophy: 38 },
    weight: { a: -3.745, b: 3.096 }, band: [1.5, 12], school: [1, 1], rate: 0.24,
    activity: { morning: 1.1, day: 1.1, night: 0.12 },
    energy: [1.4, 4.5], pause: [0, 1.6], wary: 0.2, nibbleRate: 0.08,
    strike: { kind: 'slam', window: 1.6, selfHook: 0.4 },
    fight: { strength: 1.1, stamina: 1.35, runSpeed: 7.5, runEvery: [2.6, 6], runFor: [1.0, 2.6], shake: 0.6, shakeHz: 2.2, style: 'runner' },
    note: 'Big lifts bring them in. Let the drag work.'
  },
  eelpout: {
    water: [20, 40], habitat: { reef: 1.2, mud: 1.1 },
    clue: 'Ugly, and proud of it. Deep water, after dark.',
    name: 'Eelpout', size: { median: 21, spread: 0.18, min: 13, max: 34, trophy: 29 },
    weight: { a: -3.454, b: 2.898 }, band: [0, 0.8], school: [1, 2], rate: 0.8,
    activity: { morning: 0.15, day: 0.04, night: 1.15 },
    energy: [0.5, 3.0], pause: [1.2, 9], wary: 0.12, nibbleRate: 0.3,
    strike: { kind: 'load', window: 2.6, selfHook: 0.15 },
    fight: { strength: 1.05, stamina: 0.8, runSpeed: 1.3, runEvery: [3.5, 7], runFor: [1.2, 2.4], shake: 0.35, shakeHz: 1.1, style: 'anchor' },
    note: 'Pound the bottom after dark, then let it lie.'
  },
  whitefish: {
    water: [29, 42], habitat: { mud: 1.1 },
    clue: 'Bright silver. It lives in the deepest water on the lake.',
    name: 'Lake Whitefish', size: { median: 18, spread: 0.15, min: 11, max: 28, trophy: 24 },
    weight: { a: -3.688, b: 3.224 }, band: [0.5, 6], school: [2, 4], rate: 0.9,
    activity: { morning: 1.1, day: 1.1, night: 0.45 },
    energy: [0.25, 1.3], pause: [0.5, 3.5], wary: 0.6, nibbleRate: 0.8,
    strike: { kind: 'rap', window: 1.4, selfHook: 0.04 },
    fight: { strength: 1.0, stamina: 1.1, runSpeed: 4.6, runEvery: [2, 4.5], runFor: [0.6, 1.4], shake: 0.5, shakeHz: 3.8, style: 'runner' },
    note: 'Small flutters, then a short pause.'
  }
};

// How well a depth and bottom suit a species, 0 to about 1.6. Walleye slide
// shallower in low light, the way they do on the real lake.
export function fits(id, spot, time) {
  const s = SPECIES[id], up = id === 'walleye' && time !== 'day' ? 2.5 : 0, lo = s.water[0] - up, hi = s.water[1] - up / 2;
  const off = spot.depth < lo ? lo - spot.depth : spot.depth > hi ? spot.depth - hi : 0;
  return Math.exp(-((off / 3.2) ** 2)) * (s.habitat[spot.bottom] ?? 1);
}
export const population = (spot, time) => Object.fromEntries(Object.keys(SPECIES).map(id => [id, fits(id, spot, time) * SPECIES[id].rate * SPECIES[id].activity[time]]));

export const weightFor = (id, inches) => {
  const { a, b } = SPECIES[id].weight;
  return Math.pow(10, a + b * Math.log10(inches));
};
