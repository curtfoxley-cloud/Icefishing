import * as THREE from 'three';
import { atmo } from './atmo.js';
import { snowHeight, iceDecal } from './ground.js';
import { glowTexture } from './scenery.js';
import { makeHand, lay } from './hands.js';
import { makeRng } from '../sim/rng.js';

const std = (color, o = {}) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }));

export function makeTip(glow) {
  const g = new THREE.Group(), wood = std('#c79a5b', { roughness: 0.85 }), dark = std('#22272b', { roughness: 0.5 }), orange = std('#ff5a14', { side: THREE.DoubleSide, emissive: '#ff4a00', emissiveIntensity: 0.4 }), steel = std('#aeb8be', { metalness: 0.6, roughness: 0.35 });
  const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const board = new THREE.Group(); g.add(board);
  add(new THREE.BoxGeometry(0.62, 0.025, 0.05), wood, 0, 0.045, 0, board); add(new THREE.BoxGeometry(0.05, 0.022, 0.5), wood, 0, 0.068, 0, board); add(new THREE.BoxGeometry(0.035, 0.42, 0.028), wood, 0.03, 0.2, 0, board);
  const spool = new THREE.Group(); spool.position.set(0, 0.17, 0.045); board.add(spool); for (const z of [-0.018, 0.018]) add(new THREE.CylinderGeometry(0.062, 0.062, 0.006, 24), dark, 0, 0, z, spool).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(0.038, 0.038, 0.034, 20), std('#2d5a3f'), 0, 0, 0, spool).rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(0.012, 0.05, 0.01), steel, 0, 0.03, 0.026, spool);
  const arm = new THREE.Group(); arm.position.set(0.03, 0.38, 0); board.add(arm); add(new THREE.CylinderGeometry(0.004, 0.005, 0.95, 6), steel, 0, 0.475, 0, arm);
  const fg = new THREE.PlaneGeometry(0.4, 0.27, 8, 1); fg.translate(0.2, 0, 0); const flag = add(fg, orange, 0, 0.81, 0, arm);
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ff5a20', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); lamp.scale.setScalar(1.3); lamp.position.y = 0.98; arm.add(lamp);
  const base = flag.geometry.attributes.position.array.slice(); let lift = 0, vel = 0, spin = 0, laid = false, swing = 0;
  return {
    group: g, board,
    // The turn about its wire that shows the whole flag to the bucket. A flag seen edge-on is only a line. Used when T.face is set.
    turn(yaw) { swing = Math.atan(Math.tan(yaw)); },
    // Out of the hole and over on its side: it rests on the end of each lath and the tip of the flag's
    // wire, like a real one. The wire holds it up, so the flag stays out until it stands again.
    // It is turned so the flag faces you, and its glow lies over the snow instead of being cut by it. `npm run tipup` checks it.
    lay(on) { laid = on; lamp.material.depthTest = !on; if (on) { lift = 1; vel = 0; board.position.set(-0.56, 0.225, -0.33); board.quaternion.setFromEuler(new THREE.Euler(-1.723, 0.95, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.678)); } else { board.position.set(0, 0, 0); board.quaternion.identity(); } },
    update(dt, t, T, night) {
      vel += ((T.up || laid ? 1 : 0) - lift) * 130 * dt - vel * 6.5 * dt; lift += vel * dt; if (lift < 0) { lift = 0; vel *= -0.3; }  /* it lands on the lath, and does not swing down through the ice */
      arm.rotation.z = (1 - lift) * 1.93; const open = Math.min(1.1, Math.max(0.04, lift)); flag.scale.set(open, 0.25 + 0.75 * Math.min(1, open), 1); flag.rotation.y = T.face && !laid ? swing * Math.min(1, Math.max(0, lift)) : 0;
      const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 7 + base[i * 3] * 13) * 0.16 * base[i * 3]); p.needsUpdate = true;
      if (T.up && T.fish) spin += dt * (9 + 5 * Math.sin(t * 1.9)); spool.rotation.z = spin; lamp.material.opacity = night * Math.max(0, lift) * (0.6 + 0.35 * Math.sin(t * 9));
    }
  };
}

export function makeYard() {
  const root = new THREE.Group(), rng = makeRng(12), glow = glowTexture(); root.visible = false;
  const tips = [0, 1, 2, 3].map(() => { const t = makeTip(glow); root.add(t.group); return t; });
  const dotMat = std('#4f7488', { roughness: 0.3, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const dots = tips.map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 26).rotateX(-Math.PI / 2), dotMat); root.add(m); return m; });
  // Windswept patches of bare ice. They follow the shape of the snow.
  const iceMat = atmo(new THREE.MeshStandardMaterial({ map: iceDecal(), color: '#a9c9dc', transparent: true, depthWrite: false, roughness: 0.12, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }));
  const slicks = Array.from({ length: 15 }, (_, i) => {
    const a = i / 15 * 6.283 + rng.range(-0.15, 0.15), d = rng.range(7, 23), r = rng.range(2, 3.7), g = new THREE.RingGeometry(0.01, 1, 28, 7).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, 0.5 + p.getX(k) * 0.5, 0.5 + p.getZ(k) * 0.5);
    const m = new THREE.Mesh(g, iceMat); m.frustumCulled = false; root.add(m); return { m, x: Math.cos(a) * d, z: Math.sin(a) * d, r, flat: p.array.slice() };
  });
  const mug = () => { const g = new THREE.Group(), en = std('#2f5d8a', { roughness: 0.3 }), rim = std('#e9edf0', { roughness: 0.35 }); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.039, 0.092, 26, 1, true), std('#2f5d8a', { roughness: 0.3, side: THREE.DoubleSide })), b = new THREE.Mesh(new THREE.CircleGeometry(0.039, 24).rotateX(Math.PI / 2), std('#234a70', { roughness: 0.4, side: THREE.DoubleSide })), r = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0028, 8, 30).rotateX(Math.PI / 2), rim), h = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0055, 8, 20, Math.PI), en); b.position.y = -0.046; r.position.y = 0.046; h.position.set(-0.041, 0, 0); h.rotation.z = Math.PI / 2; g.add(c, b, r, h); return g; };
  const held = new THREE.Group(), hm = mug(), coffee = new THREE.Mesh(new THREE.CircleGeometry(0.041, 24).rotateX(-Math.PI / 2), std('#3a2012', { roughness: 0.15 })), mitt = makeHand(1, 0.0445); lay(mitt, new THREE.Vector3(0, -0.008, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0.3), 0.0445); hm.add(coffee); held.add(hm, mitt); held.visible = false;
  const steam = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0 })); held.add(s); return s; });
  const loose = mug(), fly = { v: new THREE.Vector3(), on: false, spin: 0 }; loose.visible = false; root.add(loose);
  const stain = new THREE.Mesh(new THREE.CircleGeometry(0.34, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: '#4b2a14', transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); stain.scale.set(1.5, 1, 1); root.add(stain);
  const O = { x: 0, z: 0 }; let sip = 0;
  return {
    root, held, mitt, loose, fly, slicks, origin: O,
    // Everything out here is stored in lake coordinates, then drawn relative to the hole in play.
    place(list, active) {
      O.x = list[active].x; O.z = list[active].z + 1.62;
      list.forEach((t, k) => { const x = t.x - O.x, z = t.z - O.z, on = k === active; tips[k].group.position.set(x, on ? 0 : snowHeight(x, z), z); tips[k].group.rotation.y = on ? 0 : k * 1.3; tips[k].turn(Math.atan2(-t.x, -t.z) - tips[k].group.rotation.y); dots[k].visible = !on; dots[k].position.set(x, snowHeight(x, z) + 0.02, z); });
      for (const s of slicks) { const p = s.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = s.x - O.x + s.flat[i * 3] * s.r, z = s.z - O.z + s.flat[i * 3 + 2] * s.r; p.setXYZ(i, x, snowHeight(x, z) + 0.05, z); } p.needsUpdate = true; s.m.geometry.computeVertexNormals(); s.m.visible = list.every(t => Math.hypot(t.x - s.x, t.z - s.z) > s.r + 1.3); }
    },
    brew(color) { coffee.material.color.set(color); },
    aside(k, on) { tips[k].lay(on); },
    onIce(x, z) { return slicks.some(s => s.m.visible && Math.hypot(x + O.x - s.x, z + O.z - s.z) < s.r * 0.86); },
    spill(from, vel) { loose.position.copy(from); fly.v.copy(vel); fly.on = true; loose.visible = true; stain.material.opacity = 0; },
    tidy() { fly.on = false; loose.visible = false; stain.material.opacity = 0; },
    shift(dx, dz) { for (const o of [loose, stain]) { o.position.x += dx; o.position.z += dz; } },
    update(dt, t, list, night, cup) {
      list?.forEach((T, k) => tips[k].update(Math.min(dt, 0.033), t, T, night));
      held.visible = !!cup; if (cup) {
        sip += ((cup.sip ? 1 : 0) - sip) * Math.min(1, dt * 7); held.position.set(0.17 - sip * 0.13, -0.165 + sip * 0.055, -0.42 + sip * 0.13); held.rotation.set(sip * 0.75, -0.3 + sip * 0.3, 0); coffee.position.y = -0.04 + 0.077 * cup.level; coffee.visible = cup.level > 0.02; coffee.rotation.x = -sip * 0.3; coffee.scale.setScalar(0.93 + 0.07 * cup.level);
        steam.forEach((s, i) => { const k = (t * 0.45 + i / 3) % 1; s.position.set(Math.sin(t + i * 2 + k * 3) * 0.012, 0.05 + k * 0.13, 0); s.scale.setScalar(0.03 + k * 0.075); s.material.opacity = 0.26 * (1 - k) * Math.min(1, k * 5) * Math.min(1, cup.level * 3); });
      }
      if (fly.on) { fly.v.y -= 9 * dt; loose.position.addScaledVector(fly.v, dt); loose.rotation.x += dt * 9; loose.rotation.z += dt * 6; const h = snowHeight(loose.position.x, loose.position.z) + 0.04; if (loose.position.y < h) { loose.position.y = h; loose.rotation.set(1.45, loose.rotation.y, 0.4); fly.on = false; stain.position.set(loose.position.x, h - 0.01, loose.position.z); stain.material.opacity = 0.85; return 'landed'; } }
    }
  };
}
