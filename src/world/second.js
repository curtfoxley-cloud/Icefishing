import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HOLE_R, snowHeight } from './ground.js';
import { makeRng, clamp } from '../sim/rng.js';

// The other hole, seen from the hole you are sitting at. It holds a rod in a stand with
// a spring bobber on the tip. When you switch holes, the lake moves and this one trades
// places with the hole you left, so there is only ever one full hole to draw.
// While you fight a fish on the second rod, your jig rod lies on the ice by the hole you left.
export { SECOND } from './ground.js';
// The second rod's colors: its pole, reel and grip.
export const DEAD = { color: '#3a6f86', reel: '#2f5d8a', grip: '#b98a55' };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makeSecond(holeZ) {
  const root = new THREE.Group(), stand = new THREE.Group(), rod = new THREE.Group(), pit = new THREE.Group(); root.visible = false; root.add(pit, stand, rod);
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o }), rng = makeRng(31);
  const water = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#041722' })); water.position.y = 0.006;
  const lip = new THREE.Mesh(new THREE.RingGeometry(HOLE_R * 0.86, HOLE_R * 1.02, 40).rotateX(-Math.PI / 2), mat('#7fb0c4')); lip.position.y = 0.009;
  const chips = []; for (let i = 0; i < 170; i++) { const a = rng.range(0, 7), d = HOLE_R + 0.01 + Math.abs(rng.normal()) * 0.05, s = rng.range(0.006, 0.016), g = new THREE.DodecahedronGeometry(s, 0); g.translate(Math.cos(a) * d, 0.012 + rng.next() * 0.02, Math.sin(a) * d); chips.push(g); }
  const slush = new THREE.Mesh(mergeGeometries(chips), mat('#cfdfe9')); slush.receiveShadow = true; pit.add(water, lip, slush);

  // Butt in the stand, tip over the hole
  const butt = V(-0.34, 0.27, 0.22), tip = V(-0.02, 0.46, 0.02), dir = tip.clone().sub(butt), len = dir.length();
  const dark = mat('#20262b'), leg = (x, z) => { const a = V(butt.x + dir.x * 0.2, butt.y + dir.y * 0.2, butt.z + dir.z * 0.2), b = V(a.x + x, 0, a.z + z), m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, a.distanceTo(b), 8), dark); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()); m.castShadow = true; stand.add(m); };
  leg(-0.13, 0.04); leg(0.05, 0.13); leg(0.06, -0.11);
  rod.position.copy(butt); const q0 = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()), side = V(dir.z, 0, -dir.x).normalize(), tilt = new THREE.Quaternion();
  const add = (g, m, y, x = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, 0); o.castShadow = true; rod.add(o); return o; };
  const grip = mat(DEAD.grip), pole = mat(DEAD.color), reel = mat(DEAD.reel); add(new THREE.CylinderGeometry(0.014, 0.016, 0.2, 12), grip, 0.02); add(new THREE.CylinderGeometry(0.0025, 0.006, len - 0.1, 8), pole, len / 2 + 0.05); add(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 20).rotateX(Math.PI / 2), reel, 0.05, 0.035);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 6), mat('#dfe5e8')), bead = new THREE.Mesh(new THREE.SphereGeometry(0.021, 16, 12), new THREE.MeshLambertMaterial({ color: '#ff4d12', emissive: '#ff3d00', emissiveIntensity: 0.4 })), line = new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 1, 5), new THREE.MeshBasicMaterial({ color: '#2a3238' }));
  bead.castShadow = true; root.add(wire, bead, line);
  // Laid down: butt toward you and off to the side, tip at the edge of the hole.
  const flat = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-0.42, 0.07, -0.6).normalize()); let laid = false, deck = 0;
  const hang = (from, wet) => { const bottom = V(from.x * 0.25, 0.01, from.z * 0.25); line.visible = wet; line.position.copy(from).lerp(bottom, 0.5); line.scale.y = from.distanceTo(bottom); line.quaternion.setFromUnitVectors(V(0, 1, 0), from.clone().sub(bottom).normalize()); };
  let s = 0, v = 0; const end = V(0, 0, 0), at = V(0, 0, 0), w = V(0, 0, 0);
  return {
    root, line,
    // `side` is the side of the hole the stand is on: 1 for the left, -1 for the right. In a house the stoves
    // and heaters are on the left, so the stand goes toward the middle of the room.
    // `floor` is the height of a fish house floor, or 0 on open ice. The shanty draws the hole's cover.
    place(x, z, floor, side = 1) { root.scale.x = side; root.position.set(x, snowHeight(x, z) + (floor ? 0.03 : 0.016), z); floor = Math.max(0, floor - root.position.y); stand.position.y = deck = floor; },
    // Lay your own rod here, in its colors, or stand the second rod up again with null.
    lay(mine) { laid = !!mine; stand.visible = wire.visible = bead.visible = !laid; const c = mine ?? DEAD; pole.color.set(c.color); reel.color.set(c.reel ?? '#a8321f'); grip.color.set(c.grip ?? '#b98a55'); },
    // tug: pull on the bobber. wet: the bait is in the water.
    update(dt, { tug = 0, wet = true }) {
      if (laid) { rod.position.set(0.3, deck + 0.05, 0.5); rod.quaternion.copy(flat); return hang(at.set(0, len, 0).applyQuaternion(flat).add(rod.position), wet); }
      rod.position.set(butt.x, butt.y + deck, butt.z);
      const want = (wet ? 0.2 : -0.05) + tug * 0.75, h = Math.min(dt, 0.033) / 2; for (let i = 0; i < 2; i++) { v += ((want - s) * 420 - v * 13) * h; s += v * h; } s = clamp(s, -0.4, 1.5);
      tilt.setFromAxisAngle(side, clamp(tug, 0, 1.6) * 0.13); rod.quaternion.copy(tilt).multiply(q0); at.set(0, len, 0).applyQuaternion(rod.quaternion).add(rod.position);
      const a = -0.35 - s * 0.95; w.set(dir.x * Math.cos(a), Math.sin(a), dir.z * Math.cos(a)).normalize(); end.copy(at).addScaledVector(w, 0.11);
      wire.position.copy(at).lerp(end, 0.5); wire.scale.y = 0.11; wire.quaternion.setFromUnitVectors(V(0, 1, 0), w); bead.position.copy(end);
      hang(end, wet);
    }
  };
}
