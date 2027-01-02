import * as THREE from 'three';
import { TIMES } from '../data/times.js';
import { cloudAt, conditions, gustAt } from '../data/weather.js';
import { LAKES } from '../data/lakes.js';
import { makeSky, sky } from './atmo.js';
import { makeGround, HOLE_R } from './ground.js';
import { makeScenery } from './scenery.js';
import { Rod, Auger, makeLure } from './tackle.js';
import { Sled } from './sled.js';
import { Arm, fishHold, makeHand } from './hands.js';
import { makeSnowfall, Bits, Breath } from './particles.js';
import { makeFish } from './fish.js';
import { Below } from './below.js';
import { makeYard } from './yard.js';
import { makeShanty } from './shanty.js';
import { snowHeight } from './ground.js';
import { makeSecond, SECOND, DEAD } from './second.js';
import { clamp, lerp } from '../sim/rng.js';
import { makeSite } from './site.js';
import { makeTote } from './tote.js';
import { dress } from './tackle.js';

import { boot } from '../boot.js';
export const HOLE_Z = -1.62;
// Where the sun really stands over Minnesota in winter, as true bearings.
const SUN = { morning: 124, day: 195 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), rad = THREE.MathUtils.degToRad;

export class World {
  constructor(canvas, lake = LAKES.lotw) {
    const plain = this.plain = boot.simple; boot.mark('opening the graphics'); const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: !plain, powerPreference: 'default' }); boot.watch(r); boot.mark('building the lake');
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = !plain; r.shadowMap.type = THREE.PCFShadowMap;
    const phone = this.phone = matchMedia('(pointer: coarse)').matches; this.scale = Math.min(devicePixelRatio || 1, plain ? 0.75 : phone ? 1.3 : 1.75); this.frames = []; r.shadowMap.autoUpdate = false; this.odd = 0;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(56, 1, 0.1, 2200); this.cam.rotation.order = 'YXZ'; s.add(this.cam);
    this.sky = makeSky(); s.add(this.sky); this.ground = makeGround(); s.add(this.ground.group); this.scenery = makeScenery(); this.shanty = makeShanty(); this.setLake(lake, true); s.add(this.scenery.group);
    this.sun = new THREE.DirectionalLight('#fff', 1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(phone ? 1024 : 1536, phone ? 1024 : 1536); const c = this.sun.shadow.camera; c.left = c.bottom = -7; c.right = c.top = 7; c.near = 1; c.far = 60; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.012; this.sun.target.position.set(0, 0, -2.6); s.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); s.add(this.hemi);
    this.head = new THREE.SpotLight('#dfeaff', 0, 26, 0.55, 0.75, 1.3); this.head.position.set(0, 0.12, 0); this.cam.add(this.head, this.head.target); this.head.target.position.set(0, -0.32, -1.5);
    this.rod = new Rod(HOLE_Z); s.add(this.rod.group); this.rod.group.visible = false;
    this.auger = new Auger(HOLE_Z); s.add(this.auger.group); this.auger.group.visible = false;
    this.lure = makeLure(); s.add(this.lure); this.lure.visible = false;
    this.second = makeSecond(HOLE_Z); s.add(this.second.root); this.seat = { x: 0, z: 0 }; this.base = { x: 0, z: 0 }; this.site = null;
    this.snow = makeSnowfall(); s.add(this.snow); this.bits = new Bits(); s.add(this.bits.mesh); this.breath = new Breath(this.cam);
    this.hands = [makeHand(-1), makeHand(1)]; for (const m of this.hands) { m.visible = false; s.add(m); } this.arms = [new Arm(-1), new Arm(1)]; for (const a of this.arms) s.add(a.mesh);
    s.add(this.shanty.root); this.yard = makeYard(); s.add(this.yard.root); this.cam.add(this.yard.held); this.brown = new Bits(140); this.brown.uCol.value.set('#4a2914'); s.add(this.brown.mesh); this.kneel = 0; this.roll = 0; this.sunDir = V(0, 0, 0);
    this.fishes = {}; this.fish = null; this.look = { x: 0, y: 0 }; this.aim = { x: 0, y: 0 }; this.stand = 1; this.lean = 0; this.fov = 56; this.shake = 0; this.clock = 0; this.catchK = 0;
    boot.mark('setting up the reflections'); this.pmrem = new THREE.PMREMGenerator(r); this.envScene = new THREE.Scene(); this.envSky = makeSky(); this.envScene.add(this.envSky);
    this.resize(); addEventListener('resize', () => { this.resize(); this.dirty = true; });
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.scale); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.portrait = h > w; this.cam.updateProjectionMatrix();
    const px = this.r.domElement.height / 800; this.snow.userData.uPx.value = px * 1.0; this.bits.uPx.value = px; if (this.brown) this.brown.uPx.value = px;
  }
  // How sharp the 3D picture is on a phone, from the Frame rate setting. Words and buttons are always sharp.
  sharpen(mode) {
    if (!this.phone || this.plain) return; const s = Math.min(devicePixelRatio || 1, { cool: 1, smooth: 1.3 }[mode] ?? 1.2, this.worn ?? 9); if (s !== this.scale) { this.scale = s; this.resize(); this.dirty = true; }
  }
  // Trade sharpness for frame rate, then frame rate for heat. `late` says the last
  // frame missed its slot. Steps only go down, so the picture does not pump.
  tune(late) {
    this.frames.push(late); if (this.frames.length < 40) return;
    const bad = this.frames.filter(Boolean).length; this.frames = [];
    if (bad > 16) { if (this.scale > 0.75) { this.scale = this.worn = Math.max(0.75, this.scale * 0.85); this.resize(); } else { this.tired = true; this.thinSnow(); } }
  }
  // A slow device draws fewer flakes.
  thinSnow() { this.snow.show((this.T?.snow ?? 0) * (this.tired || this.plain ? 0.45 : 1)); }
  // Gusts and passing clouds, worked out once a frame. They only move numbers the shaders already use.
  blow(dt) {
    const T = this.T, gust = gustAt(this.clock), over = T.pass * cloudAt(this.clock);
    sky.uRoll.value += dt * (0.002 + 0.004 * T.blow); this.ground.uBlown.value = (this.ground.uBlown.value - dt * (0.05 + 0.13 * T.blow * (0.6 + 0.5 * gust))) % 1; this.ground.uDrift.value = T.drift * (0.45 + 0.7 * gust);
    this.sun.intensity = T.sun.power * (1 - over); sky.uDisc.value = T.disc * (1 - over * 0.8); sky.uShade.value = 1 - over;
  }
  // `T` comes from conditions() in data/weather.js. A sky that is still changing skips
  // the reflections, which cost the most and hardly show.
  setTime(id, T = this.T ?? conditions(id, 'clear'), moving) {
    this.T = T; const u = sky; u.uVeil.value = T.veil; this.time = id;
    u.uZenith.value.set(T.zenith); u.uMid.value.set(T.mid); u.uHorizon.value.set(T.horizon); u.uGlow.value.set(T.glow); u.uGlowPower.value = T.glowPower; u.uDisc.value = T.disc; u.uHalo.value = T.halo; u.uCloud.value = T.cloud; u.uCloudColor.value.set(T.cloudColor); u.uStars.value = T.stars; u.uAurora.value = T.aurora; u.uFog.value = T.fog; u.uMist.value = T.mist;
    const real = (this.bearings ?? this.lake?.look.sun)?.[id], a = this.sunAt = real === undefined ? rad(T.sun.az) : rad(real) - this.view, e = rad(T.sun.el), d = u.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    // The light sits a little above the drawn sun so low light still reaches the ice.
    const le = Math.max(e, rad(13)); this.sun.position.set(Math.sin(a) * Math.cos(le), Math.sin(le), -Math.cos(a) * Math.cos(le)).multiplyScalar(28); this.sunDir.copy(this.sun.position); this.sun.position.add(this.sun.target.position);
    this.sun.color.set(T.sun.color); this.sun.intensity = T.sun.power; this.hemi.color.set(T.hemi.sky); this.hemi.groundColor.set(T.hemi.ground); this.hemi.intensity = T.hemi.power;
    this.r.toneMappingExposure = T.exposure; this.scenery.apply(T); this.ground.uAmb.value.set(T.mid).lerp(new THREE.Color(T.zenith), 0.45).multiplyScalar(0.42); this.ground.uSparkle.value = id === 'night' ? 0.5 : 1;
    this.ground.light(id === 'night' ? 0.4 : id === 'morning' ? 0.75 : 1, new THREE.Color(T.mid).lerp(new THREE.Color(T.zenith), 0.4));
    this.thinSnow(); this.snow.visible = T.snow > 0; this.snow.userData.uSize.value = T.flake; this.setGust(T.gust); this.snow.userData.uCol.value.set(id === 'night' ? '#8ea4c4' : '#ffffff'); this.bits.uCol.value.set(id === 'night' ? '#8fa6b8' : '#e8f2f8');
    this.head.intensity = T.headlamp * 9; this.shanty.apply(T, id); this.lamps(); this.rod.lineMat.color.set(id === 'night' ? '#9fb2c2' : '#27303a'); this.second.line.material.color.copy(this.rod.lineMat.color);
    if (moving) return; if (this.plain) { this.hemi.intensity *= 1.35; return; }     // no reflections: more light from the sky instead
    boot.mark('drawing the reflections');
    this.env?.dispose(); const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.env = this.pmrem.fromScene(this.envScene, 0, 0.1, 10); this.r.toneMapping = tm; this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.42;
  }
  // Flakes ride the wind. Moving the start as the speed changes keeps them from jumping.
  setGust(v) { const w = this.snow.userData, t = w.uT.value; w.uSlip.value += t * (w.uWind.value - v); w.uWind.value = v; }
  model(id) { return (this.fishes[id] ??= (() => { const m = makeFish(id); m.visible = false; this.scene.add(m); return m; })()); }
  // Lower the underwater camera. It is built the first time you ask for it.
  // quiet: build no shaders in the background. Some phones stop drawing when a page does.
  async lower(quiet) {
    if (this.below) return; const b = new Below(id => this.model(id)); if (!quiet) await Promise.race([this.r.compileAsync(b.scene, b.cam).catch(() => {}), new Promise(done => setTimeout(done, 3000))]); this.below = b;
  }
  setFish(id, inches) {
    if (this.fish) this.fish.visible = false;
    if (!id) { this.fish = null; return; }
    const f = this.fish = this.model(id); f.visible = true;
    this.fishLen = inches * 0.0254 * 1.06; f.scale.setScalar(this.fishLen); this.swam = false; this.from = null; f.visible = false; f.userData.tint('#ffffff'); this.phase = 0; this.sculpted = -8; f.userData.uni.uHold.value.set(9, 9, 0);
  }
  // g: snapshot of the game this frame
  update(dt, g) {
    this.clock += dt; sky.uTime.value = this.clock; const t = this.clock, cam = this.cam;
    this.blow(dt); this.scenery.update(dt, t); if (this.shanty.root.visible) this.shanty.update(t); this.ground.update(dt, t); this.bits.update(dt); this.breath.update(dt); this.snow.userData.uT.value = t;
    const k = 1 - Math.exp(-dt * 2.6); this.stand += ((g.standing || g.running ? 1 : 0) - this.stand) * k;
    // Camera: seated on the bucket or standing over the auger
    // `aim` is where the finger asks for. `look` closes on it fast enough to feel
    // attached, and slowly enough to hide uneven touch events.
    const L = this.look, A = this.aim; A.x += g.look.x; A.y = clamp(A.y + g.look.y, -0.75, 0.95);
    if (g.recenter || g.face) { const turn = Math.round(A.x / (2 * Math.PI)) * 2 * Math.PI; A.x -= turn; L.x -= turn; const q = Math.exp(-dt * (g.face ? 7 : 2.2)); A.x *= q; A.y *= q; }
    this.lean += ((g.standing && !g.running ? 1 : 0) - this.lean) * k; const near = 1 - Math.exp(-dt * 38); L.x += (A.x - L.x) * near; L.y += (A.y - L.y) * near;
    const sw = g.motion ? 1 : 0; this.shake *= Math.exp(-dt * 5);
    const j = (g.rumble * 0.0022 + this.shake * 0.012) * sw;
    // Your head holds still when you do. The slightest sway makes thin lines on far houses creep up and down.
    cam.position.set(0.0 + (Math.random() - 0.5) * j, lerp(1.1, 1.56, this.stand) + (g.ride ? 0.27 : 0) + (Math.random() - 0.5) * j, lerp(0.02, -0.12, this.stand) - 0.72 * this.lean);
    const P = g.player; if (P) {
      const st = (g.stride ?? 0) * Math.PI, sp = clamp((g.speed ?? 0) / 6) * sw; cam.position.x += P.x; cam.position.z += P.z; const h = Math.hypot(P.x, P.z) > 0.01 ? snowHeight(P.x, P.z) : 0; this.floor = (this.floor ?? h) + (h - (this.floor ?? h)) * Math.min(1, dt * 9); cam.position.y += this.floor + Math.abs(Math.sin(st)) * 0.075 * sp;
      cam.position.x += Math.cos(cam.rotation.y) * Math.sin(st) * 0.03 * sp; cam.position.z -= Math.sin(cam.rotation.y) * Math.sin(st) * 0.03 * sp;
      this.sun.target.position.set(P.x, 0, P.z - 2.6); this.sun.position.copy(this.sunDir).add(this.sun.target.position);
    }
    this.roll += (((g.running ? Math.sin((g.stride ?? 0) * Math.PI) * 0.008 + clamp((g.slide ?? 0) * 0.12, -0.09, 0.09) + (g.woozy ?? 0) * 0.11 * Math.sin(t * 1.35 + 0.8) : 0) * sw) - this.roll) * Math.min(1, dt * 7);
    const base = g.menu ? 0.02 : g.far ? -0.13 : lerp(this.portrait ? -0.36 : -0.3, -0.56, this.stand) - 0.2 * this.lean;
    this.pitch = (this.pitch ?? base) + (base - (this.pitch ?? base)) * k;
    cam.rotation.set(this.pitch + L.y, (g.menu ? -0.06 + Math.sin(t * 0.05) * 0.05 * sw : 0) + L.x, this.roll);
    if (this.yard.root.visible && this.yard.update(dt, t, g.flags, this.T.lantern, g.cup) === 'landed') this.brown.burst(this.yard.loose.position.x, 0.05, this.yard.loose.position.z, 24, 0.5, 0.9, 0.013, 0.1); this.brown.update(dt); if (!g.cup) this.yard.held.visible = false;
    this.rod.setHand(!!g.hand);
    const fov = (this.portrait ? 66 : 55) + (g.running ? 5 * clamp((g.speed ?? 0) / 6) * sw : 0) + (g.ride ? 9 * clamp(g.ride.speed / 15) * sw : 0) + (g.focus ? -5 * g.focus : 0); this.fov += (fov - this.fov) * (1 - Math.exp(-dt * 3)); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    // A film shot, in site metres: { at: [x, y, z], to: [x, y, z], fov }.
    const C = g.cine; if (C) { cam.position.set(C.at[0] - this.base.x, C.at[1], C.at[2] - this.base.z); cam.lookAt(C.to[0] - this.base.x, C.to[1], C.to[2] - this.base.z); if (Math.abs(cam.fov - C.fov) > 0.01) { cam.fov = this.fov = C.fov; cam.updateProjectionMatrix(); } this.sun.target.position.set(C.to[0] - this.base.x, 0, C.to[2] - this.base.z); this.sun.position.copy(this.sunDir).add(this.sun.target.position); this.filmed = true; }
    else if (this.filmed && !P) { this.filmed = false; this.sun.target.position.set(0, 0, -2.6); this.sun.position.copy(this.sunDir).add(this.sun.target.position); }
    if (g.ride) { cam.rotation.z += g.ride.lean * 0.45 * sw; this.sled.set(g.ride, t, this.portrait ? 0.85 : 0); }
    if (this.trail) { this.trail.update(t); if (P) { this.ground.group.position.set(P.x, 0, P.z); this.scenery.far.position.set(P.x, 0, P.z); } }
    this.site?.update(dt, t, cam, this.halfWidth()); this.carry(dt, g);
    this.sky.position.copy(cam.position); cam.updateMatrixWorld();

    this.auger.group.visible = g.auger != null; if (g.auger != null) this.auger.set(g.auger, g.rpm, dt, g.rpm);
    this.rod.group.visible = g.rod; if (g.rod) this.rod.update(dt, { lift: g.lift, load: g.load, spring: g.spring, slack: g.slack, reel: g.reelSpin });
    if (this.second.root.visible) this.second.update(dt, g.second ?? { wet: !this.there || this.jigDown !== false });
    const fill = this.poseFish(dt, g); this.sleeves(); const mouth = this.fish?.visible ? this.mouth() : null;

    // The lure hangs under the tip, then sinks through the hole at true scale.
    const tip = this.rod.tip, l = this.lure.position;
    if (mouth) { l.copy(mouth); l.y -= 0.03; this.lure.visible = fill > 0 || g.fishPose.mode === 'out'; this.lure.rotation.set(0, t * 0.4, Math.sin(t * 2) * 0.12); }
    else if (g.rod) {
      const k = clamp(g.lureDepth * 1.5), wet = clamp((0.1 - l.y) * 4);
      l.set(lerp(tip.x, 0, wet), lerp(tip.y, 0.5, k) - 0.36 - g.lureDepth * 0.3048, lerp(tip.z, HOLE_Z, wet));
      this.lure.visible = !g.fishOn && l.y > -1; this.lure.rotation.set(Math.sin(t * 2.1) * 0.1, t * 1.1, Math.sin(t * 1.7) * 0.1);
    } else this.lure.visible = false;
    if (g.rod) {
      const to = this.to ??= V(0, 0, 0); if (mouth) to.copy(mouth); else if (g.fishOn) to.set(Math.cos(g.side) * g.pull * 0.5, -1, HOLE_Z + Math.sin(g.side) * g.pull * 0.5); else { to.copy(l); to.y = Math.max(-1, to.y + 0.026); }
      this.rod.string(to, HOLE_R, this.ground.iceLen);
    }
    if (this.fish) for (const m of this.fish.userData.mats) m.emissiveIntensity = fill * { morning: 0.34, day: 0.2, night: 0.2 }[this.time];
    if (this.time === 'night') this.head.intensity = 9 * (1 - fill * 0.72);
  }
  // An event: put up its site, or take it down and go back to `lake`. The Extravaganza's site is
  // built here. Other events bring their own, and the way they face.
  openSite(lake, o, site, view = 0) { this.setLake(lake); this.standAt({ ...lake.look, lake: lake.id }, view); this.ground.setFlat(true); this.site = site ?? makeSite({ ...o, phone: this.phone }); this.scene.add(this.site.root); this.blocks = null; this.setMonth(this.month); }
  closeSite() { if (!this.site) return; this.site.dispose(); this.site = null; this.setMonth(this.month); this.base.x = this.base.z = 0; this.ground.setFlat(false); this.sit(false); if (this.tote) this.tote.root.visible = false; }
  // The time of the season, an id from data/months.js. An event keeps its own date.
  setMonth(id) { this.month = id; this.scenery.festive(id === 'dec' && !this.site); this.dirty = true; }
  // Work from this hole. It moves to the origin, where the full hole is drawn.
  atHole(h, mine) { this.base.x = h.x; this.base.z = h.z - HOLE_Z; this.site.hideHoles(mine ? [h] : []); this.scenery.near.visible = mine; this.scenery.tracks.visible = false; this.sit(false); }
  // What the angler carries on foot: a pail with a fish in it, and the contest ticket.
  carry(dt, g) {
    if (!g.tote && !this.tote?.root.visible) return; const T = this.tote ??= makeTote(this.cam); T.root.visible = !!g.tote; if (g.tote) T.update(dt, this.clock, g.tote, this.portrait, g.motion ? clamp((g.speed ?? 0) / 5) : 0, (g.stride ?? 0) * Math.PI);
  }
  dress(gear, trim) { for (const [slot, color] of Object.entries(gear)) { dress(slot, color); this.scenery.near.userData[slot]?.color.set(color); if (slot === 'pail') this.pailColor = color; } this.tote?.paint(this.pailColor); this.mineRod = { ...trim, color: gear.rod ?? '#1c2b33' }; this.holdRod(); }
  // The patches on your coat, one for each lake you have won in Survival
  sew(ids) { this.arms[1].sew(ids); }
  faceHole() { this.look.x = this.look.y = this.aim.x = this.aim.y = 0; }
  // Radians per pixel. At speed 1 the scene moves a little faster than the finger.
  lookScale(speed) { const v = this.cam.fov * Math.PI / 180, h = 2 * Math.atan(Math.tan(v / 2) * this.cam.aspect); return { x: h / innerWidth * 1.25 * speed, y: v / innerHeight * 1.25 * speed }; }
  // The point of the jaw, following the same bend the shader applies.
  mouth() {
    const f = this.fish, u = f.userData.uni; f.updateMatrixWorld();
    return V(0.488, -0.008, u.uBend.value * 0.12 * Math.sin(u.uPhase.value) + u.uCurl.value * 0.17).applyMatrix4(f.matrixWorld);
  }
  // Returns how far the fish has come into the angler's hands, 0 to 1.
  poseFish(dt, g) {
    const f = this.fish, t = this.clock, cam = this.cam, P = g.fishPose; this.hands.forEach(m => (m.visible = false));
    if (!f) return 0; if (++this.sculpted === 0 || this.sculpted === 8) this.sculpt(this.sculpted >> 3); f.visible = false; if (!P || P.mode === 'deep') { this.swam = false; return 0; }
    const u = f.userData.uni, len = this.fishLen; this.phase += dt * P.beat; u.uPhase.value = this.phase; u.uBend.value += (P.bend - u.uBend.value) * Math.min(1, dt * 8); u.uCurl.value = P.curl ?? 0; f.visible = true;
    const S = this.swim ??= { a: 0, turn: 0, r: 0, y: 0, tilt: 0 };
    if (P.mode === 'under') {
      // The head always points up the line, swung to one side when the fish runs.
      const e = this.swam ? 1 - Math.exp(-dt * 4) : 1, top = -this.ground.iceLen - 0.03; this.swam = true;
      S.r += (P.reach - S.r) * e; S.y += (Math.max(-0.95, top - P.down * 0.045 - len * 0.03) - S.y) * e; S.turn += (P.swing - S.turn) * e; S.tilt += (P.tilt - S.tilt) * e;
      const a = g.side, hx = Math.cos(a) * S.r, hz = Math.sin(a) * S.r, yaw = Math.atan2(Math.sin(a), -Math.cos(a)) + S.turn;     // yaw that faces the hole
      f.quaternion.setFromAxisAngle(V(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), S.tilt));
      const head = V(0.488 * len, 0, 0).applyQuaternion(f.quaternion); f.position.set(hx - head.x, S.y - head.y, HOLE_Z + hz - head.z);
      f.userData.tint(new THREE.Color('#12303a').lerp(new THREE.Color(1.9, 2.3, 2.3), clamp(1.1 - P.down / 8))); this.from = { p: f.position.clone(), q: f.quaternion.clone() };
      return 0;
    }
    f.userData.tint('#ffffff');
    // On the scale at the weigh-in tent.
    if (P.mode === 'lay') { f.position.set(P.at[0] - this.base.x, P.at[1] + len * 0.05, P.at[2] - this.base.z); f.rotation.set(-0.95, P.yaw, 0, 'YXZ'); return 1; }
    // On a wide screen the whole fish fits to the left of the catch card.
    const wide = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect, room = 0.945 - Math.min(330 / innerWidth, 0.4), d = this.portrait ? Math.max(0.5, 0.33 + len * 1.9) : Math.max(0.5, 0.38 + len * 0.6, len * 1.04 / (wide * (room - 0.075))), hx = this.portrait ? 0 : (Math.min(0.42, room - len * 0.52 / (wide * d)) - 0.5) * wide * d, hy = (this.portrait ? 0.14 : 0) * d;
    const hold = V(hx, hy, -d).applyMatrix4(cam.matrixWorld), qh = cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1 + Math.sin(t * 0.7) * 0.05, Math.PI + 0.18 + Math.sin(t * 0.55) * 0.16 + clamp(P.turn ?? 0, -0.6, 0.6) / (1 + Math.max(0, len - 0.6)), -0.04)));
    const ease = x => x * x * (3 - 2 * x), line = ease(clamp(P.k / 0.16)), rise = ease(clamp((P.k - 0.08) / 0.42)), e = ease(clamp((P.k - 0.45) / 0.55));
    const q0 = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), p0 = V(0, lerp(-len * 0.62, len * 0.52 + 0.05, rise), HOLE_Z), from = this.from ?? { p: p0, q: q0 };
    f.position.lerpVectors(from.p, p0, line).lerp(hold, e); f.quaternion.slerpQuaternions(from.q, q0, line).slerp(qh, e);
    u.uBend.value *= 1 - 0.12 * e * Math.min(1, dt * 60); u.uCurl.value *= 1 - 0.5 * e;          // a firm hold
    if (e > 0.75) this.cradle(f, len, (1 - e) * 4);
    return e;
  }
  // Shape one mitt for the fish on the line. This runs during the fight, one hand at a time.
  sculpt(i) {
    const f = this.fish, m = this.hands[i], g = fishHold(f, this.fishLen, i), h = f.userData.uni.uHold.value; m.geometry.dispose(); m.userData.fits = !!g; if (!g) return;
    m.geometry = g; h.setComponent(i, g.userData.x); h.z = 0.05 / this.fishLen;
  }
  // Bring the mitts up from below, and let them move with the fish from then on.
  cradle(f, len, away) {
    while (this.sculpted < 8) if (++this.sculpted === 0 || this.sculpted === 8) this.sculpt(this.sculpted >> 3);
    const { sway } = f.userData, q = this.q1 ??= new THREE.Quaternion(), up = this.yUp ??= V(0, 1, 0);
    this.hands.forEach(m => {
      if (!(m.visible = m.userData.fits)) return; const { x, low } = m.geometry.userData, e = 0.03 / len;
      m.position.set(x, low, sway(x)).multiplyScalar(len).applyQuaternion(f.quaternion).add(f.position); m.position.y -= away * 0.3;
      m.quaternion.copy(f.quaternion).multiply(q.setFromAxisAngle(up, Math.PI - Math.atan((sway(x + e) - sway(x - e)) / (2 * e))));
    });
  }
  // Get on the snowmobile, or off. It is built for the first ride. The headlamp reaches farther on it.
  saddle(on) {
    if (on && !this.sled) { this.sled = new Sled(); this.scene.add(this.sled.group); } if (!this.sled) return; if (on) { this.stand = this.lean = 0; this.pitch = -0.13; }
    this.sled.group.visible = on; this.head.distance = on ? 60 : 26; this.head.intensity = this.T.headlamp * (on ? 60 : 9); this.head.target.position.y = on ? 0.12 : -0.32;
  }
  // Open lake to ride across, or null to come back to the hole. The snow and the shore go along with you
  setTrail(trail) { const had = this.trail; had?.dispose(); this.trail = trail; if (trail) this.scene.add(trail.root); if (had || trail) { this.ground.setOpen(!!trail); if (!trail) this.sit(false); } this.dirty = true; }
  // Thin ice to ride around, or null to clear it away
  setThin(ice) { this.thin?.dispose(); this.thin = ice; if (ice) this.scene.add(ice.root); this.dirty = true; }
  // Give every hand in sight an arm that reaches back to the angler's shoulder.
  sleeves() {
    const [L, R] = this.arms, cam = this.cam, own = (this.mine ??= [V(), V(), V(), V()]); L.mesh.visible = R.mesh.visible = false;
    const wear = (hand, onCam, ahead = 0, low = 0, wide = 0) => {
      const a = hand.userData.side > 0 ? R : L, s = a.side, sh = own[s > 0 ? 0 : 1], out = own[s > 0 ? 2 : 3]; sh.set(s * (0.2 + wide), -0.3 - low, 0.02 - ahead); out.set(s * 0.75, -1, 0.1);
      if (onCam) { sh.applyMatrix4(cam.matrixWorld); out.transformDirection(cam.matrixWorld); } else sh.add(cam.position); a.wear(hand, sh, out);
    };
    if (this.sled?.group.visible) this.sled.hands.forEach(m => wear(m, true, -0.05, 0.1, 0.06)); if (this.auger.group.visible) this.auger.hands.forEach(m => wear(m, false, -0.12, 0, this.auger.kind !== 'hand' ? 0 : m.userData.side < 0 ? 0.42 : 0.1)); if (this.rod.group.visible) { if (this.rod.byHand) this.rod.hands.forEach(m => wear(m, false, 0.06)); else wear(this.rod.mitt); }
    if (this.yard.root.visible && this.yard.held.visible) wear(this.yard.mitt, true); const low = clamp((this.fishLen - 0.5) / 0.4) * 0.22 + clamp((this.fishLen - 1.1) / 0.5) * 0.25; this.hands.forEach(m => { if (m.visible) wear(m, true, 0, low); });
  }
  // Set out the second rod, or put it away.
  setSecond(on) { this.second.root.visible = on; this.shanty.cover.visible = !on; this.sit(false); }
  // Slide over to the second hole, or back. The hole you use is always at the origin.
  sit(there) {
    const x = this.seat.x = there ? SECOND.x : 0, z = this.seat.z = there ? SECOND.z - HOLE_Z : 0, S = this.scenery, b = this.snow.userData, R = this.shanty.room, inside = this.shanty.inside, floor = inside ? R.floor : 0, bx = this.base.x + x, bz = this.base.z + z;
    this.site?.place(bx, bz); S.far.position.set(-bx, 0, -bz); S.near.position.set(-x, 0, -0.4 - z); S.tracks.position.set(-x, 0, -z); this.shanty.root.position.set(-x, 0, -z); this.ground.uOff.value.set(bx, bz); b.uMin.value.set(R.x0 - x, 0, R.z0 - z); b.uMax.value.set(R.x1 - x, inside ? R.top : -1, R.z1 - z);
    this.second.place(there ? -SECOND.x : SECOND.x, there ? 2 * HOLE_Z - SECOND.z : SECOND.z, floor, there ? 1 : -1); this.there = there; this.holdRod(); this.dirty = true;
  }
  // The rod in your hand is your own, or the second rod while you are at its hole. The other one stays behind.
  holdRod() { const mine = this.mineRod ??= { color: '#1c2b33' }, now = this.there ? DEAD : mine; this.rod.trim(now); this.rod.blank.mesh.material.color.set(now.color); this.second.lay(this.there ? mine : null); }
  houseSpots() { this.scenery.far.updateMatrixWorld(); const o = this.yard.origin; return this.scenery.homes.map(h => { const p = h.getWorldPosition(V(0, 0, 0)); return { x: p.x + o.x, z: p.z + o.z }; }); }
  // Things a runner has to go around, in lake coordinates. They only move when the spot changes.
  obstacles() {
    this.blocks ??= [...this.houseSpots().map(h => ({ ...h, r: 2.9 })), ...this.scenery.trees.map(t => ({ r: 0.95, ...t }))];
    return this.blocks;
  }
  turning() { return Math.abs(this.aim.x - this.look.x) + Math.abs(this.aim.y - this.look.y) > 0.0015; }
  halfWidth() { return Math.atan(Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect); }
  // Lay out the flag-up yard around the tip-up in play, or put the jigging spot back.
  openYard(on, tips, k) {
    const Y = this.yard, S = this.scenery; Y.root.visible = on; S.tracks.visible = !on && !this.shanty.root.visible; if (on) Y.place(tips, k); else { Y.origin.x = Y.origin.z = 0; this.sun.target.position.set(0, 0, -2.6); this.sun.position.copy(this.sunDir).add(this.sun.target.position); Y.held.visible = false; }
    if (this.site) { S.tracks.visible = false; return this.sit(false); } const { x, z } = Y.origin; S.far.position.set(-x, 0, -z); S.near.position.set(-x, on ? snowHeight(-x, -z) - 0.05 : 0, -0.4 - z); this.ground.uOff.value.set(x, z);
  }
  tossMug(P) {
    const c = this.cam, at = V(0.17, -0.12, -0.45).applyMatrix4(c.matrixWorld), v = V(-0.5 + Math.random() * 0.5, 3.0, -4.6).applyQuaternion(c.quaternion); this.yard.spill(at, v);
    this.brown.burst(at.x, at.y + 0.04, at.z, 130, 0.45, 0.5, 0.0085, 0.04, v);
  }
  // Build what stands around a spot: the lake's own look, with the spot's scene laid over it.
  standAt(look, view = 0) { this.scenery.stand(look, view); this.view = view; this.blocks = null; this.ground.uBare.value = look.bare; this.ground.uBlack.value = look.black ?? 0; this.ground.uWet.value = look.wet ?? 0; if (this.T) { this.scenery.apply(this.T); this.lamps(); } this.dirty = true; }
  setSpot(spot) {
    if (this.spot !== spot) { this.spot = spot; this.standAt({ ...this.lake.look, ...spot.scene, lake: this.lake.id, spot: spot.place ?? spot.id }, spot.view); } this.bearings = spot.sun ?? this.lake.look.sun ?? SUN; if (!this.T) return; const real = this.bearings?.[this.time], a = real === undefined ? rad(TIMES[this.time].sun.az) : rad(real) - spot.view;
    if (Math.abs(a - this.sunAt) > 1e-3) { this.setTime(this.time, this.T); this.dirty = true; }
  }
  // Lights that are off are taken out of the scene, because every one costs work on every pixel.
  lamps() { if (!this.T) return; const on = !!this.T.lantern, inside = this.shanty.root.visible; this.head.visible = this.scenery.lamp.visible = on && !inside; if (this.scenery.houseLamp) this.scenery.houseLamp.visible = on; this.breath.level = inside ? 0 : { morning: 0.13, day: 0.06, night: 0.1 }[this.time]; }
  // No snow falls inside the walls.
  keepDry() { const R = this.shanty.room, b = this.snow.userData; b.uMin.value.set(R.x0, 0, R.z0); b.uMax.value.set(R.x1, this.shanty.inside ? R.top : -1, R.z1); }
  // Step into the fish house, or back out on the open ice.
  goInside(on) {
    if (this.shanty.inside === on) return; this.shanty.show(on); this.scenery.near.visible = this.scenery.tracks.visible = !on; this.keepDry();
    this.lamps(); this.dirty = true;
  }
  setLake(lake, first) {
    if (this.lake === lake) return; this.lake = lake; this.bearings = lake.look.sun; this.scenery.setLake(); this.shanty.setStyle(lake.house.style); if (this.shanty.inside) this.keepDry(); this.spot = null; this.blocks = null;
    if (!first) this.dirty = true;
  }
  // Build the shaders for what is on screen without holding up the page. The rest follow
  // later, so nothing stalls the first time it shows.
  async warm(all) {
    const s = this.scene, kids = s.children; if (!all) s.children = kids.filter(o => o.visible);
    const built = this.r.compileAsync(s, this.cam); s.children = kids; await built;
  }
  // Draw the whole site once behind the fade, hidden parts too. Then its pictures and models
  // are on the graphics chip before the first step, and none of them load during the walk.
  prime() {
    const was = [], T = this.tote ??= makeTote(this.cam); for (const r of [this.site.root, T.root]) r.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    this.render(); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; }
  }
  // Nothing near you moves on the main menu, so its shadows can wait.
  // `room` is the dark house, which takes the whole screen while you spear
  render() { if (this.room) return this.room.render(); this.r.shadowMap.needsUpdate = this.odd++ % (this.calm ? 12 : 3) === 0; this.r.render(this.scene, this.cam); if (this.peek && this.below) this.below.render(this.r, this.peek); }
}
