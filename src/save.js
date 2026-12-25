const KEY = 'icebound.v1';
const base = { settings: { assist: true, difficulty: 'normal', text: 1, haptics: 1, look: 1, master: 0.8, ambient: 0.8, motion: true }, bests: {}, landed: 0, time: 'morning' };
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)) ?? {}; return { ...base, ...s, settings: { ...base.settings, ...s.settings }, bests: { ...s.bests } }; } catch { return structuredClone(base); }
}
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off: play on without it */ } }
