// Bundles the game into dist/icebound.html, one file that runs offline with nothing beside it,
// and into dist/app, the same page with its recordings in files of their own. The Android app and
// the web use dist/app, because a phone should not have to read every recording to start the game.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
const sounds = readdirSync('src/voice').filter(f => /\.(mp3|m4a|ogg|wav)$/.test(f));
// The script only knows the names of the recordings in src/voice. The file name is the phrase id.
const voice = { name: 'voice', setup(b) {
  b.onResolve({ filter: /^voice-clips$/ }, () => ({ path: 'voice-clips', namespace: 'voice' }));
  b.onLoad({ filter: /.*/, namespace: 'voice' }, () => { const c = Object.fromEntries(sounds.map(f => [f.replace(/\.\w+$/, ''), f])); console.log(`${Object.keys(c).length} voice clips`); return { contents: `export default ${JSON.stringify(c)}` }; });
} };
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: !process.env.DEV, target: 'es2022', write: false, legalComments: 'inline', plugins: [voice], define: { OPEN_SPEAR: JSON.stringify(!!process.env.OPEN_SPEAR), VERSION: JSON.stringify(JSON.parse(readFileSync('package.json')).version) } })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const font = readFileSync('src/vendor/national-park-latin-wght-normal.woff2').toString('base64');
const css = readFileSync('src/style.css', 'utf8').replace('FONT', `data:font/woff2;base64,${font}`);
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
const packed = sounds.map(f => `<script type="text/plain" id="clip-${f.replace(/\.\w+$/, '')}">${readFileSync(`src/voice/${f}`).toString('base64')}</script>`).join('\n');
rmSync('dist/app', { recursive: true, force: true }); mkdirSync('dist/app/sounds', { recursive: true });
writeFileSync('dist/app/icebound.html', html); for (const f of sounds) copyFileSync(`src/voice/${f}`, `dist/app/sounds/${f}`);
writeFileSync('dist/icebound.html', html.replace('</body>', () => `${packed}\n</body>`));
console.log(`dist/app/icebound.html ${(html.length / 1024).toFixed(0)} KB, dist/icebound.html ${((html.length + packed.length) / 1024).toFixed(0)} KB`);
