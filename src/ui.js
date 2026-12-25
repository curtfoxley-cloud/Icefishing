import { SPECIES } from './data/species.js';
import { fishCanvas } from './world/fish.js';
const $ = id => document.getElementById(id);
export const inches = n => { const q = Math.round(n * 4), w = q >> 2, f = ['', '¼', '½', '¾'][q & 3]; return `${w}${f}″`; };
export const pounds = w => { const oz = Math.max(1, Math.round(w * 16)); return oz < 16 ? `${oz} oz` : `${oz >> 4} lb${oz & 15 ? ` ${oz & 15} oz` : ''}`; };

const NAMES = { touch: { act: 'Tap', reel: 'Reel', rod: 'Drag up and down on the right side' }, pad: { act: 'Press A', reel: 'X', rod: 'Push the right stick up' }, keys: { act: 'Press Space', reel: 'R', rod: 'Drag the mouse up, or hold W' } };
export class UI {
  constructor() {
    this.trace = $('trace'); this.g = this.trace.getContext('2d'); this.hist = []; this.sayT = 0; this.cache = {};
    this.fit = () => { const d = Math.min(devicePixelRatio || 1, 2), r = this.trace.getBoundingClientRect(); if (r.width) { this.trace.width = r.width * d; this.trace.height = r.height * d; } };
    addEventListener('resize', this.fit);
  }
  name(dev, k) { return NAMES[dev][k]; }
  text(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }
  show(id, on) { const e = $(id); if (e.hidden === on) { e.hidden = !on; if (on && id === 'hud') this.fit(); } }
  say(msg, secs = 4, kind = '') { this.text('say', msg); $('say').className = kind; $('say').classList.add('in'); this.sayT = secs; }
  hush() { this.sayT = 0; $('say').classList.remove('in'); }
  update(dt) { if (this.sayT > 0 && (this.sayT -= dt) <= 0) $('say').classList.remove('in'); }
  // Last nine seconds of the lure's travel, so the player can see their own cadence.
  depth(dt, lure) {
    this.acc = (this.acc ?? 0) + dt; if (this.acc < 0.033) return; this.acc = 0; this.hist.push(lure.depth); if (this.hist.length > 270) this.hist.shift();
    const { g } = this, c = this.trace, w = c.width, h = c.height, d = w / (c.clientWidth || w), y = v => (0.05 + 0.86 * v / lure.bottom) * h, n = this.hist.length;
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(214,190,150,.34)'; g.fillRect(0, y(lure.bottom), w, h); g.fillStyle = 'rgba(226,240,250,.75)'; g.fillRect(0, y(0) - 2 * d, w, 2 * d);
    g.strokeStyle = 'rgba(226,240,250,.16)'; g.lineWidth = d; for (let f = 6; f < lure.bottom; f += 6) { g.beginPath(); g.moveTo(0, y(f)); g.lineTo(w, y(f)); g.stroke(); }
    g.beginPath(); this.hist.forEach((v, i) => { const x = (270 - n + i) / 270 * (w - 9 * d); i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); }); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6 * d; g.stroke();
    g.fillStyle = '#ff6a2b'; g.beginPath(); g.arc(w - 7 * d, y(lure.depth), 4.5 * d, 0, 7); g.fill();
  }
  tension(ten, drag, strain, test) {
    const pc = v => Math.min(100, v / test * 100); $('tfill').style.width = pc(ten) + '%'; $('tdrag').style.left = pc(drag) + '%';
    const z = strain > 0.02 ? 'hot' : ten < 0.35 ? 'slack' : 'good'; if (this.zone !== z) { this.zone = z; $('tens').dataset.z = z; } this.text('tword', z === 'hot' ? 'Too tight. Ease off' : z === 'slack' ? 'Slack. Reel' : 'Good');
  }
  catch(f, info) {
    $('c-name').textContent = SPECIES[f.species].name; $('c-len').textContent = inches(f.length); $('c-wt').textContent = pounds(f.weight); $('c-tag').textContent = f.trophy ? 'Trophy fish' : info.best ? (info.first ? 'Your first one' : 'Personal best') : ''; $('c-tag').hidden = !$('c-tag').textContent; $('c-info').textContent = info.line; $('c-note').textContent = SPECIES[f.species].note;
  }
  tally(bests) {
    $('tally').replaceChildren(...Object.entries(SPECIES).map(([id, s]) => { const li = document.createElement('li'), cv = document.createElement('canvas'), b = bests[id]; cv.width = 220; cv.height = 84; const g = cv.getContext('2d'); g.drawImage(fishCanvas(id), 0, 100, 1024, 312, 0, 4, 220, 67); if (!b) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(190,212,228,.34)'; g.fillRect(0, 0, 220, 84); }
      const t = document.createElement('span'); t.textContent = b ? `${s.name} ${inches(b.length)}, ${pounds(b.weight)}` : ''; li.append(cv, t); return li; }));
  }
}
