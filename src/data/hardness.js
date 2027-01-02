// The settings you can pick, in order. The numbers behind each one are in DIFFICULTY in sim/fishSim.js.
// name, say   what the buttons show, and what you read when you pick it
// hunt        nobody calls a flag: no words, sound, buzz or marker. You have to see it yourself
// quiet       lines for a long wait, so you know the lake is slow and the game is not stuck
export const HARDNESS = {
  normal: { name: 'Easygoing', say: 'Easygoing. Take your time' },
  old: { name: 'Old Timer', say: 'Old Timer. The fish fight dirty' },
  uffda: { name: 'Uff Da', say: 'Uff Da. Fewer bites, and they fight dirty', hunt: true, quiet: ['Not a nibble. Could be worse', 'Slow today. Good day to sit, though', 'They were biting yesterday. They always were', 'Well. It’s still better than work', 'You’d think there were no fish in here', 'Quiet. A guy could get some thinking done'] }
};
export const QUIET = 150;      // seconds without a touch before a quiet line, and between them
export const nextHardness = id => { const k = Object.keys(HARDNESS); return k[(k.indexOf(id) + 1) % k.length]; };
// The words "Fish on!" and the flashing button do not come with every bite. The rod, the thump and the buzz always do.
// The first bites are always called, until you have landed TELL.first fish. After that, TELL.odds of them are.
export const TELL = { first: 3, odds: 0.33 };
export const toldBite = (landed, rand) => landed < TELL.first || rand() < TELL.odds;
