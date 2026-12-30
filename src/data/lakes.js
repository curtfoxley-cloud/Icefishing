// Every lake is data: where it sits on the map, what swims in it, how it looks from
// the ice, and where you can drill.
//
// at      longitude and latitude, for the Minnesota map. The lakes by Duluth sit so close
//         together that their pins are spread out to be read and tapped
// fish    the species in the lake. Each entry can override `water` or `habitat` from
//         species.js, and `rate` says how common the fish is here (1 is usual)
// short   a shorter name for the map
// water   its color under the ice, and how many feet you can see. For the underwater camera
// roam    a school that travels between spots. See sim/roam.js
// open    how hard the wind blows here: 1 is usual, less is sheltered. A spot can have its own
// air     how common each kind of weather is, against the usual
// look    what the world builds around you. See world/scenery.js
//         `sun` puts the sun at a true bearing, in degrees, where the shore gives it away:
//         at Duluth it comes up over the lake, behind you when you face the hill
//         `reeds` is a line of dead reeds on a weed edge; `rocks` breaks granite through the ice
//         `stumps` stands drowned timber in it
//         `islands` are [bearing, distance, width, height, seed, tree size, rock]
// scene   on a spot, what changes from the lake's look when you stand there. All bearings are in
//         degrees to the right of straight ahead:
//         `off` is [bearing, share of the way to that shore]; `rise` lifts or lowers the far land;
//         `banks` are near shores in the lake's own woods, [bearing, distance, width, height, seed,
//         { homes, rise, tall, clay }]; `marks` are landmarks from world/marks.js, [name, bearing,
//         distance, turn]; `folk` is [share of the neighbors who came, how far they spread, bearing
//         they moved to, mirrored]; `reeds` is [bearing, distance]; `rice` is [nearest, half-width of
//         the open lane]; `rocks` is one pile at [bearing, distance]; `roadAt` turns the ice road;
//         `city` is blocks of far-off fish houses, [bearing, distance, houses]
// house   the fish house here: `style` is a name from world/houses.js, and `is` finishes
//         "The fish house is...". `rental` means a resort drills the holes before you come
// dow     the state's number for the water, so there is no doubt which lake this is
// note    more to say on the rules page
// hear    what carries over the ice, by how often. 1 is usual and 0 is never: `waves` on open water, a `ship` in
//         the harbor, `augers` far off, dry `reeds`, and the `sled` and `ice` that every lake has. A spot can have its own
// grow    how thick the ice is in the other months, against January, where we know. Else season.js says
// spots   shallowest to deepest. `ice` is the range of thickness in inches; every new
//         hole draws its own. `view` turns the horizon, in radians. `loons` marks the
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
      rockbass: { rate: 0.4 }, pumpkinseed: { rate: 0.35 }, muskie: { rate: 0.6 }
    },
    house: { style: 'rental', is: 'a resort rental with the holes drilled', rental: true },
    look: { shore: 'pines', ridge: 1, road: true, houses: 'village', bare: 0 },
    spots: [
      { id: 'weeds', name: 'Weed bay', depth: 9, bottom: 'weeds', ground: 'over standing weeds', ice: [24, 34], view: 2.5,
        scene: { islands: [], banks: [[-28, 92, 150, 22, 21, { homes: 2 }], [70, 120, 130, 21, 22]], reeds: [48, 26], road: false, ridge: 0, folk: [0.35, 1.2, 150, 0] } },
      { id: 'break', name: 'Sand break', depth: 16, bottom: 'sand', ground: 'on a sand break', ice: [20, 30], view: 1.1,
        scene: { islands: [[-52, 330, 150, 27, 11, 0.86], [98, 380, 160, 28, 15, 0.85]], banks: [[24, 165, 170, 23, 23, { homes: 7, rise: 0.16 }]], marks: [['landing', 6, 118]], ridge: 0, folk: [1, 1, 0, 0] } },
      { id: 'reef', name: 'Rock reef', depth: 21, bottom: 'reef', ground: 'beside a rock reef', ice: [17, 25], view: 0,
        scene: { islands: [[-34, 112, 74, 24, 31, 0.84, 0.26], [18, 175, 96, 25, 32, 0.84, 0.22], [80, 140, 80, 23, 33, 0.84, 0.24]], rocks: [12, 38], marks: [['marker', -7, 46]], ridge: 0, folk: [0.5, 1.15, 0, 1] } },
      { id: 'mud', name: 'Mud flat', depth: 29, bottom: 'mud', ground: 'over soft mud', ice: [13, 21], view: -1.0,
        scene: { islands: [[-27, 330, 150, 27, 11, 0.86], [46, 270, 190, 30, 13, 0.86]], ridge: 1, folk: [0.65, 1.5, -20, 0] } },
      { id: 'deep', name: 'Deep hole', depth: 36, bottom: 'mud', ground: 'in the deepest hole around', ice: [9, 16], view: -2.35,
        scene: { islands: [[7, 620, 120, 24, 12, 0.8]], rise: 0.6, road: false, ridge: 1.5, bare: 0.4, folk: [0.1, 3.2, 40, 0] } }
    ]
  },
  superior: {
    water: { color: '#3f8494', see: 15 },
    name: 'Lake Superior', open: 1.4, air: { fog: 1.6, heavy: 1.7, windy: 1.5 }, at: [-91.55, 46.95], label: 'right', dow: '16000100', note: ['The real lake is dangerous. The ice is only near shore, and wind can break it up fast.'],
    about: 'The west end, off Duluth. It freezes only near shore, and only some winters. Lake trout country.',
    fish: {
      // Lake trout come first, from about 35 feet down. Salmon are now and then. The harbor fish stay in the harbor.
      laketrout: { water: [36, 200], rate: 1.35, size: { median: 24, max: 46 } }, whitefish: { water: [17, 85], habitat: {}, rate: 0.7, size: { median: 20 } }, walleye: { water: [14, 25], habitat: {}, rate: 0.95, size: { median: 18, spread: 0.18, min: 12, max: 28.5 } }, coho: { water: [17, 75], habitat: { sand: 1.2, mud: 0.8 }, rate: 0.75 }, eelpout: { water: [18, 200], habitat: {}, rate: 0.6 },
      perch: { water: [8, 25], habitat: {}, rate: 0.55, size: { median: 8, max: 10.5 } }, pike: { water: [6, 25], habitat: {}, rate: 1.1, size: { median: 27, min: 18, max: 38 } }, smallmouth: { water: [12, 26], habitat: { reef: 1.5 }, rate: 0.7, size: { median: 14.8, max: 20 } }, browntrout: {}, steelhead: {}, tullibee: { water: [24, 90], habitat: {}, rate: 0.35 },
      crappie: { water: [10, 24], habitat: {}, rate: 0.15 }, rockbass: { water: [8, 24], habitat: {}, rate: 0.25 }, ruffe: {}, goby: {}, drum: { water: [8, 25], rate: 0.5 }, chinook: {}, sturgeon: { water: [10, 25], rate: 0.7 }, muskie: { water: [10, 25], habitat: {}, rate: 0.6 }, roundwhite: {}
    },
    house: { style: 'flipover', is: 'a flip-over on a sled' }, hear: { waves: 1, ship: 1, ice: 0.6, sled: 0 },
    look: { shore: 'duluth', ridge: 1, road: false, houses: 'tents', bare: 1, edge: 46, sun: { morning: 122, day: 192 } },
    // Here `view` and `sun` are true bearings, with 0 for north. The shore, the bridge and the Point are painted
    // from where each spot is on the chart, in world/duluth.js. `sea` is the open water: [bearing, half its width, how near].
    spots: [
      // Inside the canal. Park Point is to the right, the bridge ahead, and the town and its hill to the left.
      { id: 'harbor', water: { color: '#7c7048', see: 7 }, name: 'The harbor', depth: 21, bottom: 'mud', ground: 'over mud in the Duluth harbor', ice: [13, 21], view: -0.31, inside: true, hear: { ship: 1.6, sled: 0 }, open: 0.8 },
      { id: 'canal', name: 'Ship canal', depth: 30, bottom: 'sand', ground: 'over sand near the ship canal', ice: [9, 14], view: 4.12,
        scene: { sea: [95, 48, 60], ridge: 1, folk: [1, 1, 0, 0] } },
      // Off the long sand spit, on the lake side. The Lift Bridge stands at its north end, to the right, seen from the side.
      { id: 'point', name: 'Minnesota Point', depth: 44, bottom: 'sand', ground: 'over sand off Minnesota Point', ice: [8, 13], view: 5.20,
        scene: { sea: [70, 60, 90], ridge: 0, folk: [0.5, 1.4, 42, 0] } },
      { id: 'clay', name: 'Clay slope', depth: 66, bottom: 'mud', ground: 'on a long clay slope', ice: [7, 12], view: 4.57,
        scene: { sea: [55, 60, 100], ridge: 0, folk: [0.5, 1.5, -70, 1] } },
      { id: 'ledge', name: 'The ledge', depth: 88, bottom: 'reef', ground: 'where the ledge falls away', ice: [6, 10], view: 4.57,
        scene: { sea: [125, 65, 80], ridge: 1.3, folk: [0.4, 1.8, 90, 0] } },
      { id: 'open', name: 'Big water', depth: 115, bottom: 'mud', ground: 'out by the open water', ice: [5, 9], view: 0.38,
        scene: { sea: [62, 78, 110], ridge: 2.2, folk: [0.1, 3, 40, 0] } }
    ]
  },
  rice: {
    water: { color: '#80713f', see: 7 },
    name: 'Rice Lake', open: 0.75, at: [-92.17, 47.01], label: 'left', dow: '69037100', grow: DULUTH_ICE,
    about: 'Wild Rice Lake Reservoir, north of Duluth. Weeds, stumps, and no deep water at all.',
    note: ['Walleye here follow the statewide rule, not Fish Lake’s 13 to 17 inch rule.', 'This lake has a real notice about PFOS, a chemical, in its fish. If you fish it for real, check Minnesota’s current advice on eating them.'],
    // Sizes and numbers follow the 2019 and 2024 state surveys. Walleye here hatch in the lake, and there are many.
    fish: {
      walleye: { water: [3.5, 9], habitat: { mud: 1.4, sand: 1.3, reef: 1.1 }, rate: 1, size: { median: 15.6, spread: 0.22, max: 28 } },
      crappie: { water: [4.5, 9], habitat: { reef: 1.7, mud: 1.3 }, rate: 0.7, size: { median: 10.8, max: 15 } },
      bluegill: { water: [3, 10], rate: 1.2, size: { median: 7.2, max: 10 } },
      perch: { water: [5, 24], rate: 1.25, size: { median: 8.6, max: 13 } },
      pike: { rate: 1.4, habitat: { weeds: 2, sand: 1.2, reef: 1.2 }, size: { median: 23.5, max: 37 } },
      bass: { water: [4, 12], rate: 0.4, size: { max: 19 } }, pumpkinseed: { rate: 0.6 }, rockbass: { rate: 0.6 }
    },
    house: { style: 'plywood', is: 'a homemade plywood shack' }, hear: { reeds: 1, sled: 0.4 },
    look: { shore: 'bog', ridge: 0, road: false, houses: 'marsh', bare: 0, rice: true },
    spots: [
      { id: 'ricebed', name: 'Rice bed', depth: 4, bottom: 'weeds', ground: 'at the edge of the wild rice', ice: [15, 21], view: 0.2,
        scene: { rice: [5.5, 0], banks: [[-24, 100, 130, 15, 51]], folk: [0.1, 3.4, 60, 0] } },
      { id: 'cabbage', name: 'Weed line', depth: 5, bottom: 'weeds', ground: 'along the last green weeds', ice: [15, 21], view: 1.4,
        scene: { rice: false, reeds: [-58, 24], off: [30, 0.45], folk: [1, 1, 80, 0] } },
      { id: 'flat', name: 'Sand flat', depth: 6, bottom: 'sand', ground: 'on a wide sand flat', ice: [15, 21], view: 2.7,
        scene: { rice: false, off: [180, 0.2], rise: 0.75, marks: [['landing', 32, 150]], folk: [1, 1, 0, 0] } },
      { id: 'stumps', litter: 'wood', name: 'Stump field', depth: 6, bottom: 'reef', ground: 'over old drowned stumps', ice: [15, 21], view: -2.2,
        scene: { rice: false, stumps: true, banks: [[38, 96, 120, 16, 52]], marks: [['nest', -26, 84]], folk: [0.1, 2.4, -150, 0] } },
      { id: 'channel', name: 'Old channel', depth: 7, bottom: 'mud', ground: 'in the old river channel', ice: [14, 20], view: -1.0,
        scene: { rice: [8, 7], banks: [[-66, 88, 110, 15, 53], [66, 92, 110, 15, 54]], folk: [0.1, 2.6, 24, 0] } }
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
      pumpkinseed: { water: [3, 15], rate: 0.25 }, rockbass: { water: [6, 30], rate: 0.18 }, smallmouth: { size: { max: 18 } }, muskie: { size: { max: 50 } }, bowfin: {}, carp: {}, bullhead: {}
    },
    house: { style: 'lodge', is: 'nicer than most apartments' },
    look: { shore: 'homes', ridge: 0, road: true, houses: 'town', bare: 0 },
    spots: [
      { id: 'grays', name: 'Grays Bay', depth: 8, bottom: 'weeds', ground: 'over green weeds in Grays Bay', ice: [15, 22], view: 0,
        scene: { off: [0, 0.3], marks: [['bridge', 4, 104]], banks: [[-62, 100, 104, 23, 61, { homes: 4 }], [68, 104, 104, 23, 62, { homes: 4 }]], road: false, folk: [0.45, 1, 0, 0] } },
      { id: 'excelsior', name: 'Excelsior Bay', depth: 14, bottom: 'weeds', ground: 'on the weed edge in Excelsior Bay', ice: [14, 21], view: 1.3,
        scene: { off: [20, 0.35], marks: [['marina', 24, 112], ['steamer', -20, 96, 14], ['tower', -4, 236]], road: false, folk: [0.6, 1, -60, 1] } },
      { id: 'albans', name: 'St. Albans', depth: 21, bottom: 'sand', ground: 'on a sand break in St. Albans Bay', ice: [13, 20], view: 2.5,
        scene: { banks: [[-48, 92, 120, 25, 63, { homes: 4, rise: 0.22 }], [52, 96, 120, 25, 64, { homes: 4, rise: 0.22 }]], road: false, folk: [0.3, 1.1, 0, 0] } },
      { id: 'wayzata', name: 'Wayzata Bay', depth: 29, bottom: 'reef', ground: 'off a rock point in Wayzata Bay', ice: [12, 18], view: -2.2,
        scene: { off: [0, 0.36], marks: [['depot', 6, 122], ['tower', -38, 262]], rocks: [-46, 36], folk: [0.5, 1.2, 60, 0] } },
      { id: 'crystal', name: 'Crystal Bay', depth: 38, bottom: 'mud', ground: 'over the basin in Crystal Bay', ice: [10, 16], view: -1.0,
        scene: { rise: 0.72, folk: [1, 1, 0, 0] } }
    ]
  },
  leech: {
    water: { color: '#5b8a72', see: 11 },
    name: 'Leech Lake', open: 1.1, at: [-94.4, 47.15], label: 'left',
    about: 'Wooded points, wide bays and humps. Fish the edges.',
    fish: {
      perch: { water: [7, 28], rate: 1.7, size: { median: 8.6, spread: 0.2, max: 13 } }, walleye: { water: [10, 30], size: { median: 16, max: 26.5 } }, tullibee: { water: [18, 120], rate: 0.8, size: { min: 8, max: 16 } },
      pike: { rate: 1.1 }, crappie: { rate: 0.45, size: { min: 4, max: 14 } }, bluegill: { rate: 0.6, size: { max: 10 } }, bass: { rate: 0.35, size: { max: 18 } }, smallmouth: { rate: 0.8 }, muskie: { rate: 1.4, size: { median: 39 } },
      eelpout: { rate: 0.7, water: [22, 130] }, whitefish: { water: [30, 130], rate: 0.4 }, rockbass: { water: [6, 26], rate: 0.25 }, pumpkinseed: { rate: 0.25 }, bowfin: { rate: 0.4 }, bullhead: {}
    },
    house: { style: 'family', is: 'Grandpa\'s, from 1961' },
    look: { shore: 'points', ridge: 0.8, road: true, houses: 'some', bare: 0.35, reeds: true, islands: [[-70, 190, 80, 24, 21, 0.86, 0.06], [62, 210, 70, 23, 22, 0.86, 0.06]] },
    spots: [
      { id: 'boy', name: 'Boy Bay', depth: 8, bottom: 'weeds', ground: 'over weeds in sheltered Boy Bay', ice: [22, 30], view: 2.8, loons: true, open: 0.55,
        scene: { reeds: [38, 26], islands: [], off: [-30, 0.3], banks: [[-24, 94, 150, 24, 71, { homes: 2 }]], ridge: 0, road: false, folk: [0.4, 1.1, 90, 0] } },
      { id: 'goose', name: 'Goose Island', depth: 15, bottom: 'reef', ground: 'on a rock point by Goose Island', ice: [18, 26], view: 0.95, loons: true, open: 0.8,
        scene: { reeds: false, islands: [], banks: [[-14, 88, 110, 26, 72, { rise: 0.18 }]], rocks: [18, 34], marks: [['nest', 30, 90], ['marker', 44, 60]], ridge: 0, folk: [0.35, 1.3, 120, 1] } },
      { id: 'edge', name: 'Sand edge', depth: 21, bottom: 'sand', ground: 'where sand meets rock on the main lake', ice: [16, 24], view: -0.9,
        scene: { reeds: false, islands: [[-70, 240, 80, 24, 21, 0.86, 0.06]], rise: 0.55, ridge: 1.1, bare: 0.5, folk: [0.5, 1.5, 0, 0] } },
      { id: 'hump', name: 'Walker hump', depth: 27, bottom: 'reef', ground: 'on top of a hump in Walker Bay', ice: [14, 22], view: -2.0,
        scene: { reeds: false, islands: [], off: [10, 0.25], marks: [['tower', 16, 246], ['marina', -34, 150]], ridge: 0, folk: [0.8, 1, 60, 0] } },
      { id: 'walker', name: 'Walker Bay', depth: 48, bottom: 'mud', ground: 'over deep mud in Walker Bay', ice: [12, 19], view: 1.55,
        scene: { reeds: false, islands: [], off: [-10, 0.3], rise: 1.15, ridge: 0.8, folk: [1, 1, 0, 0] } }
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
      eelpout: { water: [8, 20], rate: 0.12 }, bluegill: { water: [3, 9], rate: 0.08 }, rockbass: { rate: 0.12 }, bass: { water: [3, 10], rate: 0.08 }, muskie: { water: [4, 15], rate: 0.3 }
    },
    house: { style: 'wheelhouse', is: 'a wheelhouse with bunks' },
    look: { shore: 'flats', ridge: 0, road: true, houses: 'wheels', bare: 0.15 },
    spots: [
      { id: 'reeds', name: 'Old reeds', depth: 5, bottom: 'weeds', ground: 'beside a dead reed bed', ice: [26, 34], view: 2.4,
        scene: { reeds: [16, 22], road: false, folk: [0.3, 1.2, 120, 0] } },
      { id: 'river', name: 'River mouth', depth: 7, bottom: 'sand', ground: 'on sand off the river mouth', ice: [22, 30], view: 1.2,
        scene: { banks: [[-42, 105, 130, 14, 81, { tall: 0.75 }], [40, 120, 130, 14, 82, { tall: 0.75, homes: 1 }]], stumps: false, folk: [0.4, 1.2, 0, 1] } },
      { id: 'first', name: 'First break', depth: 9, bottom: 'sand', ground: 'on the first drop from shore', ice: [22, 32], view: 0.1,
        scene: { banks: [[0, 190, 260, 13, 83, { homes: 5 }]], marks: [['landing', -12, 128]], folk: [1, 1, 0, 0] } },
      { id: 'rocks', name: 'Rock pile', depth: 11, bottom: 'reef', ground: 'on a lone pile of rock', ice: [20, 30], view: -1.2,
        scene: { rocks: [-14, 37], marks: [['marker', -24, 42]], rise: 0.75, road: false, folk: [0.2, 1.9, 60, 0] } },
      { id: 'flat', name: 'The big flat', depth: 15, bottom: 'mud', ground: 'on miles of flat mud', ice: [17, 27], view: -2.4,
        scene: { rise: 0.55, ridge: 0.8, bare: 0.3, folk: [0.6, 1.6, 0, 1] } }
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
      bass: { rate: 0.2 }, rockbass: { water: [6, 26], rate: 0.25 }, pumpkinseed: { water: [3, 11], rate: 0.25 }
    },
    house: { style: 'cabin', is: 'a little log cabin' },
    look: { shore: 'shield', ridge: 0, road: false, houses: 'cabins', bare: 0.2, rocks: true, islands: [[-24, 95, 62, 25, 31, 0.8, 0.24], [21, 150, 84, 32, 32, 0.8, 0.22], [64, 105, 74, 27, 33, 0.8, 0.26], [-82, 130, 96, 31, 34, 0.8, 0.22], [118, 100, 66, 26, 35, 0.8, 0.25], [171, 125, 90, 31, 36, 0.8, 0.22], [-135, 92, 58, 24, 37, 0.8, 0.26]] },
    spots: [
      { id: 'pike', name: 'Pike Bay', depth: 8, bottom: 'weeds', ground: 'over weeds in shallow Pike Bay', ice: [20, 28], view: 0.1, loons: true,
        scene: { rocks: false, reeds: [-40, 24], islands: [[62, 190, 84, 26, 33, 0.8, 0.2]], banks: [[-8, 125, 190, 23, 91, { tall: 0.85 }]], folk: [0.6, 1.1, 80, 0] } },
      { id: 'narrows', name: 'The narrows', depth: 15, bottom: 'sand', ground: 'on sand in a narrows between islands', ice: [12, 20], view: 1.5, loons: true,
        scene: { islands: [[-48, 86, 96, 36, 31, 0.76, 0.32], [50, 88, 92, 34, 32, 0.76, 0.34], [4, 230, 70, 24, 33, 0.8, 0.24], [180, 110, 90, 30, 34, 0.8, 0.24]], rocks: [30, 40], folk: [0.3, 1.1, 0, 0] } },
      { id: 'island', name: 'Island reef', depth: 24, bottom: 'reef', ground: 'on a granite reef off an island', ice: [16, 24], view: -0.75, loons: true,
        scene: { islands: [[-16, 90, 84, 34, 35, 0.72, 0.36], [66, 210, 90, 28, 36, 0.8, 0.22], [-110, 160, 90, 30, 37, 0.8, 0.24]], rocks: [12, 32], marks: [['marker', 22, 44], ['nest', 42, 100]], folk: [0.35, 1.3, 70, 1] } },
      { id: 'big', name: 'Big Bay', depth: 33, bottom: 'mud', ground: 'where rock turns to mud in Big Bay', ice: [14, 22], view: 2.65, loons: true,
        scene: { rocks: false, rise: 0.62, islands: [[-52, 260, 80, 24, 38, 0.8, 0.22], [28, 280, 100, 26, 39, 0.8, 0.22]], bare: 0.35, folk: [1, 1, 0, 0] } },
      { id: 'trench', name: 'The trench', depth: 47, bottom: 'mud', ground: 'in a deep cut between islands', ice: [12, 20], view: -2.1, loons: true,
        scene: { islands: [[-36, 96, 110, 46, 40, 0.5, 0.56], [44, 104, 104, 42, 41, 0.52, 0.54], [130, 110, 90, 30, 42, 0.8, 0.26]], rocks: false, folk: [0.2, 1.4, 5, 0] } }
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
      rockbass: { water: [6, 26], rate: 0.35 }, pumpkinseed: { water: [3, 11], rate: 0.25 }, bullhead: {}
    },
    house: { style: 'hub', is: 'a pop-up hub tent' },
    look: { shore: 'resorts', ridge: 0, road: true, houses: 'crowd', bare: 0 },
    spots: [
      { id: 'wilson', name: 'Wilson Bay', depth: 8, bottom: 'weeds', ground: 'over weed beds in Wilson Bay', ice: [16, 24], view: 1.3,
        scene: { reeds: [44, 24], off: [-20, 0.3], banks: [[-20, 96, 150, 29, 101, { homes: 3 }]], road: false, folk: [0.35, 1.1, 0, 0] } },
      { id: 'narrows', name: 'Gull Narrows', depth: 14, bottom: 'sand', ground: 'on sand near the Gull Narrows', ice: [10, 17], view: -0.9,
        scene: { marks: [['bridge', -4, 108]], banks: [[-66, 94, 104, 28, 102, { homes: 2 }], [60, 98, 104, 28, 103, { homes: 2 }]], road: false, folk: [0.4, 1, 0, 1] } },
      { id: 'steamboat', name: 'Steamboat Bay', depth: 21, bottom: 'reef', ground: 'off a rocky point in Steamboat Bay', ice: [14, 21], view: 0.1,
        scene: { off: [24, 0.35], marks: [['marina', 26, 116]], banks: [[-40, 92, 96, 30, 104, { rise: 0.22 }]], rocks: [-22, 40], folk: [0.7, 1, 0, 0] } },
      { id: 'hump', name: 'The hump', depth: 30, bottom: 'reef', ground: 'on a hump in the main lake', ice: [12, 19], view: 2.5,
        scene: { rise: 0.7, folk: [0.55, 1.5, 60, 0] } },
      { id: 'basin', name: 'The basin', depth: 38, bottom: 'mud', ground: 'over the main basin', ice: [11, 17], view: -2.2,
        scene: { rise: 0.85, off: [180, 0.15], folk: [1, 1, 0, 1] } }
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
      pumpkinseed: { water: [3, 12], rate: 0.6 }, rockbass: { water: [5, 22], rate: 0.3 }
    },
    house: { style: 'darkhouse', is: 'a dark house, rented from the resort', rental: true }, hear: { augers: 1, sled: 1.6 },
    look: { shore: 'flooded', ridge: 0, road: true, houses: 'reservoir', bare: 0, stumps: true, islands: [[-58, 170, 60, 17, 24, 0.84, 0.03], [74, 210, 90, 18, 25, 0.84, 0.03]] },
    spots: [
      { id: 'bay', name: 'Back bay', depth: 5, bottom: 'weeds', ground: 'over weeds in a quiet back bay', ice: [14, 20], view: 2.6, open: 0.6,
        scene: { stumps: false, reeds: [30, 22], islands: [], off: [-20, 0.35], banks: [[-26, 90, 130, 20, 111], [74, 104, 110, 19, 112]], road: false, folk: [0.3, 1.2, 120, 0] } },
      { id: 'stumps', litter: 'wood', name: 'Stump flat', depth: 9, bottom: 'reef', ground: 'over stumps from before the dam', ice: [14, 20], view: 1.3,
        scene: { islands: [[-58, 170, 60, 17, 24, 0.84, 0.03]], marks: [['nest', 24, 82]], road: false, folk: [0.3, 1.4, -70, 0] } },
      { id: 'point', name: 'Island point', depth: 14, bottom: 'sand', ground: 'off the point of an island', ice: [13, 19], view: 0,
        scene: { stumps: false, islands: [], banks: [[-22, 90, 96, 21, 113, { rise: 0.16 }]], folk: [1, 1, 0, 0] } },
      { id: 'hump', name: 'Rock hump', depth: 20, bottom: 'reef', ground: 'on top of a rock hump', ice: [13, 18], view: -1.2,
        scene: { stumps: false, rocks: [-14, 34], marks: [['marker', -24, 42]], rise: 0.8, folk: [0.35, 1.4, 0, 1] } },
      { id: 'river', name: 'Old river', depth: 27, bottom: 'mud', ground: 'in the old river bed', ice: [11, 16], view: -2.3,
        scene: { islands: [], banks: [[-58, 92, 110, 20, 114], [58, 92, 110, 20, 115]], folk: [0.3, 1.3, 10, 0], road: false } },
      { id: 'dam', name: 'Dam hole', depth: 35, bottom: 'mud', ground: 'in the deep hole above the dam', ice: [9, 15], view: 0.7,
        scene: { stumps: false, islands: [], off: [0, 0.3], marks: [['dam', 0, 108]], banks: [[-62, 112, 92, 20, 116], [64, 112, 92, 20, 117]], road: false, folk: [1, 1, 60, 0] } }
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
      bass: { rate: 0.4, size: { max: 18.5 } }, rockbass: { water: [5, 24], rate: 0.6, size: { max: 9.5 } }, pumpkinseed: { rate: 0.25, size: { max: 8 } }
    },
    house: { style: 'homemade', is: 'a homemade portable you dragged out' }, hear: { augers: 0.35, sled: 0.4 },
    look: { shore: 'ring', ridge: 0, road: false, houses: 'quiet', bare: 0.35 },
    spots: [
      { id: 'weeds', name: 'Weed bay', depth: 9, bottom: 'weeds', ground: 'over the last green weeds', ice: [13, 19], view: 2.4,
        scene: { reeds: [-34, 23], off: [24, 0.35], folk: [1, 1, 60, 0] } },
      { id: 'point', name: 'Weed point', depth: 17, bottom: 'reef', ground: 'on a point past the weed edge', ice: [13, 18], view: 1.2,
        scene: { banks: [[-22, 88, 92, 24, 121, { rise: 0.2, homes: 1 }]], rocks: [8, 42], folk: [1, 1, 80, 1] } },
      { id: 'drop', name: 'The drop', depth: 26, bottom: 'sand', ground: 'where the lake starts to fall away', ice: [12, 17], view: 0,
        scene: { marks: [['landing', 18, 118]], folk: [1, 1, 0, 0] } },
      { id: 'shelf', name: 'Mud shelf', depth: 38, bottom: 'mud', ground: 'on a mud shelf halfway down', ice: [12, 17], view: -1.2,
        scene: { off: [0, 0.4], rise: 1.1, bare: 0.5, folk: [0.6, 1.2, 0, 1] } },
      { id: 'basin', name: 'Deep basin', depth: 60, bottom: 'mud', ground: 'over the deepest part of the lake', ice: [10, 15], view: -2.4,
        scene: { rise: 0.72, bare: 0.6, ridge: 0.6, folk: [0.3, 2, 30, 0] } }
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
      muskie: { rate: 0.5 }, crappie: { water: [6, 16], habitat: { weeds: 1.4 }, rate: 0.12 }, rockbass: { rate: 0.6 }, bluegill: { rate: 0.12 }, bass: { rate: 0.2 }, pumpkinseed: { rate: 0.06 }
    },
    house: { style: 'suite', is: 'a big resort rental with nine holes', rental: true },
    look: { shore: 'basin', ridge: 0, road: true, houses: 'city', city: [[-20, 46, 180], [80, 60, 100], [180, 55, 100]], bare: 0.08 },
    spots: [
      { id: 'wahkon', name: 'Wahkon Bay', depth: 10, bottom: 'weeds', ground: 'on the edge of the weeds', ice: [18, 28], view: 2.6, open: 0.9,
        scene: { reeds: [58, 30], banks: [[-34, 120, 190, 21, 131, { homes: 5 }], [66, 170, 190, 20, 132, { homes: 3 }]], city: [[20, 62, 90], [150, 70, 80]], road: false, folk: [0.5, 1.2, 40, 1] } },
      { id: 'garrison', name: 'Garrison rocks', depth: 15, bottom: 'reef', ground: 'on a rock reef off Garrison', ice: [16, 26], view: 1.6,
        scene: { rocks: [24, 40], banks: [[-12, 96, 190, 20, 133, { homes: 4 }]], marks: [['bigfish', -7, 66, 10]], city: [[80, 60, 110], [-120, 70, 80]], road: false, folk: [0.4, 1.3, 90, 0] } },
      { id: 'main', name: 'Main street', depth: 20, bottom: 'sand', ground: 'on sand, right off the main road', ice: [18, 28], view: 0,
        scene: { city: [[-6, 42, 230], [92, 50, 130], [180, 55, 120]] } },
      { id: 'gravel', name: 'Gravel bar', depth: 24, bottom: 'reef', ground: 'on a hump of gravel', ice: [16, 26], view: -1.1,
        scene: { city: [[-50, 60, 140], [62, 56, 120], [170, 90, 80]], marks: [['marker', 12, 58]], folk: [0.6, 1.2, 0, 1], roadAt: 14 } },
      { id: 'flat', name: 'Mud flat', depth: 28, bottom: 'mud', ground: 'on top of a big mud flat', ice: [15, 25], view: -2.2,
        scene: { city: [[-30, 84, 170], [100, 110, 90]], rise: 0.8, ridge: 0.8, folk: [0.55, 1.5, 0, 0] } },
      { id: 'hole', name: 'Off the flat', depth: 38, bottom: 'mud', ground: 'in the deep, where the mud flat drops off', ice: [14, 24], view: 3.0,
        scene: { city: [[34, 150, 170], [-130, 170, 100]], rise: 0.6, ridge: 1.1, road: false, folk: [0.2, 1.9, 0, 1] } }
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
      eelpout: { water: [24, 60] }, crappie: { water: [9, 22], habitat: { mud: 1.2 }, rate: 0.3 }, tullibee: { water: [26, 60], rate: 0.8 }, whitefish: { water: [26, 60], rate: 0.35 }, muskie: { rate: 0.35, size: { median: 40, max: 56 } }, bluegill: { rate: 0.15 }, rockbass: { rate: 0.4 }, sauger: { rate: 0.1 }, pumpkinseed: { water: [3, 14], rate: 0.25 }, bass: { water: [5, 15], rate: 0.2 }
    },
    house: { style: 'dayshack', is: 'a plain rented day shack, already warm', rental: true },
    look: { shore: 'forest', ridge: 0, road: true, houses: 'lone', bare: 0.3 },
    spots: [
      { id: 'mallard', name: 'Mallard Point', depth: 12, bottom: 'weeds', ground: 'on the outside edge of the weeds', ice: [18, 24], view: 2.2, loons: true,
        scene: { banks: [[-32, 96, 170, 24, 141, { sand: 1, rise: 0.16 }]], reeds: [50, 32], road: false, folk: [1, 1, 60, 0] } },
      { id: 'ravens', name: 'Ravens Point', depth: 16, bottom: 'sand', ground: 'on sand and gravel', ice: [17, 23], view: 0.9, loons: true,
        scene: { banks: [[42, 110, 190, 25, 142, { sand: 1, rise: 0.18 }]], marks: [['nest', 16, 104]], folk: [1, 1, 0, 0] } },
      { id: 'timber', litter: 'wood', name: 'Old timber', depth: 19, bottom: 'mud', ground: 'by timber on the bottom', ice: [16, 22], view: -0.6, loons: true,
        scene: { banks: [[8, 150, 210, 21, 143, { sand: 1, rise: 0.12 }]], stumps: true, road: false, folk: [1, 1.4, -50, 0] } },
      { id: 'moses', name: 'Moses Bar', depth: 22, bottom: 'sand', ground: 'on the edge of a long bar', ice: [15, 21], view: -1.7, loons: true,
        scene: { rise: 0.85, ridge: 0.7, folk: [1, 1.2, 0, 1] } },
      { id: 'center', name: 'Center Bar', depth: 26, bottom: 'reef', ground: 'on the hard edge of Center Bar', ice: [15, 21], view: -2.6, loons: true,
        scene: { rise: 0.6, ridge: 1, ridgeAt: 24, bare: 0.45, road: false, folk: [1, 2.2, 150, 0] } },
      { id: 'hole', name: 'The deep hole', depth: 48, bottom: 'mud', ground: 'in the deepest water you can reach', ice: [14, 20], view: 3.1, loons: true,
        scene: { off: [20, 0.3], bare: 0.4, road: false, folk: [1, 1.6, 40, 1] } }
    ]
  }
};
for (const [id, lake] of Object.entries(LAKES)) { lake.id = id; for (const s of lake.spots) { s.lake = id; s.fish = lake.fish; } }
// The Extravaganza is fished on Gull, on a bay with no spot of its own.
export const spotOf = (lake, id) => (id === 'extravaganza' ? { name: 'the Extravaganza' } : LAKES[lake ?? 'lotw']?.spots.find(s => s.id === id) ?? GONE[`${lake}.${id}`]);
// Spots the game no longer has. Old journals and logs still name them.
const GONE = { 'superior.lester': { name: 'River mouth' } };
