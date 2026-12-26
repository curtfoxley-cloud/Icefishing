// Every lake is data: where it sits on the map, what swims in it, how it looks from
// the ice, and where you can drill.
//
// at      longitude and latitude, for the Minnesota map
// fish    the species in the lake. Each entry can override `water` or `habitat` from
//         species.js, and `rate` says how common the fish is here (1 is usual)
// look    what the world builds around you. See world/scenery.js
//         `sun` puts the sun at a true bearing, in degrees, where the shore gives it away:
//         at Duluth it comes up over the lake, behind you when you face the hill
// rental  the fish house here belongs to a resort, which drills the holes before you come
// spots   shallowest to deepest. `ice` is the range of thickness in inches; every new
//         hole draws its own. `view` turns the horizon, in radians. `loons` marks the
//         wooded spots where a loon may call
export const LAKES = {
  lotw: {
    name: 'Lake of the Woods', at: [-94.9, 49.12], label: 'right',
    about: 'Big water on the Canadian border. Walleye country.',
    fish: { walleye: {}, sauger: {}, perch: {}, pike: {}, eelpout: {}, whitefish: {} },
    look: { shore: 'pines', ridge: 1, road: true, houses: 'village', bare: 0 },
    rental: true,
    spots: [
      { id: 'weeds', name: 'Weed bay', depth: 9, bottom: 'weeds', ground: 'over standing weeds', ice: [24, 34], view: 2.5, loons: true },
      { id: 'break', name: 'Sand break', depth: 16, bottom: 'sand', ground: 'on a sand break', ice: [20, 30], view: 1.1 },
      { id: 'reef', name: 'Rock reef', depth: 22, bottom: 'reef', ground: 'beside a rock reef', ice: [16, 24], view: 0, loons: true },
      { id: 'mud', name: 'Mud flat', depth: 29, bottom: 'mud', ground: 'over soft mud', ice: [13, 21], view: -1.0 },
      { id: 'deep', name: 'Deep hole', depth: 36, bottom: 'mud', ground: 'in the deepest hole around', ice: [9, 16], view: -2.35 }
    ]
  },
  superior: {
    name: 'Lake Superior', at: [-90.2, 47.3], label: 'below',
    about: 'Off Duluth, in sight of the Lift Bridge. Deep water and thin ice.',
    fish: {
      laketrout: {}, coho: {}, whitefish: { water: [28, 85], habitat: {}, rate: 0.75 }, eelpout: { water: [40, 200], habitat: {}, rate: 0.9 }
    },
    look: { shore: 'duluth', ridge: 1, road: false, houses: 'tents', bare: 1, edge: 46, sun: { morning: -176, day: -113 } },
    spots: [
      { id: 'canal', name: 'Ship canal', depth: 30, bottom: 'sand', ground: 'over sand near the ship canal', ice: [9, 14], view: 0.3 },
      { id: 'lester', name: 'River mouth', depth: 48, bottom: 'reef', ground: 'over rock off a river mouth', ice: [8, 13], view: 1.0 },
      { id: 'clay', name: 'Clay slope', depth: 66, bottom: 'mud', ground: 'on a long clay slope', ice: [7, 12], view: -0.3 },
      { id: 'ledge', name: 'The ledge', depth: 88, bottom: 'reef', ground: 'where the ledge falls away', ice: [6, 10], view: -1.5 },
      { id: 'open', name: 'Big water', depth: 115, bottom: 'mud', ground: 'out by the open water', ice: [5, 9], view: 2.75 }
    ]
  },
  rice: {
    name: 'Rice Lake', at: [-92.17, 46.9], label: 'left',
    about: 'A shallow reservoir north of Duluth, full of wild rice and quiet.',
    fish: { walleye: { water: [7, 14], habitat: { mud: 1.5, sand: 1.1 }, rate: 0.75 }, pike: { rate: 1.5, habitat: { weeds: 2, sand: 1.2, reef: 1.2 } }, perch: { water: [5, 24], rate: 0.9 }, crappie: { water: [8, 14], habitat: { reef: 1.7, mud: 1.2 } }, bluegill: { water: [3, 9] } },
    look: { shore: 'bog', ridge: 0, road: false, houses: 'few', bare: 0, rice: true },
    spots: [
      { id: 'ricebed', name: 'Rice bed', depth: 5, bottom: 'weeds', ground: 'at the edge of the wild rice', ice: [20, 28], view: 0.2 },
      { id: 'cabbage', name: 'Weed line', depth: 6, bottom: 'weeds', ground: 'along the last green weeds', ice: [20, 28], view: 1.4, loons: true },
      { id: 'flat', name: 'Sand flat', depth: 8, bottom: 'sand', ground: 'on a wide sand flat', ice: [18, 26], view: 2.7 },
      { id: 'stumps', name: 'Stump field', depth: 9, bottom: 'reef', ground: 'over old drowned stumps', ice: [17, 25], view: -2.2, loons: true },
      { id: 'channel', name: 'Old channel', depth: 11, bottom: 'mud', ground: 'in the old river channel', ice: [14, 22], view: -1.0, loons: true }
    ]
  },
  minnetonka: {
    name: 'Lake Minnetonka', at: [-93.58, 44.92], label: 'left',
    about: 'Bays and big houses west of Minneapolis. Panfish and bass.',
    fish: { bluegill: {}, crappie: {}, bass: {}, pike: { rate: 0.8 }, walleye: { water: [20, 42], rate: 0.45 }, perch: { rate: 0.35 } },
    look: { shore: 'homes', ridge: 0, road: true, houses: 'town', bare: 0 },
    spots: [
      { id: 'grays', name: 'Grays Bay', depth: 8, bottom: 'weeds', ground: 'over green weeds in Grays Bay', ice: [15, 22], view: 0 },
      { id: 'excelsior', name: 'Excelsior Bay', depth: 14, bottom: 'weeds', ground: 'on the weed edge in Excelsior Bay', ice: [14, 21], view: 1.3 },
      { id: 'albans', name: 'St. Albans', depth: 21, bottom: 'sand', ground: 'on a sand break in St. Albans Bay', ice: [13, 20], view: 2.5 },
      { id: 'wayzata', name: 'Wayzata Bay', depth: 29, bottom: 'reef', ground: 'off a rock point in Wayzata Bay', ice: [12, 18], view: -2.2 },
      { id: 'crystal', name: 'Crystal Bay', depth: 38, bottom: 'mud', ground: 'over the basin in Crystal Bay', ice: [10, 16], view: -1.0 }
    ]
  }
};
for (const [id, lake] of Object.entries(LAKES)) { lake.id = id; for (const s of lake.spots) { s.lake = id; s.fish = lake.fish; } }
export const spotOf = (lake, id) => LAKES[lake ?? 'lotw']?.spots.find(s => s.id === id);
