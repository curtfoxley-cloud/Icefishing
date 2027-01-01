import { wonOn } from '../sim/spear.js';
import { ANTHEM, GEAR, KIT, FORMATS, PA, RAFFLE, RULES, RUN, SLOTS, VENDORS } from '../data/event.js';
import { LAKES } from '../data/lakes.js';
import { WEATHER } from '../data/weather.js';
import { SPECIES } from '../data/species.js';
import { Lure } from '../sim/lure.js';
import { FishSim } from '../sim/fishSim.js';
import { Runner } from '../sim/flags.js';
import { clamp, makeRng } from '../sim/rng.js';
import { PLACES, LOT, CANNON, wayTo } from '../world/site.js';
import { save } from '../save.js';
import { pounds } from '../ui.js';
import { book, finish, worn } from './book.js';
import { airAt, biteAt, clock, edition, ordinal, Pace } from './calendar.js';
import { Contest, PLAYER, Rules, hundredths } from './contest.js';
import { Holes } from './holes.js';
import { Screens } from './screens.js';

// Playing the Extravaganza: walk in, sit down, fish, and run your fish to the scale. Mixed
// into Game. The jigging, the fight and the landing are the ones used on every lake.
const $ = id => document.getElementById(id), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), feet = m => `${Math.round(m * 3.28 / 10) * 10 || Math.round(m * 3.28)} ft`;
const lower = id => SPECIES[id].name.toLowerCase(), PACE = 0.78, WALK = 4.5, span = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;        // share of a run, and metres a second
export const BAY = 'Hole-in-the-Day Bay';
const TALK = {
  any: ['You betcha it’s cold. That’s how you know it’s fishing', 'My hole’s the bad one. It’s always the bad one', 'Uff da. My coffee froze', 'Been coming since the first one', 'If you see my brother-in-law, I’m not here', 'Good luck to ya. Not too much, though', 'Ope, just gonna sneak my line past ya', 'We drove four hours for this. Not too bad'],
  family: ['The kids named every perch', 'Grandma’s out-fishing all of us', 'One mitten each. That’s the deal now'], hunter: ['I need one good one. Just one', 'Big fish come late. Watch', 'I’m not nervous. You’re nervous'], oldtimer: ['Hold it still, then hold it stiller', 'I’ve got long johns older than you', 'Won a tackle box in ’98. Still brag about it'], local: ['Watch the last half hour', 'I fish this bay every week. Doesn’t help'], weekend: ['Is this thing supposed to wiggle?', 'I came for the brats, honestly']
};

export const ShowUp = {
  ...Screens,
  dressUp() { const E = this.store.event, on = s => GEAR[worn(E, s, this.lake.id)]; this.world.dress(Object.fromEntries(Object.keys(SLOTS).map(s => [s, on(s).color])), on('rod').trim); this.world.sew(wonOn(this.store)); },
  // ---- arriving and leaving ----
  // o: { kind: 'contest' | 'run' | 'watch' | 'practice', hole, holes, kit }
  async startShow(o) {
    const E = book(this.store), y = this.year ?? edition(E.year, E.salt), H = this.holes ?? new Holes(y), run = o.kind === 'run', busy = o.kind === 'practice' ? 0.12 : 1;
    this.close(); $('menu').hidden = true; const f = $('fade'); f.classList.add('on'); this.ui.say(o.kind === 'practice' ? 'Friday. Driving out to the bay' : 'Taking the shuttle to the bay', 30); this.entering = true; const tick = () => new Promise(r => setTimeout(r, 60)); await new Promise(r => setTimeout(r, 340));
    this.cameFrom = { lake: this.lake, spot: this.spot, time: this.time, air: this.air, mode: this.mode }; const C = this.contest ?? new Contest({ year: y, holes: H, level: E.set.level, run }); await tick();
    const time = new Pace(FORMATS[E.set.length].minutes, RULES.line[run ? 'run' : 'casual']), S = this.show = { ...o, E, y, H, C, run, two: o.holes === 2, kit: new Set(o.kit ?? KIT.filter(k => k.on).map(k => k.id)), pail: null, porters: [], clock: time, get rate() { return time.rate(C.t); }, pa: 6, raffle: 0, warm: 1, lures: RUN.lures, bait: RUN.bait, cool: RUN.cool / time.secs('fishing'), money: RUN.money, boost: 0, landed: 0, seen: new Set(), told: new Set(), called: {}, wear: new Set(), inside: o.kind === 'watch' || o.kind === 'practice', hole: o.hole ?? H.free(2)[0], ahead: 0, rng: makeRng() };
    this.year = this.holes = this.contest = null; document.body.dataset.ev = o.kind; document.body.classList.toggle('onehole', !S.two); this.mode = 'jig'; document.body.dataset.mode = 'jig'; this.pickView(); this.goInside(false); this.flags = null; this.cup = null; this.count = 0; this.pailKept = this.pail; this.pail = [];
    this.lake = { ...LAKES.gull, id: 'gull', look: { ...LAKES.gull.look, houses: 'none', road: false } }; this.spot = H.spot(S.hole); this.time = 'day'; document.body.dataset.time = 'day';
    this.world.openSite(this.lake, { holes: H, people: C.people, year: y, busy }); await tick(); const W = this.world.site; W.share = this.crowdShare(); this.world.atHole(S.hole, o.kind !== 'watch'); this.world.openYard(false); this.aurora = false; this.setAir(y.air); this.audio.loons = this.audio.wet = false; this.audio.fair?.(true);
    const G = this.world.ground; G.setIce(this.iceIn = y.ice); G.setDrilled(true); G.setSlush(0.8); G.setFloat(1); this.dressUp(); this.paintBoard(); this.run = new Runner(); this.scoops = 0; this.dropping = false; this.depthMemo = null; this.fight = null; this.world.setFish(null); this.lure = new Lure(this.spot.depth, this.lure.kit); this.clearTwo(); this.setLure(this.store.lure); this.ui.hist.length = 0;
    this.sim = new FishSim({ zone: this.spot, time: 'day', rng: this.rng, difficulty: this.hardness(), air: this.air });
    if (o.kind === 'practice') { S.cleared = true; W.arrive(1e9); W.cheer = 0; } else { const from = o.kind === 'watch' ? 690 : E.set.full || run ? RULES.open : RULES.ceremony; C.to(from); W.arrive(from); this.setAir(airAt(y, from)); }
    this.ui.show('hud', true); this.ui.text('count', '0 landed'); this.world.faceHole();
    if (o.kind === 'practice') { G.setFloat(0); this.layTwo(); this.go('ready'); } else if (o.kind === 'watch') this.standAt(0, 30, 0); else if (E.set.full || run) this.standAt(LOT.x, LOT.z, 0); else { S.inside = S.cleared = true; G.setFloat(0); this.layTwo(); this.go('ready'); }
    await this.world.warm(); this.world.prime(); this.entering = false; this.ui.hush(); f.classList.remove('on');
    if (o.kind === 'practice') this.ui.say(`Hole ${S.hole.n}. Practice as long as you like`, 5, '', 'No clock, no scale and no crowd until tomorrow'); else if (this.state === 'stroll') this.ui.say(o.kind === 'watch' ? 'Welcome to the bay' : 'Good morning from Gull Lake', 5, '', o.kind === 'watch' ? 'Look around. Follow the board. Try a brat' : 'Walk to the gate to check in');
    this.drawHud(true);
  },
  crowdShare() { const c = this.store.event?.set.crowd ?? 'auto'; return c === 'small' ? 0.3 : c === 'full' ? 1 : this.world.tired ? 0.25 : this.world.phone ? 0.6 : 1; },
  hardness() { return this.show?.run && this.set.difficulty === 'normal' ? 'hard' : this.set.difficulty; },
  // Take the site down and put the ordinary lake back.
  endShow() {
    const S = this.show; if (!S) return; this.unweighed(S, 'You left early'); if (S.run && !S.done && S.C.t >= RULES.start) { finish(S.E, { year: S.y.year, run: true, rank: null, of: S.C.board.rows.length, landed: S.landed, weighed: 0 }); S.E.year++; }
    this.show = null; this.pickView(); delete document.body.dataset.ev; document.body.classList.remove('onehole'); this.pills({}); $('mark').hidden = $('toss').hidden = true; $('pa').classList.remove('in'); this.world.closeSite(); this.world.scenery.near.visible = true; this.audio.fair?.(false); this.audio.hushVoice(); this.audio.hushFair(false); delete this.audio.clips?.anthem; const h = this.cameFrom; this.lake = h.lake; this.spot = h.spot; this.world.setLake(h.lake); this.pail = [];
    this.setMode(h.mode); this.setTime(h.time); this.setSpot(h.spot.id); this.cameFrom = null; save(this.store);
  },
  // ---- the clock ----
  tickShow(dt, inp, g) {
    const S = this.show; if (!S || this.entering) return; const C = S.C, W = this.world.site, was = C.t;
    if (S.boost > 0) S.boost -= dt; if (this.sim) this.sim.wake = Math.max(1, 1 / S.clock.k), this.sim.pace = (S.two && this.store.bait !== 'off' ? 1 : 1.3) * (S.boost > 0 ? 1.3 : 1) * (S.kind === 'practice' ? 1 : biteAt(C.t) * S.clock.k ** -0.5);        // a shorter day fishes a little faster
    if (S.kind !== 'practice') {
      const sky = airAt(S.y, C.t); if (sky !== this.air && !['ceremony', 'fight', 'land', 'catch'].includes(this.state)) { this.setAir(sky, true); this.ui.say(WEATHER[sky].say, 5, '', WEATHER[sky].tip); }
      if (!['catch', 'weigh', 'ceremony', 'awards', 'results', 'land'].includes(this.state)) C.to(C.t + dt * S.rate); W.arrive(C.t);
      if (was < RULES.ceremony && C.t >= RULES.ceremony || (C.t >= RULES.ceremony && !S.opened && this.state !== 'ceremony')) { C.t = RULES.ceremony; if (!this.fading) this.fade(() => this.startCeremony()); return; }
      for (const [k, t] of [['late', 885], ['five', 895], ['one', 899], ['line', S.C.line - 5]]) if (C.t >= t && !S.told.has(k)) { S.told.add(k); if (C.t > t + 4 || k === 'line' && t <= RULES.end) continue; this.announce(PA[k], true); W.cheer = Math.max(W.cheer, k === 'late' ? 0.2 : 0.4); } if (C.t >= RAFFLE.draw && !S.drawn) this.drawRaffle();
      if (C.t >= RULES.end && !S.shut) this.lastCannon(); this.runIn(); this.hearNews(); this.tickPorters();
      if (C.closed && S.shut && !S.done && !['fight', 'land', 'catch', 'weigh'].includes(this.state) && !this.fading) { S.done = true; this.fade(() => this.showResults()); return; }
      this.tickPA(dt); if (S.run) this.tickWarm(dt);
    }
    if (S.pail && this.state !== 'weigh') { const p = S.pail, before = p.life; p.life -= dt / RULES.alive[S.run ? 'run' : 'casual']; if (before > 0.35 && p.life <= 0.35) this.ui.say('Your fish is getting tired. Hurry', 3); if (p.life <= 0) { S.pail = null; p.line.fate = 'died'; save(this.store); } if (before > 0 && p.life <= 0) this.ui.say('Your fish died in the pail', 4, 'big', 'A dead fish can’t be weighed. You may keep fishing'); }
    if (S.kind !== 'practice' && ['stroll', 'toss'].includes(this.state)) g.tote = { ticket: S.kind === 'watch' ? { head: 'GUEST', n: S.y.year, sub: 'Welcome', foot: 'LOOK AROUND', color: '#4a7d5a' } : S.inside ? this.ticket() : null, fish: S.pail ? clamp(S.pail.life) : null };
    this.audio.fairAt?.(this.where(), C.live); this.drawHud();
  },
  ticket() { const S = this.show; return { n: S.hole.n, sub: S.two ? 'and its twin' : S.hole.section.name, foot: S.run ? 'THE RUN' : `${S.y.nth} ANNUAL`, color: S.hole.section.color }; },
  where() { const b = this.world.base, r = this.state === 'stroll' || this.state === 'toss' ? this.run : { x: 0, z: 0 }; return { x: r.x + b.x, z: r.z + b.z }; },
  // Watch the board for things worth saying out loud.
  hearNews() {
    const S = this.show, C = S.C, near = this.state === 'stroll' && Math.hypot(this.where().x - PLACES.scale.x, this.where().z - PLACES.scale.z) < 11; let big = null;
    for (const n of C.drain()) { if (n.row.who === PLAYER) continue; if (n.type === 'lead') big = n; if (n.type === 'weigh' && near && !big && !(S.hush > this.world.clock)) { S.hush = this.world.clock + 5; this.tell(`${C.name(n.row.who)}. ${SPECIES[n.row.species].name}, ${n.row.w.toFixed(2)} lb. ${ordinal(n.rank)} place`); this.world.site.cheer = n.rank <= 10 ? 0.6 : 0.15; if (n.rank <= 10) this.audio.cheer?.(0.4); } }
    if (big && C.t > RULES.start + 10 && big.row.w > 1) { this.tell(`New leader! ${C.name(big.row.who)}, with a ${big.row.w.toFixed(2)} lb ${lower(big.row.species)}`); this.world.site.cheer = 0.5; this.audio.cheer?.(0.35); }
    if (C.board.weighed !== S.painted && this.world.clock > (S.paintAt ?? 0)) { S.painted = C.board.weighed; S.paintAt = this.world.clock + 4; this.paintBoard(); }
  },
  // People run their fish in, a minute before the scale reads it.
  runIn() { const S = this.show, Q = S.C.queue, at = this.where(); while (S.ahead < Q.length && Q[S.ahead].t < S.C.t + 0.6) { const h = S.C.byId.get(Q[S.ahead++].who).hole; if (Math.hypot(h.x - at.x, h.z - at.z) < 60 && Q[S.ahead - 1].t > S.C.t) this.world.site.runner(h); } },
  tell(text) { this.ui.text('pa-t', text); $('pa').classList.add('in'); this.paOff = 5.5; },
  announce([id, text], loud) { this.tell(text); if (loud && this.state !== 'fight') this.input.buzz(40, 0.4, this.set.haptics); },
  tickPA(dt) {
    const S = this.show, t = S.C.t; if (this.paOff > 0 && (this.paOff -= dt) <= 0) $('pa').classList.remove('in');
    if (this.state === 'stroll') for (const v of VENDORS) { const p = PLACES[v.id], a = this.where(); if (Math.hypot(p.x - a.x, p.z - a.z) < 7 && !(S.called[v.id] > this.world.clock) && !(this.paOff > 0)) { S.called[v.id] = this.world.clock + 45; this.tell(`“${v.call}”`); } }
    if ((S.pa -= dt) > 0 || this.paOff > 0 || ['ceremony', 'weigh', 'awards', 'results', 'fight'].includes(this.state) || t >= 885) return; const list = t < RULES.ceremony ? PA.morning : t < RULES.end ? PA.contest : null; S.pa = this.rng.range(28, 55); if (!list) return;
    const left = list.filter(l => !S.seen.has(l[0])); if (left.length) { const l = left[this.rng.int(0, left.length - 1)]; S.seen.add(l[0]); this.announce(l); }
  },
  drawRaffle() { const S = this.show; S.drawn = true; if (S.kind === 'watch' && !S.raffle) return; const hit = Array.from({ length: S.raffle }).some(() => this.rng.chance(RAFFLE.odds)); if (hit) { S.won = S.y.raffle; S.E.raffles.push({ year: S.y.year, name: S.y.raffle }); this.ui.say('Your raffle number came up!', 5, 'big', `You won ${S.y.raffle}`); this.world.site.cheer = 0.6; } else this.tell(S.raffle ? 'The raffle is drawn. Not your number this year' : 'The raffle is drawn. Check your tickets'); },
  // Cold hands, for the Run only.
  tickWarm(dt) {
    const S = this.show, a = this.where(), fire = Math.hypot(a.x, a.z - 3.4) < 3.4, was = S.warm; const chill = S.cool * (S.kit.has('chair') && this.state !== 'stroll' ? 0.75 : 1) * (S.wear.has('hat') ? 0.75 : 1) * (S.kit.has('heater') && this.state !== 'stroll' ? 0.3 : 1);
    S.warm = clamp(S.warm + (fire ? dt / 14 : -dt * chill)); if (was >= 0.45 && S.warm < 0.45) this.ui.say('Your hands are getting stiff', 4, '', 'Eat, drink, or stand by the fire at Center Ice'); if (was >= 0.15 && S.warm < 0.15) this.ui.say('You can’t feel your fingers', 4, 'big', 'Get warm before you hook a big one');
  },
  chill() { return this.surv ? clamp((0.5 - this.surv.warm) * 2) : this.show?.run ? clamp((0.5 - this.show.warm) * 2) : 0; },
  // ---- on foot ----
  standAt(x, z, yaw) { const b = this.world.base, L = this.world; this.run.x = x - b.x; this.run.z = z - b.z; this.run.vx = this.run.vz = 0; this.run.speed = 0; if (yaw != null) { L.look.x = L.aim.x = yaw; L.look.y = L.aim.y = 0; } this.go('stroll'); },
  goal() {
    const S = this.show; if (S.goal && Math.hypot(S.goal.x - this.where().x, S.goal.z - this.where().z) < 3) S.goal = null;
    if (S.pail) return S.pail.life > 0 ? { ...PLACES.scale, label: 'Scale' } : null; if (!S.inside) return { ...PLACES.gate, label: 'Gate' }; if (S.goal) return S.goal; if (S.kind === 'watch' || S.C.t >= RULES.end) return null; return { x: S.hole.x, z: S.hole.z + 0.6, label: `Hole ${S.hole.n}` };
  },
  point(q) {
    const el = $('mark'), a = this.where(); if (!q) return void (el.hidden = true); const d = Math.hypot(q.x - a.x, q.z - a.z), w = this.world.clock < (this.wayAt ?? 0) && this.way ? this.way : this.perch ? q : wayTo(a, q), dx = w.x - a.x, dz = w.z - a.z; if (d < 2.2) return void (el.hidden = true); if (w !== this.way) { this.way = w; this.wayAt = this.world.clock + 0.2; }
    const off = wrap(Math.atan2(-dx, -dz) - this.world.look.x), half = this.world.halfWidth(), side = Math.abs(off) > half * 0.9, x = clamp(0.5 - 0.5 * Math.tan(clamp(off, -1.4, 1.4)) / Math.tan(half), 0.1, 0.9); el.hidden = false; el.style.left = (side ? (off > 0 ? 12 : 88) : x * 100) + '%'; this.ui.text('mark', side ? (off > 0 ? `‹ ${q.label}` : `${q.label} ›`) : `${q.label}, ${feet(d)}`);
  },
  on_stroll(dt, inp, act, g) {
    if (this.perch) return this.strollPerch(dt, inp, act, g);
    const R = this.run, W = this.world, S = this.show, push = Math.max(inp.act && this.input.device !== 'pad' ? 1 : 0, inp.fwd) * clamp(this.t * 3);
    if (R.update(dt, W.look.x, push, false, PACE)) { this.audio.crunch(0, 0.16); this.input.buzz(8, 0.1, this.set.haptics); } W.site.block(R); const a = this.where();
    if (!S.inside && a.z < 126.4) { R.z = 126.4 - W.base.z; if (!this.knows('gate')) { this.learn('gate'); this.ui.say('Check in at the gate first', 3); } }
    if (this.t > 4 && !S.walked) { S.walked = true; if (push < 0.1) this.tip('walk', this.input.device === 'touch' ? 'Hold Walk, and drag to turn' : this.input.device === 'pad' ? 'Left stick to walk and turn' : 'Hold W to walk. A and D turn', 6); }
    Object.assign(g, { player: R, far: true, running: true, stride: R.stride, speed: R.speed }); this.point(this.goal());
    // What can you do right here?
    const P = {}, mine = S.kind !== 'watch' && S.inside && Math.hypot(a.x - S.hole.x, a.z - S.hole.z) < 2.6; let at = null, bd = 3.1; for (const [id, p] of Object.entries(PLACES)) { const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; at = id; } }
    if (S.pail && at === 'scale') P[1] = ['Weigh it in', () => this.startWeigh()]; else if (at === 'gate' && !S.inside) P[1] = ['Check in', () => this.checkGate()]; else if (mine && !(S.pail?.life > 0)) P[1] = [S.C.t >= RULES.end ? null : 'Sit down', () => this.sitDown()];
    else if (S.pail?.life > 0) { /* nothing else until the fish is in */ } else if (at && at !== 'gate') P[1] = [PLACES[at].act, () => this.visit(at)]; else { const who = R.speed < 2.5 && W.site.seats.find(p => p.who && !p.away && p.rank <= W.site.share && Math.abs(p.x - a.x) < 1.9 && Math.abs(p.z - a.z) < 1.9); if (who) P[1] = ['Say hello', () => this.chat(who)]; }
    if (S.kind === 'watch') P[2] = [S.C.t < RULES.ceremony ? 'Go to 11:45' : S.C.t < RULES.end ? 'Skip 15 minutes' : 'See the results', () => this.skipOn()]; else if (S.C.t < RULES.ceremony && S.inside && S.cleared) P[2] = ['Go to 11:45', () => this.skipOn()]; else if (S.C.t >= RULES.end && !S.pail && !S.porters.length) P[2] = ['See the results', () => this.skipOn()];
    if (S.inside) P[3] = ['Map', () => this.evOpen('map')]; this.pills(P); if (act && this.input.device === 'pad' && P[1]?.[0]) P[1][1]();
  },
  // Up to three extra buttons. The first is Y or G, then B or C, then View or T.
  pills(P) {
    const key = [1, 2, 3].map(i => P[i]?.[0] ?? '').join('|'); this.pillFn = P; if (key === this.pillKey) return; this.pillKey = key;
    for (const i of [1, 2, 3]) { const b = $(`b-d${i}`), t = P[i]?.[0]; b.hidden = !t; if (t) b.firstElementChild.textContent = t; } $('dos').hidden = key === '||';
  },
  tapPill(h) { for (const [i, k] of [[1, 'two'], [2, 'back'], [3, 'skip']]) if ((h.has(`do${i}`) || h.has(k) && !(i === 3 && this.surv)) && this.pillFn?.[i]?.[0]) { h.delete(`do${i}`); h.delete(k); const fn = this.pillFn[i][1]; fn(); return true; } return false; },
  skipOn() {
    const S = this.show, C = S.C; if (this.fading || (C.t >= RULES.ceremony && !S.opened)) return; this.fade(() => { if (C.t < RULES.ceremony) C.to(RULES.ceremony); else if (C.t < RULES.end) C.to(Math.min(RULES.end, C.t + 15)); else C.to(C.line); C.drain(); this.world.site.arrive(C.t); this.paintBoard(); });
  },
  checkGate() {
    const S = this.show; this.audio.crunch(0, 0.2); S.inside = true; const n = S.kit.size; this.ui.say(`Checked in. You have hole ${S.hole.n}`, 5, 'big', `A volunteer looked over ${n} thing${n === 1 ? '' : 's'} on your sled. All good`); this.input.buzz(40, 0.4, this.set.haptics); if (!S.E.met) this.evOpen('map');
  },
  chat(p) {
    const S = this.show, C = S.C, o = C.byId.get(p.who), r = C.board.by.get(p.who), T = [...TALK.any, ...(TALK[o.kind] ?? [])]; const line = r && this.rng.chance(0.6) ? `Got a ${r.w.toFixed(2)} lb ${lower(r.species)}. That’s ${ordinal(C.board.rank(p.who))} right now` : C.t < RULES.start ? T[this.rng.int(0, T.length - 1)] : !r && this.rng.chance(0.3) ? 'Nothing yet. Three hours is plenty, though' : T[this.rng.int(0, T.length - 1)];
    this.ui.say(`“${line}”`, 4, '', `${o.name}, ${o.town}`); p.hi = true;
  },
  visit(at) {
    const S = this.show, v = VENDORS.find(v => v.id === at); if (v) return this.evOpen('shop', v); if (at === 'scale') return this.ui.say(S.C.t < RULES.start ? 'The scales open at noon' : 'Bring a live fish here to weigh it in', 4, '', S.C.leader ? `The fish to beat is ${S.C.leader.w.toFixed(2)} lb` : 'Nobody is on the board yet');
    if (at === 'info') return this.evOpen('info'); if (at === 'stage') return this.evOpen('board'); if (at === 'prizes') return this.evOpen('prizes'); if (at === 'bags') return this.startToss();
  },
  // A walk you skip still takes contest time.
  travel(q, yaw = 0) { const S = this.show, a = this.where(), secs = Math.hypot(q.x - a.x, q.z - a.z) * 1.25 / WALK; this.fade(() => { if (S.kind !== 'practice') { const t = S.clock.after(S.C.t, secs); S.C.to(S.C.t < RULES.ceremony ? Math.min(t, RULES.ceremony) : t); } q.sit ? this.sitDown(true) : this.standAt(q.x, q.z, yaw); }); },
  getUp() { const S = this.show; if (this.fading) return; this.fade(() => { this.clearTwo(); this.dropping = false; this.run.vx = this.run.vz = 0; this.run.x = 0.5; this.run.z = 0.9; const L = this.world, c = Math.atan2(S.hole.x, S.hole.z); L.look.x = L.aim.x = c; L.look.y = L.aim.y = 0; this.go('stroll'); }); },
  sitDown(now) {
    const S = this.show, sit = () => { this.world.openYard(false); this.world.faceHole(); $('mark').hidden = true; this.lure.reset(); this.sim.fish = []; this.sim.striker = null; if (!S.cleared) { this.scoops = 0; this.pills({}); return this.go('skim'); } this.layTwo(); this.setLure(this.store.lure); this.go('ready'); }; if (S.C.t >= RULES.end) return this.standAt(this.where().x, this.where().z); now ? sit() : this.fade(sit);
  },
  // ---- at the hole ----
  // Clear the ice that skinned over since the drilling crew came by.
  chisel(act) {
    const S = this.show, need = S.kit.has('chisel') ? 3 : 7; if (!act || (this.skimT ?? 0) > 0) return; this.skimT = 0.36; this.scoops++; this.audio.thump(0.3); this.audio.skim(); const G = this.world.ground; G.setFloat(1 - this.scoops / need); G.ripple(0.8); this.world.bits.burst(0.05, 0.02, -1.62, 22, 0.9, 1.5, 0.017, 0.1); this.input.buzz(30, 0.5, this.set.haptics);
    if (this.scoops >= need) { S.cleared = true; S.E.met = true; this.audio.crunch(0, 0.25); this.layTwo(); this.setLure(this.store.lure); this.go('ready'); }
  },
  // Runs before the usual `ready`. True means the event took over.
  readyShow(dt, inp, act, g) {
    const S = this.show, C = S.C; if (S.kind === 'practice') { this.pills({ 2: ['Done practicing', () => this.fade(() => { this.toMenu(); this.evOpen('lobby'); })] }); return false; }
    const before = C.t < RULES.start, P = { 2: ['Get up', () => this.getUp()] }; if (before) { P[1] = ['Drop a baited line', () => this.jumpGun()]; P[3] = ['Go to 11:45', () => this.skipOn()]; } this.pills(P); g.rod = true; g.lift = inp.lift;
    if (C.t >= RULES.end) { this.getUp(); return true; }
    if (before) { const step = inp.hits.has('tighter') - inp.hits.has('looser'); if (inp.hits.has('out')) this.jumpGun(); else if (act) { this.go('sound'); this.ui.say('Checking your depth with a bare weight', 3); this.lure.reset(); } else if (step) return false; return true; }
    const v = Rules.drop(C.t, C.held), dry = S.run && (S.lures <= 0 ? 'You are out of lures' : S.bait <= 0 ? 'You are out of bait' : null); if ((act || inp.out) && (!v.ok || dry)) { this.ui.say(dry ?? v.why, 3, '', dry ? 'Minnesota Bait & Tackle has more' : ''); return true; } return false;
  },
  jumpGun() {
    const S = this.show, r = S.C.warn(), left = RULES.warnings[S.run ? 'run' : 'casual'] - S.C.warned; this.input.buzz([80, 40, 80], 0.8, this.set.haptics);
    if (r === 'out') { this.ui.say('Disqualified', 5, 'big', 'Baited lines before the cannon. The Run is over'); S.done = true; return this.fade(() => this.showResults()); }
    this.ui.say(r === 'held' ? 'The volunteer took your rod' : 'Hold it! No baited lines before the cannon', 5, 'big', r === 'held' ? `You get it back at ${clock(S.C.held)}` : `A bare weight to check depth is fine. ${left} more warning${left === 1 ? '' : 's'}`);
  },
  on_sound(dt, inp, act, g) {
    const L = this.lure, down = this.t < 30 && !this.sounded; g.rod = true; g.reelSpin = down ? 17 : -13; if (down) { L.line = L.depth = Math.min(this.spot.depth, L.depth + dt * 9 * L.gear); if (L.depth >= this.spot.depth) { this.sounded = true; this.t = 0; this.audio.bottom(); this.input.buzz(22, 0.35, this.set.haptics); const b = { weeds: 'Weeds', sand: 'Hard sand', mud: 'Soft mud', reef: 'Rock' }[this.spot.bottom]; this.ui.say(`${this.spot.depth} feet. ${b} on the bottom`, 5); } }
    else if (this.t > 0.8) { L.line = L.depth = Math.max(0, L.depth - dt * 12 * L.gear); if (L.depth <= 0) { this.sounded = false; L.reset(); this.go('ready'); } } g.lureDepth = L.depth; this.pills({});
  },
  // Each fish that hits costs a bait on the Run. A broken line costs a lure.
  spend(what) { if (this.surv) return this.spendSurv(what); const S = this.show; if (!S?.run) return; if (what === 'bait' && --S.bait === 2) this.ui.say('Two baits left', 3); if (what === 'lure' && --S.lures === 0) this.ui.say('That was your last lure', 4, 'big', 'Minnesota Bait & Tackle has more'); },
  // Names the fish the camera is on. It turns to the second rod when that one has a bite.
  camera() { const { sim, lure } = this.world.peek && this.world.below?.onTwo && this.two ? this.two : this, f = sim?.fish.map(f => ({ f, d: Math.hypot(f.x, f.z, f.depth - lure.depth) })).filter(q => q.d < 5).sort((a, b) => a.d - b.d)[0]; return f ? `Camera: ${lower(f.f.species)}${f.d < 1.4 ? ', nose to it' : ''}` : 'Camera: just water'; },
  // ---- a fish ----
  lawShow(f) {
    const S = this.show, v = Rules.counts(f), best = S.C.best, ok = v.ok && S.kind !== 'practice', less = best && hundredths(f.weight) <= best.w; this.ui.law({ ok, why: S.kind === 'practice' ? 'Practice day. Every fish goes back' : !v.ok ? v.why : less ? `Your best is ${best.w.toFixed(2)} lb, so this one can’t help you` : best ? `Heavier than your ${best.w.toFixed(2)} lb. Get it to the scale alive` : 'It counts once it’s weighed. Get it to the scale alive' });
    if (ok && !less && S.C.t >= 870 && S.C.t < RULES.end && !(S.E.set.porter && !S.run)) $('c-law').textContent = `The trip takes about ${span(S.H.toScale(S.hole) / WALK + 9)}. You have ${span(S.clock.between(S.C.t, RULES.end))} left to fish`;
    $('c-keep').textContent = S.E.set.porter && !S.run ? 'Send it to the scale' : 'Take it to the scale'; $('c-keep').className = ok && !less ? 'main' : ''; $('c-go').className = ok && !less ? '' : 'main'; return ok;
  },
  keepShow() {
    if (this.state !== 'catch' || !this.verdict?.ok || this.fading) return; const S = this.show, C = S.C, f = this.fight.fish, fish = { species: f.species, length: f.length, weight: f.weight }; $('card').hidden = true; document.activeElement?.blur(); this.audio.splash(0.5); const line = this.line; line.fate = 'scale'; save(this.store);
    if (S.E.set.porter && !S.run) { S.porters.push({ fish, line, caughtAt: C.t, at: Math.min(C.t + 2 + S.H.toScale(S.hole) / 1.7 / 60, C.line - 0.02) }); this.world.site.runner(S.hole); this.ui.say('A volunteer took your fish to the scale', 4); return this.reset(); }
    S.pail = { fish, line, caughtAt: C.t, life: 1 }; this.fade(() => { this.fight = null; this.world.setFish(null); if (this.atTwo) { this.atTwo = false; this.world.sit(false); this.world.lure.userData.pick(this.store.lure, this.jigBait); } this.lure.reset(); this.clearTwo(); this.run.x = 0.5; this.run.z = 0.9; this.run.vx = this.run.vz = 0; const a = this.where(), h = this.world.base, L = this.world; L.look.x = L.aim.x = Math.atan2(-(PLACES.scale.x - h.x), -(PLACES.scale.z - h.z)); L.look.y = L.aim.y = 0; this.go('stroll'); this.ui.say('Get it to the weigh-in tent', 4, 'big', this.set.assist ? 'Follow the orange marker' : ''); });
  },
  tickPorters() { const S = this.show; for (const p of S.porters) if (!p.done && S.C.t >= p.at) { p.done = true; const r = S.C.weigh(p.fish, 1, p.caughtAt); this.weighed(p.line, r); if (r.ok) this.ui.say(`Your ${lower(p.fish.species)}: ${r.row.w.toFixed(2)} lb`, 5, 'big', r.better ? `${ordinal(r.rank)} place. Fish ${S.C.board.weighed} on the scale today` : 'Your best is still heavier'); this.paintBoard(); } S.porters = S.porters.filter(p => !p.done); },
  // ---- the scale ----
  // The log says how it came out. A fish the scale would not take was let go too.
  weighed(line, r) { line.fate = r.ok ? 'weighed' : 'back'; line.why = r.ok ? `${r.row.w.toFixed(2)} lb` : r.why; save(this.store); },
  unweighed(S, why) { for (const p of [S.pail, ...S.porters]) if (p?.line.fate === 'scale') this.weighed(p.line, { ok: false, why }); },
  startWeigh() { const S = this.show; if (this.fading) return; this.pills({}); $('mark').hidden = true; $('pa').classList.remove('in'); this.paOff = 0; this.fade(() => { this.world.setFish(S.pail.fish.species, S.pail.fish.length); S.result = null; this.weighT = 0; this.go('weigh'); }); },
  on_weigh(dt, inp, act, g) {
    const S = this.show, p = S.pail, T = this.t, near = this.world.portrait ? 0.5 : 0; g.cine = { at: [-11.95 + near, 1.95, -4.75], to: [-14.1, 1.24, -6.0], fov: this.world.portrait ? 62 : 46 }; if (!p) return; const step = (k, at, fn) => { if (T >= at && !(this.weighT & (1 << k))) { this.weighT |= 1 << k; fn(); } };
    const wild = p.life > 0 ? 0.35 + 0.65 * Math.max(0, Math.sin(T * 2.6)) : 0; g.fishPose = { mode: 'lay', at: [-13.68, 1.15, -5.9], yaw: Math.PI / 2, beat: 3 + wild * 15, bend: 0.03 + wild * 0.09 }; const real = hundredths(p.fish.weight), site = this.world.site;
    step(0, 0.1, () => { this.ui.say(`Contestant ${S.hole.n}? Let’s have a look`, 1.9); this.audio.flop(0.3); site.read('0.00'); });
    step(1, 2, () => { const v = Rules.weigh(p.fish, S.C.t, p.life, S.C.line); S.v = v; this.ui.say(v.ok ? 'Alive and kicking. It counts' : v.why, 2.2); if (!v.ok) { this.weighT |= 12; this.weighed(p.line, v); } });
    if (S.v?.ok && T > 2.8 && T < 4.7) site.read(Math.max(0, real + (Math.random() - 0.5) * real * 0.6 * (4.7 - T) / 1.9).toFixed(2));
    step(2, 4.7, () => { site.read(real.toFixed(2)); this.audio.thump(0.3); this.input.buzz([50, 40, 90], 0.8, this.set.haptics); const was = S.C.best?.w, r = S.result = { ...S.C.weigh(p.fish, p.life, p.caughtAt), before: was }; this.weighed(p.line, r); this.ui.say(`${real.toFixed(2)} pounds!`, 2.6, 'big', r.better ? `${ordinal(r.rank)} place` : 'Your best is still heavier'); if (r.better) { site.cheer = r.rank <= 10 ? 1 : r.rank <= 150 ? 0.55 : 0.25; this.audio.cheer?.(r.rank <= 10 ? 1 : 0.45); if (r.rank === 1) this.tell('We have a new leader on the board, folks!', 'leader'); } this.paintBoard(); });
    step(3, 6.6, () => this.evOpen('slip')); if (S.v && !S.v.ok && T > 4.6 && !this.fading) this.doneWeigh();
  },
  doneWeigh(back) { const S = this.show; if (!S.pail) return; S.pail = null; S.v = null; this.world.setFish(null); this.audio.splash(0.6); this.fade(() => { if (back && S.C.t < RULES.end) { this.standAt(PLACES.scale.x, PLACES.scale.z); this.fading = 0; S.C.to(S.clock.after(S.C.t, S.H.toScale(S.hole) / WALK)); this.sitDown(true); } else this.standAt(PLACES.scale.x + 0.8, PLACES.scale.z, -1.2); this.ui.say(this.show.result?.ok === false ? 'Off it goes' : 'Your fish went back in the lake', 3); S.result = null; }); },
  // ---- the start and the finish ----
  startCeremony() {
    const S = this.show; if (this.sheet) this.close(); S.opened = true; S.stood = this.state === 'stroll' || this.state === 'toss'; S.spotAt = this.where(); this.clearTwo(); this.pills({}); $('mark').hidden = $('toss').hidden = true; S.beat = 0; S.C.t = RULES.ceremony; this.dropping = false; this.lure.reset(); this.world.site.arrive(RULES.start); this.go('ceremony'); this.ui.hush(); this.announce(PA.before[0]);
    this.audio.clip('anthem').then(b => { if (this.show !== S || !b) return; S.from = b.duration + 28 > S.clock.secs('ceremony') ? ANTHEM.second : 0; S.song = Math.min(b.duration - S.from, 110); });
  },
  on_ceremony(dt, inp, act, g) {
    const S = this.show, T = this.t, site = this.world.site, song = S.song || 13, free = Math.max(0, S.clock.secs('ceremony') - 28 - song), a = 6 + free * 0.6, b = a + song, c = b + 4.5 + free * 0.3, d = c + 10, e = d + 7.5 + free * 0.1, talk = a - 6, P = this.world.portrait, step = (k, at, fn) => { if (T >= at && !(S.beat & (1 << k))) { S.beat |= 1 << k; fn(); } }, k = (x, y) => clamp((T - x) / (y - x)), ease = u => u * u * (3 - 2 * u), mix = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u);
    const cut = (from, to, look, look2, fov, u) => (g.cine = { at: mix(from, to, ease(u)), to: mix(look, look2, ease(u)), fov: P ? fov * 1.35 : fov });
    const shots = [[[46, 30, 70], [30, 19, 46], [0, 0, 0], [0, 1, -6], 50], [[-4, 2.9, 4], [4, 2.7, 3], [0, 2.4, -14], [0, 2.4, -14], 50], [[-52, 5, 40], [-40, 4, 46], [-60, 0.5, 70], [-62, 0.5, 74], 46], [[24, 2.2, 5], [10, 2.2, 4], [18, 1.5, 14], [4, 1.5, 14], 52]], n = Math.max(1, Math.round(a / 9)), i = Math.min(n - 1, Math.floor(T / a * n));
    if (T < a) cut(...shots[i % shots.length], k(a * i / n, a * (i + 1) / n)); else if (T < b) cut([-1, 2.1, -1.5], [-3, 1.9, -5], [-5.8, 6.2, -19], [-6, 7.6, -19], 48, k(a, b)); else if (T < c) cut([-70, 9, 84], [-52, 8, 70], [0, 1, 0], [0, 1, 0], 46, k(b, c)); else if (T < d) cut([5.4, 1.9, -5.2], [6.2, 1.5, -7.2], [8.8, 1.2, -10.8], [8.6, 1.1, -10.2], 50, k(c, d)); else if (T < d + 2.6) cut([12.6, 1.8, -5], [13.2, 2.1, -3.8], [9, 1.4, -9.2], [8.6, 1.8, -8.8], 58, k(d, d + 2.6)); else cut([20, 15, 40], [34, 26, 70], [6, 0, 4], [0, 0, -4], 54, k(d + 2.6, e));
    S.C.t = RULES.ceremony + (T < c ? 14 * k(0, c) : 14 + k(c, d)); if (T >= d) S.C.t = RULES.start; site.stand = T > a - 1 && T < d + 3 ? 1 : 0;
    PA.opening.forEach((l, i) => { if (talk > (i + 1) * 7) step(8 + i, i * 7 + 6, () => this.announce(l)); }); step(0, a - 0.6, () => { this.announce(PA.before[1]); }); step(1, a + 0.6, () => { if (S.song) this.audio.voice('anthem', S.from); this.audio.hushFair?.(true); }); step(2, a + 5.6, () => { if (!S.song) this.ui.say('Thousands of people go quiet', 5, '', 'Only the flag and the wind'); }); step(3, b, () => { site.cheer = 0.9; this.audio.hushFair?.(false); this.audio.cheer?.(0.8); });
    if (T >= c && T < d) { const n = Math.ceil(d - T); if (n !== S.count) { S.count = n; this.ui.say(String(n), 1.4, 'big huge'); if (n <= 3) this.input.buzz(30, 0.4, this.set.haptics); } }
    step(4, d, () => { site.fire(); this.audio.cannon?.(1); this.world.shake = 2.5; this.input.buzz([220, 60, 120], 1, this.set.haptics); this.ui.say('Lines down!', 2.6, 'big huge'); this.paintBoard(); }); step(5, d + 0.7, () => { site.cheer = 1; this.audio.cheer?.(1); }); step(6, d + 2.7, () => { site.jig = 1; this.announce(PA.go); });
    if (T > 1 && S.E.met && S.E.years.length && act && !this.fading && T < d - 0.2) { this.t = d - 0.3; S.beat |= 15 | 7 << 8; if (this.audio.saying) this.audio.hushVoice(); }
    if (T > e && !this.fading) this.fade(() => { site.stand = 0; site.jig = 1; S.C.to(RULES.start); if (S.stood || !S.cleared) this.standAt(S.spotAt.x, S.spotAt.z); else this.sitDown(true); this.ui.say('Fishing is open until 3 PM', 4, '', S.kind === 'watch' ? 'Watch the board, or say hello' : S.stood ? `Get to hole ${S.hole.n}` : 'One big fish is all you need'); });
  },
  lastCannon() {
    const S = this.show; S.shut = true; const W = this.world.site; W.fire(); this.audio.cannon?.(clamp(1 - Math.hypot(this.where().x - CANNON.x, this.where().z - CANNON.z) / 220, 0.4, 1)); W.jig = 0; W.stand = 1; W.cheer = 0.7; this.audio.cheer?.(0.6); this.announce(PA.end, true); if (this.sheet === 'ev') this.close();
    if (['fish', 'ready', 'sound', 'skim', 'swap'].includes(this.state)) { this.ui.show('tens', false); this.state = 'ready'; this.fading = 0; if (this.atTwo) { this.atTwo = false; this.world.sit(false); } this.sim.fish = []; this.sim.striker = null; this.lure.reset(); this.getUp(); this.ui.say('Three o’clock. Lines up', 5, 'big', 'The contest is over'); } else if (this.state === 'fight') this.ui.say('Three o’clock, but yours was on. Bring it in', 4, 'big'); else this.ui.say('Three o’clock. Lines up', 4, 'big', S.pail ? `Be in line by ${clock(S.C.line)}` : '');
  },
  // The judges check the board, then the stage calls the winners. Then your own page opens.
  showResults() {
    const S = this.show, C = S.C, out = C.out; S.done = true; C.to(C.line); C.drain(); this.clearTwo(); this.pills({}); $('mark').hidden = $('toss').hidden = true; this.unweighed(S, 'The weigh-in closed'); S.pail = null; this.fight = null; this.world.setFish(null); $('card').hidden = true; this.world.site.stand = 1; this.paintBoard();
    if (S.kind !== 'watch') { const b = C.best, rank = out ? null : C.rank, prize = out ? null : C.prize(); S.final = { rank, prize, best: b, news: finish(S.E, { year: S.y.year, run: S.run, rank, of: C.board.rows.length, best: b && { species: b.species, length: b.length, w: b.w }, bestAt: C.bestAt, prize, landed: S.landed, weighed: C.log.filter(l => l.weighed).length, personal: S.personal }), out }; this.dressUp(); }
    S.E.year = S.y.year + 1; save(this.store); S.beat = 0; this.go('awards'); this.pills({ 2: ['See the results', () => { if (!this.fading) this.fade(() => this.openResults()); }] }); this.announce(PA.closed);
  },
  on_awards(dt, inp, act, g) {
    const S = this.show, C = S.C, T = this.t, D = S.clock.secs('awards'), P = this.world.portrait, rows = C.board.rows, F = S.final, W = this.world.site, step = (k, at, fn) => { if (T >= at * D && !(S.beat & (1 << k))) { S.beat |= 1 << k; fn(); } };
    const i = Math.floor(T / D * 8), u = T / D * 8 - i; g.cine = i % 2 ? { at: [10 + u, 3.1, -7.5], to: [11.4, 2.9, -15.6], fov: P ? 74 : 54 } : { at: [-7 + u * 5, 2, 1.5], to: [0, 2.8, -15], fov: P ? 74 : 54 };
    C.t = Math.max(C.t, C.line + (930 - C.line) * clamp(T / D)); W.stand = 1;
    step(0, 0.1, () => this.ui.say('The judges are checking the board', 5, '', `${rows.length} anglers weighed a fish today`));
    step(1, 0.22, () => this.ui.say(`$${this.raised(S).toLocaleString('en-US')} for good causes`, 5, 'big', 'You did that together. It is game money, not a real gift'));
    [4, 3, 2, 1, 0].forEach((r, n) => {
      const q = rows[r]; if (!q) return;
      step(2 + n, r ? 0.36 + n * 0.09 : 0.74, () => {
        const me = q.who === PLAYER, big = !r || me, won = S.y.prizes.find(p => r + 1 <= p.to).name;
        this.ui.say(me ? `${ordinal(r + 1)} place. That’s you!` : `${ordinal(r + 1)} place. ${C.name(q.who)}`, r ? 0.07 * D : 0.11 * D, big ? 'big' : '', `${SPECIES[q.species].name}, ${q.w.toFixed(2)} lb. ${won[0].toUpperCase()}${won.slice(1)}`);
        W.cheer = big ? 1 : 0.55; this.audio.cheer?.(W.cheer);
      });
    });
    step(7, 0.88, () => {
      if (F?.rank > 5) { this.ui.say(`You took ${ordinal(F.rank)}`, 0.1 * D, 'big', F.prize ? `You won ${F.prize.name}` : `${rows.length} anglers made the board`); if (F.prize) W.cheer = 0.6; }
      else if (F && !F.rank) this.ui.say('Nothing on the board this year', 0.1 * D, '', 'You had a good day on the ice');
    });
    if (T > D && !this.fading) this.fade(() => this.openResults());
  },
  openResults() { if (this.state === 'results') return; this.pills({}); $('pa').classList.remove('in'); this.paOff = 0; this.ui.hush(); this.world.site.cheer = 0.9; this.audio.cheer?.(0.8); this.go('results'); this.evOpen('results'); },
  on_results(dt, inp, act, g) { const a = this.t * 0.03; g.cine = { at: [Math.sin(a) * 34, 9 + Math.sin(a * 0.7) * 2, 6 + Math.cos(a) * 30], to: [0, 2, -10], fov: this.world.portrait ? 68 : 50 }; if (this.t > 1 && this.sheet !== 'ev' && !this.fading) this.toMenu(); },
  // ---- beanbags ----
  startToss() { this.fade(() => { const S = this.show; S.toss = { left: 4, score: 0, p: 0 }; this.standAt(18.6, 2.2, -Math.PI / 2); this.go('toss'); this.pills({ 2: ['Walk away', () => this.endToss()] }); $('mark').hidden = true; this.ui.say('Four bags. Stop the marker in the orange', 5); }); },
  endToss() { $('toss').hidden = true; this.world.site.bag(null); this.go('stroll'); },
  on_toss(dt, inp, act, g) {
    const o = this.show.toss, a = this.where(); Object.assign(g, { player: this.run, far: true, running: false, standing: true }); $('toss').hidden = !!o.fly; o.p = 0.5 - 0.5 * Math.cos(this.t * 2.9); $('toss').firstElementChild.style.left = o.p * 100 + '%';
    if (act && !o.fly && o.left > 0 && this.t > 0.5) { o.fly = { t: 0, d: 2.1 + o.p * 2.4 + this.rng.range(-0.07, 0.07), yaw: this.world.look.x }; o.left--; this.audio.setHook(); }
    if (o.fly) { const f = o.fly; f.t += dt; const u = clamp(f.t / 0.75), hx = a.x - Math.sin(f.yaw) * f.d, hz = a.z - Math.cos(f.yaw) * f.d; this.world.site.bag([a.x + (hx - a.x) * u, 1.2 * (1 - u) + 0.3 * u + Math.sin(u * Math.PI) * 0.9, a.z + (hz - a.z) * u]);
      if (u >= 1 && !f.hit) { f.hit = true; const on = Math.abs(hx - 22.5) < 0.68 && Math.abs(hz - 2.2) < 0.38, inn = Math.hypot(hx - 22.84, hz - 2.2) < 0.17; o.score += inn ? 3 : on ? 1 : 0; this.audio.thump(inn ? 0.5 : 0.3); this.ui.say(inn ? 'In the hole! Three points' : on ? 'On the board. One point' : f.d < 3.4 ? 'Short' : 'Long', 1.6, inn ? 'big' : ''); if (inn) this.world.site.cheer = 0.3; } if (f.t > 1.9) { o.fly = null; this.world.site.bag(null); if (!o.left) { this.ui.say(`${o.score} points`, 4, 'big', o.score >= 9 ? 'Somebody grew up with a cornhole set' : o.score >= 4 ? 'Not too bad' : 'Mittens make it hard'); this.endToss(); } } }
  },
  // ---- words on screen ----
  drawHud(now) {
    if (!now && this.world.clock < (this.hudAt ?? 0)) return; this.hudAt = this.world.clock + 0.25; const S = this.show, C = S.C, T = this.ui, t = C.t; if (S.kind === 'practice') { T.text('ev-t', 'Friday'); T.text('ev-l', 'Practice'); T.text('ev-b', S.kit.has('camera') && this.state === 'fish' ? this.camera() : ''); T.text('ev-f', ''); $('ev-m').hidden = true; return; }
    const left = Math.max(0, Math.ceil(RULES.end - t)); T.text('ev-t', clock(t)); T.text('ev-l', t < RULES.start ? 'Cannon at noon' : left > 0 && t >= 885 ? `${span(S.clock.between(t, RULES.end))} left to fish` : left > 0 ? (left > 59 ? `${left / 60 | 0} h ${left % 60} m left` : `${left} min left`) : t < C.line ? `Line closes in ${span(S.clock.between(t, C.line))}` : 'Closed'); $('evh').classList.toggle('late', t >= 885 && t < C.line);
    const b = C.best, L = C.leader; T.text('ev-b', S.kind === 'watch' ? (L ? `Leader ${L.w.toFixed(2)} lb` : `${C.people.length.toLocaleString('en-US')} anglers`) : t < RULES.start ? `${S.y.nth} annual` : b ? `Best ${b.w.toFixed(2)} lb, ${ordinal(C.rank)}` : 'Nothing weighed yet');
    let f = S.run ? `${S.warm > 0.45 ? 'Warm' : S.warm > 0.15 ? 'Stiff' : 'Numb'} hands, ${S.lures} lure${S.lures === 1 ? '' : 's'}, ${S.bait} bait` : S.kit.has('camera') && this.state === 'fish' ? this.camera() : ''; const p = this.state === 'stroll' && S.pail; $('ev-m').hidden = !p; if (p) { const a = this.where(), d = Math.hypot(a.x - PLACES.scale.x, a.z - PLACES.scale.z) * 1.12; f = p.life > 0 ? `${pounds(p.fish.weight)} ${lower(p.fish.species)}. Scale in ${Math.max(1, Math.round(d / WALK))} s` : 'It died in the pail'; $('ev-m').firstElementChild.style.width = clamp(p.life) * 100 + '%'; } T.text('ev-f', f);
  },
  paintBoard() {
    const S = this.show; if (!S) return; const C = S.C, rows = C.board.rows; this.world.site.paint((g, w, h) => {
      g.fillStyle = '#0d1a26'; g.fillRect(0, 0, w, h); const t = (s, x, y, z, c, al = 'left', k = 750, max) => { g.textAlign = al; g.textBaseline = 'middle'; g.font = `${k} ${z}px "National Park",sans-serif`; g.fillStyle = c; g.fillText(s, x, y, max); }; g.fillStyle = '#d9442f'; g.fillRect(0, 0, w, 74); t('LEADERBOARD', 24, 40, 44, '#fff', 'left', 850); t(clock(C.t >= 719.9 ? C.t : Math.min(C.t, 719)), w - 24, 40, 38, '#fff', 'right');
      if (!rows.length) { t(C.t < RULES.start ? 'FISHING OPENS AT NOON' : 'NO FISH YET', w / 2, 250, 48, '#ffd23f', 'center', 850); t(`${C.people.length.toLocaleString('en-US')} ANGLERS TODAY`, w / 2, 320, 34, '#c3d3e0', 'center'); } rows.slice(0, 7).forEach((r, i) => { const y = 112 + i * 54, me = r.who === PLAYER; if (me) { g.fillStyle = '#b8501f'; g.fillRect(0, y - 26, w, 52); } t(String(i + 1), 58, y, 36, '#ffd23f', 'right', 850); t(C.name(r.who), 84, y, 34, '#f2f7fb', 'left', 700, 350); t(SPECIES[r.species].name.replace('Northern ', ''), 452, y, 28, '#c3d3e0', 'left', 600, 150); t(r.w.toFixed(2), w - 24, y, 38, '#fff', 'right', 850); });
      const b = C.best; g.fillStyle = '#20425e'; g.fillRect(0, h - 66, w, 66); t(S.kind === 'watch' ? `${rows.length} ON THE BOARD` : b ? `HOLE ${S.hole.n}: ${b.w.toFixed(2)} LB, ${ordinal(C.rank).toUpperCase()} OF ${rows.length}` : `${rows.length} ON THE BOARD. HOLE ${S.hole.n}: NONE YET`, w / 2, h - 32, 32, '#fff', 'center', 800, w - 40); });
  }
};
