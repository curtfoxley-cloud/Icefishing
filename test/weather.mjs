// Does the weather matter, and does it matter differently to different fish? Checks that no kind of
// weather is good or bad for everything, that the bite shifts between species, that a fish that likes
// the sky rides higher, and that the weather turns slowly. Run: npm run weather
import assert from 'node:assert/strict';
import { LAKES } from '../src/data/lakes.js';
import { SPECIES, fits, population, skyWord, taken } from '../src/data/species.js';
import { HOLD, TURN, WEATHER, WEATHER_IDS, feel, nextWeather } from '../src/data/weather.js';
import { FishSim } from '../src/sim/fishSim.js';
import { Lure } from '../src/sim/lure.js';
import { LURES } from '../src/data/lures.js';
import { makeRng } from '../src/sim/rng.js';

const ids = Object.keys(SPECIES), spots = Object.values(LAKES).flatMap(l => l.spots), total = o => Object.values(o).reduce((a, b) => a + b, 0);
for (const id of ids) { const s = SPECIES[id].sky; assert.ok(s && ['dim', 'wind', 'cold'].every(k => Math.abs(s[k]) <= 0.3), `${id} has no sky, or too much`); }
console.log('How each fish takes to the weather by day. 1 is ordinary.'); console.log(''.padEnd(12), WEATHER_IDS.map(a => a.padStart(8)).join(' '));
for (const id of ids) console.log(id.padEnd(12), WEATHER_IDS.map(a => taken(id, 'day', a).toFixed(2).padStart(8)).join(' '));
for (const time of ['morning', 'day', 'night']) for (const air of WEATHER_IDS) { const k = ids.map(id => taken(id, time, air)); assert.ok(Math.min(...k) < 0.99 && Math.max(...k) > 1.01, `${air} is the same for everything`); }

// How many fish are about, on every spot, against the average weather there
const swing = spots.flatMap(s => ['morning', 'day', 'night'].map(t => { const l = WEATHER_IDS.map(a => total(population(s, t, a))), m = l.reduce((a, b) => a + b) / l.length; return l.map(v => v / m); }));
for (const [i, a] of WEATHER_IDS.entries()) { const l = swing.map(s => s[i]).sort((a, b) => a - b); console.log(`${a.padEnd(9)} fish about, against the average sky: ${l[0].toFixed(2)} to ${l.at(-1).toFixed(2)}`); assert.ok(l[0] > 0.65 && l.at(-1) < 1.45); }

// One spot, a cloudy afternoon and a bright, calm morning, with a careful jigger
const good = t => { const c = t % 6; return c < 2.4 ? Math.max(0, Math.sin(c / 1.2 * Math.PI * 2)) * 0.5 : 0; };
function fish(zone, time, air, n = 1200) {
  const by = {}, high = {}; let sum = 0;
  for (let seed = 1; seed <= n; seed++) {
    const sim = new FishSim({ zone, time, air, rng: makeRng(seed) }), lure = new Lure(zone.depth, LURES.spoon), seen = new Set(); let hook = 0, busy = 0;
    for (let t = 0; t < 1200; t += 1 / 20) {
      if ((busy -= 1 / 20) > 0) continue; lure.update(1 / 20, good(t), 0, lure.line < zone.depth - 1.5 ? 1 : 0); sim.update(1 / 20, lure);
      for (const f of sim.fish) if (!seen.has(f.id)) { seen.add(f.id); (high[f.species] ??= []).push(zone.depth - f.depth); }
      if (sim.drain().some(e => e.type === 'strike')) hook = 0.45; if (hook > 0 && (hook -= 1 / 20) <= 0) { const f = sim.setHook().fish; if (f) { by[f.species] = (by[f.species] ?? 0) + 1; sum++; busy = 19; } }
    }
  }
  return { n: sum / n, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v / sum])), high: Object.fromEntries(Object.entries(high).map(([k, l]) => [k, l.reduce((a, b) => a + b) / l.length])) };
}
const zone = LAKES.gull.spots.find(s => ['walleye', 'perch'].every(k => fits(k, s, 'day', 'clear') > 0.6)) ?? LAKES.gull.spots[2];
const show = r => `${r.n.toFixed(1)} fish in 20 minutes. ${Object.entries(r.by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${(v * 100).toFixed(0)}% at ${r.high[k].toFixed(1)} ft up`).join(', ')}`;
const sun = fish(zone, 'day', 'clear'), gray = fish(zone, 'day', 'overcast'), dawn = fish(zone, 'morning', 'clear'); console.log(`\nGull Lake, ${zone.name}\nbright day:       ${show(sun)}\ncloudy day:       ${show(gray)}\nbright morning:   ${show(dawn)}`);
// What swims there changes by an exact amount. The catch follows it, but 300 trips gave anything from 0.87 to 0.97
// of the perch, so this takes 1200 and asks for a clear drop.
const part = (k, a) => { const o = population(zone, 'day', a); return o[k] / total(o); }; assert.ok(part('perch', 'overcast') < part('perch', 'clear') * 0.9 && part('walleye', 'overcast') > part('walleye', 'clear') * 1.3, 'clouds change who is there');
console.log('perch caught under clouds, against a bright day:', (gray.by.perch / sun.by.perch).toFixed(3)); assert.ok(gray.by.walleye > sun.by.walleye * 1.3 && gray.by.perch < sun.by.perch * 0.97, 'clouds should trade perch for walleye'); assert.ok(gray.high.walleye > sun.high.walleye * 1.25 && gray.high.perch < sun.high.perch, 'the ones that like it should ride higher');
assert.ok(Math.abs(gray.n / sun.n - 1) < 0.2, 'no sky should be the only one worth fishing');

// How often each one bites, on a walleye reef and on a perch flat. A slow stretch never lasts long
// under any sky, so the count of all fish moves little. What moves is which fish it is.
const best = (id, t) => spots.map(s => { const o = population(s, t); return [o[id] / total(o) || 0, s]; }).sort((a, b) => b[0] - a[0])[0][1];
console.log(); for (const [id, up, down] of [['walleye', 'overcast', 'clear'], ['perch', 'clear', 'overcast']]) {
  const z = best(id, 'day'), all = Object.fromEntries(WEATHER_IDS.map(w => { const r = fish(z, 'day', w); return [w, { n: r.n, own: r.n * r.by[id] }]; }));
  console.log(`${z.name}, ${id} (all fish) in 20 minutes: ${WEATHER_IDS.map(w => `${w} ${all[w].own.toFixed(1)} (${all[w].n.toFixed(1)})`).join(', ')}`); assert.ok(all[up].own > all[down].own * 1.12, `${id} should bite more under ${up}`);
}

// The turn of the weather
const rng = makeRng(3); let back = 0, turns = 0; for (const lake of Object.values(LAKES)) for (let i = 0; i < 60; i++) { let a = WEATHER_IDS[i % 6], was = null; for (let k = 0; k < 12; k++) { const b = nextWeather(rng, lake, 'day', a, was); assert.ok(WEATHER[a].next.includes(b)); turns++; back += b === was; was = a; a = b; } }
assert.ok(HOLD[0] >= 480 && TURN >= 90); assert.deepEqual(Object.keys(feel('day', 'clear')), ['dim', 'wind', 'cold']); assert.equal(typeof skyWord(zone, 'day', 'overcast', () => true), 'string');
console.log(`\nWeather holds ${HOLD[0] / 60} to ${HOLD[1] / 60} minutes and takes ${TURN / 60} to turn. ${(back / turns * 100).toFixed(0)}% of turns go straight back`); console.log(`Gray: ${skyWord(zone, 'day', 'overcast', () => true)}\nSun: ${skyWord(zone, 'day', 'clear', () => true)}\nThe weather checks out`);
