import { SPECIES, population } from './data/species.js';
import { TIMES } from './data/times.js';
import { CLASSES, classMarks, biggerThan, rank, collected, TOTAL } from './progress.js';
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
    this.acc = (this.acc ?? 0) + dt; if (this.acc < 0.066) return; this.acc = 0; this.hist.push(lure.depth); if (this.hist.length > 135) this.hist.shift();
    const { g } = this, c = this.trace, w = c.width, h = c.height, d = w / (c.clientWidth || w), y = v => (0.05 + 0.86 * v / lure.bottom) * h, n = this.hist.length;
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(214,190,150,.34)'; g.fillRect(0, y(lure.bottom), w, h); g.fillStyle = 'rgba(226,240,250,.75)'; g.fillRect(0, y(0) - 2 * d, w, 2 * d);
    g.strokeStyle = 'rgba(226,240,250,.16)'; g.lineWidth = d; for (let f = 6; f < lure.bottom; f += 6) { g.beginPath(); g.moveTo(0, y(f)); g.lineTo(w, y(f)); g.stroke(); }
    g.beginPath(); this.hist.forEach((v, i) => { const x = (135 - n + i) / 135 * (w - 9 * d); i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); }); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6 * d; g.stroke();
    g.fillStyle = '#ff6a2b'; g.beginPath(); g.arc(w - 7 * d, y(lure.depth), 4.5 * d, 0, 7); g.fill();
  }
  tension(ten, drag, strain, test) {
    const pc = v => Math.min(100, v / test * 100); $('tfill').style.width = pc(ten) + '%'; $('tdrag').style.left = pc(drag) + '%';
    const z = strain > 0.02 ? 'hot' : ten < 0.35 ? 'slack' : 'good'; if (this.zone !== z) { this.zone = z; $('tens').dataset.z = z; } this.text('tword', z === 'hot' ? 'Too tight. Ease off' : z === 'slack' ? 'Slack. Reel' : 'Good');
  }
  catch(f, R) {
    $('c-name').textContent = SPECIES[f.species].name; $('c-len').textContent = inches(f.length); $('c-wt').textContent = pounds(f.weight);
    $('c-tag').textContent = R.up ? `New rank: ${R.after.name}` : R.first ? 'Your first one' : R.stars === 5 ? 'Trophy fish' : R.best ? 'Personal best' : R.fresh ? 'New size' : ''; $('c-tag').hidden = !$('c-tag').textContent;
    $('c-stars').firstChild.textContent = '★'.repeat(R.stars) + '☆'.repeat(5 - R.stars); $('c-stars').lastChild.textContent = CLASSES[R.stars - 1]; $('c-than').textContent = `Bigger than ${Math.round(biggerThan(f.species, f.length) * 100)}% of ${SPECIES[f.species].name.toLowerCase()} here`;
    $('c-pts').replaceChildren(...[...R.rows, ['Points', R.total]].flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = `+${b}`; return [t, d]; }));
    this.rank('c', R.after);
  }
  rank(p, k, points) { $(p + '-rank').textContent = k.name; $(p + '-next').textContent = k.next ? (points != null ? `${points} of ${k.next} points` : '') : 'Top rank'; $(p + '-bar').style.width = `${Math.max(2, k.k * 100)}%`; }
  thumb(id, known) {
    const cv = document.createElement('canvas'); cv.width = 440; cv.height = 150; const g = cv.getContext('2d'); g.drawImage(fishCanvas(id), 0, 85, 1024, 349, 0, 0, 440, 150);
    if (!known) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(190,212,228,.38)'; g.fillRect(0, 0, 440, 150); } return cv;
  }
  journal(store, lake) {
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    document.querySelectorAll('.got').forEach(e => (e.textContent = `${collected(store.journal)} of ${TOTAL}`)); this.rank('j', rank(store.points), store.points);
    $('pages').replaceChildren(...Object.entries(SPECIES).map(([id, sp]) => {
      const e = store.journal[id], li = el('li'); li.tabIndex = 0; li.append(this.thumb(id, !!e), el('h3', '', e ? sp.name : 'Not caught yet'));
      const row = el('div', 'sizes'), marks = classMarks(id); CLASSES.forEach((c, i) => { const s = el('span', e?.sizes[i] ? 'on' : ''); s.append(el('b', '', e?.sizes[i] ? '★' : '☆'), el('i', '', e ? (i ? `${Math.ceil(marks[i])}″` : c) : '')); s.title = c; row.append(s); }); li.append(row);
      if (e) {
        const b = e.best, sp0 = lake.spots.find(s => s.id === b.spot); li.append(el('p', '', `Best: ${inches(b.length)}, ${pounds(b.weight)}`), el('p', 'dim', [sp0 && `${sp0.name}, ${b.down} ft down`, b.time && TIMES[b.time].label.toLowerCase(), b.ice && `${b.ice}″ ice`].filter(Boolean).join(', ')), el('p', 'dim', `${e.count} caught${e.shallow != null ? ` in ${e.shallow === e.deep ? e.deep : `${e.shallow} to ${e.deep}`} ft of water` : ''}. ${sp.note}`));
      } else li.append(el('p', 'dim', sp.clue));
      return li;
    }));
  }
  // The lake in cross-section. Tap a spot to see its depth, ice and fish.
  spots(box, lake, cur, time, journal, pick) {
    const had = box.contains(document.activeElement) ? document.activeElement.dataset.spot : null, S = lake.spots, n = S.length, H = 100, y = d => 13 + d / 40 * 80;
    const pts = S.map((s, i) => [(i + 0.5) / n * 100, y(s.depth)]), all = [[0, y(4)], ...pts, [100, y(33)]];
    let d = `M0 ${all[0][1]}`; for (let i = 1; i < all.length; i++) { const [x0, y0] = all[i - 1], [x1, y1] = all[i], m = (x0 + x1) / 2; d += ` C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; }
    const sp = S.find(s => s.id === cur), odds = population(sp, time), sum = Object.values(odds).reduce((a, b) => a + b, 0), here = Object.keys(odds).filter(k => odds[k] / sum > 0.07).sort((a, b) => odds[b] - odds[a]);
    box.innerHTML = `<div class="cut"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#123a52" opacity=".82"/><path d="${d} L100 100 L0 100Z" fill="#6f5d45"/><path d="${d}" fill="none" stroke="#b39a72" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M0 0H100V7 Q50 9.5 0 12Z" fill="#dfeaf3"/></svg></div><p></p><div class="who"></div>`;
    S.forEach((s, i) => { const b = document.createElement('button'), a = document.createElement('span'), c = document.createElement('b'); b.dataset.spot = s.id; b.setAttribute('aria-pressed', s.id === cur); a.textContent = s.name; c.textContent = `${s.depth} ft`; c.style.top = `calc(${pts[i][1]}% + .3em)`; b.append(a, c); b.addEventListener('click', () => pick(s.id)); box.firstChild.append(b); if (had === s.id) b.focus(); });
    box.children[1].textContent = `${sp.depth} feet, ${sp.ground}. Ice runs ${sp.ice[0]} to ${sp.ice[1]} inches.`;
    here.slice(0, 4).forEach(id => { const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = journal[id] ? SPECIES[id].name.replace(/^(Yellow|Northern|Lake) /, '') : '?'; f.append(this.thumb(id, !!journal[id]), c); box.lastChild.append(f); });
  }
}
