// Tips the game gives once. The save keeps the ones you have had, so they do not come back each time
// the game opens. The Tips switch in Settings is
// `settings.tips`. Turning it on forgets them all, so they start over. No graphics here.
//   store.taught   { id: how many times it was said }
// How many times a tip is said before it stops. Every other tip is said once.
// 'turned' counts fish you turned with your thumb, and stops the line that tells you how.
const TIMES = { nib: 6, nod: 6, run: 6, thumb: 6, turned: 2, call: 3, 'see-called': 3, 'see-look': 3, 'see-turned': 3, 'see-balk': 3, 'see-back': 3 };
export const knows = (taught, id) => (taught[id] ?? 0) >= (TIMES[id] ?? 1);

// Saves from before 0.11.58 did not keep this. After a few fish you have had all of these. The rest need
// a sign that you have been there. Do not add new tips here, because those players have never seen them.
const FEW = 5, OLD = {
  fish: ['jig', 'pause', 'bottom', 'swap', 'reel', 'over', 'close', 'tired', 'pops', 'pound', 'high', 'nib', 'nod', 'run', 'thumb', 'turned', 'see-called', 'see-look', 'see-turned'],
  flags: ['flags', 'sip', 'sit', 'slick'], event: ['gate', 'walk'], survival: ['camp', 'ride'], thief: ['thief']
};
// Every tip there is, for the count in Settings. A new tip goes in this list too.
export const ALL = [...Object.values(OLD).flat(), 'call', 'balk', 'see-balk', 'see-back'];
export const known = taught => ALL.filter(id => knows(taught, id)).length;
export function credit(s) {
  const had = { fish: s.landed >= FEW, flags: s.mode === 'flag' || s.goals?.flags, event: s.event?.years?.length, survival: s.survival?.n, thief: s.thief?.at || s.thief?.caught };
  return Object.fromEntries(Object.keys(OLD).filter(k => had[k]).flatMap(k => OLD[k]).map(id => [id, TIMES[id] ?? 1]));
}
export function tidyTips(s) {
  const T = s.taught; s.taught = T && typeof T === 'object' && !Array.isArray(T) ? Object.fromEntries(Object.entries(T).filter(([id, n]) => id.length <= 30 && Number.isFinite(n) && n >= 1).slice(0, 200).map(([id, n]) => [id, Math.min(99, Math.floor(n))])) : credit(s); return s;
}
