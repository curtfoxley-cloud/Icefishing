// Challenges. All of them are optional, and each one is done once.
//
// at    how far along you are. `s` is the save and `t` is this trip, which starts on the
//       main menu and ends when you go back there. See `note` in goals.js for what they count.
// of    how many it takes. Left out, it takes one.
// pts   points toward your rank
// gear  something from GEAR in event.js. You keep it.
import { SPECIES } from './species.js';
import { LAKES } from './lakes.js';

const got = (s, ...ids) => ids.some(id => s.journal[id]?.count), kinds = s => Object.keys(s.journal).filter(id => SPECIES[id]).length;
const trophies = s => Object.values(s.journal).filter(e => e.sizes[4]).length;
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
  baits: { name: 'Bait shop regular', text: 'Land fish on five kinds of bait', of: 5, pts: 75, at: s => s.tally.baits.length },
  clean: { name: 'Easy does it', text: 'Land a fish over 5 pounds and never strain the line', pts: 100, at: s => s.tally.clean },
  lawyer: { name: 'The lawyer', text: 'Land an eelpout on Lake of the Woods', pts: 75, at: s => s.tally.pout },
  deep: { name: 'Way down there', text: 'Land a lake trout', pts: 100, at: s => +got(s, 'laketrout') },
  gator: { name: 'Gator', text: `Land a trophy pike, ${SPECIES.pike.size.trophy} inches or longer`, pts: 200, gear: 'rod-pike', at: s => +!!s.journal.pike?.sizes[4] },
  giant: { name: 'Fish of a lifetime', text: 'Land a muskie or a sturgeon', pts: 250, at: s => +got(s, 'muskie', 'sturgeon') },
  old: { name: 'Hold on tight', text: 'Land a fish over 5 pounds on Old Timer or Uff Da', pts: 150, gear: 'mitts-old', at: s => s.tally.old },
  half: { name: 'Around the state', text: 'Land a fish on six lakes', of: 6, pts: 150, at: s => s.tally.lakes.length },
  all: { name: 'Every lake', text: `Land a fish on all ${Object.keys(LAKES).length} lakes`, of: Object.keys(LAKES).length, pts: 300, gear: 'box-map', at: s => s.tally.lakes.length },
  dozen: { name: 'A dozen kinds', text: 'Land 12 kinds of fish', of: 12, pts: 150, gear: 'pail-red', at: kinds },
  every: { name: 'The whole book', text: `Land all ${Object.keys(SPECIES).length} kinds of fish`, of: Object.keys(SPECIES).length, pts: 500, gear: 'pail-copper', at: kinds },
  fry: { name: 'Fish on Friday', text: 'Bring home three good suppers', of: 3, pts: 100, gear: 'pail-enamel', at: s => s.keep?.suppers ?? 0 },
  grow: { name: 'Let them grow', text: 'Let ten great or trophy fish go that you could have kept', of: 10, pts: 150, gear: 'rod-cedar', at: s => s.keep?.freed ?? 0 },
  wall: { name: 'Wall hangers', text: 'Land a trophy of three kinds', of: 3, pts: 300, gear: 'rod-copper', at: trophies }
};
