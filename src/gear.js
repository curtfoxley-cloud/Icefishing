import { AUGERS, GEAR, SLOTS, VENDORS } from './data/event.js';
import { COLORS, SHOP, TACKLE } from './data/shop.js';
import { goalFor, hasItem, ITEMS, kindOf } from './box.js';
import { GOALS } from './data/goals.js';
import { book, owns, putOn, worn } from './event/book.js';
import { btn, h } from './event/screens.js';
import { progress } from './goals.js';
import { banked } from './fry.js';
import { LAKES } from './data/lakes.js';
import { save } from './save.js';

const $ = id => document.getElementById(id), usd = n => `$${n.toLocaleString('en-US')}`;
// Upgrades from the bait shop. You buy one once and it always works, so there is nothing to pick.
const BOX = { lure: 'Lures', bait: 'Bait' }, pic = art => h('span.pic', { innerHTML: `<svg viewBox="0 0 40 40" aria-hidden="true">${art}</svg>` });
const UPGRADES = Object.entries(SHOP).filter(([, g]) => !g.trip);

// Everything you can own, split in two. `on` is in use on this lake, and `waits` is for a lake you are not on. No graphics here.
export function sortGear(s, lake = s.lake) {
  const E = book(s), looks = Object.entries(GEAR).map(([id, g]) => ({ id, ...g, own: owns(E, id), on: worn(E, g.slot, lake) === id, waits: !!g.lake && g.lake !== lake && E.wear[g.slot] === id })), kit = UPGRADES.map(([id, g]) => ({ id, ...g, slot: 'kit', own: !!s.fry.own[id] })), box = Object.entries(ITEMS).map(([id, g]) => ({ id, name: g.name, icon: g.icon, does: `${g.hint}${g.lake ? `. Only on ${LAKES[g.lake].name}` : ''}`, slot: kindOf(id), free: !g.extra, own: hasItem(s, id) })), list = [...looks, ...kit, ...box];
  return { own: list.filter(g => g.own).sort((a, b) => !!b.free - !!a.free), need: list.filter(g => !g.own) };
}
// How to get a thing: the place, what to do there, and how far along you are
export function wayTo(id, s, trip) {
  const goal = Object.entries(GOALS).find(([k, g]) => g.gear === id || k === goalFor(id)); if (goal) return { where: `Challenge: ${goal[1].name}`, text: goal[1].text, ...progress(goal[0], s, trip) };
  const cost = COLORS[id] ?? TACKLE[id] ?? SHOP[id]?.cost; if (cost) return { where: `Bait shop, ${usd(cost)}`, text: ITEMS[id]?.hint ?? (SHOP[id] ?? GEAR[id]).does ?? 'You can buy it any time' };
  for (const v of VENDORS) for (const i of v.sells) if (i.id === `g:${id}`) return { where: `Extravaganza, ${usd(i.cost)}`, text: `Sold at ${v.name}` };
  const { win } = GEAR[id]; return { where: win.includes('Survival') ? 'Survival' : win.includes('Perch Power Hour') ? 'Perch Power Hour' : 'Extravaganza', text: win };
}

// The Gear page of the journal. What you own is on one page, and what you don't have yet is on the other.
export const GearPage = {
  drawGear(tab = 'own') {
    const s = this.store, G = sortGear(s, this.lake.id), n = G.own.length, of = n + G.need.length, tabs = [['own', `You own ${n}`], ['need', `Still to get ${G.need.length}`]];
    $('g-tabs').replaceChildren(...tabs.map(([id, name]) => h('button', { 'aria-pressed': id === tab, on: () => { this.drawGear(id); $('journal').firstElementChild.scrollTop = 0; $('g-tabs').querySelector('[aria-pressed=true]').focus(); } }, name)));
    const again = id => { this.drawGear('own'); $('g-list').querySelector(`[data-gear=${id}]`).focus({ preventScroll: true }); }, shop = this.state === 'menu' && G.need.some(g => g.id in COLORS || g.id in TACKLE || g.slot === 'kit');
    const list = tab === 'own' ? [h('p', null, 'Tap a thing to use it. It goes with you to every lake, unless it says otherwise.'), this.ownList(G.own, again)]
      : [h('p', null, G.need.length ? `You have ${n} of ${of}. Here is how to get the rest.` : `You have all ${of}. Holy buckets.`), shop && btn(`Go to the bait shop. ${usd(banked(s))} in the bank`, () => this.townOpen('shop')), this.needList(G.need)];
    $('g-list').replaceChildren(...list.filter(Boolean));
  },
  // Tap one to use it
  ownList(list, after) {
    const kit = list.filter(g => g.slot === 'kit'), box = (name, ...rows) => h('div', { role: 'group', 'aria-label': name }, h('span', null, name), ...rows);
    return h('.gear', null, ...Object.entries(SLOTS).map(([slot, name]) => box(name, ...list.filter(g => g.slot === slot).map(g => h('button', { 'aria-pressed': g.on || g.waits, 'data-gear': g.id, on: () => { this.useGear(g.id); after(g.id); } }, h('i', { style: `background:${g.color}` }), h('span', null, g.name, g.does && h('small', null, g.does)), (g.on || g.waits) && h('em', null, g.on ? 'Using' : 'Waiting'))))),
      ...Object.entries(BOX).map(([slot, name]) => box(name, h('p', null, slot === 'lure' ? 'Reel all the way up to change lures.' : 'Open the bait box on the ice to change bait.'), ...list.filter(g => g.slot === slot).map(g => h('p.have', { tabIndex: 0, 'data-gear': g.id }, pic(g.icon), h('span', null, g.name, h('small', null, g.does)))))),
      kit.length > 0 && box('Upgrades', ...kit.map(g => h('p.have', { tabIndex: 0 }, h('span', null, g.name, h('small', null, g.does)), h('em', null, 'Always on')))));
  },
  // These are not buttons, because there is nothing to tap yet
  needList(list) {
    const row = g => { const w = wayTo(g.id, this.store, this.trip); return h('li', { tabIndex: 0 }, g.icon ? pic(g.icon) : g.color && h('i', { style: `background:${g.color}` }), h('span', null, h('b', null, g.name), h('strong', null, w.where), h('small', null, w.of > 1 ? `${w.text}. ${w.n} of ${w.of} so far` : w.text), g.icon && w.text !== g.does && h('small', null, g.does), w.of > 1 && h('.meter', null, h('i', { style: `width:${w.n / w.of * 100}%` })))); };
    return h('.gear', null, ...Object.entries({ ...SLOTS, ...BOX, kit: 'Upgrades' }).map(([slot, name]) => { const L = list.filter(g => g.slot === slot); return L.length > 0 && h('div', { role: 'group', 'aria-label': name }, h('span', null, name), h('ul', null, ...L.map(row))); }));
  },
  useGear(id) { putOn(book(this.store), id, this.lake.id); save(this.store); this.audio.tick(0.1); this.dressUp(); if (id in AUGERS && this.state === 'drill') this.setAuger(id); },
};
