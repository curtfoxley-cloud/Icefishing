import * as THREE from 'three';
import { sky, SKY_GLSL } from './atmo.js';
import { makeRng } from '../sim/rng.js';

// Christmas lights for late December. Every bulb around a spot is one point in one mesh, so
// all the strings together cost a single draw. They stay hidden the rest of the season.
const SETS = [['#ff2a1c', '#17c43c', '#2456ff', '#ff9a1a', '#e42a9c'], ['#ffb45e'], ['#ff2a1c', '#17c43c'], ['#ff2a1c', '#17c43c', '#2456ff', '#ff9a1a', '#e42a9c'], ['#3f7dff', '#d5e4ff'], ['#ff2a1c', '#ffd9a0']];
const uPx = { value: 400 }, uTall = { value: 400 }, uLit = { value: 0 }, uDay = { value: 0 }, view = new THREE.Vector4();
const bulbs = new THREE.ShaderMaterial({
  uniforms: { ...sky, uPx, uTall, uLit, uDay }, transparent: true, depthWrite: false, premultipliedAlpha: true,
  vertexShader: /* glsl */`
attribute vec3 aTint; attribute float aSeed; uniform float uPx,uTall,uLit; varying vec3 vTint; varying float vOn,vFar;
${SKY_GLSL}
void main(){
  vec4 wp=modelMatrix*vec4(position,1.), mv=viewMatrix*wp; gl_Position=projectionMatrix*mv;
  float px=uPx/max(-mv.z,.1), least=uTall*.014; vFar=smoothstep(.45,1.,least/(px*.52)); gl_PointSize=clamp(px*.52,least,uTall*.16);
  float slow=aSeed>1.?.62+.38*sin(uTime*1.1+aSeed*40.):1.;                    // some strings swell and fade, slowly
  vOn=uLit*slow*(1.-hazeAt(wp.xyz).a)*mix(1.,clamp(px*.52/least,.5,1.)*smoothstep(.12,.5,uLit),vFar);          // far strings are lost in daylight
  vTint=aTint;
}`,
  fragmentShader: /* glsl */`
varying vec3 vTint; varying float vOn,vFar; uniform float uDay;
void main(){
  float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
  float core=smoothstep(mix(.2,.5,vFar),mix(.1,.08,vFar),d), halo=(1.-d)*(1.-d);
  vec3 lit=vTint*(core*1.7+halo*halo*.6)+core*core*.07;
  lit*=vOn; float cover=clamp(max(lit.r,max(lit.g,lit.b)),0.,1.);          // it covers what it outshines, so a row seen end on keeps its colors
  gl_FragColor=vec4(lit+vTint*core*uDay,max(cover,core*uDay*(1.-vFar)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });

// Strings are gathered while a place is built. `hang` takes the lines they follow, in the
// building's own space. `share` is how many bothered, and the same few do it every time.
// `first` is the odds for the first building, the one that stands closest. `order` is when the
// bulbs are drawn, so that a near shore hides the strings on a far one.
export function makeStrings(seed) {
  const all = [];
  return {
    hang(matrix, lines, gap = 0.3) { all.push({ m: matrix.clone(), lines, gap }); },
    build(share, { first = share, order = 2 } = {}) {
      const rng = makeRng(seed), p = [], tint = [], seeds = [], a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color(), score = all.map(() => rng.next()), best = score.indexOf(Math.min(...score));
      all.forEach(({ m, lines, gap }, i) => {
        const set = SETS[rng.int(0, SETS.length - 1)], swell = rng.chance(0.25); if (score[i] > (i ? share : first) && i !== best) return; let n = 0;
        for (const line of lines) for (let k = 1; k < line.length; k++) {
          a.fromArray(line[k - 1]); b.fromArray(line[k]); const many = Math.max(1, Math.round(a.distanceTo(b) / gap));
          for (let j = 0; j < many; j++, n++) { q.lerpVectors(a, b, (j + 0.5) / many); q.y -= gap * 0.12 * (1 - Math.cos(n * 1.57)); q.applyMatrix4(m); p.push(q.x, q.y, q.z); c.set(set[n % set.length]); tint.push(c.r, c.g, c.b); seeds.push(swell ? 1.1 + (n % set.length) * 0.05 : 0); }
        }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
      const o = new THREE.Points(g, bulbs); o.frustumCulled = false; o.visible = false; o.renderOrder = order; o.userData.empty = !p.length;
      o.onBeforeRender = (r, s, cam) => { r.getCurrentViewport(view); uTall.value = view.w; uPx.value = view.w * cam.projectionMatrix.elements[5] / 2; bulbs.uniformsNeedUpdate = true; };
      return o;
    }
  };
}
export const shineStrings = T => { uLit.value = T.lantern ? 1 : T.windows > 0.3 ? 0.55 : 0.12; uDay.value = T.lantern ? 0 : T.windows > 0.3 ? 0.18 : 0.5; };
export const bulbMat = bulbs;

// Common shapes: a line all the way round at one height, and both eaves with the front gable.
export const round = (x, y, z0, z1) => [[[-x, y, z0], [-x, y, z1], [x, y, z1], [x, y, z0], [-x, y, z0]]];
export const gabled = (x, eave, ridge, z0, z1) => [[[-x, eave, z0], [-x, eave, z1], [0, ridge, z1], [x, eave, z1], [x, eave, z0]]];

// A painted shore keeps the eaves of its cabins on its picture of lights. This lays them on the
// sheet that the picture hangs on, a hair in front of it.
export function wire(l, pts) { const m = l.getTransform(); (l.canvas.wires ??= []).push(pts.map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f])); }
export function hangShore(strings, lc, mesh) {
  mesh.updateMatrix(); const o = mesh.geometry.parameters, { width: W, height: H } = lc, r = o.radiusTop, far = r ?? mesh.position.length();
  for (const w of lc.wires ?? []) strings.hang(mesh.matrix, [w.map(([x, y]) => {
    const u = x / W, v = 0.5 - y / H; if (!r) return [(u - 0.5) * o.width, v * o.height, 0.4]; const a = o.thetaStart + u * o.thetaLength; return [Math.sin(a) * r * 0.995, v * o.height, Math.cos(a) * r * 0.995];
  })], Math.max(0.5, far * 0.0075));
}
