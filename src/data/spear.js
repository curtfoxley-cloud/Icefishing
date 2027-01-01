import { ruleFor } from './limits.js';

// Every number for dark house spearing. The rules are in src/sim/spear.js.
//
// Mille Lacs, winter 2026-27: 5 pike a day, none over 30 inches, and spearing ends February 28, 2027.
// The spear follows the same size and count as the hook, so both come from limits.js. Checked December 31, 2026
// on fishingmillelacs.com/regulations, which quotes the DNR's page and its notice of November 23, 2026.
// A lighted decoy is legal, but a light to see or draw fish is not, so the house stays dark.
const pike = ruleFor('millelacs', 'pike');
export const SPEAR = {
  max: pike.max, limit: pike.n, strikes: 3,      // the third fine ends the day
  rest: -0.7,                                    // the tines wait this far under the water
  fast: 15, slow: 7.5, drag: 1.3,                // feet a second as it leaves the hand, and as it sinks
  hand: 6.5, quiet: 1.5, stir: 0.95,             // how fast the hand moves, how fast is still quiet, and what noise costs
  react: [0.6, 0.16],                            // seconds until a calm fish goes, and a jumpy one
  reach: 0.3                                     // half the width of the head
};
// The game's three settings, for the spear. call: how often something comes by. shy: how fast it takes fright.
// react: how long you have after the throw. hold: how long it stays to look. tear: how fast a speared pike rips
// loose when you pull while it thrashes. In Easygoing it never does.
export const TEMPER = {
  normal: { call: 1, shy: 0.9, react: 1.05, hold: 1, tear: 0 }, old: { call: 1, shy: 1.3, react: 0.82, hold: 0.8, tear: 1 }, uffda: { call: 0.28, shy: 1.45, react: 0.76, hold: 0.7, tear: 1.25 }
};
// The decoy. A tap is a tug: it hops and darts the way its nose points. A push swims it that way, and how far you
// push is how hard it works. It never circles by itself. `reach` is how far the line lets it go. Work past `hard`
// calls pike from the farthest, but scares one that is close. Under `quiet` a pike loses interest. The meter on the
// screen has the same two marks.
export const TUG = { dart: 2.7, hop: 0.24, stop: 2.1, swim: 2.6, quick: 9, spin: 8, reach: 1.25, stir: 0.3, push: 0.56, rest: 0.45, quiet: 0.1, hard: 0.72 };
// A speared pike thrashes only while you pull. Let up for `calm` seconds and it quits, and you can pull again. Hold on
// past `grace` and the tines start to slip. `gap` is the time between thrashes, `most` is the longest one, and
// `heal` is how fast the hold comes back.
export const THRASH = { first: 0.8, gap: [1, 1.7], grace: 0.35, calm: 0.15, most: 1.9, heal: 0.25, slip: 0.12 };
export const SPOT = 'wahkon', HOUSE = 'millelacs';
export const DAY = { minutes: 6, from: 8, to: 12, season: [2, 28] };
export const VISIT = {
  every: [13, 26], idle: 0.22, call: 1.3,
  who: [['pike', 0.74], ['perch', 0.13], ['walleye', 0.09], ['muskie', 0.04]],
  size: { pike: { median: 27, spread: 0.2, min: 18, max: 45 }, walleye: { median: 16, spread: 0.2, min: 11, max: 27 }, muskie: { median: 41, spread: 0.12, min: 32, max: 52 } }
};
export const PTS = { clean: 15, pass: 5 }, FINE = { steps: [50, 100, 150], muskie: 2 };
// PTS is in points. A fine is in dollars and comes out of the bank. Each one in a morning costs more than the
// last, and a muskie costs double. What the bank can't cover you owe, and the warden holds your spear until it is paid.
// All of them are 10 inches long, so three of them make 30.
export const DECOYS = {
  perch: { name: 'Perch', about: 'Pike stay and stare the longest.', call: 1, hold: 1.3, scare: 0, size: 1 },
  redwhite: { name: 'Red and white', about: 'Brings pike in fastest. Makes shy ones nervous.', call: 1.4, hold: 1, scare: 0.2, size: 1 },
  sucker: { name: 'Sucker', about: 'Brings fewer pike, but bigger ones.', call: 0.8, hold: 1.05, scare: -0.05, size: 1.13 },
  painted: { name: 'Painted', about: 'Rare. Calls the biggest pike, and they stay to look.', call: 1, hold: 1.2, scare: 0, size: 1.2, prize: true }
};
