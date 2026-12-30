// Watches the game start. A phone's graphics can stall or fail with no error at all, so each step
// is written down before it runs, with how long the last one took. The Android app hears every
// step at once (window.IceApp), so it can help even while this page is stuck.
const KEY = 'icebound.boot', $ = id => document.getElementById(id), app = window.IceApp, t0 = performance.now();
const way = app?.way() ?? '';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, write = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* storage is off */ } };
const last = read(), steps = []; let at = 'the first step', since = t0, gpu = '', trip = '', timer, over = false;
const secs = ms => (ms / 1000).toFixed(1);

function report() { return `Stopped at: ${at}, after ${secs(performance.now() - t0)} seconds${gpu ? `\nGraphics: ${gpu}` : ''}${trip ? `\nTrip: ${trip}` : ''}\nSteps: ${steps.join(', ') || 'none'}`; }
function show(head) {
  if (app) return app.trouble(`${head}\n${report()}`); const p = $('l-say'); if (!p) return;
  p.style.whiteSpace = 'pre-line'; p.textContent = `${head}\n\nYour journal is safe. Please send a picture of this screen.\n\nVersion ${VERSION}\n${report()}\n${navigator.userAgent.replace(/^.*?\((.*?)\).*?(Chrome\/[\d.]+).*$/, '$1, $2')}`;
}
export const boot = {
  // Simple graphics: no shadows, no reflections and a smaller picture. The app asks for it, or the
  // page does when its last start never finished.
  simple: app ? way.includes('s') : !!last,
  // Quiet: build no shaders ahead of time, and do not fade the picture in. Some phones need it.
  quiet: way.includes('q'),
  // Plain: open on the plainest scene, in place of the last trip.
  plain: way.includes('d'),
  // The lake, hour and place of the last trip, for the report.
  note(what) { trip = what; },
  // The journal from an app version that kept its save in the page.
  old: () => app?.journal(),
  // Called before a step runs.
  mark(name) {
    if (over) return; const now = performance.now(); if (now - since > 50) steps.push(`${at} ${secs(now - since)}`); at = name; since = now; write(name); app?.step(`${name}\n${report()}`);
    clearTimeout(timer); timer = setTimeout(() => show('The game is taking too long to start.'), 25000);
  },
  // The app keeps a copy of the journal outside the page, before any graphics run.
  keep(code) { app?.keep(code); },
  watch(renderer) {
    const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = `${gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}, ${gl.getParameter(gl.VERSION)}`;
    renderer.domElement.addEventListener('webglcontextlost', () => { if (!over) show('The phone stopped the game’s graphics.'); });
  },
  fail(e) { clearTimeout(timer); show(`The game could not start.\n${String(e?.message ?? e).slice(0, 200)}`); },
  // The picture is up. The app looks at the real screen to see that it is.
  done(gl) { const bad = gl.getError(); if (bad) steps.push(`graphics error ${bad}`); mark2(); over = true; clearTimeout(timer); write(null); app?.ready(report()); }
};
const mark2 = () => { const now = performance.now(); steps.push(`${at} ${secs(now - since)}`); at = 'the end'; };
if (boot.quiet) document.body.classList.add('quiet');
if ($('l-ver')) $('l-ver').textContent = `Version ${VERSION}${boot.simple ? ', simple graphics' : ''}`;
