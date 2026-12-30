import { DESIGNS } from './data/tabs.js';
import { winner, wins } from './fry.js';
import { clamp } from './sim/rng.js';

// The ticket you tear. It is drawn once and then only when the paper moves, so a ticket
// lying on the bar costs nothing. Drag a tab to the right, or let `pull` do it. Let go past
// FREE and the last bit comes off by itself, the way glue gives up.
const W = 480, H = 620, X = 28, TW = W - 56, TOP = 196, ROOM = 414, FONT = '"National Park",sans-serif', STEPS = 16, FREE = 0.6;
const pics = new Map();
const picture = (svg, done) => { let i = pics.get(svg); if (!i) { i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 40 40">${svg}</svg>`)}`; pics.set(svg, i); } if (!i.complete) i.addEventListener('load', done, { once: true }); return i; };

// A torn tab in the air: a strip of paper that curls, sways and turns over as it falls. It starts at
// the right edge of the tab and may not drift left of it, so it never crosses a picture. Everything
// is in the ticket's own units, but it is drawn over the whole screen.
const LIM = X + TW + 3, LONG = 176, CUTS = 18;
class Scrap {
  constructor(y, tall, color, speed) { Object.assign(this, { x: LIM, mid: 0, y, tall, color, vx: 90 + speed * 150, vy: -170 - speed * 130, a: 0, t: 0, sway: 0.4 + Math.random() * 0.8, turn: 2.6, pace: 0.85 + Math.random() * 0.3 }); }
  // `lane` is the gap beside the ticket, and the paper falls down the middle of it
  tick(dt, lane) {
    this.t += dt; this.sway += dt * 5.6 * this.pace; const s = Math.sin(this.sway), air = 1.6 + 1.6 * Math.abs(s);      // broadside it floats, edge on it slips
    this.vy += (1650 - this.vy * air) * dt; this.vx += (s * 260 + (LIM + lane / 2 - this.x - this.mid) * 34 - this.vx * 5) * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.a = Math.cos(this.sway) * 0.42 * Math.min(1, this.t * 3.5); this.turn += dt * (1.5 + s * 1.3) * this.pace;
    this.curl = 4.3 + 1.4 * Math.exp(-this.t * 4) + 0.55 * Math.sin(this.t * 10) * Math.exp(-this.t * 1.2);
  }
  draw(g) {
    // Walk along the strip as it bends away from you and back
    const pts = [[0, 0]], face = []; let x = 0, z = 0; for (let i = 0; i < CUTS; i++) { const f = this.turn + (this.curl ?? 5.7) * i / CUTS; x += Math.cos(f) * LONG / CUTS; z += Math.sin(f) * LONG / CUTS; pts.push([x, z]); face.push(f); }
    const c = Math.cos(this.a), s = Math.sin(this.a), H2 = this.tall / 2, at = ([u, d], v) => { const k = 1 + d * 0.0012, yy = v * H2 * k - d * 0.12; return [u * c - yy * s, u * s + yy * c]; }, quads = face.map((f, i) => ({ f, d: pts[i][1] + pts[i + 1][1], q: [at(pts[i], -1), at(pts[i + 1], -1), at(pts[i + 1], 1), at(pts[i], 1)] }));
    const xs = quads.flatMap(o => o.q.map(p => p[0])), left = Math.min(...xs); this.mid = (left + Math.max(...xs)) / 2; if (this.x + left < LIM) { this.x = LIM - left; this.vx = Math.max(this.vx, 40); }
    g.save(); g.translate(this.x, this.y); g.lineWidth = 1; g.lineJoin = 'round'; for (const { f, q } of quads.sort((a, b) => a.d - b.d)) {
      const front = Math.cos(f) < 0, light = 0.5 + 0.5 * Math.sin(f + 0.6); g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = g.strokeStyle = front ? this.color : '#fdf6e6'; g.fill(); g.stroke(); g.fillStyle = g.strokeStyle = `rgba(66,42,14,${((front ? 0.34 : 0.3) * (1 - light)).toFixed(3)})`; g.fill();
    }
    g.restore();
  }
}

export class TicketView {
  constructor(canvas, ticket, { rip, torn }) {
    Object.assign(this, { cv: canvas, t: ticket, rip, torn, bits: [], lit: false, busy: false, lift: 0, flick: 0, speed: 0 }); this.gap = ROOM / ticket.rows.length; this.th = Math.round(this.gap * 0.855); this.p = ticket.rows.map(() => 0);
    const S = clamp(devicePixelRatio * 0.6, 1, 2); canvas.width = W * S; canvas.height = H * S; this.g = canvas.getContext('2d'); this.g.scale(S, S); this.d = DESIGNS[ticket.design];      // S keeps it sharp on a phone
    this.edge = Array.from({ length: 40 }, () => Math.random() * 7 - 3.5);      // no two rips look the same
    this.pics = this.d.art.map(a => picture(a, () => this.draw()));
    const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    canvas.addEventListener('pointerdown', e => { const [x, y] = at(e), i = Math.floor((y - TOP + 6) / this.gap); if (!(i in this.t.rows) || this.t.open[i] || this.busy || this.held) return; canvas.setPointerCapture(e.pointerId); const r = canvas.getBoundingClientRect(), room = (innerWidth - 24 - r.left) / r.width * W - x; this.held = { i, x, p: this.p[i], id: e.pointerId, far: clamp(room, TW * 0.25, TW * 0.86) };      // a pull that starts far over still has room to finish
       if (!this.p[i]) this.move(i, 0.06); });
    canvas.addEventListener('pointermove', e => { const q = this.held; if (q?.id === e.pointerId) this.move(q.i, Math.max(0.06, q.p + (at(e)[0] - q.x) / q.far)); });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { const q = this.held; if (q?.id !== e.pointerId) return; this.held = null; if (this.p[q.i] >= FREE) this.finish(q.i, 0.2); }); this.draw();
  }
  y(i) { return TOP + i * this.gap; }
  get next() { return this.t.open.indexOf(false); }
  // How far a tab is torn, 0 to 1. Paper does not heal, so it never goes back more than a little.
  move(i, p) {
    const was = this.p[i]; p = clamp(p, Math.max(0, was - 0.03)); if (p === was || this.t.open[i]) return; this.p[i] = p; if (Math.floor(p * STEPS) > Math.floor(was * STEPS)) this.rip(p);
    this.last = i; this.speed = clamp(this.speed + (p - was) * 5, 0, 1); if (p >= 1) { this.held = null; this.bits.push(new Scrap(this.y(i) + this.th / 2, this.th, this.d.tab, this.speed)); this.lift = this.flick = 0; this.torn(i); } this.run(); this.draw();
  }
  // Tear the next one for a thumb on a button
  pull() { if (this.busy || this.held) return; const i = this.next; if (i >= 0) this.finish(i, 0.62); }
  finish(i, time) { this.busy = true; this.auto = { i, t: 0, from: this.p[i], time }; this.run(); }
  win() { this.lit = true; this.draw(); }
  run() { if (this.raf) return; let last = performance.now(); const f = now => { this.raf = 0; if (!this.cv.isConnected) return; this.tick(Math.min(0.05, (now - last) / 1000)); last = now; if (this.auto || this.bits.length || this.speed || this.lift || this.flick) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
  tick(dt) {
    const A = this.auto; if (A) { A.t += dt / A.time; const k = Math.min(1, A.t); if (k === 1) { this.auto = null; this.busy = false; } this.move(A.i, A.from + (1 - A.from) * (k * k * 0.7 + k * 0.3)); }
    // The curl you are holding rises when you pull and springs back when you stop
    this.speed *= Math.exp(-dt * 9); for (let i = 0; i < 2; i++) { this.flick += ((this.speed - this.lift) * 260 - this.flick * 15) * dt / 2; this.lift += this.flick * dt / 2; } if (this.speed < 0.01 && Math.abs(this.lift) < 0.01 && Math.abs(this.flick) < 0.1) this.speed = this.lift = this.flick = 0;
    this.draw(); this.fall(dt);
  }
  // The air is its own sheet, over the whole screen and under the words. It is only there while paper falls.
  fall(dt) {
    if (!this.bits.length) return; const r = this.cv.getBoundingClientRect(), k = r.width / W, S = clamp(devicePixelRatio * 0.6, 1, 2); const edge = r.left + LIM * k, side = this.cv.nextElementSibling?.getBoundingClientRect().left ?? 0, lane = clamp(((side > edge ? side : innerWidth) - edge) / k, 60, 130); for (const b of this.bits) b.tick(dt, lane); this.bits = this.bits.filter(b => b.t < 6 && r.top + (b.y - 120) * k < innerHeight);
    if (!this.bits.length) { this.air?.remove(); this.air = null; return; } if (!this.air) { const a = this.air = document.createElement('canvas'); a.className = 'air'; a.ariaHidden = 'true'; a.width = innerWidth * S; a.height = innerHeight * S; this.cv.parentElement.append(a); }
    const g = this.air.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.air.width, this.air.height); g.setTransform(S * k, 0, 0, S * k, S * r.left, S * r.top); for (const b of this.bits) b.draw(g);
  }
  text(s, x, y, size, color, weight = 800, wide = 999) { const g = this.g; g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(s).width; if (w > wide) g.font = `${weight} ${size * wide / w}px ${FONT}`; g.fillStyle = color; g.fillText(s, x, y); }
  draw() {
    const { g, d, t } = this, won = winner(t), H1 = d.prizes.length - 1; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 14); g.clip(); g.fillStyle = d.paper; g.fillRect(0, 0, W, H);
    this.face();
    for (const [n, x] of [66, W - 66].entries()) { const pic = this.pics[d.ends?.[n] ?? H1]; if (!pic.complete) continue; g.save(); g.translate(x, 78); if (x > W / 2) g.scale(-1, 1); g.fillStyle = d.ink; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); g.drawImage(pic, -36, -36, 72, 72); g.restore(); }
    const [a, b] = d.name.split(/ (?=\S+$)/); this.text(a, W / 2, 54, 42, d.ink, 850, 224); this.text(b, W / 2, 102, 42, d.ink, 850, 224); this.text(d.how, W / 2, 162, 22, d.ink, 700, W - 60);
    for (let i = 0; i < t.rows.length; i++) this.row(i, t.open[i], won === i); g.restore();
  }
  // The printed picture behind the name. Every game has its own.
  face() {
    const { g, d } = this; g.fillStyle = g.strokeStyle = d.ray;
    if (d.face === 'rays') for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + (i + 0.25) / 9), b = Math.PI * (1 + (i + 0.75) / 9); g.beginPath(); g.moveTo(W / 2, 184); g.lineTo(W / 2 + Math.cos(a) * 420, 184 + Math.sin(a) * 420); g.lineTo(W / 2 + Math.cos(b) * 420, 184 + Math.sin(b) * 420); g.fill(); }
    if (d.face === 'check') { g.globalAlpha = 0.3; for (let x = 0; x < W; x += 40) g.fillRect(x, 0, 20, H); for (let y = 0; y < H; y += 40) g.fillRect(0, y, W, 20); g.globalAlpha = 1; g.fillStyle = d.paper; g.beginPath(); g.roundRect(112, 22, W - 224, 112, 16); g.roundRect(60, 144, W - 120, 36, 12); g.fill(); }
    if (d.face === 'water') { g.lineWidth = 9; for (let y = 24; y < H; y += 30) { g.beginPath(); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x / 26 + y) * 6); g.stroke(); } }
    if (d.face === 'snow') { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = i * 173 % W, y = i * 97 % H, r = 7 + i * 5 % 9; g.lineWidth = r / 5; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + i, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * r, y + s * r); for (const b of [-0.6, 0.6]) { g.moveTo(x + c * r * 0.55, y + s * r * 0.55); g.lineTo(x + c * r * 0.55 + Math.cos(a + b) * r * 0.4, y + s * r * 0.55 + Math.sin(a + b) * r * 0.4); } g.stroke(); } } g.lineCap = 'butt'; }
    if (d.face === 'paws') for (let i = 0; i < 20; i++) { const x = (i % 5) * 112 + (i / 5 & 1) * 56 - 10, y = 26 + Math.floor(i / 5) * 162 + (i % 2) * 46; g.save(); g.translate(x, y); g.rotate(0.9 + i % 2 * 0.35); g.beginPath(); g.ellipse(0, 5, 11, 9, 0, 0, 7); g.fill(); for (const [u, v] of [[-13, -5], [-5, -13], [5, -13], [13, -5]]) { g.beginPath(); g.ellipse(u, v, 4.2, 6, u / 26, 0, 7); g.fill(); } g.restore(); }
    if (d.face === 'hearts') { for (let i = 0; i < 48; i++) { const x = (i % 8) * 64 + (i / 8 & 1) * 32, y = 14 + Math.floor(i / 8) * 112 + (i % 2) * 52, r = 8 + i * 3 % 6; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x, y + r * 1.1); g.bezierCurveTo(x - r * 2, y - r * 0.2, x - r * 0.9, y - r * 1.5, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 2, y - r * 0.2, x, y + r * 1.1); g.fill(); } g.globalAlpha = 1; }
    if (d.face === 'vines') { g.lineWidth = 5; for (let x = 20; x < W + 40; x += 88) { g.beginPath(); for (let y = 0; y <= H; y += 12) g.lineTo(x + Math.sin(y / 44 + x) * 18, y); g.stroke(); for (let y = 20; y < H; y += 66) { const c = x + Math.sin(y / 44 + x) * 18, s = (y / 66 & 1) * 2 - 1; g.beginPath(); g.ellipse(c + s * 15, y, 15, 8, s * -0.5, 0, 7); g.fill(); } } }
    if (d.face === 'night') { for (let i = 0; i < 70; i++) { g.globalAlpha = 0.35 + (i * 7 % 10) / 16; g.beginPath(); g.arc(i * 197 % W, i * 131 % H, 1 + i % 3 * 0.9, 0, 7); g.fill(); } g.globalAlpha = 1; for (const [c, y] of [['#2f9d7a', 118], ['#5a4fb0', 136]]) { const s = g.createLinearGradient(0, y - 90, 0, y + 30); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, c); g.globalAlpha = 0.5; g.fillStyle = s; g.beginPath(); g.moveTo(0, y - 80); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x / 47 + y) * 16); g.lineTo(W, y - 80); g.fill(); } g.globalAlpha = 1; }
  }
  row(i, open, won) {
    const { g, d, t, th: TH } = this, y = this.y(i), z = TH / 118, p = open ? 1 : this.p[i], bite = k => this.edge[(k + i * 13) % 40] * z;
    if (p > 0) {
      g.fillStyle = '#fbf6e6'; g.beginPath(); g.roundRect(X, y, TW, TH, 8); g.fill(); g.fillStyle = 'rgba(70,50,20,.18)'; g.fillRect(X, y, TW, 5);
      const n = t.rows[i], Z = Math.max(z, 0.76), glow = this.lit && won; if (glow) { g.fillStyle = '#ffd873'; g.fillRect(X, y + 5, TW, TH - 5); }
      for (let k = 0; k < 3; k++) if (this.pics[n[k]].complete) g.drawImage(this.pics[n[k]], X + TW * (glow ? 0.16 + k * 0.215 : 1 / 6 + k / 3) - 41 * Z, y + TH / 2 - 39 * Z, 82 * Z, 82 * Z);
      if (glow) this.text(`$${d.prizes[wins(d, n)].pay}`, X + TW * 0.86, y + TH / 2 + 3, 58 * Z, '#8a2f12', 850, 96);
    }
    if (open) return; const f = X + TW * p, up = i === this.last ? this.lift : 0, flap = Math.min(TW * p, 92 * (1 - p * 0.35) * (1 + up * 0.5)), right = X + TW;
    g.save(); g.beginPath(); g.rect(X, y - 3, TW + 20, TH + 6); g.clip();
    // the paper still stuck down
    g.fillStyle = d.tab; g.beginPath(); g.moveTo(f, y); g.lineTo(right - 8, y); g.quadraticCurveTo(right, y, right, y + 8); g.lineTo(right, y + TH - 8); g.quadraticCurveTo(right, y + TH, right - 8, y + TH); g.lineTo(f, y + TH); g.fill();
    g.beginPath(); g.rect(f, y, right - f, TH); g.clip(); g.strokeStyle = 'rgba(60,35,10,.5)'; g.lineWidth = 2.5; g.setLineDash([7, 6]); g.strokeRect(X + 7, y + 7, TW - 14, TH - 14); g.setLineDash([]);
    this.text('Pull', X + TW / 2, y + TH / 2 + 2, 44 * Math.max(z, 0.8), 'rgba(60,35,10,.82)', 850); g.fillStyle = 'rgba(60,35,10,.7)'; for (const k of [0.7, 0.76, 0.82]) { g.beginPath(); g.moveTo(X + TW * k, y + TH / 2 - 13); g.lineTo(X + TW * k + 15, y + TH / 2); g.lineTo(X + TW * k, y + TH / 2 + 13); g.fill(); }
    if (flap > 2) { const s = g.createLinearGradient(f + flap * 0.8, 0, f + flap + 34, 0); s.addColorStop(0, 'rgba(40,20,0,.42)'); s.addColorStop(1, 'rgba(40,20,0,0)'); g.fillStyle = s; g.fillRect(f, y, flap + 34, TH); }
    g.restore(); if (flap <= 2) return;
    // the part you have hold of, folded back over it: pale underneath, with a rough edge
    const s = g.createLinearGradient(f, 0, f + flap, 0); s.addColorStop(0, '#b9ab8d'); s.addColorStop(0.22, '#fffaf0'); s.addColorStop(0.6, '#efe6d2'); s.addColorStop(1, '#d9ccb0'); g.fillStyle = s; g.beginPath(); g.moveTo(f, y - 4 * p); for (let k = 0; k <= 12; k++) g.lineTo(f + flap + bite(k) + up * 16 * Math.sin(Math.PI * k / 12), y - 5 - up * 5 + (TH + 10 + up * 10) * k / 12); g.lineTo(f, y + TH + 4 * p); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 12; k++) g.lineTo(f - 1 + bite(k + 20) * 0.5, y + TH * k / 12); g.stroke();
  }
}
