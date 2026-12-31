import { Spearing } from './sim/spear.js';
import { DarkHouse } from './world/darkhouse.js';
import { fishCanvas } from './world/fish.js';
import { DECOYS, SPEAR, DAY } from './data/spear.js';
import { SPECIES } from './data/species.js';
import { Audio } from './audio.js';

// Pike spearing on its own page, to try before it goes behind the Survival reward. The rules are in
// src/sim/spear.js and the picture is in src/world/darkhouse.js, and both are meant to move into the game as they are.
const $ = id => document.getElementById(id), DEPTH = 10, inches = n => `${+n.toFixed(2)} inches`;
const world = new DarkHouse($('view'), DEPTH), audio = new Audio(); audio.air = { blow: 0.7, veil: 0 }; audio.setInside({ air: { walls: 0.25, fire: 'wood', creaks: true } });
let S, decoy = 'perch', state = 'start', sayT = 0, rank = 0, aim = null, keys = {}, held = {}, taps = new Set(), tugs = 0, taught = {}, prev = [], navT = 0, last = 0, drag = null, clock = 0;
const device = d => { document.body.dataset.dev = d; }; device(matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');
const buzz = (ms, k = 0.6) => { if (document.body.dataset.dev === 'pad') { try { pad()?.vibrationActuator?.playEffect('dual-rumble', { duration: Array.isArray(ms) ? 160 : ms, strongMagnitude: k, weakMagnitude: k })?.catch?.(() => {}); } catch { /* no rumble */ } } else { try { navigator.vibrate?.(ms); } catch { /* no motor */ } } };

// A line on the screen. A more important one is not talked over.
function say(text, secs = 3.5, weight = 1) { if (sayT > 0 && weight < rank) return; $('say').textContent = text; $('say').classList.add('in'); sayT = secs; rank = weight; }
const once = (key, text, secs = 5, weight = 2) => { if (taught[key]) return false; taught[key] = true; say(text, secs, weight); return true; };

function show(next) { state = next; for (const id of ['start', 'pause', 'card', 'over']) $(id).hidden = id !== next; $('hud').hidden = next === 'start' || next === 'over'; document.body.classList.toggle('on', next === 'play'); held = {}; taps.clear(); drag = null; for (const b of document.querySelectorAll('.on:is(button)')) b.classList.remove('on'); if (next !== 'play' && document.body.dataset.dev !== 'touch') $(next).querySelector('.main')?.focus(); }
function begin() { S = new Spearing({ decoy, depth: DEPTH, hole: world.hole, eye: world.eye }); aim = { ...S.aim }; tugs = 0; sayT = 0; $('say').classList.remove('in'); audio.start(); show('play'); once('tug', 'Tug the decoy to call a pike in.', 9); }
const at = () => { const m = DAY.from * 60 + (1 - S.left / S.length) * (DAY.to - DAY.from) * 60, h = Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

for (const [id, d] of Object.entries(DECOYS)) { const b = document.createElement('button'); b.innerHTML = `<b>${d.name}</b><small>${d.about}</small>`; b.onclick = () => { decoy = id; for (const x of $('decoys').children) x.setAttribute('aria-pressed', x === b); if (S && state === 'start') S.kind = id; }; b.setAttribute('aria-pressed', id === decoy); $('decoys').append(b); }
$('b-go').onclick = begin; $('b-back').onclick = () => show('play'); $('b-menu').onclick = () => show('pause'); $('b-again').onclick = $('o-go').onclick = () => { preview(); show('start'); };
$('b-sound').onclick = () => { const on = audio.vol.master > 0; audio.setVolumes({ master: on ? 0 : 0.8, ambient: 0.8 }); $('b-sound').textContent = `Sound is ${on ? 'off' : 'on'}`; };
$('c-go').onclick = () => { const why = S.carryOn(); aim = { ...S.aim }; why || S.mode === 'over' ? finish(S.why) : show('play'); };
function bind(id, name) { const el = $(id), off = () => { held[name] = false; el.classList.remove('on'); }; el.addEventListener('pointerdown', e => { e.preventDefault(); device(e.pointerType === 'mouse' ? 'keys' : 'touch'); try { el.setPointerCapture(e.pointerId); } catch { /* gone already */ } held[name] = true; taps.add(name); el.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); el.addEventListener('contextmenu', e => e.preventDefault()); }
bind('b-work', 'work'); bind('b-act', 'act'); bind('b-up', 'up'); bind('b-down', 'down');

// The mouse is the spear. A finger pushes it from anywhere, so it never hides the fish, and a tap sends it there.
const V = $('view'); V.addEventListener('contextmenu', e => e.preventDefault());
V.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'play') return; if (e.pointerType === 'mouse') { device('keys'); if (e.button === 0) { held.act = true; taps.add('act'); } else if (e.button === 2) taps.add('work'); return; } device('touch'); if (drag) return; try { V.setPointerCapture(e.pointerId); } catch { /* gone already */ } world.steady(); const p = world.toScreen(S.aim.x, 0, S.aim.z); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: p.x, ay: p.y, far: 0, t: e.timeStamp }; });
V.addEventListener('pointermove', e => { if (state !== 'play') return; if (e.pointerType === 'mouse') { device('keys'); aim = world.toWater(e.clientX, e.clientY); return; } if (drag?.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.hypot(dx, dy); drag.ax += dx * 1.15; drag.ay += dy * 1.15; const w = clampAim(world.toWater(drag.ax, drag.ay)); aim = w; const q = world.toScreen(w.x, 0, w.z); drag.ax = q.x; drag.ay = q.y; });
for (const n of ['pointerup', 'pointercancel']) V.addEventListener(n, e => { if (e.pointerType === 'mouse') { held.act = false; return; } if (drag?.id !== e.pointerId) return; if (n === 'pointerup' && drag.far < 10 && e.timeStamp - drag.t < 350) aim = clampAim(world.toWater(e.clientX, e.clientY)); drag = null; });
const clampAim = a => { const w = world.hole.w / 2 - 0.15, d = world.hole.d / 2 - 0.15; return { x: Math.min(w, Math.max(-w, a.x)), z: Math.min(d, Math.max(-d, a.z)) }; };
const KEYS = { Space: 'work', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyF: 'act' };
addEventListener('keydown', e => { if (e.code === 'Escape') { if (state === 'play') show('pause'); else if (state === 'pause') show('play'); return; } if (state !== 'play') return; const k = KEYS[e.code]; if (!k) return; e.preventDefault(); device('keys'); if (!keys[k]) taps.add(k); keys[k] = true; }); addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { keys = {}; held = {}; }); addEventListener('resize', () => { world.resize(); if (S) { S.hole = world.hole; S.eye = world.eye; aim = clampAim(aim ?? S.aim); } });
document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (document.hidden && state === 'play') show('pause'); });
const pad = () => [...(navigator.getGamepads?.() ?? [])].find(Boolean);
function padStep(dt, inp) {
  const g = pad(); if (!g) return; const b = i => g.buttons[i]?.value ?? 0, edge = i => b(i) > 0.5 && !(prev[i] > 0.5), ax = i => { const v = g.axes[i] ?? 0; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; }; if (g.buttons.some(x => x.value > 0.3) || g.axes.slice(0, 4).some(v => Math.abs(v) > 0.3)) device('pad');
  if (state === 'play') { const x = ax(0), z = ax(1), k = 3.6 * dt; if (x || z) aim = clampAim({ x: aim.x + x * Math.abs(x) * k, z: aim.z + z * Math.abs(z) * k }); if (edge(0) || edge(7)) inp.throw = true; if (b(0) > 0.5 || b(7) > 0.5) inp.pull = true; if (edge(2) || edge(6)) inp.work = true; inp.depth += (b(4) > 0.5 || b(12) > 0.5 ? 1 : 0) - (b(5) > 0.5 || b(13) > 0.5 ? 1 : 0); if (edge(9)) show('pause'); }
  else { const items = [...$(state).querySelectorAll('button')].filter(x => x.offsetParent), i = items.indexOf(document.activeElement), v = Math.sign(b(13) + b(15) - b(12) - b(14)) || (Math.abs(ax(1)) > 0.5 ? Math.sign(ax(1)) : Math.abs(ax(0)) > 0.5 ? Math.sign(ax(0)) : 0); navT -= dt; if (!v) navT = 0; else if (navT <= 0) { items[i < 0 ? items.length - 1 : Math.min(items.length - 1, Math.max(0, i + v))]?.focus({ focusVisible: true }); navT = 0.22; } if (edge(0)) (i < 0 ? $(state).querySelector('.main') : items[i])?.click(); }
  prev = g.buttons.map(x => x.value);
}

const who = f => (f.kind === 'pike' ? 'pike' : f.kind);
const HEAR = {
  work: () => { audio.hiss({ f: 420, f2: 260, q: 1.2, dur: 0.12, gain: 0.05, attack: 0.03 }); if (++tugs === 4) once('wait', 'Good. Keep it swimming until something shows up.', 5); },
  enter: () => {},
  look: e => { if (e.fish.kind === 'pike') { if (!once('near', 'Slow down. Small tugs hold it.', 3.5)) return; setTimeout(() => state === 'play' && S.mode === 'watch' && once('size', 'Is it shorter than three decoys? Aim behind its head and throw.', 6, 2), 3600); } else if (e.fish.kind === 'walleye') once('eye', 'That is a walleye. You can only spear pike.', 4); else if (e.fish.kind === 'muskie') once('ski', 'Look close. Light sides with dark bars mean a muskie.', 5); },
  bump: () => { audio.thump(0.4); buzz(40); once('bump', 'It hit the decoy. It will stop for a second.', 3); },
  spook: () => { say('You moved too fast, or tugged too hard. It bolted.', 3.5, 3); buzz(20, 0.3); },
  gone: e => { if (e.how === 'spook' || S.mode !== 'watch') return; const L = Math.round(e.fish.length); say(e.good ? `That ${who(e.fish)} was ${L} inches. Good call. +25` : `That pike was ${L} inches. You could have kept it.`, 3.8, 2); },
  throw: () => { world.splash(S.aim.x, S.aim.z, 0.8); audio.skim(); audio.hiss({ f: 900, f2: 240, q: 0.7, dur: 0.5, gain: 0.2, at: 0.05 }); buzz(25); },
  hit: e => { const p = e.fish; world.puff({ x: S.sight(p.y, S.spear.aim).x, y: p.y, z: S.sight(p.y, S.spear.aim).z }, 26, 2, 1.2); world.puff(p, 14, 1, 1); audio.thump(0.7); audio.flop(0.4); buzz([60, 40, 120], 1); say(e.clean ? 'Right behind the head. Hold Pull.' : 'You got it. Hold Pull.', 2.5, 4); },
  tail: () => { S.tailed = true; audio.flop(0.3); },
  miss: e => { world.puff(e.at, 34, 0, 1.6); audio.thump(0.3); const f = e.fish; say(e.near === 'tail' ? 'It slid off the tail. Aim closer to the head.' : f?.state === 'bolt' ? 'Missed. It was gone before the spear got there.' : e.near ? 'Close. Put the ring right on its back.' : 'Missed. The spear is on the bottom.', 3, 4); },
  ready: () => { world.splash(S.aim.x, S.aim.z, 0.35); audio.splash(0.35); }, land: e => { world.splash(S.aim.x, S.aim.z, 1); audio.landed(e.catch.ok); buzz(60); card(e.catch); }, over: e => finish(e.why)
};
const rows = (el, list, total) => { el.replaceChildren(...[...list, ['Total', total]].map(([a, b], i) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); if (i === list.length) d.className = 'sum'; t.textContent = a; v.textContent = typeof b === 'number' && b > 0 && i < list.length ? `+${b}` : b; d.append(t, v); return d; })); };
function card(c) {
  $('c-tag').textContent = c.ok ? `Kept ${S.kept.length} of ${SPEAR.limit}` : `Fine ${S.fines.length} of ${SPEAR.strikes}`; $('c-tag').classList.toggle('bad', !c.ok); $('c-name').textContent = SPECIES[c.species].name; $('c-size').textContent = `${inches(c.length)}, ${c.weight.toFixed(1)} lb`; $('c-why').textContent = c.why; rows($('c-rows'), c.rows, c.total);
  const g = $('c-fish').getContext('2d'), pic = fishCanvas(c.species); g.clearRect(0, 0, 1024, 300); g.drawImage(pic, 0, 106, 1024, 300, 0, 0, 1024, 300); $('c-go').textContent = S.kept.length >= SPEAR.limit || S.fines.length >= SPEAR.strikes ? 'Finish the day' : 'Back to the hole'; show('card');
}
function finish(why) {
  let best = 0; try { best = +localStorage.getItem('icebound-spear-best') || 0; if (S.points > best) localStorage.setItem('icebound-spear-best', S.points); } catch { /* no storage here */ }
  $('o-title').textContent = why === 'limit' ? 'That is your limit' : why === 'fined' ? 'The warden sends you home' : 'Noon. Time to pack up'; $('o-say').textContent = why === 'fined' ? 'Three fines in one morning. Let the long ones swim.' : S.kept.length ? `${S.kept.length} pike on the ice. The longest was ${inches(Math.max(...S.kept.map(c => c.length)))}.` : 'No pike today. Try smaller tugs once a pike is close.';
  const sum = l => l.reduce((a, c) => a + c.total, 0), list = [[`Pike kept: ${S.kept.length}`, sum(S.kept)], [`Good calls: ${S.passed}`, S.passed * 25]]; if (S.fines.length) list.push([`Fines: ${S.fines.length}`, sum(S.fines)]); list.push(['Throws', String(S.throws)]); if (best) list.push(['Best so far', String(Math.max(best, S.points))]); rows($('o-rows'), list, S.points); show('over');
}
function preview() { S = new Spearing({ decoy, depth: DEPTH, hole: world.hole, eye: world.eye, seed: 5 }); S.demo = true; aim = { ...S.aim }; }

function frame(now) {
  requestAnimationFrame(frame); const gap = Math.min(100, now - last); last = now; const dt = Math.min(0.05, gap / 1000); clock += dt; const inp = { depth: (keys.up || held.up ? 1 : 0) - (keys.down || held.down ? 1 : 0), work: taps.has('work'), throw: taps.has('act'), pull: held.act || keys.act }; padStep(dt, inp); taps.clear(); tick(dt, inp); world.render(); if (state === 'play') world.pace(gap);
}
function tick(dt, inp) {
  if (state === 'play') { inp.aim = aim; for (const e of S.step(dt, inp)) HEAR[e.type]?.(e); hud(); if ((sayT -= dt) <= 0) $('say').classList.remove('in'); }
  else if (state === 'start') { S.left = S.length; S.step(dt, { aim, work: Math.random() < dt * 0.8 }); }      // the hole is alive behind the first page
  world.update(state === 'pause' ? 0 : dt, S); audio.update('day', clock);
}
function hud() {
  $('n-kept').textContent = `${S.kept.length} of ${SPEAR.limit}`; $('n-time').textContent = at(); $('n-pts').textContent = `${S.points} points`; const haul = S.mode === 'haul' && S.spear.hit; $('act-t').textContent = haul ? 'Pull' : 'Throw'; $('b-act').style.opacity = S.mode === 'watch' || haul ? 1 : 0.4;
  world.steady(); const p = world.toScreen(S.aim.x, 0, S.aim.z), r = $('ring'); r.style.transform = `translate(${p.x}px,${p.y}px)`; r.hidden = S.mode !== 'watch'; const loud = S.hand > SPEAR.quiet * 1.4 && S.fish.some(f => f.kind !== 'perch' && Math.hypot(f.x, f.z) < 5); r.classList.toggle('loud', loud);
}
preview(); show('start'); requestAnimationFrame(t => { last = t; frame(t); });
window.__spear = { get S() { return S; }, world, tick, begin, get state() { return state; }, set aim(a) { aim = a; } };
