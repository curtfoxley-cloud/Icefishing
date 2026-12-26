import { COLORS, DOES, FRY, SHOP } from './data/shop.js';
import { DESIGNS, PRIZES, TAB } from './data/tabs.js';
import { book, give, owns } from './event/book.js';

// Money. The bank is `event.cash`: one balance for the fry, the shop and the Extravaganza,
// kept in the save for good. No graphics here.
//   hand     what you took to the bar. Only this is at risk, and it goes back in the bank when you leave
//   ticket   the pull tab you are opening. Its result was set when you bought it
//   own      what you bought at the shop        fresh   live bait for the next trip
const most = 1e6, cash = v => (Number.isFinite(v) ? Math.min(most, Math.max(0, Math.round(v))) : 0);
const isRow = r => Array.isArray(r) && r.length === 3 && r.every(k => Number.isInteger(k) && PRIZES[k]);
export function tidyFry(s) {
  const F = s.fry ?? {}, t = F.ticket, ok = t && Object.hasOwn(DESIGNS, t.design ?? '') && Array.isArray(t.rows) && t.rows.length === 3 && t.rows.every(isRow);
  s.fry = { hand: cash(F.hand), fresh: !!F.fresh, own: Object.fromEntries(Object.keys(F.own ?? {}).filter(k => Object.hasOwn(SHOP, k) && !SHOP[k].trip && F.own[k]).map(k => [k, true])), ticket: ok ? { design: t.design, rows: t.rows.map(r => [...r]), open: [0, 1, 2].map(i => !!t.open?.[i]) } : null };
  return s;
}
export const banked = s => book(s).cash;
const pay = (s, n) => { const E = book(s); E.cash = Math.max(0, E.cash + n); };

// The pail sells by the plate. Any supper at all is worth one.
export const plates = lb => (lb > 0 ? Math.max(1, Math.floor(lb / FRY.plate + 1e-6)) : 0);
export function sellPail(s, lb) { const n = plates(lb), $ = n * FRY.price; pay(s, $); return { plates: n, cash: $ }; }

// At the bar
export function take(s, n) { const k = Math.min(n, banked(s)); if (!(k > 0)) return 0; pay(s, -k); s.fry.hand += k; return k; }
export function cashIn(s) { const n = s.fry.hand; s.fry.hand = 0; if (n) pay(s, n); return n; }
const same = r => r[0] === r[1] && r[1] === r[2];
export const winner = t => t.rows.findIndex(same), worth = t => { const i = winner(t); return i < 0 ? 0 : PRIZES[t.rows[i][0]].pay; };
export function print(design, rand = Math.random) {
  let r = rand() * 1000, k = PRIZES.findIndex(p => (r -= p.chance) < 0); const any = () => Math.floor(rand() * PRIZES.length), at = Math.floor(rand() * 3);
  const rows = [0, 1, 2].map(i => { if (k >= 0 && i === at) return [k, k, k]; let q; do q = [any(), any(), any()]; while (same(q)); return q; });
  return { design, rows, open: [false, false, false] };
}
export function buyTab(s, design, rand) { const F = s.fry; if (F.ticket || F.hand < TAB.price) return false; F.hand -= TAB.price; F.ticket = print(design, rand); return true; }
// Open one tab. After the last one the ticket pays and is gone. Returns what it paid, or null if tabs are left.
export function openTab(s, i) { const F = s.fry, t = F.ticket; t.open[i] = true; if (t.open.includes(false)) return null; const $ = worth(t); F.hand += $; F.ticket = null; return $; }

// At the shop
export const has = (s, id) => (id in COLORS ? owns(book(s), id) : SHOP[id].trip ? s.fry[id] : !!s.fry.own[id]);
export const price = id => COLORS[id] ?? SHOP[id].cost;
export function buy(s, id) {
  if (has(s, id) || banked(s) < price(id)) return false; pay(s, -price(id));
  if (id in COLORS) give(book(s), id); else if (SHOP[id].trip) s.fry[id] = true; else s.fry.own[id] = true; return true;
}
// What your gear does to a lure or a bait. The same kit in gives the same kit out, because
// fish remember which one they turned down.
const kits = new WeakMap();
export function tuned(s, kit, { baited, night, fair }) {
  const fresh = baited && !fair && s.fry.fresh, glow = night && s.fry.own.glow; if (!fresh && !glow) return kit;
  let m = kits.get(kit); if (!m) kits.set(kit, m = {}); const key = `${+!!fresh}${+!!glow}`;
  return m[key] ??= { ...kit, call: (kit.call ?? 1) * (fresh ? DOES.fresh.call : 1) * (glow ? DOES.glow : 1), taste: fresh ? Object.fromEntries(Object.entries(kit.taste).map(([f, v]) => [f, v * DOES.fresh.taste])) : kit.taste };
}
