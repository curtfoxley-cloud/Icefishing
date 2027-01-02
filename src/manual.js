import { BUTTONS, MANUAL } from './data/manual.js';
import { h } from './event/screens.js';

const $ = id => document.getElementById(id);

// The manual, a page of the journal. Its words are in src/data/manual.js. Each entry takes the focus, so a gamepad can
// walk down the page. During a fight it opens to the drag chapter. Mixed into Game.
export const Manual = {
  drawManual(id = 'basics') {
    this.chapter = id; const B = BUTTONS[this.input.device], say = t => t.replace(/\{(\w+)\}/g, (m, k) => B[k]);
    if (!$('n-tabs').children.length) $('n-tabs').append(...Object.entries(MANUAL).map(([k, c]) => h('button', { on: () => this.drawManual(k) }, c.name)));
    Object.keys(MANUAL).forEach((k, i) => $('n-tabs').children[i].setAttribute('aria-pressed', k === id));
    const bar = b => b && h(`.bar${b.hot ? '.hot' : ''}`, { 'aria-hidden': 'true' }, h('b', { style: `width:${b.line}%` }), h('i', { style: `left:${b.drag}%` }));
    const keys = id === 'controls' && h('li', { tabIndex: 0 }, Object.assign($('keys').cloneNode(true), { id: '' }));
    $('n-page').replaceChildren(...(keys ? [keys] : MANUAL[id].items.map(([name, text, pic]) => h('li', { tabIndex: 0 }, h('h3', null, name), bar(pic), h('p', null, say(text))))));
    // The way to the next chapter, at the end of this one
    const all = Object.keys(MANUAL), on = all[all.indexOf(id) + 1], go = $('n-next'); go.hidden = !on; if (on) { go.textContent = `Next: ${MANUAL[on].name}`; go.onclick = () => { this.drawManual(on); $('n-tabs').querySelector('[aria-pressed=true]').focus(); }; }
    $('journal').firstElementChild.scrollTop = 0;
  }
};
