import { LAKES, fishAt } from './lakes.js';
import { MONTHS } from './months.js';
import { SPECIES } from './species.js';
import { isShut, placeOf } from './limits.js';

// What each month changes about the lakes. months.js says which months there are and their dates.
// January is the game as lakes.js has it, so it has no entry here. A month with no entry only
// brings its date.
//
// ice     thickness, against January, on a lake with no `grow` of its own. `least` is the thinnest, in inches: 5 to 7 carries a snowmobile
// says    a few words for the page where you pick the month
// bare    how much bare ice shows, at least. `deep` is the share that new snow leaves
// black   how far that ice goes from blue to clear and black, and how wide it is. 0 to 1
// wet     how gray the ice is and how much water stands on it, 0 to 1
// packed  how many houses and tents stand at a spot, against its `homes` in January. The extra ones fill the gaps
// warm    degrees F against January. It is for the thermometer. The fish do not feel it, because
//         weather.js measures cold against what is usual
// sun     degrees added to the height of the midday sun
// air     how common each kind of weather is, against the lake's usual
// fish    [how deep, how many], against January. 0.6 is much shallower
// closed  the share that still bite of a fish whose season has ended since January. They all go back, so
//         a trip should not be full of them
// crowd   the share of the neighbors who are out
// houses  what stands around you, in place of what lakes.js says
// roads   lakes with a plowed road. The others have none, and no town. Left out, every road is open
// hub     lakes whose own fish house is too heavy for the ice. A pop-up tent stands in, and `why` says so
// shut    lakes where only the spots marked `inside` are safe
// ground  what a spot says it is, and `about` what the lake map says, where January's words would be wrong
export const SEASON = {
  dec: {
    says: 'Thin, dark ice. Walleye up shallow',
    ice: 0.45, least: 6, bare: 0.9, black: 1, warm: 3, sun: -2, crowd: 0.6,
    air: { snow: 1.4, overcast: 1.2, heavy: 0.6 },
    fish: { walleye: [0.6, 1.15], perch: [0.8, 1], pike: [0.9, 1.25], crappie: [0.75, 1], bluegill: [0.9, 1.15], eelpout: [1, 0.5] },
    houses: { wheels: 'tents', city: 'tents', crowd: 'tents', cabins: 'tents', some: 'quiet', reservoir: 'quiet', town: 'few', lone: 'few' },
    roads: ['lotw'], hub: ['minnetonka', 'leech', 'red', 'vermilion', 'fish', 'millelacs'], why: 'until the ice can hold the big house', shut: ['superior'],
    ground: { main: 'on sand, where the main road will go' },
    about: {
      superior: 'Off Duluth, in sight of the Lift Bridge. The harbor is frozen. The big lake outside the canal is not safe yet.',
      millelacs: 'The city on the ice is still parked on shore. For now it is you, a few tents, and walleye.',
      red: 'Flat, shallow and huge. The big houses are waiting for thicker ice. The walleye are not.'
    }
  },
  // The eelpout gather on shallow rock and sand to spawn, and everyone with a house is out
  feb: {
    says: 'Deep snow, thick ice and the eelpout run',
    ice: 1.15, deep: 0.5, warm: 5, sun: 8, crowd: 1.25, packed: 1.5,
    air: { windy: 1.4, clear: 1.25 },
    fish: { eelpout: [0.6, 1.9], perch: [0.95, 1.1] },
    about: { leech: 'Bays, points and humps. The eelpout come up to spawn this month, and they bite all night.' }
  },
  // The south has to have its houses off by the first Monday in March, and the north by the third
  mar: {
    says: 'Sun and meltwater. Perch and crappie move up. Most walleye are closed',
    ice: 1.2, bare: 0.7, wet: 1, warm: 17, sun: 18, crowd: 0.8, closed: 0.25,
    air: { fog: 1.6, clear: 1.5, heavy: 0.3, snow: 0.7 },
    fish: { perch: [0.75, 1.7], crappie: [0.65, 1.6], bluegill: [0.85, 1.4], pumpkinseed: [0.85, 1.3], pike: [0.7, 1.2], eelpout: [0.7, 1], whitefish: [1, 1.2], tullibee: [0.9, 1.3] },
    houses: { city: 'tents', crowd: 'tents', town: 'tents' },
    roads: ['lotw', 'leech', 'red', 'fish', 'winnie'], hub: ['minnetonka', 'millelacs'], why: 'now that the big houses are off the ice',
    ground: { main: 'on sand, where the main road was' },
    about: {
      millelacs: 'The city went home for the year. The perch are moving up, and the walleye are closed.',
      red: 'Flat, shallow and huge. The walleye are closed, so the crappie get your attention.',
      minnetonka: 'Bays west of Minneapolis. The houses are gone, and the sunfish and crappie are moving up.'
    }
  }
};
// The months you can pick on the main menu, in order.
export const OPEN = ['dec', 'jan', 'feb', 'mar'];

// The name of a month in the middle of a sentence
export const midline = month => MONTHS[month].label.replace(/^./, c => c.toLowerCase());

// Move a fish up or down in the lake. The deep end moves half as far, so the range gets wider.
function shift(id, fish, [deep, many]) {
  const [lo, hi] = fish.water ?? SPECIES[id].water;
  return { ...fish, water: deep < 1 ? [lo * deep, Math.max(hi * (1 + deep) / 2, lo * deep + 3)] : [lo, hi], rate: (fish.rate ?? 1) * many };
}
const inches = (S, v, times = S.ice) => Math.max(S.least ?? 0, Math.round(v * times));
function build(id, month) {
  const L = LAKES[id], S = SEASON[month], road = !S.roads || S.roads.includes(id), air = { ...L.air }, bare = v => Math.max(v * (S.deep ?? 1), S.bare ?? 0);
  // Superior's harbor has its own seasons, so each spot asks about the water it is on
  const fishOf = place => Object.fromEntries(Object.entries(L.fish).map(([k, f]) => { const o = S.fish[k] ? shift(k, f, S.fish[k]) : f; return [k, S.closed && isShut(place, k, MONTHS[month].when) && !isShut(place, k) ? { ...o, rate: (o.rate ?? 1) * S.closed } : o]; })), all = { [id]: fishOf(id) };
  for (const [k, v] of Object.entries(S.air)) air[k] = (air[k] ?? 1) * v;
  // `month` in the look tells the shore and the houses what time of the season they stand in
  const look = { ...L.look, month, houses: S.houses?.[L.look.houses] ?? L.look.houses, road: L.look.road && road, bare: bare(L.look.bare), black: S.black ?? 0, wet: S.wet ?? 0, packed: !!S.packed }; if (!road) delete look.city;
  const spots = L.spots.filter(s => !S.shut?.includes(id) || s.inside).map(s => {
    const o = { ...s, fish: fishAt(all[placeOf(id, s.id)] ??= fishOf(placeOf(id, s.id)), s.inside), ice: [inches(S, s.ice[0], L.grow?.[month]), inches(S, s.ice[1], L.grow?.[month]) + 1] }; if (S.ground?.[s.id]) o.ground = S.ground[s.id]; if (!s.scene) return o;
    const c = o.scene = { ...s.scene }; if (!road) { delete c.city; if (c.road) c.road = false; } if (c.bare !== undefined) c.bare = bare(c.bare); if (c.homes) c.homes = Math.max(1, Math.round(c.homes * (S.packed ?? S.crowd))); if (c.folk) c.folk = [c.folk[0] * S.crowd, ...c.folk.slice(1)]; return o;
  });
  // With only the harbor open, the lake is the harbor's fish
  const shut = spots.every(s => s.inside);
  return { ...L, fish: shut ? spots[0].fish : all[id], air, look, spots, about: S.about?.[id] ?? L.about, house: S.hub?.includes(id) ? { style: 'hub', is: `a pop-up hub tent, ${S.why}` } : L.house };
}
const made = {};
// A lake as it is in a month. It is the same object every time, so a new one means a real change.
export const lakeIn = (id, month) => (SEASON[month] ? (made[`${id}.${month}`] ??= build(id, month)) : LAKES[id]);
export const warmIn = month => SEASON[month]?.warm ?? 0;
export const sunIn = month => SEASON[month]?.sun ?? 0;
