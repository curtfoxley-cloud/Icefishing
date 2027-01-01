// No part of a tip-up may go through the ice: laid beside the hole with its flag blowing, reset while it lies there,
// or standing over the hole while the flag pops and drops. Every lake shares this model and this ice.
import * as THREE from 'three';
import { makeTip } from '../src/world/yard.js';
import { snowHeight, HOLE_R } from '../src/world/ground.js';
let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${text}`); };
const tip = makeTip(null), v = new THREE.Vector3(); tip.group.position.z = -1.62;
// Lowest point over the ice, and how near it comes to the middle of the hole. The window of clear ice is flat.
const look = (over = false) => {
  let low = 9, near = 9; tip.group.updateMatrixWorld(true);
  tip.group.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); const r = Math.hypot(v.x, v.z + 1.62); near = Math.min(near, r); if (over && r < HOLE_R) continue; low = Math.min(low, v.y - (r < 0.95 ? 0 : snowHeight(v.x, v.z))); } });
  return { low, near };
};
let t = 0, face = false; const run = (up, secs, over) => { let low = 9, near = 9; for (let i = 0; i < secs * 60; i++) { tip.update(1 / 60, t += 1 / 60, { up, face }, 1); const q = look(over); low = Math.min(low, q.low); near = Math.min(near, q.near); } return { low, near }; };
const cm = x => `${(x * 100).toFixed(1)} cm`;
run(false, 3); const pop = run(true, 4, true); say(pop.low > 0, `standing, the flag pops: ${cm(pop.low)} over the ice`);
const drop = run(false, 4, true); say(drop.low > 0, `standing, the flag drops: ${cm(drop.low)} over the ice`);
run(true, 4); tip.lay(true); const laid = run(true, 6); say(laid.low > 0 && laid.low < 0.02, `on its side, the flag blowing: ${cm(laid.low)} over the ice, so it touches and does not sink`);
say(laid.near > HOLE_R + 0.1, `on its side, it stays ${cm(laid.near)} from the middle of the hole`);
const swing = run(false, 4); say(swing.low > 0, `reset while on its side: ${cm(swing.low)} over the ice`);
tip.lay(false); run(false, 3); run(true, 0.1); tip.lay(true); const quick = run(true, 2); say(quick.low > 0, `laid down while the flag is still popping: ${cm(quick.low)} over the ice`);
tip.lay(false); say(Math.abs(look().near) < HOLE_R && tip.board.rotation.x === 0 && tip.board.position.length() === 0, 'it goes back up over the hole');
for (const yaw of [-1.5, 0.8, 1.5]) { tip.turn(yaw); face = true; run(false, 3); const a = run(true, 4, true), b = run(false, 4, true), low = Math.min(a.low, b.low); say(low > 0, `turned to face the bucket (${yaw}), it pops and drops: ${cm(low)} over the ice`); }
process.exit(bad ? 1 : 0);
