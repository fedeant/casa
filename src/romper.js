// Rotura de verdad: cada impacto es un puñado de «mordiscos» (cuerpos convexos irregulares). A lo que tocan se le recorta la malla,
// se tapa el corte con el material de adentro y saltan cascotes. La malla original no se rehace: se anulan sus triángulos y los restos van a una malla chica al lado.
import * as THREE from 'three';
const V3 = THREE.Vector3, R = Math.random, EPS = 1e-5, PARED = /^(stucco|core|wall|facade|stone|porticolado|medianera|block|paredgalpon|trim$|ceiling)/;

// ── Geometría ─────────────────────────────────────────────
// polígonos: lista de vértices [x,y,z, nx,ny,nz, u,v]
const mezcla = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), dist = (p, v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2] - p[3];
function partir(P, pl) { // → [adentro, afuera]; null si no hay nada de ese lado
  const d = P.map(v => dist(pl, v)); let mx = -1e9, mn = 1e9; for (const x of d) { mx = Math.max(mx, x); mn = Math.min(mn, x); } if (mx <= EPS) return [P, null]; if (mn >= -EPS) return [null, P];
  const A = [], B = []; for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = d[i], b = d[j]; if (a <= 0) A.push(P[i]); if (a >= 0) B.push(P[i]); if (a < 0 && b > 0 || a > 0 && b < 0) { const m = mezcla(P[i], P[j], a / (a - b)); A.push(m); B.push(m); } } return [A.length > 2 ? A : null, B.length > 2 ? B : null];
}
const areaDe = P => { let s = 0; for (let i = 2; i < P.length; i++) { const a = P[0], b = P[i - 1], c = P[i], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };
const cajaDe = L => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const v of L) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], v[i]); b[i + 3] = Math.max(b[i + 3], v[i]); } return b; }, une = B => { const b = [...B[0]]; for (const c of B) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], c[i]); b[i + 3] = Math.max(b[i + 3], c[i + 3]); } return b; };
const tocan = (a, b) => a[0] <= b[3] && a[3] >= b[0] && a[1] <= b[4] && a[4] >= b[1] && a[2] <= b[5] && a[5] >= b[2];
const dentro = (l, p, e = 0) => { const b = l.box; if (p[0] < b[0] || p[0] > b[3] || p[1] < b[1] || p[1] > b[4] || p[2] < b[2] || p[2] > b[5]) return false; for (const q of l.P) if (dist(q, p) > e) return false; return true; };
// mordisco: elipsoide tallado con planos. ra: radio a lo largo de «eje»; r: en las otras direcciones
function mordisco(c, r, ra, eje, N = 15, fondo) { // fondo: altura de la que no pasa
  const P = [], g = R() * 6.28, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), n = new V3(); for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, s = Math.sqrt(1 - y * y), a = i * 2.39996 + g; n.set(Math.cos(a) * s, y, Math.sin(a) * s).applyQuaternion(q); const k = n.dot(eje), h = Math.sqrt(r * r * (1 - k * k) + ra * ra * k * k) * (.76 + R() * .3); P.push([n.x, n.y, n.z, n.dot(c) + h]); } if (fondo !== undefined) P.push([0, -1, 0, -fondo]);
  const F = P.map((p, i) => { n.set(p[0], p[1], p[2]); const u = new V3(Math.abs(n.y) > .8 ? 1 : 0, Math.abs(n.y) > .8 ? 0 : 1, 0).cross(n).normalize(), v = n.clone().cross(u), o = c.clone().addScaledVector(n, p[3] - n.dot(c)), S = 3 * Math.max(r, ra); let f = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => o.clone().addScaledVector(u, a * S).addScaledVector(v, b * S).toArray()); for (let j = 0; f && j < P.length; j++) if (j !== i) f = partir(f, P[j])[0]; return f; });
  return { P, F, box: cajaDe(F.flatMap(f => f || [])) };
}
function aLocal(l, m, inv) { // m: matrixWorld de la malla
  const e = m.elements, v = new V3(), F = l.F.map(f => f && f.map(p => v.fromArray(p).applyMatrix4(inv).toArray())); return { P: l.P.map(([a, b, c, d]) => [a * e[0] + b * e[1] + c * e[2], a * e[4] + b * e[5] + c * e[6], a * e[8] + b * e[9] + c * e[10], d - a * e[12] - b * e[13] - c * e[14]]), F, box: cajaDe(F.flatMap(f => f || [])) };
}
function lector(g) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; return i => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), u ? u.getX(i) : 0, u ? u.getY(i) : 0]; }
function armar(V, uv) { const n = V.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = uv && new Float32Array(n * 2), I = new Uint32Array(n); V.forEach((v, i) => { I[i] = i; for (let j = 0; j < 3; j++) { P[i * 3 + j] = v[j]; N[i * 3 + j] = v[j + 3]; } if (uv) { U[i * 2] = v[6]; U[i * 2 + 1] = v[7]; } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }
const abanico = (P, out) => { for (let i = 2; i < P.length; i++) out.push(P[0], P[i - 1], P[i]); };

// Recorta una malla. → { quita: triángulos anulados, queda: vértices nuevos, area, puntos }
function recortar(g, L, omite) {
  const I = g.index.array, A = g.attributes.position.array, box = une(L.map(l => l.box)), lee = lector(g), quita = [], queda = [], puntos = []; let area = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2]; if (a === b) continue; const i = a * 3, j = b * 3, k = c * 3; let f = false; for (let q = 0; q < 3; q++) { const x = A[i + q], y = A[j + q], z = A[k + q]; if (x < box[q] && y < box[q] && z < box[q] || x > box[q + 3] && y > box[q + 3] && z > box[q + 3]) { f = true; break; } } if (f || omite && omite(A[i + 1], A[j + 1], A[k + 1])) continue;
    let polis = [[lee(a), lee(b), lee(c)]], tocado = false; for (const l of L) { const sig = []; for (const P of polis) { let ins = P; const out = []; if (tocan(cajaDe(P), l.box)) for (const pl of l.P) { const [x, y] = partir(ins, pl); if (y) out.push(y); ins = x; if (!ins) break; } else ins = null; if (!ins) { sig.push(P); continue; } tocado = true; const s = areaDe(ins); area += s; if (s > 1e-6) puntos.push([ins, s]); sig.push(...out); } polis = sig; }
    if (tocado) { quita.push(t); for (const P of polis) if (areaDe(P) > 1e-8) abanico(P, queda); }
  } return quita.length ? { quita, queda, area, puntos } : null;
}
// ¿El punto está adentro del material? Se cuenta por cuántas caras sale, para los dos lados.
function macizo(g, I, box, eje) {
  const b = (eje + 1) % 3, c = (eje + 2) % 3, A = g.attributes.position.array, T = []; for (let t = 0; t < I.length; t += 3) { const i = I[t] * 3, j = I[t + 1] * 3, k = I[t + 2] * 3; if (Math.max(A[i + b], A[j + b], A[k + b]) < box[b] || Math.min(A[i + b], A[j + b], A[k + b]) > box[b + 3] || Math.max(A[i + c], A[j + c], A[k + c]) < box[c] || Math.min(A[i + c], A[j + c], A[k + c]) > box[c + 3]) continue; const D = (A[j + b] - A[i + b]) * (A[k + c] - A[i + c]) - (A[k + b] - A[i + b]) * (A[j + c] - A[i + c]); if (Math.abs(D) > 1e-10) T.push([A[i + b], A[i + c], A[j + b], A[j + c], A[k + b], A[k + c], A[i + eje], A[j + eje], A[k + eje], D]); }
  // grilla para no recorrer todos los triángulos por cada punto
  const G = 24, bx = box[b], cx = box[c], sb = G / (box[b + 3] - bx + 1e-6), sc = G / (box[c + 3] - cx + 1e-6), li = x => Math.max(0, Math.min(G - 1, Math.floor(x))), grilla = Array.from({ length: G * G }, () => []); for (const t of T) { const i0 = li((Math.min(t[0], t[2], t[4]) - bx) * sb - .01), i1 = li((Math.max(t[0], t[2], t[4]) - bx) * sb + .01), j0 = li((Math.min(t[1], t[3], t[5]) - cx) * sc - .01), j1 = li((Math.max(t[1], t[3], t[5]) - cx) * sc + .01); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) grilla[i * G + j].push(t); }
  return p => { const x = p[b] + 1.31e-5, y = p[c] + 2.17e-5, z = p[eje]; let up = 0, dn = 0; for (const t of grilla[li((x - bx) * sb) * G + li((y - cx) * sc)]) { const u = ((t[2] - x) * (t[5] - y) - (t[4] - x) * (t[3] - y)) / t[9], v = ((t[4] - x) * (t[1] - y) - (t[0] - x) * (t[5] - y)) / t[9], w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const h = u * t[6] + v * t[7] + w * t[8], s = t[9] > 0 ? 1 : -1; if (h > z) up += s; else dn -= s; } return up > 0 && dn > 0; };
}
// Interior del corte: las caras de los mordiscos que quedan adentro del material
function tapa(L, es, out, fino = .065) {
  L.forEach((l, li) => { const memo = new Map(), ok = p => { const k = (Math.round((p[0] - l.box[0]) * 1e4) + 64) * 1073741824 + (Math.round((p[1] - l.box[1]) * 1e4) + 64) * 32768 + Math.round((p[2] - l.box[2]) * 1e4) + 64; let r = memo.get(k); if (r === undefined) { r = !L.some((o, i) => i !== li && dentro(o, p, -1e-5)) && es(p); memo.set(k, r); } return r; };
    const corte = (a, b) => { for (let i = 0; i < 8; i++) { const m = mezcla(a, b, .5); if (ok(m)) a = m; else b = m; } return a; };
    l.F.forEach((f, fi) => { if (!f) return; const [nx, ny, nz] = l.P[fi], nl = Math.hypot(nx, ny, nz), N = [-nx / nl, -ny / nl, -nz / nl], ax = Math.abs(N[0]), ay = Math.abs(N[1]), az = Math.abs(N[2]);
      const pon = T => { const r = N.map(x => x + (R() - .5) * .5), m = Math.hypot(...r), [a, b, c] = T, cr = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), cs = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), ct = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (cr * N[0] + cs * N[1] + ct * N[2] < 0) T = [a, c, b]; for (const p of T) out.push([p[0], p[1], p[2], r[0] / m, r[1] / m, r[2] / m, ...(ay >= ax && ay >= az ? [p[0], p[2]] : ax > az ? [p[2], p[1]] : [p[0], p[1]])]); };
      const tri = (a, b, c, d) => { const e = [[a, b, c], [b, c, a], [c, a, b]].map(q => [Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1], q[0][2] - q[1][2]), q]).sort((x, y) => y[0] - x[0])[0]; if (e[0] > fino && d < 12) { const [p, q, r] = e[1], m = mezcla(p, q, .5); tri(p, m, r, d + 1); tri(m, q, r, d + 1); return; }
        const V = [a, b, c], K = V.map(ok), n = K[0] + K[1] + K[2]; if (n === 3) pon(V); else if (n) { const s = n === 1 ? K.indexOf(true) : K.indexOf(false), A = V[s], B = V[(s + 1) % 3], D = V[(s + 2) % 3]; if (n === 1) pon([A, corte(A, B), corte(A, D)]); else { const x = corte(B, A), y = corte(D, A); pon([x, B, D]); pon([x, D, y]); } } };
      for (let i = 2; i < f.length; i++) tri(f[0], f[i - 1], f[i], 0); }); });
}

// ── Cascotes ──────────────────────────────────────────────
const FORMA = Array.from({ length: 5 }, (_, s) => { const g = new THREE.BoxGeometry(1, .7, .8).toNonIndexed(), p = g.attributes.position, u = g.attributes.uv, h = (i, k) => { const x = Math.sin((i * 7 + k * 13 + s * 31) * 12.9898) * 43758.5; return (x - Math.floor(x) - .5) * .55; }; for (let i = 0; i < p.count; i++) { const c = (p.getX(i) > 0 ? 1 : 0) + (p.getY(i) > 0 ? 2 : 0) + (p.getZ(i) > 0 ? 4 : 0); p.setXYZ(i, p.getX(i) + h(c, 0), p.getY(i) + h(c, 1), p.getZ(i) + h(c, 2)); u.setXY(i, p.getX(i) * .1, (p.getY(i) + p.getZ(i)) * .1); } g.computeVertexNormals(); return g; });
const HOJA = new THREE.ShapeGeometry(new THREE.Shape([[0, -1], [.3, -.35], [.24, .4], [0, 1], [-.26, .3], [-.28, -.4]].map(p => new THREE.Vector2(...p)))), VID = (() => { const s = new THREE.Shape([[-.6, -.5], [.8, -.3], [.1, .9]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); return g; })();

export function romper({ C, alRomper }) {
  const { eng, M, colliders, floorY, material } = C, suelto = new THREE.Group(); eng.scene.add(suelto);
  const info = new WeakMap(), hist = [], cascos = [], caen = [], base = colliders.map(c => [...c]), pozos = [], pozoMallas = [], POZO = { id: 'pozo', cat: 'terreno' }; let quieta = true;
  const dato = m => { let d = info.get(m); if (!d) info.set(m, d = { orig: null, lob: [], p: null, c: null }); return d; };
  const esVidrio = m => m.transparent && !/^(net|water)$/.test(m.userData.base || ''), esHoja = m => m.alphaTest > 0 || m.userData.hook;
  const visible = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const mallas = (e, f) => e.obj.traverseVisible(m => { if (m.isMesh && m.geometry.index) f(m); });

  function primero(ray) { for (const h of ray.intersectObjects([M.world, ...pozoMallas], true)) { if (pozoMallas.includes(h.object)) { h.e = POZO; h.n = new V3(0, 1, 0); return h; } const e = M.els.get(h.object.userData.el); if (!e || e.id === 'agua' || !visible(h.object)) continue; h.e = e; h.n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (h.n.dot(ray.ray.direction) > 0) h.n.negate(); return h; } return null; }

  // cambia la geometría de una malla auxiliar dejando anotado cómo estaba
  function poner(H, m, V, uv) { if (!H.geos.some(x => x[0] === m)) H.geos.push([m, m.geometry]); m.geometry.dispose(); m.geometry = armar(V, uv); }
  function auxiliar(H, src, mat, e) { const m = new THREE.Mesh(armar([], true), mat); m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale); m.castShadow = src.castShadow; m.receiveShadow = true; m.renderOrder = src.renderOrder; m.userData = { el: e.id, aux: 1, main: mat === src.material && src.userData.main }; src.parent.add(m); m.updateMatrixWorld(true); H.nuevas.push(m); return m; }
  const vertices = (g, quita) => { const l = lector(g), I = g.index.array, q = new Set(quita), V = []; for (let t = 0; t < I.length; t += 3) if (!q.has(t) && I[t] !== I[t + 1]) V.push(l(I[t]), l(I[t + 1]), l(I[t + 2])); return V; };

  function golpe(h, dir, tipo) {
    const maza = tipo === 'maza', p = h.point, n = h.n, e0 = h.e, piso = n.y > .7 && p.y < .14 && (!e0.def || p.y < .1), H = { idx: [], geos: [], nuevas: [], lobs: [], ocultas: [], ys: [], cascos: [], n: M.nUndo(), mundo: [], pozos: pozos.length, areas: [] };
    const bajoTecho = piso && !!C.envDe(C.zoneAt(p.x, p.z)); // adentro no se llega al terreno de abajo
    // forma del impacto
    const eje = piso ? new V3(0, 1, 0) : dir.clone().lerp(n.clone().negate(), .5).normalize(), u = new V3(Math.abs(eje.y) > .8 ? 1 : 0, Math.abs(eje.y) > .8 ? 0 : 1, 0).cross(eje).normalize(), v = eje.clone().cross(u), L = [], r = maza ? .15 : .33, ra = piso ? (maza ? .07 : bajoTecho ? .11 : .15) : maza ? .13 : .42, c = p.clone().addScaledVector(eje, piso ? 0 : maza ? .015 : .1); const fondo = f => piso ? p.y - ra * f : undefined; L.push(mordisco(c, r, ra, eje, 18, fondo(1)));
    const k = maza ? 2 : 5, g = R() * 6; for (let i = 0; i < k; i++) { const a = g + i * 6.283 / k + R() * .5, d = r * (.8 + R() * .25), s = r * (.38 + R() * .24); L.push(mordisco(c.clone().addScaledVector(u, Math.cos(a) * d).addScaledVector(v, Math.sin(a) * d), s, piso ? ra * .75 : ra * (.7 + R() * .3), eje, 11, fondo(.6 + R() * .3))); }
    const Lv = [mordisco(c, r * (maza ? 2.4 : 2), ra, eje, 13, fondo(1))], box = une([...L, ...Lv].map(l => l.box)), caja = new THREE.Box3(new V3(...box.slice(0, 3)), new V3(...box.slice(3))), bola = new THREE.Sphere(), toca = [], inv = new THREE.Matrix4(); let vidrio = false, hay = 0;
    for (const e of M.els.values()) { if (e.id === 'agua' || bajoTecho && e.cat === 'terreno' || !visible(e.obj)) continue; mallas(e, m => { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); bola.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (caja.intersectsSphere(bola)) toca.push([e, m]); }); } // las auxiliares cuelgan del mismo grupo: entran solas
    pozoMallas.forEach(m => { if (m.visible) toca.push([null, m]); });
    const suma = new Map(), restos = new Map(), trozos = [], pierde = new Map(), abis = Math.abs, agrega = (m, V) => { if (!suma.has(m)) suma.set(m, []); const S = suma.get(m); for (const x of V) S.push(x); };
    for (const [e, m] of toca) {
      const g2 = m.geometry, mat = m.material, vd = esVidrio(mat); inv.copy(m.matrixWorld).invert(); const Q = (vd ? Lv : L).map(l => aLocal(l, m.matrixWorld, inv)), dy = m.matrixWorld.elements[13], bajo = !piso && e && !e.def && ((a, b, c) => a + dy < .03 && b + dy < .03 && c + dy < .03);
      const x = recortar(g2, Q, bajo); if (!x) continue; if (vd) vidrio = true; hay += x.area; if (e) pierde.set(e, (pierde.get(e) || 0) + x.area); for (const [P, s] of x.puntos) { const q = new V3(); P.forEach(w => q.add(new V3(w[0], w[1], w[2]))); trozos.push([q.divideScalar(P.length).applyMatrix4(m.matrixWorld), s, mat]); }
      if (m.userData.aux) { restos.set(m, vertices(g2, x.quita)); agrega(m, x.queda); continue; }
      const d = dato(m), at = g2.index, I = at.array; d.orig ||= I.slice(); const viejo = x.quita.map(t => [t, I[t], I[t + 1], I[t + 2]]); for (const t of x.quita) { I[t + 1] = I[t + 2] = I[t]; at.addUpdateRange(t, 3); } at.needsUpdate = true; H.idx.push([at, viejo]);
      if (x.queda.length) { if (!d.p) { d.p = auxiliar(H, m, mat, e); H.lobs.push([d, 'p']); } agrega(d.p, x.queda); }
      if (vd || esHoja(mat) || mat.transparent || e.id.startsWith('piel-')) { continue; }
      const nl = n.clone().transformDirection(inv), ej = abis(nl.x) > abis(nl.y) && abis(nl.x) > abis(nl.z) ? 0 : abis(nl.y) > abis(nl.z) ? 1 : 2, solido = macizo(g2, d.orig, une(Q.map(l => l.box)), ej), V = []; tapa(Q, q => !d.lob.some(l => dentro(l, q)) && solido(q), V); d.lob.push(...Q); H.lobs.push([d, Q.length]);
      if (V.length) { if (!d.c) { const ladr = !e.def && !e.roof && PARED.test(mat.userData.base || ''); d.c = auxiliar(H, m, ladr ? material('brick', mat.userData.room) : mat, e); H.lobs.push([d, 'c']); } agrega(d.c, V); }
    }
    for (const m of new Set([...suma.keys(), ...restos.keys()])) { const V = restos.get(m) || vertices(m.geometry, []); for (const x of suma.get(m) || []) V.push(x); poner(H, m, V, true); }
    // pozo en el piso
    if (piso && hay) { const V = [], adentro = bajoTecho; tapa(L, q => q[1] < p.y - .001 && !pozos.some(l => dentro(l, q)), V); if (V.length) { const m = new THREE.Mesh(armar(V, true), material(adentro ? 'concrete' : 'soil', adentro ? C.zoneAt(p.x, p.z) : '')); m.receiveShadow = true; m.userData = { aux: 1 }; suelto.add(m); pozoMallas.push(m); H.pozo = m; } pozos.push(...L); }
    H.mundo = L; hist.push(H);
    // muebles y objetos: los chicos estallan, los grandes ceden cuando pierden buena parte
    for (const [e, a] of pierde) { if (!e.def) continue; e.areaT ??= areaEl(e); H.areas.push([e, e.perdida || 0]); e.perdida = (e.perdida || 0) + a; const s = e.box ? e.box.getSize(new V3()).length() / 2 : 1, tronco = e === e0 && e.cat === 'plantas' && s > .7 && !maza && !esHoja(h.object.material); if (s < (maza ? .24 : .42) && (e === e0 || e.perdida > e.areaT * .15) || e.perdida > e.areaT * (e.hang ? .3 : .45) || tronco) derrumbar(e, H, dir); }
    saltar(trozos, n, dir, maza ? 16 : 44, H, maza ? .7 : 1);
    pasadizos(); eng.shadowsDirty(); eng.refreshLight(1100, C.place, true); alRomper(); const col = new THREE.Color('#d9d2c6'), b = h.object.material.color; if (b && !h.object.material.map) col.lerp(b, .5); if (piso && !C.envDe(C.zoneAt(p.x, p.z))) col.set('#8a7a62'); return { vidrio, color: col, area: hay };
  }
  const areaEl = e => { let s = 0; mallas(e, m => { if (m.userData.aux) return; const A = m.geometry.attributes.position.array, I = info.get(m)?.orig || m.geometry.index.array; for (let t = 0; t < I.length; t += 3) { const v = i => [A[I[t + i] * 3], A[I[t + i] * 3 + 1], A[I[t + i] * 3 + 2]]; s += areaDe([v(0), v(1), v(2)]); } }); return s || 1; };
  function derrumbar(e, H, dir) { if (e.caido) return; e.caido = true; H.ocultas.push(e); const T = []; mallas(e, m => { const A = m.geometry.attributes.position, I = m.geometry.index.array; for (let i = 0, k = Math.min(14, I.length / 3 | 0); i < k; i++) { const j = I[(R() * I.length) | 0]; T.push([new V3().fromBufferAttribute(A, j).applyMatrix4(m.matrixWorld), 1, m.material]); } (H.apaga ||= []).push(m); }); H.apaga?.forEach(m => { m.visible = false; }); const s = e.box ? e.box.getSize(new V3()).length() : 1; saltar(T, new V3(0, .6, 0), dir, Math.min(60, 10 + s * 18 | 0), H, .6); M.childrenOf(e.id).forEach(c => caer(c, H)); }
  function caer(e, H) { if (e.caido || caen.some(x => x.e === e)) return; const f = floorY(e.u, e.v); if (e.y <= f + .03) return; H.ys.push([e, e.y]); caen.push({ e, f, v: 0, H }); const d = e.y - f; const baja = c => { H.ys.push([c, c.y]); caen.push({ e: c, f: c.y - d, v: 0, H }); M.childrenOf(c.id).forEach(baja); }; M.childrenOf(e.id).forEach(baja); }

  function saltar(T, n, dir, cant, H, fuerza) {
    if (!T.length) return; let tot = 0; for (const x of T) tot += Math.min(x[1], .02); for (let i = 0; i < cant; i++) { let q = R() * tot, x = T[0]; for (x of T) { q -= Math.min(x[1], .02); if (q <= 0) break; }
      const mat = x[2], hoja = esHoja(mat), vid = esVidrio(mat), pared = PARED.test(mat.userData.base || ''), m = new THREE.Mesh(hoja ? HOJA : vid ? VID : FORMA[R() * 5 | 0], pared && R() < .55 ? material('brick', mat.userData.room) : mat), s = vid ? .03 + R() * .07 : hoja ? .08 + R() * .1 : .018 + R() ** 2.4 * (fuerza < 1 ? .07 : .12); m.scale.setScalar(s); m.position.copy(x[0]).add(new V3(R() - .5, R() - .5, R() - .5).multiplyScalar(.12)); m.rotation.set(R() * 6, R() * 6, R() * 6); m.receiveShadow = true; m.castShadow = !vid; suelto.add(m);
      const w = n.clone().multiplyScalar((.6 + R() * 3) * fuerza).addScaledVector(dir, (R() < .3 ? R() * 3.5 : 0) * fuerza).add(new V3((R() - .5) * 2.6, R() * 2, (R() - .5) * 2.6).multiplyScalar(fuerza)); const c = { m, v: w, g: new V3(R() - .5, R() - .5, R() - .5).multiplyScalar(18), s, hoja, vivo: true, dentro: choca(m.position) }; cascos.push(c); H.cascos.push(c); }
    while (cascos.length > 420) { const c = cascos.shift(); suelto.remove(c.m); } quieta = false;
  }
  const choca = p => { if (p.y > 2.6) return false; for (const [a, b, c, d] of colliders) if (p.x > a && p.x < c && p.z > b && p.z < d) return true; return false; };
  function paso(dt) {
    let on = false; for (const c of cascos) { if (!c.vivo) continue; on = true; const m = c.m, a = m.position.x, b = m.position.z; c.v.y -= (c.hoja ? 2.5 : 9.8) * dt; if (c.hoja) c.v.multiplyScalar(Math.exp(-2 * dt)); m.position.addScaledVector(c.v, dt); m.rotation.x += c.g.x * dt; m.rotation.y += c.g.y * dt; m.rotation.z += c.g.z * dt; const den = choca(m.position); if (den && !c.dentro) { m.position.x = a; m.position.z = b; c.v.x *= -.3; c.v.z *= -.3; } else c.dentro = den; const f = floorY(m.position.x, m.position.z) + c.s * (c.hoja ? .05 : .32); if (m.position.y < f) { m.position.y = f; if (Math.abs(c.v.y) < .7) { c.vivo = false; if (c.hoja || m.geometry === VID) m.rotation.set(-Math.PI / 2, 0, R() * 6); } else { c.v.y *= -.28; c.v.x *= .55; c.v.z *= .55; c.g.multiplyScalar(.45); } } }
    for (let i = caen.length - 1; i >= 0; i--) { const x = caen[i], e = x.e; on = true; x.v += 9.8 * dt; e.y = Math.max(x.f, e.y - x.v * dt); e.obj.position.y = e.y; e.obj.updateMatrixWorld(true); if (e.y <= x.f) { caen.splice(i, 1); const s = e.box ? e.box.getSize(new V3()).length() / 2 : 1; if (e.cat === 'objetos' && s < .3 && R() < .7) derrumbar(e, x.H, new V3(0, -1, 0)); } }
    if (on) quieta = false; else if (!quieta) { quieta = true; eng.shadowsDirty(); return true; } if (caen.length) eng.shadowsDirty(); return on;
  }

  // por donde el agujero es alto y ancho, se puede pasar caminando
  function pasadizos() {
    const B = hist.flatMap(h => h.mundo), out = []; for (const [a, b, c, d] of base) { const cb = [a, .35, b, c, 1.55, d], N = B.filter(l => tocan(l.box, cb)); if (!N.length) { out.push([a, b, c, d]); continue; } const X = c - a > d - b, l0 = X ? a : b, l1 = X ? c : d, w0 = X ? b : a, w1 = X ? d : c, n = Math.max(1, Math.round((l1 - l0) / .04)), libre = s => [.4, .8, 1.2, 1.5].every(y => [.08, .5, .92].every(k => { const w = w0 + (w1 - w0) * k, p = X ? [s, y, w] : [w, y, s]; return N.some(l => dentro(l, p)); })); let ini = null; for (let i = 0; i <= n; i++) { const s = l0 + (l1 - l0) * (i + .5) / n, lb = i === n || libre(s); if (!lb && ini === null) ini = l0 + (l1 - l0) * i / n; if (lb && ini !== null) { const f = l0 + (l1 - l0) * i / n; out.push(X ? [ini, b, f, d] : [a, ini, c, f]); ini = null; } } }
    colliders.length = 0; for (const c of out) colliders.push(c);
  }
  function volver(H) {
    for (const [at, V] of H.idx) { for (const [t, a, b, c] of V) { at.array[t] = a; at.array[t + 1] = b; at.array[t + 2] = c; at.addUpdateRange(t, 3); } at.needsUpdate = true; }
    for (const [m, g] of H.geos) { m.geometry.dispose(); m.geometry = g; } for (const [d, q] of [...H.lobs].reverse()) if (q === 'p' || q === 'c') d[q] = null; else d.lob.length -= q; for (const m of H.nuevas) { m.parent?.remove(m); m.geometry.dispose(); }
    H.apaga?.forEach(m => { m.visible = true; }); H.ocultas.forEach(e => { e.caido = false; }); for (let i = caen.length - 1; i >= 0; i--) if (caen[i].H === H) caen.splice(i, 1); for (const [e, y] of [...H.ys].reverse()) { e.y = y; e.obj.position.y = y; e.obj.updateMatrixWorld(true); } for (const [e, a] of H.areas) e.perdida = a;
    pozos.length = H.pozos; if (H.pozo) { suelto.remove(H.pozo); H.pozo.geometry.dispose(); pozoMallas.splice(pozoMallas.indexOf(H.pozo), 1); } for (const c of H.cascos) { suelto.remove(c.m); const i = cascos.indexOf(c); if (i >= 0) cascos.splice(i, 1); }
  }
  const cierre = () => { pasadizos(); eng.shadowsDirty(); eng.refreshLight(500, C.place); alRomper(); };
  return { primero, golpe, paso, get hay() { return hist.length > 0; }, get puedeDeshacer() { const h = hist.at(-1); return !!h && M.nUndo() <= h.n; }, deshacer() { if (!this.puedeDeshacer) return false; volver(hist.pop()); cierre(); return true; }, reparar() { while (hist.length) volver(hist.pop()); cierre(); }, hist, cascos };
}
