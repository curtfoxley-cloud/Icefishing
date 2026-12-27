import { COLORS, SHOP } from './data/shop.js';
import { back, DESIGNS, PRIZES, TAB, winners } from './data/tabs.js';
import { GEAR } from './data/event.js';
import { banked, buy, buyTab, cashIn, has, openTab, price, take } from './fry.js';
import { TicketView } from './pulltab.js';
import { save } from './save.js';
import { btn, h, head, row } from './event/screens.js';

const $ = id => document.getElementById(id), usd = n => `$${n.toLocaleString('en-US')}`, svg = art => h('span.pic', { innerHTML: `<svg viewBox="0 0 40 40" aria-hidden="true">${art}</svg>` });

// In town: the fish fry when you come home, the bar with its pull tabs, and the bait shop.
export const Town = {
  // Every screen is one sheet. Leaving the bar by any door puts your money back in the bank.
  townOpen(view = 'shop', note, item) {
    const s = this.store; if (view !== 'bar' && view !== 'tab' && cashIn(s)) save(s); if (view === 'bar' && s.fry.ticket) view = 'tab'; this.ticket = null; const box = $('town').firstElementChild, top = note ? box.scrollTop : 0; box.className = `t-${view}`; box.replaceChildren(...this[`town_${view}`](note).flat().filter(Boolean));
    if (this.sheet !== 'town') this.open('town', $('b-town')); const on = [`[data-item=${item}] ~ button:not(:disabled)`, '[data-first]', view === 'shop' ? 'button:not(:disabled)' : '.main', 'button:not(:disabled)'].map(q => box.querySelector(q)).find(Boolean); on?.focus({ preventScroll: true }); box.scrollTop = top;
  },
  townShut() { this.ticket = null; if (cashIn(this.store)) save(this.store); this.purse(); },
  purse() { $('b-town').lastElementChild.textContent = usd(banked(this.store)); },
  town_fry() {
    const F = this.fry, s = this.store, done = btn('Bank it', () => this.close(), 'main');
    return [head('Fish fry', F.say), h('p.sum', null, h('b', null, usd(F.cash)), ` for ${F.plates} plate${F.plates === 1 ? '' : 's'}`), h('p', null, `The bank holds ${usd(banked(s))}, and it keeps.`), F.news && h('p.dim', null, F.news), done, row(btn('Try some pull tabs', () => this.townOpen('bar')), btn('Bait shop', () => this.townOpen('shop')))];
  },
  town_bar() {
    const s = this.store, F = s.fry, bank = banked(s), some = n => btn(usd(n), () => { take(s, n); save(s); this.audio.thump(0.18); this.townOpen('bar'); }), sums = [...new Set([...TAB.take, this.fry?.cash])].filter(n => n >= TAB.price && n <= bank).sort((a, b) => a - b), dry = F.hand < TAB.price;
    const rack = h('.rack', { role: 'group', 'aria-label': 'Pull tabs' }, Object.entries(DESIGNS).map(([id, d], i) => h('button', { disabled: dry, 'data-design': id, ...(!dry && (this.lastTab ? this.lastTab === id : !i) && { 'data-first': '' }), style: `background:${d.paper};color:${d.ink}`, on: () => this.buyTab(id) }, svg(d.art[4]), h('b', null, d.name), h('small', null, d.say))));
    return [head('Pull tabs', `${usd(TAB.price)} each. Only what you bring to the bar is at risk`), h('p.now', null, h('b', null, `On the bar: ${usd(F.hand)}`), h('span.dim', null, `In the bank: ${usd(bank)}`)),
      sums.length ? h('.stake', null, h('span', null, F.hand ? 'Take out more' : 'Take some out'), row(...sums.map(some))) : dry && h('p.dim', null, 'The bank is empty. Sell a pail at the fry first.'), h('.rackrow', null, rack, this.odds()), row(btn(F.hand ? `Leave with ${usd(F.hand)}` : 'Leave', () => this.close(), 'main'))];
  },
  odds(d) {
    return h('.odds', null, h('table', null, PRIZES.map((p, i) => h('tr', null, h('td', null, d ? svg(d.art[i]) : null, d ? 'x 3' : '3 alike'), h('td', null, usd(p.pay)), h('td', null, `1 in ${Math.round(1000 / p.chance)}`)))), !d && h('p.dim', null, `About 1 tab in ${Math.round(1 / winners)} wins something. A ${usd(TAB.price)} tab pays back $${back.toFixed(2)} on average, the same on every design. This is pretend money.`));
  },
  buyTab(design) { this.lastTab = design; if (!buyTab(this.store, design)) return; save(this.store); this.audio.thump(0.14); this.audio.paper(); this.townOpen('tab'); },
  town_tab() {
    const s = this.store, t = s.fry.ticket, d = DESIGNS[t.design], cv = h('canvas', { 'aria-label': `${d.name}, a pull tab` }), say = h('p.say', { role: 'status' }), act = h('.acts');
    const left = () => { const n = t.open.filter(o => !o).length; say.textContent = n === 3 ? 'Drag a tab to the right' : `${n} tab${n === 1 ? '' : 's'} to go`; };
    const over = won => {
      const F = s.fry, more = btn(`Another one, ${usd(TAB.price)}`, () => this.buyTab(t.design), 'main'); if (won) { V.win(); this.audio.barWin(won); this.input.buzz(won > 9 ? 260 : 90, won > 9 ? 0.9 : 0.5, this.set.haptics); }
      say.textContent = won ? `${won >= 25 ? 'Holy buckets! ' : 'A winner! '}${usd(won)}` : ['Not a winner', 'Nope. Nice paper, though', 'That one goes in the bucket', 'Close only counts in horseshoes'][Math.random() * 4 | 0]; more.disabled = F.hand < TAB.price;
      act.replaceChildren(h('p.dim', null, `On the bar: ${usd(F.hand)}`), more, row(btn('Other tabs', () => this.townOpen('bar')), btn('Leave', () => this.close()))); act.querySelector('button:not(:disabled)').focus();
    };
    const V = this.ticket = new TicketView(cv, t, { rip: p => { this.audio.rip(p); this.input.buzz(9, 0.2, this.set.haptics); }, torn: i => { this.audio.tear(); this.input.buzz(35, 0.5, this.set.haptics); const won = openTab(s, i); save(s); won === null ? left() : (act.replaceChildren(), setTimeout(() => this.ticket === V && over(won), 420)); } });
    act.append(btn('Pull a tab', () => V.pull(), 'main')); left(); return [cv, h('.side', null, h('h2', null, d.name), say, act, this.odds(d))];
  },
  town_shop(note) {
    const s = this.store, bank = banked(s), item = (id, name, does, color) => {
      const got = has(s, id), cost = price(id), short = cost - bank; return h('button', { disabled: got || short > 0, 'data-item': id, on: () => { if (!buy(s, id)) return; save(s); this.audio.thump(0.2); if (color) { s.event.wear[GEAR[id].slot] = id; save(s); this.dressUp(); } this.purse(); this.townOpen('shop', color ? `${name}. You have them on` : SHOP[id].trip ? 'It is in the pail for your next trip' : `${name}. It is on your gear for good`, id); } },
        h('span', null, h('b', null, name), h('small', null, does)), color && h('u', { style: `background:${color}` }), h('i', null, got ? SHOP[id]?.trip ? 'Ready' : 'Yours' : usd(cost)));
    };
    return [h('header.now', null, h('h2', null, 'Bait shop'), h('b', null, `${usd(bank)} in the bank`)), h('p.say', { role: 'status' }, note ?? 'The eight baits in your box are always free'), h('.shop', null, Object.entries(SHOP).map(([id, g]) => item(id, g.name, g.does))), h('h3', null, 'Something nice to wear out'), h('.shop', null, Object.keys(COLORS).map(id => item(id, GEAR[id].name, 'Change it any time under Challenges in your journal', GEAR[id].color))), row(btn('Pull tabs at the bar', () => this.townOpen('bar')), btn('Done', () => this.close(), 'main'))];
  }
};
