import { TIMES } from './times.js';

// Weather is a layer over the light in times.js.
//
// temp    degrees F added to the usual temperature
// dim     what the fish see of the sky: -1 is hard sun and 1 is the middle of a snowstorm
// gray    how far the sky moves to flat cloud, 0 to 1. `sun` and `fill` scale the lights
// clouds  how much broken cloud shows, if not the usual. `pass` is how much the sun fades as one goes over
// fog     added haze, per meter. `veil` is how much of it reaches the far shore
// snow    share of the flakes that show, and `flake` their size. `blow` is wind strength, for sound, snow and fish
// under   how much light gets through the ice, for the underwater camera
// next    what it can turn into
export const WEATHER = {
  clear: { label: 'Clear', temp: -4, dim: -1, gray: 0, sun: 1, fill: 1, pass: 0.12, fog: 0, mist: 1, veil: 0, snow: 0, blow: 0.5, next: ['overcast', 'windy'], say: 'The sky is clearing', tip: 'Some fish like the sun. Others sit tight to the bottom' },
  overcast: { label: 'Overcast', temp: 6, dim: 0.65, gray: 0.85, sun: 0.22, fill: 1.12, fog: 0.0008, mist: 0.6, veil: 0.1, snow: 0, blow: 0.55, under: 0.8, next: ['clear', 'snow', 'snow'], say: 'Clouds are moving in', tip: 'Fish that like low light come up to feed' },
  snow: { label: 'Light snow', temp: 8, dim: 0.5, gray: 0.5, sun: 0.55, fill: 1.08, pass: 0.3, fog: 0.0022, mist: 1, veil: 0.3, snow: 0.48, flake: 1.25, blow: 0.4, under: 0.72, next: ['overcast', 'heavy', 'clear'], say: 'It is starting to snow', tip: 'It gets darker under the ice, and some fish like that' },
  heavy: { label: 'Heavy snow', temp: 11, dim: 1, gray: 0.95, sun: 0.1, fill: 1.08, fog: 0.014, mist: 1, veil: 0.95, snow: 1, flake: 1.55, blow: 1.05, under: 0.55, next: ['snow', 'snow', 'windy'], say: 'Heavy snow is rolling in', tip: 'The far shore is gone. The fish are not' },
  windy: { label: 'Windy', temp: -2, dim: -0.35, gray: 0.25, sun: 0.85, fill: 1, clouds: 0.6, pass: 0.5, fog: 0.0024, mist: 0.6, veil: 0.2, snow: 0.16, blow: 1.6, next: ['clear', 'overcast'], say: 'The wind is picking up', tip: 'Snow snakes are running across the ice' },
  fog: { label: 'Freezing fog', temp: -8, dim: 0.4, gray: 0.62, sun: 0.3, fill: 1.05, fog: 0.022, mist: 1.3, veil: 1, snow: 0.05, flake: 0.7, blow: 0.12, under: 0.7, next: ['clear', 'overcast'], say: 'Freezing fog is settling in', tip: 'Listen. The ice sings on days like this' }
};
export const WEATHER_IDS = Object.keys(WEATHER);

// Flat cloud, for each period of the day.
const CLOUDY = {
  morning: { zenith: '#76819a', mid: '#9ca2b2', horizon: '#c4b6b4' },
  day: { zenith: '#8795a5', mid: '#a9b6c3', horizon: '#c9d2da' },
  night: { zenith: '#070b13', mid: '#0d1523', horizon: '#1a2433' }
};
const clamp = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x));

// What fish notice about the weather: how dim it is, how hard it blows and how cold it is for the
// hour, each from -1 to 1. That is all they notice. `mild` is how many degrees warmer than usual
// this outing is. Night is dark under any sky, so the sky matters less then.
export const MILD = 8;
export const feel = (time, air, mild = 0) => { const w = WEATHER[air]; return { dim: w.dim * (time === 'night' ? 0.4 : 1), wind: clamp((w.blow - 0.5) / 1.1), cold: clamp(-(w.temp + mild) / 14) }; };
// How a fish takes to it: 1 is an ordinary day. `sky` is its row in species.js. This one number
// sets how many are about, how hard they feed and how far off the bottom they ride.
export const mood = (sky, f) => f ? clamp(Math.exp(sky.dim * f.dim + sky.wind * f.wind + sky.cold * f.cold), 0.65, 1.45) : 1;

// Wind comes in gusts. The snow on the ice and the sound both follow this, so they rise together.
export const gustAt = t => Math.max(0.05, 0.5 + 0.35 * Math.sin(t * 0.23) + 0.25 * Math.sin(t * 0.61));
// How much of a passing cloud is over the sun, 0 to 1. One goes by every minute or two.
export const cloudAt = t => { const x = clamp(0.5 + 0.9 * Math.sin(t * 0.071) * Math.sin(t * 0.043 + 1), 0, 1); return x * x * (3 - 2 * x); };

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
    disc: crystals ? 0.35 : T.disc * hide, halo: crystals ? 0.85 : T.halo * (air === 'clear' ? 0.6 : hide), stars: T.stars * Math.max(0, 1 - g * 2), aurora: T.aurora * Math.max(0, 1 - g * 2), cloud: w.clouds && time !== 'night' ? w.clouds : lerp(T.cloud, 0.65, g), cloudColor: blend(T.cloudColor, blend(c.mid, c.zenith, 0.9), g), pass: w.pass ?? 0,
    sun: { ...T.sun, color: blend(T.sun.color, time === 'night' ? '#8fb0ea' : '#f1f0f0', g * 0.8), power: T.sun.power * w.sun }, hemi: { ...T.hemi, sky: blend(T.hemi.sky, time === 'night' ? '#32486a' : '#b9c4d2', g), power: T.hemi.power * w.fill * (1 + g * 0.18) },
    fog: T.fog + w.fog * (time === 'night' ? 0.8 : 1), mist: Math.min(1, T.mist * w.mist + (air === 'fog' ? 0.35 : 0)), veil: w.veil, under: w.under ?? 1, snow: w.snow, flake: w.flake ?? 1, blow, gust: 0.35 + blow * 1.55, drift: Math.min(2.4, Math.max(0, blow - 0.35) * 1.5),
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
const usual = (id, lake, time) => USUAL[id] * (lake.air?.[id] ?? 1) * (id === 'fog' ? { morning: 1.6, day: 0.4, night: 1 }[time] : 1);
export function rollWeather(rng, lake, time, not) {
  const odds = WEATHER_IDS.map(id => id === not ? 0 : usual(id, lake, time));
  let r = rng.next() * odds.reduce((a, b) => a + b, 0), i = 0; while ((r -= odds[i]) > 0 && i < odds.length - 1) i++;
  return WEATHER_IDS[i];
}
// What this sky turns into. It never goes straight back to what it just was, unless nothing else can follow.
export function nextWeather(rng, lake, time, air, before) {
  const all = WEATHER[air].next, fresh = all.filter(id => id !== before), ids = fresh.length ? fresh : all, odds = ids.map(id => usual(id, lake, time));
  let r = rng.next() * odds.reduce((a, b) => a + b, 0), i = 0; while ((r -= odds[i]) > 0 && i < ids.length - 1) i++;
  return ids[i];
}
// Seconds one kind of weather holds, and how long the next takes to move in.
export const HOLD = [540, 900], TURN = 150;
// The words on the menu and in the log. In March it can be too warm for snow or freezing fog, so those stop short
export const reading = (time, air, mild = 0) => `${WEATHER[air].label}, ${String(Math.round(Math.min(TIMES[time].temp + WEATHER[air].temp + mild, WEATHER[air].snow > 0.3 ? 34 : air === 'fog' ? 31 : 99))).replace('-', '−')}°F`;
