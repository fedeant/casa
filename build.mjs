import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--dev'), write: false, format: 'iife', target: 'es2022', loader: { '.jpg': 'dataurl', '.webp': 'dataurl' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
// el código va en tramos: después de cada uno la página avisa cuánto bajó
if (js.includes('<!--')) throw new Error('El código tiene «<!--» y rompería los tramos'); const N = 50, L = Math.ceil(js.length / N); let tramos = '';
for (let i = 0, a = 0; a < js.length; i++) { let b = Math.min(js.length, a + L); const c = js.charCodeAt(b - 1); if (c >= 0xd800 && c < 0xdc00) b++; tramos += `<script type="text/casa">${js.slice(a, b)}</script><script>__carga.red(${(b / js.length).toFixed(3)})</script>\n`; a = b; }
const lee = f => readFileSync('src/' + f, 'utf8'), html = lee('index.html').replace('/*CSS*/', () => lee('ui.css')).replace('/*CARGA*/', () => lee('carga.js')).replace('<!--JS-->', () => tramos + '<script>__carga.abrir()</script>');
writeFileSync('index.html', html); console.log('index.html', (html.length / 1e6).toFixed(2), 'MB');
