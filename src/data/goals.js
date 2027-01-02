// Challenges. All of them are optional, and each one is done once.
//
// at    how far along you are. `s` is the save and `t` is this trip, which starts on the
//       main menu and ends when you go back there. See `note` in goals.js for what they count.
// of    how many it takes. Left out, it takes one.
// pts   points toward your rank
// gear  something from GEAR in event.js. You keep it.
// wins  a lure or a bait, by its id. See src/box.js
// run   { lake, fish } for a streak: that many of one fish in a row on that lake. Made by `row` below.
import { SPECIES, shortName } from './species.js';
import { START } from './lures.js';
import { WEATHER } from './weather.js';
import { LAKES } from './lakes.js';

const got = (s, ...ids) => ids.some(id => s.journal[id]?.count), kinds = s => Object.keys(s.journal).filter(id => SPECIES[id]).length;
const inMonth = (t, month, ...ids) => (t.month === month ? ids.reduce((n, id) => n + (t.kind[id] ?? 0), 0) : 0);
const trophies = s => Object.values(s.journal).filter(e => e.sizes[4]).length;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], SALMON = ['laketrout', 'coho', 'steelhead', 'browntrout', 'chinook'];
const row = (name, of, fish, lake, pts) => ({ name, text: `Land ${WORDS[of]} ${shortName(fish).toLowerCase()} in a row on ${LAKES[lake].name}`, of, pts, run: { lake, fish }, at: s => (s.tally.runs[lake]?.fish === fish ? s.tally.runs[lake].n : 0) });
export const GOALS = {
  walleye: { name: 'First walleye', text: 'Land a walleye', pts: 50, at: s => +got(s, 'walleye') },
  ten: { name: 'Ten through the ice', text: 'Land ten fish, any kind, any day', of: 10, pts: 50, gear: 'auger-electric', at: s => s.landed },
  perch: { name: 'Perch supper', text: 'Land five perch in one trip', of: 5, pts: 75, at: (s, t) => t.kind.perch ?? 0 },
  mixed: { name: 'Mixed bag', text: 'Land three kinds of fish in one trip', of: 3, pts: 75, gear: 'box-tan', at: (s, t) => Object.keys(t.kind).length },
  dark: { name: 'After dark', text: 'Land a fish at night', pts: 50, gear: 'mitts-night', at: s => s.tally.night },
  storm: { name: 'Storm watch', text: 'Land three fish in one trip in heavy snow or wind', of: 3, pts: 75, gear: 'mitts-storm', at: (s, t) => t.storm },
  blind: { name: 'Feel your way', text: 'Land four fish in one trip with no flasher and no camera', of: 4, pts: 100, gear: 'rod-birch', at: (s, t) => t.blind },
  pair: { name: 'Two rods, two fish', text: 'Land a fish on each rod in one trip', of: 2, pts: 75, at: (s, t) => t.jig + t.second },
  flags: { name: 'Three flags', text: 'Land three fish on tip-ups in one trip', of: 3, pts: 75, at: (s, t) => t.flags },
  baits: { name: 'Bait shop regular', text: 'Land fish on five kinds of bait', of: 5, pts: 75, wins: 'grub', at: s => s.tally.baits.length },
  clean: { name: 'Easy does it', text: 'Land a fish over 5 pounds and never strain the line', pts: 100, at: s => s.tally.clean },
  lawyer: { name: 'The lawyer', text: 'Land an eelpout on Lake of the Woods', pts: 75, at: s => s.tally.pout },
  deep: { name: 'Way down there', text: 'Land a lake trout', pts: 100, wins: 'spawn', at: s => +got(s, 'laketrout') },
  gator: { name: 'Gator', text: `Land a trophy pike, ${SPECIES.pike.size.trophy} inches or longer`, pts: 200, gear: 'rod-pike', at: s => +!!s.journal.pike?.sizes[4] },
  giant: { name: 'Fish of a lifetime', text: 'Land a muskie or a sturgeon', pts: 250, at: s => +got(s, 'muskie', 'sturgeon') },
  old: { name: 'Hold on tight', text: 'Land a fish over 5 pounds on Old Timer or Uff Da', pts: 150, gear: 'mitts-old', at: s => s.tally.old },
  half: { name: 'Around the state', text: 'Land a fish on six lakes', of: 6, pts: 150, at: s => s.tally.lakes.length },
  all: { name: 'Every lake', text: `Land a fish on all ${Object.keys(LAKES).length} lakes`, of: Object.keys(LAKES).length, pts: 300, gear: 'box-map', at: s => s.tally.lakes.length },
  dozen: { name: 'A dozen kinds', text: 'Land 12 kinds of fish', of: 12, pts: 150, gear: 'pail-red', at: kinds },
  every: { name: 'The whole book', text: `Land all ${Object.keys(SPECIES).length} kinds of fish`, of: Object.keys(SPECIES).length, pts: 500, gear: 'pail-copper', at: kinds },
  fry: { name: 'Fish on Friday', text: 'Bring home three good suppers', of: 3, pts: 100, gear: 'pail-enamel', at: s => s.keep?.suppers ?? 0 },
  grow: { name: 'Let them grow', text: 'Let ten great or trophy fish go that you could have kept', of: 10, pts: 150, gear: 'rod-cedar', at: s => s.keep?.freed ?? 0 },
  wall: { name: 'Wall hangers', text: 'Land a trophy of three kinds', of: 3, pts: 300, gear: 'rod-copper', at: trophies },
  hat: { name: 'Hat trick', text: 'Land a walleye, a perch and a pike in one trip', of: 3, pts: 75, wins: 'lipless', at: (s, t) => ['walleye', 'perch', 'pike'].filter(id => t.kind[id]).length },
  dawn: { name: 'Dawn to dark', text: 'Land a fish in the morning, by day and at night', of: 3, pts: 75, at: s => s.tally.times.length },
  jumbo: { name: 'Foot-long perch', text: 'Land a perch 12 inches or longer', pts: 100, at: s => s.tally.jumbo },
  lures: { name: 'Every lure in the box', text: `Land a fish on all ${WORDS[Object.keys(START).length]} lures you start with`, of: Object.keys(START).length, pts: 100, wins: 'blade', at: s => s.tally.lures.filter(id => START[id]).length },
  spots: { name: 'Know your water', text: 'Land a fish at five spots on one lake', of: 5, pts: 100, at: s => Math.max(0, ...Object.keys(LAKES).map(l => s.tally.spots.filter(k => k.startsWith(`${l}:`)).length)) },
  busy: { name: 'No time for coffee', text: 'Land 15 fish in one trip', of: 15, pts: 150, at: (s, t) => Object.values(t.kind).reduce((a, b) => a + b, 0) },
  sky: { name: 'Any kind of sky', text: `Land a fish in all ${WORDS[Object.keys(WEATHER).length]} kinds of weather`, of: Object.keys(WEATHER).length, pts: 150, gear: 'box-storm', at: s => s.tally.airs.length },
  hundred: { name: 'A hundred fish', text: 'Land 100 fish, any kind, any day', of: 100, pts: 200, at: s => s.landed },
  slam: { name: 'Superior slam', text: 'Land a lake trout, a coho, a steelhead, a brown trout and a chinook', of: 5, pts: 300, gear: 'rod-steel', at: s => SALMON.filter(id => got(s, id)).length },
  // One for each month, and one for the whole winter
  firstice: { name: 'First ice', text: 'Land three walleye in one trip in late December', of: 3, pts: 100, at: (s, t) => inMonth(t, 'dec', 'walleye') },
  midwinter: { name: 'Heart of winter', text: 'Land four kinds of fish in one trip in mid January', of: 4, pts: 100, at: (s, t) => (t.month === 'jan' ? Object.keys(t.kind).length : 0) },
  run: { name: 'The eelpout run', text: 'Land four eelpout in one trip in mid February', of: 4, pts: 125, at: (s, t) => inMonth(t, 'feb', 'eelpout') },
  lastice: { name: 'Last ice', text: 'Land eight perch, crappie or sunfish in one trip in mid March', of: 8, pts: 125, at: (s, t) => inMonth(t, 'mar', 'perch', 'crappie', 'bluegill', 'pumpkinseed') },
  winter: { name: 'The whole winter', text: 'Land a fish in all four months', of: 4, pts: 150, at: s => s.tally.months.length },
  // Streaks, one for each lake. Pick a fish that can be most of the catch at one of its spots: npm run goals
  // checks that. `hot` comes last, so that the streak that finishes it counts.
  rowpike: row('True to its name', 2, 'pike', 'pike', 100),
  rowrice: row('Out in the rice', 3, 'bluegill', 'rice', 100),
  rowlotw: row('The other walleye', 4, 'sauger', 'lotw', 100),
  rowsuperior: row('Down in the dark', 4, 'laketrout', 'superior', 100),
  rowleech: row('Eelpout parade', 4, 'eelpout', 'leech', 100),
  rowvermilion: row('Granite and gold', 4, 'walleye', 'vermilion', 100),
  rowgull: row('Silver in the basin', 4, 'tullibee', 'gull', 100),
  rowminnetonka: row('Sunny side', 5, 'bluegill', 'minnetonka', 125),
  rowred: row('Walleye all day', 5, 'walleye', 'red', 125),
  rowfish: row('Crappie hour', 5, 'crappie', 'fish', 125),
  rowmillelacs: row('Rush hour', 6, 'walleye', 'millelacs', 150),
  rowwinnie: row('Jumbo line', 6, 'perch', 'winnie', 150),
  hot: { name: 'Hot hand', text: 'Finish six of the streaks', of: 6, pts: 250, gear: 'mitts-hot', at: s => Object.keys(s.goals).filter(k => GOALS[k].run).length }
};
