import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const comun = { bundle: true, minify: !process.argv.includes('--dev'), write: false, format: 'iife', target: 'es2022' }, virtual = (id, contents) => ({ name: id, setup(b) { b.onResolve({ filter: new RegExp('^' + id + '$') }, () => ({ path: id, namespace: 'virtual' })); b.onLoad({ filter: new RegExp('^' + id + '$'), namespace: 'virtual' }, () => ({ contents, resolveDir: 'src' })); } });
// juego.js: el modo romper, aparte y sólo para computadora. Usa el three que ya trae la página.
const usa = [...new Set(['juego', 'romper'].flatMap(f => [...readFileSync(`src/${f}.js`, 'utf8').matchAll(/\bTHREE\.(\w+)/g)].map(m => m[1])))].sort();
const j = await build({ ...comun, entryPoints: ['src/juego.js'], plugins: [virtual('three', 'module.exports = window.__casa.T;')] }), juego = j.outputFiles[0].text; writeFileSync('juego.js', juego); console.log('juego.js', (juego.length / 1e3).toFixed(1), 'KB');
const r = await build({ ...comun, entryPoints: ['src/main.js'], plugins: [virtual('tres', `export { ${usa.join(', ')} } from 'three';`)], define: { JUEGO_V: JSON.stringify(createHash('sha1').update(juego).digest('hex').slice(0, 8)) }, loader: { '.jpg': 'dataurl', '.webp': 'dataurl' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
// el código va en tramos: después de cada uno la página avisa cuánto bajó
if (js.includes('<!--')) throw new Error('El código tiene «<!--» y rompería los tramos'); const N = 50, L = Math.ceil(js.length / N); let tramos = '';
for (let i = 0, a = 0; a < js.length; i++) { let b = Math.min(js.length, a + L); const c = js.charCodeAt(b - 1); if (c >= 0xd800 && c < 0xdc00) b++; tramos += `<script type="text/casa">${js.slice(a, b)}</script><script>__carga.red(${(b / js.length).toFixed(3)})</script>\n`; a = b; }
const lee = f => readFileSync('src/' + f, 'utf8'), html = lee('index.html').replace('/*CSS*/', () => lee('ui.css')).replace('/*CARGA*/', () => lee('carga.js')).replace('<!--JS-->', () => tramos + '<script>__carga.abrir()</script>');
writeFileSync('index.html', html); console.log('index.html', (html.length / 1e6).toFixed(2), 'MB');
