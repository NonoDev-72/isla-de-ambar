// La mano: recursos, cartas y acciones. Las acciones concretas las aporta la modalidad.
import { h } from '../../ui/index.js';
import { RES_NAME } from '../../../../shared/core/resources.js';
import { currentPlayer } from '../../../../shared/core/turn.js';
import { resArt } from '../../ui/resource-art.js';
import { showResource } from '../dialogs/resource.js';
import { makeAction } from './action-card.js';

export function renderDock(game) {
  const v = game.view, me = v.you, p = v.players[me], free = v.phase === 'main' && currentPlayer(v) === me && !v.trade, old = game.lastHand;
  const bump = r => old && old.you === me && p.hand[r] > old.hand[r];
  game.lastHand = { you: me, hand: { ...p.hand } };
  const chips = h('div.hand', { role: 'group', 'aria-label': 'Tus recursos' }, game.variant.resources(v).map(r => h(`button.res.r-${r}${p.hand[r] ? '' : '.none'}${bump(r) ? '.bump' : ''}`, { 'data-k': `r${r}`, title: `${RES_NAME[r]}: para qué sirve y cómo conseguirlo`, 'aria-label': `${p.hand[r]} de ${RES_NAME[r]}. Ver detalles`, onclick: () => showResource(game, r) },
    resArt(r), h('b', String(p.hand[r])), h('small', RES_NAME[r]))));
  const cards = game.variant.cards?.(game, free) ?? null;
  const scroll = game.el.dock.querySelector('.builds')?.scrollLeft ?? 0;
  game.el.dock.classList.toggle('idle', !free);
  game.el.dock.replaceChildren(h('div.row', chips, cards), h('div.builds', game.variant.actions(game, makeAction(game, free), free)));
  game.el.dock.querySelector('.builds').scrollLeft = scroll;
}
