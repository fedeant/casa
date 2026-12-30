// Modo romper: escopeta y maza en primera persona. Va en un archivo aparte (juego.js) que sólo se baja en computadora, al tocar la bomba.
import * as THREE from 'three';
import { romper } from './romper.js';
const C = window.__casa, { eng, M, eye, look, camera, Kit, retone, L, wake } = C, V3 = THREE.Vector3, PI = Math.PI;
const R = Math.random, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const quieto = matchMedia('(prefers-reduced-motion:reduce)');

// ── Textos y estilos ──────────────────────────────────────
const TX = { elegir: 'Elegí un arma|Choose a weapon', escopeta: 'Escopeta|Shotgun', maza: 'Maza|Sledgehammer', reparar: 'Reconstruir todo|Rebuild everything', guardar: 'Guardar arma|Put weapon away', sonido: 'Sonido|Sound', cerrar: 'Cerrar|Close', tiro: 'Espacio o clic: disparar · 1 y 2: cambiar de arma · Esc: guardar|Space or click: shoot · 1 and 2: switch weapon · Esc: put away', golpe: 'Espacio o clic: golpear · 1 y 2: cambiar de arma · Esc: guardar|Space or click: hit · 1 and 2: switch weapon · Esc: put away' }, t = k => L(TX[k]);
document.head.append(Object.assign(document.createElement('style'), { textContent: `
#armas{position:fixed;right:12px;top:62px;width:282px;padding:14px;background:var(--bg);border-radius:10px;box-shadow:var(--sh);z-index:4}#armas[hidden],#mira[hidden]{display:none}
#armas header{display:flex;justify-content:space-between;align-items:center}#armas header button{width:32px;height:32px;display:grid;place-items:center;margin:-5px -6px -5px 0}#armas button:hover:enabled{background:var(--hov)}
#armas .dos{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}#armas .dos button{display:grid;justify-items:center;gap:8px;padding:14px 6px 10px;border:1px solid var(--line);font-weight:600}#armas .dos svg{width:84px;height:44px;stroke-width:1.5}#armas kbd{font-weight:600}#armas .dos button[aria-pressed=true] kbd{background:none;color:inherit;border-color:currentColor}
#armas .mas{display:grid;gap:4px;margin-top:10px}#armas .mas button{height:36px;border:1px solid var(--line);font-weight:600}#armas label{display:flex;gap:8px;align-items:center;margin-top:12px;cursor:pointer}#armas label input{width:16px;height:16px;accent-color:var(--sel)}
#mira{position:fixed;left:calc(50% + 158px);top:50%;width:44px;height:44px;margin:-22px;z-index:2;pointer-events:none;filter:drop-shadow(0 0 1.5px #000c)}.closed #mira{left:50%}@media(max-width:820px){#mira{left:50%}}#mira svg{width:44px;height:44px;stroke:#fff;stroke-width:2}
#ayuda{position:fixed;left:calc(50% + 158px);top:66px;transform:translateX(-50%);padding:7px 14px;border-radius:8px;background:#10201fcc;color:#fff;font-size:13px;white-space:nowrap;z-index:2;pointer-events:none;opacity:0;transition:opacity .3s}.closed #ayuda{left:50%}#ayuda.ver{opacity:1}` }));
const ui = i => document.body.appendChild(Object.assign(document.createElement('div'), { id: i })), panel = ui('armas'), mira = ui('mira'), ayuda = ui('ayuda'); panel.hidden = mira.hidden = true; panel.setAttribute('role', 'group'); ayuda.setAttribute('role', 'status'); mira.setAttribute('aria-hidden', 'true');
const DIB = { escopeta: 'M4 16h47v5H4zM18 21h18v5H18zM51 15h11l18 8v9l-20-6-4 1-3 7h-4l1-8-3-2v-9zM55 26q0 5 4 4', maza: 'M50 5h22v15H50zM57 20l-41 21-3-4 37-20' };
const MIRA = { escopeta: '<circle cx="22" cy="22" r="13"/><path d="M22 3v8M22 33v8M3 22h8M33 22h8M22 22h.01"/>', maza: '<path d="M22 15v14M15 22h14"/>' };

// ── Sonido (sintetizado, sin archivos) ────────────────────
let sonido = (() => { try { return localStorage.getItem('casa3d.sonido') !== '0'; } catch { return true; } })(), ac = null, ruido = null;
function audio() { if (!sonido) return null; if (!ac) { ac = new AudioContext(); ruido = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); return ac; }
function soplo(f0, f1, dur, vol, en = 0, tipo = 'lowpass', q = .7) { const a = audio(); if (!a) return; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), T = a.currentTime + en; s.buffer = ruido; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(f1, T + dur); g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(.001, T + dur); s.connect(f).connect(g).connect(a.destination); s.start(T, R() * .4, dur); }
function tono(f0, f1, dur, vol, en = 0, tipo = 'sine') { const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), T = a.currentTime + en; o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + dur); g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(.001, T + dur); o.connect(g).connect(a.destination); o.start(T); o.stop(T + dur); }
const SON = {
  tiro() { soplo(7000, 220, .5, .75); soplo(900, 90, .9, .4, .02); tono(130, 34, .32, .8); soplo(2600, 1500, .06, .16, .36, 'bandpass', 3); soplo(3400, 2200, .06, .18, .52, 'bandpass', 3); },
  aire() { soplo(500, 1300, .2, .14, 0, 'bandpass', 1.4); },
  golpe() { tono(150, 46, .18, .7); soplo(1900, 260, .16, .5); },
  cascote(f) { soplo(1500, 300, .5, .22 * f, .05, 'bandpass', .8); for (let i = 0; i < 4 * f; i++) soplo(900 + R() * 1400, 500, .05, .12, .18 + R() * .5, 'bandpass', 4); },
  vidrio() { soplo(9000, 4200, .3, .28, 0, 'highpass'); for (let i = 0; i < 9; i++) { const f = 2200 + R() * 4200; tono(f, f * .96, .1 + R() * .18, .05, R() * .4); } },
};

// ── Armas en la mano ──────────────────────────────────────
// Se dibujan achicadas y pegadas a la cámara: se ven igual pero no atraviesan las paredes.
const mano = new THREE.Group(), ESC = .26; mano.scale.setScalar(ESC); mano.visible = false; eng.scene.add(mano); eng.hidden.push(mano);
const guante = '#b08a52/.9', puno = '#33414f/.95', acero = '#4a4d52/.38/.75', oscuro = '#26282c/.42/.6';
// mano cerrada alrededor de un eje a lo largo de z; lado: de dónde sale el antebrazo
function puñito(k, x, y, z, lado, o = {}) { k.at(x, y, z, 0, q => { const r = o.r || .03; for (let i = 0; i < 4; i++) q.tor(guante, r + .012, .0125, 0, 0, -.036 + i * .025, { seg: 18 }); q.box(guante, .05, .062, .1, lado * (r + .014), -.031, 0, { r: .02 }); const a = [lado * (r + .02), -.03, .03], b = [lado * .1 + (o.dx || 0), -.17, .3].map((x, i) => a[i] + (x - a[i]) * (o.largo || 1)); q.rod(guante, a, [a[0] + (b[0] - a[0]) * .35 / (o.largo || 1), a[1] + (b[1] - a[1]) * .35 / (o.largo || 1), a[2] + (b[2] - a[2]) * .35 / (o.largo || 1)], .034, .036); q.rod(puno, [a[0] + (b[0] - a[0]) * .3 / (o.largo || 1), a[1] + (b[1] - a[1]) * .3 / (o.largo || 1), a[2] + (b[2] - a[2]) * .3 / (o.largo || 1)], b, .043, .058); }); }
const tubo = (k, m, r, l, x, y, z, seg = 28) => k.cyl(m, r, r, l, x, y, z, { rx: -PI / 2, seg });
function armarEscopeta() {
  const g = new THREE.Group(), k = new Kit(''), b = new Kit('');
  tubo(k, acero, .0165, .62, 0, .03, -.12); k.tor(oscuro, .0165, .003, 0, .03, -.739); k.cyl('#050505/1', .0125, .0125, .002, 0, .03, -.741, { rx: -PI / 2, seg: 20 }); k.sph('brass', .005, 0, .0505, -.725);
  tubo(k, oscuro, .0135, .5, 0, -.008, -.12); k.box(oscuro, .02, .05, .014, 0, -.012, -.6, { r: .005 });
  k.box(acero, .046, .086, .24, 0, -.034, 0, { r: .012 }); k.box(oscuro, .003, .03, .085, .0235, .004, -.02); k.box(oscuro, .012, .006, .2, 0, .051, 0, { r: .002 });
  k.tor(oscuro, .027, .0042, 0, -.05, .07, { ry: PI / 2 }); k.box(oscuro, .006, .028, .008, 0, -.066, .07, { rx: -.25 });
  k.box('mesacanto', .042, .07, .15, 0, -.062, .165, { r: .018, rx: .42 }); k.box('mesacanto', .046, .105, .28, 0, -.148, .33, { r: .018, rx: .16 }); k.box('#17171a/.9', .048, .125, .022, 0, -.19, .475, { r: .008, rx: .16 });
  puñito(k, 0, -.052, .15, 1, { r: .026, dx: .05 });
  k.main = null; const cu = k.build({ nocast: 1 });
  tubo(b, 'mesacanto', .027, .17, 0, 0, .085); for (let i = 0; i < 7; i++) b.tor('dark', .027, .0022, 0, 0, -.06 + i * .02); puñito(b, 0, 0, 0, -1, { r: .028, dx: -.1 });
  const bo = b.build({ nocast: 1 }); bo.position.set(0, -.008, -.36); g.add(cu, bo); g.bomba = bo;
  // fogonazo
  const s = new THREE.Shape(); for (let i = 0; i < 22; i++) { const a = i / 11 * PI, r = i % 2 ? .035 : .09 + .07 * ((i * 7) % 5) / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const f = new THREE.Group(), sg = new THREE.ShapeGeometry(s), cg = new THREE.ConeGeometry(.045, .3, 10, 1, true); cg.rotateX(-PI / 2); cg.translate(0, 0, -.14);
  const mt = (c, o) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.color.multiplyScalar(5); return m; }; const e2 = new THREE.Mesh(sg, mt('#fff0b8', .9)); e2.scale.setScalar(.55); e2.position.z = .004; f.add(new THREE.Mesh(sg, mt('#ff9a2e', .75)), e2, new THREE.Mesh(cg, mt('#ffc35a', .55))); f.position.set(0, .03, -.75); f.visible = false; g.add(f); g.fuego = f; return g;
}
function armarMaza() { // el mango corre por y; el pivote queda en la mano de abajo
  const g = new THREE.Group(), k = new Kit(''); k.cyl('mesacanto', .0175, .0155, .8, 0, -.12, 0, { seg: 22 }); k.cyl('dark', .019, .019, .012, 0, .574, 0, { seg: 22 });
  k.box(acero, .088, .088, .15, 0, .586, 0, { r: .014 }); for (const s of [-1, 1]) { k.cyl(acero, .047, .053, .04, 0, .63, s * .073 + (s < 0 ? -.04 : 0), { rx: PI / 2, seg: 26 }); k.cyl(oscuro, .0495, .0495, .008, 0, .63, s * .113 + (s < 0 ? -.008 : 0), { rx: PI / 2, seg: 26 }); } k.box(oscuro, .034, .012, .034, 0, .672, 0, { r: .003 });
  const m = k.build({ nocast: 1 }), h = (y, l, dx) => { const q = new Kit(''); puñito(q, 0, 0, 0, l, { r: .019, dx, largo: 2.2 }); const o = q.build({ nocast: 1 }); o.quaternion.setFromEuler(new THREE.Euler(PI / 2, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), PI)); const w = new THREE.Group(); w.add(o); w.position.y = y; return w; }; g.add(m, h(0, -1, -.05), h(.17, 1, .1)); return g;
}
const ARMA = { escopeta: armarEscopeta(), maza: armarMaza() }; for (const k in ARMA) { ARMA[k].visible = false; ARMA[k].traverse(o => { o.frustumCulled = false; }); mano.add(ARMA[k]); }

// ── Polvo y chispas ───────────────────────────────────────
const polvo = new THREE.Group(); eng.scene.add(polvo); eng.hidden.push(polvo); const nubes = [];
const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = R() * 7, d = R() * 34, r = 14 + R() * 18, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#ffffff38'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();
const plano = new THREE.PlaneGeometry(1, 1);
function nube(p, v, r0, r1, T, op, color) { let n = nubes.find(q => q.t >= q.T); if (!n) { if (nubes.length > 40) return; const m = new THREE.Mesh(plano, new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1 })); m.renderOrder = 5; m.receiveShadow = true; polvo.add(m); n = { m }; nubes.push(n); } n.m.material.color.set(color); n.m.material.envMap = C.envDe(C.place) || null; n.m.material.envMapIntensity = 1; n.m.visible = true; n.m.position.copy(p); n.m.rotation.z = R() * 6; Object.assign(n, { v, r0, r1, T, op, t: 0, g: R() * 6 }); }
function pasoNubes(dt) { let on = false; for (const n of nubes) { if (n.t >= n.T) continue; n.t += dt; const k = n.t / n.T; if (k >= 1) { n.m.visible = false; continue; } on = true; n.m.position.addScaledVector(n.v, dt); n.v.multiplyScalar(Math.exp(-3 * dt)); n.m.scale.setScalar(n.r0 + (n.r1 - n.r0) * (1 - (1 - k) ** 3)); n.m.quaternion.copy(camera.quaternion); n.m.rotateZ(n.g); n.m.material.opacity = n.op * (1 - k) ** 1.5; } return on; }

const roto = romper({ C, alRomper: () => { C.redibujar(); } });

// ── Estado ────────────────────────────────────────────────
let arma = null, T = 9, pega = false, patada = 0, saca = 1, sala = null, paso0 = 0, ondas = 0; const antes = eye.clone(), centro = new THREE.Vector2(), rayo = new THREE.Raycaster(), dir = new V3(); let ayudaT = 0;
function pintar() {
  if (panel.hidden) return; const b = (id, n) => `<button data-j="arma" data-v="${id}" aria-pressed="${arma === id}"><svg viewBox="0 0 84 44" aria-hidden="true"><path d="${DIB[id]}"/></svg><span>${t(id)} <kbd>${n}</kbd></span></button>`;
  panel.setAttribute('aria-label', t('elegir')); panel.innerHTML = `<header><h2>${t('elegir')}</h2><button data-j="cerrar" title="${t('cerrar')}" aria-label="${t('cerrar')}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="dos">${b('escopeta', 1)}${b('maza', 2)}</div>${arma || roto.hay ? `<div class="mas">${arma ? `<button data-j="guardar">${t('guardar')}</button>` : ''}${roto.hay ? `<button data-j="reparar">${t('reparar')}</button>` : ''}</div>` : ''}<label><input type="checkbox" ${sonido ? 'checked' : ''}>${t('sonido')}</label>`;
}
panel.addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (!b) return; ({ cerrar: () => { panel.hidden = true; }, arma: () => empunar(b.dataset.v), guardar, reparar: () => { roto.reparar(); pintar(); } })[b.dataset.j](); C.redibujar(); });
panel.addEventListener('change', e => { sonido = e.target.checked; try { localStorage.setItem('casa3d.sonido', sonido ? '1' : '0'); } catch { } });
function empunar(id) { if (C.mode !== 'recorrer') C.goMode('recorrer'); C.act.unsel(); panel.hidden = true; if (arma !== id) { saca = 0; T = 9; pega = false; } arma = id; for (const k in ARMA) ARMA[k].visible = k === id; mano.visible = true; mira.hidden = false; mira.innerHTML = `<svg viewBox="0 0 44 44">${MIRA[id]}</svg>`; ayuda.textContent = t(id === 'maza' ? 'golpe' : 'tiro'); ayuda.classList.add('ver'); clearTimeout(ayudaT); ayudaT = setTimeout(() => ayuda.classList.remove('ver'), 6000); audio(); document.activeElement?.blur?.(); document.querySelector('#c').focus(); C.redibujar(); wake(); }
function guardar() { if (!arma) return; arma = null; panel.hidden = true; mano.visible = false; mira.hidden = true; ayuda.classList.remove('ver'); patada = 0; if (C.mode === 'recorrer') C.setWalkCam(); if (roto.hay) eng.refreshLight(300, C.place); C.redibujar(); wake(); }

function apuntar(lejos) { // lo primero que hay en el centro de la mira
  camera.updateMatrixWorld(); rayo.near = 0; rayo.far = lejos; camera.getWorldDirection(dir); rayo.ray.set(camera.position, dir); return roto.primero(rayo);
}
function impacto(h, tipo) {
  const r = roto.golpe(h, dir, tipo), n = h.n, q = tipo === 'maza' ? .5 : 1, col = r.color, p = h.point; if (r.vidrio) SON.vidrio(); SON.cascote(q);
  for (let i = 0; i < (q < 1 ? 4 : 9); i++) nube(p.clone().addScaledVector(n, .05 + R() * .1).add(new V3(R() - .5, R() - .5, R() - .5).multiplyScalar(.3 * q)), n.clone().multiplyScalar((.5 + R() * 2) * q).add(new V3(R() - .5, R() * .5, R() - .5)), .15 * q, (.7 + R() * .8) * q, .7 + R() * .9, r.vidrio ? .2 : .55, col);
}
function gatillo() {
  if (!arma || saca < .7) return; if (arma === 'escopeta') { if (T < .72) return; T = 0; patada = 1; SON.tiro(); const m = new V3(.06, -.1, -.95).applyQuaternion(camera.quaternion).add(camera.position); for (let i = 0; i < 3; i++) nube(m.clone(), camera.getWorldDirection(new V3()).multiplyScalar(1 + R() * 2), .05, .35 + R() * .3, .5 + R() * .4, .28, '#cfcfcf'); ARMA.escopeta.fuego.rotation.z = R() * 6; const h = apuntar(70); if (h) impacto(h, 'escopeta'); } else { if (T < .55) return; T = 0; pega = true; SON.aire(); } wake();
}
// en el umbral de una puerta manda el ambiente de al lado
function salaDe() { if (C.envDe(C.place)) return C.place; for (const [a, b] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const z = C.zoneAt(eye.x + a, eye.z + b); if (C.envDe(z)) return z; } return C.place; }
function paso(dt) { // en cada cuadro; devuelve si hay algo en movimiento
  let on = pasoNubes(dt); if (roto.paso(dt)) on = true; if (!arma) return on; T += dt; if (T < 1) on = true; if (saca < 1) { saca = Math.min(1, saca + dt * 3.4); on = true; }
  const v = Math.hypot(eye.x - antes.x, eye.z - antes.z) / Math.max(dt, .001); antes.copy(eye); paso0 += (Math.min(1, v / 2.4) - paso0) * Math.min(1, dt * 8); if (paso0 > .01) { ondas += dt * 9; on = true; } else paso0 = 0;
  if (pega && T >= .2) { pega = false; const h = apuntar(2.15); if (h) { SON.golpe(); patada = -.5; impacto(h, 'maza'); } }
  if (patada) { patada *= Math.exp(-9 * dt); if (Math.abs(patada) < .01) patada = 0; if (!quieto.matches) { C.setWalkCam(); camera.rotation.x += patada * .045; } on = true; }
  const aca = salaDe(); if (sala !== aca) { sala = aca; for (const k in ARMA) ARMA[k].children.forEach(o => { if (o !== ARMA[k].fuego) retone(o, C.envDe(sala) ? sala : ''); }); eng.applyLevel(); }
  mano.position.copy(camera.position); mano.quaternion.copy(camera.quaternion); const bx = Math.sin(ondas) * .012 * paso0, by = -Math.abs(Math.cos(ondas)) * .012 * paso0, baja = (1 - ss(0, 1, saca)) * -.45, a = ARMA[arma];
  if (arma === 'escopeta') { const k = T < .06 ? T / .06 : Math.exp(-(T - .06) * 8), b = ss(.3, .42, T) - ss(.46, .6, T); a.position.set(.085 + bx, -.225 + by + baja + k * .012, -.44 + k * .085); a.rotation.set(.075 + k * .13 + b * .03, .065, b * -.07, 'YXZ'); a.bomba.position.z = -.36 + b * .1; a.fuego.visible = T < .055; a.fuego.scale.setScalar(.8 + T * 14); }
  else { const at = ss(0, .11, T) - ss(.11, .2, T), g = ss(.11, .2, T) - ss(.27, .54, T); a.position.set(.2 + bx - g * .11, -.4 + by + baja + at * .06 + g * .05, -.52 - g * .16); a.rotation.set(-.3 + at * .55 - g * 1.0, .12 * g, .2 - g * .08 - at * .12, 'YXZ'); }
  return on;
}
const escribe = e => e.target.matches?.('input:not([type=range]):not([type=checkbox]),select,textarea') || document.querySelector('dialog[open]');
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || escribe(e)) return; if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; e.stopImmediatePropagation(); C.redibujar(); return; } if (!arma) return; const k = e.key, f = k === ' ' ? gatillo : k === '1' ? () => empunar('escopeta') : k === '2' ? () => empunar('maza') : k === 'Escape' ? guardar : null; if (!f) return; e.preventDefault(); e.stopImmediatePropagation(); f(); }, true);
addEventListener('keyup', e => { if (arma && e.key === ' ' && !escribe(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

window.__juego = { get activa() { return !!arma; }, get arma() { return arma; }, get abierto() { return !panel.hidden; }, get puedeDeshacer() { return roto.puedeDeshacer; }, menu() { panel.hidden = !panel.hidden; pintar(); }, pintar, empunar, guardar, gatillo, paso, deshacer: () => { const r = roto.deshacer(); pintar(); return r; }, roto };
