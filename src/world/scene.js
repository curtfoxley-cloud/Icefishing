import * as THREE from 'three';
import { TIMES } from '../data/times.js';
import { makeSky, sky } from './atmo.js';
import { makeGround, HOLE_R } from './ground.js';
import { makeScenery } from './scenery.js';
import { Rod, Auger, makeLure, makeMitt } from './tackle.js';
import { makeSnowfall, Bits, Breath } from './particles.js';
import { makeFish } from './fish.js';
import { clamp, lerp } from '../sim/rng.js';

export const HOLE_Z = -1.62;
const V = (x, y, z) => new THREE.Vector3(x, y, z), rad = THREE.MathUtils.degToRad;

export class World {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const phone = matchMedia('(pointer: coarse)').matches; this.scale = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75); this.frames = []; r.shadowMap.autoUpdate = false; this.odd = 0;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(56, 1, 0.05, 2200); this.cam.rotation.order = 'YXZ'; s.add(this.cam);
    this.sky = makeSky(); s.add(this.sky); this.ground = makeGround(); s.add(this.ground.group); this.scenery = makeScenery(); s.add(this.scenery.group);
    this.sun = new THREE.DirectionalLight('#fff', 1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(phone ? 1024 : 1536, phone ? 1024 : 1536); const c = this.sun.shadow.camera; c.left = c.bottom = -7; c.right = c.top = 7; c.near = 1; c.far = 60; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.012; this.sun.target.position.set(0, 0, -2.6); s.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); s.add(this.hemi);
    this.head = new THREE.SpotLight('#dfeaff', 0, 26, 0.55, 0.75, 1.3); this.head.position.set(0, 0.12, 0); this.cam.add(this.head, this.head.target); this.head.target.position.set(0, -0.32, -1.5);
    this.fill = new THREE.PointLight('#fff0dc', 0, 5, 1.2); this.fill.position.set(-0.25, 0.35, 0.1); this.cam.add(this.fill);
    this.rod = new Rod(HOLE_Z); s.add(this.rod.group); this.rod.group.visible = false;
    this.auger = new Auger(HOLE_Z); s.add(this.auger.group); this.auger.group.visible = false;
    this.lure = makeLure(); s.add(this.lure); this.lure.visible = false;
    this.snow = makeSnowfall(); s.add(this.snow); this.bits = new Bits(); s.add(this.bits.mesh); this.breath = new Breath(this.cam);
    this.hands = [makeMitt(-1), makeMitt(1)]; for (const m of this.hands) { m.visible = false; this.cam.add(m); }
    this.fishes = {}; this.fish = null; this.look = { x: 0, y: 0 }; this.aim = { x: 0, y: 0 }; this.stand = 1; this.fov = 56; this.shake = 0; this.clock = 0; this.catchK = 0;
    this.pmrem = new THREE.PMREMGenerator(r); this.envScene = new THREE.Scene(); this.envSky = makeSky(); this.envScene.add(this.envSky);
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.scale); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.portrait = h > w; this.cam.updateProjectionMatrix();
    const px = this.r.domElement.height / 800; this.snow.userData.uPx.value = px * 1.0; this.bits.uPx.value = px;
  }
  // Trade sharpness for frame rate. Looks at half a second of frames, steps down
  // quickly, and never steps back up, so the picture does not pump.
  tune(dt, live) {
    if (!live || dt > 0.25) { this.frames.length = 0; return; }
    this.frames.push(dt); if (this.frames.length < 30) return;
    const mid = this.frames.sort((a, b) => a - b)[15]; this.frames = [];
    if (mid > 0.0195 && this.scale > 0.65) { this.scale = Math.max(0.65, this.scale * (mid > 0.03 ? 0.72 : 0.86)); this.resize(); }
  }
  setTime(id) {
    const T = this.T = TIMES[id], u = sky; this.time = id;
    u.uZenith.value.set(T.zenith); u.uMid.value.set(T.mid); u.uHorizon.value.set(T.horizon); u.uGlow.value.set(T.glow); u.uGlowPower.value = T.glowPower; u.uDisc.value = T.disc; u.uHalo.value = T.halo; u.uCloud.value = T.cloud; u.uCloudColor.value.set(T.cloudColor); u.uStars.value = T.stars; u.uAurora.value = T.aurora; u.uFog.value = T.fog; u.uMist.value = T.mist;
    const a = rad(T.sun.az), e = rad(T.sun.el), d = u.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    // The light sits a little above the drawn sun so low light still reaches the ice.
    const le = Math.max(e, rad(13)); this.sun.position.set(Math.sin(a) * Math.cos(le), Math.sin(le), -Math.cos(a) * Math.cos(le)).multiplyScalar(28).add(this.sun.target.position);
    this.sun.color.set(T.sun.color); this.sun.intensity = T.sun.power; this.hemi.color.set(T.hemi.sky); this.hemi.groundColor.set(T.hemi.ground); this.hemi.intensity = T.hemi.power;
    this.r.toneMappingExposure = T.exposure; this.scenery.apply(T); this.ground.uDrift.value = T.drift; this.ground.uAmb.value.set(T.mid).lerp(new THREE.Color(T.zenith), 0.45).multiplyScalar(0.42); this.ground.uSparkle.value = id === 'night' ? 0.5 : 1;
    this.ground.light(id === 'night' ? 0.4 : id === 'morning' ? 0.75 : 1, new THREE.Color(T.mid).lerp(new THREE.Color(T.zenith), 0.4));
    this.snow.userData.uAmt.value = T.snow; this.snow.userData.uWind.value = id === 'day' ? 1.4 : 0.45; this.snow.userData.uCol.value.set(id === 'night' ? '#8ea4c4' : '#ffffff'); this.bits.uCol.value.set(id === 'night' ? '#8fa6b8' : '#e8f2f8');
    this.breath.level = { morning: 0.13, day: 0.06, night: 0.1 }[id]; this.head.intensity = T.headlamp * 9; this.head.visible = this.scenery.lamp.visible = this.scenery.houseLamp.visible = !!T.lantern; this.rod.lineMat.color.set(id === 'night' ? '#9fb2c2' : '#27303a');
    this.env?.dispose(); const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.env = this.pmrem.fromScene(this.envScene, 0, 0.1, 10); this.r.toneMapping = tm; this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.42;
  }
  setFish(id, inches) {
    if (this.fish) this.fish.visible = false;
    if (!id) { this.fish = null; return; }
    const f = this.fish = (this.fishes[id] ??= (() => { const m = makeFish(id); this.scene.add(m); return m; })());
    this.fishLen = inches * 0.0254 * 1.06; f.scale.setScalar(this.fishLen); f.visible = false; f.userData.tint('#ffffff'); this.phase = 0;
  }
  // g: snapshot of the game this frame
  update(dt, g) {
    this.clock += dt; sky.uTime.value = this.clock; const t = this.clock, cam = this.cam;
    this.scenery.update(dt, t); this.ground.update(dt, t); this.bits.update(dt); this.breath.update(dt); this.snow.userData.uT.value = t;
    const k = 1 - Math.exp(-dt * 2.6); this.stand += ((g.standing ? 1 : 0) - this.stand) * k;
    // Camera: seated on the bucket or standing over the auger
    // `aim` is where the finger asks for. `look` closes on it fast enough to feel
    // attached, and slowly enough to hide uneven touch events.
    const L = this.look, A = this.aim; A.x += g.look.x; A.y = clamp(A.y + g.look.y, -0.75, 0.95);
    if (g.recenter) { const turn = Math.round(A.x / (2 * Math.PI)) * 2 * Math.PI; A.x -= turn; L.x -= turn; const q = Math.exp(-dt * 2.2); A.x *= q; A.y *= q; }
    const near = 1 - Math.exp(-dt * 38); L.x += (A.x - L.x) * near; L.y += (A.y - L.y) * near;
    const sw = g.motion ? 1 : 0; this.shake *= Math.exp(-dt * 5);
    const j = (g.rumble * 0.0022 + this.shake * 0.012) * sw;
    cam.position.set(0.0 + Math.sin(t * 0.4) * 0.004 * sw + (Math.random() - 0.5) * j, lerp(1.1, 1.56, this.stand) + Math.sin(t * 0.85) * 0.004 * sw + (Math.random() - 0.5) * j, lerp(0.02, -0.12, this.stand));
    const base = g.menu ? 0.02 : lerp(this.portrait ? -0.36 : -0.3, -0.56, this.stand);
    this.pitch = (this.pitch ?? base) + (base - (this.pitch ?? base)) * k;
    cam.rotation.set(this.pitch + L.y, (g.menu ? -0.06 + Math.sin(t * 0.05) * 0.05 * sw : 0) + L.x, 0);
    const fov = (this.portrait ? 66 : 55) + (g.focus ? -5 * g.focus : 0); this.fov += (fov - this.fov) * (1 - Math.exp(-dt * 3)); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    this.sky.position.copy(cam.position); cam.updateMatrixWorld();

    // Rod, line and lure
    this.rod.group.visible = g.rod;
    if (g.rod) {
      const ex = V(Math.cos(g.side) * g.pull * (HOLE_R - 0.02), -0.05, HOLE_Z + Math.sin(g.side) * g.pull * (HOLE_R - 0.02));
      this.rod.update(dt, { lift: g.lift, load: g.load, spring: g.spring, slack: g.slack, reel: g.reelSpin, exit: ex });
      const up = g.lureDepth < 0.25 && !g.fishOn; this.lure.visible = up || (g.lureDepth < 3 && !g.fishOn);
      const hang = 0.36 + Math.sin(t * 1.6) * 0.004; this.lure.position.set(this.rod.tip.x, up ? this.rod.tip.y - hang : -0.05 - (g.lureDepth - 0.25) * 0.32, up ? this.rod.tip.z : HOLE_Z);
      this.lure.rotation.set(Math.sin(t * 2.1) * 0.1, t * 1.1, Math.sin(t * 1.7) * 0.1);
      if (up) this.rod.end.copy(this.lure.position).add(V(0, 0.026, 0));
    } else this.lure.visible = false;

    this.auger.group.visible = g.auger != null; if (g.auger != null) this.auger.set(g.auger, g.rpm * 34, dt, g.rpm);

    // The fish: a shape under the ice, then out through the hole, then in hand
    const f = this.fish; this.hands.forEach(m => (m.visible = false));
    let fill = 0;
    if (f) f.visible = false;
    if (f && g.fishPose && g.fishPose.mode !== 'deep') {
      const u = f.userData.uni, P = g.fishPose; this.phase += dt * P.beat; u.uPhase.value = this.phase; u.uBend.value = P.bend; u.uCurl.value = P.curl ?? 0; f.visible = true;
      if (P.mode === 'under') {
        const y = -0.2 - P.down * 0.05 - this.fishLen * 0.05, a = g.side, rr = P.reach; f.position.set(Math.cos(a) * rr, Math.max(-1.0, y), HOLE_Z - 0.16 + Math.sin(a) * rr * 0.75);
        const hd = a + Math.PI / 2 * P.spin; f.quaternion.setFromAxisAngle(V(0, 1, 0), -hd); f.visible = y > -1.0; f.userData.tint('#c4e4e2');
      } else {
        f.userData.tint('#ffffff'); const len = this.fishLen, d = Math.max(0.5, 0.33 + len * (this.portrait ? 1.9 : 1.0));
        const hold = V(this.portrait ? 0 : -0.17 * d, (this.portrait ? 0.14 : 0.0) * d, -d).applyMatrix4(cam.matrixWorld);
        const qh = cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1 + Math.sin(t * 0.7) * 0.05, Math.PI + 0.18 + Math.sin(t * 0.55) * 0.16 + (P.turn ?? 0), -0.04)));
        const rise = clamp(P.k / 0.45), carry = clamp((P.k - 0.4) / 0.6), e = carry * carry * (3 - 2 * carry);
        const p0 = V(0, lerp(-len * 0.75, len * 0.55 + 0.08, rise * (2 - rise)), HOLE_Z), q0 = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
        f.position.lerpVectors(p0, hold, e); f.quaternion.slerpQuaternions(q0, qh, e); fill = e;
        if (e > 0.75) { const two = len > 0.34, h = len * 0.1 + (two ? 0.018 : 0.045), y = (this.portrait ? 0.14 : 0) * d - h + (1 - (e - 0.75) * 4) * -0.25, x0 = this.portrait ? 0 : -0.17 * d; this.hands.forEach((m, i) => { m.visible = two || i === 1; m.position.set(x0 + (two ? (i ? 1 : -1) * len * 0.19 : 0.01), y, -d + 0.02); m.rotation.set(0.95, (two ? (i ? 1 : -1) : 0.6) * 0.45, 0); }); }
      }
    }
    this.fill.intensity = fill * { morning: 2.1, day: 1.1, night: 1.0 }[this.time];
    if (this.time === 'night') this.head.intensity = 9 * (1 - fill * 0.72);
  }
  faceHole() { this.look.x = this.look.y = this.aim.x = this.aim.y = 0; }
  // Radians per pixel. At speed 1 the scene moves a little faster than the finger.
  lookScale(speed) { const v = this.cam.fov * Math.PI / 180, h = 2 * Math.atan(Math.tan(v / 2) * this.cam.aspect); return { x: h / innerWidth * 1.25 * speed, y: v / innerHeight * 1.25 * speed }; }
  render() { this.r.shadowMap.needsUpdate = (this.odd ^= 1) === 1; this.r.render(this.scene, this.cam); }
}
