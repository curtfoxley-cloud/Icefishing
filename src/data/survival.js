// Survival: one day on Lake of the Woods, out from Wheelers Point and back. Tune it here. The rules that
// use these numbers are in sim/survival.js, and `npm run survival` plays thousands of days with them.
//
// Hours are on a 24 hour clock. Gas is counted in miles, because that is what the player needs to know.
export const SURVIVAL = {
  lake: 'lotw', when: [1, 15],
  start: 8, dark: 17, late: 18.5,                                // you leave, the light is gone, they come looking
  pace: 36,                                                      // how many times faster than life the clock runs on the ice. The day is 15 real minutes
  bites: 1.5,                                                    // how much sooner fish come by than on an ordinary day, because the day is short
  mph: 25, road: 1.35,                                           // riding, and how much longer the staked road is than the straight way
  hole: 2, heat: 5,                                              // miles of gas for a hole with the gas auger, and for an hour of the heater
  kit: { gas: 44, food: 1, bait: 7, lures: 3 },                  // what everybody starts with
  picks: 3,                                                      // how many extra things fit on the sled
  cold: { base: 0.05, degree: 0.003, wind: 0.055, ride: 1.4, night: 1.35, screen: 0.4, heater: 0.36, meal: 0.35 },     // warmth lost in an hour, and what gives it back
  plunge: { warm: 0.45, gas: 6, bait: 0.5 },                     // what breaking through costs. `bait` is the share you lose
  drag: { clear: 1, overcast: 1, snow: 1.1, heavy: 1.35, windy: 1.15, fog: 1.1 },     // how much slower and thirstier the ride gets
  pay: { fish: 2, goal: 30, bonus: 0.5 }                         // dollars for a fish you bring home and for the goal, and the goal's share of extra points
};
// Where the trip starts and ends: on the ice off Wheelers Point, by the mouth of the Rainy River. `place` is on the lake's chart
export const LANDING = { id: 'landing', name: 'Wheelers Point', place: [488, 576], depth: 8, bottom: 'sand', fish: {}, ice: [26, 34], view: 0.1, scene: { road: true, ridge: 0, folk: [1, 0.9, 0, 0] } };

// What you can pack. `add` goes on top of the kit, and `has` is a thing you either have or don't
export const PACK = {
  gas: { name: 'Gas can', does: '20 more miles', add: { gas: 20 } },
  food: { name: 'Thermos and hotdish', does: 'Two more hot meals', add: { food: 2 } },
  heater: { name: 'Heater', does: 'Keeps you warm while you fish. It burns gas', has: true },
  bait: { name: 'Bait bucket', does: '7 more baits', add: { bait: 7 } },
  lures: { name: 'Lure box', does: '3 more lures', add: { lures: 3 } },
  spud: { name: 'Ice chisel', does: 'Puts flags by the thin ice when you ride straight across', has: true },
  screen: { name: 'Windbreak', does: 'You lose heat much slower at the hole', has: true }
};
export const USUAL = ['gas', 'food', 'heater'];                  // packed until you change it

// One of these is the goal for the day. Finish it and get home, and you win. `word` is what the corner of the screen counts. `n` reads the pail and says how far along it is
const count = (...ids) => p => p.filter(f => ids.includes(f.id)).length;
export const GOALS = {
  eyes: { text: 'Bring home 5 walleye or sauger', of: 5, word: 'walleye or sauger', n: count('walleye', 'sauger') },
  kinds: { text: 'Bring home 4 kinds of fish', of: 4, word: 'kinds of fish', n: p => new Set(p.map(f => f.id)).size },
  long: { text: 'Bring home a fish of 18 inches or more', of: 1, word: 'fish over 18 inches', n: p => p.filter(f => f.length >= 18).length },
  mess: { text: 'Bring home 8 fish', of: 8, word: 'fish', n: p => p.length },
  places: { text: 'Bring home fish from 2 spots', of: 2, word: 'spots', n: p => new Set(p.map(f => f.spot)).size }
};
