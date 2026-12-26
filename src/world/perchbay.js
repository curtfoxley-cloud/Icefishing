import * as THREE from 'three';
import { atmo } from './atmo.js';
import { kit, box, glowTexture } from './scenery.js';
import { makeRng } from '../sim/rng.js';
import { Crowd, FLOOR, mood, wear } from './crowd.js';
import { holeTexture } from './site.js';

// Late March off Ravens Point, in site metres. No fish houses: they had to be off the ice
// two weeks ago. Just families on pails, sleds, puddles and a crack that talks.
function puddleTexture() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), rng = makeRng(5); g.filter = 'none';
  const blob = (grow, c) => { g.fillStyle = c; const r = makeRng(9); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(64 + r.range(-26, 26), 64 + r.range(-20, 20), r.range(14, 27) + grow, r.range(11, 21) + grow, r.range(0, 3), 0, 7); g.fill(); } };
  for (let k = 8; k > 0; k--) blob(k, 'rgba(150,178,196,.1)'); blob(0, '#7ba6bd'); blob(-4, '#54859f');
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(220,234,242,.35)'; g.beginPath(); g.arc(rng.range(40, 88), rng.range(44, 84), rng.range(0.5, 1.6), 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const flat = (map, n, size, order) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), atmo(new THREE.MeshStandardMaterial({ map, roughness: order ? 0.9 : 0.12, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 - order, polygonOffsetUnits: -3 - order })), n); m.frustumCulled = false; m.position.y = FLOOR + 0.004 + order * 0.004; m.renderOrder = order; return m; };

export function makeBay({ holes, seed, phone }) {
  const root = new THREE.Group(), rng = makeRng(seed + 11), M = new THREE.Matrix4(), S = new THREE.Vector3(), pick = l => l[rng.int(0, l.length - 1)], K = kit(), at = (x, z, ry = 0) => K.at.makeRotationY(ry).setPosition(x, FLOOR - 0.03, z), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  const clear = (x, z, r) => holes.every(h => Math.hypot(h.x - x, h.z - z) > r && Math.hypot(h.x - x, h.z + 1.6 - z) > r);

  const hg = flat(holeTexture(), holes.length, 1.05, 1), hide = list => { holes.forEach((h, i) => { M.makeRotationY(h.n); if (list.includes(h)) M.makeScale(0, 0, 0); hg.setMatrixAt(i, M.setPosition(h.x, 0, h.z)); }); hg.instanceMatrix.needsUpdate = true; }; hide([]); root.add(hg);
  const pg = flat(puddleTexture(), 34, 1, 0); for (let i = 0; i < 34; i++) { let x, z, r; do { x = rng.range(-46, 46); z = rng.range(-44, 40); r = rng.range(2, 7); } while (!clear(x, z, r * 0.4 + 0.8)); M.makeRotationY(rng.range(0, 6)).scale(S.set(r, 1, r * rng.range(0.6, 1))).setPosition(x, 0, z); pg.setMatrixAt(i, M); } root.add(pg);

  // The heave: the ice pushes up along a crack. It is far enough off to look at.
  let z = -52; for (let x = -90; x < 90; x += 2.3) { z += rng.range(-0.8, 0.8); at(x, z, rng.range(-0.3, 0.3)); K.add(box(rng.range(1.6, 2.9), 0.16, rng.range(0.9, 1.6)), pick(['#b9d6e4', '#cfe2ec', '#9cc3d6']), 0, rng.range(0.1, 0.42), 0, 0, rng.range(-0.75, -0.25), rng.range(-0.15, 0.15)); if (rng.chance(0.6)) K.add(box(2.6, 0.02, 0.24), '#24495c', 0, 0.035, 1.1); }
  // Two pop-up shelters, sleds, pails and an auger nobody has put away
  const tent = (x, z, ry, c) => { at(x, z, ry); K.add(cyl(1.05, 1.5, 1.9, 4).rotateY(Math.PI / 4), c, 0, 0.95, 0); K.add(cyl(0.05, 1.06, 0.3, 4).rotateY(Math.PI / 4), '#23303a', 0, 2.05, 0); K.add(box(0.8, 1.3, 0.03), '#1b252d', 0, 0.7, 1.0, 0, -0.17); };
  tent(-31, -15, 0.7, '#a8382c'); tent(33, -7, -0.9, '#2c5c86');
  const sled = (x, z, ry, c) => { at(x, z, ry); K.add(box(0.62, 0.05, 1.25), c, 0, 0.07, 0); for (const s of [-1, 1]) K.add(box(0.04, 0.17, 1.25), c, s * 0.31, 0.13, 0); K.add(box(0.62, 0.2, 0.05), c, 0, 0.15, -0.62); K.add(cyl(0.15, 0.13, 0.36), '#e4e6e2', -0.1, 0.27, 0.25); K.add(box(0.3, 0.24, 0.42), pick(['#24463a', '#c84a24', '#31506b']), 0.05, 0.22, -0.28); };
  const all = [], walls = [[-31, -15, 1.5], [33, -7, 1.5]], person = (x, z, tx, tz, o) => ({ x, z, yaw: Math.atan2(tx - x, tz - z), size: rng.range(0.94, 1.07), coat: pick(wear.coats), hat: pick(wear.hats), phase: rng.range(0, 6), rank: 0, ...o });
  // Every hole has a family across from your seat, with a small hole of their own.
  for (const h of holes) {
    const side = rng.chance(0.5) ? 1 : -1, a = side * rng.range(0.35, 0.8), cx = h.x + Math.sin(a) * 3.9, cz = h.z - Math.cos(a) * 3.9; h.kin = []; const n = rng.int(2, 4);
    for (let i = 0; i < n; i++) { const kid = i > 0 && (i === 1 || rng.chance(0.6)), b = (i / n) * 6.28 + a, p = person(cx + Math.sin(b) * 1.05, cz + Math.cos(b) * 1.05, cx, cz, kid ? { size: rng.range(0.56, 0.74), kid } : {}); h.kin.push(p); all.push(p); }
    const s = cx + Math.sign(Math.sin(a)) * 2.1; sled(s, cz + rng.range(-0.6, 0.6), rng.range(-0.5, 0.5), pick(['#c8472b', '#2f6f9a', '#e0862a', '#3c7a50'])); walls.push([s, cz, 0.7]);
  }
  K.build(root); root.children.at(-1).castShadow = root.children.at(-1).receiveShadow = true;
  const crowd = new Crowd(glowTexture(), phone); crowd.people = all; root.add(crowd.group);

  // Two kids run laps, and a brown dog is sure this is all for the dog.
  const lap = (r, s, o) => ({ ...person(0, 0, 1, 0, { idle: true, stands: true, kid: true, size: 0.66, walk: 2.3 }), r, s, ...o }), kids = [lap(8.5, 0), lap(8.5, 0.35)];
  const dog = new THREE.Group(), fur = atmo(new THREE.MeshLambertMaterial({ color: '#5d3c22' })), part = (g, x, y, z) => { const m = new THREE.Mesh(g, fur); m.position.set(x, y, z); dog.add(m); return m; };
  part(new THREE.CapsuleGeometry(0.115, 0.42, 4, 10).rotateX(Math.PI / 2), 0, 0.43, 0); part(new THREE.SphereGeometry(0.1, 12, 9), 0, 0.6, 0.36); part(new THREE.CapsuleGeometry(0.045, 0.09, 3, 8).rotateX(Math.PI / 2), 0, 0.575, 0.47); for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.045, 8, 6).scale(0.5, 1.3, 0.9), s * 0.095, 0.59, 0.34);
  const legs = [[-0.07, 0.24], [0.07, 0.24], [-0.07, -0.24], [0.07, -0.24]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.032, 0.3, 3, 7).translate(0, -0.17, 0), x, 0.38, z)), tail = part(new THREE.CapsuleGeometry(0.022, 0.24, 3, 6).translate(0, 0.14, 0), 0, 0.5, -0.32); root.add(dog);
  const path = s => { const a = s * 2 * Math.PI; return [Math.sin(a) * 9.5 + 1, -10 + Math.sin(a * 2) * 5.5]; }, move = (o, dt, v) => { const [x, z] = path(o.s); o.s = (o.s + dt * v / 62) % 1; const [u, w] = path(o.s); o.x = u; o.z = w; o.yaw = Math.atan2(u - x, w - z); }, pup = { s: 0.42 };

  const off = { x: 0, z: 0 }, eye = { x: 0, z: 0 }; let sorted = 0; mood.uCheer.value = mood.uStand.value = mood.uJig.value = 0;
  return {
    root, crowd,
    place(x, z) { off.x = x; off.z = z; root.position.set(-x, 0, -z); crowd.at = null; }, hideHoles: hide,
    // The family at this hole jumps up when a school is under them, and sits when it goes.
    fish(h, on) { for (const p of h.kin) { p.stands = on && p.kid; p.idle = p.stands; } crowd.at = null; },
    near(x, z) { return all.find(p => Math.hypot(p.x - x, p.z - z) < 1.9); },
    set cheer(v) { mood.uCheer.value = Math.max(mood.uCheer.value, v); },
    block(P) {
      let nx = P.x + off.x, nz = P.z + off.z; const push = (x, z, r) => { const dx = nx - x, dz = nz - z, d = Math.hypot(dx, dz) || 0.01; if (d < r) { nx += dx / d * (r - d); nz += dz / d * (r - d); } };
      for (const w of walls) push(...w); for (const p of all) push(p.x, p.z, 0.6); const d = Math.hypot(nx, nz + 3), max = 43; if (d > max) { nx *= max / d; nz = (nz + 3) * max / d - 3; } P.x = nx - off.x; P.z = nz - off.z;
    },
    update(dt, t, cam, half) {
      mood.uCheer.value *= Math.exp(-dt * 0.55); if (mood.uCheer.value < 0.02) mood.uCheer.value = 0; mood.uJig.value = 1;
      eye.x = cam.position.x + off.x; eye.z = cam.position.z + off.z; const yaw = cam.rotation.y; if (crowd.stale(eye, yaw) && t - sorted > 0.12) { sorted = t; crowd.sort(eye, yaw, half); }
      for (const k of kids) move(k, dt, 2.7); crowd.move(kids, eye); move(pup, dt, 2.7 + Math.sin(t * 0.7) * 0.9); dog.position.set(pup.x, FLOOR - 0.03 + Math.abs(Math.sin(t * 9)) * 0.05, pup.z); dog.rotation.y = pup.yaw; legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 9 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.7)); tail.rotation.set(-0.7, 0, Math.sin(t * 14) * 0.5);
    },
    dispose() { root.removeFromParent(); root.traverse(o => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); }
  };
}
