// Flag up: tip-ups must keep going off for as long as you sit there, even when nobody tends the empty ones.
import assert from 'node:assert/strict';
import { FlagLine } from '../src/sim/flags.js';
import { FishSim } from '../src/sim/fishSim.js';
import { makeRng } from '../src/sim/rng.js';
import { LAKES } from '../src/data/lakes.js';

let low = 99, sum = 0, n = 0;
for (const lake of Object.values(LAKES)) for (const time of ['morning', 'day', 'night']) for (let seed = 1; seed <= 4; seed++) {
  const rng = makeRng(seed * 31), spot = lake.spots[2], sim = new FishSim({ zone: spot, time, rng, air: 'clear' }), F = new FlagLine({ sim, spot, rng, places: [0, 1, 2, 3].map(x => ({ x: x * 9, z: -25 })) });
  const pops = []; for (let t = 0; t < 2400; t += 0.1) for (const e of F.update(0.1, true)) if (e.type === 'pop') pops.push(t);
  const late = pops.filter(t => t >= 1200).length; low = Math.min(low, late); sum += late; n++;
}
console.log(`flags in the last 20 minutes of 40, with nobody resetting them: ${(sum / n).toFixed(1)} on average, ${low} at worst`); assert(low >= 8, 'flags dry up');

// Every mode adds its methods to the one Game object. A mode must not save a value under a name that is another mode's
// method. The Extravaganza once kept where you came from in `home`, and Flag up broke until you restarted the game.
{
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const files = ['main.js', 'ride.js', 'flagup.js', 'survive.js', 'spearing.js', 'town.js', 'rulebook.js', 'manual.js', 'logbook.js', 'rankpage.js', 'gear.js', 'event/play.js', 'event/perch.js'], src = files.map(read), methods = new Set(src.flatMap(s => [...s.matchAll(/^  (?:async )?([a-zA-Z_]\w*)\([^)]*\) \{/gm)].map(m => m[1])));
  assert(methods.has('home') && methods.has('startFlags')); src.forEach((s, i) => { for (const m of s.matchAll(/\bthis\.(\w+) = /g)) assert(!methods.has(m[1]) , `${files[i]} saves over the method ${m[1]}()`); });
  // Two modes must not share a method name either, because the last one added wins. The menu's tell() once silenced the Extravaganza's loudspeaker.
  const owner = {}; src.forEach((s, i) => { for (const m of s.matchAll(/^  (?:async |get |set )?([a-zA-Z_]\w*)\([^)]*\) \{/gm)) { const n = m[1]; if (['constructor', 'if', 'for', 'while'].includes(n)) continue; assert((owner[n] ??= files[i]) === files[i], `${files[i]} and ${owner[n]} both have ${n}()`); } });
}

// Uff Da: you run only for a flag you are looking at, and nothing may stand in front of one.
{
  const { lookedAt, clearTo } = await import('../src/sim/flags.js'), { HARDNESS } = await import('../src/data/hardness.js'), me = { x: 0, z: 0 }, tip = (x, z, up) => ({ x, z, up });
  assert.deepEqual(Object.keys(HARDNESS).filter(k => HARDNESS[k].hunt), ['uffda']);
  const ahead = tip(0, -25, true), right = tip(25, 0, true); assert.equal(lookedAt([ahead, right], me, 0, 0.7), ahead); assert.equal(lookedAt([ahead, right], me, -Math.PI / 2, 0.7), right); assert.equal(lookedAt([ahead, right], me, Math.PI, 0.7), null);
  assert.equal(lookedAt([tip(0, -25, false)], me, 0, 0.7), null); assert.equal(lookedAt([ahead], me, Math.PI * 2, 0.7), ahead);
  assert(!clearTo(ahead, [{ x: 0.5, z: -12, r: 2.9 }])); assert(clearTo(ahead, [{ x: 5, z: -12, r: 2.9 }, { x: 0, z: 9, r: 2.9 }, { x: 0, z: -40, r: 2.9 }]));
}
