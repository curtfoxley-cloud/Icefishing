import CLIPS from 'voice-clips';
import { loonWail } from './loon.js';

const clamp01 = x => Math.min(1, Math.max(0, x));

// Every sound is synthesised here. The only audio files are the voice lines someone
// records into src/voice.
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
    this.wind = [this.windLayer(260, 0.7), this.windLayer(720, 2.2)];
    this.auger = this.makeAuger(); this.setVolumes(this.vol);
  }
  // Walls take the edge off the wind, and the heater hums.
  setInside(on) { this.inside = on; if (this.ctx) this.setVolumes(this.vol); }
  hum(on) {
    if (on === !!this.fan) return; const c = this.ctx; if (!on) { this.fan.s.stop(); this.fan.g.disconnect(); this.fan = null; return; }
    const s = this.src(true), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 210; f.Q.value = 2.5; g.gain.value = 0; g.gain.setTargetAtTime(0.11, c.currentTime, 0.6); s.connect(f).connect(g).connect(this.out); s.start(); this.fan = { s, g };
  }
  async clip(id) {
    if (!CLIPS[id] || !this.ctx) return null; this.clips ??= {};
    try { return this.clips[id] ??= await this.ctx.decodeAudioData(Uint8Array.from(atob(CLIPS[id]), ch => ch.charCodeAt(0)).buffer); } catch (e) { console.warn(`Clip ${id} would not play`, e); return null; }
  }
  async voice(id) { const b = await this.clip(id); if (!b) return; const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(); }
  setVolumes(v) { this.vol = v; if (!this.ctx) return; this.out.gain.setTargetAtTime(v.master, this.ctx.currentTime, 0.05); this.amb.gain.setTargetAtTime(v.ambient * (this.inside ? 0.45 : 1), this.ctx.currentTime, 0.05); this.hum(!!this.inside); }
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
    if (!this.ctx) return; const t = this.ctx.currentTime, a = this.auger; if (rpm > 0.02 && !a.o) this.spinUp(a); if (!a.o) return; const f = 34 + rpm * 62 - bite * 14;
    a.o.frequency.setTargetAtTime(f, t, 0.05); a.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05); a.lp.frequency.setTargetAtTime(320 + rpm * 1100, t, 0.06);
    a.g.gain.setTargetAtTime(rpm > 0.02 ? 0.12 + rpm * 0.2 : 0, t, 0.07); a.ng.gain.setTargetAtTime(bite * 0.75, t, 0.05); a.nb.frequency.setTargetAtTime(1300 + rpm * 900 + Math.random() * 300, t, 0.05); if (rpm <= 0.02) this.spinDown(a);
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
  zing() { this.hiss({ f: 4600 + Math.random() * 500, q: 7, dur: 0.018, gain: 0.26 }); this.tone({ f: 1900, f2: 1500, dur: 0.02, gain: 0.03, type: 'square' }); }
  tick(g = 0.12) { this.tone({ f: 1500, f2: 900, dur: 0.035, gain: g }); }
  thump(g = 0.4) { this.tone({ f: 120, f2: 48, dur: 0.18, gain: g }); this.hiss({ f: 900, q: 1, dur: 0.05, gain: g * 0.35 }); }
  bottom() { this.tone({ f: 170, f2: 80, dur: 0.09, gain: 0.16 }); }
  splash(k = 1) { this.hiss({ f: 1500, f2: 500, q: 0.6, dur: 0.35 * k + 0.1, gain: 0.32 * k, attack: 0.02 }); for (let i = 0; i < 5; i++) this.tone({ f: 420 + Math.random() * 500, f2: 900 + Math.random() * 600, dur: 0.06, gain: 0.05 * k, at: 0.08 + Math.random() * 0.35 }); }
  breakthrough() { this.thump(0.6); this.hiss({ f: 500, f2: 1300, q: 0.5, dur: 0.9, gain: 0.5, attack: 0.05 }); for (let i = 0; i < 12; i++) this.tone({ f: 180 + Math.random() * 260, f2: 460 + Math.random() * 420, dur: 0.09, gain: 0.09, at: 0.1 + Math.random() * 0.9 }); }
  skim() { this.hiss({ f: 1900, f2: 3000, q: 0.9, dur: 0.24, gain: 0.3, attack: 0.05 }); this.splash(0.35); }
  setHook() { this.hiss({ f: 700, f2: 2800, q: 1.2, dur: 0.13, gain: 0.28, attack: 0.03 }); }
  snap() { this.hiss({ f: 5200, q: 1, dur: 0.03, gain: 0.7 }); this.tone({ f: 900, f2: 190, dur: 0.12, gain: 0.25, type: 'triangle' }); }
  flop(g = 0.3) { this.hiss({ f: 700, q: 0.8, dur: 0.05, gain: g }); this.tone({ f: 150, f2: 70, dur: 0.07, gain: g * 0.7 }); }
  landed(trophy) { const n = trophy ? [392, 494, 587, 784] : [392, 587]; n.forEach((f, i) => { this.tone({ f, dur: 1.5, gain: 0.07, type: 'triangle', at: 0.15 + i * 0.13, wet: 0.5 }); this.tone({ f: f * 2, dur: 0.7, gain: 0.02, at: 0.15 + i * 0.13 }); }); }
  flag() { this.tone({ f: 620, f2: 1480, dur: 0.11, gain: 0.22, type: 'triangle' }); this.hiss({ f: 2600, q: 2, dur: 0.05, gain: 0.4 }); [0.12, 0.3, 0.48].forEach((t, i) => this.tone({ f: 1318 + i * 2, dur: 0.5, gain: 0.13, type: 'triangle', at: t, wet: 0.5 })); }
  mug() { this.splash(0.6); [0.55, 0.68].forEach(t => this.tone({ f: 1900, f2: 1500, dur: 0.12, gain: 0.08, type: 'triangle', at: t })); }
  sip() { this.hiss({ f: 1300, f2: 2600, q: 3, dur: 0.42, gain: 0.09, attack: 0.12 }); }
  pour() { this.hiss({ f: 700, f2: 1500, q: 2, dur: 1.1, gain: 0.12, attack: 0.15 }); }
  // Lake ice sings: high notes arrive first, so every crack sounds like a falling "pew".
  iceSong() { const k = Math.random(); if (k < 0.55) { this.tone({ f: 1500 + Math.random() * 700, f2: 85, dur: 0.75, gain: 0.05, wet: 1.3, amb: true }); this.tone({ f: 900, f2: 60, dur: 1.1, gain: 0.05, at: 0.05, wet: 1.3, amb: true }); } else { this.tone({ f: 72, f2: 34, dur: 1.8, gain: 0.2, attack: 0.05, wet: 1.6, amb: true }); this.hiss({ f: 190, f2: 70, q: 1, dur: 1.2, gain: 0.12, attack: 0.03, wet: 1.2, amb: true }); } }
  chickadee() { const f = 3750 + Math.random() * 250; this.tone({ f, dur: 0.36, gain: 0.014, attack: 0.04, wet: 0.7, amb: true }); this.tone({ f: f * 0.85, dur: 0.38, gain: 0.013, attack: 0.04, at: 0.42, wet: 0.7, amb: true }); }
  raven() { const n = 2 + Math.random() * 2 | 0; for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) this.hiss({ f: 900 + 170 * Math.sin(k * 0.7), q: 7, dur: 0.02, gain: 0.05, at: i * 0.46 + k * 0.024, wet: 1, amb: true }); }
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
    this.echo(); const k = real.length ? 2 : 1; sing(0, 0.045 * k, real.length ? 5000 : 2600); if (Math.random() < 0.45) sing(5 + Math.random() * 1.5, 0.02 * k, 1500);
  }
  owl() { [0, 0.34, 0.52, 1.0, 1.5].forEach((t, i) => this.tone({ f: 330, f2: 300, dur: i > 2 ? 0.42 : 0.2, gain: 0.028, attack: 0.05, at: t, wet: 1, amb: true })); }
  sled() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 420; o.frequency.setValueAtTime(92, t); o.frequency.linearRampToValueAtTime(128, t + 5); o.frequency.linearRampToValueAtTime(84, t + 13); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 6); g.gain.linearRampToValueAtTime(0.0001, t + 13); o.connect(l).connect(g).connect(this.amb); this.echo(); g.connect(this.verb); o.start(); o.stop(t + 13.1); }
  // Ambient life for each period of the day.
  update(time, clock) {
    if (!this.ctx || this.ctx.state !== 'running') return; if (this.verb.plugged && this.ctx.currentTime > this.echoUntil) this.plug(this.verb, this.vg, false); const c = this.ctx, air = this.air ?? { blow: 0.5, veil: 0 }, lvl = (0.18 + air.blow * 0.95) * ({ morning: 0.9, day: 1, night: 0.8 }[time] ?? 1), calm = air.blow < 1 && !air.muffle;
    this.wind.forEach((w, i) => { const gust = 0.5 + 0.35 * Math.sin(clock * 0.23 + i * 2) + 0.25 * Math.sin(clock * 0.61 + i); w.g.gain.setTargetAtTime(Math.max(0.05, gust) * lvl * (i ? 0.05 + 0.05 * clamp01(air.blow - 0.9) : 0.2), c.currentTime, 0.4); w.bp.frequency.setTargetAtTime(w.f * (0.75 + 0.6 * gust), c.currentTime, 0.5); });
    const on = (k, min, max, fn) => { this.next[k] ??= clock + min * 0.4 + Math.random() * (max - min); if (clock > this.next[k]) { this.next[k] = clock + min + Math.random() * (max - min); fn.call(this); } };
    air.muffle ? on('hushed', 60, 150, this.iceSong) : on('ice', air.sings ? 12 : 22, air.sings ? 38 : 70, this.iceSong); if (calm) on('sled', 90, 240, this.sled); if (this.loons && calm) on('loon', 260, 640, this.loon); else this.next.loon = null;
    if (!calm) return;
    if (time === 'night') on('owl', 60, 150, this.owl); else { on('chick', 18, 55, this.chickadee); on('raven', 40, 110, this.raven); }
  }
}
