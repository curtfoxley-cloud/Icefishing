// How each fish wants the lure worked. `move` in species.js picks one of these for each fish, and the
// sources are beside each. src/sim/moves.js decides how well your rod is doing it.
//
// No winter advice turned up for these, so they copy a fish that lives or feeds the same way: pumpkinseed, rock
// bass, ruffe, goby, round whitefish, drum, goldeye, steelhead, chinook, brook trout, brown trout, bullhead, bowfin,
// white sucker and quillback.
//
// name, how   what the journal and the manual say
export const MOVES = {
  // Walleye: In-Fisherman 153698, lift a foot or so, let it fall, pause 3 to 30 seconds. Largemouth bass:
  // In-Fisherman 153942, up 8 inches, fall, pause 4 or 5 seconds.
  wait: { name: 'Lift and wait', how: 'Lift it about a foot, let it fall, then hold still for a few seconds. It bites on the wait.' },
  // Perch: Outdoor Canada, "Fine-tune your tactics for tentative jumbo perch", shake it gently, then stop dead.
  // Bluegill: SI On Ice, "Catch more bluegill", keep it quivering, then pause.
  quiver: { name: 'Quiver, then stop', how: 'Shake it gently, only a few inches. When a fish comes close, stop dead.' },
  // Crappie: SI On Ice, "Ice fishing moves to make crappies bite", keep it moving and raise it away from them.
  // Smallmouth: In-Fisherman 153942, keep it shaking softly while you slowly lift.
  rise: { name: 'Quiver and climb', how: 'Keep shaking it gently, and raise the rod slowly as you shake. It follows the lure up and bites on the way.' },
  // Lake trout: Minnesota DNR, "Ice fishing for lake trout", work the whole water column and take the bait away.
  // Coho: Bass Pro 1Source 4155, it has to be moving.
  chase: { name: 'Make it chase', how: 'Lift high, let it fall, and keep it moving. When a fish comes, reel the lure up, away from it. It gives chase.' },
  // Pike: In-Fisherman 154952, bold jigging to draw them in, then slow down and twitch it. Muskie: MeatEater,
  // jig hard to bring them in range. Tullibee: SI On Ice, get to their depth and jig hard.
  pop: { name: 'Pop, then ease off', how: 'Pop the rod up fast and hard, two or three times. When a fish comes close, go easy.' },
  // Eelpout: Outdoor Canada, "This simple jigging tactic calls burbot", bang the bottom, then hold it there.
  // Sauger: In-Fisherman 376466, lift 8 to 10 inches, hold, tap the bottom again. Whitefish: In-Fisherman
  // 153538, let it fall on the mud and stir up silt, then pause.
  bump: { name: 'Bump the bottom', how: 'Lift it, then lower the rod all the way so it hits the bottom. Do that two or three times. Then raise it about a foot and hold still there. No bite in ten seconds? Bump it again.' },
  // Sturgeon: St. Croix 360, let the bait sit on the bottom. Carp: In-Fisherman 154003, lift it a little, let it
  // settle, and they bite once it stops.
  rest: { name: 'Leave it lie', how: 'Move it a little so they find it, then leave it dead still, on the bottom or just above it.' }
};
