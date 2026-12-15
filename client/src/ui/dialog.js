// Ventanas modales sobre <dialog>.

import { h } from './h.js';

/** Abre un <dialog>. `build(cerrar)` devuelve el contenido. */
export function dialog(title, build, { closable = true, cls = '', onclose } = {}) {
  const d = h(`dialog${cls ? '.' + cls : ''}`, { 'aria-label': title });
  const close = () => { if (d.open) d.close(); };
  d.append(h('header', h('h2', title), closable && h('button.ghost.small', { onclick: close }, 'Cerrar')), h('div.body', build(close)));
  d.addEventListener('cancel', e => { if (!closable) e.preventDefault(); });
  d.addEventListener('close', () => { d.remove(); onclose?.(); });
  if (closable) d.addEventListener('click', e => { if (e.target === d) close(); });
  document.body.append(d);
  d.showModal();
  return { el: d, close };
}
