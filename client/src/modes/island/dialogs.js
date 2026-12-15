// Diálogos de la isla: descarte obligatorio y elección de víctima o recurso.
import { h, icon, chip, plural } from '../../ui/index.js';
import { RES_NAME, bag, total } from '../../../../shared/core/resources.js';
import { victims } from '../../../../shared/modes/island/queries.js';
import { botAction } from '../../../../shared/modes/island/bot/index.js';
import { steppers } from '../../game/dialogs/steppers.js';

/** El descarte no se puede aplazar: se abre solo y no se puede cerrar. */
export function forced(game) {
  const v = game.view, n = v.phase === 'discard' ? v.discards[v.you] : 0;
  if (!n) { if (game.discarding) { game.discarding = false; game.modal?.close(); } return; }
  if (game.discarding) return;
  const give = bag(), body = h('div');
  const draw = () => body.replaceChildren(h('p', `Tienes demasiados recursos. Elige ${n} para descartar.`), steppers(game, give, r => game.hand[r], draw, n),
    h('div.acts', h('button', { onclick: () => { Object.assign(give, botAction(v, v.you).give); draw(); } }, icon('bulb'), 'Elige por mí'), h('button.primary', { disabled: total(give) !== n, onclick: () => game.do({ type: 'discard', give }) }, `Descartar ${total(give)} de ${n}`)));
  draw();
  game.open('Descarte', () => body, { closable: false });
  game.discarding = true;
}

export function pickVictim(game, tile, done) {
  const v = game.view, list = victims(v, v.you, tile);
  if (list.length < 2) { done(list[0] ?? null); return; }
  game.open('¿A quién robas?', close => h('div.choices', list.map(i => h('button', { style: { '--c': `var(--p${game.colors(i)})` }, onclick: () => { close(); done(i); } }, h('b', v.players[i].name), h('small', plural(v.players[i].handCount, 'recurso', 'recursos'))))));
}

export function pickResource(game, done) {
  game.open('Elige un recurso', close => h('div.choices', game.variant.resources(game.view).map(r => h('button', { disabled: game.view.bank && !game.view.bank[r], onclick: () => { close(); done(r); } }, chip(r), RES_NAME[r]))));
}
