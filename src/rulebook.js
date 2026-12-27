import { CHECKED, placeOf, sheet } from './data/limits.js';
import { LAKES } from './data/lakes.js';
import { keptToday, newDay } from './keep.js';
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
    $('rules').firstElementChild.replaceChildren(...[head(`Rules on ${LAKES[id].name}`, 'What you may keep in the game'), h('p', null, kept.length ? `You kept ${fish(kept.length)} today. Fish from every lake count, even after you sell or eat them.` : 'Fish you keep on any lake count for the whole day, even after you sell or eat them.', ' You can always catch and release.'),
      table(main), ...(harbor ? [h('h3', null, 'In the harbor'), table(sheet('harbor', kept).filter(r => !same(r)))] : []),
      h('p.dim', null, `Limits start over when you sleep. ${this.state === 'menu' ? '' : 'You can do that from the main menu.'}`),
      h('p.dim', null, `Based on Minnesota’s winter rules, checked in ${CHECKED}. This is a game and not the whole law. Before you fish for real, read the DNR’s own rules.`),
      row(...(this.state === 'menu' && kept.length ? [btn('Sleep until morning', () => { this.close(); if (this.sheet) this.close(); this.sleep(); })] : []), btn('Done', () => this.close(), 'main'))].filter(Boolean));
  },
  // The day on the main menu. It only shows when there is something for a new day to change.
  drawDay() { const n = keptToday(this.store).length; $('b-day').hidden = !n; $('b-day').firstElementChild.textContent = `${n} kept today`; },
  sleep() {
    const n = newDay(this.store); this.setTime('morning'); save(this.store); this.drawDay(); this.audio.thump(0.2);
    this.tell(`Good morning. It is day ${n}, and your limits start over.`); $('go').focus();
  },
  // A few words over the main menu
  tell(words) { $('news').textContent = words; $('news').hidden = !words; clearTimeout(this.newsT); this.newsT = setTimeout(() => ($('news').hidden = true), 10000); }
};
