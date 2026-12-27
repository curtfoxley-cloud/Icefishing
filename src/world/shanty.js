import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRng } from '../sim/rng.js';
import { glowTexture } from './scenery.js';
import { fishCanvas } from './fish.js';
import { SECOND } from './second.js';
import { HOUSES, ROOM } from './houses.js';
import { hangUp, takeDown } from './decor.js';

// The inside of a fish house, built around the hole and the angler. Its walls hide
// most of the lake, and they are drawn first, so it costs less than sitting outside.
// Every lake has its own house. This file holds the tools; houses.js holds the houses.
// Only the house you sit in exists, and it is thrown away when you change lakes.
const V = (x, y, z) => new THREE.Vector3(x, y, z), P2 = a => new THREE.Vector2(...a);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')]; };
const texture = (cv, wrap) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// Boards, n to a square. `across` lays them flat. `knots` and `grain` run from 0 to 1.
function boards(color, line, n, seed, { across, knots = 0.7, grain = 1, vary = 1 } = {}) {
  const [cv, g] = canvas(512, 512), rng = makeRng(seed), base = new THREE.Color(color); if (across) { g.translate(512, 0); g.rotate(Math.PI / 2); }
  for (let i = 0; i < n; i++) {
    const w = 512 / n, c = base.clone().multiplyScalar(1 + (rng.range(0.84, 1.1) - 1) * vary); g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * w, 0, w + 1, 512);
    for (let k = 0; k < 16; k++) { const x = i * w + rng.next() * w; g.strokeStyle = `rgba(70,38,14,${rng.range(0.05, 0.2) * grain})`; g.lineWidth = rng.range(0.6, 2); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rng.range(-5, 5), 170, x + rng.range(-5, 5), 340, x + rng.range(-3, 3), 512); g.stroke(); }
    if (rng.chance(knots)) { const x = (i + rng.range(0.3, 0.7)) * w, y = rng.next() * 512; for (const [r, a] of [[7, 0.3], [4.4, 0.45], [2.2, 0.6]]) { g.fillStyle = `rgba(66,34,12,${a})`; g.beginPath(); g.ellipse(x, y, r * 0.8, r * 1.4, 0, 0, 7); g.fill(); } }
    g.fillStyle = line; g.fillRect(i * w, 0, 2, 512);
  }
  return texture(cv, true);
}
function frostPane() {
  const [cv, g] = canvas(256, 256), rng = makeRng(8);
  for (let i = 0; i < 420; i++) { const e = rng.next() ** 2 * 62, side = rng.int(0, 3), p = rng.next() * 256, [x, y] = [[p, e], [p, 256 - e], [e, p], [256 - e, p]][side], r = rng.range(6, 24), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(225,238,248,${0.34 * (1 - e / 74)})`); q.addColorStop(1, 'rgba(225,238,248,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return texture(cv);
}
// What a heater shows you: a wall of glowing tiles, or a wood fire.
function emberTexture(wood) {
  const [cv, g] = canvas(128, 128), rng = makeRng(2); g.fillStyle = wood ? '#2a0a03' : '#3a0f04'; g.fillRect(0, 0, 128, 128);
  if (!wood) for (let y = 4; y < 128; y += 10) for (let x = (y / 10 & 1) * 5 + 3; x < 126; x += 10) { const l = rng.range(0.7, 1); g.fillStyle = `rgb(${255 * l | 0},${(120 + 50 * Math.sin(y * 0.03)) * l | 0},${34 * l | 0})`; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); }
  else {
    for (let i = 0; i < 46; i++) { const x = rng.range(8, 120), h = rng.range(26, 112) * (1 - Math.abs(x - 64) / 105), w = rng.range(5, 13), q = g.createLinearGradient(0, 122, 0, 122 - h); q.addColorStop(0, 'rgba(255,214,120,.75)'); q.addColorStop(0.45, 'rgba(255,128,30,.5)'); q.addColorStop(1, 'rgba(200,40,5,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, 122); g.quadraticCurveTo(x - w * 0.7, 122 - h * 0.6, x + rng.range(-5, 5), 122 - h); g.quadraticCurveTo(x + w * 0.7, 122 - h * 0.6, x + w, 122); g.fill(); }
    for (const [x, y, a] of [[40, 112, 0.1], [86, 114, -0.12], [64, 101, 0.05]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#4a1a08'; g.fillRect(-34, -6, 68, 13); g.fillStyle = '#ff8a2a'; g.fillRect(-34, -6, 68, 3); g.restore(); }
  }
  return texture(cv);
}

// The tools a house is built with. A material can be a color, which is painted into one
// shared mesh, or a color from `solid`, which also throws a shadow, or a real material.
function toolbox(group, R, glass) {
  let parts = new Map(); const skins = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), tint = new THREE.Color(), paint = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1f150d' }), paintCast = paint.clone();
  const put = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.clearGroups(); g.applyMatrix4(M.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V(1, 1, 1)));
    let key = m; if (!m.isMaterial) { const color = m.solid ?? m, n = g.attributes.position.count, a = new Float32Array(n * 3); tint.set(color); for (let i = 0; i < n; i++) a.set([tint.r, tint.g, tint.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); key = m.solid ? paintCast : paint; }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', key.vertexColors ? 'color' : 'uv'].includes(k)) g.deleteAttribute(k);
    if (!parts.has(key)) parts.set(key, []); parts.get(key).push(g);
  };
  const solid = color => ({ solid: color });
  // A material with a picture on it. `cast` lets it throw a shadow.
  const skin = (map, { cast = true, ...o } = {}) => { const m = new THREE.MeshLambertMaterial({ map, ...o }); skins.set(m, cast); return m; };
  const mesh = (geo, mat, x, y, z, ry = 0, rx = 0, order = -19) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.renderOrder = order; group.add(o); return o; };
  const bake = to => { for (const [m, list] of parts) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = m === paintCast || !!skins.get(m); o.receiveShadow = true; o.renderOrder = -20; to.add(o); } parts = new Map(); };
  const pane = (geo, x, y, z, ry = 0) => mesh(geo, glass, x, y, z, ry, 0, 6);
  // A straight pole or log between two points
  const pole = (m, a, b, r, n = 8, r2 = r) => { const A = V(...a), B = V(...b), g = new THREE.CylinderGeometry(r2, r, A.distanceTo(B), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); const c = A.lerp(B, 0.5); put(g, m, c.x, c.y, c.z); };
  // A flat sheet of cloth through corners in space, with window holes. The first three
  // corners set its plane. Each window gets a clear pane and a dark hem.
  const sheet = (m, pts, holes = [], hem = '#16191d') => {
    const o = V(...pts[0]), X = V(...pts[1]).sub(o).normalize(), Z = V(...pts[1]).sub(o).cross(V(...pts[2]).sub(o)).normalize(), Y = Z.clone().cross(X), to = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(o);
    const flat = p => { const d = V(...p).sub(o); return new THREE.Vector2(d.dot(X), d.dot(Y)); }, s = new THREE.Shape(pts.map(flat));
    const inward = V((R.x0 + R.x1) / 2, 1, (R.z0 + R.z1) / 2).sub(o).dot(Z) > 0 ? 1 : -1;
    for (const h of holes) {
      const q = h.map(flat), c = q.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(q.length), grow = k => q.map(p => { const d = p.clone().sub(c); return c.clone().add(d.multiplyScalar(1 + k / d.length())); });
      s.holes.push(new THREE.Path(q)); const rim = new THREE.Shape(grow(0.05)); rim.holes.push(new THREE.Path(grow(-0.02))); put(new THREE.ExtrudeGeometry(rim, { depth: 0.012, bevelEnabled: false }).translate(0, 0, inward > 0 ? 0.004 : -0.016).applyMatrix4(to), hem);
      const g = new THREE.ShapeGeometry(new THREE.Shape(q)); g.computeBoundingBox(); const b = g.boundingBox, uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); pane(g.applyMatrix4(to), 0, 0, 0);
    }
    put(new THREE.ShapeGeometry(s).applyMatrix4(to), m);
  };
  // A window in a wall that faces along z, or along x when turned. `bars` splits it.
  const frame = (m, x, y, z, w, h, ry, bars = 'cross') => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, b, gw, gh, d = 0.03) => put(box(gw, gh, d), m, x + a * c, y + b, z - a * s, 0, ry);
    // The frame laps a little into the opening. Flush with it, the two woods flicker.
    at(0, h / 2 + 0.025, w + 0.14, 0.06, 0.12); at(0, -h / 2 - 0.03, w + 0.18, 0.05, 0.18); at(-w / 2 - 0.025, 0, 0.06, h, 0.12); at(w / 2 + 0.025, 0, 0.06, h, 0.12);
    if (bars !== 'none') at(0, 0, 0.022, h); if (bars === 'cross') at(0, 0, w, 0.022); if (bars === 'six') { at(-w / 3, 0, 0.018, h); at(w / 3, 0, 0.018, h); at(0, 0, w, 0.018); }
    pane(new THREE.PlaneGeometry(w, h), x, y, z, ry);
  };
  const T = 0.07, tall = R.top - R.floor, W = R.x1 - R.x0, D = R.z1 - R.z0;
  // Wall, roof, floor, door and windows of a house with hard sides.
  // front: [x, sill, width, height]. left, right: [z, sill, width, height], both by their middle.
  const shell = ({ wall, roof, floor, trim, front, left, right, bars, door = '#9c3428', beams = [], beam = wall, scale = 1.1, hole = 'square', rim = trim }) => {
    const side = (len, holes, place) => {
      const s = new THREE.Shape([[0, 0], [len, 0], [len, tall + 0.1], [0, tall + 0.1]].map(P2)); for (const [u, v, w, h] of holes) s.holes.push(new THREE.Path([[u, v], [u, v + h], [u + w, v + h], [u + w, v]].map(P2)));
      const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / scale, uv.getY(i) / scale); place(g);
    };
    side(W, front ? [[front[0] - front[2] / 2 - R.x0, front[1], front[2], front[3]]] : [], g => put(g, wall, R.x0, R.floor, R.z0 - T)); if (front) frame(trim, front[0], R.floor + front[1] + front[3] / 2, R.z0, front[2], front[3], 0, bars);
    for (const [x, q] of [[R.x0, left], [R.x1, right]]) { side(D, q ? [[q[0] - q[2] / 2 - R.z0, q[1], q[2], q[3]]] : [], g => put(g, wall, x < 0 ? x : x + T, R.floor, R.z0, 0, -Math.PI / 2)); if (q) frame(trim, x, R.floor + q[1] + q[3] / 2, q[0], q[2], q[3], Math.PI / 2, bars); }
    put(box(W, tall, T), wall, 0, (R.top + R.floor) / 2, R.z1 + T / 2); put(box(W + 0.2, 0.06, D + 0.2), roof, 0, R.top + 0.03, (R.z0 + R.z1) / 2); for (const z of beams) put(box(W, 0.1, 0.07), beam, 0, R.top - 0.05, z);
    for (const x of [R.x0 - 0.07, R.x1 + 0.07]) for (const z of [R.z0 - 0.07, R.z1 + 0.07]) put(box(0.12, tall + 0.1, 0.12), solid('#6b5a44'), x, (R.top + R.floor) / 2, z);      // corner posts keep the sun out
    put(box(0.82, Math.min(1.74, tall - 0.12), 0.05), door, 0.5, R.floor + Math.min(1.74, tall - 0.12) / 2 + 0.02, R.z1 - 0.03); put(new THREE.SphereGeometry(0.03, 12, 10), '#98a2a8', 0.2, 1.0, R.z1 - 0.08);
    // The floor stops short of the ice, and leaves an opening to fish through.
    const f = new THREE.Shape([[R.x0, -R.z1], [R.x1, -R.z1], [R.x1, -R.z0], [R.x0, -R.z0]].map(P2)); f.holes.push(hole === 'round' ? new THREE.Path().absarc(0, 1.62, 0.4, 0, Math.PI * 2, true) : new THREE.Path([[-0.5, 1.2], [-0.5, 2.04], [0.5, 2.04], [0.5, 1.2]].map(P2))); f.holes.push(new THREE.Path().absarc(SECOND.x, -SECOND.z, 0.2, 0, Math.PI * 2, true));
    const g = new THREE.ExtrudeGeometry(f, { depth: T, bevelEnabled: false, curveSegments: 28 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.3, uv.getY(i) / 1.3); put(g, floor, 0, R.floor - T, 0, -Math.PI / 2);
    if (hole === 'round') put(new THREE.TorusGeometry(0.41, 0.022, 8, 48).rotateX(Math.PI / 2), rim, 0, R.floor + 0.006, -1.62); else for (const [x, z, w, d] of [[0, -1.185, 1.1, 0.05], [0, -2.055, 1.1, 0.05], [-0.52, -1.62, 0.05, 0.9], [0.52, -1.62, 0.05, 0.9]]) put(box(w, 0.035, d), rim, x, R.floor + 0.012, z);
    put(new THREE.TorusGeometry(0.205, 0.014, 8, 36).rotateX(Math.PI / 2), rim, SECOND.x, R.floor + 0.004, SECOND.z);
  };
  // The part of a heater that glows. Its light and its halo follow it.
  let fire = null; const embers = (w, h, x, y, z, ry = 0, wood = false) => { fire = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: emberTexture(wood) }), x, y, z, ry); return fire; };
  // A painted picture, sign or cloth, drawn on a small canvas.
  const picture = (w, h, px, x, y, z, ry, draw, rx = 0) => { const [cv, g] = canvas(px, Math.round(px * h / w)); draw(g, cv.width, cv.height); return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: texture(cv) }), x, y, z, ry, rx); };
  return { R, W, D, V, box, cyl, canvas, texture, boards, put, solid, skin, mesh, pole, sheet, frame, shell, embers, picture, pane, bake: (to = group) => bake(to), get fire() { return fire; }, group };
}

export function makeShanty() {
  const root = new THREE.Group(); root.visible = false; const cover = new THREE.Group(); root.add(cover); cover.position.set(SECOND.x, 0, SECOND.z);
  const glass = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  let style = 'rental', built = null, house = null, info = null, light = null, best = null, up = {}, hung = null;

  // The trophy: the best fish in your journal hangs over the window. In a tent it is a snapshot.
  const plaque = new THREE.Mesh(box(0.72, 0.2, 0.025), new THREE.MeshLambertMaterial()); plaque.renderOrder = -19;
  const mount = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.33), new THREE.MeshLambertMaterial({ transparent: true, alphaTest: 0.3 })), trophy = new THREE.Group(); mount.position.z = 0.025; trophy.add(plaque, mount); trophy.visible = false; root.add(trophy);
  const lamp = new THREE.PointLight('#ffd09a', 0, 8, 1.25), heat = new THREE.PointLight('#ff7a30', 0, 3.6, 1.7), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ff6a20', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4 })); root.add(lamp, heat, halo);

  const clear = g => { g.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material !== glass) { o.material.map?.dispose(); o.material.dispose(); } }); g.clear(); };
  function build() {
    const key = `${style} ${!!up.wall} ${!!up.lights}`; decorate(); if (built === key) return; built = key; if (house) { clear(house); house.removeFromParent(); } clear(cover); house = new THREE.Group(); root.add(house); glass.map ??= frostPane();
    const H = HOUSES[style], b = toolbox(house, H.room, glass); b.bare = !!up.wall; b.strung = !!up.lights; info = H.build(b); b.bake(); info.cover?.(); b.bake(cover); info.fire = b.fire;
    const f = b.fire, out = V(Math.sin(f.rotation.y), 0, Math.cos(f.rotation.y)); heat.position.copy(f.position).addScaledVector(out, 0.4).add(V(0, 0.07, 0)); halo.position.copy(f.position).addScaledVector(out, 0.08); halo.scale.setScalar(info.halo ?? 1.05);
    lamp.position.set(...info.lamp); lamp.color.set(info.lampColor ?? '#ffd09a'); const [x, y, z, k = 1, rx = 0] = info.trophy; trophy.position.set(x, y, z); trophy.scale.setScalar(k); trophy.rotation.x = rx; plaque.material.color.set(info.board ?? '#5b3820'); plaque.scale.y = info.photo ? 1.7 : 1;
    if (light) tune();
  }
  // Hang what you bought. It is made again only when it changes or you move to another lake.
  function decorate() { const key = style + JSON.stringify(up); if (hung?.key === key) return; if (hung) takeDown(hung.root); hung = { key, root: hangUp(up, ROOM[style]) }; root.add(hung.root); }
  let warm = 1;
  const tune = () => { const { id } = light; warm = { morning: 1.5, day: 1.0, night: 2.6 }[id] * (info?.bright ?? 1); glass.color.set(id === 'night' ? '#3d5470' : id === 'morning' ? '#ffd9c0' : '#ffffff'); glass.opacity = id === 'night' ? 0.5 : 0.85; info?.apply?.(id); };
  return {
    root, cover, get room() { return HOUSES[style].room; }, get inside() { return root.visible; },
    // Pick the house. It is built when someone is inside to see it.
    setStyle(id) { style = id; if (root.visible) build(); },
    // up: what is in each place, from the save
    decorate(now) { up = { ...now }; if (root.visible) build(); },
    show(on) { if (on) build(); root.visible = on; },
    apply(T, id) { light = { T, id }; tune(); },
    hang(id) { if (id === best) return; best = id; trophy.visible = !!id; if (!id) return; mount.material.map?.dispose(); mount.material.map = texture(fishCanvas(id)); mount.material.needsUpdate = true; },
    update(t) { const f = 0.9 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 17); heat.intensity = 1.05 * f; info.fire.material.color.setScalar(0.85 + 0.5 * f); halo.material.opacity = 0.34 * f; lamp.intensity = warm * (0.98 + 0.02 * Math.sin(t * 3)); }
  };
}
