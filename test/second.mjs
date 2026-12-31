// The second hole: no snow bank over it from either seat, 3 to 4 feet from the first, and clear of the bucket and the contest post.
import { readFileSync } from 'node:fs';
import { SECOND, HOLE_R, WINDOW_R, snowHeight } from '../src/world/ground.js';
const Z = -1.62; let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${text}`); };
const feet = Math.hypot(SECOND.x, SECOND.z - Z) * 3.28; say(feet >= 3 && feet <= 4, `the holes are ${feet.toFixed(1)} feet apart`);
for (const [who, x, z] of [['second', SECOND.x, SECOND.z], ['first, from the second', -SECOND.x, 2 * Z - SECOND.z]]) {
  let top = -9; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; top = Math.max(top, snowHeight(x + Math.cos(a) * HOLE_R, z + Math.sin(a) * HOLE_R)); }
  const water = snowHeight(x, z) + 0.016 + 0.006; say(top < water, `no snow over the ${who} hole: ${((water - top) * 100).toFixed(1)} cm clear`);
}
const num = (file, re) => readFileSync(new URL(file, import.meta.url), 'utf8').match(re).slice(1).map(Number);
const [bx, , bz] = num('../src/world/scenery.js', /bucket\.position\.set\(([-.\d]+), ([-.\d]+), ([-.\d]+)\)/), pail = Math.hypot(bx - SECOND.x, bz - 0.4 - SECOND.z);
say(pail > WINDOW_R, `the bucket is ${pail.toFixed(2)} m from the second hole, off the clear ice`);
const [px, pz] = num('../src/world/site.js', /h\.x \+ ([.\d]+), h\.z - ([.\d]+)/), post = Math.hypot(px - SECOND.x, Z - pz - SECOND.z);
say(post > WINDOW_R, `the contest post is ${post.toFixed(2)} m from the second hole`);
process.exit(bad ? 1 : 0);
