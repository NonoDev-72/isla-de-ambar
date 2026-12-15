// Oferta de comercio abierta sobre la mesa: la propia o la que te hacen.
import { h, icon, bagChips } from '../../ui/index.js';
import { covers } from '../../../../shared/core/resources.ts';

export function renderOffer(game) {
  const v = game.view, t = v.trade, box = game.el.table;
  if (!t || (t.from !== v.you && t.replies[v.you] === undefined)) { box.hidden = true; return; }
  box.hidden = false;
  const deal = (a, A, b, B) => h('div.deal', h('div', h('small', a), h('span.chips', bagChips(A))), icon('trade'), h('div', h('small', b), h('span.chips', bagChips(B))));
  if (t.from === v.you) {
    box.replaceChildren(h('h3', 'Tu oferta'), deal('Das', t.give, 'Recibes', t.want),
      h('ul', Object.entries(t.replies).map(([i, r]) => h('li', h('b', v.players[i].name), r === null ? h('span', 'Pensando…') : r ? h('button.primary.small', { onclick: () => game.do({ type: 'closeTrade', with: Number(i) }) }, 'Cerrar trato') : h('span', 'No le interesa')))),
      h('button.ghost', { onclick: () => game.do({ type: 'closeTrade' }) }, 'Retirar oferta'));
  } else {
    const can = covers(game.hand, t.want), done = t.replies[v.you] !== null;
    box.replaceChildren(h('h3', `${v.players[t.from].name} te propone un trato`), deal('Recibes', t.give, 'Das', t.want),
      done ? h('p', t.replies[v.you] ? 'Has aceptado. A ver con quién cierra.' : 'Lo has rechazado.')
        : h('div.acts', h('button.primary', { disabled: !can, 'data-k': 'yes', onclick: () => game.do({ type: 'reply', id: t.id, yes: true }) }, can ? 'Aceptar' : 'No tienes lo que pide'), h('button', { 'data-k': 'no', onclick: () => game.do({ type: 'reply', id: t.id, yes: false }) }, 'Rechazar')));
  }
}
