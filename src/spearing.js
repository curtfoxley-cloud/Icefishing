import { Spearing, charge, isOpen, NEED, settleUp, wonOn } from './sim/spear.js';
import { hasPainted } from './sim/reward.js';
import { DarkHouse } from './world/darkhouse.js';
import { fishCanvas } from './world/fish.js';
import { DAY, DECOYS, FINE, HOUSE, PTS, SPEAR, SPOT, TUG } from './data/spear.js';
import { TRIPS } from './data/survival.js';
import { HARDNESS } from './data/hardness.js';
import { isShut } from './data/limits.js';
import { LAKES } from './data/lakes.js';
import { reading } from './data/weather.js';
import { MONTHS, monthOf } from './data/months.js';
import { SPECIES } from './data/species.js';
import { climb, title } from './ranks.js';
import { CLASSES, rank, record } from './progress.js';
import { settle } from './goals.js';
import { keepFish, keptToday, setOut } from './keep.js';
import { write } from './log.js';
import { save } from './save.js';
import { inches, pounds } from './size.js';
import { clamp } from './sim/rng.js';
import { book, payBack } from './event/book.js';
import { btn, h, head, row } from './event/screens.js';

// Playing a morning of pike spearing: the dark house on Mille Lacs that you win in Survival.
// Mixed into Game. The rules are in sim/spear.js, the numbers in data/spear.js and the picture in world/darkhouse.js.
const $ = id => document.getElementById(id), usd = n => `$${n.toLocaleString('en-US')}`, L = LAKES[HOUSE], BASE = L.spots.find(s => s.id === SPOT), LESSON = { normal: 'Pike give you time, and a speared one stays on', old: 'Pike scare easily. When a speared one thrashes, stop pulling, or it tears loose', uffda: 'Few pike come by. They scare easily, and they tear loose if you pull while they thrash' };
const clockAt = S => { const m = DAY.from * 60 + (1 - S.left / S.length) * (DAY.to - DAY.from) * 60, q = Math.floor(m / 60); return `${q > 12 ? q - 12 : q}:${String(Math.floor(m % 60)).padStart(2, '0')} ${q < 12 ? 'AM' : 'PM'}`; };

export const Dark = {
  spearOpen() { return OPEN_SPEAR || isOpen(this.store); },
  // The painted decoy is a prize, so it is not in the box until you win it
  decoys() { return Object.fromEntries(Object.entries(DECOYS).filter(([, d]) => !d.prize || OPEN_SPEAR || hasPainted(this.store))); },
  decoyNow() { const d = this.store.spear.decoy; return d in this.decoys() ? d : 'perch'; },
  // The page you start from. Until it is won, it says how to win it
  ev_spear() {
    const s = this.store, V = s.spear, won = wonOn(s), when = MONTHS[monthOf(s)].when, close = btn('Close', () => this.close());
    if (!this.spearOpen()) return [head('Pike spearing', 'A dark house on Wahkon Bay'), h('p', null, `Sit in the dark over a big hole. Call a pike in with a carved decoy, judge its size, and throw. Win a Survival day on ${NEED === 2 ? 'two' : NEED} lakes, and the dark house is yours.`),
      h('ul.wins', null, Object.keys(TRIPS).map(id => h('li', null, h('b', null, `${won.includes(id) ? '★' : '☆'} ${LAKES[id].name}`), won.includes(id) ? h('span', null, 'Won') : btn('Go there', () => { this.setLake(id); this.evOpen('surv'); })))), row(close)];
    const S = new Spearing({ kept: keptToday(s), when }), shut = isShut(HOUSE, 'pike', when) || when[0] === 3, cash = book(s).cash;
    const about = h('p.dim', { role: 'status' }, DECOYS[this.decoyNow()].about), hard = h('p.dim', { role: 'status' }, LESSON[this.set.difficulty]), pick = (label, list, cur, on) => h('.seg', { role: 'group', 'aria-label': label }, Object.entries(list).map(([id, d]) => h('button', { 'aria-pressed': id === cur, on: e => { for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', b === e.currentTarget); on(id); this.audio.tick(0.1); } }, d.name)));
    const no = V.owe ? `You owe the warden ${usd(V.owe)}, and the warden has your spear. You have ${usd(cash)} in the bank.` : shut ? 'The spearing season ended on the last day of February. Pick another month on the main menu.' : !S.room ? 'You have your limit of pike for today. Start a new day on the main menu.' : '';
    return [head('Pike spearing', 'Wahkon Bay, Mille Lacs. The water is 10 feet deep'), no && h('p.warn', null, no),
      h('.picks', null, h('div', null, h('h3', null, 'How hard'), pick('How hard', HARDNESS, this.set.difficulty, id => { this.setHard(id); hard.textContent = LESSON[id]; }), hard), h('div', null, h('h3', null, 'Decoy'), pick('Decoy', this.decoys(), this.decoyNow(), id => { V.decoy = id; about.textContent = DECOYS[id].about; save(s); }), about)),
      h('ol', null, h('li', null, h('b', null, 'Work the decoy. '), this.input.device === 'touch' ? 'Slide your thumb on it and it swims that way. Tap to tug.' : this.input.device === 'pad' ? 'The right stick swims it. X tugs it.' : 'W, A, S and D swim it. Space tugs it.'), h('li', null, h('b', null, 'Then go easy. '), 'Hard work calls pike from far off. Small tugs hold one that is close.'), h('li', null, h('b', null, 'Judge its size. '), `The decoy is 10 inches. A pike longer than three decoys is over the limit.`), h('li', null, h('b', null, 'Ease the spear over. '), 'Fast hands scare fish. Aim just behind the head, then throw.')),
      h('p', null, `You can’t put a speared pike back. One over ${SPEAR.max} inches costs you ${usd(FINE.steps[0])} out of the bank. The next costs ${usd(FINE.steps[1])}, then ${usd(FINE.steps[2])}, and a muskie costs double. You have ${usd(cash)}.`),
      
      V.n ? h('p.dim', null, `${V.kept} pike speared in ${V.n} morning${V.n === 1 ? '' : 's'}, and ${V.passed} good call${V.passed === 1 ? '' : 's'}.${V.best ? ` Your longest is ${inches(V.best[0])}.` : ''}`) : null,
      row(close, V.owe ? Object.assign(btn(cash ? `Pay ${usd(Math.min(cash, V.owe))}` : 'No money to pay it', () => { payBack(book(s)); settleUp(s, book(s)); save(s); this.purse(); this.evOpen('spear'); }, 'main'), { disabled: !cash }) : Object.assign(btn('Start spearing', () => this.startSpear(), 'main'), { disabled: !!no }))];
  },
  async startSpear() {
    if (this.entering || !this.spearOpen()) return; this.close(); payBack(book(this.store)); $('menu').hidden = true; const f = $('fade'), tick = () => new Promise(r => setTimeout(r, 40)); f.classList.add('on'); this.ui.say('Letting your eyes get used to the dark', 30); this.entering = true; await new Promise(r => setTimeout(r, 340));
    for (const id of ['pike', 'perch', 'walleye', 'muskie']) { fishCanvas(id); await tick(); }
    const W = this.world, H = this.darkroom ??= new DarkHouse(W.r, BASE.depth, W.plain); H.fit(); await tick(); await H.prime(['pike', 'perch', 'walleye', 'muskie']);
    const s = this.store, D = this.dark = new Spearing({ decoy: this.decoyNow(), depth: BASE.depth, hole: H.hole, eye: H.eye, hard: this.set.difficulty, kept: keptToday(s), when: MONTHS[monthOf(s)].when }); s.spear.n++; this.darkAt = { aim: { ...D.aim }, taps: new Set(), drag: null, pad: null, taught: s.spear.knows || !this.set.tips ? { near: 1, size: 1 } : {}, weight: 0, earned: 0, lost: 0 };
    document.body.dataset.ev = 'spear'; this.wireSpear(); this.audio.setInside({ air: { walls: 0.25, fire: 'wood', creaks: true } }); this.pail = []; this.count = 0; W.room = H; H.update(0.01, D); W.render(); save(s); this.ui.show('hud', true); this.go('spear'); this.drawSpear(); this.entering = false; this.ui.hush(); f.classList.remove('on'); this.spearSay(this.input.device === 'touch' ? 'Slide your thumb on the decoy pad to call a pike' : this.input.device === 'pad' ? 'Right stick swims the decoy. Call a pike in' : 'W, A, S and D swim the decoy. Call a pike in', 7);
  },
  // Back to the lake. The time, the spot and the view were never changed, so only the room and the sound go back
  endSpear() { if (!this.dark) return; this.dark = this.darkAt = null; this.world.room = null; this.world.dirty = true; delete document.body.dataset.ev; this.audio.setInside(this.mode === 'house' && this.world.shanty); save(this.store); },

  // ---- hands ----
  // The mouse is the spear. A finger pushes it from anywhere, so it never hides the fish, and a tap sends it there.
  wireSpear() {
    if (this.spearWired) return; this.spearWired = true; const V = $('view'), live = () => this.dark && this.state === 'spear' && !this.paused && !this.sheet && !this.entering, H = () => this.darkroom, fit = a => this.dark.fit(a); this.fitAim = fit;
    V.addEventListener('pointerdown', e => { if (!live()) return; const A = this.darkAt; if (e.pointerType === 'mouse') { if (e.button === 0) { A.press = true; A.taps.add('throw'); } else if (e.button === 2) A.taps.add('tug'); return; } if (A.drag) return; H().steady(); const p = H().toScreen(this.dark.aim.x, 0, this.dark.aim.z); A.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: p.x, ay: p.y, far: 0, t: e.timeStamp }; });
    V.addEventListener('pointermove', e => { if (!live()) return; const A = this.darkAt, q = A.drag; if (e.pointerType === 'mouse') { this.input.set('keys'); A.aim = fit(H().toWater(e.clientX, e.clientY)); return; } if (q?.id !== e.pointerId) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; q.far += Math.hypot(dx, dy); A.aim = fit(H().toWater(q.ax + dx * 1.15, q.ay + dy * 1.15)); const p = H().toScreen(A.aim.x, 0, A.aim.z); q.ax = p.x; q.ay = p.y; });
    for (const n of ['pointerup', 'pointercancel']) V.addEventListener(n, e => { const A = this.darkAt; if (!A) return; if (e.pointerType === 'mouse') { A.press = false; return; } const q = A.drag; if (q?.id !== e.pointerId) return; if (live() && n === 'pointerup' && q.far < 10 && e.timeStamp - q.t < 350) A.aim = fit(H().toWater(e.clientX, e.clientY)); A.drag = null; });
    // The decoy pad. The tug goes out the moment you touch it, and a slide swims the decoy the way your thumb goes.
    const P = $('sp-pad'), knob = $('sp-knob'), at = e => { const b = P.getBoundingClientRect(), R = b.width / 2, x = (e.clientX - this.darkAt.pad.x) / (R * 0.75), z = (e.clientY - this.darkAt.pad.y) / (R * 0.75), n = Math.max(1, Math.hypot(x, z)); Object.assign(this.darkAt.pad, { sx: x / n, sz: z / n }); knob.style.transform = `translate(${x / n * R * 0.55}px,${z / n * R * 0.55}px)`; };
    const off = e => { if (this.darkAt?.pad && (!e || this.darkAt.pad.id === e.pointerId)) this.darkAt.pad = null; P.classList.remove('on'); knob.style.transform = ''; }; this.dropPad = off;
    P.addEventListener('pointerdown', e => { e.preventDefault(); this.input.set(e.pointerType === 'mouse' ? 'keys' : 'touch'); if (!live() || this.darkAt.pad) return; try { P.setPointerCapture(e.pointerId); } catch { /* gone already */ } this.darkAt.pad = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: 0, sz: 0 }; this.darkAt.taps.add('tug'); P.classList.add('on'); });
    P.addEventListener('pointermove', e => { if (this.darkAt?.pad?.id === e.pointerId) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(n, off); P.addEventListener('contextmenu', e => e.preventDefault());
    for (const [id, n] of [['sp-up', 'spUp'], ['sp-down', 'spDown'], ['sp-act', 'spAct']]) this.input.bind($(id), n);
  },
  hands(dt, hits) {
    const A = this.darkAt, I = this.input, K = I.keys, g = I.gp, keys = I.device === 'keys', ax = i => { const v = g?.axes[i] ?? 0; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; }, b = i => (g?.buttons[i]?.value ?? 0) > 0.5, H = this.held2 ??= {}, edge = i => { const on = b(i), was = H[i]; H[i] = on; return on && !was; };
    const rt = edge(7); if (g && (ax(0) || ax(1))) { const k = 3.6 * dt; A.aim = this.fitAim({ x: A.aim.x + ax(0) * Math.abs(ax(0)) * k, z: A.aim.z + ax(1) * Math.abs(ax(1)) * k }); }
    let x = A.pad?.sx ?? 0, z = A.pad?.sz ?? 0; if (Math.hypot(x, z) < 0.18) x = z = 0; if (g) { x += ax(2); z += ax(3); } if (keys) { x += (K.right ? 1 : 0) - (K.left ? 1 : 0); z += (K.down ? 1 : 0) - (K.up ? 1 : 0); } const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
    const T = A.taps, inp = { aim: A.aim, swim: n ? { x, z } : null, work: T.has('tug') || hits.has('reel') || (keys && hits.has('act')), throw: T.has('throw') || hits.has('spAct') || hits.has('out') && keys || rt || !keys && hits.has('act'), pull: !!(A.press || I.held.spAct || K.out || b(0) || b(7)), depth: (I.held.spUp || K.looser || b(4) || b(12) ? 1 : 0) - (I.held.spDown || K.tighter || b(5) || b(13) ? 1 : 0) }; T.clear(); return inp;
  },

  // Smooth while you aim, work the decoy or haul, or a fish is close. Calm while you watch an empty hole.
  spearBusy() { const S = this.dark, A = this.darkAt; return !this.world.phone || !S || S.mode !== 'watch' || !!(A?.drag || A?.pad || A?.press) || S.fish.some(f => !['pass', 'leave'].includes(f.state)); },

  // ---- the morning ----
  // A line on the screen. A more important one is not talked over
  spearSay(text, secs = 3.5, weight = 1, sub = '') { const A = this.darkAt; if (this.dark.mode === 'haul' && this.dark.spear?.hit) return; if (this.ui.sayT > 0 && weight < A.weight) return; A.weight = weight; this.ui.say(text, secs, '', sub); },
  lesson(id, text, secs, sub) { const A = this.darkAt; if (A.taught[id]) return; A.taught[id] = 1; this.spearSay(text, secs, 2, sub); return true; },
  tickSpear(dt, inp) {
    const S = this.dark, H = this.darkroom, A = this.darkAt; this.audio.update('morning', this.world.clock += dt); this.ui.update(dt); if (H.fit()) A.aim = this.fitAim(A.aim); S.hole = H.hole; S.eye = H.eye; S.hard = this.set.difficulty;
    if (A.later && (A.later.t -= dt) <= 0) { const go = A.later.go; A.later = null; go(); }
    for (const e of S.step(dt, this.hands(dt, inp.hits))) this[`sp_${e.type}`]?.(e); if (!this.dark) return; H.update(dt, S); this.drawSpear();
  },
  sp_work() { this.audio.hiss({ f: 620, f2: 300, q: 0.9, dur: 0.11, gain: 0.16, attack: 0.004 }); this.audio.tone({ f: 190, f2: 120, dur: 0.05, gain: 0.09 }); this.input.buzz(14, 0.35, this.set.haptics); },
  sp_look({ fish: f }) {
    if (f.kind === 'pike') { if (this.lesson('near', 'Go easy now', 3.5, 'Small tugs hold it. Hard work scares it')) this.darkAt.later = { t: 3.8, go: () => this.dark.mode === 'watch' && this.dark.fish.includes(f) && this.lesson('size', 'Is it shorter than three decoys?', 6, 'If it is, aim behind its head and throw') }; } else if (f.kind === 'walleye') this.lesson('eye', 'That is a walleye', 4, 'You can only spear pike'); else if (f.kind === 'muskie') this.lesson('ski', 'Look close', 5, 'Light sides with dark bars mean a muskie');
  },
  sp_bump() { this.audio.thump(0.4); this.input.buzz(40, 0.6, this.set.haptics); this.lesson('bump', 'It hit the decoy', 3, 'It will stop for a second'); },
  sp_spook() { this.spearSay('It bolted', 3.5, 3, this.dark.decoy.life > TUG.hard ? 'You worked the decoy too hard' : 'You moved the spear too fast'); this.input.buzz(20, 0.3, this.set.haptics); },
  sp_gone({ fish: f, how, good }) {
    if (good) { this.store.spear.passed++; this.store.points += PTS.pass; this.darkAt.earned += PTS.pass; } if (how !== 'leave' || this.dark.mode !== 'watch') return; const n = Math.round(f.length); this.spearSay(good ? `Good call. That ${f.kind} was ${n} inches` : `That pike was ${n} inches`, 3.8, 2, good ? `+${PTS.pass} points` : 'You could have kept it');
  },
  sp_throw() { const a = this.dark.aim; this.darkroom.splash(a.x, a.z, 0.8); this.audio.skim(); this.audio.hiss({ f: 900, f2: 240, q: 0.7, dur: 0.5, gain: 0.2, at: 0.05 }); this.input.buzz(25, 0.6, this.set.haptics); },
  sp_hit({ fish: f, clean }) { const S = this.dark, H = this.darkroom, p = S.sight(f.y, S.spear.aim); H.puff(p, 26, 2, 1.2); H.puff(f, 14, 1, 1); this.audio.thump(0.7); this.audio.flop(0.4); this.input.buzz([60, 40, 120], 1, this.set.haptics); this.ui.hush(); },
  // It thrashes only while you pull. The words are at the top, because your thumb covers the button
  sp_thrash() { this.audio.flop(0.5); this.input.buzz([50, 30, 50], 1, this.set.haptics); this.ui.hush(); },
  sp_calm() { this.audio.tick(0.3); this.input.buzz(18, 0.4, this.set.haptics); },
  sp_tore() { this.audio.snap(); this.input.buzz(80, 0.7, this.set.haptics); this.spearSay('It tore loose', 3.5, 5, 'Let go as soon as it thrashes'); },
  sp_tail() { this.audio.flop(0.3); },
  sp_miss({ at, near, fish: f }) { this.darkroom.puff(at, 34, 0, 1.6); this.audio.thump(0.3); near === 'tail' ? this.spearSay('It slid off the tail', 3, 4, 'Aim closer to the head') : f?.state === 'bolt' ? this.spearSay('Missed', 3, 4, 'It was gone before the spear got there') : this.spearSay(near ? 'Close' : 'Missed', 3, 4, near ? 'Put the ring right on its back' : 'The spear is on the bottom'); },
  sp_ready() { const a = this.dark.aim; this.darkroom.splash(a.x, a.z, 0.35); this.audio.splash(0.35); },
  sp_over({ why }) { this.spearDone(why); },
  sp_land({ catch: c }) {
    const s = this.store, E = book(s), a = this.dark.aim, f = { species: c.species, length: c.length, weight: c.weight, usual: { median: 27, spread: 0.2 } }, now = { day: s.keep.day.n, month: monthOf(s) }; this.darkroom.splash(a.x, a.z, 1); this.audio.landed(c.ok); this.input.buzz(60, 0.8, this.set.haptics); this.dropPad(); this.ui.hush();
    const line = write(s, now, f, { lake: HOUSE, spot: SPOT, time: 'morning', says: reading('morning', this.airNow, this.warmth), down: Math.round(c.down), act: c.ok ? 'keep' : 'turnin', why: c.why.split('. ')[0] });
    if (c.ok) {
      const R = c.R = record(s, f, { time: 'morning', air: this.airNow, lake: HOUSE, spot: SPOT, depth: BASE.depth, down: Math.round(c.down), on: Date.now(), on2: 'the spear' }, false, c.clean && ['Hit behind the head', PTS.clean]); R.ranks = climb(s, HOUSE, f.species, this.set.difficulty); setOut(s, HOUSE); this.pail.push(keepFish(s, HOUSE, SPOT, f)); line.fate = 'kept';
      const won = settle(s, this.trip); for (const g of won) { R.total += g.pts; R.rows.push([`Challenge: ${g.name}`, g.pts]); } const up = rank(s.points); R.up ||= up.n > R.after.n; R.after = up; this.darkAt.earned += R.total; s.spear.kept++; if (c.length > (s.spear.best?.[0] ?? 0)) s.spear.best = [c.length, c.weight];
    } else { c.paid = charge(s, E, c.fine).paid; c.bank = E.cash; this.darkAt.lost += c.fine; this.purse(); }
    s.spear.knows = true; save(s); this.drawSpear(); this.evOpen('spearcatch');
  },
  // The bank could not cover it, so the warden keeps the spear and the morning is over
  get spearShut() { const S = this.dark; return this.store.spear.owe ? 'broke' : !S.room ? 'limit' : S.fines.length >= SPEAR.strikes ? 'fined' : S.left <= 0 ? 'time' : null; },
  ev_spearcatch() {
    const S = this.dark, c = S.card, cv = h('canvas.fish', { width: 1024, height: 300 }), R = c.R, line = (a, b) => h('tr', null, h('th', null, a), h('td', null, b)); cv.getContext('2d').drawImage(fishCanvas(c.species), 0, 106, 1024, 300, 0, 0, 1024, 300);
    return [head(SPECIES[c.species].name, c.ok ? `Pike ${S.kept.length} of the morning. You may keep ${S.room} more today` : `Fine ${S.fines.length} of ${SPEAR.strikes}`), cv, h('p.rank1', null, h('b', null, inches(c.length)), ` ${pounds(c.weight)}`, R && h('span', null, ` ${'★'.repeat(R.stars)}${'☆'.repeat(5 - R.stars)} ${CLASSES[R.stars - 1]}`)), c.ok ? null : h('p.warn', null, `${c.why}.`),
      h('table', null, R ? [...R.rows.map(([a, b]) => line(a, `+${b}`)), line('Points', `+${R.total}`), ...R.ranks.map(q => line('New rank', title(q.lake, q.step, q.id))), R.up && line('New rank', R.after.name)].filter(Boolean) : [line('The fine', usd(c.fine)), line('Paid from the bank', usd(c.paid)), line('Left in the bank', usd(c.bank)), this.store.spear.owe > 0 && line('Still owed', usd(this.store.spear.owe))].filter(Boolean)),
      this.store.spear.owe > 0 ? h('p', null, 'The warden keeps your spear until you pay the rest.') : null, row(btn(this.spearShut ? 'Finish the morning' : 'Back to the hole', () => this.close(), 'main'))];
  },
  spearNext() { const S = this.dark; if (!S) return; const why = this.spearShut; S.carryOn(); if (why) return this.spearDone(why); this.darkAt.aim = { ...S.aim }; this.darkAt.taps.clear(); this.darkAt.press = false; this.drawSpear(); },
  spearDone(why) { const S = this.dark; S.mode = 'over'; this.spearEnd = why; this.ui.hush(); this.dropPad(); save(this.store); this.go('results'); this.evOpen('speardone'); },
  ev_speardone() {
    const S = this.dark, A = this.darkAt, why = this.spearEnd, n = S.kept.length, line = (a, b) => h('tr', null, h('th', null, a), h('td', null, b));
    return [head({ limit: 'That is your limit', fined: 'The warden sends you home', broke: 'The warden took your spear', time: 'Noon. Time to pack up' }[why], n ? `${n} pike on the ice. The longest was ${inches(Math.max(...S.kept.map(c => c.length)))}` : 'No pike today'),
      why === 'fined' ? h('p', null, 'Three fines in one morning. Let the long ones swim.') : why === 'broke' ? h('p', null, `You still owe ${usd(this.store.spear.owe)}. Sell some fish at the fry, then pay it on the Pike spearing page.`) : null,
      h('table', null, line('Pike kept', String(n)), line('Good calls', String(S.passed)), line('Throws', String(S.throws)), line('Points', String(A.earned)), A.lost ? line('Fines', `−${usd(A.lost)}`) : null), h('p.dim', null, n ? 'The pike are in your pail. They sell at the fish fry when you head home.' : 'Small tugs hold a pike. Hard work scares it.'), row(btn('Main menu', () => this.close(), 'main'))];
  },
  // What to do with a speared fish. It sits on the far edge of the hole, clear of the fish and of both thumbs. Green
  // shows how far up the fish is. Red means let go, and white shows how much hold is left
  cueAt(haul, wild) {
    const S = this.dark, C = $('sp-cue'); C.hidden = !haul; if (!haul) return; C.classList.toggle('wild', wild); this.ui.text('sp-cue-t', wild ? 'Let go' : 'Pull'); $('sp-cue-b').style.width = `${(clamp(wild ? 1 - S.spear.tear : S.pull) * 100).toFixed(0)}%`;
  },
  // The words and the ring on the screen
  drawSpear() {
    const S = this.dark, H = this.darkroom, T = this.ui, haul = S.mode === 'haul' && S.spear?.hit, wild = !!(haul && S.spear.wild), eased = wild && S.spear.slack > 0, near = S.fish.some(f => f.kind !== 'perch' && ['look', 'think'].includes(f.state)), D = S.decoy; T.text('sp-kept', String(S.kept.length)); T.text('sp-room', S.room ? `${S.room} more today` : 'That is your limit'); T.text('sp-time', clockAt(S)); T.text('sp-bank', `${usd(book(this.store).cash)} in the bank`); T.text('sp-act-l', haul ? 'Pull' : 'Throw'); $('sp-act').classList.toggle('off', !(S.mode === 'watch' || haul)); this.cueAt(haul, wild && !eased);
    // What the decoy is doing right now. With nothing close, more work calls more pike. With a fish close, the green part holds it.
    const W = $('sp-work'), dull = D.life < TUG.quiet, over = near && D.life > TUG.hard; W.classList.toggle('near', near); W.style.visibility = S.mode === 'watch' ? '' : 'hidden'; W.classList.toggle('bad', dull && near || over); $('sp-pin').style.left = `${(clamp(D.life) * 100).toFixed(1)}%`; T.text('sp-work-t', dull ? 'Too still' : over ? 'Scaring it' : near ? 'Holding it' : 'Calling pike'); H.steady(); const p = H.toScreen(S.aim.x, 0, S.aim.z), r = $('sp-ring'); r.style.transform = `translate(${p.x}px,${p.y}px)`; r.hidden = S.mode !== 'watch'; r.classList.toggle('loud', S.hand > SPEAR.quiet * 1.4 && S.fish.some(f => f.kind !== 'perch' && Math.hypot(f.x, f.z) < 5));
  }
};
