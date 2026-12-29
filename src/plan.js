// Geometría de la casa en metros. X (u) = del frente hacia el fondo, Z (v) = del lado de la cochera hacia el patio.
// Origen: esquina del frente del lado de la cochera. Y = 0 es el piso interior. Medidas: plano IMC ALBA corregido con las fotos.
import * as THREE from 'three';
import { Kit, rooms, material, rng } from './kit.js';
import { depositoFijo } from './deposito.js';
import { buildGalpon } from './galpon.js';

export const AZ_U = 310; // rumbo (grados desde el norte) hacia el que apunta +X
export const GROUND = -.142, VEREDA = -.13, HTOP = 3.32;

// ── Ambientes ─────────────────────────────────────────────
// p: polígono · h: cielorraso · w: terminación de muros · f: piso · open: lados sin muro · cam: punto de vista [u,v,mirada°]
export const ROOMS = {
  living: { n: 'Living comedor|Living & dining', p: [[.2, .2], [4.97, .2], [4.97, 3.25], [5.76, 3.25], [5.76, 4.35], [5.76, 8.3], [.2, 8.3]], open: [3], h: 2.8, w: 'wallLiving', f: 'floor', cam: [1.1, 2.6, 60], probe: [2.9, 4.2] },
  cocina: { n: 'Cocina|Kitchen', p: [[5.12, .25], [8.14, .25], [8.14, 3.09], [5.12, 3.09]], h: 2.59, w: 'wallKitchen', f: 'floorKitchen', cam: [6.6, 2.95, 200], probe: [6.5, 1.8] },
  hall: { n: 'Pasillo al patio|Patio hallway', p: [[5.76, 3.25], [10.1, 3.25], [10.1, 4.35], [5.76, 4.35]], open: [3], h: 2.65, w: 'wallHall', f: 'floor', cam: [5.9, 3.8, 90], probe: [8, 3.8] },
  bano: { n: 'Baño|Bathroom', p: [[8.3, .2], [10.04, .2], [10.04, 3.09], [8.3, 3.09]], h: 2.76, w: 'wallTile', f: 'floorBlack', cam: [9.2, 2.85, 188], probe: [9.3, 1.9], skirt: 0 },
  distribuidor: { n: 'Pasillo de dormitorios|Bedroom hallway', p: [[10.3, 3.25], [13.5, 3.25], [13.5, 4.14], [10.3, 4.14]], h: 2.55, w: 'wallDist', f: 'floor', cam: [10.5, 3.7, 90], probe: [11.9, 3.7] },
  dormi1: { n: 'Dormitorio cucheta|Loft-bed bedroom', p: [[10.3, .2], [13.5, .2], [13.5, 3.09], [10.3, 3.09]], h: 2.55, w: 'wallKid', f: 'floor', zoc: '#4a2a20/.5', cam: [10.95, 2.8, 135], probe: [11.8, 1.6] },
  dormi2: { n: 'Dormitorio del fondo|Back bedroom', p: [[13.66, .2], [16.79, .2], [16.79, 4.14], [13.66, 4.14]], h: 2.55, w: 'wallKid', f: 'floor', cam: [14, 3.7, 125], probe: [15.2, 2.2] },
  suite: { n: 'Dormitorio principal|Main bedroom', p: [[12.24, 4.3], [16.79, 4.3], [16.79, 8.3], [12.24, 8.3]], h: 2.55, w: 'wallMaster', f: 'floorSuite', cam: [12.85, 4.95, 52], probe: [14.4, 6.2] },
  banosuite: { n: 'Baño en suite|En-suite bathroom', p: [[10.3, 4.3], [12.09, 4.3], [12.09, 8.3], [10.3, 8.3]], h: 2.53, w: 'wallBeige', f: 'floorBrown', cam: [11.75, 5.5, 330], probe: [11.3, 6.2], skirt: 0 },
  deposito: { n: 'Depósito|Storage room', p: [[10.3, 8.5], [14.7, 8.5], [14.7, 10.35], [10.3, 10.35]], h: 2.92, w: 'wallDepo', f: 'floorDepo', c: 'cieloDepo', cam: [14.35, 9.25, -88], probe: [12.7, 9.4], skirt: 0 },
  barbacoa: { n: 'Barbacoa|Barbecue house', p: [[20.665, 4.9], [25.0, 4.9], [25.72, 2.95], [26.85, 2.95], [26.85, 10.35], [24.54, 10.35], [20.665, 10.35], [20.665, 7.6]], h: u => 2.57 + (u - 20.2) * .085, w: 'revest', f: 'pisobbq', open: [1], walls: { 0: 'trim', 2: 'orange', 3: 'orange', 4: 'orange', 7: 'trim' }, cam: [21.2, 5.5, 55], probe: [23.2, 7], skirt: 0, noceil: 1 },
  banobbq: { n: 'Baño de la barbacoa|Barbecue bathroom', p: [[25.79, .65], [26.85, .65], [26.85, 2.8], [25.79, 2.8]], h: u => 2.03 + (u - 25.1) * .25, w: 'palmwall', f: 'baldosabano', cam: [26.3, 2.55, 195], probe: [26.2, 1.75], skirt: 0, noceil: 1 },
};
export const OUTDOOR = {
  frente: { n: 'Jardín del frente|Front garden', cam: [-9, 2.2, 90] }, portico: { n: 'Pórtico de entrada|Entrance porch', cam: [-3.6, 2.3, 90] },
  cochera: { n: 'Cochera|Carport', cam: [-2.2, -.7, 100] }, patio: { n: 'Patio interior|Inner patio', cam: [6.4, 5, 45] }, galpon: { n: 'Depósito de bicis|Bike store', cam: [5.0, 9.0, -86], probe: [2.4, 9.35] },
  terraza: { n: 'Terraza del fondo|Back terrace', cam: [18.4, 1.4, 25] }, fondo: { n: 'Piscina y jardín|Pool & garden', cam: [18.3, 4.2, 165] },
};
// mirada: grados dentro del plano; 0 = hacia +Z, 90 = hacia +X (fondo), -90 = hacia la calle, 180 = hacia la cochera

// ambientes con luz propia: los cerrados y el depósito de bicis
export const PROBES = { ...ROOMS, galpon: OUTDOOR.galpon };
export function roomAt(u, v) { for (const [id, r] of Object.entries(ROOMS)) if (inside(r.p, u, v)) return id; return ''; }
function inside(p, x, y) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }
export const zoneAt = (u, v) => roomAt(u, v) || (u < -1.4 ? 'frente' : u < 0 && v > .7 && v < 3.8 ? 'portico' : u < 10 && v < 0 ? 'cochera' : u > 5.9 && u < 10.2 && v > 4.4 ? 'patio' : u > .2 && u < 4.5 && v > 8.5 ? 'galpon' : u > 17 && v > 2.7 ? 'terraza' : u > 9 ? 'fondo' : 'frente');

// ── Aberturas ─────────────────────────────────────────────
// ax: el muro corre a lo largo de u o v · at: eje del muro · a: inicio y fin · y: alturas · out: lado exterior (local z)
export const OPENINGS = [
  { id: 'puerta-principal', n: 'Puerta principal|Front door', t: 'front', ax: 'v', at: .1, a: [1.26, 3.38], y: [0, 2.25], out: 1, room: 'living' },
  { id: 'ventanal-frente', n: 'Ventanal en arco|Arched picture window', t: 'arch', ax: 'v', at: .1, a: [4.70, 7.77], y: [.52, 1.92, 2.14], out: 1 },
  { id: 'ventana-comedor', n: 'Ventana del comedor|Dining window', t: 'win', ax: 'u', at: .1, a: [1.49, 4.44], y: [.4, 2.1], out: -1, bars: 1, side: 'black' },
  { id: 'ventanita-cocina', n: 'Ventanita de la cocina|Small kitchen window', t: 'pvc', ax: 'u', at: .1, a: [5.14, 5.735], room: 'cocina', y: [1, 1.5], out: -1, panes: 1 },
  { id: 'ventana-cocina', n: 'Ventana apaisada de la cocina|Kitchen strip window', t: 'pvc', ax: 'u', at: .1, a: [6.04, 8.11], room: 'cocina', y: [1, 1.5], out: -1, panes: 2 },
  { id: 'ventana-bano', n: 'Ventana del baño|Bathroom window', t: 'win', ax: 'u', at: .1, a: [8.895, 9.8], y: [1.47, 2.125], out: -1, bars: 1, frost: 2, room: 'bano' },
  { id: 'ventana-dormi1', n: 'Ventana del dormitorio cucheta|Loft bedroom window', t: 'win', ax: 'u', at: .1, a: [11.19, 13.19], y: [1, 2.1], out: -1, bars: 1, shutter: 1 },
  { id: 'ventana-dormi2', n: 'Ventana del dormitorio del fondo|Back bedroom window', t: 'win', ax: 'v', at: 16.89, a: [1.07, 3.27], y: [.78, 2.2], out: -1, bars: 1, shutter: 1 },
  { id: 'ventana-suite', n: 'Ventana del dormitorio principal|Main bedroom window', t: 'win', ax: 'v', at: 16.89, a: [5.19, 7.39], y: [.79, 2.15], out: -1, bars: 1, shutter: 1, room: 'suite', paso: .16 },
  { id: 'corrediza-living', n: 'Corrediza living–patio|Living–patio sliding door', t: 'slide', ax: 'v', at: 5.855, a: [5.24, 7.64], y: [0, 2.1], out: -1, bars: 1 },
  { id: 'corrediza-pasillo', n: 'Corrediza pasillo–patio|Hallway–patio sliding door', t: 'slide', ax: 'u', at: 4.45, a: [6.36, 9.7], y: [0, 2.1], out: 1, bars: 1 },
  { id: 'ventana-suitebano', n: 'Ventana del baño en suite|En-suite window', t: 'win', ax: 'v', at: 10.2, a: [7.035, 7.92], y: [1.455, 2.12], out: 1, bars: 1, frost: 3, room: 'banosuite' },
  { id: 'puerta-pasillo', n: 'Puerta entre pasillos|Hallway door', t: 'door', ax: 'v', at: 10.2, a: [3.37, 4.07], y: [0, 2.05], hinge: 1, dir: -1, room: 'distribuidor', open: 1 },
  { id: 'paso-cocina', n: 'Paso a la cocina|Kitchen opening', t: 'gap', ax: 'u', at: 3.17, a: [5.79, 7.37], y: [0, 2.1] },
  { id: 'pasaplatos', n: 'Pasaplatos|Serving hatch', t: 'gap', ax: 'v', at: 5.045, a: [.875, 2.645], y: [1.1, 2.11] },
  { id: 'puerta-bano', n: 'Puerta del baño|Bathroom door', t: 'door', ax: 'u', at: 3.17, a: [8.945, 9.705], y: [0, 2.1], hinge: 1, dir: -1, room: 'bano' },
  { id: 'puerta-dormi1', n: 'Puerta del dormitorio cucheta|Loft bedroom door', t: 'door', ax: 'u', at: 3.17, a: [10.5, 11.22], y: [0, 2.05], hinge: -1, dir: -1, room: 'dormi1', open: 1, calcos: (k, x) => [[.5, 1.44], [.64, 1.45], [.34, 1.34], [.53, 1.33], [.7, 1.31], [.39, 1.23], [.54, 1.23], [.42, 1.09], [.55, 1.14], [.64, 1.05], [.76, 1.12]].forEach(([f, y], i) => k.cyl(['#2f3f66/.5', '#4c6f9c/.5', '#35395a/.5', '#23305a/.5', '#6d3526/.5', '#7a5334/.5'][i % 6], .02, .02, .001, x(f), y, .0185, { rx: Math.PI / 2, s: [1, 1, i % 3 ? 1 : .8] })) },
  { id: 'puerta-dormi2', n: 'Puerta del dormitorio del fondo|Back bedroom door', t: 'door', ax: 'v', at: 13.58, a: [3.33, 4.05], y: [0, 2.05], hinge: 1, dir: -1, room: 'dormi2', open: 1, calcos: (k, x) => { k.box('#e4c21c/.5', .12, .075, .001, x(.5), 1.52, .018); k.box('#17171a/.5', .1, .02, .0015, x(.5), 1.55, .018); k.box('#17171a/.5', .08, .008, .0015, x(.5), 1.532, .018); k.cyl('#8c1f24/.5', .026, .026, .001, x(.5), 1.46, .0185, { rx: Math.PI / 2 }); k.plane('jugador', .19, .247, x(.5), 1.4, -.0188, { ry: Math.PI }); } },
  { id: 'puerta-suite', n: 'Puerta del dormitorio principal|Main bedroom door', t: 'door', ax: 'u', at: 4.22, a: [12.375, 13.08], y: [0, 2.07], hinge: -1, dir: 1, room: 'suite', open: 1 },
  { id: 'puerta-suitebano', n: 'Puerta del baño en suite|En-suite door', t: 'door', ax: 'v', at: 12.165, a: [5.21, 5.96], y: [0, 2.1], hinge: -1, dir: 1, room: 'banosuite', open: 1 },
  { id: 'puerta-deposito', n: 'Puerta del depósito|Storage door', t: 'metal', ax: 'v', at: 14.78, a: [8.62, 9.36], y: [0, 2.1], hinge: -1, dir: 1, room: 'deposito' },
  { id: 'ventana-deposito', n: 'Ventanita del depósito|Storage window', t: 'win', ax: 'v', at: 14.78, a: [9.57, 10.18], y: [1.18, 1.8], out: -1, bars: 1, side: 'black', frost: 3 },
  { id: 'corrediza-barbacoa', n: 'Corrediza barbacoa–terraza|Barbecue–terrace sliding door', t: 'slide', ax: 'v', at: 20.56, a: [4.92, 7.48], y: [0, 2.16], out: 1, panes: 3 },
  { id: 'ventanal-barbacoa', n: 'Ventanal barbacoa–piscina|Barbecue–pool glass wall', t: 'slide', ax: 'u', at: 4.82, a: [20.75, 24.88], y: [0, 2.12], out: -1, panes: 3, paso1: [23.5, 24.88] },
  { id: 'ojo-buey', n: 'Ojo de buey|Porthole window', t: 'port', ax: 'v', at: 20.56, a: [8.66, 9.26], y: [1.44, 2.04], out: 1 },
  { id: 'banda-ventanal', n: 'Vidrio en cuña sobre el ventanal|Wedge glass over the glass wall', t: 'cuna', ax: 'u', at: 4.82, a: [21.05, 24.9], y: [2.34, 2.72], top: u => bbqTop(u) - .06, out: -1 },
  { id: 'puerta-banobbq', n: 'Puerta del baño de la barbacoa|Barbecue bathroom door', t: 'door', ax: 'u', at: 2.875, a: [26.0, 26.838], y: [0, 2.12], hinge: 1, dir: 1, room: 'barbacoa', open: 1 },
  { id: 'ventana-banobbq', n: 'Ventanita del baño de la barbacoa|Barbecue bathroom window', t: 'pvc', ax: 'u', at: .575, a: [26.02, 26.62], y: [1.68, 2.1], out: -1, panes: 2, room: 'banobbq' },
  { id: 'puerta-galpon-frente', n: 'Puerta del depósito de bicis, al frente|Bike store door, front', t: 'chapa', ax: 'v', at: .3, a: [8.565, 9.465], y: [-.115, 1.99], hinge: 1, dir: 1, room: 'galpon', ext: 1, open: 1 },
  { id: 'puerta-galpon-patio', n: 'Puerta del depósito de bicis, al patio|Bike store door, patio', t: 'tabla', ax: 'v', at: 4.42, a: [8.565, 9.465], y: [-.105, 2.06], hinge: 1, dir: -1, room: 'galpon', ext: 1, open: 1 },
];

// ── Muros ─────────────────────────────────────────────────
const bbqTop = u => 2.4 + (u - 20.2) * .085, wcTop = u => 1.99 + (u - 25.1) * .25;
export const WALLS = [
  { id: 'muro-frente', n: 'Muro del frente|Front wall', ax: 'v', at: .1, a: [0, 8.5], t: .2 }, { id: 'muro-cochera', n: 'Muro lateral a la cochera|Carport-side wall', ax: 'u', at: .1, a: [0, 16.99], t: .2 },
  { id: 'muro-fondo', n: 'Muro del fondo|Back wall', ax: 'v', at: 16.89, a: [0, 8.5], t: .2 }, { id: 'muro-ne-fondo', n: 'Muro lateral trasero|Rear side wall', ax: 'u', at: 8.4, a: [10.1, 16.99], t: .2 },
  { id: 'muro-estufa', n: 'Muro de la estufa|Fireplace wall', ax: 'u', at: 8.4, a: [0, 5.95], t: .2 }, { id: 'muro-living-patio', n: 'Muro living–patio|Living–patio wall', ax: 'v', at: 5.855, a: [4.35, 8.5], t: .19 },
  { id: 'muro-pasillo-patio', n: 'Muro pasillo–patio|Hallway–patio wall', ax: 'u', at: 4.45, a: [5.76, 10.3], t: .2 }, { id: 'muro-suite-patio', n: 'Muro dormitorios–patio|Bedrooms–patio wall', ax: 'v', at: 10.2, a: [.1, 8.5], t: .2 },
  { id: 'tabique-cocina-comedor', n: 'Muro cocina–comedor|Kitchen–dining wall', ax: 'v', at: 5.045, a: [.1, 3.25], t: .15, in: 1 }, { id: 'forro-cocina', n: 'Muro de la cocina a la cochera|Kitchen–carport wall', ax: 'u', at: .225, a: [4.97, 8.14], t: .05, in: 1 }, { id: 'tabique-cocina-pasillo', n: 'Muro cocina–pasillo|Kitchen–hallway wall', ax: 'u', at: 3.17, a: [4.97, 13.66], t: .16, in: 1 },
  { id: 'tabique-cocina-bano', n: 'Muro cocina–baño|Kitchen–bathroom wall', ax: 'v', at: 8.215, a: [.1, 3.2], t: .15, in: 1 }, { id: 'tabique-dormis', n: 'Muro entre dormitorios|Wall between bedrooms', ax: 'v', at: 13.58, a: [.1, 4.22], t: .16, in: 1 },
  { id: 'tabique-suite', n: 'Muro del dormitorio principal|Main bedroom wall', ax: 'u', at: 4.22, a: [10.2, 16.89], t: .16, in: 1 }, { id: 'tabique-suitebano', n: 'Muro del baño en suite|En-suite wall', ax: 'v', at: 12.165, a: [4.22, 8.4], t: .15, in: 1 },
  { id: 'muro-deposito', n: 'Muro del depósito|Storage wall', ax: 'v', at: 14.78, a: [8.5, 10.42], t: .16 }, { id: 'muro-deposito-patio', n: 'Muro depósito–patio|Storage–patio wall', ax: 'v', at: 10.2, a: [8.5, 10.42], t: .2 },
  { id: 'bbq-frente', n: 'Muro de la barbacoa a la terraza|Barbecue terrace wall', ax: 'v', at: 20.56, a: [7.52, 10.42], t: .2, top: 2.47, m: 'stuccobbq' }, { id: 'bbq-frente-corrediza', n: 'Marco de la corrediza de la barbacoa|Barbecue sliding door surround', ax: 'v', at: 20.56, a: [4.75, 7.52], t: .2, top: 2.47, m: 'trim' }, { id: 'bbq-piscina', n: 'Pórtico vidriado de la barbacoa|Barbecue glazed frame', ax: 'u', at: 4.82, a: [20.45, 25.02], t: .16, topf: bbqTop, m: 'trim' },
  { id: 'bbq-lateral', n: 'Muro lateral de la barbacoa|Barbecue side wall', ax: 'u', at: 10.42, a: [20.47, 27], t: .14, topf: u => bbqTop(u) + .15, m: 'bricktz' },
  { id: 'bbq-fondo', n: 'Muro de la parrilla|Grill wall', ax: 'v', at: 26.93, a: [2.8, 10.42], t: .16, top: 3.1, m: 'brickwc' }, { id: 'wc-fondo', n: 'Muro del fondo del baño exterior|Outdoor bathroom back wall', ax: 'v', at: 26.93, a: [.5, 2.8], t: .16, top: 2.42, m: 'brickwc' }, { id: 'wc-frente', n: 'Muro del baño exterior|Outdoor bathroom wall', ax: 'v', at: 25.715, a: [.5, 2.95], t: .15, top: 2.12, m: 'brickwc' },
  { id: 'wc-lateral', n: 'Muro lateral del baño exterior|Outdoor bathroom side wall', ax: 'u', at: .575, a: [25.64, 26.9], t: .15, topf: wcTop, m: 'brickwc' }, { id: 'wc-bbq', n: 'Muro baño–barbacoa|Bathroom–barbecue wall', ax: 'u', at: 2.875, a: [25.64, 26.9], t: .15, topf: bbqTop, m: 'brickwco' },
];

function holePath(o, f = x => x, inset = 0) {
  let [a, b] = o.a.map(f); if (a > b) [a, b] = [b, a]; const y0 = Math.max(.002, o.y[0]); const p = new THREE.Path();
  if (o.t === 'port') { p.absarc((a + b) / 2, (o.y[0] + o.y[1]) / 2, (b - a) / 2, 0, Math.PI * 2, true); return p; }
  if (o.t === 'cuna') { const [c, d] = o.a; p.moveTo(f(c), y0); p.lineTo(f(d), y0); p.lineTo(f(d), o.top(d)); p.lineTo(f(c), o.top(c)); p.closePath(); return p; }
  a += inset; b -= inset; p.moveTo(a, y0); p.lineTo(b, y0); p.lineTo(b, o.y[1]);
  if (o.y[2]) for (let i = 1; i < 20; i++) { const k = i / 20; p.lineTo(b + (a - b) * k, o.y[1] + (o.y[2] - o.y[1]) * (1 - Math.pow(2 * k - 1, 2))); }
  p.lineTo(a, o.y[1]); p.closePath(); return p;
}
const match = (o, ax, at, a0, a1) => o.ax === ax && Math.abs(o.at - at) < .22 && Math.min(o.a[1], a1) - Math.max(o.a[0], a0) > .05;
export function solid(k, mat, w) {
  const L = w.a[1] - w.a[0], y0 = w.y0 ?? -.3, top = w.top ?? HTOP, T = w.topf || (() => top), s = new THREE.Shape();
  s.moveTo(w.a[0], y0); s.lineTo(w.a[1], y0); s.lineTo(w.a[1], T(w.a[1])); s.lineTo(w.a[0], T(w.a[0])); s.closePath();
  for (const o of w.holes || OPENINGS.filter(o => match(o, w.ax, w.at, ...w.a))) s.holes.push(holePath(o));
  const g = new THREE.ExtrudeGeometry(s, { depth: w.t, bevelEnabled: false, curveSegments: 24 });
  if (w.uv0) { /* textura anclada al inicio del muro */ const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) - w.a[0]); p.setY(i, p.getY(i) - y0); } }
  const dx = w.uv0 ? w.a[0] : 0, dy = w.uv0 ? y0 : 0;
  if (w.ax === 'u') k.add(mat, g, dx, dy, w.at - w.t / 2); else k.add(mat, g, w.at + w.t / 2, dy, dx, { ry: -Math.PI / 2 });
}

export const colliders = []; // [u0,v0,u1,v1]
function addCollider(w) {
  const cuts = OPENINGS.filter(o => match(o, w.ax, w.at, ...w.a) && o.y[0] < .05).map(o => o.a).sort((a, b) => a[0] - b[0]); let s = w.a[0];
  const push = (a, b) => { if (b - a < .02) return; colliders.push(w.ax === 'u' ? [a, w.at - w.t / 2, b, w.at + w.t / 2] : [w.at - w.t / 2, a, w.at + w.t / 2, b]); };
  for (const [a, b] of cuts) { push(s, a); s = b; } push(s, w.a[1]);
}

// Pasillo al baño de la barbacoa: el vidriado va en diagonal, de (25,00; 4,88) a (25,72; 2,95). x corre hacia el baño y z hacia adentro.
export const DG = { d: [.3495, -.9369], L: 2.06, ry: Math.atan2(.9369, .3495) };
function corredorDiagonal(addEl) {
  const L = DG.L, B = [.16, L - .1], top = x => bbqTop(25 + DG.d[0] * x) + .15, put = fn => { const g = new THREE.Group(); for (const [room, z] of [['', -.16], ['barbacoa', -.08]]) { const k = new Kit(room); k.at(25, 0, 4.88, DG.ry, q => fn(q, z, room)); g.add(k.build()); } return g; };
  addEl('estructura', 'bbq-corredor', 'Cierre del corredor|Corridor enclosure', put((k, z) => { const s = new THREE.Shape([[-.02, -.3], [L + .06, -.3], [L + .06, top(L)], [-.02, top(0)]].map(p => new THREE.Vector2(...p))); for (const [a, b] of [[.1, 2.12], [2.34, 2.52]]) s.holes.push(new THREE.Path([[B[0], a], [B[1], a], [B[1], b], [B[0], b]].map(p => new THREE.Vector2(...p)))); k.add('trim', new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false }), 0, 0, z); }));
  const W = B[1] - B[0], c = (B[0] + B[1]) / 2, vid = (id, n, y0, y1, m, t) => addEl('estructura', id, n, put((k, z, room) => { const H = y1 - y0; for (const y of [y0, y1 - t]) k.box(m, W, t, .035, c, y, z + .04 + (room ? -.022 : .022)); for (const x of [B[0] + t / 2, B[1] - t / 2]) k.box(m, t, H, .035, x, y0, z + .04 + (room ? -.022 : .022)); if (room) k.box('glass', W - t, H - t, .006, c, y0 + t / 2, -.08); }));
  vid('vidrio-corredor', 'Vidrio fijo del corredor|Corridor fixed glass', .1, 2.12, 'black', .045); vid('banda-corredor', 'Vidrio alto del corredor|Corridor high glass', 2.34, 2.52, 'trim', .02);
}
function interiorBarbacoa(addEl) {
  { const k = new Kit('barbacoa'); k.box('orange', .14, bbqTop(26.8) + .02, .35, 26.81, 0, 4.7); addEl('estructura', 'pilastra-barbacoa', 'Pilastra de ladrillo del horno|Oven brick pilaster', k.build()); } // sobresale 11 cm; en ella apoyan el caño y el cuadro
  { const k = new Kit('barbacoa'), H = bbqTop(24.54) + .16, m = '#1b1b1d/.5/.4'; k.box(m, .145, H, .012, 24.54, 0, 10.336); for (const x of [-.066, .066]) k.box(m, .013, H, .06, 24.54 + x, 0, 10.31); for (let y = .18; y < H; y += .42) for (const x of [-.035, .035]) k.cyl('#0f0f10/.5/.4', .012, .012, .01, 24.54 + x, y, 10.328, { rx: -Math.PI / 2, seg: 6 }); addEl('estructura', 'columna-hierro', 'Columna de hierro de la barbacoa|Barbecue iron column', k.build()); }
  // baño: arriba del azulejo, pintura verde muy oscura; techo de terciado sobre tirantes
  { const k = new Kit('banobbq'), g = 'verdebano', y = 1.92, H = u => wcTop(u) + .04, a = 25.79, b = 26.85, P = (pts, ax, at, s) => { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); k.add(g, new THREE.ExtrudeGeometry(sh, { depth: .004, bevelEnabled: false }), ax === 'u' ? 0 : at + (s > 0 ? .004 : 0), 0, ax === 'u' ? at : 0, ax === 'u' ? {} : { ry: -Math.PI / 2 }); };
    P([[a, y], [26.02, y], [26.02, 2.1], [26.62, 2.1], [26.62, y], [b, y], [b, H(b)], [a, H(a)]], 'u', .656); P([[a, y], [25.99, y], [25.99, 2.12], [b, 2.12], [b, H(b)], [a, H(a)]], 'u', 2.79);
    P([[.65, y], [2.8, y], [2.8, H(a)], [.65, H(a)]], 'v', 25.796, 1); P([[.65, y], [2.8, y], [2.8, H(b)], [.65, H(b)]], 'v', 26.84, 1);
    const q = new THREE.PlaneGeometry(1.1, 2.15), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getY(i) + 1.075) / 1.8, (p.getX(i) + .55) / .9); k.add('terciado', q, 26.32, wcTop(26.32) + .025, 1.725, { rx: Math.PI / 2, uv: 'keep' });
    { const G = k.parts.get('terciado')[0], pp = G.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, wcTop(pp.getX(i)) + .025); G.computeVertexNormals(); }
    for (const v of [.72, 1.36, 2.0, 2.62]) { const s = new THREE.Shape([[a, wcTop(a) - .215], [b, wcTop(b) - .1], [b, wcTop(b) + .07], [a, wcTop(a) + .07]].map(p => new THREE.Vector2(...p))); k.add('tirantebano', new THREE.ExtrudeGeometry(s, { depth: .076, bevelEnabled: false }), 0, 0, v - .038); }
    addEl('estructura', 'cielorraso-banobbq', 'Cielorraso y pintura del baño de la barbacoa|Barbecue bathroom ceiling & paint', k.build()); }
}

function skin(k, id, R) { // terminaciones interiores de cada ambiente
  const P = R.p, n = P.length, H = typeof R.h === 'function' ? R.h : () => R.h; let area = 0; for (let i = 0; i < n; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % n]; area += a * d - c * b; }
  for (let i = 0; i < n; i++) {
    if (R.open?.includes(i)) continue; let A = P[i], B = P[(i + 1) % n]; const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    // el interior queda a la izquierda si el área es positiva: normal interior = (-dz, dx)
    if (area < 0) [A, B] = [B, A]; const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], nn = [-d[1], d[0]], ax = Math.abs(d[0]) > .5 ? 'u' : 'v', at = ax === 'u' ? A[1] : A[0], o0 = ax === 'u' ? A[0] : A[1], sg = ax === 'u' ? d[0] : d[1];
    const lo = Math.min(o0, o0 + sg * L), hi = lo + L, s = new THREE.Shape(); const hA = H(A[0]), hB = H(B[0]); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, hB); s.lineTo(0, hA); s.closePath();
    const ops = OPENINGS.filter(o => match(o, ax, at, lo, hi)); for (const o of ops) s.holes.push(holePath({ ...o, a: [Math.max(o.a[0], lo + .003), Math.min(o.a[1], hi - .003)] }, x => (x - o0) * sg));
    const g = new THREE.ShapeGeometry(s, 24).toNonIndexed(), p = g.attributes.position, N = g.attributes.normal;
    for (let q = 0; q < p.count; q++) { const a = p.getX(q); p.setXYZ(q, A[0] + d[0] * a + nn[0] * .006, p.getY(q), A[1] + d[1] * a + nn[1] * .006); N.setXYZ(q, nn[0], 0, nn[1]); }
    k.add(R.walls?.[i] || R.w, g);
    if (R.skirt !== 0) { const cuts = ops.filter(o => o.y[0] < .05).map(o => o.a.map(x => (x - o0) * sg).sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]); let c = 0; for (const [a, b] of [...cuts, [L, L]]) { if (a - c > .03) { const m = (a + c) / 2, w = a - c; k.box(R.zoc || 'trim', ax === 'u' ? w : .014, .08, ax === 'u' ? .014 : w, A[0] + d[0] * m + nn[0] * .012, 0, A[1] + d[1] * m + nn[1] * .012); } c = b; } }
  }
  const s = new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, -b))), g = new THREE.ShapeGeometry(s); k.add(R.f, g, 0, .002, 0, { rx: -Math.PI / 2 });
  if (!R.noceil) { const c = new THREE.ShapeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b)))); k.add(R.c || 'ceiling', c, 0, R.h, 0, { rx: Math.PI / 2 }); }
}

export function buildStructure(addEl) {
  for (const w of WALLS) { const k = new Kit(w.in ? 'hall' : ''); solid(k, w.in ? 'core' : w.m || 'stucco', { ...w, top: w.top ?? (w.in ? 2.9 : HTOP) }); addCollider(w); addEl('estructura', w.id, w.n, k.build(), w.at); }
  for (const [id, R] of Object.entries(ROOMS)) { const k = new Kit(id); skin(k, id, R); addEl('estructura', 'piel-' + id, R.n.split('|').map((x, i) => (i ? 'Finishes · ' : 'Terminaciones · ') + x).join('|'), k.build()); }
  // Pórtico de piedra
  { const k = new Kit(''), arch = [{ a: [1.49, 3.09], y: [0, 2.0, 2.27] }], in2 = [{ a: [1.55, 3.03], y: [0, 1.97, 2.23] }], sd = [{ a: [-1.0, -.035], y: [0, 1.95, 2.215] }];
    solid(k, 'facade', { ax: 'v', at: -1.3, a: [.77, 3.79], t: .2, y0: -.15, top: 2.83, holes: arch, uv0: 1 }); solid(k, 'stucco', { ax: 'v', at: -1.15, a: [.952, 3.608], t: .1, y0: -.15, top: 2.6, holes: in2 });
    for (const v of [.86, 3.7]) { solid(k, 'stucco', { ax: 'u', at: v, a: [-1.2, 0], t: .18, y0: -.15, top: 2.83, holes: sd }); solid(k, 'stucco', { ax: 'u', at: v < 2 ? 1 : 3.56, a: [-1.1, 0], t: .1, y0: -.15, top: 2.6, holes: sd });
    // cara de piedra del costado, sacada de la foto: 1,40 × 2,98, con el arco recortado y un borde de revoque a la vista
    const s = new THREE.Shape(); [[-1.4, -.15], [-1.4, 2.83], [0, 2.83]].forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); s.lineTo(0, 1.97); for (let i = 0; i <= 24; i++) { const q = i / 24; s.lineTo(-.005 - 1.025 * q, 1.97 + .275 * (1 - (2 * q - 1) ** 2)); } s.lineTo(-1.03, -.15); s.closePath();
    const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { uv.setXY(i, -p.getX(i) / 1.4, (p.getY(i) + .15) / 2.98); if (v < 2) p.setX(i, -p.getX(i)); }
    if (v < 2) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } g.computeVertexNormals(); k.add('porticolado', g, 0, 0, v < 2 ? .765 : 3.795, { uv: 'keep', ry: v < 2 ? Math.PI : 0 }); }
    k.box('stucco', 1.35, .15, 2.9, -.68, 2.45, 2.28); k.box('#8f9089/.95', 1.2, .04, 2.64, -.6, 2.78, 2.28); { const e = { depth: .195, bevelEnabled: false }; k.add('stucco', new THREE.ExtrudeGeometry(holeRing(1.6, -.2, 2.0, 2.27, .035), e), -1.2, 0, 2.29, { ry: -Math.PI / 2 }); } k.box('vereda', 1.38, .155, 3.024, -.69, -.145, 2.28); k.box('#2a2119/.7', .24, .06, .24, -.6, 2.39, 2.28); k.box('bulb', .18, .03, .18, -.6, 2.375, 2.28);
    addEl('estructura', 'portico', 'Pórtico de piedra|Stone porch', k.build()); colliders.push([-1.4, .77, -1.1, 1.52], [-1.4, 3.06, -1.1, 3.79], [-1.1, .77, -.98, 1.05], [-1.1, 3.5, -.98, 3.79]); }
  // Losa, azotea y cornisa
  { const k = new Kit(''); for (const [a, b, c, d] of [[0, 0, 5.95, 8.5], [5.95, 0, 10.1, 4.55], [10.1, 0, 16.99, 8.5]]) k.box('#cfccc6/.95', b === 9 ? 0 : c - a - .3, .16, d - b - .3, (a + c) / 2, 2.84, (b + d) / 2);
    k.box('#cfccc6/.95', .36, .16, 4.2, 5.95, 2.84, 2.2); k.box('#cfccc6/.95', .36, .16, 4.2, 10.1, 2.84, 2.2);
    const C = [[0, 0], [16.99, 0], [16.99, 8.5], [10.1, 8.5], [10.1, 4.55], [5.95, 4.55], [5.95, 8.5], [0, 8.5]]; C.forEach((A, i) => { const B = C[(i + 1) % 8], L = Math.hypot(B[0] - A[0], B[1] - A[1]), h = A[1] === B[1]; for (const [t, y, H] of [[.42, 3.2, .135], [.3, 3.08, .12]]) k.box('stuccoDark', h ? L + t : t, H, h ? t : L + t, (A[0] + B[0]) / 2, y, (A[1] + B[1]) / 2); });
    for (const [t, y, H] of [[.42, 3.2, .135], [.3, 3.08, .12]]) k.box('stuccoDark', t, H, 1.72, 10.1, y, 9.56);
    { const q = new THREE.Shape([[17.0, 2.62], [17.62, 2.68], [17.62, 2.75], [17.0, 2.78]].map(p => new THREE.Vector2(...p))); k.add('stucco', new THREE.ExtrudeGeometry(q, { depth: .16, bevelEnabled: false }), 0, 0, .3); }
    addEl('estructura', 'azotea', 'Losa y cornisa|Roof slab & cornice', k.build()); }
  { const k = new Kit(''); k.box('stucco', 1.5, 2, .8, 2.97, 2.84, 8.06); k.box('black', .9, .18, .82, 2.97, 4.45, 8.06); k.box('black', 1.52, .18, .4, 2.97, 4.45, 8.06); addEl('estructura', 'chimenea', 'Chimenea|Chimney', k.build()); }
  { const k = new Kit(''); k.box('#cfccc6/.95', 4.5, .12, 1.88, 12.44, 2.93, 9.45); for (const [t, y, H] of [[.42, 3.2, .135], [.3, 3.08, .12]]) k.box('stuccoDark', t, H, 1.9, 14.78, y, 9.45); addEl('estructura', 'techo-deposito', 'Techo del depósito|Storage roof', k.build()); }
  { const k = new Kit(''), m = 'iron', L = .7, u0 = 14.88, v = 8.6, y0 = -.05, H = 2.08; for (const u of [0, L]) k.box(m, .03, H, .03, u0 + u, y0, v); for (const y of [0, .62, 1.36, H - .03]) k.box(m, L, .03, .012, u0 + L / 2, y0 + y, v); for (let i = 1; i < 6; i++) k.box(m, .013, H - .04, .013, u0 + i * L / 6, y0 + .02, v); k.box('#6d6a66/.5/.5', .07, .13, .035, u0 + L - .05, y0 + 1.31, v); k.box('#6d6a66/.5/.5', .07, .13, .035, u0 + L - .05, y0 + .57, v); addEl('estructura', 'reja-deposito', 'Reja de la puerta del depósito|Storage door gate', k.build()); }
  { const k = new Kit('deposito'); depositoFijo(k); addEl('estructura', 'instalacion-deposito', 'Cables, sensor y llave del depósito|Storage wiring, sensor & switch', k.build()); }
  // Estufa a leña
  { const k = new Kit('living'), M = 'wallLiving', B = [2.5, 3.38], Y = [.13, .74, .93], A = { t: 'arch', a: B, y: Y }, D = d => ({ depth: d, bevelEnabled: false, curveSegments: 20 }), rect = (a, b, y0, y1) => { const s = new THREE.Shape(); s.moveTo(a, y0); s.lineTo(b, y0); s.lineTo(b, y1); s.lineTo(a, y1); s.closePath(); return s; };
    k.box(M, 1.7, 1.55, .61, 2.93, 1.25, 7.995); const s = rect(2.18, 3.79, .1, 1.205); s.holes.push(holePath(A)); k.add(M, new THREE.ExtrudeGeometry(s, D(.73)), 0, 0, 7.57); k.box('trim', 1.63, .07, .9, 2.985, 0, 7.86); k.box('bricklight', 1.62, .06, .88, 2.985, .07, 7.855, { r: .006 });
    const b = new THREE.Shape(archPts(B[1] - B[0] + .22, .13, Y[1] + .03, Y[2] + .11).map(([x, y]) => new THREE.Vector2(x + 2.94, y))); b.holes.push(holePath(A)); k.add('bricklight', new THREE.ExtrudeGeometry(b, D(.03)), 0, 0, 7.545);
    const h = new THREE.Shape(archPts(B[1] - B[0] + .02, .12, Y[1], Y[2] + .012).map(([x, y]) => new THREE.Vector2(x + 2.94, y))); h.holes.push(holePath({ t: 'arch', a: [B[0] + .01, B[1] - .01], y: [Y[0], Y[1], Y[2] - .01] })); k.add('soot', new THREE.ExtrudeGeometry(h, D(.68)), 0, 0, 7.58); k.box('soot', 1.0, .95, .03, 2.94, .1, 8.24); k.box('soot', .9, .012, .66, 2.94, .125, 7.92);
    for (const x of [-.14, .06, .2]) k.cyl('bark', .045, .05, .5, 3.02 + x, .15 + (x > .1 ? .08 : 0), 7.95 + x * .3, { rz: Math.PI / 2 - .12 }); for (const x of [2.72, 3.16]) k.box('iron', .02, .1, .34, x, .135, 7.9);
    k.box('greyoak', 1.61, .05, .3, 2.915, 1.205, 7.66, { r: .008 }); addEl('estructura', 'estufa', 'Estufa a leña|Wood fireplace', k.build()); colliders.push([2.16, 7.42, 3.8, 8.3]); }
  { const k = new Kit('distribuidor'); for (const [a, b, c, d] of [[10.1, 10.3, 3.37, 4.07], [10.5, 11.22, 3.09, 3.25], [13.5, 13.66, 3.33, 4.05], [12.375, 13.08, 4.14, 4.3]]) k.box('floor', b - a, .012, d - c, (a + b) / 2, -.008, (c + d) / 2); addEl('estructura', 'pasos-dormitorios', 'Piso de los pasos de puerta|Doorway floor', k.build()); }
  { const k = new Kit('cocina'); k.box('dark', 1.58, .012, .16, 6.58, 0, 3.17); addEl('estructura', 'umbral-cocina', 'Umbral de madera de la cocina|Kitchen wooden threshold', k.build()); }
  { const k = new Kit('barbacoa'); k.box('#aaa39a/.75', .838, .012, .156, 26.419, 0, 2.875); addEl('estructura', 'umbral-bano-bbq', 'Umbral del baño de la barbacoa|Barbecue bathroom threshold', k.build()); }
  { const k = new Kit('hall'); k.box('wallHall', .05, .2, 1.1, 5.785, 2.645, 3.8); k.box('wallHall', .02, 2.8, .02, 5.768, 0, 4.352); addEl('estructura', 'dintel-pasillo', 'Dintel del pasillo|Hallway lintel', k.build()); }
  // Techo de la barbacoa
  { const k = new Kit('barbacoa'), an = Math.atan(.085), yy = u => 2.42 + (u - 20.2) * .085; const slab = (K, m, u0, u1, v0, v1, t = .03, up = .14, dy = 0) => K.box(m, (u1 - u0) / Math.cos(an), t, v1 - v0, (u0 + u1) / 2, yy((u0 + u1) / 2) + up + dy, (v0 + v1) / 2, { rz: an });
    // paño con el contorno que sea, inclinado como el techo
    const losa = (K, m, P, t, up) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, -b))), { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + yy(p.getX(i)) + up); g.computeVertexNormals(); K.add(m, g); };
    slab(k, 'tablatecho', 20.5, 24.45, 4.75, 10.4); for (const [m, q] of [['mediasombra', .15], ['redsombra', .162]]) { losa(k, m, [[24.45, 4.75], [24.95, 4.75], [25.6, 2.95], [27, 2.95], [27, 10.4], [24.45, 10.4]], .002, q); }
    for (let i = 0; i < 7; i++) { const v = 4.95 + i * .895; slab(k, 'trim', 20.5, 26.85, v - .035, v + .035, .14, 0); } slab(k, 'trim', 25.42, 26.85, 3.93, 4.0, .14, 0); slab(k, 'trim', 25.72, 26.85, 2.95, 3.02, .14, 0);
    k.box('trim', .075, .24, 5.45, 24.55, 2.705, 7.62, { r: .006 }); for (const [u, a] of [[25.42, 4.1], [26.2, 2.95], [26.675, 2.95]]) k.box('trim', .06, .1, 10.35 - a, u, yy(u) + .03, (10.35 + a) / 2);
    addEl('estructura', 'techo-barbacoa', 'Techo de la barbacoa|Barbecue roof', k.build());
    // alero: machimbre, puntas de tirantes, canaleta y cenefas, con la luz de afuera
    const e = new Kit(''), m = 'trim'; slab(e, 'machimbre', 20.0, 20.5, 4.47, 10.5); slab(e, 'machimbre', 20.5, 24.7, 4.47, 4.75); slab(e, '#d5d6d2/.6', 19.98, 24.4, 4.45, 10.5, .025, .172); slab(e, 'shadeRoof', 24.4, 27, 4.75, 10.5, .012, .175); losa(e, 'shadeRoof', [[24.4, 4.45], [24.7, 4.45], [25.3, 2.86], [27, 2.86], [27, 4.75], [24.4, 4.75]], .012, .172);
    // punta de tirante: panza recta y corte en pico
    const tail = (v, u0, u1, y0, y1, w = .075) => { const q = new THREE.Shape(); q.moveTo(u1, y0(u1)); q.lineTo(u0 + .1, y0(u0)); q.lineTo(u0 + .085, y0(u0) + .022); q.lineTo(u0 + .035, y0(u0) + .03); q.lineTo(u0, y1(u0) - .012); q.lineTo(u0, y1(u0)); q.lineTo(u1, y1(u1)); q.closePath(); e.add(m, new THREE.ExtrudeGeometry(q, { depth: w, bevelEnabled: false }), 0, 0, v - w / 2); };
    for (let i = 0; i < 6; i++) tail(4.93 + i * 1.01, 20.08, 20.56, u => yy(u), u => yy(u) + .14); for (const x of [.72, 1.5]) e.at(25 + DG.d[0] * x, 0, 4.88 + DG.d[1] * x, DG.ry - Math.PI / 2, () => tail(0, -.42, -.1, () => 2.695, () => 2.82, .09));
    // canaleta moldurada al frente, con la unión y las tapas
    for (const [dx, y0, h, d] of [[.012, .025, .03, .05], [0, .05, .06, .075], [-.02, .1, .045, .1], [-.034, .138, .03, .115]]) e.box('canaleta', d, h, 6.07, 19.975 + dx, yy(20) + y0 + .075, 7.465, { r: .011 }); e.box('canaleta', .125, .15, .05, 19.96, yy(20) + .097, 8.05, { r: .012 }); for (const v of [4.425, 10.505]) e.box(m, .13, .15, .012, 19.96, yy(20) + .097, v);
    // cenefas: la de la piscina sube con el techo y muere contra la del corredor
    slab(e, m, 19.99, 24.73, 4.43, 4.458, .115, .085); slab(e, '#cfcdc7/.8', 19.99, 24.73, 4.427, 4.462, .008, .2); e.at(25.005, 0, 3.655, DG.ry, q => q.box(m, 1.72, .11, .03, 0, yy(25.005) + .068, 0, { rz: .0297 })); slab(e, m, 25.29, 26.95, 2.86, 2.888, .1, .075); losa(e, '#b9a98a/.9', [[24.4, 4.44], [24.69, 4.44], [25.29, 2.84], [26.95, 2.84], [26.95, 4.5], [24.4, 4.5]], .008, .187); e.box(m, .06, .15, .05, 24.71, yy(24.72) + .045, 4.44, { r: .006 });
    // viga del frente: sigue de largo 30 cm pasando la columna; arriba, el paño pintado hasta el machimbre
    e.box(m, .075, .205, 6.03, 20.462, 2.18, 7.405, { r: .005 }); e.box('#ece2cc/.85', .02, .16, 5.68, 20.455, 2.384, 7.58); for (const [v, w] of [[4.785, .17], [7.565, .155], [10.345, .15]]) { e.box(m, .09, 2.52, w, 20.455, -.1, v, { r: .005 }); for (const y of [.35, .95, 1.5, 2.05]) e.cyl('#b9b7b0/.7', .007, .007, .004, 20.409, y, v + .03, { rz: Math.PI / 2, seg: 8 }); }
    // lado de la piscina: viga con goterón y clavos marcados, columnas de las dos esquinas
    e.box(m, 4.48, .19, .05, 22.77, 2.145, 4.73); e.box(m, 4.48, .02, .062, 22.77, 2.138, 4.726, { r: .006 }); e.box(m, .17, 2.52, .05, 20.495, -.1, 4.725, { r: .005 }); e.box(m, .13, bbqTop(24.95) + .1, .06, 24.955, -.08, 4.725, { r: .005 }); for (let u = 21; u < 24.9; u += .62) e.sph('#a9683f/1', .006, u, 2.17, 4.704, { seg: 6, seg2: 4 });
    // corredor: viga, columna contra el baño y tablas anchas de arriba
    e.at(25, 0, 4.88, DG.ry, q => { const L = DG.L, z = -.165; q.box(m, L - .02, .19, .05, L / 2 + .04, 2.145, z); q.box(m, L - .02, .02, .062, L / 2 + .04, 2.138, z - .004, { r: .006 }); q.box(m, .12, bbqTop(25.7) + .1, .05, L - .03, -.08, z); q.box(m, .13, bbqTop(25) + .1, .05, .09, -.08, z, { r: .005 });
      q.box(m, L - .04, .4, .02, L / 2 + .02, 2.53, z + .008); for (const y of [2.665, 2.85]) q.box('#aaa8a2/.9', L - .05, .004, .005, L / 2 + .02, y, z - .004); q.box(m, .19, .16, .055, .4, 2.52, z - .025, { r: .004 }); q.box('#1b1c1e/.5', .075, .075, .06, .16, 2.36, z - .055, { r: .018 }); });
    // muro de ladrillo que asoma sobre las tejas, pegado al paño blanco, con la membrana arriba
    const prof = (a, b, lo, hi) => new THREE.Shape([[a, lo(a)], [b, lo(b)], [b, hi], [a, hi]].map(p => new THREE.Vector2(...p))); e.add('brickwco', new THREE.ExtrudeGeometry(prof(25.6, 26.97, u => wcTop(u) + .06, 2.97), { depth: .3, bevelEnabled: false }), 0, 0, 2.57);
    { const q = rng(6); for (let u = 25.61; u < 26.95; u += .125) e.box('brickwco', .118, .05 + q() * .02, .29, u + .06, 2.95, 2.72, { r: .006, ry: (q() - .5) * .05 }); e.box('#bdbab2/.9', 1.36, .012, .27, 26.28, 3.013, 2.72, { r: .004 }); e.tube('#a39c90/1', Array.from({ length: 9 }, (_, i) => { const u = 25.6 + i * .16; return [u, wcTop(u) + .115 + (i % 2) * .008, 2.565]; }), .03, 30); for (let v = .54; v < 2.56; v += .07) e.box(['#6d4a3d/1', '#7d5546/1', '#5e4237/1', '#87614f/1'][q() * 4 | 0], .19, .125, .058, 26.93, 2.42, v, { r: .005 }); }
    addEl('estructura', 'alero-barbacoa', 'Alero, vigas y cenefas de la barbacoa|Barbecue eaves, beams & fascias', e.build()); for (let i = 0; i < 12; i++) { const x = DG.L * (i + .5) / 12, u = 25 + DG.d[0] * x - .075, v = 4.88 + DG.d[1] * x - .028; colliders.push([u - .09, v - .09, u + .09, v + .09]); } }
  corredorDiagonal(addEl); interiorBarbacoa(addEl);
  // baño exterior: chapa de teja colonial, ondulada y en hiladas, sobre tirantes a la vista
  { const k = new Kit(''), sl = .25, an = Math.atan(sl), v0 = .42, v1 = 2.84, W = v1 - v0, nw = 13, N = nw * 12, R = 5, u0 = 25.29, u1 = 26.98, P = [], U = []; const at = (r, t, j) => { const u = u0 + (u1 - u0) * (r + t) / R, q = j / N, f = nw * q % 1, w = (f < .5 ? Math.sin(Math.PI * f / .5) ** .8 * .04 : Math.sin(Math.PI * (f - .5) / .5) * .014) + Math.sin(Math.floor(nw * q) * 12.9 + r * 7.7) * .004; return [u, wcTop(u) + .085 + w + (1 - t) * .024, v0 + W * q]; };
    for (let r = 0; r < R; r++) for (let j = 0; j < N; j++) { const a = at(r, 0, j), b = at(r, 0, j + 1), c = at(r, 1.04, j), d = at(r, 1.04, j + 1), a2 = [a[0], a[1] - .022, a[2]], b2 = [b[0], b[1] - .022, b[2]]; for (const t of [[a, b, c], [b, d, c], [a2, b2, a], [b2, b, a]]) for (const p of t) { P.push(...p); U.push(p[2] / 1.2, p[0] / 1.2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); k.add('tejas', g, 0, 0, 0, { uv: 'keep' });
    k.box('#5b3a2e/.9', 1.64, .022, W - .1, 26.14, wcTop(26.14) + .045, (v0 + v1) / 2, { rz: an }); const t = '#5d3a2d/.85'; for (const v of [.72, 1.36, 2.0, 2.62]) { const q = new THREE.Shape([[25.34, wcTop(25.34) - .11], [25.66, wcTop(25.66) - .22], [26.9, wcTop(26.9) - .09], [26.9, wcTop(26.9) + .05], [25.32, wcTop(25.32) + .05]].map(p => new THREE.Vector2(...p))); k.add(t, new THREE.ExtrudeGeometry(q, { depth: .07, bevelEnabled: false }), 0, 0, v - .035); } k.box(t, .025, .075, W - .04, 25.305, wcTop(25.31) - .005, (v0 + v1) / 2);
    addEl('estructura', 'techo-bano-exterior', 'Techo de tejas del baño exterior|Outdoor bathroom tiled roof', k.build()); }
  // Cochera
  { const k = new Kit(''), yy = v => 2.62 + (v + 4.4) * .075, an = Math.atan(.075); for (let u = -.2; u <= 9.6; u += .98) k.box('dark', .09, .17, 4.5, u, yy(-2.2) - .12, -2.2, { rx: -an }); k.box('dark', 10.1, .2, .1, 4.7, yy(-4.35) - .28, -4.3); for (const u of [-.2, 2.25, 4.7, 7.15, 9.6]) { k.box('dark', .15, 2.6, .15, u, -.2, -4.3); colliders.push([u - .1, -4.4, u + .1, -4.2]); }
    const g = new THREE.PlaneGeometry(10.3, 4.6, 412, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 46) * .016); g.computeVertexNormals(); k.add('sheetRoof', g, 4.7, yy(-2.2) + .09, -2.2, { rx: -Math.PI / 2 - an }); k.box('whiteLac', .13, .12, 4.5, 9.86, 2.62, -2.2, { rx: -an }); k.rod('whiteLac', [9.86, 2.5, -4.4], [9.86, -.1, -4.36], .045); addEl('estructura', 'techo-cochera', 'Techo de la cochera|Carport roof', k.build()); }
  // Galponcito
  buildGalpon(Kit, addEl, colliders);
  // Muros linderos
  { const W = [['lindero-cochera', 'Muro lindero de la cochera|Carport boundary wall', 'stuccoRough', 'u', -4.8, [-3.0, 9.7], 1.64], ['lindero-quiebre', 'Muro lindero, quiebre|Boundary wall return', 'stuccoRough', 'v', 9.76, [-4.865, -4.44], 1.64], ['lindero-jardin', 'Muro lindero de ladrillo|Brick boundary wall', 'brick', 'u', -4.5, [9.7, 27], 1.95], ['lindero-fondo', 'Muro de fondo|Rear boundary wall', 'brick', 'v', 27.05, [-4.5, 10.5], 2.4], ['lindero-patio', 'Medianera del patio|Patio party wall', 'medianera', 'u', 10.5, [-.2, 10.3], 3.0], ['lindero-terraza', 'Medianera de la terraza|Terrace party wall', 'bricktz', 'u', 10.5, [10.3, 20.47], 3.0], ['lindero-frente', 'Muro lateral del frente|Front side wall', 'musgo', 'u', 11.85, [-24.95, -.1], 1.62], ['lindero-frente-2', 'Muro lateral, quiebre|Side wall return', 'musgo', 'v', -.17, [10.42, 11.8], 1.62]];
    for (const [id, n, m, ax, at, a, h] of W) { const k = new Kit(''), w = { ax, at, a, t: .15, y0: -.3, top: h, holes: [] }; solid(k, m, w); addEl('estructura', id, n, k.build()); const q = .075; colliders.push(ax === 'u' ? [a[0], at - q, a[1], at + q] : [at - q, a[0], at + q, a[1]]); } }
  // remate de ladrillos parados y pilares de los muros de ladrillo del fondo
  { const k = new Kit(''), C = ['#5f4a40/1', '#6d554a/1', '#54423a/1', '#7a5d4f/1']; let i = 0; for (let u = 9.735; u < 26.97; u += .07) k.box(C[(i++ * 7 + (i >> 2)) % 4], .061, .125, .185, u, 1.84 + (i * 5 % 3) * .002, -4.5); for (let v = -4.4; v < .5; v += .07) k.box(C[(i++ * 7 + (i >> 2)) % 4], .185, .125, .061, 27.05, 2.29, v);
    for (let u = 14.9; u < 20.44; u += .07) k.box(C[(i++ * 7 + (i >> 2)) % 4], .061, .125, .185, u, 2.985, 10.5); k.box('medianerao', 12.4, .62, .14, 14.3, 2.95, 10.66);
    for (const [a, b] of [[9.72, 10.36], [15.5, 15.92], [21.04, 21.45]]) k.box('brick', b - a, 2.0, .1, (a + b) / 2, -.18, -4.375); k.box('brick', .13, 2.72, .42, 26.91, -.18, -4.24); k.box(C[1], .16, .05, .46, 26.91, 2.54, -4.24); k.box('brick', .11, 2.45, .48, 26.92, -.18, -.74); addEl('estructura', 'remate-ladrillo', 'Remate y pilares del muro de ladrillo|Brick wall coping & piers', k.build()); }
  colliders.push([10.3, 4.3, 12.09, 4.815], [-25.1, -4.6, -24.8, 11.9], [-25, -4.7, -3, -4.5], [-23.6, -4.6, -16.7, -3.45], [-16.7, -4.6, -13.2, -4.0], [-13.2, -4.6, -5.6, -3.45], [-5.8, -4.8, -2.5, -4.0]);
}

// ── Carpintería ───────────────────────────────────────────
export function buildOpenings(addEl) {
  for (const o of OPENINGS) {
    if (o.t === 'gap') continue; const W = o.a[1] - o.a[0], [y0, y1] = o.y, H = y1 - y0, rm = o.ext ? '' : o.room || '', F = new Kit(rm), G = new THREE.Group(), movers = [], z = (o.out || 1), fr = o.t === 'pvc' ? 'whiteLac' : 'black', gl = o.frost ? 'frosted' : 'glass';
    const piv = (x, zz, make, spec) => { const k = new Kit(rm); make(k); const g = k.build(); g.position.set(x, y0, zz); G.add(g); movers.push({ g, x, ...spec }); };
    const frame = (k, w, h, m, t = .05, d = .05, x = 0, y = 0, zz = 0) => { k.box(m, w, t, d, x, y, zz); k.box(m, w, t, d, x, y + h - t, zz); k.box(m, t, h, d, x - w / 2 + t / 2, y, zz); k.box(m, t, h, d, x + w / 2 - t / 2, y, zz); };
    // marco blanco: la mitad de afuera recibe la luz de afuera y la de adentro, la del ambiente
    const mitades = (kin, kout, w, h, m, t, d, x, y, zz) => { frame(kin, w, h, m, t, d / 2, x, y, zz - z * d / 4); frame(kout, w, h, m, t, d / 2, x, y, zz + z * d / 4); };
    const bars = () => { if (!o.bars) return; const zz = z * (o.t === 'slide' ? .1 : .085), n = Math.round(W / (o.paso || .125)); for (let i = 0; i <= n; i++) { const x = -W / 2 + .02 + i * (W - .04) / n; F.box('iron', .014, H - .03, .014, x, y0 + .015, zz); if (i % 1 === 0) F.sph('iron', .016, x, y0 + H * .3 + (i % 3 - 1) * .05, zz, { seg: 6, seg2: 4 }); } for (const q of [.015, H * .33, H - .03]) F.box('iron', W, .014, .02, 0, y0 + q, zz); };
    if (['win', 'pvc', 'slide'].includes(o.t)) {
      const n = o.panes || 2, w = W / n + .03, pvc = o.t === 'pvc', X = new Kit(''); if (pvc) mitades(F, X, W, H, fr, .045, .11, 0, y0, 0); else frame(F, W, H, fr, .045, .11, 0, y0); { const c = (o.a[0] + o.a[1]) / 2, ri = [.35, -.35].map(q => o.ax === 'u' ? roomAt(c, o.at + q) : roomAt(o.at + q, c)).find(Boolean) || '', R = new Kit(ri); if (pvc) mitades(R, X, W - .004, H - .004, 'trim', .004, .206, 0, y0 + .002, 0); else frame(R, W - .004, H - .004, 'trim', .004, .206, 0, y0 + .002); G.add(R.build()); if (pvc) G.add(X.build()); } if (o.t !== 'slide') F.box(o.t === 'pvc' ? 'trim' : 'greyoak', W, .025, .106, 0, y0 - .012, -z * .1);
      for (let i = 0; i < n; i++) { const x = -W / 2 + W / n * (i + .5), last = i === n - 1; const S = new Kit(''); piv(x, last ? .022 : -.022, k => { if (pvc) mitades(k, S, w, H - .06, fr, .05, .035, 0, .03, 0); else frame(k, w, H - .06, fr, .05, .035, 0, .03); if (i !== o.frost - 2) k.box(o.frost > 1 ? 'glass' : gl, w - .08, H - .14, .008, 0, .07, 0); if (o.t === 'slide') k.box('black', .02, .16, .05, last ? -w / 2 + .03 : w / 2 - .03, 1, 0); }, last && n > 1 ? { slide: -W / n * .96 } : {}); if (pvc) movers[movers.length - 1].g.add(S.build()); if (o.frost === 3 && !i) for (const [a, b, X, Y] of [[W + .04, .035, 0, -.02], [W + .04, .035, 0, H - .015], [.035, H + .04, -W / 2 - .002, -.02], [.035, H + .04, W / 2 + .002, -.02]]) F.box('black', a, b, .012, X, y0 + Y, -z * .104); if (i === o.frost - 2) { const e = new Kit(''); e.box('esmerilado', w - .08, H - .14, .008, 0, .07, 0); movers[movers.length - 1].g.add(e.build()); } }
      bars(); if (o.shutter) { const S = new Kit(''); S.box('whiteLac', W + .1, .2, .13, 0, y1 - .02, z * .12); S.box('whiteLac', .05, H, .06, -W / 2 - .02, y0, z * .1); S.box('whiteLac', .05, H, .06, W / 2 + .02, y0, z * .1); S.box('whiteLac', W + .1, .04, .08, 0, y0 - .04, z * .11); G.add(S.build()); }
    } else if (o.t === 'fixed') { frame(F, W, H, o.fr || 'black', o.fr ? .025 : .05, .06, 0, y0); F.box('glass', W - .08, H - .08, .01, 0, y0 + .04, 0); }
    else if (o.t === 'cuna') { const c = (o.a[0] + o.a[1]) / 2, s = new THREE.Shape([[o.a[0], y0], [o.a[1], y0], [o.a[1], o.top(o.a[1])], [o.a[0], o.top(o.a[0])]].map(([a, b]) => new THREE.Vector2(a - c, b))); F.add('glass', new THREE.ShapeGeometry(s), 0, 0, 0); F.box('trim', .1, o.top(22.97) - y0 + .02, .1, 22.97 - c, y0 - .01, 0); }
    else if (o.t === 'arch') { const f = holeRing(W, y0, o.y[1], o.y[2], .06), g = new THREE.ExtrudeGeometry(f, { depth: .06, bevelEnabled: false }); F.add('black', g, 0, 0, -z * .06 - .03); const s = new THREE.Shape(); archPts(W - .05, y0 + .03, o.y[1], o.y[2] - .03).forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); F.add('glass', new THREE.ShapeGeometry(s), 0, 0, -z * .06);
      // banda ocre alrededor, mochetas y alféizar
      const ex = (s, z0, d) => F.add('stuccoDark', new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), 0, 0, z > 0 ? z0 : -z0 - d), b = new THREE.Shape(), h = new THREE.Path(); archPts(W + .4, y0 - .15, o.y[1] + .1, o.y[2] + .19).forEach(([a, c], i) => i ? b.lineTo(a, c) : b.moveTo(a, c)); archPts(W - .024, y0 + .005, o.y[1], o.y[2] - .012).forEach(([a, c], i) => i ? h.lineTo(a, c) : h.moveTo(a, c)); b.holes.push(h);
      ex(b, .102, .018); ex(holeRing(W, y0, o.y[1], o.y[2], .012), -.03, .13); }
    else if (o.t === 'port') { const cy = (y0 + y1) / 2; const R = W / 2, P = [[R - .012, -.102], [R + .003, -.102], [R + .003, .102], [R - .012, .102], [R - .012, -.102]]; F.lathe('trim', P, 0, cy, 0, { rx: Math.PI / 2, seg: 64 }); F.lathe('trim', [[R - .03, -.008], [R - .01, -.008], [R - .01, .008], [R - .03, .008], [R - .03, -.008]], 0, cy, z * .045, { rx: Math.PI / 2, seg: 64 }); F.cyl('glass', R - .02, R - .02, .006, 0, cy, z * .045 - .003, { rx: Math.PI / 2, seg: 48 }); }
    else if (o.t === 'door' || o.t === 'metal') {
      const m = o.t === 'metal' ? '#5a4238/.6' : 'trim', T = .2; if (o.t === 'metal') { for (const s of [-1, 1]) F.box(m, .05, y1, T, s * (W / 2 - .025), 0, 0); F.box(m, W, .05, T, 0, y1 - .05, 0); }
      else for (const q of [-1, 1]) { const c = (o.a[0] + o.a[1]) / 2, K = new Kit(o.ax === 'u' ? roomAt(c, o.at + q * .35) : roomAt(o.at - q * .35, c)), m = K.room === 'banosuite' ? 'trimcalido' : 'trim'; // cada mitad del marco toma la luz del ambiente de su lado
        for (const s of [-1, 1]) { K.box(m, .05, y1, T / 2, s * (W / 2 - .025), 0, q * T / 4); K.box(m, .07, y1 + .05, .015, s * (W / 2 + .02), 0, q * .1); } K.box(m, W, .05, T / 2, 0, y1 - .05, q * T / 4); K.box(m, W + .11, .07, .015, 0, y1 - .01, q * .1); G.add(K.build()); }
      const h = o.hinge || 1, w = W - .1; piv(h * (W / 2 - .05), 0, k => { const c = -h * w / 2; if (o.t === 'metal') { k.box(m, w, 1.38, .012, c, .01, 0); frame(k, w, y1 - .07, m, .032, .034, c, .01); for (const y of [.88, 1.37, 1.69]) k.box(m, w, .028, .034, c, y, 0); k.box('vidriodepo', w - .06, .3, .006, c, 1.395, 0); k.box('vidriodepo', w - .06, .3, .006, c, 1.715, 0); for (const P of [[[.02, 1.72], [.1, 1.84], [.16, 1.86], [.24, 1.99]], [[.1, 1.84], [.06, 1.93], [.02, 1.99]], [[.16, 1.86], [.28, 1.83], [.31, 1.75]]]) k.tube('#eef2ee/.4', P.map(([a, b]) => [c - .15 + a, b, .004]), .0012, 12); } else { k.box(rm === 'banosuite' ? 'trimcalido' : 'trim', w, y1 - .06, .035, c, .01, 0); for (const [a, b] of [[.12, .72], [.98, y1 - 1.2]]) for (const q of [-1, 1]) { frame(k, w - .2, b, '#e4e1da/.5', .018, .01, c, a, q * .02); } } for (const q of [-1, 1]) { k.cyl('steel', .025, .025, .012, -h * (w - .07), .98, q * .024, { rx: Math.PI / 2 }); k.box('steel', .11, .016, .016, -h * (w - .12), .975, q * .05); } o.calcos?.(k, f => -h * w * f); }, { rot: (o.dir || 1) * h * 1.5 }); }
    else if (o.t === 'chapa' || o.t === 'tabla') { const h = o.hinge, w = W - .02, c = -h * w / 2; piv(h * W / 2, 0, k => { if (o.t === 'chapa') { const m = '#2b211d/.55'; k.box(m, w, H - .24, .022, c, 0, 0); k.box('#aebaa6/.6', w - .08, .2, .008, c, H - .23, 0); for (const y of [0, H * .5, H - .27, H - .04]) k.box('#4a3b33/.6', w, .035, .034, c, y, 0); for (const s of [-1, 1]) { k.box('#4a3b33/.6', .035, H, .034, c + s * (w / 2 - .018), 0, 0); k.box('hojalata', .13, .025, .02, -h * (w - .15), 1.02, s * .03, { r: .008 }); } }
        else { k.box('tablas', w, H, .03, c, 0, 0); for (const y of [.3, H / 2, H - .35]) k.box('tablas', w - .04, .1, .025, c, y, -z * .027, { rot: 1 }); for (let i = 0; i < 7; i++) k.rod('iron', [c - w / 2 + .06 + i * (w - .12) / 6, .06, -.045], [c - w / 2 + .06 + i * (w - .12) / 6, H - .06, -.045], .007); for (const y of [.08, H * .5, H - .09]) k.box('iron', w - .06, .022, .008, c, y, -.045); k.box('hojalata', .09, .03, .03, -h * (w - .08), 1.05, -.05, { r: .006 }); } }, { rot: (o.dir || 1) * h * 1.5 }); }
    else if (o.t === 'front') {
      // mitad exterior con luz de afuera, mitad interior con la del living
      { const R = new Kit('living'); for (const s of [-1, 1]) R.box('wallLiving', .012, y1, .1, s * (W / 2 - .004), 0, -z * .052); R.box('wallLiving', W, .012, .1, 0, y1 - .008, -z * .052); R.box('#8a8478/.6', W, .012, .1, 0, -.004, -z * .052); G.add(R.build()); }
      const sw = .52, dw = W - 2 * sw, X = new Kit(''), Y = new Kit(''), pm = '#9ea296/.5';
      for (const [K, q] of [[F, -1], [X, 1]]) { const m = q > 0 ? 'doorSage' : 'doorGrey'; for (const x of [-W / 2 + .04, -dw / 2 - .02, dw / 2 + .02, W / 2 - .04]) K.box(m, .08, y1, .07, x, 0, q * .035); K.box(m, W - .002, .09, .072, 0, y1 - .092, q * .036); for (const s of [-1, 1]) { const x = s * (dw / 2 + sw / 2 - .01); K.box(m, sw - .1, .9, .025, x, 0, q * .0125); frame(K, sw - .15, .6, q > 0 ? pm : '#7f8279/.5', .02, .01, x, .13, q * .03); if (q > 0) K.box('frosted', sw - .12, 1.27, .012, x, .895, 0); } }
      const leaf = (k, q) => { const w = dw - .04, m = q > 0 ? 'doorSage' : 'doorGrey'; k.box(m, w, y1 - .11, .025, w / 2, .01, q * .0125); for (const [a, b] of [[.15, .7], [1, .98]]) frame(k, w - .26, b, q > 0 ? pm : '#7f8279/.5', .025, .012, w / 2, a, q * .029); k.box('brass', .05, .26, .035, w - .07, .95, q * .0175); };
      piv(-dw / 2 + .02, 0, k => leaf(k, -1), { rot: 1.45 }); leaf(Y, 1); movers[movers.length - 1].g.add(Y.build()); G.add(X.build()); }
    G.add(F.build()); if (o.ax === 'u') G.position.set((o.a[0] + o.a[1]) / 2, 0, o.at); else { G.position.set(o.at, 0, (o.a[0] + o.a[1]) / 2); G.rotation.y = -Math.PI / 2; }
    addEl('aberturas', o.id, o.n, G, null, { movers, open: !!o.open, passable: y0 < .05 && ['door', 'front', 'metal', 'slide', 'chapa', 'tabla'].includes(o.t) });
  }
}
const archPts = (W, y0, ys, yc) => { const P = [[-W / 2, y0], [W / 2, y0], [W / 2, ys]]; for (let i = 1; i < 20; i++) { const k = i / 20; P.push([W / 2 - W * k, ys + (yc - ys) * (1 - Math.pow(2 * k - 1, 2))]); } P.push([-W / 2, ys]); return P; };
const holeRing = (W, y0, ys, yc, t) => { const s = new THREE.Shape(); archPts(W, y0, ys, yc).forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const h = new THREE.Path(); archPts(W - 2 * t, y0 + t, ys, yc - t).forEach(([a, b], i) => i ? h.lineTo(a, b) : h.moveTo(a, b)); s.holes.push(h); return s; };
