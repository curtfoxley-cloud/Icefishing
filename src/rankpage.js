import { LAKES } from './data/lakes.js';
import { HARDNESS } from './data/hardness.js';
import { SPECIES } from './data/species.js';
import { LADDERS, STEPS } from './data/ranks.js';
import { h } from './event/screens.js';
import { fishStep, lakeStep, legends, nextFish, nextLake, title, topFish } from './ranks.js';

// The ranks page of the journal. Mixed into Game.
const $ = id => document.getElementById(id), bar = q => h('.meter', null, h('i', { style: `width:${q.had / q.n * 100}%` })), stars = k => '★'.repeat(k + 1) + '☆'.repeat(STEPS.length - 1 - k);
const only = mode => (mode ? ` on ${HARDNESS[mode].name}` : ''), kinds = n => `${n} kinds of fish`;

export const RankPage = {
  // Every lake is a row, with the lake you are on first. One row at a time is open, and it starts with that one.
  drawRanks(open = this.lake.id) {
    const here = this.lake.id;
    $('r-lakes').replaceChildren(
      h('p', null, 'Each fish has three ranks on each lake: Regular, Guide and Legend. Every one you land there counts, even if you let it go.'),
      h('p', null, `Some Legend ranks count only fish landed on Old Timer, and some only on Uff Da. You are on ${HARDNESS[this.set.difficulty].name} now.`),
      ...[here, ...Object.keys(LADDERS).filter(id => id !== here)].map(lake => h('section', null, this.rankRow(lake, lake === open), lake === open && this.rankLake(lake))));
  },
  rankRow(lake, on) {
    const s = this.store, k = lakeStep(s, lake);
    return h('button.lake', { 'aria-expanded': String(on), 'data-rank': lake, on: () => {
      this.drawRanks(on ? null : lake); const b = $('ranks').querySelector(`[data-rank=${lake}]`); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' });
    } }, h('b', null, LAKES[lake].name), h(k < 0 ? 'span.none' : 'span', null, k < 0 ? 'No rank yet' : title(lake, k)), h('small', null, `${legends(s, lake)} of ${Object.keys(LADDERS[lake]).length} Legends`));
  },
  rankLake(lake) {
    const s = this.store, q = nextLake(s, lake);
    return h('.in', null, h('.whole', { tabIndex: 0 }, h('b', null, q ? `Next: ${title(lake, q.step)}` : title(lake, STEPS.length - 1)), h('span', null, q ? `${q.step === 0 ? 'Get a rank' : `Be a ${STEPS[q.step]}${q.step < STEPS.length - 1 ? ' or better' : ''}`} with ${kinds(q.n)} here. ${q.had} of ${q.n}` : 'You have every rank this lake gives.'), q && bar(q)),
      h('ul.goals', null, Object.keys(LADDERS[lake]).map(id => {
        const k = fishStep(s, lake, id), n = nextFish(s, lake, id), last = n && n.step < 2 && topFish(s, lake, id);
        return h(`li${n ? '' : '.done'}`, { tabIndex: 0 }, h('b', null, SPECIES[id].name), h('span', null, h('i', { ariaHidden: 'true' }, stars(k)), ` ${k < 0 ? 'No rank yet' : STEPS[k]}`), h('small', null, n ? `${STEPS[n.step]}: land ${n.n}${only(n.mode)}. ${n.had} of ${n.n}` : title(lake, k, id)), n && bar(n), last && h('small', null, `Legend: land ${last.n}${only(last.mode)}${last.had ? `. ${last.had} of ${last.n}` : ''}`));
      })));
  }
};
