// Ajustes de una partida en este dispositivo: quién juega, modalidad y puntos.
import { h } from '../ui/index.js';
import { MODES } from '../../../shared/modes/catalog.ts';
import { COLOR_NAMES, myName, keepName, screen, back } from './context.js';
import { go } from './router.js';
import { modePicker, targetPicker } from './pickers.js';

export function localSetup() {
  const seats = [{ name: myName() || 'Tú', kind: 'human' }, { name: 'Nerea', kind: 'normal' }, { name: 'Bruno', kind: 'normal' }, { name: 'Salma', kind: 'off' }];
  let mode = MODES[localStorage.getItem('ambar.modo')] ? localStorage.getItem('ambar.modo') : 'amber', target = MODES[mode].target;
  const draw = () => {
    const list = seats.map((s, i) => h(`li${s.kind === 'off' ? '.off' : ''}`, { style: { '--c': `var(--p${i})` } },
      h('input', { value: s.name, maxlength: 16, disabled: s.kind === 'off', 'aria-label': `Nombre, color ${COLOR_NAMES[i].toLowerCase()}`, oninput: e => { s.name = e.target.value; } }),
      h('select', { 'aria-label': `Quién juega con el color ${COLOR_NAMES[i].toLowerCase()}`, onchange: e => { s.kind = e.target.value; draw(); } },
        [['human', 'Persona'], ['normal', 'Bot normal'], ['easy', 'Bot fácil'], ...(i > 1 ? [['off', 'Vacío']] : [])].map(([v, t]) => h('option', { value: v, selected: s.kind === v }, t)))));
    const on = seats.filter(s => s.kind !== 'off'), people = on.filter(s => s.kind === 'human').length;
    screen(back(go.home), h('h2', 'En este dispositivo'), modePicker(mode, m => { mode = m; target = MODES[m].target; localStorage.setItem('ambar.modo', m); draw(); }), h('ul.seats', list), targetPicker(target, t => { target = t; draw(); }),
      people > 1 && h('p.note', 'Al cambiar de persona se tapa la mano para pasar el dispositivo.'),
      h('button.primary', { onclick: () => {
        if (seats[0].kind === 'human' && seats[0].name !== 'Tú') keepName(seats[0].name);
        go.playLocal({ mode, target, seats: seats.flatMap((s, color) => s.kind === 'off' ? [] : [{ name: s.name.trim() || COLOR_NAMES[color], kind: s.kind === 'human' ? 'human' : 'bot', level: s.kind === 'easy' ? 'easy' : 'normal', color }]) });
      } }, 'Empezar partida'));
  };
  draw();
}
