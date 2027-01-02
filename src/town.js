import { COLORS, ON_HOOK, SHOP, TACKLE } from './data/shop.js';
import { goalFor, hasItem, ITEMS, kindOf } from './box.js';
import { DECOR } from './data/decor.js';
import { cheapest, DESIGNS, onRack, sold, TAKE } from './data/tabs.js';
import { SIGN } from './data/sign.js';
import { GEAR } from './data/event.js';
import { TALK } from './data/bartalk.js';
import { putOn } from './event/book.js';
import { spotOf, LAKES } from './data/lakes.js';
import { banked, buy, buyTab, cashIn, hang, has, openTab, price, take, winner, wins } from './fry.js';
import { monthOf, MONTHS } from './data/months.js';
import { TicketView } from './pulltab.js';
import { save } from './save.js';
import { btn, h, head, row } from './event/screens.js';

const $ = id => document.getElementById(id), usd = n => `$${n.toLocaleString('en-US')}`, svg = art => h('span.pic', { innerHTML: `<svg viewBox="0 0 40 40" aria-hidden="true">${art}</svg>` });

// In town: the fish fry when you come home, the bar with its pull tabs, and the bait shop.
export const Town = {
  // Every screen is one sheet. Leaving the bar by any door puts your money back in the bank.
  townOpen(view = 'shop', note, item) {
    const s = this.store; if (!note && (view === 'fry' || (view === 'bar' && !this.atBar))) this.overhear(); this.atBar = view === 'bar' || view === 'tab'; if (view !== 'bar' && view !== 'tab' && cashIn(s)) save(s); if (view === 'bar' && s.fry.ticket) view = 'tab'; this.pullTab = null; const box = $('town').firstElementChild, top = note ? box.scrollTop : 0; box.className = `t-${view}`; box.replaceChildren(...this[`town_${view}`](note).flat().filter(Boolean));
    if (this.sheet !== 'town') this.open('town', $('b-town')); const on = [`[data-item=${item}]:not(:disabled)`, `[data-item=${item}] ~ button:not(:disabled)`, '[data-first]', view === 'shop' ? '.shop button:not(:disabled)' : '.main', 'button:not(:disabled)'].map(q => box.querySelector(q)).find(Boolean); on?.focus({ preventScroll: true }); box.scrollTop = top;
  },
  // What the bar in this town has at this time of the season
  tabsHere() { return onRack(this.store.lake, MONTHS[monthOf(this.store)].when); },
  // Somebody always has something to say. No line comes back until all of them have had a turn.
  overhear() {
    const T = this.store.thief, local = DESIGNS[this.tabsHere()[0]].talk, pile = (this.gossip ??= []); if (!pile.length) pile.push(...[...TALK].sort(() => Math.random() - 0.5));
    this.heard = T.at && Math.random() < 0.35 ? `Heard a pike on ${LAKES[T.at.lake].name} has your jigs. ${spotOf(T.at.lake, T.at.spot).name}, they say` : local && Math.random() < 0.4 ? local[this.localAt = ((this.localAt ?? Math.random() * 9 | 0) + 1) % local.length] : pile.pop();
  },
  talk() { return h('p.talk', null, `“${this.heard}.”`); },
  townShut() { this.pullTab = null; this.atBar = false; if (cashIn(this.store)) save(this.store); this.purse(); if (this.state === 'menu' && this.mode === 'house') this.goInside(true); },      // what you just bought is up when you look
  purse() { $('b-town').setAttribute('aria-label', `Town: the bait shop and the bar. ${usd(banked(this.store))} in the bank`); },
  // The two doors in town, at the top of both pages
  doors(at, leave = 'Done') { return h('header.doors', null, h('.seg', { role: 'group', 'aria-label': 'Where in town' }, [['shop', 'Bait shop'], ['bar', 'Pull tabs']].map(([id, name]) => h('button', { 'aria-pressed': String(id === at), on: () => id !== at && this.townOpen(id) }, name))), btn(leave, () => this.close(), at === 'shop' ? 'main' : '')); },
  town_fry() {
    const F = this.fry, s = this.store, done = btn('Bank it', () => this.close(), 'main');
    return [h('.sign', { innerHTML: SIGN }), head('Fish fry', F.say), h('p.sum', null, h('b', null, usd(F.cash)), ` for ${F.plates} plate${F.plates === 1 ? '' : 's'}`), h('p', null, `The bank holds ${usd(banked(s))}, and it keeps.`), F.news && h('p.dim', null, F.news), this.talk(), done, row(btn('Try some pull tabs', () => this.townOpen('bar')), btn('Bait shop', () => this.townOpen('shop')))];
  },
  // Pick a game, read its odds, then buy.
  town_bar() {
    const s = this.store, F = s.fry, bank = banked(s), some = n => btn(usd(n), () => { take(s, n); save(s); this.audio.thump(0.18); this.townOpen('bar'); }), sums = [...new Set([...TAKE, this.fry?.cash, bank < TAKE[0] ? bank : 0])].filter(n => n >= cheapest && n <= bank).sort((a, b) => a - b);
    const here = this.tabsHere(), box = h('.flare'), end = h('.row'), rack = h('.rack', { role: 'group', 'aria-label': 'Pull tabs' }, here.map(id => [id, DESIGNS[id]]).map(([id, d]) => h('button', { 'data-design': id, style: `background:${d.paper};color:${d.ink}`, on: () => show(id) }, svg(d.hero), h('b', null, d.name), h('small', null, d.say), h('i', null, usd(d.price)))));
    const show = id => {
      const d = DESIGNS[this.lastTab = id], b = btn(F.hand < d.price ? `Costs ${usd(d.price)}` : `Buy one for ${usd(d.price)}`, () => this.buyTab(id), 'main'); b.disabled = F.hand < d.price;
      box.replaceChildren(h('p.how', null, `${d.how}. Top prize ${usd(d.top)}`), ...(d.season ? [h('p.dim', null, sold(d))] : []), this.odds(d)); end.replaceChildren(b); for (const e of rack.children) e.setAttribute('aria-pressed', e.dataset.design === id);
    };
    show(here.includes(this.lastTab) ? this.lastTab : DESIGNS[here[0]].season ? here[0] : 'loon'); if (F.hand >= cheapest) rack.querySelector('[aria-pressed=true]').dataset.first = '';
    return [this.doors('bar', 'Leave'), h('p.dim', null, 'What you do not spend goes back in the bank'), this.talk(), h('p.now', null, h('b', null, `On the bar: ${usd(F.hand)}`), h('span.dim', null, `In the bank: ${usd(bank)}`)),
      sums.length ? h('.stake', null, h('span', null, F.hand ? 'Take out more' : 'Take some out'), row(...sums.map(some))) : F.hand < cheapest && h('p.dim', null, 'The bank is empty. Sell a pail at the fry first.'), h('.rackrow', null, rack, box), end];
  },
  odds(d) {
    const top = d.prizes.length - 1, line = i => (d.rule === 'lone' && i === top ? [i] : d.rule === 'couple' ? [top + 1, top + 2, i] : d.rule === 'pair' ? [top, top, i] : [i, i, i]);
    return h('.odds', null, h('table', null, d.prizes.map((p, i) => h('tr', null, h('td', { 'aria-label': `Prize ${i + 1}` }, ...line(i).map(k => svg(d.art[k])), line(i).length === 1 && h('small', null, 'just one')), h('td', null, usd(p.pay)), h('td', null, `1 in ${p.odds < 10 ? +p.odds.toFixed(1) : Math.round(p.odds)}`)))), h('p.dim', null, `1 in ${(1 / d.winners).toFixed(1)} wins. Pays back ${Math.round(100 * d.back / d.price)}% on average. Pretend money.`));
  },
  buyTab(design) { this.lastTab = design; if (!this.tabsHere().includes(design) || !buyTab(this.store, design)) return; save(this.store); this.audio.thump(0.14); this.audio.paper(); this.townOpen('tab'); },
  town_tab() {
    const s = this.store, t = s.fry.ticket, d = DESIGNS[t.design], cv = h('canvas', { 'aria-label': `${d.name}, a pull tab` }), say = h('p.say', { role: 'status' }), act = h('.acts');
    const left = () => { const n = t.open.filter(o => !o).length; say.textContent = n === t.rows.length ? 'Drag a tab to the right' : `${n} tab${n === 1 ? '' : 's'} to go`; };
    const over = won => {
      const F = s.fry, big = won >= d.price * 5, more = btn(`Another one, ${usd(d.price)}`, () => this.buyTab(t.design), 'main'); if (won) { V.win(); act.nextElementSibling.querySelectorAll('tr')[wins(d, t.rows[winner(t)])].className = 'hit'; this.audio.barWin(big ? 10 : 1); this.input.buzz(big ? 260 : 90, big ? 0.9 : 0.5, this.set.haptics); }
      say.textContent = won ? `${won === d.top ? 'Holy buckets! ' : 'A winner! '}${usd(won)}` : (d.lines ?? ['Not a winner', 'Nope. Nice paper, though', 'That one goes in the bucket', 'Close only counts in horseshoes'])[Math.random() * 4 | 0]; more.disabled = F.hand < d.price || !this.tabsHere().includes(t.design);
      act.replaceChildren(h('p.dim', null, `On the bar: ${usd(F.hand)}`), more, row(btn('Other tabs', () => this.townOpen('bar')), btn('Leave', () => this.close()))); act.querySelector('button:not(:disabled)').focus();
    };
    const V = this.pullTab = new TicketView(cv, t, { rip: p => { this.audio.rip(p); this.input.buzz(9, 0.2, this.set.haptics); }, torn: i => { this.audio.tear(); this.input.buzz(35, 0.5, this.set.haptics); const won = openTab(s, i); save(s); won === null ? left() : (act.replaceChildren(), setTimeout(() => this.pullTab === V && over(won), 420)); } });
    act.append(btn('Pull a tab', () => V.pull(), 'main')); left(); return [cv, h('.side', null, h('h2', null, d.name), say, act, this.odds(d))];
  },
  town_shop(note) {
    const s = this.store, bank = banked(s), item = (id, name, does, color) => {
      const got = has(s, id), cost = price(id), short = cost - bank; return h('button', { disabled: got || short > 0, 'data-item': id, on: () => { if (!buy(s, id)) return; save(s); this.audio.thump(0.2); if (color) { putOn(s.event, id, this.lake.id); save(s); this.dressUp(); } this.purse(); this.townOpen('shop', color ? `${name}. ${GEAR[id].lake && GEAR[id].lake !== this.lake.id ? `It waits for you on ${LAKES[GEAR[id].lake].name}` : GEAR[id].slot === 'mitts' ? 'You have them on' : 'You are using it'}` : SHOP[id].trip ? 'It is in the pail for your next trip' : `${name}. It is on your gear for good`, id); } },
        h('span', null, h('b', null, name), h('small', null, does)), color && h('u', { style: `background:${color}` }), h('i', null, got ? SHOP[id]?.trip ? 'Ready' : 'Yours' : usd(cost)));
    };
    // A lure or a bait. It is yours for good, and it shows up where you pick lures and bait.
    const tackle = id => {
      const g = ITEMS[id], got = has(s, id), cost = price(id); return h('button', { disabled: got || cost > bank, 'data-item': id, on: () => { if (!buy(s, id)) return; save(s); this.audio.thump(0.2); this.purse(); this.drawTackle(); this.townOpen('shop', `${g.name}. ${kindOf(id) === 'lure' ? 'Pick it on the ice, before you drop your line' : 'It is in your bait box'}`, id); } },
        svg(g.icon), h('span', null, h('b', null, g.name), h('small', null, g.hint)), h('i', null, got ? 'Yours' : usd(cost)));
    };
    const gear = on => Object.entries(SHOP).filter(([id]) => ON_HOOK.includes(id) === on).map(([id, g]) => item(id, g.name, g.does));
    // What hangs in the fish house: buy it once, then put it up or take it down here
    const nice = ([id, d]) => {
      const got = has(s, id), up = s.fry.up[d.place] === id, short = d.cost > bank; return h('button', { disabled: !got && short, 'data-item': id, ...(got && { 'aria-pressed': up }), on: () => { const old = DECOR[s.fry.up[d.place]]; let on = true; if (got) on = hang(s, id); else if (!buy(s, id)) return; save(s); this.audio.thump(0.2); this.purse(); this.townOpen('shop', on ? `${d.name}. It is up${old && old !== d ? `, and the ${old.name[0].toLowerCase() + old.name.slice(1)} is put away` : ' in every fish house'}` : `${d.name}. Put away`, id); } },
        h('span', null, h('b', null, d.name), h('small', null, d.does)), h('u', { style: `background:linear-gradient(135deg,${d.show[0]} 50%,${d.show[1]} 50%)` }), h('i', null, got ? up ? 'Up' : 'Put up' : usd(d.cost)));
    };
    return [this.doors('shop'), h('p.now', null, h('span.say', { role: 'status' }, note ?? 'The lures and baits you start with are always free'), h('b', null, `${usd(bank)} in the bank`)), h('h3', null, 'Lures and bait'), h('.shop', null, Object.keys(TACKLE).map(tackle), gear(true)), Object.keys(ITEMS).some(id => goalFor(id) && !hasItem(s, id)) && h('p.dim', null, 'Some lures and baits are not for sale. You earn those. The Gear page says how.'), h('h3', null, 'Rod, line and flasher'), h('.shop', null, gear(false)), h('h3', null, 'For the fish house'), h('.shop', null, Object.entries(DECOR).filter(([id, d]) => !d.prize || has(s, id)).map(nice)), h('h3', null, 'Something nice to wear out'), h('.shop', null, Object.keys(COLORS).map(id => item(id, GEAR[id].name, GEAR[id].does ?? 'Change it any time under Gear', GEAR[id].color)))];
  }
};
