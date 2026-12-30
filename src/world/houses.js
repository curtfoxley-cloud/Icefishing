import * as THREE from 'three';
import { makeRng } from '../sim/rng.js';
import { SECOND } from './second.js';

// One fish house for each lake. `room` is the space inside, with the hole at z -1.62 and
// the angler's eyes near (0, 1.1, 0). `build` fills it with the tools from shanty.js and
// says where the lamp hangs and where the best fish goes. A tent has its floor at 0,
// because it stands right on the ice.
//
// `air` is how it sounds: what burns, how much of the wind gets in (walls, 0 to 1), and
// cloth that flaps, logs that creak, a radio or a hot tub. See `house` in audio.js.
const V3 = a => new THREE.Vector3(...a), PI = Math.PI, HOOK = '#98a2a8', DARK = '#25282c';

// ---- Things you find in more than one house ----
function tileHeater(b, x, z, ry = 0.55) {
  const { put, box, cyl, R } = b, s = Math.sin(ry), c = Math.cos(ry), F = R.floor; b.under(x, z, 0.44, 0.28, ry);
  put(box(0.42, 0.5, 0.26), DARK, x, F + 0.33, z, 0, ry); put(box(0.46, 0.03, 0.3), HOOK, x, F + 0.595, z, 0, ry); for (const k of [-0.14, 0.14]) put(box(0.05, 0.1, 0.22), DARK, x + k * c, F + 0.04, z - k * s, 0, ry);
  put(cyl(0.05, 0.05, R.top - F - 0.58), DARK, x - 0.05, (R.top + F + 0.58) / 2, z - 0.06); b.embers(0.32, 0.34, x + s * 0.135, F + 0.35, z + c * 0.135, ry); for (let i = 0; i < 4; i++) put(box(0.36, 0.007, 0.007), HOOK, x + s * 0.155, F + 0.22 + i * 0.085, z + c * 0.155, 0, ry);
}
// The little propane heater everyone carries out on a sled
function buddy(b, x, z, ry, color = '#b5552a') {
  const { put, box, cyl, R } = b, s = Math.sin(ry), c = Math.cos(ry), F = R.floor + (R.floor ? 0 : 0.03); b.under(x, z, 0.34, 0.24, ry);
  put(box(0.34, 0.05, 0.24), DARK, x, F + 0.03, z, 0, ry); put(box(0.32, 0.32, 0.16), color, x - s * 0.02, F + 0.21, z - c * 0.02, 0, ry); put(box(0.3, 0.03, 0.12), DARK, x, F + 0.385, z, 0, ry); put(new THREE.TorusGeometry(0.1, 0.01, 6, 18, PI), DARK, x, F + 0.39, z, 0, ry);
  b.embers(0.24, 0.2, x + s * 0.066, F + 0.23, z + c * 0.066, ry); for (let i = 0; i < 4; i++) put(box(0.28, 0.006, 0.006), HOOK, x + s * 0.085, F + 0.15 + i * 0.055, z + c * 0.085, 0, ry);
  put(cyl(0.05, 0.05, 0.2, 14), '#4d6b52', x + c * 0.24, F + 0.12, z - s * 0.24); put(cyl(0.02, 0.045, 0.05, 14), '#4d6b52', x + c * 0.24, F + 0.245, z - s * 0.24);
}
// A cast iron stove with a window in its door, a pipe, and a stack of split wood
function woodStove(b, x, z, ry, { w = 0.46, h = 0.5, d = 0.36, y = R => R.floor, wood = true } = {}) {
  const { put, box, cyl, R } = b, s = Math.sin(ry), c = Math.cos(ry), F = y(R), iron = '#1d1f22'; if (F === R.floor) b.under(x, z, w, d, ry);
  for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(cyl(0.022, 0.014, 0.14, 8), iron, x + i * (w / 2 - 0.05) * c + k * (d / 2 - 0.05) * s, F + 0.07, z - i * (w / 2 - 0.05) * s + k * (d / 2 - 0.05) * c);
  put(box(w, h, d), iron, x, F + 0.14 + h / 2, z, 0, ry); put(box(w + 0.06, 0.035, d + 0.06), '#2b2e32', x, F + 0.155 + h, z, 0, ry); put(box(w * 0.78, h * 0.68, 0.03), '#2f3337', x + s * d / 2, F + 0.15 + h / 2, z + c * d / 2, 0, ry); put(cyl(0.014, 0.014, 0.1, 8), HOOK, x + s * (d / 2 + 0.03) + c * w * 0.34, F + 0.15 + h / 2, z + c * (d / 2 + 0.03) - s * w * 0.34);
  b.embers(w * 0.56, h * 0.46, x + s * (d / 2 + 0.018), F + 0.15 + h / 2, z + c * (d / 2 + 0.018), ry, true); const from = F + 0.17 + h; put(cyl(0.06, 0.06, R.top - from), iron, x - s * 0.04, (R.top + from) / 2, z - c * 0.04); put(cyl(0.075, 0.075, 0.04), '#2b2e32', x - s * 0.04, from + 0.25, z - c * 0.04);
  if (wood) logs(b, x + (ry > 0 ? -0.1 : 0.1), z + 0.62);
}
function logs(b, x, z) { b.under(x, z + 0.065, 0.34, 0.24); [[0, 0], [0.13, 0], [0.065, 0.11]].forEach(([dz, dy], i) => { b.put(b.cyl(0.062, 0.062, 0.34, 9), ['#7a5a3e', '#8a684a', '#6d4f36'][i], x, b.R.floor + 0.064 + dy, z + dz, 0, 0, PI / 2); for (const s of [-1, 1]) b.put(b.cyl(0.05, 0.05, 0.006, 9), '#d3b182', x + s * 0.171, b.R.floor + 0.064 + dy, z + dz, 0, 0, PI / 2); }); }
function thermos(b, x, y, z, color = '#2f5a41') { b.put(b.cyl(0.048, 0.048, 0.24), color, x, y + 0.12, z); b.put(b.cyl(0.04, 0.046, 0.06), HOOK, x, y + 0.27, z); }
const mug = (b, x, y, z, color) => { b.put(b.cyl(0.038, 0.035, 0.08), color, x, y + 0.04, z); b.put(new THREE.TorusGeometry(0.022, 0.006, 6, 12), color, x + 0.042, y + 0.04, z); };
function radio(b, x, y, z, color = '#c9b48a') { const { put, box, cyl } = b; put(box(0.26, 0.15, 0.09), color, x, y + 0.075, z); put(cyl(0.05, 0.05, 0.012), DARK, x - 0.06, y + 0.08, z + 0.05, PI / 2); put(cyl(0.017, 0.017, 0.016), HOOK, x + 0.07, y + 0.1, z + 0.05, PI / 2); put(box(0.075, 0.018, 0.004), new THREE.MeshBasicMaterial({ color: '#ffb84a' }), x + 0.065, y + 0.05, z + 0.047); put(cyl(0.0025, 0.0025, 0.34, 6), HOOK, x + 0.12, y + 0.3, z - 0.01, 0, 0, -0.25); }
function pail(b, x, z, color, lid = DARK) { const { put, cyl } = b, F = b.R.floor + (b.R.floor ? 0 : 0.03); b.under(x, z, 0.21, 0.21); put(cyl(0.13, 0.115, 0.27, 26), color, x, F + 0.135, z); put(cyl(0.137, 0.137, 0.03, 26), lid, x, F + 0.285, z); put(new THREE.TorusGeometry(0.1, 0.005, 6, 20, PI), HOOK, x, F + 0.3, z, 0, 0.6); }
function tackleBox(b, x, z, color = '#2a5242', top = '#1d3a30') { const F = b.R.floor + (b.R.floor ? 0 : 0.03); b.put(b.box(0.24, 0.17, 0.42), color, x, F + 0.085, z); b.put(b.box(0.25, 0.05, 0.43), top, x, F + 0.185, z); b.under(x, z, 0.24, 0.42);
  b.put(new THREE.TorusGeometry(0.05, 0.008, 6, 14, PI), HOOK, x, F + 0.21, z, 0, PI / 2); const k = x > 0 ? -1 : 1; for (const q of [-0.13, 0.13]) b.put(b.box(0.012, 0.06, 0.035), HOOK, x + k * 0.128, F + 0.155, z + q);
}
// A coat on a hook. `side` is -1 for the left wall and 1 for the right.
// A coat on a peg, painted on cloth that bows out from the wall. `look` is its cloth, a
// second color for the checks (or none), its collar and its lining.
function coat(b, side, z, look, y = 1.4) {
  if (b.bare) return;                                                                                                   // something you bought has this peg
  const { put, cyl, mesh, canvas, texture, R } = b, [cloth, check, collar, lining] = look, x = side < 0 ? R.x0 : R.x1, k = -side, w = 0.66, h = 0.8, [cv, g] = canvas(512, 620);
  const shape = (pts, fill) => { g.beginPath(); pts.forEach(([a, c], i) => { const [p, q] = pts[(i + 1) % pts.length]; if (!i) g.moveTo((a + p) / 2, (c + q) / 2); else g.quadraticCurveTo(a, c, (a + p) / 2, (c + q) / 2); }); g.quadraticCurveTo(...pts[0], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); g.closePath(); g.fillStyle = fill; g.fill(); };
  const checks = () => { if (!check) return; g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.62; g.fillStyle = check; for (let i = 0; i < 640; i += 68) { g.fillRect(i, 0, 34, 620); g.fillRect(0, i, 512, 34); } g.restore(); };
  const line = (pts, wide, color) => { g.strokeStyle = color; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([a, c], i) => (i ? g.lineTo(a, c) : g.moveTo(a, c))); g.stroke(); };
  const both = f => { f(); g.save(); g.translate(512, 0); g.scale(-1, 1); f(); g.restore(); }, fold = 'rgba(20,12,8,.42)';
  both(() => shape([[190, 92], [120, 118], [66, 190], [26, 400], [18, 520], [30, 540], [96, 548], [108, 530], [126, 380], [170, 240]], cloth));     // sleeves
  shape([[200, 70], [312, 70], [392, 120], [402, 300], [414, 590], [400, 606], [112, 606], [98, 590], [110, 300], [120, 120]], cloth);              // body
  checks();
  both(() => { line([[134, 200], [122, 390], [106, 530]], 6, fold); line([[22, 506], [104, 516]], 7, fold); });                                       // where sleeve meets body, and cuff
  shape([[214, 74], [298, 74], [280, 300], [276, 612], [238, 612], [232, 300]], lining);                                                             // hanging open
  line([[226, 130], [234, 330], [240, 604]], 5, fold); line([[286, 130], [278, 330], [274, 604]], 5, fold);
  both(() => { shape([[250, 60], [196, 62], [170, 104], [206, 178], [232, 150], [246, 100]], collar); line([[180, 110], [208, 170], [232, 146]], 4, fold); line([[142, 432], [206, 432], [206, 512], [142, 512], [142, 432]], 5, fold); line([[142, 452], [206, 452]], 4, fold); });
  for (let i = 0; i < 4; i++) { g.fillStyle = '#e9dcbc'; g.beginPath(); g.arc(218 + i * 2, 236 + i * 92, 9, 0, 7); g.fill(); }
  line([[238, 66], [256, 34], [274, 66]], 8, collar);                                                                                                  // the loop
  const geo = new THREE.PlaneGeometry(w, h, 14, 1), at = geo.attributes.position; for (let i = 0; i < at.count; i++) { const u = at.getX(i) / w * 2; at.setZ(i, (1 - u * u) * (at.getY(i) < 0 ? 0.085 : 0.05)); } geo.computeVertexNormals();
  const map = texture(cv); mesh(geo, new THREE.MeshLambertMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.16, alphaTest: 0.5, side: THREE.DoubleSide }), x + k * 0.075, y, z, k * PI / 2);
  put(b.box(0.03, 0.09, 0.34), '#d9b07a', x + k * 0.06, y + h / 2 - 0.03, z); put(cyl(0.013, 0.016, 0.1, 10), '#f0d9a8', x + k * 0.12, y + h / 2 - 0.035, z, 0, 0, PI / 2);
}
function bench(b, side, z, len, wood, cushion, h = 0.42) { const { put, box, R } = b, x = side < 0 ? R.x0 + 0.21 : R.x1 - 0.21; put(box(0.42, 0.05, len), wood, x, R.floor + h, z); put(b.soft(0.42, 0.08, len - 0.1), cushion, x, R.floor + h + 0.062, z); b.under(x, z, 0.42, len, 0, 0.55); for (const s of [-1, 1]) put(box(0.36, h - 0.02, 0.05), wood, x, R.floor + (h - 0.02) / 2, z + s * (len / 2 - 0.05)); }
// Short rods standing in a rack on a side wall
function rodRack(b, side, z, colors, rail) { const { put, box, cyl, R } = b, x = side < 0 ? R.x0 : R.x1, k = -side; for (const y of [1.12, 1.5]) put(box(0.04, 0.05, colors.length * 0.18), rail, x + k * 0.02, y, z); colors.forEach((c, i) => { const q = z + (i - (colors.length - 1) / 2) * 0.18; put(cyl(0.013, 0.015, 0.2, 10), '#c79a63', x + k * 0.06, 1.12, q); put(cyl(0.003, 0.005, 0.52, 6), DARK, x + k * 0.06, 1.48, q); put(cyl(0.035, 0.035, 0.022, 16), c, x + k * 0.09, 1.18, q, 0, 0, PI / 2); }); }
// A cap over a spare hole
const lid = (b, x, z, cap = '#d8d4c8', ring = DARK) => { const { put, cyl, R } = b; put(cyl(0.175, 0.175, 0.02, 30), ring, x, R.floor + 0.01, z); put(cyl(0.15, 0.155, 0.035, 30), cap, x, R.floor + 0.032, z); put(new THREE.TorusGeometry(0.04, 0.008, 6, 16, PI), HOOK, x, R.floor + 0.048, z, 0, 0.5); };
const cover = (b, cap, ring) => () => { lid(b, 0, 0, cap, ring); b.put(b.cyl(0.2, 0.2, 0.012, 30), DARK, 0, b.R.floor + 0.004, 0); };
// A hanging bulb. A shade is an open cone.
function hangLamp(b, x, y, z, shade, bulb = '#ffe0a6') { const g = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: bulb })); g.position.set(x, y, z); b.group.add(g); if (shade) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 20, 1, true), new THREE.MeshLambertMaterial({ color: shade, side: THREE.DoubleSide })); s.position.set(x, y + 0.07, z); b.group.add(s); } b.put(b.cyl(0.004, 0.004, b.R.top - y, 6), DARK, x, (b.R.top + y) / 2, z); return [x, y - 0.08, z]; }
// The light a lamp gives sits nearer to you than its bulb. Otherwise every face turned
// your way goes black at night.
const near = ([x, y]) => [x, y, -0.85];
// A barn lantern
function lantern(b, x, y, z, color = '#7d2f28') { const { put, cyl } = b; put(cyl(0.07, 0.08, 0.05), color, x, y - 0.1, z); put(cyl(0.05, 0.065, 0.04), color, x, y + 0.09, z); put(cyl(0.03, 0.05, 0.03), color, x, y + 0.125, z); put(new THREE.TorusGeometry(0.075, 0.004, 6, 20, PI), HOOK, x, y + 0.11, z); for (const s of [-1, 1]) put(cyl(0.004, 0.004, 0.18, 6), HOOK, x + s * 0.066, y, z); const g = new THREE.Mesh(new THREE.SphereGeometry(0.047, 14, 12).scale(1, 1.4, 1), new THREE.MeshBasicMaterial({ color: '#ffd58a' })); g.position.set(x, y, z); b.group.add(g); return [x, y - 0.02, z + 0.12]; }
// Letters burned or painted on a board
const sign = (b, text, w, h, x, y, z, ry, { board = '#6b4a2e', ink = '#f0dfbd', font = 'bold 46px Georgia,serif' } = {}) => b.picture(w, h, 512, x, y, z, ry, (g, W, H) => { g.fillStyle = board; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, i * H / 14); g.bezierCurveTo(W * 0.3, i * H / 14 + 5, W * 0.6, i * H / 14 - 5, W, i * H / 14); g.stroke(); } g.fillStyle = ink; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = text.split('\n'); L.forEach((t, i) => g.fillText(t, W / 2, H * (i + 0.5) / L.length + (L.length > 1 ? (i ? -8 : 8) : 0), W * 0.92)); });
// Cloth with a stitched pattern. It lets some daylight through, so it glows from outside.
function cloth(b, color, stitch) {
  const [cv, g] = b.canvas(256, 256), rng = makeRng(5), base = new THREE.Color(color); g.fillStyle = `#${base.getHexString()}`; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const x = rng.next() * 256, y = rng.next() * 256, r = rng.range(14, 50), q = g.createRadialGradient(x, y, 0, x, y, r), k = rng.chance(0.5) ? '255,255,255' : '0,0,0'; q.addColorStop(0, `rgba(${k},.022)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (stitch) { g.lineWidth = 2.5; for (const [k, dx] of [['rgba(0,0,0,.24)', 0], ['rgba(255,255,255,.12)', 3]]) { g.strokeStyle = k; g.beginPath(); for (let i = -256; i <= 512; i += 64) { g.moveTo(i + dx, 0); g.lineTo(i + 256 + dx, 256); g.moveTo(i + dx, 256); g.lineTo(i + 256 + dx, 0); } g.stroke(); } }
  else { g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 256; i += 4) { g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); } g.stroke(); }
  const t = b.texture(cv, true); t.repeat.set(1.25, 1.25); return b.skin(t, { side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0 });
}
const daylight = (...cloths) => id => { for (const [m, k] of cloths) m.emissiveIntensity = k * { morning: 0.34, day: 0.5, night: 0.1 }[id]; };

// ---- The houses ----
// Where each house has room for what you buy. See decor.js: [x, y, z, turn, scale, lean], and the
// window is [x, y, z, width, height, turn, lean]. The lights run from the door end, along the front.
const L = PI / 2, string = (x, y, front, back, mid = (front + back) / 2) => [[-x, y, back], [-x, y, mid], [-x, y, front], [x, y, front], [x, y, mid], [x, y, back]];
export const ROOM = {
  rental: { flag: [-1.41, 1.84, -0.45, L, 0.9], wall: [1.41, 1.42, -0.5, -L], shelf: [1.17, 1.55, -2.95, 0.2], window: [0, 1.41, -3.03, 1.6, 0.62], lights: string(1.37, 2.1, -3.0, 0.4) },
  wheelhouse: { flag: [-1.27, 1.9, -0.55, L, 0.9], wall: [1.27, 1.5, -1.05, -L, 0.95], shelf: [-1.04, 1.5, -3.05, 0.2, 0.9], window: [0.1, 1.415, -3.13, 1.5, 0.55], lights: string(1.2, 2.16, -3.08, 0.4) },
  suite: { flag: [-1.94, 2.01, -1.2, L, 0.9], wall: [1.94, 1.55, -0.52, -L, 0.85], shelf: [1.15, 1.72, -3.6, 0.2], window: [0.12, 1.49, -3.68, 1.35, 0.66], lights: string(1.88, 2.28, -3.6, 0.6) },
  dayshack: { flag: [-1.19, 1.68, -0.35, L, 0.95], wall: [1.19, 1.5, -0.35, -L], shelf: [-0.96, 1.5, -2.65, 0.2, 0.85], window: [-0.1, 1.37, -2.73, 0.95, 0.5], lights: string(1.13, 1.98, -2.68, 0.4) },
  flipover: { flag: [1.03, 1.54, -1.4, -L, 0.7], wall: [-1.02, 1.25, -0.72, L, 0.85], shelf: [0.38, 0.05, -2.6, 0.3], window: [0, 1.006, -2.75, 1.46, 0.54, 0, 0.207], lights: [[-1.02, 1.74, 0.2], [-1.02, 1.84, -0.9], [-1.02, 1.68, -2.1], [1.02, 1.68, -2.1], [1.02, 1.84, -0.9], [1.02, 1.74, 0.2]] },
  plywood: { flag: [1.05, 1.66, -0.35, -L, 0.9], wall: [-1.05, 1.36, 0.0, L], shelf: [-0.5, 1.45, -2.8, 0.2, 0.9], window: [0.28, 1.32, -2.83, 0.72, 0.46], lights: string(1.06, 1.93, -2.8, 0.3) },
  lodge: { flag: [-1.59, 1.99, -0.45, L, 1], wall: [1.59, 1.65, -0.45, -L], shelf: [-1.2, 1.13, -2.8, 0.62], window: [0.25, 1.48, -3.28, 2.1, 0.8], lights: string(1.53, 2.29, -3.24, 0.7) },
  family: { flag: [1.39, 1.8, -0.5, -L, 0.9], wall: [-1.38, 1.48, 0.32, L, 0.92], shelf: [1.21, 1.5, -2.95, 0.2, 0.85], window: [0.2, 1.4, -2.94, 1.3, 0.56], lights: string(1.36, 2.06, -3.0, 0.4) },
  cabin: { flag: [1.3, 1.83, -0.5, -L, 0.9], wall: [-1.3, 1.5, -0.45, L], shelf: [1.12, 1.42, -2.8, 0.2, 0.75], window: [0.3, 1.275, -2.9, 1.1, 0.63], lights: string(1.27, 2.1, -2.88, 0.4) },
  darkhouse: { flag: [-1.2, 1.74, -0.4, L, 0.9], wall: [1.2, 1.45, 0.12, -L, 0.9], shelf: [0.15, 1.3, -2.85, 0.2], window: [-1.19, 1.47, -1.95, 0.46, 0.3, L], lights: string(1.15, 2.0, -2.88, 0.4) },
  homemade: { flag: [1.05, 1.6, -0.35, -L, 0.9], wall: [-1.03, 1.35, -0.4, L, 0.9], shelf: [0.92, 1.25, -2.75, 0.2, 0.75], window: [0.1, 1.14, -2.83, 1.0, 0.44], lights: string(1.03, 1.87, -2.74, 0.3) },
  hub: { flag: [1.49, 1.73, -1.05, -L, 0.7, 0.165], wall: [-1.52, 1.15, 0.2, L, 0.78], shelf: [0.12, 0.05, -2.7, 0.3], window: [0, 1.39, -3.12, 1.0, 0.36, 0, 0.165], lights: string(1.42, 1.98, -2.95, 0.5) }
};

export const HOUSES = {
  // Lake of the Woods: a resort rental. Capped spare holes, two benches, a rack of jig
  // sticks, and the tracked rig that brought you out, parked past the front window.
  rental: {
    room: { x0: -1.42, x1: 1.42, z0: -3.05, z1: 1.0, top: 2.14, floor: 0.12 },
    air: { fire: 'tank', walls: 0.45, radio: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, trim = solid('#e9dfc9'), wall = b.skin(b.boards('#cfc3a6', 'rgba(90,76,50,.55)', 5, 11)), win = [-1.525, 0.98, 0.95, 0.62];
      b.shell({ wall, roof: b.skin(b.boards('#a67a4a', 'rgba(60,32,12,.6)', 8, 6)), floor: b.skin(b.boards('#8b6a47', 'rgba(40,24,12,.75)', 6, 5, { across: true }), { cast: false }), trim, front: [0, 0.98, 1.6, 0.62], left: win, right: win, beams: [-2.35, -0.9, 0.4] });
      tileHeater(b, -1.08, -2.55); put(cyl(0.11, 0.11, 0.3), '#dfe3e2', -1.24, R.floor + 0.15, -1.95); put(cyl(0.035, 0.05, 0.08), HOOK, -1.24, R.floor + 0.34, -1.95);
      put(box(1.75, 0.035, 0.2), trim, 0.28, R.floor + 0.8, R.z0 + 0.12); const y = R.floor + 0.818, z = R.z0 + 0.12; thermos(b, 0.98, y, z); mug(b, 0.8, y, z, '#2f5d8a'); mug(b, 0.67, y, z, '#9c3428'); radio(b, -0.32, y, z - 0.02);
      bench(b, 1, 0.1, 1.5, '#b9ab8c', '#6d2f33'); bench(b, -1, 0.2, 1.3, '#b9ab8c', '#6d2f33'); coat(b, 1, -0.5, ['#f26a22', null, '#3d4650', '#59636d'], 1.42); tackleBox(b, -1.24, -0.95); pail(b, 1.18, -1.45, '#d9b23a'); lid(b, 0.8, -0.8); lid(b, -0.8, -0.8); rodRack(b, -1, -0.45, ['#9c3428', '#4a7f9c', DARK, '#ff5a1a'], trim);
      // The resort asks nicely, and leaves you a broom
      sign(b, 'PLEASE SWEEP UP.\nWE KNOW IT WAS YOU.', 0.52, 0.2, 0.6, 0.66, R.z0 + 0.012, 0, { board: '#efe8d6', ink: '#2c4032', font: 'bold 56px Georgia,serif' }); b.pole('#c79a63', [1.22, R.floor + 0.2, -2.82], [1.3, 1.36, -2.98], 0.012); put(box(0.07, 0.07, 0.26), '#9c3428', 1.215, R.floor + 0.2, -2.8); put(box(0.055, 0.17, 0.25), '#d9b66a', 1.2, R.floor + 0.09, -2.79); b.under(1.2, -2.79, 0.06, 0.24);
      b.bake(); const rig = new THREE.Group(), body = '#c98a1e', sash = '#1c2733', s = new THREE.Shape(); s.moveTo(-2.1, 0.55); s.lineTo(-2.1, 1.0); s.quadraticCurveTo(-1.9, 1.25, -1.25, 1.32); s.quadraticCurveTo(-0.95, 1.95, -0.3, 2.0); s.lineTo(1.3, 1.95); s.quadraticCurveTo(2.1, 1.8, 2.15, 0.55); s.closePath();
      put(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 10 }), body, 0, 0, -0.75);
      for (const x of [-0.55, 0.05, 0.65, 1.25]) for (const z of [-0.88, 0.88]) put(cyl(0.19, 0.19, 0.03, 22), sash, x, 1.55, z, PI / 2);
      for (const z of [-0.95, 0.95]) { put(box(2.5, 0.3, 0.32), DARK, 0.75, 0.38, z); for (const x of [-0.5, 2.0]) put(cyl(0.26, 0.26, 0.32, 20), DARK, x, 0.3, z, PI / 2); for (const x of [-0.15, 0.35, 0.85, 1.35]) put(cyl(0.17, 0.17, 0.35, 16), HOOK, x, 0.24, z, PI / 2); put(box(1.1, 0.05, 0.22), HOOK, -1.65, 0.06, z); put(box(0.08, 0.5, 0.08), DARK, -1.6, 0.3, z); put(cyl(0.1, 0.1, 0.06, 16), '#d8d4c8', -2.0, 1.05, z * 0.6, 0, 0, PI / 2); }
      b.bake(rig); rig.traverse(o => { o.renderOrder = 0; o.castShadow = false; }); rig.position.set(-3.1, 0, -19); rig.rotation.y = 0.35; b.group.add(rig);
      return { lamp: hangLamp(b, 0.34, 1.78, -1.75, '#39523f'), trophy: [0.1, 1.945, R.z0 + 0.02], cover: cover(b) };
    }
  },

  // Upper Red: a wheelhouse, towed out and dropped on the ice. Birch panel, bunks, a
  // kitchen, and a ring of light around the hole.
  wheelhouse: {
    room: { x0: -1.28, x1: 1.28, z0: -3.15, z1: 1.35, top: 2.2, floor: 0.16 },
    air: { fire: 'fan', walls: 0.4 },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, black = solid('#1b1d20'), wall = b.skin(b.boards('#d9bd8f', 'rgba(110,78,40,.35)', 9, 21, { knots: 0.25, grain: 0.6, vary: 0.5 }));
      const [cv, g] = b.canvas(256, 256), rng = makeRng(3); g.fillStyle = '#3b3f44'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = rng.chance(0.5) ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.22)'; g.fillRect(rng.next() * 256, rng.next() * 256, 2, 2); }
      b.shell({ wall, roof: b.skin(b.boards('#e6e2d8', 'rgba(120,116,104,.5)', 4, 6, { knots: 0, grain: 0.1, vary: 0.2 })), floor: b.skin(b.texture(cv, true), { cast: false }), trim: black, front: [0.1, 0.98, 1.5, 0.55], left: [-1.6, 0.95, 1.1, 0.5], right: [-2.2, 1.0, 0.8, 0.45], bars: 'slide', door: '#e8e8e4', hole: 'round', rim: '#2b2e33', scale: 1.2 });
      const glow = new THREE.MeshBasicMaterial({ color: '#8fdcff' }), warm = new THREE.MeshBasicMaterial({ color: '#ffe9c4' }); put(new THREE.TorusGeometry(0.385, 0.008, 8, 48).rotateX(PI / 2), glow, 0, F - 0.02, -1.62); for (const s of [R.x0 + 0.03, R.x1 - 0.03]) put(box(0.02, 0.02, b.D - 0.1), warm, s, R.top - 0.05, (R.z0 + R.z1) / 2); put(box(b.W - 0.1, 0.02, 0.02), warm, 0, R.top - 0.05, R.z0 + 0.03);
      // Kitchen under the front window
      put(box(1.32, 0.74, 0.4), '#8a6238', 0.6, F + 0.37, R.z0 + 0.2); put(box(1.36, 0.035, 0.44), '#2c2f33', 0.6, F + 0.76, R.z0 + 0.22); for (const x of [0.17, 0.6, 1.03]) { put(box(0.39, 0.6, 0.015), '#9c7044', x, F + 0.38, R.z0 + 0.405); put(cyl(0.007, 0.007, 0.12, 8), HOOK, x + 0.13, F + 0.58, R.z0 + 0.42); }
      const y = F + 0.778, z = R.z0 + 0.22; put(box(0.5, 0.025, 0.3), '#14161a', 0.92, y + 0.012, z); for (const x of [0.8, 1.04]) put(new THREE.TorusGeometry(0.075, 0.008, 6, 20).rotateX(PI / 2), HOOK, x, y + 0.035, z); put(cyl(0.075, 0.09, 0.13, 20), '#b3372a', 0.8, y + 0.1, z); put(new THREE.TorusGeometry(0.06, 0.007, 6, 18, PI), DARK, 0.8, y + 0.17, z); thermos(b, 0.42, y, z - 0.02, '#4a7f9c'); mug(b, 0.27, y, z + 0.06, '#e8e8e4'); mug(b, 0.14, y, z, '#d08a26');
      b.under(0.6, R.z0 + 0.2, 1.32, 0.4); b.steam(0.72, y + 0.2, z + 0.02, 0.2); put(b.soft(0.17, 0.3, 0.018, 0.008), '#e6dcc4', 0.42, F + 0.45, R.z0 + 0.432); for (const q of [0.08, 0.11]) put(box(0.172, 0.012, 0.02), '#9c3428', 0.42, F + 0.27 + q, R.z0 + 0.433);
      // Wall furnace in the left corner
      put(box(0.4, 0.62, 0.14), '#e4e2da', -1.02, F + 0.45, R.z0 + 0.08); put(box(0.32, 0.3, 0.02), DARK, -1.02, F + 0.5, R.z0 + 0.155); b.embers(0.27, 0.24, -1.02, F + 0.5, R.z0 + 0.17); for (let i = 0; i < 5; i++) put(box(0.3, 0.008, 0.008), HOOK, -1.02, F + 0.4 + i * 0.05, R.z0 + 0.18); for (let i = 0; i < 4; i++) put(box(0.3, 0.012, 0.01), '#b8b5aa', -1.02, F + 0.2 + i * 0.03, R.z0 + 0.155);
      // Bunks down the right side, with a rail and a ladder
      for (const [y, c] of [[0.36, '#5f7d99'], [1.2, '#94493f']]) { put(box(0.54, 0.06, 1.76), '#8a6238', R.x1 - 0.27, F + y, 0.46); put(b.soft(0.5, 0.12, 1.7, 0.04), c, R.x1 - 0.27, F + y + 0.09, 0.46); put(box(0.38, 0.1, 0.3), '#e9e4d6', R.x1 - 0.27, F + y + 0.19, 1.1); } for (const z of [-0.4, 1.31]) put(box(0.05, 1.5, 0.05), '#8a6238', R.x1 - 0.56, F + 0.75, z); put(box(0.03, 0.05, 1.66), '#8a6238', R.x1 - 0.56, F + 1.43, 0.46);
      lid(b, -0.85, -0.85, '#e8e8e4', '#2b2e33'); rodRack(b, -1, -0.55, ['#4a7f9c', '#d08a26', '#9c3428'], black); bench(b, -1, 0.55, 1.2, '#8a6238', '#5f7d99'); tackleBox(b, -1.08, -2.05, '#3c4a57', '#1b1d20'); pail(b, 1.06, -1.5, '#e8e8e4', '#2f5d8a');
      return { lamp: [0, 1.95, -0.9], lampColor: '#ffedd2', bright: 1.1, steady: true, halo: 0.7, trophy: [0.1, 1.93, R.z0 + 0.02, 0.92], board: '#2a2c31', cover: cover(b, '#e8e8e4', '#2b2e33') };
    }
  },

  // Mille Lacs: the biggest rental on the ice. Nine holes, bunks, a cookstove, a hockey
  // game, and the hot tub that everybody has heard about and nobody has seen.
  suite: {
    room: { x0: -1.95, x1: 1.95, z0: -3.7, z1: 1.75, top: 2.32, floor: 0.16 },
    air: { fire: 'fan', walls: 0.4, tub: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, trim = solid('#5a3d26'), oak = '#7a5636', wall = b.skin(b.boards('#c79a62', 'rgba(84,50,20,.5)', 8, 31, { across: true, knots: 0.55, grain: 0.8, vary: 0.6 }));
      const [cv, g] = b.canvas(256, 256); for (let i = 0; i < 16; i++) { g.fillStyle = (i + (i >> 2)) & 1 ? '#5f6b63' : '#6f7b72'; g.fillRect((i & 3) * 64, (i >> 2) * 64, 64, 64); } g.strokeStyle = 'rgba(20,26,22,.5)'; for (let i = 0; i <= 4; i++) { g.strokeRect(-1, i * 64, 258, 0.5); g.strokeRect(i * 64, -1, 0.5, 258); }
      b.shell({ wall, roof: b.skin(b.boards('#e2d3b4', 'rgba(110,84,46,.45)', 6, 12, { knots: 0.2, grain: 0.4, vary: 0.3 })), floor: b.skin(b.texture(cv, true), { cast: false }), trim, front: [0.12, 1.0, 1.35, 0.66], left: [-1.2, 1.0, 1.2, 0.6], right: [-2.75, 1.05, 0.8, 0.5], bars: 'cross', door: '#2f5a41', beams: [-2.7, -1.0, 0.7], beam: trim, scale: 1.3 });
      for (const x of [R.x0 + 0.02, R.x1 - 0.02]) put(box(0.07, R.top - F, 0.07), trim, x, (R.top + F) / 2, R.z0 + 0.02);
      // The hot tub: cedar staves, two hoops, and water that steams
      const tx = -1.28, tz = -3.04; for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; put(box(0.166, 0.66, 0.045), ['#9c6238', '#8a5430', '#a86d40'][i % 3], tx + Math.sin(a) * 0.55, F + 0.33, tz + Math.cos(a) * 0.55, 0, a); } for (const y of [0.16, 0.52]) put(new THREE.TorusGeometry(0.578, 0.011, 6, 40).rotateX(PI / 2), HOOK, tx, F + y, tz); put(new THREE.TorusGeometry(0.55, 0.045, 8, 40).rotateX(PI / 2), '#a86d40', tx, F + 0.68, tz);
      b.mesh(new THREE.CircleGeometry(0.52, 36), new THREE.MeshBasicMaterial({ color: '#4fb0bd' }), tx, F + 0.58, tz, 0, -PI / 2); for (const [x, z, s] of [[0.12, 0.1, 0.09], [-0.2, 0.16, 0.06], [0.24, -0.14, 0.07], [-0.08, -0.2, 0.05]]) put(new THREE.TorusGeometry(s, 0.006, 5, 20).rotateX(PI / 2), '#d6f1f2', tx + x, F + 0.587, tz + z);
      put(box(0.5, 0.05, 0.26), oak, tx - 0.12, F + 0.24, tz + 0.76, 0, -0.12); put(box(0.42, 0.22, 0.2), oak, tx - 0.12, F + 0.11, tz + 0.76, 0, -0.12); put(new THREE.SphereGeometry(0.05, 12, 8).scale(1.3, 0.8, 1), '#e8b52c', tx - 0.12, F + 0.62, tz + 0.05); put(new THREE.SphereGeometry(0.03, 10, 8), '#e8b52c', tx - 0.06, F + 0.68, tz + 0.05); put(cyl(0.004, 0.012, 0.025, 6), '#d9622a', tx - 0.025, F + 0.675, tz + 0.05, 0, 0, -PI / 2);
      b.under(tx, tz, 1.0, 1.0); b.steam(tx + 0.14, F + 0.7, tz + 0.1, 0.9); b.steam(tx - 0.16, F + 0.7, tz, 0.85, 0.5);
      sign(b, 'NO WAKE', 0.5, 0.17, tx, 1.62, R.z0 + 0.02, 0, { board: '#e8e2d0', ink: '#a3342a', font: 'bold 92px Arial,sans-serif' });
      // The kitchen: cupboards and a cookstove under the corner
      put(box(1.02, 0.8, 0.46), oak, 1.42, F + 0.4, R.z0 + 0.24); put(box(1.06, 0.035, 0.5), '#d8d2c2', 1.42, F + 0.82, R.z0 + 0.26); put(box(0.5, 0.78, 0.03), '#e9e7e0', 1.2, F + 0.41, R.z0 + 0.48); put(box(0.38, 0.28, 0.012), DARK, 1.2, F + 0.36, R.z0 + 0.5); put(cyl(0.01, 0.01, 0.4, 8), HOOK, 1.2, F + 0.57, R.z0 + 0.52, 0, 0, PI / 2);
      const y = F + 0.838, z = R.z0 + 0.27; put(box(0.48, 0.02, 0.4), '#e9e7e0', 1.2, y + 0.01, z); for (const [x, q] of [[1.09, -0.09], [1.31, -0.09], [1.09, 0.1], [1.31, 0.1]]) put(new THREE.TorusGeometry(0.066, 0.008, 6, 20).rotateX(PI / 2), DARK, x, y + 0.028, z + q); for (let i = 0; i < 4; i++) put(cyl(0.016, 0.016, 0.02, 12), DARK, 1.05 + i * 0.1, F + 0.72, R.z0 + 0.505, PI / 2);
      put(cyl(0.12, 0.1, 0.04, 22), DARK, 1.31, y + 0.05, z + 0.1); put(box(0.18, 0.02, 0.03), DARK, 1.47, y + 0.06, z + 0.16, 0, -0.4); put(cyl(0.075, 0.09, 0.13, 20), '#2f5d8a', 1.09, y + 0.1, z - 0.09); put(new THREE.TorusGeometry(0.06, 0.007, 6, 18, PI), DARK, 1.09, y + 0.17, z - 0.09); thermos(b, 1.68, y, z - 0.08, '#a3342a'); mug(b, 1.62, y, z + 0.1, '#e8e2d0'); mug(b, 1.78, y, z + 0.08, '#2f5a41');
      b.under(1.42, R.z0 + 0.24, 1.02, 0.46); put(b.soft(0.2, 0.28, 0.018, 0.008), '#a3342a', 1.1, F + 0.45, R.z0 + 0.535); for (const q of [0.03, 0.07]) put(box(0.202, 0.012, 0.02), '#efe6d2', 1.1, F + 0.32 + q, R.z0 + 0.536);
      // A gas furnace under the window
      put(box(0.5, 0.62, 0.16), '#8d857a', 0.12, F + 0.42, R.z0 + 0.09); put(box(0.4, 0.3, 0.02), DARK, 0.12, F + 0.46, R.z0 + 0.175); b.embers(0.34, 0.24, 0.12, F + 0.46, R.z0 + 0.19); for (let i = 0; i < 5; i++) put(box(0.38, 0.008, 0.008), HOOK, 0.12, F + 0.36 + i * 0.05, R.z0 + 0.2); for (let i = 0; i < 4; i++) put(box(0.38, 0.012, 0.01), '#6d665c', 0.12, F + 0.16 + i * 0.03, R.z0 + 0.175);
      // Hockey on the television
      put(box(0.05, 0.52, 0.86), DARK, R.x1 - 0.05, 1.66, -1.35); const tv = b.picture(0.78, 0.44, 512, R.x1 - 0.08, 1.66, -1.35, -PI / 2, (g, W, H) => {
        g.fillStyle = '#e9f1f6'; g.fillRect(0, 0, W, H); g.fillStyle = '#2b3a4a'; g.fillRect(0, 0, W, H * 0.2); for (let i = 0; i < 170; i++) { g.fillStyle = ['#8a4a3a', '#3d5a7a', '#c9b48a', '#4c5a3c', '#1c242c'][i % 5]; g.fillRect(i * 41 % W, (i * 17 % 40) / 40 * H * 0.17, 9, 8); } g.fillStyle = '#d9b23a'; g.fillRect(0, H * 0.25, W, 6); g.fillStyle = '#b3302a'; g.fillRect(W * 0.62, H * 0.27, 7, H); g.strokeStyle = '#2f5d9a'; g.lineWidth = 6; g.beginPath(); g.ellipse(W * 0.3, H * 0.72, 86, 34, 0, 0, 7); g.stroke();
        for (const [x, y, c] of [[0.2, 0.6, '#1f4d3a'], [0.36, 0.72, '#a3302a'], [0.5, 0.5, '#1f4d3a'], [0.72, 0.64, '#a3302a'], [0.84, 0.46, '#1f4d3a']]) { const X = x * W, Y = y * H; g.fillStyle = '#20262c'; g.fillRect(X - 8, Y + 20, 7, 24); g.fillRect(X + 5, Y + 20, 7, 24); g.fillStyle = c; g.fillRect(X - 13, Y - 12, 27, 34); g.beginPath(); g.arc(X, Y - 19, 9, 0, 7); g.fill(); g.strokeStyle = '#6b4a2e'; g.lineWidth = 4; g.beginPath(); g.moveTo(X + 8, Y); g.lineTo(X + 32, Y + 42); g.stroke(); }
        g.fillStyle = 'rgba(16,22,30,.85)'; g.fillRect(16, H - 44, 210, 32); g.fillStyle = '#fff'; g.font = 'bold 22px Arial,sans-serif'; g.textBaseline = 'middle'; g.fillText('HOME 3  AWAY 2', 26, H - 27);
      });
      // Bunks on the right, a long bench on the left, and seven more holes
      for (const [y, c] of [[0.36, '#a3342a'], [1.22, '#2f5a41']]) { put(box(0.66, 0.06, 1.84), oak, R.x1 - 0.33, F + y, 0.8); put(b.soft(0.62, 0.12, 1.78, 0.04), c, R.x1 - 0.33, F + y + 0.09, 0.8); put(box(0.46, 0.1, 0.32), '#e9e4d6', R.x1 - 0.33, F + y + 0.19, 1.48); } for (const z of [-0.12, 1.7]) put(box(0.06, 1.55, 0.06), oak, R.x1 - 0.68, F + 0.77, z); put(box(0.03, 0.05, 1.8), oak, R.x1 - 0.68, F + 1.45, 0.8);
      bench(b, -1, 0.55, 2.1, oak, '#7c2f28'); rodRack(b, -1, 0.3, ['#2f5a41', '#a3342a', '#4a7f9c', '#d08a26', DARK], trim); coat(b, -1, 1.25, ['#3f6b52', null, '#2a3a30', '#c9a36a'], 1.45);
      for (const [x, z] of [[-1.25, -1.0], [-1.25, -1.9], [-0.95, -0.3], [1.15, -1.0], [1.15, -1.95], [0.85, -0.3], [0.62, -2.6]]) lid(b, x, z, '#2f5a41'); tackleBox(b, -1.66, -0.75, '#a3342a', '#6d2a22'); pail(b, 1.62, -0.62, '#e8e8e4', '#2f5a41');
      const lamp = hangLamp(b, 0.34, 1.86, -1.85, '#2f5a41'); return { lamp: near(lamp), bright: 1.15, trophy: [0.12, 2.05, R.z0 + 0.02, 0.9], board: '#4a3220', cover: cover(b, '#2f5a41'), live: t => tv.material.emissive.set('#8f9aa3').multiplyScalar(0.94 + 0.07 * Math.sin(t * 1.9) * Math.sin(t * 0.7)) };
    }
  },

  // Big Winnie: a plain day shack. White walls, two benches and six holes. Someone from the
  // resort came by at dawn to light the heater.
  dayshack: {
    room: { x0: -1.2, x1: 1.2, z0: -2.75, z1: 0.95, top: 2.06, floor: 0.12 },
    air: { fire: 'tank', walls: 0.55 },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, trim = solid('#6b7f74'), pine = '#b08a5c', wall = b.skin(b.boards('#d5dcd2', 'rgba(96,110,100,.4)', 2, 41, { knots: 0, grain: 0.25, vary: 0.25 }));
      b.shell({ wall, roof: b.skin(b.boards('#c9b48f', 'rgba(100,76,40,.5)', 3, 42, { knots: 0.3, grain: 0.6, vary: 0.4 })), floor: b.skin(b.boards('#7d776c', 'rgba(40,36,30,.6)', 4, 43, { knots: 0.1, grain: 0.5 }), { cast: false }), trim, front: [-0.1, 1.0, 0.95, 0.5], left: [-1.3, 1.0, 0.75, 0.48], right: [-1.3, 1.0, 0.75, 0.48], bars: 'slide', door: '#6b7f74', beams: [-1.9, -0.5], beam: b.skin(b.boards(pine, 'rgba(60,32,12,.5)', 2, 44)) });
      for (const x of [R.x0 + 0.02, R.x1 - 0.02]) put(box(0.07, R.top - F, 0.07), trim, x, (R.top + F) / 2, R.z0 + 0.02);
      buddy(b, 0.88, -2.42, -0.5, '#a3342a'); put(cyl(0.12, 0.12, 0.34), '#e4e6e2', 1.02, F + 0.17, -1.95); put(cyl(0.035, 0.05, 0.08), HOOK, 1.02, F + 0.38, -1.95);
      bench(b, -1, -0.1, 1.7, pine, '#4a5d6b'); bench(b, 1, -0.1, 1.7, pine, '#4a5d6b'); put(box(0.7, 0.03, 0.18), trim, -0.72, F + 0.86, R.z0 + 0.1); const y = F + 0.876, z = R.z0 + 0.1; thermos(b, -0.95, y, z, '#4a7f9c'); mug(b, -0.74, y, z, '#e8e8e4'); mug(b, -0.58, y, z, '#d08a26');
      // Rattle reels: a spool on the wall for each spare hole, with a bell in it
      for (const [s, z] of [[-1, -1.95], [-1, -0.45], [1, -1.95], [1, -0.45]]) { const x = s < 0 ? R.x0 : R.x1, k = -s; put(box(0.03, 0.16, 0.1), pine, x + k * 0.015, 0.95, z); put(cyl(0.06, 0.06, 0.05, 20), '#d9b23a', x + k * 0.07, 0.95, z, 0, 0, PI / 2); for (const q of [0.04, 0.1]) put(cyl(0.075, 0.075, 0.008, 20), '#a3342a', x + k * q, 0.95, z, 0, 0, PI / 2); }
      for (const [x, z] of [[-0.78, -1.2], [0.72, -1.25], [-0.62, -0.42], [0.62, -0.42]]) lid(b, x, z, '#c9b48f', '#4a4f4a');
      // Somebody left a game of cribbage half played
      { const x = -0.98, z = -0.62, y = F + 0.524; put(box(0.09, 0.016, 0.36), '#8a5c34', x, y + 0.008, z, 0, 0.12); for (const [u, v, c] of [[-0.02, -0.08, '#c8472b'], [-0.02, -0.02, '#c8472b'], [0.02, 0.04, '#f4f1ea'], [0.02, 0.09, '#f4f1ea']]) put(cyl(0.004, 0.004, 0.035, 6), c, x + u, y + 0.03, z + v); for (let i = 0; i < 4; i++) put(box(0.062, 0.003, 0.088), '#f4f1ea', x + 0.13, y + 0.003 + i * 0.002, z - 0.05 + i * 0.03, 0, 0.5 - i * 0.24); put(box(0.02, 0.002, 0.025), '#b3302a', x + 0.13, y + 0.0105, z + 0.04, 0, -0.2); }
      sign(b, '14', 0.26, 0.22, 0.72, 1.62, R.z0 + 0.02, 0, { board: '#e8e2d0', ink: '#2b3a34', font: 'bold 300px Arial,sans-serif' }); pail(b, -0.98, -2.35, '#d9b23a'); tackleBox(b, 0.98, -1.35, '#4a5d6b', '#33424c');
      return { lamp: near(hangLamp(b, 0.3, 1.74, -1.5, null)), trophy: [-0.1, 1.84, R.z0 + 0.02, 0.72], board: '#8a6a44', cover: cover(b, '#c9b48f', '#4a4f4a') };
    }
  },

  // Superior: a flip-over on a sled. It goes up in a minute and comes home every night,
  // because the ice out here moves.
  flipover: {
    room: { x0: -1.1, x1: 1.1, z0: -3.0, z1: 0.85, top: 1.98, floor: 0 },
    air: { fire: 'tank', walls: 0.8, cloth: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, red = cloth(b, '#9c3f38', false), black = cloth(b, '#2a2d33', false), X0 = R.x0, X1 = R.x1;
      // The shape from the side, back to front. Every corner is a pole.
      const rib = [[0.85, -0.12], [0.9, 1.15], [0.5, 1.8], [-0.7, 1.98], [-1.75, 1.88], [-2.66, 1.5], [-3.0, -0.12]];
      for (let i = 0; i < rib.length - 1; i++) { const [z, y] = rib[i], [z2, y2] = rib[i + 1], at = (u, v) => [X0 + (X1 - X0) * u, y + (y2 - y) * v, z + (z2 - z) * v];
        b.sheet(i === 2 || i === 3 ? black : red, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], i === 5 ? [[at(0.16, 0.14), at(0.84, 0.14), at(0.84, 0.47), at(0.16, 0.47)]] : []); }
      for (const x of [X0, X1]) b.sheet(red, rib.map(([z, y]) => [x, y, z]), [[[x, 0.84, -2.45], [x, 0.84, -1.45], [x, 1.36, -1.45], [x, 1.36, -2.3]]]);
      for (const [z, y] of rib.slice(1, 6)) { b.pole('#b9c0c6', [X0 + 0.04, y - 0.05, z], [X1 - 0.04, y - 0.05, z], 0.014); for (const x of [X0 + 0.04, X1 - 0.04]) b.pole('#b9c0c6', [x, y - 0.05, z], [x, 0.36, 0.5], 0.014); }
      // Snow banked on the skirt keeps the wind out
      const rng = makeRng(9); for (const [x, z, w, d] of [[X0 + 0.11, -1.1, 0.16, 3.9], [X1 - 0.11, -1.1, 0.16, 3.9], [0, -2.87, 2.2, 0.16]]) { const g = new THREE.CapsuleGeometry(0.13, Math.max(w, d) - 0.26, 4, 18); if (w > d) g.rotateZ(PI / 2); else g.rotateY(PI).rotateX(PI / 2); g.scale(1, 0.75, 1); put(g, '#dfe8f0', x, 0.05 + rng.range(0, 0.02), z); }
      // The sled it folds into, with its seat, behind you
      put(box(1.7, 0.3, 0.72), '#16181b', 0, 0.17, 0.42); put(box(1.76, 0.03, 0.78), '#24272b', 0, 0.33, 0.42); for (const x of [-0.42, 0.42]) { put(box(0.56, 0.08, 0.42), '#7f8b96', x, 0.44, 0.46); put(box(0.56, 0.42, 0.07), '#7f8b96', x, 0.66, 0.7); put(box(0.56, 0.09, 0.075), '#d9772e', x, 0.78, 0.699); }
      buddy(b, -0.84, -1.62, 0.95); pail(b, 0.86, -1.75, '#e2e4e0', '#c96a1e'); tackleBox(b, 0.88, -1.05, '#31343a', '#c96a1e'); thermos(b, 0.8, 0.03, -2.3); put(cyl(0.05, 0.05, 0.36, 14), '#b3372a', -0.86, 0.12, -1.05, PI / 2 - 0.15, 0.3);
      // A marine radio on the tackle box, tuned to the wind warnings
      put(b.soft(0.075, 0.15, 0.045, 0.012), '#e0b23c', 0.86, 0.32, -1.17, 0, -0.7); put(box(0.05, 0.035, 0.004), new THREE.MeshBasicMaterial({ color: '#ffb35a' }), 0.845, 0.35, -1.152, 0, -0.7); put(cyl(0.004, 0.006, 0.16, 6), DARK, 0.884, 0.47, -1.15);
      // Ice picks and a rope hang within reach. This is Superior.
      put(new THREE.TorusGeometry(0.11, 0.018, 8, 26), '#e0b23c', X1 - 0.05, 1.42, -0.95, 0, PI / 2); put(new THREE.TorusGeometry(0.1, 0.018, 8, 26), '#e0b23c', X1 - 0.08, 1.41, -0.93, 0, PI / 2 + 0.1); for (const z of [-0.72, -0.64]) { put(cyl(0.014, 0.014, 0.12, 10), '#c8472b', X1 - 0.05, 1.36, z); put(cyl(0.002, 0.004, 0.05, 6), HOOK, X1 - 0.05, 1.28, z); }
      const tilt = Math.atan2(0.34, 1.62), y = 1.39, z = -2.65; return { lamp: near(hangLamp(b, 0.3, 1.62, -1.7, null, '#f3f6ff')), lampColor: '#f2f1ea', bright: 0.8, steady: true, halo: 0.75, trophy: [0, y, z, 0.5, tilt], photo: true, board: '#f2efe6', apply: daylight([red, 0.5], [black, 0.25]) };
    }
  },

  // Rice Lake: a shack somebody knocked together from plywood and a barrel stove.
  plywood: {
    room: { x0: -1.15, x1: 1.15, z0: -2.9, z1: 0.85, top: 1.98, floor: 0.09 },
    air: { fire: 'wood', walls: 0.55 },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, stud = solid('#d2ab74'), [cv, g] = b.canvas(512, 512), rng = makeRng(17);
      g.fillStyle = '#c79f67'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { const y = rng.next() * 512, a = rng.range(6, 34); g.strokeStyle = `rgba(110,66,26,${rng.range(0.06, 0.2)})`; g.lineWidth = rng.range(1, 5); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(130, y + a, 200, y - a, 256, y + a * 0.5); g.bezierCurveTo(330, y + a, 400, y - a, 512, y); g.stroke(); } for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(84,46,18,.5)'; g.beginPath(); g.ellipse(rng.next() * 512, rng.next() * 512, 16, 7, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(48,26,10,.75)'; g.fillRect(0, 0, 3, 512); g.fillRect(0, 0, 512, 3);
      const ply = b.skin(b.texture(cv, true)); b.shell({ wall: ply, roof: ply, floor: b.skin(b.boards('#a98a62', 'rgba(20,12,6,.95)', 5, 9, { across: true, knots: 1 }), { cast: false }), trim: stud, front: [0.28, 1.0, 0.72, 0.46], left: [-1.75, 1.0, 0.55, 0.42], right: [-1.5, 1.0, 0.55, 0.42], bars: 'cross', door: '#4d6b52', beams: [-2.4, -1.6, -0.8, 0.0], beam: stud, scale: 1.22, rim: solid('#b98d55') });
      // Bare studs, the way it was left
      const H = R.top - F; for (const x of [-1.05, -0.45, 0.95]) put(box(0.045, H, 0.08), stud, x, F + H / 2, R.z0 + 0.04); put(box(b.W, 0.045, 0.08), stud, 0, F + 0.72, R.z0 + 0.041); for (const s of [-1, 1]) { const x = s < 0 ? R.x0 + 0.04 : R.x1 - 0.04; for (const z of [-2.4, -1.05, -0.45, 0.3]) put(box(0.08, H, 0.045), stud, x, F + H / 2, z); }
      // Barrel stove
      const x = -0.94, z = -2.52; for (const k of [-0.15, 0.15]) put(box(0.25, 0.18, 0.03), DARK, x, F + 0.09, z + k); put(cyl(0.165, 0.165, 0.52, 26), '#5a2f22', x, F + 0.33, z, PI / 2); for (const k of [-0.25, -0.08, 0.09, 0.255]) put(new THREE.TorusGeometry(0.166, 0.008, 6, 30), '#4a261c', x, F + 0.33, z + k); put(cyl(0.12, 0.12, 0.02, 22), DARK, x, F + 0.32, z + 0.265, PI / 2); b.embers(0.14, 0.13, x, F + 0.32, z + 0.28, 0, true); b.under(x, z, 0.3, 0.5); put(cyl(0.055, 0.055, R.top - F - 0.5), '#3a3d41', x, (R.top + F + 0.5) / 2, z - 0.12); logs(b, -0.95, -1.75);
      // Season tallies in pencil, and a sign with a sense of humor
      b.picture(0.42, 0.5, 256, R.x0 + 0.004, 1.42, -0.75, PI / 2, (g, W, H) => { g.drawImage(cv, 0, 0, W, H); g.fillStyle = g.strokeStyle = '#3a3532'; g.lineWidth = 3; g.font = '24px cursive'; ['walleye', 'pike', 'crappie', 'excuses'].forEach((t, i) => { const y = 44 + i * 72; g.fillText(t, 14, y); const n = [7, 4, 11, 24][i]; for (let k = 0; k < n; k++) { const q = 20 + (k % 5 === 4 ? k - 4 : k) * 8.6 + (k / 5 | 0) * 6; g.beginPath(); if (k % 5 === 4) { g.moveTo(q - 6, y + 34); g.lineTo(q + 32, y + 14); } else { g.moveTo(q, y + 12); g.lineTo(q + 1, y + 36); } g.stroke(); } }); });
      { const at = [R.x1 - 0.05, 1.18, -2.1]; put(new THREE.TorusGeometry(0.13, 0.038, 10, 28).rotateY(PI / 2), '#efe9dc', ...at); for (let i = 0; i < 4; i++) put(new THREE.TorusGeometry(0.13, 0.0395, 10, 6, 0.42).rotateZ(i * PI / 2 + 0.57).rotateY(PI / 2), '#c8382c', ...at); }
      sign(b, 'RICE LAKE YACHT CLUB', 0.74, 0.12, 0.28, 0.9, R.z0 + 0.09, 0, { board: '#e6dcc4', ink: '#2f4a5e', font: 'bold 38px Georgia,serif' });
      put(box(0.36, 0.03, 0.16), stud, 0.92, F + 0.75, R.z0 + 0.16); thermos(b, 0.98, F + 0.765, R.z0 + 0.16, '#7d2f28'); mug(b, 0.82, F + 0.765, R.z0 + 0.17, '#e8e8e4'); pail(b, 0.94, -1.5, '#e2e4e0', '#4d6b52'); tackleBox(b, 0.96, -0.85, '#7a7f84', '#5b6066'); bench(b, 1, 0.25, 1.1, '#d2ab74', '#4d5a3c'); coat(b, -1, 0.05, ['#c9382c', '#2a1a1a', '#ead9b4', '#d8c08e'], 1.36);
      put(cyl(0.012, 0.012, 0.09, 8), HOOK, 0.36, R.top - 0.06, -1.6); return { lamp: near(lantern(b, 0.36, 1.66, -1.6)), lampColor: '#ffc27c', bright: 0.92, halo: 0.6, trophy: [0.28, 1.76, R.z0 + 0.02, 0.86], board: '#8f6a3e', cover: cover(b, '#c79f67', '#6b4a2e') };
    }
  },

  // Minnetonka: nicer than most apartments. White shiplap, walnut, brass and a gas fire.
  lodge: {
    room: { x0: -1.6, x1: 1.6, z0: -3.3, z1: 1.3, top: 2.34, floor: 0.16 },
    air: { fire: 'gas', walls: 0.25 },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, brass = '#c79a4a', navy = '#22384f', white = solid('#f4f1ea');
      b.shell({ wall: b.skin(b.boards('#ece8de', 'rgba(70,66,58,.42)', 7, 12, { across: true, knots: 0, grain: 0.16, vary: 0.22 })), roof: b.skin(b.boards('#e2ddd0', 'rgba(90,84,70,.4)', 6, 4, { knots: 0, grain: 0.15, vary: 0.25 })), floor: b.skin(b.boards('#5b3a26', 'rgba(18,8,4,.8)', 7, 5, { across: true, knots: 0.15, grain: 0.8, vary: 0.7 }), { cast: false }), trim: solid('#1d1f22'), front: [0.25, 0.92, 2.1, 0.8], left: [-1.75, 0.92, 1.0, 0.8], right: [-1.75, 0.92, 1.0, 0.8], bars: 'six', door: navy, beams: [-2.5, -1.1, 0.3], beam: solid('#5b3a26'), rim: brass, scale: 1.25 });
      // Gas fire in a stone surround
      const x = -1.2, z = -2.88, ry = 0.62, s = Math.sin(ry), c = Math.cos(ry), at = (u, v, w) => [x + u * c + w * s, F + v, z - u * s + w * c]; put(box(0.78, 0.92, 0.22), '#8d8a86', ...at(0, 0.46, 0), 0, ry); const rng = makeRng(4); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { const w = rng.range(0.2, 0.25), v = 0.075 + i * 0.15, u = (k - 1) * 0.255 + (i & 1 ? 0.02 : -0.02); if (Math.abs(u) < 0.2 && v > 0.2 && v < 0.66) continue; put(box(w, 0.135, 0.03), ['#a19d97', '#7e7b78', '#918a80', '#aaa59c'][rng.int(0, 3)], ...at(u, v, 0.115), 0, ry); }
      put(box(0.5, 0.44, 0.03), '#17181a', ...at(0, 0.42, 0.118), 0, ry); b.embers(0.42, 0.34, ...at(0, 0.41, 0.14), ry, true); put(box(0.9, 0.05, 0.32), '#5b3a26', ...at(0, 0.945, 0.03), 0, ry); mug(b, ...at(0.28, 0.97, 0.05), '#22384f'); put(cyl(0.03, 0.045, 0.16, 16), brass, ...at(-0.25, 1.05, 0.05));
      // A bar under the window
      put(box(1.75, 0.72, 0.38), navy, 0.68, F + 0.36, R.z0 + 0.19); put(box(1.82, 0.04, 0.44), '#efece4', 0.68, F + 0.745, R.z0 + 0.22); for (const q of [0.03, 0.46, 0.9, 1.33]) { put(box(0.38, 0.56, 0.014), '#2b4560', q, F + 0.38, R.z0 + 0.387); put(cyl(0.007, 0.007, 0.13, 8), brass, q + 0.12, F + 0.56, R.z0 + 0.41); } b.pole(brass, [-0.18, F + 0.14, R.z0 + 0.47], [1.54, F + 0.14, R.z0 + 0.47], 0.014);
      const y = F + 0.766, bz = R.z0 + 0.22; put(cyl(0.085, 0.07, 0.17, 24), '#c9ced3', 1.32, y + 0.085, bz); put(cyl(0.028, 0.034, 0.2, 14), '#2f4d3d', 1.33, y + 0.2, bz, 0, 0, 0.25); put(cyl(0.012, 0.014, 0.09, 10), brass, 1.3, y + 0.33, bz, 0, 0, 0.25); put(box(0.2, 0.3, 0.2), '#1d1f22', 0.92, y + 0.15, bz); put(box(0.12, 0.05, 0.02), brass, 0.92, y + 0.24, bz + 0.105); mug(b, 0.7, y, bz + 0.04, '#f4f1ea'); mug(b, 0.57, y, bz, '#f4f1ea');
      // Leather, a rug, and the game on the wall
      const leather = '#7a4426', soft = b.soft; put(soft(0.62, 0.26, 0.66, 0.05), leather, 1.2, F + 0.28, -0.3); put(soft(0.52, 0.14, 0.58, 0.05), '#8a5030', 1.17, F + 0.455, -0.3); put(soft(0.18, 0.72, 0.74, 0.07), leather, 1.49, F + 0.5, -0.3); for (const k of [-0.36, 0.36]) put(soft(0.62, 0.44, 0.15, 0.06), leather, 1.19, F + 0.38, -0.3 + k); put(soft(0.11, 0.3, 0.32, 0.05), '#22384f', 1.36, F + 0.68, -0.24, 0, 0.12, 0.3); b.under(1.22, -0.3, 0.62, 0.8); b.under(0.68, R.z0 + 0.19, 1.75, 0.38); b.under(x, z, 0.78, 0.24, ry); for (const [i, k] of [[0.95, -0.55], [0.95, -0.05]]) put(cyl(0.02, 0.014, 0.16, 8), brass, i, F + 0.08, k); put(soft(0.3, 0.025, 0.62, 0.01), '#b9b2a0', 1.1, F + 0.53, -0.3);
      const rug = b.picture(1.5, 1.05, 384, 0, F + 0.007, -0.35, 0, (g, W, H) => { g.fillStyle = '#7c2f33'; g.fillRect(0, 0, W, H); [['#e0d2b4', 12], ['#22384f', 22], ['#e0d2b4', 40]].forEach(([k, m]) => { g.strokeStyle = k; g.lineWidth = 6; g.strokeRect(m, m, W - 2 * m, H - 2 * m); }); g.fillStyle = '#e0d2b4'; for (let i = 0; i < 5; i++) { const x = W * (i + 1) / 6; g.beginPath(); g.moveTo(x, H * 0.34); g.lineTo(x + 24, H / 2); g.lineTo(x, H * 0.66); g.lineTo(x - 24, H / 2); g.fill(); } }, -PI / 2); rug.receiveShadow = true;
      put(box(0.05, 0.56, 0.96), '#121417', R.x0 + 0.03, 1.5, -0.45); const tv = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ map: (() => { const [cv, g] = b.canvas(256, 144); g.fillStyle = '#dfe9f0'; g.fillRect(0, 0, 256, 144); g.strokeStyle = '#c0392f'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 144); g.stroke(); g.strokeStyle = '#2f5d8a'; g.beginPath(); g.moveTo(60, 0); g.lineTo(60, 144); g.moveTo(196, 0); g.lineTo(196, 144); g.stroke(); g.strokeStyle = '#c0392f'; g.lineWidth = 2; g.beginPath(); g.arc(128, 72, 24, 0, 7); g.stroke(); const r = makeRng(6); for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? '#1d4a34' : '#8c2430'; g.fillRect(20 + r.next() * 216, 14 + r.next() * 112, 5, 9); } return b.texture(cv); })(), color: '#b9c4cc' })); tv.position.set(R.x0 + 0.058, 1.5, -0.45); tv.rotation.y = PI / 2; b.group.add(tv);
      b.pole(brass, [0.3, 1.98, -1.95], [0.3, 1.98, -1.35], 0.012); put(cyl(0.008, 0.008, R.top - 1.98, 8), brass, 0.3, (R.top + 1.98) / 2, -1.65); for (const k of [-1.95, -1.65, -1.35]) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff0d2' })); g.position.set(0.3, 1.9, k); b.group.add(g); }
      return { lamp: [0.3, 1.8, -0.9], lampColor: '#ffecd0', bright: 1.15, steady: true, halo: 0.95, trophy: [0.25, 2.12, R.z0 + 0.02, 1], board: '#22384f', cover: cover(b, '#5b3a26', brass) };
    }
  },

  // Leech: Grandpa's house. Green paint, checked curtains, and three generations of stuff.
  family: {
    room: { x0: -1.42, x1: 1.42, z0: -3.05, z1: 1.0, top: 2.1, floor: 0.12 },
    air: { fire: 'wood', walls: 0.45, radio: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, cream = solid('#ddd0ad'), green = '#5d7a5c', win = [-1.5, 1.0, 0.8, 0.56], [cv, g] = b.canvas(256, 256), rng = makeRng(12);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.fillStyle = (i + k) & 1 ? '#8f4238' : '#d8ccae'; g.fillRect(i * 64, k * 64, 64, 64); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(50,36,22,${rng.range(0.03, 0.12)})`; g.beginPath(); g.ellipse(rng.next() * 256, rng.next() * 256, rng.range(2, 15), rng.range(1, 6), rng.range(0, 3), 0, 7); g.fill(); }
      b.shell({ wall: b.skin(b.boards('#c9b585', 'rgba(80,60,30,.55)', 11, 14, { knots: 0.2, grain: 0.7, vary: 0.6 })), roof: b.skin(b.boards('#b79a63', 'rgba(70,48,20,.6)', 9, 6)), floor: b.skin(b.texture(cv, true), { cast: false }), trim: cream, front: [0.2, 1.0, 1.3, 0.56], left: win, right: win, bars: 'cross', proud: 0.024, door: green, beams: [-2.35, -0.9, 0.4] });
      // Beadboard to the sill, under a chair rail
      const bead = b.skin(b.boards('#6b8a68', 'rgba(28,44,28,.6)', 14, 8, { knots: 0, grain: 0.25, vary: 0.3 }), { cast: false }), H = 0.8; put(box(b.W, H, 0.02), bead, 0, F + H / 2, R.z0 + 0.011); put(box(b.W, 0.05, 0.05), cream, 0, F + H, R.z0 + 0.025); for (const s of [-1, 1]) { const x = s < 0 ? R.x0 : R.x1; put(box(0.02, H, b.D), bead, x - s * 0.011, F + H / 2, (R.z0 + R.z1) / 2); put(box(0.05, 0.05, b.D), cream, x - s * 0.025, F + H, (R.z0 + R.z1) / 2); }
      // Checked curtains on a wire
      const check = (g, W, H) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(176,40,34,.5)'; for (let i = 0; i < W; i += 32) g.fillRect(i, 0, 16, H); for (let i = 0; i < H; i += 32) g.fillRect(0, i, W, 16); const q = g.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, i & 1 ? 'rgba(40,10,10,.28)' : 'rgba(255,255,255,.1)'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
      const top = F + 1.56; if (!b.draped) { for (const s of [-1, 1]) b.picture(0.3, 0.68, 192, 0.2 + s * 0.56, top - 0.28, R.z0 + 0.085, 0, check); b.picture(1.42, 0.16, 768, 0.2, top - 0.02, R.z0 + 0.1, 0, check); } b.pole(HOOK, [-0.6, top + 0.07, R.z0 + 0.09], [1.0, top + 0.07, R.z0 + 0.09], 0.006); for (const s of [-1, 1]) b.picture(0.92, 0.16, 512, s < 0 ? R.x0 + 0.09 : R.x1 - 0.09, top - 0.02, -1.5, -s * PI / 2, check);
      // Potbelly stove
      const x = -1.04, z = -2.55, iron = '#1d1f22'; for (const [i, k] of [[-0.13, -0.1], [0.13, -0.1], [0, 0.15]]) put(cyl(0.02, 0.012, 0.16, 8), iron, x + i, F + 0.08, z + k); const pts = [[0.17, 0], [0.2, 0.05], [0.16, 0.12], [0.235, 0.26], [0.235, 0.36], [0.17, 0.52], [0.2, 0.56], [0.2, 0.59], [0.06, 0.61]].map(([r, y]) => new THREE.Vector2(r, y)); put(new THREE.LatheGeometry(pts, 28), iron, x, F + 0.14, z); const ry = 0.55; put(box(0.21, 0.2, 0.03), '#2f3337', x + 0.235 * Math.sin(ry), F + 0.45, z + 0.235 * Math.cos(ry), 0, ry); b.embers(0.15, 0.13, x + 0.255 * Math.sin(ry), F + 0.45, z + 0.255 * Math.cos(ry), ry, true); put(cyl(0.055, 0.055, R.top - F - 0.74), iron, x, (R.top + F + 0.74) / 2, z); put(cyl(0.075, 0.09, 0.16, 20), '#4a7f9c', x + 0.09, F + 0.83, z + 0.08); put(cyl(0.02, 0.03, 0.03), DARK, x + 0.09, F + 0.925, z + 0.08); logs(b, -1.16, -1.95); b.under(x, z, 0.4, 0.4); b.steam(x + 0.09, F + 0.98, z + 0.08, 0.2);
      // Slippers, warming
      for (const [q, a] of [[-1.67, 0.1], [-1.53, -0.08]]) { put(new THREE.SphereGeometry(0.05, 12, 8).scale(2.3, 0.45, 1), '#5a3a26', -1.16, F + 0.024, q, 0, a); put(new THREE.SphereGeometry(0.052, 12, 8).scale(1.25, 0.95, 1), '#8f3a30', -1.1, F + 0.04, q, 0, a); put(new THREE.TorusGeometry(0.036, 0.013, 6, 14).rotateX(PI / 2).scale(1.3, 1, 1), '#e6dcc4', -1.17, F + 0.055, q, 0, a); } b.under(-1.14, -1.6, 0.24, 0.26, 0, 0.4);
      // Family on the wall
      const snap = (w, h, x, y, z, ry, sky, land, who) => { const s = Math.sin(ry), c = Math.cos(ry); put(box(w + 0.05, h + 0.05, 0.02), '#4b3a2a', x, y, z, 0, ry); b.picture(w, h, 128, x + s * 0.012, y, z + c * 0.012, ry, (g, W, H) => { g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = land; g.fillRect(0, H * 0.62, W, H); g.fillStyle = 'rgba(60,60,50,.5)'; for (let i = 0; i < W; i += 7) g.fillRect(i, H * 0.62 - 6 - (i * 13 % 9), 4, 14); who.forEach(([u, k], i) => { g.fillStyle = ['#5a4630', '#6e3a30', '#3c4a58'][i % 3]; g.beginPath(); g.ellipse(W * u, H * 0.8, 11 * k, 25 * k, 0, 0, 7); g.fill(); g.fillStyle = '#c9a07e'; g.beginPath(); g.arc(W * u, H * 0.8 - 31 * k, 7.5 * k, 0, 7); g.fill(); }); g.fillStyle = 'rgba(190,140,60,.22)'; g.fillRect(0, 0, W, H); }); };
      snap(0.2, 0.26, -0.74, 1.42, R.z0 + 0.02, 0, '#d8d2bc', '#efe9d8', [[0.35, 1], [0.68, 0.7]]); snap(0.28, 0.2, R.x1 - 0.02, 1.52, -0.72, -PI / 2, '#cfd6d2', '#ece8da', [[0.25, 0.8], [0.5, 0.9], [0.75, 0.6]]); snap(0.18, 0.24, R.x1 - 0.02, 1.48, -0.36, -PI / 2, '#d6ccb0', '#e9e2cc', [[0.5, 1]]); snap(0.24, 0.18, R.x0 + 0.02, 1.5, -0.7, PI / 2, '#c9d2d6', '#efece2', [[0.4, 0.8], [0.62, 0.8]]);
      sign(b, 'GRANDPA\'S HOUSE\nEST. 1961', 0.5, 0.17, R.x0 + 0.03, 1.22, -0.35, PI / 2, { font: 'bold 44px Georgia,serif' });
      put(box(1.5, 0.035, 0.18), cream, 0.45, F + 0.88, R.z0 + 0.12); const y = F + 0.898, sz = R.z0 + 0.12; radio(b, 0.95, y, sz, '#6b3a26'); mug(b, 0.62, y, sz, '#4a7f9c'); mug(b, 0.49, y, sz + 0.01, '#e8e8e4'); put(cyl(0.06, 0.06, 0.13, 18), '#9c3428', 0.22, y + 0.065, sz); put(cyl(0.062, 0.062, 0.014, 18), '#e0b23c', 0.22, y + 0.135, sz);
      bench(b, 1, 0.1, 1.5, '#5d7a5c', '#8a6a4a'); const Q = ['#9c3428', '#d9b23a', '#33506b', '#e6dcc4', '#5d7a5c']; for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) put(box(0.138, 0.012, 0.15), Q[(i * 2 + k * 3) % 5], R.x1 - 0.35 + i * 0.14, F + 0.52, -0.5 + k * 0.152); tackleBox(b, -1.2, -1.15, '#7a3a2a', '#5a2a1e'); pail(b, 1.16, -1.5, '#c9ced3', '#6b4a2e'); coat(b, -1, 0.3, ['#4f8a5a', '#1f3d36', '#e6d6b0', '#c9a066'], 1.4);
      return { lamp: near(lantern(b, 0.36, 1.7, -1.7, '#c79a4a')), lampColor: '#ffc680', halo: 0.65, trophy: [0.2, 1.94, R.z0 + 0.02, 0.8], cover: cover(b, '#5d7a5c', '#4b3a2a') };
    }
  },

  // Vermilion: a little log cabin. Round logs, a stone hearth, snowshoes and a paddle.
  cabin: {
    room: { x0: -1.42, x1: 1.42, z0: -3.05, z1: 1.0, top: 2.18, floor: 0.12 },
    air: { fire: 'wood', walls: 0.35, creaks: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, front = [0.3, 0.84, 1.1, 0.63], side = [-1.5, 0.84, 0.8, 0.63], [cv, g] = b.canvas(256, 512), rng = makeRng(19);
      g.fillStyle = '#a06f3e'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 150; i++) { const x = rng.next() * 256; g.strokeStyle = `rgba(${rng.chance(0.6) ? '62,32,12' : '222,170,110'},${rng.range(0.06, 0.24)})`; g.lineWidth = rng.range(0.6, 3); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); g.stroke(); } for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(58,28,10,.55)'; g.beginPath(); g.ellipse(rng.next() * 256, rng.next() * 512, 8, 13, 0, 0, 7); g.fill(); }
      const log = b.skin(b.texture(cv, true)), trim = solid('#7a4f2b');
      b.shell({ wall: solid('#a3906a'), roof: b.skin(b.boards('#9b6d3d', 'rgba(50,26,10,.7)', 7, 6)), floor: b.skin(b.boards('#7d5836', 'rgba(26,12,4,.85)', 4, 5, { across: true, knots: 1 }), { cast: false }), trim, front, left: side, right: side, bars: 'cross', proud: 0.064, door: '#3f5a4a' });
      // Logs lie over the chinking, and stop at the windows
      const r = 0.105, n = Math.ceil((R.top - F) / (r * 2)); for (const [ax, at, from, to, w] of [['x', R.z0, R.x0, R.x1, front], ['z', R.x0, R.z0, R.z1, side], ['z', R.x1, R.z0, R.z1, side], ['x', R.z1, R.x0, R.x1, null]]) for (let i = 0; i < n; i++) {
        const y = F + r + i * r * 2, open = w && y + r * 0.8 > F + w[1] && y - r * 0.8 < F + w[1] + w[3], runs = open ? [[from, w[0] - w[2] / 2 - 0.05], [w[0] + w[2] / 2 + 0.05, to]] : at === R.z1 ? [[from, 0.08], [0.92, to]] : [[from, to]], k = r * (1 + 0.05 * Math.sin(i * 2.4 + at));
        for (const [a, c] of runs) if (c - a > 0.04) { const m = at < 0 ? -0.045 : 0.045; b.pole(log, ax === 'x' ? [a, y, at + m] : [at + m, y, a], ax === 'x' ? [c, y, at + m] : [at + m, y, c], k, 14); } }
      for (const z of [-2.3, -0.9, 0.45]) b.pole(log, [R.x0, R.top - 0.07, z], [R.x1, R.top - 0.07, z], 0.075, 14); b.pole(log, [0, R.top - 0.02, R.z0], [0, R.top - 0.02, R.z1], 0.05, 12);
      // Stove on a stone hearth
      const st = ['#8b8783', '#74706e', '#9a948b', '#66636a', '#a39a8c']; for (const [w, d, x, z] of [[0.95, 0.42, -0.98, -2.85], [0.68, 0.54, -1.12, -2.37]]) put(box(w, 0.05, d), '#5c5a58', x, F + 0.02, z); const mortar = '#57534f', HT = 1.25; put(box(1.0, HT, 0.16), mortar, R.x0 + 0.5, F + HT / 2, R.z0 + 0.1); put(box(0.16, HT, 1.0), mortar, R.x0 + 0.1, F + HT / 2, R.z0 + 0.5);
      for (const left of [0, 1]) for (let row = 0; row < 8; row++) for (let u = 0.02 + (row & 1) * 0.08; u < 0.98;) { const w = Math.min(rng.range(0.15, 0.24), 1.02 - u), g = new THREE.IcosahedronGeometry(1, 1); g.scale(left ? 0.05 : w * 0.54, 0.083, left ? w * 0.54 : 0.05); const at = u + w / 2; put(g, st[rng.int(0, 4)], left ? R.x0 + 0.18 : R.x0 + at, F + 0.08 + row * 0.155, left ? R.z0 + at : R.z0 + 0.18, 0, 0, rng.range(-0.08, 0.08)); u += w; } put(box(1.02, 0.05, 0.26), '#7a4f2b', R.x0 + 0.51, F + HT + 0.02, R.z0 + 0.14);
      woodStove(b, -0.935, -2.6, 0.6, { w: 0.34, h: 0.42, d: 0.27, y: R => R.floor + 0.045 });
      // Coffee, on since five
      { const x = -0.9, z = -2.49, y = F + 0.66; put(cyl(0.045, 0.062, 0.13, 18), '#2f5d8a', x, y + 0.065, z); put(cyl(0.015, 0.046, 0.03, 16), '#2f5d8a', x, y + 0.145, z); put(cyl(0.01, 0.01, 0.018, 8), DARK, x, y + 0.167, z); put(new THREE.TorusGeometry(0.036, 0.007, 6, 14), '#2f5d8a', x - 0.065, y + 0.075, z); b.steam(x, y + 0.22, z, 0.2); }
      // Snowshoes crossed on the right wall, a paddle on the left
      for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(0.14, 0.011, 7, 30); g.scale(0.8, 1.75, 1); put(g, '#b98a55', R.x1 - 0.09 - (s > 0 ? 0.02 : 0), 1.42, -0.55, 0, -PI / 2, s * 0.5); for (let i = -4; i <= 4; i++) { const l = 0.11 * Math.sqrt(1 - (i / 5) ** 2), q = i * 0.047, a = s * 0.5, p = (u, v) => [R.x1 - 0.09, 1.42 + u * Math.sin(a) + v * Math.cos(a), -0.55 + u * Math.cos(a) - v * Math.sin(a)]; b.pole('#e2d3b0', p(-l, q), p(l, q), 0.0035, 5); } }
      b.pole('#a8713c', [R.x0 + 0.11, 1.42, 0.62], [R.x0 + 0.11, 1.56, -0.55], 0.015); { const g = new THREE.SphereGeometry(0.1, 16, 12); g.scale(0.14, 0.75, 2.4); put(g, '#a8713c', R.x0 + 0.11, 1.585, -0.75, 0.12); }
      put(box(1.15, 0.05, 0.19), trim, 0.55, F + 0.7, R.z0 + 0.16); const y = F + 0.725, z = R.z0 + 0.17; thermos(b, 1.0, y, z, '#3f5a4a'); mug(b, 0.82, y, z, '#22384f'); mug(b, 0.69, y, z, '#22384f'); put(cyl(0.05, 0.05, 0.1, 16), '#c9ced3', 0.3, y + 0.05, z); { const d = new THREE.SphereGeometry(0.09, 16, 10); d.scale(1.5, 0.6, 0.75); put(d, '#4a5240', 0.1, y + 0.05, z); put(new THREE.SphereGeometry(0.04, 12, 10), '#1f4a38', 0.21, y + 0.12, z); put(new THREE.ConeGeometry(0.014, 0.05, 8), '#d9b23a', 0.262, y + 0.115, z, 0, 0, -PI / 2); }
      // A wool blanket over the bunk
      bench(b, 1, 0.12, 1.5, '#8a5c34', '#a5352c'); for (const [k, c] of [[-0.42, '#1d1f22'], [-0.3, '#1d1f22'], [0.52, '#1d1f22'], [0.64, '#1d1f22']]) put(b.soft(0.428, 0.088, 0.06, 0.03), c, R.x1 - 0.21, F + 0.482, 0.12 + k); tackleBox(b, -1.14, -1.1, '#6b4a2e', '#4b3320'); pail(b, 1.1, -1.5, '#8a5c34', '#5a3a20');
      return { lamp: near(lantern(b, 0.36, 1.72, -1.7, '#22384f')), lampColor: '#ffc277', halo: 0.75, trophy: [0.3, 1.82, R.z0 + 0.14, 0.88], cover: cover(b, '#8a5c34', '#4b3320') };
    }
  },

  // Fish Lake: a rented dark house. No big windows and dark walls, the way spearers build
  // them, so the hole glows like a green lamp in the floor.
  darkhouse: {
    room: { x0: -1.22, x1: 1.22, z0: -2.95, z1: 0.95, top: 2.04, floor: 0.12 },
    air: { fire: 'tank', walls: 0.3, radio: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, dark = b.skin(b.boards('#5c665b', 'rgba(8,12,10,.7)', 6, 31, { knots: 0.25, grain: 0.7, vary: 0.5 })), pine = solid('#a8854f'), peep = [-1.95, 1.2, 0.46, 0.3];
      b.shell({ wall: dark, roof: b.skin(b.boards('#474d48', 'rgba(8,10,8,.7)', 5, 7, { knots: 0.2 })), floor: b.skin(b.boards('#75624a', 'rgba(20,14,8,.85)', 5, 9, { across: true }), { cast: false }), trim: pine, left: peep, right: peep, bars: 'none', door: '#a8854f', beams: [-2.1, -0.7, 0.5], beam: pine });
      // Light comes up through the ice
      const [gc, gg] = b.canvas(128, 128), q = gg.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(190,255,214,.9)'); q.addColorStop(0.35, 'rgba(110,226,170,.5)'); q.addColorStop(1, 'rgba(40,120,90,0)'); gg.fillStyle = q; gg.fillRect(0, 0, 128, 128);
      const glow = new THREE.MeshBasicMaterial({ map: b.texture(gc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), pool = b.mesh(new THREE.PlaneGeometry(1.9, 1.7), glow, 0, F + 0.04, -1.62, 0, -PI / 2, 5); let shine = 0.85;
      // The resort's propane heater on the wall, its line, and the tank
      put(box(0.4, 0.5, 0.1), '#8d949b', -0.86, F + 0.72, R.z0 + 0.06); put(box(0.34, 0.4, 0.02), DARK, -0.86, F + 0.72, R.z0 + 0.118); b.embers(0.28, 0.32, -0.86, F + 0.72, R.z0 + 0.132); for (let i = 0; i < 5; i++) put(box(0.32, 0.007, 0.007), HOOK, -0.86, F + 0.6 + i * 0.06, R.z0 + 0.15);
      put(cyl(0.14, 0.14, 0.3, 24), '#e4e6e2', -0.98, F + 0.17, -2.62); put(new THREE.SphereGeometry(0.14, 20, 10, 0, 7, 0, PI / 2).scale(1, 0.5, 1), '#e4e6e2', -0.98, F + 0.32, -2.62); put(cyl(0.075, 0.075, 0.07, 16), '#c9ced3', -0.98, F + 0.41, -2.62); b.under(-0.98, -2.62, 0.22, 0.22); b.pole(DARK, [-0.98, F + 0.42, -2.62], [-0.72, F + 0.46, R.z0 + 0.05], 0.009, 6); put(cyl(0.045, 0.045, R.top - F - 0.97), '#6d747a', -0.86, (R.top + F + 0.97) / 2, R.z0 + 0.07);
      // House rules, a number, and somebody's old spear with its rope
      sign(b, 'HOUSE 7\nHEAT OFF. DOOR SHUT. GOOD LUCK!', 0.78, 0.32, R.x0 + 0.012, 1.4, 0.3, PI / 2, { board: '#e8dfc8', ink: '#7c2620', font: 'bold 40px Georgia,serif' });
      const sx = R.x1 - 0.07; b.pole('#b98a55', [sx, 0.75, -0.75], [sx, 1.72, -0.75], 0.013); put(box(0.02, 0.03, 0.26), HOOK, sx, 0.74, -0.75); for (let i = 0; i < 5; i++) put(cyl(0.006, 0.003, 0.24, 6), HOOK, sx, 0.62, -0.87 + i * 0.06); put(new THREE.TorusGeometry(0.1, 0.014, 8, 26), '#d9b23a', sx, 1.36, -0.45, 0, PI / 2);
      // Carved decoys, hung up to dry
      [['#c8472b', '#efe6d2', 0.5], ['#d9b23a', '#3f6b4c', 0.72], ['#4a7f9c', '#e8e8e4', 0.94]].forEach(([c, d, x], i) => { const y = 1.7 - i * 0.05, z = -2.32, g = new THREE.SphereGeometry(0.075, 16, 10); g.scale(1.45, 0.5, 0.42); put(g, c, x, y, z, 0, 0.3); const h = new THREE.SphereGeometry(0.036, 12, 8); h.scale(1.1, 0.85, 0.9); put(h, d, x - 0.085, y, z + 0.026, 0, 0.3); put(new THREE.ConeGeometry(0.035, 0.06, 4).rotateZ(PI / 2).scale(1, 1, 0.3), d, x + 0.12, y, z - 0.037, 0, 0.3); b.pole(HOOK, [x, y + 0.03, z], [x, R.top, z], 0.002, 4); });
      put(box(0.9, 0.035, 0.2), pine, 0.72, F + 0.74, R.z0 + 0.12); const y = F + 0.758, z = R.z0 + 0.13; thermos(b, 1.04, y, z, '#9c3428'); mug(b, 0.86, y, z, '#e8e8e4'); radio(b, 0.52, y, z, '#4f6a5a');
      bench(b, 1, 0.2, 1.3, '#a8854f', '#566b52'); bench(b, -1, 0.2, 1.3, '#a8854f', '#566b52'); lid(b, -0.72, -0.78, '#d9b23a'); rodRack(b, -1, -0.72, ['#d9b23a', '#c8472b', '#e8e8e4'], pine); pail(b, 0.98, -1.5, '#e8e8e4', '#9c3428'); tackleBox(b, 0.98, -1.98, '#5a4632', '#3c2e20');
      return { lamp: hangLamp(b, 0.3, 1.74, -1.5, '#d9b23a'), lampColor: '#ffd8a0', bright: 1.45, halo: 0.75, trophy: [0.22, 1.79, R.z0 + 0.02, 0.72], board: '#a8854f', cover: cover(b, '#d9b23a', DARK), apply: id => { shine = { morning: 0.6, day: 0.9, night: 0.36 }[id]; },
        // The water moves, and so does its light
        live: t => { glow.opacity = shine * (0.93 + 0.05 * Math.sin(t * 0.9) + 0.04 * Math.sin(t * 2.3 + 1)); pool.scale.set(1 + 0.025 * Math.sin(t * 0.7), 1 + 0.03 * Math.sin(t * 0.53 + 2), 1); } };
    }
  },

  // Pike Lake: a homemade portable. Canvas on a pine frame, over a plywood floor that is
  // also the sled. Someone built it in a garage, and has been patching it since.
  homemade: {
    room: { x0: -1.12, x1: 1.12, z0: -2.85, z1: 0.8, top: 1.92, floor: 0.08 },
    air: { fire: 'tank', walls: 0.7, cloth: true },
    build(b) {
      const { put, box, cyl, R, solid } = b, F = R.floor, duck = cloth(b, '#a8946a', false), lid2 = cloth(b, '#8a7a58', false), pine = solid('#d2a76c'), side = [-1.75, 0.86, 0.72, 0.42], mid = (R.z0 + R.z1) / 2; duck.map.repeat.set(0.9, 0.9);
      b.shell({ wall: duck, roof: lid2, floor: b.skin(b.boards('#b99662', 'rgba(70,44,18,.55)', 2, 17, { knots: 1, grain: 1.2, vary: 0.4 }), { cast: false }), trim: pine, front: [0.1, 0.84, 1.0, 0.44], left: side, right: side, bars: 'none', door: '#6b7a58', beams: [] });
      // The frame: 2x2 pine, bolted at the corners, with a brace in every wall
      const s = 0.038, H = R.top - F, bar = (a, c) => { const g = box(s, V3(a).distanceTo(V3(c)), s); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(c).sub(V3(a)).normalize())); const m = V3(a).add(V3(c)).multiplyScalar(0.5); put(g, pine, m.x, m.y, m.z); };
      const X = [R.x0 + 0.03, R.x1 - 0.03]; for (const x of X) { for (const z of [R.z0 + 0.03, -1.2, R.z1 - 0.04]) bar([x, F, z], [x, R.top, z]); bar([x, R.top - 0.03, R.z0 + 0.05], [x, R.top - 0.03, R.z1 - 0.06]); bar([x, F + 0.05, -1.15], [x, R.top - 0.08, R.z1 - 0.09]); }
      for (const z of [R.z0 + 0.035, -1.2, 0.1]) bar([R.x0 + 0.05, R.top - 0.075, z], [R.x1 - 0.05, R.top - 0.075, z]); for (const [x, z] of [[X[0], R.z0 + 0.06], [X[1], R.z0 + 0.06], [X[0], -1.2], [X[1], -1.2]]) for (const y of [F + 0.1, R.top - 0.03]) put(cyl(0.011, 0.011, 0.02, 8), HOOK, x - Math.sign(x) * 0.028, y, z, 0, 0, PI / 2);
      // Patches: an old pair of jeans, a feed sack, and duct tape
      const patch = (w, h, x, y, z, ry, c, t) => b.picture(w, h, 128, x, y, z, ry, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.strokeStyle = t; g.lineWidth = 3; g.setLineDash([9, 6]); g.strokeRect(7, 7, W - 14, H - 14); }); patch(0.3, 0.24, R.x1 - 0.008, 0.62, -0.62, -PI / 2, '#4d6480', '#e6d6a8'); patch(0.22, 0.28, R.x0 + 0.008, 0.6, -0.72, PI / 2, '#8a4a36', '#e6d6a8'); patch(0.34, 0.06, -0.66, 0.66, R.z0 + 0.008, 0, '#b9bfc4', '#b9bfc4');
      sign(b, 'MARK III\nTHE FIRST TWO SANK', 0.52, 0.19, 0.2, 0.71, R.z0 + 0.01, 0, { board: '#b39d70', ink: '#3f2d16', font: 'bold 54px Courier,monospace' });
      // Hinges and rope handles on the floor, which folds up into the sled
      for (const x of [-0.8, 0.8]) for (const z of [-0.92, 0.3]) put(box(0.16, 0.008, 0.05), HOOK, x, F + 0.006, z); for (const x of X) put(new THREE.TorusGeometry(0.09, 0.012, 6, 18, PI), '#d9c07a', x - Math.sign(x) * 0.04, F + 0.04, 0.5, 0, PI / 2);
      buddy(b, -0.84, -1.72, 0.9, '#a8482a'); b.under(0.84, -2.5, 0.4, 0.3, -0.2); b.under(0.86, -2.06, 0.2, 0.14);
      // The live well: a cooler with an air pump on it, run from the battery beside it
      put(box(0.4, 0.3, 0.3), '#2b6a8c', 0.84, F + 0.16, -2.5, 0, -0.2); put(box(0.42, 0.05, 0.32), '#e8ecec', 0.84, F + 0.335, -2.5, 0, -0.2); put(box(0.1, 0.07, 0.07), '#c8472b', 0.78, F + 0.395, -2.48, 0, -0.2); put(box(0.2, 0.17, 0.14), DARK, 0.86, F + 0.095, -2.06); for (const [x, c] of [[0.8, '#c8472b'], [0.92, '#3a3d41']]) put(cyl(0.016, 0.016, 0.03, 10), c, x, F + 0.19, -2.06); b.pole('#c8472b', [0.8, F + 0.2, -2.06], [0.76, F + 0.4, -2.44], 0.005, 5);
      // A plank seat across two crates, a spud bar, and lunch
      for (const x of [-0.62, 0.62]) { put(box(0.32, 0.32, 0.32), '#a77b45', x, F + 0.165, 0.42); for (const y of [0.09, 0.23]) put(box(0.33, 0.02, 0.33), '#7d5a30', x, F + y, 0.42); } put(box(1.9, 0.04, 0.3), pine, 0, F + 0.35, 0.42); put(box(0.8, 0.06, 0.28), '#9c3428', 0, F + 0.4, 0.42);
      b.pole(HOOK, [R.x1 - 0.1, F + 0.02, -0.98], [R.x1 - 0.1, 1.38, -1.08], 0.012, 8); put(box(0.012, 0.16, 0.05), '#c9ced3', R.x1 - 0.1, F + 0.08, -0.985); tackleBox(b, -0.9, -1.05, '#3f6b4c', '#2c4a36'); thermos(b, -0.96, F, -2.6, '#3f6b4c'); mug(b, -0.86, F, -2.68, '#d08a26'); pail(b, 0.92, -1.5, '#e8e8e4', '#e8e8e4');
      return { lamp: near(lantern(b, 0.36, 1.58, -1.75, '#3f6b4c')), lampColor: '#ffc47c', bright: 1.15, halo: 0.75, trophy: [0.1, 1.62, R.z0 + 0.03, 0.55], photo: true, board: '#efe6d2', cover: cover(b, '#d2a76c', '#7d5a30'), apply: daylight([duck, 0.5], [lid2, 0.4]) };
    }
  },

  // Gull: a pop-up hub tent, big enough for the whole crew and their snacks.
  hub: {
    room: { x0: -1.5, x1: 1.5, z0: -3.05, z1: 0.95, top: 2.12, floor: 0 },
    air: { fire: 'tank', walls: 0.75, cloth: true },
    build(b) {
      const { put, box, cyl, R } = b, blue = cloth(b, '#41718f', true), grey = cloth(b, '#3a3f47', true), X = [R.x0, R.x1], Z = [R.z0, R.z1], T = R.top - 0.08, cz = (Z[0] + Z[1]) / 2, rod = '#e6e8ea';
      // Each wall is four sheets that meet at a hub, popped outward
      const wall = (A, B, out, wins) => {
        const mid = [(A[0] + B[0]) / 2 + out[0] * 0.2, 0.84, (A[1] + B[1]) / 2 + out[1] * 0.2], c = [[A[0], -0.12, A[1]], [B[0], -0.12, B[1]], [B[0], T, B[1]], [A[0], T, A[1]]], on = (i, u, v) => { const p = c[i], q = c[(i + 1) % 4]; return mid.map((m, k) => m + (p[k] + (q[k] - p[k]) * u - m) * v); };
        for (let i = 0; i < 4; i++) b.sheet(i === 0 ? grey : blue, [c[i], c[(i + 1) % 4], mid], (wins[i] ?? []).map(w => w.map(([u, v]) => on(i, u, v)))); for (const p of c) b.pole(rod, p.map((v, k) => v - (k === 1 ? 0 : out[k ? 1 : 0] * 0.03)), mid.map((v, k) => v - (k === 1 ? 0 : out[k ? 1 : 0] * 0.03)), 0.009, 6); put(cyl(0.05, 0.05, 0.04, 14), '#1b1d20', mid[0] - out[0] * 0.04, mid[1], mid[2] - out[1] * 0.04, out[1] ? PI / 2 : 0, 0, out[0] ? PI / 2 : 0);
      };
      const up = [[0.2, 0.62], [0.2, 0.3], [0.8, 0.3], [0.8, 0.62]], low = [[0.46, 0.36], [0.46, 0.8], [0.72, 0.8], [0.72, 0.36]], flip = low.map(([u, v]) => [1 - u, v]);
      wall([X[0], Z[0]], [X[1], Z[0]], [0, -1], { 1: [low], 2: [up], 3: [flip] }); wall([X[1], Z[0]], [X[1], Z[1]], [1, 0], { 2: [up], 3: [flip] }); wall([X[0], Z[1]], [X[0], Z[0]], [-1, 0], { 1: [low], 2: [up] }); wall([X[1], Z[1]], [X[0], Z[1]], [0, 1], {});
      const peak = [0, R.top + 0.16, cz]; for (const [A, B] of [[[X[0], Z[0]], [X[1], Z[0]]], [[X[1], Z[0]], [X[1], Z[1]]], [[X[1], Z[1]], [X[0], Z[1]]], [[X[0], Z[1]], [X[0], Z[0]]]]) { b.sheet(grey, [[A[0], T, A[1]], [B[0], T, B[1]], peak]); b.pole(rod, [A[0], T - 0.03, A[1]], [0, peak[1] - 0.04, cz], 0.009, 6); } put(cyl(0.06, 0.06, 0.04, 14), '#1b1d20', 0, peak[1] - 0.05, cz);
      for (const [x, z, w, d] of [[X[0] + 0.1, cz, 0.16, b.D], [X[1] - 0.1, cz, 0.16, b.D], [0, Z[0] + 0.1, b.W, 0.16]]) { const g = new THREE.CapsuleGeometry(0.13, Math.max(w, d) - 0.26, 4, 18); if (w > d) g.rotateZ(PI / 2); else g.rotateY(PI).rotateX(PI / 2); g.scale(1, 0.75, 1); put(g, '#dfe8f0', x, 0.05, z); }
      // A string of lights around the top, unless you brought your own
      if (!b.strung) { const bulbs = ['#ffd27a', '#ff8a5a', '#8fd0ff', '#ffe9b0', '#9be08a'], P = [[X[0] + 0.06, Z[1]], [X[0] + 0.06, Z[0] + 0.08], [X[1] - 0.06, Z[0] + 0.08], [X[1] - 0.06, Z[1]]]; let last = null, i = 0; for (let k = 0; k < 3; k++) for (let j = 0; j <= 10; j++) { const u = j / 10, p = [P[k][0] + (P[k + 1][0] - P[k][0]) * u, T - 0.06 - 0.13 * Math.sin(PI * (u * 2 % 1)), P[k][1] + (P[k + 1][1] - P[k][1]) * u]; if (last) b.pole('#1f3a2c', last, p, 0.004, 5); last = p; if (j % 2) { const c = bulbs[i++ % 5], m = (b.lit ??= {})[c] ??= new THREE.MeshBasicMaterial({ color: c }); put(new THREE.SphereGeometry(0.022, 10, 8), m, p[0], p[1] - 0.03, p[2]); } } }
      buddy(b, -1.2, -1.95, 0.8, '#b3372a');
      // Camp chairs, a cooler, and a table with lunch
      const chair = (x, z, ry, c) => { const s = Math.sin(ry), k = Math.cos(ry), at = (u, y, w) => [x + u * k + w * s, y, z - u * s + w * k]; b.put(box(0.5, 0.03, 0.44), c, ...at(0, 0.42, 0), 0, ry); b.put(box(0.5, 0.52, 0.03), c, ...at(0, 0.72, -0.24), 0, ry); for (const u of [-0.26, 0.26]) { b.put(box(0.06, 0.02, 0.42), DARK, ...at(u, 0.64, 0), 0, ry); b.pole(HOOK, at(u, 0.03, 0.2), at(u, 0.96, -0.25), 0.011, 6); b.pole(HOOK, at(u, 0.03, -0.22), at(u, 0.64, 0.2), 0.011, 6); } }; chair(1.1, -0.55, -1.15, '#c9803f'); chair(-1.12, -0.5, 1.15, '#4a6f8c');
      put(box(0.44, 0.27, 0.28), '#c0392f', 1.12, 0.17, -1.72, 0, -0.35); put(box(0.46, 0.07, 0.3), '#efece4', 1.12, 0.34, -1.72, 0, -0.35); put(box(0.62, 0.025, 0.36), '#8d949b', 0.86, 0.5, -2.62); for (const [x, z] of [[0.6, -2.5], [1.12, -2.5], [0.6, -2.76], [1.12, -2.76]]) put(cyl(0.012, 0.012, 0.48, 6), DARK, x, 0.26, z); b.under(1.12, -1.72, 0.44, 0.28, -0.35); for (const [u, c] of [[-0.12, '#58a96a'], [-0.03, '#d9772e'], [0.06, '#8a4fa8']]) { put(box(0.05, 0.095, 0.035), c, 1.12 + u, 0.422, -1.72 + u * 0.36, 0, -0.35); put(cyl(0.003, 0.003, 0.05, 5), '#f4f1ea', 1.132 + u, 0.49, -1.72 + u * 0.36, 0, 0, -0.25); } thermos(b, 1.06, 0.512, -2.65, '#c96a1e'); mug(b, 0.9, 0.512, -2.58, '#e8e8e4'); put(cyl(0.1, 0.085, 0.06, 20), '#efece4', 0.7, 0.542, -2.62); for (const [x, z] of [[0.67, -2.63], [0.72, -2.6], [0.7, -2.65]]) put(box(0.04, 0.015, 0.05), '#d9a23a', x, 0.58, z, 0.3, x * 9, 0.2);
      return { lamp: [0, 1.7, cz + 0.3], lampColor: '#ffd9a0', bright: 1.6, halo: 0.75, trophy: [0, 1.93, R.z0 + 0.09, 0.55], photo: true, board: '#f2efe6', apply: daylight([blue, 0.62], [grey, 0.3]) };
    }
  }
};
