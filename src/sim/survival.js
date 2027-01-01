import { CHARTS } from '../data/charts.js';
import { LAKES } from '../data/lakes.js';
import { SPECIES } from '../data/species.js';
import { TIMES } from '../data/times.js';
import { nextWeather, rollWeather, WEATHER } from '../data/weather.js';
import { GOALS, PACK, SURVIVAL as K, TRIPS, tripOn, USUAL } from '../data/survival.js';
import { clamp, makeRng } from './rng.js';

// The rules of a Survival trip. No graphics here. A trip is plain data, so it can be saved at any moment:
//   lake           an id from TRIPS
//   n, seed        which trip it is            at       the spot you are at, or 'landing'
//   hour           the time, 13.5 is 1:30 PM   warm     1 is warm and 0 is too cold to go on
//   gas            miles left                  food, cups, bait, lures    what is left of each
//   brew           the hour the last cup of coffee stops working     soak    1 is soaked and 0 is dry
//   has            things you packed           heat     the heater is on
//   sky            [{ at, air }]: the day's weather, first to last. `off` is how wrong the radio is about it
//   goal, pail     the job, and the fish you kept        points    what the catches paid, still at risk
//   holes, honed        how many holes you drilled, and if you ever sharpened the blades
//   bare                you left the heater and the hotdish at home
//   edge, line, burn    how good the blades, the line and the heater still are, 1 to 0
//   ate            fish you cooked. They still count against the limit
//   owe            hours of a ride that have not gone by yet
//   leg            the ride you are on, so you can quit and come back to it. See startOpen in survive.js
//   landed         every fish, kept or not     wet      times you broke through

const place = (id, lake) => (id === 'landing' ? tripOn(lake).landing.place : CHARTS[lake].spots[id]);
export const placeOf = (id, lake) => (id === 'landing' ? tripOn(lake).landing : LAKES[lake].spots.find(s => s.id === id));
export const milesTo = (a, b, lake) => { const [p, q] = [place(a, lake), place(b, lake)], [m, px] = CHARTS[lake].mile; return Math.hypot(p[0] - q[0], p[1] - q[1]) * m / px; };
// Half way between two places, on the chart
export const midway = (a, b, lake) => [0, 1].map(i => (place(a, lake)[i] + place(b, lake)[i]) / 2);
export const bearing = (a, b, lake) => Math.atan2(place(b, lake)[0] - place(a, lake)[0], place(a, lake)[1] - place(b, lake)[1]);

// The hour in the words the rest of the game uses. The last light is like the first, and the fish think so too
export const timeAt = hour => (hour < 10 ? 'morning' : hour < 15 ? 'day' : hour < K.dark ? 'morning' : 'night');
export const clock = hour => { const m = Math.floor(hour * 60 + 1e-6), h = m / 60 | 0; return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const span = hours => { const m = Math.max(0, Math.round(hours * 60)), h = m / 60 | 0; return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };

// What the day will be like. You see this before you pack
export function plan(n, seed, id = 'lotw') {
  const rng = makeRng(seed), lake = LAKES[id], sky = [{ at: 0, air: rollWeather(rng, lake, 'morning', 'heavy'), off: 0 }]; let at = K.start, before;
  for (;;) { at += rng.range(1.8, 3.6); if (at > K.dark) break; const last = sky.at(-1).air, air = nextWeather(rng, lake, timeAt(at), last, before); before = last; sky.push({ at, air, off: rng.range(-0.8, 0.8) }); }
  const ids = tripOn(id).goals; return { lake: id, n, seed, sky, goal: ids[rng.int(0, ids.length - 1)] };
}
export function newTrip(day, picks = USUAL) {
  const S = { ...day, at: 'landing', hour: K.start, warm: 1, gas: tripOn(day.lake).gas, ...K.kit, has: {}, heat: false, edge: 1, line: 1, burn: 1, holes: 0, honed: false, bare: !picks.includes('heater') && !picks.includes('food'), brew: 0, soak: 0, pail: [], ate: [], leg: null, points: 0, owe: 0, landed: 0, wet: 0 };
  for (const id of picks.slice(0, K.picks)) { const p = PACK[id]; if (p.has) S.has[id] = true; if (p.can) S.gas += tripOn(S.lake).can; for (const k in p.add) S[k] += p.add[k]; } return S;
}
export const airAt = (S, hour = S.hour) => S.sky.findLast(w => w.at <= hour).air;
// The next change, as the radio has it. It is right about what is coming, and roughly right about when
export function radio(S) { const w = S.sky.find(w => w.at > S.hour); return w ? { air: w.air, at: Math.max(S.hour, Math.round(w.at + w.off)) } : null; }

// Warmth lost in an hour here. `ride` is on the sled, with no heater and no windbreak
export function chillAt(S, ride) {
  const c = K.cold, W = WEATHER[airAt(S)], time = timeAt(S.hour), t = TIMES[time].temp + W.temp, screen = S.has.screen && !ride ? c.screen : 1, open = placeOf(S.at, S.lake).open ?? LAKES[S.lake].open;
  return (c.base + c.degree * Math.max(0, 32 - t) + c.wind * W.blow * open * (ride ? 1 : screen)) * (ride ? c.ride : screen < 1 ? 0.85 : 1) * (S.hour >= K.dark ? c.night : 1) * (S.hour < S.brew ? K.coffee.slow : 1) * (1 + K.wet.chill * S.soak);
}
// Let time go by. Returns what happened, in order: air, crack, healed, dried, clog, cool, stiff, numb, saver, dusk, dark, then cold or late, which end the trip
export function pass(S, hours, ride = false) {
  const out = []; let left = hours;
  while (left > 1e-9) {
    const d = Math.min(left, 0.05), was = { hour: S.hour, warm: S.warm, air: airAt(S), cut: cracked(S) }; left -= d;
    if (S.heat && !ride) { S.gas -= K.heat * d; if (S.gas <= reserve(S)) { S.gas = Math.max(0, S.gas); S.heat = false; out.push('saver'); } S.burn = Math.max(0, S.burn - K.wear.burn * d * (WEATHER[airAt(S)].blow > 1 ? K.wear.gust : 1)); if (!S.burn && S.heat) { S.heat = false; out.push('clog'); } }
    S.warm = clamp(S.warm + ((S.heat && !ride ? K.cold.heater : 0) - chillAt(S, ride)) * d); S.hour += d; if (S.soak) { S.soak = Math.max(0, S.soak - d / (S.heat && !ride ? K.wet.heater : K.wet.dry)); if (S.soak < 1e-6) { S.soak = 0; out.push('dried'); } }
    if (airAt(S) !== was.air) out.push('air'); if (cracked(S) !== was.cut) out.push(was.cut ? 'healed' : 'crack'); for (const [k, v] of [['cool', 0.6], ['stiff', 0.4], ['numb', 0.2]]) if (was.warm >= v && S.warm < v) out.push(k);
    for (const [k, h] of [['dusk', K.dark - 1.5], ['dark', K.dark]]) if (was.hour < h && S.hour >= h) out.push(k);
    if (S.warm <= 0) { out.push('cold'); break; } if (S.hour >= K.late) { out.push('late'); break; }
  }
  return out;
}
// On some lakes the wind breaks the ice, and the staked road is cut until it freezes again
export function cracked(S, hour = S.hour) {
  const C = tripOn(S.lake).crack; if (!C) return false;
  return S.sky.some((w, i) => { if (WEATHER[w.air].blow <= 1) return false; const from = Math.max(w.at, K.start) + C.after, to = S.sky[i + 1]?.at ?? 99; return to > from && hour >= from && hour < to + C.heal; });
}
// Ways to get somewhere. The staked road is checked and longer. The straight way crosses thin ice
export function route(S, to, way) {
  const drag = K.drag[airAt(S)], miles = milesTo(S.at, to, S.lake) * (way === 'road' ? K.road : 1), gas = Math.ceil(miles * drag), check = way === 'straight' && S.has.spud ? 0.08 : 0;
  return { to, way, miles: Math.round(miles), gas, hours: miles * drag / K.mph + check, cut: way === 'road' && cracked(S), ok: S.gas >= gas && !(way === 'road' && cracked(S)) };
}
// Gas for the shortest way home in this weather, and a little over. The heater stops here
export const reserve = S => (S.at === 'landing' ? 0 : route(S, 'landing', 'straight').gas + 1);
export const stuck = S => S.at !== 'landing' && !route(S, 'landing', 'straight').ok;
export function setOff(S, r) { S.gas -= r.gas; S.at = r.to; S.heat = false; }
// Through the ice, and out again
export function plunge(S) { const p = K.plunge; S.wet++; S.soak = 1; S.brew = 0; S.warm = clamp(S.warm - p.warm); S.gas = Math.max(0, S.gas - p.gas); S.bait = Math.ceil(S.bait * (1 - p.bait)); return S.warm <= 0; }
export function eat(S) { if (S.food < 1 || S.warm > 0.95) return false; S.food--; S.warm = clamp(S.warm + K.cold.meal); return true; }
// Coffee: a little warmth now, and the cold bites less for a while. `hot` is how hot the thermos still is
export const hot = S => 1 - (1 - K.coffee.last) * clamp((S.hour - K.start) / (K.dark - K.start));
export const sipping = S => S.hour < S.brew;
export function drink(S) { if (S.cups < 1 || sipping(S)) return false; S.cups--; S.warm = clamp(S.warm + K.coffee.lift * hot(S)); S.brew = S.hour + K.coffee.hours * hot(S); return true; }
export function change(S) { if (!S.has.dry || !S.soak) return false; delete S.has.dry; S.soak = 0; S.warm = clamp(S.warm + K.wet.change); return true; }
// The fish you would cook: the smallest one the goal can spare, or the smallest one
export function panFish(S) { const n = goalOf(S).n, l = [...S.pail].sort((a, b) => a.weight - b.weight || a.length - b.length), spare = l.find(f => goalOf({ ...S, pail: S.pail.filter(q => q !== f) }).n === n); return l.length ? { fish: spare ?? l[0], hurts: !spare } : null; }
// Cook it on the heater. Returns the fish. Let K.fry.hours go by yourself
export function fry(S) { const p = S.heat && panFish(S); if (!p) return null; S.pail.splice(S.pail.indexOf(p.fish), 1); S.ate.push(p.fish); S.warm = clamp(S.warm + K.fry.warm); return p.fish; }
// Wear on your gear, and putting it right. How fast the auger cuts, how strong the line is, and the gas a hole takes
export const biteOf = S => K.wear.dull + (1 - K.wear.dull) * S.edge;
export const holdOf = S => K.wear.weak + (1 - K.wear.weak) * S.line;
export const holeGas = S => K.hole + K.wear.thirst * (1 - S.edge);
export function bored(S, inches) { S.edge = Math.max(0, S.edge - K.wear.inch * inches); S.holes++; }
// A fish was on. If the line parted, you cut it back to good line when you tied on again
export function fought(S, { weight, worst = 0, pike = false, cut = false }) { const w = K.wear; S.line = cut ? 1 : Math.max(0, S.line - w.fish - w.heavy * clamp(weight / 6) - w.strain * clamp(worst) - (pike ? w.teeth : 0)); }
export const worn = (S, k) => S[k] < K.wear.mend && (k !== 'burn' || !!S.has.heater);
export const fixTime = (S, k) => K.fix[k] * (S.has.tools ? K.fix.tools : 1);
// Good as new. Let fixTime go by yourself. You can't clean a heater that is lit
export function fix(S, k) { if (!worn(S, k)) return false; if (k === 'burn') S.heat = false; if (k === 'edge') S.honed = true; S[k] = 1; return true; }
export function spend(S, what) { if (S[what] > 0) S[what]--; return S[what]; }
export const goalOf = S => { const g = GOALS[S.goal], n = Math.min(g.of, g.n(S.pail)); return { text: g.text, word: g.word, n, of: g.of, done: n >= g.of, share: n / g.of, now: `${n} of ${g.of} ${g.word}`, ...g.so?.(S.pail) }; };
// Would keeping this fish, { id, length, spot }, bring the goal closer?
export const helps = (S, f) => goalOf({ ...S, pail: [...S.pail, f] }).n > goalOf(S).n;
// What is in it for you if you get home now
export function stake(S) { const done = goalOf(S).done; return { done, fish: S.pail.length, points: S.points + (done ? Math.round(S.points * K.pay.bonus) : 0), cash: S.pail.length * K.pay.fish + (done ? K.pay.goal : 0) }; }

// The save. `store.survival` is { n: trips taken, home: trips you got home from, best, goals, hard: lakes won the hard way, open }
const num = (v, max, d = 0) => (Number.isFinite(v) ? clamp(v, 0, max) : d), whole = (v, max) => Math.round(num(v, max));
export function tidySurvival(s) {
  const V = s.survival && typeof s.survival === 'object' ? s.survival : {}, b = V.best, n = whole(V.n, 1e6);
  s.survival = { n, home: Math.min(n, whole(V.home, 1e6)), goals: Math.min(n, whole(V.goals, 1e6)), best: b && num(b.points, 1e6) ? { points: whole(b.points, 1e6), fish: whole(b.fish, 999) } : null, picks: goodPicks(V.picks), hard: Object.fromEntries(Object.keys(TRIPS).filter(id => V.hard?.[id] === true).map(id => [id, true])), open: tidyTrip(V.open) }; return s;
}
const goodPicks = l => { const p = [...new Set(Array.isArray(l) ? l : [])].filter(k => typeof k === 'string' && Object.hasOwn(PACK, k)).slice(0, K.picks); return p.length === K.picks ? p : [...USUAL]; };
function tidyTrip(S) {
  const lake = S?.lake ?? 'lotw'; if (!S || typeof S !== 'object' || typeof lake !== 'string' || !Object.hasOwn(TRIPS, lake) || !placeOf(S.at, lake) || typeof S.goal !== 'string' || !Object.hasOwn(GOALS, S.goal) || !Array.isArray(S.sky)) return null;
  const sky = S.sky.filter(w => w && typeof w.air === 'string' && Object.hasOwn(WEATHER, w.air) && Number.isFinite(w.at)).slice(0, 12).map(w => ({ at: w.at, air: w.air, off: Number.isFinite(w.off) ? w.off : 0 })); if (!sky.length || sky[0].at > K.start) return null;
  const hour = num(S.hour, 24, 24), warm = num(S.warm, 1); if (hour < K.start || hour >= K.late || !warm) return null;
  return { lake, n: whole(S.n, 1e6), seed: whole(S.seed, 2 ** 32), sky, goal: S.goal, at: S.at, hour, warm, gas: num(S.gas, 200), food: whole(S.food, 20), cups: whole(S.cups, 20), bait: whole(S.bait, 99), lures: whole(S.lures, 20), has: Object.fromEntries(Object.keys(PACK).filter(k => PACK[k].has && S.has?.[k]).map(k => [k, true])), heat: false, edge: num(S.edge, 1, 1), line: num(S.line, 1, 1), burn: num(S.burn, 1, 1), holes: whole(S.holes, 99), honed: !!S.honed, bare: S.bare === true && !S.has?.heater, brew: num(S.brew, 24), soak: num(S.soak, 1),
    pail: tidyPail(S.pail), ate: tidyPail(S.ate), leg: tidyLeg(S.leg, S.at, lake), points: whole(S.points, 1e6), owe: num(S.owe, 6), landed: whole(S.landed, 999), wet: whole(S.wet, 99) };
}
const tidyPail = l => (Array.isArray(l) ? l : []).filter(f => f && typeof f.id === 'string' && Object.hasOwn(SPECIES, f.id) && num(f.length, 99)).slice(0, 200).map(f => ({ id: f.id, length: num(f.length, 99), weight: num(f.weight, 199), spot: typeof f.spot === 'string' ? f.spot.slice(0, 20) : '' }));
// A ride you left in the middle. If anything about it is wrong, you are simply there, as before
function tidyLeg(L, to, lake) {
  const far = v => Number.isFinite(v) && Math.abs(v) < 1e5; if (!L || typeof L !== 'object' || L.from === to || !placeOf(L.from, lake) || !['road', 'straight'].includes(L.way) || !(Number.isInteger(L.key) && L.key >= 0 && L.key < 2 ** 32) || ![L.miles, L.gas, L.hours, L.x, L.z, L.yaw, L.gone, L.paid].every(far)) return null;
  return { from: L.from, to, way: L.way, key: L.key, miles: num(L.miles, 99), gas: num(L.gas, 200), hours: num(L.hours, 6), ice: whole(L.ice, 2), x: L.x, z: L.z, yaw: L.yaw, gone: num(L.gone, 1e5), paid: num(L.paid, 1), foot: !!L.foot };
}
