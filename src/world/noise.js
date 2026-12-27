import * as THREE from 'three';
import { makeRng } from '../sim/rng.js';

// Tileable noise: slope in RG, height in B, white noise in A.
function noiseTexture(size = 256) {
  const rng = makeRng(77), h = new Float32Array(size * size);
  for (const [cells, amp] of [[8, 1], [16, 0.55], [32, 0.3], [64, 0.16], [128, 0.08]]) {
    const g = Float32Array.from({ length: cells * cells }, () => rng.next());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size * cells, v = y / size * cells, i = u | 0, j = v | 0;
      let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
      const at = (p, q) => g[(q % cells) * cells + (p % cells)];
      h[y * size + x] += amp * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
    }
  }
  const d = new Uint8Array(size * size * 4), w = i => (i + size) % size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = (y * size + x) * 4, at = (p, q) => h[w(q) * size + w(p)];
    d[k] = 128 + Math.max(-127, Math.min(127, (at(x + 1, y) - at(x - 1, y)) * 900));
    d[k + 1] = 128 + Math.max(-127, Math.min(127, (at(x, y + 1) - at(x, y - 1)) * 900));
    d[k + 2] = at(x, y) / 2.1 * 255; d[k + 3] = rng.next() * 255;
  }
  const t = new THREE.DataTexture(d, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2;
  t.needsUpdate = true;
  return t;
}

// One copy, shared by the snow and the sky.
export const noise = noiseTexture();

// Clouds, worked out once so the sky needs a single look at this picture for each pixel: how thick
// in R, and which way the side of the cloud faces in GB. It tiles.
function cloudTexture(size = 512) {
  const px = noise.image.data, n = noise.image.width, at = (i, j) => px[(((j % n + n) % n) * n + (i % n + n) % n) * 4 + 2] / 255;
  const see = (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  const raw = new Float32Array(size * size), d = new Uint8Array(size * size * 4), S = 64, soft = new Float32Array(S * S), w = i => (i + S) % S, k = size / S;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size, v = y / size, bend = (see(u + 0.2, v + 0.2) - 0.5) * 0.22, c = see(u + bend, v + bend) * 0.8 + see(u * 3 + 0.4 + bend * 3, v * 4 + 0.4 + bend * 4) * 0.2; raw[y * size + x] = c; soft[(y / k | 0) * S + (x / k | 0)] += c / k / k; }
  const ease = (f, x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return (f(w(i), w(j)) * (1 - a) + f(w(i + 1), w(j)) * a) * (1 - b) + (f(w(i), w(j + 1)) * (1 - a) + f(w(i + 1), w(j + 1)) * a) * b; };
  const dx = (i, j) => soft[j * S + w(i + 1)] - soft[j * S + w(i - 1)], dy = (i, j) => soft[w(j + 1) * S + i] - soft[w(j - 1) * S + i], byte = v => Math.max(0, Math.min(255, v));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, X = x / k - 0.5, Y = y / k - 0.5; d[i] = byte(raw[y * size + x] * 255); d[i + 1] = byte(128 + ease(dx, X, Y) * 700); d[i + 2] = byte(128 + ease(dy, X, Y) * 700); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const clouds = cloudTexture();
