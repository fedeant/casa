// Todo lo que se puede sacar, mover o cambiar, ubicado según las fotos.
// it(id, 'Español|English', categoría, ambiente, u, v, mirada°, constructor, opciones)
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { living } from './living.js';
import { cocina } from './cocina.js';
import { bano } from './bano.js';
import { banosuite } from './suite.js';
import { suite } from './dormitorio.js';
import { chicos } from './chicos.js';
import { pasillo } from './pasillo.js';
import { deposito } from './deposito.js';
import { barbacoa } from './barbacoa.js';
const PI = Math.PI;
export const ITEMS = [];
const it = (id, n, c, r, u, v, a, f, o = {}) => ITEMS.push({ id, n, c, r, u, v, a, f, y: 0, ...o });
const M = 'muebles', O = 'objetos', P = 'plantas', F = 'fijos', V = 'vehiculos';

// ── Constructores ─────────────────────────────────────────
const legs = (k, m, w, d, h, t = .05, i = 0) => { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(m, t, h, t, x * (w / 2 - t / 2 - i), 0, z * (d / 2 - t / 2 - i)); };
function sofa(k, w, d, m, { n = 2, arm = .2, seat = .43, back = .82, armh = .6, foot = 'dark', r = .06, cush = [] } = {}) {
  k.main = m; k.box(m, w, seat - .2, d, 0, .08, 0, { r: .04 }); for (const s of [-1, 1]) k.box(m, arm, armh - .06, d, s * (w - arm) / 2, .08, 0, { r }); k.box(m, w - arm * 1.2, back - .1, .24, 0, .08, -d / 2 + .13, { r });
  const cw = (w - 2 * arm) / n; for (let i = 0; i < n; i++) { const x = -w / 2 + arm + cw * (i + .5); k.box(m, cw - .02, .17, d - .26, x, seat - .14, .1, { r: .05 }); k.box(m, cw - .04, .42, .2, x, seat + .02, -d / 2 + .3, { r: .08, rx: -.18 }); }
  legs(k, foot, w - .1, d - .1, .08, .06); cush.forEach(([x, c], i) => k.box(c, .46, .4, .15, x, seat + .03, -d / 2 + .5, { r: .06, rx: -.35, ry: (i % 2 - .5) * .4 }));
}
const pot = (m, r, h) => k => { k.lathe(m, [[0, 0], [r * .72, 0], [r, h], [r * .88, h], [r * .85, h * .9], [0, h * .88]]); k.cyl('soil', r * .84, r * .84, .02, 0, h * .87, 0); };
const potPlant = (m, r, h, leaf, w, H, n = 6) => k => { k.main = m; pot(m, r, h)(k); k.tuft(leaf, w, H, 0, h * .85, 0, n, n + r * 100 | 0); };
const potBush = (m, r, h, leaf, R, n = 40, s = .22) => k => { k.main = m; pot(m, r, h)(k); k.bush(leaf, R, R * .9, R, 0, h + R * .7, 0, n, s); };
const planter = (m, w, h, d, leaf, H, n) => k => { k.main = m; k.box(m, w, h, d); k.box('soil', w - .06, .02, d - .06, 0, h - .01, 0); for (let i = 0; i < n; i++) k.tuft(leaf, H * .9, H, -w / 2 + (i + .5) * w / n, h - .02, 0, 4, i + 3); };
const frame = (m, art, w, h, t = .035) => k => { k.main = m; k.box(m, w, h, .025, 0, 0, 0); k.plane(art, w - 2 * t, h - 2 * t, 0, h / 2, .0145); };
const ac = k => { k.main = 'whiteLac'; k.box('whiteLac', .85, .28, .2, 0, 0, .1, { r: .05 }); k.box('#c9c8c2', .74, .025, .02, 0, .03, .2); };
const logSeat = (w, c = 'log') => k => { k.main = c; for (const x of [-1, 1]) { k.cyl(c, .075, .07, .78, x * w / 2, 0, -.32, { seg: 10 }); k.cyl(c, .075, .07, .62, x * w / 2, 0, .32, { seg: 10 }); k.cyl(c, .05, .05, .75, x * w / 2, .56, -.375, { rx: PI / 2, seg: 10 }); } for (const z of [-.3, .3]) k.cyl(c, .055, .055, w, w / 2, .3, z, { rz: PI / 2, seg: 10 }); const n = Math.round(w / .13); for (let i = 0; i < n; i++) { const x = -w / 2 + .05 + (i + .5) * (w - .1) / n; k.box(c, .1, .03, .62, x, .36, 0); k.box(c, .1, .5, .03, x, .42, -.3, { rx: -.2 }); } };
const bottle = (k, m, x, y, z, h = .28) => k.lathe(m, [[0, 0], [.036, 0], [.036, h * .58], [.014, h * .75], [.014, h], [0, h]], x, y, z, { seg: 14 });
const clothes = (cols, R, seed) => k => { const r = rng(seed); k.main = cols[0]; cols.forEach((c, i) => { const g = new THREE.SphereGeometry(1, 20, 10, 0, 7, 0, PI / 2), p = g.attributes.position, a = r() * 6, b = 3 + r() * 4; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), n = 1 + .3 * Math.sin(x * b * 2 + a) * Math.cos(z * b + a); p.setXYZ(j, x * n, y * (1 + .5 * Math.sin(x * 9 + z * 7)), z * n); } g.computeVertexNormals(); k.add(c, g, (r() - .5) * R, 0, (r() - .5) * R, { s: [R * (.4 + r() * .3), .05 + r() * .05, R * (.3 + r() * .25)], ry: r() * 6 }); }); };
const palm = (H, r = .17, fr = 16, L = 2.6, seed = 1, skirt = 0) => k => { const q = rng(seed); k.cyl('palmbark', r * 1.25, r * .8, H, 0, -.15, 0, { seg: 14 }); for (let y = .3; y < H; y += .22) k.tor('palmbark', r * (1.2 - .4 * y / H), .012, 0, y, 0, { rx: PI / 2, seg: 14 }); for (let i = 0; i < fr + skirt; i++) { const dry = i >= fr, a = i * 2.4 + q(), up = dry ? -1.5 : .95 - 1.5 * (i / fr), l = L * (.85 + q() * .3) * (dry ? .7 : 1); const g = new THREE.PlaneGeometry(l, .95, 10, 2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getX(j) / l + .5, wz = p.getY(j); const ang = up - t * t * (dry ? .1 : 1.35), x = l * t * Math.cos(up - t * .8), y = l * (Math.sin(up) * t - t * t * (dry ? 0 : .55)); p.setXYZ(j, x, y - Math.abs(wz) * .55, wz); } g.computeVertexNormals(); k.add(dry ? 'drygrass' : 'frond', g, 0, H - .2, 0, { ry: a, uv: 'keep' }); } };
const tree = (H, tr, leaf, R, n, s, seed = 1, th = .1) => k => { const q = rng(seed); k.cyl('bark', th, th * .6, tr + .3, 0, -.1, 0, { seg: 9 }); for (let i = 0; i < 7; i++) { const a = i * 2.4 + q(), l = R * (.6 + q() * .3); k.rod('bark', [0, tr * (.75 + q() * .3), 0], [Math.cos(a) * l, tr + (H - tr) * (.3 + q() * .5), Math.sin(a) * l], th * .4, th * .12); } k.bush(leaf, R, (H - tr) / 2, R, 0, tr + (H - tr) / 2, 0, n, s, { seed }); };
const bench = c => k => { k.main = c; for (const x of [-.7, .7]) { k.cyl(c, .05, .05, .62, x, 0, .26, { seg: 10 }); k.cyl(c, .05, .05, .9, x, 0, -.26, { seg: 10, rx: -.08 }); k.cyl(c, .035, .035, .55, x, .58, -.27, { rx: PI / 2, seg: 8 }); } for (let i = 0; i < 7; i++) { const x = -.6 + i * .2; k.box(c, .15, .03, .5, x, .4, 0); k.box(c, .15, .46, .025, x, .46, -.28, { rx: -.12 }); } for (const z of [-.2, .2]) k.box(c, 1.4, .06, .05, 0, .34, z); };
const curtainPair = (W, h, y, m = 'linen') => k => { k.main = m; k.cyl('greyoak', .018, .018, W + .7, (W + .7) / 2, h + y, 0, { rz: PI / 2, seg: 10 }); for (const s of [-1, 1]) { k.sph('greyoak', .04, s * (W / 2 + .36), h + y, 0, { seg: 10, seg2: 8 }); k.curtain(m, .5, h, s * (W / 2 + .02), y, 0, 0, 6); } };
const toteBox = c => k => { k.main = c; k.box(c, .42, .3, .34); k.box('#cdb48a', .06, .302, .342); };

living(it);

cocina(it);

// ── Pasillo al patio ──────────────────────────────────────
pasillo(it);
it('cortina-pasillo', 'Cortinas del pasillo|Hallway curtains', M, 'hall', 8.03, 4.24, 180, curtainPair(3.35, 2.3, .03));

bano(it);

// ── Pasillo de dormitorios ────────────────────────────────

// ── Dormitorio cucheta ────────────────────────────────────
chicos(it);

// ── Dormitorio del fondo ──────────────────────────────────

// ── Dormitorio principal ──────────────────────────────────
suite(it);

// ── Baño en suite ─────────────────────────────────────────
banosuite(it);

// ── Depósito ──────────────────────────────────────────────
deposito(it);

barbacoa(it);

export { it, pot, potPlant, potBush, planter, tree, palm, bench, logSeat, clothes, legs, frame };
export const CAT = { M, O, P, F, V };
