// Registro de elementos: qué es fijo, qué se puede sacar, y el estado guardado de cada uno.
import * as THREE from 'three';
import { Kit, retone, baseColor, clip, material, rng, lit, wall, WL } from './kit.js';
import { buildStructure, buildOpenings, zoneAt, WALLS, OPENINGS, HTOP, ROOMS } from './plan.js';
import { ITEMS } from './items.js';
import { buildSite } from './garden.js';
import { scene, shadowsDirty, refreshLight, roofClip, hidden } from './engine.js';
const D2R = Math.PI / 180;
export const els = new Map(), world = new THREE.Group(); scene.add(world);
// Categorías · lock: no se mueve ni se saca · edit: se puede sacar o cambiar de color, no mover
export const CATS = { objetos: { n: 'Objetos sueltos|Loose objects' }, muebles: { n: 'Muebles|Furniture' }, plantas: { n: 'Plantas|Plants' }, vehiculos: { n: 'Vehículos|Vehicles' }, fijos: { n: 'Instalaciones|Fixtures', edit: 1 }, aberturas: { n: 'Aberturas|Doors & windows', lock: 1 }, estructura: { n: 'Estructura|Structure', lock: 1 }, terreno: { n: 'Terreno|Grounds', lock: 1 } };
const ROOFS = ['azotea', 'chimenea', 'techo-barbacoa', 'alero-barbacoa', 'techo-cochera', 'techo-deposito', 'techo-bano-exterior', 'galponcito'];
const KEY = 'casa3d.v1'; const blank = () => ({ hide: {}, move: {}, tint: {}, open: {}, copies: [] });
export let state = blank(); const undoStack = [];
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { } };
const structureRoom = { 'estufa': 'living', 'galponcito': 'galpon', 'galpon-paredes': 'galpon' };

function tag(e) { e.obj.traverse(o => { o.userData.el = e.id; }); }
function register(cat, id, n, obj, extra = {}) { const e = { id, cat, n: n.split('|'), obj, room: '', ...extra }; tag(e); world.add(obj); els.set(id, e); return e; }
function make(def, id = def.id) {
  const k = new Kit(def.r); def.f(k); const inner = k.build(), g = new THREE.Group(); g.add(inner); const e = { u: def.u, v: def.v, a: def.a };
  if (!def.u && !def.v) { const c = new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3()); inner.position.set(-c.x, 0, -c.z); e.u = c.x; e.v = c.z; }
  const el = register(def.c, id, def.n, g, { room: def.r, def, home: e, main: k.main, y: def.y, hang: def.hang }); place(el, e); return el;
}
function place(e, p) { e.u = p.u; e.v = p.v; e.a = p.a; e.obj.position.set(p.u, e.y, p.v); e.obj.rotation.y = p.a * D2R; e.obj.updateMatrixWorld(true); }
const caps = new THREE.Group(); world.add(caps);

export const PASOS = () => ITEMS.length + 3; export function* buildModel() { // cada yield es un paso para el cartel de carga
  buildStructure((cat, id, n, obj) => { const e = register(cat, id, n, obj, { room: structureRoom[id] || (id.startsWith('piel-') ? id.slice(5) : '') }); if (ROOFS.includes(id)) obj.traverse(o => { if (o.isMesh) { const u = o.material.userData, m = o.material.clone(); m.userData = u; if (!u.room) lit(m); m.clippingPlanes = roofClip; o.material = m; e.roof = 1; } }); });
  yield; buildOpenings((cat, id, n, obj, _, x) => { const o = OPENINGS.find(q => q.id === id), c = o.a[0] / 2 + o.a[1] / 2, e = register(cat, id, n, obj, { ...x, op: o, room: o.room || nearRoom(o), t: x.open ? 1 : 0, def0: x.open }); e.cx = o.ax === 'u' ? c : o.at; e.cz = o.ax === 'u' ? o.at : c; });
  yield; buildSite((cat, id, n, obj) => { register(cat, id, n, obj, { room: 'fondo' }); if (id === 'vecinos') obj.traverse(o => { if (o.isMesh) { const u = o.material.userData; o.material = o.material.clone(); o.material.userData = u; lit(o.material); o.material.clippingPlanes = null; } }); });
  for (const d of ITEMS) { yield; if (d.f) make(d); }
  world.updateMatrixWorld(true); supports();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) state = { ...blank(), ...s }; if (s && !s.v) delete state.open['ventanal-barbacoa']; state.v = 1; } catch { } apply();
}
function nearRoom(o) { const c = (o.a[0] + o.a[1]) / 2; for (const s of [.35, -.35]) { const r = o.ax === 'u' ? zoneAt(c, o.at + s) : zoneAt(o.at + s, c); if (ROOMS[r]) return r; } return 'living'; }
// Lo que está apoyado sobre un mueble se mueve y se guarda junto con él.
function supports() {
  const L = [...els.values()].filter(e => e.def); for (const e of L) e.box = new THREE.Box3().setFromObject(e.obj);
  for (const a of L) { if (a.hang || a.y < .04) continue; const c = a.box.getCenter(new THREE.Vector3()); let best = null, bs = 1e9; for (const b of L) { if (b === a || b.hang || !['muebles', 'fijos'].includes(b.cat) || b.y > a.y - .02) continue; const B = b.box; if (c.x < B.min.x - .05 || c.x > B.max.x + .05 || c.z < B.min.z - .05 || c.z > B.max.z + .05 || a.y > B.max.y + .06) continue; const s = (B.max.x - B.min.x) * (B.max.z - B.min.z); if (s < bs) { bs = s; best = b; } } if (best) a.on = best.id; }
}
export const childrenOf = id => [...els.values()].filter(e => e.on === id);
export function visible(e) { let x = e; for (let i = 0; x && i < 5; i++) { if (state.hide[x.id]) return false; x = x.on && els.get(x.on); } return true; }

export function apply() { // vuelca el estado guardado en la escena
  for (const e of [...els.values()]) if (e.copy && !state.copies.some(c => c.id === e.id)) { world.remove(e.obj); els.delete(e.id); }
  for (const c of state.copies) if (!els.has(c.id) && els.get(c.of)) { const e = make(els.get(c.of).def, c.id); e.copy = c.of; }
  for (const e of els.values()) {
    if (e.def) { const p = state.move[e.id] || e.home; place(e, p); const z = zoneAt(e.u, e.v), r = state.move[e.id] && z ? z : e.def.r, t = state.tint[e.id] || ''; if (r !== e.room || t !== (e.tint || '')) { e.room = r; e.tint = t; retone(e.obj, r, t); } }
    if (e.movers) { e.open = state.open[e.id] ?? e.def0; if (e.passable !== undefined && e.t === undefined) e.t = 0; }
    if (!CATS[e.cat].lock) e.obj.visible = visible(e);
  }
  wallLights();
  shadowsDirty(); refreshLight(120); onApply();
}
// las luces de pared alumbran desde donde está cada aplique; la del pórtico es parte del techito
function wallLights() { const L = [...els.values()].filter(e => e.id.startsWith('luzpared-') && visible(e)).map(e => { const a = e.a * D2R, n = [Math.sin(a), Math.cos(a)]; return [e.u + n[0] * .1, e.y, e.v + n[1] * .1, 4, n[0], 0, n[1], 1]; }); L.unshift([-.6, 2.34, 2.28, 3, 0, 0, 0, 0]); for (let i = 0; i < WL; i++) { const l = L[i]; wall.wlP.value[i].set(...(l ? l.slice(0, 4) : [0, 0, 0, 0])); wall.wlN.value[i].set(...(l ? l.slice(4) : [0, 0, 0, 0])); } }
let onApply = () => { }; export const onModel = f => onApply = f;
export function commit(fn) { undoStack.push(JSON.stringify(state)); if (undoStack.length > 80) undoStack.shift(); fn(state); save(); apply(); }
export function undo() { const s = undoStack.pop(); if (!s) return false; state = JSON.parse(s); save(); apply(); return true; }
export const canUndo = () => undoStack.length > 0, nUndo = () => undoStack.length;
export const canMove = e => !!e.def && !CATS[e.cat].lock && !CATS[e.cat].edit;
export const canEdit = e => !!e.def;
export const colorOf = e => e.tint || (e.main ? baseColor(e.main) : '');
export const colorable = e => !!(e.def && e.main);
export function reset() { commit(s => { Object.assign(s, blank()); }); }
export const setHide = (ids, h) => commit(s => ids.forEach(i => { if (h) s.hide[i] = 1; else { delete s.hide[i]; let p = els.get(i)?.on; while (p) { delete s.hide[p]; p = els.get(p)?.on; } } }));
export function moveTo(id, p) { commit(s => { const e = els.get(id), o = { u: e.u0 ?? e.u, v: e.v0 ?? e.v, a: e.a0 ?? e.a }; group(e).forEach(x => { const q = carried(x, o, p); s.move[x.id] = q; }); }); }
const group = e => { const out = [e]; for (let i = 0; i < out.length; i++) out.push(...childrenOf(out[i].id).filter(c => !out.includes(c))); return out; };
function carried(x, o, p) { const X = x.u0 ?? x.u, Z = x.v0 ?? x.v, A = x.a0 ?? x.a, d = (p.a - o.a) * D2R, du = X - o.u, dv = Z - o.v; return { u: +(p.u + du * Math.cos(d) + dv * Math.sin(d)).toFixed(3), v: +(p.v - du * Math.sin(d) + dv * Math.cos(d)).toFixed(3), a: Math.round((A + p.a - o.a) * 10) / 10 }; }
export function dragStart(id) { group(els.get(id)).forEach(x => { x.u0 = x.u; x.v0 = x.v; x.a0 = x.a; }); }
export function dragTo(id, p) { const e = els.get(id), o = { u: e.u0, v: e.v0, a: e.a0 }; group(e).forEach(x => place(x, carried(x, o, p))); shadowsDirty(); }
export function dragEnd(id, p) { p ? moveTo(id, p) : 0; group(els.get(id)).forEach(x => { delete x.u0; delete x.v0; delete x.a0; }); if (!p) apply(); }
export function duplicate(id) { const e = els.get(id), n = id.replace(/~\d+$/, '') + '~' + Date.now().toString(36).slice(-5).replace(/\D/g, '1') + (state.copies.length); commit(s => { s.copies.push({ id: n, of: e.copy || id }); s.move[n] = { u: e.u + .5, v: e.v + .3, a: e.a }; if (s.tint[id]) s.tint[n] = s.tint[id]; }); return n; }

// ── Puertas y corredizas ──────────────────────────────────
export function animateDoors(dt, cam) { // cam: posición al caminar, para abrir al pasar
  let moving = false; for (const e of els.values()) { if (!e.movers) continue; const near = cam && e.passable && (e.op.paso1 ? cam.x > e.op.paso1[0] && cam.x < e.op.paso1[1] && Math.abs(cam.z - e.cz) < .42 : Math.hypot(cam.x - e.cx, cam.z - e.cz) < 1.25), goal = e.open || near ? 1 : 0; if (Math.abs(goal - e.t) < .002 && e.done === goal) continue; e.t += (goal - e.t) * Math.min(1, dt * 6); if (Math.abs(goal - e.t) < .004) { e.t = goal; e.done = goal; refreshLight(250, e.room); } moving = true; for (const m of e.movers) { if (m.rot) m.g.rotation.y = m.rot * e.t; if (m.slide) m.g.position.x = m.x + m.slide * e.t; } } if (moving) shadowsDirty(); return moving;
}
export function initDoors() { for (const e of els.values()) if (e.movers) { e.t = e.open ? 1 : 0; e.done = e.t; for (const m of e.movers) { if (m.rot) m.g.rotation.y = m.rot * e.t; if (m.slide) m.g.position.x = m.x + m.slide * e.t; } } }

// ── Corte horizontal ──────────────────────────────────────
export let cutY = 1e4; const capMat = new THREE.MeshBasicMaterial({ color: '#2c2f31' }); hidden.push(caps);
export function setCut(y) {
  cutY = y || 1e4; clip[0].constant = cutY; roofClip[0].constant = cutY > 100 ? 1e4 : Math.min(cutY, 1.9) - (cutY < 100 ? 3 : 0); caps.children.forEach(c => c.geometry.dispose()); caps.clear(); if (cutY > 100) return;
  for (const w of WALLS) { const top = u => w.topf ? w.topf(u) : w.top ?? (w.in ? 2.9 : HTOP), cuts = OPENINGS.filter(o => o.ax === w.ax && Math.abs(o.at - w.at) < .22 && cutY > o.y[0] && cutY < (o.y[2] || o.y[1]) && o.a[0] > w.a[0] - .05 && o.a[1] < w.a[1] + .05).map(o => o.a).sort((a, b) => a[0] - b[0]); let s = w.a[0]; for (const [a, b] of [...cuts, [w.a[1], 0]]) { const L = a - s; if (L > .01 && top((a + s) / 2) > cutY) { const g = new THREE.PlaneGeometry(w.ax === 'u' ? L : w.t, w.ax === 'u' ? w.t : L); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, capMat); m.position.set(w.ax === 'u' ? (a + s) / 2 : w.at, cutY - .003, w.ax === 'u' ? w.at : (a + s) / 2); caps.add(m); } s = b; } }
}
// ── Sol directo por abertura ──────────────────────────────
let occ = null; const ray = new THREE.Raycaster();
export function sunHours(e, sampler) { // sampler(h) → vector al sol o null
  const o = e.op; if (!o || o.t === 'gap') return null; const s = o.ax === 'u' ? o.at : -o.at; const n = new THREE.Vector3(o.ax === 'u' ? 0 : -(o.out || 0), 0, o.ax === 'u' ? (o.out || 0) : 0); if (!o.out) return null;
  occ ||= [...els.values()].filter(x => x.cat === 'estructura' && !x.id.startsWith('piel-') || x.id === 'vecinos').flatMap(x => { const L = []; x.obj.traverse(m => { if (m.isMesh && m.castShadow) L.push(m); }); return L; });
  const P = new THREE.Vector3(e.cx, (o.y[0] + o.y[1]) / 2, e.cz).addScaledVector(n, .22), out = []; let a = null; const w = (o.a[1] - o.a[0]) * .33, S = [0, -w, w].map(q => P.clone().add(o.ax === 'u' ? new THREE.Vector3(q, 0, 0) : new THREE.Vector3(0, 0, q))); for (let h = 4; h <= 21; h += 1 / 6) { const d = sampler(h); let lit = false; if (d && d.dot(n) > .03) { ray.far = 80; lit = S.some(p => { ray.set(p, d); return !ray.intersectObjects(occ, false).length; }); } if (lit && a === null) a = h; if (!lit && a !== null) { if (h - a > .2) out.push([a, h]); a = null; } } return out.reduce((r, x) => { const l = r[r.length - 1]; if (l && x[0] - l[1] < .7) l[1] = x[1]; else r.push(x); return r; }, []);
}
