import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmo } from './atmo.js';

// A crowd of thousands in a handful of draws. Every person is one instance of one of three
// models: detailed up close, plain farther off, and a few triangles at a distance. The
// shader seats them, stands them up, walks them and makes them cheer.
export const FLOOR = 0.062;                                        // trampled snow, see ground.js setFlat
const uni = { uCheer: { value: 0 }, uStand: { value: 0 }, uJig: { value: 0 } };
export const mood = uni;

const up = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
// One body part, from a to b, given for sitting and again for standing.
function limb(make, sit, stand, color, tint, part) {
  const pose = ([ax, ay, az, bx, by, bz]) => { A.set(ax, ay, az); B.set(bx, by, bz); const len = A.distanceTo(B), g = make(len); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize())); g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); return g; };
  let g = pose(sit), s = pose(stand ?? sit); if (g.index) { g = g.toNonIndexed(); s = s.toNonIndexed(); } g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3), tag = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); tag.set([tint, part], i * 2); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aTag', new THREE.BufferAttribute(tag, 2)); g.setAttribute('aUp', new THREE.BufferAttribute(s.attributes.position.array, 3)); return g;
}
const COAT = 1, HAT = 2, VEST = 3, ARM_L = 1, ARM_R = 2, LEG_L = 3, LEG_R = 4, BUCKET = 5;
function body(detail) {
  const P = [], cap = (r, seg) => len => (detail ? new THREE.CapsuleGeometry(r, Math.max(0.01, len), detail > 1 ? 3 : 1, seg) : new THREE.CylinderGeometry(r * 0.8, r, len + r, seg, 1, true));
  const seg = detail > 1 ? 9 : detail ? 5 : 3, ball = r => () => (detail ? new THREE.SphereGeometry(r, detail > 1 ? 10 : 6, detail > 1 ? 7 : 4) : new THREE.OctahedronGeometry(r * 1.15, 0));
  P.push(limb(cap(0.19, detail > 1 ? 11 : detail ? 6 : 4), [0, 0.54, 0, 0, 0.9, 0.05], [0, 0.94, 0, 0, 1.34, 0.01], '#fff', COAT, 0));
  P.push(limb(ball(0.115), [0, 1.14, 0.09, 0, 1.2, 0.09], [0, 1.58, 0.03, 0, 1.64, 0.03], '#d3a284', 0, 0));
  P.push(limb(detail ? () => new THREE.SphereGeometry(0.135, detail > 1 ? 11 : 6, detail > 1 ? 6 : 3, 0, 6.29, 0, 1.75) : () => new THREE.ConeGeometry(0.15, 0.2, 4, 1, true), [0, 1.19, 0.07, 0, 1.24, 0.065], [0, 1.63, 0.01, 0, 1.68, 0.005], '#fff', HAT, 0));
  if (detail) for (const s of [-1, 1]) {
    const arm = s < 0 ? ARM_L : ARM_R, leg = s < 0 ? LEG_L : LEG_R;
    P.push(limb(cap(0.062, seg), [s * 0.22, 0.98, 0.03, s * 0.17, 0.72, 0.32], [s * 0.24, 1.4, 0, s * 0.27, 0.96, 0.06], '#fff', COAT, arm)); P.push(limb(ball(0.06), [s * 0.16, 0.67, 0.37, s * 0.16, 0.7, 0.4], [s * 0.275, 0.86, 0.07, s * 0.275, 0.89, 0.07], '#4a3a2c', 0, arm));
    P.push(limb(cap(0.085, seg), [s * 0.12, 0.48, 0.04, s * 0.14, 0.48, 0.4], [s * 0.1, 0.88, 0, s * 0.11, 0.5, 0.01], '#37424e', 0, leg)); P.push(limb(cap(0.075, seg), [s * 0.14, 0.44, 0.42, s * 0.15, 0.12, 0.48], [s * 0.11, 0.48, 0.01, s * 0.12, 0.12, 0], '#37424e', 0, leg)); P.push(limb(cap(0.07, seg), [s * 0.15, 0.07, 0.46, s * 0.15, 0.07, 0.62], [s * 0.12, 0.07, 0, s * 0.13, 0.07, 0.14], '#5a4634', 0, leg));
  } else P.push(limb(() => new THREE.CylinderGeometry(0.15, 0.17, 1, 4, 1, true).scale(1, 1, 1), [0, 0, 0.2, 0, 0.5, 0.1], [0, 0, 0, 0, 0.94, 0], '#37424e', 0, 0));
  if (detail) P.push(limb(len => new THREE.CylinderGeometry(0.16, 0.14, len, detail > 1 ? 14 : 7), [0, 0, 0, 0, 0.38, 0], [0.55, 0, -0.1, 0.55, 0.38, -0.1], '#e4e6e2', 0, BUCKET));
  if (detail > 1) { const face = (g, x, y, z, c) => P.push(limb(() => g.clone(), [x, 1.17 + y - 0.01, 0.09 + z, x, 1.17 + y + 0.01, 0.09 + z], [x, 1.61 + y - 0.01, 0.03 + z, x, 1.61 + y + 0.01, 0.03 + z], c, 0, 0)); for (const s of [-1, 1]) face(new THREE.SphereGeometry(0.0125, 6, 5), s * 0.042, 0.012, 0.103, '#231c18'); face(new THREE.SphereGeometry(0.021, 7, 6), 0, -0.012, 0.114, '#cf8f74'); face(new THREE.BoxGeometry(0.05, 0.01, 0.012), 0, -0.05, 0.1, '#9a5a4a'); }
  if (detail > 1) { P.push(limb(() => new THREE.BoxGeometry(0.1, 0.13, 0.012), [0.07, 0.86, 0.222, 0.07, 0.9, 0.23], [0.07, 1.2, 0.2, 0.07, 1.24, 0.2], '#ffb01f', 0, 0)); P.push(limb(() => new THREE.TorusGeometry(0.115, 0.045, 6, 14).rotateX(Math.PI / 2), [0, 1.05, 0.06, 0, 1.08, 0.065], [0, 1.47, 0.02, 0, 1.5, 0.02], '#fff', HAT, 0)); }
  if (detail) P.push(limb(len => new THREE.CylinderGeometry(0.008, 0.012, len, 4), [0.15, 0.7, 0.4, 0.05, 0.86, 1.05], [0.28, 0.86, 0.1, 0.28, 0.2, 0.2], '#c8472b', VEST, ARM_R));       // the rod. People without one hide it
  return mergeVertices(mergeGeometries(P));        // shared corners, so the phone works each one out once
}

const VERT = `attribute vec3 aUp;attribute vec2 aTag;attribute vec4 aPos;attribute vec4 aCoat;attribute vec3 aHat;attribute vec3 aMood;uniform float uCheer,uStand,uJig;
  vec3 pitch(vec3 p,vec3 at,float a){vec3 q=p-at;float c=cos(a),s=sin(a);return at+vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);}`;
const POSE = `
  float st=max(aMood.y,smoothstep(aMood.x*.12,aMood.x*.12+.25,uStand)); vec3 q=mix(position,aUp,st); float hop=uCheer*fract(aMood.x*7.3)*2.;hop=min(hop,1.);
  if(aTag.y>.5&&aTag.y<2.5){float s=aTag.y<1.5?-1.:1.;vec3 at=mix(vec3(s*.22,1.,.03),vec3(s*.24,1.42,0.),st);
    float a=-hop*(2.5+.3*sin(uTime*11.+aMood.x*9.));if(aMood.z>0.)a+=s*sin(uTime*aMood.z*5.+aMood.x)*.5;else if(s>0.)a-=uJig*(1.-st)*max(0.,sin(uTime*(2.+aMood.x*.3)+aMood.x*5.))*.16;q=pitch(q,at,a);}
  if(aTag.y>2.5&&aTag.y<4.5&&aMood.z>0.){float s=aTag.y<3.5?1.:-1.;q=pitch(q,vec3(0.,.92,0.),s*sin(uTime*aMood.z*5.+aMood.x)*.5);}
  if(aTag.y>4.5&&(aMood.z!=0.||(aCoat.a>.5&&aMood.y>.5))||(aTag.x>2.5&&(aCoat.a>.5||st>.5)))q=vec3(0.,-1.,0.);
  if(aTag.y<4.5){q.y+=hop*st*abs(sin(uTime*8.+aMood.x*6.))*.14;q.x+=sin(uTime*.9+aMood.x*3.)*.012*q.y;}
  float yc=cos(aPos.z),ys=sin(aPos.z);`;
function material() {
  return atmo(new THREE.MeshLambertMaterial({ vertexColors: true }), sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('void main() {', `${VERT}\nvoid main() {${POSE}`).replace('#include <color_vertex>', '#include <color_vertex>\nif(aTag.x>.5&&aTag.x<1.5)vColor.rgb=aCoat.rgb*(.82+.18*normal.y);else if(aTag.x>1.5&&aTag.x<2.5)vColor.rgb=aHat;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(normal.x*yc+normal.z*ys,normal.y,-normal.x*ys+normal.z*yc);')
      .replace('#include <begin_vertex>', 'q*=aPos.w;vec3 transformed=vec3(q.x*yc+q.z*ys+aPos.x,q.y,-q.x*ys+q.z*yc+aPos.y);');
  });
}
const STRIDE = { aPos: 4, aCoat: 4, aHat: 3, aMood: 3 };
function pool(geo, mat, max) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  for (const k in STRIDE) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * STRIDE[k]), STRIDE[k]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.position.y = FLOOR; m.visible = false;
  const a = k => g.attributes[k].array; let n = 0;
  return { mesh: m, max, start() { n = 0; }, get full() { return n >= max; },
    put(p) { if (n >= max) return; const i = n++, P = a('aPos'), C = a('aCoat'), H = a('aHat'), M = a('aMood'); P[i * 4] = p.x; P[i * 4 + 1] = p.z; P[i * 4 + 2] = p.yaw; P[i * 4 + 3] = p.size; C[i * 4] = p.coat.r; C[i * 4 + 1] = p.coat.g; C[i * 4 + 2] = p.coat.b; C[i * 4 + 3] = p.idle ? 1 : 0; H[i * 3] = p.hat.r; H[i * 3 + 1] = p.hat.g; H[i * 3 + 2] = p.hat.b; M[i * 3] = p.phase; M[i * 3 + 1] = p.stands ? 1 : 0; M[i * 3 + 2] = p.walk ?? 0; },
    end() { g.instanceCount = n; m.visible = n > 0; for (const k in STRIDE) { const at = g.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0, n * STRIDE[k]); at.needsUpdate = true; } } };
}

export class Crowd {
  constructor(shadowTex, phone) {
    this.group = new THREE.Group(); const mat = material(); this.lod = [pool(body(2), mat, 110), pool(body(1), mat, 1000), pool(body(0), mat, 5600)]; this.movers = [pool(this.lod[0].mesh.geometry, mat, 70), pool(this.lod[1].mesh.geometry, mat, 70)];
    const sg = new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2); this.shade = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: shadowTex, color: '#24405c', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 700); this.shade.frustumCulled = false; this.shade.position.y = FLOOR + 0.012; this.shade.renderOrder = 1;
    this.group.add(...this.lod.map(l => l.mesh), ...this.movers.map(l => l.mesh), this.shade); this.people = []; this.near = phone ? 13 : 20; this.mid = phone ? 34 : 60; this.share = 1; this.M = new THREE.Matrix4();
  }
  // Sort everyone by distance and leave out those behind the camera. `eye` is in site metres.
  sort(eye, yaw, half) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), edge = Math.cos(Math.min(3.1, half + 0.5)); for (const l of this.lod) l.start(); let s = 0;
    for (const p of this.people) {
      if (p.away || p.rank > this.share) continue; const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz); if (d > 7 && dx * fx + dz * fz < d * edge) continue;
      const l = d < this.near && !this.lod[0].full ? 0 : d < this.mid && !this.lod[1].full ? 1 : 2; this.lod[l].put(p); if (d < this.mid && s < 700) { this.M.makeScale(p.size, 1, p.size).setPosition(p.x, 0, p.z); this.shade.setMatrixAt(s++, this.M); }
    }
    for (const l of this.lod) l.end(); this.shade.count = s; this.shade.instanceMatrix.needsUpdate = true; this.at = { x: eye.x, z: eye.z, yaw };
  }
  stale(eye, yaw) { return !this.at || Math.hypot(eye.x - this.at.x, eye.z - this.at.z) > 2.5 || Math.abs(Math.atan2(Math.sin(yaw - this.at.yaw), Math.cos(yaw - this.at.yaw))) > 0.3; }
  // Walkers move every frame. Only the near ones get the detailed model.
  move(list, eye) { const [a, b] = this.movers; a.start(); b.start(); for (const p of list) if (!p.away) (Math.hypot(p.x - eye.x, p.z - eye.z) < this.near ? a : b).put(p); a.end(); b.end(); }
}
export const wear = { coats: ['#c8562a', '#33527a', '#5d6f45', '#96382f', '#4a525c', '#3d7f90', '#b88f36', '#7a4a80', '#2f6f5a', '#a8a39a', '#c94f6d', '#d9c23a'].map(c => new THREE.Color(c)), hats: ['#c8472b', '#3b4650', '#e0a32a', '#4c6a3c', '#ece8dc', '#3a6fb0', '#e86f2a', '#7d3a66'].map(c => new THREE.Color(c)), vest: new THREE.Color('#c9f02e'), cap: new THREE.Color('#ff7a1c') };
