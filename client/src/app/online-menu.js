// Entrar en una sala por código o crear una nueva.
import { h } from '../ui/index.js';
import { myName, keepName, stopAll, screen, back } from './context.js';
import { go } from './router.js';

export function onlineMenu(code = '') {
  stopAll();
  const name = h('input', { value: myName(), maxlength: 16, placeholder: 'Tu nombre', id: 'name', autocomplete: 'nickname' });
  const room = h('input.code', { value: code, maxlength: 5, placeholder: 'ABCDE', id: 'code', autocomplete: 'off', autocapitalize: 'characters' });
  const enter = msg => { keepName(name.value); go.connect({ ...msg, name: name.value }); };
  screen(back(go.home), h('h2', code ? `Entrar en la sala ${code}` : 'Jugar online'),
    h('label', { for: 'name' }, 'Tu nombre'), name,
    h('form.join', { onsubmit: e => { e.preventDefault(); if (room.value.trim()) enter({ t: 'join', code: room.value }); else room.focus(); } },
      h('label', { for: 'code' }, 'Código de sala'), h('div', room, h(`button${code ? '.primary' : ''}`, 'Entrar'))),
    !code && h('button.primary', { onclick: () => enter({ t: 'create' }) }, 'Crear una sala nueva'));
  if (!name.value) name.focus();
}
