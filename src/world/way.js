import * as THREE from 'three';
import { atmo } from './atmo.js';
import { stakeGeometry, tapeColor } from './trace.js';

// What you see on a Survival ride: the staked road, and a tall flag and a shack where you are going.
// The lake is flat out here, and the snow follows the sled, so there is no end to ride off of.
export const FLAT = 0.07;
export class Trail {
  constructor(W, night) {
    const root = this.root = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = (x, y, z) => new THREE.Vector3(x, y, z), mat = (color, o) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o })), put = (geo, m, list) => { const o = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, z, s = 1, turn = 0], i) => o.setMatrixAt(i, M.compose(V(x, FLAT, z), Q.setFromEuler(E.set(0, turn, 0)), V(s, s, s)))); o.frustumCulled = false; root.add(o); };
    const R = W.road; if (R.length) {
      // Packed snow, soft at the edges
      const pos = [], col = [], ix = [], at = [-3.6, -2.4, 2.4, 3.6], stakes = [];
      R.forEach(([x, z], i) => {
        const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
        at.forEach((o, k) => { pos.push(x + nx * o, FLAT + 0.012, z + nz * o); col.push(0.46, 0.56, 0.66, k % 3 ? 0.62 : 0); if (i && k < 3) { const q = i * 4 + k; ix.push(q - 4, q, q - 3, q, q + 1, q - 3); } });
        if (i % 5 === 2) for (const s of [-1, 1]) stakes.push([x + nx * s * 4.4, z + nz * s * 4.4, 1.3 + (i * 7 % 5) * 0.06, i]);
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); g.computeVertexNormals();
      const m = new THREE.Mesh(g, atmo(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); m.frustumCulled = false; root.add(m);
      // Wooden stakes on both sides, taller than the ones by a fishing spot because you come up on them fast
      const { stake, tape } = stakeGeometry(); put(stake, mat('#fff', { vertexColors: true }), stakes); put(tape, atmo(new THREE.MeshBasicMaterial({ color: tapeColor(night ? 1 : 0) })), stakes);
    }
    const spot = new THREE.Group(); spot.position.set(0, FLAT, -W.long - 7); root.add(spot); const add = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; spot.add(o); return o; };
    add(new THREE.BoxGeometry(3.4, 2.2, 2.6), mat('#8f2b22'), 5, 1.1, -2); add(new THREE.BoxGeometry(3.8, 0.16, 3), mat('#eef3f8'), 5, 2.28, -2); add(new THREE.BoxGeometry(0.8, 0.6, 0.05), new THREE.MeshBasicMaterial({ color: night ? '#ffc46b' : '#d9a45a' }), 5, 1.35, -0.68);
    add(new THREE.CylinderGeometry(0.07, 0.09, 9, 8), mat('#c9b48a'), 0, 4.5, 0); this.flag = add(new THREE.PlaneGeometry(2.8, 1.6, 6, 1).translate(1.4, 0, 0), mat('#ff5a1f', { emissive: '#ff5a1f', emissiveIntensity: 0.45, side: THREE.DoubleSide }), 0, 8.1, 0);
    this.lamp = add(new THREE.SphereGeometry(night ? 0.34 : 0.14, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a0', fog: false }), 0, 9.1, 0);
  }
  update(t) { this.flag.rotation.y = -0.5 + Math.sin(t * 1.7) * 0.18; }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
