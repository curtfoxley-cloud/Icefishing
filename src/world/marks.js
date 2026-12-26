import * as THREE from 'three';

// Landmarks. Each one is built at the origin, facing you (+z), out of plain boxes that are
// folded into one mesh. A `null` color is a window that lights up at night.
const tube = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), SNOW = '#eef3f9', gable = (w, h, d) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
function shop(k, box, x, z, w, h, d, wall, roof, panes = 3) {
  k.add(box(w, h, d), wall, x, h / 2, z); k.add(gable(d + 0.8, d * 0.32, w + 0.8), roof, x, h, z, Math.PI / 2); k.add(gable(d + 0.6, d * 0.3, w + 0.6), SNOW, x, h + 0.35, z, Math.PI / 2);
  for (let i = 0; i < panes; i++) k.add(box(w / panes * 0.42, h * 0.36, 0.1), null, x + ((i + 0.5) / panes - 0.5) * w, h * 0.55, z + d / 2 + 0.04);
}
function car(k, box, x, y, z, ry, color) { k.add(box(4.4, 0.8, 1.8), color, x, y + 0.75, z, ry); k.add(box(2.4, 0.65, 1.6), '#24303a', x, y + 1.4, z, ry); k.add(box(2.3, 0.1, 1.6), SNOW, x, y + 1.76, z, ry); for (const s of [-1.4, 1.4]) k.add(tube(0.36, 0.36, 1.84, 9).rotateX(Math.PI / 2), '#15181b', x + s * Math.cos(ry), y + 0.36, z - s * Math.sin(ry), ry); }

export const MARKS = {
  // A low road bridge across a narrows, with a car on its way over.
  bridge(k, box) {
    k.add(box(64, 1.2, 8), '#a9a59c', 0, 5.2, 0); k.add(box(64, 0.16, 8.4), SNOW, 0, 5.86, 0); for (const s of [-1, 1]) { k.add(box(64, 0.12, 0.12), '#6d757c', 0, 6.9, s * 3.9); for (let i = 0; i <= 16; i++) k.add(box(0.14, 1.1, 0.14), '#6d757c', -32 + i * 4, 6.4, s * 3.9); }
    for (const x of [-21, -7, 7, 21]) { k.add(box(1.6, 4.8, 7), '#8f8b83', x, 2.4, 0); k.add(box(2.2, 0.5, 7.6), SNOW, x, 0.3, 0); }
    for (const s of [-1, 1]) k.add(box(60, 5.8, 12), '#d6e0ea', s * 62, 2.2, 0, 0, 0, s * -0.03);
    car(k, box, -9, 5.95, 1.6, 0, '#a3342a'); car(k, box, 13, 5.95, -1.6, 0, '#d9dce0');
  },
  // A small concrete dam: gates, a catwalk and the house that works them.
  dam(k, box) {
    k.add(box(46, 5.4, 3.4), '#a5a199', 0, 2.7, 0); k.add(box(46.4, 0.2, 3.8), SNOW, 0, 5.5, 0); for (let i = 0; i < 5; i++) { const x = -13 + i * 6.5; k.add(box(4.4, 4.2, 0.3), '#4c565e', x, 2.4, 1.78); k.add(box(0.7, 7.4, 1), '#8d8981', x + 3.25, 3.7, 1.9); k.add(box(0.3, 3.4, 0.3), '#39434b', x, 7, 0.8); k.add(box(1.4, 0.8, 1), '#6b7780', x, 8.6, 0.8); }
    k.add(box(34, 0.24, 1.6), '#59636b', 0, 7.5, 1.2); for (let i = 0; i <= 12; i++) k.add(box(0.1, 1, 0.1), '#39434b', -17 + i * 2.83, 8.1, 1.95); k.add(box(34, 0.08, 0.08), '#39434b', 0, 8.6, 1.95);
    shop(k, box, 20, -0.5, 7, 9.4, 5, '#8a4a3a', '#3a403f', 2); for (const s of [-1, 1]) k.add(box(70, 5.4, 12), '#d6e0ea', s * 58, 1.9, -1, 0, 0, s * -0.035);
  },
  // Boats wrapped for the winter, dock sections in a pile, and the shop that keeps them.
  marina(k, box) {
    shop(k, box, -14, -9, 22, 6.4, 11, '#e4e0d4', '#39566b', 6); k.add(box(9, 1.6, 0.2), '#2c4a68', -14, 5.1, -3.35);
    for (let i = 0; i < 7; i++) { const x = 3 + i * 5.4, c = ['#f4f6f8', '#2f62a0', '#f4f6f8', '#f4f6f8', '#2f62a0', '#f4f6f8', '#e9edf1'][i], z = -6 + i % 2 * 2; k.add(tube(1.35, 0.5, 8.6, 8).rotateX(Math.PI / 2), c, x, 2.1, z, 0.05 * (i % 3 - 1)); k.add(tube(0.2, 1.4, 1.9, 6), c, x, 3.7, z - 0.8); k.add(box(2.2, 0.3, 6), '#343a40', x, 0.7, z); }
    for (let i = 0; i < 8; i++) k.add(box(6, 0.3, 2.6), '#9a7f5c', -2 - i % 3 * 7, 0.4 + Math.floor(i / 3) * 0.42, 2 + i % 2); k.add(box(6.2, 0.16, 2.8), SNOW, -2, 1.5, 2.4);
    for (const x of [-28, -2, 24]) { k.add(tube(0.09, 0.12, 8, 6), '#4a4f55', x, 4, 1); k.add(box(0.5, 0.3, 0.5), null, x, 8, 1); }
  },
  // The old yellow excursion steamer, blocked up on shore until spring.
  steamer(k, box) {
    const Y = '#d9b23a', R = '#8a2f26', W = '#f1ead6'; k.add(box(21, 1.9, 4.4), Y, 0, 1.7, 0); for (const s of [-1, 1]) k.add(tube(2.2, 2.2, 1.9, 3), Y, s * 10.6, 1.7, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2); k.add(box(21.6, 0.3, 4.6), R, 0, 2.6, 0);
    k.add(box(18, 0.2, 5), W, 0, 4.9, 0); k.add(box(18.4, 0.22, 5.2), SNOW, 0, 5.1, 0); for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) k.add(box(0.14, 2.2, 0.14), W, -8.6 + i * 1.72, 3.8, s * 2.2); k.add(box(15, 1.5, 3.6), Y, 0, 3.5, 0); for (let i = 0; i < 8; i++) k.add(box(1.1, 0.8, 0.1), null, -6.4 + i * 1.83, 3.8, 1.84);
    k.add(box(2.6, 1.9, 2.8), W, 6, 6.1, 0); k.add(box(3.2, 0.24, 3.4), R, 6, 7.2, 0); k.add(box(1.8, 0.8, 0.1), null, 6, 6.4, 1.44); k.add(tube(0.55, 0.6, 3.4, 12), '#1f2327', 0, 6.7, 0); k.add(tube(0.62, 0.62, 0.5, 12), R, 0, 8, 0);
  },
  // A water tower. It stands behind the trees, so only the top shows.
  tower(k, box) {
    const c = '#c9d6df'; k.add(new THREE.SphereGeometry(6.4, 18, 12).scale(1, 0.78, 1), c, 0, 36, 0); k.add(tube(6.5, 6.5, 0.5, 18), '#8aa0ae', 0, 35.6, 0); k.add(new THREE.SphereGeometry(5.2, 16, 5, 0, 7, 0, 0.9), SNOW, 0, 37.2, 0); k.add(tube(1.1, 1.1, 31, 10), c, 0, 15.5, 0);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.add(tube(0.3, 0.36, 33, 6), c, Math.cos(a) * 5.6, 16.5, Math.sin(a) * 5.6); } k.add(tube(0.08, 0.08, 4, 5), '#6d757c', 0, 42, 0); k.add(box(0.7, 0.7, 0.7), null, 0, 41.6, 0);
  },
  // A brick depot by the water, and a freight standing on the line.
  depot(k, box) {
    shop(k, box, -30, -1, 20, 5, 7, '#8d5540', '#4b3a34', 5); k.add(box(24, 0.3, 11), '#4b3a34', -30, 4.6, 1); k.add(box(24.3, 0.2, 11.3), SNOW, -30, 4.85, 1); for (const x of [-40, -33, -26, -20]) k.add(box(0.3, 4.4, 0.3), '#e4dcc8', x, 2.2, 6);
    k.add(box(170, 1.1, 5), SNOW, 14, 0.4, -9); for (let i = 0; i < 9; i++) { const x = -12 + i * 14.6; k.add(box(13.4, 4, 3), ['#7a3b2a', '#4d5a62', '#7a3b2a', '#a3772c', '#6b3428', '#51615a', '#7a3b2a', '#8b9299', '#6b3428'][i], x, 4, -9); k.add(box(13.5, 0.2, 3.1), SNOW, x, 6.1, -9); k.add(box(2.4, 3.2, 0.1), '#2c2f33', x, 3.8, -7.45); for (const s of [-4.6, 4.6]) k.add(box(2.8, 0.9, 2.4), '#1b1e21', x + s, 1.5, -9); }
  },
  // A public landing: a plowed ramp with trucks and trailers left at the top.
  landing(k, box) {
    k.add(box(9, 0.5, 26), '#b9c6d3', 0, 0.2, -9, 0, 0.05); for (const s of [-1, 1]) k.add(box(2.2, 1.5, 26), SNOW, s * 5.8, 0.6, -9, 0, 0.05); ['#7c2620', '#2c3e52', '#8b9299', '#d9dce0', '#33373b', '#a3772c'].forEach((c, i) => { const x = (i - 2.5) * 7.4 + (i > 2 ? 5 : -5); car(k, box, x, 1.1, -17 - i % 2 * 5, 0.2, c); if (i % 2) k.add(box(3, 0.4, 1.4), '#4a4f55', x + 4, 1.9, -17 - i % 2 * 5, 0.2); });
    k.add(box(0.2, 3, 0.2), '#6b5a44', -8.4, 1.5, 3); k.add(box(3, 1.4, 0.14), '#6d4a2f', -8.4, 3, 3.1); k.add(box(2.6, 0.18, 0.06), '#f0e6c8', -8.4, 3.2, 3.2); k.add(box(2.2, 0.18, 0.06), '#f0e6c8', -8.4, 2.8, 3.2); k.add(tube(0.09, 0.12, 8, 6), '#4a4f55', 8.4, 4, 0); k.add(box(0.5, 0.3, 0.5), null, 8.4, 8, 0.2);
  },
  // The spar that warns summer boats off a reef: white, with orange bands.
  marker(k, box) { k.add(tube(0.9, 1.5, 1.6, 8), '#8f8b83', 0, 0.7, 0); k.add(tube(0.95, 0.95, 0.2, 8), SNOW, 0, 1.55, 0); k.add(tube(0.2, 0.22, 4.2, 9), '#f1efe8', 0, 3.6, 0); for (const y of [2.5, 4.7]) k.add(tube(0.225, 0.225, 0.4, 9), '#e8691c', 0, y, 0); k.add(tube(0.02, 0.24, 0.4, 9), SNOW, 0, 5.85, 0); },
  // The giant walleye that a town put up by the lake.
  bigfish(k, box) {
    k.add(box(12, 1.6, 5), '#8f8b83', 0, 0.8, 0); k.add(box(12.2, 0.3, 5.2), SNOW, 0, 1.7, 0); for (const x of [-2.4, 2.4]) k.add(tube(0.25, 0.3, 2, 8), '#5d656c', x, 2.7, 0);
    const ball = (a, b, c) => new THREE.SphereGeometry(1, 16, 10).scale(a, b, c), fin = (pts, d = 0.2) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    k.add(ball(5, 1.5, 1.05), '#a08a3c', 0, 4.9, 0); k.add(ball(4.6, 1.1, 0.95), '#e9e2c4', 0.1, 4.45, 0.02); k.add(ball(4.6, 0.8, 0.8), '#6d6430', -0.1, 5.75, 0);
    k.add(fin([[-4.4, 5.2], [-7, 6.9], [-6.2, 4.9], [-7, 3], [-4.4, 4.5]]), '#b79a45', 0, 0, 0); k.add(fin([[1.8, 6.1], [1, 7.9], [-0.9, 7.2], [-1.2, 6.2]]), '#7c7136', 0, 0, 0); k.add(fin([[-1.8, 6], [-2.2, 7.1], [-3.4, 6.6], [-3.6, 5.7]]), '#7c7136', 0, 0, 0); k.add(fin([[2.2, 4.1], [1, 2.8], [0.6, 3.8]]), '#d9a94a', 0, 0, 0.7);
    for (const s of [-1, 1]) { k.add(ball(0.34, 0.34, 0.16), '#e8ecee', 3.6, 5.35, s * 0.66); k.add(ball(0.18, 0.18, 0.12), '#15181b', 3.65, 5.35, s * 0.76); } k.add(box(1.4, 0.12, 1.5), '#5a5228', 4.3, 4.75, 0);
  },
  // An eagle's nest in the top of a dead pine.
  nest(k, box, rng) { k.add(tube(0.22, 0.5, 17, 8), '#8d867e', 0, 8.5, 0); for (let i = 0; i < 9; i++) { const y = 7 + i, a = i * 2.4, n = 2.6 - i * 0.16; k.add(tube(0.05, 0.12, n, 5), '#8d867e', Math.cos(a) * n / 2, y, Math.sin(a) * n / 2, -a, 0, Math.PI / 2 - 0.3); } k.add(tube(1.5, 0.7, 1.2, 9), '#5a4a38', 0, 15.6, 0); k.add(tube(1.4, 1.5, 0.3, 9), SNOW, 0, 16.3, 0); k.add(new THREE.SphereGeometry(0.34, 8, 6).scale(1, 1.6, 1), '#2f2620', 0.7, 17, 0.2); k.add(new THREE.SphereGeometry(0.2, 8, 6), '#f4f1ea', 0.7, 17.65, 0.24); }
};
