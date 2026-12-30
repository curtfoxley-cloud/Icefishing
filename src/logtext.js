import { LAKES, spotOf } from './data/lakes.js';
import { SPECIES } from './data/species.js';
import { fateOf, lakesOn, skyOf, titleOf, today } from './log.js';
import { inches, pounds } from './size.js';

// The words on a page of the log. The log page and the text file both use them, so they always agree.
export const limitsOf = g => (!g.who ? 'Statewide limits' : / zone$/.test(g.who) ? g.who : `${g.who}’s own limits`);
export const countOf = (r, cur) => `${r.had > r.n ? `${r.had} kept. The limit is ${r.n}` : `${r.had} of ${r.n} kept`}${!cur ? '' : r.left ? `, ${r.left} left${r.but ? ` (${r.but})` : ''}` : r.had > r.n ? '' : '. Limit reached'}`;
export const moreOf = (id, m, some) => `${LAKES[id].name}: ${some ? `${m.n} more` : m.n} fish, ${m.kept} kept. The longest was a ${inches(m.best[1])} ${SPECIES[m.best[0]].name.toLowerCase()}.`;
// The real date. A page that says what month it is in the game says that this is when you played.
export const dateOf = p => (!p.event && p.on ? `${p.month ? 'played ' : ''}${new Date(p.on).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}` : '');

const fishLine = f => [`${SPECIES[f.id].name}, ${inches(f.length)}`, f.weight && pounds(f.weight), [f.spot && spotOf(f.lake, f.spot)?.name, f.time].filter(Boolean).join(', ') || 'Earlier in the day', f.down && `${f.down} ft down`, fateOf(f)].filter(Boolean).join('. ');
// The whole log as plain text, today first. `code` is the same journal as a code the game can load.
export function asText(s, code) {
  const out = ['North Country: Icebound', 'Fishing log', '', `${s.landed} fish landed in all.`];
  for (const p of [...s.log.pages].reverse()) {
    const cur = !p.event && p.day === s.keep.day.n, limits = p.event ? [] : cur ? today(s) : p.limits ?? [];
    out.push('', '', [titleOf(p), dateOf(p), cur && 'today'].filter(Boolean).join(', ').toUpperCase()); if (p.sky.length) out.push(skyOf(p));
    for (const { lake, says } of lakesOn(p)) {
      const fish = p.fish.filter(f => f.lake === lake).reverse(); out.push('', `${LAKES[lake].name}. ${says}`, ...fish.map(f => `  ${fishLine(f)}`));
      if (p.more?.[lake]) out.push(`  ${moreOf(lake, p.more[lake], fish.length)}`);
    }
    for (const g of limits) out.push('', limitsOf(g), ...g.rows.map(r => `  ${r.name}: ${countOf(r, cur)}`));
  }
  if (!s.log.pages.length) out.push('', 'No fish on these pages yet.');
  return [...out, '', '', 'THIS JOURNAL AS A CODE', 'The game can load it under “Move my journal”.', '', code, ''].join('\n');
}
