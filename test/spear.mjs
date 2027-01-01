// Dark house spearing: the rules hold, a careful spearer does well and a careless one does not.
import assert from 'node:assert/strict';
import { Spearing } from '../src/sim/spear.js';
import { charge, isOpen, settleUp, tidySpear, wonOn } from '../src/sim/spear.js';
import { SPEAR, DECOYS, FINE } from '../src/data/spear.js';
import { give } from '../src/event/book.js';
import { TRIPS } from '../src/data/survival.js';
import { pack, unpack } from '../src/carry.js';
const dt = 1 / 30;
// care: judges size. calm: moves the hand slowly and tugs gently. lead: aims where the fish will be.
function day(seed, { decoy = 'perch', care = true, calm = true, tug = true, blind = 0, hard = 'normal', kept } = {}) {
  const S = new Spearing({ seed, decoy, hard, kept }), E = {}; let tugIn = 0, hold = 0, aim = { ...S.aim };
  for (let t = 0; t < 1200 && S.mode !== 'over'; t += dt) {
    const f = S.fish.filter(f => f.kind !== 'perch' && ['come', 'look', 'think', 'rush'].includes(f.state)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0], inp = {}, near = f && f.state !== 'come';
    if (tug && !near) inp.swim = { x: Math.cos(t * 0.9), z: Math.sin(t * 1.7) }; else if (tug && (tugIn -= dt) <= 0) { inp.work = true; tugIn = !calm ? 0.35 : 2.6; }
    if (f && S.mode === 'watch') {
      const guess = f.length * (1 + blind * Math.sin(f.id * 7.7)), ok = !care || (f.kind === 'pike' && guess <= SPEAR.max);
      if (ok && near) { const tm = -f.y / 11, k = 0.22, px = f.x + Math.cos(f.dir) * (f.L * k + f.v * tm), pz = f.z + Math.sin(f.dir) * (f.L * k + f.v * tm), q = -f.y / S.eye.y, shake = 0.16 * Math.sin(t * 1.9 + f.id), a = { x: (px + S.eye.x * q) / (1 + q) + shake, z: (pz + S.eye.z * q) / (1 + q) + shake * 0.7 }, d = Math.hypot(a.x - S.aim.x, a.z - S.aim.z), go = Math.min(d, (calm ? 1.3 : 6) * dt * 3); if (d > 1e-3) aim = { x: S.aim.x + (a.x - S.aim.x) / d * go * (calm ? 1 : 3), z: S.aim.z + (a.z - S.aim.z) / d * go * (calm ? 1 : 3) }; hold = d < 0.16 ? hold + dt : 0; if (hold > (calm ? 0.4 : 0)) { inp.throw = true; hold = 0; } }
    }
    inp.aim = aim; inp.pull = !calm || !S.spear?.wild; for (const e of S.step(dt, inp)) E[e.type] = (E[e.type] ?? 0) + 1; if (S.mode === 'card') S.carryOn();
  }
  return { S, E };
}
const run = (name, o, n = 60) => { const r = { kept: 0, fines: 0, fine: 0, tore: 0, thr: 0, hit: 0, spook: 0, look: 0, min: 0, visits: 0 }; for (let i = 0; i < n; i++) { const { S, E } = day(100 + i, o); assert(S.kept.length <= SPEAR.limit && S.kept.every(c => c.species === 'pike' && c.length <= SPEAR.max)); assert(S.fines.length <= SPEAR.strikes); r.kept += S.kept.length; r.fines += S.fines.length; r.fine += S.fines.reduce((a, c) => a + c.fine, 0); r.tore += E.tore ?? 0; r.thr += S.throws; r.hit += E.hit ?? 0; r.spook += E.spook ?? 0; r.look += E.look ?? 0; r.min += (S.length - S.left) / 60; r.visits += S.visits; } for (const k in r) r[k] = +(r[k] / n).toFixed(2); console.log(name.padEnd(22), JSON.stringify(r)); return r; };
const good = run('careful', {}), guess = run('careful, poor eye', { blind: 0.15 }), rash = run('throws at everything', { care: false }), wild = run('careful but rough', { calm: false }), idle = run('never works the decoy', { tug: false });
for (const d in DECOYS) run(`decoy ${d}`, { decoy: d });
assert(good.kept > 2.5 && good.fines < 0.3); assert(guess.fines > 0.1 && guess.fine > good.fine); assert(rash.fines > 1.2 && rash.fine > 100); assert(wild.spook > good.spook + 2 && wild.spook > 0); assert(idle.kept < good.kept * 0.6);
{ // Each setting is harder than the last, and pulling through a thrash tears the fish off on all but the first
  const old = run('Old Timer', { hard: 'old' }), uff = run('Uff Da', { hard: 'uffda' }), oldRough = run('Old Timer, rough', { hard: 'old', calm: false }); assert(old.min > good.min && uff.kept < old.kept * 0.8 && uff.kept > 1, 'harder'); assert(good.tore === 0 && wild.tore === 0 && old.tore === 0 && oldRough.tore > 1); }
{ // the decoy answers at once, goes where you push it, never circles by itself and stays on its line
  const S = new Spearing({ seed: 9 }), D = S.decoy, x0 = D.x, z0 = D.z; S.step(dt, { work: true }); for (let i = 0; i < 3; i++) S.step(dt); assert(Math.hypot(D.x - x0, D.z - z0) > 0.1 && D.v > 1.2, 'a tug moves it in a tenth of a second');
  let spun = 0, was = D.turn; for (let i = 0; i < 150; i++) { S.step(dt); spun += Math.abs(D.turn - was); was = D.turn; } assert(spun < 0.8 && D.v < 0.1, 'it glides and stops');
  for (const [x, z] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) { const a = D.x * x + D.z * z; for (let i = 0; i < 24; i++) S.step(dt, { swim: { x, z } }); assert(D.x * x + D.z * z > a + 0.35, `pushed ${x} ${z}`); for (let i = 0; i < 60; i++) { S.step(dt, { swim: { x, z } }); assert(Math.hypot(D.x, D.z) < 1.6); } }
  const q = new Spearing({ seed: 9 }); for (let i = 0; i < 240; i++) q.step(dt, { swim: { x: 0.55, z: 0 } }); assert(q.decoy.life > 0.5 && q.decoy.life < 0.72, 'half a push is gentle'); for (let i = 0; i < 240; i++) q.step(dt, { swim: { x: 1, z: 0 } }); assert(q.decoy.life > 0.9); }
{ // two lakes open it, wins from before count, and fines come out of the bank
  const s = tidySpear({ journal: {}, points: 0, landed: 0, survival: { n: 9, goals: 7 }, event: { gear: {}, cash: 120 } }), E = s.event, [a, b] = Object.values(TRIPS).map(t => t.gear); assert(!isOpen(s)); give(E, a); assert(!isOpen(s) && wonOn(s).length === 1); give(E, b); assert(isOpen(s)); assert(isOpen(JSON.parse(JSON.stringify(s)))); assert(!isOpen({}));
  assert.deepEqual(charge(s, E, 50), { paid: 50, owe: 0 }); assert.equal(E.cash, 70); assert.deepEqual(charge(s, E, 100), { paid: 70, owe: 30 }); assert.equal(E.cash, 0); E.cash = 20; assert.equal(settleUp(s, E), 10); assert.equal(E.cash, 0); E.cash = 50; assert.equal(settleUp(s, E), 0); assert.equal(E.cash, 40);
  s.spear.owe = 30; s.spear.best = [28, 5]; const u = unpack(pack(s)); assert.deepEqual(u.spear, s.spear); assert(isOpen(u)); assert(!('spear' in unpack(pack({ ...s, spear: undefined })))); for (const bad of [null, 4, { owe: -3, decoy: 'constructor', best: ['x'] }]) assert.deepEqual(tidySpear({ spear: bad }).spear, tidySpear({}).spear); }
{ // pike kept with a hook count against the spear
  const kept = [1, 2, 3].map(() => ({ id: 'pike', length: 25, lake: 'millelacs' })), S = new Spearing({ seed: 2, kept }); assert.equal(S.room, 2); for (let i = 0; i < 2; i++) { S.land(S.add('pike', 25, 0), true); S.carryOn(); } assert.equal(S.why, 'limit'); assert.equal(new Spearing({ kept: [...kept, ...kept] }).room, 0);
  const F = new Spearing({ seed: 2 }); for (const [k, want] of [['pike', 50], ['muskie', 200], ['walleye', 150]]) { assert.equal(F.land(F.add(k, 36, 0), true).fine, want); F.carryOn(); } assert.equal(F.why, 'fined'); assert.equal(FINE.steps.length, SPEAR.strikes); }
{ // a day with no throws ends on time, and a kept fish can't be thrown back
  const S = new Spearing({ seed: 3 }); let n = 0; while (S.mode !== 'over' && n++ < 1e5) S.step(dt); assert(Math.abs(n * dt - S.length) < 0.2 && !S.kept.length);
  const T = new Spearing({ seed: 4 }), f = T.add('pike', SPEAR.max, 0), g = T.add('pike', SPEAR.max + 0.25, 0); assert(T.land(f, true).ok); T.carryOn(); assert(!T.land(g, true).ok && T.mode === 'card'); T.carryOn(); assert(!T.land(T.add('muskie', 34, 0), true).ok); }
{ // letting up calms a thrash within a quarter second every time, holding on through one tears loose, and a slow thumb is forgiven
  for (const hard of ['old', 'uffda']) for (const lag of [0.1, 0.3, 0.45]) { const S = new Spearing({ seed: 5, hard }), f = S.add('pike', 28, 0); S.fish = [f]; f.state = 'pinned'; f.pin = 0; S.spear = { y: -5, v: 8, aim: { x: 0.5, z: 0.2 }, from0: { x: 0.5, z: 0.2 }, hit: f, clean: true, tear: 0, next: 0.8 }; S.mode = 'haul'; S.pull = 0; let on = 0, since = 0, thrashes = 0, tore = 0; for (let t = 0; t < 40 && S.mode === 'haul'; t += dt) { const pull = on < lag; if (!pull) since += dt; for (const e of S.step(dt, { pull })) { if (e.type === 'thrash') { thrashes++; since = 0; } if (e.type === 'calm') { assert(e.good && since < 0.25, `calm in ${since}`); } if (e.type === 'tore') tore++; } on = S.spear?.wild ? on + dt : 0; } assert(thrashes >= 1 && !tore && S.mode === 'card', `${hard} ${lag}`); }
  const S = new Spearing({ seed: 5, hard: 'old' }), f = S.add('pike', 28, 0); S.fish = [f]; f.state = 'pinned'; f.pin = 0; S.spear = { y: -5, v: 8, aim: { x: 0.5, z: 0.2 }, from0: { x: 0.5, z: 0.2 }, hit: f, clean: true, tear: 0, next: 0.8 }; S.mode = 'haul'; S.pull = 0; let t = 0, tore = 0; while (!tore && t < 10 && S.mode === 'haul') { t += dt; for (const e of S.step(dt, { pull: true })) if (e.type === 'tore') tore = t; } assert(tore > 1.5 && tore < 3, `tore ${tore}`); }
console.log('Spearing holds up.');
