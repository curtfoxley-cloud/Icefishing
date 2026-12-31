import CLIPS from 'voice-clips';
import { loonWail } from './loon.js';
import { gustAt } from './data/weather.js';

// A recording waits outside the script until it is played: in a file under sounds/ in the
// Android app and on the web, or as text at the end of the page in the one-file game.
async function sound(id) {
  const kept = document.getElementById(`clip-${id}`); if (kept) return Uint8Array.from(atob(kept.textContent), ch => ch.charCodeAt(0)).buffer;
  const r = await fetch(`sounds/${CLIPS[id]}`); if (!r.ok) throw new Error(`${r.status} for ${CLIPS[id]}`); return r.arrayBuffer();
}

const clamp01 = x => Math.min(1, Math.max(0, x));

// Most sound is synthesised here. The only audio files are the recordings in src/voice:
// loons, and the Extravaganza's crowd, cannon, applause and anthem.
export class Audio {
  constructor() { this.vol = { master: 0.8, ambient: 0.8 }; this.ctx = null; this.next = {}; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); this.out = c.createGain(); const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; this.out.connect(lim).connect(c.destination);
    this.amb = c.createGain(); this.amb.connect(this.out);
    const b = this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Long, soft tail for sounds that cross the lake.
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < q.length; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.22; q[i] = lp * Math.pow(1 - i / q.length, 2.6); } }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = this.vg = c.createGain(); vg.gain.value = 0.9; vg.connect(this.out);
    this.wind = [this.windLayer(260, 0.7), this.windLayer(720, 2.2)]; this.grit = this.windLayer(3400, 0.7);
    this.auger = this.makeAuger(); this.setVolumes(this.vol);
  }
  // Walls take the edge off the wind, and the heater hums. `house` is the shanty, or false
  // outdoors. Its `air` says how the house on this lake sounds. The list is in houses.js.
  setInside(house) { this.inside = house; if (this.ctx) this.setVolumes(this.vol); }
  // What each fire sounds like when nothing else does: a blower, a propane burner, a draft up a pipe, a gas grate
  hum(kind) {
    if (kind === this.fan?.kind) return; const c = this.ctx; if (this.fan) { this.fan.s.stop(); this.fan.g.disconnect(); this.fan = null; } if (!kind) return;
    const [hz, q, vol] = { fan: [210, 2.5, 0.11], tank: [620, 0.5, 0.05], wood: [115, 0.9, 0.11], gas: [170, 0.8, 0.055] }[kind];
    const s = this.src(true), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; g.gain.setTargetAtTime(vol, c.currentTime, 0.6); s.connect(f).connect(g).connect(this.out); s.start(); this.fan = { s, g, kind };
  }
  // ---- small sounds of a house, all kept low ----
  // Split wood pops in ones and twos
  crackle() { for (let i = 0, n = Math.random() < 0.25 ? 3 : 1; i < n; i++) this.hiss({ f: 1400 + Math.random() * 2600, q: 1.2, dur: 0.008 + Math.random() * 0.018, gain: 0.03 + Math.random() ** 3 * 0.12, at: i * (0.03 + Math.random() * 0.06) }); }
  // A tent wall fills with wind and lets go
  flap() { const k = clamp01((this.air?.blow ?? 0.5) / 1.6); for (let i = 0, n = 1 + (Math.random() * 3 | 0); i < n; i++) this.hiss({ f: 340, f2: 170, q: 0.6, dur: 0.1 + Math.random() * 0.08, gain: 0.05 + 0.13 * k, at: i * 0.17, attack: 0.03 }); }
  // Logs shift as the stove warms them
  timber() { for (let i = 0; i < 4; i++) this.hiss({ f: 330 + i * 26, f2: 300 + i * 24, q: 5, dur: 0.07, gain: 0.06, at: i * 0.075, attack: 0.02 }); }
  bubble() { const f = 170 + Math.random() * 190; this.tone({ f, f2: f * 1.7, dur: 0.06 + Math.random() * 0.05, gain: 0.012 + Math.random() * 0.016, attack: 0.015 }); }
  // A ball game on the radio, too low to follow: the shape of talk, with no words in it
  murmur() { let at = 0; for (let i = 0, n = 16 + Math.random() * 14; i < n; i++) { const dur = 0.07 + Math.random() * 0.12; this.hiss({ f: 420 + Math.random() * 420, f2: 380 + Math.random() * 300, q: 3.5, dur, gain: 0.018 + Math.random() * 0.022, at, attack: 0.025 }); at += dur + 0.05 + (Math.random() < 0.15 ? 0.45 : 0); } }
  async clip(id) {
    if (!CLIPS[id] || !this.ctx) return null; this.clips ??= {};
    try { return this.clips[id] ??= await this.ctx.decodeAudioData(await sound(id)); } catch (e) { console.warn(`Clip ${id} would not play`, e); return null; }
  }
  async voice(id, from = 0) { const b = await this.clip(id); if (!b) return; const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(0, from); this.saying = s; s.onended = () => { if (this.saying === s) this.saying = null; }; }
  hushVoice() { try { this.saying?.stop(); } catch { /* already over */ } this.saying = null; }
  // ---- the Extravaganza ----
  // The crowd is a recording in src/voice named `crowd`. With none there, the bay stays quiet.
  async fair(on) {
    if (!on) { this.bed?.s.stop(); this.bed?.g.disconnect(); this.bed = null; this.wantBed = false; return; } this.wantBed = true; const b = await this.clip('crowd'); if (!b || !this.wantBed || this.bed) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.amb); s.start(0, Math.random() * b.duration); this.bed = { s, g };
  }
  fairAt({ x, z }, live) { if (!this.bed) return; const k = 1 / (1 + (Math.hypot(x, z) / 38) ** 2); this.bed.g.gain.setTargetAtTime((this.hushed ? 0.03 : 0.11 + 0.39 * k) * (live ? 0.8 : 1), this.ctx.currentTime, 0.7); }
  hushFair(on) { this.hushed = on; }
  async cheer(k) { const b = await this.clip(k > 0.7 ? 'cheer' : 'clap'); if (!b) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = 0.55 * k; s.connect(g).connect(this.out); s.start(); }
  // A black powder cannon: a hard crack, a push of low air, and the echo off the far shore.
  async cannon(k) {
    if (!this.ctx) return; const b = await this.clip('cannon'); if (b) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = k; s.connect(g).connect(this.out); s.start(); return; }
    this.hiss({ f: 1800, f2: 260, q: 0.4, dur: 0.16, gain: 1.4 * k, attack: 0.001, wet: 1.4 }); this.hiss({ f: 150, f2: 45, q: 0.5, dur: 1.1, gain: 2.2 * k, attack: 0.004, wet: 1.8, type: 'lowpass' }); this.hiss({ f: 420, f2: 90, q: 0.6, dur: 0.5, gain: 1.1 * k, attack: 0.003, wet: 1.2 });
    for (const [at, v] of [[0.62, 0.32], [1.25, 0.2], [2.1, 0.1]]) this.hiss({ f: 260, f2: 70, q: 0.5, dur: 1.3, gain: v * k, at, attack: 0.05, wet: 1.6, type: 'lowpass' });
  }
  setVolumes(v) { this.vol = v; if (!this.ctx) return; this.out.gain.setTargetAtTime(v.master, this.ctx.currentTime, 0.05); this.amb.gain.setTargetAtTime(v.ambient * (this.inside ? this.inside.air.walls : 1), this.ctx.currentTime, 0.05); this.room = this.inside ? this.inside.air : null; this.hum(this.room?.fire); }
  suspend(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
  src(loop) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = loop; return s; }
  windLayer(f, q) { const c = this.ctx, s = this.src(true), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = 0; s.connect(bp).connect(g).connect(this.amb); s.start(0, Math.random() * 3); return { bp, g, f }; }
  makeAuger() { return { o: null }; }
  spinUp(a) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(), o = c.createOscillator(), o2 = c.createOscillator(), n = this.src(true), nb = c.createBiquadFilter(), ng = c.createGain(), og = c.createGain(), sh = c.createWaveShaper();
    g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 900; o.type = 'sawtooth'; o2.type = 'square'; og.gain.value = 0.34; sh.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4));
    o.connect(og); o2.connect(og); og.connect(sh).connect(lp).connect(g); nb.type = 'bandpass'; nb.frequency.value = 1900; nb.Q.value = 0.7; ng.gain.value = 0; n.connect(nb).connect(ng).connect(g); g.connect(this.out); o.start(); o2.start(); n.start();
    Object.assign(a, { g, lp, o, o2, n, ng, nb });
  }
  spinDown(a) { const { g, o, o2, n } = a; a.o = null; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); for (const x of [o, o2, n]) x.stop(this.ctx.currentTime + 0.5); setTimeout(() => g.disconnect(), 700); }
  // The auger and the echo cost work even in silence, so they are unplugged until needed.
  plug(node, to, on) { if (!!node.plugged === on) return; node.plugged = on; on ? node.connect(to) : node.disconnect(to); }
  echo() { if (!this.verb) return; this.plug(this.verb, this.vg, true); this.echoUntil = this.ctx.currentTime + 18; }
  setAuger(rpm, bite) {                     // rpm 0..1, bite 0..1
    if (!this.ctx) return; const t = this.ctx.currentTime, a = this.auger; if (rpm > 0.02 && !a.o) this.spinUp(a); if (!a.o) return; if (this.kind === 'hand') return this.scrape(rpm, bite); const E = this.kind === 'electric', Z = this.kind === 'sled', f = Z ? 30 + rpm * 74 : E ? 52 + rpm * 46 - bite * 16 : 34 + rpm * 62 - bite * 14;
    a.o.frequency.setTargetAtTime(f, t, 0.05); a.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05); a.lp.frequency.setTargetAtTime(Z ? 240 + rpm * 420 : E ? 260 + rpm * 240 : 320 + rpm * 1100, t, 0.06);
    a.g.gain.setTargetAtTime(rpm > 0.02 ? (0.12 + rpm * 0.2) * (E ? 0.5 : Z ? 0.7 : 1) : 0, t, 0.07); a.ng.gain.setTargetAtTime(bite * 0.75, t, 0.05); a.nb.frequency.setTargetAtTime(1300 + rpm * 900 + Math.random() * 300, t, 0.05); if (rpm <= 0.02) this.spinDown(a);
  }
  // No motor at all: the blades shave the ice, louder on the pull of each turn.
  scrape(rpm, bite) {
    const a = this.auger, t = this.ctx.currentTime; a.o.frequency.setTargetAtTime(30, t, 0.05); a.o2.frequency.setTargetAtTime(24, t, 0.05); a.lp.frequency.setTargetAtTime(60, t, 0.05); a.g.gain.setTargetAtTime(rpm > 0.02 ? 0.3 : 0, t, 0.07);
    a.ng.gain.setTargetAtTime(bite * bite * 0.95, t, 0.05); a.nb.frequency.setTargetAtTime(700 + bite * 900, t, 0.06); if (rpm <= 0.02) this.spinDown(a);
  }
  hiss({ f = 1000, f2 = f, q = 1, dur = 0.1, gain = 0.3, type = 'bandpass', at = 0, attack = 0.003, wet = 0, amb = false }) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = this.src(true), b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + attack); s.connect(b).connect(g).connect(amb ? this.amb : this.out); if (wet) { this.echo(); const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.verb); } s.start(t, Math.random() * 2.5); s.stop(t + dur + attack + 0.05);
  }
  tone({ f = 440, f2 = f, dur = 0.2, gain = 0.2, type = 'sine', at = 0, attack = 0.005, wet = 0, amb = false }) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(amb ? this.amb : this.out); if (wet) { this.echo(); const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.verb); } o.start(t); o.stop(t + dur + 0.05);
  }
  crunch(at = 0, g = 0.3) { for (let i = 0; i < 7; i++) this.hiss({ f: 1500 + Math.random() * 2600, q: 2.5, dur: 0.025 + Math.random() * 0.03, gain: g * (0.4 + Math.random() * 0.6), at: at + i * 0.021 + Math.random() * 0.012 }); this.hiss({ f: 260, q: 0.8, dur: 0.12, gain: g * 0.7, at }); }
  clickReel(g = 0.07) { this.hiss({ f: 3300, q: 5, dur: 0.012, gain: g * 2.4 }); }
  // The drag giving line. A faster fish sings higher, and a thumb on the spool dulls it.
  zing(speed = 3, thumb = 0) { this.hiss({ f: (3900 + Math.min(9, speed) * 190 + Math.random() * 400) * (1 - thumb * 0.4), q: 3 - thumb * 1.6, dur: 0.018 + thumb * 0.014, gain: 0.26 }); }
  // A thumb coming down on the spool, and the line groaning under it. `k` is how nearly the fish is turned.
  press() { this.tone({ f: 150, f2: 70, dur: 0.07, gain: 0.3 }); this.hiss({ f: 900, q: 1, dur: 0.05, gain: 0.25 }); }
  groan(k = 0) { this.tone({ f: 85 + k * 75, f2: 78 + k * 70, dur: 0.09, gain: 0.13 + k * 0.08 }); this.hiss({ f: 700 + k * 500, q: 2, dur: 0.04, gain: 0.12 }); }
  // One click of the drag knob, 0 for loose and 1 for tight.
  detent(k) { this.hiss({ f: 1500 + k * 1500, q: 4, dur: 0.02, gain: 0.3 }); this.tone({ f: 190 + k * 170, f2: 110 + k * 90, dur: 0.035, gain: 0.12 }); }
  // A tap felt through the rod: a dull knock, with no note in it.
  tick(g = 0.12) { this.tone({ f: 210, f2: 95, dur: 0.045, gain: g * 1.5 }); this.hiss({ f: 1100, q: 0.8, dur: 0.012, gain: g * 0.8 }); }
  // Line close to breaking creaks.
  creak(k = 0) { this.hiss({ f: 520 + k * 420, f2: 420 + k * 300, q: 2.2, dur: 0.05, gain: 0.16 + k * 0.1 }); }
  thump(g = 0.4, at = 0) { this.tone({ f: 120, f2: 48, dur: 0.18, gain: g, at }); this.hiss({ f: 900, q: 1, dur: 0.05, gain: g * 0.35, at }); }
  bottom() { this.tone({ f: 170, f2: 80, dur: 0.09, gain: 0.16 }); }
  splash(k = 1) { this.hiss({ f: 1500, f2: 500, q: 0.6, dur: 0.35 * k + 0.1, gain: 0.32 * k, attack: 0.02 }); for (let i = 0; i < 5; i++) this.tone({ f: 420 + Math.random() * 500, f2: 900 + Math.random() * 600, dur: 0.06, gain: 0.05 * k, at: 0.08 + Math.random() * 0.35 }); }
  breakthrough() { this.thump(0.6); this.hiss({ f: 500, f2: 1300, q: 0.5, dur: 0.9, gain: 0.5, attack: 0.05 }); for (let i = 0; i < 12; i++) this.tone({ f: 180 + Math.random() * 260, f2: 460 + Math.random() * 420, dur: 0.09, gain: 0.09, at: 0.1 + Math.random() * 0.9 }); }
  skim() { this.hiss({ f: 1900, f2: 3000, q: 0.9, dur: 0.24, gain: 0.3, attack: 0.05 }); this.splash(0.35); }
  setHook() { this.hiss({ f: 700, f2: 2800, q: 1.2, dur: 0.13, gain: 0.28, attack: 0.03 }); }
  snap() { this.hiss({ f: 5200, q: 1, dur: 0.03, gain: 0.7 }); this.tone({ f: 900, f2: 190, dur: 0.12, gain: 0.25, type: 'triangle' }); }
  flop(g = 0.3) { this.hiss({ f: 700, q: 0.8, dur: 0.05, gain: g }); this.tone({ f: 150, f2: 70, dur: 0.07, gain: g * 0.7 }); }
  landed(trophy) { this.splash(trophy ? 0.9 : 0.5); [0.18, 0.34].forEach(at => this.hiss({ f: 420, f2: 240, q: 0.7, dur: 0.07, gain: trophy ? 0.34 : 0.22, at })); }        // water, then mitts
  // The purple rod weeps when you land a fish: four slow notes and a dive, through a small, warm amp. The lick was written for this game.
  twang() {
    const lick = [[440, 415.3, 0.5, 0.42], [523.3, 523.3, 0.88, 0.3], [493.9, 440, 1.16, 0.4], [329.6, 293.7, 1.6, 1.3]];     // the note, where its bend starts, when, how long
    for (const [f, from, at, dur] of lick) for (const [k, g] of [[1, 0.075], [1.007, 0.045], [2, 0.02]]) { this.tone({ f: from * k, f2: f * k, dur: 0.12, gain: g, type: 'triangle', at }); this.tone({ f: f * k, f2: f * k * 0.997, dur, gain: g, type: 'triangle', at: at + 0.09, attack: 0.025, wet: 0.5 }); }
    this.tone({ f: 329.6, f2: 82.4, dur: 0.7, gain: 0.05, type: 'triangle', at: 2.75, attack: 0.05, wet: 0.5 }); for (const [, , at] of lick) this.hiss({ f: 2300, q: 1.5, dur: 0.02, gain: 0.07, at });
  }
  // The trip lets go, the spring slaps the flag up, and the cloth shakes.
  flag() { this.thump(0.5); for (const at of [0, 0.09]) this.hiss({ f: 1900, f2: 1100, q: 1, dur: 0.04, gain: 0.7, at }); for (let i = 0; i < 6; i++) this.hiss({ f: 620 + i * 40, q: 0.7, dur: 0.05, gain: 0.3 * (1 - i * 0.12), at: 0.2 + i * 0.085, attack: 0.012 }); }
  mug() { this.splash(0.6); [0.55, 0.68].forEach(at => { this.tone({ f: 190, f2: 110, dur: 0.05, gain: 0.16, at }); this.hiss({ f: 1300, q: 0.9, dur: 0.03, gain: 0.2, at }); }); }
  // Paper: a rip gets higher as it goes, then the tab snaps off
  rip(p) { for (let i = 0; i < 3; i++) this.hiss({ f: 2300 + p * 1500 + Math.random() * 900, q: 1.6, dur: 0.02 + Math.random() * 0.025, gain: 0.34, at: i * 0.017 }); }
  tear() { this.hiss({ f: 3400, f2: 5200, q: 0.9, dur: 0.11, gain: 0.42 }); this.hiss({ f: 1200, q: 0.8, dur: 0.04, gain: 0.2, at: 0.1 }); }
  paper() { this.hiss({ f: 2600, f2: 3600, q: 0.8, dur: 0.16, gain: 0.14, attack: 0.05 }); }
  barWin(n) { for (let i = 0; i < (n > 9 ? 9 : 4); i++) this.thump(0.2 + (i % 3 === 0) * 0.14, i * 0.13); }      // hands on the bar
  sip() { this.hiss({ f: 1300, f2: 2600, q: 3, dur: 0.42, gain: 0.09, attack: 0.12 }); }
  pour() { this.hiss({ f: 700, f2: 1500, q: 2, dur: 1.1, gain: 0.12, attack: 0.15 }); }
  // One flake on a coat sleeve, or on the roof when you are indoors.
  flake() { this.hiss({ f: this.inside ? 1500 : 4200 + Math.random() * 2600, q: 1.4, dur: 0.012 + Math.random() * 0.02, gain: 0.012 + Math.random() * 0.02, amb: true }); }
  // Lake ice shifting: a crack, then a boom that rolls away under the snow. Kept low, so
  // it never sounds like a note.
  iceSong() { const far = 0.5 + Math.random() * 0.5; if (Math.random() < 0.6) this.hiss({ f: 1300, f2: 240, q: 0.6, dur: 0.22, gain: 0.09 * far, wet: 1.1, amb: true }); this.tone({ f: 72, f2: 34, dur: 1.8, gain: 0.2 * far, attack: 0.05, wet: 1.6, amb: true }); this.hiss({ f: 190, f2: 70, q: 0.8, dur: 1.2, gain: 0.12 * far, attack: 0.03, wet: 1.2, amb: true }); }
  // A loon far off, and sometimes one that answers from farther still. Plays the
  // recordings in src/voice named loon-*. With none there, it makes up a wail.
  async loon() {
    if (!this.ctx) return; const c = this.ctx, real = Object.keys(CLIPS).filter(k => k.startsWith('loon')); let buf;
    if (real.length) buf = await this.clip(real[Math.random() * real.length | 0]);
    else { const seed = this.loonNo = ((this.loonNo ?? Math.random() * 6 | 0) + 1) % 6, d = (this.wails ??= {})[seed] ??= loonWail(24000, seed); buf = c.createBuffer(1, d.length, 24000); buf.copyToChannel(d, 0); }
    if (!buf) return;
    const sing = (at, vol, dull) => {
      const s = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), w = c.createGain(), t = c.currentTime + at; s.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = dull; g.gain.value = vol; w.gain.value = 1.1; s.connect(lp).connect(g).connect(this.amb); g.connect(w).connect(this.verb);
      const d = c.createDelay(2), dg = c.createGain(), df = c.createBiquadFilter(); d.delayTime.value = 0.85; dg.gain.value = 0.3; df.type = 'lowpass'; df.frequency.value = 1100; g.connect(d).connect(df).connect(dg).connect(this.amb); dg.connect(this.verb);      // back off the far shore
      s.start(t); s.onended = () => setTimeout(() => dg.disconnect(), 1500);
    };
    this.echo(); const k = real.length ? 2 : 1; sing(0, 0.055 * k, real.length ? 5000 : 2600); if (Math.random() < 0.45) sing(5 + Math.random() * 1.5, 0.02 * k, 1500);
  }
  // A loon is rare. Only time spent on quiet water in calm weather counts toward the next call,
  // so a new spot or a passing storm holds the wait and does not start it over.
  listen(clock, calm) {
    const dt = Math.min(1, Math.max(0, clock - (this.heard ?? clock))); this.heard = clock; if (!this.loons || !calm) return;
    if ((this.loonIn = (this.loonIn ?? 180 + Math.random() * 300) - dt) <= 0) { this.loonIn = 900 + Math.random() * 900; this.loon(); }
  }
  sled() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 420; o.frequency.setValueAtTime(92, t); o.frequency.linearRampToValueAtTime(128, t + 5); o.frequency.linearRampToValueAtTime(84, t + 13); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 6); g.gain.linearRampToValueAtTime(0.0001, t + 13); o.connect(l).connect(g).connect(this.amb); this.echo(); g.connect(this.verb); o.start(); o.stop(t + 13.1); }
  // A swell breaking on the edge of the ice, and the slush it drags back.
  wave() { const k = 0.6 + Math.random() * 0.4; this.hiss({ f: 240, f2: 520, q: 0.5, dur: 2.6, gain: 0.1 * k, attack: 1.1, amb: true }); this.hiss({ f: 1500, f2: 700, q: 0.7, dur: 1.9, gain: 0.025 * k, at: 1.3, attack: 0.5, amb: true }); }
  // A freighter's horn, a long way over the harbor: one long and two short.
  ship() { for (const [at, dur] of [[0, 2.8], [3.6, 1], [5.2, 1]]) for (const [f, g] of [[98, 0.05], [147, 0.022]]) this.tone({ f, f2: f * 0.985, dur, gain: g, at, attack: 0.18, wet: 1.4, amb: true, type: 'triangle' }); }
  // Somebody else drilling, across the bay.
  farAuger() { for (let i = 0, at = 0; i < 1 + Math.random() * 3; i++, at += 7) for (let n = 0; n < 5; n++) this.hiss({ f: 330 + Math.random() * 60, f2: 290, q: 5, dur: 1.2, gain: 0.03, at: at + n * 0.9, attack: 0.3, wet: 0.5, amb: true }); }
  // Meltwater running down the hole and off the roof, in March.
  drip() { for (let i = 0, at = 0, n = 1 + Math.random() * 4; i < n; i++, at += 0.12 + Math.random() * 0.3) { const f = 620 + Math.random() * 700; this.tone({ f, f2: f * 1.6, dur: 0.05, gain: 0.014 + Math.random() * 0.016, at, attack: 0.004, wet: 0.2, amb: true }); } }
  // Dry stalks rubbing in a gust.
  reeds() { for (let i = 0; i < 4; i++) this.hiss({ f: 3000 + Math.random() * 1800, q: 1.3, dur: 0.3 + Math.random() * 0.4, gain: 0.018, at: i * 0.22, attack: 0.12, amb: true }); }
  // Wind, ice, a far-off snowmobile, and the recorded loon. There is no music, and no
  // made-up bird calls: a bird needs a real recording.
  update(time, clock) {
    if (!this.ctx || this.ctx.state !== 'running') return; if (this.verb.plugged && this.ctx.currentTime > this.echoUntil) this.plug(this.verb, this.vg, false); const c = this.ctx, air = this.air ?? { blow: 0.5, veil: 0 }, lvl = (0.18 + air.blow * 0.95) * ({ morning: 0.9, day: 1, night: 0.8 }[time] ?? 1), calm = air.blow < 1 && !air.muffle;
    this.wind.forEach((w, i) => { const gust = i ? Math.max(0.05, 0.5 + 0.35 * Math.sin(clock * 0.23 + 2) + 0.25 * Math.sin(clock * 0.61 + 1)) : gustAt(clock); w.g.gain.setTargetAtTime(gust * lvl * (i && air.muffle ? 0.5 : 1) * (i ? 0.05 + 0.05 * clamp01(air.blow - 0.9) : 0.2), c.currentTime, 0.4); w.bp.frequency.setTargetAtTime(w.f * (0.75 + 0.6 * gust), c.currentTime, 0.5); });
    // Dry snow hissing over the ice. It comes up with the gusts, when you can see it run.
    this.grit.g.gain.setTargetAtTime(this.inside ? 0 : 0.05 * clamp01((air.blow * (0.5 + 0.55 * gustAt(clock)) - 0.55) / 0.75), c.currentTime, 0.4);
    const on = (k, min, max, fn) => { this.next[k] ??= clock + min * 0.4 + Math.random() * (max - min); if (clock > this.next[k]) { this.next[k] = clock + min + Math.random() * (max - min); fn.call(this); } };
    const ice = this.hear?.ice ?? 1; air.muffle ? on('hushed', 120, 300, this.iceSong) : on('ice', (air.sings ? 40 : 70) * ice, (air.sings ? 110 : 190) * ice, this.iceSong); if (air.snow > 0.3) on('flake', 0.12, 0.7 / air.snow, this.flake); const H = this.hear ?? {}, some = (k, n, min, max, fn) => { if (n) on(k, min / n, max / n, fn); };
    if (calm) some('sled', H.sled ?? 1, 90, 240, this.sled); some('wave', H.waves, 4, 9, this.wave); some('ship', H.ship, 240, 600, this.ship); if (calm && time !== 'night') some('augers', H.augers, 50, 150, this.farAuger); if (this.wet && time !== 'night') on('drip', 1.2, 5, this.drip); some('reeds', H.reeds && clamp01(air.blow), 3, 8, this.reeds); this.listen(clock, calm);
    const R = this.inside && this.inside.air; if (!R) return; if (R !== this.room) this.setVolumes(this.vol);             // another lake, another house
    if (R.fire === 'wood') on('fire', 0.2, 2.2, this.crackle); if (R.cloth && air.blow > 0.4) on('cloth', 3, 14 / (0.6 + air.blow), this.flap); if (R.creaks) on('timber', 45, 140, this.timber); if (R.tub) on('tub', 0.08, 0.7, this.bubble); if (R.radio) on('radio', 14, 45, this.murmur);
  }
}
