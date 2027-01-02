import { clamp } from './sim/rng.js';
import { next } from './steer.js';

// Touch, mouse, keyboard and gamepad all end up as the same handful of values.
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyR: 'reel', KeyX: 'reel', KeyF: 'out', Space: 'act', Enter: 'act', KeyQ: 'looser', KeyE: 'tighter', KeyG: 'two', KeyC: 'back', KeyT: 'skip' };
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
export const REST = 0.12;
// With a jig down the hole you can lower the rod this far past flat, so a jig a foot or two up still reaches the bottom.
export const LOW = -0.7;

export class Input {
  constructor(surface, root) {
    this.root = root; this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
    this.keys = {}; this.held = {}; this.hits = new Set(); this.prevPad = [];
    this.lift = REST; this.touchLift = null; this.look = { x: 0, y: 0 }; this.glide = { x: 0, y: 0 };
    this.rodInHand = () => false; this.low = () => 0; this.running = () => false; this.lookScale = () => ({ x: 0.0025, y: 0.0025 }); this.pads = 0; this.padLift = 0;
    this.pointers = new Map(); this.navT = 0; this.trail = []; this.onDevice = () => {}; this.menuOpen = () => false; this.onHit = () => {};
    surface.addEventListener('pointerdown', e => this.down(e, surface)); surface.addEventListener('pointermove', e => this.move(e));
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(n, e => this.up(e));
    surface.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => {
      if (e.code === 'Escape') { this.set('keys'); this.hits.add('pause'); return; }
      if (e.target.tagName === 'TEXTAREA') return;
      if (this.menuOpen()) { if (/^Arrow|^Tab/.test(e.code)) { this.set('keys'); const d = ARROWS[e.code]; if (d) { this.steer(...d); e.preventDefault(); } } return; }
      const k = KEYS[e.code]; if (!k) return; e.preventDefault(); this.set('keys'); if (!this.keys[k]) this.hits.add(k); this.keys[k] = true;
    });
    addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) this.keys[k] = false; });
    addEventListener('blur', () => { this.keys = {}; this.held = {}; this.pointers.clear(); this.touchLift = null; });
  }
  set(d) { if (d !== this.device) { this.device = d; this.onDevice(d); } }
  // On-screen buttons call this
  bind(el, name) {
    const off = () => { if (this.held[name] === el) this.held[name] = null; el.classList.remove('on'); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType !== 'mouse') this.set('touch'); try { el.setPointerCapture(e.pointerId); } catch {} this.held[name] = el; this.hits.add(name); el.classList.add('on'); this.onHit(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  down(e, s) {
    e.preventDefault(); this.movedAt = performance.now(); this.onHit(); this.set(e.pointerType === 'mouse' ? 'keys' : 'touch');
    try { s.setPointerCapture(e.pointerId); } catch {}
    // Until the rod is in hand the whole screen looks around.
    const rod = this.rodInHand() && e.button !== 2 && e.clientX > innerWidth * (e.pointerType === 'mouse' ? 0 : 0.4) && ![...this.pointers.values()].some(p => p.rod);
    this.pointers.set(e.pointerId, { rod, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, ys: e.clientY, l0: this.lift, vx: 0, vy: 0, t: e.timeStamp });
    this.glide.x = this.glide.y = 0;
    this.rodLast = rod; if (rod) this.touchLift = this.lift;
  }
  move(e) {
    const p = this.pointers.get(e.pointerId); if (!p) return; this.movedAt = performance.now();
    // A sideways drag on the rod side means the player wants to look, not jig.
    if (p.rod && !p.set) {
      const dx = Math.abs(e.clientX - p.x0), dy = Math.abs(e.clientY - p.ys);
      if (Math.hypot(dx, dy) > 12) { p.set = true; if (dx > dy * 1.4) { p.rod = false; this.touchLift = null; } }
    }
    this.rodLast = p.rod; if (p.rod) this.touchLift = clamp(p.l0 + (p.y0 - e.clientY) / (Math.min(innerHeight, innerWidth) * 0.42), this.low(), 1);
    else {
      const k = this.lookScale(), dx = (e.clientX - p.x) * k.x, dy = (e.clientY - p.y) * k.y, dt = Math.max(1, e.timeStamp - p.t) / 1000, a = Math.min(1, dt * 25);
      this.look.x += dx; this.look.y += dy; p.vx += (dx / dt - p.vx) * a; p.vy += (dy / dt - p.vy) * a; p.t = e.timeStamp;
    }
    p.x = e.clientX; p.y = e.clientY;
    // Moving past either end should not leave dead travel to undo.
    if (p.rod && (this.touchLift === this.low() || this.touchLift === 1)) { p.y0 = e.clientY; p.l0 = this.touchLift; }
  }
  up(e) { const p = this.pointers.get(e.pointerId); if (!p) return; this.pointers.delete(e.pointerId); if (p.rod) this.touchLift = null; else if (e.type === 'pointerup' && e.timeStamp - p.t < 60) { this.glide.x = clamp(p.vx, -4, 4); this.glide.y = clamp(p.vy, -3, 3); } }

  // Move around a menu. dx and dy are -1, 0 or 1, and only one of them is set.
  steer(dx, dy) {
    const box = [...document.querySelectorAll('[data-menu]')].filter(x => !x.hidden).at(-1); if (!box) return; const at = document.activeElement;
    if (dx && at?.type === 'range') { at.value = +at.value + dx * (+at.step || 1); at.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (dx && at?.tagName === 'SELECT') { at.selectedIndex = clamp(at.selectedIndex + dx, 0, at.options.length - 1); at.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const items = [...box.querySelectorAll('button,input,select,textarea,li[tabindex]')].filter(x => !x.disabled && x.offsetParent), put = e => e.focus({ focusVisible: true });
    if (!items.includes(at)) { this.trail = []; const first = box.querySelector('#go') ?? items[0]; if (first) put(first); return; }
    // The opposite press goes back the way you came
    const last = this.trail.at(-1); if (last?.to !== at) this.trail = []; else if (last.dx === -dx && last.dy === -dy && items.includes(last.from)) { this.trail.pop(); return put(last.from); }
    const to = next(at, items, dx, dy); if (to) { this.trail.push({ from: at, to, dx, dy }); if (this.trail.length > 40) this.trail.shift(); put(to); } else if (dy) box.firstElementChild?.scrollBy(0, dy * 120);
  }
  poll(dt) {
    const gp = [...(navigator.getGamepads?.() ?? [])].find(Boolean), out = { fwd: 0, reel: 0, out: 0, act: false, looser: 0, tighter: 0 }; let stick = null;
    if (gp) {
      const b = i => gp.buttons[i]?.value ?? 0, ax = i => { const v = gp.axes[i] ?? 0; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; };
      const edge = i => b(i) > 0.5 && !(this.prevPad[i] > 0.5);
      if (gp.buttons.some(x => x.value > 0.3) || gp.axes.slice(0, 4).some(v => Math.abs(v) > 0.3)) this.set('pad');
      if (gp.buttons.some((x, i) => edge(i))) this.onHit();
      if (edge(9)) this.hits.add('pause');
      if (this.menuOpen()) {
        // A stick is never pushed perfectly straight. Go the way it leans most.
        const px = b(15) - b(14), py = b(13) - b(12), x = px || py ? px : ax(0), y = px || py ? py : ax(1), side = Math.abs(x) > Math.abs(y), h = side && Math.abs(x) > 0.5 ? Math.sign(x) : 0, v = !side && Math.abs(y) > 0.5 ? Math.sign(y) : 0;
        this.navT -= dt; if (!v && !h) this.navT = 0; else if (this.navT <= 0) { this.steer(h, v); this.navT = 0.22; }
        if (edge(0)) (document.activeElement?.matches('button,input') ? document.activeElement : null)?.click(); if (edge(1)) this.hits.add('back');
      } else {
        this.look.x -= ax(0) * dt * 1.7; if (this.running()) out.fwd = Math.max(0, -ax(1)); else this.look.y -= ax(1) * dt * 1.2; if (this.running()) this.look.x -= ax(2) * dt * 1.2; this.look.x -= ax(2) * dt * 0.9;
        if (this.device === 'pad') stick = clamp(REST - ax(3) * (ax(3) < 0 ? 1 - REST : REST - this.low()), this.low(), 1);
        out.reel = Math.max(b(2), b(12)); out.out = Math.max(b(4), b(13)); out.act = b(0) > 0.5; out.looser = b(6); out.tighter = b(7);
        if (edge(0)) this.hits.add('act'); if (edge(1)) this.hits.add('back'); if (edge(2)) this.hits.add('reel'); if (edge(3)) this.hits.add('two'); if (edge(8)) this.hits.add('skip'); if (edge(6) || edge(14)) this.hits.add('looser'); if (edge(7) || edge(15)) this.hits.add('tighter');
      }
      this.prevPad = gp.buttons.map(x => x.value); this.gp = gp;
    } else this.gp = null;
    const K = this.keys, H = this.held;
    if (K.left) this.look.x += dt * 1.4; if (K.right) this.look.x -= dt * 1.4;
    out.reel = Math.max(out.reel, K.reel || H.reel ? 1 : 0); out.out = Math.max(out.out, K.out || H.out ? 1 : 0); out.act ||= !!(K.act || H.act);
    out.looser = Math.max(out.looser, K.looser || H.looser ? 1 : 0); out.tighter = Math.max(out.tighter, K.tighter || H.tighter ? 1 : 0);
    if (K.up) out.fwd = 1;
    const low = this.low(), want = Math.max(low, this.touchLift ?? (K.up ? 1 : K.down ? low : stick ?? REST)); if (this.lift < low) this.lift = low;
    const rate = this.touchLift != null || stick != null ? 40 : K.up ? 8 : 9;
    const was = this.lift; this.lift += (want - this.lift) * Math.min(1, dt * rate); out.lift = this.lift; out.liftVel = (this.lift - was) / Math.max(dt, 1e-3);
    // Coming back up to rest is letting go, not a hook set
    if (want <= REST) out.liftVel = Math.min(out.liftVel, 1);
    // A flick keeps turning for a moment after the finger lifts.
    this.look.x += this.glide.x * dt; this.look.y += this.glide.y * dt; const q = Math.exp(-dt * 8); this.glide.x *= q; this.glide.y *= q;
    out.looking = [...this.pointers.values()].some(p => !p.rod);
    out.hits = this.hits; this.hits = new Set(); out.look = { ...this.look }; this.look.x = this.look.y = 0; out.dragging = this.touchLift != null;
    return out;
  }
  // True while the player is moving something, and for a moment after.
  active() {
    const K = this.keys, a = this.gp?.axes, now = performance.now();
    if (K.up || K.down || K.left || K.right || K.reel || K.out || this.held.reel || this.held.out || Math.abs(this.glide.x) + Math.abs(this.glide.y) > 0.02 || (a && a.slice(0, 4).some(v => Math.abs(v) > 0.14)) || (this.gp?.buttons.some(b => b.value > 0.3))) return true;
    return now - (this.movedAt ?? -1e4) < 200;
  }
  // Only the rod is moving: no looking around and no reeling.
  jigging() {
    const H = this.held, K = this.keys; return !!this.rodLast && !(H.reel || H.out || K.reel || K.out || K.left || K.right) && Math.abs(this.glide.x) + Math.abs(this.glide.y) < 0.02;
  }
  buzz(ms, strong = 0.5, scale = 1) {
    if (scale <= 0) return;
    if (this.device === 'touch') { try { navigator.vibrate?.(Array.isArray(ms) ? ms.map((v, i) => i % 2 ? v : v * scale) : ms * scale); } catch {} }
    else if (this.device === 'pad') { const d = Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms; try { this.gp?.vibrationActuator?.playEffect('dual-rumble', { duration: d, strongMagnitude: strong * scale, weakMagnitude: Math.min(1, strong * 1.3) * scale })?.catch?.(() => {}); } catch {} }
  }
}
