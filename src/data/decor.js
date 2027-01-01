// What you can hang in a fish house. It goes up in every house on every lake. One thing fits in each place.
// The teams are up north colors and jokes. No real names or marks.
//
// place   flag: high on a side wall. wall: at eye height on the other one. lights: around the
//         ceiling. window: on the front window. shelf: where you see it while you fish
// prize   not for sale. You earn it, and it has no cost
// show    colors for its swatch in the shop
// Four of them go together: purple, velvet and a guitar, for the Minneapolis sound. The style only, with no
// real name, sign, song or guitar.
export const DECOR = {
  carved: { place: 'shelf', prize: true, name: 'Carved decoy', does: 'Cedar and copper. You won it in Survival', show: ['#a8703c', '#c9743a'] },
  loon: { place: 'shelf', name: 'Carved wooden loon', cost: 40, does: 'Basswood, by hand. It sits where you can see it', show: ['#15191c', '#f3efe4'] },
  'flag-purple': { place: 'flag', name: 'Purple and gold pennant', cost: 20, does: 'For football fans. It says "Next year!"', show: ['#4f2683', '#ffc62f'] },
  'flag-navy': { place: 'flag', name: 'Navy and red pennant', cost: 20, does: 'For ball games on the radio. It says "April yet?"', show: ['#14284b', '#c8213a'] },
  'flag-maroon': { place: 'flag', name: 'Maroon and gold pennant', cost: 20, does: 'For the U. It has a gopher in an ice hole', show: ['#7a0019', '#ffcc33'] },
  'flag-dogs': { place: 'flag', name: 'Hill Dogs pennant', cost: 20, does: 'For college hockey in Duluth. The dog has a hat', show: ['#ffcc33', '#7a0019'] },
  sweater: { place: 'wall', name: 'Green and red hockey sweater', cost: 45, does: 'Smells like a locker room. Do not wash it', show: ['#154734', '#a6192e'] },
  sticks: { place: 'wall', name: 'Grandpa\'s hockey sticks', cost: 35, does: 'Two old wooden ones and a puck from the pond', show: ['#c79a5e', '#1c2024'] },
  singer: { place: 'wall', name: 'Singing walleye', cost: 30, does: 'The batteries are out. You\'re welcome', show: ['#5b3820', '#c2982f'] },
  bridge: { place: 'wall', name: 'Lift bridge painting', cost: 50, does: 'Duluth at sunset, by somebody\'s aunt', show: ['#f29a4a', '#35506b'] },
  thief: { place: 'wall', prize: true, name: 'The jig thief', does: 'A copy of the pike that took your jigs. The jigs are real', show: ['#6f7f3c', '#ff5a9a'] },
  neon: { place: 'wall', name: 'Neon loon', cost: 75, does: 'Off the wall of a closed tavern. It glows', show: ['#ff4f7b', '#5fe3ff'] },
  'lights-purple': { place: 'lights', name: 'Purple and gold lights', cost: 25, does: 'A string around the ceiling', show: ['#8a4be0', '#ffc62f'] },
  'lights-green': { place: 'lights', name: 'Green and red lights', cost: 25, does: 'For hockey, or for Christmas. Leave them up', show: ['#2fbf6a', '#ff4438'] },
  'lights-cabin': { place: 'lights', name: 'Cabin lights', cost: 25, does: 'Every color, like the ones on the deck', show: ['#ff9a3c', '#58b9e6'] },
  guitar: { place: 'wall', name: 'Purple guitar', cost: 90, does: 'Gold strings and a lot of curves. From a pawn shop in Minneapolis', show: ['#6a1fc0', '#f2c14e'] },
  'lights-ice': { place: 'lights', name: 'Purple icicle lights', cost: 40, does: 'They drip light. Nobody has to chip these off', show: ['#8f3dff', '#f0dcff'] },
  velvet: { place: 'window', name: 'Purple velvet curtains', cost: 55, does: 'Gold fringe. Too fancy for a fish house, so hang them', show: ['#5a1a9a', '#e0ae3c'] },
  boots: { place: 'shelf', name: 'High-heeled ice boots', cost: 60, does: 'Purple suede with ice cleats. You do not have the hips for them', show: ['#7a2fd0', '#f2ead8'] },
  curtains: { place: 'window', name: 'Buffalo plaid curtains', cost: 30, does: 'Red and black, for the front window', show: ['#b3261e', '#16181b'] }
};
