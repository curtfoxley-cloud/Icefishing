import { DESIGNS } from './data/tabs.js';
import { winner, wins } from './fry.js';
import { clamp } from './sim/rng.js';

// The ticket you tear. It is drawn once and then only when the paper moves, so a ticket
// lying on the bar costs nothing. Drag a tab to the right, or let `pull` do it. Let go past
// FREE and the last bit comes off by itself, the way glue gives up.
const W = 480, H = 620, X = 28, TW = W - 56, TOP = 196, ROOM = 414, FONT = '"National Park",sans-serif', STEPS = 16, FREE = 0.6;
const pics = new Map();
const picture = (svg, done) => { let i = pics.get(svg); if (!i) { i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 40 40">${svg}</svg>`)}`; pics.set(svg, i); } if (!i.complete) i.addEventListener('load', done, { once: true }); return i; };

export class TicketView {
  constructor(canvas, ticket, { rip, torn }) {
    Object.assign(this, { cv: canvas, t: ticket, rip, torn, bits: [], lit: false, busy: false }); this.gap = ROOM / ticket.rows.length; this.th = Math.round(this.gap * 0.855); this.p = ticket.rows.map(() => 0);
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
    if (p >= 1) { this.held = null; this.bits.push({ x: X + TW * 0.72, y: this.y(i) + this.th / 2, vx: 260, vy: -190, a: 0, va: 3.4, t: 0 }); this.torn(i); this.run(); } this.draw();
  }
  // Tear the next one for a thumb on a button
  pull() { if (this.busy || this.held) return; const i = this.next; if (i >= 0) this.finish(i, 0.62); }
  finish(i, time) { this.busy = true; this.auto = { i, t: 0, from: this.p[i], time }; this.run(); }
  win() { this.lit = true; this.draw(); }
  run() { if (this.raf) return; let last = performance.now(); const f = now => { this.raf = 0; if (!this.cv.isConnected) return; this.tick(Math.min(0.05, (now - last) / 1000)); last = now; if (this.auto || this.bits.length) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
  tick(dt) {
    const A = this.auto; if (A) { A.t += dt / A.time; const k = Math.min(1, A.t); if (k === 1) { this.auto = null; this.busy = false; } this.move(A.i, A.from + (1 - A.from) * (k * k * 0.7 + k * 0.3)); }
    for (const b of this.bits) { b.t += dt; b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; } this.bits = this.bits.filter(b => b.y < H + 120); this.draw();
  }
  text(s, x, y, size, color, weight = 800, wide = 999) { const g = this.g; g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(s).width; if (w > wide) g.font = `${weight} ${size * wide / w}px ${FONT}`; g.fillStyle = color; g.fillText(s, x, y); }
  draw() {
    const { g, d, t, th: TH } = this, won = winner(t), H1 = d.prizes.length - 1; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 14); g.clip(); g.fillStyle = d.paper; g.fillRect(0, 0, W, H);
    this.face();
    if (this.pics[H1].complete) for (const x of [66, W - 66]) { g.save(); g.translate(x, 78); if (x > W / 2) g.scale(-1, 1); g.fillStyle = d.ink; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); g.drawImage(this.pics[H1], -36, -36, 72, 72); g.restore(); }
    const [a, b] = d.name.split(/ (?=\S+$)/); this.text(a, W / 2, 54, 42, d.ink, 850, 224); this.text(b, W / 2, 102, 42, d.ink, 850, 224); this.text(d.how, W / 2, 162, 22, d.ink, 700, W - 60);
    for (let i = 0; i < t.rows.length; i++) this.row(i, t.open[i], won === i); g.restore();
    for (const q of this.bits) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1, Math.cos(q.t * 7) * 0.5 + 0.6); g.fillStyle = '#efe6d2'; g.beginPath(); g.roundRect(-TW * 0.36, -TH / 2, TW * 0.72, TH, 8); g.fill(); g.fillStyle = 'rgba(120,95,60,.16)'; g.fillRect(-TW * 0.36, -TH / 2, TW * 0.2, TH); g.restore(); }
  }
  // The printed picture behind the name. Every game has its own.
  face() {
    const { g, d } = this; g.fillStyle = g.strokeStyle = d.ray;
    if (d.face === 'rays') for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + (i + 0.25) / 9), b = Math.PI * (1 + (i + 0.75) / 9); g.beginPath(); g.moveTo(W / 2, 184); g.lineTo(W / 2 + Math.cos(a) * 420, 184 + Math.sin(a) * 420); g.lineTo(W / 2 + Math.cos(b) * 420, 184 + Math.sin(b) * 420); g.fill(); }
    if (d.face === 'check') { g.globalAlpha = 0.3; for (let x = 0; x < W; x += 40) g.fillRect(x, 0, 20, H); for (let y = 0; y < H; y += 40) g.fillRect(0, y, W, 20); g.globalAlpha = 1; g.fillStyle = d.paper; g.beginPath(); g.roundRect(112, 22, W - 224, 112, 16); g.roundRect(60, 144, W - 120, 36, 12); g.fill(); }
    if (d.face === 'water') { g.lineWidth = 9; for (let y = 24; y < H; y += 30) { g.beginPath(); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x / 26 + y) * 6); g.stroke(); } }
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
    if (open) return; const f = X + TW * p, flap = Math.min(TW * p, 92 * (1 - p * 0.35)), right = X + TW;
    g.save(); g.beginPath(); g.rect(X, y - 3, TW + 20, TH + 6); g.clip();
    // the paper still stuck down
    g.fillStyle = d.tab; g.beginPath(); g.moveTo(f, y); g.lineTo(right - 8, y); g.quadraticCurveTo(right, y, right, y + 8); g.lineTo(right, y + TH - 8); g.quadraticCurveTo(right, y + TH, right - 8, y + TH); g.lineTo(f, y + TH); g.fill();
    g.beginPath(); g.rect(f, y, right - f, TH); g.clip(); g.strokeStyle = 'rgba(60,35,10,.5)'; g.lineWidth = 2.5; g.setLineDash([7, 6]); g.strokeRect(X + 7, y + 7, TW - 14, TH - 14); g.setLineDash([]);
    this.text('Pull', X + TW / 2, y + TH / 2 + 2, 44 * Math.max(z, 0.8), 'rgba(60,35,10,.82)', 850); g.fillStyle = 'rgba(60,35,10,.7)'; for (const k of [0.7, 0.76, 0.82]) { g.beginPath(); g.moveTo(X + TW * k, y + TH / 2 - 13); g.lineTo(X + TW * k + 15, y + TH / 2); g.lineTo(X + TW * k, y + TH / 2 + 13); g.fill(); }
    if (flap > 2) { const s = g.createLinearGradient(f + flap * 0.8, 0, f + flap + 34, 0); s.addColorStop(0, 'rgba(40,20,0,.42)'); s.addColorStop(1, 'rgba(40,20,0,0)'); g.fillStyle = s; g.fillRect(f, y, flap + 34, TH); }
    g.restore(); if (flap <= 2) return;
    // the part you have hold of, folded back over it: pale underneath, with a rough edge
    const s = g.createLinearGradient(f, 0, f + flap, 0); s.addColorStop(0, '#b9ab8d'); s.addColorStop(0.22, '#fffaf0'); s.addColorStop(0.6, '#efe6d2'); s.addColorStop(1, '#d9ccb0'); g.fillStyle = s; g.beginPath(); g.moveTo(f, y - 4 * p); for (let k = 0; k <= 12; k++) g.lineTo(f + flap + bite(k), y - 5 + (TH + 10) * k / 12); g.lineTo(f, y + TH + 4 * p); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 12; k++) g.lineTo(f - 1 + bite(k + 20) * 0.5, y + TH * k / 12); g.stroke();
  }
}
