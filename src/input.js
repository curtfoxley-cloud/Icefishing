import { clamp } from './sim/rng.js';

// Touch, mouse, keyboard and gamepad all end up as the same handful of values.
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyR: 'reel', KeyX: 'reel', KeyF: 'out', Space: 'act', Enter: 'act', KeyQ: 'looser', KeyE: 'tighter' };
export const REST = 0.12;

export class Input {
  constructor(surface, root) {
    this.root = root; this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
    this.keys = {}; this.held = {}; this.hits = new Set(); this.prevPad = [];
    this.lift = REST; this.touchLift = null; this.look = { x: 0, y: 0 }; this.pads = 0; this.padLift = 0;
    this.pointers = new Map(); this.navT = 0; this.onDevice = () => {}; this.menuOpen = () => false; this.onHit = () => {};
    surface.addEventListener('pointerdown', e => this.down(e, surface)); surface.addEventListener('pointermove', e => this.move(e));
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(n, e => this.up(e));
    surface.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => {
      if (e.code === 'Escape') { this.set('keys'); this.hits.add('pause'); return; }
      if (this.menuOpen()) { if (/^Arrow|^Tab/.test(e.code)) { this.set('keys'); if (e.code !== 'Tab' && document.activeElement?.type !== 'range') { this.nav(e.code === 'ArrowDown' || e.code === 'ArrowRight' ? 1 : -1); e.preventDefault(); } } return; }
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
    e.preventDefault(); this.onHit(); this.set(e.pointerType === 'mouse' ? 'keys' : 'touch');
    try { s.setPointerCapture(e.pointerId); } catch {}
    const rod = e.button !== 2 && e.clientX > innerWidth * (e.pointerType === 'mouse' ? 0 : 0.4) && ![...this.pointers.values()].some(p => p.rod);
    this.pointers.set(e.pointerId, { rod, x: e.clientX, y: e.clientY, y0: e.clientY, l0: this.lift });
    if (rod) this.touchLift = this.lift;
  }
  move(e) {
    const p = this.pointers.get(e.pointerId); if (!p) return;
    if (p.rod) this.touchLift = clamp(p.l0 + (p.y0 - e.clientY) / (Math.min(innerHeight, innerWidth) * 0.42), 0, 1);
    else { this.look.x += (e.clientX - p.x) * 0.0045; this.look.y += (e.clientY - p.y) * 0.004; }
    p.x = e.clientX; p.y = e.clientY;
    // Moving past either end should not leave dead travel to undo.
    if (p.rod && (this.touchLift === 0 || this.touchLift === 1)) { p.y0 = e.clientY; p.l0 = this.touchLift; }
  }
  up(e) { const p = this.pointers.get(e.pointerId); if (!p) return; this.pointers.delete(e.pointerId); if (p.rod) this.touchLift = null; }

  nav(d) {
    const box = [...document.querySelectorAll('[data-menu]')].filter(x => !x.hidden).at(-1); if (!box) return;
    const items = [...box.querySelectorAll('button,input,select')].filter(x => !x.disabled && x.offsetParent); const i = items.indexOf(document.activeElement);
    items[(i + d + items.length + (i < 0 && d < 0 ? 1 : 0)) % items.length]?.focus({ focusVisible: true });
  }
  adjust(d) {
    const a = document.activeElement; if (!a) return this.nav(d);
    if (a.tagName === 'SELECT') { a.selectedIndex = clamp(a.selectedIndex + d, 0, a.options.length - 1); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (a.type === 'range') { a.value = +a.value + d * (+a.step || 1); a.dispatchEvent(new Event('input', { bubbles: true })); } else this.nav(d);
  }
  poll(dt) {
    const gp = [...(navigator.getGamepads?.() ?? [])].find(Boolean), out = { reel: 0, out: 0, act: false, looser: 0, tighter: 0 }; let stick = null;
    if (gp) {
      const b = i => gp.buttons[i]?.value ?? 0, ax = i => { const v = gp.axes[i] ?? 0; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; };
      const edge = i => b(i) > 0.5 && !(this.prevPad[i] > 0.5);
      if (gp.buttons.some(x => x.value > 0.3) || gp.axes.slice(0, 4).some(v => Math.abs(v) > 0.3)) this.set('pad');
      if (gp.buttons.some((x, i) => edge(i))) this.onHit();
      if (edge(9)) this.hits.add('pause');
      if (this.menuOpen()) {
        const v = b(13) > 0.5 || ax(1) > 0.5 ? 1 : b(12) > 0.5 || ax(1) < -0.5 ? -1 : 0, h = b(15) > 0.5 || ax(0) > 0.5 ? 1 : b(14) > 0.5 || ax(0) < -0.5 ? -1 : 0;
        this.navT -= dt; if (!v && !h) this.navT = 0; else if (this.navT <= 0) { v ? this.nav(v) : this.adjust(h); this.navT = 0.22; }
        if (edge(0)) (document.activeElement?.matches('button,input') ? document.activeElement : null)?.click(); if (edge(1)) this.hits.add('back');
      } else {
        this.look.x -= ax(0) * dt * 1.7; this.look.y -= ax(1) * dt * 1.2; this.look.x -= ax(2) * dt * 0.9;
        if (this.device === 'pad') stick = clamp(REST - ax(3) * (ax(3) < 0 ? 0.88 : 0.12), 0, 1);
        out.reel = Math.max(b(2), b(12)); out.out = Math.max(b(4), b(13)); out.act = b(0) > 0.5; out.looser = b(6); out.tighter = b(7);
        if (edge(0)) this.hits.add('act'); if (edge(1)) this.hits.add('back'); if (edge(2)) this.hits.add('reel');
      }
      this.prevPad = gp.buttons.map(x => x.value); this.gp = gp;
    } else this.gp = null;
    const K = this.keys, H = this.held;
    if (K.left) this.look.x += dt * 1.4; if (K.right) this.look.x -= dt * 1.4;
    out.reel = Math.max(out.reel, K.reel || H.reel ? 1 : 0); out.out = Math.max(out.out, K.out || H.out ? 1 : 0); out.act ||= !!(K.act || H.act);
    out.looser = Math.max(out.looser, K.looser || H.looser ? 1 : 0); out.tighter = Math.max(out.tighter, K.tighter || H.tighter ? 1 : 0);
    const want = this.touchLift ?? (K.up ? 1 : K.down ? 0 : stick ?? REST);
    const rate = this.touchLift != null || stick != null ? 40 : K.up ? 8 : 9;
    const was = this.lift; this.lift += (want - this.lift) * Math.min(1, dt * rate); out.lift = this.lift; out.liftVel = (this.lift - was) / Math.max(dt, 1e-3);
    out.hits = this.hits; this.hits = new Set(); out.look = { ...this.look }; this.look.x = this.look.y = 0; out.dragging = this.touchLift != null;
    return out;
  }
  buzz(ms, strong = 0.5, scale = 1) {
    if (scale <= 0) return;
    if (this.device === 'touch') { try { navigator.vibrate?.(Array.isArray(ms) ? ms.map((v, i) => i % 2 ? v : v * scale) : ms * scale); } catch {} }
    else if (this.device === 'pad') { const d = Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms; try { this.gp?.vibrationActuator?.playEffect('dual-rumble', { duration: d, strongMagnitude: strong * scale, weakMagnitude: Math.min(1, strong * 1.3) * scale })?.catch?.(() => {}); } catch {} }
  }
}
