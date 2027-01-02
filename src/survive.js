import { AUGERS, GEAR } from './data/event.js';
import { judge } from './data/limits.js';
import { SPECIES } from './data/species.js';
import { WEATHER } from './data/weather.js';
import { BAITS } from './data/bait.js';
import { PACK, SURVIVAL as K, TRIPS, tripOn } from './data/survival.js';
import { lakeIn } from './data/season.js';
import { monthOf } from './data/months.js';
import { between, conditions } from './data/weather.js';
import { book, give } from './event/book.js';
import { btn, h, head, row } from './event/screens.js';
import { pageOf } from './log.js';
import { rank } from './progress.js';
import { clamp, makeRng } from './sim/rng.js';
import { bearing, bored, change, chillAt, cracked, clock, drink, eat, fix, fixTime, fought, fry, goalOf, holeGas, hot, panFish, sipping, helps, midway, milesTo, newTrip, pass, placeOf, plan, plunge, radio, reserve, route, setOff, span, spend, stake, stuck, timeAt, worn } from './sim/survival.js';
import { deep, heading, layWay, left, rode, toward, WAY } from './sim/way.js';
import { HOLES, hardOn, hardWay, hasPainted, reward } from './sim/reward.js';
import { isOpen, wonOn } from './sim/spear.js';
import { save } from './save.js';
import { layIce, onThin, ThinIce } from './world/thin.js';
import { Trail } from './world/way.js';

// Playing a Survival trip: one day on the ice, out from the landing and back.
// Mixed into Game. The rules are in sim/survival.js. The drilling, the jigging, the fight and
// the snowmobile are the ones you use on every lake.
const $ = id => document.getElementById(id), plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`, BUSY = ['fight', 'land', 'catch', 'swap', 'ride', 'results'], TICK = ['drill', 'skim', 'ready', 'fish', 'fight', 'swap', 'land'];
const hands = w => (w > 0.6 ? 'Warm' : w > 0.4 ? 'Cool' : w > 0.2 ? 'Cold, stiff hands' : 'Freezing');
const record = V => `You won ${V.goals} of ${plural(V.n, 'day')}, and got home from ${V.home}.`;
const WORDS = {
  crack: ['The ice cracked open', 'The staked road is cut. The only way is straight across, until it freezes'], healed: ['The crack froze over', 'The staked road is open again'],
  clog: ['The heater went out', 'The burner is plugged with soot. Clean it in Camp'],
  dried: ['Your clothes are dry', 'You hold your heat again'],
  cool: ['You are getting cold', 'Have a coffee, or open Camp to warm up'], stiff: ['Your hands are getting stiff', 'It is harder to fight a fish. Warm up in Camp'], numb: ['You are freezing', 'Get warm now, or head home'],
  saver: ['You shut the heater off', 'You need the rest of the gas to get home'], dusk: ['The sun is getting low', `It is dark at ${clock(K.dark)}`], dark: ['It is dark', `A search party goes out at ${clock(K.late)}`]
};
// What wears out, how it looks when it is good, worn and bad, and how you put it right
const MEND = { edge: { name: 'blades', is: ['sharp', 'worn', 'dull'], do: 'Sharpen the blades' }, line: { name: 'line', is: ['good', 'worn', 'fraying'], do: 'Cut back the line' }, burn: { name: 'heater', is: ['clean', 'sooty', 'about to quit'], do: 'Clean the heater' } };
const ENDS = { cold: ['You got too cold', 'Another angler found you and drove you in. You are fine.'], late: ['They came looking for you', 'You were out too long after dark. A search party drove you in.'], called: ['You called for help', 'Somebody from the resort drove out and got you.'] };

export const Survive = {
  survPlan() { const V = this.store.survival, n = V.n + 1; return plan(n, (Math.imul(n, 2654435761) ^ book(this.store).salt) >>> 0, this.lake.id in TRIPS ? this.lake.id : 'lotw'); },
  // The page you start from
  ev_surv() {
    const V = this.store.survival, open = V.open; if (open && !this.tossing) return this.survSaved(open); this.tossing = false;
    const day = this.survPlan(), L = tripOn(day.lake), S = newTrip(day), r = radio(S), picks = new Set(V.picks), count = h('p.dim', { role: 'status' }), show = () => { count.textContent = picks.size === K.picks ? 'The sled is full.' : `Pick ${K.picks - picks.size} more.`; go.disabled = picks.size !== K.picks; };
    const go = btn('Set out', () => { V.picks = [...picks]; this.startSurv(newTrip(day, V.picks)); }, 'main'), pack = h('.gear', null, h('div', { role: 'group', 'aria-label': 'What to pack' }, Object.entries(PACK).map(([id, p]) => h('button', { 'aria-pressed': picks.has(id), on: e => { if (picks.has(id)) picks.delete(id); else if (picks.size < K.picks) picks.add(id); else return void (count.textContent = `Only ${K.picks} fit. Take one off first.`); e.currentTarget.setAttribute('aria-pressed', picks.has(id)); show(); } }, h('span', null, h('b', null, p.name), h('small', null, p.can ? `${L.can} more miles` : p.does)))))); show();
    const to = h('.seg', { role: 'group', 'aria-label': 'Lake' }, Object.keys(TRIPS).map(id => h('button', { 'aria-pressed': id === day.lake, on: () => { if (id === day.lake) return; this.setLake(id); this.evOpen('surv'); } }, lakeIn(id, 'jan').name)));
    const won = wonOn(this.store), hard = hardOn(this.store), name = id => lakeIn(id, 'jan').name, prize = (got, what, how) => h('li', null, h('b', null, `${got ? '★' : '☆'} ${what}`), h('span', null, got ? 'Yours' : how));
    return [head('Survival', `One day, out from ${L.from} and back`), to, h('p.dim', null, L.say), h('.goal', null, h('small', null, 'Today’s goal'), h('b', null, goalOf(S).text), h('span', null, `Do that and get home, and you win the day. You leave at ${clock(K.start)}. It is dark at ${clock(K.dark)}.`)),
      h('table', null, [['Goal done, and home', `You win. Half again the points, and $${K.pay.goal} extra`], ['Home without the goal', 'No win, but you keep your points and fish'], ['You don’t make it home', 'You lose the day’s points and fish. You never lose gear']].map(([a, b]) => h('tr', null, h('th', null, a), h('td', null, b)))),
      h('p.dim', null, `${WEATHER[S.sky[0].air].label} this morning. ${r ? `The radio says ${WEATHER[r.air].label.toLowerCase()} around ${clock(Math.round(r.at))}.` : ''}`), h('h3', null, `Pack ${K.picks} extra things`), count, pack, h('h3', null, 'Good to know'),
      h('ol', null, h('li', null, 'Only fish you keep count toward the goal.'), h('li', null, 'Your gas runs the sled, the gas auger and the heater. Save enough to get home.'), h('li', null, 'You steer the sled. Follow the stakes on the road, or ride by the compass straight across, around the thin ice.'), h('li', null, 'Every extra mile burns gas, daylight and warmth.'), h('li', null, `If you get too cold, or you are still out at ${clock(K.late)}, somebody has to come get you.`)),
      h('h3', null, 'What you can win'), h('ul.wins.prizes', null, Object.keys(TRIPS).map(id => prize(won.includes(id), `${name(id)} coat patch`, 'Win a day there')), prize(won.length > 0, 'Carved decoy for your shelf', 'Win a day on any lake'), prize(hasPainted(this.store), 'Rare painted decoy for spearing', 'Win on both lakes the hard way')),
      h('p.dim', null, `The hard way: leave the heater and the hotdish at home, or drill ${HOLES} holes and never sharpen your blades.${hard.length && !hasPainted(this.store) ? ` You did it on ${name(hard[0])}.` : ''}`),
      V.n ? h('p.dim', null, `${record(V)}${V.best ? ` Your best is ${V.best.points} points and ${V.best.fish} fish.` : ''}`) : null, row(btn('Close', () => this.close()), go)];
  },
  survSaved(S) {
    const st = stake(S), sure = btn('Start a new trip', () => { if (!sure.asked) { sure.asked = true; sure.textContent = 'Give up this trip?'; return; } this.store.survival.open = null; this.loseFish(S); save(this.store); this.tossing = true; this.evOpen('surv'); });
    return [head('Survival', `You have a trip under way on ${lakeIn(S.lake, 'jan').name}`), h('p', null, h('b', null, `${clock(S.hour)}, ${S.leg ? `riding to ${placeOf(S.at, S.lake).name}` : S.at === 'landing' ? 'at the landing' : `out at ${placeOf(S.at, S.lake).name}`}. `), `${plural(S.pail.length, 'fish').replace('fishs', 'fish')} in the pail and ${st.points} points to bring home.`), row(btn('Pick it up', () => this.startSurv(S, true), 'main'), sure), btn('Close', () => this.close())];
  },
  async startSurv(S, back) {
    const V = this.store.survival; this.close(); $('menu').hidden = true; const f = $('fade'); f.classList.add('on'); this.ui.say(back ? 'Back out on the ice' : 'Loading the sled', 30); this.entering = true; const tick = () => new Promise(r => setTimeout(r, 60)); await new Promise(r => setTimeout(r, 340));
    if (!back) V.n = S.n; V.open = S; this.cameFrom = { lake: this.lake, spot: this.spot, time: this.time, air: this.air, mode: this.mode }; this.surv = S; this.survEnd = null; this.shift = null; if (S.owe && !S.leg) { const e = pass(S, S.owe, true); S.owe = 0; this.survHear(e, true); }
    document.body.dataset.ev = 'surv'; this.mode = 'jig'; document.body.dataset.mode = 'jig'; this.goInside(false); this.flags = null; this.roam = null; this.count = S.landed; this.pail = S.pail; this.aurora = false; this.lake = lakeIn(S.lake, 'jan'); this.time = timeAt(S.hour); document.body.dataset.time = this.time; this.air = airNow(S);
    this.world.setMonth('jan'); this.world.setLake(this.lake); await tick(); this.world.openYard(false); this.setSpot(S.at); await tick(); this.ui.show('hud', true); this.dressUp(); save(this.store); const leg = S.leg;
    if (leg) this.startOpen(leg, leg.from, leg); else if (S.at === 'landing') this.atLanding(); else this.begin(); await this.world.warm(); this.entering = false; this.ui.hush(); f.classList.remove('on'); this.hudSurv(true); if (this.survEnd) return this.survOver(false, this.survEnd);
    if (leg) return; if (S.at === 'landing') this.evOpen('survride'); else { const g = goalOf(S); this.ui.say(placeOf(S.at, S.lake).name, 5, 'big', g.done ? 'Goal done. Get home to win' : `Goal: ${g.text}. ${g.n} of ${g.of}`); }
  },
  atLanding() { this.clearTwo(); this.world.ground.setDrilled(false); this.world.ground.setSlush(0); this.world.scenery.near.visible = this.world.scenery.tracks.visible = false; this.world.faceHole(); this.ui.text('count', `${this.count} landed`); this.go('launch'); },
  on_launch(dt, inp, act, g) { g.standing = true; g.far = true; if (this.fading > 0) return; this.pills({ 1: ['Pick a spot', () => this.evOpen('survride')] }); if (act && this.input.device !== 'touch') this.evOpen('survride'); },

  // ---- the clock, the cold and the sky ----
  tickSurv(dt) {
    const S = this.surv; if (this.entering || this.state === 'results') return;
    if (TICK.includes(this.state) && !this.survEnd) { this.survHear(pass(S, dt * K.pace / 3600)); this.savedAt = (this.savedAt ?? 0) + dt; if (this.savedAt > 20) { this.savedAt = 0; save(this.store); } }
    if (Math.abs(S.hour - (this.skyAt ?? 0)) > 0.08) this.moveSky(); if (this.survEnd && !BUSY.includes(this.state) && !(this.fading > 0)) { const why = this.survEnd; this.fade(() => this.survOver(false, why)); return; }
    if (['ready', 'fish', 'skim'].includes(this.state) && !this.dropping || this.state === 'drill' && this.cut < 0.1 && !this.broke) { if (!(this.fading > 0)) this.pills({ 2: ['Camp', () => this.evOpen('survcamp')], ...(S.cups && !sipping(S) && S.warm < 0.97 && { 3: [`Coffee (${S.cups})`, () => this.haveCup()] }) }); } else if (this.state !== 'launch') this.pills({});
    if (['ready', 'fish'].includes(this.state)) this.tip('camp', 'Go to Camp to eat, warm up or ride', 5);
    this.hudSurv();
  },
  haveCup() { const S = this.surv; if (this.fading > 0 || !drink(S)) return false; this.audio.sip(); this.ui.say(hot(S) > 0.8 ? 'Hot coffee' : hot(S) > 0.62 ? 'Warm coffee' : 'Lukewarm coffee', 3, '', S.cups ? 'It will hold off the cold for a while' : 'That was the last cup'); this.hudSurv(true); save(this.store); return true; },
  // What the rules said just happened
  survHear(list, quiet) {
    for (const e of list) {
      if (e === 'cold' || e === 'late') { this.survEnd ??= e; continue; } if (quiet) continue; if (e === 'air') { const id = airNow(this.surv); this.setAir(id, true); if (!BUSY.includes(this.state)) this.ui.say(WEATHER[id].say, 5, '', WEATHER[id].blow > 1 ? 'The ride will take more gas, and the wind will chill you' : WEATHER[id].tip); continue; }
      const [a, b] = WORDS[e]; if (!BUSY.includes(this.state)) this.ui.say(a, 5, e === 'numb' || e === 'dark' ? 'big' : '', b); if (['numb', 'stiff', 'dark'].includes(e)) this.input.buzz([40, 60, 40], 0.5, this.set.haptics);
    }
  },
  moveSky() {
    const S = this.surv, id = timeAt(S.hour), turned = id !== this.time; this.skyAt = S.hour; if (turned) { this.time = id; document.body.dataset.time = id; for (const s of [this.sim, this.two?.sim]) if (s) s.time = id; if (this.sim) { this.lure.kit = this.kit(); if (this.two) this.two.lure.kit = this.tune(BAITS[this.store.bait], true); } this.nameAir(); }
    this.showAir(!(turned && !['fight', 'land', 'ride'].includes(this.state)));
  },
  // The light at this hour. The sun comes up in the southeast, goes around, and sets in the southwest
  survSky(air) {
    const H = this.surv.hour, open = this.spot.open ?? this.lake.open ?? 1, at = t => conditions(t, air, open), mix = (a, b, from, to) => between(at(a), at(b), clamp((H - from) / (to - from)));
    const T = H < 12 ? mix('morning', 'day', 9, 10.6) : H < K.dark ? mix('day', 'morning', 14.4, 16.4) : mix('morning', 'night', K.dark, K.dark + 0.7), dusk = clamp((H - K.dark) / 0.7), moon = dusk > 0.5, low = Math.abs(dusk * 2 - 1);
    if (!moon) T.sun = { ...T.sun, el: Math.max(2, 23 * Math.sin((H - 7.6) / 9.6 * Math.PI)) }; else T.sun = { ...T.sun, ...{ az: at('night').sun.az, el: at('night').sun.el } }; if (dusk > 0) { T.disc *= low; T.sun.power *= Math.max(0.25, low); } T.aurora = 0;
    const b = 124 + clamp((H - K.start) / (K.dark - K.start)) * 112; this.world.bearings = { morning: b, day: b, night: moon ? undefined : b }; return T;
  },
  get clockTime() { return this.surv && this.surv.hour >= 15 && this.time === 'morning' ? 'day' : this.time; },
  // The corner of the screen: the time, a bar for the goal, a bar for warmth, and the gas
  hudSurv(now) {
    if (!now && this.world.clock < (this.hudAt ?? 0)) return; this.hudAt = this.world.clock + 0.25; const S = this.surv, T = this.ui, left = K.dark - S.hour, g = goalOf(S), bar = (id, k, cls) => { const e = $(id); e.firstElementChild.style.width = `${clamp(k) * 100}%`; e.className = `meter ${cls}`; };
    T.text('sv-t', clock(S.hour)); T.text('sv-l', left > 0 ? `dark in ${span(Math.ceil(left * 12) / 12)}` : `search at ${clock(K.late)}`); $('svh').classList.toggle('late', left < 1);
    T.text('sv-g', g.done ? 'Done. Go home' : g.now); bar('sv-gm', g.done ? 1 : g.share, g.done ? 'done' : ''); T.text('sv-w', `${hands(S.warm)}${S.soak > 0.05 ? ', wet' : S.heat ? ', heater on' : S.has.heater && !S.burn ? ', heater out' : sipping(S) ? ', coffee' : ''}`); bar('sv-wm', S.warm, S.warm < 0.2 ? 'ice' : S.warm < 0.4 ? 'cold' : '');
    const need = S.at === 'landing' ? 0 : route(S, 'landing', cracked(S) ? 'straight' : 'road').gas; const Y = this.way, gas = S.gas + (Y ? Y.gas * (1 - Y.paid) : 0); T.text('sv-f', Y?.foot ? 'Empty. On foot' : `${Math.floor(gas)} mi${need && !Y ? `, home takes ${need}` : ''}`);
  },
  // Make the goal jump when a fish counts
  popGoal() { this.hudSurv(true); const e = $('sv-goal'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); },

  // ---- camp ----
  ev_survcamp() {
    const S = this.surv, g = goalOf(S), st = stake(S), r = radio(S), again = () => { save(this.store); this.hudSurv(true); this.evOpen('survcamp'); }, line = (a, b) => h('tr', null, h('th', null, a), h('td', null, b)), chill = chillAt(S), left = K.dark - S.hour;
    const food = h('button', { disabled: S.food < 1 || S.warm > 0.95, on: () => { if (eat(S)) { this.audio.thump(0.2); again(); } } }, S.food ? `Eat something hot (${S.food} left)` : 'No food left'), poor = S.gas <= reserve(S) + 1, pan = panFish(S), name = pan && `${SPECIES[pan.fish.id].name.toLowerCase()}, ${Math.round(pan.fish.length)} in`,
      cup = h('button', { disabled: !S.cups || sipping(S), on: () => { if (this.haveCup()) again(); } }, !S.cups ? 'No coffee left' : sipping(S) ? `Coffee is working (${S.cups} left)` : `Drink coffee (${S.cups} left)`), dry = S.soak > 0 && S.has.dry && h('button', { on: () => { if (change(S)) { this.audio.thump(0.2); again(); } } }, 'Put on dry clothes'),
      cook = S.heat && pan && h('button', { on: () => { if (pan.hurts && !cook.asked) { cook.asked = true; cook.textContent = 'The goal needs that fish. Cook it?'; return; } this.cookFish(); if (!this.survEnd) again(); } }, `Cook a fish (${name})`), mend = Object.entries(MEND).filter(([k]) => worn(S, k)).map(([k, m]) => h('button', { on: () => { this.mend(k); if (!this.survEnd) again(); } }, `${m.do} (${span(fixTime(S, k))})`)), out = S.has.heater && !S.burn, heat = S.has.heater && h('button', { disabled: out || !S.heat && poor, 'aria-pressed': S.heat, on: () => { S.heat = !S.heat; this.audio.tick(0.12); again(); } }, out ? 'The heater is plugged' : S.heat ? 'Turn off the heater' : poor ? 'No gas to spare for heat' : 'Turn on the heater');
    return [head('Camp', `${clock(S.hour)}, ${placeOf(S.at, S.lake).name}`), h('.camp', null, cup, food, heat, dry, cook, mend), h('p.goalline', null, h('b', null, g.done ? 'Goal done. ' : `Goal: ${g.now}. `), g.done ? 'Get home, and you win the day.' : `${g.text}, and you win the day.`), h('table', null, line('Daylight', left > 0 ? `${span(left)} left` : `Gone. They come looking at ${clock(K.late)}`), line('You', `${hands(S.warm)}. ${S.soak > 0.05 ? `Your clothes are wet, and you lose heat fast. ${S.heat ? 'The heater is drying them' : 'A heater or dry clothes would help'}. ` : ''}${S.heat && K.cold.heater > chill ? 'The heater is warming you' : S.warm <= 0 ? '' : `You can stay out about ${span(S.warm / Math.max(0.01, chill - (S.heat ? K.cold.heater : 0)))}`}`), line('Gas', `${Math.floor(S.gas)} miles. Home is ${route(S, 'landing', 'road').gas} by the road, ${route(S, 'landing', 'straight').gas} straight`), line('Tackle', `${plural(S.bait, 'bait')}, ${plural(S.lures, 'lure')}`), line('Gear', Object.entries(MEND).filter(([k]) => k !== 'burn' || S.has.heater).map(([k, m]) => `${m.name} ${k === 'burn' && !S.burn ? 'out' : m.is[S[k] >= K.wear.mend ? 0 : S[k] >= K.wear.note ? 1 : 2]}`).join(', ').replace(/^./, c => c.toUpperCase())), line('Radio', r ? `${WEATHER[r.air].label} around ${clock(Math.round(r.at * 2) / 2)}` : 'No change before dark'), line('If you get home', `${st.points} points, ${S.pail.length} fish and $${st.cash}`)),
      row(btn('Ride', () => this.evOpen('survride')), btn('Back to fishing', () => this.close(), 'main'))];
  },
  goalSays() { const g = goalOf(this.surv); return g.done ? 'Goal done. Get home to win' : `Today’s goal: ${g.text}`; },
  // The whole goal, from the corner of the screen or the menu: what it is, how far along, and which fish count
  ev_survgoal() {
    const S = this.surv, g = goalOf(S), left = K.dark - S.hour, bar = h('.meter', null, h('i', { style: `width:${clamp(g.done ? 1 : g.share) * 100}%;background:#8fd694` }));
    const fish = [...S.pail].reverse().map(f => h('li', null, `${SPECIES[f.id].name}, ${Math.floor(f.length * 4) / 4} in, from ${placeOf(f.spot, S.lake)?.name ?? 'the lake'}`));
    return [head('Today’s goal', placeOf(S.at, S.lake).name), h('.goal', null, h('b', null, g.text), h('span', null, g.done ? 'Done. Now get home, and you win the day.' : `So far: ${g.now}.`), bar),
      h('ol', null, h('li', null, g.done ? 'The goal is done.' : 'Finish the goal. Only fish you keep count.'), h('li', null, `Ride home before ${clock(K.late)}. ${left > 0 ? `It is dark in ${span(left)}` : 'It is dark now'}.`), h('li', null, 'Do both and you win the day.')),
      h('h3', null, S.pail.length ? `In the pail: ${S.pail.length}` : 'The pail is empty'), S.pail.length ? h('ul', null, fish) : null,
      hasPainted(this.store) ? null : h('p.dim', null, this.hardSay()), row(btn('Back', () => this.close(), 'main'))];
  },
  // How today stands for the painted decoy
  hardSay() {
    const S = this.surv, way = hardWay(S); if (this.store.survival.hard[S.lake]) return 'You already won this lake the hard way.';
    if (way) return `You are doing it the hard way, ${way === 'cold' ? 'with no heater and no extra food' : 'with dull blades'}. Win today and it counts toward the painted decoy.`;
    return S.honed ? 'You sharpened your blades, so today is not the hard way.' : `The hard way: drill ${HOLES} holes and never sharpen your blades. You drilled ${S.holes}.`;
  },
  // Where to next. Home comes first once you are out
  ev_survride() {
    const S = this.surv, out = S.at !== 'landing', ids = [...(out ? ['landing'] : []), ...this.lake.spots.map(s => s.id).filter(id => id !== S.at).sort((a, b) => milesTo(S.at, a, S.lake) - milesTo(S.at, b, S.lake))], way = (id, w) => { const r = route(S, id, w); return h('button', { disabled: !r.ok, on: () => this.rideSurv(r) }, h('span', null, h('b', null, w === 'road' ? 'Staked road' : 'Straight across'), h('small', null, r.ok ? `${r.gas} mi of gas, ${span(r.hours)}${w === 'road' ? '. Safe ice' : S.has.spud ? '. Thin ice, with flags' : '. Thin ice'}` : r.cut ? 'Cut by a crack in the ice' : `Needs ${r.gas} mi of gas`))); };
    const list = ids.map(id => { const p = placeOf(id, S.lake); return h('.way', null, h('p', null, h('b', null, id === 'landing' ? `Home, ${p.name}` : p.name), h('small', null, id === 'landing' ? goalOf(S).done ? 'This ends the trip, and you win the day' : 'This ends the trip. The goal is not done, so it is no win, but you keep it all' : `${p.depth} ft over ${p.bottom}. Then ${Math.ceil(milesTo(id, 'landing', S.lake) * 1.35)} mi home by the road`)), row(way(id, 'road'), way(id, 'straight'))); });
    const sos = out && btn(stuck(S) ? 'Radio for help' : 'Radio for help and lose the fish', () => { if (!sos.asked && !stuck(S)) { sos.asked = true; sos.textContent = 'You lose the fish and the points. Call?'; return; } this.close(); this.fade(() => this.survOver(false, 'called')); });
    return [head('Where to?', `${clock(S.hour)}. You have ${Math.floor(S.gas)} miles of gas`), stuck(S) ? h('p.warn', null, 'You do not have the gas to get home. Call for a ride.') : null, stuck(S) && sos, cracked(S) ? h('p.warn', null, 'The wind cracked the ice. The staked road is closed until it freezes over.') : null, h('.ways', null, list), !stuck(S) && sos, btn(out ? 'Stay here' : 'Look around first', () => this.close())];
  },
  rideSurv(r) { const S = this.surv; if (this.fading > 0) return; this.from = null; this.close(); this.dropping = false; const from = S.at; setOff(S, r); S.owe = r.hours; save(this.store); S.leg = null; this.fade(() => this.startOpen(r, from)); },
  // Whatever is left of the ride goes by behind the fade
  payRide() { const S = this.surv, d = S.owe ?? 0; if (!d) return; S.owe = 0; this.survHear(pass(S, d, true), true); this.air = airNow(S); this.shift = null; this.moveSky(); this.hudSurv(true); save(this.store); },
  // ---- the ride ----
  // Open lake between two places. Where you point the sled is where you go, and extra miles cost gas, time and warmth
  // `back` is a ride you quit, as saved in the trip. The same key lays out the same ride again
  startOpen(r, from, back) {
    const S = this.surv, W = this.world, P = placeOf(r.to, S.lake), miles = milesTo(from, r.to, S.lake), key = back ? back.key : (S.seed ^ Math.imul(Math.round(S.hour * 50) + 1, 40503)) >>> 0, rng = makeRng(key), n = back ? back.ice : r.way === 'road' ? 0 : r.miles > 8 || cracked(S) ? 2 : 1; this.packUp(); this.dropIce(); const Y = this.way = layWay(rng, r, miles, n);
    if (back) { Object.assign(Y, { gone: back.gone, paid: back.paid, foot: back.foot, close: left(Y, back.x, back.z) }); } else S.leg = { from, to: r.to, way: r.way, key, miles: r.miles, gas: r.gas, hours: r.hours, ice: n, x: 0, z: 0, yaw: Y.yaw, gone: 0, paid: 0, foot: false };
    Y.miles = miles; Y.name = P.name; Y.view = bearing(from, r.to, S.lake); Y.owe = 0; this.setSpot({ id: 'open', name: 'Open ice', place: midway(from, r.to, S.lake), depth: 30, bottom: 'mud', ice: [4, 8], fish: {}, view: Y.view, scene: { road: false, ridge: 0, houses: 'none', bare: 0.35, folk: [0, 1, 0, 0] } });
    this.trek = { to: r.to, leg: 'open', far: 60 }; W.setTrail(new Trail(Y, this.time === 'night')); const ice = Y.ice.flatMap(z => layIce(rng, 62, z + 11)); if (ice.length) W.setThin(this.thin = new ThinIce(ice, { flags: S.has.spud, seed: S.seed })); this.groan = 0;
    this.mount(S.leg.x, S.leg.z, S.leg.yaw); W.ground.setOpen(true); this.audio.kind = 'sled'; this.audio.crunch(0, 0.3); $('compass').hidden = false; this.go('ride');
    const way = heading(Y.view); save(this.store); this.ui.say(Y.road.length ? 'Follow the staked road' : `Ride ${way}`, 6, 'big', Y.road.length ? `Stay between the stakes to ${P.name}` : this.set.assist ? 'Turn until the orange mark is in the middle' : `${P.name} is ${way} of here`);
  },
  openPace() { const Y = this.way; return Y.foot ? 0.3 : Y.off ? 0.6 : 1; },
  // Pay for the ground you cover, as you cover it
  payWay(L, dt) {
    const S = this.surv, Y = this.way, c = rode(Y, L.speed * dt, Y.off); Y.owe += c.hours + c.over; S.owe = Math.max(0, S.owe - c.hours); S.gas = Math.max(0, S.gas - c.gas);
    if (!S.gas && c.gas && !Y.foot) { Y.foot = true; this.ui.say('You are out of gas', 6, 'big', 'You are on foot now, and it is slow and cold'); this.audio.crunch(0, 0.4); }
    Object.assign(S.leg, { x: L.x, z: L.z, yaw: L.yaw, gone: Y.gone, paid: Y.paid, foot: Y.foot }); if ((this.savedAt = (this.savedAt ?? 0) + dt) > 3) { this.savedAt = 0; save(this.store); }
    if (Y.owe > 0.02) { const air = this.air, e = pass(S, Y.owe, true); Y.owe = 0; this.survHear(e, true); if (airNow(S) !== air) this.setAir(airNow(S), true); }
  },
  tickOpen(dt) {
    const L = this.sled, Y = this.way, was = Y.off; if (this.fading > 0) return; Y.off = deep(Y, L.x, L.z); this.payWay(L, dt); const d = left(Y, L.x, L.z); Y.close = Math.min(Y.close, d); this.drawWay(L, d);
    if (this.survEnd) { const why = this.survEnd; return this.fade(() => this.survOver(false, why)); } if (d < WAY.near) return this.fade(() => this.arrive(this.trek.to));
    if (Y.off && !was) this.ui.say('You are off the road', 4, '', 'Deep snow is slow, and it burns more gas'); else if (d > Y.close + 30) { Y.close = d; this.ui.say('Wrong way', 4, 'big', `${Y.name} is ${heading(Y.view + toward(Y, L.x, L.z))} of you`); }
    if (this.thin) this.tickCross(dt);
  },
  // The compass: your heading in the middle, and an orange mark for where you want to go
  drawWay(L, d) {
    const Y = this.way, deg = a => a * 180 / Math.PI, turn = a => ((a + 180) % 360 + 360) % 360 - 180, at = deg(Y.view - L.yaw), el = $('compass'), wide = 60;
    for (const s of el.querySelectorAll('[data-at]')) { const k = turn(s.dataset.at - at); s.style.left = `${50 + k / wide * 50}%`; s.hidden = Math.abs(k) > wide - 4; }
    const off = turn(deg(Y.view + toward(Y, L.x, L.z)) - at), m = $('cp-to'); m.hidden = !this.set.assist; m.style.left = `${50 + clamp(off / wide, -0.96, 0.96) * 50}%`; m.textContent = off < -wide ? '◀' : off > wide ? '▶' : '▼'; this.ui.text('cp-name', `${Y.name}, ${(d / Y.long * Y.miles).toFixed(1)} mi`);
  },
  dropIce() { this.way = null; $('compass').hidden = true; this.world.setTrail(null); if (this.thin) { this.thin = null; this.world.setThin(null); } },
  tickCross(dt) {
    const L = this.sled, on = onThin(this.thin.list, L.x, L.z), A = this.audio; this.groan = Math.max(0, this.groan - dt);
    if (on) { if (!this.groan) { this.groan = 0.35; A.creak(0.9); this.input.buzz(50, 0.8, this.set.haptics); } this.world.shake = Math.max(this.world.shake, 0.5); if (on.k > 0.38) return this.breakIn(on.p); }
  },
  // Through the ice. You always get out. It costs you warmth, gas and bait
  breakIn(p) {
    const S = this.surv, dead = plunge(S), L = this.sled; this.thin.open(p); L.speed = 0; this.audio.breakthrough(); this.audio.splash(1); this.world.shake = 2; this.input.buzz([120, 40, 160], 1, this.set.haptics); this.world.bits.burst(L.x, L.y + 0.1, L.z, 90, 0.9, 2.6, 0.02, 0.4); save(this.store); if (dead) this.survEnd = 'cold';
    this.fade(() => { if (dead) return this.survOver(false, 'cold'); this.mount(p.x, p.z - p.r - 1.6, 0); this.world.ground.setOpen(true); this.hudSurv(true); this.ui.say('You broke through', 5, 'big', S.has.dry ? 'You are soaked. Dry clothes are in Camp' : 'You are soaked, and you lost gas and bait'); });
  },
  // The ride is over. At the landing, so is the trip
  survArrive() { this.surv.leg = null; this.payRide(); this.dropIce(); this.dismount(); if (this.spot.id !== this.surv.at) this.setSpot(this.surv.at); if (this.survEnd) return this.survOver(false, this.survEnd); if (this.surv.at === 'landing') return this.survOver(true); this.begin(); this.ui.say(this.spot.name, 4, 'big', clock(this.surv.hour)); },

  // ---- fishing ----
  drilled() { const S = this.surv; const by = AUGERS[this.auger].sound; const was = S.edge; if (by === 'gas') S.gas -= clamp(S.gas - reserve(S), 0, holeGas(S)); bored(S, this.iceIn); if (by === 'hand' && S.warm < 0.99) { S.warm = clamp(S.warm + K.work); this.baitSay = ['That warmed you up', 'Drilling by hand is work']; } if (S.edge < K.wear.note && was >= K.wear.note) this.baitSay = ['Your blades are dull', 'The next hole will be slow. Sharpen them in Camp']; save(this.store); },
  // Every fish takes something out of the line
  wearLine(F) { const S = this.surv, was = S.line, cut = F.result === 'broke' || F.result === 'bitten'; fought(S, { weight: F.fish.weight, worst: F.worst, pike: F.fish.species === 'pike' || F.fish.species === 'muskie', cut }); if (S.line < K.wear.note && was >= K.wear.note) this.baitSay = ['Your line is fraying', 'It will not hold as much. Cut it back in Camp']; },
  mend(k) { const S = this.surv, t = fixTime(S, k); if (!fix(S, k)) return; if (k === 'line') this.audio.snap(); else this.audio.crunch(0, 0.3); this.survHear(pass(S, t)); this.hudSurv(true); save(this.store); if (this.survEnd) this.close(); },
  spendSurv(what) {
    const S = this.surv; if (what === 'bait' && (this.atTwo || this.jigBait) && S.bait > 0) { const n = spend(S, 'bait'); if (n === 2) this.baitSay = ['Two baits left']; if (!n) this.baitSay = ['That was your last bait', 'Bare spoons still catch fish']; }
    if (what === 'lure' && !this.atTwo) { const n = spend(S, 'lures'); if (n < 2) this.baitSay = n ? ['One lure left'] : ['That was your last lure', S.bait ? 'You still have your second rod' : 'Time to head home']; } save(this.store);
  },
  // Said once your hands are free
  tellBait() { if (!this.baitSay || this.ui.sayT > 0.4) return; const [a, b] = this.baitSay; this.baitSay = null; this.ui.say(a, 4, '', b ?? ''); if (!this.surv.bait) { if (this.two && !this.two.striker) this.clearTwo(); this.tieOn(); } },
  noLure() { if (this.surv.lures > 0) return false; this.ui.say('You are out of lures', 4, '', this.surv.bait ? 'Watch your second rod, or head home' : 'Open Camp and head home'); return true; },
  lawSurv(f) { return judge(this.surv.lake, f, [...this.surv.pail, ...this.surv.ate], K.when); },
  // Points from a catch wait until you are home
  holdPoints(R) { const s = this.store, S = this.surv; s.points -= R.total; S.points += R.total; S.landed++; R.after = rank(s.points); R.up = false; },

  // The fish on the card is one the goal needs, so Keep is the bold button
  wantFish(f) { $('c-law').textContent += '. The points count when you get home'; if (!this.verdict.ok || !helps(this.surv, { id: f.species, length: f.length, spot: this.surv.at })) return; $('c-keep').textContent = 'Keep it for the goal'; $('c-keep').className = 'main'; $('c-go').className = ''; },
  tellGoal(was) {
    const g = goalOf(this.surv); if (g.share !== was.share) this.popGoal(); if (g.n === was.n) return false; if (g.done) { this.audio.landed(true); this.ui.say('Goal done', 6, 'big', 'Now get home, and you win the day'); } else this.ui.say(`${g.n} of ${g.of} ${g.word}`, 4, '', `${g.of - g.n} more for the goal`); return true;
  },

  // On the heater, out of the pail. It takes a while
  cookFish() {
    const S = this.surv, f = fry(S); if (!f) return; const l = pageOf(this.store.log, { event: 'surv', year: S.n })?.fish.find(q => q.fate === 'kept' && q.id === f.id && Math.abs(q.length - f.length) < 0.01); if (l) l.fate = 'ate'; this.pail = S.pail; this.audio.hiss?.({ f: 2400, f2: 1800, q: 0.8, dur: 1.4, gain: 0.07, attack: 0.1 }); this.survHear(pass(S, K.fry.hours)); this.popGoal(); save(this.store); if (this.survEnd) this.close();
  },

  // ---- the end ----
  loseFish(S) { const p = pageOf(this.store.log, { event: 'surv', year: S.n }); for (const f of p?.fish ?? []) if (f.fate === 'kept') f.fate = 'lost'; },
  survOver(home, why) {
    const S = this.surv, V = this.store.survival, E = book(this.store), st = stake(S), was = rank(this.store.points); this.dropIce(); this.dismount(); this.clearTwo(); this.fight = null; this.world.setFish(null); this.dropping = false; this.pills({}); $('mark').hidden = $('card').hidden = true; this.ui.show('tens', false); this.audio.setAuger(0, 0); this.ui.hush(); if (this.sheet) this.close();
    const D = this.survDone = { home, why, st, goal: goalOf(S), hour: S.hour, wet: S.wet, gear: false, best: false, up: null }; V.open = null;
    if (home) { V.home++; if (st.done) { V.goals++; const had = isOpen(this.store), way = hardWay(S), paint = hasPainted(this.store); D.patch = !wonOn(this.store).includes(S.lake); D.gear = give(E, tripOn(S.lake).gear) && GEAR[tripOn(S.lake).gear]; D.spear = !had && isOpen(this.store); D.carved = reward(this.store); if (way && !V.hard[S.lake]) { V.hard[S.lake] = true; D.hard = way; } D.painted = !paint && hasPainted(this.store); } this.store.points += st.points; E.cash += st.cash; const now = rank(this.store.points); if (now.n > was.n) D.up = now.name; D.best = st.points > (V.best?.points ?? 0); if (D.best) V.best = { points: st.points, fish: st.fish }; this.audio.landed(st.done || D.best); } else this.loseFish(S);
    save(this.store); this.dressUp(); if (this.spot.id !== 'landing') this.setSpot('landing'); this.world.scenery.near.visible = this.world.scenery.tracks.visible = false; this.world.ground.setDrilled(false); this.go('results'); this.evOpen('survdone');
  },
  ev_survdone() {
    const D = this.survDone, V = this.store.survival, fish = `${D.st.fish} fish`, again = btn('Another day', () => { this.toMenu(); this.evOpen('surv'); });
    const top = D.home ? [head(D.st.done ? 'You won the day' : 'Home safe, but no win', D.st.done ? `Goal done, and home at ${clock(D.hour)}` : `Home at ${clock(D.hour)}, without the goal`), h('p.rank1', null, h('b', null, String(D.st.points)), ' points'), h('p', null, `You brought in ${fish} and earned $${D.st.cash}.`), h('ul.news', null, h('li', null, `${D.goal.text}. ${D.st.done ? 'Done. That paid half again the points' : `You had ${D.goal.n} of ${D.goal.of}. You keep the points and the fish anyway`}`), D.best && h('li', null, h('b', null, 'Your best trip yet')), D.up && h('li', null, h('b', null, `You made ${D.up}`)), D.gear && h('li', null, h('b', null, `New gear: ${D.gear.name}. `), 'Pick it under Gear'), D.patch && h('li', null, h('b', null, `${lakeIn(this.surv.lake, 'jan').name} coat patch. `), 'It is sewn on your sleeve'), D.carved && h('li', null, h('b', null, 'A carved decoy. '), 'It is for the shelf in your fish house. Put it up or take it down at the bait shop'), D.hard && h('li', null, h('b', null, 'You won the hard way. '), `${D.hard === 'cold' ? 'No heater and no extra food' : 'Dull blades all day'}. ${D.painted ? 'That is both lakes' : 'Win the other lake the hard way for the painted decoy'}`), D.painted && h('li', null, h('b', null, 'The rare painted decoy. '), 'It calls the biggest pike. Pick it on the spearing page'), D.spear && h('li', null, h('b', null, 'You won a dark house and a spear. '), 'Pike spearing is open on Mille Lacs'))]
      : [head('You lost the day', ENDS[D.why].join('. ')), h('p', null, `You lost ${fish} and ${D.st.points} points. You keep your gear, your journal and every fish you got to know.`)];
    return [...top, h('p.dim', null, record(V)), row(again, btn('Main menu', () => this.close(), 'main'))];
  },
  // Off to the menu. The trip waits for you in the save
  endSurv() {
    if (!this.surv) return; const S = this.surv; if (S.owe && !S.leg && this.store.survival.open) { this.survHear(pass(S, S.owe, true), true); S.owe = 0; if (this.survEnd) { this.loseFish(S); this.store.survival.open = null; } } if (this.survEnd && this.store.survival.open) { this.loseFish(S); this.store.survival.open = null; }
    this.surv = this.survEnd = this.baitSay = null; this.dropIce(); delete document.body.dataset.ev; this.pills({}); this.world.scenery.near.visible = this.world.scenery.tracks.visible = true; const o = this.cameFrom; this.pail = []; this.lake = o.lake; this.spot = o.spot; this.shift = null; this.air = o.air; this.world.setMonth(monthOf(this.store)); this.world.setLake(o.lake); this.setMode(o.mode); this.setTime(o.time); this.setSpot(o.spot.id); this.cameFrom = null; save(this.store);
  }
};
const airNow = S => S.sky.findLast(w => w.at <= S.hour).air;
export { placeOf };
