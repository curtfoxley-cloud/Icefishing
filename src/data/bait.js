// What fish eat. Bait goes on the jig, on the second rod or under a tip-up.
//
// taste   how much each fish wants it: 1 is usual, 2 is twice as eager
// word    what you call it after a lure's name
// icon    a small side view, drawn in a 40 by 40 box
//
// The DNR suggests minnows and minnow heads for walleye, suckers and big shiners for pike,
// chunks of sucker for lake trout, and waxworms and eurolarvae for panfish. Leeches ball up
// in cold water and walleye mostly pass on them, so here they are a bass, perch and sunfish bait.
// Hot dogs are an old pike trick. State law (97C.341) and the 2026 rules list what may not be bait: game fish,
// goldfish, carp, salamanders and minnows from out of state. Meat from a store is not on the list.
//
// The last five are EXTRA: you buy or earn them. See src/box.js.
//   plastic  Bass Pro 1Source 4127, a micro plastic for fussy sunfish. That it must move, so not on the second rod, is ours
//   smelt    Bass Pro 1Source 7008, a dead smelt lying still is a classic for pike. The DNR lets you use smelt away
//            from Lake Superior only if it was preserved under a permit or is from tested water, and has a label
//   crawler  the tail half on the bottom, for suckers, from anglers on iceshanty.com. The other fish are a guess
//   grub     srperspective.com, "Goldenrod: the overlooked ice fishing bait", the white larva in a round goldenrod gall, two or three to a hook, for sunfish
//   spawn    In-Fisherman 153333, a bag of eggs for steelhead, browns and coho. Minnesota Rules 6262.0300 lets you
//            tie bags from a trout you kept, and use them only on Lake Superior and its lower rivers. `lake` keeps it there
const IDS = ['shiner', 'fathead', 'sucker', 'head', 'leech', 'waxworm', 'euro', 'cut', 'hotdog', 'plastic', 'smelt', 'crawler', 'grub', 'spawn'];
const TASTE = {
  //          shiner fathead sucker head leech waxworm euro cut hotdog plastic smelt crawler grub spawn
  walleye:    [1.2, 1.35, 0.9, 1.3, 0.8, 0.25, 0.2, 0.4, 0.35, 0.35, 0.9, 0.6, 0.25, 0.3],
  sauger:     [1.1, 1.4, 0.5, 1.4, 0.8, 0.3, 0.25, 0.6, 0.35, 0.4, 0.8, 0.6, 0.25, 0.3],
  pike:       [1.7, 0.8, 2.1, 0.4, 0.35, 0.05, 0.05, 0.9, 2.5, 0.2, 2.3, 0.2, 0.05, 0.2],
  muskie:     [1.6, 0.6, 2, 0.2, 0.1, 0.05, 0.05, 0.5, 1.1, 0.15, 1.5, 0.1, 0.05, 0.1],
  perch:      [0.7, 1.1, 0.1, 1.4, 1.4, 1.3, 1.5, 0.6, 0.35, 1.2, 0.2, 1.4, 1.5, 0.6],
  crappie:    [0.8, 1.5, 0.05, 0.7, 0.5, 1.3, 1.4, 0.2, 0.05, 1.7, 0.05, 0.5, 1.3, 0.1],
  bluegill:   [0.1, 0.2, 0.02, 0.2, 1.2, 1.7, 1.9, 0.1, 0.1, 1.5, 0.02, 1.5, 2, 0.2],
  pumpkinseed: [0.1, 0.2, 0.02, 0.2, 1.3, 1.6, 1.8, 0.1, 0.1, 1.4, 0.02, 1.6, 1.9, 0.2],
  rockbass:   [0.9, 1.2, 0.1, 0.9, 1.6, 1, 0.9, 0.4, 0.4, 1, 0.3, 1.6, 1.1, 0.3],
  smallmouth: [1.2, 1.2, 0.6, 0.7, 1.9, 0.4, 0.3, 0.2, 0.3, 1, 0.5, 1.5, 0.4, 0.4],
  bass:       [1, 1.2, 0.7, 0.7, 1.3, 0.3, 0.25, 0.2, 0.5, 0.8, 0.7, 1.3, 0.3, 0.3],
  eelpout:    [1.8, 1.3, 1.9, 1.5, 0.9, 0.2, 0.2, 2.1, 1.5, 0.2, 1.9, 1.5, 0.2, 1],
  whitefish:  [0.4, 0.7, 0.05, 0.8, 0.5, 1.6, 1.7, 0.7, 0.1, 0.9, 0.2, 0.8, 1.4, 1.7],
  roundwhite: [0.1, 0.3, 0.02, 0.4, 0.5, 1.6, 1.8, 0.5, 0.05, 0.7, 0.05, 0.9, 1.5, 2],
  bullhead:   [0.8, 0.9, 0.4, 1, 1.6, 1.2, 0.8, 1.7, 1.9, 0.3, 1.3, 2.1, 0.9, 0.8],
  tullibee:   [0.5, 0.9, 0.05, 0.8, 0.3, 1.5, 1.7, 0.4, 0.05, 1.1, 0.1, 0.4, 1.4, 0.7],
  laketrout:  [1.4, 0.9, 1.7, 1, 0.15, 0.1, 0.05, 1.7, 0.6, 0.5, 1.9, 0.2, 0.1, 0.9],
  coho:       [0.8, 0.8, 0.4, 0.6, 0.2, 0.2, 0.2, 0.4, 0.1, 0.5, 1, 0.4, 0.2, 1.6],
  chinook:    [1.3, 0.9, 1.1, 0.5, 0.1, 0.05, 0.05, 0.4, 0.1, 0.3, 1.4, 0.2, 0.05, 1.4],
  steelhead:  [0.9, 0.8, 0.4, 0.6, 0.5, 0.7, 0.8, 0.4, 0.2, 0.7, 0.7, 1, 0.7, 2.1],
  browntrout: [1.4, 1.2, 1, 0.8, 0.6, 0.6, 0.5, 0.7, 0.3, 0.5, 1.3, 1.1, 0.5, 1.8],
  brooktrout: [1.1, 1.3, 0.6, 0.9, 0.8, 0.9, 0.9, 0.6, 0.3, 0.6, 0.8, 1.6, 0.8, 1.8],
  sturgeon:   [1.7, 1.2, 1.3, 1.2, 1.5, 1.2, 0.8, 2.1, 1.4, 0.1, 1.8, 2.1, 0.8, 1.2],
  drum:       [1.4, 1.1, 0.5, 1.2, 1.7, 0.8, 0.7, 1.6, 1, 0.4, 0.9, 2, 0.7, 0.4],
  goldeye:    [0.7, 0.9, 0.1, 0.7, 0.9, 1.4, 1.5, 0.5, 0.2, 0.9, 0.4, 1.1, 1.3, 0.4],
  bowfin:     [1.7, 1.3, 1.6, 1.1, 1.4, 0.5, 0.3, 2, 1.9, 0.4, 1.7, 1.7, 0.3, 0.6],
  carp:       [0.2, 0.3, 0.05, 0.3, 0.9, 1.5, 1.4, 0.5, 0.9, 0.3, 0.1, 1.8, 0.9, 0.6],
  whitesucker: [0.1, 0.3, 0.02, 0.4, 1, 1.4, 1.4, 0.8, 0.5, 0.3, 0.05, 1.9, 1.1, 1.2],
  quillback:  [0.2, 0.2, 0.02, 0.3, 0.9, 1.6, 1.6, 0.3, 0.2, 0.2, 0.05, 1.6, 1.1, 0.6],
  ruffe:      [0.3, 0.6, 0.05, 0.8, 1.2, 1.7, 1.8, 0.9, 0.3, 0.8, 0.2, 1.6, 1.7, 1.5],
  goby:       [0.4, 0.9, 0.05, 1.1, 0.9, 1.4, 1.7, 1.6, 0.6, 0.5, 0.7, 1.5, 1.5, 1.8]
};
const fish = (c, belly, s) => `<g transform="translate(20 20) scale(${s})"><path d="M-15 0C-8-8 3-7 9-1L16-6V6L9 1C3 7-8 8-15 0Z" fill="${c}"/><path d="M-15 0C-8 8 3 7 9 1Z" fill="${belly}"/><circle cx="-10" cy="-1.4" r="1.6" fill="#122233"/></g>`;
const ABOUT = {
  shiner: ['Shiner', 'shiner', 'Pike, eelpout and walleye', fish('#8fa9bb', '#eef4f8', 1.05)],
  fathead: ['Fathead', 'fathead', 'Walleye, sauger and crappie', fish('#8a7a52', '#d8c999', 0.85)],
  sucker: ['Sucker minnow', 'sucker', 'Pike, muskie and eelpout', fish('#9a6f4a', '#ead9c2', 1.2)],
  head: ['Minnow head', 'minnow head', 'Walleye, sauger and perch', '<path d="M7 20C11 11 21 10 27 12L24 20L28 28C20 31 11 29 7 20Z" fill="#8fa9bb"/><path d="M27 12L24 20L28 28L30 20Z" fill="#c4473a"/><circle cx="14" cy="18" r="2" fill="#122233"/>'],
  leech: ['Leech', 'leech', 'Bass, perch and sunfish', '<path d="M6 25C10 12 17 30 23 19S32 11 34 14" fill="none" stroke="#7a5a48" stroke-width="6.5" stroke-linecap="round"/><path d="M8 24C11 15 17 30 23 19" fill="none" stroke="#a8836a" stroke-width="1.6" stroke-linecap="round"/>'],
  waxworm: ['Waxworm', 'waxworm', 'Sunfish and crappie', '<rect x="8" y="14" width="24" height="12" rx="6" fill="#f1e2b4" transform="rotate(-12 20 20)"/><path d="M15 15l2 11M20 14l2 11M25 13l2 11" stroke="#cdb878" stroke-width="1.6"/>'],
  euro: ['Eurolarvae', 'eurolarvae', 'Perch, sunfish and tullibee', '<g stroke-width="5" stroke-linecap="round"><path d="M9 26L18 22" stroke="#f0e6d2"/><path d="M17 14L26 12" stroke="#e8707a"/><path d="M23 28L32 24" stroke="#e8707a"/></g>'],
  cut: ['Cut bait', 'cut bait', 'Eelpout, trout and sturgeon', '<path d="M9 13L30 10L33 25L12 30Z" fill="#e7b9a8"/><path d="M9 13L30 10L31 15L10 18Z" fill="#8fa3b0"/>'],
  hotdog: ['Hot dog', 'hot dog', 'Pike. Gas station grade', '<g transform="rotate(-24 20 20)"><rect x="3" y="13.500" width="34" height="13" rx="6.500" fill="#c4553a"/><path d="M8 16.500H30" stroke="#ec9a78" stroke-width="2.400" stroke-linecap="round"/><path d="M11 25l5-10M19 25l5-10M27 25l5-10" stroke="#6e2416" stroke-width="2" stroke-linecap="round"/></g>'],
  plastic: ['Plastic tail', 'plastic tail', 'Crappie, sunfish and perch', '<path d="M8 12q5-4 9 1c5 7 10 3 15 14c-7-7-12-4-18-8c-5-1-8-4-6-7Z" fill="#b6ff5c"/><path d="M12 13q8 7 18 11" fill="none" stroke="#5f9a1e" stroke-width="1.500"/>'],
  smelt: ['Frozen smelt', 'smelt', 'Pike, lake trout and eelpout', fish('#a9b8a8', '#f4f7f8', 1.15)],
  crawler: ['Nightcrawler', 'nightcrawler', 'Bullhead, suckers and sturgeon', '<path d="M6 27C9 13 15 14 17 22S27 31 29 19S33 11 35 12" fill="none" stroke="#a8604f" stroke-width="5" stroke-linecap="round"/><path d="M15 17q2 2 2 5" fill="none" stroke="#d99a86" stroke-width="5.400"/>'],
  grub: ['Goldenrod grubs', 'goldenrod grubs', 'Sunfish, perch and whitefish', '<circle cx="15" cy="17" r="10" fill="#b08a4e"/><path d="M15 2v6M15 26v11" stroke="#8a6a3a" stroke-width="3"/><path d="M9 13q5-5 11 0" fill="none" stroke="#d2b078" stroke-width="1.600"/><ellipse cx="29" cy="25" rx="6.500" ry="4.200" fill="#f6efd8" transform="rotate(-28 29 25)"/><path d="M27 22l3 6M31 20l2 5" stroke="#d8c99a" stroke-width="1.200"/>'],
  spawn: ['Spawn bag', 'spawn bag', 'Steelhead, trout and whitefish', '<path d="M20 11l-5-6h10Z" fill="#f7c7d2"/><circle cx="20" cy="22" r="11.500" fill="#f7c7d2" opacity=".55"/><g fill="#ff7d3b"><circle cx="15" cy="19" r="3.400"/><circle cx="22" cy="17" r="3.400"/><circle cx="25.500" cy="23" r="3.400"/><circle cx="19" cy="25" r="3.400"/><circle cx="13.500" cy="26" r="2.800"/><circle cx="23.500" cy="29" r="2.800"/></g>']
};
const EXTRA = ['plastic', 'smelt', 'crawler', 'grub', 'spawn'], ONLY = { spawn: 'superior' };
export const BAITS = Object.fromEntries(IDS.map((id, k) => { const [name, word, hint, icon] = ABOUT[id]; return [id, { name, word, hint, icon, ...(EXTRA.includes(id) && { extra: true }), ...(ONLY[id] && { lake: ONLY[id] }), taste: Object.fromEntries(Object.entries(TASTE).map(([f, row]) => [f, row[k]])) }]; }));
export const BAIT_IDS = IDS;
// What each rig can hold. The jig's list is on the lure.
export const TWO = ['shiner', 'fathead', 'sucker', 'leech', 'waxworm', 'euro', 'cut', 'hotdog', 'smelt', 'crawler', 'grub', 'spawn'], FLAG = ['shiner', 'fathead', 'sucker', 'cut', 'hotdog', 'smelt'];
// Longer than the contest's 4-inch limit
export const LONG = ['sucker', 'hotdog', 'smelt'];
// Minnows of any kind, which the contest sells and rules on
export const MINNOWS = ['shiner', 'fathead', 'head', 'cut', 'sucker', 'smelt'];
