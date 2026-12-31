// Dark house spearing: the rules hold, a careful spearer does well and a careless one does not.
import assert from 'node:assert/strict';
import { Spearing } from '../src/sim/spear.js';
import { SPEAR, DECOYS } from '../src/data/spear.js';
const dt = 1 / 30;
// care: judges size. calm: moves the hand slowly and tugs gently. lead: aims where the fish will be.
function day(seed, { decoy = 'perch', care = true, calm = true, tug = true, blind = 0 } = {}) {
  const S = new Spearing({ seed, decoy }), E = {}; let tugIn = 0, hold = 0, aim = { ...S.aim };
  for (let t = 0; t < 1200 && S.mode !== 'over'; t += dt) {
    const f = S.fish.filter(f => f.kind !== 'perch' && ['come', 'look', 'think', 'rush'].includes(f.state)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0], inp = {}, near = f && f.state !== 'come';
    if (tug && (tugIn -= dt) <= 0) { inp.work = true; tugIn = !calm ? 0.35 : near ? 2.6 : 0.9; }
    if (f && S.mode === 'watch') {
      const guess = f.length * (1 + blind * Math.sin(f.id * 7.7)), ok = !care || (f.kind === 'pike' && guess <= SPEAR.max);
      if (ok && near) { const tm = -f.y / 11, k = 0.22, px = f.x + Math.cos(f.dir) * (f.L * k + f.v * tm), pz = f.z + Math.sin(f.dir) * (f.L * k + f.v * tm), q = -f.y / S.eye.y, shake = 0.16 * Math.sin(t * 1.9 + f.id), a = { x: (px + S.eye.x * q) / (1 + q) + shake, z: (pz + S.eye.z * q) / (1 + q) + shake * 0.7 }, d = Math.hypot(a.x - S.aim.x, a.z - S.aim.z), go = Math.min(d, (calm ? 1.3 : 6) * dt * 3); if (d > 1e-3) aim = { x: S.aim.x + (a.x - S.aim.x) / d * go * (calm ? 1 : 3), z: S.aim.z + (a.z - S.aim.z) / d * go * (calm ? 1 : 3) }; hold = d < 0.16 ? hold + dt : 0; if (hold > (calm ? 0.4 : 0)) { inp.throw = true; hold = 0; } }
    }
    inp.aim = aim; inp.pull = true; for (const e of S.step(dt, inp)) E[e.type] = (E[e.type] ?? 0) + 1; if (S.mode === 'card') S.carryOn();
  }
  return { S, E };
}
const run = (name, o, n = 60) => { const r = { kept: 0, fines: 0, pts: 0, thr: 0, hit: 0, spook: 0, look: 0, min: 0, visits: 0 }; for (let i = 0; i < n; i++) { const { S, E } = day(100 + i, o); assert(S.kept.length <= SPEAR.limit && S.kept.every(c => c.species === 'pike' && c.length <= SPEAR.max)); assert(S.fines.length <= SPEAR.strikes); assert.equal(S.points, [...S.kept, ...S.fines].reduce((a, c) => a + c.total, 0) + S.passed * 25); r.kept += S.kept.length; r.fines += S.fines.length; r.pts += S.points; r.thr += S.throws; r.hit += E.hit ?? 0; r.spook += E.spook ?? 0; r.look += E.look ?? 0; r.min += (S.length - S.left) / 60; r.visits += S.visits; } for (const k in r) r[k] = +(r[k] / n).toFixed(2); console.log(name.padEnd(22), JSON.stringify(r)); return r; };
const good = run('careful', {}), guess = run('careful, poor eye', { blind: 0.15 }), rash = run('throws at everything', { care: false }), wild = run('careful but rough', { calm: false }), idle = run('never works the decoy', { tug: false });
for (const d in DECOYS) run(`decoy ${d}`, { decoy: d });
assert(good.kept > 2.5 && good.fines < 0.3); assert(guess.fines > 0.1 && guess.pts < good.pts); assert(rash.fines > 1.2 && rash.pts < good.pts * 0.5); assert(wild.spook > good.spook + 2 && wild.pts < good.pts); assert(idle.kept < good.kept * 0.6);
{ // a day with no throws ends on time, and a kept fish can't be thrown back
  const S = new Spearing({ seed: 3 }); let n = 0; while (S.mode !== 'over' && n++ < 1e5) S.step(dt); assert(Math.abs(n * dt - S.length) < 0.2 && !S.kept.length);
  const T = new Spearing({ seed: 4 }), f = T.add('pike', SPEAR.max, 0), g = T.add('pike', SPEAR.max + 0.25, 0); assert(T.land(f, true).ok); T.carryOn(); assert(!T.land(g, true).ok && T.points > 0 && T.mode === 'card'); T.carryOn(); assert(!T.land(T.add('muskie', 34, 0), true).ok); }
console.log('Spearing holds up.');
