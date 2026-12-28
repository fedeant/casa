// TEMPORAL: elegir elementos para pedir que se eliminen. Para quitarlo: borrar este archivo y todo lo marcado con «marcar» en main.js y ui.css.
import * as THREE from 'three';
const KEY = 'casa3d.marcar', V3 = THREE.Vector3;
export function marcar({ M, overlay, L, btn, ic, esc, places, view, redraw }) {
  let on = false, ids = [], last = null, note = '', timer = 0, copied = false, manual = ''; const boxes = new THREE.Group(); overlay.add(boxes); boxes.visible = false;
  const edge = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), mat = new THREE.LineBasicMaterial({ color: '#ff3b30', depthTest: false });
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { on = !!s.on; ids = (Array.isArray(s.ids) ? s.ids : []).filter(i => M.els.get(i)?.def && !M.els.get(i).copy); } } catch { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ on, ids })); } catch { } }, say = (m, ms = 3500) => { note = m; clearTimeout(timer); timer = setTimeout(() => { note = ''; copied = false; redraw(); }, ms); redraw(); };
  const where = e => places[e.room]?.n || '', upon = id => M.childrenOf(id).filter(c => !c.copy && !ids.includes(c.id));
  const change = f => { f(); note = manual = ''; copied = false; keep(); redraw(); };
  const toggle = id => { const e = M.els.get(id); if (!e) return; last = null; if (e.copy) return say(L('Es una copia tuya: se borra desde su ficha.|This is your own copy: delete it from its card.')); if (M.CATS[e.cat].lock) return say(`${L(e.n)}: ${L('es parte fija de la casa.|is a fixed part of the house.')}`); last = id; change(() => { ids = ids.includes(id) ? ids.filter(i => i !== id) : [id, ...ids]; }); };
  function prompt() {
    const es = s => (Array.isArray(s) ? s : s.split('|'))[0], line = id => { const e = M.els.get(id); return `- ${es(e.n)}${where(e) ? ' · ' + es(where(e)) : ''} · id: ${id}`; }, list = [...ids].reverse(), left = list.map(id => [id, upon(id)]).filter(x => x[1].length);
    return `Eliminá definitivamente de la casa 3D ${list.length === 1 ? 'este elemento' : `estos ${list.length} elementos`}. Borralos del código, no los ocultes:\n\n${list.map(line).join('\n')}\n` + (left.length ? `\nEstas cosas están apoyadas sobre algo de la lista y no las marqué. Antes de borrar, preguntame qué hacer con ellas:\n\n${left.map(([id, c]) => c.map(x => `${line(x.id)} (sobre ${es(M.els.get(id).n)})`).join('\n')).join('\n')}\n` : '') + `\nNo toques ningún otro elemento. Al terminar, recompilá, verificá que todo siga funcionando y decime qué eliminaste.`;
  }
  async function copy() {
    const s = prompt(); let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch { const a = Object.assign(document.createElement('textarea'), { value: s }); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { } a.remove(); }
    if (ok) { manual = ''; copied = true; say('', 2500); } else { manual = s; redraw(); }
  }
  return {
    get on() { return on; }, get ids() { return [...ids]; }, toggle, prompt,
    back() { if (last) toggle(last); last = null; }, // el doble clic camina: deshace lo que marcó el primer clic
    act: { marcar: () => change(() => { on = !on; }), marcarno: id => change(() => { ids = ids.filter(i => i !== id); }), marcarsobre: id => change(() => { ids = [...upon(id).map(c => c.id), ...ids]; }), marcarcopiar: copy },
    boxes() {
      boxes.clear(); boxes.visible = false; if (!on) return; const { mode, place } = view(), bb = new THREE.Box3();
      for (const id of ids) { const e = M.els.get(id); if (!e || !e.obj.visible || (mode === 'recorrer' && e.room !== place)) continue; const o = e.obj, r = o.rotation.y, b = new THREE.LineSegments(edge, mat); o.rotation.y = 0; o.updateMatrixWorld(true); bb.setFromObject(o); o.rotation.y = r; o.updateMatrixWorld(true); bb.getCenter(b.position); bb.getSize(b.scale); b.position.sub(o.position).applyAxisAngle(new V3(0, 1, 0), r).add(o.position); b.rotation.y = r; boxes.add(b); boxes.visible = true; }
    },
    html() {
      const n = ids.length; return `<header><div><h2>${L('Para eliminar|To delete')}</h2><p>${n} ${n === 1 ? L('elemento|item') : L('elementos|items')}</p></div>${btn('marcar', 'x', L('Terminar|Finish'), { only: 1 })}</header>`
        + (n ? `<div class="mlist">${ids.map(id => { const e = M.els.get(id), c = upon(id), w = where(e); return `<div class="row"><button class="name" data-a="marcarver" data-v="${id}">${esc(L(e.n))}<small>${esc(w ? L(w) : '')}</small></button><button class="eye" data-a="marcarno" data-v="${id}" title="${L('Quitar de la lista|Take off the list')}" aria-label="${L('Quitar de la lista|Take off the list')}: ${esc(L(e.n))}">${ic('x')}</button></div>${c.length ? `<button class="msobre" data-a="marcarsobre" data-v="${id}">${L('Sumar lo que tiene encima|Add what is on top')} (${c.length})</button>` : ''}`; }).join('')}</div>` : `<p class="mvacio">${L('Hacé clic en un elemento para sumarlo.|Click an item to add it.')}</p>`)
        + `<p class="mnota" role="status">${esc(note)}</p>` + (manual ? `<textarea class="mtexto" readonly aria-label="Prompt">${esc(manual)}</textarea>` : '')
        + `<div class="acts">${btn('marcarcopiar', 'copy', copied ? L('Copiado|Copied') : L('Copiar prompt|Copy prompt'), { c: 'pri', d: !n })}</div>`;
    },
  };
}
