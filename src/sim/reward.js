import { TRIPS } from '../data/survival.js';
import { wonOn } from './spear.js';

// What a Survival win gets you, beyond the lake's own gear. No graphics here.
//   a patch on your coat    for each lake you have won
//   the carved decoy        for your first win. It is a decoration, and it sits on the shelf in the fish house
//   the painted decoy       for winning every lake the hard way. It is a working decoy for spearing
// The hard way is a day with the heater and the hotdish left at home, or `HOLES` holes or more with blades you
// never sharpened. Leaving only the heater at home costs a careful angler nothing, so that is not enough.
// `store.survival.hard` holds the lakes won that way. The first two come from the gear, so old wins count.
export const HOLES = 3;
export const hardWay = S => (S.bare ? 'cold' : S.holes >= HOLES && !S.honed ? 'dull' : null);
export const hardOn = s => Object.keys(TRIPS).filter(id => s.survival?.hard?.[id]);
export const hasPainted = s => hardOn(s).length === Object.keys(TRIPS).length;
// Hand over the carved decoy if it is owed. It goes right up if the shelf is empty. True when it is new
export function reward(s) { if (!wonOn(s).length || s.fry.own.carved) return false; s.fry.own.carved = true; s.fry.up.shelf ??= 'carved'; return true; }
