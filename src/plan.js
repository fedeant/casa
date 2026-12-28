// Geometría de la casa en metros. X (u) = del frente hacia el fondo, Z (v) = del lado de la cochera hacia el patio.
// Origen: esquina del frente del lado de la cochera. Y = 0 es el piso interior. Medidas: plano IMC ALBA corregido con las fotos.
import * as THREE from 'three';
import { Kit, rooms, material } from './kit.js';
import { buildGalpon } from './galpon.js';

export const AZ_U = 310; // rumbo (grados desde el norte) hacia el que apunta +X
export const GROUND = -.15, VEREDA = -.13, HTOP = 3.32;

// ── Ambientes ─────────────────────────────────────────────
// p: polígono · h: cielorraso · w: terminación de muros · f: piso · open: lados sin muro · cam: punto de vista [u,v,mirada°]
export const ROOMS = {
  living: { n: 'Living comedor|Living & dining', p: [[.2, .2], [4.97, .2], [4.97, 3.25], [5.76, 3.25], [5.76, 4.35], [5.76, 8.3], [.2, 8.3]], open: [3], h: 2.8, w: 'wallLiving', f: 'floor', cam: [1.1, 2.6, 60], probe: [2.9, 4.2] },
  cocina: { n: 'Cocina|Kitchen', p: [[5.12, .25], [8.14, .25], [8.14, 3.09], [5.12, 3.09]], h: 2.59, w: 'wallKitchen', f: 'floorKitchen', cam: [6.6, 2.95, 200], probe: [6.5, 1.8] },
  hall: { n: 'Pasillo al patio|Patio hallway', p: [[5.76, 3.25], [10.1, 3.25], [10.1, 4.35], [5.76, 4.35]], open: [3], h: 2.65, w: 'wallHall', f: 'floor', cam: [5.9, 3.8, 90], probe: [8, 3.8] },
  bano: { n: 'Baño|Bathroom', p: [[8.29, .2], [10.1, .2], [10.1, 3.09], [8.29, 3.09]], h: 2.65, w: 'wallTile', f: 'floorBlack', cam: [9.35, 2.95, 190], probe: [9.3, 1.9], skirt: 0 },
  distribuidor: { n: 'Pasillo de dormitorios|Bedroom hallway', p: [[10.3, 3.25], [13.5, 3.25], [13.5, 4.14], [10.3, 4.14]], h: 2.65, w: 'wallHall', f: 'floor', cam: [10.5, 3.7, 90], probe: [11.9, 3.7] },
  dormi1: { n: 'Dormitorio cucheta|Loft-bed bedroom', p: [[10.3, .2], [13.5, .2], [13.5, 3.09], [10.3, 3.09]], h: 2.65, w: 'wallKid', f: 'floor', cam: [10.95, 2.8, 135], probe: [11.8, 1.6] },
  dormi2: { n: 'Dormitorio del fondo|Back bedroom', p: [[13.66, .2], [16.79, .2], [16.79, 4.14], [13.66, 4.14]], h: 2.65, w: 'wallKid', f: 'floor', cam: [14, 3.7, 125], probe: [15.2, 2.2] },
  suite: { n: 'Dormitorio principal|Main bedroom', p: [[12.24, 4.3], [16.79, 4.3], [16.79, 8.3], [12.24, 8.3]], h: 2.65, w: 'wallMaster', f: 'floor', cam: [12.7, 4.8, 60], probe: [14.4, 6.2] },
  banosuite: { n: 'Baño en suite|En-suite bathroom', p: [[10.3, 4.3], [12.09, 4.3], [12.09, 8.3], [10.3, 8.3]], h: 2.65, w: 'wallBeige', f: 'floorBrown', cam: [11.05, 5.35, 6], probe: [11.3, 6.2], skirt: 0 },
  deposito: { n: 'Depósito|Storage room', p: [[10.3, 8.5], [14.7, 8.5], [14.7, 10.35], [10.3, 10.35]], h: 2.5, w: 'wallDepo', f: 'floorDepo', cam: [13.75, 9.45, -88], probe: [12.7, 9.4], skirt: 0 },
  barbacoa: { n: 'Barbacoa|Barbecue house', p: [[20.65, 4.9], [25.3, 4.9], [25.3, 2.95], [26.85, 2.95], [26.85, 10.35], [24.3, 10.35], [20.65, 10.35]], h: u => 2.42 + (u - 20.2) * .15, w: 'clad', f: 'concrete', walls: { 0: 'trim', 1: 'trim', 2: 'orange', 3: 'orange', 4: 'orange' }, cam: [21.2, 5.5, 55], probe: [23.2, 7], skirt: 0, noceil: 1 },
  banobbq: { n: 'Baño de la barbacoa|Barbecue bathroom', p: [[25.4, .65], [26.85, .65], [26.85, 2.8], [25.4, 2.8]], h: u => 1.95 + (u - 25) * .32, w: 'palmwall', f: 'floorTerra', cam: [26.3, 2.55, 195], probe: [26.1, 1.7], skirt: 0, noceil: 1 },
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
  { id: 'ventanita-cocina', n: 'Ventanita de la cocina|Small kitchen window', t: 'pvc', ax: 'u', at: .1, a: [5.16, 5.68], y: [1, 1.5], out: -1, panes: 1 },
  { id: 'ventana-cocina', n: 'Ventana apaisada de la cocina|Kitchen strip window', t: 'pvc', ax: 'u', at: .1, a: [6, 7.98], y: [1, 1.5], out: -1, panes: 2 },
  { id: 'ventana-bano', n: 'Ventana del baño|Bathroom window', t: 'win', ax: 'u', at: .1, a: [8.62, 9.52], y: [1.5, 2.1], out: -1, bars: 1, frost: 1 },
  { id: 'ventana-dormi1', n: 'Ventana del dormitorio cucheta|Loft bedroom window', t: 'win', ax: 'u', at: .1, a: [11.19, 13.19], y: [1, 2.1], out: -1, bars: 1, shutter: 1 },
  { id: 'ventana-dormi2', n: 'Ventana del dormitorio del fondo|Back bedroom window', t: 'win', ax: 'v', at: 16.89, a: [1.07, 3.27], y: [.78, 2.2], out: -1, bars: 1, shutter: 1 },
  { id: 'ventana-suite', n: 'Ventana del dormitorio principal|Main bedroom window', t: 'win', ax: 'v', at: 16.89, a: [5.19, 7.39], y: [.78, 2.2], out: -1, bars: 1, shutter: 1 },
  { id: 'corrediza-living', n: 'Corrediza living–patio|Living–patio sliding door', t: 'slide', ax: 'v', at: 5.855, a: [5.24, 7.64], y: [0, 2.1], out: -1, bars: 1 },
  { id: 'corrediza-pasillo', n: 'Corrediza pasillo–patio|Hallway–patio sliding door', t: 'slide', ax: 'u', at: 4.45, a: [6.36, 9.7], y: [0, 2.1], out: 1, bars: 1 },
  { id: 'ventana-suitebano', n: 'Ventana del baño en suite|En-suite window', t: 'win', ax: 'v', at: 10.2, a: [7.08, 7.9], y: [1.56, 2.18], out: 1, bars: 1, frost: 1 },
  { id: 'puerta-pasillo', n: 'Puerta entre pasillos|Hallway door', t: 'door', ax: 'v', at: 10.2, a: [3.37, 4.07], y: [0, 2.05], hinge: 1, dir: 1, room: 'distribuidor', open: 1 },
  { id: 'paso-cocina', n: 'Paso a la cocina|Kitchen opening', t: 'gap', ax: 'u', at: 3.17, a: [5.79, 7.37], y: [0, 2.1] },
  { id: 'pasaplatos', n: 'Pasaplatos|Serving hatch', t: 'gap', ax: 'v', at: 5.045, a: [.9, 2.59], y: [1.1, 2.1] },
  { id: 'puerta-bano', n: 'Puerta del baño|Bathroom door', t: 'door', ax: 'u', at: 3.17, a: [9.05, 9.75], y: [0, 2.05], hinge: 1, dir: -1, room: 'bano' },
  { id: 'puerta-dormi1', n: 'Puerta del dormitorio cucheta|Loft bedroom door', t: 'door', ax: 'u', at: 3.17, a: [10.5, 11.22], y: [0, 2.05], hinge: -1, dir: -1, room: 'dormi1', open: 1 },
  { id: 'puerta-dormi2', n: 'Puerta del dormitorio del fondo|Back bedroom door', t: 'door', ax: 'v', at: 13.58, a: [3.33, 4.05], y: [0, 2.05], hinge: 1, dir: -1, room: 'dormi2', open: 1 },
  { id: 'puerta-suite', n: 'Puerta del dormitorio principal|Main bedroom door', t: 'door', ax: 'u', at: 4.22, a: [12.6, 13.35], y: [0, 2.05], hinge: -1, dir: 1, room: 'suite', open: 1 },
  { id: 'puerta-suitebano', n: 'Puerta del baño en suite|En-suite door', t: 'door', ax: 'v', at: 12.165, a: [5.2, 5.92], y: [0, 2.05], hinge: -1, dir: 1, room: 'banosuite', open: 1 },
  { id: 'puerta-deposito', n: 'Puerta del depósito|Storage door', t: 'metal', ax: 'v', at: 14.78, a: [8.62, 9.36], y: [0, 2.1], hinge: -1, dir: 1, room: 'deposito' },
  { id: 'ventana-deposito', n: 'Ventanita del depósito|Storage window', t: 'win', ax: 'v', at: 14.78, a: [9.6, 10.2], y: [1.2, 1.8], out: -1, bars: 1 },
  { id: 'corrediza-barbacoa', n: 'Corrediza barbacoa–terraza|Barbecue–terrace sliding door', t: 'slide', ax: 'v', at: 20.56, a: [5.05, 7.35], y: [0, 2.12], out: 1, panes: 3 },
  { id: 'ventanal-barbacoa', n: 'Ventanal barbacoa–piscina|Barbecue–pool glass wall', t: 'slide', ax: 'u', at: 4.82, a: [20.75, 25.15], y: [0, 2.12], out: -1, panes: 3 },
  { id: 'ojo-buey', n: 'Ojo de buey|Porthole window', t: 'port', ax: 'v', at: 20.56, a: [8.55, 9.15], y: [1.35, 1.95], out: 1 },
  { id: 'vidrio-corredor', n: 'Vidrio fijo del corredor|Corridor fixed glass', t: 'fixed', ax: 'v', at: 25.25, a: [3.05, 4.68], y: [.1, 2.12], out: 1 },
  { id: 'puerta-banobbq', n: 'Puerta del baño de la barbacoa|Barbecue bathroom door', t: 'door', ax: 'u', at: 2.875, a: [25.75, 26.45], y: [0, 2.02], hinge: 1, dir: 1, room: 'barbacoa', open: 1 },
  { id: 'ventana-banobbq', n: 'Ventanita del baño de la barbacoa|Barbecue bathroom window', t: 'pvc', ax: 'u', at: .575, a: [25.8, 26.4], y: [1.5, 1.95], out: -1, panes: 2 },
  { id: 'puerta-galpon-frente', n: 'Puerta del depósito de bicis, al frente|Bike store door, front', t: 'chapa', ax: 'v', at: .3, a: [8.565, 9.465], y: [-.115, 1.99], hinge: 1, dir: 1, room: 'galpon', ext: 1, open: 1 },
  { id: 'puerta-galpon-patio', n: 'Puerta del depósito de bicis, al patio|Bike store door, patio', t: 'tabla', ax: 'v', at: 4.42, a: [8.565, 9.465], y: [-.105, 2.06], hinge: 1, dir: -1, room: 'galpon', ext: 1, open: 1 },
];

// ── Muros ─────────────────────────────────────────────────
const bbqTop = u => 2.42 + (u - 20.2) * .15, wcTop = u => 1.95 + (u - 25) * .32;
export const WALLS = [
  { id: 'muro-frente', n: 'Muro del frente|Front wall', ax: 'v', at: .1, a: [0, 8.5], t: .2 }, { id: 'muro-cochera', n: 'Muro lateral a la cochera|Carport-side wall', ax: 'u', at: .1, a: [0, 16.99], t: .2 },
  { id: 'muro-fondo', n: 'Muro del fondo|Back wall', ax: 'v', at: 16.89, a: [0, 8.5], t: .2 }, { id: 'muro-ne-fondo', n: 'Muro lateral trasero|Rear side wall', ax: 'u', at: 8.4, a: [10.1, 16.99], t: .2 },
  { id: 'muro-estufa', n: 'Muro de la estufa|Fireplace wall', ax: 'u', at: 8.4, a: [0, 5.95], t: .2 }, { id: 'muro-living-patio', n: 'Muro living–patio|Living–patio wall', ax: 'v', at: 5.855, a: [4.35, 8.5], t: .19 },
  { id: 'muro-pasillo-patio', n: 'Muro pasillo–patio|Hallway–patio wall', ax: 'u', at: 4.45, a: [5.76, 10.3], t: .2 }, { id: 'muro-suite-patio', n: 'Muro dormitorios–patio|Bedrooms–patio wall', ax: 'v', at: 10.2, a: [.1, 8.5], t: .2 },
  { id: 'tabique-cocina-comedor', n: 'Muro cocina–comedor|Kitchen–dining wall', ax: 'v', at: 5.045, a: [.1, 3.25], t: .15, in: 1 }, { id: 'forro-cocina', n: 'Muro de la cocina a la cochera|Kitchen–carport wall', ax: 'u', at: .225, a: [4.97, 8.14], t: .05, in: 1 }, { id: 'tabique-cocina-pasillo', n: 'Muro cocina–pasillo|Kitchen–hallway wall', ax: 'u', at: 3.17, a: [4.97, 13.66], t: .16, in: 1 },
  { id: 'tabique-cocina-bano', n: 'Muro cocina–baño|Kitchen–bathroom wall', ax: 'v', at: 8.215, a: [.1, 3.2], t: .15, in: 1 }, { id: 'tabique-dormis', n: 'Muro entre dormitorios|Wall between bedrooms', ax: 'v', at: 13.58, a: [.1, 4.22], t: .16, in: 1 },
  { id: 'tabique-suite', n: 'Muro del dormitorio principal|Main bedroom wall', ax: 'u', at: 4.22, a: [10.2, 16.89], t: .16, in: 1 }, { id: 'tabique-suitebano', n: 'Muro del baño en suite|En-suite wall', ax: 'v', at: 12.165, a: [4.22, 8.4], t: .15, in: 1 },
  { id: 'muro-deposito', n: 'Muro del depósito|Storage wall', ax: 'v', at: 14.78, a: [8.5, 10.42], t: .16, top: 2.75 }, { id: 'muro-deposito-patio', n: 'Muro depósito–patio|Storage–patio wall', ax: 'v', at: 10.2, a: [8.5, 10.42], t: .2 },
  { id: 'bbq-frente', n: 'Muro de la barbacoa a la terraza|Barbecue terrace wall', ax: 'v', at: 20.56, a: [4.75, 10.42], t: .2, top: 2.47 }, { id: 'bbq-piscina', n: 'Pórtico vidriado de la barbacoa|Barbecue glazed frame', ax: 'u', at: 4.82, a: [20.45, 25.35], t: .16, topf: bbqTop, m: 'trim' },
  { id: 'bbq-corredor', n: 'Cierre del corredor|Corridor enclosure', ax: 'v', at: 25.25, a: [2.81, 4.9], t: .16, top: bbqTop(25.25), m: 'trim' }, { id: 'bbq-lateral', n: 'Muro lateral de la barbacoa|Barbecue side wall', ax: 'u', at: 10.42, a: [20.47, 27], t: .14, topf: bbqTop, m: 'bricklight' },
  { id: 'bbq-fondo', n: 'Muro de la parrilla|Grill wall', ax: 'v', at: 26.93, a: [.5, 10.42], t: .16, top: 3.38, m: 'bricklight' }, { id: 'wc-frente', n: 'Muro del baño exterior|Outdoor bathroom wall', ax: 'v', at: 25.325, a: [.5, 2.95], t: .15, top: 2.05, m: 'bricklight' },
  { id: 'wc-lateral', n: 'Muro lateral del baño exterior|Outdoor bathroom side wall', ax: 'u', at: .575, a: [25.25, 26.9], t: .15, topf: wcTop, m: 'bricklight' }, { id: 'wc-bbq', n: 'Muro baño–barbacoa|Bathroom–barbecue wall', ax: 'u', at: 2.875, a: [25.25, 26.9], t: .15, topf: bbqTop, m: 'bricklight' },
];

function holePath(o, f = x => x, inset = 0) {
  let [a, b] = o.a.map(f); if (a > b) [a, b] = [b, a]; const y0 = Math.max(.002, o.y[0]); const p = new THREE.Path();
  if (o.t === 'port') { p.absarc((a + b) / 2, (o.y[0] + o.y[1]) / 2, (b - a) / 2, 0, Math.PI * 2, true); return p; }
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
    if (R.skirt !== 0) { const cuts = ops.filter(o => o.y[0] < .05).map(o => o.a.map(x => (x - o0) * sg).sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]); let c = 0; for (const [a, b] of [...cuts, [L, L]]) { if (a - c > .03) { const m = (a + c) / 2, w = a - c; k.box('trim', ax === 'u' ? w : .014, .08, ax === 'u' ? .014 : w, A[0] + d[0] * m + nn[0] * .012, 0, A[1] + d[1] * m + nn[1] * .012); } c = b; } }
  }
  const s = new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, -b))), g = new THREE.ShapeGeometry(s); k.add(R.f, g, 0, .002, 0, { rx: -Math.PI / 2 });
  if (!R.noceil) { const c = new THREE.ShapeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b)))); k.add('ceiling', c, 0, R.h, 0, { rx: Math.PI / 2 }); }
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
    addEl('estructura', 'azotea', 'Losa y cornisa|Roof slab & cornice', k.build()); }
  { const k = new Kit(''); k.box('stucco', 1.5, 2, .8, 2.97, 2.84, 8.06); k.box('black', .9, .18, .82, 2.97, 4.45, 8.06); k.box('black', 1.52, .18, .4, 2.97, 4.45, 8.06); addEl('estructura', 'chimenea', 'Chimenea|Chimney', k.build()); }
  { const k = new Kit(''); k.box('#bdbab2/.95', 4.55, .14, 2, 12.6, 2.72, 9.5); k.box('stuccoDark', .28, .14, 2, 14.78, 2.75, 9.5); addEl('estructura', 'techo-deposito', 'Techo del depósito|Storage roof', k.build()); }
  // Estufa a leña
  { const k = new Kit('living'), M = 'wallLiving', B = [2.5, 3.38], Y = [.13, .74, .93], A = { t: 'arch', a: B, y: Y }, D = d => ({ depth: d, bevelEnabled: false, curveSegments: 20 }), rect = (a, b, y0, y1) => { const s = new THREE.Shape(); s.moveTo(a, y0); s.lineTo(b, y0); s.lineTo(b, y1); s.lineTo(a, y1); s.closePath(); return s; };
    k.box(M, 1.7, 1.55, .61, 2.93, 1.25, 7.995); const s = rect(2.18, 3.79, .1, 1.205); s.holes.push(holePath(A)); k.add(M, new THREE.ExtrudeGeometry(s, D(.73)), 0, 0, 7.57); k.box('trim', 1.63, .07, .9, 2.985, 0, 7.86); k.box('bricklight', 1.62, .06, .88, 2.985, .07, 7.855, { r: .006 });
    const b = new THREE.Shape(archPts(B[1] - B[0] + .22, .13, Y[1] + .03, Y[2] + .11).map(([x, y]) => new THREE.Vector2(x + 2.94, y))); b.holes.push(holePath(A)); k.add('bricklight', new THREE.ExtrudeGeometry(b, D(.03)), 0, 0, 7.545);
    const h = new THREE.Shape(archPts(B[1] - B[0] + .02, .12, Y[1], Y[2] + .012).map(([x, y]) => new THREE.Vector2(x + 2.94, y))); h.holes.push(holePath({ t: 'arch', a: [B[0] + .01, B[1] - .01], y: [Y[0], Y[1], Y[2] - .01] })); k.add('soot', new THREE.ExtrudeGeometry(h, D(.68)), 0, 0, 7.58); k.box('soot', 1.0, .95, .03, 2.94, .1, 8.24); k.box('soot', .9, .012, .66, 2.94, .125, 7.92);
    for (const x of [-.14, .06, .2]) k.cyl('bark', .045, .05, .5, 3.02 + x, .15 + (x > .1 ? .08 : 0), 7.95 + x * .3, { rz: Math.PI / 2 - .12 }); for (const x of [2.72, 3.16]) k.box('iron', .02, .1, .34, x, .135, 7.9);
    k.box('greyoak', 1.61, .05, .3, 2.915, 1.205, 7.66, { r: .008 }); addEl('estructura', 'estufa', 'Estufa a leña|Wood fireplace', k.build()); colliders.push([2.16, 7.42, 3.8, 8.3]); }
  { const k = new Kit('cocina'); k.box('dark', 1.58, .012, .16, 6.58, 0, 3.17); addEl('estructura', 'umbral-cocina', 'Umbral de madera de la cocina|Kitchen wooden threshold', k.build()); }
  { const k = new Kit('hall'); k.box('wallHall', .05, .2, 1.1, 5.785, 2.645, 3.8); k.box('wallHall', .02, 2.8, .02, 5.768, 0, 4.352); addEl('estructura', 'dintel-pasillo', 'Dintel del pasillo|Hallway lintel', k.build()); }
  // Techo de la barbacoa
  { const k = new Kit('barbacoa'), an = Math.atan(.15), yy = u => 2.44 + (u - 20.2) * .15, W = 6.2, zc = 7.38; const slab = (m, u0, u1, v0, v1, t = .03, up = .14) => k.box(m, (u1 - u0) / Math.cos(an), t, v1 - v0, (u0 + u1) / 2, yy((u0 + u1) / 2) + up, (v0 + v1) / 2, { rz: an });
    slab('whitewood', 20.05, 24.4, 4.6, 10.5); slab('shadeRoof', 24.4, 27, 4.6, 10.5); slab('shadeRoof', 25.05, 27, 2.8, 4.6); slab('#dfe0dd/.6', 20, 24.4, 4.55, 10.5, .03, .18);
    for (let v = 4.82; v < 10.5; v += .91) slab('trim', 20.1, 26.85, v - .035, v + .035, .14, 0); for (const u of [24.4, 25.3, 26.2]) k.box('trim', .07, .1, 5.6, u, yy(u) + .02, 7.6); k.box('trim', .12, .16, 5.8, 20.56, 2.41, 7.6); k.box('trim', .1, .1, 2, 26, yy(26), 3.8);
    addEl('estructura', 'techo-barbacoa', 'Techo de la barbacoa|Barbecue roof', k.build()); for (const [u, v] of [[25.25, 4.82]]) colliders.push([u - .1, v - .1, u + .1, v + .1]); }
  { const k = new Kit(''), an = Math.atan(.32), rs = []; for (let v = .3; v < 3; v += .21) k.cyl('clayroof', .11, .11, 2.05, 26.03 + 1.02 * Math.sin(Math.PI / 2 - an) - .0, wcTop(26.03) + .12 + 1.02 * Math.sin(an), v, { rz: Math.PI / 2 + an, seg: 10 }); k.box('dark', 2, .04, 2.5, 26, wcTop(26) + .03, 1.65, { rz: an }); for (const v of [.6, 1.3, 2, 2.6]) k.box('dark', 2.1, .1, .07, 25.95, wcTop(25.95) - .06, v, { rz: an }); addEl('estructura', 'techo-bano-exterior', 'Techo de tejas del baño exterior|Outdoor bathroom tiled roof', k.build()); }
  // Cochera
  { const k = new Kit(''), yy = v => 2.62 + (v + 4.4) * .075, an = Math.atan(.075); for (let u = -.2; u <= 9.6; u += .98) k.box('dark', .09, .17, 4.5, u, yy(-2.2) - .12, -2.2, { rx: -an }); k.box('dark', 10.1, .2, .1, 4.7, yy(-4.35) - .28, -4.3); for (const u of [-.2, 2.25, 4.7, 7.15, 9.6]) { k.box('dark', .15, 2.6, .15, u, -.2, -4.3); colliders.push([u - .1, -4.4, u + .1, -4.2]); }
    const g = new THREE.PlaneGeometry(10.3, 4.6, 412, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 46) * .016); g.computeVertexNormals(); k.add('sheetRoof', g, 4.7, yy(-2.2) + .09, -2.2, { rx: -Math.PI / 2 - an }); k.box('whiteLac', .13, .12, 4.5, 9.86, 2.62, -2.2, { rx: -an }); k.rod('whiteLac', [9.86, 2.5, -4.4], [9.86, -.1, -4.36], .045); addEl('estructura', 'techo-cochera', 'Techo de la cochera|Carport roof', k.build()); }
  // Galponcito
  buildGalpon(Kit, addEl, colliders);
  // Muros linderos
  { const W = [['lindero-cochera', 'Muro lindero de la cochera|Carport boundary wall', 'stuccoRough', 'u', -4.8, [-3.0, 9.7], 1.64], ['lindero-quiebre', 'Muro lindero, quiebre|Boundary wall return', 'stuccoRough', 'v', 9.76, [-4.865, -4.44], 1.64], ['lindero-jardin', 'Muro lindero de ladrillo|Brick boundary wall', 'brick', 'u', -4.5, [9.7, 27], 1.95], ['lindero-fondo', 'Muro de fondo|Rear boundary wall', 'brick', 'v', 27.05, [-4.5, 10.5], 2.2], ['lindero-patio', 'Medianera del patio|Patio party wall', 'medianera', 'u', 10.5, [-.2, 10.3], 3.0], ['lindero-terraza', 'Medianera de la terraza|Terrace party wall', 'brick', 'u', 10.5, [10.3, 20.47], 2.95], ['lindero-frente', 'Muro lateral del frente|Front side wall', 'musgo', 'u', 11.85, [-24.95, -.1], 1.62], ['lindero-frente-2', 'Muro lateral, quiebre|Side wall return', 'musgo', 'v', -.17, [10.42, 11.8], 1.62]];
    for (const [id, n, m, ax, at, a, h] of W) { const k = new Kit(''), w = { ax, at, a, t: .15, y0: -.3, top: h, holes: [] }; solid(k, m, w); addEl('estructura', id, n, k.build()); const q = .075; colliders.push(ax === 'u' ? [a[0], at - q, a[1], at + q] : [at - q, a[0], at + q, a[1]]); } }
  colliders.push([-25.1, -4.6, -24.8, 11.9], [-25, -4.7, -3, -4.5], [-23.6, -4.6, -16.7, -3.45], [-16.7, -4.6, -13.2, -4.0], [-13.2, -4.6, -5.6, -3.45], [-5.8, -4.8, -2.5, -4.0]);
}

// ── Carpintería ───────────────────────────────────────────
export function buildOpenings(addEl) {
  for (const o of OPENINGS) {
    if (o.t === 'gap') continue; const W = o.a[1] - o.a[0], [y0, y1] = o.y, H = y1 - y0, rm = o.ext ? '' : o.room || '', F = new Kit(rm), G = new THREE.Group(), movers = [], z = (o.out || 1), fr = o.t === 'pvc' ? 'whiteLac' : 'black', gl = o.frost ? 'frosted' : 'glass';
    const piv = (x, zz, make, spec) => { const k = new Kit(rm); make(k); const g = k.build(); g.position.set(x, y0, zz); G.add(g); movers.push({ g, x, ...spec }); };
    const frame = (k, w, h, m, t = .05, d = .05, x = 0, y = 0, zz = 0) => { k.box(m, w, t, d, x, y, zz); k.box(m, w, t, d, x, y + h - t, zz); k.box(m, t, h, d, x - w / 2 + t / 2, y, zz); k.box(m, t, h, d, x + w / 2 - t / 2, y, zz); };
    const bars = () => { if (!o.bars) return; const zz = z * (o.t === 'slide' ? .1 : .085), n = Math.round(W / .125); for (let i = 0; i <= n; i++) { const x = -W / 2 + .02 + i * (W - .04) / n; F.box('iron', .014, H - .03, .014, x, y0 + .015, zz); if (i % 1 === 0) F.sph('iron', .016, x, y0 + H * .3 + (i % 3 - 1) * .05, zz, { seg: 6, seg2: 4 }); } for (const q of [.015, H * .33, H - .03]) F.box('iron', W, .014, .02, 0, y0 + q, zz); };
    if (['win', 'pvc', 'slide'].includes(o.t)) {
      const n = o.panes || 2, w = W / n + .03; frame(F, W, H, fr, .045, .11, 0, y0); { const c = (o.a[0] + o.a[1]) / 2, ri = [.35, -.35].map(q => o.ax === 'u' ? roomAt(c, o.at + q) : roomAt(o.at + q, c)).find(Boolean) || '', R = new Kit(ri); frame(R, W - .004, H - .004, 'trim', .004, .206, 0, y0 + .002); G.add(R.build()); } if (o.t !== 'slide') F.box(o.t === 'pvc' ? 'trim' : 'greyoak', W, .025, .106, 0, y0 - .012, -z * .1);
      for (let i = 0; i < n; i++) { const x = -W / 2 + W / n * (i + .5), last = i === n - 1; piv(x, last ? .022 : -.022, k => { frame(k, w, H - .06, fr, .05, .035, 0, .03); k.box(gl, w - .08, H - .14, .008, 0, .07, 0); if (o.t === 'slide') k.box('black', .02, .16, .05, last ? -w / 2 + .03 : w / 2 - .03, 1, 0); }, last && n > 1 ? { slide: -W / n * .96 } : {}); }
      bars(); if (o.shutter) { F.box('whiteLac', W + .1, .2, .13, 0, y1 - .02, z * .12); F.box('whiteLac', .05, H, .06, -W / 2 - .02, y0, z * .1); F.box('whiteLac', .05, H, .06, W / 2 + .02, y0, z * .1); F.box('whiteLac', W + .1, .04, .08, 0, y0 - .04, z * .11); }
    } else if (o.t === 'fixed') { frame(F, W, H, 'black', .05, .06, 0, y0); F.box('glass', W - .08, H - .08, .01, 0, y0 + .04, 0); }
    else if (o.t === 'arch') { const f = holeRing(W, y0, o.y[1], o.y[2], .06), g = new THREE.ExtrudeGeometry(f, { depth: .06, bevelEnabled: false }); F.add('black', g, 0, 0, -z * .06 - .03); const s = new THREE.Shape(); archPts(W - .05, y0 + .03, o.y[1], o.y[2] - .03).forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); F.add('glass', new THREE.ShapeGeometry(s), 0, 0, -z * .06);
      // banda ocre alrededor, mochetas y alféizar
      const ex = (s, z0, d) => F.add('stuccoDark', new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), 0, 0, z > 0 ? z0 : -z0 - d), b = new THREE.Shape(), h = new THREE.Path(); archPts(W + .4, y0 - .15, o.y[1] + .1, o.y[2] + .19).forEach(([a, c], i) => i ? b.lineTo(a, c) : b.moveTo(a, c)); archPts(W - .024, y0 + .005, o.y[1], o.y[2] - .012).forEach(([a, c], i) => i ? h.lineTo(a, c) : h.moveTo(a, c)); b.holes.push(h);
      ex(b, .102, .018); ex(holeRing(W, y0, o.y[1], o.y[2], .012), -.03, .13); }
    else if (o.t === 'port') { const cy = (y0 + y1) / 2; F.tor('trim', W / 2, .035, 0, cy, 0); F.tor('trim', W / 2, .03, 0, cy, z * .1); F.cyl('glass', W / 2, W / 2, .01, 0, cy, 0, { rx: Math.PI / 2, seg: 32 }); }
    else if (o.t === 'door' || o.t === 'metal') {
      const m = o.t === 'metal' ? '#5a4238/.6' : 'trim', T = .2; for (const s of [-1, 1]) { F.box(m, .05, y1, T, s * (W / 2 - .025), 0, 0); if (o.t === 'door') for (const q of [-1, 1]) F.box('trim', .07, y1 + .05, .015, s * (W / 2 + .02), 0, q * .1); } F.box(m, W, .05, T, 0, y1 - .05, 0); if (o.t === 'door') for (const q of [-1, 1]) F.box('trim', W + .11, .07, .015, 0, y1 - .01, q * .1);
      const h = o.hinge || 1, w = W - .1; piv(h * (W / 2 - .05), 0, k => { const c = -h * w / 2; if (o.t === 'metal') { k.box(m, w, 1.1, .035, c, .01, 0); k.box(m, w, y1 - 1.8, .035, c, 1.75, 0); frame(k, w, y1 - .07, m, .06, .036, c, .01); k.box('frosted', w - .1, .66, .01, c, 1.1, 0); } else { k.box('trim', w, y1 - .06, .035, c, .01, 0); for (const [a, b] of [[.12, .72], [.98, y1 - 1.2]]) for (const q of [-1, 1]) { frame(k, w - .2, b, '#e4e1da/.5', .018, .01, c, a, q * .02); } } for (const q of [-1, 1]) { k.cyl('steel', .025, .025, .012, -h * (w - .07), .98, q * .024, { rx: Math.PI / 2 }); k.box('steel', .11, .016, .016, -h * (w - .12), .975, q * .05); } }, { rot: (o.dir || 1) * h * 1.5 }); }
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
