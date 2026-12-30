import * as THREE from 'three';
import { glowTexture } from './scenery.js';
import { WIND_GLSL } from './atmo.js';

// Snowfall lives on the GPU: a box of flakes that wraps around the camera.
export function makeSnowfall(n = 3600) {
  const p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const u = { uT: { value: 0 }, uCol: { value: new THREE.Color() }, uPx: { value: 1 }, uSize: { value: 1 }, uWind: { value: 0.5 }, uSlip: { value: 0 }, uMin: { value: new THREE.Vector3() }, uMax: { value: new THREE.Vector3(0, -1, 0) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute float aS;uniform float uT,uPx,uSize,uWind,uSlip;uniform vec3 uMin,uMax;varying float vA;${WIND_GLSL}void main(){
      vec3 b=vec3(16.,8.,16.);vec3 q=position*b;q.y-=uT*(.55+aS*.5);q.xz+=(uT*uWind+uSlip)*(.7+aS*.6)*WIND;q.x+=sin(uT*.9+aS*40.)*.25;q.z+=cos(uT*.7+aS*60.)*.25;
      vec3 c=cameraPosition-b*.5;q=mod(q-c,b)+c;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;
      float d=-v.z;gl_PointSize=max(1.1,uPx*uSize*clamp((13.+aS*13.)/max(d,.3),1.6,20.));vA=smoothstep(.35,1.2,d)*smoothstep(8.5,6.5,d)*step(.03,q.y);if(all(greaterThan(q,uMin))&&all(lessThan(q,uMax)))vA=0.;}`,
    fragmentShader: `varying float vA;uniform vec3 uCol;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uCol,vA*smoothstep(1.,.15,r)*.85);if(gl_FragColor.a<.01)discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`
  }));
  m.frustumCulled = false; m.renderOrder = 8; m.userData = u; m.show = k => { g.setDrawRange(0, Math.round(n * k)); }; return m;
}

// Ice chips, splashes and drips.
export class Bits {
  constructor(n = 420) {
    this.n = n; this.i = 0; this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.pos = new Float32Array(n * 3).fill(-50); this.sz = new Float32Array(n);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(this.sz, 1));
    this.uCol = { value: new THREE.Color('#e8f2f8') }; this.uPx = { value: 1 };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uCol: this.uCol, uPx: this.uPx }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aS;uniform float uPx;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=uPx*aS*900./max(-v.z,.2);}',
      fragmentShader: 'uniform vec3 uCol;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uCol,smoothstep(1.,.5,r)*.92);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  burst(x, y, z, count, speed, up, size, spread = 0.1, push = null) {
    for (let k = 0; k < count; k++) {
      const i = this.i = (this.i + 1) % this.n, a = Math.random() * 7, s = speed * (0.3 + Math.random());
      this.pos.set([x + Math.cos(a) * spread * Math.random(), y, z + Math.sin(a) * spread * Math.random()], i * 3);
      const q = 0.55 + Math.random() * 0.6; this.v.set([Math.cos(a) * s + (push ? push.x * q : 0), up * (0.4 + Math.random()) + (push ? push.y * q : 0), Math.sin(a) * s + (push ? push.z * q : 0)], i * 3); this.life[i] = 1.6; this.sz[i] = size * (0.5 + Math.random());
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue; const o = i * 3; this.life[i] -= dt;
      this.v[o + 1] -= 6.5 * dt; for (let k = 0; k < 3; k++) this.pos[o + k] += this.v[o + k] * dt;
      if (this.pos[o + 1] < 0.015 && this.v[o + 1] < 0) { this.v[o] = this.v[o + 1] = this.v[o + 2] = 0; this.pos[o + 1] = 0.015; }
      if (this.life[i] <= 0) this.pos[o + 1] = -50;
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.aS.needsUpdate = true;
  }
}

// Breath in cold air: one soft puff every few seconds.
export class Breath {
  constructor(camera) {
    this.t = 2; const tex = glowTexture();
    this.p = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); s.renderOrder = 9; camera.add(s); return s; });
    this.level = 0.1; this.period = 4.4;
  }
  update(dt) {
    this.t = (this.t + dt) % this.period;
    this.p.forEach((s, i) => { const k = (this.t - i * 0.18) / 2.3; if (k < 0 || k > 1) { s.material.opacity = 0; return; } s.position.set((i - 1) * 0.05 + k * 0.05, -0.21 + k * 0.1, -0.35 - k * 0.45); s.scale.setScalar(0.1 + k * 0.5); s.material.opacity = this.level * Math.sin(Math.PI * Math.pow(k, 0.55)); });
  }
}
