import { left } from './data/limits.js';
import { LAKES, spotOf } from './data/lakes.js';
import { SKIES } from './data/perch.js';
import { SPECIES } from './data/species.js';
import { reading } from './data/weather.js';
import { Rules } from './event/contest.js';
import { h } from './event/screens.js';
import { keptToday } from './keep.js';
import { fateOf, lakesIn, logged, pageOf, skyOf, titleOf, write } from './log.js';
import { canSave } from './save.js';
import { inches, pounds } from './ui.js';

// The log page of the journal, and the writing of it. Mixed into Game.
const $ = id => document.getElementById(id), SHOW = 60;          // fish to put on the screen at a time
const and = l => l.join(', ').replace(/, (?=[^,]*$)/, ' and ');

export const Logbook = {
  // The page you are on: today, or the event you are at
  get logPage() { const S = this.show, P = this.perch; return S ? { event: S.kind === 'practice' ? 'practice' : 'gull', year: S.y.year } : P ? { event: 'perch', year: P.year } : { day: this.store.keep.day.n }; },
  // Write down the fish on the card. `v` is what the rules said about it.
  logFish(f, v) {
    const S = this.show; if (S) v = S.kind === 'practice' ? { ok: false, why: 'Practice day' } : Rules.counts(f);
    this.line = write(this.store, this.logPage, f, { lake: this.lake.id, spot: this.spot.id, time: this.time, says: this.perch ? SKIES[this.perch.sky] : reading(this.time, this.airNow, this.free ? this.mild : 0), down: Math.round(this.caughtAt), act: v.act, why: v.ok ? '' : v.why });
  },
  drawLog() {
    const L = this.store.log, ids = lakesIn(L); if (!ids.includes(this.logLake)) this.logLake = ''; this.logMax = SHOW;
    const pick = h('select', { 'aria-label': 'Lake' }, h('option', { value: '' }, 'All lakes'), ids.map(id => h('option', { value: id }, LAKES[id].name))); pick.value = this.logLake;
    // The controller and the arrow keys send `input`, and so does a finger
    pick.addEventListener('input', () => { this.logLake = pick.value; this.logMax = SHOW; this.drawPages(); });
    $('log').replaceChildren(...(ids.length > 1 ? [h('label', null, 'Show', pick)] : []), h('div')); this.drawPages();
  },
  drawPages() {
    const L = this.store.log, lake = this.logLake, now = this.logPage, cur = pageOf(L, now) ?? { ...now, sky: [], fish: [] }, out = []; let room = this.logMax, rest = false;
    for (const p of [cur, ...L.pages.filter(p => p !== cur).reverse()]) {
      const fish = p.fish.filter(f => !lake || f.lake === lake).reverse(), more = Object.entries(p.more ?? {}).filter(([id]) => !lake || id === lake); if (!fish.length && !more.length && (p !== cur || lake)) continue;
      if (room <= 0) { rest = true; break; } if (fish.length > room) rest = true; out.push(this.logDay(p, fish.slice(0, room), fish.length > room ? [] : more, p === cur)); room -= fish.length + 1; if (rest) break;
    }
    const older = rest && h('button', { on: () => { const n = $('log').querySelectorAll('.line').length; this.logMax += SHOW; this.drawPages(); ($('log').querySelectorAll('.line')[n] ?? $('log').querySelector('.line'))?.focus(); } }, 'Older fish');
    const end = rest ? '' : L.cut ? 'Older pages are gone. The log only has room for so many.' : this.store.landed > logged(L) ? 'The log starts here. The fish you caught before it are in your journal, but not on these pages.' : '';
    $('log').lastChild.replaceChildren(...[!canSave() && h('p.warn', null, 'This copy of the game can’t save right now. These pages will be gone when you close it.'), ...out, older, end && h('p.dim', null, end)].filter(Boolean));
  },
  logDay(p, fish, more, cur) {
    const date = !p.event && p.on && new Date(p.on).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), sky = skyOf(p);
    return h('section', null, h('h3', null, titleOf(p), h('small', null, cur && !p.event ? 'Today' : date || '')), sky && h('p.dim', null, sky), cur && !p.event && h('p.left', null, this.leftToday()),
      fish.map(f => this.logLine(f, p)), more.map(([id, m]) => h('p.more', null, `${LAKES[id].name}: ${fish.length ? `${m.n} more` : m.n} fish, ${m.kept} kept. The longest was a ${inches(m.best[1])} ${SPECIES[m.best[0]].name.toLowerCase()}.`)), !fish.length && !more.length && h('p.more', null, 'No fish on this page yet.'));
  },
  logLine(f, p) {
    const spot = f.spot && spotOf(f.lake, f.spot)?.name, tell = h('span.tell', { hidden: true }, [f.weight && pounds(f.weight), f.down && `${f.down} ft down`].filter(Boolean).join(', '));
    const b = h('button.line', { 'aria-expanded': 'false', on: () => { tell.hidden = !tell.hidden; b.setAttribute('aria-expanded', !tell.hidden); } }, h('b', null, `${SPECIES[f.id].name}, ${inches(f.length)}`, p.event === 'gull' && h('i', null, 'Contest')), h('span', null, [LAKES[f.lake].name, spot, f.time].filter(Boolean).join(', ')), h(`span${['kept', 'fry'].includes(f.fate) ? '.kept' : ''}`, null, fateOf(f)), tell); return b;
  },
  // What is left of today's limits, on the lake you picked or the one you are on
  leftToday() {
    const at = this.logLake || this.lake.id, name = LAKES[at].name, kept = keptToday(this.store), rows = left(at, at === this.lake.id ? this.spot.id : null, kept);
    if (!kept.length) return 'You kept nothing so far today, so every limit is whole.'; const full = rows.filter(r => !r.left).map(r => r.as), some = rows.filter(r => r.left).map(r => `${r.left} more ${r.as}${r.but ? ` (${r.but})` : ''}`);
    return [some.length && `Today you can still keep ${and(some)} on ${name}.`, full.length && `You have your limit of ${and(full)}${some.length ? '' : ` on ${name}`}.`, !rows.length && `Nothing you kept today counts against a limit on ${name}.`].filter(Boolean).join(' ');
  }
};
