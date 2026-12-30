import { LAKES, spotOf } from './data/lakes.js';
import { SKIES } from './data/perch.js';
import { SPECIES } from './data/species.js';
import { reading } from './data/weather.js';
import { monthOf } from './data/months.js';
import { Rules } from './event/contest.js';
import { h } from './event/screens.js';
import { pack } from './carry.js';
import { fateOf, lakesIn, lakesOn, logged, pageOf, skyOf, titleOf, today, write } from './log.js';
import { asText, countOf, dateOf, limitsOf, moreOf } from './logtext.js';
import { canSave } from './save.js';
import { inches, pounds } from './size.js';

// The log page of the journal, and the writing of it. Mixed into Game.
const $ = id => document.getElementById(id), SHOW = 60;          // fish to put on the screen at a time

export const Logbook = {
  // The page you are on: today, or the event you are at
  get logPage() { const S = this.show, P = this.perch; return S ? { event: S.kind === 'practice' ? 'practice' : 'gull', year: S.y.year } : P ? { event: 'perch', year: P.year } : this.surv ? { event: 'surv', year: this.surv.n } : { day: this.store.keep.day.n, month: monthOf(this.store) }; },
  // Write down the fish on the card. `v` is what the rules said about it.
  logFish(f, v) {
    const S = this.show; if (S) v = S.kind === 'practice' ? { ok: false, why: 'Practice day' } : Rules.counts(f);
    this.line = write(this.store, this.logPage, f, { lake: this.lake.id, spot: this.spot.id, time: this.clockTime, says: this.perch ? SKIES[this.perch.sky] : reading(this.time, this.airNow, this.warmth), down: Math.round(this.caughtAt), act: v.act, why: v.ok ? '' : v.why });
  },
  drawLog() {
    // The button has a row of its own. Left and right on the lake list change the lake, so a controller could not get past it
    const L = this.store.log, ids = lakesIn(L); this.logLake = ''; this.logMax = SHOW;
    const pick = h('select', { 'aria-label': 'Lake' }, h('option', { value: '' }, 'All lakes'), ids.map(id => h('option', { value: id }, LAKES[id].name))); pick.value = this.logLake;
    // The controller and the arrow keys send `input`, and so does a finger
    pick.addEventListener('input', () => { this.logLake = pick.value; this.logMax = SHOW; this.drawPages(); });
    this.logSay = h('p.dim', { role: 'status' });
    $('log').replaceChildren(...[ids.length > 1 && h('label', null, 'Show', pick), h('div.tools', null, h('button', { on: () => this.saveText() }, 'Save as a text file'), this.logSay), h('div')].filter(Boolean)); this.drawPages();
  },
  // Save the log where other apps can reach it. The Android app asks where to put it. Elsewhere it is
  // a download. The Android app and the Steam Deck app call textSaved() when they know how it went.
  saveText() {
    const d = new Date(), name = `icebound-log-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`, text = asText(this.store, pack(this.store));
    if (window.IceApp?.saveText) { this.logSay.textContent = ''; return window.IceApp.saveText(name, text); }
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); h('a', { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    this.logSay.textContent = `Look for ${name} in your downloads.`;
  },
  textSaved(ok, name) { if (this.logSay) this.logSay.textContent = ok ? (name ? `Saved ${name} in your Downloads folder.` : 'Saved.') : 'The file did not save. Try again, or pick another place.'; },
  drawPages() {
    const L = this.store.log, lake = this.logLake, now = this.logPage, cur = pageOf(L, now) ?? { ...now, sky: [], fish: [] }, out = []; let room = this.logMax, rest = false;
    for (const p of [cur, ...L.pages.filter(p => p !== cur).reverse()]) {
      const fish = lakesOn(p).flatMap(q => (!lake || q.lake === lake ? p.fish.filter(f => f.lake === q.lake).reverse() : [])), more = Object.entries(p.more ?? {}).filter(([id]) => !lake || id === lake); if (!fish.length && !more.length && (p !== cur || lake)) continue;
      if (room <= 0) { rest = true; break; } if (fish.length > room) rest = true; out.push(this.logDay(p, fish.slice(0, room), fish.length > room ? [] : more, p === cur)); room -= fish.length + 1; if (rest) break;
    }
    const older = rest && h('button', { on: () => { const n = $('log').querySelectorAll('.line').length; this.logMax += SHOW; this.drawPages(); ($('log').querySelectorAll('.line')[n] ?? $('log').querySelector('.line'))?.focus(); } }, 'Older fish');
    const end = rest ? '' : L.cut ? 'Older pages are gone. The log only has room for so many.' : this.store.landed > logged(L) ? 'The log starts here. The fish you caught before it are in your journal, but not on these pages.' : '';
    $('log').lastChild.replaceChildren(...[!canSave() && h('p.warn', null, 'This copy of the game can’t save right now. These pages will be gone when you close it.'), ...out, older, end && h('p.dim', null, end)].filter(Boolean));
  },
  logDay(p, fish, more, cur) {
    const date = dateOf(p), sky = skyOf(p);
    return h('section', null, h('h3', null, titleOf(p), h('small', null, cur && !p.event ? 'Today' : date && date[0].toUpperCase() + date.slice(1))), sky && h('p.dim', null, sky), !p.event && this.dayTop(p, cur),
      fish.map((f, i) => [f.lake !== fish[i - 1]?.lake && h('h4', null, LAKES[f.lake].name), this.logLine(f, p)]).flat(), more.map(([id, m]) => h('p.more', null, moreOf(id, m, fish.length))));
  },
  // The whole day at a glance: each lake, then the statewide limits, then each lake's own. An old page
  // shows the limits as they were saved when that day ended.
  dayTop(p, cur) {
    const lakes = lakesOn(p), limits = cur ? today(this.store) : p.limits ?? [], table = rows => h('table.day', null, rows.map(([a, b]) => h('tr', null, h('th', null, a), h('td', null, b))));
    return [lakes.length ? table(lakes.map(l => [LAKES[l.lake].name, l.says])) : h('p.more', null, 'No fish yet today.'),
      ...limits.flatMap(g => [h('h4', null, limitsOf(g)), table(g.rows.map(r => [r.name, countOf(r, cur)]))]),
      cur && h('p.dim', null, limits.length ? 'Statewide limits count the fish you kept on every lake. A lake’s own limits count only the fish you kept there.' : 'You kept nothing so far today, so every limit is whole.')].filter(Boolean);
  },
  logLine(f, p) {
    const spot = f.spot && spotOf(f.lake, f.spot)?.name, tell = h('span.tell', { hidden: true }, [f.weight && pounds(f.weight), f.down && `${f.down} ft down`].filter(Boolean).join(', '));
    const b = h('button.line', { 'aria-expanded': 'false', on: () => { tell.hidden = !tell.hidden; b.setAttribute('aria-expanded', !tell.hidden); } }, h('b', null, `${SPECIES[f.id].name}, ${inches(f.length)}`, p.event === 'gull' && h('i', null, 'Contest')), h('span', null, [spot, f.time].filter(Boolean).join(', ') || 'Earlier in the day'), h(`span${['kept', 'fry'].includes(f.fate) ? '.kept' : ''}`, null, fateOf(f)), tell); return b;
  }
};
