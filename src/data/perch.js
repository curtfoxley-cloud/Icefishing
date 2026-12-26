import { LAKES } from './lakes.js';

// The Perch Power Hour: late March on Lake Winnibigoshish, when the perch school up before
// the ice goes out. Tune it here. Distances are in metres and times are in seconds.
export const PERCH = {
  minutes: 10, jumbo: 11,                                        // a jumbo is this long, in inches
  good: 10,                                                      // perch in the pail that make a good day
  stay: [50, 80], swim: [5, 9], schools: 2,                      // how long a school sits under a hole, and how long it takes to the next
  pace: 9, idle: 0.12,                                           // how often fish come by with a school under you, and without one
  shout: [5, 9]                                                  // when the kids find out a school is there
};
// The holes, drilled that morning by somebody's uncle. North is -z.
export const HOLES = [[0, 0, 14], [15, -7, 13], [-14, -9, 15], [4, -21, 16], [-24, 7, 12], [25, 9, 12], [-9, 17, 13], [12, 20, 14], [-17, -26, 17], [22, -25, 18]].map(([x, z, depth], i) => ({ n: i + 1, x, z, depth }));

// Who is under the hole. A school is nearly all perch. Between schools, little comes by.
const mix = o => Object.fromEntries(Object.entries(o).map(([id, rate]) => [id, { water: [1, 99], rate }]));
export const SCHOOL = { ...mix({ perch: 1, walleye: 0.05, tullibee: 0.08 }), perch: { water: [1, 99], rate: 1, size: { median: 9.8, spread: 0.16, max: 14.5 } } };
export const STRAYS = mix({ perch: 0.12, tullibee: 0.4, pike: 0.3, walleye: 0.2, eelpout: 0.4 });

// By late March the inland season is closed for these, from the DNR's 2026 rules. Perch stay
// open all year, 20 a day. Tullibee and eelpout are open too.
const CLOSED = ['walleye', 'sauger', 'pike', 'bass', 'smallmouth', 'muskie'];
export const closed = id => CLOSED.includes(id);

export const lake = () => LAKES.winnie ?? LAKES.leech;           // Leech stands in until Winnie is built
export const ready = () => !!LAKES.winnie;
export const SKIES = { clear: 'Sunny, 43°F', overcast: 'Gray and soft, 37°F' };

export const SHOUTS = ['Got one! Got one!', 'They’re here! Hurry up!', 'Dad! Dad! It’s a jumbo!', 'It’s wiggling! Take it off!', 'Over here! They’re stacked up!', 'I got two in a row!', 'Grandpa! Bring the pail!'];
export const CHAT = [
  ['We drove up right after church', 'A dad in rubber boots'], ['I named that one Kevin. Then I let him go', 'A kid, age six'], ['Keep your socks dry. That’s the whole secret', 'A grandma on a pail'],
  ['Ice is still two feet thick. It just looks bad', 'Somebody’s uncle'], ['My mittens are in the hole', 'A kid, age five'], ['When your screen goes blank, get up and move', 'An old-timer'],
  ['Fish fry at our place. Bring your own fork', 'A neighbor'], ['I’m not cold. I’m wearing a T-shirt', 'A teenager, in a T-shirt'], ['She’s caught nine. I’ve caught a cold', 'A dad on a pail']
];
