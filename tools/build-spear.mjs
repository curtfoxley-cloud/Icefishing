// Bundles the pike spearing demo into dist/spearing-demo.html, one file that runs offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const quiet = { name: 'voice', setup(b) { b.onResolve({ filter: /^voice-clips$/ }, () => ({ path: 'voice-clips', namespace: 'voice' })); b.onLoad({ filter: /.*/, namespace: 'voice' }, () => ({ contents: 'export default {}' })); } };
const js = (await build({ entryPoints: ['src/spear-demo.js'], bundle: true, format: 'iife', minify: !process.env.DEV, target: 'es2022', write: false, legalComments: 'inline', plugins: [quiet] })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const css = readFileSync('src/spear-demo.css', 'utf8').replace('FONT', `data:font/woff2;base64,${readFileSync('src/vendor/national-park-latin-wght-normal.woff2').toString('base64')}`);
const html = readFileSync('src/spear-demo.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js); mkdirSync('dist', { recursive: true }); writeFileSync('dist/spearing-demo.html', html); console.log(`dist/spearing-demo.html ${(html.length / 1024).toFixed(0)} KB`);
