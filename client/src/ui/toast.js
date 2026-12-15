// Avisos breves en la parte alta de la pantalla.

import { h } from './h.js';

export function toast(text, kind = '') {
  const el = h(`div.toast${kind ? '.' + kind : ''}`, text);
  const box = document.getElementById('toasts');
  box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 3800);
}
