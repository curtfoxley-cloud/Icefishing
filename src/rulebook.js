import { CHECKED, headline, sheet } from './data/limits.js';
import { LAKES } from './data/lakes.js';
import { keptToday, newDay } from './keep.js';
import { closeDay, lakesOn, pageOf } from './log.js';
import { save } from './save.js';
import { btn, h, head, row } from './event/screens.js';
import { MONTHS, monthOf } from './data/months.js';
import { OPEN, SEASON, lakeIn, midline } from './data/season.js';

const $ = id => document.getElementById(id), fish = n => `${n} fish`;

// The rules page of the journal, and the end of the day. Every line on the page comes from the table
// that decides about your fish, so the two can't disagree. Mixed into Game.
export const Rulebook = {
  // The button opens the journal to this lake. From the lake map it shows the lake you are looking at, and closes back to the map.
  openRules(from) {
    const pin = this.sheet === 'map' && this.pin, back = this.mapFrom; this.pageNow = 'law'; this.open('journal', from); if (pin) { this.drawRules(pin); this.rulesMap = { id: pin, from: back }; }
  },
  // The rules page of the journal: one lake, or a few words on all of them
  drawRules(id) {
    const m = monthOf(this.store), kept = keptToday(this.store), pick = h('select', { 'aria-label': 'Lake' }, h('option', { value: '' }, 'Every lake'), Object.values(LAKES).map(l => h('option', { value: l.id }, l.id === this.lake.id ? `${l.name}, where you are` : l.name))); pick.value = id;
    const page = h('.lawpage'), draw = at => page.replaceChildren(...(at ? this.lawPage(at, m, kept) : this.lawAll(m)).filter(Boolean)); draw(id);
    // The controller and the arrow keys send `input`, and so does a finger
    pick.addEventListener('input', () => { draw(pick.value); $('journal').firstElementChild.scrollTop = 0; });
    $('law').replaceChildren(h('label', null, 'Lake', pick), page,
      h('p.dim', null, `Based on Minnesota’s winter rules, checked in ${CHECKED}. This is a game and not the whole law. Before you fish for real, read the DNR’s own rules.`));
  },
  lawAll(m) {
    return [h('p', null, `The short version for ${midline(m)}. Pick a lake above for all of its rules.`), h('table', null, Object.values(LAKES).map(l => h('tr', null, h('th', null, l.name), h('td', null, headline(l.id, MONTHS[m].when, lakeIn(l.id, m).spots)))))];
  },
  lawPage(id, m, kept) {
    const { when } = MONTHS[m], spots = lakeIn(id, m).spots, harbor = spots.some(s => s.inside), lake = spots.some(s => !s.inside);
    const table = rows => h('table', null, rows.map(r => h('tr', null, h('th', null, r.name, h('small', null, !r.had ? '' : r.had < r.n ? `${r.had} of ${r.n} kept` : 'Limit reached')), h('td', null, r.lines.join('. ')))));
    return [h('h3', null, `What you may keep on ${LAKES[id].name} in ${midline(m)}`), h('p', null, kept.length ? `You kept ${fish(kept.length)} today. Statewide limits count all of them, even after you sell or eat them.` : 'Statewide limits count the fish you keep on every lake, even after you sell or eat them.', ' You can always catch and release.'),
      ...(harbor && lake ? [h('h3', null, 'On the big lake')] : []), ...(lake ? [table(sheet(id, kept, when))] : [h('p', null, 'Only the harbor is open. The big lake past the ship canal has no safe ice yet.')]),
      ...(harbor ? [h('h3', null, 'In the harbor'), table(sheet('harbor', kept, when))] : []),
      ...(LAKES[id].note ?? []).map(t => h('p.dim', null, t)),
      h('p.dim', null, `Limits start over when you sleep. ${this.state === 'menu' ? '' : 'You can do that from the main menu.'}`),
      this.state === 'menu' && kept.length > 0 && btn('Sleep until morning', () => { this.rulesMap = null; this.close(); this.sleep(); })];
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
    this.sayNews(`Good morning. It is day ${n}, and your limits start over.`); $('go').focus();
  },
  // The month, on the main menu. A new month is a new day, so the page says so if you kept any fish today.
  drawMonth() { const { label } = MONTHS[monthOf(this.store)]; $('month').firstElementChild.textContent = label; $('month').setAttribute('aria-label', `${label}. Change month`); },
  openMonths() {
    const now = monthOf(this.store), n = keptToday(this.store).length; this.rulesMap = null;
    $('rules').firstElementChild.replaceChildren(...[head('Pick the month'), n > 0 && h('p', null, `You kept ${fish(n)} today. A new month starts a new day, with whole limits. This day stays in your log.`),
      h('.months', null, OPEN.map(id => h('button', { 'aria-pressed': String(id === now), 'data-month': id, on: () => { this.close(); if (id !== now) this.turnMonth(id); } }, h('b', null, MONTHS[id].label), h('small', null, SEASON[id]?.says ?? 'The heart of the season')))), row(btn(`Stay in ${midline(now)}`, () => this.close(), 'main'))].filter(Boolean));
    this.open('rules', $('month')); $('rules').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  },
  turnMonth(id) { const s = this.store; if (keptToday(s).length || pageOf(s.log, { day: s.keep.day.n })) { closeDay(s); newDay(s); } s.month = id; this.showMonth(); this.drawDay(); },
  // Build the lake again as it is in the month you are in
  showMonth() { this.drawMonth(); this.setLake(this.lake.id); save(this.store); },
  // A few words over the main menu
  sayNews(words) { $('news').textContent = words; $('news').hidden = !words; clearTimeout(this.newsT); this.newsT = setTimeout(() => ($('news').hidden = true), 10000); }
};
