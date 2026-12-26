import * as THREE from 'three';
import { makeHand, lay } from './hands.js';
import { std } from './tackle.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = Math.PI / 2;
// The snowmobile you ride from spot to spot, seen from the seat. The nose points down -z.
export class Sled {
  constructor() {
    const g = this.group = new THREE.Group(), blk = std('#17191c', { roughness: 0.7 }), dark = std('#2a2e33'), red = std('#b3281c', { roughness: 0.35 }), pale = std('#e9e4d8', { roughness: 0.4 }), steel = std('#8f999f', { metalness: 0.6, roughness: 0.35 });
    const add = (to, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); to.add(o); return o; };
    // The hood, cut from its side view and rounded at the edges
    const side = new THREE.Shape(); side.moveTo(0.42, 0.28); side.lineTo(0.42, 0.74); side.quadraticCurveTo(0.62, 0.86, 0.86, 0.78); side.quadraticCurveTo(1.34, 0.62, 1.52, 0.36); side.quadraticCurveTo(1.5, 0.25, 1.3, 0.24); side.closePath();
    const hood = (w, bevel) => new THREE.ExtrudeGeometry(side, { depth: w, bevelSize: bevel, bevelThickness: bevel * 1.6, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -w / 2).rotateY(Q);
    add(g, hood(0.36, 0.055), red, 0, 0, 0); for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.035, 0.012, 0.62), pale, s * 0.13, 0.79, -1.06, -0.3); add(g, hood(0.5, 0.02).scale(1, 0.62, 0.96), blk, 0, 0.02, 0);
    // Windshield: a smoked wrap, low enough to see over
    const glass = new THREE.CylinderGeometry(0.3, 0.36, 0.24, 20, 1, true, Math.PI - 0.95, 1.9), shield = add(g, glass, new THREE.MeshBasicMaterial({ color: '#2a3a46', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), 0, 0.9, -0.53, 0.35); shield.renderOrder = 5; const rim = new THREE.TorusGeometry(0.3, 0.006, 6, 24, 1.9).rotateX(-Q).rotateY(Q - 0.95 + 0).translate(0, 0.12, 0); shield.add(new THREE.Mesh(rim, blk));
    add(g, new THREE.BoxGeometry(0.34, 0.05, 0.2), blk, 0, 0.84, -0.56, 0.5); for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(0.042, 0.042, 0.02, 20), steel, s * 0.075, 0.872, -0.55, 0.5); add(g, new THREE.CylinderGeometry(0.036, 0.036, 0.022, 20), pale, s * 0.075, 0.874, -0.55, 0.5); this.needles ??= []; this.needles.push(add(g, new THREE.BoxGeometry(0.005, 0.004, 0.03).translate(0, 0, -0.012), red, s * 0.075, 0.888, -0.545, 0.5)); }
    add(g, new THREE.BoxGeometry(0.4, 0.24, 1.2), blk, 0, 0.52, 0.5);
    // Skis turn with the bars.
    this.skis = [-1, 1].map(s => { const k = new THREE.Group(); k.position.set(s * 0.47, 0, -1.12); g.add(k); add(k, new THREE.BoxGeometry(0.12, 0.03, 0.86), dark, 0, 0.04, 0); add(k, new THREE.BoxGeometry(0.12, 0.03, 0.26), dark, 0, 0.09, -0.53, 0.45); add(k, new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10), steel, -s * 0.05, 0.2, 0.05, 0, 0, s * 0.35); add(g, new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), steel, s * 0.33, 0.33, -1.07, 0, 0, Q + s * 0.25); return k; });
    const bars = this.bars = new THREE.Group(); bars.position.set(0, 1.0, -0.5); bars.rotation.x = 0.35; g.add(bars); this.hands = [];
    add(bars, new THREE.CylinderGeometry(0.02, 0.024, 0.2, 12), blk, 0, -0.1, 0); add(bars, new THREE.CylinderGeometry(0.013, 0.013, 0.5, 10), steel, 0, 0, 0, 0, 0, Q); add(bars, new THREE.BoxGeometry(0.16, 0.05, 0.05), blk, 0, 0.012, 0);
    for (const s of [-1, 1]) { add(bars, new THREE.CylinderGeometry(0.018, 0.018, 0.14, 14), blk, s * 0.31, 0, 0, 0, 0, Q); const m = makeHand(s, 0.018); lay(m, V(s * 0.31, 0, 0), V(-s, 0, 0), V(0, -1, -0.45), 0.018); bars.add(m); this.hands.push(m); }
    this.group.traverse(o => { o.frustumCulled = false; });
  }
  // at: { x, y, z, yaw, steer, speed, tilt, lean }
  // ahead: how far to slide it forward, so both grips fit on an upright phone
  set(o, t, ahead = 0) {
    const G = this.group, k = Math.min(1, o.speed / 15), jit = 0.004 * k; G.position.set(o.x - Math.sin(o.yaw) * ahead + Math.sin(t * 61) * jit * 0.4, o.y + Math.sin(t * 47) * jit, o.z - Math.cos(o.yaw) * ahead); G.rotation.set(o.tilt, o.yaw, o.lean, 'YXZ'); this.bars.rotation.z = 0; this.bars.rotation.y = o.steer * 0.6;
    for (const s of this.skis) s.rotation.y = o.steer * 0.5; this.needles[0].rotation.set(0.5, 2.2 - k * 4, 0); this.needles[1].rotation.set(0.5, 2.0 - (0.2 + k * 0.7) * 3.6, 0);
  }
}
