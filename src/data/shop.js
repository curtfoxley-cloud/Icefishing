// What the fry pays, and what the bait shop sells. All of it is pretend money.
//
// plate, price   pounds of fillets on a plate, and what a plate sells for
export const FRY = { plate: 0.25, price: 5 };
// trip   used up on your next trip. Everything else you buy once and keep
export const SHOP = {
  fresh: { name: 'Bait fresh from the tank', cost: 8, trip: true, does: 'Livelier bait. Fish come to it a bit sooner on your next trip' },
  leader: { name: 'Bite leader', cost: 25, does: 'Pike and muskie take much longer to chew through' },
  tip: { name: 'Titanium rod tip', cost: 40, does: 'It gives, so a fish holds on longer before it lets go' },
  glow: { name: 'Glow paint', cost: 45, does: 'Fish see your lures from farther off at night' },
  line: { name: 'Braided line and sharp hooks', cost: 60, does: 'Hold 15% more pull before anything gives' },
  finder: { name: 'Wide beam flasher', cost: 120, does: 'Sees farther out. Great fish and trophies show a white edge' }
};
// Lures and baits. You buy one once, and you never run out. What they do is in lures.js and bait.js.
export const TACKLE = { tungsten: 30, dropper: 35, tube: 45, plastic: 12, crawler: 10, smelt: 15 };
// How each page sorts the rest: what goes on the hook, and what goes on the rod
export const ON_HOOK = ['fresh', 'glow'];
// How much each one does
export const DOES = { fresh: { taste: 1.15, call: 1.3 }, leader: 0.35, tip: 1.3, glow: 1.7, line: 1.15, finder: 1.45 };
// Colors for your gear, from GEAR in event.js
export const COLORS = { 'mitts-barn': 20, 'pail-butter': 15, 'rod-loon': 30, 'rod-purple': 75 };
