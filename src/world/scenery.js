import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WIND, atmo, sky, snowy, SKY_GLSL } from './atmo.js';
import { makeRng } from '../sim/rng.js';
import { snowHeight } from './ground.js';
import { riceTuft } from './shores.js';
import { buildChart, sights } from './chartshore.js';
import { MARKS } from './marks.js';
import { buildDuluth } from './duluth.js';
import { bulbMat, gabled, hangShore, makeStrings, round, shineStrings } from './festive.js';
import { bootprints, makeMist, makeShade, makeTrail, rockGeometry, stakeGeometry, tapeColor } from './trace.js';


const uTree = { value: new THREE.Color('#fff') };
function backdropMat(map, repeat = 1, thick = 1) {      // thick: how much of the haze reaches it
  if (repeat > 1) { map.wrapS = THREE.RepeatWrapping; }
  return new THREE.ShaderMaterial({
    uniforms: { ...sky, uMap: { value: map }, uTree, uRep: { value: repeat }, uThick: { value: thick } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv;varying vec3 vWp;uniform float uRep;void main(){vUv=vec2(uv.x*uRep,uv.y);vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vUv;varying vec3 vWp;uniform sampler2D uMap;uniform vec3 uTree;uniform float uThick,uVeil;\n${SKY_GLSL}
      void main(){vec4 t=texture2D(uMap,vUv);if(t.a<.02)discard;
      vec3 c=t.rgb*uTree*(1.+.55*smoothstep(.3,.75,min(t.r,min(t.g,t.b))));gl_FragColor=vec4(mix(c,haze(c,vWp),mix(uThick,1.,uVeil)),t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`
  });
}

// kind: 'log', 'ply', 'fine', 'old', or plain boards
function sidingTexture(color, trim, seed, kind) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d'), rng = makeRng(seed);
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  if (kind === 'log') for (let y = 0; y < 256; y += 32) { const q = g.createLinearGradient(0, y, 0, y + 32); q.addColorStop(0, 'rgba(255,225,180,.28)'); q.addColorStop(0.3, 'rgba(255,225,180,.12)'); q.addColorStop(0.85, 'rgba(20,8,0,.55)'); q.addColorStop(0.87, 'rgba(214,200,168,.95)'); q.addColorStop(1, 'rgba(214,200,168,.95)'); g.fillStyle = q; g.fillRect(0, y, 256, 32); }
  else if (kind === 'ply') { for (let i = 0; i < 40; i++) { const y = rng.next() * 256; g.strokeStyle = 'rgba(90,50,18,.16)'; g.lineWidth = rng.range(1, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(90, y + 14, 170, y - 14, 256, y); g.stroke(); } g.fillStyle = 'rgba(40,22,8,.7)'; g.fillRect(127, 0, 3, 256); g.fillRect(0, 118, 256, 3); g.fillStyle = 'rgba(40,42,46,.85)'; g.fillRect(150, 18, 70, 44); }
  else for (let y = 0; y < 256; y += 16) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y, 256, 2); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y + 2, 256, 3); }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rng.chance(0.5) ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(rng.next() * 256, (rng.next() * 16 | 0) * 16, rng.range(20, 90), 16); }
  if (kind === 'old') { for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,130,100,${rng.range(0.15, 0.45)})`; g.fillRect(rng.next() * 256, (rng.next() * 16 | 0) * 16 + 3, rng.range(6, 40), rng.range(3, 12)); } }
  const q = g.createLinearGradient(0, 200, 0, 256); q.addColorStop(0, 'rgba(235,242,250,0)'); q.addColorStop(1, 'rgba(235,242,250,.85)'); g.fillStyle = q; g.fillRect(0, 200, 256, 56);
  g.fillStyle = trim; g.fillRect(0, 0, 9, 256); g.fillRect(247, 0, 9, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function glowTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.42)'); q.addColorStop(0.6, 'rgba(255,255,255,.09)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv);
}

const EYE = 1.1;
// Many small painted parts, folded into one mesh. Good for a crowd seen from a distance.
export function kit() {
  const parts = [], glass = [], m = new THREE.Matrix4(), c = new THREE.Color(), size = new THREE.Vector3();
  return {
    // `far` is for buildings a long way off. The screen's depth is too coarse there to tell a window from its wall, so
    // the two trade places as you move. Windows and thin trim slide toward your eye, which moves nothing in the picture.
    at: new THREE.Matrix4(), far: false,
    add(geo, color, x, y, z, ry = 0, rx = 0, rz = 0) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); g.clearGroups(); g.applyMatrix4(m.makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z).premultiply(this.at));
      if (this.far) { geo.computeBoundingBox(); if (!color || geo.boundingBox.getSize(size).z < 0.32) g.translate(0, -EYE, 0).scale(0.997, 0.997, 0.997).translate(0, EYE, 0); }
      if (!color) { glass.push(g); return; } c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
    },
    build(group, winMat) { if (!parts.length) return; group.add(new THREE.Mesh(mergeGeometries(parts), atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })))); if (glass.length) group.add(new THREE.Mesh(mergeGeometries(glass), winMat)); }
  };
}
// Hundreds of far-off boxes in one mesh, without building a geometry for each. A color of null
// makes a lit window. The boxes have no bottoms.
function blocks() {
  const wall = { p: [], n: [], c: [] }, glass = { p: [], n: [] }, c = new THREE.Color(), FACES = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]];
  return {
    add(color, x, y, z, w, h, d, ry) {
      const to = color ? wall : glass, C = Math.cos(ry), S = Math.sin(ry); if (color) c.set(color);
      for (const [nx, ny, nz] of FACES) {
        const u = ny ? [1, 0, 0] : [nz, 0, -nx], v = ny ? [0, 0, -1] : [0, 1, 0];
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          const px = (nx + u[0] * a + v[0] * b) * w / 2, py = (ny + u[1] * a + v[1] * b) * h / 2, pz = (nz + u[2] * a + v[2] * b) * d / 2;
          const q = color ? 1 : 0.999;          // windows a hair nearer your eye, as in kit()
          to.p.push((x + px * C + pz * S) * q, EYE + (y + py - EYE) * q, (z - px * S + pz * C) * q); to.n.push(nx * C + nz * S, ny, nz * C - nx * S); if (color) to.c.push(c.r, c.g, c.b);
        }
      }
    },
    build(group, winMat) {
      for (const [o, mat] of [[wall, () => atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }))], [glass, () => winMat]]) { if (!o.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); if (o.c) g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); group.add(new THREE.Mesh(g, mat())); }
    }
  };
}
export const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
// The pointed front of a trailer.
const nose = (h, k = 1) => { const s = new THREE.Shape([new THREE.Vector2(-1.2 * k, 0), new THREE.Vector2(1.2 * k, 0), new THREE.Vector2(0.35, -0.95 * k), new THREE.Vector2(-0.35, -0.95 * k)].reverse()); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0); };

// Fold a group's solid meshes into one mesh per material. Fewer draws, same picture.
export function fold(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.material.transparent) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } });
  for (const [mat, list] of by) {
    const m = new THREE.Mesh(mergeGeometries(list.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.clearGroups(); return q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); })), mat);
    m.castShadow = list.some(o => o.castShadow); m.receiveShadow = list.some(o => o.receiveShadow); list.forEach(o => o.removeFromParent()); g.add(m);
  }
}

const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// A picture of lights, laid over a painted shore and only bright after dark.
const overlay = (group, lit) => (geo, cv, from) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0 })); m.position.copy(from.position); m.rotation.copy(from.rotation); m.renderOrder = from.renderOrder + 0.0005; lit.push(m); group.add(m); return m; };

// The painted shore all the way round a lake. It is made once for each lake, and every
// spot stands in its own place inside it.
function makeShore(look, glowTex) {
  const group = new THREE.Group(), rng = makeRng(31), lit = [], beacons = [], lights = overlay(group, lit), strings = makeStrings(12), close = makeStrings(25), M = new THREE.Matrix4(); let rim = () => Infinity;
  let steam = null, sea = null;
  if (look.shore === 'duluth') superior(); else rim = buildChart(look, { group, tex, backdropMat, lights, wires: (lc, at, by) => { for (const w of lc.wires ?? []) { const q = w.map(at); (by ? close : strings).hang(M, [q], Math.max(0.5, q[0][3] * 0.0075)); } } });
  function superior() {
    const addGlow = (to, x, y, z, size, color) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); m.position.set(x, y, z); m.scale.setScalar(size); m.renderOrder = -7.95; beacons.push(m); to.add(m); return m; };
    const canal = buildDuluth(look.spot, { group, tex, backdropMat, lights, atmo, addGlow, wires: (lc, m) => hangShore(strings, lc, m) }); if (canal) fold(canal); if (!look.sea) return;
    // Open water, where the ice ends: [bearing of the middle, half its width, how near it comes]. Its edge is ragged and full of floes.
    const [mid, half, near] = look.sea, wide = THREE.MathUtils.degToRad(half);
    const p = [], ix = [], N = 220; for (let i = 0; i <= N; i++) { const az = (i / N * 2 - 1) * wide, e = Math.min(1, Math.min(i, N - i) / 26), r = near + (850 - near) * (1 - e) ** 2 + 5 * Math.sin(i * 0.31) + 3 * Math.sin(i * 0.93) + rng.range(-1, 2); p.push(Math.sin(az) * r, 0.34, -Math.cos(az) * r, Math.sin(az) * 1480, 0.34, -Math.cos(az) * 1480); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); sea = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); group.add(sea);
    // Sea smoke: the lake is warmer than the air, so it steams.
    const sm = document.createElement('canvas'); sm.width = 1024; sm.height = 64; const q = sm.getContext('2d'); for (let i = 0; i < 260; i++) { const x = rng.range(20, 1004), h = rng.range(14, 58), w = rng.range(5, 18), k = q.createLinearGradient(0, 64, 0, 64 - h); k.addColorStop(0, 'rgba(255,255,255,.3)'); k.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = k; q.beginPath(); q.ellipse(x, 64, w, h, rng.range(-0.2, 0.2), 0, 7); q.fill(); }
    steam = new THREE.Mesh(new THREE.CylinderGeometry(near + 210, near + 210, 13, 64, 1, true, Math.PI - wide * 1.05, wide * 2.1), new THREE.MeshBasicMaterial({ map: tex(sm), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.8 })); steam.material.map.wrapS = THREE.RepeatWrapping; steam.material.map.repeat.x = 3; steam.position.y = 6.2; { const k = steam.geometry.attributes; for (let i = 0; i < k.position.count; i++) { const u = k.uv.getX(i); if (k.position.getY(i) > 0) k.position.setY(i, -6.5 + 13 * Math.min(1, u * 6, (1 - u) * 6)); } }     /* it thins out at both ends */ steam.renderOrder = -7; group.add(steam); sea.rotation.y = steam.rotation.y = -THREE.MathUtils.degToRad(mid);
  }
  const festive = [strings.build(0.3, { order: -8.99 }), close.build(0.4, { order: -7.99 })]; group.add(...festive);
  return {
    group, festive, rim, spot: look.spot, lake: look.lake,          // `rim` is how near the shore is on a true bearing
    turn(view) { group.rotation.y = view; },
    apply(T) {
      light(lit, T); for (const m of beacons) { m.material.opacity = m.userData.night ? T.lantern * (0.3 + 0.6 * T.veil) : (T.lantern ? 0.9 : T.windows > 0.3 ? 0.4 : 0) * (1 - T.veil * 0.75); m.visible = m.material.opacity > 0; }
      if (sea) sea.material.color.set(T.mid).multiplyScalar(T.lantern ? 0.35 : 0.42).lerp(new THREE.Color('#0b2c40'), 0.55); if (steam) steam.material.color.set(T.horizon).lerp(new THREE.Color('#fff'), T.lantern ? 0.05 : 0.6);
    },
    update(t) { if (steam) steam.material.map.offset.x = t * 0.004; }
  };
}
const light = (lit, T) => { for (const m of lit) { m.material.opacity = (T.lantern ? 1 : T.windows > 0.3 && !m.userData.night ? 0.35 : 0) * (1 - T.veil * 0.9); m.visible = m.material.opacity > 0 ; } };

// What stands around one spot: islands, near shores, landmarks, neighbors, and what sticks
// out of the ice. `look` is the lake's own look with the spot's `scene` laid over it. Bearings
// are in degrees from straight ahead, to the right.
function makePlace(look, glowTex, snowMat, dark, rim, view) {
  const group = new THREE.Group(), rng = makeRng(31), glows = [], smokes = [], lit = [], cloths = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = (x, y, z) => new THREE.Vector3(x, y, z), lights = overlay(group, lit), rad = THREE.MathUtils.degToRad, solid = [], shade = makeShade(), trim = kit(), strings = makeStrings(24 + (look.folk ?? []).reduce((a, v, i) => a + Math.round(Math.abs(v) * 10) * (i + 1), 0)), blocksLit = makeStrings(26);
  if (look.rice || look.reeds) {
    const t = tex(riceTuft()), geo = mergeGeometries([0, 1.05, 2.1].map(a => { const q = new THREE.PlaneGeometry(1.05, 1.3).translate(0, 0.62, 0).rotateY(a), k = q.attributes.normal; for (let i = 0; i < k.count; i++) k.setXYZ(i, 0, 1, 0); return q; })), far = look.reeds && [look.reeds].flat()[1] > 45, n = far ? 420 : look.reeds ? 170 : 300, m = new THREE.InstancedMesh(geo, atmo(new THREE.MeshLambertMaterial({ map: t, color: '#ffe6c0', alphaToCoverage: true, side: THREE.DoubleSide, forceSinglePass: true }), sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('void main() {', 'uniform vec3 uTree;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uTree*.5;\n#include <opaque_fragment>'); sh.uniforms.uTree = uTree; }), n);
    const [side, away] = [look.reeds].flat().length > 1 ? look.reeds : [-90, 34], [near, lane] = [look.rice].flat().length > 1 ? look.rice : [7.5, 0];
    for (let i = 0; i < n; i++) {
      const bed = i % 6, a = bed * 1.05 + 0.42 + rng.normal() * 0.2, d = near + (bed * 7 % 11) * 1.4 + Math.abs(rng.normal()) * 15, q = i / n * 2 - 1, along = q * 62 + rng.normal() * 1.6, out = away - 13 * Math.sin(q * 5) + rng.normal() * 1.1, b = rad(side);
      let x = look.reeds ? Math.sin(b) * out + Math.cos(b) * along : Math.sin(a) * d, z = look.reeds ? -Math.cos(b) * out + Math.sin(b) * along : -Math.cos(a) * d; if (lane) x += Math.sign(x || 1) * lane; if (Math.hypot(x, z) < 6.5) { x *= 2.2; z *= 2.2; }
      const s = rng.range(0.6, 1.15) * (far ? 1.7 : 1);          // cattails along a shore stand taller than a man
      M.compose(V(x, snowHeight(x, z) - 0.05, z), Q.setFromEuler(E.set(0, rng.range(0, 6), 0)), V(s, s * rng.range(0.7, 1.1), s)); m.setMatrixAt(i, M); }
    m.frustumCulled = false; group.add(m);
  }

  if (look.rocks) {             // granite that breaks the ice, each with its own cap of snow
    const n = 64, stone = new THREE.InstancedMesh(rockGeometry(), snowy(new THREE.MeshStandardMaterial({ color: '#77727a', roughness: 0.95, flatShading: true })), n);
    const lone = Array.isArray(look.rocks);        // one pile, at [bearing, distance]
    for (let i = 0; i < n; i++) { const pile = i % 8, a = lone ? rad(look.rocks[0]) + rng.normal() * 3.6 / look.rocks[1] : pile * 0.785 + 0.33 + rng.normal() * 0.09, d = lone ? look.rocks[1] + rng.normal() * 2.4 : 38 + (pile * 5 % 8) * 4 + rng.normal() * 2.4, x = Math.sin(a) * d, z = -Math.cos(a) * d, s = rng.range(0.35, lone ? 1.9 : 1.5), y = snowHeight(x, z); if (s > 0.8) solid.push({ x, z }); M.compose(V(x, y + s * 0.12, z), Q.setFromEuler(E.set(rng.range(-0.3, 0.3), rng.range(0, 6), rng.range(-0.3, 0.3))), V(s * (lone ? 1.05 : 1.3), s * (lone ? 1.15 : 0.75), s)); stone.setMatrixAt(i, M); if (s > 0.6 && i % 3 === 0) shade.add(x, z, 0, s * 1.5, s * 1.4, s * 0.8); }
    group.add(stone);
  }

  if (look.trees) {             // dead trees that still stand where the water rose: [bearing, distance], or true for all around
    const limb = (y, a, len, up) => new THREE.CylinderGeometry(0.014, 0.06, len, 5).translate(0, len / 2, 0).rotateZ(-up).rotateY(a).translate(0, y, 0), snag = k => mergeGeometries([new THREE.CylinderGeometry(0.05, 0.17, 1, 7).translate(0, 0.5, 0).scale(1, 6.2, 1), ...Array.from({ length: 9 }, (_, i) => limb(1.5 + i * 0.5, i * 2.4 + k, (2.6 - i * 0.2) * (0.35 + 0.65 * Math.abs(Math.sin(i * 3.1 + k * 2))), 1.15 - i * 0.03))]);
    const [side, away] = Array.isArray(look.trees) ? look.trees : [null, 40], bark = snowy(new THREE.MeshStandardMaterial({ color: '#8a8278', roughness: 1, flatShading: true }));
    for (const k of [0, 1]) {
      const n = 15, m = new THREE.InstancedMesh(snag(k), bark, n); for (let i = 0; i < n; i++) {
        const b = side === null ? rng.range(0, 6.28) : rad(side), along = side === null ? 0 : rng.range(-1, 1) * away * 1.15, out = away + Math.abs(rng.normal()) * away * 0.35, x = Math.sin(b) * out + Math.cos(b) * along, z = -Math.cos(b) * out + Math.sin(b) * along, s = rng.range(0.55, 1.25), wide = rng.range(0.8, 1.2);
        M.compose(V(x, snowHeight(x, z) - 0.1, z), Q.setFromEuler(E.set(rng.range(-0.1, 0.1), rng.range(0, 6.28), rng.range(-0.1, 0.1))), V(s * wide, s, s * wide)); m.setMatrixAt(i, M); solid.push({ x, z }); shade.add(x, z, 0, 0.3, 0.3, s * 3); }
      group.add(m);
    }
  }

  if (look.stumps) {            // what the dam drowned: gray stubs in the ice, with snow on top
    const n = 46, wood = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1.15, 1, 7).translate(0, 0.4, 0), atmo(new THREE.MeshStandardMaterial({ color: '#8d867e', roughness: 1, flatShading: true })), n), cap = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 5, 0, 7, 0, 1.5), snowMat, n);
    for (let i = 0; i < n; i++) { const bed = i % 5, a = bed * 1.256 + 0.5 + rng.normal() * 0.13, d = 26 + (bed * 3 % 5) * 6 + rng.normal() * 4, x = Math.sin(a) * d, z = -Math.cos(a) * d, s = rng.range(0.05, 0.13), h = 0.25 + 1.7 * rng.next() ** 1.6, y = snowHeight(x, z); E.set(rng.range(-0.26, 0.26), rng.range(0, 6), rng.range(-0.26, 0.26)); M.compose(V(x, y, z), Q.setFromEuler(E), V(s, h, s)); wood.setMatrixAt(i, M); M.compose(V(0, h * 0.88, 0).applyQuaternion(Q).add(V(x, y, z)), Q, V(s * 0.66, s * 0.4, s * 0.66)); cap.setMatrixAt(i, M); }
    group.add(wood, cap);
  }

  // Pressure ridge: slabs shoved up along a crooked line. Superior shoves harder.
  if (look.ridge) {
  const big = look.ridge, turn = rad(look.ridgeAt ?? 0), c = Math.cos(turn), n = Math.sin(turn);
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), snowy(new THREE.MeshStandardMaterial({ color: '#9fc4d8', roughness: 0.35 })), 260);
  for (let i = 0; i < 260; i++) {
    const u = i / 260, x = -140 + u * 300 + rng.range(-1, 1), z = (big > 1 ? -40 : -74) - 16 * Math.sin(u * 5.2) + 5 * Math.sin(u * 23) + rng.normal() * 1.1;
    const s = big * rng.range(0.4, 1) * (0.6 + 0.9 * Math.max(0, Math.sin(u * 17 + 1)));
    M.compose(V(x * c - z * n, s * 0.22, x * n + z * c), Q.setFromEuler(E.set(rng.range(-0.9, 0.9), rng.range(0, 3), rng.range(-0.9, 0.9))), V(s * 2.1, s * 0.34, s * 1.5)); slabs.setMatrixAt(i, M);
  }
  group.add(slabs);
  }

  const winMat = new THREE.MeshBasicMaterial({ color: '#ffb35c' });
  // The neighbors. `folk` is [how many of them came, how far they spread, bearing they moved to,
  // mirrored]. The first house always stays, because its lamp lights the snow.
  const [share, spread, moved, mirror] = look.folk ?? [1, 1, 0, 0], fc = Math.cos(rad(moved)), fs = Math.sin(rad(moved)), roadX = z => 16 + (z + 10) * -0.32 + 3 * Math.sin(z * 0.03), wild = share < 1 || spread !== 1 || mirror; let first = true;
  const lay = (x, z, rot, keep) => {
    const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; if (!first && !keep && h - Math.floor(h) > share) return null; if (!keep) first = false;
    if (mirror) { x = -x; rot = -rot; } x *= spread; z *= spread; if (wild && look.road && !keep && Math.abs(x - roadX(z)) < 4.6) x += 9 * (x > roadX(z) ? 1 : -1);
    const X = x * fc - z * fs, Z = x * fs + z * fc; if (!keep && Math.hypot(X, Z) > rim(Math.atan2(X, -Z) + view) - 9) return null;          // nobody fishes in the woods
    return [X, Z, rot - rad(moved)];
  };

  // A house or a tent goes up until the spot has as many as it can hold. `homes` in lakes.js says how many.
  // Trucks and sleds park by a home, so nobody leaves one out alone.
  let most = look.homes ?? Infinity; const lived = [], people = [];
  // The view you start with belongs to the lake and the sky. What would stand in it goes around you to one side, as far out
  // as it was, and turned the same way to you. Near ones go far enough that you have to look for them. `ahead` leaves them.
  const swing = ([x, z, r], a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a), r - a], turned = v => Math.atan2(Math.sin(v), Math.cos(v));
  const lane = rad(look.roadAt ?? moved), onRoad = (x, z) => { if (!look.road) return false; const X = x * Math.cos(lane) + z * Math.sin(lane), Z = z * Math.cos(lane) - x * Math.sin(lane); return Z < 44 && Math.abs(X - roadX(Z)) < 5; };
  const open = ([x, z]) => Math.hypot(x, z) < rim(Math.atan2(x, -z) + view) - 9 && !onRoad(x, z) && lived.every(h => Math.hypot(h.at[0] - x, h.at[1] - z) > 7.5) && solid.every(o => Math.hypot(o.x - x, o.z - z) > 4) && people.every(o => Math.hypot(o.x - x, o.z - z) > 3.5);
  const aside = at => {
    const b = Math.atan2(at[0], -at[1]), d = Math.hypot(at[0], at[1]), side = b < 0 ? -1 : 1, clear = rad(d < 40 ? 62 : 42); if (look.ahead || (Math.abs(b) >= clear && lived.every(h => !h.by || Math.hypot(h.at[0] - at[0], h.at[1] - at[1]) > 7.5))) return 0;
    for (let k = 0; k < 14; k++) for (const s of [side, -side]) { const to = s * (Math.max(clear, Math.abs(b)) + rad(k * 7)), by = turned(to - b); if (Math.abs(to) < 3 && open(swing(at, by))) return by; }
    return null;
  };
  const settle = (x, z, rot) => { if (lived.length >= most) return null; const was = lay(x, z, rot), by = was && aside(was); if (!was || by === null) return null; const at = by ? swing(was, by) : was; lived.push({ was, at, by }); return at; };
  // Whoever stands by a house goes with it
  const beside = (at, reach) => { let best = null, near = reach * Math.max(1, spread); for (const h of lived) { const d = Math.hypot(h.was[0] - at[0], h.was[1] - at[1]); if (d < near) { near = d; best = h; } } return best; };
  const park = (x, z, rot) => { const at = lay(x, z, rot, true), out = lay(x, z, rot), h = out && beside(at, 9); return h ? swing(out, h.by) : null; };
  const stand = (x, z, rot) => { const at = lay(x, z, rot), h = at && beside(at, 6), to = h ? swing(at, h.by) : at; return to && lived.some(o => Math.hypot(o.at[0] - to[0], o.at[1] - to[1]) < 2.8) ? null : to; };

  // Warm light spilling out on the snow after dark.
  function glow(h, size, halo, y) {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: '#ff9a3c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    pool.position.y = 0.2; h.add(pool);
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9c45', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); ring.scale.setScalar(halo); ring.position.y = y; h.add(ring);
    glows.push({ pool, halo: ring });
  }
  const set = (h, x, z, rot, scale) => { h.position.set(x, snowHeight(x, z) - 0.14, z); h.rotation.y = rot; h.scale.setScalar(scale); h.userData.house = true; group.add(h); };

  function house(x, z, rot, color, trimC, seed, kind, scale = 1) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const h = new THREE.Group(), W = 2.5, D = 3.9, H = 2.05;
    const side = atmo(new THREE.MeshStandardMaterial({ map: sidingTexture(color, trimC, seed, kind), roughness: 0.8 }));
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), side); body.position.y = H / 2 + 0.16; h.add(body);
    const gable = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, 0.62)]);
    const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: D, bevelEnabled: false }), atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.8 }))); gm.position.set(0, H + 0.16, -D / 2); h.add(gm);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.11, D + 0.4), dark); r.position.set(s * 0.66, H + 0.45, 0); r.rotation.z = -s * 0.46; h.add(r);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.15, D + 0.3), snowMat); sn.position.set(s * 0.67, H + 0.56, 0); sn.rotation.z = -s * 0.46; h.add(sn);
      const sk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, D + 0.8), dark); sk.position.set(s * 0.95, 0.08, 0); h.add(sk);
    }
    const trimM = atmo(new THREE.MeshStandardMaterial({ color: trimC, roughness: 0.7 }));
    const win = (px, py, pz, w, hh, ry) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, hh + 0.14, 0.05), trimM), p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), winMat);
      const g = new THREE.Group(); p.position.z = 0.055; g.add(f, p);          // depth is coarse far off: closer than this, the pane and its frame flicker
      for (const [a, b] of [[0.045, hh], [w, 0.045]]) { const b1 = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.02), trimM); b1.position.z = 0.1; g.add(b1); }
      g.position.set(px, py, pz); g.rotation.y = ry; h.add(g);
    };
    win(W / 2 + 0.01, 1.4, -0.7, 0.75, 0.6, Math.PI / 2); win(-W / 2 - 0.01, 1.4, -0.7, 0.75, 0.6, -Math.PI / 2); win(W / 2 + 0.01, 1.4, 0.8, 0.75, 0.6, Math.PI / 2); win(-W / 2 - 0.01, 1.4, 0.8, 0.75, 0.6, -Math.PI / 2); win(0.62, 1.45, D / 2 + 0.01, 0.6, 0.6, 0);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.72, 0.06), trimM); door.position.set(-0.5, 1.04, D / 2 + 0.02); h.add(door);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.1, 10), dark); pipe.position.set(0.55, H + 1.0, -0.9); h.add(pipe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 10), dark); cap.position.set(0.55, H + 1.62, -0.9); h.add(cap);
    const bank = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, 7, 0, 1.6), snowMat); bank.scale.set(W * 0.86, 0.34, D * 0.72); bank.position.y = 0.06; h.add(bank);
    glow(h, 13, 6.5, 1.5); set(h, x, z, rot, scale);
    fold(h); shade.add(x, z, rot, W * scale, (D + 0.4) * scale, H * scale, (H + 0.7) * scale);
    // What makes a box look lived in: a door you could open, ice on the eaves, snow on the sills
    h.updateMatrix(); trim.at.copy(h.matrix); strings.hang(h.matrix, gabled(1.38, H + 0.1, H + 0.76, -D / 2 - 0.2, D / 2 + 0.24)); const d = D / 2, deep = `#${new THREE.Color(trimC).multiplyScalar(0.62).getHexString()}`, r = makeRng(seed + 90), ice = Math.hypot(x, z) > 22 ? 6 : 15;          // far icicles are few and fat. Thinner than a pixel, they blink
    for (const y of [0.66, 1.42]) trim.add(box(0.52, y > 1 ? 0.62 : 0.5, 0.02), deep, -0.5, y, d + 0.075); trim.add(new THREE.SphereGeometry(0.035, 7, 5), '#d0a550', -0.2, 1.02, d + 0.09); trim.add(box(1, 0.1, 0.42), '#7a6248', -0.5, 0.17, d + 0.28); trim.add(box(0.96, 0.05, 0.3), '#e9eff6', -0.5, 0.235, d + 0.33);
    for (const s of [-1, 1]) { for (let i = 0; i < ice; i++) { const l = 0.05 + 0.26 * r.next() ** 2; trim.add(new THREE.ConeGeometry((0.011 + l * 0.05) * 15 / ice, l, 5), '#c4deed', s * 1.35, H + 0.12 - l / 2, -D / 2 + (i + 0.3 + 0.5 * r.next()) * D / ice, 0, Math.PI); } for (const q of [-0.7, 0.8]) trim.add(box(0.1, 0.05, 0.82), '#e9eff6', s * (W / 2 + 0.04), 1.07, q); }
    trim.add(box(0.68, 0.05, 0.1), '#e9eff6', 0.62, 1.12, d + 0.05); if (seed % 2) { trim.add(new THREE.CapsuleGeometry(0.15, 0.24, 3, 10), '#e6e8e6', 1.0, 0.44, d + 0.3); trim.add(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8), '#8d949b', 1.0, 0.74, d + 0.3); } else trim.add(new THREE.CylinderGeometry(0.17, 0.14, 0.36, 12), '#d9a03a', 0.95, 0.36, d + 0.35);
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0 }));
      h.updateMatrixWorld(); const o = h.localToWorld(V(0.55, H + 1.7, -0.9)); group.add(s); smokes.push({ s, o, k: i / 7 + rng.next() * 0.1, sc: scale });
    }
  }
  // A pop-up tent, the kind you carry out on a sled.
  function tent(x, z, rot, color, seed) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const h = new THREE.Group(), cloth = atmo(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.9, flatShading: true })), black = atmo(new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.9, flatShading: true }));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.66, 1.5, 4, 1).rotateY(Math.PI / 4), cloth); body.position.y = 0.78; h.add(body); shade.add(x, z, rot, 2.2, 2.2, 1.5, 1.95); cloths.push(cloth);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.44, 0.46, 4, 1).rotateY(Math.PI / 4), black); top.position.y = 1.76; h.add(top); const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.67, 1.76, 0.2, 4, 1).rotateY(Math.PI / 4), black); skirt.position.y = 0.1; h.add(skirt);
    for (const [px, pz, ry] of [[0, 1.11, 0], [1.11, 0, Math.PI / 2], [-1.11, 0, -Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), winMat); w.position.set(px * 1.005, 1.05, pz * 1.005); w.rotation.set(0, ry, 0); w.rotateX(-0.11); w.translateZ(0.045); h.add(w); }
    glow(h, 9, 4.6, 1.1); set(h, x, z, rot, 1); fold(h); h.updateMatrix(); strings.hang(h.matrix, [...round(1.05, 1.52, -1.05, 1.05), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [[a * 1.02, 1.56, b * 1.02], [a * 0.26, 2.0, b * 0.26]])], 0.26);
  }
  // A flip-over: a sled with a tent that folds down over the angler, taller at the back.
  function flip(x, z, rot, color, seed) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const h = new THREE.Group(), cloth = atmo(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.9, flatShading: true })), black = atmo(new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.9, flatShading: true }));
    const side = pts => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false }); return g.translate(0, 0, -0.5); }, part = (pts, w, m) => { const o = new THREE.Mesh(side(pts).scale(1, 1, w), m); o.rotation.y = -Math.PI / 2; h.add(o); return o; };
    part([[-1.3, 0], [-1.35, 1.2], [-0.95, 1.8], [0.25, 1.98], [1.3, 1.88], [2.1, 1.45], [2.5, 0]], 2.1, cloth); shade.add(x + Math.sin(rot) * 0.6, z + Math.cos(rot) * 0.6, rot, 2.1, 3.6, 1.8); part([[-0.97, 1.79], [0.25, 1.97], [1.32, 1.86], [1.32, 1.92], [0.25, 2.03], [-1.0, 1.85]], 2.14, black); part([[-1.45, 0.02], [-1.5, 0.42], [-0.4, 0.42], [-0.45, 0.02]], 2.16, black); part([[-1.36, 0], [-1.36, 0.16], [2.52, 0.16], [2.56, 0]], 2.13, black); cloths.push(cloth);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.42), winMat); w.position.set(s * 1.095, 1.1, 1.35); w.rotation.y = s * Math.PI / 2; h.add(w); } { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.42), winMat); w.position.set(0, 1.0, 2.275); w.rotation.x = -0.27; h.add(w); }
    glow(h, 9, 4.6, 1.1); set(h, x, z, rot, 1); fold(h); h.updateMatrix(); strings.hang(h.matrix, [-1, 1].map(s => [[0, 1.84, -1.0], [s * 1.09, 1.84, -1.0], [s * 1.09, 2.0, 0.25], [s * 1.09, 1.9, 1.32], [s * 1.08, 1.47, 2.12], [0, 1.47, 2.14]]), 0.26);
  }
  // A house on wheels, dropped down on the ice. Upper Red Lake grows whole towns of them.
  const mark = (x, z) => { const o = new THREE.Object3D(); o.position.set(x, snowHeight(x, z) - 0.1, z); o.userData.house = true; group.add(o); return o; };
  function wheelhouse(k, x, z, rot, wall, stripe, lamp) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const o = mark(x, z); o.rotation.y = rot; o.updateMatrix(); k.at.copy(o.matrix); shade.add(x, z, rot, 2.4, 5.6, 2.3);
    k.add(box(2.4, 2.05, 5), wall, 0, 1.2, 0); k.add(nose(2.05), wall, 0, 1.2, 2.49); k.add(nose(0.34, 1.01), stripe, 0, 0.72, 2.49); k.add(nose(0.1, 1.02), '#e9eff6', 0, 2.28, 2.49); k.add(box(2.43, 0.34, 5.02), stripe, 0, 0.72, 0); k.add(box(2.42, 0.07, 5.02), stripe, 0, 1.95, 0); k.add(box(2.46, 0.1, 5.1), '#e9eff6', 0, 2.28, 0); k.add(box(0.1, 0.1, 1.5), '#2a2c31', 0, 0.3, 4.1);
    for (const s of [-1, 1]) { k.add(box(0.12, 0.34, 1.5), '#22252a', s * 1.2, 0.3, -0.5); k.add(box(0.02, 0.5, 0.8), null, s * 1.24, 1.5, 1.2); k.add(box(0.02, 0.5, 0.8), null, s * 1.24, 1.5, -1.6); }
    k.add(box(0.03, 1.62, 0.7), '#f4f4f2', 1.215, 1.12, 0); k.add(box(0.8, 0.45, 0.02), null, 0, 1.55, -2.54); k.add(box(3.1, 0.3, 5.8), '#eaf0f7', 0, 0.12, 0); if (lamp) glow(o, 11, 5.4, 1.4); strings.hang(o.matrix, [[[1.27, 2.2, 2.5], [1.27, 2.2, -2.58], [-1.27, 2.2, -2.58], [-1.27, 2.2, 2.5], [-0.38, 2.2, 3.5], [0.38, 2.2, 3.5], [1.27, 2.2, 2.5]]]);
  }
  function truck(k, x, z, rot, color) {
    const at = park(x, z, rot); if (!at) return; [x, z, rot] = at;
    const o = mark(x, z); o.rotation.y = rot; o.updateMatrix(); k.at.copy(o.matrix); shade.add(x, z, rot, 1.9, 5.3, 1.2, 1.8);
    k.add(box(1.9, 0.62, 5.3), color, 0, 0.88, 0); k.add(box(1.76, 0.66, 1.9), color, 0, 1.5, 0.35); k.add(box(1.78, 0.42, 1.55), '#1f2a33', 0, 1.53, 0.35); k.add(box(1.6, 0.42, 1.94), '#1f2a33', 0, 1.53, 0.35); k.add(box(1.8, 0.08, 1.95), '#e9eff6', 0, 1.86, 0.35); k.add(box(1.6, 0.06, 1.75), '#e9eff6', 0, 1.2, -1.6); k.add(box(1.92, 0.16, 0.1), '#8d949b', 0, 0.72, 2.66);
    for (const s of [-1, 1]) for (const q of [-1.6, 1.7]) k.add(new THREE.CylinderGeometry(0.4, 0.4, 0.26, 14), '#17191c', s * 0.86, 0.46, q, 0, 0, Math.PI / 2);
  }
  // A dark house for rent: a plain box with one little window, a number, and tape that shines.
  function shed(k, x, z, rot, color, lamp) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const o = mark(x, z); o.rotation.y = rot; o.updateMatrix(); k.at.copy(o.matrix); shade.add(x, z, rot, 1.9, 2.9, 2.2);
    k.add(box(1.9, 1.95, 2.9), color, 0, 1.2, 0); k.add(box(2.1, 0.08, 3.1), '#2a2c2f', 0, 2.2, 0, 0, 0, 0.07); k.add(box(2.04, 0.12, 3.04), '#e9eff6', 0, 2.29, 0, 0, 0, 0.07); for (const s of [-0.72, 0.72]) k.add(box(0.14, 0.2, 3.5), '#6b5a44', s, 0.12, 0);
    k.add(box(0.72, 1.55, 0.05), '#a8854f', -0.3, 1.06, 1.46); k.add(box(0.34, 0.3, 0.03), '#e8dfc8', 0.62, 1.62, 1.46); k.add(box(0.02, 0.26, 0.42), null, 0.99, 1.5, 0.3); k.add(box(0.02, 0.26, 0.42), null, -0.99, 1.5, 0.3); k.add(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), '#3a3d41', 0.5, 2.55, -0.8);
    for (const s of [-1, 1]) for (const q of [-1.3, 1.3]) k.add(box(0.02, 0.16, 0.16), '#e8762c', s * 0.96, 0.62, q); if (lamp) glow(o, 7, 3.4, 0.7); strings.hang(o.matrix, round(1.08, 2.14, -1.58, 1.58));
  }
  // A homemade portable: canvas over a pine frame, on the sled that brought it.
  function hauled(k, x, z, rot, canvas, patch) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const o = mark(x, z); o.rotation.y = rot; o.updateMatrix(); k.at.copy(o.matrix); shade.add(x, z, rot, 1.9, 2.2, 1.95);
    k.add(box(1.9, 1.7, 2.2), canvas, 0, 1.08, 0); k.add(box(1.94, 0.05, 2.24), '#e9eff6', 0, 1.96, 0); for (const s of [-0.96, 0.96]) { for (const q of [-1.11, 1.11]) k.add(box(0.07, 1.78, 0.07), '#c79a63', s, 1.06, q); k.add(box(0.05, 0.06, 2.2), '#c79a63', s, 1.08, 0); k.add(box(0.1, 0.16, 2.9), '#8a684a', s * 0.72, 0.14, 0.1); k.add(box(0.02, 0.4, 0.56), null, s * 1.04, 1.42, -0.4); }
    k.add(box(0.02, 0.42, 0.5), patch, 0.985, 0.62, 0.55); k.add(box(0.66, 1.4, 0.03), patch, 0.1, 1.0, 1.14); k.add(box(1.0, 0.14, 1.5), '#2b6a8c', 1.9, 0.1, 0.9, 0.4); k.add(new THREE.CylinderGeometry(0.16, 0.14, 0.36, 10), '#dfe2de', 1.8, 0.34, 0.6); glow(o, 9, 4.2, 1.0); strings.hang(o.matrix, round(1.0, 1.9, -1.16, 1.16));
  }
  // A snowmobile, parked where the angler got off.
  function snowmobile(k, x, z, rot, color) {
    const at = park(x, z, rot); if (!at) return; [x, z, rot] = at;
    k.at.makeRotationY(rot).setPosition(x, snowHeight(x, z), z); shade.add(x, z, rot, 0.7, 2.4, 0.8);
    k.add(box(0.44, 0.24, 1.9), '#17191c', 0, 0.2, -0.45); k.add(box(0.36, 0.2, 1.15), '#24272b', 0, 0.55, -0.55); k.add(box(0.62, 0.34, 1.0), color, 0, 0.5, 0.75, 0, 0.16); k.add(box(0.5, 0.2, 0.5), color, 0, 0.72, 0.5, 0, 0.3); k.add(box(0.46, 0.3, 0.03), '#5d7488', 0, 0.96, 0.5, 0, -0.5); k.add(box(0.7, 0.04, 0.04), '#17191c', 0, 0.94, 0.25);
    for (const s of [-0.46, 0.46]) { k.add(box(0.13, 0.04, 1.15), '#17191c', s, 0.05, 0.95); k.add(box(0.3, 0.04, 0.05), '#8d949b', s * 0.6, 0.24, 0.95, 0, 0, s > 0 ? -0.5 : 0.5); }
  }
  // Someone else out here, sitting on a bucket with a short rod.
  function angler(k, x, z, rot, coat, hat) {
    const at = stand(x, z, rot); if (!at) return; [x, z, rot] = at;
    k.at.makeRotationY(rot).setPosition(x, snowHeight(x, z), z); people.push({ x, z });
    k.add(new THREE.CylinderGeometry(0.16, 0.14, 0.36, 10), '#dfe2de', 0, 0.2, 0); k.add(new THREE.CapsuleGeometry(0.2, 0.4, 3, 9), coat, 0, 0.72, 0.03, 0, 0.16); k.add(new THREE.SphereGeometry(0.12, 9, 7), '#c79a80', 0, 1.17, 0.12); k.add(new THREE.SphereGeometry(0.145, 9, 6, 0, 7, 0, 1.7), hat, 0, 1.2, 0.09);
    for (const s of [-1, 1]) { k.add(new THREE.CapsuleGeometry(0.075, 0.34, 2, 7), '#22282f', s * 0.13, 0.4, 0.24, 0, 1.45); k.add(new THREE.CapsuleGeometry(0.065, 0.34, 2, 7), '#22282f', s * 0.14, 0.22, 0.47); k.add(new THREE.CapsuleGeometry(0.06, 0.32, 2, 7), coat, s * 0.2, 0.78, 0.2, 0, 1.0); }
    k.add(box(0.014, 0.014, 0.75), '#c8472b', 0.14, 0.72, 0.68, 0, 0.18); k.add(new THREE.CylinderGeometry(0.24, 0.3, 0.05, 12), '#c4d4e0', 0.14, 0.05, 1.05);
  }
  // A tip-up over its own hole: a cross of lath, and a flag on a spring that stands up when a pike takes the bait.
  function tipup(k, x, z, rot, up) {
    const at = lay(x, z, rot); if (!at) return; [x, z, rot] = at;
    k.at.makeRotationY(rot).setPosition(x, snowHeight(x, z), z); k.add(new THREE.CylinderGeometry(0.2, 0.26, 0.05, 12), '#c4d4e0', 0, 0.04, 0); for (const r of [0, Math.PI / 2]) k.add(box(0.7, 0.03, 0.05), '#b98f5a', 0, 0.09, 0, r); k.add(box(0.04, 0.5, 0.03), '#b98f5a', 0, 0.32, 0);
    if (up) { k.add(box(0.015, 0.6, 0.015), '#3a3d41', 0.02, 0.82, 0); k.add(box(0.24, 0.17, 0.012), '#ff6a1c', 0.14, 1.04, 0); } else { k.add(box(0.5, 0.015, 0.015), '#3a3d41', 0.26, 0.5, 0, 0, 0, -0.35); k.add(box(0.2, 0.15, 0.012), '#ff6a1c', 0.44, 0.38, 0); }
  }
  // A house on skids for rent by the day: white tin, a green roof, and a door at the end.
  function skid(k, x, z, rot, wall, roof, lamp) {
    const at = settle(x, z, rot); if (!at) return; [x, z, rot] = at;
    const o = mark(x, z); o.rotation.y = rot; o.updateMatrix(); k.at.copy(o.matrix); shade.add(x, z, rot, 2.6, 5.4, 2.3, 2.85);
    k.add(box(2.6, 2.1, 5.2), wall, 0, 1.3, 0); for (const s of [-1, 1]) { k.add(box(1.5, 0.07, 5.6), roof, s * 0.68, 2.58, 0, 0, 0, s * -0.38); k.add(box(1.42, 0.12, 5.5), '#e9eff6', s * 0.69, 2.66, 0, 0, 0, s * -0.38); k.add(box(0.18, 0.24, 6), '#5d4a36', s * 0.9, 0.14, 0); for (const q of [-1.5, 0.2, 1.7]) { k.add(box(0.03, 0.62, 0.86), '#f4f4f2', s * 1.305, 1.55, q); k.add(box(0.03, 0.5, 0.74), null, s * 1.345, 1.55, q); } }
    k.add(box(2.5, 0.5, 5.18), wall, 0, 2.45, 0); k.add(box(0.8, 1.65, 0.05), roof, -0.4, 1.12, 2.62); k.add(box(0.5, 0.5, 0.05), null, 0.65, 1.6, 2.63); k.add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), '#3a3d41', 0.6, 3.0, -1.2); if (lamp) glow(o, 12, 6, 1.4); strings.hang(o.matrix, gabled(1.4, 2.27, 2.8, -2.8, 2.84));
  }
  // Blocks of fish houses a long way off, in rows along plowed streets: [bearing, distance, houses].
  function city(list) {
    const b = blocks(), W = ['#e8e8e4', '#c9ced3', '#7c2f28', '#2f4d3d', '#3b5368', '#ece7da', '#a33b2c', '#8a7a5c', '#4d555e', '#d0a23c', '#2c5a7a', '#54585e'], T = ['#2c3e52', '#7c2620', '#8b9299', '#33373b', '#d9dce0'];
    for (const [az, dist, count] of list) {
      const rows = Math.max(3, Math.round(count / 24)), per = Math.ceil(count / rows), a = rad(az), c = Math.cos(a), s = Math.sin(a), put = (u, v) => [c * u + s * v, s * u - c * v];
      for (let i = 0; i < rows; i++) {
        const v = dist + i * 15, len = per * 7.6 * (1 + i * 0.09);
        for (const q of [-1, 1]) { const [x, z] = put(0, v + q * 4.4); b.add('#dfe8f1', x, 0.24, z, len, 0.62, 1.1, -a); }                          // what the plow pushed aside
        for (let j = 0; j < per; j++) {
          if (rng.chance(0.12)) continue; const big = rng.chance(0.4), [x, z] = put((j + 0.5 + rng.range(-0.3, 0.3)) / per * len - len / 2, v + 8 + rng.range(-1.6, 1.6)), ry = -a + rng.normal() * 0.18 + (big ? Math.PI / 2 : 0), w = big ? 2.6 : 2.4, d = big ? rng.range(5, 7) : rng.range(2.8, 4), h = rng.range(2.0, 2.9), wall = W[rng.int(0, W.length - 1)];
          b.add(wall, x, 0.25 + h / 2, z, w, h, d, ry); b.add('#eaf0f7', x, 0.35 + h, z, w + 0.2, 0.2, d + 0.2, ry); if (rng.chance(0.75)) b.add(null, x, 1.5, z, w * 0.36, 0.55, d + 0.24, ry); if (rng.chance(0.7)) b.add(null, x, 1.5, z, w + 0.24, 0.55, d * 0.32, ry); if (!big) b.add('#2a2c31', x, 0.9 + h, z, 0.16, 0.9, 0.16, ry); blocksLit.hang(M.makeRotationY(ry).setPosition(x, 0, z), round(w / 2 + 0.06, h + 0.18, -d / 2 - 0.06, d / 2 + 0.06), 0.5);
          if (rng.chance(0.42)) { const t = T[rng.int(0, T.length - 1)], [p, q] = put((j + 0.5) / per * len - len / 2 + 4.2, v + 6.4), ty = ry + rng.range(-0.3, 0.3); b.add(t, p, 0.85, q, 1.9, 0.75, 5, ty); b.add(t, p, 1.5, q, 1.7, 0.6, 2, ty); b.add('#e9eff6', p, 1.84, q, 1.7, 0.08, 2, ty); }
        }
        for (let j = -1; j <= 1; j++) { const [x, z] = put(j * len * 0.36, v - 4.6); b.add('#5d656c', x, 2.6, z, 0.14, 5.2, 0.14, 0); b.add(null, x, 5.2, z, 0.6, 0.28, 0.6, 0); }
      }
      // The glow of the whole town on the haze above it
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#7a4316', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })), [x, z] = put(0, dist + rows * 9); g.position.set(x, 5, z); g.scale.set(per * 11, 34, 1); g.renderOrder = -7.9; lit.push(g); group.add(g);
    }
    b.build(group, winMat);
  }
  const VILLAGE = [[-7.2, -13.5, 0.62, '#7c2f28', '#e6dfd0'], [9.5, -31, -0.35, '#2f4d3d', '#d9d2bd'], [-24, -40, 0.9, '#3b5368', '#dfe3e6'], [24, -52, 0.2, '#8a7a5c', '#4b3a2a'], [-9, -58, -0.5, '#54585e', '#c8472b'], [41, -46, 1.2, '#6d2c30', '#e8e0cf'], [20, 16, 2.4, '#38506a', '#e6e2d6'], [-19, 11, 1.9, '#4d5a3c', '#d9d2bd']];
  const TOWN = [[-8.5, -14, 0.5, '#d8d4c8', '#2c5a7a'], [6.5, -21, -0.5, '#2c5a7a', '#eef0ee'], [-15, -25, 0.3, '#a33b2c', '#f0e8d8'], [16, -34, 0.1, '#e0b23c', '#3a3a3a'], [-4, -37, -0.2, '#3f6b4c', '#eee8d6'], [27, -22, 1.3, '#6b7780', '#e8ecee'], [-27, -12, 1.5, '#7b4a7a', '#efe6ea'], [18, 14, 2.4, '#4a6f8c', '#eee8d6'], [-17, 13, 1.9, '#b8502e', '#eee8d6']];
  if (look.houses === 'wheels') {
    const k = kit(), C = [['#e8e8e4', '#a3342a'], ['#d9dce0', '#2d5580'], ['#4d555e', '#c9ced3'], ['#ece7da', '#3f6b4c'], ['#c9ced3', '#24282d'], ['#e8e8e4', '#d08a26']];
    [[-9, -15.5, 0.7], [-17, -21, 0.9], [-12, -29, 0.4], [10, -34, -0.5], [-27, -33, 1.2], [26, -47, 0.3], [35, -40, 1.4], [30, -60, 0.1], [44, -55, 0.8], [-52, -62, 0.6], [-60, -52, 1.3], [-46, -76, 0.2], [18, 17, 2.4], [27, 23, 2.0], [16, 30, 2.7], [-20, 14, 1.9], [-31, 22, 1.4], [-3, -92, 0.4], [6, -99, 1.0], [70, 8, 0.5], [78, -4, 1.1], [-74, 4, 0.7], [-3, 74, 0.2], [9, 82, 0.9]].forEach(([x, z, a], i) => wheelhouse(k, x, z, a, ...C[i * 5 % 6], i < 16));
    truck(k, -5.2, -20.5, 0.9, '#7c2620'); truck(k, 31, -51, 0.6, '#2c3e52'); truck(k, 14.5, 23, 2.2, '#8b9299'); truck(k, -22, -27, 0.5, '#33373b'); k.build(group, winMat);
  } else if (look.houses === 'crowd') {
    const k = kit(), coats = ['#c8562a', '#2b3f58', '#4c5a3c', '#7a2f2b', '#23272c', '#3d6b78', '#a88436'], hats = ['#c8472b', '#22272c', '#e0a32a', '#4c5a3c', '#e6e2d6'];
    house(-13, -22, 0.6, '#7c2f28', '#e6dfd0', 1); house(24, -40, 0.2, '#3f5a4a', '#e6dfd0', 2); house(20, 17, 2.4, '#5e4633', '#d9d2bd', 3);
    [[-7.5, -13, 0.4, '#b3372a'], [8, -22, 0.2, '#2f5f8f'], [-24, -34, 0.7, '#c96a1e'], [-2, -40, 0.1, '#2f5f8f'], [-18, 12, 1.9, '#b3372a']].forEach((t, i) => tent(...t, i + 2));
    for (let i = 0; i < 30; i++) { const a = i * 2.399 + 0.5, d = 14 + (i * 7 % 30) * 1.5, x = Math.sin(a) * d, z = -Math.cos(a) * d; const [lx, lz] = lay(x, z, 0, true); if (group.children.some(o => o.userData.house && Math.hypot(o.position.x - lx, o.position.z - lz) < 3.6)) continue; angler(k, x, z, rng.range(0, 6.3), coats[i % 7], hats[i * 3 % 5]); if (i % 4 === 0) angler(k, x + 1.7, z + 0.6, rng.range(0, 6.3), coats[(i + 3) % 7], hats[i % 5]); }
    k.build(group, winMat);
  } else if (look.houses === 'cabins') {        // Vermilion: a few sleepers, and people who came by snowmobile
    const k = kit(); house(-10, -19, 0.6, '#8a5c34', '#5a3a20', 1, 'log'); house(25, 21, 2.2, '#7a5230', '#3f5a4a', 2, 'log');
    wheelhouse(k, 21, -36, -0.5, '#ece7da', '#3f6b4c', true); wheelhouse(k, -33, -46, 0.9, '#4d555e', '#c9ced3', true); wheelhouse(k, -24, 17, 1.8, '#d9dce0', '#a3342a'); flip(7, -27, -0.3, '#2c4a68', 3); flip(-4, -48, 0.4, '#b3372a', 4); flip(27, -12, 1.2, '#2c4a68', 5);
    snowmobile(k, 10.2, -25.4, 0.7, '#c8472b'); snowmobile(k, -1, -46.5, -0.8, '#2f5f8f'); snowmobile(k, 27.5, -8.6, 2.1, '#d9b23a'); angler(k, 12, -30.5, -0.7, '#4c5a3c', '#c8472b'); k.build(group, winMat);
  } else if (look.houses === 'some') {          // Leech: sleepers in off the road, hub tents, and an old house or two
    const k = kit(); house(-14, -24, 0.7, '#3b5368', '#dfe3e6', 1, 'old'); house(23, 18, 2.3, '#2f4d3d', '#d9d2bd', 4, 'old');
    wheelhouse(k, 9, -36, -0.3, '#e8e8e4', '#2d5580', true); wheelhouse(k, -33, -48, 0.8, '#c9ced3', '#24282d', true); wheelhouse(k, 31, -44, 0.5, '#ece7da', '#a3342a', true); truck(k, 5, -41, -0.2, '#2c3e52'); truck(k, 35.5, -39, 0.7, '#7c2620');
    tent(-4.5, -31, 0.3, '#2f5f8f', 2); tent(-23, 9, 1.7, '#c96a1e', 3); flip(26, -17, 1.1, '#b3372a', 5); snowmobile(k, 24.6, -13.4, 2.0, '#3f6b4c'); angler(k, -7.6, -28, 0.8, '#7a2f2b', '#e0a32a'); angler(k, -1.6, -28.6, -0.6, '#2b3f58', '#22272c'); k.build(group, winMat);
  } else if (look.houses === 'reservoir') {     // Fish Lake: permanent houses, more portables, and plenty of people with neither. One dark house for spearing
    const k = kit(); house(-7.5, -15.5, 0.5, '#7c2f28', '#e6dfd0', 1); house(-20, -34, 0.3, '#3b5368', '#dfe3e6', 2, 'old'); house(19, 20, 2.4, '#5e6b4a', '#d9d2bd', 3);
    flip(5, -27, -0.4, '#b3372a', 4); tent(-13.5, -21.5, 0.8, '#2f5f8f', 5); flip(2, -43, 0.1, '#2c4a68', 6); tent(-17, 13, 1.9, '#c96a1e', 7); wheelhouse(k, 30, -33, 1.1, '#e8e8e4', '#2d5580', true); shed(k, -27, -47, 0.6, '#3b3230');
    [[-1.5, -21, 0.5, '#4c5a3c', '#e0a32a'], [0.4, -21.8, -0.6, '#7a2f2b', '#22272c'], [9.5, -34, 0.9, '#2b3f58', '#c8472b'], [-9, -47, -0.3, '#a88436', '#22272c'], [24, 9, 1.8, '#3d6b78', '#e6e2d6']].forEach(a => angler(k, ...a)); tipup(k, 3.5, -19.5, 0.4); tipup(k, 12, -31, 1.2, true);
    truck(k, -11, -27.5, 0.9, '#8b9299'); truck(k, 24, -37, 0.6, '#7c2620'); snowmobile(k, 7.6, -24.6, 0.9, '#2f5f8f'); k.build(group, winMat);
  } else if (look.houses === 'marsh') {         // Rice Lake: one old shack, a couple of portables, and tip-ups strung along the weeds
    const k = kit(); flip(-11, -19, 0.7, '#5a6b3a', 1); house(27, 24, 2.2, '#b98f5a', '#d2ab74', 2, 'ply', 0.85); tent(16, -38, 0.2, '#b3372a', 3);
    angler(k, -4, -28, 0.4, '#7a2f2b', '#e0a32a'); angler(k, -26, -9, 1.2, '#2b3f58', '#c8472b'); [[-1, -31, 0.3], [2.5, -34.5, 0.6, true], [6, -38, 0.2], [-24, -16, 1.4], [-22.5, -21, 1.1]].forEach(a => tipup(k, ...a)); snowmobile(k, -14.4, -16.6, 0.4, '#3f6b4c'); k.build(group, winMat);
  } else if (look.houses === 'quiet') {         // Pike Lake: small portables, well apart
    const k = kit(); hauled(k, -10, -19, 0.6, '#a08d66', '#56684a'); flip(26, 20, 2.3, '#2c4a68', 2); tent(-24, -41, 0.5, '#b3372a', 3); angler(k, 13, -33, -0.6, '#7a2f2b', '#e0a32a'); angler(k, -30, 8, 1.4, '#2b3f58', '#c8472b'); tipup(k, 16.5, -36, 0.5); k.build(group, winMat);
  } else if (look.houses === 'city') {          // Mille Lacs: skid houses, sleepers and trucks close by, and a town behind them
    const k = kit(); skid(k, -9.5, -17, 0.55, '#eceae2', '#2f5a41', true); skid(k, -19, -24, 0.8, '#eceae2', '#2f5a41', true); skid(k, 28, -40, 0.3, '#eceae2', '#2f5a41', true); skid(k, 24, 19, 2.3, '#eceae2', '#2f5a41', true);
    wheelhouse(k, 7, -34, -0.4, '#d9dce0', '#2d5580', true); wheelhouse(k, -13, -39, 0.5, '#4d555e', '#c9ced3', true); wheelhouse(k, -30, -40, 1.1, '#ece7da', '#a3342a', true); wheelhouse(k, 36, -28, 1.2, '#e8e8e4', '#d08a26', true); wheelhouse(k, -22, 15, 1.8, '#c9ced3', '#24282d', true);
    truck(k, -4.6, -22, 0.7, '#2c3e52'); truck(k, 3, -39.5, -0.3, '#7c2620'); truck(k, -24.5, -31, 1.0, '#d9dce0'); truck(k, 29, 25, 2.2, '#33373b'); angler(k, -14.5, -14, 0.9, '#c8562a', '#22272c'); angler(k, 2.5, -27, -0.4, '#2b3f58', '#e0a32a'); k.build(group, winMat);
  } else if (look.houses === 'lone') {          // Big Winnie: one more rental, a long way from yours
    const k = kit(); skid(k, -17, -30, 0.7, '#cfd6c4', '#6b4a34', true); truck(k, -12.5, -33, 0.4, '#8b9299'); k.build(group, winMat);
  } else if (look.houses === 'tents') { flip(-8, -15, 0.5, '#b3372a', 1); tent(-7, -33, 0.2, '#2f5f8f', 2); flip(-21, -31, 1.1, '#2c4a68', 3); flip(17, 15, 2.2, '#b3372a', 4); const k = kit(); angler(k, -3.6, -23, 0.5, '#4c5a3c', '#c8472b'); k.build(group, winMat); }
  else if (look.houses !== 'none') (look.houses === 'town' ? TOWN : look.houses === 'few' ? [[-13, -21, 0.7, '#b98f5a', '#d2ab74'], [27, 24, 2.2, '#8f7a55', '#4d6b52']] : VILLAGE).forEach((h, i) => house(...h, i + 1, { town: 'fine', few: 'ply' }[look.houses], { town: 1.12, few: 0.85 }[look.houses]));

  if (look.packed) {            // February: everyone who has a house or a tent is out. Trucks only where there is a road
    const k = kit(), C = [['#e8e8e4', '#a3342a'], ['#d9dce0', '#2d5580'], ['#4d555e', '#c9ced3'], ['#ece7da', '#3f6b4c']];
    [[-34, -20, 0.9], [15, -47, -0.3], [-15, -66, 0.4], [39, -27, 1.2], [-41, -58, 1], [54, -34, 0.6], [-36, 9, 1.7], [33, 6, 2]].forEach(([x, z, a], i) => {
      if (lived.length >= most) return; const was = lay(x, z, 0, true), by = aside(was); if (by === null) return; const [lx, lz] = swing(was, by); if ([...solid, ...people].some(o => Math.hypot(o.x - lx, o.z - lz) < 6) || group.children.some(o => o.userData.house && Math.hypot(o.position.x - lx, o.position.z - lz) < 7)) return;
      if (look.road && i % 2 === 0) wheelhouse(k, x, z, a, ...C[i / 2], true); else if (i % 3) tent(x, z, a, ['#2f5f8f', '#c96a1e', '#b3372a'][i % 3], i + 3); else flip(x, z, a, '#b3372a', i + 3); if (i % 2) angler(k, x + 3.2, z + 1.4, a - 1, '#2b3f58', '#e0a32a');
    });
    k.build(group, winMat);
  }
  if (look.city) city(look.city);

  // Ice road: a plowed lane with a low bank of snow along each side, and wooden stakes to mark it.
  // No lake in the game is known to mark its roads with old Christmas trees, the way Lake Winnebago does.
  let stakes = [], tape = null;
  if (look.road) {
  const rp = [], ri = [], ru = [];
  for (let i = 0; i <= 60; i++) { const z = 40 - i * 4.6, x = roadX(z); rp.push(x - 2.6, 0.14, z, x + 2.6, 0.14, z); ru.push(0, i, 1, i); if (i < 60) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(ri); rg.computeVertexNormals();
  const rc = document.createElement('canvas'); rc.width = 128; rc.height = 64; { const g = rc.getContext('2d'); const q = g.createLinearGradient(0, 0, 128, 0); [[0, 0], [0.12, 0.35], [0.24, 0.8], [0.4, 0.45], [0.5, 0.3], [0.6, 0.45], [0.76, 0.8], [0.88, 0.35], [1, 0]].forEach(([o, a]) => q.addColorStop(o, `rgba(158,184,206,${a})`)); g.fillStyle = q; g.fillRect(0, 0, 128, 64); }
  const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace; rt.wrapT = THREE.RepeatWrapping;
  const road = new THREE.Mesh(rg, atmo(new THREE.MeshStandardMaterial({ map: rt, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); road.receiveShadow = true; const lane = new THREE.Group(); lane.rotation.y = -rad(look.roadAt ?? moved); lane.add(road);
  group.add(lane); lane.updateMatrixWorld();
  const at = (x, z) => V(x, 0, z).applyMatrix4(lane.matrixWorld), EDGE = 3.4;
  const bp = [], bi = []; for (const side of [-1, 1]) for (let i = 0; i <= 120; i++) {
    const z = 40 - i * 2.3, k = bp.length / 3, tall = 0.24 + 0.05 * Math.sin(i * 1.9 + side) + 0.04 * Math.sin(i * 0.73);
    for (const [o, h] of [[2.3, -0.14], [2.75, tall * 0.8], [2.95, tall], [3.75, -0.14]]) { const p = at(roadX(z) + side * (o + 0.07 * Math.sin(i * 2.7 + o * 9)), z); bp.push(p.x, snowHeight(p.x, p.z) + h, p.z); }
    if (i < 120) for (let q = 0; q < 3; q++) { const a = k + q, b = a + 4; bi.push(...(side > 0 ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])); }
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals(); const bank = new THREE.Mesh(bg, atmo(new THREE.MeshLambertMaterial({ color: '#f3f6fa' }))); bank.receiveShadow = true; group.add(bank);
  // A stake every 30 feet or so, on both sides, unless something already stands there
  for (let i = 0; i < 14; i++) for (const side of [-1, 1]) { const z = 6 - i * 9, p = at(roadX(z) + side * EDGE, z); if ([...people, ...solid].every(o => Math.hypot(o.x - p.x, o.z - p.z) > 1) && lived.every(h => Math.hypot(h.at[0] - p.x, h.at[1] - p.z) > 2.6)) stakes.push({ x: p.x, z: p.z, r: 0.35 }); }
  const { stake, tape: wrap } = stakeGeometry(), posts = new THREE.InstancedMesh(stake, atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), stakes.length); tape = new THREE.InstancedMesh(wrap, atmo(new THREE.MeshBasicMaterial()), stakes.length);
  stakes.forEach(({ x, z }, i) => { const lean = 0.07 * Math.sin(i * 3.1), wide = Math.max(1, Math.hypot(x, z) / 30); M.compose(V(x, snowHeight(x, z) + 0.02, z), Q.setFromEuler(E.set(lean, i * 0.7, 0.05 * Math.sin(i * 5.3))), V(wide, 1 + 0.08 * Math.sin(i * 5), wide)); posts.setMatrixAt(i, M); tape.setMatrixAt(i, M); });          // far ones are wider: thinner than a pixel, they blink
  group.add(posts, tape);
  }
  // Landmarks: those on the chart, where they really are, and those that stand on the ice close by.
  const marks = [...(look.marks ?? []).map(([name, az, dist]) => [name, rad(az), dist, 1]), ...(look.shore === 'duluth' ? [] : sights(look.lake, look.spot, look.sights, rim).map(([name, a, ...o]) => [name, a - view, ...o]))];
  if (marks.length) { const k = kit(); for (const [name, a, dist, s] of marks) { k.far = dist > 100; k.at.makeRotationY(-a).setPosition(Math.sin(a) * dist, 0, -Math.cos(a) * dist).scale(V(s, s, s)); MARKS[name](k, box, rng); } k.build(group, winMat); }
  for (const t of stakes) { const w = 0.09 * Math.max(1, Math.hypot(t.x, t.z) / 20); shade.add(t.x, t.z, 0, w, w, 1.4); }
  for (const p of people) shade.add(p.x, p.z, 0, 0.45, 0.55, 1.2);
  const trees = [...stakes, ...people, ...solid];          // all that a runner or a sled has to go around
  const homes = group.children.filter(o => o.userData.house), door = homes[0] ?? new THREE.Object3D(), houseLamp = new THREE.PointLight('#ff9b45', 0, 16, 1.6);
  trim.build(group, winMat); const trail = makeTrail([...homes.map(h => ({ x: h.position.x, z: h.position.z, r: 4.4 })), ...trees.map(t => ({ x: t.x, z: t.z, r: t.r ? 1 : 1.7 }))], look.reeds || look.rice || look.houses === 'none'); if (trail) group.add(trail); group.add(shade.build());
  houseLamp.position.set(door.position.x * 0.71, 1.5, door.position.z * 0.83); group.add(houseLamp);
  let lean = 0.8; const smokeCol = new THREE.Color(), festive = [strings.build(0.33, { first: 0.7 }), blocksLit.build(0.12)]; group.add(...festive);
  return {
    group, festive, homes, lived, trees, houseLamp,
    apply(T) {
      light(lit, T); shade.aim(T); tape?.material.color.copy(tapeColor(T.lantern));
      winMat.color.set(T.windows > 1 ? '#ff8f2e' : T.windows > 0.3 ? '#e79a55' : '#3d5266').multiplyScalar(T.windows > 1 ? 1.25 : 1);
      for (const { pool, halo } of glows) { pool.material.opacity = T.lantern * 0.32; halo.material.opacity = T.lantern * 0.34; pool.visible = halo.visible = !!T.lantern; }
      houseLamp.intensity = homes.length ? T.lantern * 9 : 0; for (const c of cloths) c.emissiveIntensity = T.lantern * 0.55;
      lean = 0.5 + 0.6 * T.blow; smokeCol.set(T.horizon).lerp(new THREE.Color('#fff'), T.lantern ? 0.02 : 0.35).multiplyScalar(T.lantern ? 1.3 : 0.95);
    },
    update(t) {
      for (const p of smokes) {
        const k = (p.k + t * 0.055) % 1; p.s.position.set(p.o.x + k * k * 5.6 * lean * WIND.x + Math.sin(t * 0.5 + k * 6) * 0.2 * k, p.o.y + k * 3.4 * (1 - 0.35 * k), p.o.z + k * k * 5.6 * lean * WIND.z);
        p.s.scale.setScalar((0.28 + k * 2.3) * p.sc); p.s.material.opacity = 0.34 * (1 - k) * Math.min(1, k * 9); p.s.material.color.copy(smokeCol);
      }
    }
  };
}

export function makeScenery() {
  const root = new THREE.Group(), glowTex = glowTexture(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const snowMat = atmo(new THREE.MeshStandardMaterial({ color: '#eef3f9', roughness: 0.85 })), dark = atmo(new THREE.MeshStandardMaterial({ color: '#2a2c31', roughness: 0.7 })), keep = new Set([snowMat, dark, glowTex]);
  let L = null, P = null, merry = false; const hangUp = () => { for (const o of [L?.festive, P?.festive].flat()) if (o) o.visible = merry && !o.userData.empty; };

  const far = new THREE.Group(); root.add(far);          // the shore, and what stands around this spot

  // The angler's own gear on the ice.
  const near = new THREE.Group(); near.position.z = -0.4; root.add(near);
  const std = (color, o = {}) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }));
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = near) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const bucket = new THREE.Group(); bucket.position.set(-1.6, 0.025, -1.8); near.add(bucket);
  const pail = near.userData.pail = std('#e2e4e0', { side: THREE.DoubleSide, roughness: 0.45 });
  add(new THREE.CylinderGeometry(0.15, 0.13, 0.36, 36, 1, true), pail, 0, 0.18, 0, 0, 0, 0, bucket); add(new THREE.CircleGeometry(0.147, 30).rotateX(-Math.PI / 2), std('#31566b', { roughness: 0.25 }), 0, 0.27, 0, 0, 0, 0, bucket);
  for (const y of [0.355, 0.3, 0.275]) add(new THREE.TorusGeometry(0.153, 0.005, 6, 36), pail, 0, y, 0, Math.PI / 2, 0, 0, bucket);
  add(new THREE.TorusGeometry(0.155, 0.0028, 6, 30, Math.PI), dark, 0, 0.3, 0, 1.75, 0.3, 0, bucket);
  add(new THREE.BoxGeometry(0.012, 0.1, 0.09), std('#c8472b'), 0.142, 0.17, 0.02, 0, 0, 0.05, bucket);
  // Skimmer laid on the snow
  const skim = new THREE.Group(); skim.position.set(0.8, 0.085, -1.75); skim.rotation.y = 0.75; near.add(skim);
  const steel = std('#aab4bb', { metalness: 0.75, roughness: 0.35 });
  add(new THREE.CylinderGeometry(0.075, 0.05, 0.03, 24, 1, true), steel, 0, 0.01, 0, 0, 0, 0, skim); add(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 8), steel, 0.27, 0.03, 0, 0, 0, Math.PI / 2, skim); add(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10), std('#c8472b'), 0.52, 0.03, 0, 0, 0, Math.PI / 2, skim);
  // Tackle box
  const box = new THREE.Group(); box.position.set(-1.25, 0.1, -0.85); box.rotation.y = 0.6; near.add(box);
  const lid = near.userData.box = std('#24463a'); add(new THREE.BoxGeometry(0.4, 0.16, 0.22), lid, 0, 0.09, 0, 0, 0, 0, box); add(new THREE.BoxGeometry(0.41, 0.05, 0.23), std('#1b352c'), 0, 0.19, 0, 0, 0, 0, box); add(new THREE.BoxGeometry(0.13, 0.02, 0.03), dark, 0, 0.235, 0, 0, 0, 0, box); for (const s of [-0.11, 0.11]) add(new THREE.BoxGeometry(0.035, 0.05, 0.012), steel, s, 0.155, 0.115, 0, 0, 0, box);
  // Lantern
  const lan = new THREE.Group(); lan.position.set(0.78, 0.075, -1.28); near.add(lan);
  add(new THREE.CylinderGeometry(0.062, 0.07, 0.07, 20), std('#7a2620'), 0, 0.035, 0, 0, 0, 0, lan); add(new THREE.CylinderGeometry(0.055, 0.062, 0.045, 20), std('#7a2620'), 0, 0.205, 0, 0, 0, 0, lan); add(new THREE.TorusGeometry(0.065, 0.003, 6, 24, Math.PI), dark, 0, 0.22, 0, 0, 0.4, 0, lan);
  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.115, 20), new THREE.MeshBasicMaterial({ color: '#8fa3b0', transparent: true, opacity: 0.6 })); globe.position.y = 0.127; lan.add(globe);
  const lamp = new THREE.PointLight('#ffa552', 0, 14, 1.7); lamp.position.set(0.72, 0.42, -1.26); near.add(lamp);
  const lanGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9f4a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); lanGlow.position.set(0.78, 0.2, -1.28); lanGlow.scale.setScalar(0.85); near.add(lanGlow);
  fold(near);
  // Boot tracks from the ice road to the hole
  const tr = bootprints(44);
  for (let i = 0; i < 44; i++) { const d = 1.5 + i * 0.36, x = d * 0.8 + 0.5, z = -1.6 - d * 0.62 + (i % 2 ? 0.12 : -0.12); M.compose(V(x, snowHeight(x, z) + 0.012, z), Q.setFromEuler(E.set(0, 2.23 + 0.12 * Math.sin(i * 7) + (i % 2 ? 0.1 : -0.1), 0)), V(1, 1, 1)); tr.setMatrixAt(i, M); }
  const mist = makeMist(); root.add(mist.group);
  root.add(tr);
  const drop = o => { for (const m of [o.material].flat()) if (m && m !== bulbMat && !keep.has(m)) { for (const t of [m.map, m.uniforms?.uMap?.value]) if (t && !keep.has(t)) t.dispose(); m.dispose(); } if (!o.isSprite) o.geometry?.dispose(); };
  return {
    group: root, near, tracks: tr, lamp,
    get far() { return far; }, get homes() { return P?.homes ?? []; }, get lived() { return P?.lived ?? []; }, get trees() { return P?.trees ?? []; }, get houseLamp() { return P?.houseLamp; },
    // Take down one lake. Nothing stands on it until stand() is called.
    setLake() { for (const o of [L, P]) if (o) { far.remove(o.group); o.group.traverse(drop); } P = L = null; },
    // Go and stand at a spot. The shore is painted as it looks from there, and everything on the ice is built again.
    stand(look, view = 0) {
      if (!L || L.spot !== look.spot) { if (L) { far.remove(L.group); L.group.traverse(drop); } L = makeShore(look, glowTex); far.add(L.group); }
      L.turn(view); if (P) { far.remove(P.group); P.group.traverse(drop); } P = makePlace(look, glowTex, snowMat, dark, L.rim, view); far.add(P.group); hangUp();
    },
    // Christmas lights go on or off. They are already hung, so nothing is built again.
    festive(on) { merry = on; hangUp(); },
    apply(T) {
      uTree.value.set(T.tree); shineStrings(T); mist.apply(T); L?.apply(T); P?.apply(T); globe.material.color.set(T.lantern ? '#ffe2ae' : '#7f95a4').multiplyScalar(T.lantern ? 2.4 : 1); globe.material.opacity = T.lantern ? 1 : 0.62;
      lamp.userData.on = T.lantern; lanGlow.userData.on = T.lantern;
    },
    update(dt, t) {
      const fl = 0.93 + 0.05 * Math.sin(t * 11) * Math.sin(t * 3.7) + 0.02 * Math.sin(t * 27);
      lamp.intensity = lamp.userData.on * 2.1 * fl; lanGlow.material.opacity = lanGlow.userData.on * 0.55 * fl; L?.update(t); P?.update(t);
    }
  };
}
