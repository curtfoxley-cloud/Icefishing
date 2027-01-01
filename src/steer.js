// Which button the arrow keys, the D-pad and the stick go to next. It goes by where things
// sit on the screen, so a press to the right never lands on something below.
// A button bar pinned to the bottom of a long page counts as below everything still to scroll to,
// and a header pinned to the top counts as above everything already scrolled past.
const pinned = (e, q) => { const bar = e.closest(q); return bar && getComputedStyle(bar).position === 'sticky' && bar.parentElement; };
const below = e => { const up = pinned(e, 'header'), page = !up && pinned(e, '.row'); return up ? -up.scrollTop : page ? Math.max(0, page.scrollHeight - page.scrollTop - page.clientHeight) : 0; };
const box = e => { const r = e.getBoundingClientRect(), d = below(e); return { l: r.left, r: r.right, t: r.top + d, b: r.bottom + d, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 + d }; };
const isPin = e => !!e.dataset.lake, dot = e => box(e.firstElementChild);

// Lake pins crowd each other and their names stick out to one side, so only the dots count.
// Each other pin lies in exactly one of the four directions.
function nextPin(at, pins, dx, dy) {
  const a = dot(at); let best = null, low = Infinity;
  for (const p of pins) {
    if (p === at) continue; const b = dot(p), u = (b.x - a.x) * dx + (b.y - a.y) * dy, v = Math.abs((b.x - a.x) * dy) + Math.abs((b.y - a.y) * dx);
    if (u <= 0 || v > u) continue; const cost = Math.hypot(u, v) * (1 + v / u * 0.5); if (cost < low) { low = cost; best = p; }
  }
  return best;
}
function nextBox(at, items, dx, dy) {
  const a = box(at); let best = null, low = Infinity;
  for (const e of items) {
    if (e === at) continue; const b = box(e), side = dx !== 0, far = side ? (dx > 0 ? b.l - a.r : a.l - b.r) : dy > 0 ? b.t - a.b : a.t - b.b;
    const off = side ? Math.max(0, b.t - a.b, a.t - b.b) : Math.max(0, b.l - a.r, a.l - b.r), mid = side ? Math.abs(b.y - a.y) : Math.abs(b.x - a.x), on = side ? (b.x - a.x) * dx : (b.y - a.y) * dy;
    if (on <= 1 || far < -8 || (side && off > Math.max(0, far))) continue;
    const cost = Math.max(0, far) + off * 2 + mid * 0.1; if (cost < low) { low = cost; best = e; }
  }
  return best;
}
export function next(at, items, dx, dy) {
  const pins = items.filter(isPin), rest = items.filter(e => !isPin(e));
  if (isPin(at)) return nextPin(at, pins, dx, dy) ?? nextBox(at, rest, dx, dy);
  // Coming back to the map lands on the lake you are reading about
  const pin = pins.find(p => p.getAttribute('aria-pressed') === 'true') ?? pins[0]; return nextBox(at, pin ? [...rest, pin] : rest, dx, dy);
}
