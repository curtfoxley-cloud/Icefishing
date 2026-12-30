import { makeRng } from './sim/rng.js';

// A loon's wail, worked out sample by sample: a hollow, almost pure note that slides
// up through a soft break, holds, and sinks back. No two notes are quite the same.
// Each entry is [seconds, pitch in Hz]; the voice glides between them.
const WAILS = [
  [[0, 610], [0.35, 655], [0.62, 668], [0.86, 960], [1.7, 985], [2.15, 968], [2.42, 705], [3.0, 668], [3.3, 640]],
  [[0, 640], [0.4, 690], [0.7, 700], [0.95, 1010], [2.1, 1035], [2.6, 1010], [3.05, 930], [3.3, 900]],
  [[0, 590], [0.5, 640], [1.5, 655], [2.1, 640], [2.5, 600]]
];
export function loonWail(rate, seed) {
  const rng = makeRng(seed), pts = WAILS[seed % WAILS.length], tune = rng.range(0.96, 1.05), end = pts.at(-1)[0], tail = 0.6, n = ((end + tail) * rate) | 0, dry = new Float32Array(n);
  let ph = 0, wob = 0, wobTo = 0, air = 0, air2 = 0, k = 0;
  for (let i = 0; i < n; i++) {
    const t = Math.min(end, i / rate); while (k < pts.length - 2 && t > pts[k + 1][0]) k++;
    const [t0, f0] = pts[k], [t1, f1] = pts[k + 1], u = Math.min(1, (t - t0) / (t1 - t0)), e = u * u * (3 - 2 * u);
    if (i % 900 === 0) wobTo = rng.normal() * 0.0035; wob += (wobTo - wob) * 0.0012;
    const f = Math.exp(Math.log(f0) * (1 - e) + Math.log(f1) * e) * tune * (1 + wob + 0.0035 * Math.sin(i / rate * 27 + 2) * Math.min(1, t));
    ph += f / rate * Math.PI * 2;
    const climb = Math.abs(f1 - f0) > 150 ? Math.sin(Math.PI * u) : 0;                 // the voice thins as it breaks upward
    const on = Math.min(1, i / rate / 0.28), off = Math.min(1, Math.max(0, (end + 0.15 - i / rate) / 0.6)), swell = 0.55 + 0.45 * Math.min(1, Math.max(0, (f / tune - 600) / 330));
    const a = on * on * (3 - 2 * on) * off * off * swell * (1 - 0.35 * climb) * (1 + 0.05 * Math.sin(i / rate * 9.3));
    const w = 2 * Math.PI * f / rate; air += w * air2; air2 += w * ((rng.next() * 2 - 1) - air - air2 * 0.16);      // breath, tuned to the note
    dry[i] = a * (Math.sin(ph) + 0.13 * Math.sin(2 * ph + 0.6) + 0.045 * Math.sin(3 * ph + 1.1) + 0.012 * Math.sin(4 * ph) + 0.022 * air);
  }
  return dry;
}
