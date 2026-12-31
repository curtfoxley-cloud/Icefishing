import { snowHeight } from './world/ground.js';
import { clamp } from './sim/rng.js';

const $ = id => document.getElementById(id), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TOP = 15;     // meters a second, about 34 miles an hour
// The lake is drawn flat on a Survival ride, so this is all the bounce there is
const bumps = (x, z) => 0.085 + Math.sin(x * 0.55 + z * 0.21) * Math.sin(z * 0.38 - x * 0.12) * 0.045 + Math.sin(x * 1.7 + z * 0.6) * Math.sin(z * 1.25) * 0.015;
// Riding to another spot. You leave the old hole, the picture fades to snow, and you come in
// to the new one. It takes about 12 seconds, and "Go right there" skips it.
export const Ride = {
  startRide(id) {
    if (id === this.spot.id || this.state === 'ride') return this.arrive(id);
    this.fade(() => {
      this.packUp();
      this.trek = { to: id, leg: 0, far: Math.min(62, (this.lake.look.edge ?? 70) * 0.86) }; const a = this.lane(0); this.mount(Math.sin(a) * -4, Math.cos(a) * -4, a); this.audio.kind = 'sled'; this.audio.crunch(0, 0.3); this.go('ride');
    });
  },
  // Everything off the ice, before you get on the sled
  packUp() { this.clearTwo(); this.fight = null; this.world.setFish(null); this.flags = null; this.cup = null; this.world.openYard(false); this.goInside(false); this.audio.setAuger(0, 0); this.ui.hush(); this.ui.show('tens', false); this.ui.show('hud', true); this.world.peek = null; },
  // The clearest way near a heading, far from trees, houses and people. `way` is 1 going out and -1 coming in.
  lane(want, way = 1) {
    const block = this.world.obstacles(), far = this.trek.far; let best = want, most = -1e9;
    for (let i = -9; i <= 9; i++) { const a = want + i * 0.1, dx = -Math.sin(a) * way, dz = -Math.cos(a) * way; let room = 5; for (const b of block) { const along = b.x * dx + b.z * dz; if (along > 0 && along < far + 6) room = Math.min(room, Math.abs(b.x * dz - b.z * dx) - b.r); } const v = room - Math.abs(i) * 0.12; if (v > most) { most = v; best = a; } }
    return best;
  },
  mount(x, z, yaw) { const W = this.world; this.sled = { x, z, yaw, speed: 0, steer: 0, lean: 0, y: snowHeight(x, z), tilt: 0 }; W.look.x = W.aim.x = yaw; W.look.y = W.aim.y = 0; W.floor = null; W.saddle(true); W.scenery.near.visible = W.scenery.tracks.visible = false; W.ground.setDrilled(false); W.ground.setSlush(0); this.t = 0; },
  comeIn() { const T = this.trek, v = this.sled.speed; T.leg = 1; this.setSpot(T.to); const a = this.lane(0, -1); this.mount(Math.sin(a) * T.far, Math.cos(a) * T.far, a); this.sled.speed = v; this.world.ground.setDrilled(false); this.ui.say(this.spot.name, 3, 'big'); },
  arrive(id = this.trek?.to ?? this.spot.id) { if (this.surv) return this.survArrive(); this.dismount(); if (id !== this.spot.id) this.setSpot(id); this.begin(); },
  dismount() { if (!this.sled) return; const W = this.world, out = !W.shanty.inside; this.sled = this.trek = null; W.saddle(false); W.scenery.near.visible = W.scenery.tracks.visible = out; this.audio.setAuger(0, 0); $('mark').hidden = true; W.faceHole(); },
  on_ride(dt, inp, act, g) {
    const S = this.sled, T = this.trek, W = this.world, A = this.audio, H = this.set.haptics, push = Math.max(inp.act ? 1 : 0, inp.fwd) * clamp(this.t * 2), busy = this.fading > 0, open = T.leg === 'open', top = open ? TOP * this.openPace(S) : TOP;
    const want = clamp(wrap(W.look.x - S.yaw), -0.7, 0.7); S.steer += (want - S.steer) * Math.min(1, dt * 9); S.yaw += S.steer * Math.min(1, S.speed / 5) * 2.6 * dt; if (Math.abs(wrap(W.look.x - S.yaw)) > 1.2) W.aim.x = S.yaw + 1.2 * Math.sign(wrap(W.look.x - S.yaw));
    S.speed += (push * top - S.speed) * Math.min(1, dt * (push ? 0.85 : 1.1)); S.x -= Math.sin(S.yaw) * S.speed * dt; S.z -= Math.cos(S.yaw) * S.speed * dt; S.lean += (S.steer * clamp(S.speed / 10) * 0.16 - S.lean) * Math.min(1, dt * 6);
    for (const h of W.obstacles()) { const r = h.r + 0.6, dx = S.x - h.x, dz = S.z - h.z, d = Math.hypot(dx, dz); if (d < r && d > 0.01) { S.x += dx / d * (r - d); S.z += dz / d * (r - d); if (S.speed > 4) { this.input.buzz(60, 0.7, H); A.crunch(0, 0.4); } S.speed *= Math.exp(-dt * 5); } }
    const r = Math.hypot(S.x, S.z), edge = T.far + 8; if (!open && r > edge) { S.x *= edge / r; S.z *= edge / r; }
    const high = open ? bumps : snowHeight, nose = high(S.x - Math.sin(S.yaw) * 1.1, S.z - Math.cos(S.yaw) * 1.1), here = high(S.x, S.z); S.y += (here - S.y) * Math.min(1, dt * 14); S.tilt += (Math.atan2(nose - here, 1.1) - S.tilt) * Math.min(1, dt * 9);
    if (open && this.way.foot) A.setAuger(0, 0); else A.setAuger(0.16 + 0.2 * push + 0.64 * S.speed / TOP, S.speed / TOP * 0.5); if (S.speed > 3 && Math.random() < dt * 34) { const s = Math.random() < 0.5 ? -1 : 1, c = Math.cos(S.yaw), n = Math.sin(S.yaw); W.bits.burst(S.x + c * s * 0.55 - n * 1.3, S.y + 0.06, S.z - n * s * 0.55 - c * 1.3, 3, 0.6, 0.5 + S.speed * 0.07, 0.013, 0.12, { x: c * s * 1.2 - n * S.speed * 0.75, y: 0, z: -n * s * 1.2 - c * S.speed * 0.75 }); }
    if ((this.hum = (this.hum ?? 0) - dt) <= 0) { this.hum = 0.16; if (S.speed > 2) this.input.buzz(24, 0.05 + S.speed / TOP * 0.12, H); }
    if (this.t > 0.6) this.tip('ride', this.input.device === 'touch' ? 'Hold Ride, and drag to turn' : this.input.device === 'pad' ? 'Left stick up to ride. Right stick turns' : 'Hold W to ride. A and D turn', 5);
    if (!busy && T.leg === 0 && r > T.far) { T.leg = 1; this.fade(() => this.comeIn()); } else if (open) this.tickOpen(dt);
    else if (!busy && T.leg === 1 && r < 7) { T.leg = 2; this.fade(() => this.arrive(T.to)); }
    const el = $('mark'); if (T.leg !== 1 || busy || !this.set.assist) el.hidden = true; else { const off = wrap(Math.atan2(S.x, S.z) - W.look.x), half = W.halfWidth(), side = Math.abs(off) > half * 0.9; el.hidden = false; el.style.left = (side ? (off > 0 ? 12 : 88) : clamp(0.5 - 0.5 * Math.tan(clamp(off, -1.4, 1.4)) / Math.tan(half), 0.1, 0.9) * 100) + '%'; this.ui.text('mark', side ? (off > 0 ? '‹ Your spot' : 'Your spot ›') : `Your spot, ${Math.round(r * 3.28)} ft`); }
    Object.assign(g, { player: { x: this.sled.x, z: this.sled.z }, far: true, ride: this.sled, speed: 0 });
  }
};
