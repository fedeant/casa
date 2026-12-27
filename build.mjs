import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--dev'), write: false, format: 'iife', target: 'es2022', loader: { '.jpg': 'dataurl', '.webp': 'dataurl' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => readFileSync('src/ui.css', 'utf8')).replace('/*JS*/', () => js);
writeFileSync('index.html', html); console.log('index.html', (html.length / 1e6).toFixed(2), 'MB');
