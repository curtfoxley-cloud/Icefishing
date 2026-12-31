import * as THREE from 'three';
import { atmo } from './atmo.js';
import { snowHeight } from './ground.js';
import { makeRng } from '../sim/rng.js';

// Thin ice on the straight way across: dark patches with one gap to steer through in every row.
// You cross toward -z. `rows` is where the rows are, `gap` how wide the safe lane is, and `drift` how
// far it can move from one row to the next, in meters.
const LAY = { rows: [28, 8, -12, -32, -50], gap: 7.5, drift: 8, wide: 58 };
// No graphics: the patches for one crossing, as { x, z, r }
// `mid` slides the whole field to another place along the ride
export function layIce(rng, far, mid = 0) {
  const out = []; let lane = rng.range(-5, 5);
  for (const z of LAY.rows) {
    if (Math.abs(z) > far - 4) continue; lane += rng.range(-1, 1) * LAY.drift; lane = Math.max(-20, Math.min(20, lane));
    for (const s of [-1, 1]) { let x = lane + s * LAY.gap / 2; while (Math.abs(x) < LAY.wide) { const r = rng.range(2.6, 4.8); x += s * r; if (Math.hypot(x, z) < far + 12) out.push({ x, z: z + mid + rng.range(-2.4, 2.4), r, row: z + mid, lane }); x += s * (r - 0.5); } }
  }
  return out;
}
// How deep you are into a patch: 0 is off it, and 1 is the middle
export const onThin = (list, x, z) => { let best = null, k = 0; for (const p of list) { const d = 1 - Math.hypot(x - p.x, z - p.z) / p.r; if (!p.open && d > k) { k = d; best = p; } } return best && { p: best, k }; };

const RING = [0, 0.35, 0.65, 0.86, 1], N = 26;
export class ThinIce {
  constructor(list, { flags, seed = 1 }) {
    this.list = list; this.root = new THREE.Group(); const rng = makeRng(seed), pos = [], col = [], ix = [], c = new THREE.Color('#16323f'), e = new THREE.Color('#47707f');
    for (const p of list) {
      const at = pos.length / 3, ph = rng.range(0, 6), wob = a => 1 + 0.09 * Math.sin(a * 3 + ph) + 0.06 * Math.sin(a * 5 - ph * 2); p.from = at;
      for (const q of RING) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = p.r * q * (q ? wob(a) : 1), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, k = c.clone().lerp(e, q * q); pos.push(x, snowHeight(x, z) + 0.03, z); col.push(k.r, k.g, k.b, q === 1 ? 0 : 0.92 - q * 0.22); }
      for (let j = 0; j < RING.length - 1; j++) for (let i = 0; i < N; i++) { const a = at + j * N + i, b = at + j * N + (i + 1) % N; ix.push(a, b, a + N, b, b + N, a + N); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); g.computeVertexNormals();
    this.ice = new THREE.Mesh(g, atmo(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.6, envMapIntensity: 0.25, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); this.ice.frustumCulled = false; this.ice.receiveShadow = true; this.root.add(this.ice);
    if (flags) this.flag();
  }
  // You walked ahead with the chisel. Two orange flags stand at the gap in each row
  flag() {
    const at = [...new Map(this.list.map(p => [p.row, p.lane]))].flatMap(([z, x]) => [-1, 1].map(s => [x + s * LAY.gap / 2, z])), M = new THREE.Matrix4(), m = (g, color) => { const o = new THREE.InstancedMesh(g, atmo(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.8, side: THREE.DoubleSide })), at.length); at.forEach(([x, z], i) => o.setMatrixAt(i, M.makeTranslation(x, snowHeight(x, z), z))); o.frustumCulled = false; this.root.add(o); };
    m(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6).translate(0, 0.95, 0), '#c9b48a'); m(new THREE.PlaneGeometry(0.62, 0.4).translate(0.32, 1.68, 0), '#ff6a2b');
  }
  // It gave way here. Open water, black to the edge
  open(p) { p.open = true; const c = this.ice.geometry.attributes.color; for (let i = 0; i < RING.length * N; i++) if (i < (RING.length - 1) * N) c.setXYZW(p.from + i, 0.004, 0.012, 0.02, 1); c.needsUpdate = true; }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
