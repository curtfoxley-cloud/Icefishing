import { TIMES } from './times.js';

// Weather is a layer over the light in times.js.
//
// temp    degrees F added to the usual temperature
// gray    how far the sky moves to flat cloud, 0 to 1. `sun` and `fill` scale the lights
// fog     added haze, per meter. `veil` is how much of it reaches the far shore
// snow    share of the flakes that show, and `flake` their size. `blow` is wind strength, for sound and snow
// pace    how often fish come by. `dim` and `bright` lean the odds toward fish that
//         like low light and fish that do not mind the sun
// next    what it can turn into
export const WEATHER = {
  clear: { label: 'Clear', temp: -4, gray: 0, sun: 1, fill: 1, fog: 0, mist: 1, veil: 0, snow: 0, blow: 0.5, pace: 0.95, dim: 0.85, bright: 1.1, next: ['overcast', 'windy'], say: 'The sky is clearing', tip: 'Fish get shy under a bright sky' },
  overcast: { label: 'Overcast', temp: 6, gray: 0.85, sun: 0.22, fill: 1.12, fog: 0.0008, mist: 0.6, veil: 0.1, snow: 0, blow: 0.55, pace: 1.05, dim: 1.25, bright: 1, next: ['clear', 'snow', 'snow'], say: 'Clouds are moving in', tip: 'Walleye like it dim' },
  snow: { label: 'Light snow', temp: 8, gray: 0.5, sun: 0.55, fill: 1.08, fog: 0.0022, mist: 1, veil: 0.3, snow: 0.48, flake: 1.25, blow: 0.4, pace: 1.12, dim: 1.3, bright: 1.05, next: ['overcast', 'heavy', 'clear'], say: 'It is starting to snow', tip: 'Snow often turns the bite on' },
  heavy: { label: 'Heavy snow', temp: 11, gray: 0.95, sun: 0.1, fill: 1.08, fog: 0.014, mist: 1, veil: 0.95, snow: 1, flake: 1.55, blow: 1.05, pace: 1.08, dim: 1.3, bright: 0.85, next: ['snow', 'snow', 'windy'], say: 'Heavy snow is rolling in', tip: 'The far shore is gone. The fish are not' },
  windy: { label: 'Windy', temp: -2, gray: 0.25, sun: 0.85, fill: 1, fog: 0.0024, mist: 0.6, veil: 0.2, snow: 0.16, blow: 1.6, pace: 0.95, dim: 1.05, bright: 0.95, next: ['clear', 'overcast'], say: 'The wind is picking up', tip: 'Snow snakes are running across the ice' },
  fog: { label: 'Freezing fog', temp: -8, gray: 0.62, sun: 0.3, fill: 1.05, fog: 0.022, mist: 1.3, veil: 1, snow: 0.05, flake: 0.7, blow: 0.12, pace: 1, dim: 1.15, bright: 1, next: ['clear', 'overcast'], say: 'Freezing fog is settling in', tip: 'Listen. The ice sings on days like this' }
};
export const WEATHER_IDS = Object.keys(WEATHER);

// Flat cloud, for each period of the day.
const CLOUDY = {
  morning: { zenith: '#76819a', mid: '#9ca2b2', horizon: '#c4b6b4' },
  day: { zenith: '#8795a5', mid: '#a9b6c3', horizon: '#c9d2da' },
  night: { zenith: '#070b13', mid: '#0d1523', horizon: '#1a2433' }
};
const SUNNY = new Set(['perch', 'bluegill', 'pumpkinseed', 'whitefish', 'bass', 'smallmouth', 'tullibee']);
export const lean = (air, id) => { const w = WEATHER[air]; return !w ? 1 : SUNNY.has(id) ? w.bright : w.dim; };

const channels = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, k) => { const p = channels(a), q = channels(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const lerp = (a, b, k) => a + (b - a) * k;

// Northern lights are a treat: this share of nights has them, if the sky is clear enough.
export const AURORA = 0.2;

// Everything the world needs to draw one kind of weather. `open` is how exposed the
// spot is: 1 is usual, less is sheltered.
export function conditions(time, air, open = 1) {
  const T = TIMES[time], w = WEATHER[air], c = CLOUDY[time], g = w.gray, hide = 1 - Math.min(1, g * 1.12), crystals = air === 'fog' && time !== 'night' ? 1 : 0, blow = w.blow * (w.blow > 0.6 ? open : 1);
  return {
    ...T, zenith: blend(T.zenith, c.zenith, g), mid: blend(T.mid, c.mid, g), horizon: blend(T.horizon, c.horizon, g), glowPower: T.glowPower * (1 - g * 0.85),
    disc: crystals ? 0.35 : T.disc * hide, halo: crystals ? 0.85 : T.halo * (air === 'clear' ? 0.6 : hide), stars: T.stars * Math.max(0, 1 - g * 2), aurora: T.aurora * Math.max(0, 1 - g * 2), cloud: lerp(T.cloud, 0.12, g), cloudColor: blend(T.cloudColor, c.mid, g),
    sun: { ...T.sun, color: blend(T.sun.color, time === 'night' ? '#8fb0ea' : '#f1f0f0', g * 0.8), power: T.sun.power * w.sun }, hemi: { ...T.hemi, sky: blend(T.hemi.sky, time === 'night' ? '#32486a' : '#b9c4d2', g), power: T.hemi.power * w.fill * (1 + g * 0.18) },
    fog: T.fog + w.fog * (time === 'night' ? 0.8 : 1), mist: Math.min(1, T.mist * w.mist + (air === 'fog' ? 0.35 : 0)), veil: w.veil, snow: w.snow, flake: w.flake ?? 1, blow, gust: 0.35 + blow * 1.55, drift: Math.min(2.4, Math.max(0, blow - 0.35) * 1.5),
    windows: w.veil > 0.8 ? Math.max(T.windows, 0.7) : T.windows
  };
}
// Part way from one sky to the next.
export function between(a, b, k) {
  const out = { ...b };
  for (const key in b) { const x = a[key], y = b[key]; if (typeof y === 'number') out[key] = lerp(x, y, k); else if (typeof y === 'string' && y[0] === '#') out[key] = blend(x, y, k); else if (y && typeof y === 'object') out[key] = between(x, y, k); }
  return out;
}

const USUAL = { clear: 3, overcast: 2.6, snow: 3, heavy: 1.3, windy: 1.5, fog: 0.9 };
export function rollWeather(rng, lake, time, not) {
  const odds = WEATHER_IDS.map(id => id === not ? 0 : USUAL[id] * (lake.air?.[id] ?? 1) * (id === 'fog' ? { morning: 1.6, day: 0.4, night: 1 }[time] : 1));
  let r = rng.next() * odds.reduce((a, b) => a + b, 0), i = 0; while ((r -= odds[i]) > 0 && i < odds.length - 1) i++;
  return WEATHER_IDS[i];
}
export const reading = (time, air) => `${WEATHER[air].label}, ${String(TIMES[time].temp + WEATHER[air].temp).replace('-', '−')}°F`;
