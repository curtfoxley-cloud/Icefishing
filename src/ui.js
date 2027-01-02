import { headline } from './data/limits.js';
import { SPECIES, population, shortName } from './data/species.js';
import { TIMES } from './data/times.js';
import { WEATHER } from './data/weather.js';
import { bestOf, title } from './ranks.js';
import { CLASSES, classMarks, biggerThan, rank, collected, TOTAL } from './progress.js';
import { fishCanvas, fishOutline, painted } from './world/fish.js';
import { LAKES, spotOf } from './data/lakes.js';
import { LURES, favorite, rigName } from './data/lures.js';
import { ownLures } from './box.js';
import { BAITS } from './data/bait.js';
import { MOVES } from './data/moves.js';
import { MAP_SVG, chartOf, spotOnMap } from './map.js';
import { clamp } from './sim/rng.js';
import { inches, pounds } from './size.js';
const $ = id => document.getElementById(id);
export { inches, pounds };

const NAMES = { touch: { act: 'Tap', reel: 'Reel', rod: 'Drag up and down on the right side' }, pad: { act: 'Press A', reel: 'X', rod: 'Push the right stick up' }, keys: { act: 'Press Space', reel: 'R', rod: 'Drag the mouse up, or hold W' } };
// What the line is doing, and what to do about it. Fight.call picks one.
const CALLS = {
  good: { z: 'good', say: 'Good' }, slack: { z: 'slack', say: 'Slack. Reel', hand: 'Slack. Pull' }, taking: { z: 'slip' },
  turning: { z: 'turn', say: 'Turning it. Hold on' }, turned: { z: 'turn', say: 'Turned! Reel', hand: 'Turned! Pull' },
  rubbing: { z: 'good', say: 'Thumb is on. Let up to reel', hand: 'Stop squeezing to pull' },
  stiff: { z: 'good', say: 'Drag too tight. Loosen it', hand: 'Grip too tight. Loosen it' },
  slipping: { z: 'slip', say: 'Drag slipping. Tighten it', hand: 'Line slipping. Grip it' }, locked: { z: 'hot', say: 'Spool locked. Stop reeling', hand: 'Too tight. Stop pulling' },
  thumbed: { z: 'hot', say: 'Too tight. Lift your thumb', hand: 'Too tight. Stop squeezing' }, over: { z: 'hot', say: 'Too tight. Loosen the drag', hand: 'Too tight. Loosen your grip' }, hot: { z: 'hot', say: 'Too tight. Ease off' }
};
const FITS = { loose: 'Loose', good: 'Good', tight: 'Tight', over: 'Too tight' };
export class UI {
  constructor() {
    this.trace = $('trace'); this.g = this.trace.getContext('2d'); this.hist = []; this.thumbs = {}; this.todo = []; this.soon = []; this.sayT = 0; this.cache = {};
    this.fit = () => { const d = Math.min(devicePixelRatio || 1, 2), r = this.trace.getBoundingClientRect(); if (r.width) { this.trace.width = r.width * d; this.trace.height = r.height * d; } };
    addEventListener('resize', this.fit);
  }
  name(dev, k) { return NAMES[dev][k]; }
  text(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }
  show(id, on) { const e = $(id); if (e.hidden === on) { e.hidden = !on; if (on && id === 'hud') this.fit(); } }
  say(msg, secs = 4, kind = '', sub = '') { this.text('say-t', msg); this.text('say-s', sub); $('say').className = kind; $('say').classList.add('in'); this.sayT = secs; }
  hush() { this.sayT = 0; $('say').classList.remove('in'); }
  update(dt) { if (this.sayT > 0 && (this.sayT -= dt) <= 0) $('say').classList.remove('in'); }
  fitted() { const c = this.trace; if (c.clientWidth && Math.abs(c.width - c.clientWidth * Math.min(devicePixelRatio || 1, 2)) > 2) this.fit(); }
  // The flasher and the line view share one canvas. Clear it when the view changes, or the old picture shows
  // through for a moment, and draw the new one in the next update.
  wipe() { this.hist.length = 0; this.acc = 1; this.g.clearRect(0, 0, this.trace.width, this.trace.height); this.fitted(); }
  // The flasher. The top of the dial is the ice and depth runs clockwise to the bottom.
  // Fish are bars: wider for a stronger echo. The lure is the thin line with the arrow.
  // The dial is solid. A lit window behind it would pass for a fish.
  flasher(dt, lure, echoes) {
    this.acc = (this.acc ?? 0) + dt; if (this.acc < 0.066) return; this.acc = 0; this.fitted();
    const { g } = this, c = this.trace, w = c.width, R = w / 2, ring = R * 0.72, wide = R * 0.27, span = Math.PI * 1.86, top = -Math.PI / 2 + 0.2, a = ft => top + clamp(ft / (lure.bottom * 1.07)) * span, ft = lure.bottom * 1.07 / span;
    const arc = (from, to, color, width = wide, r = ring) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.arc(R, R, r, from, to); g.stroke(); };
    g.clearRect(0, 0, w, w); g.fillStyle = '#0d1826'; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill(); arc(top, top + span, 'rgba(226,240,250,.08)');
    const step = lure.bottom > 45 ? 20 : lure.bottom > 14 ? 5 : 2; for (let f = step; f < lure.bottom - step * 0.3; f += step) arc(a(f) - 0.012, a(f) + 0.012, 'rgba(226,240,250,.4)', R * 0.07, R * 0.95);
    arc(top - 0.05, top + 0.03, 'rgba(226,240,250,.8)');
    for (const e of [...echoes].sort((p, q) => p.power - q.power)) { const k = clamp(e.power * (0.88 + Math.random() * 0.24)), half = Math.max(0.035, (0.12 + k * 0.32) / ft / 1.4); arc(a(e.depth) - half, a(e.depth) + half, k > 0.6 ? '#ff5a3c' : k > 0.28 ? '#ffd23f' : '#4fb7e0', wide * (0.45 + 0.55 * k)); if (e.big) arc(a(e.depth) - half, a(e.depth) + half, '#fff', R * 0.05, ring + wide * 0.62); }
    arc(a(lure.bottom), a(lure.bottom * 1.07), '#a8794b');
    const l = a(lure.depth), x = Math.cos(l), y = Math.sin(l); arc(l - 0.022, l + 0.022, '#fff', wide * 1.1);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(R + x * R * 0.85, R + y * R * 0.85); for (const s of [-1, 1]) g.lineTo(R + x * R - s * y * R * 0.09, R + y * R + s * x * R * 0.09); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#f2f7fb'; g.font = `750 ${R * 0.46}px "National Park",sans-serif`; g.fillText(lure.depth.toFixed(lure.depth < 9.95 ? 1 : 0), R, R * 1.06); g.fillStyle = '#c3d3e0'; g.font = `600 ${R * 0.2}px "National Park",sans-serif`; g.fillText(`of ${lure.bottom} ft`, R, R * 1.32);
  }
  // Lures and the second rod, picked while the line is up.
  tackle(ids, lure, tip, bait, pick) {
    const box = $('lures'); if (box.dataset.ids !== ids.join()) { box.dataset.ids = ids.join(); box.replaceChildren(); box.classList.toggle('many', ids.length > 6); for (const id of ids) { const L = LURES[id]; const b = document.createElement('button'); b.dataset.lure = id; b.setAttribute('aria-label', L.name); b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${L.icon}</svg>`; b.addEventListener('click', () => { b.blur(); pick(id); }); box.append(b); } }
    const L = LURES[lure], own = !L.takes.includes(tip) || tip === L.own; for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.lure === lure);
    $('t-name').textContent = rigName(lure, tip); $('t-hint').textContent = own ? L.hint : BAITS[tip].hint; $('t-bait').textContent = `Second rod: ${bait === 'off' ? 'put away' : BAITS[bait].word}`;
  }
  // The bait box. `rods` are the rigs you can bait: { id, name, list, none, on }.
  baits(rods, cur, turn, pick) {
    const seg = $('k-rod'), R = rods.find(r => r.id === cur); seg.hidden = rods.length < 2; seg.replaceChildren(...rods.map(r => { const b = document.createElement('button'); b.textContent = r.name; b.setAttribute('aria-pressed', r.id === cur); b.addEventListener('click', () => turn(r.id)); return b; }));
    $('k-say').textContent = R.list.length ? R.say : 'This lure swims bare. Pick another lure to use bait'; $('k-list').replaceChildren(...(R.list.length ? [...(R.none ? [null] : []), ...R.list] : []).map(id => {
      const B = BAITS[id], b = document.createElement('button'); b.dataset.bait = id ?? ''; b.setAttribute('aria-pressed', (R.on ?? null) === id); b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${B?.icon ?? '<path d="M12 12L28 28M28 12L12 28" stroke="#8ea3b5" stroke-width="3" stroke-linecap="round"/>'}</svg><span><b>${B?.name ?? R.none}</b>${B ? `<small>${B.hint}</small>` : ''}</span>`; b.addEventListener('click', () => pick(id)); return b; }));
  }
  // Last nine seconds of the lure's travel, so the player can see their own cadence.
  depth(dt, lure) {
    this.acc = (this.acc ?? 0) + dt; if (this.acc < 0.066) return; this.acc = 0; this.fitted(); this.hist.push(lure.depth); if (this.hist.length > 135) this.hist.shift();
    const { g } = this, c = this.trace, w = c.width, h = c.height, d = w / (c.clientWidth || w), y = v => (0.05 + 0.86 * v / lure.bottom) * h, n = this.hist.length;
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(214,190,150,.34)'; g.fillRect(0, y(lure.bottom), w, h); g.fillStyle = 'rgba(226,240,250,.75)'; g.fillRect(0, y(0) - 2 * d, w, 2 * d);
    g.strokeStyle = 'rgba(226,240,250,.16)'; g.lineWidth = d; const mark = lure.bottom > 40 ? 20 : 6; for (let f = mark; f < lure.bottom; f += mark) { g.beginPath(); g.moveTo(0, y(f)); g.lineTo(w, y(f)); g.stroke(); }
    g.beginPath(); this.hist.forEach((v, i) => { const x = (135 - n + i) / 135 * (w - 9 * d); i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); }); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6 * d; g.stroke();
    g.fillStyle = '#ff6a2b'; g.beginPath(); g.arc(w - 7 * d, y(lure.depth), 4.5 * d, 0, 7); g.fill();
  }
  // `test` is what the line can take right now, so the whole bar moves with it. The mark is where the
  // drag lets go. A thumb on the spool pushes the mark along. `hand` is true for a tip-up, which has no reel.
  tension(dt, F, drag, reel, hand) {
    const pc = v => Math.min(100, v / F.test * 100), put = (e, k, v) => { if (e.dataset[k] !== v) e.dataset[k] = v; }, box = $('tens'); $('tfill').style.width = pc(F.tension) + '%'; $('tdrag').style.left = `min(${pc(F.held)}%, 100% - 9px)`;
    // Bad news shows at once. Anything else stays long enough to read.
    const c = F.call(reel), z = CALLS[c].z; this.callT = (this.callT ?? 0) - dt; if (c !== this.call && (z === 'hot' || z === 'turn' || this.callT <= 0)) { this.call = c; this.callT = 0.45; }
    const now = CALLS[this.call]; put(box, 'z', now.z); this.text('tword', this.call === 'taking' ? `Taking line, ${Math.max(1, Math.round(F.took))} ft` : hand && now.hand || now.say);
    // The thumb button asks for you when a run starts, and its ring fills as the fish gives in.
    const b = $('b-out'), run = F.state === 'run' && F.heft > 0 && !F.diving && !F.result; put(b, 'run', run ? F.thumb ? 'on' : 'ask' : F.open ? 'won' : ''); const k = F.open ? 1 : Math.round(F.turn * 50) / 50; if (this.ring !== k) { this.ring = k; $('turn').style.setProperty('--k', k); }
    const fit = F.fit(drag); put($('dragbox'), 'fit', fit); this.text('dragw', FITS[fit]); this.text('dragv', `${drag} lb`);
  }
  catch(f, R) {
    $('c-name').textContent = SPECIES[f.species].name; $('c-len').textContent = inches(f.length); $('c-wt').textContent = pounds(f.weight);
    $('c-tag').textContent = R.ranks?.length ? title(R.ranks[0].lake, R.ranks[0].step, R.ranks[0].id) : R.up ? `New rank: ${R.after.name}` : R.first ? 'Your first one' : R.stars === 5 ? 'Trophy fish' : R.best ? 'Personal best' : R.fresh ? 'New size' : ''; $('c-tag').hidden = !$('c-tag').textContent;
    $('c-stars').firstChild.textContent = '★'.repeat(R.stars) + '☆'.repeat(5 - R.stars); $('c-stars').lastChild.textContent = CLASSES[R.stars - 1]; $('c-than').textContent = R.streak || `Bigger than ${Math.round(biggerThan(f.usual, f.length) * 100)}% of ${SPECIES[f.species].name.toLowerCase()} here`;
    $('c-pts').replaceChildren(...[...R.rows, ['Points', R.total]].flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = `+${b}`; return [t, d]; }));
    this.rank('c', R.after);
  }
  // Whether the law lets you keep this one.
  law(j) { $('c-law').textContent = j.why; $('c-law').className = j.ok ? '' : 'back'; $('c-keep').hidden = !j.ok; $('c-go').textContent = j.act === 'turnin' ? 'Turn it in' : 'Let it go'; }
  rank(p, k, points) { $(p + '-rank').textContent = k.name; $(p + '-next').textContent = k.next ? (points != null ? `${points} of ${k.next} points` : '') : 'Top rank'; $(p + '-bar').style.width = `${Math.max(2, k.k * 100)}%`; }
  // Fish pictures are slow to paint, so they fill in one at a time after the page is up.
  // The queue drops pictures that have left the page, so it must not run until this one is on it.
  thumb(id, known) {
    const cv = document.createElement('canvas'), key = id + known, done = this.thumbs[key]; cv.width = 440; cv.height = 150;
    if (done) cv.getContext('2d').drawImage(done, 0, 0); else { this.todo.push({ cv, id, known, key }); queueMicrotask(() => this.paintNext()); } return cv;
  }
  paintNext() {
    if (this.painting || !this.awake) return; this.todo = this.todo.filter(j => j.cv.isConnected); const j = this.todo.shift(), id = !j && this.soon.find(s => !painted(s)); if (!j && !id) return; this.painting = true;
    // With no picture waiting, paint the fish that live here, so the first bite does not hitch.
    if (id) return setTimeout(() => { fishCanvas(id); this.painting = false; this.paintNext(); }, 250);
    requestAnimationFrame(() => setTimeout(() => {
      this.painting = false; let c = this.thumbs[j.key];
      if (!c) { c = this.thumbs[j.key] = document.createElement('canvas'); c.width = 440; c.height = 150; const g = c.getContext('2d'), f = j.known ? fishCanvas(j.id) : fishOutline(j.id); if (SPECIES[j.id].deep) g.drawImage(f, 70, 0, 300, 150); else g.drawImage(f, 0, 85, 1024, 349, 0, 0, 440, 150); if (!j.known) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(190,212,228,.38)'; g.fillRect(0, 0, 440, 150); } }
      j.cv.getContext('2d').drawImage(c, 0, 0); this.paintNext();
    }));
  }
  paintSoon(id) { if (this.soon[0] !== id) this.soon = [id, ...this.soon.filter(s => s !== id)]; this.paintNext(); }
  wake() { this.awake = true; this.paintNext(); }
  score(store) { document.querySelectorAll('.got').forEach(e => (e.textContent = `${collected(store.journal)} of ${TOTAL}`)); this.rank('j', rank(store.points), store.points); $('j-rank').textContent = `You are a ${rank(store.points).name}`; }
  // The best lure you have for a fish, and a better one if there is one to get
  lureFor(store, id) { const mine = favorite(id, ownLures(store)), top = favorite(id, Object.keys(LURES)), name = k => LURES[k].name.toLowerCase(); return `Best lure${mine === top ? '' : ' you have'}: ${name(mine)}${mine === top ? '' : `. It likes the ${name(top)} more. See Gear`}`; }
  journal(store) {
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    // How to work the lure for it. This shows before you catch one too, because that is when it helps.
    const how = sp => { const p = el('p', 'how'), M = MOVES[sp.move]; p.append(el('b', '', `Jigging: ${M.name.toLowerCase()}. `), M.how); return p; };
    this.score(store);
    $('pages').replaceChildren(...Object.entries(SPECIES).map(([id, sp]) => {
      const e = store.journal[id], li = el('li'); li.tabIndex = 0; li.append(this.thumb(id, !!e), el('h3', '', e ? sp.name : 'Not caught yet'));
      const row = el('div', 'sizes'), marks = classMarks(id); CLASSES.forEach((c, i) => { const s = el('span', e?.sizes[i] ? 'on' : ''); s.append(el('b', '', e?.sizes[i] ? '★' : '☆'), el('i', '', e ? (i ? `${Math.ceil(marks[i])}″` : c) : '')); s.title = c; row.append(s); }); li.append(row);
      if (e) {
        const r = bestOf(store, id); if (r) li.append(el('p', 'ranked', `${title(r.lake, r.step)}${r.lakes > 1 ? `, and ranked on ${r.lakes - 1} more ${r.lakes > 2 ? 'lakes' : 'lake'}` : ''}`));
        const b = e.best, sp0 = spotOf(b.lake, b.spot); li.append(el('p', '', `Best: ${inches(b.length)}, ${pounds(b.weight)}`), el('p', 'dim', [sp0 && `${LAKES[b.lake ?? 'lotw'].name}, ${sp0.name}, ${b.down} ft down`, b.time && TIMES[b.time].label.toLowerCase(), WEATHER[b.air]?.label.toLowerCase(), b.ice && `${b.ice}″ ice`, b.on2 ?? (LURES[b.lure] && rigName(b.lure, b.tip).toLowerCase())].filter(Boolean).join(', ')), ...(b.on ? [el('p', 'dim', `Caught ${new Date(b.on).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`)] : []), el('p', 'dim', `${e.count} caught${e.shallow != null ? ` in ${e.shallow === e.deep ? e.deep : `${e.shallow} to ${e.deep}`} ft of water` : ''}. ${sp.note}`), el('p', 'dim', this.lureFor(store, id)), how(sp));
      } else li.append(el('p', 'dim', sp.clue), how(sp));
      return li;
    }));
  }
  who(box, ids, journal) { box.replaceChildren(...ids.map(id => { const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = journal[id] ? shortName(id) : '?'; f.append(this.thumb(id, !!journal[id]), c); return f; })); }
  // The state, with a pin on every lake. Tap a pin to read about the lake.
  map(cur, journal, pick) {
    const lake = this.lakeOf?.(cur) ?? LAKES[cur], pins = $('pins');
    // The pins by Duluth crowd each other. A tap goes to the closest name under the finger.
    const nearest = e => { if (!e.detail) return null; const mid = b => { const r = b.getBoundingClientRect(); return Math.abs(e.clientY - (r.top + r.bottom) / 2); }; return [...pins.children].filter(b => { const r = b.getBoundingClientRect(); return e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top && e.clientY <= r.bottom; }).sort((a, b) => mid(a) - mid(b))[0]?.dataset.lake; };
    if (!$('mn').firstElementChild) $('mn').innerHTML = MAP_SVG;
    if (!pins.children.length) for (const l of Object.values(LAKES)) { const b = document.createElement('button'), [x, y] = spotOnMap(l.at); b.dataset.lake = l.id; b.className = l.label; b.style.left = x + '%'; b.style.top = y + '%'; b.setAttribute('aria-label', l.name); b.append(document.createElement('i'), l.short ?? l.name.replace(/^Lake (?!of)| Lake$/g, '')); b.addEventListener('click', e => pick(nearest(e) ?? l.id)); pins.append(b); }
    for (const b of pins.children) b.setAttribute('aria-pressed', b.dataset.lake === cur);
    // Every lake has a true chart, in the same frame as the state.
    const chart = chartOf(lake), see = $('l-see'), show = on => { $('chart').hidden = !on; $('mn').hidden = pins.hidden = on; see.textContent = on ? 'See the state' : 'See the lake'; }; $('chart').innerHTML = chart; show(false); see.onclick = () => show($('chart').hidden);
    const S = lake.spots; $('l-name').textContent = lake.name; $('l-about').textContent = lake.about; $('l-law').textContent = headline(cur, this.when?.(), S); $('l-facts').textContent = `${S.length > 1 ? `${S[0].depth} to ` : ''}${S.at(-1).depth} feet deep. Ice runs ${Math.min(...S.map(s => s.ice[0]))} to ${Math.max(...S.map(s => s.ice[1]))} inches. The fish house is ${lake.house.is}.${this.water?.kept(cur) ? ' You let big fish go here, and it shows.' : ''}`;
    const kinds = Object.keys(lake.fish), more = kinds.length - 9; this.who($('l-who'), kinds.slice(0, more > 1 ? 9 : 10), journal); if (more > 1) { const m = document.createElement('figure'); m.className = 'more'; m.textContent = `${more} more`; $('l-who').append(m); }
  }
  // The lake in cross-section. Tap a spot to see its depth, ice and fish.
  spots(box, lake, cur, time, air, journal, pick) {
    const had = box.contains(document.activeElement) ? document.activeElement.dataset.spot : null, S = lake.spots, n = S.length, H = 100, y = d => 13 + d / (S.at(-1).depth * 1.11) * 80;
    const pts = S.map((s, i) => [(i + 0.5) / n * 100, y(s.depth)]), all = [[0, y(S[0].depth * 0.45)], ...pts, [100, y(S.at(-1).depth * 0.92)]];
    let d = `M0 ${all[0][1]}`; for (let i = 1; i < all.length; i++) { const [x0, y0] = all[i - 1], [x1, y1] = all[i], m = (x0 + x1) / 2; d += ` C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; }
    const sp = S.find(s => s.id === cur), odds = population(sp, time, air), sum = Object.values(odds).reduce((a, b) => a + b, 0), here = Object.keys(odds).filter(k => odds[k] / sum > 0.07).sort((a, b) => odds[b] - odds[a]);
    box.innerHTML = `<div class="cut"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#123a52" opacity=".82"/><path d="${d} L100 100 L0 100Z" fill="#6f5d45"/><path d="${d}" fill="none" stroke="#b39a72" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M0 0H100V7 Q50 9.5 0 12Z" fill="#dfeaf3"/></svg></div><p></p><div class="who"></div>`;
    S.forEach((s, i) => { const b = document.createElement('button'), a = document.createElement('span'), c = document.createElement('b'); b.dataset.spot = s.id; b.setAttribute('aria-pressed', s.id === cur); a.textContent = s.name; c.textContent = `${s.depth} ft`; c.style.top = `min(max(calc(${pts[i][1]}% + .3em), calc(13% + 2.7em)), calc(100% - 1.4em))`; b.append(a, c); b.addEventListener('click', () => pick(s.id)); box.firstChild.append(b); if (had === s.id) b.focus(); });
    box.children[1].textContent = `${sp.depth} feet, ${sp.ground}. Ice runs ${sp.ice[0]} to ${sp.ice[1]} inches.${this.water?.tired(lake.id, sp.id) ? ' Fished hard lately. Give it a trip or two.' : ''}${this.water?.thief(lake.id, sp.id) ?? ''}`;
    this.who(box.lastChild, here.slice(0, 4), journal);
  }
}
