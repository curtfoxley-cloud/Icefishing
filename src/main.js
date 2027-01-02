import { Roam } from './sim/roam.js';
import { tally } from './data/limits.js';
import { LAKES } from './data/lakes.js';
import { COFFEE } from './data/coffee.js';
import { PHRASES } from './data/phrases.js';
import { WEATHER, WEATHER_IDS, conditions, between, feel, rollWeather, nextWeather, reading, AURORA, HOLD, MILD, TURN } from './data/weather.js';
import { makeRng, clamp } from './sim/rng.js';
import { FishSim, SOLO, DIFFICULTY } from './sim/fishSim.js';
import { HARDNESS, QUIET, nextHardness, toldBite } from './data/hardness.js';
import { Lure, SPARE } from './sim/lure.js';
import { Fight, DRAG } from './sim/fight.js';
import { PerchDay } from './event/perch.js';
import { lawPerch } from './event/perchbook.js';
import { ready as perchReady } from './data/perch.js';
import { World } from './world/scene.js';
import { Input, LOW, REST } from './input.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { load, plainTrip, save } from './save.js';
import { FlagUp } from './flagup.js';
import { Ride } from './ride.js';
import { placeOf, Survive } from './survive.js';
import { SURVIVAL, TRIPS } from './data/survival.js';
import { biteOf, goalOf, holdOf } from './sim/survival.js';
import { Dark } from './spearing.js';
import { HOUSE } from './data/spear.js';
import { boot } from './boot.js';
import { ShowUp } from './event/play.js';
import { book, owns, payBack, worn } from './event/book.js';
import { rank, record, stars } from './progress.js';
import { newTrip, note, progress, settle } from './goals.js';
import { decide, fedBonus, freeFish, headHome, isTired, keepFish, setOut, supper, waterAt, wellKept } from './keep.js';
import { SUPPER } from './data/supper.js';
import { GOALS } from './data/goals.js';
import { MONTHS, monthOf } from './data/months.js';
import { AUGERS, GEAR } from './data/event.js';
import { btn, h } from './event/screens.js';
import { cashIn, sellPail, tuned } from './fry.js';
import { reward } from './sim/reward.js';
import { DOES } from './data/shop.js';
import { Town } from './town.js';
import { Rulebook } from './rulebook.js';
import { Logbook } from './logbook.js';
import { RankPage } from './rankpage.js';
import { climb, title } from './ranks.js';
import { Manual } from './manual.js';
import { GearPage } from './gear.js';
import { CARRY, mend, sold as toFry } from './log.js';
import { LURES, rig } from './data/lures.js';
import { hasItem, ownLures, prizes, tidyPicks, wonBy } from './box.js';
import { ALL, credit, known, knows } from './tips.js';
import { count, nab, sizeOf, steal, strikes, thiefAt } from './thief.js';
import { BAITS, FLAG, LONG, MINNOWS, TWO } from './data/bait.js';
import { Deadstick } from './sim/deadstick.js';
import { pack, unpack } from './carry.js';
import { collected } from './progress.js';
import { SPECIES, skyWord } from './data/species.js';
import { lakeIn, sunIn, warmIn } from './data/season.js';

const $ = id => document.getElementById(id);
// The pages of the journal, in the order of its tabs
const BOOK = ['fish', 'log', 'ranks', 'goals', 'gear', 'law', 'manual'];

class Game {
  constructor(store) {
    this.store = store; this.set = this.store.settings; this.rng = makeRng();
    book(this.store); if (cashIn(this.store)) save(this.store); this.trip = newTrip(); if (settle(this.store).length) save(this.store); if (reward(this.store)) save(this.store); this.world = new World($('view'), lakeIn(store.lake, monthOf(store))); this.quietSky = true; this.audio = new Audio(); this.ui = new UI(); this.ui.when = () => MONTHS[monthOf(this.store)].when; this.ui.lakeOf = id => lakeIn(id, monthOf(this.store)); this.ui.water = { tired: (l, s) => isTired(this.store, l, s), kept: l => wellKept(this.store, l), thief: (l, s) => { const A = thiefAt(this.store, l, s); return A ? ` The jig thief lives here. It has ${count(A.jigs.length)} of yours.` : ''; } }; this.input = new Input($('view'), document.body);
    this.lake = lakeIn(this.store.lake, monthOf(this.store)); this.spot = this.lake.spots.find(s => s.id === this.store.spots[this.lake.id]) ?? this.lake.spots[2] ?? this.lake.spots[0]; this.lure = new Lure(this.spot.depth); this.state = 'menu'; this.t = 0; this.paused = false; this.count = 0; this.drag = DRAG.start; this.depthMemo = null;
    this.side = 0; this.pull = 0; this.two = null; this.atTwo = false; this.click = 0; this.quiet = 0; this.time = this.store.time; this.mild = this.rng.range(-MILD, MILD); this.air = this.store.landed ? rollWeather(this.rng, this.lake, this.time) : 'snow'; this.aurora = this.rng.chance(AURORA);
    this.input.menuOpen = () => this.state === 'menu' || this.paused || !$('card').hidden || !!this.sheet; this.input.low = () => (this.state === 'fish' ? LOW : 0); this.input.rodInHand = () => this.state === 'fish' || this.state === 'fight' || this.state === 'kneel'; this.input.running = () => ['run', 'ride', 'sit', 'stroll'].includes(this.state); this.input.lookScale = () => this.world.lookScale(this.set.look); this.input.onHit = () => this.audio.start(); this.input.onDevice = d => { document.body.dataset.dev = d; this.prompt(); };
    document.body.dataset.dev = this.input.device; this.wire(); this.setTime(this.time); this.applySettings(); this.setMode(this.store.mode); this.setHard(this.set.difficulty); this.setCoffee(this.store.coffee); this.drawMonth(); this.setLake(this.lake.id); this.ui.score(this.store); this.dressUp(); this.quietSky = false; this.setAir(this.air); this.comeHome();
  }
  wire() {
    for (const [id, n] of [['b-act', 'act'], ['b-reel', 'reel'], ['b-out', 'out'], ['b-loose', 'looser'], ['b-tight', 'tighter'], ['b-two', 'two'], ['b-d1', 'do1'], ['b-d2', 'do2'], ['b-d3', 'do3'], ['b-view', 'view'], ['b-aug', 'two']]) this.input.bind($(id), n);
    document.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => { this.audio.start(); this.setTime(b.dataset.time); }));
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { this.audio.start(); this.setMode(b.dataset.mode); }));
    const pick = id => { this.audio.start(); this.setHard(id); this.ui.say(HARDNESS[id].say, 3); };
    document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => { this.page(b.dataset.page); $('journal').firstElementChild.scrollTop = 0; }));
    document.querySelectorAll('[data-hard]').forEach(b => b.addEventListener('click', () => pick(b.dataset.hard))); $('hard').addEventListener('click', () => pick(nextHardness(this.set.difficulty)));
    document.querySelectorAll('[data-coffee]').forEach(b => b.addEventListener('click', () => { this.audio.start(); this.setCoffee(b.dataset.coffee); }));
    $('y-copy').addEventListener('click', () => this.copyJournal()); $('y-load').addEventListener('click', () => this.loadJournal()); $('y-code').addEventListener('input', () => this.calm()); $('y-code').addEventListener('focus', () => $('y-code').select());
    // Only the Steam Deck build has a window to close.
    if (window.icebound?.quit) document.querySelectorAll('[data-quit]').forEach(b => { b.hidden = false; b.addEventListener('click', () => window.icebound.quit()); });
    $('l-go').addEventListener('click', () => { const id = this.pin; if (this.state !== 'menu') this.toMenu(); this.close(); this.setLake(id); this.showFry(); });
    document.querySelectorAll('[data-rules]').forEach(b => b.addEventListener('click', () => { this.audio.start(); this.openRules(b); })); $('b-day').addEventListener('click', () => { this.audio.start(); this.openDay(); }); $('month').addEventListener('click', () => { this.audio.start(); this.openMonths(); });
    $('s-keys').addEventListener('click', () => { this.open('manual', this.from); this.drawManual('controls'); });
    $('b-town').addEventListener('click', () => { this.audio.start(); this.townOpen('shop'); });
    $('b-bait').addEventListener('click', () => { $('b-bait').blur(); this.openBait(); }); $('under').addEventListener('click', () => { this.audio.start(); this.openBait('flag'); this.from = $('under'); });
    $('air').addEventListener('click', () => { this.audio.start(); this.setAir(WEATHER_IDS[(WEATHER_IDS.indexOf(this.air) + 1) % WEATHER_IDS.length]); });
    $('go').addEventListener('click', () => { this.audio.start(); this.begin(); });
    $('b-ev').addEventListener('click', () => { this.audio.start(); this.evOpen(this.lake.id in TRIPS ? 'surv' : this.lake.id === HOUSE ? 'spear' : this.perchHere() ? 'perch' : 'lobby'); }); document.querySelectorAll('[data-ev-open]').forEach(b => b.addEventListener('click', () => this.evOpen(b.dataset.evOpen)));
    $('b-pause').addEventListener('click', () => this.pause(true)); for (const id of ['sv-goal', 'p-goal']) $(id).addEventListener('click', () => { if (this.surv && !this.entering) this.evOpen('survgoal'); }); $('resume').addEventListener('click', () => this.pause(false)); $('leave').addEventListener('click', () => { if (this.show && this.show.kind !== 'practice' && !this.leaving) { this.leaving = true; $('leave').textContent = 'Leave the event?'; return; } this.toMenu(); this.showFry(); });
    $('c-go').addEventListener('click', () => this.release()); $('c-keep').addEventListener('click', () => this.keep()); this.pail = []; document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => this.open(b.dataset.open, b))); document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => this.close()));
    $('s-tips').addEventListener('input', e => this.setTips(e.target.checked)); $('m-go').addEventListener('click', () => { const id = this.next ?? this.spot.id; this.close(); this.pause(false); this.arrive(id); }); $('m-ride').addEventListener('click', () => { const id = this.next ?? this.spot.id; this.close(); this.pause(false); this.startRide(id); });
    for (const e of document.querySelectorAll('[data-set]')) { const k = e.dataset.set, S = this.set; if (e.type === 'checkbox') e.checked = S[k]; else e.value = S[k]; const put = () => { S[k] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value; this.applySettings(); save(this.store); }; e.addEventListener('input', put);
      // A swipe that scrolls the page can start on a slider. The browser moves the slider first and then cancels the touch, so put it back
      if (e.type === 'range') { let was = null; e.addEventListener('pointerdown', () => { was = e.value; }); e.addEventListener('pointerup', () => { was = null; }); e.addEventListener('pointercancel', () => { if (was === null) return; e.value = was; was = null; put(); }); } }
    document.addEventListener('visibilitychange', () => { if (document.hidden && !['menu', 'catch'].includes(this.state)) this.pause(true); this.audio.suspend(document.hidden || this.paused); });
  }
  still() { return this.paused || document.hidden || (this.sheet === 'ev' && !!(this.show || this.surv || this.dark) && this.state !== 'results'); }
  wantFps(now) {
    const mode = this.set.fps, w = this.world, idle = this.state === 'menu' && w.phone ? 20 : 30; if (mode === 'smooth') return 60; if (mode === 'cool' || w.tired) return idle;
    // A fast screen can show 40 even frames a second. That is plenty while only the rod moves.
    const jig = w.phone && slot < 9.5, busy = ['fight', 'run', 'ride', 'kneel', 'land', 'ceremony', 'awards', 'weigh', 'toss', 'sound'].includes(this.state) || (this.state === 'stroll' && this.run.speed > 0.3) || (this.input.active() && !(jig && this.input.jigging())) || w.turning() || this.nib > 0 || this.sim?.striker || this.two?.striker || this.state === 'swap' || (this.state === 'spear' && this.spearBusy()) || (this.state === 'drill' && this.rpm > 0.05) || this.fading > 0 || (this.state === 'fish' && this.dropping);
    if (busy) this.busyAt = now; if (this.input.active()) this.jigAt = now; const near = at => now - (at ?? -1e4) < 350; return near(this.busyAt) ? 60 : near(this.jigAt) ? 40 : idle;
  }
  applySettings() { const S = this.set; document.documentElement.style.setProperty('--ts', S.text); $('s-tn').textContent = `${Math.round(S.text * 100)}%`; this.world.sharpen(S.fps); this.audio.setVolumes({ master: S.master, ambient: S.ambient }); for (const s of [this.sim, this.two?.sim]) if (s) s.diff = DIFFICULTY[this.hardness()]; this.pickView(); }
  // The screens you can use. A contest only allows what you packed.
  get views() { return ['flasher', 'camera'].filter(v => !this.show || this.show.kit.has(v)).concat('off'); }
  flashing() { return this.eyes === 'flasher'; }
  pickView(id = this.set.view) {
    const V = this.views, was = this.eyes; this.eyes = V.includes(id) ? id : V[0]; const next = V[(V.indexOf(this.eyes) + 1) % V.length], C = document.body.classList; C.toggle('flash', this.eyes === 'flasher'); C.toggle('lens', this.eyes === 'camera'); if (this.eyes !== was) this.ui.wipe();
    $('b-view').firstElementChild.textContent = { flasher: 'Flasher', camera: 'Camera', off: 'Turn off' }[next]; if (this.eyes === 'camera') this.world.lower(boot.quiet);
  }
  nextView() { const V = this.views; this.set.view = V[(V.indexOf(this.eyes) + 1) % V.length]; $('s-r').value = this.set.view; this.pickView(); save(this.store); this.audio.tick(0.08); }
  // Feed the underwater camera, and say where on the screen it goes.
  lookBelow(dt) {
    const W = this.world, B = W.below, F = this.fight; W.peek = null; if (this.eyes !== 'camera' || !B || !['ready', 'fish', 'fight'].includes(this.state) || this.flags) return;
    if ((this.boxT = (this.boxT ?? 0) - dt) <= 0) { this.boxT = 0.4; this.box = $('lens').getBoundingClientRect(); } if (!this.box.width) return; W.peek = this.box;
    const D = this.atTwo ? null : this.two; B.setSpot(this.lake, this.spot, this.time, W.T.under); B.update(dt, { fish: this.sim.fish, clock: this.sim.clock, lure: this.lure.depth, kind: this.atTwo ? 'hook' : this.store.lure, bait: this.atTwo ? this.store.bait : this.jigBait, tug: this.sim.tug, fight: F, drilled: !!this.two, paint: id => this.ui.paintSoon(id), two: D && { fish: D.sim.fish, clock: D.sim.clock, lure: D.lure.depth, bait: this.store.bait, tug: D.tug, robbed: D.robbed } }); $('lens').classList.toggle('two', B.onTwo);
  }
  setTime(id) { if (id === 'night' && this.time !== id) this.aurora = this.rng.chance(AURORA); this.time = id; this.store.time = id; save(this.store); document.querySelectorAll('[data-time]').forEach(b => b.setAttribute('aria-pressed', b.dataset.time === id)); for (const s of [this.sim, this.two?.sim]) if (s) { s.time = id; s.fish = s.fish.filter(f => f.state !== 'roam'); } if (this.sim) { this.lure.kit = this.kit(); if (this.two) this.two.lure.kit = this.tune(BAITS[this.store.bait], true); } document.body.dataset.time = id; this.setAir(this.air); }
  sky(air = this.air) { if (this.surv) return this.survSky(air); const T = conditions(this.time, air, this.spot.open ?? this.lake.open ?? 1); if (!this.aurora) T.aurora = 0; if (this.time === 'day') T.sun.el += this.free ? sunIn(monthOf(this.store)) : 0; return T; }
  // Weather moves in slowly. `airNow` is what you would call it, and `felt` is what the fish make of it.
  // The events keep their own weather, with no warm or cold days.
  get airNow() { const S = this.shift; return S && S.k < 0.5 ? S.was : this.air; }
  get felt() { const S = this.shift, mild = this.free ? this.mild : 0, to = feel(this.time, this.air, mild); return S ? between(feel(this.time, S.was, mild), to, S.k) : to; }
  skyTip() { return skyWord(this.spot, this.time, this.felt, id => !!this.store.journal[id]); }
  // Change the weather at once, or let it move in over a couple of minutes. With the same weather
  // again, this redraws the sky for a new hour or a new spot, and a change under way goes on.
  setAir(id, slow) {
    const turned = id !== this.air, was = this.airNow; this.air = id; if (this.quietSky) return;        // still starting up: the sky is set once, at the end
    if (turned) { this.before = was; this.shift = slow ? { was, from: this.world.T, k: 0, step: 0 } : null; this.airLeft = null; } else if (this.shift) this.shift.from = this.sky(this.shift.was);
    this.airLeft ??= this.rng.range(...HOLD); this.showAir(slow); this.nameAir(); this.drawSpots();
  }
  // The sky, the sound and the fish, for where the weather is right now.
  showAir(moving) {
    const S = this.shift, to = this.sky(), T = S ? between(S.from, to, S.k * S.k * (3 - 2 * S.k)) : to; this.world.setTime(this.time, T, moving); if (!moving) this.world.dirty = true;
    const f = this.felt; for (const s of [this.sim, this.two?.sim]) if (s) s.air = f; this.audio.air = { blow: T.blow, snow: T.snow, muffle: this.airNow === 'heavy', sings: this.airNow === 'fog' };
  }
  nameAir() { for (const e of document.querySelectorAll('[data-air]')) e.textContent = reading(this.time, this.airNow, this.warmth); }
  // What the thermometer adds to the usual: this outing's own few degrees, and the month's. Fish feel only the first
  get warmth() { return this.free ? this.mild + warmIn(monthOf(this.store)) : 0; }
  // Weather moves while you fish. The sky is redrawn once a second as it turns.
  tickAir(dt) {
    const S = this.shift, C = this.show?.clock; if (S) { S.k = Math.min(1, S.k + dt / (C ? 45 * C.k : this.surv ? 25 : TURN)); if ((S.step += dt) > (C ? 0.5 : 1) || S.k === 1) { S.step = 0; if (S.k === 1) this.shift = null; this.showAir(!!this.shift); this.nameAir(); if (!this.shift) this.drawSpots(); } return; }
    if (!this.free) return;        // the event keeps its own weather
    if (this.state === 'menu' || (this.airLeft -= dt) > 0 || !['fish', 'sit', 'ready'].includes(this.state) || this.sim?.striker || this.two?.striker) return;
    const id = nextWeather(this.rng, this.lake, this.time, this.air, this.before); this.setAir(id, true); this.ui.say(WEATHER[id].say, 5, '', WEATHER[id].tip);
  }
  setMode(m) { this.mode = m; this.store.mode = m; save(this.store); document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); document.body.dataset.mode = m; this.goInside(m === 'house'); this.checkIn(); }
  // A resort house comes with its holes drilled. The menu shows that, and says it on the button.
  rented() { return this.mode === 'house' && !!this.lake.house.rental; }
  checkIn() { if (this.state === 'menu' || !this.state) this.world.ground.setDrilled(this.rented()); }
  // Easygoing, Old Timer or Uff Da. A change counts from the next bite.
  setHard(id) {
    this.set.difficulty = HARDNESS[id] ? id : 'normal'; save(this.store); document.querySelectorAll('[data-hard]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hard === this.set.difficulty));
    $('hard').firstChild.textContent = HARDNESS[this.set.difficulty].name;
    for (const s of [this.sim, this.two?.sim, this.flags?.sim]) if (s) s.diff = DIFFICULTY[this.hardness()];
  }
  // A word now and then on a slow day, so a long wait feels like fishing.
  slowDay(quiet) {
    const n = quiet / QUIET | 0, say = HARDNESS[this.set.difficulty].quiet; if (n <= (this.hushed ?? 0)) { this.hushed = n; return; }
    if (!say || !this.free || this.ui.sayT > 0) return; this.hushed = n; this.ui.say(say[this.quietNo = ((this.quietNo ?? this.rng.int(0, say.length - 1)) + 1) % say.length], 4);
  }
  setCoffee(id) { this.store.coffee = COFFEE[id] ? id : 'dark'; save(this.store); document.querySelectorAll('[data-coffee]').forEach(b => b.setAttribute('aria-pressed', b.dataset.coffee === this.store.coffee)); if (this.flags) { this.drunk = 0; this.world.yard.brew(COFFEE[this.store.coffee].color); this.ui.say(COFFEE[this.store.coffee].hint, 4); } }
  setLure(id) { this.store.lure = id; this.tieOn(); save(this.store); this.drawTackle(); }
  // The lure and its bait, with whatever the shop has done for them
  kit() { return this.tune(rig(this.store.lure, this.jigBait), !!this.jigBait); }
  tune(kit, baited) { return tuned(this.store, kit, { baited, night: this.time === 'night', fair: !this.free }); }
  // The Run is the one day when everybody fishes the same gear
  bought(id) { return !this.show?.run && !!this.store.fry.own[id]; }
  // Lures you have yet to get, and bait for another lake, stay out of sight here. The Gear page lists them.
  // What is on the jig: its bait, if you changed it, and the look of the two together. The
  // contest has rules about bait, so what you saved is not always what you get.
  get jigBait() { const L = LURES[this.store.lure], id = this.store.tips[this.store.lure]; if (this.surv && !this.surv.bait) return null; return id === undefined || !this.allowed(id) || id && !L.takes.includes(id) ? L.own : id; }
  allowed(id) { if (id && (!hasItem(this.store, id) || (BAITS[id].lake ?? this.lake.id) !== this.lake.id)) return false; return !this.show || !id || !LONG.includes(id) && (!MINNOWS.includes(id) || this.show.kit.has('shiners')); }
  tieOn() { this.lure.kit = this.kit(); this.world.lure.userData.pick(this.store.lure, this.jigBait); }
  // The bait box: pick for the jig or the second rod, or for the tip-ups in flag up mode.
  get rods() {
    if (this.mode === 'flag') return [{ id: 'flag', name: 'Tip-ups', list: FLAG.filter(i => this.allowed(i)), on: this.store.under, say: 'One bait for all four tip-ups' }];
    const L = LURES[this.store.lure], ok = l => l.filter(i => this.allowed(i)), one = !!this.perch || this.show && !this.show.two;
    return [{ id: 'jig', name: 'Your jig', list: ok(L.takes), none: L.own ? null : 'No bait', on: this.jigBait, say: L.small ? `${L.name}. Too small for a hot dog` : L.name }, ...(one ? [] : [{ id: 'two', name: 'Second rod', list: ok(TWO), none: 'Put it away', on: this.store.bait === 'off' ? null : this.store.bait, say: 'It hangs a foot off the bottom while you jig' }])];
  }
  openBait(rod) { const R = this.rods; this.rod = R.some(r => r.id === (rod ?? this.rod)) ? rod ?? this.rod : R[0].id; this.drawBait(); if (this.sheet !== 'bait') this.open('bait', $('b-bait')); }
  drawBait() { this.ui.baits(this.rods, this.rod, id => { this.rod = id; this.drawBait(); $('k-rod').querySelector('[aria-pressed=true]').focus(); }, id => this.pickBait(id)); }
  pickBait(id) {
    if (this.rod === 'two') this.setBait(id ?? 'off'); else if (this.rod === 'flag') { this.store.under = id; save(this.store); } else { this.store.tips[this.store.lure] = id; this.setLure(this.store.lure); }
    this.audio.tick(0.1); this.close();
  }
  setBait(id) { this.store.bait = id; save(this.store); this.layTwo(); this.drawTackle(); }
  drawTackle() { this.ui.tackle(ownLures(this.store), this.store.lure, this.jigBait, this.store.bait, id => this.setLure(id)); }
  // Set the second rod over its own hole, with fresh bait.
  layTwo() { if (this.store.bait !== 'off' && !this.allowed(this.store.bait)) { this.store.bait = this.allowed('shiner') ? 'shiner' : 'waxworm'; this.drawTackle(); } const on = this.store.bait !== 'off' && (!this.show || this.show.two) && (!this.surv || this.surv.bait > 0), quick = this.surv ? SURVIVAL.bites : 1; if (this.sim) this.sim.pace = (on ? 1 : SOLO) * quick; this.two = on ? new Deadstick({ zone: this.spot, time: this.time, rng: this.rng, difficulty: this.hardness(), bait: this.store.bait, air: this.felt }) : null; if (this.two) this.two.sim.pace *= quick; this.stock(); if (this.two && this.roam && !this.show && !this.perch) this.two.sim.setCrowd(this.roam.crowd(this.spot.id)); if (this.two && this.show?.kit.has('tipup')) this.two.sim.patience = 7; this.world.setSecond(on); $('b-two').hidden = true; }
  clearTwo() { this.two = null; if (this.atTwo) { this.atTwo = false; this.world.lure.userData.pick(this.store.lure, this.jigBait); } this.world.setSecond(false); $('b-two').hidden = true; }
  // The heaviest fish in the journal hangs on the wall.
  goInside(on) { if (on) this.world.shanty.hang(Object.entries(this.store.journal).filter(e => e[1].best).sort((a, b) => b[1].best.weight - a[1].best.weight)[0]?.[0]); if (on) this.world.shanty.decorate({ ...this.store.fry.up, ...(this.store.fry.up.wall === 'thief' && { won: this.store.thief.won }) }); this.world.goInside(on); this.audio.setInside(on && this.world.shanty); }
  setLake(id) { const was = this.lake; this.lake = lakeIn(id, monthOf(this.store)); const moved = this.lake !== was; if (moved) { this.air = rollWeather(this.rng, this.lake, this.time); this.mild = this.rng.range(-MILD, MILD); this.shift = this.airLeft = this.before = null; this.aurora = this.rng.chance(AURORA); } this.store.lake = id; this.world.setMonth(monthOf(this.store)); this.world.setLake(this.lake); $('where').textContent = this.lake.name; const ev = this.eventAt(id); $('b-ev').hidden = !ev; if (ev) { $('b-ev').firstElementChild.textContent = ev[0]; $('b-ev').lastElementChild.textContent = ev[1]; } this.setSpot((this.lake.spots.find(s => s.id === this.store.spots[id]) ?? this.lake.spots[2] ?? this.lake.spots[0]).id); this.checkIn(); }
  perchHere() { return perchReady() && this.lake.id === 'winnie'; }
  // Each event has one lake, and its button shows only there. The lake map says which lakes have one.
  eventAt(id) { return id in TRIPS ? ['Survival', 'One day, out and back'] : id === HOUSE ? ['Pike spearing', this.spearOpen() ? 'A dark house on Wahkon Bay' : 'Locked. Win it in Survival'] : id === 'gull' ? ['Extravaganza', 'The big contest'] : id === 'winnie' && perchReady() ? ['Perch Power Hour', 'Late March on Winnie'] : null; }
  setSpot(id) { if (this.surv) this.spot = typeof id === 'object' ? id : placeOf(id, this.surv.lake); else { this.spot = this.lake.spots.find(s => s.id === id); this.store.spots[this.lake.id] = id; save(this.store); } this.world.setSpot(this.spot); this.dressUp(); this.setAir(this.air); this.ui.soon = Object.keys(this.spot.fish); this.ui.paintNext(); this.audio.loons = !!this.spot.loons; this.audio.hear = this.spot.hear ?? this.lake.hear; this.audio.wet = !!this.lake.look.wet; this.drawSpots(); }
  drawSpots() { if (!this.free) return; this.ui.spots($('spots'), this.lake, this.spot.id, this.time, this.felt, this.store.journal, id => { this.audio.start(); this.setSpot(id); }); this.ui.spots($('spots2'), this.lake, this.next ?? this.spot.id, this.time, this.felt, this.store.journal, id => { this.next = id; this.drawSpots(); }); }
  // The Android app knows when Android closed it on the player, and why.
  showStops() { const s = window.IceApp?.stops?.() ?? '', e = $('s-stops'); e.hidden = !s; e.textContent = `The app closed by itself. If it keeps happening, send a picture of this.\nVersion ${VERSION}\n${s}`; }
  // Each page of the journal opens by its own name too. That does not change the page the Journal button goes back to.
  open(id, from) { const page = BOOK.includes(id) ? id : null; if (page) id = 'journal'; this.rulesMap = null; if (this.sheet) $(this.sheet).hidden = true; if (this.sheet === 'ev') this.evView = null; if (this.sheet === 'town') this.townShut(); this.sheet = id; if (id === 'settings') { this.showStops(); this.drawTips(); } if (id === 'carry') { $('y-code').value = pack(this.store); $('y-say').textContent = ''; $('y-log').hidden = this.store.log.pages.reduce((a, p) => a + p.fish.length, 0) <= CARRY.fish; $('y-log').textContent = `The code holds your last ${CARRY.fish} fish in full. For the rest of your last ${CARRY.pages} days it holds a count, and nothing from before that. That keeps it short enough to paste. This copy keeps its whole log.`; } this.from = from; if (id === 'journal') { this.ui.journal(this.store); const was = this.pageNow; this.page(page ?? was ?? (this.store.landed ? 'fish' : 'manual')); if (page) this.pageNow = was; } if (id === 'map') { this.mapFrom = from; this.showPin(this.lake.id); } if (id === 'move') { this.next = this.spot.id; this.drawSpots(); } $(id).hidden = false; ($(id).querySelector('[aria-pressed=true]') ?? $(id).querySelector('input,button')).focus(); $(id).firstElementChild.scrollTop = 0; }
  async copyJournal() {
    const t = $('y-code'); t.value = pack(this.store); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch { /* leave it selected */ } }
    $('y-say').textContent = ok ? 'Copied. Paste it into the other copy of the game' : 'Hold your finger on the code, then choose Copy';
  }
  // Replaces this copy's journal, and keeps the old one in storage.
  loadJournal() {
    const j = unpack($('y-code').value); if (!j) return void ($('y-say').textContent = 'That is not a journal code. Paste the whole code');
    const n = collected(j.journal), was = collected(this.store.journal);
    if (was && !this.sure) { this.sure = true; $('y-load').textContent = 'Yes, replace mine'; return void ($('y-say').textContent = `This code has ${n} sizes and ${j.points} points. Yours has ${was} sizes and ${this.store.points} points. Replace yours?`); }
    try { localStorage.setItem('icebound.v1.old', JSON.stringify(this.store)); } catch { /* storage is off */ }
    Object.assign(this.store, j); if (this.surv) this.store.survival.open = this.surv; mend(this.store); if (this.state === 'menu') this.showMonth(); this.setThief(); settle(this.store); tidyPicks(this.store); reward(this.store); this.purse(); this.drawDay(); this.dressUp(); save(this.store); this.calm(); this.ui.journal(this.store); this.drawSpots(); $('y-say').textContent = `Journal loaded. ${n} sizes and ${j.points} points`;
  }
  calm() { this.sure = false; $('y-load').textContent = 'Load this code'; }
  // The Back button on a phone. False means there is nothing to back out of.
  goBack() { if (this.entering) return true; if (this.sheet) this.close(); else if (this.state === 'menu') return false; else if (this.state === 'catch') this.release(); else this.pause(!this.paused); return true; }
  showPin(id) { this.pin = id; this.ui.map(id, this.store.journal, i => this.showPin(i)); const ev = this.eventAt(id); $('l-ev').hidden = !ev; $('l-ev').textContent = ev ? id in TRIPS ? 'Survival trips start here' : id === HOUSE ? (this.spearOpen() ? 'Your dark house is here' : 'Win Survival on two lakes to spear pike here') : `Home of the ${ev[0]}` : ''; }
  close() { if (!this.sheet) return; if (this.sheet === 'journal' && this.rulesMap) { const { id, from } = this.rulesMap; this.rulesMap = null; this.open('map', from); return this.showPin(id); } if (this.sheet === 'town') this.townShut(); $(this.sheet).hidden = true; this.sheet = null; this.calm(); const ev = $('ev').hidden && this.evView; this.next = null; this.from?.focus(); if (this.state !== 'menu' && !this.paused) document.activeElement?.blur(); if (ev) this.evClosed(); }
  go(s) { this.state = s; this.t = 0; if (!this.free) this.pills({}); this.prompt(); }
  begin() {
    this.ui.show('tens', false);    $('menu').hidden = true; this.ui.show('hud', true); this.world.ground.setDrilled(false); this.lure = new Lure(this.spot.depth, this.kit()); this.clearTwo(); this.iceIn = Math.round(this.rng.range(...this.spot.ice)); this.world.ground.setIce(this.iceIn); this.sim = new FishSim({ zone: this.spot, time: this.time, rng: this.rng, difficulty: this.hardness(), air: this.felt }); this.skySaid = false;
    this.herd();
    this.count ??= 0; this.broke = 0; this.dropping = false; this.depthMemo = null; this.cut = 0; this.rpm = 0; this.scoops = 0; this.ui.hist.length = 0; this.world.faceHole(); this.fight = null; this.world.setFish(null);
    document.activeElement?.blur(); for (let i = 0; i < 4; i++) this.audio.crunch(0.1 + i * 0.52, 0.22 + i * 0.03); this.cup = null; this.asked = false; this.ui.text('count', `${this.count} landed`); if (this.mode === 'flag') return this.startFlags(); this.flags = null; this.goInside(this.mode === 'house'); this.world.openYard(false);
    if (!this.rented()) { this.setAuger(); return this.go('drill'); }
    const G = this.world.ground; G.setDrilled(true); G.setFloat(1); G.setSlush(0.25); this.go('skim');
  }
  // Some lakes have a school that travels. A new trip starts a new one.
  herd() {
    if (this.mode === 'flag' || this.time === 'night' || !this.lake.roam) return void (this.roam = null);
    if (this.roam?.plan !== this.lake.roam) this.roam = new Roam(this.lake.roam, this.rng); this.roam.arrive(this.spot.id); this.sim.setCrowd(this.roam.crowd(this.spot.id));
  }
  watchSchool(dt) {
    const move = !this.show && !this.perch && this.roam?.update(dt, this.spot.id); if (!move) return;
    const { fish, word } = this.lake.roam, c = this.roam.crowd(this.spot.id);
    for (const s of [this.sim, this.two?.sim]) if (s) { s.setCrowd(c); if (move === 'gone') for (const f of s.fish) if (f.species === fish && f.state !== 'strike') s.leave(f, 30); }
    if (move === 'gone') this.ui.say(`The ${word} moved off`, 6, '', 'Try another spot to find them'); else this.ui.say(`The ${word} are back`, 4);
  }
  // Outside the events, how you treated this lake shows in its fish
  get free() { return !this.show && !this.perch && !this.surv && !this.dark; }
  stock() {
    for (const s of [this.sim, this.two?.sim]) if (s) s.give = this.bought('tip') ? DOES.tip : 1; if (this.two) this.two.lure.kit = this.tune(BAITS[this.store.bait], true); if (!this.free) return;
    const w = waterAt(this.store, this.lake.id, this.spot.id, this.hardness()); for (const s of [this.sim, this.two?.sim]) if (s) Object.assign(s, w); this.setThief();
  }
  // The jig thief swims here if this is its spot. The events have none.
  setThief() { const A = this.free && thiefAt(this.store, this.lake.id, this.spot.id); for (const s of [this.sim, this.two?.sim]) if (s) { s.thief = A ? sizeOf(A) : null; if (!A) s.fish = s.fish.filter(f => !f.thief); } }
  // A pike bit the line and has what was on it. Easy come, easy go: you always have another.
  robbed(f) {
    const new1 = !this.store.thief.at, n = steal(this.store, this.lake.id, this.spot.id, this.store.lure, () => this.rng.next()); save(this.store); this.setThief(); const S = this.sim;
    S.fish.forEach(o => S.leave(o, 14)); if (!f.thief) S.fish.push({ ...S.makeFish('pike'), ...S.thief, thief: true, x: 0.6, z: 0.3, depth: this.lure.depth, speed: 1, mood: 1, interest: 0, t: 0 }); const T = S.fish.find(o => o.thief); if (T) { S.leave(T, 30); T.speed = 4.5; } S.pulse.length = 0; S.tug = 0; S.quiet = 0;
    this.audio.snap(); this.input.buzz([160, 40, 60], 1, this.set.haptics); this.nib = 0; $('b-act').classList.remove('hot'); this.reset(); this.ui.say(new1 ? 'A pike took your jig!' : 'The thief got another one!', 6, 'big', new1 ? 'Bit it clean off. It will hang around here. Tie on something bigger' : `That makes ${count(n)}. Tie on something bigger`);
  }
  // Cook and sell what is in the pail. The fry opens when you walk in, or, if the app was
  // closed out on the ice, the main menu says it for a while.
  comeHome() {
    const s = this.store, had = !!s.keep.open, r = headHome(s), sold = sellPail(s, r?.lb ?? 0), won = settle(s), gear = prizes(won); if (sold.cash) toFry(s); if (had) s.fry.fresh = false; cashIn(s); payBack(book(s)); if (had || won.length) save(s); if (won.length) this.ui.score(s); this.purse();
    const news = [won.length && `Challenge: ${won.map(g => g.name).join(', ')}.`, gear && `${gear.title}: ${gear.text}.`].filter(Boolean).join(' '), away = this.state !== 'menu' && sold.cash; this.fry = sold.cash ? { ...sold, say: r.say, news } : null; this.fryUp = !!away;
    this.sayNews(away ? '' : [r?.say, sold.cash && `The fry paid $${sold.cash}.`, news].filter(Boolean).join(' ')); this.drawDay();
  }
  showFry() { if (this.fryUp) { this.fryUp = false; this.townOpen('fry'); } }
  toMenu() { this.pause(false); this.dismount(); this.comeHome(); this.trip = newTrip(); this.world.peek = null; this.endShow(); this.endPerch(); this.endSurv(); this.endSpear(); this.pail = []; this.clearTwo(); this.flags = null; this.cup = null; this.fading = 0; $('fade').classList.remove('on'); $('mark').hidden = true; this.world.openYard(false); this.ui.show('tens', false); this.ui.show('hud', false); $('card').hidden = true; this.fight = null; this.world.setFish(null); this.world.ground.setDrilled(false); this.world.faceHole(); this.audio.setAuger(0, 0); this.ui.hush(); this.count = 0; this.roam = null; this.drawSpots(); this.goInside(this.mode === 'house'); this.ui.score(this.store); this.aurora = this.rng.chance(AURORA); this.setAir(this.shift || this.rng.chance(0.5) ? this.air : nextWeather(this.rng, this.lake, this.time, this.air, this.before)); $('menu').hidden = false; this.go('menu'); this.checkIn(); $('go').focus(); }
  pause(on) { if (on && (this.state === 'menu' || this.entering || this.state === 'results')) return; this.paused = on; this.leaving = false; $('leave').textContent = this.surv ? 'Save and leave' : 'Main menu'; this.audio.suspend(on); $('pause').hidden = !on; $('pail').hidden = !this.pail.length; $('pail').textContent = `In the pail: ${tally(this.pail)}${this.free && this.store.keep.day.kept.length > this.pail.length ? `. Kept today, on every lake: ${tally(this.store.keep.day.kept)}` : ''}`; $('p-goal').hidden = !this.surv; if (this.surv) $('p-goal').textContent = this.goalSays(); if (on) { this.audio.setAuger(0, 0); $('resume').focus(); } else { this.close(); document.activeElement?.blur(); if (!$('card').hidden) $('c-go').focus(); } }
  // What the action button does right now
  prompt() {
    const up = this.flagSeen(), S = this.show, early = S && S.kind !== 'practice' && S.C.t < 720, L = { ride: 'Ride', stroll: 'Walk', toss: 'Toss', ceremony: S?.E.years.length ? 'Skip' : null,  sit: up ? 'Run' : 'Sip', run: 'Run', kneel: 'Set hook', drill: 'Drill', skim: S ? 'Clear' : 'Skim', ready: early ? 'Check depth' : 'Drop', fish: this.dropping ? 'Stop' : 'Set hook', fight: 'Land' }[this.state], d = this.input?.device ?? 'touch';
    this.ui.text('act-l', L ?? ''); this.ui.text('reel-l', this.flags ? 'Pull' : 'Reel'); this.ui.text('out-l', this.state !== 'fight' ? 'Let out' : this.flags ? 'Squeeze' : 'Thumb'); this.ui.text('drag-l', this.flags ? 'Grip' : 'Drag'); $('b-act').hidden = !L || (this.state === 'fight' && !this.fight?.atHole); document.body.dataset.state = this.state;
    const act = this.ui.name(d, 'act');
    const m = { drill: d === 'touch' ? 'Hold Drill' : d === 'pad' ? 'Hold A to drill' : 'Hold Space to drill', skim: S ? `The hole skinned over. ${act} to clear it with your ${S.kit.has('chisel') ? 'chisel' : 'boot heel'}` : this.rented() && !this.scoops ? `The resort drilled your holes. ${act} to skim the slush` : `${act} to skim the slush`, ready: early ? `${act} to check your depth. Keep baited lines up until the cannon` : `${act} to drop the jig` }[this.state];
    if (m) this.ui.say(m, 99);
  }
  // Say something Minnesotan about the one that got away. Lines come from a shuffled
  // pile, so none repeats until all of them have had a turn.
  gotAway(why, weight = 0) {
    const big = weight > 4, pile = (this.piles ??= {})[big] ??= []; if (!pile.length) pile.push(...PHRASES.filter(p => big || !p.big).sort((a, b) => (big ? !!a.big - !!b.big : 0) || Math.random() - 0.5));
    let p = pile.pop(); if (p === this.lastWords && pile.length) p = pile.pop(); this.lastWords = p; this.ui.say(p.text, 3.4, 'big', why);
  }
  // A tip, said once and then saved as said. It counts when it has been up for half its time, so one that a
  // fish cuts short comes back later. Give a tip a new id when its words teach something new.
  tip(id, msg, secs = 6) { if (this.knows(id) || this.ui.sayT > 0.4) return false; this.telling = { id, msg, left: secs / 2 }; this.ui.say(msg, secs); return true; }
  // With tips off, the game acts as if you know them all
  knows(id) { return !this.set.tips || knows(this.store.taught, id); }
  learn(id) { if (this.knows(id)) return; const T = this.store.taught; T[id] = (T[id] ?? 0) + 1; save(this.store); }
  hearTip(dt) { const T = this.telling; if (!T) return; if (this.ui.sayT <= 0 || this.ui.cache['say-t'] !== T.msg) this.telling = null; else if ((T.left -= dt) <= 0) { this.telling = null; this.learn(T.id); } }
  // Turning tips on starts them over, or it would do nothing for someone who has had them all
  setTips(on) { this.set.tips = on; this.telling = this.tipAt = null; if (on) { this.store.taught = {}; this.store.spear.knows = false; } save(this.store); this.drawTips(); }
  drawTips() { const on = this.set.tips; $('s-tips').checked = on; $('s-tipsay').textContent = on ? `Each tip stops once you know it. You know ${known(this.store.taught)} of ${ALL.length}.` : 'Turn this on to get every tip again, from the start.'; }

  update(dt) {
    const inp = this.input.poll(dt), h = inp.hits, W = this.world, A = this.audio; this.t += dt;
    if (h.has('pause')) { if (this.sheet) this.close(); else this.pause(!this.paused); }
    if (h.has('back')) { if (this.sheet) { this.close(); if (this.surv) h.delete('back'); } else if (this.paused) this.pause(false); else if (this.state === 'catch') this.release(); }
    if (this.paused || this.entering || (this.sheet === 'ev' && (this.show || this.surv || this.dark) && this.state !== 'results')) { inp.look.x = inp.look.y = 0; return; }
    if (this.dark) { if (this.state === 'spear') this.tickSpear(dt, inp); return; }
    this.lookIdle = inp.looking || Math.abs(inp.look.x) + Math.abs(inp.look.y) > 0.0005 ? 0 : (this.lookIdle ?? 0) + dt;
    this.tickAir(dt); A.update(this.time, W.clock); this.ui.update(dt); this.hearTip(dt);
    const g = { look: inp.look, menu: this.state === 'menu', standing: this.state === 'drill' || this.state === 'skim', motion: this.set.motion, rumble: 0, rod: false, lift: inp.lift, load: 0, spring: { still: 0.27, tug: 0 }, slack: 0, reelSpin: 0, side: this.side, pull: this.pull, lureDepth: this.lure.depth, fishOn: false, auger: null, rpm: 0, fishPose: null, focus: 0, recenter: this.lookIdle > 2 && (inp.dragging || this.state === 'fight') || this.state === 'land' };
    if (g.menu) { g.look = { x: 0, y: 0 }; }
    this.tickFade?.(dt); if (!this.free && !(this.fading > 0)) this.tapPill(h); const act = h.has('act'); this[`on_${this.state}`]?.(dt, inp, act, g);
    if (this.show) this.tickShow(dt, inp, g); else if (this.perch) this.tickPerch(dt); else if (this.surv) this.tickSurv(dt);
    if (this.state === 'fight') this.turnDrag(dt, inp);
    this.pips(); if (this.flags) { this.mark(dt); g.flags = this.flags.tips; g.hand = ['fight', 'land'].includes(this.state); g.player ??= this.run; if (['fight', 'land', 'catch'].includes(this.state)) this.flagEvents(dt, false); }
    W.update(dt, g);
    // Change the view first, so the new one is drawn in this same frame
    if (h.has('view') || h.has('skip') && !this.show && !this.perch && ['ready', 'fish', 'fight'].includes(this.state)) this.nextView();
    if (['ready', 'fish', 'fight', 'land', 'sound'].includes(this.state)) { this.ui.text('ft', this.fight ? `${Math.max(0, this.fight.line).toFixed(0)}` : this.lure.depth.toFixed(this.lure.depth < 9.95 ? 1 : 0)); const at = this.fight ? { depth: Math.min(this.fight.line, this.spot.depth), bottom: this.spot.depth } : this.lure; if (this.flashing()) this.ui.flasher(dt, at, this.fight ? [] : this.echoes()); else if (this.eyes === 'off') this.ui.depth(dt, at); }
    this.lookBelow(dt);
  }

  // One press is one click. Hold it, and the clicks run after a moment.
  turnDrag(dt, inp) {
    const tap = inp.hits.has('tighter') - inp.hits.has('looser'), held = (inp.tighter > 0.5) - (inp.looser > 0.5); this.dragT = (this.dragT ?? 0) - dt; if (!tap && !(held && this.dragT <= 0)) return;
    this.dragT = tap ? 0.35 : 0.1; const v = clamp(this.drag + (tap || held) * DRAG.step, DRAG.min, DRAG.max); if (v === this.drag) return;
    this.drag = v; this.audio.detent((v - DRAG.min) / (DRAG.max - DRAG.min)); this.input.buzz(12, 0.3, this.set.haptics);
  }
  get thumbKey() { return { touch: this.flags ? 'Squeeze' : 'Thumb', pad: 'LB', keys: 'F' }[this.input.device]; }
  // Short lessons, each said once, when the fish makes the point for you.
  dragTips(F) {
    if (F.heft < 0.25) return; const drag = this.flags ? 'your grip' : 'the drag', run = F.state === 'run';
    if (F.fit(this.drag) === 'over') this.tip('over', `${this.flags ? 'Your grip' : 'The drag'} is in the red. Loosen it`, 4);
    if (!run && F.close > 0.3 && F.tired < 0.75 && this.drag > F.test * 0.45) this.tip('close', `Close to the hole. Loosen ${drag} a little`, 4);
    if (!run && F.tired > 0.65 && F.close === 0 && this.drag < F.test * 0.45) this.tip('tired', `It is tired. Tighten ${drag} and bring it in`, 4);
  }

  // What the flasher hears. Its beam is a cone, so deep fish show from farther out.
  // Big fish close to the middle come back strong. It cannot tell you the species.
  echoes() { const wide = this.bought('finder') ? DOES.finder : 1; return this.sim.fish.map(f => ({ depth: f.depth, big: wide > 1 && stars(f.species, f.length) > 3, power: clamp(1.15 - Math.hypot(f.x, f.z) / (2.6 + f.depth * 0.17) / wide) * clamp(0.42 + f.length / 38, 0, 1) })).filter(e => e.power > 0.04); }

  // The next auger you own. Only before the first cut.
  get auger() { return worn(this.store.event, 'auger'); }
  setAuger(id = this.auger) {
    this.store.event.wear.auger = id; $('b-aug').firstElementChild.textContent = GEAR[id].name; this.world.auger.pick(id.slice(6), AUGERS[id].turn); this.audio.kind = AUGERS[id].sound; if (this.sim) this.sim.calm = AUGERS[id].calm;
  }
  swapAuger() { const own = Object.keys(AUGERS).filter(id => owns(this.store.event, id)), id = own[(own.indexOf(this.auger) + 1) % own.length]; this.setAuger(id); save(this.store); this.audio.tick(0.1); this.ui.say(GEAR[id].name, 3, '', GEAR[id].does); }
  on_drill(dt, inp, act, g) {
    const A = this.audio, G = this.world.ground, start = this.t > 0.8, K = AUGERS[this.auger]; document.body.classList.toggle('boring', this.cut > 0.1 || !!this.broke); if (inp.hits.has('two') && this.cut <= 0.1 && !this.broke) this.swapAuger();
    if (!this.broke) {
      this.rpm += ((inp.act && start ? 1 : 0) - this.rpm) * Math.min(1, dt * (inp.act ? 3.4 : 5)); const bite = this.rpm > 0.3 ? this.rpm * (K.sound === 'hand' ? 0.75 + 0.45 * Math.sin(this.t * 6.2) : 0.8 + 0.2 * Math.sin(this.t * 7)) : 0;
      const inch = this.cut | 0; this.cut += bite * dt * K.pace * (this.surv ? biteOf(this.surv) : 1); A.setAuger(this.rpm, bite * (this.cut > 0.4 ? 1 : 0)); G.setSlush(Math.min(1, this.cut / 20));
      if (bite > 0.2) { if (Math.random() < dt * 60) this.world.bits.burst(0, 0.03, -1.62, 3, 0.5, 0.9, 0.012, 0.14); this.buzzT = (this.buzzT ?? 0) - dt; if (this.buzzT <= 0) { this.input.buzz(40, 0.25, this.set.haptics); this.buzzT = 0.12; } if ((this.cut | 0) !== inch || this.ui.sayT > 9) this.ui.say((this.cut | 0) === 1 ? '1 inch' : `${this.cut | 0} inches`, 3); }
      if (this.cut >= this.iceIn) { this.broke = 0.0001; G.setDrilled(true); G.setFloat(1); G.setSlush(clamp(this.iceIn / 24, 0.4, 1)); G.ripple(1); A.breakthrough(); if (this.surv) this.drilled(); this.world.shake = 1; this.world.bits.burst(0, 0.02, -1.62, 90, 0.75, 2.1, 0.02, 0.13); this.input.buzz([90, 40, 60], 1, this.set.haptics); this.ui.say(this.iceIn < 13 ? `Through. Only ${this.iceIn} inches` : this.iceIn > 28 ? `Through at last. ${this.iceIn} inches` : `Through. ${this.iceIn} inches of ice`, 2.8); }
      g.auger = this.cut * 0.0235;
    } else {
      this.broke += dt; this.rpm *= Math.exp(-dt * 2.4); A.setAuger(this.rpm, 0); const k = clamp((this.broke - 0.7) / 0.9); g.auger = this.iceIn * 0.0235 - k * k * 2.6;
      if (this.broke > 1.65) { this.broke = 0; A.setAuger(0, 0); g.auger = null; A.crunch(0, 0.2); this.go('skim'); }
    }
    g.rpm = this.rpm; g.rumble = this.rpm * (K.sound === 'gas' ? 1 : K.sound === 'electric' ? 0.45 : 0.15);
  }
  on_skim(dt, inp, act) {
    if (this.show) { this.skimT = (this.skimT ?? 0) - dt; return this.chisel(act); }
    if (act && (this.skimT ?? 0) <= 0) { this.skimT = 0.36; this.scoops++; this.audio.skim(); this.world.ground.setFloat(1 - this.scoops / 3); this.world.ground.ripple(0.8); this.world.bits.burst(0.05, 0.02, -1.62, 16, 0.9, 1.5, 0.017, 0.1); this.input.buzz(25, 0.3, this.set.haptics); }
    if ((this.skimT = (this.skimT ?? 0) - dt) <= 0 && this.scoops >= 3) { this.audio.crunch(0, 0.25); this.layTwo(); this.setLure(this.store.lure); this.go('ready'); }
  }
  // Watch the second rod. Returns true when you go to it.
  watchTwo(dt, inp, g) {
    const D = this.two; if (!D) return false; const A = this.audio, H = this.set.haptics, btn = $('b-two');
    for (const e of D.update(dt)) {
      if (e.type === 'nibble') A.tick(0.06);
      if (e.type === 'strike') { A.thump(0.28); this.input.buzz([40, 50, 40], 0.7, H); this.ui.say(`Second rod! ${this.input.device === 'touch' ? 'Tap the button' : this.input.device === 'pad' ? 'Y to grab it' : 'G to grab it'}`, 3, 'big'); }
      if (e.type === 'dropped') { this.ui.say('It stole the bait off your second rod', 2.6); D.rob(e.fish); if (this.surv) { this.surv.bait = Math.max(0, this.surv.bait - 1); if (!this.surv.bait) this.baitSay = ['That was your last bait']; } }
    }
    if (btn.hidden === !!D.striker) btn.hidden = !D.striker;
    g.second = { tug: D.tug, wet: D.rest <= 0 };
    if (!D.striker || !inp.hits.has('two')) return false;
    this.back = this.state; this.world.jigDown = this.back === 'fish'; const f = D.grab(); $('b-two').hidden = true; this.dropping = false; A.setHook(); this.ui.hush(); this.go('swap'); this.fade(() => { this.atTwo = true; this.world.sit(true); this.world.lure.userData.pick('hook', this.store.bait); this.world.faceHole(); this.hooked(f, {}, D.lure.depth); }); return true;
  }
  on_swap(dt, inp, act, g) { g.rod = !this.atTwo && this.back === 'fish'; g.lureDepth = this.lure.depth; }
  on_ready(dt, inp, act, g) {
    if (this.show && this.readyShow(dt, inp, act, g)) return;
    if (this.perch) this.pills({ 2: ['Get up', () => this.getUpPerch()] });
    const step = inp.hits.has('tighter') - inp.hits.has('looser'); if (step) { const l = ownLures(this.store); this.setLure(l[(l.indexOf(this.store.lure) + step + l.length) % l.length]); this.audio.tick(0.08); }
    if (inp.hits.has('two') && !this.two?.striker) this.openBait(); if (this.watchTwo(dt, inp, g)) return; this.sim.update(dt, this.lure); this.sim.drain(); if (this.sim.striker) this.sim.leave(this.sim.striker, 6);
    g.rod = true; if (this.surv) this.tellBait(); if ((act || inp.out) && this.surv && this.noLure()) return; if (act || inp.out) { this.dropping = !inp.out || act; this.go('fish'); this.ui.hush(); this.world.ground.ripple(0.7); this.audio.splash(0.25); } }

  on_fish(dt, inp, act, g) {
    const { sim, lure, audio: A } = this, S = this.set; let out = inp.out;
    if (this.show || this.perch) this.pills(this.dropping ? {} : { 2: ['Get up', () => (this.perch ? this.getUpPerch() : this.getUp())] });
    if (this.dropping) {
      const goal = this.depthMemo ?? this.spot.depth + SPARE; out = 1;
      if (inp.reel || lure.line >= goal - 0.05) { this.dropping = false; this.prompt(); } else if (act) { this.dropping = false; act = false; this.prompt(); }
    }
    if (this.watchTwo(dt, inp, g)) return; if (inp.reel && !this.dropping && lure.line <= 0) { sim.fish.forEach(f => f.state === 'strike' && sim.leave(f, 6)); this.go('ready'); g.rod = true; return; }
    const dep0 = lure.depth; lure.update(dt, inp.lift, inp.reel, out); this.spinSound(dt, inp.reel ? 11 : out && lure.depth > dep0 ? 15 : 0, 0.05);
    if (lure.touched) { A.bottom(); this.input.buzz(22, 0.35, S.haptics); this.tip('bottom', `Bottom at ${this.spot.depth} feet. Reel up a foot or two`, 6); }
    if (!this.dropping && !inp.reel && !inp.out && lure.line > 2) this.depthMemo = lure.line;
    sim.update(dt, lure); this.watchSchool(dt);
    for (const e of sim.drain()) {
      if (e.type === 'strike' && this.free && LURES[this.store.lure].small && (e.fish.thief || strikes(this.store, this.store.lure, e.fish.species, sim.odds.pike ?? 0, () => this.rng.next()))) return this.robbed(e.fish);
      if (S.assist && this.eyes !== 'off' && !sim.striker && e.fish.weight > 2.5) { const say = { called: 'Something heard that', look: e.fish.species === 'eelpout' ? 'A mark on the bottom. Keep pounding' : e.fish.sp.move === 'chase' ? 'Something big came to look. Keep it moving' : 'Something big came to look. Go easy', balk: 'It backed off. Change how you jig', back: 'It likes that', turned: 'It turned away. Jig again' }[e.type], k = `see-${e.type}`; if (say && !this.knows(k)) { this.learn(k); this.ui.say(say, 2.6); } }
      if (e.type === 'balk' && S.assist && this.eyes !== 'off') this.tip('balk', 'It backed off. The journal says how each fish likes the jig', 5);
      if (e.type === 'nibble') { this.nib = 1.3; A.tick(0.1); this.input.buzz(18, 0.25, S.haptics); if (S.assist && !this.knows('nib')) { this.learn('nib'); this.ui.say('Nibble. Hold still', 1.6); } }
      if (e.type === 'strike') { this.nib = 2.5; A.thump(0.32); this.input.buzz([70, 30, 70], 0.9, S.haptics); e.fish.told = S.assist && toldBite(this.store.landed, () => this.rng.next()); if (!e.fish.told) this.ui.hush(); else this.ui.say(this.input.device === 'touch' ? 'Fish on! Swipe up' : `Fish on! ${this.input.device === 'pad' ? 'A' : 'Space'} to set the hook`, 2.4, 'big'); }
      if (e.type === 'dropped') { this.gotAway('It let go. Keep jigging', e.fish.weight); this.spend('bait'); }
    }
    this.nib = Math.max(0, (this.nib ?? 0) - dt); $('b-act').classList.toggle('hot', !!sim.striker?.told); g.focus = clamp(this.nib);
    const swipe = sim.striker && sim.striker.strikeT > 0.12 && inp.liftVel > 3.2;
    let kick = 0; if (act || swipe) { kick = 1; A.setHook(); this.jerk = 0.28; }
    this.jerk = Math.max(0, (this.jerk ?? 0) - dt);
    const f = sim.striker; const auto = f && f.selfRoll == null ? (f.selfRoll = this.rng.chance(f.sp.strike.selfHook), false) : f?.selfRoll && f.window < 0.25;
    if (kick || auto) {
      const r = sim.setHook();
      if (r.fish?.thief && this.free && LURES[this.store.lure].small) return this.robbed(r.fish); if (r.fish) return this.hooked(r.fish, g);
      if (r.reason === 'missed') this.gotAway('You missed it', f?.weight); else if (r.reason === 'early') this.ui.say('Too soon. Wait for the pull', 1.8); else this.ui.hush();
    }
    this.quiet = sim.quiet; this.slowDay(Math.min(sim.quiet, this.two?.sim.quiet ?? Infinity));
    if (this.t > 24 && !this.dropping && !this.perch && !this.skySaid && this.ui.sayT <= 0.4) { this.skySaid = true; const w = this.skyTip(); if (w) this.ui.say(WEATHER[this.airNow].label, 6, '', w); }
    if (this.t > 6 && sim.thief) this.tip('thief', LURES[this.store.lure].small ? 'The jig thief lives here. Try something bigger' : 'The jig thief lives here. Watch for a big mark', 5);
    if (this.t > 34 && LURES[this.store.lure].pops && sim.odds.pike > 0.4) this.tip('pops', 'This is pike water. Four hard pops can call one in', 6);
    if (this.t > 34 && LURES[this.store.lure].pounds && sim.odds.eelpout > 0.4) this.tip('pound', 'This is eelpout water. Let the lure pound the bottom', 6);
    if (this.flashing() && lure.line > 6 && sim.fish.some(f => f.high && f.state === 'roam' && Math.hypot(f.x, f.z) < 3)) this.tip('high', 'A mark right under the ice. Reel up to it', 5);
    if (this.t > 45) this.tip('swap', 'Want another lure? Reel all the way up', 5);
    if (lure.line > 3 && !lure.onBottom && !this.dropping) {
      if (this.tip('jig', `${this.ui.name(this.input.device, 'rod')} to lift the jig, then let it fall`, 7)) this.tipAt = this.t; else if (this.knows('jig') && this.t - (this.tipAt ?? 0) > 16) this.tip('pause', 'Jig a few times, then hold still. Most fish hit on the pause', 7);
    }
    g.rod = true; g.lift = this.jerk > 0 ? 1.15 : inp.lift < REST ? REST * (inp.lift - LOW) / (REST - LOW) : inp.lift; g.reelSpin = inp.reel ? -13 : out ? 17 : 0; g.lureDepth = lure.depth;
    const acc = clamp(-lure.vel * 0.075, -0.3, 0.5); g.spring = { still: lure.slack > 0.12 || lure.onBottom ? -0.1 : 0.27 + acc, tug: sim.tug }; g.load = Math.max(0, sim.tug - 0.55) * 1.6 + Math.max(0, acc) * 0.5; g.slack = lure.slack + (lure.onBottom ? 0.25 : 0) + Math.max(0, -sim.tug); this.pull *= Math.exp(-dt * 3); g.pull = this.pull;
  }
  spinSound(dt, rate, vol) { if (!rate) return; this.click += dt * rate; if (this.click > 1) { this.click %= 1; this.audio.clickReel(vol); } }

  hooked(fish, g, depth = this.lure.depth) {
    if (this.show || this.surv) { this.pills({}); this.spend('bait'); } this.fight = new Fight({ fish, depth, rng: this.rng, difficulty: DIFFICULTY[this.hardness()], strong: (this.bought('line') ? DOES.line : 1) * (this.surv ? holdOf(this.surv) : 1), teeth: this.bought('leader') ? DOES.leader : 1 }); this.barely = 0; this.caughtAt = depth; this.world.setFish(fish.species, fish.length); this.jerk = 0; $('b-act').classList.remove('hot');
    this.go('fight'); this.ui.show('tens', true); this.input.buzz(120, 1, this.set.haptics); this.toldRun = false; g.rod = true; g.lift = 1; g.load = 2; g.fishOn = true; g.spring = { still: 1, tug: 0 };
    this.ui.say(fish.weight > 5 ? 'That is a good one' : 'Hooked', 1.6, fish.weight > 5 ? 'big' : '');
  }
  on_fight(dt, inp, act, g) {
    const F = this.fight, A = this.audio, H = this.set.haptics, was = F.atHole, brew = this.flags && COFFEE[this.store.coffee], b = brew ? this.buzzed() : 0; F.update(dt, { reel: inp.reel, lift: inp.lift, drag: this.drag, thumb: inp.out > 0.5 ? 1 : 0, might: b * (brew?.might ?? 0), shaky: b * (brew?.shaky ?? 0) + this.chill() * 0.8 });
    if (brew?.shaky) g.lift = clamp(inp.lift + b * 0.05 * Math.sin(this.t * 31) * (0.6 + 0.4 * Math.sin(this.t * 5)));
    if (act && F.atHole) F.land();
    if (F.slip > 0.15) { this.zip = (this.zip ?? 0) + dt * (9 + F.slip * 5); if (this.zip > 1) { this.zip %= 1; A.zing(F.slip, F.thumb); } this.hum = (this.hum ?? 0) - dt; if (this.hum <= 0) { this.input.buzz(30, clamp(0.2 + F.slip * 0.08 + F.thumb * 0.25), H); this.hum = 0.09; } } else this.spinSound(dt, inp.reel ? 12 : 0, 0.06);
    // A thumb down in a run: a knock as it lands, then a groan that climbs until the fish turns.
    if (F.thumb && !this.pressed) { A.press(); this.input.buzz(35, 0.7, H); } this.pressed = F.thumb;
    if (F.thumb && F.turn > 0 && (this.groanT = (this.groanT ?? 0) - dt) <= 0) { this.groanT = 0.1; A.groan(F.turn); this.input.buzz(45, 0.35 + F.turn * 0.5, H); }
    if (F.strain > 0.1 && Math.random() < dt * 14) { A.creak(F.strain); this.input.buzz(25, 0.8, H); }
    for (const e of F.drain()) {
      if (e.type === 'run' && F.fish.weight > 1.3 && !this.toldRun) {
        // Once a fight, and not for good. The thumb button lights up for every run.
        const k = F.heft > 0.1 && !this.knows('turned') && !this.knows('thumb') ? 'thumb' : 'run';
        if (!this.knows(k)) { this.toldRun = true; this.learn(k); this.ui.say(k === 'thumb' ? `It is running. Hold ${this.thumbKey} to turn it` : this.flags ? 'It is running. Let the line slide' : 'It is running. Let the drag give line', 1.8); }
      }
      if (e.type === 'turned') { A.thump(0.45); this.input.buzz([90, 40, 90], 1, H); this.learn('turned'); this.ui.say(`Turned! ${this.flags ? 'Pull' : 'Reel'}!`, 1.6, 'big'); if (F.line < 9) this.world.ground.ripple(0.8); }
      if (e.type === 'nod') { A.thump(0.3); this.input.buzz([40, 40, 40], 0.8, H); this.nod = 0.45; if (!this.knows('nod')) { this.learn('nod'); this.ui.say('It is about to run. Let go of the reel', 1.6); } }
      if (e.type === 'again') { this.input.buzz(120, 1, H); this.ui.say(F.chain > 1 ? 'And again!' : 'It is going again!', 1.6); }
      if (e.type === 'wake') { A.thump(0.5); this.input.buzz([60, 30, 120], 1, H); this.ui.say('It just woke up!', 1.8, 'big'); }
      if (e.type === 'charge') { this.input.buzz([25, 60, 25], 0.5, H); this.ui.say(`It is coming at you. ${this.flags ? 'Pull' : 'Reel'}!`, 1.9, 'big'); }
      if (e.type === 'dive') { this.ui.say(F.dived > 1 ? 'Back down it goes. Let it go!' : 'It saw the light. Let it go!', 2, 'big'); A.splash(0.9); this.world.ground.ripple(1); this.world.bits.burst(0, 0, -1.62, 26, 0.6, 1.4, 0.014, 0.1); this.input.buzz(200, 1, H); }
      if (e.type === 'barely') this.barely = 1.7;
      if (e.type === 'teeth') { this.ui.say('Teeth on the line. Ease off', 2.4); this.input.buzz([20, 30, 20, 30, 20], 0.7, H); }
      if (e.type === 'surface') { A.splash(0.45); this.world.ground.ripple(1); }
      if (e.type === 'bolt') { this.ui.say('Not ready yet. Off it goes', 2); A.splash(0.8); this.world.ground.ripple(1); this.world.bits.burst(0, 0, -1.62, 26, 0.6, 1.4, 0.014, 0.1); this.input.buzz(90, 1, H); }
    }
    if (this.barely > 0 && (this.barely -= dt) <= 0) this.ui.say('Barely hooked. Go easy', 2.6); this.nod = Math.max(0, (this.nod ?? 0) - dt);
    if (F.atHole !== was) { this.prompt(); if (F.atHole && !F.result) this.ui.say(`At the hole. ${this.input.device === 'touch' ? 'Tap Land' : this.input.device === 'pad' ? 'A to land it' : 'Space to land it'}`, 3); }
    if (F.t > 2.2 && F.t < 2.3) this.tip('reel', this.input.device === 'touch' ? `Hold ${this.flags ? 'Pull' : 'Reel'}. Ease off when it runs` : `Hold ${this.ui.name(this.input.device, 'reel')} to ${this.flags ? 'pull' : 'reel'}. Ease off when it runs`, 5);
    this.dragTips(F);
    this.side = -Math.PI / 2 + 1.2 * Math.sin(F.side);     // keep the fish on the far side, where it can be seen
     this.pull += (clamp(0.25 + F.reach * 0.3) - this.pull) * Math.min(1, dt * 3);
    Object.assign(g, { rod: true, fishOn: true, side: this.side, pull: this.pull, load: F.tension + (this.nod ? 2.6 * Math.abs(Math.sin(this.nod * 14)) : 0), spring: { still: 0.5 + F.tension * 0.3, tug: 0 }, slack: F.tension < 0.3 ? 0.8 : 0, reelSpin: F.slip > 0.15 ? 6 + F.slip * 5 : inp.reel ? -14 : 0, lureDepth: 9, rumble: F.strain * 0.5 });
    const run = F.state === 'run', sg = Math.sign(F.spin) || 1; g.fishPose = { mode: F.line < 9 ? 'under' : 'deep', down: Math.max(0, F.line - 1.2), reach: F.atHole ? 0.03 : clamp(0.04 + F.reach * 0.17, 0.04, 0.7), swing: sg * (F.atHole ? 0.25 : run ? 1.15 : 0.4), tilt: F.atHole ? 0.85 : 0.2, beat: run ? 15 : 7, bend: run ? 0.16 : 0.1 };
    if (F.line < 3 && run && Math.random() < dt * 5) { this.world.ground.ripple(0.6); }
    this.ui.tension(dt, F, this.drag, inp.reel, !!this.flags);
    if (F.result && this.surv) this.wearLine(F);
    if (F.result === 'landed') { this.ui.show('tens', false); A.splash(1); if (this.world.rod.fretted && !this.flags) A.twang(); this.world.ground.ripple(1); this.world.bits.burst(0, 0.02, -1.62, 60, 0.6, 1.9, 0.014, 0.12); this.input.buzz([60, 40, 60], 0.8, H); this.ui.hush(); this.go('land'); }
    else if (F.result) { this.ui.show('tens', false); A.snap(); this.barely = 0; const cut = F.result === 'broke' || F.result === 'bitten', more = cut && F.fish.thief && this.free ? steal(this.store, this.lake.id, this.spot.id, this.atTwo || this.flags ? 'hook' : this.store.lure, () => this.rng.next()) : 0; if (more) save(this.store); if (cut) this.spend('lure'); this.input.buzz(60, 0.5, H); this.reset(); this.gotAway(more ? `The jig thief has ${count(more, 'hook')} now` : { broke: 'The line parted. You tied on a new one', bitten: 'Bit clean through the line. You tied on a new one', pulled: 'The hook tore out. Ease off when it runs' }[F.result] ?? 'It threw the hook. Keep the line tight', F.fish.weight); }
  }
  on_land(dt, inp, act, g) {
    const k = clamp(this.t / 1.7), f = this.fight.fish; g.rod = k < 0.5; g.lift = 1; g.load = 1.5; g.fishOn = true; g.lureDepth = 9; g.fishPose = { mode: 'out', k, beat: 16 * (1 - k) + 5, bend: 0.17 - k * 0.09, curl: 0 };
    if (k > 0.2 && k < 0.8 && Math.random() < dt * 30) { const p = this.world.fish.position; this.world.bits.burst(p.x, p.y, p.z, 1, 0.12, 0.1, 0.009, 0.05); }
    if (k >= 1) {
      const R = record(this.store, f, { time: this.clockTime, air: this.airNow, lake: this.lake.id, spot: this.spot.id, depth: this.spot.depth, down: Math.round(this.caughtAt), ice: this.iceIn, on: Date.now(), ...(this.flags ? {} : this.atTwo ? { on2: `${BAITS[this.store.bait].word} on the second rod` } : { lure: this.store.lure, tip: this.jigBait }) }, this.fight.worst < 0.15, this.flags && this.caughtBonus); this.count++; if (this.surv) this.holdPoints(R); if (this.free) { setOut(this.store, this.lake.id); const b = fedBonus(this.store, R.total); if (b) { this.store.points += b; R.total += b; R.rows.push(['Good supper last trip', b]); const now = rank(this.store.points); R.up ||= now.n > R.after.n; R.after = now; } } const loot = f.thief && this.free && this.store.thief.at ? nab(this.store) : null; if (loot) { this.store.points += loot.points; R.total += loot.points; R.rows.push(['The jig thief', loot.points]); const now = rank(this.store.points); R.up ||= now.n > R.after.n; R.after = now; this.setThief(); } this.scoreGoals(f, R);
      R.ranks = climb(this.store, this.lake.id, f.species, this.hardness()); this.risen = R.ranks.filter(q => !q.id || q.step === 2);
      $('c-stars').hidden = false; this.ui.catch(f, R); if (loot) { $('c-tag').textContent = 'You got the jig thief'; $('c-tag').hidden = $('c-than').hidden = false; const low = innerHeight < 480; $('c-stars').hidden = low; $('c-than').textContent = `It still had ${loot.jigs === 1 ? 'your jig' : loot.jigs === 2 ? 'both of your jigs' : `all ${loot.jigs} of your jigs`}${low ? '' : '. '}${low ? '' : loot.up ? 'A mount is up in your fish house' : 'The bait shop has your mount'}`; } if (this.show) { const S = this.show; S.landed++; if (R.best) S.personal = true; if (S.C.t >= 720) S.C.caught(f); this.verdict = { ok: this.lawShow(f) }; } else { $('c-keep').textContent = 'Keep it'; $('c-keep').className = ''; $('c-go').className = 'main'; this.ui.law(this.verdict = this.perch ? lawPerch(f, this.pail) : this.surv ? this.lawSurv(f) : this.advise(f, R, decide(this.store, this.lake.id, this.spot.id, f))); } this.logFish(f, this.verdict); if (this.surv) this.wantFish(f); save(this.store); this.ui.text('count', this.flags ? `${this.count} landed, ${this.spills} spilled` : `${this.count} landed`); $('card').hidden = false; $($('c-keep').classList.contains('main') && !$('c-keep').hidden ? 'c-keep' : 'c-go').focus({ preventScroll: true }); this.audio.landed(R.stars === 5 || R.up || this.risen.length > 0); this.go('catch'); this.flopAt = 0.7;
    }
  }
  on_catch(dt, inp, act, g) {
    const f = this.fight.fish, wild = clamp(1 - (this.t % 6 - this.flopAt) / 0.7) * (this.t % 6 > this.flopAt ? 1 : 0); if (wild > 0.95 && !this.flopped) { this.flopped = true; this.audio.flop(0.12 + Math.min(0.3, f.weight * 0.05)); this.input.buzz(30, 0.4, this.set.haptics); } if (wild < 0.1) this.flopped = false;
    this.spinCatch = (this.spinCatch ?? 0) * Math.exp(-dt * 0.8) + inp.look.x * 1.6; g.look = { x: 0, y: 0 }; g.fishPose = { mode: 'out', k: 1, beat: 3 + wild * 26, bend: 0.025 + wild * 0.15, curl: 0.06 * Math.sin(this.t * 0.8), turn: this.spinCatch }; g.lureDepth = 9; g.fishOn = true;
  }
  // Count this fish toward the challenges, and add any that it finished to the card.
  scoreGoals(f, R) {
    const s = this.store, rod = this.flags ? 'flag' : this.atTwo ? 'second' : 'jig'; R.streak = note(s, this.trip, f, { lake: this.lake.id, month: this.free ? monthOf(this.store) : null, time: this.clockTime, air: this.airNow, screen: this.flags ? null : this.eyes, rod, bait: this.flags ? s.under : this.atTwo ? s.bait : this.jigBait, clean: this.fight.worst < 0.15, old: !!DIFFICULTY[this.hardness()].old, lure: rod === 'jig' ? s.lure : null, spot: this.spot.id, event: !this.free });
    const won = settle(s, this.trip); const pay = won.reduce((a, g) => a + g.pts, 0); R.total += pay; if (won.length > 2) R.rows.push([`${won.length} challenges`, pay]); else for (const g of won) R.rows.push([`Challenge: ${g.name}`, g.pts]);
    $('c-than').hidden = won.length > 0 && innerHeight < 480;
    if (won.length) { const now = rank(s.points); R.up ||= now.n > R.after.n; R.after = now; } this.prize = prizes(won);
  }
  // Say what a challenge paid, or that you made a big rank, once the fish is off your hands
  showPrize() { if (this.risen?.length) this.ui.say(title(this.risen[0].lake, this.risen[0].step, this.risen[0].id), 5, 'big', this.prize ? `${this.prize.title}: ${this.prize.text}` : this.risen[1] ? `And ${title(this.risen[1].lake, this.risen[1].step, this.risen[1].id)}` : 'Tap Menu, then Ranks, to see them all'); else if (this.prize) this.ui.say(this.prize.title, 4, '', `${this.prize.text}. ${this.prize.where}`); this.prize = null; this.risen = null; }
  // The pages of the journal: the fish, the log of every day, the challenges, your gear, the rules and the manual
  page(id) {
    this.pageNow = id; document.querySelectorAll('[data-page]').forEach(b => b.setAttribute('aria-pressed', b.dataset.page === id)); for (const k of BOOK) $(k).hidden = k !== id; if (id === 'log') this.drawLog(); if (id === 'ranks') this.drawRanks(); if (id === 'gear') this.drawGear(); if (id === 'law') this.drawRules(this.lake.id); if (id === 'manual') this.drawManual(this.state === 'fight' ? 'drag' : this.chapter); if (id !== 'goals') return;
    const s = this.store, rows = Object.entries(GOALS).map(([k, g]) => ({ k, g, ...progress(k, s, this.trip), done: s.goals[k] })).sort((a, b) => !!a.done - !!b.done);
    const box = $('journal').firstElementChild, top = box.scrollTop;
    const list = l => h('ul.goals', null, l.map(({ g, n, of, done }) => h(`li${done ? '.done' : ''}`, null, h('b', null, `${done ? '★' : '☆'} ${g.name}`), h('span', null, g.text), h('small', null, [done ? 'Done' : of > 1 && `${n} of ${of}`, `${g.pts} points`, wonBy(g) && `wins ${wonBy(g)}`].filter(Boolean).join(', ')), !done && of > 1 && h('.meter', null, h('i', { style: `width:${n / of * 100}%` })))));
    $('goals').replaceChildren(h('p', null, `${rows.filter(q => q.done).length} of ${rows.length} done. Do them or don't. The fish won't mind.`),
      list(rows.filter(q => !q.g.run)), h('h3', null, 'In a row'), h('p', null, 'Another kind of fish from the same lake starts you over. A fish that gets away does not. Your streak waits for you when you leave.'), list(rows.filter(q => q.g.run))); box.scrollTop = top;
  }
  // A word on the card about what a fish is good for
  advise(f, R, v) { if (v.ok) v.why += R.stars > 3 ? '. A good one to let go' : (SUPPER.eat[f.species] ?? 0) >= 0.8 ? '. Good eating' : ''; return v; }
  // Into the pail. The pail empties when you head back to the main menu, but the day's record keeps every fish.
  keep() { if (this.show) return this.keepShow(); if (this.state !== 'catch' || !this.verdict?.ok) return; const f = this.fight.fish, goal = this.surv && goalOf(this.surv); const was = supper(this.pail); if (this.free) { const e = keepFish(this.store, this.lake.id, this.spot.id, f); if (!e) return this.release(); this.pail.push(e); } else this.pail.push({ id: f.species, length: f.length, weight: f.weight, ...(this.surv && { spot: this.surv.at }) }); this.line.fate = 'kept'; save(this.store); const enough = this.free && was < SUPPER.good && supper(this.pail) >= SUPPER.good; $('card').hidden = true; document.activeElement?.blur(); this.audio.thump(0.5); this.audio.flop(0.35); this.reset(); if (goal && this.tellGoal(goal)) return; this.prize || this.risen?.length ? this.showPrize() : this.ui.say(enough ? 'That makes a good supper' : 'In the pail', 3, '', tally(this.pail)); }
  release() { if (this.state !== 'catch') return; const kind = this.free && this.verdict?.ok && freeFish(this.store, this.lake.id, this.fight.fish); if (kind) save(this.store); $('card').hidden = true; document.activeElement?.blur(); this.audio.splash(0.6); this.world.ground.ripple(1); this.world.bits.burst(0, 0.01, -1.62, 30, 0.5, 1.2, 0.013, 0.1); this.reset(); this.prize || this.risen?.length ? this.showPrize() : kind && this.ui.say('Back it goes', 3, '', 'The lake will be better for it'); }
  reset() {
    this.fight = null; this.world.setFish(null); if (this.atTwo) { this.go('swap'); return this.fade(() => { this.atTwo = false; this.world.sit(false); this.world.lure.userData.pick(this.store.lure, this.jigBait); this.world.faceHole(); this.two?.rebait(); this.input.lift = REST; this.pull = 0; this.world.rod.end.set(0, -0.05, -1.62); this.go(this.back); }); }
    this.lure.reset(); this.pull = 0; this.world.rod.end.set(0, -0.05, -1.62); this.dropping = false; this.input.lift = REST; if (this.flags) { this.flags.reset(this.flags.tips[this.active]); this.leaveTip(); } else this.go('ready'); }
}

Object.assign(Game.prototype, Ride, FlagUp, ShowUp, PerchDay, Town, Rulebook, Manual, GearPage);
for (const M of [Logbook, RankPage, Survive, Dark]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(M));
// Phones get hot when a game draws as fast as the screen allows. This one draws 60
// frames a second while something needs it, 40 while you jig, 30 while you wait, 20 on the main
// menu, and none when paused or behind a page. Between frames it sleeps, so the screen's own
// pace (120 a second on many phones) does not keep the phone awake. A touch wakes it at once.
let game, last = performance.now(), slot = 1e3, drawn = false, nap = 0, asked = false, page = null, pageAt = 0;
let straight = true;          // no sleep since the last look at the clock, so the gap between the two is the screen's pace
const ask = () => { clearTimeout(nap); nap = 0; if (!asked) { asked = true; requestAnimationFrame(frame); } };
const sleep = ms => { if (game.manual) return; const t = ms - (performance.now() - last) - slot * 0.6; straight = t < slot * 1.6; if (straight) ask(); else nap = setTimeout(ask, t); };
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (nap) ask(); }, true);
// What you tap on a page can change the lake behind it
for (const n of ['click', 'input']) addEventListener(n, () => { if (game?.sheet) game.world.dirty = true; }, true);
// An error in one frame must not stop the ones after it
function frame(now) { asked = false; let ms = 33; try { ms = draw(now); } finally { sleep(ms); } }
// Returns how long to wait, counted from the last frame drawn
function draw(now) {
  const gap = now - last; if (straight) slot = Math.min(slot * 1.002, Math.max(4, now - (frame.at ?? now - 16))); frame.at = now;
  // A page over the main menu hides most of the lake. Once the view settles, the lake holds still behind it.
  const over = game.state === 'menu' && game.sheet; if (over !== page) { page = over; pageAt = now; }
  if ((game.still() || (over && now - pageAt > 1500)) && drawn) { if (gap > 30) { last = now; game.update(Math.min(0.05, gap / 1000)); if (game.world.dirty) { game.world.dirty = false; game.world.odd = 0; game.world.render(); } } return 33; }
  const fps = game.wantFps(now); if (gap < 1000 / fps - 2.5) return 1000 / fps;
  const due = Math.ceil((1000 / fps - 2.5) / slot) * slot; if (gap < 250) game.world.tune(gap > due * 1.3);
  last = now; game.update(Math.min(0.05, gap / 1000)); if (game.world.dirty) { game.world.dirty = false; game.world.odd = 0; } game.world.calm = game.state === 'menu'; game.world.render(); drawn = true; return 1000 / fps;
}

// Start in steps, and let the loading screen draw between them.
const rest = () => new Promise(done => requestAnimationFrame(() => setTimeout(done)));
const wait = ms => new Promise(done => setTimeout(done, ms));
async function start() {
  const step = async (k, name) => { $('l-bar').style.transform = `scaleX(${k})`; boot.mark(name); await rest(); };
  await Promise.race([document.fonts.load('700 1em "National Park"'), wait(600)]); await step(0.2, 'reading the journal');
  const store = load(), old = !store.landed && unpack(boot.old() ?? ''); if (old) { Object.assign(store, old); store.taught = credit(store); } boot.note(`${store.lake}, ${store.time}, ${store.mode}, ${store.month}, ${store.settings.view}, spot ${store.spots[store.lake] ?? 'none'}`); if (boot.plain) plainTrip(store); if (store.landed) boot.keep(pack(store)); const g = new Game(store); g.L = LAKES; await step(0.6, 'preparing the pictures');
  g.update(0.04); if (!boot.quiet) await Promise.race([g.world.warm(), wait(8000)]); await step(0.9, 'first picture');
  g.world.render(); await step(1, 'menu');
  game = window.__game = g; document.body.classList.add('ready'); requestAnimationFrame(t => { last = t - 40; frame(t); });
  await wait(700); $('load').remove(); g.ui.wake(); boot.mark('preparing the rest'); if (!boot.quiet) await g.world.warm(true); boot.done(g.world.r.getContext());
}
start().catch(e => { console.error(e); boot.fail(e); });
