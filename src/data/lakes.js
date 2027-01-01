// Every lake is data: where it sits on the map, what swims in it, how it looks from
// the ice, and where you can drill.
//
// at      longitude and latitude, for the Minnesota map. The lakes by Duluth sit so close
//         together that their pins are spread out to be read and tapped
// fish    the species in the lake. Each entry can override `water` or `habitat` from
//         species.js, and `rate` says how common the fish is here (1 is usual). By Duluth, `inside` says
//         which side of the canal it lives on. Each spot gets only its own fish, and the rules page reads the same list
// short   a shorter name for the map
// water   its color under the ice, and how many feet you can see. For the underwater camera
// roam    a school that travels between spots. See sim/roam.js
// open    how hard the wind blows here: 1 is usual, less is sheltered. A spot can have its own
// air     how common each kind of weather is, against the usual
// look    what the world builds around you. See world/scenery.js
//         `shore` is the kind of land, from world/chartshore.js. Its shape comes from the lake's chart
//         `sights` are landmarks that the chart does not mark, as [name, x, y] on it
//         `reeds` is a line of dead reeds on a weed edge; `rocks` breaks granite through the ice
//         `stumps` stands drowned timber in it
// scene   on a spot, what changes from the lake's look when you stand there. All bearings are in
//         degrees to the right of straight ahead:
//         `marks` are things that stand on the ice, [name, bearing, distance]; `folk` is
//         [share of the neighbors who came, how far they spread, bearing
//         they moved to, mirrored]; `homes` is the most fish houses and tents here in January, and 0 keeps
//         the spot empty. Small lakes get few. season.js changes it by month. They stand to the sides, out of the
//         view you start with, unless a busy spot says `ahead`; `reeds` is [bearing, distance]; `rice` is [nearest, half-width of
//         the open lane]; `rocks` is one pile at [bearing, distance]; `roadAt` turns the ice road;
//         `city` is blocks of far-off fish houses, [bearing, distance, houses]
// house   the fish house here: `style` is a name from world/houses.js, and `is` finishes
//         "The fish house is...". `rental` means a resort drills the holes before you come
// dow     the state's number for the water, so there is no doubt which lake this is
// note    more to say on the rules page
// hear    what carries over the ice, by how often. 1 is usual and 0 is never: `waves` on open water, a `ship` in
//         the harbor, `augers` far off, dry `reeds`, and the `sled` and `ice` that every lake has. A spot can have its own
// grow    how thick the ice is in the other months, against January, where we know. Else season.js says
// spots   shallowest to deepest. A name has to be real: a place the US Board on Geographic Names or a chart puts there,
//         or a plain word for a feature that a survey shows. With neither, the name is the depth, as '11 feet', and
//         `litter: 'plain'` keeps the bottom bare. `ground` and `scene` claim only what a source shows. Where the
//         bottom is not known, `bottom` still steers the fish. The ids never change, because old journals use them.
//         `ice` is the range of thickness in inches; every new
//         hole draws its own. `view` is the way you face, a true bearing in radians. `loons` marks the
//         quiet spots, on lakes with few people, where a loon may call. `inside` is the harbor side of the Duluth canal,
//         and `sun` there replaces the lake's
// Lakes in the hills above Duluth, by tools/ice.py: 30 winters of airport weather and the usual freeze dates
const DULUTH_ICE = { dec: 0.7, feb: 1.3, mar: 1.45 };
export const LAKES = {
  lotw: {
    water: { color: '#5f7d6a', see: 8 },
    name: 'Lake of the Woods', open: 1.2, at: [-94.9, 49.12], label: 'right',
    about: 'Big water on the Canadian border. Walleye country.',
    // No lake trout: they live in the deep Ontario bays, not down here by Baudette.
    fish: {
      walleye: { size: { median: 16, max: 31.5 } }, sauger: {}, perch: { size: { median: 8.6, max: 13 } }, pike: { rate: 1.1, size: { median: 27, min: 18, max: 42 } }, eelpout: {}, whitefish: { rate: 0.7 },
      tullibee: { water: [21, 45], rate: 0.7, size: { median: 10.5 } }, crappie: { water: [7, 22], habitat: { weeds: 1.3, reef: 1.2 }, rate: 0.25 }, smallmouth: { rate: 0.7 }, sturgeon: { water: [14, 40], rate: 1.7, size: { median: 42, spread: 0.24, max: 72 } },
      rockbass: { rate: 0.4 }, pumpkinseed: { rate: 0.35 }, muskie: { rate: 0.6 }, whitesucker: {}, bullhead: { rate: 0.9 }
    },
    house: { style: 'rental', is: 'a resort rental with the holes drilled', rental: true },
    look: { shore: 'pines', ridge: 1, road: true, houses: 'village', bare: 0 },
    spots: [
      { id: 'weeds', litter: 'plain', name: 'Muskeg Bay', depth: 9, bottom: 'weeds', ground: 'in Muskeg Bay, off Warroad', ice: [24, 34], view: 4.01,
        scene: { homes: 2, road: false, ridge: 0, folk: [0.35, 1.2, 150, 0] } },
      { id: 'break', name: 'Rocky Point', depth: 16, bottom: 'sand', ground: 'over sand off Rocky Point', ice: [20, 30], view: 1.31,
        scene: { ahead: true, homes: 7, ridge: 0, folk: [1, 1, 0, 0] } },
      { id: 'reef', name: 'Garden Island', depth: 21, bottom: 'reef', ground: 'on the rocky bar south of Garden Island', ice: [17, 25], view: 0.26,
        scene: { homes: 3, ridge: 0, folk: [0.5, 1.15, 0, 1] } },
      { id: 'mud', name: 'Pine Island', depth: 29, bottom: 'mud', ground: 'over mud north of Pine Island', ice: [13, 21], view: 2.27,
        scene: { homes: 4, ridge: 1, folk: [0.65, 1.5, -20, 0] } },
      { id: 'deep', litter: 'plain', name: 'Long Point', depth: 36, bottom: 'mud', ground: 'on the deep flat off Long Point', ice: [9, 16], view: 4.45,
        scene: { homes: 1, road: false, ridge: 1.5, bare: 0.4, folk: [0.1, 3.2, 40, 0] } }
    ]
  },
  superior: {
    water: { color: '#3f8494', see: 15 },
    name: 'Lake Superior', open: 1.4, air: { fog: 1.6, heavy: 1.7, windy: 1.5 }, at: [-91.55, 46.95], label: 'right', dow: '16000100', note: ['The real lake is dangerous. The ice is only near shore, and wind can break it up fast.'],
    about: 'The west end, off Duluth. It freezes only near shore, and only some winters. Lake trout country.',
    fish: {
      // Lake trout come first, from about 35 feet down. Salmon are now and then. `inside: true` keeps a fish in
      // the harbor, and `inside: false` keeps it out on the big lake.
      laketrout: { inside: false, water: [36, 200], rate: 1.35, size: { median: 24, max: 46 } }, whitefish: { water: [17, 85], habitat: {}, rate: 0.7, size: { median: 20 } }, walleye: { inside: true, water: [14, 25], habitat: {}, rate: 0.95, size: { median: 18, spread: 0.18, min: 12, max: 28.5 } }, coho: { water: [17, 75], habitat: { sand: 1.2, mud: 0.8 }, rate: 0.75 }, eelpout: { water: [18, 200], habitat: {}, rate: 0.6 },
      perch: { inside: true, water: [8, 25], habitat: {}, rate: 0.55, size: { median: 8, max: 10.5 } }, pike: { inside: true, water: [6, 25], habitat: {}, rate: 1.1, size: { median: 27, min: 18, max: 38 } }, smallmouth: { inside: true, water: [12, 26], habitat: { reef: 1.5 }, rate: 0.7, size: { median: 14.8, max: 20 } }, browntrout: {}, steelhead: {}, tullibee: { water: [24, 90], habitat: {}, rate: 0.35 },
      crappie: { inside: true, water: [10, 24], habitat: {}, rate: 0.15 }, rockbass: { inside: true, water: [8, 24], habitat: {}, rate: 0.25 }, ruffe: { inside: true }, goby: { inside: true }, drum: { inside: true, water: [8, 25], rate: 0.5 }, chinook: { inside: false }, sturgeon: { inside: true, water: [10, 25], rate: 0.7 }, muskie: { inside: true, water: [10, 25], habitat: {}, rate: 1.7 },
      roundwhite: { inside: false }, brooktrout: { inside: false }, whitesucker: { inside: true, rate: 0.9 }
    },
    house: { style: 'flipover', is: 'a flip-over on a sled' }, hear: { waves: 1, ship: 1, ice: 0.6, sled: 0 },
    look: { shore: 'duluth', ridge: 1, road: false, houses: 'tents', bare: 1, edge: 46, sun: { morning: 122, day: 192 } },
    // This lake has its own painter, in world/duluth.js. `sea` is the open water: [bearing, half its width, how near].
    spots: [
      // Inside the canal. Park Point is to the right, the bridge ahead, and the town and its hill to the left.
      { id: 'harbor', litter: 'plain', water: { color: '#7c7048', see: 7 }, name: 'Duluth Harbor', depth: 21, bottom: 'mud', ground: 'inside the Duluth harbor', ice: [13, 21], view: -0.31, inside: true, hear: { ship: 1.6, sled: 0 }, open: 0.8, scene: { homes: 3 } },
      { id: 'canal', litter: 'plain', name: 'Ship canal', depth: 30, bottom: 'sand', ground: 'on the lake side of the ship canal', ice: [9, 14], view: 4.12,
        scene: { homes: 3, sea: [95, 48, 60], ridge: 1, folk: [1, 1, 0, 0] } },
      // Off the long sand spit, on the lake side. The Lift Bridge stands at its north end, to the right, seen from the side.
      { id: 'point', name: 'Minnesota Point', depth: 44, bottom: 'sand', ground: 'over sand off Minnesota Point', ice: [8, 13], view: 5.20,
        scene: { homes: 2, sea: [70, 60, 90], ridge: 0, folk: [0.5, 1.4, 42, 0] } },
      { id: 'clay', litter: 'plain', name: 'Superior Entry', depth: 66, bottom: 'mud', ground: 'on a long slope off the Superior Entry', ice: [7, 12], view: 4.57,
        scene: { homes: 2, sea: [55, 60, 100], ridge: 0, folk: [0.5, 1.5, -70, 1] } },
      { id: 'ledge', litter: 'plain', name: 'The drop-off', depth: 88, bottom: 'reef', ground: 'where the bottom falls away off the North Shore', ice: [6, 10], view: 4.57,
        scene: { homes: 1, sea: [125, 65, 80], ridge: 1.3, folk: [0.4, 1.8, 90, 0] } },
      { id: 'open', litter: 'plain', name: 'Open lake', depth: 115, bottom: 'mud', ground: 'nine miles out from the canal', ice: [5, 9], view: 0.38,
        scene: { homes: 1, sea: [62, 78, 110], ridge: 2.2, folk: [0.1, 3, 40, 0] } }
    ]
  },
  rice: {
    water: { color: '#80713f', see: 7 },
    name: 'Rice Lake', open: 0.75, at: [-92.17, 47.01], label: 'left', dow: '69037100', grow: DULUTH_ICE,
    about: 'Wild Rice Lake Reservoir, north of Duluth. Weeds, dead trees, and no deep water at all.',
    note: ['Walleye here follow the statewide rule, not Fish Lake’s 13 to 17 inch rule.', 'This lake has a real notice about PFOS, a chemical, in its fish. If you fish it for real, check Minnesota’s current advice on eating them.'],
    // Sizes and numbers follow the 2019 and 2024 state surveys. Walleye here hatch in the lake, and there are many.
    fish: {
      walleye: { water: [3.5, 9], habitat: { mud: 1.4, sand: 1.3, reef: 1.1 }, rate: 1, size: { median: 15.6, spread: 0.22, max: 28 } },
      crappie: { water: [4.5, 9], habitat: { reef: 1.7, mud: 1.3 }, rate: 0.7, size: { median: 10.8, max: 15 } },
      bluegill: { water: [3, 10], rate: 1.2, size: { median: 7.2, max: 10 } },
      perch: { water: [5, 24], rate: 1.25, size: { median: 8.6, max: 13 } },
      pike: { rate: 1.4, habitat: { weeds: 2, sand: 1.2, reef: 1.2 }, size: { median: 23.5, max: 37 } },
      bass: { water: [4, 12], rate: 0.4, size: { max: 19 } }, pumpkinseed: { rate: 0.6 }, rockbass: { rate: 0.6 }, whitesucker: { water: [3, 9], rate: 1.1 }
    },
    house: { style: 'plywood', is: 'a homemade plywood shack' }, hear: { reeds: 1, sled: 0.4 },
    look: { shore: 'bog', ridge: 0, road: false, houses: 'marsh', bare: 0 },
    spots: [
      { id: 'ricebed', name: 'West weeds', depth: 4, bottom: 'weeds', ground: 'over weeds, near the wild rice and cattails on shore', ice: [15, 21], view: 0.35,
        scene: { homes: 0, reeds: [11, 60], folk: [0.1, 3.4, 60, 0] } },
      { id: 'stumps', litter: 'trees', name: 'Dead trees', depth: 4, bottom: 'reef', ground: 'among the dead trees at the south end', ice: [15, 21], view: 4.19,
        scene: { homes: 0, trees: [0, 34], folk: [0.1, 2.4, -150, 0] } },
      { id: 'cabbage', name: 'East weeds', depth: 5, bottom: 'weeds', ground: 'over weeds by the east shore', ice: [15, 21], view: 1.05,
        scene: { homes: 2, folk: [1, 1, 80, 0] } },
      { id: 'flat', name: 'North weeds', depth: 6, bottom: 'weeds', ground: 'over weeds at the north end', ice: [15, 21], view: 5.06,
        scene: { homes: 1, folk: [1, 1, 0, 0] } },
      { id: 'channel', name: 'Deepest water', depth: 7, bottom: 'weeds', ground: 'over weeds in the deepest part of the lake', ice: [14, 20], view: 0.52,
        scene: { homes: 1, folk: [0.1, 2.6, 24, 0] } }
    ]
  },
  minnetonka: {
    water: { color: '#5f8f72', see: 11 },
    name: 'Lake Minnetonka', open: 0.7, air: { heavy: 0.7 }, at: [-93.58, 44.92], label: 'left',
    about: 'Bays and big houses west of Minneapolis. Bluegill, pike and a few surprises.',
    // Kinds, numbers and top sizes follow the 2022 state survey.
    fish: {
      bluegill: { water: [4, 25], habitat: { weeds: 2.4, sand: 1.3 }, rate: 2, size: { median: 6.1, max: 8 } },
      pike: { water: [4, 32], habitat: { weeds: 2.4, sand: 1.8, reef: 1.8, mud: 1.2 }, rate: 1.5, size: { median: 22.5, max: 35 } },
      crappie: { water: [11, 42], rate: 0.45, size: { median: 8.8, max: 12 } },
      walleye: { water: [18, 42], rate: 0.33, size: { median: 17, max: 26 } },
      perch: { water: [7, 38], rate: 0.35, size: { median: 6.4, max: 8 } },
      bass: { rate: 0.3, size: { median: 11, max: 14 } },
      pumpkinseed: { water: [3, 15], rate: 0.25 }, rockbass: { water: [6, 30], rate: 0.18 }, smallmouth: { size: { max: 18 } }, muskie: { size: { max: 50 } }, bowfin: {}, carp: {}, bullhead: {}, whitesucker: { rate: 0.5 }
    },
    house: { style: 'lodge', is: 'nicer than most apartments' },
    look: { shore: 'homes', ridge: 0, road: true, houses: 'town', bare: 0, sights: [['bridge', 541, 238], ['marina', 366, 409], ['steamer', 373.8, 409.4], ['tower', 386, 428], ['depot', 514, 188]] },
    spots: [
      { id: 'grays', name: 'Grays Bay', depth: 8, bottom: 'weeds', ground: 'over green weeds in Grays Bay', ice: [15, 22], view: 4.57,
        scene: { homes: 3, road: false, folk: [0.45, 1, 0, 0] } },
      { id: 'excelsior', litter: 'plain', name: 'Excelsior Bay', depth: 14, bottom: 'weeds', ground: 'in Excelsior Bay', ice: [14, 21], view: 3.58,
        scene: { homes: 5, road: false, folk: [0.6, 1, -60, 1] } },
      { id: 'albans', litter: 'plain', name: 'St. Albans Bay', depth: 21, bottom: 'sand', ground: 'in St. Albans Bay', ice: [13, 20], view: 2.62,
        scene: { homes: 2, road: false, folk: [0.3, 1.1, 0, 0] } },
      { id: 'wayzata', litter: 'plain', name: 'Wayzata Bay', depth: 29, bottom: 'reef', ground: 'in Wayzata Bay', ice: [12, 18], view: 0.35,
        scene: { homes: 4, folk: [0.5, 1.2, 60, 0] } },
      { id: 'crystal', litter: 'plain', name: 'Crystal Bay', depth: 38, bottom: 'mud', ground: 'in Crystal Bay', ice: [10, 16], view: 4.36,
        scene: { ahead: true, homes: 8, folk: [1, 1, 0, 0] } }
    ]
  },
  leech: {
    water: { color: '#5b8a72', see: 11 },
    name: 'Leech Lake', open: 1.1, at: [-94.4, 47.15], label: 'left',
    about: 'Wooded points, wide bays and humps. Fish the edges.',
    fish: {
      perch: { water: [7, 28], rate: 1.7, size: { median: 8.6, spread: 0.2, max: 13 } }, walleye: { water: [10, 30], size: { median: 16, max: 26.5 } }, tullibee: { water: [18, 120], rate: 0.8, size: { min: 8, max: 16 } },
      pike: { rate: 1.1 }, crappie: { rate: 0.45, size: { min: 4, max: 14 } }, bluegill: { rate: 0.6, size: { max: 10 } }, bass: { rate: 0.35, size: { max: 18 } }, smallmouth: { rate: 0.8 }, muskie: { rate: 1.4, size: { median: 39 } },
      // Walker threw the Eelpout Festival on this ice for forty years, so more of them roam its rock and sand here than elsewhere
      eelpout: { rate: 0.85, water: [20, 130], habitat: { reef: 1.7, sand: 1.5, mud: 1.1 } }, whitefish: { water: [30, 130], rate: 0.4 }, rockbass: { water: [6, 26], rate: 0.25 }, pumpkinseed: { rate: 0.25 }, bowfin: { rate: 0.4 }, bullhead: {}, whitesucker: { rate: 0.8 }
    },
    house: { style: 'family', is: 'Grandpa\'s, from 1961' },
    look: { shore: 'points', ridge: 0.8, road: true, houses: 'some', bare: 0.35, sights: [['marina', 126, 449]] },
    spots: [
      { id: 'boy', name: 'Boy Bay', depth: 8, bottom: 'weeds', ground: 'over weeds in sheltered Boy Bay', ice: [22, 30], view: 2.79, loons: true, open: 0.55,
        scene: { homes: 2, ridge: 0, road: false, folk: [0.4, 1.1, 90, 0] } },
      { id: 'goose', name: 'Goose Island', depth: 15, bottom: 'sand', ground: 'over sand, east of Goose Island', ice: [18, 26], view: 4.80, loons: true, open: 0.8,
        scene: { homes: 1, ridge: 0, folk: [0.35, 1.3, 120, 1] } },
      { id: 'edge', litter: 'gravel', name: 'Gravel patch', depth: 21, bottom: 'sand', ground: 'on a strip of gravel in the sand of the main lake', ice: [16, 24], view: 2.88,
        scene: { homes: 2, ridge: 1.1, bare: 0.5, folk: [0.5, 1.5, 0, 0] } },
      { id: 'hump', litter: 'plain', name: 'The hump', depth: 27, bottom: 'reef', ground: 'on top of a hump in Walker Bay', ice: [14, 22], view: 3.40,
        scene: { homes: 4, ridge: 0, folk: [0.8, 1, 60, 0] } },
      { id: 'walker', litter: 'plain', name: 'Walker Bay', depth: 48, bottom: 'mud', ground: 'over deep water in Walker Bay', ice: [12, 19], view: 3.49,
        scene: { ahead: true, homes: 7, ridge: 0.8, folk: [1, 1, 0, 0] } }
    ]
  },
  red: {
    water: { color: '#8a6a3c', see: 6 },
    name: 'Upper Red Lake', open: 1.35, air: { windy: 1.8, fog: 0.7 }, at: [-94.75, 48.13], label: 'left',
    about: 'Flat, shallow and huge. A town of fish houses. Walleye all day.',
    note: ['The west side is Red Lake Nation water. It is closed to other anglers unless the tribal council allows it. The fishing here stays on the east side.'],
    // The big flat holds more walleye and perch than anything else. No lake trout: this water
    // is shallow, and the state places lake trout in deep, cold lakes.
    fish: {
      walleye: { water: [6, 16], habitat: { reef: 1.5, sand: 1.2, mud: 1.1 }, rate: 1.3 }, perch: { water: [4, 15], rate: 1.35 },
      crappie: { water: [8, 17], habitat: { mud: 1.3 }, rate: 0.28 }, pike: { water: [3, 15], habitat: { weeds: 2.4, sand: 1.2 }, rate: 0.8 },
      drum: { size: { max: 17 } }, whitefish: { water: [9, 18], habitat: {}, rate: 0.09 }, goldeye: {}, quillback: {}, sturgeon: {},
      eelpout: { water: [8, 20], rate: 0.12 }, bluegill: { water: [3, 9], rate: 0.08 }, rockbass: { rate: 0.12 }, bass: { water: [3, 10], rate: 0.08 }, muskie: { water: [4, 15], rate: 0.3 }, whitesucker: { water: [4, 16], rate: 0.6 }
    },
    house: { style: 'wheelhouse', is: 'a wheelhouse with bunks' },
    look: { shore: 'flats', ridge: 0, road: true, houses: 'wheels', bare: 0.15 },
    spots: [
      { id: 'reeds', litter: 'plain', name: 'Shotley Brook', depth: 5, bottom: 'weeds', ground: 'off the mouth of Shotley Brook', ice: [26, 34], view: 2.44,
        scene: { homes: 5, road: false, folk: [0.3, 1.2, 120, 0] } },
      { id: 'river', litter: 'plain', name: 'Tamarac River', depth: 7, bottom: 'sand', ground: 'off the mouth of the Tamarac River', ice: [22, 30], view: 1.40,
        scene: { homes: 8, folk: [0.4, 1.2, 0, 1] } },
      { id: 'first', litter: 'plain', name: 'Domaas Creek', depth: 9, bottom: 'sand', ground: 'off the mouth of Domaas Creek', ice: [22, 32], view: 1.48,
        scene: { ahead: true, homes: 20, folk: [1, 1, 0, 0] } },
      { id: 'rocks', litter: 'plain', name: '11 feet', depth: 11, bottom: 'reef', ground: 'where the map has no name', ice: [20, 30], view: 0.26,
        scene: { homes: 3, road: false, folk: [0.2, 1.9, 60, 0] } },
      { id: 'flat', litter: 'plain', name: 'The big flat', depth: 15, bottom: 'mud', ground: 'on miles of flat bottom', ice: [17, 27], view: 1.92,
        scene: { ahead: true, homes: 9, ridge: 0.8, bare: 0.3, folk: [0.6, 1.6, 0, 1] } }
    ]
  },
  vermilion: {
    water: { color: '#7b6a3a', see: 8.5 },
    name: 'Lake Vermilion', open: 0.65, air: { snow: 1.4, windy: 0.6 }, at: [-92.35, 47.88], label: 'right',
    about: '365 islands of granite and pine. Every bay hides a reef.',
    fish: {
      walleye: { water: [13, 32], size: { median: 14.7, spread: 0.24 } }, perch: { water: [7, 28], rate: 1.2, size: { median: 10.2, spread: 0.14 } },
      smallmouth: { water: [12, 34], habitat: { reef: 2.4, sand: 1.8, mud: 0.5 }, rate: 2.4, size: { median: 10.9, spread: 0.2 } },
      pike: { rate: 0.95, size: { median: 22.4 } }, crappie: { rate: 0.6 }, bluegill: { rate: 0.8 }, tullibee: {}, whitefish: { water: [34, 60], rate: 0.45 },
      muskie: { rate: 1.6, size: { median: 37.8, spread: 0.15 } }, eelpout: { rate: 0.6, water: [24, 50] },
      bass: { rate: 0.2 }, rockbass: { water: [6, 26], rate: 0.25 }, pumpkinseed: { water: [3, 11], rate: 0.25 }, whitesucker: { rate: 0.8 }
    },
    house: { style: 'cabin', is: 'a little log cabin' },
    look: { shore: 'shield', ridge: 0, road: false, houses: 'cabins', bare: 0.2 },
    spots: [
      { id: 'pike', litter: 'plain', name: 'Pike Bay', depth: 8, bottom: 'weeds', ground: 'in shallow Pike Bay', ice: [20, 28], view: 0.17, loons: true,
        scene: { homes: 3, folk: [0.6, 1.1, 80, 0] } },
      { id: 'narrows', litter: 'plain', name: 'Oak Narrows', depth: 15, bottom: 'sand', ground: 'in Oak Narrows, between the islands', ice: [12, 20], view: 0.96, loons: true,
        scene: { homes: 2, folk: [0.3, 1.1, 0, 0] } },
      { id: 'island', name: 'Center Island', depth: 24, bottom: 'reef', ground: 'on a reef off Center Island', ice: [16, 24], view: 5.67, loons: true,
        scene: { homes: 3, folk: [0.35, 1.3, 70, 1] } },
      { id: 'big', litter: 'plain', name: 'Big Bay', depth: 33, bottom: 'mud', ground: 'in Big Bay', ice: [14, 22], view: 1.13, loons: true,
        scene: { homes: 5, bare: 0.35, folk: [1, 1, 0, 0] } },
      { id: 'trench', litter: 'plain', name: 'The trench', depth: 47, bottom: 'mud', ground: 'in a deep cut between Ely Island and J B Island', ice: [12, 20], view: 3.75, loons: true,
        scene: { homes: 1, folk: [0.2, 1.4, 5, 0] } }
    ]
  },
  gull: {
    water: { color: '#548d78', see: 12 },
    name: 'Gull Lake', open: 0.75, at: [-94.35, 46.45], label: 'left',
    about: 'Resorts under tall red pines. Easy walking and good company.',
    fish: {
      perch: { water: [5, 32], rate: 1.7, size: { median: 6.3, spread: 0.18 } }, bluegill: { water: [5, 24], habitat: { weeds: 1.8, reef: 1.2 }, rate: 0.9, size: { median: 6.1 } }, walleye: { water: [14, 35], rate: 0.75, size: { median: 14.7 } },
      pike: { water: [4, 26], rate: 1.2, size: { median: 22.5, max: 40 } }, crappie: { water: [13, 34], habitat: { reef: 1.4, sand: 1.2, mud: 1.2 }, rate: 0.55 }, tullibee: { water: [26, 60], rate: 0.8, size: { median: 10.2 } }, bass: { rate: 0.7, size: { median: 12.8 } }, smallmouth: { rate: 0.8 },
      muskie: { rate: 0.8, size: { median: 35 } }, eelpout: { rate: 0.3, water: [24, 55] },
      rockbass: { water: [6, 26], rate: 0.35 }, pumpkinseed: { water: [3, 11], rate: 0.25 }, bullhead: {}, whitesucker: { rate: 0.7 }, bowfin: { rate: 0.5 }
    },
    house: { style: 'hub', is: 'a pop-up hub tent' },
    look: { shore: 'resorts', ridge: 0, road: true, houses: 'crowd', bare: 0, sights: [['bridge', 331, 50], ['marina', 312, 576]] },
    spots: [
      { id: 'wilson', name: 'Wilson Bay', depth: 8, bottom: 'weeds', ground: 'over weeds in Wilson Bay', ice: [16, 24], view: 4.97,
        scene: { homes: 2, road: false, folk: [0.35, 1.1, 0, 0] } },
      { id: 'narrows', litter: 'plain', name: 'Gull Narrows', depth: 14, bottom: 'sand', ground: 'near the Gull Narrows', ice: [10, 17], view: 3.58,
        scene: { homes: 3, road: false, folk: [0.4, 1, 0, 1] } },
      { id: 'steamboat', litter: 'plain', name: 'Steamboat Bay', depth: 21, bottom: 'reef', ground: 'in Steamboat Bay', ice: [14, 21], view: 1.75,
        scene: { homes: 4, folk: [0.7, 1, 0, 0] } },
      { id: 'hump', name: 'Rock Reef', depth: 30, bottom: 'reef', ground: 'on the edge of the rock reef around Rock Island', ice: [12, 19], view: 4.10,
        scene: { homes: 2, folk: [0.55, 1.5, 60, 0] } },
      { id: 'basin', litter: 'plain', name: 'Sandy Point', depth: 38, bottom: 'mud', ground: 'off Sandy Point, where the bottom drops', ice: [11, 17], view: 5.65,
        scene: { ahead: true, homes: 7, folk: [1, 1, 0, 1] } }
    ]
  },
  fish: {
    water: { color: '#7f693c', see: 7 },
    name: 'Fish Lake', open: 0.8, at: [-92.43, 47.35], label: 'left', dow: '69049100', grow: DULUTH_ICE,
    about: 'A big, winding reservoir north of Duluth, with islands and long arms. Always somebody out there.',
    // The Fish Lake Reservoir in St. Louis County. Most of it is shallow. The kinds, numbers and sizes follow
    // the 2025 state survey and the state's count of winter anglers in 2005 and 2006.
    fish: {
      walleye: { water: [6, 34], habitat: { reef: 1.5, sand: 1.4, mud: 1 }, size: { median: 15, spread: 0.22, max: 28.5 } },
      crappie: { water: [8, 32], habitat: { reef: 1.6, mud: 1.3, weeds: 1.2 }, rate: 0.8, size: { median: 9.8, max: 14 } },
      perch: { water: [4, 33], rate: 1.35, size: { median: 7.8, spread: 0.14, max: 11 } }, bluegill: { water: [3, 14], rate: 1, size: { median: 6.9, max: 9.5 } },
      pike: { rate: 1.3, habitat: { weeds: 2, sand: 1.4, reef: 1.4 }, size: { median: 25, spread: 0.17, max: 41 } }, bass: { water: [4, 14], rate: 0.35 }, eelpout: { water: [16, 40], rate: 0.12 },
      pumpkinseed: { water: [3, 12], rate: 0.6 }, rockbass: { water: [5, 22], rate: 0.3 }, whitesucker: { water: [4, 34], rate: 1.2 }
    },
    house: { style: 'darkhouse', is: 'a dark house, rented from the resort', rental: true }, hear: { augers: 1, sled: 1.6 },
    look: { shore: 'flooded', ridge: 0, road: true, houses: 'reservoir', bare: 0 },
    spots: [
      { id: 'stumps', litter: 'wood', name: 'Stumps', depth: 5, bottom: 'reef', ground: 'among old stumps in East Bay', ice: [14, 20], view: 0.55,
        scene: { homes: 1, stumps: true, road: false, folk: [0.3, 1.4, -70, 0] } },
      { id: 'bay', name: 'Weeds', depth: 5, bottom: 'weeds', ground: 'by the weeds in a quiet back bay', ice: [14, 20], view: 5.59, open: 0.6,
        scene: { homes: 1, reeds: [3, 60], road: false, folk: [0.3, 1.2, 120, 0] } },
      { id: 'point', litter: 'plain', name: 'The islands', depth: 14, bottom: 'sand', ground: 'among the islands in the main lake', ice: [13, 19], view: 0.96,
        scene: { homes: 5, folk: [1, 1, 0, 0] } },
      { id: 'hump', litter: 'plain', name: '20 feet', depth: 20, bottom: 'reef', ground: 'where the map has no name', ice: [13, 18], view: 4.97,
        scene: { homes: 2, folk: [0.35, 1.4, 0, 1] } },
      { id: 'river', litter: 'plain', name: 'The trench', depth: 27, bottom: 'mud', ground: 'in the deep trench along the north shore', ice: [11, 16], view: 6.02,
        scene: { homes: 2, folk: [0.3, 1.3, 10, 0], road: false } },
      { id: 'dam', litter: 'plain', name: 'Deepest hole', depth: 35, bottom: 'mud', ground: 'in the deepest hole in the lake', ice: [9, 15], view: 4.80,
        scene: { homes: 3, road: false, folk: [1, 1, 60, 0] } }
    ]
  },
  pike: {
    water: { color: '#4d8a80', see: 12.5 },
    name: 'Pike Lake', open: 0.75, at: [-92.43, 46.67], label: 'left', dow: '69049000', grow: DULUTH_ICE, note: ['The state stocks walleye here.', 'Pike Lake has no rules of its own. It follows the statewide rules and the northeast pike zone.'],
    about: 'A small, clear, deep lake near Twig. Find the edge of the basin and you find the walleye.',
    // The Pike Lake near Twig, northeast of Highway 53 in St. Louis County. There are many others.
    // Kinds, numbers and sizes follow the 2019 state survey: plenty of walleye, and a few pike that run big.
    // The survey found no eelpout. Crappie hang over the deep basin.
    fish: {
      walleye: { water: [12, 46], habitat: { reef: 1.4, sand: 1.4, mud: 1.1 }, rate: 1.25, size: { median: 16, spread: 0.2, max: 26 } }, pike: { rate: 0.95, water: [5, 34], habitat: { weeds: 2, reef: 1.8, sand: 1.4, mud: 0.8 }, size: { median: 26.5, spread: 0.17, min: 16, max: 40 } },
      perch: { water: [6, 58], rate: 1, size: { median: 7, spread: 0.15, max: 9.5 } }, crappie: { water: [14, 62], habitat: { mud: 1.4, sand: 1.1 }, rate: 0.6, size: { median: 11, spread: 0.13, max: 14 } }, bluegill: { rate: 0.7, size: { median: 6, max: 8.5 } },
      bass: { rate: 0.4, size: { max: 18.5 } }, rockbass: { water: [5, 24], rate: 0.6, size: { max: 9.5 } }, pumpkinseed: { rate: 0.25, size: { max: 8 } }, whitesucker: {}
    },
    house: { style: 'homemade', is: 'a homemade portable you dragged out' }, hear: { augers: 0.35, sled: 0.4 },
    look: { shore: 'ring', ridge: 0, road: false, houses: 'quiet', bare: 0.35 },
    spots: [
      { id: 'weeds', litter: 'plain', name: 'North bay', depth: 9, bottom: 'weeds', ground: 'in the bay at the northeast end', ice: [13, 19], view: 5.67,
        scene: { homes: 2, folk: [1, 1, 60, 0] } },
      { id: 'point', litter: 'plain', name: 'Ne-i-ash-i Point', depth: 17, bottom: 'reef', ground: 'off the end of Ne-i-ash-i Point', ice: [13, 18], view: 1.92,
        scene: { homes: 2, folk: [1, 1, 80, 1] } },
      { id: 'drop', litter: 'plain', name: 'East basin', depth: 26, bottom: 'sand', ground: 'where the east basin starts to drop', ice: [12, 17], view: 2.01,
        scene: { homes: 1, folk: [1, 1, 0, 0] } },
      { id: 'shelf', litter: 'plain', name: 'West end', depth: 38, bottom: 'mud', ground: 'toward the west end of the deep basin', ice: [12, 17], view: 0.35,
        scene: { homes: 1, bare: 0.5, folk: [0.6, 1.2, 0, 1] } },
      { id: 'basin', litter: 'plain', name: 'Deepest hole', depth: 60, bottom: 'mud', ground: 'over the deepest part of the lake', ice: [10, 15], view: 5.93,
        scene: { homes: 0, bare: 0.6, ridge: 0.6, folk: [0.3, 2, 30, 0] } }
    ]
  },
  millelacs: {
    water: { color: '#5c8a7c', see: 12.5 },
    name: 'Mille Lacs Lake', open: 1.3, air: { windy: 1.4 }, at: [-93.65, 46.22], label: 'right',
    about: 'A city on the ice. Thousands of houses, plowed streets, and walleye.',
    // Most walleye here are young and short of 17 inches, so most go back.
    fish: {
      walleye: { size: { median: 14, spread: 0.23, min: 9, max: 31 }, rate: 1.15 }, perch: { size: { median: 9.6, spread: 0.16, max: 13.5 }, rate: 1.05 }, tullibee: { water: [18, 42], rate: 0.95, size: { median: 11.3, max: 17 } },
      pike: { water: [5, 24], habitat: { weeds: 2.8, sand: 1.4 }, rate: 0.95, size: { median: 27, spread: 0.2, min: 18, max: 45.5 } }, smallmouth: { water: [8, 30], rate: 1.5, size: { median: 13 } }, eelpout: { water: [18, 42], rate: 0.75, size: { median: 20 } },
      muskie: { rate: 0.5 }, crappie: { water: [6, 16], habitat: { weeds: 1.4 }, rate: 0.12 }, rockbass: { rate: 0.6 }, bluegill: { rate: 0.12 }, bass: { rate: 0.2 }, pumpkinseed: { rate: 0.06 }, whitesucker: { rate: 0.7 }, bullhead: { rate: 0.7 }, bowfin: { rate: 0.4 }
    },
    house: { style: 'suite', is: 'a big resort rental with nine holes', rental: true },
    look: { shore: 'basin', ridge: 0, road: true, houses: 'city', city: [[-20, 46, 180], [80, 60, 100], [180, 55, 100]], bare: 0.08, sights: [['bigfish', 31.9, 199.6]] },
    spots: [
      { id: 'wahkon', name: 'Wahkon Bay', depth: 10, bottom: 'weeds', ground: 'on the edge of the weeds in Wahkon Bay', ice: [18, 28], view: 2.01, open: 0.9,
        scene: { homes: 4, city: [[20, 62, 90], [150, 70, 80]], road: false, folk: [0.5, 1.2, 40, 1] } },
      { id: 'garrison', name: 'Pike Point', depth: 15, bottom: 'reef', ground: 'over boulders off Pike Point, south of Garrison', ice: [16, 26], view: 5.32,
        scene: { homes: 4, city: [[115, 60, 110], [-120, 70, 80]], road: false, folk: [0.4, 1.3, 90, 0] } },
      { id: 'gravel', name: 'Three Mile Reef', depth: 18, bottom: 'reef', ground: 'on a rock reef out from Hunters Point', ice: [17, 27], view: 1.66,
        scene: { ahead: true, homes: 6, city: [[-50, 60, 140], [62, 56, 120], [170, 90, 80]], folk: [0.6, 1.2, 0, 1], roadAt: 14 } },
      { id: 'main', name: 'Wigwam Bay', depth: 20, bottom: 'sand', ground: 'on sand in Wigwam Bay, right off the main road', ice: [18, 28], view: 4.19,
        scene: { ahead: true, homes: 10, city: [[-6, 42, 230], [92, 50, 130], [180, 55, 120]] } },
      { id: 'flat', name: 'Mud flat', depth: 28, bottom: 'mud', ground: 'on the edge of a big mud flat', ice: [15, 25], view: 6.02,
        scene: { homes: 3, city: [[-30, 84, 170], [100, 110, 90]], ridge: 0.8, folk: [0.55, 1.5, 0, 0] } },
      { id: 'hole', name: 'Off the flats', depth: 38, bottom: 'mud', ground: 'over deep muck, south of the mud flats', ice: [14, 24], view: 1.31,
        scene: { homes: 1, city: [[34, 150, 170], [-130, 170, 100]], ridge: 1.1, road: false, folk: [0.2, 1.9, 0, 1] } }
    ]
  },
  winnie: {
    water: { color: '#74804c', see: 8 },
    name: 'Lake Winnibigoshish', short: 'Big Winnie', open: 1.4, air: { windy: 1.9, fog: 0.7 }, at: [-94.2, 47.55], label: 'left',
    about: 'Big, windy and empty. Come for the jumbo perch.',
    // Perch travel in big schools here. When one moves off, go look for it. See sim/roam.js
    roam: { fish: 'perch', word: 'perch', spots: ['mallard', 'ravens', 'timber', 'moses'] },
    fish: {
      perch: { size: { median: 10, spread: 0.13, min: 6, max: 14.5 }, water: [8, 24], rate: 1.25 }, walleye: { size: { median: 15.8, max: 30 }, water: [14, 30], rate: 1.05 }, pike: { water: [5, 25], habitat: { weeds: 2.2, sand: 1.6, mud: 1.2 }, rate: 1.1, size: { median: 27, spread: 0.19, max: 42 } },
      eelpout: { water: [24, 60] }, crappie: { water: [9, 22], habitat: { mud: 1.2 }, rate: 0.3 }, tullibee: { water: [26, 60], rate: 0.8 }, whitefish: { water: [26, 60], rate: 0.35 }, muskie: { rate: 0.35, size: { median: 40, max: 56 } }, bluegill: { rate: 0.15 }, rockbass: { rate: 0.4 }, sauger: { rate: 0.1 }, pumpkinseed: { water: [3, 14], rate: 0.25 }, bass: { water: [5, 15], rate: 0.2 }, whitesucker: { rate: 1.1 }, bullhead: { rate: 0.8 }
    },
    house: { style: 'dayshack', is: 'a plain rented day shack, already warm', rental: true },
    look: { shore: 'forest', ridge: 0, road: true, houses: 'lone', bare: 0.3 },
    spots: [
      { id: 'mallard', litter: 'plain', name: 'Third River', depth: 12, bottom: 'weeds', ground: 'beside the bar off the Third River', ice: [18, 24], view: 4.71, loons: true,
        scene: { homes: 1, road: false, folk: [1, 1, 60, 0] } },
      { id: 'ravens', litter: 'plain', name: 'Ravens Point', depth: 16, bottom: 'sand', ground: 'off Ravens Point', ice: [17, 23], view: 5.41, loons: true,
        scene: { homes: 1, folk: [1, 1, 0, 0] } },
      { id: 'timber', litter: 'plain', name: 'Tamarack Point', depth: 19, bottom: 'mud', ground: 'off Tamarack Point', ice: [16, 22], view: 4.15, loons: true,
        scene: { homes: 1, road: false, folk: [1, 1.4, -50, 0] } },
      { id: 'moses', litter: 'plain', name: 'Moses Bar', depth: 22, bottom: 'sand', ground: 'on the south edge of Moses Bar', ice: [15, 21], view: 0.09, loons: true,
        scene: { homes: 1, ridge: 0.7, folk: [1, 1.2, 0, 1] } },
      { id: 'center', litter: 'plain', name: 'Middle bar', depth: 26, bottom: 'reef', ground: 'on the edge of the big bar in the middle of the lake', ice: [15, 21], view: 1.57, loons: true,
        scene: { homes: 0, ridge: 1, ridgeAt: 24, bare: 0.45, road: false, folk: [1, 2.2, 150, 0] } },
      { id: 'hole', litter: 'plain', name: 'The deep hole', depth: 48, bottom: 'mud', ground: 'by the deepest hole on the state map', ice: [14, 20], view: 3.67, loons: true,
        scene: { homes: 0, bare: 0.4, road: false, folk: [1, 1.6, 40, 1] } }
    ]
  }
};
// The fish that live on one side of the canal. On every other lake, that is all of them.
export const fishAt = (fish, inside) => Object.fromEntries(Object.entries(fish).filter(([, f]) => (f.inside ?? !!inside) === !!inside));
for (const [id, lake] of Object.entries(LAKES)) { lake.id = id; for (const s of lake.spots) { s.lake = id; s.fish = fishAt(lake.fish, s.inside); } }
// The Extravaganza is fished on Gull, on a bay with no spot of its own.
export const spotOf = (lake, id) => (id === 'extravaganza' ? { name: 'the Extravaganza' } : LAKES[lake ?? 'lotw']?.spots.find(s => s.id === id) ?? GONE[`${lake}.${id}`]);
// Spots the game no longer has. Old journals and logs still name them.
const GONE = { 'superior.lester': { name: 'River mouth' } };
