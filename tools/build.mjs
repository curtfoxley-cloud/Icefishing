// Bundles the game into one HTML file that runs offline with nothing beside it.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
// Recordings in src/voice are packed into the page. The file name is the phrase id.
const voice = { name: 'voice', setup(b) {
  b.onResolve({ filter: /^voice-clips$/ }, () => ({ path: 'voice-clips', namespace: 'voice' }));
  b.onLoad({ filter: /.*/, namespace: 'voice' }, () => { const c = Object.fromEntries(readdirSync('src/voice').filter(f => /\.(mp3|m4a|ogg|wav)$/.test(f)).map(f => [f.replace(/\.\w+$/, ''), readFileSync(`src/voice/${f}`).toString('base64')])); console.log(`${Object.keys(c).length} voice clips`); return { contents: `export default ${JSON.stringify(c)}` }; });
} };
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: !process.env.DEV, target: 'es2022', write: false, legalComments: 'inline', plugins: [voice] })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const font = readFileSync('src/vendor/national-park-latin-wght-normal.woff2').toString('base64');
const css = readFileSync('src/style.css', 'utf8').replace('FONT', `data:font/woff2;base64,${font}`);
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/icebound.html', html);
console.log(`dist/icebound.html ${(html.length / 1024).toFixed(0)} KB`);
