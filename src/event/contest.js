import { CROWD, PROFILES, RULES, SECTIONS } from '../data/event.js';
import { isShut, judge } from '../data/limits.js';
import { SPECIES, population } from '../data/species.js';
import { FishSim } from '../sim/fishSim.js';
import { makeRng } from '../sim/rng.js';
import { WEATHER } from '../data/weather.js';
import { airAt, biteAt } from './calendar.js';

export const PLAYER = 'you';
const FIRST = 'Dale Karen Arne Linda Gary Sheila Mike Jen Ole Lena Bev Doug Tammy Wayne Kari Lars Deb Randy Sue Todd Amy Kyle Brenda Erik Nancy Craig Ashley Vern Joan Rick Heidi Neil Pam Scott Gail Ryan Donna Brent Marcy Hank Tess Owen Ivy Levi Nora Gus Elsie Cal Ruby'.split(' ');
const TOWNS = 'Brainerd,Baxter,Nisswa,Pequot Lakes,Crosby,Aitkin,Duluth,St. Cloud,Bemidji,Fargo,Hibbing,Willmar,Mankato,Little Falls,Walker,Moorhead,Virginia,Cloquet,Anoka,Rochester,Eau Claire,Superior,Winona,Ely,Motley'.split(',');
const poisson = (rng, l) => { let k = 0, p = Math.exp(-l), s = p, u = rng.next(); while (u > s && k < 12) { k++; p *= l / k; s += p; } return k; };
export const hundredths = w => Math.max(0.01, Math.round(w * 100) / 100);

// EventLeaderboard. One line per person, holding only the heaviest fish. Equal weights go
// to whoever was weighed first.
export class Leaderboard {
  constructor() { this.rows = []; this.by = new Map(); this.weighed = 0; }
  static above(a, b) { return a.w - b.w || b.t - a.t || b.seq - a.seq; }
  // Returns { rank, better, was }.
  add(who, fish, t) {
    const row = { who, w: hundredths(fish.weight), species: fish.species, length: fish.length, t, seq: ++this.weighed }, old = this.by.get(who), was = old ? this.rank(who) : null;
    if (old && Leaderboard.above(row, old) <= 0) return { rank: was, better: false, was, row };
    if (old) this.rows.splice(this.rows.indexOf(old), 1);
    let lo = 0, hi = this.rows.length; while (lo < hi) { const m = (lo + hi) >> 1; Leaderboard.above(row, this.rows[m]) > 0 ? hi = m : lo = m + 1; }
    this.rows.splice(lo, 0, row); this.by.set(who, row); return { rank: lo + 1, better: true, was, row };
  }
  rank(who) { const r = this.by.get(who); return r ? this.rows.indexOf(r) + 1 : null; }
}

// ContestantManager: who is here, and which hole is theirs.
export function people(holes, seed) {
  const rng = makeRng(seed + 5), kinds = Object.keys(PROFILES), list = [];
  for (const h of holes.list) {
    if (rng.chance(0.055)) continue;                               // nobody bought this one
    let r = rng.next(), k = 0; while ((r -= PROFILES[kinds[k]].share) > 0 && k < kinds.length - 1) k++;
    const p = PROFILES[kinds[k]]; h.owner = { id: list.length + 1, kind: kinds[k], hole: h, skill: p.skill * rng.range(0.6, 1.4), gear: rng.range(0.85, 1.15), name: `${FIRST[rng.int(0, FIRST.length - 1)]} ${'ABCDEGHJKLMNOPRSTVW'[rng.int(0, 18)]}.`, town: TOWNS[rng.int(0, TOWNS.length - 1)] }; list.push(h.owner);
  }
  return list;
}

// NPCContestantSimulation. The whole crowd's day is drawn up front from the same bay, the
// same fish and the same sizes you fish for, so nothing in it reacts to you.
export function crowdDay(holes, list, year, level = 'normal') {
  const rng = makeRng(year.seed + 77), sim = new FishSim({ zone: holes.spot(holes.list[0]), time: 'day', rng, air: year.air }), odds = new Map(), out = [], weight = list.map(p => p.skill * p.gear * holes.luck(p.hole)), sum = weight.reduce((a, b) => a + b, 0), want = CROWD[level].fish * year.bite;
  list.forEach((p, i) => {
    for (let n = poisson(rng, want * weight[i] / sum); n > 0; n--) {
      const z = holes.spot(p.hole), P = PROFILES[p.kind]; let caught, air; do { caught = RULES.start + 1 + 178 * rng.next(); air = airAt(year, caught); } while (rng.next() * 1.6 > biteAt(caught) * WEATHER[air].pace);
      const key = `${p.hole.section.id} ${z.depth} ${air}`; let o = odds.get(key); if (!o) odds.set(key, o = population(z, 'day', air));
      const ids = Object.keys(o).filter(id => !isShut('gull', id)), w = ids.map(id => o[id] * (id === P.likes ? 1.8 : 1)); let r = rng.next() * w.reduce((a, b) => a + b, 0), k = 0; while ((r -= w[k]) > 0 && k < w.length - 1) k++;
      sim.zone = z; let f; do f = sim.sizeFor(ids[k]); while (!Rules.counts({ species: ids[k], ...f }).ok); const t = caught + rng.range(...P.slow) + holes.toScale(p.hole) / P.walk / 60 + rng.range(0.5, 5);
      if (t < RULES.line.casual && !rng.chance(0.03)) out.push({ t, who: p.id, fish: { species: ids[k], ...f } });      // the rest came late, or came in dead
    }
  });
  return out.sort((a, b) => a.t - b.t);
}

// EventRulesEngine: may you do this right now? `level` is 'warn' for a broken rule.
export const Rules = {
  drop(t, held) { return t < RULES.start ? { ok: false, level: 'warn', why: 'No baited lines before the cannon. You may check your depth' } : t >= RULES.end ? { ok: false, why: 'Fishing is closed. Lines up' } : held > t ? { ok: false, why: 'The volunteer still has your rod' } : { ok: true }; },
  gear(item) { return item.ok ? { ok: true, why: 'Allowed' } : { ok: false, why: item.does }; },
  bait(inches) { return inches <= RULES.baitMax ? { ok: true } : { ok: false, why: `Bait fish must be ${RULES.baitMax} inches or shorter` }; },
  holes(n) { return n <= RULES.holesMax ? { ok: true } : { ok: false, why: 'Two holes at most' }; },
  // A fish you may not keep on Gull can't go in the pail, so it can't be weighed. Weighed fish swim
  // away again, so the daily limits don't come into it.
  counts(fish) { const v = judge('gull', fish, []); return v.ok ? { ok: true, why: 'Get it to the scale alive' } : v; },
  weigh(fish, t, alive, line) { return t > line ? { ok: false, why: 'The weigh-in line is closed' } : alive <= 0 ? { ok: false, why: 'It has to be alive. This one can’t count' } : this.counts(fish).ok ? { ok: true } : this.counts(fish); }
};

// ExtravaganzaManager: one contest, from the first ticket to the last weigh-in. No
// graphics in here, so the tests can run it.
export class Contest {
  constructor({ year, holes, level = 'normal', run = false }) {
    this.year = year; this.holes = holes; this.run = run; this.t = RULES.open; this.people = people(holes, year.seed); this.byId = new Map(this.people.map(p => [p.id, p])); this.queue = crowdDay(holes, this.people, year, run && level === 'normal' ? 'hard' : level); this.next = 0; this.board = new Leaderboard(); this.news = []; this.log = []; this.warned = 0; this.held = 0; this.out = false; this.line = RULES.line[run ? 'run' : 'casual'];
  }
  get live() { return this.t >= RULES.start && this.t < RULES.end; }
  get closed() { return this.t >= this.line; }
  get leader() { return this.board.rows[0]; }
  // Move the clock to `t` and weigh in everyone who got there by then.
  to(t) {
    this.t = Math.max(this.t, t);
    while (this.next < this.queue.length && this.queue[this.next].t <= Math.min(this.t, this.line)) { const q = this.queue[this.next++], top = this.leader, r = this.board.add(q.who, q.fish, q.t); if (r.better) this.news.push({ type: 'weigh', row: r.row, rank: r.rank }); if (r.better && r.rank === 1) this.news.push({ type: 'lead', row: r.row, old: top }); else if (r.better && r.rank <= 5) this.news.push({ type: 'high', row: r.row, rank: r.rank }); }
  }
  drain() { const n = this.news; this.news = []; return n; }
  name(who) { const p = this.byId.get(who); return who === PLAYER ? 'You' : `${p.name}, ${p.town}`; }
  caught(fish) { this.log.push({ species: fish.species, length: fish.length, w: hundredths(fish.weight), t: this.t, weighed: false }); }
  // Weigh your fish. Its time is kept to the thousandth of a second.
  weigh(fish, alive, caughtAt) {
    const v = Rules.weigh(fish, this.t, alive, this.line); if (!v.ok) return v;
    const r = this.board.add(PLAYER, fish, Math.round(this.t * 60000) / 60000), l = this.log.findLast(e => e.w === hundredths(fish.weight) && !e.weighed); if (l) l.weighed = true;
    if (r.better) this.bestAt = caughtAt; return { ok: true, ...r };
  }
  warn() { this.warned++; const max = RULES.warnings[this.run ? 'run' : 'casual']; if (this.warned < max) return 'warn'; if (this.run) { this.out = true; return 'out'; } this.warned = 0; this.held = RULES.start + RULES.held; return 'held'; }
  get rank() { return this.board.rank(PLAYER); }
  get best() { return this.board.by.get(PLAYER) ?? null; }
  prize(rank = this.rank) { return rank ? this.year.prizes.find(p => rank <= p.to) ?? null : null; }
}
export { SECTIONS, SPECIES };
