import { clamp } from './rng.js';

// A Survival ride, laid out in meters. You start at 0, 0 and the place you want is at 0, -long.
// No graphics here. The picture is in world/way.js, and the costs in miles come from sim/survival.js.
//   far     how much riding a trip of so many miles is        deep    what a meter off the road counts for
//   half    how wide the road is, to each side                slack   how much farther than the best line is free
//   near    how close counts as there                         foot    how much slower than the sled you walk, on the clock
export const WAY = { far: m => Math.min(600, 200 + 18 * m), half: 5, deep: 1.7, slack: 1.1, near: 13, foot: 6, step: 4 };

// r is a route from sim/survival.js. `miles` is the straight way there, `ice` how many fields of thin ice are on it
export function layWay(rng, r, miles, ice = 0) {
  const long = WAY.far(miles), road = [], side = rng.chance(0.5) ? 1 : -1;
  if (r.way === 'road') {
    const n = Math.max(1, Math.round(long / 170)), a = rng.range(24, 32) * side, b = rng.range(2, 4);
    for (let d = 0; d <= long + 0.1; d += WAY.step) { const k = d / long, ends = clamp(Math.min(d, long - d) / 45); road.push([ends * ends * (3 - 2 * ends) * (a * Math.sin(k * n * Math.PI * 2) + b * Math.sin(k * n * 6.1 * Math.PI)), -d]); }
    road.push([0, -long]);
  }
  let best = long; if (road.length) { best = 0; for (let i = 1; i < road.length; i++) best += Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]); }
  // Straight across, you start out pointed the wrong way, and have to find the heading
  return { ...r, long, road, best, yaw: road.length ? 0 : side * rng.range(0.6, 1.1), ice: ice > 1 ? [0.29, 0.69].map(k => -long * k) : ice ? [-long * 0.5] : [], gone: 0, paid: 0, close: long, foot: false };
}
// Meters from the middle of the road
export function offRoad(W, x, z) { let d = Infinity; for (const [a, b] of W.road) d = Math.min(d, Math.hypot(x - a, z - b)); return d; }
export const deep = (W, x, z) => W.road.length > 0 && offRoad(W, x, z) > WAY.half;
export const left = (W, x, z) => Math.hypot(x, z + W.long);
// Which way it is, clockwise from straight ahead at the start
export const toward = (W, x, z) => Math.atan2(-x, W.long + z);
// You rode `m` meters. Returns the hours that took and the gas it burned past what the trip was meant to cost
export function rode(W, m, off = false) {
  const was = W.gone, plan = W.best * WAY.slack; W.gone += m * (off ? WAY.deep : 1); const share = clamp(W.gone / plan), over = Math.max(0, W.gone - plan) - Math.max(0, was - plan);
  const hours = W.hours * (share - W.paid), more = over / W.best; W.paid = share; return { hours, over: more * W.hours * (W.foot ? WAY.foot : 1), gas: W.foot ? 0 : more * W.gas };
}
const DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const heading = a => DIRS[(Math.round(a / (Math.PI / 4)) % 8 + 8) % 8];
