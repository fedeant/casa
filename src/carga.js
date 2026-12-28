// Cartel de carga: la primera parte mide la bajada de la página y el resto el armado de la casa
window.__carga = (() => {
  const $ = i => document.getElementById(i), caja = $('carga'); let meta = 0, visto = 0, base = null, vivo = true;
  const pinta = v => { visto = Math.max(visto, Math.min(1, v)); const n = Math.round(visto * 100); $('agua').setAttribute('y', (98.5 - 92 * visto).toFixed(2)); $('cargan').textContent = n + ' %'; caja.setAttribute('aria-valuenow', n); };
  const paso = () => { if (!vivo || base !== null) return; pinta(visto + (meta - visto) * .18); requestAnimationFrame(paso); }; requestAnimationFrame(paso);
  const falla = () => { if (!vivo) return; vivo = false; caja.classList.add('mal'); $('cargat').textContent = 'No se pudo cargar. Recargá la página.'; $('cargan').textContent = ''; };
  addEventListener('DOMContentLoaded', () => { if (base === null) falla(); }); // la página llegó cortada
  return { red: f => { meta = f * .6; }, falla, arma: f => { base ??= visto; pinta(base + (1 - base) * f); }, fin: () => { if (!vivo) return; vivo = false; pinta(1); setTimeout(() => { caja.classList.add('chau'); setTimeout(() => caja.remove(), 450); }, 160); },
    abrir: () => { base = visto; const p = [...document.querySelectorAll('script[type="text/casa"]')], s = document.createElement('script'); s.textContent = p.map(e => e.textContent).join(''); p.forEach(e => e.remove()); try { document.body.append(s); } catch { falla(); } s.remove(); } };
})();
