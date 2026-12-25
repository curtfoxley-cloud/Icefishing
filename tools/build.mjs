// Bundles the game into one HTML file that runs offline with nothing beside it.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, target: 'es2022', write: false, legalComments: 'inline' })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const font = readFileSync('src/vendor/national-park-latin-wght-normal.woff2').toString('base64');
const css = readFileSync('src/style.css', 'utf8').replace('FONT', `data:font/woff2;base64,${font}`);
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/icebound.html', html);
console.log(`dist/icebound.html ${(html.length / 1024).toFixed(0)} KB`);
