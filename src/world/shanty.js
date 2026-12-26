import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRng } from '../sim/rng.js';
import { glowTexture } from './scenery.js';
import { fishCanvas } from './fish.js';
import { SECOND } from './second.js';

// The inside of a fish house, built around the hole and the angler. Its walls hide
// most of the lake, and they are drawn first, so it costs less than sitting outside.
export const ROOM = { x0: -1.42, x1: 1.42, z0: -3.05, z1: 1.0, top: 2.14, floor: 0.12 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function boards(color, line, n, seed, across) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), rng = makeRng(seed); if (across) { g.translate(512, 0); g.rotate(Math.PI / 2); }
  const base = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const w = 512 / n, c = base.clone().multiplyScalar(rng.range(0.84, 1.1)); g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * w, 0, w + 1, 512);
    for (let k = 0; k < 16; k++) { const x = i * w + rng.next() * w; g.strokeStyle = `rgba(70,38,14,${rng.range(0.05, 0.2)})`; g.lineWidth = rng.range(0.6, 2); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rng.range(-5, 5), 170, x + rng.range(-5, 5), 340, x + rng.range(-3, 3), 512); g.stroke(); }
    if (rng.chance(0.7)) { const x = (i + rng.range(0.3, 0.7)) * w, y = rng.next() * 512; for (const [r, a] of [[7, 0.3], [4.4, 0.45], [2.2, 0.6]]) { g.fillStyle = `rgba(66,34,12,${a})`; g.beginPath(); g.ellipse(x, y, r * 0.8, r * 1.4, 0, 0, 7); g.fill(); } }
    g.fillStyle = line; g.fillRect(i * w, 0, 2, 512);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function frostPane() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), rng = makeRng(8);
  for (let i = 0; i < 420; i++) { const e = rng.next() ** 2 * 62, side = rng.int(0, 3), p = rng.next() * 256, [x, y] = [[p, e], [p, 256 - e], [e, p], [256 - e, p]][side], r = rng.range(6, 24), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(225,238,248,${0.34 * (1 - e / 74)})`); q.addColorStop(1, 'rgba(225,238,248,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeShanty() {
  const root = new THREE.Group(), R = ROOM; root.visible = false;
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const knotty = boards('#b9854c', 'rgba(60,32,12,.6)', 8, 3), panel = boards('#cfc3a6', 'rgba(90,76,50,.55)', 5, 11);
  const pine = mat('#ffffff', { map: knotty }), ply = mat('#ffffff', { map: boards('#8b6a47', 'rgba(40,24,12,.75)', 6, 5, true) }), lid = mat('#ffffff', { map: boards('#a67a4a', 'rgba(60,32,12,.6)', 8, 6) });
  const trim = mat('#e9dfc9'), dark = mat('#25282c'), steel = mat('#98a2a8'), red = mat('#9c3428'), blaze = mat('#ff5a1a', { emissive: '#ff4a00', emissiveIntensity: 0.12 }), blue = mat('#2f5d8a');
  let parts = new Map(); const put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = geo.index ? geo.toNonIndexed() : geo; q.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); if (!parts.has(m)) parts.set(m, []); parts.get(m).push(q); };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);

  // A wall with window holes, extruded so the frames have depth. (u, v) runs along the wall and up.
  const wall = (len, holes, place) => {
    const s = new THREE.Shape([[0, 0], [len, 0], [len, R.top - R.floor + 0.1], [0, R.top - R.floor + 0.1]].map(p => new THREE.Vector2(...p)));
    for (const [u, v, w, h] of holes) s.holes.push(new THREE.Path([[u, v], [u, v + h], [u + w, v + h], [u + w, v]].map(p => new THREE.Vector2(...p))));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.1, uv.getY(i) / 1.1); g.clearGroups(); place(g, holes);
  };
  const panes = [], glass = new THREE.MeshBasicMaterial({ map: frostPane(), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const frame = (x, y, z, w, h, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, b, gw, gh, d = 0.03) => put(box(gw, gh, d), trim, x + a * c, y + b, z - a * s, 0, ry);
    // The frame laps a little into the opening. Flush with it, the two woods flicker.
    at(0, h / 2 + 0.025, w + 0.14, 0.06, 0.12); at(0, -h / 2 - 0.03, w + 0.18, 0.05, 0.18); at(-w / 2 - 0.025, 0, 0.06, h, 0.12); at(w / 2 + 0.025, 0, 0.06, h, 0.12); at(0, 0, 0.022, h); at(0, 0, w, 0.022);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); p.position.set(x, y, z); p.rotation.y = ry; p.renderOrder = 6; root.add(p); panes.push(p);
  };
  const W = R.x1 - R.x0, D = R.z1 - R.z0, sill = 0.98, hi = 0.62;
  wall(W, [[0.62, sill, 1.6, hi]], g => put(g, pine, R.x0, R.floor, R.z0 - 0.07)); frame(0, R.floor + sill + hi / 2, R.z0, 1.6, hi, 0);
  for (const s of [-1, 1]) { const x = s < 0 ? R.x0 : R.x1; wall(D, [[1.05, sill, 0.95, hi]], g => put(g, pine, s < 0 ? x : x + 0.07, R.floor, R.z0, 0, -Math.PI / 2)); frame(x, R.floor + sill + hi / 2, R.z0 + 1.05 + 0.475, 0.95, hi, Math.PI / 2); }
  put(box(W, R.top - R.floor, 0.07), pine, 0, (R.top + R.floor) / 2, R.z1 + 0.035); put(box(W + 0.2, 0.06, D + 0.2), lid, 0, R.top + 0.03, (R.z0 + R.z1) / 2); for (const z of [-2.35, -0.9, 0.4]) put(box(W, 0.1, 0.07), pine, 0, R.top - 0.05, z);
  put(box(0.82, 1.74, 0.05), red, 0.5, R.floor + 0.89, R.z1 - 0.03); put(new THREE.SphereGeometry(0.03, 12, 10), steel, 0.2, 1.0, R.z1 - 0.08);
  // The floor stops short of the ice, and leaves an opening to fish through.
  const fl = new THREE.Shape([[R.x0, -R.z1], [R.x1, -R.z1], [R.x1, -R.z0], [R.x0, -R.z0]].map(p => new THREE.Vector2(...p))); fl.holes.push(new THREE.Path([[-0.5, 1.2], [-0.5, 2.04], [0.5, 2.04], [0.5, 1.2]].map(p => new THREE.Vector2(...p))));
  fl.holes.push(new THREE.Path().absarc(SECOND.x, -SECOND.z, 0.2, 0, Math.PI * 2, true));
  const fg = new THREE.ExtrudeGeometry(fl, { depth: 0.07, bevelEnabled: false, curveSegments: 24 }); fg.clearGroups(); { const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.3, uv.getY(i) / 1.3); } put(fg, ply, 0, R.floor - 0.07, 0, -Math.PI / 2);
  for (const [x, z, w, d] of [[0, -1.185, 1.1, 0.05], [0, -2.055, 1.1, 0.05], [-0.52, -1.62, 0.05, 0.9], [0.52, -1.62, 0.05, 0.9]]) put(box(w, 0.035, d), trim, x, R.floor + 0.012, z);

  put(new THREE.TorusGeometry(0.205, 0.014, 8, 36).rotateX(Math.PI / 2), trim, SECOND.x, R.floor + 0.004, SECOND.z);

  // Heater in the left corner, with a wall of glowing tiles.
  const hx = -1.08, hz = -2.55; put(box(0.42, 0.5, 0.26), dark, hx, R.floor + 0.33, hz, 0, 0.55); put(box(0.46, 0.03, 0.3), steel, hx, R.floor + 0.595, hz, 0, 0.55); for (const s of [-0.14, 0.14]) put(box(0.05, 0.1, 0.22), dark, hx + s * Math.cos(0.55), R.floor + 0.04, hz - s * Math.sin(0.55)); put(cyl(0.05, 0.05, R.top - 0.7), dark, hx - 0.05, (R.top + 0.75) / 2, hz - 0.06); put(cyl(0.11, 0.11, 0.3), mat('#dfe3e2'), -1.24, R.floor + 0.15, -1.95); put(cyl(0.035, 0.05, 0.08), steel, -1.24, R.floor + 0.34, -1.95);
  const tcv = document.createElement('canvas'); tcv.width = 128; tcv.height = 128; { const g = tcv.getContext('2d'), rng = makeRng(2); g.fillStyle = '#3a0f04'; g.fillRect(0, 0, 128, 128); for (let y = 4; y < 128; y += 10) for (let x = (y / 10 & 1) * 5 + 3; x < 126; x += 10) { const l = rng.range(0.7, 1); g.fillStyle = `rgb(${255 * l | 0},${(120 + 50 * Math.sin(y * 0.03)) * l | 0},${34 * l | 0})`; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); } }
  const tt = new THREE.CanvasTexture(tcv); tt.colorSpace = THREE.SRGBColorSpace; const tiles = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.34), new THREE.MeshBasicMaterial({ map: tt })); tiles.position.set(hx + Math.sin(0.55) * 0.135, R.floor + 0.35, hz + Math.cos(0.55) * 0.135); tiles.rotation.y = 0.55; root.add(tiles);
  for (let i = 0; i < 4; i++) { const y = R.floor + 0.22 + i * 0.085; put(box(0.36, 0.007, 0.007), steel, hx + Math.sin(0.55) * 0.155, y, hz + Math.cos(0.55) * 0.155, 0, 0.55); }

  // A shelf under the front window: thermos, mugs, radio, a tin of bait.
  put(box(1.75, 0.035, 0.2), trim, 0.28, R.floor + 0.8, R.z0 + 0.12); const sy = R.floor + 0.818;
  put(cyl(0.048, 0.048, 0.24), mat('#2f5a41'), 0.98, sy + 0.12, R.z0 + 0.12); put(cyl(0.04, 0.046, 0.06), steel, 0.98, sy + 0.27, R.z0 + 0.12); for (const [x, m] of [[0.8, blue], [0.69, red]]) { put(cyl(0.038, 0.035, 0.08), m, x, sy + 0.04, R.z0 + 0.13); }
  put(box(0.26, 0.15, 0.09), mat('#c9b48a'), -0.32, sy + 0.075, R.z0 + 0.1); put(cyl(0.05, 0.05, 0.012), dark, -0.38, sy + 0.08, R.z0 + 0.15, Math.PI / 2); put(cyl(0.017, 0.017, 0.016), steel, -0.25, sy + 0.1, R.z0 + 0.15, Math.PI / 2); put(cyl(0.0025, 0.0025, 0.34, 6), steel, -0.2, sy + 0.3, R.z0 + 0.09, 0, 0, -0.25);
  // Right wall: a bench with a cushion, a blaze coat on a hook, rods in a rack.
  put(box(0.42, 0.05, 1.5), pine, R.x1 - 0.21, R.floor + 0.42, 0.1); put(box(0.42, 0.07, 1.4), mat('#6d2f33'), R.x1 - 0.21, R.floor + 0.48, 0.1); for (const z of [-0.6, 0.78]) put(box(0.36, 0.4, 0.05), pine, R.x1 - 0.2, R.floor + 0.2, z);
  put(box(0.03, 0.05, 0.7), trim, R.x1 - 0.02, 1.86, -0.35); { const c = new THREE.CylinderGeometry(0.1, 0.24, 0.66, 14, 1); c.scale(0.5, 1, 1); put(c, blaze, R.x1 - 0.12, 1.47, -0.5); const hood = new THREE.SphereGeometry(0.11, 14, 10); hood.scale(0.55, 0.8, 1.15); put(hood, mat('#c9431a'), R.x1 - 0.12, 1.8, -0.5); put(box(0.012, 0.6, 0.02), dark, R.x1 - 0.235, 1.46, -0.5, 0, 0, -0.1); const s = new THREE.CylinderGeometry(0.05, 0.058, 0.56, 10); put(s, blaze, R.x1 - 0.13, 1.45, -0.73, 0.12); put(s.clone(), blaze, R.x1 - 0.13, 1.45, -0.27, -0.12); }
  // Left wall: snowshoes and a tackle box on the floor.
  put(box(0.24, 0.17, 0.42), mat('#2a5242'), -1.24, R.floor + 0.085, -0.95); put(box(0.25, 0.05, 0.43), mat('#1d3a30'), -1.24, R.floor + 0.185, -0.95);
  put(cyl(0.13, 0.115, 0.27, 26), mat('#d9b23a'), 1.18, R.floor + 0.135, -1.45); put(cyl(0.137, 0.137, 0.03, 26), dark, 1.18, R.floor + 0.285, -1.45); put(new THREE.TorusGeometry(0.1, 0.005, 6, 20, Math.PI), steel, 1.18, R.floor + 0.3, -1.45, 0, 0.6);

  const rent = new THREE.Group(); root.add(rent);
  const bake = to => { for (const [m, list] of parts) { for (const g of list) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = m === pine || m === lid || m === trim; o.receiveShadow = true; o.renderOrder = -20; to.add(o); } parts = new Map(); };
  bake(root);

  // What a resort adds: capped spare holes, a second bench, a rack of jig sticks,
  // and the tracked rig that brought you out, parked past the front window.
  const cap = mat('#d8d4c8'), foam = mat('#4a7f9c');
  const lidOn = (x, z) => { put(cyl(0.175, 0.175, 0.02, 30), dark, x, R.floor + 0.01, z); put(cyl(0.15, 0.155, 0.035, 30), cap, x, R.floor + 0.032, z); put(new THREE.TorusGeometry(0.04, 0.008, 6, 16, Math.PI), steel, x, R.floor + 0.048, z, 0, 0.5); }; lidOn(0.8, -0.8); lidOn(-0.8, -0.8);
  put(box(0.42, 0.05, 1.3), pine, R.x0 + 0.21, R.floor + 0.42, 0.2); put(box(0.42, 0.07, 1.2), mat('#6d2f33'), R.x0 + 0.21, R.floor + 0.48, 0.2); for (const z of [-0.4, 0.78]) put(box(0.36, 0.4, 0.05), pine, R.x0 + 0.2, R.floor + 0.2, z);
  for (const y of [1.12, 1.5]) put(box(0.04, 0.05, 0.72), trim, R.x0 + 0.02, y, -0.45);
  [red, foam, dark, blaze].forEach((m, i) => { const z = -0.72 + i * 0.18; put(cyl(0.013, 0.015, 0.2, 10), mat('#c79a63'), R.x0 + 0.06, 1.12, z); put(cyl(0.003, 0.005, 0.52, 6), dark, R.x0 + 0.06, 1.48, z); put(cyl(0.035, 0.035, 0.022, 16), m, R.x0 + 0.09, 1.18, z, 0, 0, Math.PI / 2); });
  bake(rent);
  const cover = new THREE.Group(); root.add(cover); lidOn(0, 0); put(cyl(0.2, 0.2, 0.012, 30), dark, 0, R.floor + 0.004, 0); bake(cover); cover.position.set(SECOND.x, 0, SECOND.z);
  const rig = new THREE.Group(); { const body = mat('#c98a1e'), sash = mat('#1c2733'), s = new THREE.Shape(); s.moveTo(-2.1, 0.55); s.lineTo(-2.1, 1.0); s.quadraticCurveTo(-1.9, 1.25, -1.25, 1.32); s.quadraticCurveTo(-0.95, 1.95, -0.3, 2.0); s.lineTo(1.3, 1.95); s.quadraticCurveTo(2.1, 1.8, 2.15, 0.55); s.closePath();
    put(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 10 }), body, 0, 0, -0.75);
    for (const x of [-0.55, 0.05, 0.65, 1.25]) for (const z of [-0.88, 0.88]) put(cyl(0.19, 0.19, 0.03, 22), sash, x, 1.55, z, Math.PI / 2);
    for (const z of [-0.95, 0.95]) { put(box(2.5, 0.3, 0.32), dark, 0.75, 0.38, z); for (const x of [-0.5, 2.0]) put(cyl(0.26, 0.26, 0.32, 20), dark, x, 0.3, z, Math.PI / 2); for (const x of [-0.15, 0.35, 0.85, 1.35]) put(cyl(0.17, 0.17, 0.35, 16), steel, x, 0.24, z, Math.PI / 2); put(box(1.1, 0.05, 0.22), steel, -1.65, 0.06, z); put(box(0.08, 0.5, 0.08), dark, -1.6, 0.3, z); put(cyl(0.1, 0.1, 0.06, 16), cap, -2.0, 1.05, z * 0.6, 0, 0, Math.PI / 2); }
    bake(rig); rig.traverse(o => { o.renderOrder = 0; o.castShadow = false; }); rig.position.set(-3.1, 0, -19); rig.rotation.y = 0.35; rent.add(rig); }


  // The trophy board: the best fish in your journal hangs over the window.
  const plaque = new THREE.Mesh(box(0.72, 0.2, 0.025), mat('#5b3820')); plaque.position.set(0.1, 1.945, R.z0 + 0.02); plaque.renderOrder = -19; root.add(plaque);
  const mount = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.33), new THREE.MeshLambertMaterial({ transparent: true, alphaTest: 0.3 })); mount.position.set(0.1, 1.945, R.z0 + 0.045); mount.visible = plaque.visible = false; root.add(mount);

  const lampAt = V(0.34, 1.78, -1.75), glowT = glowTexture(); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe0a6' })); bulb.position.copy(lampAt); root.add(bulb);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 20, 1, true), mat('#39523f', { side: THREE.DoubleSide })); shade.position.copy(lampAt).add(V(0, 0.07, 0)); root.add(shade); const cord = new THREE.Mesh(cyl(0.004, 0.004, 0.3, 6), dark); cord.position.copy(lampAt).add(V(0, 0.25, 0)); root.add(cord);
  const lamp = new THREE.PointLight('#ffd09a', 0, 8, 1.25); lamp.position.copy(lampAt).add(V(0, -0.08, 0)); root.add(lamp);
  const heat = new THREE.PointLight('#ff7a30', 0, 3.6, 1.7); heat.position.set(hx + 0.32, R.floor + 0.42, hz + 0.42); root.add(heat);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ff6a20', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4 })); halo.position.copy(tiles.position).add(V(0.05, 0, 0.08)); halo.scale.setScalar(1.05); root.add(halo);
  let warm = 1, best = null;
  return {
    root, cover,
    // Resort houses have painted panel walls. Other houses keep the bare pine.
    setRental(on) { rent.visible = on; pine.map = on ? panel : knotty; },
    apply(T, id) { warm = { morning: 1.5, day: 1.0, night: 2.6 }[id]; glass.color.set(id === 'night' ? '#3d5470' : id === 'morning' ? '#ffd9c0' : '#ffffff'); glass.opacity = id === 'night' ? 0.5 : 0.85; },
    hang(id) { if (id === best) return; best = id; mount.visible = plaque.visible = !!id; if (!id) return; mount.material.map?.dispose(); const t = new THREE.CanvasTexture(fishCanvas(id)); t.colorSpace = THREE.SRGBColorSpace; mount.material.map = t; mount.material.needsUpdate = true; },
    update(t) { const f = 0.9 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 17); heat.intensity = 1.05 * f; tiles.material.color.setScalar(0.85 + 0.5 * f); halo.material.opacity = 0.34 * f; lamp.intensity = warm * (0.98 + 0.02 * Math.sin(t * 3)); }
  };
}
