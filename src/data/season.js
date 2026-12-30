import { LAKES } from './lakes.js';
import { MONTHS } from './months.js';
import { SPECIES } from './species.js';

// What each month changes about the lakes. months.js says which months there are and their dates.
// January is the game as lakes.js has it, so it has no entry here. A month with no entry only
// brings its date.
//
// ice     thickness, against January. `least` is the thinnest, in inches: 5 to 7 carries a snowmobile
// bare    how much bare ice shows, at least
// black   how far that ice goes from blue to clear and black, and how wide it is. 0 to 1
// warm    degrees F against January. It is for the thermometer. The fish do not feel it, because
//         weather.js measures cold against what is usual
// sun     degrees added to the height of the midday sun
// air     how common each kind of weather is, against the lake's usual
// fish    [how deep, how many], against January. 0.6 is much shallower
// crowd   the share of the neighbors who are out
// houses  what stands around you, in place of what lakes.js says
// roads   lakes with a plowed road. The others have none, and no town
// hub     lakes whose own fish house is too heavy for the ice. A pop-up tent stands in
// shut    lakes where only the spots marked `inside` are safe
// ground  what a spot says it is, and `about` what the lake map says, where January's words would be wrong
export const SEASON = {
  dec: {
    ice: 0.45, least: 6, bare: 0.9, black: 1, warm: 3, sun: -2, crowd: 0.6,
    air: { snow: 1.4, overcast: 1.2, heavy: 0.6 },
    fish: { walleye: [0.6, 1.15], perch: [0.8, 1], pike: [0.9, 1.25], crappie: [0.75, 1], bluegill: [0.9, 1.15], eelpout: [1, 0.5] },
    houses: { wheels: 'tents', city: 'tents', crowd: 'tents', cabins: 'tents', some: 'quiet', reservoir: 'quiet', town: 'few', lone: 'few' },
    roads: ['lotw'], hub: ['minnetonka', 'leech', 'red', 'vermilion', 'fish', 'millelacs'], shut: ['superior'],
    ground: { main: 'on sand, where the main road will go' },
    about: {
      superior: 'Off Duluth, in sight of the Lift Bridge. The harbor is frozen. The big lake outside the canal is not safe yet.',
      millelacs: 'The city on the ice is still parked on shore. For now it is you, a few tents, and walleye.',
      red: 'Flat, shallow and huge. The big houses are waiting for thicker ice. The walleye are not.'
    }
  }
};
// The months you can pick on the main menu, in order.
export const OPEN = ['dec', 'jan'];

// The name of a month in the middle of a sentence
export const midline = month => MONTHS[month].label.replace(/^./, c => c.toLowerCase());

// Move a fish up or down in the lake. The deep end moves half as far, so the range gets wider.
function shift(id, fish, [deep, many]) {
  const [lo, hi] = fish.water ?? SPECIES[id].water;
  return { ...fish, water: deep < 1 ? [lo * deep, Math.max(hi * (1 + deep) / 2, lo * deep + 3)] : [lo, hi], rate: (fish.rate ?? 1) * many };
}
const inches = (S, v) => Math.max(S.least, Math.round(v * S.ice));
function build(id, month) {
  const L = LAKES[id], S = SEASON[month], road = S.roads.includes(id), fish = Object.fromEntries(Object.entries(L.fish).map(([k, f]) => [k, S.fish[k] ? shift(k, f, S.fish[k]) : f])), air = { ...L.air };
  for (const [k, v] of Object.entries(S.air)) air[k] = (air[k] ?? 1) * v;
  // `month` in the look tells the shore and the houses what time of the season they stand in
  const look = { ...L.look, month, houses: S.houses[L.look.houses] ?? L.look.houses, road: L.look.road && road, bare: Math.max(L.look.bare, S.bare), black: S.black ?? 0 }; if (!road) delete look.city;
  const spots = L.spots.filter(s => !S.shut.includes(id) || s.inside).map(s => {
    const o = { ...s, fish, ice: [inches(S, s.ice[0]), inches(S, s.ice[1]) + 1] }; if (S.ground[s.id]) o.ground = S.ground[s.id]; if (!s.scene) return o;
    const c = o.scene = { ...s.scene }; if (!road) { delete c.city; if (c.road) c.road = false; } if (c.bare !== undefined) c.bare = Math.max(c.bare, S.bare); if (c.folk) c.folk = [c.folk[0] * S.crowd, ...c.folk.slice(1)]; return o;
  });
  return { ...L, fish, air, look, spots, about: S.about[id] ?? L.about, house: S.hub.includes(id) ? { style: 'hub', is: 'a pop-up hub tent, until the ice can hold the big house' } : L.house };
}
const made = {};
// A lake as it is in a month. It is the same object every time, so a new one means a real change.
export const lakeIn = (id, month) => (SEASON[month] ? (made[`${id}.${month}`] ??= build(id, month)) : LAKES[id]);
export const warmIn = month => SEASON[month]?.warm ?? 0;
export const sunIn = month => SEASON[month]?.sun ?? 0;
