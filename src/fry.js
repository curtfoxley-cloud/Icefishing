import { COLORS, DOES, FRY, SHOP, TACKLE } from './data/shop.js';
import { DESIGNS } from './data/tabs.js';
import { DECOR } from './data/decor.js';
import { book, give, owns } from './event/book.js';

// Money. The bank is `event.cash`: one balance for the fry, the shop and the Extravaganza,
// kept in the save for good. No graphics here.
//   hand     what you took to the bar. Only this is at risk, and it goes back in the bank when you leave
//   ticket   the pull tab you are opening. Its result was set when you bought it
//   up       what hangs in the fish house: a DECOR id for each place
//   own      what you bought at the shop, lures and baits too        fresh   live bait for the next trip
const most = 1e6, cash = v => (Number.isFinite(v) ? Math.min(most, Math.max(0, Math.round(v))) : 0);
// A ticket names its game, and each tab holds three picture numbers.
const isTicket = t => { const d = t && Object.hasOwn(DESIGNS, t.design ?? '') && DESIGNS[t.design]; return !!d && t.v === 2 && Array.isArray(t.rows) && t.rows.length === d.tabs && t.rows.every(r => Array.isArray(r) && r.length === 3 && r.every(k => Number.isInteger(k) && d.art[k])); };
// Version 0.11.15 had one kind of ticket for $2. One that was still open pays out on the bar, or gives the $2 back.
const cashOld = t => (t && !t.v && Array.isArray(t.rows) && t.rows.length === 3 ? [2, 5, 10, 25, 50][t.rows.find(r => Array.isArray(r) && r[0] === r[1] && r[1] === r[2])?.[0]] ?? 2 : 0);
export function tidyFry(s) {
  const F = s.fry ?? {}, t = F.ticket;
  const own = Object.fromEntries(Object.keys(F.own ?? {}).filter(k => (Object.hasOwn(DECOR, k) || Object.hasOwn(TACKLE, k) || (Object.hasOwn(SHOP, k) && !SHOP[k].trip)) && F.own[k]).map(k => [k, true]));
  s.fry = { hand: cash(cash(F.hand) + cashOld(t)), fresh: !!F.fresh, own, up: Object.fromEntries(Object.entries(F.up ?? {}).filter(([p, id]) => own[id] && DECOR[id]?.place === p)), ticket: isTicket(t) ? { v: 2, design: t.design, rows: t.rows.map(r => [...r]), open: t.rows.map((_, i) => !!t.open?.[i]) } : null };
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
// Which prize three pictures win, or -1
export function wins(d, r) {
  const top = d.prizes.length - 1, tops = r.filter(k => k === top).length, alike = r[0] === r[1] && r[1] === r[2] && r[0] <= top;
  if (d.rule === 'lone' && tops) return top; if (d.rule === 'couple') { const rest = r.filter(k => k <= top); return rest.length === 1 && r.includes(top + 1) && r.includes(top + 2) ? rest[0] : -1; } if (alike) return d.rule === 'pair' && !tops ? -1 : r[0];
  return d.rule === 'pair' && tops === 2 ? r.find(k => k !== top) : -1;
}
export const winner = t => t.rows.findIndex(r => wins(DESIGNS[t.design], r) >= 0);
export const worth = t => { const i = winner(t); return i < 0 ? 0 : DESIGNS[t.design].prizes[wins(DESIGNS[t.design], t.rows[i])].pay; };
export function print(design, rand = Math.random) {
  const d = DESIGNS[design], top = d.prizes.length - 1, pick = n => Math.floor(rand() * n); let r = rand() * d.box; const k = d.prizes.findIndex(p => (r -= p.n) < 0), at = pick(d.tabs);
  const dud = () => { let q; do q = [0, 1, 2].map(() => pick(d.art.length)); while (wins(d, q) >= 0 || (q[0] === q[1] && q[1] === q[2]) || (d.rule === 'couple' && q.includes(top + 1) && q.includes(top + 2))); return q; };
  const win = () => { if (d.rule === 'lone' && k === top) { const q = dud(); q[pick(3)] = top; return q; } if (d.rule === 'couple') { const q = pick(2) ? [top + 1, top + 2] : [top + 2, top + 1]; q.splice(pick(3), 0, k); return q; } if (d.rule === 'alike' || d.rule === 'lone' || k === top) return [k, k, k]; const q = [top, top, top]; q[pick(3)] = k; return q; };
  const rows = Array.from({ length: d.tabs }, (_, i) => (k >= 0 && i === at ? win() : dud())); return { v: 2, design, rows, open: rows.map(() => false) };
}
export function buyTab(s, design, rand) { const F = s.fry, cost = DESIGNS[design].price; if (F.ticket || F.hand < cost) return false; F.hand -= cost; F.ticket = print(design, rand); return true; }
// Open one tab. After the last one the ticket pays and is gone. Returns what it paid, or null if tabs are left.
export function openTab(s, i) { const F = s.fry, t = F.ticket; t.open[i] = true; if (t.open.includes(false)) return null; const $ = worth(t); F.hand += $; F.ticket = null; return $; }

// At the shop
export const has = (s, id) => (id in COLORS ? owns(book(s), id) : SHOP[id]?.trip ? s.fry[id] : !!s.fry.own[id]);
export const price = id => COLORS[id] ?? TACKLE[id] ?? (SHOP[id] ?? DECOR[id])?.cost ?? Infinity;      // what you earn has no price
export function buy(s, id) {
  if (has(s, id) || DECOR[id]?.prize || banked(s) < price(id)) return false; pay(s, -price(id));
  if (id in COLORS) give(book(s), id); else if (SHOP[id]?.trip) s.fry[id] = true; else { s.fry.own[id] = true; if (DECOR[id]) s.fry.up[DECOR[id].place] = id; } return true;
}
// Put something you own up in the fish house, or take it down. Returns whether it is up.
export function hang(s, id) { const p = DECOR[id].place, U = s.fry.up; if (!s.fry.own[id]) return false; if (U[p] === id) { delete U[p]; return false; } U[p] = id; return true; }
// What your gear does to a lure or a bait. The same kit in gives the same kit out, because
// fish remember which one they turned down.
const kits = new WeakMap();
export function tuned(s, kit, { baited, night, fair }) {
  const fresh = baited && !fair && s.fry.fresh, glow = night && s.fry.own.glow; if (!fresh && !glow) return kit;
  let m = kits.get(kit); if (!m) kits.set(kit, m = {}); const key = `${+!!fresh}${+!!glow}`;
  return m[key] ??= { ...kit, call: (kit.call ?? 1) * (fresh ? DOES.fresh.call : 1) * (glow ? DOES.glow : 1), taste: fresh ? Object.fromEntries(Object.entries(kit.taste).map(([f, v]) => [f, v * DOES.fresh.taste])) : kit.taste };
}
