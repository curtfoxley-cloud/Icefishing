import { CHAT, HOLES, PERCH, SCHOOL, SHOUTS, SKIES, STRAYS, lake } from '../data/perch.js';
import { FishSim } from '../sim/fishSim.js';
import { Runner } from '../sim/flags.js';
import { Lure } from '../sim/lure.js';
import { Schools } from '../sim/schools.js';
import { clamp, makeRng } from '../sim/rng.js';
import { makeBay } from '../world/perchbay.js';
import { save } from '../save.js';
import { book, tidyPerch } from './book.js';
import { closed, finishPerch, nextYear, perchDay, weighPail } from './perchbook.js';
import { ruleFor } from '../data/limits.js';
import { SPECIES } from '../data/species.js';
import { btn, h, head, row } from './screens.js';

// Playing the Perch Power Hour: ten minutes, ten holes, and schools that will not hold still.
// Mixed into Game. It shares the walking and the pages with the Extravaganza, and the
// fishing with every lake.
const $ = id => document.getElementById(id), span = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`, plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`, PACE = 0.78, limit = () => ruleFor(lake().id, 'perch').n;

export const PerchDay = {
  // The years you went, newest first
  perchYears(past) { return h('table', null, [...past].reverse().slice(0, 8).map(y => h('tr', null, h('th', null, String(y.year)), h('td', null, `${y.kept} perch, ${plural(y.jumbo, 'jumbo')}${y.patch ? '. Patch' : ''}`), h('td', null, `${y.lb.toFixed(1)} lb`)))); },
  ev_perch() {
    const E = book(this.store), y = nextYear(E), past = E.perch ?? [], best = [...past].sort((a, b) => b.lb - a.lb)[0], n = past.filter(p => p.patch).length;
    return [head('Perch Power Hour', 'Ravens Point, Lake Winnibigoshish'), h('p', null, h('b', null, `March ${perchDay(y)}, ${y}. `), `The ice goes out soon, and the jumbo perch are schooled up. Bring the kids. It is free.`),
      h('ol', null, h('li', null, `You have ${PERCH.minutes} minutes and ten holes. The holes are drilled.`), h('li', null, 'The schools move about once a minute. When your screen goes blank, get up and walk.'), h('li', null, 'Kids on their feet mean fish.'), h('li', null, `Keep up to ${limit()} perch. A jumbo is ${PERCH.jumbo} inches or more. ${PERCH.good} in the pail is a good day.`), h('li', null, `${Object.keys(lake().fish).filter(closed).map(id => SPECIES[id].name).join(', ').replace(/, (?=[^,]*$)/, ' and ')} are closed in late March. They go back.`)),
      best ? h('p.dim', null, `Your best pail: ${best.lb.toFixed(1)} lb, with ${plural(best.jumbo, 'jumbo')}. ${plural(n, 'good day')} so far.`) : null, past.length ? this.perchYears(past) : null,
      row(btn('Walk out', () => this.startPerch(), 'main'), btn('Close', () => this.close()))];
  },
  async startPerch() {
    const E = book(this.store), year = nextYear(E), rng = makeRng((Math.imul(year, 2654435761) ^ E.salt) >>> 0); this.close(); $('menu').hidden = true; const f = $('fade'); f.classList.add('on'); this.ui.say('Driving up to Winnie', 30); this.entering = true; const tick = () => new Promise(r => setTimeout(r, 60)); await new Promise(r => setTimeout(r, 340));
    this.cameFrom = { lake: this.lake, spot: this.spot, time: this.time, air: this.air, mode: this.mode }; const L = lake(), base = L.spots.find(s => s.id === 'ravens') ?? L.spots[1], holes = HOLES.map(h => ({ ...h })), P = this.perch = { E, year, rng, holes, left: PERCH.minutes * 60, hole: holes[0], landed: 0, base, ice: rng.int(20, 27), sky: rng.chance(0.65) ? 'clear' : 'overcast', calls: [], said: 0 };
    P.schools = new Schools({ holes, rng, count: PERCH.schools, stay: PERCH.stay, swim: PERCH.swim }); P.schools.list[0].at = holes[0]; if (P.schools.list[1].at === holes[0]) P.schools.list[1].at = holes[3];
    document.body.dataset.ev = 'perch'; document.body.classList.add('onehole'); this.mode = 'jig'; document.body.dataset.mode = 'jig'; this.goInside(false); this.flags = null; this.cup = null; this.count = 0; this.pail = []; this.time = 'day'; document.body.dataset.time = 'day';
    this.lake = { ...L, look: { ...L.look, ...base.scene, spot: base.id, houses: 'none', road: false, bare: 0.75, sun: base.sun ?? L.look.sun } }; this.spot = this.perchSpot(P.hole); await tick();
    this.world.openSite(this.lake, null, makeBay({ holes, seed: year, phone: this.world.phone }), base.view); await tick(); this.world.openYard(false); this.aurora = false; this.setAir(P.sky); for (const e of document.querySelectorAll('[data-air]')) e.textContent = SKIES[P.sky]; this.audio.loons = false;
    const G = this.world.ground; G.setIce(this.iceIn = P.ice); G.setDrilled(true); G.setSlush(0.9); G.setFloat(0); this.dressUp(); this.run = new Runner(); this.dropping = false; this.depthMemo = null; this.fight = null; this.world.setFish(null); this.clearTwo(); this.setLure(this.store.lure); this.ui.hist.length = 0; this.ui.show('hud', true); this.ui.text('count', '0 landed'); $('ev-m').hidden = true; for (const s of P.schools.list) this.world.site.fish(s.at, true);
    this.sitPerch(P.hole); await this.world.warm(); this.world.prime(); this.entering = false; this.ui.hush(); f.classList.remove('on'); this.ui.say('Perch Power Hour', 5, 'big', `Ten minutes. There is a school under you right now`); this.hudPerch(true);
  },
  perchSpot(h) { const b = this.perch.base; return { ...b, depth: h.depth, fish: STRAYS, open: 1, loons: false }; },
  sitPerch(h) {
    const P = this.perch; P.hole = h; P.sat = 0; P.blank = 0; this.spot = this.perchSpot(h); this.world.atHole(h, true); this.world.faceHole(); $('mark').hidden = true; this.lure = new Lure(h.depth, this.lure.kit); this.depthMemo = null; this.ui.hist.length = 0;
    this.sim = new FishSim({ zone: this.spot, time: 'day', rng: this.rng, difficulty: this.hardness(), air: this.air }); P.under = null; this.tideOf(); this.go('ready');
  },
  // Match the water under you to the schools.
  tideOf() {
    const P = this.perch, s = this.sim, here = !!P.schools.under(P.hole); if (here === P.under) return; P.under = here; s.richAt = null; s.zone.fish = here ? SCHOOL : STRAYS; s.pace = here ? PERCH.pace : PERCH.idle;
    if (here) s.spawnAt = Math.min(s.spawnAt, 1.5); else { s.spawnAt = Math.max(s.spawnAt, 6); for (const f of s.fish) if (f.state === 'roam') s.leave(f, 30); }
  },
  endPerch() {
    if (!this.perch) return; this.perch = null; delete document.body.dataset.ev; document.body.classList.remove('onehole'); this.pills({}); $('mark').hidden = true; this.world.closeSite(); this.world.scenery.near.visible = true; const o = this.cameFrom; this.lake = o.lake; this.spot = o.spot; this.world.setLake(o.lake); this.world.setSpot(o.spot); this.pail = []; this.setMode(o.mode); this.setTime(o.time); this.setSpot(o.spot.id); this.cameFrom = null; save(this.store);
  },
  tickPerch(dt) {
    const P = this.perch; if (!P || this.entering || this.state === 'results') return; const busy = ['fight', 'land', 'catch'].includes(this.state), W = this.world.site;
    if (this.state !== 'catch') { P.left -= dt; P.schools.update(dt); }
    for (const e of P.schools.drain()) { W.fish(e.hole, e.type === 'came'); if (e.type === 'came' && e.hole !== P.hole) P.calls.push({ hole: e.hole, at: P.left - this.rng.range(...PERCH.shout) }); }
    this.tideOf(); if (!P.under) this.sim.dry = 0;                // no lucky fish where the school is not
    if (P.calls[0] && P.left < P.calls[0].at && !busy) { const { hole } = P.calls.shift(); if (P.schools.under(hole) && hole !== P.hole) { P.call = hole; const a = this.where(), d = Math.round(Math.hypot(hole.x - a.x, hole.z - a.z) * 3.28 / 10) * 10; this.audio.cheer?.(0.12); W.cheer = 0.35; if (!this.sim.striker) this.ui.say(`“${SHOUTS[P.said++ % SHOUTS.length]}”`, 3.4, '', `Hole ${hole.n}, ${d} feet off`); } }
    if (['fish', 'ready'].includes(this.state)) { P.blank = P.under || this.sim.striker ? 0 : P.blank + dt; if (P.blank > 7 && !P.told) { P.told = true; this.ui.say('Your screen went blank', 5, '', 'The school moved. Get up and find it'); } }
    if (P.left < 60 && !P.last) { P.last = true; if (!busy) this.ui.say('One minute left', 4, 'big'); } if (P.left <= 0 && !busy && !(this.fading > 0)) return this.fade(() => this.donePerch()); this.hudPerch();
  },
  hudPerch(now) {
    if (!now && this.world.clock < (this.hudAt ?? 0)) return; this.hudAt = this.world.clock + 0.25; const P = this.perch, T = this.ui, r = weighPail(this.pail); T.text('ev-t', span(Math.max(0, Math.ceil(P.left)))); T.text('ev-l', 'left'); $('evh').classList.toggle('late', P.left < 60); T.text('ev-b', `${r.kept} of ${limit()} perch`); T.text('ev-f', r.kept ? `${plural(r.jumbo, 'jumbo')}, ${r.lb.toFixed(1)} lb` : '');
  },
  getUpPerch() { if (this.fading > 0) return; this.fade(() => { this.dropping = false; this.sim.fish = []; this.sim.striker = null; this.run.vx = this.run.vz = 0; this.run.x = 0.6; this.run.z = 0.9; this.world.faceHole(); this.go('stroll'); }); },
  strollPerch(dt, inp, act, g) {
    const P = this.perch, R = this.run, W = this.world, push = Math.max(inp.act && this.input.device !== 'pad' ? 1 : 0, inp.fwd) * clamp(this.t * 3); if (R.update(dt, W.look.x, push, false, PACE)) { this.audio.crunch(0, 0.16); this.input.buzz(8, 0.1, this.set.haptics); } W.site.block(R); const a = this.where();
    if (this.t > 1) this.tip('walk', this.input.device === 'touch' ? 'Hold Walk, and drag to turn' : this.input.device === 'pad' ? 'Left stick to walk and turn' : 'Hold W to walk. A and D turn', 5);
    Object.assign(g, { player: R, far: true, running: true, stride: R.stride, speed: R.speed }); const d = h => Math.hypot(h.x - a.x, h.z + 0.6 - a.z), near = P.holes.reduce((b, h) => (d(h) < d(b) ? h : b)), call = P.call && P.schools.under(P.call) ? P.call : null; this.point(call && this.set.difficulty === 'normal' && d(call) > 2.4 ? { x: call.x, z: call.z + 0.6, label: `Hole ${call.n}` } : null);
    const L = {}, who = d(near) >= 2.4 && R.speed < 2.5 && W.site.near(a.x, a.z); if (d(near) < 2.4) L[1] = [`Fish hole ${near.n}`, () => this.fade(() => this.sitPerch(near))]; else if (who) L[1] = ['Say hello', () => { const [t, w] = CHAT[this.rng.int(0, CHAT.length - 1)]; this.ui.say(`“${t}”`, 4, '', w); }]; this.pills(L); if (act && this.input.device === 'pad' && L[1]) L[1][1]();
  },
  donePerch() {
    const P = this.perch, r = weighPail(this.pail); P.result = { ...r, ...finishPerch(P.E, P.year, r) }; save(this.store); this.dropping = false; this.pills({}); $('mark').hidden = true; $('card').hidden = true; this.world.site.cheer = 0.5; this.go('results'); this.evOpen('perchdone');
  },
  ev_perchdone(E) {
    const P = this.perch, r = P.result, others = tidyPerch(E.perch).slice(0, -1).reverse().slice(0, 5), say = r.kept >= limit() ? 'A full limit. That is a fish fry' : r.good ? 'A good day' : r.kept ? 'Supper for two' : 'A nice walk, anyway';
    return [head(say, `March ${perchDay(P.year)}, ${P.year}, on Lake Winnie`), h('p.rank1', null, h('b', null, String(r.kept)), ` perch in the pail, ${r.lb.toFixed(1)} lb`), h('p', null, r.kept ? `${plural(r.jumbo, 'jumbo')}. The longest was ${r.best.toFixed(1)} inches.` : 'The kids shared their cocoa with you.'),
      h('ul.news', null, r.record && h('li', null, h('b', null, 'Your best pail yet')), r.good && h('li', null, h('b', null, `${P.year} perch patch. `), 'You find it on the Perch Power Hour page'), r.gear && h('li', null, h('b', null, 'Perch pail. '), 'Green and gold. Pick it under Gear')),
      others.length ? this.perchYears(others.reverse()) : null, btn('Head home', () => this.close(), 'main')].filter(Boolean);
  }
};
