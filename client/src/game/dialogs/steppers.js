// Contadores + y − por recurso, para descartar o proponer tratos.
import { h, chip } from '../../ui/index.js';
import { RES_NAME } from '../../../../shared/core/resources.js';
import { total } from '../../../../shared/core/resources.js';

export function steppers(game, bag, max, redraw, cap = Infinity) {
  const step = (r, d) => { bag[r] += d; redraw(); };
  return h('div.steppers', game.variant.resources(game.view).map(r => h('div', chip(r), h('span', RES_NAME[r]),
    h('button.small', { disabled: !bag[r], 'aria-label': `Quitar ${RES_NAME[r]}`, onclick: () => step(r, -1) }, '−'), h('b', String(bag[r])),
    h('button.small', { disabled: bag[r] >= max(r) || total(bag) >= cap, 'aria-label': `Añadir ${RES_NAME[r]}`, onclick: () => step(r, 1) }, '+'))));
}
