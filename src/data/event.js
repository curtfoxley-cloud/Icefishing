// The Brainerd Jaycees Ice Fishing Extravaganza, on Hole-in-the-Day Bay. Pure data: change
// the event here when the real one changes. The rules follow the 2024 to 2027 event pages
// at icefishing.org. Sponsors, vendors, prizes, causes and people are all made up.
//
// Clock times are minutes after midnight. Sizes are in inches, metres for the site.
export const CALENDAR = { first: 2027, month: 2, week: 1 };      // the first Saturday in February. The real 2027 date is February 6

export const RULES = {
  open: 630, ceremony: 705, start: 720, end: 900,                // 10:30, 11:45, noon, 3 PM
  line: { casual: 915, run: 905 },                               // be in the weigh-in line by then
  holesMax: 2, polesPerHole: 1, baitMax: 4,
  warnings: { casual: 3, run: 2 },                               // casual: they hold your rod a while. run: you are out
  held: 5,                                                       // contest minutes they keep the rod
  alive: { casual: 170, run: 80 },                               // seconds a fish lasts in the pail
  prizes: 150,
  board: [
    'Contest fishing runs from noon to 3 PM. The cannon starts it and the cannon ends it.',
    'Fish only the holes we drilled. Leave your auger at home.',
    'One ticket, one hole. One pole in each hole. Two holes at most.',
    'Keep your hole where we can see it. No shelters and no windbreaks.',
    'Tip-ups, fish finders and underwater cameras are fine.',
    'Bait fish must be 4 inches or shorter.',
    'Before noon you may check your depth. You may not put a baited line in the water.',
    'Bring your fish to the weigh-in tent alive, and right away.',
    'Only your heaviest weighed fish counts. You may weigh in as many as you like.',
    'If two fish weigh the same, the one weighed first wins.',
    'Be in the weigh-in line by the deadline. After that the line is closed.'
  ]
};
// How long the whole event takes in real minutes, from the parking lot to the awards.
export const FORMATS = { quick: { name: 'Quick', minutes: 20 }, standard: { name: 'Standard', minutes: 30 }, championship: { name: 'Championship', minutes: 45 } };
// How a Standard event spends its 30 minutes. The other formats keep the same shares. `to` is
// the event clock when the stage ends, and `line` means the weigh-in deadline.
export const STAGES = [
  { id: 'setup', name: 'Arrival, registration and setup', minutes: 5, to: 705 }, { id: 'ceremony', name: 'Opening ceremony and cannon', minutes: 2, to: 720 },
  { id: 'fishing', name: 'Fishing', minutes: 18, to: 900 }, { id: 'weigh', name: 'Final weigh-in', minutes: 3, to: 'line' }, { id: 'awards', name: 'Results and awards', minutes: 2, to: 930 }
];
// How the bite runs from noon to 3 PM, for you and for everybody else. 1 is usual.
export const BITE = [[720, 1.3], [745, 1.15], [790, 0.85], [830, 0.8], [865, 1], [885, 1.3], [900, 1.35]];

// Four sections around Center Ice. Depth runs from the first number to the second.
export const SECTIONS = [
  { id: 1, name: 'The Shallows', color: '#d9442f', side: [-1, -1], depth: [7, 14], bottom: 'weeds', say: 'Weeds and shallow water. Pike cruise here, and little fish hide here' },
  { id: 2, name: 'The Flats', color: '#2f73b8', side: [1, -1], depth: [15, 23], bottom: 'sand', say: 'Even sand. Perch and walleye wander through' },
  { id: 3, name: 'The Deep End', color: '#3d9a5b', side: [-1, 1], depth: [26, 41], bottom: 'mud', say: 'Deep mud. Tullibee country. Once in a while, something ugly and heavy' },
  { id: 4, name: 'The Break', color: '#e0a126', side: [1, 1], depth: [11, 33], bottom: 'reef', say: 'The bottom drops fast. Two holes side by side can fish like two lakes' }
];
export const GRID = { gap: 3.2, cols: 38, rows: 34, aisle: 6.5, hub: [27, 23] };   // per section, in metres

// Fish of the bay on contest day. Small ones are common and big ones are rare, as at the
// weigh-in tent. `rate` and `size` lay over data/species.js.
export const FISH = {
  perch: { water: [5, 32], rate: 2.4, size: { median: 6.4, spread: 0.2 } }, bluegill: { water: [5, 22], habitat: { weeds: 1.8, reef: 1.2 }, rate: 1.0, size: { median: 5.9 } },
  rockbass: { water: [6, 24], habitat: { reef: 1.7, weeds: 1.3 }, rate: 1.2, size: { median: 6.4 } }, crappie: { water: [12, 34], rate: 0.5, size: { median: 7.8 } },
  tullibee: { water: [24, 60], rate: 1.15, size: { median: 10.6, spread: 0.2 } }, walleye: { water: [12, 36], habitat: { reef: 1.5, sand: 1.2 }, rate: 0.8, size: { median: 12.6, spread: 0.31, max: 30 } },
  pike: { water: [4, 26], habitat: { weeds: 2, sand: 1.3, reef: 1.4 }, rate: 0.4, size: { median: 18, spread: 0.25, min: 12, max: 43 } }, bass: { water: [6, 20], rate: 0.45, size: { median: 11 } },
  eelpout: { water: [24, 55], rate: 2.2, size: { median: 18 } }, smallmouth: { rate: 0.12 }, muskie: { rate: 0.12, size: { median: 33 } }
};

// Kinds of people. `share` of the crowd, how well they fish, how fast they walk a fish in
// (metres a second), and minutes to unhook it and get moving.
export const PROFILES = {
  local: { share: 0.2, skill: 1.5, likes: 'walleye', walk: 1.7, slow: [1, 4] },
  weekend: { share: 0.38, skill: 0.9, likes: null, walk: 1.5, slow: [2, 8] },
  hunter: { share: 0.1, skill: 1.7, likes: 'pike', walk: 2.4, slow: [0.5, 2] },
  family: { share: 0.2, skill: 0.6, likes: 'perch', walk: 1.2, slow: [3, 12] },
  oldtimer: { share: 0.12, skill: 1.25, likes: 'tullibee', walk: 1.0, slow: [2, 6] }
};
// About how many fish the whole crowd weighs in.
export const CROWD = { easy: { fish: 190, name: 'Friendly' }, normal: { fish: 400, name: 'Regular' }, hard: { fish: 730, name: 'The real thing' } };

export const ENTRY = { fee: { 1: 20, 2: 35 }, pocket: 120 };     // you never arrive with less than `pocket`

// First to last place. Every year picks one of each.
export const PRIZES = [
  { to: 1, cash: 0, of: ['a new pickup truck', 'a crew cab pickup', 'a three-quarter-ton pickup'] },
  { to: 2, cash: 0, of: ['a snowmobile', 'a four-wheeler', 'a side-by-side'] },
  { to: 3, cash: 250, of: ['a wheelhouse trailer', 'a full ice fishing package', 'a boat and trailer'] },
  { to: 10, cash: 300, of: ['a power auger', 'a rod locker with six rods', 'a sled and a flip-over'] },
  { to: 25, cash: 120, of: ['a hub shelter', 'a flasher', 'an underwater camera'] },
  { to: 50, cash: 60, of: ['two rods and reels', 'a stocked tackle bag', 'a propane heater'] },
  { to: 150, cash: 25, of: ['a tackle box', 'a tip-up set', 'a pair of ice cleats', 'a five-gallon pail of lures'] }
];
export const RAFFLE = { price: 5, max: 10, draw: 840, odds: 0.018, of: ['a power auger', 'a wood-fired sauna day', 'a year of waxworms', 'a hand-carved decoy'] };

// Made-up causes. This is a game: nothing in it gives real money to anyone.
export const CAUSES = [['Youth hockey skate library', 0.24], ['Community food shelf', 0.27], ['Summer camp scholarships', 0.2], ['Volunteer fire hall heater fund', 0.17], ['Learn-to-fish day for kids', 0.12]];

export const VENDORS = [
  { id: 'grill', name: 'Northwoods Grill', color: '#b8432c', call: 'Brats! Hot brats!', sells: [
    { id: 'brat', name: 'Brat with kraut', cost: 6, warm: 0.34, say: 'Best brat on the ice' }, { id: 'burger', name: 'Burger', cost: 8, warm: 0.4, say: 'It steams when you open it' }, { id: 'dog', name: 'Hot dog', cost: 4, warm: 0.24, say: 'Ketchup freezes fast out here' }, { id: 'fries', name: 'Fries', cost: 5, warm: 0.22, say: 'Share them or hide them' }] },
  { id: 'coffee', name: 'Frozen Lake Coffee', color: '#6b4a32', call: 'Hot coffee over here!', sells: [
    { id: 'coffee', name: 'Coffee', cost: 3, warm: 0.3, say: 'Too hot to drink. Just right to hold' }, { id: 'cocoa', name: 'Hot chocolate', cost: 4, warm: 0.32, say: 'Extra marshmallows, no charge' }, { id: 'thermos', name: 'Thermos', cost: 24, once: true, warm: 0.5, say: 'Filled to the top. It keeps you warm longer' }] },
  { id: 'bait', name: 'Minnesota Bait & Tackle', color: '#2f6b4a', call: 'Fresh bait! Waxies and shiners!', sells: [
    { id: 'waxies', name: 'Fresh waxworms', cost: 5, bait: 6, say: 'Lively ones. Fish come over quicker for a while' }, { id: 'shiners', name: 'Three-inch shiners', cost: 6, bait: 6, say: 'Under the four-inch limit. Fish come over quicker for a while' }, { id: 'jigs', name: 'Jigs, hooks and line', cost: 9, lures: 2, say: 'Two spare rigs, tied and ready' }] },
  { id: 'outfit', name: 'North Country Outfitters', color: '#3b5a86', call: 'Hats and gloves! Souvenirs!', sells: [
    { id: 'g:mitts-blaze', name: 'Blaze orange mitts', cost: 28, say: 'Nobody will lose you' }, { id: 'g:mitts-green', name: 'Pine green mitts', cost: 28, say: 'Quiet, warm and a bit stiff' }, { id: 'g:pail-blue', name: 'Event pail', cost: 18, say: 'Blue, with this year on the side' }, { id: 'hat', name: 'Stocking cap', cost: 22, once: true, warm: 0.25, say: 'Pulled down over the ears' }] }
];

// Looks you keep for good, here and on every other lake. `win` says how you get one. A `lake` means it only
// comes out on that one, and what you used before stands in for it anywhere else. `trim` is for a rod.
export const GEAR = {
  'auger-plain': { slot: 'auger', name: 'Gas auger', color: '#b9331d', free: true, does: 'Quick and loud' }, 'auger-hand': { slot: 'auger', name: 'Hand auger', color: '#8f999f', free: true, does: 'Slow and quiet. Big fish stay close for a while' }, 'auger-electric': { slot: 'auger', name: 'Electric auger', color: '#d9a21f', does: 'Quick and quiet. Big fish stay close for a while', win: 'Challenge: Ten through the ice' },
  'mitts-plain': { slot: 'mitts', name: 'Leather choppers', color: '#b07a3e', free: true }, 'mitts-blaze': { slot: 'mitts', name: 'Blaze orange mitts', color: '#e8622a', win: 'Sold at North Country Outfitters' }, 'mitts-green': { slot: 'mitts', name: 'Pine green mitts', color: '#3f6b4c', win: 'Sold at North Country Outfitters' }, 'mitts-jaycee': { slot: 'mitts', name: 'Extravaganza mitts', color: '#2f5f9a', win: 'Take part once' },
  'mitts-night': { slot: 'mitts', name: 'Midnight mitts', color: '#2b3350', win: 'Challenge: After dark' }, 'mitts-storm': { slot: 'mitts', name: 'Storm gray mitts', color: '#7f8b96', win: 'Challenge: Storm watch' }, 'mitts-old': { slot: 'mitts', name: 'Old Timer mitts', color: '#6b3f22', win: 'Challenge: Hold on tight' },
  'rod-plain': { slot: 'rod', name: 'Black rod', color: '#1c2b33', free: true }, 'rod-red': { slot: 'rod', name: 'Contest red rod', color: '#a02a1e', win: 'Weigh in a fish' }, 'rod-blue': { slot: 'rod', name: 'Ice blue rod', color: '#3f8fc0', win: 'Finish in the top 50' }, 'rod-gold': { slot: 'rod', name: 'Gold champion rod', color: '#d6a32c', win: 'Win the Extravaganza' },
  'rod-birch': { slot: 'rod', name: 'Birch rod', color: '#d8c7a4', win: 'Challenge: Feel your way' }, 'rod-pike': { slot: 'rod', name: 'Pike green rod', color: '#4f7a3f', win: 'Challenge: Gator' }, 'rod-copper': { slot: 'rod', name: 'Copper rod', color: '#b3683a', win: 'Challenge: Wall hangers' },
  'mitts-beaver': { slot: 'mitts', name: 'Beaver mitts', color: '#5a3d28', win: 'Win a Survival day on Lake of the Woods' }, 'pail-wind': { slot: 'pail', name: 'Red Lake pail', color: '#a3432f', win: 'Win a Survival day on Upper Red Lake' }, 'mitts-hot': { slot: 'mitts', name: 'Ember mitts', color: '#c9502b', win: 'Challenge: Hot hand' }, 'rod-steel': { slot: 'rod', name: 'Steelhead silver rod', color: '#aebcc6', win: 'Challenge: Superior slam' }, 'box-storm': { slot: 'box', name: 'Cloud gray tackle box', color: '#6f7d8a', win: 'Challenge: Any kind of sky' },
  'mitts-barn': { slot: 'mitts', name: 'Barn red mitts', color: '#8f2b22', win: 'Sold at the bait shop' }, 'pail-butter': { slot: 'pail', name: 'Butter yellow pail', color: '#e3c25a', win: 'Sold at the bait shop' }, 'rod-loon': { slot: 'rod', name: 'Loon black and white rod', color: '#e6e9ea', win: 'Sold at the bait shop' },
  'rod-purple': { slot: 'rod', name: 'Purple guitar rod', color: '#6a1fc0', lake: 'minnetonka', win: 'Sold at the bait shop', does: 'Only for Lake Minnetonka. Gold frets, and it plays when you land one', trim: { metal: '#f2c14e', reel: '#e0a92c', grip: '#efe8f4', frets: '#ffd466' } },
  'rod-cedar': { slot: 'rod', name: 'Cedar rod', color: '#8a4b2e', win: 'Challenge: Let them grow' },
  'pail-plain': { slot: 'pail', name: 'White pail', color: '#e2e4e0', free: true }, 'pail-blue': { slot: 'pail', name: 'Event pail', color: '#3d7ab8', win: 'Sold at North Country Outfitters' }, 'pail-run': { slot: 'pail', name: 'Black pail of the Run', color: '#33383d', win: 'Finish the Extravaganza Run in the top 150' },
  'pail-red': { slot: 'pail', name: 'Red pail', color: '#a83a2c', win: 'Challenge: A dozen kinds' }, 'pail-copper': { slot: 'pail', name: 'Copper pail', color: '#b87445', win: 'Challenge: The whole book' },
  'pail-enamel': { slot: 'pail', name: 'Blue enamel pail', color: '#2f4f8f', win: 'Challenge: Fish on Friday' },
  'pail-perch': { slot: 'pail', name: 'Perch pail', color: '#b9a52e', win: 'Have a good day at the Perch Power Hour' },
  'box-tan': { slot: 'box', name: 'Tan tackle box', color: '#a58a5c', win: 'Challenge: Mixed bag' }, 'box-map': { slot: 'box', name: 'Lake blue tackle box', color: '#35719c', win: 'Challenge: Every lake' },
  'box-plain': { slot: 'box', name: 'Green tackle box', color: '#24463a', free: true }, 'box-event': { slot: 'box', name: 'Extravaganza tackle box', color: '#c84a24', win: 'Enter three years' }, 'box-legend': { slot: 'box', name: 'Local Legend box', color: '#7a2f6b', win: 'Finish in the top 10' }
};
// How each auger drills. pace: inches a second. turn: how fast it spins. calm: how many
// seconds the big fish stay close after you drill. The gas auger scares them off.
export const AUGERS = {
  'auger-plain': { pace: 4.7, turn: 34, calm: 0, sound: 'gas' }, 'auger-hand': { pace: 2.3, turn: 9.5, calm: 300, sound: 'hand' }, 'auger-electric': { pace: 5.6, turn: 30, calm: 300, sound: 'electric' }
};
export const SLOTS = { auger: 'Auger', mitts: 'Mitts', rod: 'Rod', pail: 'Pail', box: 'Tackle box' };

export const FEATS = {
  first: ['First Timer', 'Take part in the Extravaganza'], board: ['On the Board', 'Weigh in your first fish'], nice: ['Minnesota Nice', 'Finish in the top 150'], big: ['Big Fish Energy', 'Weigh in a fish over 5 pounds'], wait: ['The Long Wait', 'Catch your best fish in the last 15 minutes'],
  legend: ['The Local Legend', 'Finish in the top 10'], king: ['King of Gull', 'Win the Extravaganza'], annual: ['Annual Tradition', 'Take part in five different years'], journal: ['One for the Journal', 'Catch a personal best at the event'], again: ['Back to Back', 'Win two years in a row'], run: ['Travel Light', 'Finish the Extravaganza Run in the top 150']
};

// What goes on the sled. `ok: false` never gets past the gate.
export const KIT = [
  { id: 'chisel', name: 'Ice chisel', ok: true, on: true, does: 'Clears your hole fast' }, { id: 'flasher', name: 'Flasher', ok: true, on: true, does: 'Shows the bottom, your lure and the fish' }, { id: 'camera', name: 'Underwater camera', ok: true, on: false, does: 'Shows and names the fish by your lure' },
  { id: 'chair', name: 'Folding chair', ok: true, on: true, does: 'You lose heat slower' }, { id: 'heater', name: 'Portable heater', ok: true, on: false, does: 'Keeps your hands warm' }, { id: 'tipup', name: 'Tip-up', ok: true, on: false, does: 'Holds your second line. Needs a second hole' },
  { id: 'shiners', name: 'Shiners, 3 inch', ok: true, on: true, does: 'Bait for the second hole' }, { id: 'suckers', name: 'Suckers, 7 inch', ok: false, on: false, does: 'Over the 4-inch bait limit' }, { id: 'auger', name: 'Your auger', ok: false, on: false, does: 'The holes are drilled for you' }, { id: 'shelter', name: 'Pop-up shelter', ok: false, on: false, does: 'Holes must stay in plain sight' }, { id: 'screen', name: 'Windbreak', ok: false, on: false, does: 'Holes must stay in plain sight' }, { id: 'sled', name: 'Snowmobile', ok: false, on: false, does: 'It stays in the lot' }
];
export const SLED = 6;                                           // things that fit

export const RUN = { lures: 2, bait: 9, money: 25, kit: ['chisel', 'flasher', 'chair'], cool: 1.94 };     // heat lost over the fishing hours

// Said over the speakers. The words show on screen. The id marks a line as said.
// Where the second half of the anthem recording starts, in seconds. A Quick event has no time for all of it.
export const ANTHEM = { second: 34.05 };
export const PA = {
  morning: [['welcome', 'Good morning, Gull Lake! Welcome to the Extravaganza'], ['gate', 'Have your ticket out at the gate, folks'], ['auger', 'Augers stay home today. The holes are all drilled'], ['bait', 'Bait fish have to be four inches or shorter'], ['kids', 'Lost a mitten? It is at the information booth. So are nine others'], ['truck', 'Come see the grand prize by the stage'], ['raffle', 'Raffle tickets are five dollars at the information booth']],
  opening: [['jaycees', 'Every person in a vest today is a volunteer. Give them a wave'], ['causes', 'Your ticket helps good causes all over town'], ['ages', 'We have anglers from eight to eighty-eight on the ice today']],
  before: [['quiet', 'Lines out of the water, please. Fifteen minutes to noon'], ['rise', 'Please rise, and take off your caps, for the national anthem']],
  go: ['go', 'Fishing is open! Good luck, everybody!'],
  contest: [['one', 'Only your heaviest fish counts, so keep at it'], ['alive', 'Bring them in alive. Bring them in quick'], ['brats', 'The grill still has brats'], ['thanks', 'Thank a volunteer today. They were up at four'], ['walk', 'Please walk around the holes, not over them'], ['tully', 'Do not laugh at a tullibee. Tullibee win tackle boxes']],
  late: ['late', 'Fifteen minutes left, folks. Fifteen minutes'], five: ['five', 'Five minutes! If it is on the ice, get it moving'], one: ['one-left', 'One minute! Make it count'], line: ['line', 'The weigh-in line closes in five minutes. Walk fast, but don’t run'], end: ['end', 'Lines up! Lines up! If you have a fish, get in line'], closed: ['closed', 'The weigh-in line is closed. The judges are checking the board']
};
