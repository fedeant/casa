// Cuánta memoria se puede usar: 0 computadora, 1 celular o tablet, 2 cuando la carga anterior se cortó a la mitad.
const K = 'casa3d.vivo', Q = 'casa3d.liviano', ls = f => { try { return f(localStorage); } catch { return null; } };
if (ls(s => s.getItem(K))) ls(s => s.setItem(Q, '1'));
export const NIVEL = ls(s => s.getItem(Q)) ? 2 : matchMedia('(pointer:coarse)').matches ? 1 : 0;
ls(s => s.setItem(K, '1')); const listo = () => ls(s => s.removeItem(K)); addEventListener('pagehide', listo);
export const cargada = () => setTimeout(listo, 8000);
