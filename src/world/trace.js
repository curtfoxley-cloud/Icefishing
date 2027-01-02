import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { atmo, sky, SKY_GLSL } from './atmo.js';
import { SNOW_GLSL } from './ground.js';
import { makeRng } from '../sim/rng.js';

// What the light and the people leave on the snow: long shadows, sled trails, boot prints and
// low mist. Each one is a single draw.

const sheet = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const flat = { transparent: true, depthWrite: false, polygonOffset: true };

function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}

// The real shadow map only covers a few yards around the hole. Everything farther off gets a flat
// shadow, worked out from its outline when the sun moves, and a soft dark edge where it meets the snow.
const N = 28, RINGS = 6, PER = 1 + N * RINGS;
export function makeShade() {
  const casts = [], geo = new THREE.BufferGeometry(); let pos, dark, mesh;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...sky, uTint: { value: new THREE.Color() }, uSunK: { value: 0 } }, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,      // it darkens the snow already drawn
    vertexShader: `attribute vec2 aDark;varying vec2 vDark;varying float vClear;${SKY_GLSL}${SNOW_GLSL}\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);w.y=snowAt(w.xz)+.03;vDark=aDark;vClear=1.-hazeAt(w.xyz).a;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: 'varying vec2 vDark;varying float vClear;uniform vec3 uTint;uniform float uSunK,uShade;void main(){float s=vDark.x*uSunK*uShade;gl_FragColor=vec4(mix(vec3(1.),uTint,s*vClear)*(1.-vDark.y*.34*vClear),1.);}'
  });
  function lay(k, pts, soft, col, fade) {
    const h = hull(pts), n = h.length, c = h.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), len = h.map((p, i) => Math.hypot(h[(i + 1) % n][0] - p[0], h[(i + 1) % n][1] - p[1])), all = len.reduce((a, b) => a + b, 0);
    // Every corner is kept, and the longest sides are split until there are enough points.
    const split = len.map(() => 1); for (let i = n; i < N; i++) { let b = 0; for (let j = 1; j < n; j++) if (len[j] / split[j] > len[b] / split[b]) b = j; split[b]++; }
    const rim = []; for (let i = 0; i < n; i++) for (let j = 0; j < split[i]; j++) { const q = h[(i + 1) % n], t = j / split[i]; rim.push([h[i][0] + (q[0] - h[i][0]) * t, h[i][1] + (q[1] - h[i][1]) * t]); }
    const put = (i, x, z, a) => { pos.set([x, 0, z], (k * PER + i) * 3); dark.set(col ? [0, a] : [a, 0], (k * PER + i) * 2); };
    put(0, c[0], c[1], fade(c));
    for (let i = 0; i < N; i++) { const [x, z] = rim[i % rim.length], dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz) || 1, a = fade([x, z]), s = soft([x, z]) / d; [[0.22, 1], [0.44, 1], [0.66, 1], [Math.max(0.7, 1 - s), 1], [1 + s * 0.35, 0.45], [1 + s, 0]].forEach(([r, v], q) => put(1 + q * N + i, c[0] + dx * r, c[1] + dz * r, v * (q ? a : fade([c[0] + dx * r, c[1] + dz * r])))); }
  }
  return {
    // A box of this footprint. `top` is the height of a ridge or a point over it, if it has one.
    add(x, z, rot, w, d, h, top) { casts.push({ x, z, rot, w, d, h, top }); },
    build() {
      const n = casts.length * 2; pos = new Float32Array(Math.max(1, n) * PER * 3); dark = new Float32Array(Math.max(1, n) * PER * 2); const ix = [];
      for (let k = 0; k < n; k++) for (let i = 0; i < N; i++) { const o = k * PER, j = (i + 1) % N; ix.push(o, o + 1 + i, o + 1 + j); for (let q = 0; q < RINGS - 1; q++) { const a = o + 1 + q * N; ix.push(a + i, a + N + i, a + j, a + j, a + N + i, a + N + j); } }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aDark', new THREE.BufferAttribute(dark, 2)); geo.setIndex(ix);
      mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = n > 0; return mesh;
    },
    aim(T) {
      const S = sky.uSun.value, flatLen = Math.hypot(S.x, S.z) || 1, reach = 1 / Math.tan(Math.max(Math.asin(Math.min(1, S.y)), 0.227)), sx = -S.x / flatLen * reach, sz = -S.z / flatLen * reach;
      casts.forEach((o, k) => {
        const c = Math.cos(o.rot), s = Math.sin(o.rot), foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [o.x + (a * o.w * c + b * o.d * s) / 2, o.z + (-a * o.w * s + b * o.d * c) / 2]), pts = [...foot, ...foot.map(p => [p[0] + sx * o.h, p[1] + sz * o.h])];
        if (o.top) for (const b of [-1, 1]) pts.push([o.x + b * o.d * s / 2 + sx * o.top, o.z + b * o.d * c / 2 + sz * o.top]);
        const away = p => Math.max(0, (p[0] - o.x) * sx + (p[1] - o.z) * sz) / reach, whole = (o.top ?? o.h) * reach + 1;
        lay(k * 2, pts, p => 0.06 + 0.05 * away(p), false, p => 1 - 0.35 * Math.min(1, away(p) / whole));
        lay(k * 2 + 1, foot, () => 0.16 + 0.22 * Math.min(2, o.h), true, () => 1);
      });
      geo.attributes.position.needsUpdate = geo.attributes.aDark.needsUpdate = true;
      const p = T.sun.power, k = p / (p + T.hemi.power * 0.9); mat.uniforms.uSunK.value = T.disc > 0.02 ? k * Math.min(1, 0.35 + T.disc) : k * 0.25; mat.uniforms.uTint.value.set(T.hemi.sky).lerp(new THREE.Color('#fff'), 0.08); { const c = mat.uniforms.uTint.value, m = Math.max(c.r, c.g, c.b); c.multiplyScalar(0.72 / m).convertLinearToSRGB(); }
    }
  };
}

const onSnow = sh => { sh.uniforms.uWaves = sky.uWaves; sh.vertexShader = sh.vertexShader.replace('void main() {', `${SNOW_GLSL}\nvoid main() {`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 onS=modelMatrix*vec4(position,1.);transformed.y+=snowAt(onS.xz)+.02-onS.y;'); };
// A snowmobile went by: two ski lines and the belt between them, on a long curve past the hole.
let belt;
export function makeTrail(stops, skip) {
  belt ??= sheet(128, 64, g => {
    for (const x of [16, 112]) { g.fillStyle = 'rgba(122,150,190,.7)'; g.fillRect(x - 4, 0, 6, 64); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 2, 0, 4, 64); }
    g.fillStyle = 'rgba(170,194,222,.4)'; g.fillRect(40, 0, 48, 64); for (let y = 0; y < 64; y += 16) { g.fillStyle = 'rgba(134,162,200,.5)'; g.fillRect(42, y + 2, 44, 6); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(42, y + 8, 44, 4); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(35, 0, 5, 64); g.fillRect(88, 0, 5, 64);
  });
  belt.wrapT = THREE.RepeatWrapping; const L = 90, at = (s, t) => { const x = t * 78, z = -10 - s * 1.1 - 15 * t * (s % 2 ? 1 : -1) - 15 * t * t * (1 + (s % 3) * 0.35) + 2.6 * Math.sin(t * 7 + s); return [x, z]; };
  // Try a few ways across, and take the first that hits nothing.
  let way = -1; for (let s = 0; s < 14 && way < 0; s++) { let ok = true; for (let i = 0; i <= L && ok; i++) { const [x, z] = at(s, i / L * 2 - 1); ok = stops.every(h => Math.hypot(h.x - x, h.z - z) > h.r); } if (ok) way = s; }
  if (way < 0 || skip) return null;
  const p = [], uv = [], col = [], ix = []; let run = 0, was = null;
  for (let i = 0; i <= L; i++) {
    const t = i / L * 2 - 1, [x, z] = at(way, t), [X, Z] = at(way, t + 0.01), d = Math.hypot(X - x, Z - z), nx = -(Z - z) / d, nz = (X - x) / d; if (was) run += Math.hypot(x - was[0], z - was[1]); was = [x, z]; const a = Math.min(1, (1 - Math.abs(t)) * 4) * (0.62 + 0.38 * Math.sin(t * 19 + way) * Math.sin(t * 8.3));      // the wind has filled in parts of it
    for (const s of [-1, 1]) { const px = x + nx * s * 0.6, pz = z + nz * s * 0.6; p.push(px, 0, pz); uv.push(s > 0 ? 1 : 0, run / 0.9); col.push(1, 1, 1, a); }
    if (i < L) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix);
  return new THREE.Mesh(g, atmo(new THREE.MeshLambertMaterial({ map: belt.clone(), vertexColors: true, side: THREE.DoubleSide, ...flat, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), onSnow));
}

// Pac boots: a sole and a heel with bars across them, and the snow they pushed up at the edge.
export function bootprints(n) {
  const map = sheet(64, 128, g => {
    const sole = grow => { g.beginPath(); g.ellipse(33, 42, 17 + grow, 32 + grow, 0.06, 0, 7); g.fill(); g.beginPath(); g.ellipse(31, 98, 13 + grow, 17 + grow, 0, 0, 7); g.fill(); };
    g.filter = 'blur(2px)'; g.fillStyle = 'rgba(255,255,255,.9)'; g.save(); g.translate(2, 3); sole(6); g.restore(); g.filter = 'none';
    g.fillStyle = 'rgba(146,178,212,.9)'; sole(0); g.fillStyle = 'rgba(172,198,226,.9)'; for (let y = 18; y < 114; y += 9) if (y < 70 || y > 84) g.fillRect(20, y, 25, 3.5);
  });
  return new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.4).rotateX(-Math.PI / 2), atmo(new THREE.MeshLambertMaterial({ map, opacity: 0.8, side: THREE.DoubleSide, forceSinglePass: true, ...flat, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), n);
}

const jag = (g, k, seed) => { const r = makeRng(seed); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + r.range(-k, k)), p.getY(i) * (1 + r.range(-k, k)), p.getZ(i) * (1 + r.range(-k, k))); return g; };
const faceted = g => { g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
export const rockGeometry = () => faceted(jag(new THREE.IcosahedronGeometry(1, 1), 0.2, 4));
// A wooden lath stake that marks an ice road: about four and a half feet tall, bright orange at the top, with snow
// kicked in around its foot. `tape` is the reflector wrapped around it, a mesh of its own so that it can shine at night.
export function stakeGeometry() {
  const part = (g, c) => { const q = new THREE.Color(c); g = g.toNonIndexed(); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [q.r, q.g, q.b]).flat(), 3)); return g; };
  return {
    stake: mergeGeometries([part(new THREE.BoxGeometry(0.085, 1.1, 0.05).translate(0, 0.5, 0), '#b08a5c'), part(new THREE.BoxGeometry(0.089, 0.34, 0.054).translate(0, 1.22, 0), '#f2601f'), part(new THREE.SphereGeometry(0.2, 7, 3, 0, 6.29, 0, 1.57).scale(1, 0.5, 1), '#eef3f9')]),
    tape: new THREE.BoxGeometry(0.1, 0.11, 0.066).translate(0, 0.97, 0)
  };
}
export const tapeColor = lamp => new THREE.Color('#d9dee2').lerp(new THREE.Color('#ffd58c'), lamp).multiplyScalar(0.8 + 0.5 * lamp);

// Ice fog lying in bands over the lake at dawn. Two rings of it, near and far, drift slowly.
export function makeMist() {
  const group = new THREE.Group(), uK = { value: 0 };
  for (const [r, h, sp, a] of [[58, 5, 0.0016, 0.5], [170, 13, 0.0009, 0.75]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), new THREE.ShaderMaterial({
      uniforms: { ...sky, uK, uA: { value: new THREE.Vector2(a, sp) } }, transparent: true, depthWrite: false, side: THREE.BackSide,
      vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 vU;varying vec3 vW;uniform sampler2D uNoise;uniform float uK;uniform vec2 uA;${SKY_GLSL}
        void main(){float n=texture2D(uNoise,vec2(vU.x*2.+uTime*uA.y,vU.y*.09+uA.x)).b*.65+texture2D(uNoise,vec2(vU.x*7.-uTime*uA.y*2.,vU.y*.3)).b*.35;
        float a=smoothstep(.3,.68,n-vU.y*.22)*smoothstep(0.,.12,vU.y)*pow(1.-vU.y,1.4)*uK*uA.x;
        vec3 d=normalize(vW-cameraPosition);gl_FragColor=vec4(skyBase(vec3(d.x,.03,d.z))*1.04,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`
    }));
    m.position.y = h / 2 - 0.1; m.renderOrder = r > 100 ? 1 : 2; group.add(m);
  }
  return { group, apply(T) { uK.value = Math.min(1, Math.max(0, T.mist - 0.25) * 1.5) * (T.lantern ? 0.5 : 1); group.visible = uK.value > 0.02; } };
}
