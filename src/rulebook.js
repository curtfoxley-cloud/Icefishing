import { CHECKED, placeOf, sheet } from './data/limits.js';
import { LAKES } from './data/lakes.js';
import { keptToday, newDay } from './keep.js';
import { closeDay, lakesOn, pageOf } from './log.js';
import { save } from './save.js';
import { btn, h, head, row } from './event/screens.js';

const $ = id => document.getElementById(id), fish = n => `${n} fish`;

// The rules page for a lake, and the end of the day. Every line on the page comes from the table
// that decides about your fish, so the two can't disagree. Mixed into Game.
export const Rulebook = {
  // From the lake map it shows the lake you are looking at, and closes back to the map.
  openRules(from) {
    const onMap = this.sheet === 'map' && this.pin, id = onMap || this.lake.id; this.drawRules(id); this.open('rules', from); $('rules').querySelector('.main').focus({ preventScroll: true }); this.rulesMap = onMap ? { id, from: this.mapFrom } : null;
  },
  drawRules(id) {
    const kept = keptToday(this.store), harbor = LAKES[id].spots.some(s => placeOf(id, s.id) === 'harbor'), main = sheet(id, kept), same = r => main.some(m => m.name === r.name && m.lines.join() === r.lines.join());
    const table = rows => h('table', null, rows.map(r => h('tr', null, h('th', null, r.name, h('small', null, !r.had ? '' : r.had < r.n ? `${r.had} of ${r.n} kept` : 'Limit reached')), h('td', null, r.lines.join('. ')))));
    $('rules').firstElementChild.replaceChildren(...[head(`Rules on ${LAKES[id].name}`, 'What you may keep in the game'), h('p', null, kept.length ? `You kept ${fish(kept.length)} today. Statewide limits count all of them, even after you sell or eat them.` : 'Statewide limits count the fish you keep on every lake, even after you sell or eat them.', ' You can always catch and release.'),
      table(main), ...(harbor ? [h('h3', null, 'In the harbor'), table(sheet('harbor', kept).filter(r => !same(r)))] : []),
      ...(LAKES[id].note ?? []).map(t => h('p.dim', null, t)),
      h('p.dim', null, `Limits start over when you sleep. ${this.state === 'menu' ? '' : 'You can do that from the main menu.'}`),
      h('p.dim', null, `Based on Minnesota’s winter rules, checked in ${CHECKED}. This is a game and not the whole law. Before you fish for real, read the DNR’s own rules.`),
      row(...(this.state === 'menu' && kept.length ? [btn('Sleep until morning', () => { this.close(); if (this.sheet) this.close(); this.sleep(); })] : []), btn('Done', () => this.close(), 'main'))].filter(Boolean));
  },
  // The day on the main menu: every lake you fished, and how your limits stand. A new day starts here,
  // so that one stray tap can't end this one.
  openDay() {
    this.rulesMap = null; const p = this.dayPage(); $('rules').firstElementChild.replaceChildren(head(`Day ${this.store.keep.day.n} so far`), ...this.dayTop(p, true), h('p.dim', null, 'A new day gives you whole limits again. This day stays in your log.'),
      row(btn('Start a new day', () => { this.close(); this.sleep(); }), btn('Open the log', () => { this.close(); this.pageNow = 'log'; this.open('journal', $('b-day')); }), btn('Done', () => this.close(), 'main'))); this.open('rules', $('b-day')); $('rules').querySelector('.main').focus({ preventScroll: true });
  },
  dayPage() { const now = { day: this.store.keep.day.n }; return pageOf(this.store.log, now) ?? { ...now, sky: [], fish: [] }; },
  // It only shows once you have landed a fish today.
  drawDay() { const n = keptToday(this.store).length, at = lakesOn(this.dayPage()).length; $('b-day').hidden = !n && !at; $('b-day').firstElementChild.textContent = `${n} kept${at > 1 ? `, ${at} lakes` : ' today'}`; },
  sleep() {
    closeDay(this.store); const n = newDay(this.store); this.setTime('morning'); save(this.store); this.drawDay(); this.audio.thump(0.2);
    this.tell(`Good morning. It is day ${n}, and your limits start over.`); $('go').focus();
  },
  // A few words over the main menu
  tell(words) { $('news').textContent = words; $('news').hidden = !words; clearTimeout(this.newsT); this.newsT = setTimeout(() => ($('news').hidden = true), 10000); }
};
