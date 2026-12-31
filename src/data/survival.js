// Survival: one day on Lake of the Woods, out from Wheelers Point and back. Tune it here. The rules that
// use these numbers are in sim/survival.js, and `npm run survival` plays thousands of days with them.
//
// Hours are on a 24 hour clock. Gas is counted in miles, because that is what the player needs to know.
export const SURVIVAL = {
  when: [1, 15],
  start: 8, dark: 17, late: 18.5,                                // you leave, the light is gone, they come looking
  pace: 36,                                                      // how many times faster than life the clock runs on the ice. The day is 15 real minutes
  bites: 1.5,                                                    // how much sooner fish come by than on an ordinary day, because the day is short
  mph: 25, road: 1.35,                                           // riding, and how much longer the staked road is than the straight way
  hole: 2, heat: 5,                                              // miles of gas for a hole with the gas auger, and for an hour of the heater
  kit: { food: 1, cups: 3, bait: 7, lures: 3 },                  // what everybody starts with, and the lake's own gas
  picks: 3,                                                      // how many extra things fit on the sled
  cold: { base: 0.08, degree: 0.003, wind: 0.055, ride: 1.4, night: 1.35, screen: 0.4, heater: 0.36, meal: 0.35 },     // warmth lost in an hour, and what gives it back
  // A cup of coffee: the warmth it gives at once, how long it keeps working in hours, and how much of the cold still
  // gets through while it does. The thermos cools all day, and by dark a cup does `last` of what it did at the start
  coffee: { lift: 0.1, hours: 0.75, slow: 0.5, last: 0.5 },
  wet: { chill: 0.9, dry: 4, heater: 0.8, change: 0.1 },         // soaked to the skin: how much faster you lose heat, hours to dry out on your own and by the heater, and what dry clothes give back
  fry: { warm: 0.4, hours: 0.3 },                                // cooking a fish on the heater
  work: 0.06,                                                    // the warmth in drilling a hole by hand
  // Wear. Your blades, line and heater go from 1, like new, to 0. `inch` is the edge a blade loses in an inch of ice.
  // `fish` is what any fish takes off the line, `heavy` is what a big one adds, `strain` is for running in the red, and
  // `teeth` is for a pike. `burn` is what an hour of heat puts in the burner, and wind makes it `gust` times as much.
  // `dull` and `weak` are what is left of the auger's speed and the line's strength at 0. `thirst` is the extra gas for a hole
  // with a dull gas auger. `note` is where you hear about it, and `mend` is where Camp lets you fix it
  wear: { inch: 0.011, fish: 0.025, heavy: 0.06, strain: 0.2, teeth: 0.12, burn: 0.3, gust: 1.5, dull: 0.4, weak: 0.5, thirst: 1.5, note: 0.45, mend: 0.8 },
  fix: { edge: 0.25, line: 0.1, burn: 0.25, tools: 0.35 },       // hours to put each one right, and the share of that with a tool roll
  plunge: { warm: 0.35, gas: 6, bait: 0.5 },                     // what breaking through costs at once. `bait` is the share you lose. Then you are wet
  drag: { clear: 1, overcast: 1, snow: 1.1, heavy: 1.35, windy: 1.15, fog: 1.1 },     // how much slower and thirstier the ride gets
  pay: { fish: 2, goal: 30, bonus: 0.5 }                         // dollars for a fish you bring home and for the goal, and the goal's share of extra points
};
// The lakes you can take a trip on. `landing` is where a trip starts and ends, and its `place` is on the lake's
// chart. `gas` is what you start with, and `can` is what a gas can adds. `gear` is what your first win there gets you.
// `crack` is for a lake where wind breaks the ice: hours of wind until a crack cuts the staked road, and
// hours after the wind drops until the road is open again.
const landing = o => ({ id: 'landing', bottom: 'sand', fish: {}, ...o });
export const TRIPS = {
  lotw: { gas: 44, can: 20, from: 'Wheelers Point', gear: 'mitts-beaver', goals: ['eyes', 'kinds', 'long', 'mess', 'places'], say: 'Long rides. Gas is what you run out of.',
    landing: landing({ name: 'Wheelers Point', place: [488, 576], depth: 8, ice: [26, 34], view: 0.1, scene: { road: true, ridge: 0, folk: [1, 0.9, 0, 0] } }) },
  red: { gas: 28, can: 12, from: 'Waskish', gear: 'pail-wind', goals: ['limit', 'perch', 'pile', 'three'], crack: { after: 0.9, heal: 2 }, say: 'Short rides and big wind. When it blows, the ice cracks and the staked road closes.',
    landing: landing({ name: 'Waskish', place: [486, 262], depth: 4, ice: [24, 32], view: -1.5, scene: { road: true, ridge: 0, folk: [1, 0.9, 0, 0] } }) }
};
export const tripOn = lake => TRIPS[lake] ?? TRIPS.lotw;

// What you can pack. `add` goes on top of the kit, and `has` is a thing you either have or don't
export const PACK = {
  gas: { name: 'Gas can', does: 'More miles', can: true },
  food: { name: 'Hotdish and coffee', does: 'Two more hot meals and three more cups', add: { food: 2, cups: 3 } },
  heater: { name: 'Heater', does: 'Warms you, dries you and cooks a fish. It burns gas', has: true },
  bait: { name: 'Bait bucket', does: '7 more baits', add: { bait: 7 } },
  lures: { name: 'Lure box', does: '3 more lures', add: { lures: 3 } },
  spud: { name: 'Ice chisel', does: 'Puts flags by the thin ice when you ride straight across', has: true },
  screen: { name: 'Windbreak', does: 'You lose heat much slower at the hole', has: true },
  dry: { name: 'Dry clothes', does: 'Change once if you break through the ice', has: true },
  tools: { name: 'Tool roll', does: 'Fix your auger, line and heater in a third of the time', has: true }
};
export const USUAL = ['gas', 'food', 'heater'];                  // packed until you change it

// One of these is the goal for the day. Finish it and get home, and you win. `word` is what the corner of the screen counts. `n` reads the pail and says how far along it is,
// and `so` can say it in a better way
const count = (...ids) => p => p.filter(f => ids.includes(f.id)).length;
const spots = p => new Set(p.map(f => f.spot)).size;
export const GOALS = {
  eyes: { text: 'Bring home 5 walleye or sauger', of: 5, word: 'walleye or sauger', n: count('walleye', 'sauger') },
  kinds: { text: 'Bring home 4 kinds of fish', of: 4, word: 'kinds of fish', n: p => new Set(p.map(f => f.id)).size },
  long: { text: 'Bring home a fish of 18 inches or more', of: 1, word: 'fish over 18 inches', n: p => p.filter(f => f.length >= 18).length,
    so: p => { const best = Math.max(0, ...p.map(f => f.length)); return { share: best / 18, now: best ? `Longest ${Math.floor(best * 4) / 4} of 18 in` : 'One fish, 18 in or more' }; } },
  mess: { text: 'Bring home 8 fish', of: 8, word: 'fish', n: p => p.length },
  places: { text: 'Bring home fish from 2 spots', of: 2, word: 'spots', n: spots },
  limit: { text: 'Bring home 4 walleye', of: 4, word: 'walleye', n: count('walleye') },
  perch: { text: 'Bring home 5 perch', of: 5, word: 'perch', n: count('perch') },
  pile: { text: 'Bring home 10 fish', of: 10, word: 'fish', n: p => p.length },
  three: { text: 'Bring home fish from 3 spots', of: 3, word: 'spots', n: spots }
};
