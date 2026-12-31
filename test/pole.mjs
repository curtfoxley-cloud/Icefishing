// The pole must never go through the ice, however hard the fish pulls. With no fish on, the pole
// must still go all the way down, so the hands only come up when they have to.
// The pole's colors are painted on a canvas, so stand one in.
const blank = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : blank, apply: () => blank, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => blank }) };
const { Rod } = await import('../src/world/tackle.js');
const rod = new Rod(-1.62), low = () => Math.min(...rod.pts.map(p => p.y), ...rod.wp.map(p => p.y));
let worst = 9, bad = 0;
const run = (lift, load, n, still = 0.5 + load * 0.3) => { for (let i = 0; i < n; i++) { rod.update(1 / 60, { lift, load: typeof load === 'function' ? load(i) : load, spring: { still, tug: 0 }, slack: 0, reel: 0 }); worst = Math.min(worst, low()); } };
const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${text}`); };
for (const lift of [0, 0.12, 0.5, 1]) for (const load of [2, 5, 9, 14, 30]) { run(1, 0, 40); run(lift, load, 60); run(lift, i => i % 20 < 10 ? load : 0, 60, 2); }
say(worst > 0.18, `lowest point under any pull: ${(worst * 100).toFixed(0)} cm above the ice`);
const rest = []; for (const lift of [0, 0.12, 0.5, 1]) { run(lift, 0, 200, 0.27); rest.push(rod.tip.y); }
say(rest[0] < 0.5 && rest.every((y, i) => !i || y > rest[i - 1] + 0.04), `no fish, tip height as the pole comes up: ${rest.map(y => y.toFixed(2)).join(', ')} m`);
const pulled = []; for (const load of [1, 3, 5, 8]) { run(0.12, load, 200); pulled.push(low()); }
say(pulled.every((y, i) => !i || y < pulled[i - 1]), `a harder pull still bends it lower: ${pulled.map(y => y.toFixed(2)).join(', ')} m`);
process.exit(bad ? 1 : 0);
