import * as THREE from 'three';
import facade from './tex/facade.jpg'; import porticolado from './tex/porticolado.jpg'; import redrug from './tex/redrug.jpg'; import painting from './tex/painting.jpg';
import cabinet from './tex/cabinet.jpg'; import brick from './tex/brick.jpg'; import grass from './tex/grass.jpg';
import table from './tex/table.jpg'; import concrete from './tex/concrete.jpg'; import poster from './tex/poster.jpg'; import kitchen from './tex/kitchen.jpg';
import adoquin from './tex/adoquin.jpg'; import semi from './tex/semi.jpg'; import losaA from './tex/losaA.jpg'; import losaB from './tex/losaB.jpg'; import losaC from './tex/losaC.jpg'; import cerco from './tex/cerco.jpg'; import cercoalto from './tex/cercoalto.jpg'; import tocon from './tex/tocon.jpg'; import tronco from './tex/tronco.jpg'; import gravel from './tex/gravel.jpg'; import laurel from './tex/laurel.webp'; import cercocard from './tex/cercocard.webp'; import mirto from './tex/mirto.webp'; import follaje from './tex/follaje.webp'; import plateada from './tex/plateada.webp'; import claro from './tex/claro.webp'; import sauce from './tex/sauce.webp'; 

// Generador pseudoaleatorio fijo: la casa se ve igual en cada carga.
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const shade = (c, k) => { const [r, g, b] = typeof c === 'string' ? hex(c) : c; const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; };

export const loading = [];
const T = {};
function reg(name, src, size, { srgb = true, aniso = 8 } = {}) { // size = metros que cubre la textura [x,y]
  let t;
  if (typeof src === 'string') { const img = new Image(); t = new THREE.Texture(img); loading.push(new Promise(r => { img.onload = () => { t.needsUpdate = true; r(); }; img.onerror = r; img.src = src; })); }
  else t = new THREE.CanvasTexture(src);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (size) t.repeat.set(1 / size[0], 1 / size[1]);
  T[name] = t; return t;
}
export const tex = n => T[n];

function noise(g, w, h, amt, r, step = 1) { const d = g.getImageData(0, 0, w, h), a = d.data; for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { const n = (r() - .5) * amt; for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) { const k = ((y + j) * w + x + i) * 4; a[k] += n; a[k + 1] += n; a[k + 2] += n; } } g.putImageData(d, 0, 0); }
function blotch(g, w, h, r, n, col, al, rad) { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, R = rad * (.4 + r()); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, `rgba(${col},${al * r()})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } } }

function tiles(name, col, grout, n, size, gap = 3, vary = .06, seed = 3, stain = .1) {
  const r = rng(seed), W = 512, [c, g] = cv(W), [b, gb] = cv(W), s = W / n; g.fillStyle = grout; g.fillRect(0, 0, W, W); gb.fillStyle = '#777'; gb.fillRect(0, 0, W, W);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = shade(col, 1 - vary + r() * vary * 2); g.fillRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap); gb.fillStyle = '#ccc'; gb.fillRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap); }
  blotch(g, W, W, r, 60, '40,25,10', stain, 60); blotch(g, W, W, r, 40, '255,250,240', stain, 60); noise(g, W, W, 9, r);
  reg(name, c, [size, size]); reg(name + 'B', b, [size, size], { srgb: false });
}
function bricks(name, cols, mortar, bw, bh, nx, ny, { rough = 14, gap = 5, seed = 5, relief = .5 } = {}) {
  const r = rng(seed), W = 768, H = Math.round(W * (ny * bh) / (nx * bw)), [c, g] = cv(W, H), [b, gb] = cv(W, H), sx = W / nx, sy = H / ny;
  g.fillStyle = mortar; g.fillRect(0, 0, W, H); gb.fillStyle = '#444'; gb.fillRect(0, 0, W, H);
  for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) {
    const x = i * sx + (j % 2) * sx / 2 + gap / 2, y = j * sy + gap / 2, w = sx - gap, h = sy - gap, col = cols[(r() * cols.length) | 0], k = .86 + r() * .28;
    const pth = q => { q.beginPath(); const m = 7; for (let a = 0; a <= m; a++) q.lineTo(x + w * a / m, y + r() * relief * 6); for (let a = m; a >= 0; a--) q.lineTo(x + w * a / m, y + h - r() * relief * 6); q.closePath(); q.fill(); };
    if (i === nx || i === -1) { if (!(j % 2)) continue; }
    g.fillStyle = shade(col, k); pth(g); const v = 170 + r() * 70 | 0; gb.fillStyle = `rgb(${v},${v},${v})`; pth(gb);
  }
  noise(g, W, H, rough, r); noise(gb, W, H, 40, r, 3); reg(name, c, [nx * bw, ny * bh]); reg(name + 'B', b, [nx * bw, ny * bh], { srgb: false });
}
function planks(name, col, n, size, len, { gap = 3, vary = .12, grain = .25, seed = 7, line = 'rgba(30,18,8,.8)', knots = 3 } = {}) { // tablas a lo largo de X
  const r = rng(seed), W = 1024, H = 512, [c, g] = cv(W, H), [b, gb] = cv(W, H), s = H / n; gb.fillStyle = '#bbb'; gb.fillRect(0, 0, W, H);
  for (let j = 0; j < n; j++) {
    const k = 1 - vary + r() * vary * 2; g.fillStyle = shade(col, k); g.fillRect(0, j * s, W, s);
    for (let q = 0; q < s * .8; q++) { const y = j * s + r() * s, a = r() * grain; g.strokeStyle = r() > .35 ? `rgba(50,28,10,${a})` : `rgba(255,235,205,${a * .7})`; g.lineWidth = .5 + r() * 1.6; g.beginPath(); const ph = r() * 6, am = r() * 4; for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / W * Math.PI * 2 * Math.ceil(r() * 1.2) + ph) * am); g.stroke(); }
    for (let q = 0; q < knots; q++) if (r() > .5) { const x = r() * W, y = j * s + s * (.25 + r() * .5); for (let e = 5; e > 0; e--) { g.strokeStyle = `rgba(60,30,10,${.12 + (5 - e) * .07})`; g.beginPath(); g.ellipse(x, y, e * 3.2, e * 1.7, 0, 0, 7); g.stroke(); } }
    if (gap) { g.fillStyle = line; g.fillRect(0, j * s, W, gap); gb.fillStyle = '#222'; gb.fillRect(0, j * s, W, gap + 1); }
  }
  noise(g, W, H, 8, r); reg(name, c, [len, size]); reg(name + 'B', b, [len, size], { srgb: false });
}
function leafCard(name, draw, n = 256) { const [c, g] = cv(n); draw(g, rng(name.length * 7 + 1), n); const t = reg(name, c, null); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
function leaf(g, x, y, L, w, a, col) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .45, -w, L, 0); g.quadraticCurveTo(L * .45, w, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,220,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .95, 0); g.stroke(); g.restore(); }

export function makeTextures() {
  for (const [n, s, z] of [['facade', facade, [3.02, 2.98]], ['porticolado', porticolado, null], ['redrug', redrug, null], ['painting', painting, null], ['cabinet', cabinet, null], ['poster', poster, null], ['brick', brick, [2.4, 1.05]], ['grass', grass, [.75, .71]], ['gravel', gravel, [.68, .5]], ['adoquin', adoquin, [.7, 1.035]], ['semi', semi, null], ['losaA', losaA, null], ['losaB', losaB, null], ['losaC', losaC, null], ['cerco', cerco, [1.9, .9]], ['cercoalto', cercoalto, [2.6, 1.9]], ['tocon', tocon, null], ['tronco', tronco, null], ['tablewood', table, [1.03, .85]], ['concrete', concrete, [3, 3]], ['kitchen', kitchen, [.4, .4]]]) reg(n, s, z);
  for (const [n, s] of [['laurel', laurel], ['cercocard', cercocard], ['mirto', mirto], ['follaje', follaje], ['plateada', plateada], ['claro', claro], ['sauce', sauce]]) { const t = reg(n, s, null); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
  tiles('floor', '#cdbda3', '#8f8371', 4, 1.88, 3, .035);
  tiles('floorBlack', '#2b2a2d', '#77716a', 3, 1.35, 3, .12, 4, .12);
  tiles('floorBrown', '#4a2c22', '#8c7562', 4, 1.4, 3, .14, 6, .2);
  tiles('floorTerra', '#8d4231', '#b09a88', 4, 1.2, 4, .08, 8, .12);
  tiles('floorDepo', '#6d3a35', '#4c3431', 4, 1.6, 2, .06, 9);
  tiles('vereda', '#9d8360', '#54483a', 4, 1.88, 2.4, .05, 10, .14);
  tiles('slate', '#77706e', '#a49c94', 4, 1.6, 3, .09, 11, .16);
  tiles('wallTile', '#eceae6', '#d8d5d0', 3, 1.2, 2, .008, 12, .01);
  tiles('wallBeige', '#d3bf9f', '#b9a98f', 3, 1.35, 3, .05, 13, .16);
  bricks('orange', ['#b4512c', '#ab4a28', '#bb5831', '#a84927'], '#8e3a1e', .25, .075, 6, 16, { gap: 4, relief: .9 });
  bricks('bricklight', ['#c9a077', '#b98d62', '#c4a583', '#a9714d', '#d0b48e'], '#b7a893', .25, .07, 6, 16, { seed: 9 });
  bricks('brickbar', ['#a9593a', '#b9694a', '#93492f', '#c07c5a'], '#c2ae95', .25, .08, 5, 12, { seed: 21, gap: 9 });
  bricks('block', ['#a6a6a4', '#9b9b9a', '#adacaa'], '#8d8c8a', .4, .2, 5, 10, { seed: 31, relief: .1 });
  bricks('paver', ['#a35f48', '#96543f', '#ad6b52', '#8b5a49'], '#6d6a44', .22, .11, 6, 10, { seed: 41, gap: 8 });
  bricks('stonepath', ['#8f8a83', '#9d968c', '#7f7d7a', '#a59a8b'], '#77705a', .3, .17, 5, 8, { seed: 51, gap: 9, relief: 1.4 });
  bricks('soot', ['#5b4c3e', '#46392f', '#6b5a48', '#2f2824'], '#2a2521', .25, .07, 6, 16, { seed: 61 });
  planks('pine', '#d29a55', 5, .75, 2.2, { seed: 3, vary: .06, line: 'rgba(90,50,20,.45)', gap: 2 });
  planks('oak', '#8a5a34', 4, .8, 2.2, { seed: 13, gap: 0 });
  planks('dark', '#4a2f22', 4, .8, 2.4, { seed: 14, gap: 0, vary: .06 });
  planks('beam', '#6d5f50', 1, .3, 2.2, { seed: 15, gap: 0, grain: .5, knots: 6 });
  planks('deck', '#8a5a40', 5, .6, 2.2, { seed: 16, gap: 7 });
  planks('white', '#e9ecea', 5, .6, 2.6, { seed: 17, gap: 4, vary: .02, grain: .05, line: 'rgba(90,95,95,.7)', knots: 1 });
  planks('clad', '#a59f97', 4, .72, 2.4, { seed: 18, gap: 2, vary: .05, grain: .22, line: 'rgba(60,55,50,.5)', knots: 4 });
  planks('greyoak', '#b7a690', 3, .9, 2.4, { seed: 19, gap: 0, vary: .04, grain: .3 });
  planks('shed', '#6b3a22', 5, .75, 2.4, { seed: 20, gap: 5 });
  { const r = rng(2), [c, g] = cv(512); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); blotch(g, 512, 512, r, 260, '255,255,255', .25, 26); blotch(g, 512, 512, r, 260, '0,0,0', .25, 26); noise(g, 512, 512, 40, r, 2); reg('bump', c, [1.4, 1.4], { srgb: false }); }
  { const [c, g] = cv(512, 256), C = ['#b23a34', '#34506a', '#d9b27c', '#8a8f86', '#c98d3f', '#e4d2b5']; g.fillStyle = '#dcc6a2'; g.fillRect(0, 0, 512, 256); const r = rng(8);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const cx = x * 32 + 16, cy = y * 32 + 16; g.fillStyle = C[(x + (x >> 1) + y * 2 + (r() * 2 | 0)) % 5]; if (y === 0 || y === 7) { g.fillRect(cx - 13, cy - 12, 8, 24); g.fillRect(cx + 5, cy - 12, 8, 24); g.fillRect(cx - 12, cy - 4, 24, 8); } else { for (let q = 0; q < 4; q++) { const w = 28 - q * 7; g.fillRect(cx - w / 2, cy - 14 + q * 7, w, 7); } } } noise(g, 512, 256, 26, r, 2); reg('kilim', c, null); }
  { const r = rng(12), [c, g] = cv(256); g.fillStyle = '#c79a5d'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? shade('#d2a86c', .85 + r() * .3) : shade('#9a6f3b', .85 + r() * .3); if ((x + y) % 2) g.fillRect(x * 16, y * 16 + 2, 16, 12); else g.fillRect(x * 16 + 2, y * 16, 12, 16); } reg('wicker', c, [.22, .22]); }
  { const r = rng(12), [c, g] = cv(256); g.clearRect(0, 0, 256, 256); g.lineWidth = 9; for (const k of [0, 1]) for (let i = -256; i < 512; i += 32) { g.strokeStyle = shade('#cf9a55', .8 + r() * .35); g.beginPath(); g.moveTo(i, 0); g.lineTo(k ? i + 256 : i - 256, 256); g.stroke(); } reg('weave', c, [.16, .16]); }
  { const r = rng(4), [c, g] = cv(256); g.fillStyle = '#b5a183'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 4) { g.fillStyle = shade('#b5a183', .8 + r() * .3); g.fillRect(0, y, 256, 3); } noise(g, 256, 256, 40, r, 2); reg('jute', c, [.3, .3]); }
  { const r = rng(6), [c, g] = cv(512); g.fillStyle = '#efe9df'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 17; i++) { const x = r() * 512, y = r() * 512, a = r() * 6.28, col = ['#3d8b85', '#2f7480', '#4f9d8d', '#25626d'][i % 4]; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(-85, 0); g.lineTo(85, 0); g.stroke(); for (let k = -80; k < 85; k += 9) { const L = 52 * (1 - Math.pow(Math.abs(k - 5) / 105, 2)); leaf(g, k, 0, L, 4.5, .95, col); leaf(g, k, 0, L, 4.5, -.95, col); } g.restore(); } } reg('palmwall', c, [1.3, 1.3]); }
  { const [c, g] = cv(256, 160), q = g.createLinearGradient(0, 0, 256, 160); q.addColorStop(0, '#060a24'); q.addColorStop(.45, '#1d3f9a'); q.addColorStop(.6, '#5fb0ff'); q.addColorStop(1, '#0a0f2e'); g.fillStyle = q; g.fillRect(0, 0, 256, 160); reg('screen', c, null); }
  { const [c, g] = cv(256, 384), q = g.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#54606a'); q.addColorStop(.35, '#a9ab94'); q.addColorStop(.4, '#48603c'); q.addColorStop(1, '#2e4126'); g.fillStyle = q; g.fillRect(0, 0, 256, 384); g.fillStyle = '#71853c'; g.beginPath(); g.ellipse(170, 200, 170, 48, -.2, 0, 7); g.fill(); g.fillStyle = '#e9e5d8'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(35 + i * 26, 268 + (i % 3) * 14, 13, 9, 0, 0, 7); g.fill(); } reg('landscape', c, null); }
  { const r = rng(15), [c, g] = cv(256, 320), C = ['#7f5b46', '#d8cbb5', '#3f5b52', '#b98e6d', '#e9e2d6', '#50606c']; g.fillStyle = '#f3efe7'; g.fillRect(0, 0, 256, 320); for (let i = 0; i < 26; i++) { g.fillStyle = C[r() * 6 | 0]; g.globalAlpha = .55; g.beginPath(); g.ellipse(40 + r() * 176, 50 + r() * 220, 10 + r() * 45, 8 + r() * 40, r() * 3, 0, 7); g.fill(); } reg('art', c, null); }
  { const [c, g] = cv(256, 320); g.fillStyle = '#c3a88a'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#f3ebdf'; g.lineWidth = 6; for (let i = 0; i < 9; i++) { const a = -.95 + i * .24; g.beginPath(); g.moveTo(128, 310); g.quadraticCurveTo(128 + a * 60, 170, 128 + a * 120, 60 + Math.abs(a) * 70); g.stroke(); } reg('fernart', c, null); }
  { const [c, g] = cv(128); g.fillStyle = '#e9edf4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#1f3f86'; g.lineWidth = 5; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 32 + i * 64, y = 32 + j * 64; for (const R of [26, 15, 6]) { g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); } g.strokeRect(i * 64, j * 64, 64, 64); } reg('azulejo', c, [.2, .2]); }
  { const [c, g] = cv(256, 128); g.fillStyle = '#e8dfd0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#b7302f'; for (const [x, y] of [[40, 40], [205, 30], [70, 100], [190, 95]]) { g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = '#4c6b3a'; g.fillRect(x + 12, y + 8, 18, 6); g.fillStyle = '#b7302f'; } g.fillStyle = '#5a4634'; g.font = '700 24px Georgia'; g.fillText('GARDEN', 82, 72); reg('rosetable', c, null); }
  // Vegetación
  const G = ['#3f6b2a', '#4d7d33', '#5f8f3c', '#36602a', '#719f45'];
  { const [c, g] = cv(256); g.fillStyle = '#bfa084'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#8a7c70'; for (const [x, y, R] of [[40, 30, 42], [225, 20, 60], [20, 235, 60], [205, 240, 34]]) { g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } g.fillStyle = '#2b2523'; g.save(); g.translate(128, 150); g.scale(1, 1.55); g.font = 'bold 48px Georgia,serif'; g.textAlign = 'center'; g.fillText('HOME', 0, 0); g.restore(); reg('home', c, null); }
  for (const [name, cols] of [['jazmin', ['#86ad55', '#9fc768', '#6f9848', '#b3d47c', '#5f853f', '#c08a5a']], ['jazminseco', ['#c08a68', '#d6ab86', '#a06a55', '#e0c0a0', '#b07a66', '#8fae5c']]]) leafCard(name, (g, r, n) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * .7, L = n * (.3 + r() * .14); g.strokeStyle = '#6b4c34'; g.lineWidth = 3; g.beginPath(); g.moveTo(n / 2, n / 2); g.quadraticCurveTo(n / 2 + Math.cos(a + .4) * L * .5, n / 2 + Math.sin(a + .4) * L * .5, n / 2 + Math.cos(a) * L, n / 2 + Math.sin(a) * L); g.stroke(); for (let t = .3; t <= 1; t += .23) for (const q of [-1, 1]) leaf(g, n / 2 + Math.cos(a) * L * t, n / 2 + Math.sin(a) * L * t, 34 + r() * 16, 13 + r() * 4, a + q * (.5 + r() * .5), cols[r() * 6 | 0]); } });
  leafCard('leaves', (g, r, n) => { for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * n * .3; leaf(g, n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 34 + r() * 22, 8 + r() * 5, r() * 6.28, G[i % 5]); } });
  leafCard('leavesDark', (g, r, n) => { for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * n * .3; leaf(g, n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 38 + r() * 22, 11 + r() * 5, r() * 6.28, ['#2f5426', '#3b6630', '#27481f', '#4a7a38'][i % 4]); } });
  leafCard('needles', (g, r, n) => { for (let i = 0; i < 90; i++) { g.strokeStyle = ['#5b7f43', '#6d9450', '#4a6c37', '#86a563'][i % 4]; g.lineWidth = 3; const a = -Math.PI / 2 + (r() - .5) * 1.5; g.beginPath(); g.moveTo(n / 2 + (r() - .5) * 40, n); g.lineTo(n / 2 + Math.cos(a) * n * (.4 + r() * .5), n + Math.sin(a) * n * (.4 + r() * .55)); g.stroke(); } });
  leafCard('lavender', (g, r, n) => { for (let i = 0; i < 100; i++) { g.strokeStyle = ['#9fae95', '#8fa088', '#b4c0aa', '#7f9478'][i % 4]; g.lineWidth = 3; const a = -Math.PI / 2 + (r() - .5) * 1.7, L = n * (.4 + r() * .55), x = n / 2 + Math.cos(a) * L, y = n + Math.sin(a) * L; g.beginPath(); g.moveTo(n / 2, n); g.lineTo(x, y); g.stroke(); if (i % 4 === 0) { g.fillStyle = '#a79cc0'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } } });
  leafCard('drygrass', (g, r, n) => { for (let i = 0; i < 80; i++) { g.strokeStyle = ['#c2a76a', '#a98c50', '#8f8a4b', '#d3bd86'][i % 4]; g.lineWidth = 2.5; const a = (r() - .5) * 1.8, L = n * (.5 + r() * .48); g.beginPath(); g.moveTo(n / 2 + (r() - .5) * 50, n); g.quadraticCurveTo(n / 2 + a * 30, n - L, n / 2 + a * n * .5, n - L * .8); g.stroke(); } });
  leafCard('blades', (g, r, n) => { for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + (r() - .5) * 1.9; leaf(g, n / 2 + (r() - .5) * 20, n, n * (.55 + r() * .4), 9, a, G[i % 5]); } });
  leafCard('frond', (g, r, n) => { g.strokeStyle = '#7a8a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.stroke(); for (let x = 6; x < n; x += 5) { const L = n * .47 * Math.sin(Math.PI * Math.min(1, .15 + x / n * .85)); const c = ['#4f7a3a', '#5f8b45', '#416a30', '#7d9d58'][r() * 4 | 0]; leaf(g, x, n / 2, L * (.8 + r() * .25), 3.4, 1.05 + (r() - .5) * .3, c); leaf(g, x, n / 2, L * (.8 + r() * .25), 3.4, -1.05 + (r() - .5) * .3, c); } });
  leafCard('willow', (g, r, n) => { for (let i = 0; i < 9; i++) { let x = n * (.1 + .8 * r()); g.strokeStyle = '#6f7a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n * .97); g.stroke(); for (let y = 4; y < n * (.75 + r() * .22); y += 9) { const c = ['#86a34a', '#98b357', '#748f3f', '#a9c069'][r() * 4 | 0]; leaf(g, x, y, 26, 4, 1.05 + r() * .2, c); leaf(g, x, y + 4, 26, 4, 2.05 - r() * .2, c); } } });
  leafCard('pindo', (g, r, n) => { g.strokeStyle = '#8f8f55'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.stroke(); for (let x = 4; x < n; x += 3.6) { const L = n * .49 * Math.min(1, .35 + x / n * 3) * (1 - .72 * Math.pow(x / n, 3)); for (const s of [-1, 1]) leaf(g, x, n / 2, L * (.72 + r() * .33), 4.6, s * (.95 + (r() - .5) * .75), ['#5a7049', '#6f845c', '#8b9c79', '#425836', '#7b8f5c', '#a5b193'][r() * 6 | 0]); } }, 512);
  leafCard('seca', (g, r, n) => { for (let i = 0; i < 70; i++) { const x = n * (.3 + r() * .4), y = r() * n * .55; g.strokeStyle = ['#8d7a62', '#6f5f4c', '#a8957a', '#5a4c3d', '#b7a68c'][i % 5]; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(n / 2, y); g.quadraticCurveTo(x, y + n * .15, n / 2 + (x - n / 2) * 1.9, Math.min(n, y + n * (.3 + r() * .35))); g.stroke(); } });
  leafCard('hierba', (g, r, n) => { for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + (r() - .5) * 1.3; leaf(g, n * (.12 + r() * .76), n, n * (.35 + r() * .6), 7, a, ['#6f9038', '#83a548', '#5b7a2c', '#9bb95d'][i % 4]); } });
  leafCard('rosadas', (g, r, n) => { for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * n * .34; leaf(g, n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 40, 13, r() * 6.28, G[i % 5]); } for (let i = 0; i < 4; i++) { const x = n * (.25 + r() * .5), y = n * (.25 + r() * .5); for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#d98fc4' : '#e4a6d2'; g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * 13, y + Math.sin(k * 1.257) * 13, 14, 10, k * 1.257, 0, 7); g.fill(); } g.fillStyle = '#f4e6b8'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
  leafCard('romero', (g, r, n) => { for (let i = 0; i < 26; i++) { const x0 = n / 2 + (r() - .5) * 60, a = -Math.PI / 2 + (r() - .5) * 1.1, L = n * (.5 + r() * .45); for (let t = .1; t < 1; t += .035) for (const s of [-1, 1]) leaf(g, x0 + Math.cos(a) * L * t, n + Math.sin(a) * L * t, 15, 2.6, a + s * .8, ['#7d8f55', '#94a566', '#66783f', '#a9b67c'][r() * 4 | 0]); } });
  { const r = rng(77), W = 512, [c, g] = cv(W), [b, gb] = cv(W); g.fillStyle = '#4b3f35'; g.fillRect(0, 0, W, W); gb.fillStyle = '#888'; gb.fillRect(0, 0, W, W); for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * W, L = 40 + r() * 130, w = 2 + r() * 9, d = r() > .5; for (const oy of [-W, 0, W]) for (const ox of [-W, 0, W]) for (const [q, col] of [[g, d ? `rgba(22,17,14,${.25 + r() * .4})` : `rgba(${125 + r() * 30 | 0},${110 + r() * 20 | 0},${92},${.12 + r() * .25})`], [gb, d ? 'rgba(20,20,20,.6)' : 'rgba(225,225,225,.4)']]) { q.fillStyle = col; q.beginPath(); q.ellipse(x + ox, y + oy, w, L / 2, Math.sin(i) * .16, 0, 7); q.fill(); } } blotch(g, W, W, r, 30, '96,104,60', .3, 50); noise(g, W, W, 18, r); reg('corteza', c, null); reg('cortezaB', b, null, { srgb: false }); }
  { const r = rng(78), W = 512, [c, g] = cv(W); g.fillStyle = '#4d5434'; g.fillRect(0, 0, W, W); blotch(g, W, W, r, 90, '30,34,18', .5, 90); blotch(g, W, W, r, 40, '122,122,86', .3, 60); noise(g, W, W, 22, r); reg('musgo', c, [2.2, 2.2]); }
  { const r = rng(79), W = 512, [c, g] = cv(W); g.fillStyle = '#5b4a38'; g.fillRect(0, 0, W, W); blotch(g, W, W, r, 60, '30,22,14', .5, 60); for (let i = 0; i < 700; i++) { const x = r() * W, y = r() * W, a = r() * 6.28, L = 8 + r() * 16, q = shade(['#8a6a45', '#6d5236', '#a58a5f', '#49392a', '#7d7a4a'][i % 5], .8 + r() * .4); for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) leaf(g, x + ox, y + oy, L, L * .25, a, q); } reg('hojarasca', c, [1.1, 1.1]); }
  leafCard('flowers', (g, r, n) => { for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * n * .36; leaf(g, n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 26, 8, r() * 6.28, G[i % 5]); } for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * n * .4, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d; g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 7, y + Math.sin(k * 1.257) * 7, 6.5, 0, 7); g.fill(); } g.fillStyle = '#e8c65a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
  leafCard('fir', (g, r, n) => { for (let i = 0; i < 260; i++) { const x = r() * n, y = n / 2; g.strokeStyle = ['#1f4a33', '#2a5c3f', '#173b28'][i % 3]; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y + (r() - .5) * 130); g.stroke(); } });
  { const [c, g] = cv(256); g.clearRect(0, 0, 256, 256); g.strokeStyle = '#e4dfd2'; g.lineWidth = 8; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } reg('net', c, [.5, .5]); }
}
